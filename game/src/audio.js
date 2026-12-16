// Synthesized WebAudio cues. No external files or network requests.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  ensure() {
    if (this.ctx) return true;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    try {
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.32;
      this.master.connect(this.ctx.destination);
      const length = Math.floor(this.ctx.sampleRate * 0.6);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      return true;
    } catch (error) {
      this.ctx = null;
      return false;
    }
  }

  resume() {
    if (!this.ensure()) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.32;
  }

  tone(freq, duration, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
    if (!this.ensure() || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + duration);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  burst(duration, gain = 0.2, freq = 1200, q = 0.8, delay = 0) {
    if (!this.ensure() || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  play(name) {
    if (!this.ensure()) return;
    switch (name) {
      case 'step':
        this.burst(0.05, 0.045, 420, 1.2);
        break;
      case 'pickup':
        this.tone(660, 0.09, 'triangle', 0.16);
        this.tone(990, 0.12, 'triangle', 0.14, null, 0.07);
        break;
      case 'bank':
        this.tone(520, 0.1, 'triangle', 0.16);
        this.tone(780, 0.14, 'triangle', 0.16, null, 0.08);
        this.tone(1040, 0.18, 'sine', 0.14, null, 0.16);
        break;
      case 'buy':
        this.tone(440, 0.06, 'square', 0.08);
        this.tone(620, 0.1, 'square', 0.08, null, 0.05);
        break;
      case 'throw':
        this.burst(0.12, 0.12, 900, 0.9);
        this.tone(280, 0.12, 'sine', 0.08, 520);
        break;
      case 'clatter':
        this.burst(0.2, 0.22, 1800, 1.4);
        this.tone(1240, 0.08, 'triangle', 0.1, 760);
        this.tone(880, 0.12, 'triangle', 0.08, 540, 0.05);
        break;
      case 'foghorn':
        this.tone(98, 0.85, 'sawtooth', 0.22, 82);
        this.tone(147, 0.8, 'triangle', 0.16, 123, 0.04);
        this.burst(0.7, 0.12, 240, 0.5);
        break;
      case 'snuff':
        this.burst(0.28, 0.14, 600, 0.7);
        this.tone(320, 0.22, 'sine', 0.1, 120);
        break;
      case 'soft':
        this.tone(520, 0.12, 'sine', 0.1, 700);
        this.tone(700, 0.16, 'sine', 0.08, 880, 0.08);
        break;
      case 'reveal':
        this.tone(740, 0.14, 'sine', 0.12, 1110);
        this.tone(1110, 0.2, 'sine', 0.1, 1480, 0.1);
        break;
      case 'alarm':
        this.tone(440, 0.18, 'square', 0.16, 330);
        this.tone(440, 0.18, 'square', 0.16, 330, 0.22);
        this.tone(440, 0.22, 'square', 0.16, 300, 0.44);
        break;
      case 'near':
        this.tone(620, 0.1, 'triangle', 0.14);
        this.tone(830, 0.16, 'triangle', 0.14, null, 0.09);
        break;
      case 'collar':
        this.tone(180, 0.28, 'sawtooth', 0.2, 90);
        this.burst(0.2, 0.16, 300, 0.8);
        break;
      case 'castoff':
        this.tone(392, 0.16, 'triangle', 0.16);
        this.tone(523, 0.18, 'triangle', 0.16, null, 0.14);
        this.tone(659, 0.2, 'triangle', 0.16, null, 0.28);
        this.tone(784, 0.34, 'triangle', 0.18, null, 0.42);
        break;
      case 'fail':
        this.tone(300, 0.28, 'sawtooth', 0.16, 140);
        this.tone(220, 0.36, 'sawtooth', 0.14, 90, 0.2);
        break;
      case 'bell':
        this.tone(880, 0.5, 'sine', 0.16, 860);
        this.tone(1320, 0.4, 'sine', 0.08, 1300, 0.02);
        break;
      default:
        break;
    }
  }
}
