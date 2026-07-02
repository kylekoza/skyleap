// Game orchestration: state machine (menu / playing / gameover), update loop,
// collisions, scoring, background rendering, and HUD/overlay wiring.
const STATE = { MENU: 'menu', PLAYING: 'playing', GAMEOVER: 'gameover' };

class Game {
  constructor(ctx, dom, input) {
    this.ctx = ctx;
    // dom: { start, gameover, hud, score, finalScore, acorns, startScores,
    //        gameoverScores, newBest }
    this.dom = dom;
    this.input = input;
    this.audio = new AudioFX();

    this.player = new Player();
    this.camera = new Camera();
    this.spawner = new Spawner();
    this.particles = new Particles();

    this.state = STATE.MENU;
    this.score = 0;
    this.acornPoints = 0;
    this.acornCount = 0;
    this.floatingTexts = [];   // { x, y, text, life } in world space

    // Fixed starfield for high altitudes (positions in screen space).
    this.stars = Array.from({ length: 42 }, (_, i) => ({
      x: (Math.sin(i * 127.1) * 0.5 + 0.5) * VIEW.WIDTH,
      y: (Math.sin(i * 311.7) * 0.5 + 0.5) * VIEW.HEIGHT,
      r: 0.8 + (Math.sin(i * 74.7) * 0.5 + 0.5) * 1.4,
      tw: i * 0.7, // twinkle phase offset
    }));

    this._renderScores(this.dom.startScores, getScores());
    this._showOverlay(STATE.MENU);
  }

  // Called by input on tap/click/space/enter.
  action() {
    this.audio.unlock();
    if (this.state === STATE.MENU || this.state === STATE.GAMEOVER) {
      // Start first: enabling tilt can throw on iOS, and it must never block
      // the game from starting.
      this.start();
      this.input.enableTilt(); // request tilt from this user gesture
    }
  }

  start() {
    this.player.reset();
    this.camera.reset();
    this.spawner.reset();
    this.particles.reset();
    this.score = 0;
    this.acornPoints = 0;
    this.acornCount = 0;
    this.floatingTexts.length = 0;
    this.dom.score.textContent = '0';
    this.dom.acorns.textContent = '0';
    this.state = STATE.PLAYING;
    this._showOverlay(STATE.PLAYING);
  }

  _showOverlay(state) {
    this.dom.start.classList.toggle('hidden', state !== STATE.MENU);
    this.dom.gameover.classList.toggle('hidden', state !== STATE.GAMEOVER);
    this.dom.hud.classList.toggle('hidden', state !== STATE.PLAYING);
  }

  update(dt) {
    if (this.state !== STATE.PLAYING) return;

    const prevBottom = this.player.y + this.player.h / 2;
    this.player.update(dt, this.input.steer);
    this.camera.follow(this.player);
    this.spawner.update(dt, this.camera);
    this.particles.update(dt);
    this._updateFloatingTexts(dt);

    this._collideBranches(prevBottom);
    this._collideAcorns();
    this._collideHawks();
    this._updateScore();

    // Fall off the bottom of the screen -> game over.
    if (this.player.y - this.camera.y > VIEW.HEIGHT + this.player.h) {
      this._die(false);
    }
  }

  // Land only when moving downward and the feet cross the branch top.
  _collideBranches(prevBottom) {
    if (this.player.vy <= 0) return;
    const pb = this.player.bounds;
    const feet = pb.y + pb.h;
    for (const b of this.spawner.branches) {
      if (!b.active) continue;
      const overlapX = pb.x < b.x + b.w && pb.x + pb.w > b.x;
      // Feet passed through the branch top this frame.
      if (overlapX && prevBottom <= b.y + 6 && feet >= b.y) {
        this.player.y = b.y - this.player.h / 2;
        this.player.jump();
        this.audio.jump();
        this.particles.burst(this.player.x, b.y, 8, {
          color: '#c9a26a', speed: 160, spread: Math.PI, angle: Math.PI / 2, life: 0.4, size: 4,
        });
        return;
      }
    }
  }

  _collideAcorns() {
    const pb = this.player.bounds;
    for (const a of this.spawner.acorns) {
      if (!a.active) continue;
      if (aabb(pb, a.bounds)) {
        a.active = false;
        this.acornPoints += ACORN.POINTS;
        this.acornCount++;
        this.dom.acorns.textContent = this.acornCount;
        this.audio.acorn();
        this.particles.burst(a.x + a.w / 2, a.y + a.h / 2, 10, {
          color: '#ffd86b', speed: 220, life: 0.5, size: 3.5,
        });
        this.floatingTexts.push({
          x: a.x + a.w / 2, y: a.y, text: '+' + ACORN.POINTS, life: 0.9,
        });
      }
    }
  }

  _collideHawks() {
    const pb = this.player.bounds;
    for (const h of this.spawner.hawks) {
      if (!h.active) continue;
      if (aabb(pb, h.bounds)) {
        this._die(true);
        return;
      }
    }
  }

