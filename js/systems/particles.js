// Lightweight pooled particle system for dust, sparkles, and death poofs.
class Particle {
  constructor() {
    this.active = false;
  }
  spawn(x, y, vx, vy, life, color, size) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life;
    this.color = color; this.size = size;
    this.active = true;
  }
  update(dt) {
    this.life -= dt;
    if (this.life <= 0) { this.active = false; return; }
    this.vy += 900 * dt;      // gravity
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }
}

class Particles {
  constructor(max = 160) {
    this.pool = Array.from({ length: max }, () => new Particle());
  }

  reset() {
    for (const p of this.pool) p.active = false;
  }

  _get() {
    return this.pool.find((p) => !p.active);
  }

  burst(x, y, count, opts = {}) {
    const {
      color = '#ffffff', speed = 200, spread = Math.PI * 2,
      angle = -Math.PI / 2, life = 0.5, size = 4,
    } = opts;
    for (let i = 0; i < count; i++) {
      const p = this._get();
      if (!p) break;
      const a = angle + rand(-spread / 2, spread / 2);
      const s = rand(speed * 0.3, speed);
      p.spawn(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(life * 0.6, life), color, rand(size * 0.6, size));
    }
  }

  update(dt) {
    for (const p of this.pool) if (p.active) p.update(dt);
  }

  draw(ctx, camY) {
    for (const p of this.pool) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y - camY, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
