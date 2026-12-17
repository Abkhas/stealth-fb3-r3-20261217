// Game shell: screens, input routing, shot staging, save + audio hooks and the render loop.
import { W, H, FIELD, LEVEL_COUNT, CYCLES_PER_GALLERY, COVER_LEVEL_ID } from './config.js';
import { createInput } from './engine/input.js';
import { createAudio } from './engine/audio.js';
import {
  defaultProgress, loadProgress, saveProgress, memoryForLevel, recordMemory, recordResult,
} from './engine/save.js';
import { generateLevel } from './world/level.js';
import { createWorld, refreshDerived } from './world/world.js';
import { buildCone } from './world/raycast.js';
import { stepWorld } from './systems/update.js';
import { trySteal } from './systems/objectives.js';
import { useMarble, useSmoke, useBell, startWait } from './systems/tricks.js';
import { renderPlay } from './render/renderPlay.js';
import { drawHeader } from './render/hudHeader.js';
import { drawRail } from './render/hudRail.js';
import { drawFooter } from './render/hudFooter.js';
import {
  drawTitle, drawAlmanac, drawPause, drawGrade, almanacLayout, ALMANAC_PAGE_SIZE,
} from './render/screens.js';

const SHOTS = new Set(['cover', 'recovery', 'masking', 'title', 'almanac']);

function stagedProgress() {
  const p = defaultProgress();
  const letters = ['S', 'S', 'A', 'S', 'A', 'S', 'A', 'S', 'A'];
  for (let i = 0; i < 9; i++) {
    const letter = letters[i];
    const score = letter === 'S' ? 88 + (i % 4) * 2 : 70 + (i % 3) * 3;
    p.best[String(i)] = {
      letter,
      score,
      take: 960 + (i % 5) * 40 - (i % 3) * 25,
      time: 38 + i,
      par: 42 + (i % 4) * 2,
      peakSeen: 0.18 + (i % 3) * 0.08,
      medals: letter === 'S' ? 3 : 2,
    };
    p.medals[String(i)] = letter === 'S' ? ['unseen', 'par', 'purse'] : ['unseen', 'par'];
  }
  p.memory['6'] = { Ceres: 1 };
  p.unlocked = 12;
  p.lastLevel = 9;
  return p;
}

function stageGuards(world, overrides = {}) {
  for (const [name, patch] of Object.entries(overrides)) {
    const g = world.guards.find((x) => x.name === name) || world.guards[Number(name)];
    if (g) Object.assign(g, patch);
  }
}

