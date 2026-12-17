# MOONPATCH — The Aviary Hall

[![make.fun best stealth game](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![make.fun rank](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/stealth-fb3-r3-20261217/rank.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![make.fun reward](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/stealth-fb3-r3-20261217/reward.svg)](https://make.fun/c/best-stealth-game-20261216-1200)

A top-down museum-moonlight stealth game. Four stone guards watch the gallery with solid red cones. A moving blue moonpatch is the only light that hides you in the open. Statue guards remember the route that caught you and add it to their patrol.

## Screenshots

| | |
|---|---|
| ![Cover — The Aviary Hall](screenshots/1-cover.jpg) | ![Recovery — Hall of Basalt](screenshots/2-recovery.jpg) |
| ![Masking — The Lapidary](screenshots/3-masking.jpg) | ![Title and campaign](screenshots/4-title.jpg) |

## Play

```bash
node serve.ts --port 8090
# open http://localhost:8080 (or the port you passed)
```

No build step, no dependencies, no network requests. The game is static files in `game/`.

## Controls

| Key | Action |
|---|---|
| WASD / arrows | Move |
| Shift | Dash (loud) |
| Space | Wait ($44) |
| Q | Marble ×2 ($25, distracts) |
| F | Smoke ×1 ($150, blocks sight) |
| B | Ring fire bell (freezes the moon clock 6 s, guards investigate, +20% wary) |
| 1 / 2 / 3 | Select tool (marble / smoke / bell) |
| Click | Throw the selected tool |
| E | Steal the idol / exit |
| Tab | Almanac (level select) |
| P | Pause |

## Rules

- Stay inside the blue moonpatch or behind labelled cover. Solid red cones see you.
- Steal the glowing idol with E within 52 px, then reach the bright green EXIT.
- WARY rises while seen and cools at 9.67%/s. At 100% the alarm costs $120, seals the exit for 4 s, returns you to the start, and teaches that statue guard your route.
- Tools add to your toll: WAIT $44, MARBLE $25, SMOKE $150, PICK $75 (auto-used on steal), ALARM $120. `TAKE = idol − toll`.
- Grade S needs 82+ and no alarm. Three medals per level: UNSEEN, ON PAR, FULL PURSE.

## Scale

- 384 levels: 48 galleries × 8 cycles, 6 wings (West, North, East, South, Vault, Attic)
- 1,152 medals, 20 cover kinds, 16 named statue guards, 4 guards and 7 cover props per level
- The cover level is level 7 of 384, "The Aviary Hall" (id 6)

## Verify

```bash
node tools/verify.mjs
```

Recomputes every printed count from generated level data, then drives the real simulation with a deterministic stealth bot on all 384 levels. Latest run: `finished=384/384 unseen=384/384 on_par=384/384 full_purse=384/384 S=384/384 medals_earned=1152/1152 alarms=0`, `worst_peak_seen=12.0% (level 141)`, `RESULT counts=PASS bot_unseen=PASS`.

## Layout

- `game/` — static game: `index.html`, `src/{world,actors,systems,render,engine,data}/`
- `tools/bot.mjs` — deterministic solver used by the verifier
- `tools/verify.mjs` — count and solvability verifier
- `tools/shoot.mjs` — Chrome CDP screenshot harness
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts` — make.fun entry and local server
- `screenshots/` — four 1024×640 captures; `1-cover.jpg` is the cover

## License

MIT — see [LICENSE](LICENSE).
