// The moonpatch: a broad safe band that jumps to a forecast lane on a fixed clock.
import { FIELD } from '../config.js';

export const BAND_HALF_WIDTH = 62;
export const MOON_PHASE = 6.4;
export const HUM_PERIOD = 4.0;
export const HUM_ACTIVE = 1.5;
export const HUM_OFFSET = 0.8;

export function makeBand(orientation, lanes, startIndex = 0, phaseDuration = MOON_PHASE) {
  const n = {
    diagUp: { nx: Math.SQRT1_2, ny: Math.SQRT1_2 },
    diagDown: { nx: Math.SQRT1_2, ny: -Math.SQRT1_2 },
    vertical: { nx: 1, ny: 0 },
    horizontal: { nx: 0, ny: 1 },
  }[orientation];
  return {
    orientation,
    nx: n.nx,
    ny: n.ny,
    lanes: lanes.slice(),
    startIndex: ((startIndex % lanes.length) + lanes.length) % lanes.length,
    halfWidth: BAND_HALF_WIDTH,
    phaseDuration,
  };
}

export function bandCoord(band, x, y) {
  return band.nx * x + band.ny * y;
}

export function bandState(band, clock) {
  const count = band.lanes.length;
  const phase = Math.max(0, clock) / band.phaseDuration;
  const step = Math.floor(phase);
  const currentIndex = (band.startIndex + step) % count;
  const nextIndex = (currentIndex + 1) % count;
  const timeToChange = band.phaseDuration - (Math.max(0, clock) % band.phaseDuration);
  return {
    currentIndex,
    nextIndex,
    currentLane: band.lanes[currentIndex],
    nextLane: band.lanes[nextIndex],
    timeToChange,
    progress: 1 - timeToChange / band.phaseDuration,
  };
}

export function inMoonpatch(band, clock, x, y, margin = 0) {
  const st = bandState(band, clock);
  return Math.abs(bandCoord(band, x, y) - st.currentLane) <= band.halfWidth - margin;
}

export function inLane(band, laneIndex, x, y, margin = 0) {
  return Math.abs(bandCoord(band, x, y) - band.lanes[laneIndex]) <= band.halfWidth - margin;
}

// Geometry of a lane's centre line, used by the renderer.
export function laneLine(band, lane, pad = 900) {
  const px = band.nx * lane;
  const py = band.ny * lane;
  const dx = -band.ny;
  const dy = band.nx;
  return {
    ax: px - dx * pad,
    ay: py - dy * pad,
    bx: px + dx * pad,
    by: py + dy * pad,
    nx: band.nx,
    ny: band.ny,
    dx,
    dy,
  };
}

export function humState(clock) {
  const phase = (((clock + HUM_OFFSET) % HUM_PERIOD) + HUM_PERIOD) % HUM_PERIOD;
  const active = phase < HUM_ACTIVE;
  return {
    active,
    remaining: active ? HUM_ACTIVE - phase : HUM_PERIOD - phase,
    nextIn: active ? 0 : HUM_PERIOD - phase,
    label: active ? 'masks now' : 'masks soon',
  };
}

export function fieldCorners() {
  return [
    { x: 0, y: 0 },
    { x: FIELD.w, y: 0 },
    { x: FIELD.w, y: FIELD.h },
    { x: 0, y: FIELD.h },
  ];
}
