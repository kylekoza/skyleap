// Tracks the world Y at the top of the screen. The camera only ever moves up
// (as the squirrel climbs), giving the endless-climber feel.
class Camera {
  constructor() {
    this.reset();
  }

  reset() {
    this.y = 0; // world Y shown at screen top
    this.highest = 0; // most negative world-Y the camera has reached
  }

  // Keep the player roughly at/above the 40% line by pulling the camera up.
  follow(player) {
    const targetTop = player.y - VIEW.HEIGHT * 0.4;
    if (targetTop < this.y) {
      this.y = targetTop;
      this.highest = Math.min(this.highest, this.y);
    }
  }

  // World Y below which entities are off-screen and can be recycled.
  get recycleLine() {
    return this.y + VIEW.HEIGHT + 60;
  }
}
