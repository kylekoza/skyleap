// Bootstrap: sets up the canvas at a fixed virtual resolution scaled to fit the
// viewport (with devicePixelRatio for crispness), wires DOM overlays and input,
// and runs a fixed-timestep game loop.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const dom = {
  start: document.getElementById('start-screen'),
  gameover: document.getElementById('gameover-screen'),
  hud: document.getElementById('hud'),
  score: document.getElementById('score'),
  finalScore: document.getElementById('final-score'),
  acorns: document.getElementById('acorns'),
  startScores: document.getElementById('start-scores'),
  gameoverScores: document.getElementById('gameover-scores'),
  newBest: document.getElementById('new-best'),
};

// Fit the virtual VIEW into the window, preserving aspect ratio (letterboxed by
// the CSS-centered canvas). The drawing buffer stays at VIEW * dpr; we scale the
// context so all game code works in virtual units.
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const scale = Math.min(window.innerWidth / VIEW.WIDTH, window.innerHeight / VIEW.HEIGHT);
  const cssW = VIEW.WIDTH * scale;
  const cssH = VIEW.HEIGHT * scale;

  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  canvas.width = Math.round(VIEW.WIDTH * dpr);
  canvas.height = Math.round(VIEW.HEIGHT * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resize);
resize();

const input = new Input(canvas, () => game.action());
const game = new Game(ctx, dom, input);

// Mute toggle button.
const muteBtn = document.getElementById('mute-btn');
muteBtn.addEventListener('click', (e) => {
  e.stopPropagation(); // don't trigger start/restart
  const muted = game.toggleMute();
  muteBtn.textContent = muted ? '🔇' : '🔊';
});

// Fixed-timestep loop with an accumulator so physics is framerate-independent.
const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function frame(now) {
  let elapsed = (now - last) / 1000;
  last = now;
  if (elapsed > 0.25) elapsed = 0.25; // clamp after tab-switch stalls
  acc += elapsed;

  while (acc >= STEP) {
    game.update(STEP);
    acc -= STEP;
  }
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Signal the on-screen diagnostic that all scripts ran without a load error.
if (window.__diagBoot) window.__diagBoot();
