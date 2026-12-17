// Scale + solvability verifier. Recomputes every printed count from generated level data
// and drives the real simulation with the stealth bot on every level.
import { generateLevel, levelCounts } from '../game/src/world/level.js';
import { LEVEL_COUNT, MEDAL_COUNT, COVER_KIND_COUNT } from '../game/src/config.js';
import { solveLevel } from './bot.mjs';

const args = process.argv.slice(2);
const limitArg = args.find((a) => a.startsWith('--levels='));
const limit = limitArg ? Math.min(LEVEL_COUNT, Number(limitArg.split('=')[1]) || LEVEL_COUNT) : LEVEL_COUNT;

const galleries = new Set();
const cycles = new Set();
const coverKinds = new Set();
const guards = new Set();
const levels = [];
let totalMedalsPossible = 0;
let coverProps = 0;
let guardSlots = 0;
let badLevels = 0;

for (let i = 0; i < limit; i++) {
  const level = generateLevel(i);
  levels.push(level);
  galleries.add(level.galleryIndex);
  cycles.add(level.cycle);
  for (const c of level.cover) coverKinds.add(c.id);
  for (const g of level.guards) guards.add(g.name);
  totalMedalsPossible += 3;
  coverProps += level.cover.length;
  guardSlots += level.guards.length;
  const ok = level.id === i
    && level.cover.length === 7
    && level.guards.length === 4
    && level.steal && level.steal.value > 0
    && level.exit && level.exit.w >= 88 && level.exit.h >= 44
    && level.band && level.band.lanes.length === 3;
  if (!ok) {
    badLevels++;
    console.log(`BAD LEVEL ${i}: cover=${level.cover.length} guards=${level.guards.length}`);
  }
}

const counts = levelCounts();
console.log(`VERIFY levels=${levels.length} (config ${LEVEL_COUNT}) galleries=${galleries.size} cycles=${cycles.size} medals=${totalMedalsPossible} (config ${MEDAL_COUNT}) cover_kinds=${coverKinds.size} (config ${COVER_KIND_COUNT}) guards=${guards.size} cover_props=${coverProps} guard_slots=${guardSlots} bad_levels=${badLevels}`);

let finished = 0;
let unseen = 0;
let onPar = 0;
let fullPurse = 0;
let sGrade = 0;
let alarms = 0;
let nearMisses = 0;
let worstPeak = 0;
let worstPeakLevel = -1;
let worstTimeRatio = 0;
let worstTimeLevel = -1;
let totalMedalsEarned = 0;
let totalTime = 0;
let totalSteps = 0;
const failures = [];

for (const level of levels) {
  const res = solveLevel(level);
  totalSteps += res.steps;
  if (!res.finished) {
    failures.push({ id: level.id, reason: res.alarmCount ? 'alarm' : 'timeout', t: res.time, peak: res.peakSeen });
    if (res.alarmCount) alarms++;
    continue;
  }
  finished++;
  totalTime += res.time;
  const g = res.grade;
  if (g.medals[0].earned) unseen++;
  if (g.medals[1].earned) onPar++;
  if (g.medals[2].earned) fullPurse++;
  if (g.letter === 'S') sGrade++;
  totalMedalsEarned += g.medals.filter((m) => m.earned).length;
  if (res.alarmCount > 0) alarms++;
  nearMisses += res.nearMissCount;
  if (res.peakSeen > worstPeak) {
    worstPeak = res.peakSeen;
    worstPeakLevel = level.id;
  }
  const ratio = res.time / level.par;
  if (ratio > worstTimeRatio) {
    worstTimeRatio = ratio;
    worstTimeLevel = level.id;
  }
}

const pct = (n) => `${(n * 100).toFixed(1)}%`;
console.log(`BOT finished=${finished}/${levels.length} unseen=${unseen}/${levels.length} on_par=${onPar}/${levels.length} full_purse=${fullPurse}/${levels.length} S=${sGrade}/${levels.length} medals_earned=${totalMedalsEarned}/${totalMedalsPossible} alarms=${alarms} near_misses=${nearMisses}`);
console.log(`BOT worst_peak_seen=${pct(worstPeak)} (level ${worstPeakLevel + 1}) worst_time_vs_par=${worstTimeRatio.toFixed(2)}x (level ${worstTimeLevel + 1}) avg_time=${(totalTime / Math.max(1, finished)).toFixed(1)}s steps=${totalSteps}`);
if (failures.length) {
  console.log(`FAILURES ${failures.length}: ${failures.slice(0, 12).map((f) => `L${f.id + 1}:${f.reason}@${f.t.toFixed(1)}s peak=${pct(f.peak)}`).join(' | ')}`);
}
const countsOk = counts.levels === LEVEL_COUNT
  && counts.medals === MEDAL_COUNT
  && counts.coverKinds === COVER_KIND_COUNT
  && levels.length === LEVEL_COUNT
  && totalMedalsPossible === MEDAL_COUNT
  && coverKinds.size === COVER_KIND_COUNT
  && galleries.size === counts.galleries
  && cycles.size === counts.cycles
  && badLevels === 0;
const botOk = finished === levels.length && unseen === levels.length && alarms === 0;
console.log(`RESULT counts=${countsOk ? 'PASS' : 'FAIL'} bot_unseen=${botOk ? 'PASS' : 'FAIL'}`);
process.exit(countsOk && botOk ? 0 : 1);
