/// <reference types="vite/client" />

import { BrowserWindow, ipcMain, session } from 'electron';
import q from '../../../web/public/vendor/wacom-stu/q.js?raw';
import stu from '../../../web/public/vendor/wacom-stu/wgssStuSdk.js?raw';
import { createWacomCapture, createWacomInk } from '../../../../src/shared/wacom';
import { openLocalCaptureOrigin } from './local-capture-origin';
import { runWacomCapturePage, wacomCapturePage } from './wacom-capture-page';

let active = false;

async function captureWacomSignature(parent: BrowserWindow) {
  if (process.platform !== 'win32') throw new Error('Wacom capture requires Windows.');
  if (active) throw new Error('A Wacom signature capture is already open.');
  active = true;
  let window: BrowserWindow | undefined;
  let origin: Awaited<ReturnType<typeof openLocalCaptureOrigin>> | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    origin = await openLocalCaptureOrigin(wacomCapturePage);
    const captureUrl = origin.url;
    const captureSession = session.fromPartition('vipex-wacom-capture');
    captureSession.setPermissionCheckHandler(() => false);
    captureSession.setPermissionRequestHandler((_contents, _permission, reply) => reply(false));
    const modal = new BrowserWindow({
      title: 'Sign on Wacom',
      parent,
      modal: true,
      width: 580,
      height: 380,
      autoHideMenuBar: true,
      webPreferences: { session: captureSession, sandbox: true, contextIsolation: true },
    });
    window = modal;
    modal.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    modal.webContents.on('will-navigate', (event) => event.preventDefault());
    modal.webContents.on('will-attach-webview', (event) => event.preventDefault());
    const closed = new Promise<null>((resolve) => modal.once('closed', () => resolve(null)));
    const limit = new Promise<never>((_, reject) => {
      timeout = setTimeout(
        () => reject(new Error('Wacom capture timed out. Open it again to retry.')),
        180_000,
      );
    });

    async function run() {
      await modal.loadURL(captureUrl);
      await modal.webContents.executeJavaScript(q + '\n;void 0;');
      await modal.webContents.executeJavaScript(stu + '\n;void 0;');
      return modal.webContents.executeJavaScript(
        `(${runWacomCapturePage.toString()})(` +
          `(${createWacomCapture.toString()})().startWacomCapture, ${createWacomInk.toString()})`,
      ) as Promise<string | null>;
    }
    return await Promise.race([closed, limit, run()]);
  } finally {
    origin?.close();
    if (timeout) clearTimeout(timeout);
    if (window && !window.isDestroyed()) window.close();
    active = false;
  }
}

export function registerWacomCaptureHandler(
  getWindow: () => BrowserWindow | null,
  getActiveUrl: () => string | null,
) {
  ipcMain.handle('receiver-signature:capture-wacom', (event) => {
    const parent = getWindow();
    const activeUrl = getActiveUrl();
    const frame = event.senderFrame;
    if (
      !parent ||
      !activeUrl ||
      !frame ||
      event.sender !== parent.webContents ||
      frame !== parent.webContents.mainFrame ||
      new URL(frame.url).origin !== new URL(activeUrl).origin
    ) {
      throw new Error('Wacom capture is only available in the Vipex window.');
    }
    return captureWacomSignature(parent);
  });
}
