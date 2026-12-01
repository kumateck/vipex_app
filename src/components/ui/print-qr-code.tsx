import { useMemo } from 'react';
import { buildPrintQrPath } from '@/shared/printing';

export function PrintQrCode({
  value,
  size,
  quietZone,
}: {
  value: string;
  size: number;
  quietZone: number;
}) {
  const qr = useMemo(() => buildPrintQrPath(value, size, quietZone), [value, size, quietZone]);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={qr.viewBox}
      width="100%"
      height="100%"
      aria-hidden="true"
      style={{ display: 'block', width: '100%', height: '100%', background: '#fff' }}
    >
      <rect x="-100%" y="-100%" width="300%" height="300%" fill="#fff" />
      <path d={qr.path} fill="#000" shapeRendering="crispEdges" />
    </svg>
  );
}
