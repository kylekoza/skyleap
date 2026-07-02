// Hawk hazard: patrols horizontally, wrapping across the screen. Contact = death.
class Hawk {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.w = HAWK.WIDTH;
    this.h = HAWK.HEIGHT;
    this.dir = 1;
    this.active = false;
    this.flap = 0;
  }

  reset(x, y, dir) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.active = true;
    this.flap = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.x += this.dir * HAWK.SPEED * dt;
    this.flap += dt * 8;
    // Wrap around the play area.
    if (this.x > VIEW.WIDTH + this.w) this.x = -this.w;
    else if (this.x < -this.w) this.x = VIEW.WIDTH + this.w;
  }

  // Slightly inset hitbox so grazes feel fair.
  get bounds() {
    const inset = 6;
    return { x: this.x + inset, y: this.y + inset, w: this.w - inset * 2, h: this.h - inset * 2 };
  }

  draw(ctx, camY) {
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2 - camY;
    const flapY = Math.sin(this.flap) * 6;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(this.dir, 1);

    // Wings.
    ctx.fillStyle = COLORS.hawk;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-this.w * 0.5, -flapY - this.h * 0.2);
    ctx.lineTo(-this.w * 0.15, this.h * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(this.w * 0.5, -flapY - this.h * 0.2);
    ctx.lineTo(this.w * 0.15, this.h * 0.1);
    ctx.closePath();
    ctx.fill();

    // Body.
    ctx.beginPath();
    ctx.ellipse(0, 0, this.w * 0.18, this.h * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Beak.
    ctx.fillStyle = '#e0a020';
    ctx.beginPath();
    ctx.moveTo(this.w * 0.16, -this.h * 0.1);
    ctx.lineTo(this.w * 0.32, 0);
    ctx.lineTo(this.w * 0.16, this.h * 0.08);
    ctx.closePath();
    ctx.fill();

    // Eye.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.w * 0.08, -this.h * 0.12, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(this.w * 0.09, -this.h * 0.12, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
