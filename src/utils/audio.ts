// Lightweight Web Audio API music-box synthesizer & Web Speech API pronunciation helper.

type NoteTuple = [freq: number, beats: number, bassFreq?: number];

const N = {
  R: 0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
  G3: 196.0,
  F3: 174.61,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  A3: 220.0,
};

// Cheerful "Jingle Bells" chorus + bridge music-box loop in C major
const MELODY_SEQUENCE: NoteTuple[] = [
  // Jingle bells, jingle bells
  [N.E5, 1, N.C4], [N.E5, 1], [N.E5, 2, N.G3],
  [N.E5, 1, N.C4], [N.E5, 1], [N.E5, 2, N.G3],
  // Jingle all the way
  [N.E5, 1, N.C4], [N.G5, 1], [N.C5, 1.5, N.E4], [N.D5, 0.5],
  [N.E5, 4, N.C4],
  // Oh what fun it is to ride
  [N.F5, 1, N.F3], [N.F5, 1], [N.F5, 1.5, N.A3], [N.F5, 0.5],
  [N.F5, 1, N.C4], [N.E5, 1], [N.E5, 1, N.G3], [N.E5, 0.5], [N.E5, 0.5],
  // In a one-horse open sleigh
  [N.E5, 1, N.D4], [N.D5, 1], [N.D5, 1, N.G3], [N.E5, 1],
  [N.D5, 2, N.G3], [N.G5, 2, N.G3],
  // Jingle bells, jingle bells
  [N.E5, 1, N.C4], [N.E5, 1], [N.E5, 2, N.G3],
  [N.E5, 1, N.C4], [N.E5, 1], [N.E5, 2, N.G3],
  // Jingle all the way
  [N.E5, 1, N.C4], [N.G5, 1], [N.C5, 1.5, N.E4], [N.D5, 0.5],
  [N.E5, 4, N.C4],
  // Oh what fun it is to ride
  [N.F5, 1, N.F3], [N.F5, 1], [N.F5, 1.5, N.A3], [N.F5, 0.5],
  [N.F5, 1, N.C4], [N.E5, 1], [N.E5, 1, N.G3], [N.E5, 0.5], [N.E5, 0.5],
  // In a one-horse open sleigh!
  [N.G5, 1, N.G3], [N.G5, 1], [N.F5, 1, N.G3], [N.D5, 1],
  [N.C5, 3, N.C4], [N.R, 1],
];

class HolidayAudioEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private stepIndex = 0;
  private bgmEnabled = true;
  private sfxEnabled = true;
  private isPlayingBgm = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmEnabled ? 0.14 : 0;
      this.bgmGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.28 : 0;
      this.sfxGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(enabled ? 0.14 : 0, this.ctx.currentTime, 0.08);
    }
    if (enabled && this.isPlayingBgm && this.bgmTimer === null) {
      this.scheduleNextNote();
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.28 : 0, this.ctx.currentTime, 0.05);
    }
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public startBgm(): void {
    this.isPlayingBgm = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.bgmTimer !== null) return;
    this.scheduleNextNote();
  }

  public stopBgm(): void {
    this.isPlayingBgm = false;
    if (this.bgmTimer !== null) {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private scheduleNextNote(): void {
    if (!this.isPlayingBgm) return;
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain) return;

    const beatDurationSec = 0.295; // ~102 BPM cheerful music-box pace
    const [freq, beats, bassFreq] = MELODY_SEQUENCE[this.stepIndex % MELODY_SEQUENCE.length];
    const now = ctx.currentTime;
    const dur = beats * beatDurationSec;

    if (this.bgmEnabled && ctx.state === 'running') {
      if (freq > 0) {
        this.playCelestaNote(freq, now, Math.max(0.2, dur * 0.96), 0.34);
      }
      if (bassFreq && bassFreq > 0) {
        this.playWarmBass(bassFreq, now, dur * 1.45, 0.22);
      }
      // Subtle sleigh-bell brush on quarter beats
      if (this.stepIndex % 2 === 0 && freq > 0) {
        this.playSoftSleighTick(now, 0.032);
      }
    }

    this.stepIndex = (this.stepIndex + 1) % MELODY_SEQUENCE.length;
    this.bgmTimer = window.setTimeout(() => {
      this.bgmTimer = null;
      this.scheduleNextNote();
    }, dur * 1000);
  }

  private playCelestaNote(freq: number, startTime: number, duration: number, peak: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const shimmer = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(freq * 2, startTime);

    const shimmerGain = this.ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.14, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + duration + 0.14);

    osc.connect(env);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(env);
    env.connect(this.bgmGain);

    osc.start(startTime);
    shimmer.start(startTime);
    osc.stop(startTime + duration + 0.18);
    shimmer.stop(startTime + duration + 0.18);
  }

  private playWarmBass(freq: number, startTime: number, duration: number, peak: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + duration + 0.12);

    osc.connect(env);
    env.connect(this.bgmGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.16);
  }

  private playSoftSleighTick(startTime: number, peak: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.055);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5200, startTime);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(peak, startTime);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.bgmGain);
    src.start(startTime);
  }

  public playCatchSfx(combo = 1): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const semitoneShift = Math.min(combo - 1, 6);
    const base = 523.25 * Math.pow(2, semitoneShift / 12);

    [base, base * 1.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      env.gain.setValueAtTime(0.0001, now + i * 0.055);
      env.gain.linearRampToValueAtTime(0.32, now + i * 0.055 + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.055 + 0.28);
      osc.connect(env);
      env.connect(this.sfxGain!);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.32);
    });
  }

  public playCompleteItemSfx(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.28, t + 0.014);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.38);
      osc.connect(env);
      env.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  public playFullWarningSfx(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    [240, 195].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.24, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
      osc.connect(env);
      env.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playVictoryFanfare(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 659.25, 783.99, 1046.5];
    const times = [0, 0.11, 0.22, 0.36, 0.48, 0.62];
    const lens = [0.24, 0.24, 0.26, 0.2, 0.24, 0.85];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const env = ctx.createGain();
      const t = now + times[idx];
      osc.type = 'triangle';
      harmonic.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      harmonic.frequency.setValueAtTime(freq * 2, t);

      const hGain = ctx.createGain();
      hGain.gain.value = 0.12;

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.32, t + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0008, t + lens[idx]);

      osc.connect(env);
      harmonic.connect(hGain);
      hGain.connect(env);
      env.connect(this.sfxGain!);
      osc.start(t);
      harmonic.start(t);
      osc.stop(t + lens[idx] + 0.05);
      harmonic.stop(t + lens[idx] + 0.05);
    });
  }

  public playClickSfx(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.05);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.16, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public speakWord(word: string, rate = 0.92, interrupt = true): void {
    if (!this.sfxEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      const synth = window.speechSynthesis;
      if (interrupt) {
        synth.cancel();
      }
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = 'en-US';
      utterance.rate = rate;
      utterance.pitch = 1.05;
      utterance.volume = 1;

      const voices = synth.getVoices();
      const preferred =
        voices.find((v) => v.lang === 'en-US' && /Samantha|Google US English|Aria|Jenny|Zira/i.test(v.name)) ||
        voices.find((v) => v.lang === 'en-US') ||
        voices.find((v) => v.lang.startsWith('en'));

      if (preferred) {
        utterance.voice = preferred;
      }

      synth.speak(utterance);
    } catch {
      // Ignore synthesis errors gracefully on restricted browsers
    }
  }
}

export const audioEngine = new HolidayAudioEngine();
