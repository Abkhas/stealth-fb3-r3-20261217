// Deterministic stealth bot: grid A* with live vision-cone danger, safe-step gating and escape.
// It drives the real simulation (stepWorld) so a solve is real proof, not a geometric shortcut.
import { createWorld } from '../game/src/world/world.js';
import { stepWorld } from '../game/src/systems/update.js';
import { trySteal, STEAL_RANGE } from '../game/src/systems/objectives.js';
import { pointInCone } from '../game/src/world/raycast.js';
import { segmentBlocked } from '../game/src/engine/geometry.js';
import { inMoonpatch } from '../game/src/world/moonpatch.js';
import { collidesAny } from '../game/src/world/collision.js';
import { FIELD, PLAYER_RADIUS, PLAYER_SPEED, GUARD_RADIUS } from '../game/src/config.js';
import { dist } from '../game/src/engine/math.js';
import { updateGuard } from '../game/src/actors/guard.js';

const STEP = 12;
const COLS = Math.floor(FIELD.w / STEP);
const ROWS = Math.floor(FIELD.h / STEP);
const DT = 0.05;
const DANGER = 50000;
const FOV_PAD = 0.16;
const RANGE_PAD = 8;

function cellX(i) { return (i + 0.5) * STEP; }
function cellY(j) { return (j + 0.5) * STEP; }
function toCell(x, y) {
  return {
    i: Math.max(0, Math.min(COLS - 1, Math.floor(x / STEP))),
    j: Math.max(0, Math.min(ROWS - 1, Math.floor(y / STEP))),
  };
}
function idx(i, j) { return j * COLS + i; }

export function buildWalkGrid(coverRects) {
  const walk = new Uint8Array(COLS * ROWS);
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const x = cellX(i);
      const y = cellY(j);
      walk[idx(i, j)] = collidesAny(x, y, PLAYER_RADIUS + 1, coverRects) ? 0 : 1;
    }
  }
  return walk;
}

function nearestWalkable(walk, i, j) {
  if (walk[idx(i, j)]) return { i, j };
  for (let r = 1; r < 12; r++) {
    let best = null;
    let bestD = Infinity;
    for (let dj = -r; dj <= r; dj++) {
      for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) continue;
        if (!walk[idx(ni, nj)]) continue;
        const d = di * di + dj * dj;
        if (d < bestD) {
          bestD = d;
          best = { i: ni, j: nj };
        }
      }
    }
    if (best) return best;
  }
  return null;
}

function pointVisible(world, x, y, clock, pad = 0) {
  if (inMoonpatch(world.level.band, clock, x, y, 2)) return false;
  const pts = pad > 0
    ? [[x, y], [x + pad, y], [x - pad, y], [x, y + pad], [x, y - pad]]
    : [[x, y]];
  for (const g of world.guards) {
    if (g.state === 'dozes' || g.coneOn === false || g.cone.length < 3) continue;
    for (const [px, py] of pts) {
      if (dist(g.x, g.y, px, py) > g.range + 1) continue;
      if (!pointInCone(g, px, py)) continue;
      if (segmentBlocked(g.x, g.y, px, py, world.coverRects)) continue;
      return true;
    }
  }
  return false;
}

// Conservative safety check: widens each cone a little so the bot never walks along a sweeping edge.
function pointUnsafe(world, x, y, clock, pad = 4, fovPad = FOV_PAD, rangePad = RANGE_PAD) {
  if (inMoonpatch(world.level.band, clock, x, y, 2)) return false;
  const pts = pad > 0
    ? [[x, y], [x + pad, y], [x - pad, y], [x, y + pad], [x, y - pad]]
    : [[x, y]];
  for (const g of world.guards) {
    if (g.state === 'dozes' || g.coneOn === false) continue;
    const half = g.fov / 2 + fovPad;
    for (const [px, py] of pts) {
      const d = dist(g.x, g.y, px, py);
      if (d > g.range + rangePad) continue;
      const ang = Math.atan2(py - g.y, px - g.x);
      let diff = Math.abs(ang - g.angle);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > half) continue;
      if (segmentBlocked(g.x, g.y, px, py, world.coverRects)) continue;
      return true;
    }
  }
  return false;
}

