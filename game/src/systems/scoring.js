// Grade ledger, medals and time formatting.
import { clamp } from '../engine/math.js';

export function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec + 1e-6));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function computeGrade(world) {
  const value = world.level.steal.value;
  const toll = world.toll;
  const take = Math.max(0, value - toll);
  const time = world.runTime;
  const par = world.level.par;
  const peakSeen = world.peakSeen;
  const alarmCount = world.alarmCount;
  const nearMissCount = world.nearMissCount || 0;

  let score = 100;
  score -= Math.max(0, time - par) * 1.5;
  score -= peakSeen * 25;
  score -= alarmCount * 25;
  score -= nearMissCount * 6;
  score -= Math.max(0, toll - 100) * 0.08;
  score = Math.round(clamp(score, 0, 100));

  let letter = 'B';
  if (score >= 82 && alarmCount === 0) letter = 'S';
  else if (score >= 62) letter = 'A';

  const medals = [
    {
      id: 'unseen',
      label: 'UNSEEN',
      earned: alarmCount === 0 && peakSeen < 0.5,
      detail: `peak seen ${Math.round(peakSeen * 100)}%`,
    },
    {
      id: 'par',
      label: 'ON PAR',
      earned: time <= par,
      detail: `${fmtTime(time)} vs ${fmtTime(par)}`,
    },
    {
      id: 'purse',
      label: 'FULL PURSE',
      earned: take >= Math.round(value * 0.85),
      detail: `keep $${take.toLocaleString('en-US')} of $${value.toLocaleString('en-US')}`,
    },
  ];

  return {
    letter,
    score,
    take,
    value,
    toll,
    time,
    par,
    peakSeen,
    alarmCount,
    nearMissCount,
    medals,
  };
}

export function finishLevel(world) {
  if (world.finished) return world.grade;
  world.finished = true;
  world.finishT = 0;
  world.player.moving = false;
  world.player.dashing = false;
  world.player.speed = 0;
  world.grade = computeGrade(world);
  world.onFinish?.(world.grade);
  return world.grade;
}
