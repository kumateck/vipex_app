import qrcode from 'qrcode-generator';

export function buildPrintQrPath(value: string, size: number, quietZone: number) {
  const qr = qrcode(0, 'Q');
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  const margin = Math.max(4, (quietZone * count) / size);
  const segments: string[] = [];
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) segments.push(`M${col} ${row}h1v1h-1z`);
    }
  }
  return {
    path: segments.join(''),
    viewBox: `${-margin} ${-margin} ${count + margin * 2} ${count + margin * 2}`,
  };
}
