// Twenty cover kinds, each with a distinct silhouette, palette and in-world label.
import { fillRR, txt, hexA, fit, measure } from './canvas.js';
import { FIELD } from '../config.js';

const SHORT = {
  sarcophagus: 'SARCOPHAGUS',
  vitrine: 'VITRINE',
  column: 'COLUMN',
  desk: 'DESK',
  glasscase: 'GLASS CASE',
  rope: 'ROPE',
  tapestry: 'TAPESTRY',
};

function shadow(ctx, c) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(c.x + c.w / 2 + 3, c.y + c.h - 2, c.w * 0.52, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function bevelProp(ctx, c) {
  fillRR(ctx, c.x, c.y, c.w, c.h, 5, c.fill, c.dark, 2.2);
  ctx.fillStyle = 'rgba(255,248,225,0.14)';
  ctx.fillRect(c.x + 5, c.y + 4, c.w - 10, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(c.x + 4, c.y + c.h - 7, c.w - 8, 4);
  fillRR(ctx, c.x + 4, c.y + 4, c.w - 8, c.h - 8, 3, null, hexA(c.trim, 0.75), 1.2);

  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2;
  if (c.id === 'sarcophagus') {
    ctx.save();
    ctx.fillStyle = hexA(c.trim, 0.9);
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, c.w * 0.16, c.h * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 4, c.w * 0.10, c.h * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hexA(c.trim, 0.8);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - c.w * 0.2, cy + 8);
    ctx.lineTo(cx, cy + 3);
    ctx.lineTo(cx + c.w * 0.2, cy + 8);
    ctx.stroke();
    ctx.restore();
  } else if (c.id === 'desk') {
    ctx.save();
    ctx.fillStyle = '#f1e5c8';
    ctx.fillRect(c.x + 10, c.y + 12, c.w * 0.38, c.h * 0.38);
    ctx.fillStyle = '#d9c39a';
    ctx.fillRect(c.x + c.w * 0.5, c.y + 16, c.w * 0.3, c.h * 0.28);
    ctx.strokeStyle = '#3d2b1c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(c.x + 8, c.y + c.h - 12);
    ctx.lineTo(c.x + c.w - 8, c.y + c.h - 12);
    ctx.stroke();
    ctx.restore();
  } else if (c.id === 'tapestry') {
    ctx.save();
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(c.x + 4, c.y + 7);
    ctx.lineTo(c.x + c.w - 4, c.y + 7);
    ctx.stroke();
    ctx.fillStyle = hexA(c.trim, 0.9);
    ctx.beginPath();
    ctx.arc(cx, cy + 2, Math.min(c.w, c.h) * 0.18, 0.4, Math.PI * 1.7);
    ctx.arc(cx + 4, cy + 1, Math.min(c.w, c.h) * 0.14, Math.PI * 1.5, 0.7, true);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.8)';
    for (const [dx, dy] of [[-16, -6], [14, 10], [18, -8], [-12, 12]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (c.id === 'bookcase') {
    ctx.save();
    const colors = ['#b55a4a', '#5f8a7a', '#c9a15a', '#7a6a9a', '#c47a52'];
    const cols = Math.max(3, Math.floor((c.w - 12) / 9));
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < cols; i++) {
        ctx.fillStyle = colors[(i + r) % colors.length];
        ctx.fillRect(c.x + 8 + i * 8, c.y + 10 + r * 16, 5, 11);
      }
    }
    ctx.restore();
  } else if (c.id === 'fossil') {
    ctx.save();
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 4.5; a += 0.25) {
      const r = 1 + a * 1.35;
      const px = cx + Math.cos(a) * r;
      const py = cy + 2 + Math.sin(a) * r * 0.8;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  } else if (c.id === 'urn') {
    ctx.save();
    ctx.fillStyle = c.trim;
    for (const dx of [-c.w * 0.2, c.w * 0.2]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + 2, c.w * 0.09, c.h * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.dark;
      ctx.fillRect(cx + dx - c.w * 0.05, cy - c.h * 0.24, c.w * 0.1, 5);
      ctx.fillStyle = c.trim;
    }
    ctx.restore();
  } else if (c.id === 'maptable') {
    ctx.save();
    ctx.fillStyle = '#e8d8b0';
    ctx.fillRect(c.x + 10, c.y + 12, c.w - 20, c.h - 24);
    ctx.strokeStyle = '#6b5a3c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c.x + 16, c.y + c.h - 16);
    ctx.bezierCurveTo(cx, c.y + 12, cx + 8, c.y + c.h - 12, c.x + c.w - 14, c.y + 16);
    ctx.stroke();
    ctx.fillStyle = '#b54a3a';
    ctx.beginPath();
    ctx.arc(c.x + c.w - 22, c.y + c.h - 18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (c.id === 'bench') {
    ctx.save();
    ctx.fillStyle = hexA(c.trim, 0.7);
    ctx.fillRect(c.x + 6, c.y + 7, c.w - 12, 4);
    ctx.fillStyle = c.dark;
    ctx.fillRect(c.x + 10, c.y + c.h - 12, 7, 8);
    ctx.fillRect(c.x + c.w - 17, c.y + c.h - 12, 7, 8);
    ctx.restore();
  } else if (c.id === 'chest' || c.id === 'coffer') {
    ctx.save();
    ctx.strokeStyle = hexA(c.trim, 0.9);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x + 6, c.y + c.h * 0.42);
    ctx.lineTo(c.x + c.w - 6, c.y + c.h * 0.42);
    ctx.stroke();
    ctx.fillStyle = c.trim;
    ctx.fillRect(cx - 5, cy - 2, 10, 9);
    ctx.fillStyle = c.dark;
    ctx.fillRect(cx - 2, cy + 1, 4, 4);
    ctx.restore();
  } else if (c.id === 'mosaic') {
    ctx.save();
    const cols = ['#c9b37c', '#7a9a8a', '#b56a4f', '#5b6d62'];
    const n = 4;
    const tw = (c.w - 16) / n;
    const th = (c.h - 16) / n;
    for (let r = 0; r < n; r++) {
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = cols[(i + r * 2) % cols.length];
        ctx.fillRect(c.x + 8 + i * tw + 1, c.y + 8 + r * th + 1, tw - 2, th - 2);
      }
    }
    ctx.restore();
  } else if (c.id === 'plinth') {
    ctx.save();
    ctx.fillStyle = hexA(c.trim, 0.8);
    ctx.fillRect(c.x + 8, c.y + 8, c.w - 16, 5);
    ctx.fillStyle = c.dark;
    ctx.fillRect(cx - 12, cy + 2, 24, 8);
    ctx.restore();
  }
}

function glassProp(ctx, c) {
  const baseH = Math.max(10, c.h * 0.3);
  const top = c.y + 3;
  const glassH = c.h - baseH - 5;
  fillRR(ctx, c.x, c.y, c.w, c.h, 5, 'rgba(10,22,32,0.62)', c.dark, 2);
  fillRR(ctx, c.x + 4, top, c.w - 8, glassH, 3, hexA(c.fill, 0.52), c.trim, 1.4);
  ctx.save();
  ctx.strokeStyle = 'rgba(235,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(c.x + 9, top + glassH - 5);
  ctx.lineTo(c.x + c.w * 0.42, top + 5);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(235,255,255,0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(c.x + 16, top + glassH - 5);
  ctx.lineTo(c.x + c.w * 0.5 + 4, top + 5);
  ctx.stroke();
  ctx.restore();
  fillRR(ctx, c.x, c.y + c.h - baseH, c.w, baseH, 4, c.dark, c.dark, 1.5);
  ctx.fillStyle = hexA(c.trim, 0.8);
  ctx.fillRect(c.x + 5, c.y + c.h - baseH + 3, c.w - 10, 2);

  const cx = c.x + c.w / 2;
  const cy = top + glassH * 0.55;
  ctx.save();
  if (c.id === 'belljar') {
    ctx.fillStyle = hexA(c.trim, 0.85);
    ctx.beginPath();
    ctx.ellipse(cx, cy, c.w * 0.2, c.h * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.id === 'candelabra') {
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 2;
    for (const dx of [-c.w * 0.18, 0, c.w * 0.18]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + 10);
      ctx.lineTo(cx + dx, cy - 8);
      ctx.stroke();
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy - 11, 2.2, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (c.id === 'press') {
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx, cy + 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 8);
    ctx.lineTo(cx + 10, cy - 8);
    ctx.stroke();
    ctx.fillStyle = hexA(c.trim, 0.85);
    ctx.fillRect(cx - 12, cy + 8, 24, 5);
  } else {
    ctx.fillStyle = hexA(c.trim, 0.92);
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, c.w * 0.13, c.h * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.ellipse(cx - 3, cy - 2, c.w * 0.05, c.h * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function roundProp(ctx, c) {
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2;
  ctx.save();
  ctx.fillStyle = c.dark;
  ctx.beginPath();
  ctx.ellipse(cx, c.y + c.h - 6, c.w * 0.46, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.fill;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, c.w * 0.42, c.h * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = hexA(c.trim, 0.75);
  ctx.lineWidth = 1.4;
  if (c.id === 'column') {
    for (const dx of [-c.w * 0.2, 0, c.w * 0.2]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy - c.h * 0.3);
      ctx.lineTo(cx + dx, cy + c.h * 0.28);
      ctx.stroke();
    }
    ctx.fillStyle = hexA(c.trim, 0.9);
    ctx.fillRect(c.x + 3, c.y + 4, c.w - 6, 6);
    ctx.fillRect(c.x + 4, c.y + c.h - 12, c.w - 8, 6);
  } else if (c.id === 'armour') {
    ctx.fillStyle = hexA(c.trim, 0.9);
    ctx.beginPath();
    ctx.arc(cx, cy - 6, c.w * 0.16, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.fillRect(cx - c.w * 0.12, cy - 4, c.w * 0.24, 4);
    ctx.strokeStyle = hexA(c.trim, 0.9);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, c.w * 0.22, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (c.id === 'belljar') {
    ctx.strokeStyle = hexA(c.trim, 0.9);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, c.w * 0.3, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = hexA(c.trim, 0.85);
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = hexA(c.trim, 0.85);
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, c.w * 0.2, c.h * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function ropeProp(ctx, c) {
  const y0 = c.y + 8;
  const y1 = c.y + c.h - 6;
  ctx.save();
  for (const px of [c.x + 8, c.x + c.w - 8]) {
    ctx.fillStyle = c.dark;
    ctx.fillRect(px - 4, y0, 8, y1 - y0);
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.arc(px, y0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.fillRect(px - 7, y1 - 4, 14, 5);
  }
  ctx.strokeStyle = c.fill;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c.x + 8, y0 + 4);
  ctx.quadraticCurveTo(c.x + c.w / 2, c.y + c.h - 4, c.x + c.w - 8, y0 + 4);
  ctx.stroke();
  ctx.strokeStyle = hexA(c.trim, 0.9);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(c.x + 8, y0 + 4);
  ctx.quadraticCurveTo(c.x + c.w / 2, c.y + c.h - 4, c.x + c.w - 8, y0 + 4);
  ctx.stroke();
  ctx.restore();
}

export function drawCover(ctx, world) {
  const level = world.level;
  for (const c of level.cover) {
    ctx.save();
    shadow(ctx, c);
    if (c.shape === 'glass') glassProp(ctx, c);
    else if (c.shape === 'round') roundProp(ctx, c);
    else if (c.shape === 'rope') ropeProp(ctx, c);
    else bevelProp(ctx, c);
    ctx.restore();

    const label = level.coverLevel ? (SHORT[c.id] || c.label) : c.label;
    const size = 7.6;
    const tw = measure(ctx, label, size, '800');
    const lw = Math.min(104, Math.ceil(tw + 10));
    const lx = Math.max(2, Math.min(FIELD.w - lw - 2, c.x + c.w / 2 - lw / 2));
    const text = fit(ctx, label, lw - 10, size, '800');
    ctx.save();
    fillRR(ctx, lx, c.y + 3, lw, 14, 4, 'rgba(255,250,240,0.93)', 'rgba(30,36,46,0.45)', 1);
    txt(ctx, text, lx + 5, c.y + 10.5, { size, weight: '800', color: '#141c28' });
    ctx.restore();
  }
}
