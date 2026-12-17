// Playfield compositor: floor, moonpatch, cover, cones, smoke, guards, player, objective, cues.
import { FIELD } from '../config.js';
import { drawFloor } from './drawFloor.js';
import { drawMoonpatch } from './drawMoonpatch.js';
import { drawCover } from './drawCover.js';
import { drawCones } from './drawCones.js';
import { drawGuards } from './drawGuards.js';
import { drawPlayer } from './drawPlayer.js';
import { drawObjective } from './drawObjective.js';
import { drawCues, drawSmoke, drawNearMissStrip } from './drawCues.js';

export function renderPlay(ctx, world) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
  ctx.clip();
  ctx.translate(FIELD.x, FIELD.y);
  drawFloor(ctx, world);
  drawMoonpatch(ctx, world);
  drawCover(ctx, world);
  drawCones(ctx, world);
  drawSmoke(ctx, world);
  drawGuards(ctx, world);
  drawPlayer(ctx, world);
  drawObjective(ctx, world);
  drawCues(ctx, world);
  ctx.restore();
  drawNearMissStrip(ctx, world);
}
