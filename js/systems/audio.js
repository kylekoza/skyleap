// Procedural WebAudio sound effects — no asset files. Lazily creates the
// AudioContext on first user gesture (required by browser autoplay policy).
class AudioFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Call from a user gesture (start tap/click) to unlock audio. Wrapped so a
  // failure here can never block the game from starting.
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    } catch {
      // Audio is optional.
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type, gain, freqEnd) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (freqEnd != null) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  jump()    { this._tone(320, 0.14, 'square', 0.15, 620); }
  acorn()   { this._tone(880, 0.12, 'triangle', 0.18, 1320); }
  death()   { this._tone(400, 0.5, 'sawtooth', 0.2, 80); }
}
