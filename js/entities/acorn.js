// Collectible acorn that bobs above a branch. Poolable.
class Acorn {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.w = ACORN.SIZE;
    this.h = ACORN.SIZE;
    this.active = false;
    this.bob = 0;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.active = true;
    this.bob = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.bob += dt * 3;
  }

  // Collision box tracks the bob offset.
  get bounds() {
    const oy = Math.sin(this.bob) * 4;
    return { x: this.x, y: this.y + oy, w: this.w, h: this.h };
  }

  draw(ctx, camY) {
    const oy = Math.sin(this.bob) * 4;
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2 - camY + oy;

    // Nut body.
    ctx.fillStyle = COLORS.acorn;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3, this.w * 0.34, this.h * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cap.
    ctx.fillStyle = COLORS.acornCap;
    ctx.beginPath();
    ctx.ellipse(cx, cy - this.h * 0.18, this.w * 0.4, this.h * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stem.
    ctx.strokeStyle = COLORS.acornCap;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - this.h * 0.34);
    ctx.lineTo(cx, cy - this.h * 0.5);
    ctx.stroke();
  }
}
