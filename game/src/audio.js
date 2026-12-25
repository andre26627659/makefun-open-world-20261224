// Embermere Vale — synthesized sound: a soft festival pad, pickup chimes,
// sword whooshes and a scooter putter. No audio files, no network.

export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.padNodes = [];
  }

  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.startPad();
    } catch { this.ctx = null; }
  }

  startPad() {
    const chords = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
    let step = 0;
    const playChord = () => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      for (const f of chords[step % chords.length]) {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(this.muted ? 0 : 0.028, t + 1.2);
        g.gain.linearRampToValueAtTime(0, t + 4.4);
        o.connect(g).connect(this.master);
        o.start(t); o.stop(t + 4.6);
      }
      step += 1;
      this.padTimer = setTimeout(playChord, 4200);
    };
    playChord();
  }

  tone(freq, dur = 0.16, type = 'sine', vol = 0.16, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  pickup() { this.tone(880, 0.14, 'sine', 0.14); setTimeout(() => this.tone(1320, 0.2, 'sine', 0.12), 70); }
  coin() { this.tone(1560, 0.1, 'square', 0.05); }
  swing() { this.tone(520, 0.14, 'sawtooth', 0.05, -360); }
  hit() { this.tone(180, 0.18, 'square', 0.12, -80); }
  hurt() { this.tone(240, 0.25, 'sawtooth', 0.12, -120); }
  questDone() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.34, 'triangle', 0.16), i * 120)); }
  talk() { this.tone(660, 0.09, 'sine', 0.08); }
  engine(on) { if (on) this.tone(96, 0.3, 'sawtooth', 0.05, 60); }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
