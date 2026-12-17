// Canvas helpers: rounded panels, pills, measured text and truncation.
import { C, FONT } from '../config.js';

export function rrPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function fillRR(ctx, x, y, w, h, r, fill, stroke = null, lineWidth = 1) {
  rrPath(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function fontStr(size, weight = '600', family = FONT.ui) {
  return `${weight} ${size}px ${family}`;
}

export function txt(ctx, str, x, y, opts = {}) {
  const {
    size = 12,
    weight = '600',
    family = FONT.ui,
    color = C.text,
    align = 'left',
    baseline = 'middle',
    maxWidth = null,
    shadow = null,
    alpha = 1,
    spacing = null,
  } = opts;
  ctx.save();
  ctx.font = fontStr(size, weight, family);
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.globalAlpha *= alpha;
  if (spacing !== null && 'letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  if (shadow) {
    ctx.shadowColor = shadow.color || 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = shadow.blur ?? 4;
    ctx.shadowOffsetX = shadow.x ?? 0;
    ctx.shadowOffsetY = shadow.y ?? 1;
  }
  ctx.fillStyle = color;
  if (maxWidth) ctx.fillText(str, x, y, maxWidth);
  else ctx.fillText(str, x, y);
  ctx.restore();
}

export function measure(ctx, str, size = 11, weight = '700', family = FONT.ui) {
  ctx.save();
  ctx.font = fontStr(size, weight, family);
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}

export function fit(ctx, str, maxW, size = 11, weight = '700', family = FONT.ui) {
  ctx.save();
  ctx.font = fontStr(size, weight, family);
  if (ctx.measureText(str).width <= maxW) {
    ctx.restore();
    return str;
  }
  let s = str;
  while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
  ctx.restore();
  return s + '…';
}

// Draws a pill with measured width. Returns its rectangle.
export function pill(ctx, str, x, y, opts = {}) {
  const {
    h = 22,
    padX = 9,
    size = 11,
    weight = '700',
    family = FONT.ui,
    fill = C.pill,
    ink = C.pillInk,
    stroke = null,
    lineWidth = 1,
    r = h / 2,
    align = 'left',
    minW = 0,
    maxW = null,
    dot = null,
    dotColor = null,
    shadow = null,
    alpha = 1,
  } = opts;
  let label = str;
  let tw = measure(ctx, label, size, weight, family);
  if (maxW && tw + padX * 2 > maxW) {
    label = fit(ctx, label, maxW - padX * 2, size, weight, family);
    tw = measure(ctx, label, size, weight, family);
  }
  const dotW = dot ? 12 : 0;
  const w = Math.max(minW, Math.ceil(tw + padX * 2 + dotW));
  const px = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (shadow) {
    ctx.shadowColor = shadow.color || 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = shadow.blur ?? 6;
    ctx.shadowOffsetY = shadow.y ?? 2;
  }
  fillRR(ctx, px, y, w, h, r, fill, stroke, lineWidth);
  ctx.restore();
  if (dot) {
    ctx.save();
    ctx.fillStyle = dotColor || ink;
    ctx.beginPath();
    ctx.arc(px + padX + 3, y + h / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  txt(ctx, label, px + padX + dotW, y + h / 2 + 0.5, {
    size,
    weight,
    family,
    color: ink,
    baseline: 'middle',
  });
  return { x: px, y, w, h };
}

export function clampText(ctx, str, maxW, size, weight, family) {
  return fit(ctx, str, maxW, size, weight, family);
}

export function drawPanel(ctx, x, y, w, h, opts = {}) {
  const {
    fill = C.railPanel,
    stroke = C.railLine,
    r = 8,
    lineWidth = 1,
    shadow = null,
  } = opts;
  ctx.save();
  if (shadow) {
    ctx.shadowColor = shadow.color || 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = shadow.blur ?? 8;
    ctx.shadowOffsetY = shadow.y ?? 3;
  }
  fillRR(ctx, x, y, w, h, r, fill, stroke, lineWidth);
  ctx.restore();
}

export function swatch(ctx, x, y, w, h, fill, stroke = null, r = 3) {
  fillRR(ctx, x, y, w, h, r, fill, stroke, 1);
}

export function bar(ctx, x, y, w, h, pct, fill, bg = 'rgba(255,255,255,0.12)', r = null) {
  fillRR(ctx, x, y, w, h, r ?? h / 2, bg);
  const fw = Math.max(0, Math.min(1, pct)) * w;
  if (fw > 0.5) fillRR(ctx, x, y, fw, h, r ?? h / 2, fill);
}

export function hexA(hex, alpha) {
  if (!hex || hex[0] !== '#') return hex;
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}
