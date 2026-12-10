import { contextBridge, ipcRenderer } from 'electron';

type UpdateStatus = {
  state:
    | 'idle'
    | 'checking'
    | 'available'
    | 'downloading'
    | 'downloaded'
    | 'not-available'
    | 'error';
  version?: string;
  currentVersion?: string;
  availableVersion?: string;
  progress?: number;
  message?: string;
};

type UpdateAuthRequest = {
  accessToken?: string | null;
};

type DesktopNetworkDiagnostics = {
  timestamp: string;
  appVersion: string;
  isPackaged: boolean;
  selectedBaseUrl: string;
  activeBaseUrl: string | null;
  candidateBaseUrls: string[];
  electronOnline: boolean;
  proxy: string;
  probes: Array<{
    host: string;
    ok: boolean;
    resolvedAddress?: string;
    error?: string;
  }>;
  lastLoadError: string | null;
};

// Close or quit requests from the main process: the page answers with its own dialog, or the main
// process falls back to a native one when no page handler is listening.
const appCloseHandlers = new Set<() => void>();
ipcRenderer.on('app-close:requested', () => {
  if (appCloseHandlers.size === 0) {
    ipcRenderer.send('app-close:reply', 'unhandled');
    return;
  }
  ipcRenderer.send('app-close:ack');
  appCloseHandlers.forEach((handler) => handler());
});

contextBridge.exposeInMainWorld('api', {
  device: {
    status: async () => ipcRenderer.invoke('device:status'),
    register: async (email: string, password: string) =>
      ipcRenderer.invoke('device:register', { email, password }),
  },
  platform: async () => process.platform,
  ping: async () => 'pong',
  captureWacomSignature:
    process.platform === 'win32'
      ? async () => ipcRenderer.invoke('receiver-signature:capture-wacom')
      : undefined,
  captureReceiverSignature:
    process.platform === 'win32'
      ? async () => ipcRenderer.invoke('receiver-signature:capture')
      : undefined,
  screenShare: {
    listSources: async () =>
      ipcRenderer.invoke('screen-share:list-sources') as Promise<
        Array<{
          id: string;
          name: string;
          kind: 'screen' | 'window';
          thumbnail: string;
          icon: string | null;
        }>
      >,
    chooseSource: async (id: string) => ipcRenderer.invoke('screen-share:choose-source', id),
  },
  retryDesktopLoad: async () => ipcRenderer.invoke('app:retry-load'),
  getNetworkDiagnostics: async () =>
    ipcRenderer.invoke('app:get-network-diagnostics') as Promise<DesktopNetworkDiagnostics>,
  openInBrowser: async (url: string) => ipcRenderer.invoke('app:open-external', url),
  printHtml: async (request: {
    html: string;
    layout:
      | 'thermal-sticker'
      | 'invoice-a5'
      | 'invoice-a5-receipt'
      | 'receipt-80mm'
      | 'receipt-58mm'
      | 'report-a4';
    title?: string;
    silent?: boolean;
    deviceName?: string;
    copies?: number;
  }) => ipcRenderer.invoke('print:html', request),
  printParallel: async (request: {
    jobs: Array<{
      html: string;
      layout:
        | 'thermal-sticker'
        | 'invoice-a5'
        | 'invoice-a5-receipt'
        | 'receipt-80mm'
        | 'receipt-58mm'
        | 'report-a4';
      title?: string;
      silent?: boolean;
      deviceName?: string;
      copies?: number;
    }>;
  }) => ipcRenderer.invoke('print:parallel', request),
  listPrinters: async () => ipcRenderer.invoke('print:list-printers'),
  appClose: {
    onRequest: (handler: () => void) => {
      appCloseHandlers.add(handler);
      return () => {
        appCloseHandlers.delete(handler);
      };
    },
    respond: (decision: 'close' | 'cancel') => {
      ipcRenderer.send('app-close:reply', decision);
    },
  },
  updates: {
    getStatus: async () => ipcRenderer.invoke('updates:get-status') as Promise<UpdateStatus>,
    check: async (request?: UpdateAuthRequest) =>
      ipcRenderer.invoke('updates:check', request) as Promise<{
        ok: boolean;
        reason?: string;
        status: UpdateStatus;
      }>,
    download: async (request?: UpdateAuthRequest) =>
      ipcRenderer.invoke('updates:download', request) as Promise<{
        ok: boolean;
        reason?: string;
        status: UpdateStatus;
      }>,
    install: async () =>
      ipcRenderer.invoke('updates:install') as Promise<{
        ok: boolean;
        reason?: string;
      }>,
    onStatus: (handler: (status: UpdateStatus) => void) => {
      const listener = (_event: unknown, status: UpdateStatus) => {
        handler(status);
      };
      ipcRenderer.on('updates:status', listener);
      return () => {
        ipcRenderer.removeListener('updates:status', listener);
      };
    },
  },
});
