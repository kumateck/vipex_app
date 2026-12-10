export type ImageNavigation = {
  /** 1-based position of the current image. */
  position: number;
  total: number;
  previous?: () => void;
  next?: () => void;
};

export type ImageDetail = { label: string; value: string };
