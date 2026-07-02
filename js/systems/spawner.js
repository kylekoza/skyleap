// Procedurally generates branches (with acorns and hawks) above the camera,
// guaranteeing every branch is reachable from the previous one. Uses object
// pools so long runs don't churn the garbage collector.
// Peak jump height (units) = v^2 / (2g). Keep vertical gaps safely under this.
const MAX_JUMP_HEIGHT = (PHYSICS.JUMP_VELOCITY * PHYSICS.JUMP_VELOCITY) / (2 * PHYSICS.GRAVITY);

class Spawner {
  constructor() {
    this.branches = Array.from({ length: 40 }, () => new Branch());
    this.acorns = Array.from({ length: 20 }, () => new Acorn());
    this.hawks = Array.from({ length: 8 }, () => new Hawk());
    this.reset();
  }

  reset() {
    for (const b of this.branches) b.active = false;
    for (const a of this.acorns) a.active = false;
    for (const h of this.hawks) h.active = false;

    // A guaranteed wide starting branch spanning under the squirrel.
    this.lastY = PLAYER.START_Y + PLAYER.HEIGHT;
    this.lastSide = 'left';
    this.branches[0].reset(this.lastY, 210, 'left');

    // Fill the initial screen upward.
    this.fillUpTo(this.lastY - VIEW.HEIGHT * 1.2);
  }

  _freeBranch() { return this.branches.find((b) => !b.active); }
  _freeAcorn() { return this.acorns.find((a) => !a.active); }
  _freeHawk() { return this.hawks.find((h) => !h.active); }

  // 0 (easy) -> 1 (hard) based on current height in meters.
  _difficulty() {
    const meters = -this.lastY * SCORE.METERS_PER_UNIT;
    return clamp(meters / DIFFICULTY.RAMP_METERS, 0, 1);
  }

  // Generate branches until the topmost is above (smaller Y than) targetY.
  fillUpTo(targetY) {
    while (this.lastY > targetY) this._spawnNext();
  }

  _spawnNext() {
    const d = this._difficulty();
    const minGap = lerp(BRANCH.MIN_GAP, BRANCH.HARD_MIN_GAP, d);
    const maxGap = Math.min(lerp(BRANCH.MAX_GAP, BRANCH.HARD_MAX_GAP, d), MAX_JUMP_HEIGHT * 0.82);
    const width = lerp(BRANCH.MAX_WIDTH, BRANCH.MIN_WIDTH, d * rand(0.4, 1));

    const gap = rand(minGap, maxGap);
    const y = this.lastY - gap;
    // Mostly alternate sides (zig-zag climb), sometimes repeat for variety.
    const side = chance(0.8) ? (this.lastSide === 'left' ? 'right' : 'left') : this.lastSide;

    const b = this._freeBranch();
    if (b) b.reset(y, width, side);
    this.lastY = y;
    this.lastSide = side;

    // Maybe perch an acorn above the branch (centered on its landing surface).
    if (b && chance(ACORN.SPAWN_CHANCE)) {
      const a = this._freeAcorn();
      if (a) a.reset(b.x + b.w / 2 - ACORN.SIZE / 2, y - ACORN.SIZE - 14);
    }

    // Maybe launch a hawk once we're high enough.
    const meters = -y * SCORE.METERS_PER_UNIT;
    if (meters > HAWK.START_METERS) {
      const hawkChance = lerp(HAWK.BASE_CHANCE, HAWK.MAX_CHANCE, d);
      if (chance(hawkChance)) {
        const h = this._freeHawk();
        if (h) {
          const dir = chance(0.5) ? 1 : -1;
          const startX = dir === 1 ? -HAWK.WIDTH : VIEW.WIDTH;
          h.reset(startX, y - rand(30, 70), dir);
        }
      }
    }
  }

  // Keep the world populated above the camera and recycle what's below it.
  update(dt, camera) {
    this.fillUpTo(camera.y - VIEW.HEIGHT * 0.5);

    const recycle = camera.recycleLine;
    for (const b of this.branches) if (b.active && b.y > recycle) b.active = false;
    for (const a of this.acorns) {
      if (!a.active) continue;
      a.update(dt);
      if (a.y > recycle) a.active = false;
    }
    for (const h of this.hawks) {
      if (!h.active) continue;
      h.update(dt);
      if (h.y > recycle) h.active = false;
    }
  }

  draw(ctx, camY) {
    for (const b of this.branches) if (b.active) b.draw(ctx, camY);
    for (const a of this.acorns) if (a.active) a.draw(ctx, camY);
    for (const h of this.hawks) if (h.active) h.draw(ctx, camY);
  }
}
