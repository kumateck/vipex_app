import type { CaptureHandlers, StuReport, StuSdk, WacomCapture } from './wacom-types';

/** One capture at a time per page. This factory also runs inside the isolated desktop window. */
export function createWacomCapture() {
  const serviceHelp =
    'Could not connect to Wacom STU-SigCaptX. Check that it is installed and running on this Windows PC.';
  let sdkLoad: Promise<StuSdk> | undefined;
  let captureActive = false;
  let reconnect = false;

  function loadScript(file: 'q.js' | 'wgssStuSdk.js'): Promise<void> {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const finish = (error?: Error) => {
        window.clearTimeout(timer);
        script.remove();
        if (error) reject(error);
        else resolve();
      };
      const timer = window.setTimeout(
        () => finish(new Error('The Wacom capture component did not load.')),
        8000,
      );
      script.src = `/vendor/wacom-stu/${file}`;
      script.onload = () => finish();
      script.onerror = () => finish(new Error('The Wacom capture component could not be loaded.'));
      document.head.append(script);
    });
  }

  function loadSdk(): Promise<StuSdk> {
    if (window.WacomGSS?.STU) return Promise.resolve(window.WacomGSS.STU);
    if (!sdkLoad) {
      sdkLoad = loadScript('q.js')
        .then(() => loadScript('wgssStuSdk.js'))
        .then(() => {
          if (!window.WacomGSS?.STU)
            throw new Error('The Wacom capture component could not start.');
          return window.WacomGSS.STU;
        })
        .catch((error: Error) => {
          sdkLoad = undefined;
          throw error;
        });
    }
    return sdkLoad;
  }

  function waitFor<T>(
    pending: PromiseLike<T>,
    error: string,
    ms: number,
    signal?: AbortSignal,
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const clean = () => {
        window.clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
      };
      const abort = () => {
        clean();
        reject(new DOMException('Capture cancelled', 'AbortError'));
      };
      const timer = window.setTimeout(() => {
        clean();
        reject(new Error(error));
      }, ms);
      void Promise.resolve(pending).then(
        (value) => {
          clean();
          resolve(value);
        },
        (failure) => {
          clean();
          reject(failure);
        },
      );
      if (signal?.aborted) abort();
      else signal?.addEventListener('abort', abort, { once: true });
    });
  }

  async function waitForService(sdk: StuSdk, signal: AbortSignal) {
    for (let attempt = 0; attempt < 40; attempt++) {
      signal.throwIfAborted();
      if (sdk.isServiceReady()) return;
      await new Promise<void>((resolve) => window.setTimeout(resolve, 100));
    }
    throw new Error(serviceHelp);
  }

  function inkPoints(
    maxX: number,
    maxY: number,
    press: number,
    lift: number,
    emit: CaptureHandlers['onPoint'],
  ) {
    let down = false;
    return (report: StuReport) => {
      if (
        !Number.isFinite(report.pressure) ||
        !Number.isFinite(report.x) ||
        !Number.isFinite(report.y)
      )
        return;
      down = report.pressure > (down ? lift : press);
      emit(
        down
          ? {
              x: Math.max(0, Math.min(1, report.x / maxX)),
              y: Math.max(0, Math.min(1, report.y / maxY)),
            }
          : null,
      );
    };
  }

  /** The vendor SDK reuses one socket per web page. Serialize captures within that page. */
  async function startWacomCapture(
    signal: AbortSignal,
    handlers: CaptureHandlers,
  ): Promise<WacomCapture> {
    if (!window.isSecureContext) throw new Error('Open Vipex over HTTPS to use a signature pad.');
    if (captureActive) throw new Error('A signature pad capture is already open in Vipex.');
    signal.throwIfAborted();
    captureActive = true;

    let sdk: StuSdk | undefined;
    const cleanup: Array<() => PromiseLike<void>> = [];
    let closed = false;
    const disconnect = () => {
      if (closed || signal.aborted) return;
      handlers.onDisconnect();
      void close();
    };
    const close = async () => {
      if (closed) return;
      closed = true;
      signal.removeEventListener('abort', cancel);
      if (sdk) sdk.onDCAtimeout = null;
      for (const action of cleanup.reverse()) {
        try {
          if (sdk?.isServiceReady()) await waitFor(action(), serviceHelp, 700);
        } catch {
          /* Closing the socket also releases the bridge session. */
        }
      }
      try {
        sdk?.close();
      } finally {
        reconnect = Boolean(sdk);
        captureActive = false;
      }
    };
    const cancel = () => {
      void close();
    };
    const call = <T>(
      action: () => PromiseLike<T>,
      message = 'The signature pad stopped responding.',
    ) => {
      signal.throwIfAborted();
      if (closed) throw new Error(message);
      return waitFor(action(), message, 5000, signal);
    };

    try {
      // Keep ownership during SDK loading so a cancelled first attempt cannot open a second socket.
      const loaded = await loadSdk();
      sdk = loaded;
      signal.throwIfAborted();
      if (reconnect) loaded.Reinitialize();
      const bridge = window.WacomGSS?.STU ?? loaded;
      sdk = bridge;
      bridge.onDCAtimeout = disconnect;
      await waitForService(bridge, signal);
      const devices = await call(() => bridge.getUsbDevices(), serviceHelp);
      const matching = devices.filter(
        (device) => device.idVendor === 0x056a && device.idProduct === 0x00a2,
      );
      const [device] = matching;
      if (!device)
        throw new Error(
          'No Wacom STU-300 was found. Plug it in and close PenData or Capture Analyser.',
        );
      if (matching.length > 1)
        throw new Error('Connect one Wacom STU-300 at a time for signature capture.');

      const usb = new bridge.UsbInterface();
      await call(() => usb.Constructor());
      cleanup.push(() => usb.disconnect());
      await call(() => usb.connect(device, true)).catch(() => {
        signal.throwIfAborted();
        throw new Error('Could not open the pad. Close PenData or Capture Analyser and try again.');
      });
      const tablet = new bridge.Tablet();
      await call(() => tablet.Constructor(usb));
      cleanup.pop(); // The SDK transfers ownership of the USB interface to the tablet.
      cleanup.push(
        () => tablet.disconnect(),
        () => tablet.setClearScreen(),
      );
      const { tabletMaxX, tabletMaxY } = await call(() => tablet.getCapability());
      const { onPressureMark, offPressureMark } = await call(() => tablet.getInkThreshold());
      if (
        ![tabletMaxX, tabletMaxY].every((value) => Number.isFinite(value) && value > 0) ||
        ![onPressureMark, offPressureMark].every((value) => Number.isFinite(value) && value >= 0)
      ) {
        throw new Error('The signature pad returned invalid pen settings.');
      }

      const { InkingMode_Off, InkingMode_On } = new bridge.Protocol().InkingMode;
      cleanup.push(() => tablet.setInkingMode(InkingMode_Off));
      const draw = inkPoints(
        tabletMaxX,
        tabletMaxY,
        onPressureMark,
        offPressureMark,
        handlers.onPoint,
      );
      const receive = (report: StuReport) => {
        if (!closed && !signal.aborted) draw(report);
      };
      const reports = new bridge.ProtocolHelper.ReportHandler();
      reports.onReportPenData = receive;
      reports.onReportPenDataOption = receive;
      reports.onReportPenDataTimeCountSequence = receive;
      reports.tabletDisconnected = disconnect;
      await call(() => tablet.setClearScreen());
      cleanup.push(() => reports.stopReporting());
      await call(() => reports.startReporting(tablet, false));
      await call(() => tablet.setInkingMode(InkingMode_On));
      signal.throwIfAborted();
      signal.addEventListener('abort', cancel, { once: true });
      return {
        stop: close,
        clear: async () => {
          await call(() => tablet.setClearScreen());
          draw({ pressure: 0, x: 0, y: 0 });
        },
      };
    } catch (error) {
      await close();
      throw error;
    }
  }
  return { startWacomCapture };
}
