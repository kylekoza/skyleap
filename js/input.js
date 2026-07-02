// Unifies keyboard, touch-drag, and device-tilt into a single steer scalar
// in [-1, 1], read by the game each frame. Also exposes an "action" callback
// for start/restart (key press / tap / click).
class Input {
  constructor(canvas, onAction) {
    this.canvas = canvas;
    this.onAction = onAction;

    this.keyLeft = false;
    this.keyRight = false;
    this.touchSteer = 0;   // from horizontal drag
    this.tiltSteer = 0;    // from deviceorientation
    this.tiltEnabled = false;
    this._touchId = null;
    this._touchStartX = 0;

    this._bindKeyboard();
    this._bindTouch();
  }

  // Combined steer: keyboard wins if pressed, else tilt, else touch drag.
  get steer() {
    if (this.keyLeft && !this.keyRight) return -1;
    if (this.keyRight && !this.keyLeft) return 1;
    if (this.tiltEnabled && Math.abs(this.tiltSteer) > 0.05) return this.tiltSteer;
    return this.touchSteer;
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keyLeft = true;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keyRight = true;
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.onAction(); }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keyLeft = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keyRight = false;
    });
  }

  _bindTouch() {
    const c = this.canvas;

    c.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      this._touchId = t.identifier;
      this._touchStartX = t.clientX;
      this.touchSteer = 0;
    }, { passive: false });

    c.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === this._touchId) {
          const dx = t.clientX - this._touchStartX;
          // ~70px of drag = full deflection; re-center the anchor so it tracks.
          this.touchSteer = clamp(dx / 70, -1, 1);
          this._touchStartX = t.clientX - this.touchSteer * 70;
        }
      }
    }, { passive: false });

    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this._touchId) {
          this._touchId = null;
          this.touchSteer = 0;
        }
      }
    };
    c.addEventListener('touchend', end);
    c.addEventListener('touchcancel', end);

    // A plain click/tap counts as the action (start/restart). Listen on
    // window, not the canvas: the start/game-over overlays sit on top of the
    // canvas, so taps on them never reach a canvas listener. (The mute button
    // stops propagation so it doesn't trigger this. Steering drags on the
    // canvas preventDefault on touchstart, which suppresses their synthetic
    // click, so releasing a drag can't accidentally restart.)
    window.addEventListener('click', () => this.onAction());
  }

  // Request tilt permission (iOS 13+ needs this from a user gesture).
  enableTilt() {
    const DOE = window.DeviceOrientationEvent;
    if (!DOE) return;
    const attach = () => {
      window.addEventListener('deviceorientation', (e) => {
        // gamma: left/right tilt in degrees. ~25deg = full deflection.
        if (e.gamma != null) {
          this.tiltSteer = clamp(e.gamma / 25, -1, 1);
          this.tiltEnabled = true;
        }
      });
    };
    if (typeof DOE.requestPermission === 'function') {
      DOE.requestPermission().then((state) => { if (state === 'granted') attach(); }).catch(() => {});
    } else {
      attach();
    }
  }
}
