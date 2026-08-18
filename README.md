# Carom

**Carom** is a neon, top-down paddle duel that runs entirely in the browser. Two
paddles face each other across a dark field while a single ball ricochets between
them, off the top and bottom walls, and off a pair of fixed, slowly rotating
obstacles in the middle of the field. A player scores when the ball passes the
far edge behind their opponent's paddle.

Its defining mechanic is **spin**: the motion of a paddle at the moment it
strikes the ball curves the ball's flight afterward, so skilled play is about
shaping the ball's path rather than simply blocking it. The rotating obstacles
turn the open field into a bank-shot puzzle.

## Features

- **Solo** mode against a competent, beatable AI opponent.
- **Versus** mode for two local players sharing the keyboard.
- Real-time Canvas 2D rendering with neon glow, a tapering ball trail, and
  oriented, swaying/rotating obstacles.
- A deterministic, fixed-timestep (120 Hz) physics core with a seeded RNG, so
  every rally reproduces exactly from the same seed and inputs.
- Synthesized Web Audio (no audio files) with a mute toggle.
- A `window.__carom` debugging & automation API and a read-only debug overlay
  for driving and inspecting the game from code.

## Install

```bash
npm ci
```

Node.js and npm are all you need — there is no other toolchain to install.

## Develop

```bash
npm run serve -- dist 4173   # serve the built site (after `npm run build`)
# or use any static server on the project root, e.g. `npx --yes serve dist`
```

For iterative development with the TypeScript source, run the typechecker and a
bundler watch:

```bash
npm run typecheck            # tsc --noEmit
node build.mjs               # rebuild dist/ on change
```

Open the game at `http://localhost:4173/`. The play area is a fixed 1280×720
logical canvas that scales to fit any window while preserving its 16:9 aspect
ratio, letterboxed with the background color.

## Production build

```bash
npm run build
```

This runs `node build.mjs`, which bundles the TypeScript source with esbuild and
emits the complete static site into **`dist/`** — `index.html` plus `main.js`.
Serve that directory as-is at the root of any static file server. No backend, no
runtime network calls, no credentials.

## Controls

### Menus (keyboard only)
- `↑` / `↓` or `W` / `S` — move selection
- `Enter` or `Space` — confirm
- `Esc` — back

### Solo (player one vs. AI)
- `W` / `S` or `↑` / `↓` — move your (left) paddle
- `P` or `Esc` — pause
- `M` — mute

### Versus (two local players)
- Player one: `W` / `S`
- Player two: `↑` / `↓`
- `P` or `Esc` — pause
- `M` — mute

### Debug
- `` ` `` (backtick) — toggle the read-only debug overlay

## Match flow

First to **11** points wins, and the winner must lead by at least **2**. At
10–10, play continues until one player is two points ahead. After each point the
ball re-launches toward the player who was just scored on; the first serve of a
match always travels toward player one.

## The `window.__carom` automation API

The game exposes a single object on `window.__carom` for debugging and
automation. It is inert during normal play. Highlights:

```js
__carom.version                // 1
__carom.reset({ seed: 42 })    // back to title; seeds all randomness; manual step
__carom.startMatch("solo")     // open a match on the countdown
__carom.serve()                // launch the ball now
__carom.setBall(0, { x, y, vx, vy, spin })
__carom.setPaddle("left", { cy, vy })
__carom.setScore(p1, p2)
__carom.setObstacleClock(t)    // pose obstacles (held still while driven)
__carom.setAiControl(true)     // Solo: hand the right paddle back to the AI
__carom.step(120)              // advance 120 fixed ticks (1s of game time)
__carom.setAutoStep(true)      // hand the clock back to real time
__carom.snapshot()             // JSON-serializable state read
__carom.press("Enter")         // inject keyboard input
__carom.keyDown("KeyW"); __carom.keyUp("KeyW")
```

`step(ticks)` requires a non-negative integer; fractional or negative values
throw. Calling `reset` or `step` (or any control operation) switches the game to
manual stepping, so the wall clock stops feeding the simulation and `step` is
the only thing that advances it. `snapshot()` returns the full live state
described in `specs/instrumentation.md`.

## Project layout

```
src/
  constants.ts    # all tuned numbers, palette, geometry
  types.ts        # State and related types
  sim.ts          # deterministic, render-free physics core (120 Hz)
  game.ts         # state machine, input, AI, and the __carom API surface
  render.ts       # Canvas 2D rendering: field, paddles, ball+trail, HUD, menus, overlay
  audio.ts        # Web Audio synthesized blips
  main.ts         # entry: canvas setup, animation loop, window.__carom
index.html        # dev entry (build patches the script path into dist/)
build.mjs         # esbuild bundler -> dist/
serve.mjs         # tiny static file server for local testing
specs/            # the design specification (authoritative)
proof/            # captured screenshots and clip evidencing the running game
```

## Design notes

All positions, sizes, and speeds are in logical pixels on a fixed `1280×720`
play area. Gameplay logic operates in that space, independent of the rendered
scale. The palette and monospace type stack are defined in `src/constants.ts` so
the game renders identically offline with no web-font download.