function makeShotWorld(id, opts = {}) {
  const level = generateLevel(id, opts.memory || {});
  const world = createWorld(level, opts);
  if (opts.guardOverrides) stageGuards(world, opts.guardOverrides);
  if (opts.player) Object.assign(world.player, opts.player);
  if (opts.after) opts.after(world);
  refreshDerived(world);
  for (const g of world.guards) buildCone(g, world.coverRects);
  return world;
}

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const audio = createAudio();
  const params = new URLSearchParams(window.location.search);
  const shotParam = params.get('shot');
  const shot = SHOTS.has(shotParam) ? shotParam : null;

  const game = {
    canvas,
    ctx,
    input,
    audio,
    shot,
    frozen: !!shot,
    screen: 'title',
    progress: loadProgress(),
    world: null,
    almanacGallery: 0,
    almanacCycle: 0,
    lastBest: null,
    lastTime: 0,
    toast: null,
  };

  audio.setEnabled(game.progress.sound !== false);

  function toast(text, t = 1.8) {
    game.toast = { text, t };
  }

  function attachHooks(world) {
    world.onTool = (name) => audio.play(name);
    world.onWait = () => audio.play('wait');
    world.onWaitDone = (name) => {
      world.message = { text: `${name} shrugs and resets to patrol`, t: 1.8 };
    };
    world.onSteal = () => audio.play('steal');
    world.onNearMiss = () => audio.play('near');
    world.onAlarm = () => audio.play('alarm');
    world.onMemory = (name, count) => {
      recordMemory(game.progress, world.level.id, name, count);
    };
    world.onDenied = (text) => {
      world.message = { text, t: 1.6 };
      audio.play('denied');
    };
    world.onFinish = (grade) => {
      recordResult(game.progress, world.level.id, grade);
      const best = game.progress.best[String(world.level.id)];
      game.lastBest = best ? best.letter : grade.letter;
      game.screen = 'grade';
      audio.play('exit');
    };
  }

  function startLevel(id) {
    const levelId = Math.max(0, Math.min(LEVEL_COUNT - 1, Math.floor(id)));
    const memory = memoryForLevel(game.progress, levelId);
    const level = generateLevel(levelId, memory);
    const world = createWorld(level, { memory });
    attachHooks(world);
    game.world = world;
    game.screen = 'play';
    game.lastBest = null;
    game.progress.lastLevel = levelId;
    saveProgress(game.progress);
    audio.resume();
    input.endFrame();
  }

  function openAlmanac(gallery = game.almanacGallery, cycle = game.almanacCycle) {
    game.almanacGallery = Math.max(0, Math.min(47, gallery));
    game.almanacCycle = Math.max(0, Math.min(CYCLES_PER_GALLERY - 1, cycle));
    game.screen = 'almanac';
  }

  function toggleSound() {
    game.progress.sound = game.progress.sound === false;
    audio.setEnabled(game.progress.sound);
    saveProgress(game.progress);
    if (game.progress.sound) audio.resume();
  }

  function applyShot() {
    if (!shot) return;
    if (shot === 'title') {
      game.progress = stagedProgress();
      game.screen = 'title';
      return;
    }
    if (shot === 'almanac') {
      game.progress = stagedProgress();
      game.almanacGallery = 0;
      game.almanacCycle = 6;
      game.screen = 'almanac';
      return;
    }
    if (shot === 'cover') {
      game.world = makeShotWorld(COVER_LEVEL_ID, {
        moonClock: 3.2,
        runTime: 41,
        wary: 0.76,
        peakSeen: 0.76,
        nearMissCount: 1,
        memory: { Ceres: 1 },
        keepNearMiss: true,
        nearMiss: { active: true, t: 0, guard: 'Ceres', alarm: false },
        footfall: 0.22,
        player: { angle: -0.43 },
      });
      game.screen = 'play';
      return;
    }
    if (shot === 'recovery') {
      const id = 9;
      const level = generateLevel(id);
      const g0 = level.guards[0];
      game.world = makeShotWorld(id, {
        moonClock: 9.6,
        runTime: 29,
        wary: 0.58,
        peakSeen: 0.64,
        nearMissCount: 1,
        memory: { [g0.name]: 1 },
        keepNearMiss: true,
        nearMiss: { active: true, t: 0, guard: g0.name, alarm: false },
        footfall: 0.1,
        player: { x: 140, y: 390, angle: 0.25 },
        guardOverrides: { 0: { state: 'losing interest', suspicion: 0.64, memory: 1, stateTimer: 0 } },
      });
      game.screen = 'play';
      return;
    }
    if (shot === 'masking') {
      const id = 23;
      const level = generateLevel(id);
      const g0 = level.guards[0];
      game.world = makeShotWorld(id, {
        moonClock: 3.6,
        runTime: 33,
        wary: 0.34,
        peakSeen: 0.52,
        nearMissCount: 0,
        toll: 150,
        footfall: 0.12,
        player: { angle: -0.5 },
        after: (world) => {
          world.smokeCount = 0;
          world.smoke = [{ x: 430, y: 240, radius: 62, t: 3.8, max: 5.0 }];
        },
        guardOverrides: {
          0: { state: 'investigates', stateTimer: 2.0, suspicion: 0.48, investigate: { x: 430, y: 240 } },
        },
      });
      game.screen = 'play';
    }
  }

  function handleAlmanacClick() {
    if (!input.mouse.clicked) return;
    const mx = input.mouse.x;
    const my = input.mouse.y;
    const page = Math.floor(game.almanacGallery / ALMANAC_PAGE_SIZE);
    const layout = almanacLayout(page);
    for (const t of layout.tabs) {
      if (mx >= t.x && mx <= t.x + t.w && my >= t.y && my <= t.y + t.h) {
        if (t.page !== page) {
          game.almanacGallery = t.page * ALMANAC_PAGE_SIZE;
          game.almanacCycle = 0;
          audio.play('click');
        }
        return;
      }
    }
    for (const card of layout.cards) {
      for (const cell of card.cycles) {
        if (mx >= cell.x && mx <= cell.x + cell.w && my >= cell.y && my <= cell.y + cell.h) {
          const wasSelected = game.almanacGallery === card.galleryIndex && game.almanacCycle === cell.cycle;
          game.almanacGallery = card.galleryIndex;
          game.almanacCycle = cell.cycle;
          if (wasSelected) {
            if (cell.id < game.progress.unlocked) startLevel(cell.id);
            else {
              audio.play('denied');
              toast('Clear the previous level to unlock this cycle');
            }
          } else {
            audio.play('click');
          }
          return;
        }
      }
    }
  }

  function handleInput(dt) {
    if (game.toast) {
      game.toast.t -= dt;
      if (game.toast.t <= 0) game.toast = null;
    }
    if (game.screen === 'title') {
      if (input.consume('Enter') || input.consume('NumpadEnter')) {
        audio.resume();
        audio.play('click');
        startLevel(game.progress.lastLevel);
      } else if (input.consume('Tab')) {
        audio.play('click');
        openAlmanac(Math.floor(game.progress.lastLevel / CYCLES_PER_GALLERY), game.progress.lastLevel % CYCLES_PER_GALLERY);
      } else if (input.consume('KeyM')) {
        toggleSound();
      }
      return;
    }

    if (game.screen === 'almanac') {
      const gallery = game.almanacGallery;
      const cycle = game.almanacCycle;
      if (input.consume('Tab') || input.consume('Escape')) {
        audio.play('click');
        game.screen = 'title';
      } else if (input.consume('ArrowLeft')) {
        game.almanacCycle = (cycle + CYCLES_PER_GALLERY - 1) % CYCLES_PER_GALLERY;
        audio.play('click');
      } else if (input.consume('ArrowRight')) {
        game.almanacCycle = (cycle + 1) % CYCLES_PER_GALLERY;
        audio.play('click');
      } else if (input.consume('ArrowUp')) {
        game.almanacGallery = (gallery + 48 - 4) % 48;
        audio.play('click');
      } else if (input.consume('ArrowDown')) {
        game.almanacGallery = (gallery + 4) % 48;
        audio.play('click');
      } else if (input.consume('KeyQ')) {
        const page = Math.floor(gallery / ALMANAC_PAGE_SIZE);
        const np = (page + 3) % 4;
        game.almanacGallery = np * ALMANAC_PAGE_SIZE + (gallery % ALMANAC_PAGE_SIZE);
        audio.play('click');
      } else if (input.consume('KeyE')) {
        const page = Math.floor(gallery / ALMANAC_PAGE_SIZE);
        const np = (page + 1) % 4;
        game.almanacGallery = np * ALMANAC_PAGE_SIZE + (gallery % ALMANAC_PAGE_SIZE);
        audio.play('click');
      } else if (input.consume('Enter') || input.consume('NumpadEnter')) {
        const id = game.almanacGallery * CYCLES_PER_GALLERY + game.almanacCycle;
        if (id < game.progress.unlocked) {
          audio.play('click');
          startLevel(id);
        } else {
          audio.play('denied');
          toast('Clear the previous level to unlock this cycle');
        }
      } else {
        handleAlmanacClick();
      }
      return;
    }

    if (game.screen === 'pause') {
      if (input.consume('KeyP') || input.consume('Escape') || input.consume('Enter') || input.consume('NumpadEnter')) {
        audio.play('click');
        game.screen = 'play';
      } else if (input.consume('KeyR')) {
        audio.play('click');
        startLevel(game.world.level.id);
      } else if (input.consume('Tab')) {
        audio.play('click');
        openAlmanac(game.world.level.galleryIndex, game.world.level.cycle);
      } else if (input.consume('KeyT')) {
        audio.play('click');
        game.world = null;
        game.screen = 'title';
      } else if (input.consume('KeyM')) {
        toggleSound();
      }
      return;
    }

    if (game.screen === 'grade') {
      if (input.consume('Enter') || input.consume('NumpadEnter')) {
        const next = Math.min(LEVEL_COUNT - 1, game.world.level.id + 1);
        audio.play('click');
        startLevel(next);
      } else if (input.consume('KeyR')) {
        audio.play('click');
        startLevel(game.world.level.id);
      } else if (input.consume('Tab')) {
        audio.play('click');
        openAlmanac(game.world.level.galleryIndex, game.world.level.cycle);
      } else if (input.consume('KeyT')) {
        audio.play('click');
        game.world = null;
        game.screen = 'title';
      }
      return;
    }

    if (game.screen === 'play') {
      const world = game.world;
      if (!world) return;
      if (input.consume('KeyP') || input.consume('Escape')) {
        audio.play('click');
        game.screen = 'pause';
        return;
      }
      if (input.consume('Tab')) {
        audio.play('click');
        openAlmanac(world.level.galleryIndex, world.level.cycle);
        return;
      }
      if (input.consume('KeyR')) {
        audio.play('click');
        startLevel(world.level.id);
        return;
      }
      if (input.consume('KeyM')) toggleSound();

      if (input.consume('Digit1')) { world.activeTool = 'marble'; audio.play('click'); }
      if (input.consume('Digit2')) { world.activeTool = 'smoke'; audio.play('click'); }
      if (input.consume('Digit3')) { world.activeTool = 'bell'; audio.play('click'); }

      if (input.consume('Space')) startWait(world);
      if (input.consume('KeyQ')) useMarble(world);
      if (input.consume('KeyF')) useSmoke(world, world.player.x, world.player.y);
      if (input.consume('KeyB')) useBell(world);
      if (input.consume('KeyE')) trySteal(world);

      if (input.mouse.clicked && !world.finished) {
        const wx = input.mouse.x;
        const wy = input.mouse.y - FIELD.y;
        const inField = wx >= 0 && wx <= FIELD.w && wy >= 0 && wy <= FIELD.h;
        if (inField) {
          if (world.activeTool === 'marble') useMarble(world, wx, wy);
          else if (world.activeTool === 'smoke') useSmoke(world, wx, wy);
          else if (world.activeTool === 'bell') useBell(world);
        }
      }

      const mv = input.moveVector();
      const controls = { dx: mv.dx, dy: mv.dy, dash: input.dash() };
      stepWorld(world, dt, controls);
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    if (game.screen === 'title') {
      drawTitle(ctx, game);
    } else if (game.screen === 'almanac') {
      drawAlmanac(ctx, game);
    } else if (game.world) {
      renderPlay(ctx, game.world);
      drawHeader(ctx, game.world);
      drawRail(ctx, game.world, game.progress);
      drawFooter(ctx, game.world, game.progress);
      if (game.screen === 'pause') drawPause(ctx, game);
      else if (game.screen === 'grade') drawGrade(ctx, game);
    } else {
      drawTitle(ctx, game);
    }
    if (game.toast) {
      const text = game.toast.text;
      const size = 12;
      ctx.save();
      ctx.font = `800 ${size}px "Segoe UI", Arial, sans-serif`;
      const tw = ctx.measureText(text).width;
      const w = Math.ceil(tw + 32);
      const x = (W - w) / 2;
      const y = 70;
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = 'rgba(16,22,32,0.95)';
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, w, 30, 7);
      ctx.fill();
      ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#ffe4b0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, W / 2, y + 15.5);
      ctx.restore();
    }
  }

  let last = 0;
  function frame(ts) {
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
    last = ts;
    if (!game.frozen) {
      handleInput(dt);
      if (game.screen === 'play' && game.world) {
        // stepWorld is called inside handleInput for play; keep this guard for clarity.
      }
    }
    render();
    input.endFrame();
    requestAnimationFrame(frame);
  }

  game.start = () => {
    applyShot();
    requestAnimationFrame(frame);
  };
  game.startLevel = startLevel;
  game.openAlmanac = openAlmanac;
  game.toggleSound = toggleSound;
  game.showToast = toast;
  return game;
}
