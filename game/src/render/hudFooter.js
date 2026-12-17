// Footer bands: priced tools + arithmetic, controls, and the gallery route strip.
import {
  W, FOOTER_Y, FOOTER_H, CONTROLS_Y, CONTROLS_H, ROUTE_Y, ROUTE_H,
  C, LEVEL_COUNT, CYCLES_PER_GALLERY, GALLERY_COUNT,
} from '../config.js';
import { fillRR, txt, measure, fit } from './canvas.js';
import { PRICES } from '../systems/tricks.js';

function band(ctx, y, h, fill, topLine) {
  ctx.fillStyle = fill;
  ctx.fillRect(0, y, W, h);
  ctx.fillStyle = topLine;
  ctx.fillRect(0, y, W, 1.5);
}

function toolPill(ctx, x, y, key, label, active) {
  const text = `${key} ${label}`;
  const size = 9.0;
  const tw = measure(ctx, text, size, '800');
  const w = Math.ceil(tw + 14);
  fillRR(ctx, x, y, w, 18, 5, active ? '#ffd24a' : 'rgba(255,255,255,0.07)', active ? '#8a5a08' : 'rgba(140,165,200,0.45)', 1.2);
  txt(ctx, text, x + 7, y + 9.5, { size, weight: '800', color: active ? '#2a1a02' : '#e7edf7' });
  return w;
}

function keycap(ctx, x, y, key, label) {
  const ks = 9;
  const kw = Math.ceil(measure(ctx, key, ks, '900') + 10);
  fillRR(ctx, x, y, kw, 17, 4, '#1b2a40', '#4a6285', 1.2);
  txt(ctx, key, x + kw / 2, y + 9, { size: ks, weight: '900', color: '#ffe6a8', align: 'center' });
  const lx = x + kw + 5;
  txt(ctx, label, lx, y + 9, { size: 9.3, weight: '700', color: '#c7d3e6' });
  return kw + 5 + measure(ctx, label, 9.3, '700');
}

