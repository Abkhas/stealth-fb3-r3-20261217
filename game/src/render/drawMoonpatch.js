// The moving safe band, its dashed next-lane ghost, countdown pill and leader.
import { FIELD, C } from '../config.js';
import { laneLine, inLane, bandCoord } from '../world/moonpatch.js';
import { fillRR, txt, measure } from './canvas.js';

function bandCorners(band, lane, halfWidth, pad = 900) {
  const l = laneLine(band, lane, pad);
  const nx = band.nx;
  const ny = band.ny;
  return [
    { x: l.ax + nx * halfWidth, y: l.ay + ny * halfWidth },
    { x: l.bx + nx * halfWidth, y: l.by + ny * halfWidth },
    { x: l.bx - nx * halfWidth, y: l.by - ny * halfWidth },
    { x: l.ax - nx * halfWidth, y: l.ay - ny * halfWidth },
  ];
}

function tracePoly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

function clampToField(p, pad = 6) {
  return {
    x: Math.max(pad, Math.min(FIELD.w - pad, p.x)),
    y: Math.max(pad, Math.min(FIELD.h - pad, p.y)),
  };
}

export function drawMoonpatch(ctx, world) {
  const band = world.level.band;
  const st = world.bandState;
  const hw = band.halfWidth;
  const current = bandCorners(band, st.currentLane, hw);
  const next = bandCorners(band, st.nextLane, hw);

  // Next lane ghost: dashed outline + faint blue wash.
  ctx.save();
  tracePoly(ctx, next);
  ctx.fillStyle = 'rgba(111,234,255,0.11)';
  ctx.fill();
  ctx.setLineDash([9, 7]);
  ctx.lineDashOffset = -((world.moonClock * 14) % 16);
  ctx.strokeStyle = 'rgba(111,234,255,0.82)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Current lane: broad deep-blue band with a bright cyan rim.
  const p0 = { x: band.nx * (st.currentLane - hw), y: band.ny * (st.currentLane - hw) };
  const p1 = { x: band.nx * (st.currentLane + hw), y: band.ny * (st.currentLane + hw) };
  const grad = ctx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
  grad.addColorStop(0, '#07264f');
  grad.addColorStop(0.5, '#0d3d78');
  grad.addColorStop(1, '#07264f');

  ctx.save();
  ctx.shadowColor = 'rgba(111,234,255,0.55)';
  ctx.shadowBlur = 18;
  tracePoly(ctx, current);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  tracePoly(ctx, current);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  // Subtle inner bands and drifting moon flecks.
  for (const offset of [-34, 0, 34]) {
    const l = laneLine(band, st.currentLane + offset, 900);
    ctx.beginPath();
    ctx.moveTo(l.ax, l.ay);
    ctx.lineTo(l.bx, l.by);
    ctx.strokeStyle = offset === 0 ? 'rgba(111,234,255,0.16)' : 'rgba(111,234,255,0.07)';
    ctx.lineWidth = offset === 0 ? 2 : 1;
    ctx.stroke();
  }
  const dirX = -band.ny;
  const dirY = band.nx;
  for (let i = 0; i < 14; i++) {
    const along = ((i * 97 + world.moonClock * 18) % 900) - 450;
    const across = (((i * 53) % 100) / 100 - 0.5) * (hw * 1.5);
    const cx = band.nx * st.currentLane + dirX * along + band.nx * across;
    const cy = band.ny * st.currentLane + dirY * along + band.ny * across;
    if (cx < -10 || cx > FIELD.w + 10 || cy < -10 || cy > FIELD.h + 10) continue;
    ctx.fillStyle = `rgba(190,245,255,${0.10 + (i % 3) * 0.05})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.3 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Bright rim lines.
  for (const edge of [st.currentLane - hw, st.currentLane + hw]) {
    const l = laneLine(band, edge, 900);
    ctx.save();
    ctx.shadowColor = C.moonRim;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(l.ax, l.ay);
    ctx.lineTo(l.bx, l.by);
    ctx.strokeStyle = C.moonRim;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(l.ax, l.ay);
    ctx.lineTo(l.bx, l.by);
    ctx.strokeStyle = 'rgba(235,255,255,0.9)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Ghost label with a dashed leader into the next band.
  const gl = world.level.ghostLabelPos || { x: 500, y: 340 };
  const ghostText = `NEXT MOONPATCH · ${st.timeToChange.toFixed(1)} s`;
  const tw = measure(ctx, ghostText, 11, '800');
  const gw = Math.ceil(tw + 26);
  const gh = 26;
  const gx = Math.max(6, Math.min(FIELD.w - gw - 6, gl.x));
  const gy = Math.max(6, Math.min(FIELD.h - gh - 6, gl.y));

  const proj = bandCoord(band, gx + gw / 2, gy + gh / 2);
  const delta = st.nextLane - proj;
  let target = clampToField({
    x: gx + gw / 2 + band.nx * delta,
    y: gy + gh / 2 + band.ny * delta,
  });
  if (!inLane(band, st.nextIndex, target.x, target.y, 6)) {
    target = clampToField({ x: 700, y: 400 });
  }
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = 'rgba(111,234,255,0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(gx + gw - 10, gy + gh);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(111,234,255,0.95)';
  ctx.beginPath();
  ctx.arc(target.x, target.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  fillRR(ctx, gx, gy, gw, gh, 6, 'rgba(6,18,36,0.94)', 'rgba(111,234,255,0.9)', 1.5);
  ctx.restore();
  txt(ctx, ghostText, gx + 13, gy + gh / 2 + 0.5, {
    size: 11,
    weight: '800',
    color: '#a8f4ff',
  });

  // In-scene countdown pill.
  const cp = world.level.countdownPos || { x: 330, y: 420 };
  const cText = `MOONPATCH CLOSES IN ${st.timeToChange.toFixed(1)} s`;
  const cw = Math.ceil(measure(ctx, cText, 11.5, '800') + 30);
  const ch = 28;
  const cx = Math.max(6, Math.min(FIELD.w - cw - 6, cp.x));
  const cy = Math.max(6, Math.min(FIELD.h - ch - 6, cp.y));
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  fillRR(ctx, cx, cy, cw, ch, 7, 'rgba(8,16,30,0.95)', '#ffb347', 1.8);
  ctx.restore();
  // Small clock glyph.
  ctx.save();
  ctx.strokeStyle = '#ffd24a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx + 15, cy + ch / 2, 6.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 15, cy + ch / 2 - 4);
  ctx.lineTo(cx + 15, cy + ch / 2);
  ctx.lineTo(cx + 18.5, cy + ch / 2 + 1.5);
  ctx.stroke();
  ctx.restore();
  txt(ctx, cText, cx + 27, cy + ch / 2 + 0.5, {
    size: 11.5,
    weight: '800',
    color: '#ffe8bd',
  });
}
