// Cover objects: real blockers with kind, label, shape and palette.
import { COVER_BY_ID } from '../data/coverKinds.js';

export function makeCover(kindId, x, y, w, h) {
  const kind = COVER_BY_ID[kindId];
  return {
    id: kindId,
    kind: kindId,
    label: kind.label,
    fill: kind.fill,
    trim: kind.trim,
    dark: kind.dark,
    shape: kind.shape,
    x,
    y,
    w,
    h,
  };
}

export function coverList(specs) {
  return specs.map((s) => makeCover(s.kind, s.x, s.y, s.w, s.h));
}

export function coverAt(level, x, y) {
  for (const c of level.cover) {
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return c;
  }
  return null;
}

export function coverBounds(level) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const c of level.cover) {
    minX = Math.min(minX, c.x);
    minY = Math.min(minY, c.y);
    maxX = Math.max(maxX, c.x + c.w);
    maxY = Math.max(maxY, c.y + c.h);
  }
  return { minX, minY, maxX, maxY };
}