  _updateScore() {
    const climbed = -this.camera.highest * SCORE.METERS_PER_UNIT;
    this.score = Math.floor(climbed) + this.acornPoints;
    this.dom.score.textContent = this.score;
  }

  _die(byHawk) {
    this.state = STATE.GAMEOVER;
    this.audio.death();
    this.particles.burst(this.player.x, this.player.y, 20, {
      color: byHawk ? '#d24b4b' : '#b5651d', speed: 300, life: 0.7, size: 5,
    });
    const result = addScore(this.score);
    this.dom.finalScore.textContent = this.score;
    this.dom.newBest.classList.toggle('hidden', !result.isBest);
    this._renderScores(this.dom.gameoverScores, result.scores, result.rank);
    this._renderScores(this.dom.startScores, result.scores);
    this._showOverlay(STATE.GAMEOVER);
  }

  _updateFloatingTexts(dt) {
    for (const ft of this.floatingTexts) {
      ft.y -= 46 * dt;  // drift upward in the world
      ft.life -= dt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  // Renders a leaderboard list into a <ol>. Highlights the given rank if shown.
  _renderScores(el, scores, highlight = -1) {
    if (!el) return;
    if (!scores.length) {
      el.innerHTML = '<li class="empty">No climbs yet — go grab some acorns!</li>';
      return;
    }
    const fmt = (d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    el.innerHTML = scores
      .map((s, i) => {
        const cls = i === highlight ? ' class="me"' : '';
        return `<li${cls}><span class="rank">${i + 1}</span><span class="pts">${s.score} m</span><span class="date">${fmt(s.date)}</span></li>`;
      })
      .join('');
  }

  draw() {
    const ctx = this.ctx;
    this._drawBackground(ctx);

    // Don't render the world on the menu (keeps the title screen clean).
    if (this.state !== STATE.MENU) {
      this._drawTrunks(ctx, this.camera.y);
      this.spawner.draw(ctx, this.camera.y);
      this.particles.draw(ctx, this.camera.y);
      this.player.draw(ctx, this.camera.y);
      this._drawFloatingTexts(ctx, this.camera.y);
    }
    this._drawVignette(ctx);
  }

  // Sky gradient that deepens with altitude, sun with rays, drifting clouds,
  // stars up high, and two parallax hill layers that fade as you climb.
  _drawBackground(ctx) {
    const meters = Math.max(0, -this.camera.y * SCORE.METERS_PER_UNIT);
    const t1 = clamp(meters / SKY.MID_AT, 0, 1);
    const t2 = clamp((meters - SKY.MID_AT) / (SKY.HIGH_AT - SKY.MID_AT), 0, 1);
    // Piecewise blend (t2 > 0 only once t1 has saturated); lerpColor needs hex inputs.
    const top = t2 > 0 ? lerpColor(SKY.MID[0], SKY.HIGH[0], t2) : lerpColor(SKY.LOW[0], SKY.MID[0], t1);
    const bottom = t2 > 0 ? lerpColor(SKY.MID[1], SKY.HIGH[1], t2) : lerpColor(SKY.LOW[1], SKY.MID[1], t1);

    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.HEIGHT);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.WIDTH, VIEW.HEIGHT);

    this._drawStars(ctx, meters);
    this._drawSun(ctx);
    this._drawClouds(ctx, this.camera.y, t2);

    // Hills sink away and fade as you leave the ground behind.
    const hillFade = 1 - clamp(meters / 220, 0, 0.85);
    ctx.globalAlpha = hillFade;
    this._drawHills(ctx, 0.12, COLORS.hillFar, 90, VIEW.HEIGHT * (0.72 + t1 * 0.18));
    this._drawHills(ctx, 0.28, COLORS.hillNear, 130, VIEW.HEIGHT * (0.85 + t1 * 0.12));
    ctx.globalAlpha = 1;
  }

  _drawStars(ctx, meters) {
    const fade = clamp((meters - SKY.STARS_FROM) / 180, 0, 1);
    if (fade <= 0) return;
    const t = performance.now() / 1000;
    ctx.fillStyle = COLORS.star;
    for (const s of this.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(t * 2.2 + s.tw);
      ctx.globalAlpha = fade * twinkle * 0.9;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawSun(ctx) {
    const x = VIEW.WIDTH - 66, y = 74;
    const t = performance.now() / 1000;

    // Slowly rotating soft rays.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 0.06);
    ctx.fillStyle = COLORS.sunGlow;
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.lineTo(10, -78);
      ctx.lineTo(-10, -78);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = COLORS.sunGlow;
    ctx.beginPath();
    ctx.arc(x, y, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.sun;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fill();
    // Warm core.
    ctx.fillStyle = '#fff9d8';
    ctx.beginPath();
    ctx.arc(x - 6, y - 6, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clouds live in world space and scroll down slowly as you climb, wrapping so
  // there are always some on screen. They thin out at high altitude.
  _drawClouds(ctx, camY, highT = 0) {
    const clouds = [[70, 120, 1], [300, 260, 0.8], [160, 470, 1.15], [330, 640, 0.7], [90, 820, 0.9]];
    const span = VIEW.HEIGHT + 200;
    const drift = performance.now() / 1000 * 6; // gentle sideways drift
    ctx.globalAlpha = 1 - highT * 0.7;
    ctx.fillStyle = COLORS.cloud;
    for (const [cx, base, scale] of clouds) {
      let y = base - camY * 0.15;
      y = ((y % span) + span) % span - 100; // wrap into [-100, span-100)
      const x = ((cx + drift * scale) % (VIEW.WIDTH + 120)) - 60;
      this._cloud(ctx, x, y, scale);
    }
    ctx.globalAlpha = 1;
  }

  _cloud(ctx, x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
    ctx.arc(x + 26 * s, y + 6 * s, 18 * s, 0, Math.PI * 2);
    ctx.arc(x - 26 * s, y + 6 * s, 16 * s, 0, Math.PI * 2);
    ctx.arc(x, y + 10 * s, 22 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two bark columns framing the play area; texture scrolls with the camera.
  _drawTrunks(ctx, camY) {
    for (const leftSide of [true, false]) {
      const x = leftSide ? -8 : VIEW.WIDTH - TRUNK.WIDTH + 8;
      const w = TRUNK.WIDTH;
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, leftSide ? COLORS.trunkDark : COLORS.trunkLight);
      g.addColorStop(0.5, COLORS.trunk);
      g.addColorStop(1, leftSide ? COLORS.trunkLight : COLORS.trunkDark);
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, w, VIEW.HEIGHT);

      // Scrolling bark grooves for a sense of vertical motion.
      ctx.strokeStyle = COLORS.trunkDark;
      ctx.lineWidth = 2;
      const off = ((camY * 0.6) % 46 + 46) % 46;
      for (let y = -46 + off; y < VIEW.HEIGHT; y += 46) {
        ctx.beginPath();
        ctx.moveTo(x + w * 0.3, y);
        ctx.quadraticCurveTo(x + w * 0.5, y + 16, x + w * 0.35, y + 34);
        ctx.stroke();
      }

      // Occasional knots (every ~170px of climb, offset per side).
      const knotSpan = 170;
      const kOff = ((camY * 0.6) % knotSpan + knotSpan) % knotSpan + (leftSide ? 0 : 85);
      for (let y = -knotSpan + kOff; y < VIEW.HEIGHT + knotSpan; y += knotSpan) {
        const kx = x + w * (leftSide ? 0.55 : 0.45);
        ctx.fillStyle = COLORS.trunkDark;
        ctx.beginPath();
        ctx.ellipse(kx, y, 5.5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = COLORS.trunkLight;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(kx, y, 8, 11.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Inner-edge shadow where branches meet the trunk.
      const edgeX = leftSide ? x + w : x;
      const eg = ctx.createLinearGradient(leftSide ? edgeX - 10 : edgeX + 10, 0, edgeX, 0);
      eg.addColorStop(0, 'rgba(0,0,0,0)');
      eg.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = eg;
      ctx.fillRect(leftSide ? edgeX - 10 : edgeX, 0, 10, VIEW.HEIGHT);
    }
  }

  // Soft vignette to focus the eye center-screen.
  _drawVignette(ctx) {
    const g = ctx.createRadialGradient(
      VIEW.WIDTH / 2, VIEW.HEIGHT / 2, VIEW.HEIGHT * 0.42,
      VIEW.WIDTH / 2, VIEW.HEIGHT / 2, VIEW.HEIGHT * 0.75
    );
    g.addColorStop(0, 'rgba(10,25,40,0)');
    g.addColorStop(1, 'rgba(10,25,40,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.WIDTH, VIEW.HEIGHT);
  }

  _drawFloatingTexts(ctx, camY) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.min(1, ft.life / 0.9);
      ctx.fillStyle = COLORS.acornCap;
      ctx.fillText(ft.text, ft.x + 1, ft.y - camY + 1);
      ctx.fillStyle = COLORS.popup;
      ctx.fillText(ft.text, ft.x, ft.y - camY);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'start';
  }

  _drawHills(ctx, parallax, color, amp, baseY) {
    // Gentle rolling silhouette; phase shifts with camera height for parallax.
    const phase = this.camera.y * parallax * 0.01;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, VIEW.HEIGHT);
    for (let x = 0; x <= VIEW.WIDTH; x += 20) {
      const hy = baseY - Math.sin(x * 0.02 + phase) * amp * 0.5;
      ctx.lineTo(x, hy);
    }
    ctx.lineTo(VIEW.WIDTH, VIEW.HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  toggleMute() {
    return this.audio.toggleMute();
  }
}