export function drawFooter(ctx, world, progress) {
  const level = world.level;
  const value = level.steal.value;
  const take = Math.max(0, value - world.toll);

  // Priced tools + active-tool rule + arithmetic.
  band(ctx, FOOTER_Y, FOOTER_H, '#0c131f', C.headerLine);
  txt(ctx, 'TOOLS', 12, FOOTER_Y + 13, { size: 9, weight: '800', color: C.muted, spacing: 0.6 });
  const active = world.activeTool;
  const pills = [
    ['1', `MARBLE ×${world.marbles} $${PRICES.marble}`, active === 'marble'],
    ['2', `SMOKE ×${world.smokeCount} $${PRICES.smoke}`, active === 'smoke'],
    ['3', `BELL $0 · wary +20%`, active === 'bell'],
    ['SPACE', `WAIT $${PRICES.wait}`, !!world.waiting],
    ['E', `STEAL/EXIT · pick ×${world.pick} $${PRICES.pick}`, false],
  ];
  let px = 56;
  for (const [k, label, on] of pills) {
    const w = toolPill(ctx, px, FOOTER_Y + 4, k, label, on);
    px += w + 5;
  }
  const activeCopy = active === 'marble'
    ? 'ACTIVE: MARBLE — click field to throw · lure 4 tiles'
    : active === 'smoke'
      ? 'ACTIVE: SMOKE — click field to drop · blocks sight 5 s'
      : 'ACTIVE: BELL — click field or B · freezes moon clock 6 s';
  txt(ctx, fit(ctx, activeCopy, W - px - 20, 9.3, '800'), W - 12, FOOTER_Y + 13, {
    size: 9.3,
    weight: '800',
    color: '#ffe6a8',
    align: 'right',
  });
  // Arithmetic line.
  const arith = `TAKE = $${value.toLocaleString('en-US')} idol − $${world.toll} toll = $${take.toLocaleString('en-US')}`;
  txt(ctx, arith, 12, FOOTER_Y + 28, { size: 9.8, weight: '900', color: '#ffd24a' });
  const aw = measure(ctx, arith, 9.8, '900');
  txt(ctx, `· WAIT $${PRICES.wait} · MARBLE $${PRICES.marble} · SMOKE $${PRICES.smoke} · PICK $${PRICES.pick} · ALARM $${PRICES.alarm} · near miss free`, 12 + aw + 8, FOOTER_Y + 28, {
    size: 9.3,
    weight: '700',
    color: '#9fb0c8',
  });

  // Controls band.
  band(ctx, CONTROLS_Y, CONTROLS_H, '#0a111c', 'rgba(120,150,190,0.22)');
  const controls = [
    ['WASD', 'move'],
    ['SHIFT', 'dash · loud'],
    ['SPACE', 'wait $44'],
    ['Q', 'marble'],
    ['F', 'smoke'],
    ['B', 'fire bell'],
    ['E', 'steal / exit'],
    ['1/2/3', 'select tool'],
    ['CLICK', 'throw tool'],
    ['TAB', 'almanac'],
    ['P', 'pause'],
  ];
  let cx = 12;
  const cy = CONTROLS_Y + 7;
  for (const [k, label] of controls) {
    const w = keycap(ctx, cx, cy, k, label);
    cx += w + 9;
  }

  // Route strip.
  band(ctx, ROUTE_Y, ROUTE_H, '#0c131f', C.headerLine);
  txt(ctx, 'ROUTE', 12, ROUTE_Y + 12, { size: 9, weight: '800', color: C.muted, spacing: 0.6 });
  txt(ctx, `GALLERY ${String(level.galleryIndex + 1).padStart(2, '0')}/${GALLERY_COUNT} · CYCLE ${level.cycle + 1}/${CYCLES_PER_GALLERY}`, 12, ROUTE_Y + 25, {
    size: 9.3,
    weight: '800',
    color: '#e7edf7',
  });
  // Cycle pips for this gallery.
  const pipX = 190;
  const pipY = ROUTE_Y + 18;
  for (let c = 0; c < CYCLES_PER_GALLERY; c++) {
    const id = level.galleryIndex * CYCLES_PER_GALLERY + c;
    const isCur = c === level.cycle;
    const done = !!(progress && progress.best && progress.best[String(id)]);
    const x = pipX + c * 22;
    ctx.fillStyle = done ? '#19b862' : isCur ? '#ffd24a' : 'rgba(255,255,255,0.13)';
    ctx.strokeStyle = isCur ? '#fff6d2' : 'rgba(140,165,200,0.5)';
    ctx.lineWidth = isCur ? 1.8 : 1;
    ctx.beginPath();
    ctx.arc(x, pipY, isCur ? 6.5 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    txt(ctx, String(c + 1), x, pipY + 0.5, {
      size: 7.5,
      weight: '900',
      color: done ? '#ffffff' : isCur ? '#2a1a02' : '#9fb0c8',
      align: 'center',
    });
  }
  const pathText = `${level.galleryName} → ${level.steal.label} ${level.steal.tag} → EXIT → S ≥ 82`;
  txt(ctx, fit(ctx, pathText, 430, 10, '800'), 384, ROUTE_Y + 18, { size: 10, weight: '800', color: '#fff6e2' });
  const best = progress && progress.best ? progress.best[String(level.id)] : null;
  const nextId = Math.min(LEVEL_COUNT - 1, level.id + 1);
  const right = best
    ? `BEST ${best.letter} ${best.score} · ${best.medals}/3 medals · NEXT ${String(nextId + 1).padStart(3, '0')}`
    : `UNPLAYED · NEXT ${String(nextId + 1).padStart(3, '0')}`;
  txt(ctx, fit(ctx, right, 220, 9.3, '800'), W - 12, ROUTE_Y + 18, {
    size: 9.3,
    weight: '800',
    color: best ? '#6ff0a5' : '#ffd28a',
    align: 'right',
  });
}
