# Sky Leap 🐿️

A casual one-thumb vertical climber in the spirit of early Flash games. A squirrel
auto-bounces up an endless tree — you only steer left and right. Grab acorns for
bonus points, dodge patrolling hawks, and climb as high as you can before you fall.
The higher you go, the sparser the branches and the deeper the sky (day fades to a
starry night up top).

**▶ Play:** <http://www.kylekoza.com/skyleap/>

Built with **vanilla JavaScript + HTML5 Canvas** — no dependencies, no build step,
no framework.

## Controls

| Platform | Steer | Start / Retry |
|----------|-------|---------------|
| Desktop  | ← / → or A / D | Space, Enter, or click |
| Mobile   | Drag left/right anywhere, or tilt the device¹ | Tap |

The squirrel bounces automatically every time it lands — you only control
horizontal movement, and a partial drag holds a proportional speed. Run off one
side of the screen and you wrap around to the other. Tap 🔊 (top-right) to mute.

¹ Tilt steering uses the device-orientation sensor, which browsers only expose on a
**secure (HTTPS)** origin. It won't work over plain `http://`; drag steering always
does.

## Run locally

It's a static site, so either works:

- **Open `index.html` directly** — double-click it or drag it onto a browser. The
  scripts are classic (non-module), so this works straight from `file://`.
- **Or serve it** with any static server, e.g. `python3 -m http.server` then open
  <http://localhost:8000>.

## How it works

- **Scoring** — your score is height climbed in "meters" plus acorn bonuses (each
  acorn is +25 and pops a floating "+25"; the 🌰 counter tracks the run's tally).
- **Leaderboard** — your top 10 climbs are saved to `localStorage`, each stamped
  with its date, and shown on the title and game-over screens.
- **Procedural, always beatable** — branches grow inward from a trunk on alternating
  sides, and their vertical spacing is capped below the squirrel's max jump height,
  so every generated run is reachable.
- **Difficulty** ramps gently with altitude: branches narrow and spread out, and
  hawks grow more frequent.
- **Presentation** — an altitude-reactive sky (day → dusk → stars), a sun with rays,
  drifting parallax clouds and hills, a leafy tree with berries, plus squash-stretch,
  particles, and procedural WebAudio sound effects (no audio files).
- **Performance** — branches, acorns, hawks, and particles are object-pooled, and the
  game runs on a fixed-timestep loop so physics is framerate-independent.

## Project layout

```
index.html            Canvas + HUD/overlay markup; on-screen error reporter
css/style.css         Responsive layout, HUD pills, title/game-over cards
js/
  main.js             Canvas setup, responsive scaling, fixed-timestep loop
  game.js             State machine, collisions, scoring, background rendering
  config.js           All tunable constants (physics, spawn rates, sky, colors)
  input.js            Keyboard + touch-drag + device-tilt -> one steer value
  utils.js            Math, color-lerp, and AABB collision helpers
  entities/           player, platform (branch), acorn, hawk
  systems/            camera, spawner, particles, audio, storage (leaderboard)
assets/               Reserved for sprite art (currently everything is drawn in code)
```

## Tuning

Most feel/balance knobs live in [`js/config.js`](js/config.js):

- **`PHYSICS`** — `GRAVITY`, `JUMP_VELOCITY`, `MOVE_SPEED` (top steer speed), and
  `MOVE_RESPONSE` (how quickly horizontal velocity tracks the steer target; higher =
  tighter, less inertia).
- **`BRANCH` / `ACORN` / `HAWK`** — sizes, gaps, spawn rates, hawk speed/frequency.
- **`DIFFICULTY.RAMP_METERS`** — how many meters the easy→hard ramp spans.
- **`SKY` / `COLORS`** — altitude gradient stops, star threshold, palette.

Touch/tilt sensitivity lives in [`js/input.js`](js/input.js): `DRAG_FULL_PX` (drag
distance for full-speed steering) and `TILT_FULL_DEG` (tilt angle for the same).

## Deploying

Hosted on **GitHub Pages** from `main` at the repo root. A `.nojekyll` file makes
Pages publish the files as-is (no Jekyll build). Script/style tags carry a `?v=N`
query for cache-busting — **bump `N` in [`index.html`](index.html) whenever you
change a JS or CSS file** so browsers refetch instead of serving a stale copy.

## Ideas for later

- Sprite art (the `assets/` folder is ready for PNGs).
- Power-ups (a flying-squirrel glide, a jetpack acorn) and moving/breakable branches.
- An online leaderboard, and HTTPS so tilt steering works on phones.
