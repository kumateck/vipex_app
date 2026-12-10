import {
  desktopCapturer,
  ipcMain,
  session,
  type BrowserWindow,
  type DesktopCapturerSource,
  type IpcMainInvokeEvent,
} from 'electron';

export type ScreenShareSource = {
  id: string;
  name: string;
  kind: 'screen' | 'window';
  thumbnail: string;
  icon: string | null;
};

type DisplayMediaCallback = (streams: Electron.Streams) => void;

/** Source the ViPex window picked in its own picker; used by the next getDisplayMedia call. */
let chosenSourceId: string | null = null;

const audioFor = () => (process.platform === 'win32' ? ('loopback' as const) : undefined);

async function listSources(kinds: Array<'screen' | 'window'>) {
  return desktopCapturer.getSources({
    types: kinds,
    fetchWindowIcons: true,
    thumbnailSize: { width: 320, height: 180 },
  });
}

/** Previous behaviour: the system picker where the OS has one, otherwise the first screen. */
async function fallbackHandler(callback: DisplayMediaCallback) {
  try {
    const sources = await listSources(['screen', 'window']);
    const preferred =
      sources.find((source) => source.id.startsWith('screen:')) ?? sources[0] ?? null;
    if (!preferred) return callback({ video: undefined, audio: undefined });
    callback({ video: preferred, audio: 'loopback' });
  } catch {
    callback({ video: undefined, audio: undefined });
  }
}

function useSystemPickerHandler() {
  session.defaultSession.setDisplayMediaRequestHandler(
    (_request, callback) => void fallbackHandler(callback),
    { useSystemPicker: true },
  );
}

/**
 * The in-app choice only applies to the next request, so the system picker (which on macOS
 * would ignore the handler) is switched off for that one request and restored afterwards.
 */
function useChosenSourceHandler() {
  session.defaultSession.setDisplayMediaRequestHandler(
    async (_request, callback) => {
      const id = chosenSourceId;
      chosenSourceId = null;
      useSystemPickerHandler();
      try {
        const source = id
          ? (await listSources(['screen', 'window'])).find((item) => item.id === id)
          : undefined;
        if (!source) return void fallbackHandler(callback);
        callback({ video: source, audio: audioFor() });
      } catch {
        callback({ video: undefined, audio: undefined });
      }
    },
    { useSystemPicker: false },
  );
}

function toSource(source: DesktopCapturerSource): ScreenShareSource {
  return {
    id: source.id,
    name: source.name,
    kind: source.id.startsWith('screen:') ? 'screen' : 'window',
    thumbnail: source.thumbnail.toDataURL(),
    icon: source.appIcon && !source.appIcon.isEmpty() ? source.appIcon.toDataURL() : null,
  };
}

export function configureScreenShareHandler() {
  useSystemPickerHandler();
}

/** IPC for the in-app screen and window picker, answered only for the ViPex main frame. */
export function registerScreenShareHandlers(
  getWindow: () => BrowserWindow | null,
  getActiveUrl: () => string | null,
) {
  const assertTrusted = (event: IpcMainInvokeEvent) => {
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
      throw new Error('Screen sharing is only available in the Vipex window.');
    }
  };

  ipcMain.handle('screen-share:list-sources', async (event) => {
    assertTrusted(event);
    const own = getWindow()?.getMediaSourceId();
    const sources = await listSources(['screen', 'window']);
    return sources.filter((source) => source.id !== own).map(toSource);
  });

  ipcMain.handle('screen-share:choose-source', (event, id: unknown) => {
    assertTrusted(event);
    if (typeof id !== 'string' || !/^(screen|window):[\w:.-]+$/.test(id)) {
      throw new Error('Unknown screen or window.');
    }
    chosenSourceId = id;
    useChosenSourceHandler();
    return { ok: true };
  });
}
