// In-field cues (audio, smoke, noise rings, waiting, messages) and the full-width NEAR MISS strip.
import { FIELD, NEAR_Y, NEAR_H, W } from '../config.js';
import { fillRR, txt, measure, fit, bar } from './canvas.js';
import { noiseLabel } from '../systems/noise.js';

function audioCopy(world) {
  if (world.level.audioCue) return world.level.audioCue.text;
  const hum = world.hum;
  const n = noiseLabel(world);
  if (hum.active) return `skylight hum · masks footsteps · ${hum.remaining.toFixed(1)} s left`;
  if (n.tiles >= 4) return 'your footfalls clatter · hum is off · guards can hear';
  return `your footfalls · ${n.label.toLowerCase()} · hum starts in ${hum.nextIn.toFixed(1)} s`;
}

function drawAudioCue(ctx, world) {
  const pos = world.level.audioCue || { x: 10, y: 424 };
  const text = audioCopy(world);
  const size = 10.5;
  const maxW = 330;
  const shown = fit(ctx, text, maxW - 30, size, '800');
  const w = Math.ceil(measure(ctx, shown, size, '800') + 30);
  const h = 22;
  const x = Math.max(6, Math.min(FIELD.w - w - 6, pos.x));
  const y = Math.max(6, Math.min(FIELD.h - h - 6, pos.y));
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  fillRR(ctx, x, y, w, h, 6, 'rgba(246,252,255,0.96)', '#2a6fb0', 1.3);
  ctx.restore();
  // Sound arcs.
  ctx.save();
  ctx.strokeStyle = '#1f7fe0';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + 11, y + h / 2, 3, -0.8, 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 11, y + h / 2, 6, -0.8, 0.8);
  ctx.stroke();
  ctx.restore();
  txt(ctx, shown, x + 21, y + h / 2 + 0.5, { size, weight: '800', color: '#123a63' });
}

export function drawSmoke(ctx, world) {
  for (const s of world.smoke) {
    const k = Math.max(0, Math.min(1, s.t / s.max));
    const r = s.radius * (1.05 - 0.15 * k);
    ctx.save();
    const g = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, r);
    g.addColorStop(0, `rgba(225,232,244,${0.72 * Math.min(1, k * 2)})`);
    g.addColorStop(0.6, `rgba(190,200,218,${0.48 * Math.min(1, k * 2)})`);
    g.addColorStop(1, 'rgba(170,180,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * k})`;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(s.x, s.y, r * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    txt(ctx, `SMOKE ${s.t.toFixed(1)} s`, s.x, s.y - r * 0.82 - 10, {
      size: 9.5,
      weight: '800',
      color: '#f2f6ff',
      align: 'center',
      shadow: { color: 'rgba(0,0,0,0.8)', blur: 4, y: 1 },
    });
  }
}

