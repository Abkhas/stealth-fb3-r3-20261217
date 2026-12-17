// Right rail: WATCH card, forecast, priced NEXT MOVE triple, footfall, loot, roster, campaign and legend.
import { RAIL, C, LEVEL_COUNT, MEDAL_COUNT, COVER_KIND_COUNT } from '../config.js';
import { fillRR, drawPanel, txt, fit, measure, bar } from './canvas.js';
import { forecastRows, situationText, nextMoveOptions } from '../systems/forecast.js';
import { noiseLabel } from '../systems/noise.js';
import { clearedCount, totalMedals } from '../engine/save.js';

const X = RAIL.x + 8;
const WD = RAIL.w - 16;

function panel(ctx, y, h) {
  drawPanel(ctx, X, y, WD, h, { fill: C.railPanel, stroke: C.railLine, r: 8 });
}

function title(ctx, text, x, y, color = C.muted) {
  txt(ctx, text, x, y, { size: 9, weight: '800', color, spacing: 0.6 });
}

function wrap(ctx, text, maxW, size, weight, maxLines = 2) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (measure(ctx, test, size, weight) <= maxW) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines) {
    const joined = lines.join(' ');
    if (joined.length < text.length) lines[maxLines - 1] = fit(ctx, lines[maxLines - 1] + '…', maxW, size, weight);
  }
  return lines;
}

function watchState(world) {
  if (world.finished) return { state: 'ESCAPED', tone: '#6ff0a5', sub: 'moon door cleared' };
  if (world.waiting) return { state: 'WAITING', tone: '#ffc266', sub: `guards reset in ${Math.max(0, world.waiting.t).toFixed(1)} s` };
  if (world.seenBy) return { state: 'SEEN', tone: '#ff6b5e', sub: `seen by ${world.seenBy} · break line of sight` };
  const p = world.player;
  if (p.inMoonpatch) return { state: 'HIDDEN', tone: '#0b7a3c', sub: `in moonpatch · ${world.timeToChange.toFixed(1)} s left` };
  if (p.cover) return { state: 'HIDDEN', tone: '#0b7a3c', sub: `behind ${p.cover.toLowerCase()}` };
  return { state: 'EXPOSED', tone: '#a35a08', sub: 'no cover · get to the moonpatch' };
}

function drawWatch(ctx, world, y) {
  const h = 64;
  panel(ctx, y, h);
  const st = watchState(world);
  const waryPct = Math.round(world.wary * 100);
  title(ctx, 'WATCH', X + 10, y + 11, C.muted);
  txt(ctx, `WARY ${waryPct}% · cooling ${(0.0967 * 100).toFixed(1)}%/s`, X + WD - 10, y + 11, {
    size: 9,
    weight: '800',
    color: '#ffcf8a',
    align: 'right',
  });
  txt(ctx, st.state, X + 10, y + 29, { size: 20, weight: '900', color: st.tone });
  txt(ctx, fit(ctx, st.sub, WD - 20, 10.2, '800'), X + 10, y + 42, {
    size: 10.2,
    weight: '800',
    color: '#e7edf7',
  });
  const reason = situationText(world);
  const lines = wrap(ctx, reason, WD - 20, 9.2, '700', 1);
  txt(ctx, lines[0] || '', X + 10, y + 53, { size: 9.2, weight: '700', color: '#9fb0c8' });
  const waryCol = waryPct >= 70 ? '#ff6b5e' : waryPct >= 40 ? '#ffc266' : '#35d98a';
  bar(ctx, X + 10, y + 58, WD - 20, 4, world.wary, waryCol, 'rgba(255,255,255,0.12)', 2);
}

