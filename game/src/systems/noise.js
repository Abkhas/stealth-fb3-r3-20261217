// Sound propagation: footfall, hum masking, and noise lures for guards.
import { humState } from '../world/moonpatch.js';
import { dist } from '../engine/math.js';

export function emitNoise(world, x, y, radius, strength = 0.12, opts = {}) {
  const lure = !!opts.lure;
  let alerted = 0;
  for (const g of world.guards) {
    if (g.state === 'wary') continue;
    if (g.state === 'dozes' && !lure) continue;
    const d = dist(g.x, g.y, x, y);
    if (d <= radius) {
      g.suspicion = Math.min(1, g.suspicion + (lure ? (opts.lureStrength ?? 0.04) : strength));
      g.state = 'investigates';
      g.investigate = { x, y };
      g.stateTimer = lure ? 2.4 : 1.7;
      g.coneOn = true;
      alerted++;
    }
  }
  if (!world.noiseFx) world.noiseFx = [];
  world.noiseFx.push({ x, y, radius, t: 0.6, max: 0.6 });
  return alerted;
}

export function updateNoise(world, dt) {
  world.hum = humState(world.moonClock);
  const loud = world.footfall > 0.62;
  if (loud && !world.hum.active && !world.waiting && !world.finished) {
    world.noisePulseT = (world.noisePulseT || 0) + dt;
    if (world.noisePulseT >= 0.38) {
      world.noisePulseT = 0;
      emitNoise(world, world.player.x, world.player.y, 150, 0.14, { lure: false });
    }
  } else {
    world.noisePulseT = 0;
  }
}

export function noiseTiles(world) {
  if (world.footfall > 0.62) return 4;
  if (world.footfall > 0.26) return 2;
  return 0;
}

export function noiseLabel(world) {
  const tiles = noiseTiles(world);
  const label = tiles >= 4 ? 'CLATTER' : tiles >= 2 ? 'STEPS' : 'SOFT';
  const hum = world.hum || humState(world.moonClock);
  const detail = tiles >= 4
    ? (hum.active ? `hum masks ${hum.remaining.toFixed(1)} s` : 'guards can hear you')
    : tiles >= 2
      ? 'walk is quiet'
      : 'barely a whisper';
  return { label, tiles, detail, loud: tiles >= 4 };
}
