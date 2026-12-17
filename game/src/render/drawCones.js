// Solid saturated red vision cones. No dashes, no faint fills.
import { C } from '../config.js';

export function drawCones(ctx, world) {
  for (const g of world.guards) {
    if (!g.cone || g.cone.length < 3) continue;
    if (g.state === 'dozes' || g.coneOn === false) continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    for (const p of g.cone) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fillStyle = C.coneAlpha >= 0.8 ? 'rgba(255,30,30,0.88)' : `rgba(255,30,30,${C.coneAlpha})`;
    ctx.fill();
    // Hot inner edge makes the cone read as a raycast volume, not a flat triangle.
    const grad = ctx.createRadialGradient(g.x, g.y, 8, g.x, g.y, g.range);
    grad.addColorStop(0, 'rgba(255,120,90,0.34)');
    grad.addColorStop(0.55, 'rgba(255,40,30,0.10)');
    grad.addColorStop(1, 'rgba(255,20,20,0)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#ff9382';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }
}
