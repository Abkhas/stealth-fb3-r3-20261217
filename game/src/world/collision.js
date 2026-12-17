// Axis-separated circle movement against cover rectangles and the gallery walls.
import { FIELD, FIELD_MARGIN } from '../config.js';
import { circleRect } from '../engine/geometry.js';

export function collidesAny(x, y, radius, rects) {
  if (x - radius < FIELD_MARGIN || x + radius > FIELD.w - FIELD_MARGIN) return true;
  if (y - radius < FIELD_MARGIN || y + radius > FIELD.h - FIELD_MARGIN) return true;
  for (const r of rects) {
    if (circleRect(x, y, radius, r)) return true;
  }
  return false;
}

export function moveCircle(entity, dx, dy, radius, rects) {
  let moved = false;
  const nx = entity.x + dx;
  if (!collidesAny(nx, entity.y, radius, rects)) {
    entity.x = nx;
    moved = moved || Math.abs(dx) > 1e-6;
  }
  const ny = entity.y + dy;
  if (!collidesAny(entity.x, ny, radius, rects)) {
    entity.y = ny;
    moved = moved || Math.abs(dy) > 1e-6;
  }
  entity.x = Math.max(FIELD_MARGIN + radius, Math.min(FIELD.w - FIELD_MARGIN - radius, entity.x));
  entity.y = Math.max(FIELD_MARGIN + radius, Math.min(FIELD.h - FIELD_MARGIN - radius, entity.y));
  return moved;
}

export function coverRects(level) {
  return level.cover.map((c) => ({ x: c.x, y: c.y, w: c.w, h: c.h }));
}

export function nearestCover(level, x, y, maxDist = 40) {
  let best = null;
  let bestD = maxDist;
  for (const c of level.cover) {
    const nx = Math.max(c.x, Math.min(x, c.x + c.w));
    const ny = Math.max(c.y, Math.min(y, c.y + c.h));
    const d = Math.hypot(x - nx, y - ny);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}
