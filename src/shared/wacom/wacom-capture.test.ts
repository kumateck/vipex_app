import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { createWacomCapture } from './wacom-capture';

type BridgeRequest = { function: string; ticket: number; streamId?: number };

test.each(['browser', 'desktop'])(
  'Wacom SDK captures and releases the STU-300 in %s',
  async (mode) => {
    const requests: BridgeRequest[] = [];
    let streamId: number | undefined;
    let socket: Bridge | undefined;
    class Bridge {
      readyState = 0;
      onopen?: () => void;
      onclose?: () => void;
      onmessage?: (frame: { data: string }) => void;

      constructor(url: string) {
        expect(url).toBe('wss://localhost:9000/ws');
        queueMicrotask(() => {
          this.readyState = 1;
          this.onopen?.();
        });
      }

      send(wire: string) {
        expect(wire[0]).toBe('1');
        const request = JSON.parse(wire.slice(1)) as BridgeRequest;
        requests.push(request);
        const responses: Record<string, object> = {
          getUsbDevices: [{ idVendor: 0x056a, idProduct: 0x00a2 }],
          Constructor: { id: requests.length },
          getCapability: { tabletMaxX: 4000, tabletMaxY: 1000 },
          getInkThreshold: { onPressureMark: 12, offPressureMark: 5 },
          startReporting: { id: requests.length },
        };
        if (request.function === 'startReporting') streamId = request.streamId;
        queueMicrotask(() =>
          this.report({
            ticket: request.ticket,
            success: true,
            data: responses[request.function] ?? {},
          }),
        );
      }

      report(frame: object) {
        this.onmessage?.({ data: JSON.stringify(frame) });
      }

      close() {
        this.readyState = 3;
        this.onclose?.();
      }
    }

    const context = createContext({
      WebSocket: function WebSocket(url: string) {
        socket = new Bridge(url);
        return socket;
      },
      isSecureContext: true,
      setTimeout,
      clearTimeout,
      DOMException,
      console: { log() {} },
    });
    context.window = context;

    const files: string[] = [];
    function load(file: string) {
      files.push(file);
      const url = new URL(`../../../apps/web/public${file}`, import.meta.url);
      runInContext(readFileSync(url, 'utf8'), context);
    }
    if (mode === 'desktop') {
      load('/vendor/wacom-stu/q.js');
      load('/vendor/wacom-stu/wgssStuSdk.js');
    } else {
      context.document = {
        createElement: () => ({ remove() {} }),
        head: {
          append(script: { src: string; onload: () => void }) {
            load(script.src);
            script.onload();
          },
        },
      };
    }
    const { startWacomCapture } = runInContext(
      `(${createWacomCapture.toString()})()`,
      context,
    ) as ReturnType<typeof createWacomCapture>;
    const points: unknown[] = [];
    const capture = await startWacomCapture(new AbortController().signal, {
      onPoint: (point) => points.push(point),
      onDisconnect: () => {
        throw new Error('Unexpected disconnection');
      },
    });
    expect(files).toEqual(['/vendor/wacom-stu/q.js', '/vendor/wacom-stu/wgssStuSdk.js']);
    expect(requests.map((request) => request.function)).toEqual([
      'getUsbDevices',
      'Constructor',
      'connect',
      'Constructor',
      'getCapability',
      'getInkThreshold',
      'setClearScreen',
      'startReporting',
      'setInkingMode',
    ]);
    if (!socket) throw new Error('Expected the Wacom SDK to connect');
    for (const [x, y, pressure] of [
      [1000, 500, 20],
      [2000, 250, 7],
      [2000, 250, 0],
    ]) {
      socket.report({ stream: streamId, data: { reportId: 1, x, y, pressure } });
    }
    expect(points).toEqual([{ x: 0.25, y: 0.5 }, { x: 0.5, y: 0.25 }, null]);
    await capture.stop();
    expect(socket.readyState).toBe(3);
    expect(requests.slice(-4).map((request) => request.function)).toEqual([
      'stopReporting',
      'setInkingMode',
      'setClearScreen',
      'disconnect',
    ]);
  },
);