// Look ahead along each guard's route so A* avoids cells a sweeping cone will reach soon.
export function buildThreatGrid(world, walk, clock, horizon = 1.6, step = 0.1) {
  const threat = new Uint8Array(COLS * ROWS);
  const dummy = { player: { x: -9999, y: -9999 }, coverRects: world.coverRects, bellFreeze: 0 };
  const sims = world.guards.map((g) => ({
    x: g.x, y: g.y, angle: g.angle, targetAngle: g.targetAngle, fov: g.fov, range: g.range,
    speed: g.speed, memory: g.memory || 0, waypoints: g.waypoints, wpIndex: g.wpIndex,
    state: g.state, stateTimer: g.stateTimer, investigate: g.investigate, coneOn: g.coneOn,
    suspicion: 0, seenPlayer: false, lastSeenAt: -99, cone: [], baseX: g.baseX, baseY: g.baseY,
  }));
  const steps = Math.ceil(horizon / step);
  const bodyR = GUARD_RADIUS + PLAYER_RADIUS + 8;
  for (let k = 0; k <= steps; k++) {
    const ck = clock + k * step;
    for (const g of sims) {
      const active = g.state !== 'dozes' && g.coneOn !== false;
      const r = g.range + RANGE_PAD;
      const half = g.fov / 2 + FOV_PAD;
      const i0 = Math.max(0, Math.floor((g.x - r) / STEP));
      const i1 = Math.min(COLS - 1, Math.floor((g.x + r) / STEP));
      const j0 = Math.max(0, Math.floor((g.y - r) / STEP));
      const j1 = Math.min(ROWS - 1, Math.floor((g.y + r) / STEP));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const nidx = idx(i, j);
          if (!walk[nidx] || threat[nidx]) continue;
          const x = cellX(i);
          const y = cellY(j);
          const d = Math.hypot(x - g.x, y - g.y);
          if (d <= bodyR) {
            threat[nidx] = 1;
            continue;
          }
          if (!active || d > r + 4) continue;
          if (inMoonpatch(world.level.band, ck, x, y, 2)) continue;
          for (const [ox, oy] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) {
            const px = x + ox;
            const py = y + oy;
            if (Math.hypot(px - g.x, py - g.y) > r) continue;
            let diff = Math.abs(Math.atan2(py - g.y, px - g.x) - g.angle);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff > half) continue;
            if (segmentBlocked(g.x, g.y, px, py, world.coverRects)) continue;
            threat[nidx] = 1;
            break;
          }
        }
      }
    }
    if (k < steps) for (const g of sims) updateGuard(dummy, g, step);
  }
  return threat;
}

function lineWalkable(coverRects, ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay);
  const n = Math.max(1, Math.ceil(d / 5));
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    if (collidesAny(x, y, PLAYER_RADIUS + 0.5, coverRects)) return false;
  }
  return true;
}

