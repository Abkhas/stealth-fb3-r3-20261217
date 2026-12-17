// Full-width header: level/name, objective, wary/alarm, timer/par, loot and take.
import { W, H, HEADER_H, C, FONT, LEVEL_COUNT } from '../config.js';
import { txt, fit } from './canvas.js';
import { fmtTime } from '../systems/scoring.js';

function divider(ctx, x) {
  ctx.fillStyle = 'rgba(120,150,190,0.22)';
  ctx.fillRect(x, 8, 1, HEADER_H - 16);
}

export function drawHeader(ctx, world) {
  const level = world.level;
  ctx.fillStyle = C.header;
  ctx.fillRect(0, 0, W, HEADER_H);
  const g = ctx.createLinearGradient(0, 0, 0, HEADER_H);
  g.addColorStop(0, 'rgba(80,120,180,0.12)');
  g.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HEADER_H);
  ctx.fillStyle = C.headerLine;
  ctx.fillRect(0, HEADER_H - 2, W, 2);

  // Level / gallery name.
  txt(ctx, `LEVEL ${String(level.number).padStart(3, '0')} / ${LEVEL_COUNT}`, 12, 10, {
    size: 9,
    weight: '800',
    color: C.muted,
    spacing: 0.6,
  });
  txt(ctx, fit(ctx, level.galleryName, 250, 18, '700', FONT.display), 12, 24.5, {
    size: 18,
    weight: '700',
    family: FONT.display,
    color: '#fff6e2',
  });
  txt(ctx, `Cycle ${level.cycle + 1} of 8 · ${level.wing}`, 12, 38, {
    size: 9.5,
    weight: '700',
    color: C.dim,
  });
  divider(ctx, 280);

  // Objective.
  txt(ctx, 'OBJECTIVE', 292, 10, { size: 9, weight: '800', color: C.muted, spacing: 0.6 });
  const steal = level.steal;
  const obj = world.stolen
    ? 'Relic secured — reach the green EXIT'
    : `Steal ${steal.label} (${steal.tag}) → EXIT`;
  txt(ctx, fit(ctx, obj, 292, 12.5, '800'), 292, 24.5, {
    size: 12.5,
    weight: '800',
    color: world.stolen ? '#6ff0a5' : '#fff6e2',
  });
  txt(ctx, `Pick ${world.pick} auto-silences steal · alarm costs $120 · exit seals 4 s`, 292, 38, {
    size: 9.5,
    weight: '700',
    color: C.dim,
  });
  divider(ctx, 596);

  // Wary / alarm.
  const waryPct = Math.round(world.wary * 100);
  const waryCol = waryPct >= 70 ? '#ff6b5e' : waryPct >= 40 ? '#ffc266' : '#6ff0a5';
  txt(ctx, 'WATCH', 608, 10, { size: 9, weight: '800', color: C.muted, spacing: 0.6 });
  txt(ctx, `WARY ${waryPct}%`, 608, 24.5, { size: 18, weight: '900', color: waryCol });
  txt(ctx, `ALARM ${world.alarmCount || 0} · near miss ${world.nearMissCount || 0}`, 608, 38, {
    size: 9.2,
    weight: '700',
    color: C.dim,
  });
  divider(ctx, 728);

  // Timer / par.
  txt(ctx, 'TIME / PAR', 740, 10, { size: 9, weight: '800', color: C.muted, spacing: 0.6 });
  const over = world.runTime > level.par;
  txt(ctx, `${fmtTime(world.runTime)} / ${fmtTime(level.par)}`, 740, 24.5, {
    size: 17,
    weight: '900',
    color: over ? '#ffb347' : '#fff6e2',
  });
  txt(ctx, over ? `over par by ${fmtTime(world.runTime - level.par)}` : `${fmtTime(level.par - world.runTime)} under par`, 740, 38, {
    size: 9.5,
    weight: '700',
    color: over ? '#ffb347' : '#6ff0a5',
  });
  divider(ctx, 850);

  // Loot.
  const value = steal.value;
  const take = Math.max(0, value - world.toll);
  txt(ctx, 'LOOT', 862, 10, { size: 9, weight: '800', color: C.muted, spacing: 0.6 });
  txt(ctx, `$${value.toLocaleString('en-US')}`, 862, 24.5, { size: 18, weight: '900', color: '#ffd24a' });
  txt(ctx, `toll −$${world.toll} · take $${take.toLocaleString('en-US')}`, 862, 38, {
    size: 9.5,
    weight: '700',
    color: world.toll > 0 ? '#ffcf8a' : '#6ff0a5',
  });
}
