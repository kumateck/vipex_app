import { app, BrowserWindow, dialog, ipcMain, type WebContents } from 'electron';

/** How long the page has to say it shows its own dialog before the native one is used. */
const RENDERER_ACK_TIMEOUT_MS = 2000;

type CloseDecision = 'close' | 'cancel' | 'unhandled';

interface PendingRequest {
  acknowledged: boolean;
  timer: ReturnType<typeof setTimeout> | null;
  resolve: (decision: CloseDecision) => void;
}

const pending = new Map<number, PendingRequest>();
let bypass = false;
let quitRequested = false;
let ipcRegistered = false;

/** Lets the next close or quit through without asking, e.g. to install a downloaded update. */
export function allowAppCloseWithoutConfirmation() {
  bypass = true;
}

function registerIpc() {
  if (ipcRegistered) return;
  ipcRegistered = true;
  app.on('before-quit', () => {
    quitRequested = true;
  });
  ipcMain.on('app-close:ack', (event) => {
    const request = pending.get(event.sender.id);
    if (!request) return;
    request.acknowledged = true;
    if (request.timer) clearTimeout(request.timer);
    request.timer = null;
  });
  ipcMain.on('app-close:reply', (event, decision: unknown) => {
    const request = pending.get(event.sender.id);
    if (!request) return;
    request.resolve(decision === 'close' || decision === 'unhandled' ? decision : 'cancel');
  });
}

function askPage(contents: WebContents): Promise<CloseDecision> {
  return new Promise((resolve) => {
    const finish = (decision: CloseDecision) => {
      const request = pending.get(contents.id);
      if (request?.timer) clearTimeout(request.timer);
      pending.delete(contents.id);
      resolve(decision);
    };
    pending.set(contents.id, {
      acknowledged: false,
      timer: setTimeout(() => finish('unhandled'), RENDERER_ACK_TIMEOUT_MS),
      resolve: finish,
    });
    contents.send('app-close:requested');
  });
}

async function askNatively(window: BrowserWindow): Promise<CloseDecision> {
  const { response } = await dialog.showMessageBox(window, {
    type: 'question',
    buttons: ['Close', 'Cancel'],
    defaultId: 1,
    cancelId: 1,
    title: 'Close ViPex?',
    message: 'Close ViPex?',
    detail: 'Anything you have not saved will be lost.',
  });
  return response === 0 ? 'close' : 'cancel';
}

/**
 * Asks before the main window closes or the app quits: the page shows its "Close ViPex?" dialog
 * (naming unsaved forms or a call), and a native dialog stands in when the page cannot answer.
 */
export function attachCloseConfirmation(window: BrowserWindow) {
  registerIpc();
  let confirmed = false;
  const contents = window.webContents;

  // After the user chose Close, a page `beforeunload` guard must not cancel the close silently.
  contents.on('will-prevent-unload', (event) => {
    if (confirmed || bypass) event.preventDefault();
  });
  // A reload or crash drops an open page dialog; forget its request so a new close asks again.
  const dropPending = () => pending.get(contents.id)?.resolve('cancel');
  contents.on('did-start-navigation', (_event, _url, inPlace, mainFrame) => {
    if (mainFrame && !inPlace) dropPending();
  });
  contents.on('render-process-gone', dropPending);

  window.on('close', (event) => {
    if (confirmed || bypass) return;
    event.preventDefault();
    if (pending.has(contents.id)) {
      window.focus();
      return;
    }
    const quitting = quitRequested;
    void (async () => {
      let decision = contents.isDestroyed() ? 'unhandled' : await askPage(contents);
      if (decision === 'unhandled' && !window.isDestroyed()) decision = await askNatively(window);
      if (decision !== 'close' || window.isDestroyed()) {
        quitRequested = false;
        return;
      }
      confirmed = true;
      if (quitting) app.quit();
      else window.close();
    })();
  });
}