function drawNoiseFx(ctx, world) {
  for (const n of world.noiseFx || []) {
    const k = 1 - n.t / n.max;
    const r = 10 + n.radius * k;
    ctx.save();
    ctx.strokeStyle = `rgba(255,245,200,${(1 - k) * 0.65})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const m of world.marbleFx || []) {
    const k = 1 - m.t / m.max;
    ctx.save();
    ctx.fillStyle = '#f7f4ea';
    ctx.strokeStyle = '#26303c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${(1 - k) * 0.8})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 8 + k * 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWaiting(ctx, world) {
  const w = world.waiting;
  if (!w) return;
  const p = world.player;
  const text = `WAITING · ${Math.max(0, w.t).toFixed(1)} s · toll −$44 · guards reset`;
  const size = 10.5;
  const tw = measure(ctx, text, size, '800');
  const pw = Math.ceil(tw + 24);
  const ph = 24;
  const x = Math.max(6, Math.min(FIELD.w - pw - 6, p.x - pw / 2));
  const y = Math.max(6, Math.min(FIELD.h - ph - 6, p.y - 52));
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2;
  fillRR(ctx, x, y, pw, ph, 6, '#fff4d6', '#c27a16', 1.8);
  ctx.restore();
  txt(ctx, text, x + 12, y + ph / 2 + 0.5, { size, weight: '800', color: '#4d2b04' });
}

function drawMessage(ctx, world) {
  const m = world.message;
  if (!m) return;
  const text = typeof m === 'string' ? m : m.text;
  if (!text) return;
  const size = 11;
  const tw = measure(ctx, text, size, '800');
  const pw = Math.ceil(tw + 26);
  const ph = 24;
  const x = (FIELD.w - pw) / 2;
  const y = 464;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2;
  fillRR(ctx, x, y, pw, ph, 6, 'rgba(16,22,32,0.94)', '#ffb347', 1.5);
  ctx.restore();
  txt(ctx, text, x + 13, y + ph / 2 + 0.5, { size, weight: '800', color: '#ffe4b0' });
}

function drawAlarmFlash(ctx, world) {
  const a = world.alarmFlash || 0;
  if (a <= 0.01) return;
  ctx.save();
  ctx.fillStyle = `rgba(255,30,40,${Math.min(0.34, a * 0.34)})`;
  ctx.fillRect(0, 0, FIELD.w, FIELD.h);
  ctx.restore();
  const text = `ALARM — escorted to the door · −$120 · exit sealed ${world.exitSealed.toFixed(1)} s`;
  const size = 13;
  const tw = measure(ctx, text, size, '900');
  const pw = Math.ceil(tw + 34);
  const ph = 36;
  const x = (FIELD.w - pw) / 2;
  const y = 250;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  fillRR(ctx, x, y, pw, ph, 8, 'rgba(120,14,24,0.96)', '#ff8a8a', 2);
  ctx.restore();
  txt(ctx, text, x + 17, y + ph / 2 + 0.5, { size, weight: '900', color: '#ffffff' });
}

export function drawCues(ctx, world) {
  drawNoiseFx(ctx, world);
  drawAudioCue(ctx, world);
  drawWaiting(ctx, world);
  drawMessage(ctx, world);
  drawAlarmFlash(ctx, world);
}

export function drawNearMissStrip(ctx, world) {
  const y = NEAR_Y;
  const h = NEAR_H;
  const nm = world.nearMiss;
  const active = !!(nm && nm.active);
  const alarm = active && nm.alarm;
  const waryPct = Math.round(world.wary * 100);

  // Strip background.
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (alarm) {
    g.addColorStop(0, '#4a0d14');
    g.addColorStop(1, '#2c070c');
  } else if (active) {
    g.addColorStop(0, '#3a2608');
    g.addColorStop(1, '#241704');
  } else {
    g.addColorStop(0, '#141c2a');
    g.addColorStop(1, '#0d131e');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, h);
  ctx.fillStyle = alarm ? '#ff6b6b' : active ? '#ffb347' : '#3a4a63';
  ctx.fillRect(0, y, W, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, y + h - 2, W, 2);

  // Left badge.
  const badge = alarm ? 'ALARM' : 'NEAR MISS';
  const badgeFill = alarm ? '#e53935' : active ? '#ffb347' : '#2b3a52';
  const badgeInk = alarm ? '#ffffff' : active ? '#2a1802' : '#a9b8cf';
  const bw = 96;
  fillRR(ctx, 12, y + 5, bw, 22, 5, badgeFill, null, 0);
  txt(ctx, badge, 12 + bw / 2, y + 16.5, { size: 11.5, weight: '900', color: badgeInk, align: 'center' });

  // Main copy.
  let copy;
  if (alarm) {
    copy = `${nm.guard || 'A guard'} caught you · −$120 · exit sealed ${world.exitSealed.toFixed(1)} s · wary reset to ${waryPct}%`;
  } else if (active) {
    const guard = nm.guard || 'guard';
    if (world.level.coverLevel) {
      copy = `moonpatch saved you · watch is WARY ${waryPct}% · moonpatch closes in ${world.timeToChange.toFixed(1)} s`;
    } else {
      copy = `${guard} lost you · watch is WARY ${waryPct}% · moonpatch closes in ${world.timeToChange.toFixed(1)} s`;
    }
  } else {
    copy = `none yet · stay in the moonpatch or behind cover · watch is WARY ${waryPct}% · moonpatch closes in ${world.timeToChange.toFixed(1)} s`;
  }
  const copySize = 11.5;
  const copyMax = 660;
  const shown = fit(ctx, copy, copyMax, copySize, '800');
  txt(ctx, shown, 120, y + h / 2 + 0.5, {
    size: copySize,
    weight: '800',
    color: alarm ? '#ffe2e2' : active ? '#ffe6bd' : '#c7d3e6',
  });

  // Right: WARY meter with cooling number.
  const rx = 792;
  const rw = 220;
  const label = `WARY ${waryPct}% · cooling ${(0.0967 * 100).toFixed(1)}%/s when hidden`;
  txt(ctx, fit(ctx, label, rw, 9.5, '800'), rx, y + 10, {
    size: 9.5,
    weight: '800',
    color: alarm ? '#ffb3b3' : active ? '#ffd28a' : '#9fb0c8',
  });
  const fillCol = waryPct >= 70 ? '#ff5a4a' : waryPct >= 40 ? '#ffb347' : '#35d98a';
  bar(ctx, rx, y + 18, rw, 8, world.wary, fillCol, 'rgba(255,255,255,0.14)', 4);
  // Tick at 100% alarm threshold.
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(rx + rw - 1.5, y + 16, 2, 12);
}
