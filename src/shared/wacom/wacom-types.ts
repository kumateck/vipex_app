export interface StuDevice {
  idVendor: number;
  idProduct: number;
}
interface StuUsb {
  Constructor(): PromiseLike<void>;
  connect(device: StuDevice, exclusive: boolean): PromiseLike<void>;
  disconnect(): PromiseLike<void>;
}
interface StuTablet {
  Constructor(usb: StuUsb): PromiseLike<void>;
  getCapability(): PromiseLike<{ tabletMaxX: number; tabletMaxY: number }>;
  getInkThreshold(): PromiseLike<{ onPressureMark: number; offPressureMark: number }>;
  setClearScreen(): PromiseLike<void>;
  setInkingMode(mode: number): PromiseLike<void>;
  disconnect(): PromiseLike<void>;
}
export interface StuReport {
  x: number;
  y: number;
  pressure: number;
}
interface StuReports {
  onReportPenData: (report: StuReport) => void;
  onReportPenDataOption: (report: StuReport) => void;
  onReportPenDataTimeCountSequence: (report: StuReport) => void;
  tabletDisconnected: () => void;
  startReporting(tablet: StuTablet, decrypt: boolean): PromiseLike<void>;
  stopReporting(): PromiseLike<void>;
}
export interface StuSdk {
  isServiceReady(): boolean;
  Reinitialize(): void;
  getUsbDevices(): PromiseLike<StuDevice[]>;
  close(): void;
  onDCAtimeout: (() => void) | null;
  UsbInterface: new () => StuUsb;
  Tablet: new () => StuTablet;
  Protocol: new () => { InkingMode: { InkingMode_Off: number; InkingMode_On: number } };
  ProtocolHelper: { ReportHandler: new () => StuReports };
}

declare global {
  interface Window {
    WacomGSS?: { STU: StuSdk };
  }
}

export type WacomPoint = { x: number; y: number };
export interface WacomCapture {
  clear(): Promise<void>;
  stop(): Promise<void>;
}
export interface CaptureHandlers {
  onPoint(point: WacomPoint | null): void;
  onDisconnect(): void;
}
