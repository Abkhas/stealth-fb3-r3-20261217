// Statue guard sprites and their adjacent white state pills.
import { FIELD } from '../config.js';
import { fillRR, txt, measure, hexA, fit } from './canvas.js';

function stateValue(g) {
  if (g.state === 'losing interest' || g.state === 'wary' || g.state === 'patrol') {
    return `${Math.round(g.suspicion * 100)}%`;
  }
  return `${Math.max(0, g.stateTimer).toFixed(1)} s`;
}

function labelText(g) {
  return `${g.name} · ${g.state} · ${stateValue(g)}`;
}

function drawProp(ctx, g) {
  ctx.save();
  ctx.strokeStyle = g.trim;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  const px = g.x + 15;
  const py = g.y - 4;
  switch (g.silhouette) {
    case 'spear':
      ctx.beginPath(); ctx.moveTo(px, py + 20); ctx.lineTo(px, py - 22); ctx.stroke();
      ctx.fillStyle = g.trim; ctx.beginPath(); ctx.moveTo(px, py - 28); ctx.lineTo(px - 4, py - 18); ctx.lineTo(px + 4, py - 18); ctx.closePath(); ctx.fill();
      break;
    case 'halberd':
      ctx.beginPath(); ctx.moveTo(px, py + 20); ctx.lineTo(px, py - 22); ctx.stroke();
      ctx.fillStyle = g.trim; ctx.beginPath(); ctx.moveTo(px, py - 20); ctx.lineTo(px + 10, py - 14); ctx.lineTo(px, py - 8); ctx.closePath(); ctx.fill();
      break;
    case 'urn':
      ctx.fillStyle = g.trim; ctx.beginPath(); ctx.ellipse(px, py + 4, 6, 8, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'shield':
      ctx.fillStyle = hexA(g.trim, 0.9); ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = g.dark; ctx.lineWidth = 1.5; ctx.stroke();
      break;
    case 'lantern':
      ctx.fillStyle = '#ffd76a'; ctx.fillRect(px - 4, py - 2, 8, 10);
      ctx.strokeStyle = g.trim; ctx.lineWidth = 1.5; ctx.strokeRect(px - 4, py - 2, 8, 10);
      break;
    case 'bell':
      ctx.fillStyle = g.trim; ctx.beginPath(); ctx.arc(px, py + 2, 7, Math.PI, 0); ctx.lineTo(px + 8, py + 7); ctx.lineTo(px - 8, py + 7); ctx.closePath(); ctx.fill();
      break;
    case 'key':
      ctx.beginPath(); ctx.arc(px, py - 4, 4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 12); ctx.moveTo(px, py + 8); ctx.lineTo(px + 5, py + 8); ctx.stroke();
      break;
    case 'scroll':
      ctx.fillStyle = hexA(g.trim, 0.9); ctx.fillRect(px - 5, py - 8, 10, 16);
      ctx.strokeStyle = g.dark; ctx.lineWidth = 1.2; ctx.strokeRect(px - 5, py - 8, 10, 16);
      break;
    case 'scales':
      ctx.beginPath(); ctx.moveTo(px, py - 10); ctx.lineTo(px, py + 8); ctx.moveTo(px - 9, py - 6); ctx.lineTo(px + 9, py - 6); ctx.stroke();
      ctx.beginPath(); ctx.arc(px - 9, py - 2, 4, 0, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(px + 9, py - 2, 4, 0, Math.PI); ctx.stroke();
      break;
    case 'hammer':
      ctx.beginPath(); ctx.moveTo(px, py - 14); ctx.lineTo(px, py + 14); ctx.stroke();
      ctx.fillStyle = g.trim; ctx.fillRect(px - 8, py - 16, 16, 7);
      break;
    case 'lyre':
      ctx.beginPath(); ctx.arc(px, py - 2, 7, Math.PI * 0.15, Math.PI * 0.85, true); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px - 4, py - 8); ctx.lineTo(px - 4, py + 8); ctx.moveTo(px + 4, py - 8); ctx.lineTo(px + 4, py + 8); ctx.stroke();
      break;
    case 'mirror':
      ctx.fillStyle = hexA('#d8f4ff', 0.7); ctx.beginPath(); ctx.ellipse(px, py - 2, 6, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = g.trim; ctx.lineWidth = 1.8; ctx.stroke();
      break;
    case 'owl':
      ctx.fillStyle = g.trim; ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = g.dark; ctx.beginPath(); ctx.arc(px - 3, py - 2, 1.5, 0, Math.PI * 2); ctx.arc(px + 3, py - 2, 1.5, 0, Math.PI * 2); ctx.fill();
      break;
    case 'compass':
      ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px - 4, py + 4); ctx.lineTo(px + 4, py - 4); ctx.stroke();
      break;
    case 'anvil':
      ctx.fillStyle = g.trim; ctx.fillRect(px - 8, py - 6, 16, 6); ctx.fillRect(px - 4, py, 8, 7);
      break;
    case 'quill':
      ctx.beginPath(); ctx.moveTo(px - 4, py + 12); ctx.quadraticCurveTo(px + 8, py - 4, px + 2, py - 14); ctx.stroke();
      break;
    default:
      ctx.beginPath(); ctx.moveTo(px, py - 12); ctx.lineTo(px, py + 12); ctx.stroke();
  }
  ctx.restore();
}

function drawGuardSprite(ctx, g, world) {
  const t = world.runTime || 0;
  ctx.save();
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(g.x + 2, g.y + 15, 20, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pedestal.
  fillRR(ctx, g.x - 14, g.y + 8, 28, 10, 4, g.dark, 'rgba(0,0,0,0.45)', 1.5);

  // Robe / body.
  ctx.beginPath();
  ctx.moveTo(g.x - 12, g.y + 10);
  ctx.quadraticCurveTo(g.x - 15, g.y - 10, g.x - 8, g.y - 15);
  ctx.lineTo(g.x + 8, g.y - 15);
  ctx.quadraticCurveTo(g.x + 15, g.y - 10, g.x + 12, g.y + 10);
  ctx.closePath();
  ctx.fillStyle = g.color;
  ctx.fill();
  ctx.strokeStyle = g.dark;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Sash.
  ctx.beginPath();
  ctx.moveTo(g.x - 9, g.y - 8);
  ctx.lineTo(g.x + 9, g.y + 3);
  ctx.lineTo(g.x + 7, g.y + 8);
  ctx.lineTo(g.x - 11, g.y - 3);
  ctx.closePath();
  ctx.fillStyle = g.trim;
  ctx.fill();

  // Head.
  ctx.beginPath();
  ctx.arc(g.x, g.y - 18, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = g.color;
  ctx.fill();
  ctx.strokeStyle = g.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Eyes follow facing.
  const fx = Math.cos(g.angle);
  const fy = Math.sin(g.angle);
  const eyeColor = g.state === 'wary' ? '#ff3b3b' : g.state === 'losing interest' ? '#ffb347' : g.state === 'dozes' ? '#6b7280' : '#1c2430';
  ctx.fillStyle = eyeColor;
  ctx.beginPath();
  ctx.arc(g.x - 3 + fx * 2.2, g.y - 19 + fy * 1.6, 1.6, 0, Math.PI * 2);
  ctx.arc(g.x + 3 + fx * 2.2, g.y - 19 + fy * 1.6, 1.6, 0, Math.PI * 2);
  ctx.fill();

  drawProp(ctx, g);

  // State ring.
  if (g.state === 'wary') {
    ctx.strokeStyle = `rgba(255,60,60,${0.65 + 0.3 * Math.sin(t * 12)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(g.x, g.y - 2, 21, 0, Math.PI * 2);
    ctx.stroke();
  } else if (g.state === 'losing interest') {
    ctx.strokeStyle = 'rgba(255,179,71,0.85)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(g.x, g.y - 2, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (g.state === 'investigates') {
    ctx.strokeStyle = 'rgba(255,225,120,0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(g.x, g.y - 2, 21, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (g.state === 'dozes') {
    txt(ctx, 'z', g.x + 13, g.y - 27, { size: 11, weight: '800', color: '#cbd5e1' });
    txt(ctx, 'z', g.x + 19, g.y - 35, { size: 9, weight: '800', color: '#cbd5e1' });
  }
  ctx.restore();
}

export function drawGuards(ctx, world) {
  for (const g of world.guards) {
    drawGuardSprite(ctx, g, world);
  }
  for (const g of world.guards) {
    const text = labelText(g);
    const tw = measure(ctx, text, 10.5, '800');
    const w = Math.ceil(tw + 28);
    const h = 22;
    let px;
    let py;
    if (g.label) {
      px = g.label.x;
      py = g.label.y;
    } else {
      px = Math.max(6, Math.min(FIELD.w - w - 6, g.x - 34));
      py = Math.max(6, Math.min(FIELD.h - h - 6, g.y - 62));
    }
    px = Math.max(6, Math.min(FIELD.w - w - 6, px));
    py = Math.max(6, Math.min(FIELD.h - h - 6, py));

    // Connector from pill to guard.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,250,240,0.55)';
    ctx.lineWidth = 1.2;
    const cx = Math.max(px, Math.min(g.x, px + w));
    const cy = Math.max(py, Math.min(g.y, py + h));
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(g.x, g.y);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    fillRR(ctx, px, py, w, h, 6, '#fffaf0', 'rgba(20,28,40,0.55)', 1.2);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = g.color;
    ctx.strokeStyle = g.dark;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(px + 11, py + h / 2, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    const shown = fit(ctx, text, w - 28, 10.5, '800');
    txt(ctx, shown, px + 19, py + h / 2 + 0.5, {
      size: 10.5,
      weight: '800',
      color: '#111821',
    });
  }
}
