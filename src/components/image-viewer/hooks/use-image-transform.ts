import { useCallback, useRef, useState } from 'react';
import {
  boundedPan,
  fitImage,
  MAX_ZOOM,
  MIN_ZOOM,
  type Dimensions,
  type Point,
} from '../utils/image-transform';

const EMPTY: Dimensions = { width: 0, height: 0 };

/** Zoom, pan and rotation of one image. `null` zoom means "fit to window". */
export function useImageTransform() {
  const stage = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<Dimensions>(EMPTY);
  const [viewport, setViewport] = useState<Dimensions>(EMPTY);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const fit = fitImage(image, viewport, rotation);
  const scale = zoom ?? fit;
  const position = boundedPan(pan, image, viewport, scale, rotation);
  const reset = useCallback(() => {
    setZoom(null);
    setPan({ x: 0, y: 0 });
  }, []);
  const changeZoom = (factor: number) => {
    setZoom(Math.max(Math.min(fit, MIN_ZOOM), Math.min(MAX_ZOOM, scale * factor)));
    setPan(position);
  };
  return {
    stage,
    measure: setViewport,
    image,
    rotation,
    scale,
    position,
    loaded: image.width > 0,
    isFit: zoom === null,
    canPan: scale > fit,
    load: setImage,
    move: (value: Point) => setPan(boundedPan(value, image, viewport, scale, rotation)),
    zoomIn: () => changeZoom(1.5),
    zoomOut: () => changeZoom(1 / 1.5),
    actual: () => {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    },
    rotate: () => {
      setRotation((value) => (value + 90) % 360);
      reset();
    },
    reset,
  };
}

export type ImageTransform = ReturnType<typeof useImageTransform>;