class MinHeap {
  constructor() { this.a = []; }
  push(node) {
    const a = this.a;
    a.push(node);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    if (!a.length) return null;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
  get size() { return this.a.length; }
}

export function planPath(world, walk, threat, sx, sy, gx, gy) {
  const s0 = nearestWalkable(walk, toCell(sx, sy).i, toCell(sx, sy).j);
  const g0 = nearestWalkable(walk, toCell(gx, gy).i, toCell(gx, gy).j);
  if (!s0 || !g0) return null;
  const N = COLS * ROWS;
  const gScore = new Float64Array(N).fill(Infinity);
  const came = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const startIdx = idx(s0.i, s0.j);
  const goalIdx = idx(g0.i, g0.j);
  gScore[startIdx] = 0;
  const heap = new MinHeap();
  const h = (i, j) => Math.hypot(cellX(i) - cellX(g0.i), cellY(j) - cellY(g0.j));
  heap.push({ i: s0.i, j: s0.j, f: h(s0.i, s0.j), g: 0 });
  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
  ];
  let found = false;
  while (heap.size) {
    const cur = heap.pop();
    const ci = idx(cur.i, cur.j);
    if (closed[ci]) continue;
    closed[ci] = 1;
    if (ci === goalIdx) { found = true; break; }
    for (const [di, dj, base] of dirs) {
      const ni = cur.i + di;
      const nj = cur.j + dj;
      if (ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) continue;
      const nidx = idx(ni, nj);
      if (!walk[nidx] || closed[nidx]) continue;
      if (di !== 0 && dj !== 0) {
        if (!walk[idx(cur.i + di, cur.j)] || !walk[idx(cur.i, cur.j + dj)]) continue;
      }
      const danger = threat[nidx] ? DANGER : 0;
      const ng = cur.g + base * STEP + danger;
      if (ng < gScore[nidx]) {
        gScore[nidx] = ng;
        came[nidx] = ci;
        heap.push({ i: ni, j: nj, f: ng + h(ni, nj), g: ng });
      }
    }
  }
  if (!found) return null;
  const cells = [];
  let c = goalIdx;
  while (c !== -1) {
    const i = c % COLS;
    const j = Math.floor(c / COLS);
    cells.push({ x: cellX(i), y: cellY(j) });
    if (c === startIdx) break;
    c = came[c];
  }
  cells.reverse();
  // Replace the first point with the true start so steering begins where the player is.
  cells[0] = { x: sx, y: sy };
  return cells;
}

export function findEscape(world, walk, sx, sy, clock, threat = null) {
  const s0 = nearestWalkable(walk, toCell(sx, sy).i, toCell(sx, sy).j);
  if (!s0) return null;
  const N = COLS * ROWS;
  const came = new Int32Array(N).fill(-2);
  const q = [idx(s0.i, s0.j)];
  came[q[0]] = -1;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const bodyR = GUARD_RADIUS + PLAYER_RADIUS + 8;
  const liveSafe = (x, y) => {
    if (pointUnsafe(world, x, y, clock, 0)) return false;
    for (const g of world.guards) {
      if (g.state === 'dozes') continue;
      if (dist(g.x, g.y, x, y) < bodyR) return false;
    }
    return true;
  };
  let goal = -1;
  for (let head = 0; head < q.length && head < 1400; head++) {
    const c = q[head];
    const i = c % COLS;
    const j = Math.floor(c / COLS);
    const safe = threat
      ? !threat[c] && liveSafe(cellX(i), cellY(j))
      : !pointVisible(world, cellX(i), cellY(j), clock, 0);
    if (c !== q[0] && safe) {
      goal = c;
      break;
    }
    for (const [di, dj] of dirs) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) continue;
      const nidx = idx(ni, nj);
      if (!walk[nidx] || came[nidx] !== -2) continue;
      if (di !== 0 && dj !== 0 && (!walk[idx(i + di, j)] || !walk[idx(i, j + dj)])) continue;
      if (threat && !liveSafe(cellX(ni), cellY(nj))) continue;
      came[nidx] = c;
      q.push(nidx);
    }
  }
  if (goal === -1) return null;
  const cells = [];
  let c = goal;
  while (c !== -1) {
    cells.push({ x: cellX(c % COLS), y: cellY(Math.floor(c / COLS)) });
    c = came[c];
  }
  cells.reverse();
  cells[0] = { x: sx, y: sy };
  return cells;
}

