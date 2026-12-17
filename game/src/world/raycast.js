// Vision cones: raycast against cover rectangles, then build a solid polygon.
import { rayField, rayRect, pointInPolygon, segmentCircleHit } from '../engine/geometry.js';

export function buildCone(guard, coverRects) {
  if (guard.state === 'dozes' || guard.coneOn === false) {
    guard.cone = [];
    return guard.cone;
  }
  const steps = 20;
  const half = guard.fov / 2;
  // The origin is the first vertex so the polygon is the full wedge, not just the outer arc.
  const pts = [{ x: guard.x, y: guard.y }];
  for (let i = 0; i <= steps; i++) {
    const a = guard.angle - half + (guard.fov * i) / steps;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let t = Math.min(guard.range, rayField(guard.x, guard.y, dx, dy));
    for (const r of coverRects) {
      const tr = rayRect(guard.x, guard.y, dx, dy, r);
      if (tr < t) t = tr;
    }
    pts.push({ x: guard.x + dx * t, y: guard.y + dy * t });
  }
  guard.cone = pts;
  return pts;
}

export function pointInCone(guard, x, y) {
  if (!guard.cone || guard.cone.length < 3) return false;
  if (guard.state === 'dozes' || guard.coneOn === false) return false;
  return pointInPolygon(x, y, guard.cone);
}

export function smokeBlocks(ax, ay, bx, by, smokeClouds) {
  for (const s of smokeClouds) {
    if (s.t > 0 && segmentCircleHit(ax, ay, bx, by, s.x, s.y, s.radius)) return true;
  }
  return false;
}

export function conePolygonPath(ctx, guard) {
  if (!guard.cone || guard.cone.length < 3) return false;
  ctx.beginPath();
  ctx.moveTo(guard.x, guard.y);
  for (const p of guard.cone) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  return true;
}
