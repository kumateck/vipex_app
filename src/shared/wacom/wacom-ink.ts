import type { WacomPoint } from './wacom-types';

/** Render pen coordinates locally and export only the PNG. */
export function createWacomInk(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not open the signature preview.');

  context.strokeStyle = '#172b46';
  context.lineWidth = 2.7;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  let previous: WacomPoint | null = null;
  let signed = false;

  return {
    point(point: WacomPoint | null) {
      if (!point) {
        previous = null;
        return signed;
      }
      const next = {
        x: 3 + point.x * (canvas.width - 6),
        y: 3 + point.y * (canvas.height - 6),
      };
      if (previous && (previous.x !== next.x || previous.y !== next.y)) {
        context.beginPath();
        context.moveTo(previous.x, previous.y);
        context.lineTo(next.x, next.y);
        context.stroke();
        signed = true;
      }
      previous = next;
      return signed;
    },
    clear() {
      context.clearRect(0, 0, canvas.width, canvas.height);
      previous = null;
      signed = false;
    },
    image() {
      return signed ? canvas.toDataURL('image/png') : null;
    },
  };
}
