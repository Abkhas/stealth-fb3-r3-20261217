// The player figure and the explicit HIDDEN / EXPOSED / SEEN pill.
import { FIELD } from '../config.js';
import { fillRR, txt, measure, fit } from './canvas.js';

function pillCopy(world) {
  const p = world.player;
  if (world.seenBy) {
    return { text: `SEEN by ${world.seenBy} · ${Math.round(world.wary * 100)}%`, tone: 'seen' };
  }
  if (p.inMoonpatch) {
    return { text: `HIDDEN · in moonpatch · ${world.timeToChange.toFixed(1)} s left`, tone: 'hidden' };
  }
  if (p.cover) {
    return { text: `HIDDEN · behind ${p.cover.toLowerCase()}`, tone: 'hidden' };
  }
  return { text: 'EXPOSED · no cover', tone: 'exposed' };
}

const TONES = {
  hidden: { fill: '#f4fff6', border: '#0f8a45', dot: '#12c95f', ink: '#0b3d22' },
  seen: { fill: '#fff4f2', border: '#b3261e', dot: '#e53935', ink: '#5c120e' },
  exposed: { fill: '#fff9ec', border: '#b06a12', dot: '#e59a1c', ink: '#4c2c05' },
};

export function drawPlayer(ctx, world) {
  const p = world.player;
  const t = world.runTime || 0;

  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 12, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Moonpatch halo.
  if (p.inMoonpatch) {
    ctx.strokeStyle = `rgba(120,235,255,${0.55 + 0.25 * Math.sin(t * 6)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dash streaks.
  if (p.dashing || world.dashFx > 0.05) {
    ctx.strokeStyle = `rgba(255,240,190,${Math.min(1, world.dashFx * 2)})`;
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      const ox = -Math.cos(p.angle) * 18 + Math.cos(p.angle + Math.PI / 2) * i * 7;
      const oy = -Math.sin(p.angle) * 18 + Math.sin(p.angle + Math.PI / 2) * i * 7;
      ctx.beginPath();
      ctx.moveTo(p.x + ox, p.y + oy);
      ctx.lineTo(p.x + ox * 1.6, p.y + oy * 1.6);
      ctx.stroke();
    }
  }

  // Cloak.
  ctx.beginPath();
  ctx.arc(p.x, p.y, 11.5, 0, Math.PI * 2);
  ctx.fillStyle = '#24324f';
  ctx.fill();
  ctx.strokeStyle = '#fff0bf';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Shoulder / satchel.
  ctx.beginPath();
  ctx.arc(p.x - 5, p.y + 5, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#c98a35';
  ctx.fill();
  ctx.strokeStyle = '#5d3b10';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Hood and face.
  ctx.beginPath();
  ctx.arc(p.x, p.y - 7, 7.2, 0, Math.PI * 2);
  ctx.fillStyle = '#2f4066';
  ctx.fill();
  ctx.strokeStyle = '#fff0bf';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(p.angle) * 2.4, p.y - 6 + Math.sin(p.angle) * 1.8, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c9a0';
  ctx.fill();
  ctx.fillStyle = '#1b2230';
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(p.angle) * 3.6 - 1.2, p.y - 6.5 + Math.sin(p.angle) * 2, 1, 0, Math.PI * 2);
  ctx.arc(p.x + Math.cos(p.angle) * 3.6 + 1.4, p.y - 6.5 + Math.sin(p.angle) * 2, 1, 0, Math.PI * 2);
  ctx.fill();

  // Facing notch.
  ctx.strokeStyle = '#ffe08a';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(p.angle) * 12, p.y + Math.sin(p.angle) * 12);
  ctx.lineTo(p.x + Math.cos(p.angle) * 17, p.y + Math.sin(p.angle) * 17);
  ctx.stroke();

  // Stolen relic glint.
  if (world.stolen) {
    ctx.fillStyle = '#ffd45e';
    ctx.strokeStyle = '#6b3f0e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(p.x + 8, p.y - 10, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Explicit state pill.
  const copy = pillCopy(world);
  const tone = TONES[copy.tone];
  const size = 10.5;
  const tw = measure(ctx, copy.text, size, '800');
  const w = Math.ceil(tw + 30);
  const h = 22;
  let px;
  let py;
  if (world.level.playerPillPos) {
    px = world.level.playerPillPos.x;
    py = world.level.playerPillPos.y;
  } else {
    px = Math.max(6, Math.min(FIELD.w - w - 6, p.x - w / 2));
    py = p.y > 348 ? p.y - 46 : p.y + 24;
    if (py < 6) py = 6;
    if (py > FIELD.h - h - 6) py = FIELD.h - h - 6;
  }
  px = Math.max(6, Math.min(FIELD.w - w - 6, px));
  py = Math.max(6, Math.min(FIELD.h - h - 6, py));

  // Connector.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,250,240,0.6)';
  ctx.lineWidth = 1.2;
  const cx = Math.max(px, Math.min(p.x, px + w));
  const cy = Math.max(py, Math.min(p.y, py + h));
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2;
  fillRR(ctx, px, py, w, h, 6, tone.fill, tone.border, 1.6);
  ctx.restore();
  ctx.fillStyle = tone.dot;
  ctx.beginPath();
  ctx.arc(px + 11, py + h / 2, 4.2, 0, Math.PI * 2);
  ctx.fill();
  txt(ctx, fit(ctx, copy.text, w - 26, size, '800'), px + 19, py + h / 2 + 0.5, {
    size,
    weight: '800',
    color: tone.ink,
  });
}
