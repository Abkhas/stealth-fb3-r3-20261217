// Warm stone gallery floor with tile joints, moon glints and a soft vignette.
import { FIELD, C } from '../config.js';

export function drawFloor(ctx, world) {
  const { w, h } = FIELD;
  const floor = world.level.floor || { base: C.floor, alt: C.floorAlt, line: C.floorLine, glint: C.floorGlint };
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, floor.glint || '#8d7659');
  g.addColorStop(0.35, floor.base || '#7b654c');
  g.addColorStop(1, '#5f4c39');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const tile = 46;
  for (let ty = 0; ty < h; ty += tile) {
    for (let tx = 0; tx < w; tx += tile) {
      const alt = (Math.floor(tx / tile) + Math.floor(ty / tile)) % 2 === 0;
      ctx.fillStyle = alt ? 'rgba(255,238,205,0.035)' : 'rgba(20,12,6,0.04)';
      ctx.fillRect(tx, ty, tile, tile);
    }
  }
  ctx.strokeStyle = 'rgba(48,34,22,0.38)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += tile) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += tile) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }

  // Scuffs and moonlit flecks keep the stone from looking flat.
  const flecks = [
    [92, 64, 26], [188, 300, 18], [320, 86, 30], [420, 250, 22],
    [610, 360, 34], [688, 430, 20], [270, 260, 16], [84, 432, 24],
    [560, 70, 18], [360, 410, 24], [470, 300, 14], [700, 180, 22],
  ];
  for (const [x, y, r] of flecks) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(255,236,200,0.10)');
    rg.addColorStop(1, 'rgba(255,236,200,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const v = ctx.createRadialGradient(w * 0.48, h * 0.42, 130, w * 0.5, h * 0.5, 560);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(0.72, 'rgba(4,8,16,0.16)');
  v.addColorStop(1, 'rgba(3,6,12,0.52)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}
