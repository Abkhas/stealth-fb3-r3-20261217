// Local progress: grades, medals, unlocked levels and each guard's learned routes.
import { LEVEL_COUNT } from '../config.js';

const KEY = 'moonpatch-save-v1';

export function defaultProgress() {
  return {
    version: 1,
    best: {},
    medals: {},
    memory: {},
    unlocked: 1,
    lastLevel: 0,
    sound: true,
  };
}

export function loadProgress() {
  if (typeof localStorage === 'undefined') return defaultProgress();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultProgress();
    const data = JSON.parse(raw);
    const out = defaultProgress();
    if (data && typeof data === 'object') {
      out.best = data.best && typeof data.best === 'object' ? data.best : {};
      out.medals = data.medals && typeof data.medals === 'object' ? data.medals : {};
      out.memory = data.memory && typeof data.memory === 'object' ? data.memory : {};
      out.unlocked = Math.max(1, Math.min(LEVEL_COUNT, Number(data.unlocked) || 1));
      out.lastLevel = Math.max(0, Math.min(LEVEL_COUNT - 1, Number(data.lastLevel) || 0));
      out.sound = data.sound !== false;
    }
    return out;
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage can be full or blocked; progress simply stays in memory.
  }
}

export function memoryForLevel(progress, levelId) {
  return { ...(progress.memory[String(levelId)] || {}) };
}

export function recordMemory(progress, levelId, guardName, count) {
  const key = String(levelId);
  if (!progress.memory[key]) progress.memory[key] = {};
  progress.memory[key][guardName] = Math.max(progress.memory[key][guardName] || 0, count);
  saveProgress(progress);
}

export function recordResult(progress, levelId, grade) {
  const key = String(levelId);
  const prev = progress.best[key];
  if (!prev || grade.score > prev.score) {
    progress.best[key] = {
      letter: grade.letter,
      score: grade.score,
      take: grade.take,
      time: grade.time,
      par: grade.par,
      peakSeen: grade.peakSeen,
      medals: grade.medals.filter((m) => m.earned).length,
    };
  }
  const prevMedals = progress.medals[key] || [];
  const merged = new Set(prevMedals);
  for (const m of grade.medals) if (m.earned) merged.add(m.id);
  progress.medals[key] = [...merged];
  progress.unlocked = Math.max(progress.unlocked, Math.min(LEVEL_COUNT, levelId + 2));
  progress.lastLevel = levelId;
  saveProgress(progress);
}

export function totalMedals(progress) {
  let n = 0;
  for (const list of Object.values(progress.medals)) n += Array.isArray(list) ? list.length : 0;
  return n;
}

export function clearedCount(progress) {
  return Object.keys(progress.best).length;
}
