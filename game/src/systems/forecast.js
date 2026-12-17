// Forecast rows and the priced NEXT MOVE triple shown in the rail.
import { dist } from '../engine/math.js';

export function forecastRows(world) {
  const st = world.bandState;
  const hum = world.hum;
  const paused = world.guards
    .filter((g) => ['turns', 'looks away', 'dozes'].includes(g.state))
    .sort((a, b) => a.stateTimer - b.stateTimer);
  const g = paused[0] || world.guards[0];
  const verb = g.state === 'dozes' ? 'wakes' : 'turns to the idol';
  return [
    { label: 'moonpatch closes', value: st.timeToChange, unit: 's', tone: 'amber' },
    { label: 'next moonpatch opens', value: st.timeToChange, unit: 's', tone: 'cyan' },
    { label: `${g.name} ${verb}`, value: Math.max(0, g.stateTimer), unit: 's', tone: 'red' },
    {
      label: hum.active ? 'skylight hum masks' : 'skylight hum returns',
      value: hum.remaining,
      unit: 's',
      tone: hum.active ? 'green' : 'dim',
    },
  ];
}

export function nearestGuard(world) {
  let best = world.guards[0];
  let bestD = Infinity;
  for (const g of world.guards) {
    const d = dist(world.player.x, world.player.y, g.x, g.y);
    if (d < bestD) {
      bestD = d;
      best = g;
    }
  }
  return best;
}

export function nextMoveOptions(world) {
  const st = world.bandState;
  const value = world.level.steal.value;
  const keep = Math.max(0, value - world.toll);
  const crossTime = Math.max(1.2, st.timeToChange - 0.6);
  const cooling = world.guards.find((g) => g.state === 'losing interest');
  const target = cooling || nearestGuard(world);
  return [
    {
      n: 1,
      title: 'CROSS NOW',
      detail: `${crossTime.toFixed(1)} s in moonpatch`,
      price: `seen +0% · keep $${keep.toLocaleString('en-US')}`,
      tone: 'good',
    },
    {
      n: 2,
      title: 'WAIT FOR NEXT MOONPATCH',
      detail: `returns in ${st.timeToChange.toFixed(1)} s`,
      price: `−$44 · ${target.name} resets 0%`,
      tone: 'warn',
    },
    {
      n: 3,
      title: 'RING THE FIRE BELL',
      detail: 'moon clock pauses 6.0 s',
      price: 'wary +20% · noise 5 tiles',
      tone: 'bad',
    },
  ];
}

export function situationText(world) {
  const st = world.bandState;
  const p = world.player;
  const cooling = world.guards.find((g) => g.state === 'losing interest');
  if (world.finished) return 'The moon door clicks shut behind you.';
  if (world.seenBy) return `Seen by ${world.seenBy}. Break line of sight or reach the moonpatch.`;
  if (p.inMoonpatch) {
    if (cooling) return `Hidden in the moonpatch. ${cooling.name} is losing interest at ${Math.round(cooling.suspicion * 100)}%.`;
    return `Hidden in the moonpatch. ${st.timeToChange.toFixed(1)} s until the band jumps.`;
  }
  if (cooling) return `${cooling.name} is losing interest at ${Math.round(cooling.suspicion * 100)}%. Reach the moonpatch.`;
  return `Exposed on the stone. ${st.timeToChange.toFixed(1)} s until the next moonpatch opens.`;
}
