// Title/how-to, almanac level select, pause overlay and the grade ledger.
import {
  W, H, C, FONT, LEVEL_COUNT, MEDAL_COUNT, GALLERY_COUNT, CYCLES_PER_GALLERY,
  COVER_KIND_COUNT, MEDALS_PER_LEVEL,
} from '../config.js';
import { GALLERIES } from '../data/galleries.js';
import { fillRR, drawPanel, txt, measure, fit, bar, hexA } from './canvas.js';
import { clearedCount, totalMedals } from '../engine/save.js';
import { fmtTime } from '../systems/scoring.js';

const WINGS = [
  { name: 'West Wing', from: 0, to: 7 },
  { name: 'North Wing', from: 8, to: 15 },
  { name: 'East Wing', from: 16, to: 23 },
  { name: 'South Wing', from: 24, to: 31 },
  { name: 'Vault Level', from: 32, to: 39 },
  { name: 'Attic', from: 40, to: 47 },
];

function wrap(ctx, text, maxW, size, weight, maxLines = 2) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (measure(ctx, test, size, weight) <= maxW) cur = test;
    else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function stars(ctx) {
  for (let i = 0; i < 70; i++) {
    const x = (i * 197 + 43) % W;
    const y = (i * 89 + 17) % 460;
    const r = 0.6 + ((i * 7) % 5) * 0.22;
    ctx.fillStyle = `rgba(200,225,255,${0.12 + ((i * 13) % 7) * 0.045})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#060b15');
  g.addColorStop(0.55, '#0c1930');
  g.addColorStop(1, '#101f38');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  stars(ctx);

  // Skylight beams.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const [x0, w0, x1, w1] of [[610, 70, 500, 160], [760, 50, 700, 120]]) {
    const bg = ctx.createLinearGradient(x0, 0, x1, H);
    bg.addColorStop(0, 'rgba(120,190,255,0.16)');
    bg.addColorStop(1, 'rgba(120,190,255,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + w0, 0);
    ctx.lineTo(x1 + w1, H);
    ctx.lineTo(x1, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Moon.
  const mx = 884;
  const my = 512;
  const glow = ctx.createRadialGradient(mx, my, 20, mx, my, 150);
  glow.addColorStop(0, 'rgba(160,220,255,0.28)');
  glow.addColorStop(1, 'rgba(160,220,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(mx, my, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9f2ff';
  ctx.beginPath();
  ctx.arc(mx, my, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,150,190,0.22)';
  for (const [dx, dy, r] of [[-18, -12, 12], [16, 8, 9], [-6, 22, 7], [24, -22, 6], [-30, 14, 5]]) {
    ctx.beginPath();
    ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gallery floor silhouette.
  ctx.fillStyle = '#070d17';
  ctx.beginPath();
  ctx.moveTo(0, 580);
  ctx.lineTo(W, 548);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0c1524';
  for (const cx of [66, 250, 470, 690, 900]) {
    ctx.fillRect(cx, 508 - (cx % 3) * 8, 30, 110);
    ctx.fillRect(cx - 7, 500 - (cx % 3) * 8, 44, 10);
  }
}

function promptPill(ctx, x, y, key, label, highlight = false) {
  const ks = 10;
  const kw = Math.ceil(measure(ctx, key, ks, '900') + 14);
  fillRR(ctx, x, y, kw, 22, 5, highlight ? '#ffd24a' : '#1b2a40', highlight ? '#8a5a08' : '#4a6285', 1.4);
  txt(ctx, key, x + kw / 2, y + 11.5, { size: ks, weight: '900', color: highlight ? '#2a1a02' : '#ffe6a8', align: 'center' });
  txt(ctx, label, x + kw + 7, y + 11.5, { size: 11, weight: '800', color: highlight ? '#fff6e2' : '#c7d3e6' });
  return kw + 7 + measure(ctx, label, 11, '800');
}

export function drawTitle(ctx, game) {
  const progress = game.progress;
  drawSky(ctx);

  // Title block.
  txt(ctx, 'A MUSEUM MOONLIGHT STEALTH GAME', 64, 70, { size: 11, weight: '800', color: '#8ceeff', spacing: 2.2 });
  txt(ctx, 'MOONPATCH', 58, 140, {
    size: 72,
    weight: '700',
    family: FONT.display,
    color: '#fff6e2',
    shadow: { color: 'rgba(80,200,255,0.35)', blur: 18, y: 4 },
  });
  txt(ctx, 'The Aviary Hall', 64, 192, { size: 26, weight: '700', family: FONT.display, color: '#ffd24a' });
  txt(ctx, 'Four stone guards. One moving moonpatch. Steal the idol before the lamp sweep.', 64, 224, {
    size: 13,
    weight: '700',
    color: '#c7d3e6',
  });

  // How-to card.
  const hx = 64;
  const hy = 258;
  const hw = 556;
  const hh = 286;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  fillRR(ctx, hx, hy, hw, hh, 12, '#f4eddf', '#b9ac93', 2);
  ctx.restore();
  txt(ctx, 'HOW TO STEAL THE NIGHT', hx + 20, hy + 24, { size: 13, weight: '900', color: '#141c28', spacing: 1.2 });
  const steps = [
    ['1', 'Stay inside the blue moonpatch or behind labelled cover. Solid red cones see you; the moonpatch hides you.'],
    ['2', 'Steal the glowing $ idol with E within 52 px, then reach the bright green EXIT.'],
    ['3', 'WARY rises while seen. At 100% the alarm costs $120, seals the exit 4 s and teaches that statue your route.'],
    ['4', 'Tools add to your toll: WAIT $44, MARBLE $25, SMOKE $150, PICK $75, ALARM $120. TAKE = idol − toll.'],
    ['5', 'Grade S needs 82+ and no alarm. Three medals per level: UNSEEN, ON PAR, FULL PURSE.'],
  ];
  steps.forEach(([n, text], i) => {
    const sy = hy + 52 + i * 44;
    ctx.fillStyle = '#141c28';
    ctx.beginPath();
    ctx.arc(hx + 30, sy + 6, 11, 0, Math.PI * 2);
    ctx.fill();
    txt(ctx, n, hx + 30, sy + 6.5, { size: 11, weight: '900', color: '#ffd24a', align: 'center' });
    const lines = wrap(ctx, text, hw - 86, 11, '700', 2);
    lines.forEach((ln, j) => {
      txt(ctx, ln, hx + 50, sy + 6 + j * 15, { size: 11, weight: '700', color: '#1c2636' });
    });
  });

  // Campaign card.
  const cx = 648;
  const cy = 64;
  const cw = 312;
  const ch = 368;
  drawPanel(ctx, cx, cy, cw, ch, { fill: 'rgba(13,22,37,0.94)', stroke: '#3a5478', r: 12, lineWidth: 1.6, shadow: { blur: 18, y: 6 } });
  txt(ctx, 'CAMPAIGN', cx + 18, cy + 26, { size: 12, weight: '900', color: '#8ceeff', spacing: 1.6 });
  txt(ctx, '384 levels · 48 galleries · 8 cycles', cx + 18, cy + 48, { size: 11, weight: '800', color: '#fff6e2' });
  txt(ctx, '1152 medals · 20 cover kinds · 16 guards', cx + 18, cy + 64, { size: 10.5, weight: '700', color: '#b6c2d5' });

  const cleared = clearedCount(progress);
  const medals = totalMedals(progress);
  txt(ctx, `CLEARED ${cleared} / ${LEVEL_COUNT}`, cx + 18, cy + 90, { size: 9.5, weight: '800', color: '#c7d3e6' });
  bar(ctx, cx + 18, cy + 98, cw - 36, 8, cleared / LEVEL_COUNT, '#19b862', 'rgba(255,255,255,0.12)', 4);
  txt(ctx, `MEDALS ${medals} / ${MEDAL_COUNT}`, cx + 18, cy + 122, { size: 9.5, weight: '800', color: '#c7d3e6' });
  bar(ctx, cx + 18, cy + 130, cw - 36, 8, medals / MEDAL_COUNT, '#ffd24a', 'rgba(255,255,255,0.12)', 4);

  WINGS.forEach((wing, i) => {
    const wy = cy + 158 + i * 32;
    let wingCleared = 0;
    for (const g of GALLERIES.slice(wing.from, wing.to + 1)) {
      const gi = GALLERIES.indexOf(g);
      for (let c = 0; c < CYCLES_PER_GALLERY; c++) {
        if (progress.best[String(gi * CYCLES_PER_GALLERY + c)]) wingCleared++;
      }
    }
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.015)';
    fillRR(ctx, cx + 12, wy - 11, cw - 24, 26, 5, ctx.fillStyle, null, 0);
    txt(ctx, wing.name, cx + 20, wy + 2, { size: 11, weight: '800', color: '#f4eddf' });
    txt(ctx, `${wing.to - wing.from + 1} galleries · 64 levels`, cx + 150, wy + 2, { size: 9.5, weight: '700', color: '#9fb0c8' });
    txt(ctx, `${wingCleared}/64`, cx + cw - 20, wy + 2, { size: 10, weight: '900', color: wingCleared > 0 ? '#6ff0a5' : '#7f8ea6', align: 'right' });
  });

  txt(ctx, `SOUND ${progress.sound === false ? 'OFF' : 'ON'} · progress saved locally`, cx + 18, cy + ch - 16, { size: 9.5, weight: '700', color: '#7f8ea6' });

  // Bottom prompt bar.
  ctx.fillStyle = 'rgba(6,11,20,0.82)';
  ctx.fillRect(0, 574, W, 66);
  ctx.fillStyle = 'rgba(120,150,190,0.25)';
  ctx.fillRect(0, 574, W, 1.5);
  let px = 64;
  px += promptPill(ctx, px, 594, 'ENTER', `START HEIST · LEVEL ${String(progress.lastLevel + 1).padStart(3, '0')}`, true) + 22;
  px += promptPill(ctx, px, 594, 'TAB', 'ALMANAC · 384 LEVELS') + 22;
  px += promptPill(ctx, px, 594, 'M', `SOUND ${progress.sound === false ? 'OFF' : 'ON'}`) + 22;
  txt(ctx, 'Best played with keyboard + mouse', 64, 628, { size: 9.5, weight: '700', color: '#7f8ea6' });
}

// ---------- Almanac ----------

export const ALMANAC_PAGE_SIZE = 12;
export const ALMANAC_PAGES = Math.ceil(GALLERY_COUNT / ALMANAC_PAGE_SIZE);

export function almanacLayout(page) {
  const cards = [];
  for (let i = 0; i < ALMANAC_PAGE_SIZE; i++) {
    const gi = page * ALMANAC_PAGE_SIZE + i;
    if (gi >= GALLERY_COUNT) break;
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 22 + col * 247;
    const y = 92 + row * 166;
    const w = 235;
    const h = 154;
    const cycles = [];
    for (let c = 0; c < CYCLES_PER_GALLERY; c++) {
      const cc = c % 4;
      const rr = Math.floor(c / 4);
      cycles.push({
        id: gi * CYCLES_PER_GALLERY + c,
        cycle: c,
        x: x + 10 + cc * 54,
        y: y + 66 + rr * 40,
        w: 48,
        h: 34,
      });
    }
    cards.push({ galleryIndex: gi, x, y, w, h, cycles });
  }
  const tabs = [];
  for (let p = 0; p < ALMANAC_PAGES; p++) {
    tabs.push({ page: p, x: 760 + p * 62, y: 18, w: 56, h: 30 });
  }
  return { cards, tabs };
}

export function drawAlmanac(ctx, game) {
  const progress = game.progress;
  const page = Math.floor(game.almanacGallery / ALMANAC_PAGE_SIZE);
  const layout = almanacLayout(page);

  ctx.fillStyle = '#080e18';
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0e1a2d');
  g.addColorStop(1, '#080e18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Header.
  ctx.fillStyle = '#0c131f';
  ctx.fillRect(0, 0, W, 66);
  ctx.fillStyle = C.headerLine;
  ctx.fillRect(0, 64, W, 2);
  txt(ctx, 'ALMANAC', 22, 26, { size: 24, weight: '700', family: FONT.display, color: '#fff6e2' });
  txt(ctx, '48 galleries · 8 moon cycles each · 384 levels · 1152 medals', 22, 48, { size: 10.5, weight: '700', color: '#b6c2d5' });
  txt(ctx, `${clearedCount(progress)} cleared · ${totalMedals(progress)}/${MEDAL_COUNT} medals · ${COVER_KIND_COUNT} cover kinds`, 560, 26, {
    size: 10.5,
    weight: '800',
    color: '#ffd28a',
    align: 'right',
  });
  txt(ctx, 'Arrows: gallery / cycle · Q/E page · ENTER play · TAB title', 560, 46, {
    size: 9.5,
    weight: '700',
    color: '#9fb0c8',
    align: 'right',
  });
  // Page tabs.
  for (const t of layout.tabs) {
    const on = t.page === page;
    fillRR(ctx, t.x, t.y, t.w, t.h, 6, on ? '#ffd24a' : '#1b2a40', on ? '#8a5a08' : '#4a6285', 1.4);
    txt(ctx, `PAGE ${t.page + 1}`, t.x + t.w / 2, t.y + 16, { size: 9.5, weight: '900', color: on ? '#2a1a02' : '#c7d3e6', align: 'center' });
  }

  for (const card of layout.cards) {
    const gallery = GALLERIES[card.galleryIndex];
    const isSelGallery = card.galleryIndex === game.almanacGallery;
    drawPanel(ctx, card.x, card.y, card.w, card.h, {
      fill: isSelGallery ? '#15253d' : '#101b2d',
      stroke: isSelGallery ? '#ffd24a' : '#2a3c57',
      r: 10,
      lineWidth: isSelGallery ? 2 : 1.2,
    });
    txt(ctx, `${String(card.galleryIndex + 1).padStart(2, '0')}`, card.x + 10, card.y + 17, { size: 10, weight: '900', color: '#8ceeff' });
    txt(ctx, fit(ctx, gallery.name, card.w - 48, 12.5, '800', FONT.display), card.x + 32, card.y + 17, {
      size: 12.5,
      weight: '800',
      family: FONT.display,
      color: '#fff6e2',
    });
    txt(ctx, `${gallery.wing} · 8 cycles`, card.x + 10, card.y + 33, { size: 9, weight: '700', color: '#9fb0c8' });
    let done = 0;
    let med = 0;
    for (let c = 0; c < CYCLES_PER_GALLERY; c++) {
      const b = progress.best[String(card.galleryIndex * CYCLES_PER_GALLERY + c)];
      if (b) done++;
      const m = progress.medals[String(card.galleryIndex * CYCLES_PER_GALLERY + c)];
      if (Array.isArray(m)) med += m.length;
    }
    txt(ctx, `${done}/8 cleared · ${med}/24 medals`, card.x + card.w - 10, card.y + 33, {
      size: 9,
      weight: '800',
      color: done > 0 ? '#6ff0a5' : '#7f8ea6',
      align: 'right',
    });
    // Divider.
    ctx.fillStyle = 'rgba(120,150,190,0.2)';
    ctx.fillRect(card.x + 10, card.y + 46, card.w - 20, 1);

    for (const cell of card.cycles) {
      const id = cell.id;
      const best = progress.best[String(id)];
      const unlocked = id < progress.unlocked;
      const selected = id === game.almanacGallery * CYCLES_PER_GALLERY + game.almanacCycle;
      const isCover = id === 6;
      fillRR(ctx, cell.x, cell.y, cell.w, cell.h, 5,
        selected ? '#ffd24a' : best ? '#123a2a' : unlocked ? '#1a2a42' : '#0d1625',
        selected ? '#fff6d2' : best ? '#19b862' : unlocked ? '#3a5478' : '#22314a',
        selected ? 2 : 1);
      txt(ctx, `C${cell.cycle + 1}`, cell.x + 6, cell.y + 11, {
        size: 9,
        weight: '900',
        color: selected ? '#2a1a02' : best ? '#d9f7e6' : unlocked ? '#c7d3e6' : '#5c6c84',
      });
      if (best) {
        txt(ctx, best.letter, cell.x + cell.w - 6, cell.y + 11, {
          size: 11,
          weight: '900',
          color: selected ? '#2a1a02' : '#ffd24a',
          align: 'right',
        });
        const m = progress.medals[String(id)];
        const mc = Array.isArray(m) ? m.length : 0;
        txt(ctx, `${mc}/3`, cell.x + 6, cell.y + 25, {
          size: 8.5,
          weight: '800',
          color: selected ? '#4a2c04' : '#9fe8c0',
        });
      } else if (!unlocked) {
        txt(ctx, 'LOCKED', cell.x + 6, cell.y + 25, { size: 8, weight: '800', color: '#5c6c84' });
      } else {
        txt(ctx, isCover ? 'COVER' : 'OPEN', cell.x + 6, cell.y + 25, {
          size: 8,
          weight: '800',
          color: selected ? '#4a2c04' : isCover ? '#8ceeff' : '#9fb0c8',
        });
      }
    }
  }

  // Footer strip.
  ctx.fillStyle = '#0c131f';
  ctx.fillRect(0, 596, W, 44);
  ctx.fillStyle = C.headerLine;
  ctx.fillRect(0, 596, W, 1.5);
  const selId = game.almanacGallery * CYCLES_PER_GALLERY + game.almanacCycle;
  const selGallery = GALLERIES[game.almanacGallery];
  const selBest = progress.best[String(selId)];
  const unlocked = selId < progress.unlocked;
  txt(ctx, `SELECTED · LEVEL ${String(selId + 1).padStart(3, '0')} · ${selGallery.name} · CYCLE ${game.almanacCycle + 1}`, 22, 613, {
    size: 11,
    weight: '900',
    color: '#fff6e2',
  });
  txt(ctx, selBest ? `BEST ${selBest.letter} ${selBest.score} · ${selBest.medals}/3 medals · $${selBest.take.toLocaleString('en-US')}` : unlocked ? 'UNPLAYED · press ENTER to start' : 'LOCKED · clear the previous level first', 22, 629, {
    size: 9.5,
    weight: '700',
    color: selBest ? '#6ff0a5' : unlocked ? '#ffd28a' : '#ff8a7a',
  });
  txt(ctx, 'ENTER play · TAB title', W - 22, 618, { size: 10.5, weight: '800', color: '#c7d3e6', align: 'right' });
}

// ---------- Pause ----------

export function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(4,8,16,0.8)';
  ctx.fillRect(0, 0, W, H);
  const x = 262;
  const y = 108;
  const w = 500;
  const h = 424;
  drawPanel(ctx, x, y, w, h, { fill: '#0f1b2e', stroke: '#ffd24a', r: 14, lineWidth: 2, shadow: { blur: 24, y: 8 } });
  txt(ctx, 'PAUSED', x + 28, y + 42, { size: 34, weight: '700', family: FONT.display, color: '#fff6e2' });
  const level = game.world.level;
  txt(ctx, `LEVEL ${String(level.number).padStart(3, '0')} · ${level.galleryName} · CYCLE ${level.cycle + 1}`, x + 28, y + 68, {
    size: 10.5,
    weight: '800',
    color: '#8ceeff',
  });
  txt(ctx, `WARY ${Math.round(game.world.wary * 100)}% · take $${Math.max(0, level.steal.value - game.world.toll).toLocaleString('en-US')} · time ${fmtTime(game.world.runTime)} / par ${fmtTime(level.par)}`, x + 28, y + 88, {
    size: 10.5,
    weight: '700',
    color: '#c7d3e6',
  });
  const rows = [
    ['WASD / ARROWS', 'move · SHIFT dash is loud'],
    ['E', 'steal the $ idol within 52 px · reach green EXIT'],
    ['SPACE', 'wait for the next moonpatch · $44 toll · guards reset'],
    ['Q / F / B', 'marble $25 · smoke $150 · fire bell free but wary +20%'],
    ['1 / 2 / 3 + CLICK', 'select a tool and throw it at the cursor'],
    ['TAB', 'almanac · P pause · R retry · T title'],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 124 + i * 34;
    fillRR(ctx, x + 28, ry - 11, 148, 22, 5, '#1b2a40', '#4a6285', 1.2);
    txt(ctx, k, x + 102, ry + 0.5, { size: 9.5, weight: '900', color: '#ffe6a8', align: 'center' });
    txt(ctx, fit(ctx, v, w - 210, 10.5, '700'), x + 188, ry + 0.5, { size: 10.5, weight: '700', color: '#e7edf7' });
  });
  let px = x + 28;
  px += promptPill(ctx, px, y + h - 48, 'P', 'RESUME', true) + 16;
  px += promptPill(ctx, px, y + h - 48, 'R', 'RETRY') + 16;
  px += promptPill(ctx, px, y + h - 48, 'TAB', 'ALMANAC') + 16;
  promptPill(ctx, px, y + h - 48, 'T', 'TITLE');
}

// ---------- Grade ledger ----------

function medalRow(ctx, x, y, w, medal, index) {
  fillRR(ctx, x, y, w, 44, 7, medal.earned ? 'rgba(25,184,98,0.16)' : 'rgba(255,255,255,0.04)', medal.earned ? '#19b862' : '#3a4a63', 1.4);
  fillRR(ctx, x + 12, y + 13, 18, 18, 5, medal.earned ? '#19b862' : 'rgba(255,255,255,0.08)', medal.earned ? '#0b6f3a' : '#4c5d78', 1.4);
  if (medal.earned) {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 16.5, y + 22.5);
    ctx.lineTo(x + 20.5, y + 26.5);
    ctx.lineTo(x + 27, y + 18.5);
    ctx.stroke();
    ctx.restore();
  } else {
    txt(ctx, String(index + 1), x + 21, y + 22.5, { size: 10, weight: '900', color: '#7f8ea6', align: 'center' });
  }
  txt(ctx, medal.label, x + 40, y + 15, { size: 11.5, weight: '900', color: medal.earned ? '#d9f7e6' : '#9fb0c8' });
  txt(ctx, medal.detail, x + 40, y + 31, { size: 9.5, weight: '700', color: medal.earned ? '#9fe8c0' : '#7f8ea6' });
  txt(ctx, medal.earned ? '+1' : '—', x + w - 14, y + 22.5, {
    size: 13,
    weight: '900',
    color: medal.earned ? '#6ff0a5' : '#5c6c84',
    align: 'right',
  });
}

export function drawGrade(ctx, game) {
  const world = game.world;
  const grade = world.grade;
  if (!grade) return;
  const level = world.level;
  ctx.fillStyle = 'rgba(4,8,16,0.82)';
  ctx.fillRect(0, 0, W, H);
  const x = 150;
  const y = 46;
  const w = 724;
  const h = 548;
  drawPanel(ctx, x, y, w, h, { fill: '#0f1b2e', stroke: '#ffd24a', r: 16, lineWidth: 2.2, shadow: { blur: 28, y: 10 } });
  txt(ctx, 'HEIST LEDGER', x + 28, y + 36, { size: 24, weight: '700', family: FONT.display, color: '#fff6e2' });
  txt(ctx, `LEVEL ${String(level.number).padStart(3, '0')} · ${level.galleryName} · CYCLE ${level.cycle + 1}`, x + 28, y + 58, {
    size: 10.5,
    weight: '800',
    color: '#8ceeff',
  });
  txt(ctx, `BEST ${game.lastBest || grade.letter} · saved`, x + w - 28, y + 36, { size: 10, weight: '800', color: '#6ff0a5', align: 'right' });

  // Grade badge.
  const gx = x + 112;
  const gy = y + 150;
  const col = grade.letter === 'S' ? '#ffd24a' : grade.letter === 'A' ? '#8ceeff' : '#c7d3e6';
  ctx.save();
  ctx.shadowColor = hexA(col, 0.5);
  ctx.shadowBlur = 24;
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.beginPath();
  ctx.arc(gx, gy, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  txt(ctx, grade.letter, gx, gy + 4, { size: 112, weight: '700', family: FONT.display, color: col, align: 'center' });
  txt(ctx, `${grade.score} / 100`, gx, gy + 98, { size: 20, weight: '900', color: '#fff6e2', align: 'center' });
  txt(ctx, 'S ≥ 82 & no alarm · A ≥ 62 · B below', gx, gy + 118, { size: 9.5, weight: '700', color: '#9fb0c8', align: 'center' });

  // Arithmetic ledger.
  const lx = x + 232;
  const lw = w - 260;
  const rows = [
    ['Idol value', `$${grade.value.toLocaleString('en-US')}`, '#ffd24a'],
    ['Toll (tools + waits + alarms)', `−$${grade.toll}`, grade.toll > 0 ? '#ffcf8a' : '#c7d3e6'],
    ['TAKE', `$${grade.take.toLocaleString('en-US')}`, '#6ff0a5'],
    ['Time vs par', `${fmtTime(grade.time)} / ${fmtTime(grade.par)}`, grade.time <= grade.par ? '#6ff0a5' : '#ffc266'],
    ['Peak seen', `${Math.round(grade.peakSeen * 100)}%`, grade.peakSeen < 0.5 ? '#6ff0a5' : '#ffc266'],
    ['Alarms · near misses', `${grade.alarmCount} · ${grade.nearMissCount}`, grade.alarmCount === 0 ? '#6ff0a5' : '#ff8a7a'],
  ];
  rows.forEach(([label, value, color], i) => {
    const ry = y + 94 + i * 29;
    if (i === 2) {
      fillRR(ctx, lx - 8, ry - 13, lw + 16, 26, 5, 'rgba(255,210,74,0.12)', 'rgba(255,210,74,0.4)', 1);
    }
    txt(ctx, label, lx, ry, { size: 11, weight: i === 2 ? '900' : '700', color: i === 2 ? '#fff6e2' : '#b6c2d5' });
    txt(ctx, value, lx + lw, ry, { size: i === 2 ? 14 : 12, weight: '900', color, align: 'right' });
    if (i < rows.length - 1 && i !== 1) {
      ctx.fillStyle = 'rgba(120,150,190,0.18)';
      ctx.fillRect(lx, ry + 14, lw, 1);
    }
  });

  // Medals.
  txt(ctx, `MEDALS ${grade.medals.filter((m) => m.earned).length} / ${MEDALS_PER_LEVEL}`, x + 28, y + 300, {
    size: 11,
    weight: '900',
    color: '#ffd24a',
    spacing: 0.8,
  });
  grade.medals.forEach((m, i) => {
    medalRow(ctx, x + 28, y + 312 + i * 50, 322, m, i);
  });

  // Guard memory ledger.
  const mx = x + 374;
  const mw = w - 402;
  txt(ctx, 'STATUES THAT LEARNED', mx, y + 300, { size: 11, weight: '900', color: '#ffd24a', spacing: 0.8 });
  const learned = world.guards.filter((g) => (g.memory || 0) > 0);
  if (learned.length === 0) {
    txt(ctx, 'No statue learned your route this run.', mx, y + 330, { size: 10.5, weight: '700', color: '#9fb0c8' });
  } else {
    learned.forEach((g, i) => {
      const ry = y + 322 + i * 40;
      fillRR(ctx, mx, ry, mw, 34, 6, 'rgba(255,179,71,0.12)', 'rgba(255,179,71,0.4)', 1.2);
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.arc(mx + 15, ry + 17, 5, 0, Math.PI * 2);
      ctx.fill();
      txt(ctx, `${g.name} +${g.memory}`, mx + 26, ry + 12, { size: 11, weight: '900', color: '#ffe6bd' });
      txt(ctx, 'detour waypoint · +8% speed on replay', mx + 26, ry + 25, { size: 8.8, weight: '700', color: '#c7a878' });
    });
  }
  txt(ctx, 'Memory is saved per level: near misses and alarms teach statues, so clean routes matter.', mx, y + 322 + Math.max(1, learned.length) * 40 + 10, {
    size: 9,
    weight: '700',
    color: '#7f8ea6',
  });

  // Prompts.
  let px = x + 28;
  const py = y + h - 48;
  px += promptPill(ctx, px, py, 'ENTER', 'NEXT LEVEL', true) + 16;
  px += promptPill(ctx, px, py, 'R', 'RETRY') + 16;
  px += promptPill(ctx, px, py, 'TAB', 'ALMANAC') + 16;
  promptPill(ctx, px, py, 'T', 'TITLE');
}
