import type {
  createWacomCapture,
  createWacomInk,
  WacomCapture,
} from '../../../../src/shared/wacom';

export const wacomCapturePage = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src wss://localhost:9000/ws; style-src 'unsafe-inline'">
<title>Sign on Wacom</title>
<style>
  body { margin: 24px; font: 15px system-ui, sans-serif; color: #172b46; background: #f7f9fc; }
  h1 { margin: 0 0 12px; font-size: 22px; }
  canvas { width: 100%; border: 1px solid #a3b0bf; border-radius: 6px; background: white; }
  footer { display: flex; justify-content: end; gap: 8px; margin-top: 16px; }
  button { font: inherit; padding: 8px 12px; }
</style>
<h1>Sign on Wacom</h1>
<p id="status" role="status">Connecting to the pad…</p>
<canvas width="640" height="160" aria-label="Wacom signature preview"></canvas>
<footer>
  <button id="cancel">Cancel</button>
  <button id="clear" disabled>Clear</button>
  <button id="use" disabled>Use signature</button>
</footer>
</html>`;

/** Serialized into the isolated capture window. Keep its runtime dependencies explicit. */
export function runWacomCapturePage(
  startCapture: ReturnType<typeof createWacomCapture>['startWacomCapture'],
  createInk: typeof createWacomInk,
): Promise<string | null> {
  const status = document.querySelector<HTMLParagraphElement>('#status')!;
  const canvas = document.querySelector('canvas')!;
  const cancel = document.querySelector<HTMLButtonElement>('#cancel')!;
  const clear = document.querySelector<HTMLButtonElement>('#clear')!;
  const use = document.querySelector<HTMLButtonElement>('#use')!;
  const controller = new AbortController();
  const ink = createInk(canvas);
  let capture: WacomCapture | undefined;
  let ready = false;
  let clearing = false;
  let signed = false;

  function update() {
    clear.disabled = !ready || clearing || !signed;
    use.disabled = clear.disabled;
  }

  function fail(message: string) {
    ready = false;
    status.textContent = message;
    update();
  }

  return new Promise((resolve) => {
    async function finish(image: string | null) {
      if (controller.signal.aborted) return;
      ready = false;
      cancel.disabled = true;
      update();
      if (capture) await capture.stop();
      controller.abort();
      resolve(image);
    }
    cancel.onclick = () => void finish(null);
    use.onclick = () => void finish(ink.image());
    clear.onclick = async () => {
      clearing = true;
      update();
      try {
        await capture?.clear();
        ink.clear();
        signed = false;
      } catch {
        fail('Could not clear the pad. Close this window and reopen it to retry.');
      } finally {
        clearing = false;
        update();
      }
    };
    window.addEventListener('pagehide', () => controller.abort(), { once: true });
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !cancel.disabled) cancel.click();
    });

    void startCapture(controller.signal, {
      onPoint(point) {
        signed = ink.point(point);
        update();
      },
      onDisconnect() {
        fail('The pad disconnected. Close this window and reopen it to retry.');
      },
    }).then(
      (session) => {
        if (controller.signal.aborted) return;
        capture = session;
        ready = true;
        status.textContent = 'Ready to sign. Use the pen on your Wacom STU-300.';
        update();
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          fail(error instanceof Error ? error.message : 'Could not open the signature pad.');
        }
      },
    );
  });
}
