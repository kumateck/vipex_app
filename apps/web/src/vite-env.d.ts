/// <reference types="vite/client" />

type PrintLayout =
  | 'thermal-sticker'
  | 'invoice-a5'
  | 'invoice-a5-receipt'
  | 'receipt-80mm'
  | 'receipt-58mm'
  | 'report-a4';

type DesktopPrinterInfo = {
  name: string;
  displayName?: string;
  description?: string;
  status?: number;
  isDefault?: boolean;
};

type DesktopUpdateStatus = {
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

type DesktopUpdateAuthRequest = {
  accessToken?: string | null;
};

declare global {
  const __APP_BUILD_ID__: string;
  const __DEV_LAN_HOST__: string;

  interface Window {
    api?: {
      device?: {
        status: () => Promise<string | null>;
        register: (email: string, password: string) => Promise<string | null>;
      };
      platform: () => Promise<NodeJS.Platform>;
      captureWacomSignature?: () => Promise<string | null>;
      captureReceiverSignature?: () => Promise<{
        signatureImage: string;
        sigString: string;
      } | null>;
      ping: () => Promise<string>;
      getNetworkDiagnostics: () => Promise<DesktopNetworkDiagnostics>;
      printHtml: (request: {
        html: string;
        layout: PrintLayout;
        title?: string;
        silent?: boolean;
        deviceName?: string;
        copies?: number;
      }) => Promise<{ ok: boolean; reason?: string }>;
      printParallel: (request: {
        jobs: Array<{
          html: string;
          layout: PrintLayout;
          title?: string;
          silent?: boolean;
          deviceName?: string;
          copies?: number;
        }>;
      }) => Promise<{
        ok: boolean;
        jobs: Array<{
          ok: boolean;
          reason?: string;
          layout: PrintLayout;
          deviceName?: string;
          title?: string;
        }>;
      }>;
      listPrinters: () => Promise<DesktopPrinterInfo[]>;
      /** Close or quit request from the desktop shell; answer each request exactly once. */
      appClose?: {
        onRequest: (handler: () => void) => () => void;
        respond: (decision: 'close' | 'cancel') => void;
      };
      updates: {
        getStatus: () => Promise<DesktopUpdateStatus>;
        check: (request?: DesktopUpdateAuthRequest) => Promise<{
          ok: boolean;
          reason?: string;
          status: DesktopUpdateStatus;
        }>;
        download: (request?: DesktopUpdateAuthRequest) => Promise<{
          ok: boolean;
          reason?: string;
          status: DesktopUpdateStatus;
        }>;
        install: () => Promise<{ ok: boolean; reason?: string }>;
        onStatus: (handler: (status: DesktopUpdateStatus) => void) => () => void;
      };
    };
  }
}

export {};