function drawForecast(ctx, world, y) {
  const h = 100;
  panel(ctx, y, h);
  title(ctx, 'FORECAST · NEXT 6 SECONDS', X + 10, y + 11);
  const rows = forecastRows(world);
  const cols = { amber: '#ffc266', cyan: '#8ceeff', red: '#ff8a7a', green: '#6ff0a5', dim: '#9fb0c8' };
  rows.forEach((r, i) => {
    const ry = y + 25 + i * 15.5;
    ctx.fillStyle = cols[r.tone] || '#fff';
    ctx.beginPath();
    ctx.arc(X + 14, ry, 2.8, 0, Math.PI * 2);
    ctx.fill();
    txt(ctx, fit(ctx, r.label, 178, 10.2, '700'), X + 22, ry + 0.5, { size: 10.2, weight: '700', color: '#e7edf7' });
    txt(ctx, `${r.value.toFixed(1)} ${r.unit}`, X + WD - 10, ry + 0.5, {
      size: 11,
      weight: '900',
      color: cols[r.tone] || '#fff',
      align: 'right',
    });
    if (i < rows.length - 1) {
      ctx.fillStyle = 'rgba(120,150,190,0.16)';
      ctx.fillRect(X + 10, ry + 7.5, WD - 20, 1);
    }
  });
  const exitT = world.exitSealed > 0 ? `${world.exitSealed.toFixed(1)} s` : 'open';
  const memGuard = world.guards.reduce((a, b) => ((b.memory || 0) > (a.memory || 0) ? b : a), world.guards[0]);
  const onsite = `ON SITE · bell freeze ${world.bellFreeze.toFixed(1)} s · exit ${exitT} · ${memGuard.name} memory +${memGuard.memory || 0}`;
  txt(ctx, fit(ctx, onsite, WD - 20, 8.6, '700'), X + 10, y + 90, { size: 8.6, weight: '700', color: C.dim });
}

function drawNextMove(ctx, world, y) {
  const h = 74;
  panel(ctx, y, h);
  title(ctx, 'NEXT MOVE · PRICED', X + 10, y + 11, '#ffd24a');
  const opts = nextMoveOptions(world);
  const toneCol = { good: '#6ff0a5', warn: '#ffc266', bad: '#ff8a7a' };
  const toneBg = { good: 'rgba(25,184,98,0.10)', warn: 'rgba(255,179,71,0.10)', bad: 'rgba(255,107,94,0.10)' };
  opts.forEach((o, i) => {
    const ry = y + 21 + i * 17.5;
    const col = toneCol[o.tone];
    fillRR(ctx, X + 6, ry - 1, WD - 12, 16.5, 4, toneBg[o.tone], null, 0);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(X + 15, ry + 7, 6.5, 0, Math.PI * 2);
    ctx.fill();
    txt(ctx, String(o.n), X + 15, ry + 7.5, { size: 8.5, weight: '900', color: '#0c131f', align: 'center' });
    txt(ctx, o.title, X + 26, ry + 5, { size: 8.8, weight: '900', color: '#f4eddf' });
    txt(ctx, o.detail, X + 26, ry + 13, { size: 8.2, weight: '700', color: '#9fb0c8' });
    txt(ctx, fit(ctx, o.price, 108, 8.2, '800'), X + WD - 8, ry + 9, { size: 8.2, weight: '800', color: col, align: 'right' });
  });
}

