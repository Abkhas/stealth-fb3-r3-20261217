// Glowing steal object with its $ tag, the bright green EXIT badge, and the headline strip.
import { FIELD } from '../config.js';
import { fillRR, txt, measure, fit } from './canvas.js';

function drawHeadline(ctx, world) {
  const level = world.level;
  const text = level.headlineText || world.headlineText || 'STAY IN THE MOONPATCH — steal the relic, reach EXIT';
  const x = 12;
  const y = 56;
  const maxW = 590;
  const size = 12.5;
  const shown = fit(ctx, text, maxW - 26, size, '800');
  const tw = measure(ctx, shown, size, '800');
  const w = Math.min(maxW, Math.ceil(tw + 28));
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  fillRR(ctx, x, y, w, 26, 7, 'rgba(255,250,240,0.96)', 'rgba(20,28,40,0.55)', 1.4);
  ctx.restore();
  fillRR(ctx, x + 5, y + 6, 4, 14, 2, '#e08a2e', null, 0);
  txt(ctx, shown, x + 15, y + 13.5, { size, weight: '800', color: '#141c28' });
}

function drawIdol(ctx, world) {
  const s = world.level.steal;
  const x = s.x;
  const y = s.y;
  const t = world.runTime || 0;
  const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);

  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 58 + pulse * 6);
  glow.addColorStop(0, 'rgba(255,232,140,0.72)');
  glow.addColorStop(0.45, 'rgba(255,196,80,0.34)');
  glow.addColorStop(1, 'rgba(255,196,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 64 + pulse * 6, 0, Math.PI * 2);
  ctx.fill();

  // Rays.
  ctx.strokeStyle = `rgba(255,230,150,${0.35 + 0.25 * pulse})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 + t * 0.25;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 32, y + Math.sin(a) * 32);
    ctx.lineTo(x + Math.cos(a) * (42 + pulse * 4), y + Math.sin(a) * (42 + pulse * 4));
    ctx.stroke();
  }

  // Pedestal.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 27, 30, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b2c1a';
  ctx.beginPath();
  ctx.ellipse(x, y + 24, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c99a4e';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Idol body: a cut onyx idol in a gold mount.
  const body = ctx.createLinearGradient(x - 26, y - 30, x + 26, y + 30);
  body.addColorStop(0, '#ffe89a');
  body.addColorStop(0.45, '#f2b544');
  body.addColorStop(1, '#a8641c');
  ctx.beginPath();
  ctx.moveTo(x, y - 34);
  ctx.lineTo(x + 27, y - 2);
  ctx.lineTo(x + 14, y + 24);
  ctx.lineTo(x - 14, y + 24);
  ctx.lineTo(x - 27, y - 2);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = '#4a2c0d';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x, y - 23);
  ctx.lineTo(x + 17, y - 2);
  ctx.lineTo(x + 8, y + 16);
  ctx.lineTo(x - 8, y + 16);
  ctx.lineTo(x - 17, y - 2);
  ctx.closePath();
  ctx.fillStyle = '#1d2a3a';
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Highlight facet.
  ctx.beginPath();
  ctx.moveTo(x, y - 21);
  ctx.lineTo(x + 8, y - 8);
  ctx.lineTo(x, y - 2);
  ctx.closePath();
  ctx.fillStyle = 'rgba(140,210,255,0.5)';
  ctx.fill();
  ctx.restore();

  // $ tag on the idol.
  const tag = s.tag;
  const tw = measure(ctx, tag, 14.5, '900');
  const w = Math.max(66, Math.ceil(tw + 20));
  const h = 26;
  const tx = x - w / 2;
  const ty = y - 13;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2;
  fillRR(ctx, tx, ty, w, h, 7, '#fff6d2', '#6b3f0e', 2.2);
  ctx.restore();
  txt(ctx, tag, x, ty + h / 2 + 0.5, { size: 14.5, weight: '900', color: '#5a2c04', align: 'center' });

  if (world.stolen) {
    const label = 'TAKEN';
    const lw = 66;
    fillRR(ctx, x - lw / 2, y - 48, lw, 20, 6, '#16c96a', '#064d25', 1.6);
    txt(ctx, label, x, y - 38, { size: 11, weight: '900', color: '#ffffff', align: 'center' });
  } else {
    // Small name strip under the idol.
    ctx.save();
    ctx.font = '800 9.5px "Segoe UI", Arial, sans-serif';
    const nameW = Math.min(112, ctx.measureText(s.label).width + 14);
    fillRR(ctx, x - nameW / 2, y + 31, nameW, 17, 5, 'rgba(20,26,36,0.82)', 'rgba(255,232,160,0.55)', 1);
    txt(ctx, fit(ctx, s.label, nameW - 10, 9.5, '800'), x, y + 39.5, { size: 9.5, weight: '800', color: '#ffe9a8', align: 'center' });
    ctx.restore();
  }
}

function drawExit(ctx, world) {
  const e = world.level.exit;
  const t = world.runTime || 0;
  const sealed = world.exitSealed > 0;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);

  ctx.save();
  ctx.shadowColor = sealed ? 'rgba(120,130,150,0.6)' : `rgba(30,255,130,${0.55 + 0.3 * pulse})`;
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 2;
  fillRR(ctx, e.x, e.y, e.w, e.h, 10, sealed ? '#5b6572' : '#12cc62', sealed ? '#26303c' : '#064a24', 3.4);
  ctx.restore();

  // Top bevel.
  fillRR(ctx, e.x + 4, e.y + 4, e.w - 8, 5, 3, sealed ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.34)', null, 0);

  if (!sealed) {
    // Up-arrow chevron on the left.
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(e.x + 16, e.y + 22);
    ctx.lineTo(e.x + 25, e.y + 13);
    ctx.lineTo(e.x + 34, e.y + 22);
    ctx.lineTo(e.x + 30, e.y + 22);
    ctx.lineTo(e.x + 30, e.y + 31);
    ctx.lineTo(e.x + 20, e.y + 31);
    ctx.lineTo(e.x + 20, e.y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    txt(ctx, 'EXIT', e.x + e.w / 2 + 14, e.y + e.h / 2 + 1, {
      size: 20,
      weight: '900',
      color: '#ffffff',
      align: 'center',
      shadow: { color: 'rgba(3,52,24,0.9)', blur: 2, y: 1.5 },
    });
  } else {
    txt(ctx, 'SEALED', e.x + e.w / 2, e.y + e.h / 2 - 4, { size: 15, weight: '900', color: '#ffffff', align: 'center' });
    txt(ctx, `${world.exitSealed.toFixed(1)} s`, e.x + e.w / 2, e.y + e.h / 2 + 11, { size: 11, weight: '800', color: '#ffe0a0', align: 'center' });
  }
}

export function drawObjective(ctx, world) {
  drawHeadline(ctx, world);
  drawExit(ctx, world);
  drawIdol(ctx, world);
}
