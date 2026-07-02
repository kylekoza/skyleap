# Sky Leap 🐿️

A casual one-thumb vertical climber in the spirit of early Flash games. A squirrel
auto-bounces up an endless run of branches — you just steer left and right. Grab
acorns for bonus points, dodge patrolling hawks, and climb as high as you can
before you fall.

Built with **vanilla JavaScript + HTML5 Canvas**. No dependencies, no build step.

## Run it

**Just open `index.html` in a browser** — double-click it, or drag it onto a
browser window. No server, no build step, no dependencies.

(If you prefer to serve it over HTTP anyway, any static server works, e.g.
`python3 -m http.server` then open <http://localhost:8000>.)

## Controls

| Platform | Steer | Start / Retry |
|----------|-------|---------------|
| Desktop  | ← / → or A / D | Space, Enter, or click |
| Mobile   | Tilt the device, or drag left/right on screen | Tap |

The squirrel bounces automatically every time it lands — you only control
horizontal movement. Exit one side of the screen and you wrap around to the other.
Tap the 🔊 button (top-right) to mute.

## How it works

- **Scoring** — your score is the height climbed in "meters" plus acorn bonuses
  (each acorn is +25 and shows a floating popup; the 🌰 counter tracks how many
  you've grabbed this run).
- **Leaderboard** — your top 10 climbs over time are saved to `localStorage`, each
  stamped with its date, and shown on the title and game-over screens.
- **Difficulty** ramps with altitude: branches get narrower and more spread out,
  and hawks appear more often. Branch spacing is capped below the squirrel's max
  jump height, so every run is always beatable.
- **Performance** — branches, acorns, hawks, and particles are all object-pooled,
  and the game runs on a fixed-timestep loop so physics is framerate-independent.

## Project layout

```
index.html            Canvas + HUD/overlay markup
css/style.css         Responsive layout, HUD, title/game-over screens
js/
  main.js             Canvas setup, responsive scaling, fixed-timestep loop
  game.js             State machine, collisions, scoring, background
  config.js           All tunable constants (physics, spawn rates, colors)
  input.js            Keyboard + touch-drag + device-tilt -> one steer value
  utils.js            Math + AABB collision helpers
  entities/           player, platform (branch), acorn, hawk
  systems/            camera, spawner, particles, audio, storage
```

## Tuning

Almost everything you'd want to tweak lives in [`js/config.js`](js/config.js):
gravity and jump strength (`PHYSICS`), branch gaps and sizes (`BRANCH`), acorn
spawn rate and value (`ACORN`), hawk speed and frequency (`HAWK`), the
difficulty ramp distance (`DIFFICULTY`), and the color palette (`COLORS`).

## Ideas for later

- Sprite art (the `assets/` folder is ready for PNGs; the prototype draws
  everything with canvas shapes).
- Power-ups (a flying-squirrel glide, a jetpack acorn), moving/breakable
  branches, and an online leaderboard.
