// A branch the squirrel bounces off. Grows inward from the trunk on one edge
// ('left' or 'right'). Poolable: reset() reconfigures an instance.
class Branch {
  constructor() {
    this.x = 0;      // top-left of the landing surface, in world space
    this.y = 0;
    this.w = BRANCH.MAX_WIDTH;
    this.h = BRANCH.HEIGHT;
    this.side = 'left';
    this.active = false;
  }

  // length = how far the branch reaches inward from its trunk.
  reset(y, length, side) {
    this.side = side;
    this.w = length;
    this.h = BRANCH.HEIGHT;
    this.x = side === 'left' ? TRUNK.INNER : VIEW.WIDTH - TRUNK.INNER - length;
    this.y = y;
    this.seed = Math.random(); // stable per-branch decoration (berries, cluster mix)
    this.active = true;
  }

  get bounds() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  // camY is the world Y currently at the top of the screen.
  draw(ctx, camY) {
    const sy = this.y - camY;
    const left = this.side === 'left';
    // The trunk-side end (base) is thick; the free end tapers and sags a touch.
    const baseX = left ? this.x - 6 : this.x + this.w + 6;
    const tipX = left ? this.x + this.w : this.x;
    const midX = (baseX + tipX) / 2;
    const sag = 4 + this.w * 0.02;

    // Woody limb: tapered shape with a gentle downward curve.
    const baseH = this.h + 7;
    const tipH = this.h - 7;
    ctx.fillStyle = COLORS.branch;
    ctx.beginPath();
    ctx.moveTo(baseX, sy - (baseH - this.h) / 2);
    ctx.quadraticCurveTo(midX, sy + sag - 2, tipX, sy + (this.h - tipH) / 2 + sag);
    ctx.lineTo(tipX, sy + this.h - (this.h - tipH) / 2 + sag);
    ctx.quadraticCurveTo(midX, sy + this.h + sag, baseX, sy + this.h + (baseH - this.h) / 2);
    ctx.closePath();
    ctx.fill();

    // Shaded underside for roundness.
    ctx.strokeStyle = COLORS.branchDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(baseX, sy + this.h + (baseH - this.h) / 2 - 2);
    ctx.quadraticCurveTo(midX, sy + this.h + sag - 1, tipX, sy + this.h - (this.h - tipH) / 2 + sag - 1);
    ctx.stroke();

    // Rounded tip cap so the free end doesn't cut off flat.
    ctx.fillStyle = COLORS.branch;
    ctx.beginPath();
    ctx.arc(tipX, sy + this.h / 2 + sag, tipH / 2 + 1, 0, Math.PI * 2);
    ctx.fill();

    // Leaf canopy: overlapping clusters following the sag line.
    const clusters = Math.max(2, Math.round(this.w / 38));
    for (let i = 0; i < clusters; i++) {
      const f = (i + 0.5) / clusters;
      const cx = this.x + f * this.w;
      // Interpolate the sag so leaves ride the curve.
      const towardTip = left ? f : 1 - f;
      const cy = sy - 5 + sag * towardTip;
      this._leafCluster(ctx, cx, cy, this.seed * 100 + i);
    }
  }

  // A leaf puff: dark base layer, mid layer, light highlights, and (seeded)
  // the occasional berry cluster for a pop of color.
  _leafCluster(ctx, cx, cy, seed) {
    const j = (n) => (Math.sin(seed * 12.9898 + n * 78.233) * 0.5 + 0.5); // stable jitter [0,1]
    const blobs = [
      [-10, 3, 11 + j(1) * 3, COLORS.leafDark],
      [10, 3, 10 + j(2) * 3, COLORS.leafDark],
      [0, -7 - j(3) * 3, 13, COLORS.leaf],
      [-6 + j(4) * 3, -2, 8, COLORS.leaf],
      [-4, -8, 5 + j(5) * 2, COLORS.leafLight],
      [7, -4, 4.5 + j(6) * 2, COLORS.leafLight],
    ];
    for (const [dx, dy, r, color] of blobs) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // ~1 in 4 clusters gets berries.
    if (j(7) > 0.75) {
      ctx.fillStyle = COLORS.berry;
      for (const [bx, by] of [[-3, -1], [3, 2], [0, -5]]) {
        ctx.beginPath();
        ctx.arc(cx + bx, cy + by, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
