// The squirrel: horizontal steering, gravity, auto-jump on landing, screen wrap.
class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = PLAYER.START_X;
    this.y = PLAYER.START_Y;
    this.w = PLAYER.WIDTH;
    this.h = PLAYER.HEIGHT;
    this.vx = 0;
    this.vy = PHYSICS.JUMP_VELOCITY; // start with an upward kick
    this.facing = 1;                 // 1 = right, -1 = left
    this.squash = 1;                 // vertical scale for squash/stretch juice
    this.anim = 0;                   // clock for tail wag + blink
  }

  // AABB for collision, anchored at top-left.
  get bounds() {
    return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
  }

  jump() {
    this.vy = PHYSICS.JUMP_VELOCITY;
    this.squash = 0.7; // squash on bounce, eases back to 1
  }

  // steer is a normalized [-1, 1] scalar from input.js.
  update(dt, steer) {
    // Horizontal: accelerate toward steer target, or apply friction when idle.
    // Horizontal: velocity tracks a target set directly by how far you steer,
    // so a half-drag holds half speed (not ramping to max), and releasing stops
    // almost immediately. High MOVE_RESPONSE = tight, low-inertia control.
    const targetVx = steer * PHYSICS.MOVE_SPEED;
    this.vx += (targetVx - this.vx) * Math.min(1, PHYSICS.MOVE_RESPONSE * dt);
    if (Math.abs(this.vx) < 1 && steer === 0) this.vx = 0;
    if (steer !== 0) this.facing = steer > 0 ? 1 : -1;
    this.x += this.vx * dt;

    // Vertical: gravity integration.
    this.vy += PHYSICS.GRAVITY * dt;
    this.y += this.vy * dt;

    // Screen wrap on the horizontal axis.
    if (this.x < -this.w / 2) this.x = VIEW.WIDTH + this.w / 2;
    else if (this.x > VIEW.WIDTH + this.w / 2) this.x = -this.w / 2;

    // Ease squash back toward neutral.
    this.squash += (1 - this.squash) * Math.min(1, dt * 8);
    this.anim += dt;
  }

  draw(ctx, camY) {
    const scaleY = this.squash;
    const scaleX = 1 + (1 - this.squash) * 0.6; // widen when squashed
    // Lean into horizontal motion, plus a slight nose-up when rising.
    const lean = clamp(this.vx * 0.0004, -0.3, 0.3) + clamp(-this.vy * 0.00008, -0.1, 0.12) * this.facing;

    ctx.save();
    ctx.translate(this.x, this.y - camY);
    ctx.rotate(lean);
    ctx.scale(this.facing * scaleX, scaleY);
    drawSquirrel(ctx, this.w, this.h, this.anim);
    ctx.restore();
  }
}

// Draws a stylized squirrel centered at the origin, facing right.
// t drives the tail wag and blink.
function drawSquirrel(ctx, w, h, t) {
  const wag = Math.sin(t * 5) * 0.12;
  const blink = (t % 3.4) < 0.12;

  // --- Bushy tail: three overlapping lobes curling up behind the body, with
  // lighter inner fur. Wag rotates the whole tail around its root.
  ctx.save();
  ctx.translate(-w * 0.28, h * 0.18);
  ctx.rotate(wag);
  const lobes = [
    [-w * 0.14, -h * 0.02, w * 0.26, COLORS.squirrelDark],
    [-w * 0.26, -h * 0.28, w * 0.24, COLORS.squirrel],
    [-w * 0.18, -h * 0.52, w * 0.20, COLORS.squirrel],
  ];
  for (const [dx, dy, r, color] of lobes) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.squirrelLight;
  ctx.beginPath();
  ctx.arc(-w * 0.20, -h * 0.34, w * 0.12, 0, Math.PI * 2);
  ctx.arc(-w * 0.13, -h * 0.10, w * 0.10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- Haunch (back leg mass) behind the body.
  ctx.fillStyle = COLORS.squirrelDark;
  ctx.beginPath();
  ctx.ellipse(-w * 0.10, h * 0.22, w * 0.22, h * 0.20, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Body: soft egg shape.
  ctx.fillStyle = COLORS.squirrel;
  ctx.beginPath();
  ctx.ellipse(0, h * 0.06, w * 0.34, h * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Belly.
  ctx.fillStyle = COLORS.squirrelBelly;
  ctx.beginPath();
  ctx.ellipse(w * 0.10, h * 0.16, w * 0.18, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Ears (behind head), with pink inner.
  for (const ex of [w * 0.08, w * 0.30]) {
    ctx.fillStyle = COLORS.squirrel;
    ctx.beginPath();
    ctx.ellipse(ex, -h * 0.48, w * 0.09, h * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.earPink;
    ctx.beginPath();
    ctx.ellipse(ex, -h * 0.46, w * 0.045, h * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- Head.
  ctx.fillStyle = COLORS.squirrel;
  ctx.beginPath();
  ctx.ellipse(w * 0.18, -h * 0.24, w * 0.26, h * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cheek.
  ctx.fillStyle = COLORS.squirrelLight;
  ctx.beginPath();
  ctx.ellipse(w * 0.26, -h * 0.14, w * 0.13, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Eye (with glint) or a happy closed-eye line while blinking.
  if (blink) {
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.24, -h * 0.28, w * 0.06, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath();
    ctx.arc(w * 0.24, -h * 0.28, w * 0.062, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(w * 0.26, -h * 0.31, w * 0.022, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- Nose + mouth.
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.ellipse(w * 0.43, -h * 0.20, w * 0.045, h * 0.035, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a4a20';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(w * 0.38, -h * 0.13, w * 0.05, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();

  // --- Front paws tucked in.
  ctx.fillStyle = COLORS.squirrelDark;
  for (const px of [w * 0.16, w * 0.26]) {
    ctx.beginPath();
    ctx.ellipse(px, h * 0.04, w * 0.055, h * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- Back foot peeking below the haunch.
  ctx.fillStyle = COLORS.squirrelDark;
  ctx.beginPath();
  ctx.ellipse(-w * 0.02, h * 0.42, w * 0.13, h * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();
}