function drawFootfall(ctx, world, y) {
  const h = 42;
  panel(ctx, y, h);
  title(ctx, 'FOOTFALL & NOISE', X + 10, y + 10);
  const n = noiseLabel(world);
  const col = n.tiles >= 4 ? '#ff6b5e' : n.tiles >= 2 ? '#ffc266' : '#6ff0a5';
  txt(ctx, n.label, X + 10, y + 24, { size: 13, weight: '900', color: col });
  txt(ctx, fit(ctx, n.detail, WD - 84, 9.2, '700'), X + 10, y + 35, { size: 9.2, weight: '700', color: C.muted });
  for (let i = 0; i < 4; i++) {
    const on = i < n.tiles;
    ctx.fillStyle = on ? col : 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.arc(X + WD - 46 + i * 10, y + 23, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  txt(ctx, `${n.tiles} tiles`, X + WD - 10, y + 35, { size: 9.2, weight: '800', color: col, align: 'right' });
}

function drawLoot(ctx, world, y) {
  const h = 46;
  panel(ctx, y, h);
  title(ctx, 'LOOT & PRIZES', X + 10, y + 10);
  const s = world.level.steal;
  const take = Math.max(0, s.value - world.toll);
  txt(ctx, `${s.tag} ${s.label}`, X + 10, y + 24, { size: 12.5, weight: '900', color: '#ffd24a' });
  txt(ctx, `toll −$${world.toll} · take $${take.toLocaleString('en-US')}`, X + 10, y + 35, {
    size: 9.6,
    weight: '800',
    color: world.toll > 0 ? '#ffcf8a' : '#6ff0a5',
  });
  txt(ctx, `S ≥ 82 · 3 medals · pick ×${world.pick} · marble ×${world.marbles} · smoke ×${world.smokeCount}`, X + 10, y + 43.5, {
    size: 8.2,
    weight: '700',
    color: C.dim,
  });
}

function drawRoster(ctx, world, y) {
  const h = 78;
  panel(ctx, y, h);
  title(ctx, 'GUARD ROSTER · STATUES THAT LEARN', X + 10, y + 10);
  world.guards.forEach((g, i) => {
    const ry = y + 23 + i * 13.2;
    if (i % 2 === 0) {
      fillRR(ctx, X + 6, ry - 6.2, WD - 12, 12.4, 3, 'rgba(255,255,255,0.035)', null, 0);
    }
    ctx.fillStyle = g.color;
    ctx.strokeStyle = g.dark;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(X + 13, ry, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const mem = g.memory || 0;
    const name = mem > 0 ? `${g.name} +${mem}` : g.name;
    txt(ctx, name, X + 21, ry + 0.5, { size: 10, weight: '800', color: mem > 0 ? '#ffd28a' : '#f4eddf' });
    const stCol = g.state === 'wary' ? '#ff6b5e' : g.state === 'losing interest' ? '#ffc266' : g.state === 'dozes' ? '#9fb0c8' : '#c7d3e6';
    txt(ctx, fit(ctx, g.state, 86, 8.8, '700'), X + 88, ry + 0.5, { size: 8.8, weight: '700', color: stCol });
    const val = ['turns', 'looks away', 'dozes', 'investigates'].includes(g.state)
      ? `${Math.max(0, g.stateTimer).toFixed(1)} s`
      : `${Math.round(g.suspicion * 100)}%`;
    txt(ctx, val, X + WD - 10, ry + 0.5, { size: 9.6, weight: '900', color: stCol, align: 'right' });
  });
}

function checkbox(ctx, x, y, checked, label) {
  fillRR(ctx, x, y, 10, 10, 2.5, checked ? '#19b862' : 'rgba(255,255,255,0.08)', checked ? '#0b6f3a' : '#4c5d78', 1.2);
  if (checked) {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 2.2, y + 5.2);
    ctx.lineTo(x + 4.4, y + 7.4);
    ctx.lineTo(x + 8, y + 2.8);
    ctx.stroke();
    ctx.restore();
  }
  txt(ctx, label, x + 14, y + 5.5, { size: 8.8, weight: '800', color: checked ? '#d9f7e6' : '#9fb0c8' });
}

function drawCampaign(ctx, world, y, progress) {
  const h = 50;
  panel(ctx, y, h);
  title(ctx, 'CAMPAIGN', X + 10, y + 10);
  const cleared = progress ? clearedCount(progress) : 0;
  const medals = progress ? totalMedals(progress) : 0;
  txt(ctx, `${cleared}/${LEVEL_COUNT} cleared · ${medals}/${MEDAL_COUNT} medals`, X + WD - 10, y + 10, {
    size: 8.6,
    weight: '800',
    color: '#ffd28a',
    align: 'right',
  });
  const best = progress && progress.best ? progress.best[String(world.level.id)] : null;
  checkbox(ctx, X + 10, y + 17, world.stolen, 'Steal idol');
  checkbox(ctx, X + 84, y + 17, world.finished, 'Reach EXIT');
  checkbox(ctx, X + 158, y + 17, !!(best && best.letter === 'S'), 'S grade');
  const items = [
    ['#1a5fb4', 'moonpatch'],
    ['#ff2a2a', 'cone'],
    ['#c9b98f', 'cover'],
    ['#12cc62', 'EXIT'],
    ['#ffd24a', 'idol'],
  ];
  let lx = X + 10;
  const ly = y + 37;
  for (const [col, label] of items) {
    fillRR(ctx, lx, ly - 4.5, 9, 9, 2, col, 'rgba(0,0,0,0.35)', 1);
    txt(ctx, label, lx + 12, ly + 0.5, { size: 8.2, weight: '700', color: '#aebcd2' });
    lx += 12 + measure(ctx, label, 8.2, '700') + 7;
  }
  txt(ctx, `${COVER_KIND_COUNT} cover kinds`, X + WD - 10, ly + 0.5, { size: 8, weight: '700', color: C.dim, align: 'right' });
}

export function drawRail(ctx, world, progress) {
  ctx.fillStyle = C.rail;
  ctx.fillRect(RAIL.x, 46, RAIL.w, 486);
  ctx.fillStyle = C.railLine;
  ctx.fillRect(RAIL.x, 46, 2, 486);
  drawWatch(ctx, world, 52);
  drawForecast(ctx, world, 120);
  drawNextMove(ctx, world, 224);
  drawFootfall(ctx, world, 302);
  drawLoot(ctx, world, 348);
  drawRoster(ctx, world, 398);
  drawCampaign(ctx, world, 480, progress);
}
