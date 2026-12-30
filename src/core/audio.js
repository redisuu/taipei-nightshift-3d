class SoundEngine {
  constructor() {
    this.ctx = null;
  }

  ensure() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, duration = 0.12, type = 'sine', gainVal = 0.14, endFreq = null) {
    this.ensure();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  noiseBurst(duration = 0.12, gainVal = 0.25, highpass = 600) {
    this.ensure();
    if (!this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }

  pickup() {
    this.tone(320, 0.09, 'triangle', 0.14, 580);
    setTimeout(() => this.tone(620, 0.07, 'sine', 0.1, 740), 55);
  }

  putdown() {
    this.tone(420, 0.09, 'triangle', 0.12, 220);
  }

  slapWhoosh() {
    this.noiseBurst(0.14, 0.16, 900);
    this.tone(320, 0.11, 'sine', 0.08, 130);
  }

  slapHit() {
    // Crisp, punchy comic slap smack!
    this.noiseBurst(0.16, 0.42, 1100);
    this.tone(240, 0.09, 'sawtooth', 0.22, 65);
    setTimeout(() => this.noiseBurst(0.08, 0.22, 1800), 18);
  }

  doorChime() {
    this.tone(784, 0.18, 'sine', 0.11);
    setTimeout(() => this.tone(659, 0.25, 'sine', 0.11), 160);
  }

  scanBeep() {
    this.tone(2200, 0.08, 'square', 0.08);
  }

  cashRegister() {
    this.tone(1046, 0.1, 'triangle', 0.14);
    setTimeout(() => this.tone(1568, 0.22, 'triangle', 0.16), 90);
  }

  throwWhoosh(charge = 0) {
    this.tone(320 + charge * 220, 0.16, 'sine', 0.12 + charge * 0.08, 110);
    this.noiseBurst(0.12, 0.08 + charge * 0.1, 700);
  }

  hitImpact(heavy = false) {
    this.tone(heavy ? 110 : 180, heavy ? 0.18 : 0.1, 'sawtooth', heavy ? 0.22 : 0.14, 45);
    this.noiseBurst(0.1, heavy ? 0.24 : 0.14, 400);
  }

  carHorn(isBmw = false) {
    if (isBmw) {
      this.tone(420, 0.28, 'sawtooth', 0.14);
      this.tone(525, 0.28, 'sawtooth', 0.12);
    } else {
      this.tone(390, 0.2, 'square', 0.09);
    }
  }

  waterSquirt() {
    this.tone(900, 0.11, 'triangle', 0.08, 1600);
  }

  pistolShot() {
    this.noiseBurst(0.14, 0.3, 500);
    this.tone(240, 0.15, 'sawtooth', 0.24, 40);
  }

  laserHum() {
    this.tone(1280, 0.09, 'sawtooth', 0.09, 980);
  }

  explosion() {
    this.noiseBurst(0.55, 0.4, 120);
    this.tone(95, 0.55, 'sawtooth', 0.3, 24);
    setTimeout(() => this.tone(60, 0.45, 'square', 0.2, 20), 60);
  }

  alarm() {
    this.tone(880, 0.14, 'square', 0.11);
    setTimeout(() => this.tone(660, 0.14, 'square', 0.11), 150);
  }
}

export const sound = new SoundEngine();
