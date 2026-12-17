// Entry point: mount the canvas and start the game loop.
import { createGame } from './game.js';

const canvas = document.getElementById('game');
const game = createGame(canvas);
window.__moonpatch = game;
game.start();
