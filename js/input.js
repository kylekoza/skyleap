// Unifies keyboard, touch-drag, and device-tilt into a single steer scalar
// in [-1, 1], read by the game each frame. Also exposes an "action" callback
// for start/restart (key press / tap / click).

// Touch/tilt sensitivity — larger = gentler (needs more drag/tilt to reach full
// steering). Tuned so small mobile movements don't snap the squirrel to full
// speed.
const DRAG_FULL_PX = 115;  // horizontal drag distance for full deflection
const TILT_FULL_DEG = 34;  // device tilt (gamma, degrees) for full deflection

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
          // Map drag distance to steer, re-centering the anchor so it tracks.
          this.touchSteer = clamp(dx / DRAG_FULL_PX, -1, 1);
          this._touchStartX = t.clientX - this.touchSteer * DRAG_FULL_PX;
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

    // Start/restart on tap or click, anywhere on screen.
    //
    // Listen on window, not the canvas: the start/game-over overlays sit on top
    // of the canvas as siblings, so taps on them never bubble to a canvas
    // listener. We also can't rely on the synthetic `click` alone — iOS Safari
    // doesn't reliably deliver bubbled clicks from non-interactive <div>s to a
    // window listener — so we detect a tap from the touch events directly.
    //
    // A tap is a touch that doesn't move much; a steering drag moves and is
    // ignored here, so releasing a drag (even at the moment of death) can't
    // accidentally restart. The mute button stops click propagation; a stray
    // onAction() during play is harmless (the game ignores it unless it's on
    // the menu or game-over screen).
    window.addEventListener('click', () => this.onAction());

    let tapX = 0, tapY = 0, tapMoved = false;
    window.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      tapX = t.clientX; tapY = t.clientY; tapMoved = false;
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      const t = e.changedTouches[0];
      if (Math.abs(t.clientX - tapX) > 12 || Math.abs(t.clientY - tapY) > 12) tapMoved = true;
    }, { passive: true });
    window.addEventListener('touchend', () => {
      if (!tapMoved) this.onAction();
    }, { passive: true });
  }

  // Request tilt permission (iOS 13+ needs this from a user gesture).
  enableTilt() {
    const DOE = window.DeviceOrientationEvent;
    if (!DOE) return;
    const attach = () => {
      window.addEventListener('deviceorientation', (e) => {
        // gamma: left/right tilt in degrees.
        if (e.gamma != null) {
          this.tiltSteer = clamp(e.gamma / TILT_FULL_DEG, -1, 1);
          this.tiltEnabled = true;
        }
      });
    };
    try {
      if (typeof DOE.requestPermission === 'function') {
        // iOS 13+. requestPermission can also throw synchronously if it can't
        // tie to a user gesture — the try/catch below keeps that from bubbling.
        DOE.requestPermission().then((state) => { if (state === 'granted') attach(); }).catch(() => {});
      } else {
        attach();
      }
    } catch {
      // Tilt is optional; never let it break anything.
    }
  }
}