export function solveLevel(level, opts = {}) {
  const world = createWorld(level, { memory: opts.memory || {} });
  const walk = buildWalkGrid(world.coverRects);
  const dt = opts.dt ?? DT;
  const maxTime = opts.maxTime ?? 180;
  const exit = { x: level.exit.cx, y: level.exit.cy };
  const steal = { x: level.steal.x, y: level.steal.y };
  let path = null;
  let threat = null;
  let pathGoal = null;
  let pathT = -99;
  let escape = null;
  let escapeT = -99;
  let waitT = 0;
  let replans = 0;
  let maxPeak = 0;
  let steps = 0;

  while (!world.finished && world.runTime < maxTime) {
    const p = world.player;
    const now = world.runTime;
    if (!world.stolen && dist(p.x, p.y, steal.x, steal.y) <= STEAL_RANGE - 2) {
      trySteal(world);
    }
    const goal = world.stolen ? exit : steal;
    const goalKey = world.stolen ? 'exit' : 'steal';
    const seenNow = pointVisible(world, p.x, p.y, world.moonClock, 0);
    const pc = toCell(p.x, p.y);
    const curThreat = !!(threat && threat[idx(pc.i, pc.j)]);
    let controls = { dx: 0, dy: 0 };
    let evacWp = null;

    if (!seenNow && curThreat) {
      // The cell we are standing in will be swept soon: step out to the nearest safe cell now.
      const evac = findEscape(world, walk, p.x, p.y, world.moonClock, threat);
      if (evac && evac.length > 1) {
        const wp = evac[1];
        evacWp = wp;
        const dx = wp.x - p.x;
        const dy = wp.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        const ux = dx / d;
        const uy = dy / d;
        const nx = p.x + ux * PLAYER_SPEED * dt;
        const ny = p.y + uy * PLAYER_SPEED * dt;
        if (!collidesAny(nx, ny, PLAYER_RADIUS, world.coverRects)) {
          controls = { dx: ux, dy: uy };
        }
      }
      waitT = 0;
    } else if (seenNow) {
      // Run straight away from the guard that sees us; this leaves its range fastest.
      const spotter = world.guards.find((gg) => gg.name === world.seenBy) || null;
      let ran = false;
      if (spotter) {
        const ax = p.x - spotter.x;
        const ay = p.y - spotter.y;
        const base = Math.atan2(ay, ax);
        for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.5, -1.5]) {
          const ux = Math.cos(base + off);
          const uy = Math.sin(base + off);
          const nx = p.x + ux * PLAYER_SPEED * dt;
          const ny = p.y + uy * PLAYER_SPEED * dt;
          if (!collidesAny(nx, ny, PLAYER_RADIUS, world.coverRects)) {
            controls = { dx: ux, dy: uy };
            ran = true;
            break;
          }
        }
      }
      if (!ran) {
        if (!escape || now - escapeT > 0.35) {
          escape = findEscape(world, walk, p.x, p.y, world.moonClock);
          escapeT = now;
        }
        if (escape && escape.length > 1) {
          while (escape.length > 2 && dist(p.x, p.y, escape[0].x, escape[0].y) < 8) escape.shift();
          const wp = escape[1];
          const dx = wp.x - p.x;
          const dy = wp.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          const nx = p.x + (dx / d) * PLAYER_SPEED * dt;
          const ny = p.y + (dy / d) * PLAYER_SPEED * dt;
          if (!collidesAny(nx, ny, PLAYER_RADIUS, world.coverRects)) {
            controls = { dx: dx / d, dy: dy / d };
          }
        }
      }
      waitT = 0;
    } else {
      escape = null;
      if (!path || pathGoal !== goalKey || now - pathT > 1.1) {
        threat = buildThreatGrid(world, walk, world.moonClock);
        path = planPath(world, walk, threat, p.x, p.y, goal.x, goal.y);
        pathGoal = goalKey;
        pathT = now;
        replans++;
      }
      if (path && path.length > 1) {
        // Advance past reached cells.
        while (path.length > 1 && dist(p.x, p.y, path[0].x, path[0].y) < 8) path.shift();
        // Prefer a far path cell when the straight line is clear; always fall back to the next cell.
        const targets = [];
        for (let j = Math.min(path.length - 1, 10); j >= 2; j--) {
          if (dist(p.x, p.y, path[j].x, path[j].y) <= 84 && lineWalkable(world.coverRects, p.x, p.y, path[j].x, path[j].y)) {
            targets.push(path[j]);
            break;
          }
        }
        targets.push(path[1]);
        let moved = false;
        const tryMove = (ux, uy) => {
          const nx = p.x + ux * PLAYER_SPEED * dt;
          const ny = p.y + uy * PLAYER_SPEED * dt;
          if (collidesAny(nx, ny, PLAYER_RADIUS, world.coverRects)) return false;
          if (pointUnsafe(world, nx, ny, world.moonClock + dt)) return false;
          if (threat) {
            const c = toCell(nx, ny);
            if (threat[idx(c.i, c.j)]) return false;
          }
          controls = { dx: ux, dy: uy };
          waitT = 0;
          moved = true;
          return true;
        };
        for (let ti = 0; ti < targets.length && !moved; ti++) {
          const wp = targets[ti];
          if (!wp) continue;
          const dx = wp.x - p.x;
          const dy = wp.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          const ux = dx / d;
          const uy = dy / d;
          if (tryMove(ux, uy)) break;
          if (ti !== targets.length - 1) continue; // far point blocked: try the next cell instead
          // Corner clip on the next cell: slide along the free axis toward it.
          if (Math.abs(ux) >= Math.abs(uy)) {
            if (tryMove(Math.sign(ux), 0)) break;
            if (tryMove(0, Math.sign(uy))) break;
            if (tryMove(0, -Math.sign(uy))) break;
            if (tryMove(-Math.sign(ux), 0)) break;
          } else {
            if (tryMove(0, Math.sign(uy))) break;
            if (tryMove(Math.sign(ux), 0)) break;
            if (tryMove(-Math.sign(ux), 0)) break;
            if (tryMove(0, -Math.sign(uy))) break;
          }
        }
        if (!moved) {
          waitT += dt;
          if (waitT > 1.4) {
            // Force a fresh plan; guards or the band have likely moved.
            path = null;
            waitT = 0;
          }
        }
      }
    }

    if (opts.trace && steps % (opts.traceEvery || 20) === 0) {
      const wp = path && path.length > 1 ? path[1] : null;
      console.log(`t=${world.runTime.toFixed(1)} p=(${p.x.toFixed(1)},${p.y.toFixed(1)}) waitAct=${world.waiting ? world.waiting.t.toFixed(1) : '-'} stolen=${world.stolen} path=${path ? path.length : 'null'} wp=${wp ? `(${wp.x.toFixed(0)},${wp.y.toFixed(0)})` : '-'} ctrl=(${controls.dx.toFixed(2)},${controls.dy.toFixed(2)}) wait=${waitT.toFixed(2)} ct=${curThreat} ev=${evacWp ? `(${evacWp.x.toFixed(0)},${evacWp.y.toFixed(0)})` : '-'} seen=${seenNow} by=${world.seenBy} guards=${world.guards.map((g) => `${g.name}:${g.state}@${g.x.toFixed(0)},${g.y.toFixed(0)}:${(g.angle * 180 / Math.PI).toFixed(0)}`).join(' ')}`);
    }
    stepWorld(world, dt, controls);
    steps++;
    if (world.peakSeen > maxPeak) maxPeak = world.peakSeen;
    if (world.alarmCount > 0) break;
  }

  const grade = world.grade;
  return {
    finished: world.finished,
    grade,
    peakSeen: maxPeak,
    time: world.runTime,
    toll: world.toll,
    alarmCount: world.alarmCount,
    nearMissCount: world.nearMissCount || 0,
    steps,
    replans,
    timedOut: !world.finished && world.alarmCount === 0,
    world,
  };
}
