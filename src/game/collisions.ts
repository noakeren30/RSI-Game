export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const pointInRect = (px: number, py: number, r: Rect, pad = 0): boolean =>
  px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;

export const pointInEllipse = (
  px: number,
  py: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): boolean => ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 < 1;

export const circlesOverlap = (
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number,
): boolean => Math.hypot(ax - bx, ay - by) < ar + br;
