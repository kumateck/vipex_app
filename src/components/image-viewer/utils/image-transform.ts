export type Dimensions = { width: number; height: number };
export type Point = { x: number; y: number };

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 8;

/** The scale that fits the (possibly rotated) image inside the viewport, never above 100 %. */
export function fitImage(image: Dimensions, viewport: Dimensions, rotation: number) {
  const sideways = rotation % 180 !== 0;
  const width = sideways ? image.height : image.width;
  const height = sideways ? image.width : image.height;
  return Math.min(1, viewport.width / Math.max(1, width), viewport.height / Math.max(1, height));
}

/** Keeps a pan offset inside the zoomed image, so its edges never leave the viewport. */
export function boundedPan(
  point: Point,
  image: Dimensions,
  viewport: Dimensions,
  scale: number,
  rotation: number,
) {
  const sideways = rotation % 180 !== 0;
  const x = Math.max(0, ((sideways ? image.height : image.width) * scale - viewport.width) / 2);
  const y = Math.max(0, ((sideways ? image.width : image.height) * scale - viewport.height) / 2);
  // `|| 0` turns -0 into 0, so an unpanned image is always at { x: 0, y: 0 }.
  return {
    x: Math.max(-x, Math.min(x, point.x)) || 0,
    y: Math.max(-y, Math.min(y, point.y)) || 0,
  };
}
