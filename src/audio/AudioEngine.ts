import { DAYTIME_THEME, EVENING_THEME, MORNING_THEME, type ThemeDef } from './bgm/themes';
import { createSharedDsp, midiToFreq, type SharedDspResources } from './dsp/buffers';
import type { AmbienceState, AudioSettings, BgmMood, SfxId, SfxPlayOptions } from './types';

const SETTINGS_KEY = 'dreamrest_audio_settings_v1';

const DEFAULT_SETTINGS: AudioSettings = {
  masterVolume: 0.85,
  bgmVolume: 0.62,
  sfxVolume: 0.85,
  ambienceVolume: 0.52,
  masterMuted: false,
  bgmMuted: false,
  sfxMuted: false,
  ambienceMuted: false,
};

function toPerceptual(v: number): number {
  const c = Math.max(0, Math.min(1, v));
  return c === 0 ? 0 : Math.pow(c, 2.2);
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private dsp: SharedDspResources | null = null;
  private masterGain: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private bgmDuck: GainNode | null = null;
  private bgmCompFilter: BiquadFilterNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambBus: GainNode | null = null;
  private revSend: GainNode | null = null;
  private murmurGain: GainNode | null = null;
  private sizzleGain: GainNode | null = null;
  private rainGain: GainNode | null = null;

  private settings: AudioSettings = { ...DEFAULT_SETTINGS };
  private mood: BgmMood = 'title';
  private activeTheme: ThemeDef = MORNING_THEME;
  private rushIntensity = 0;
  private ambience: AmbienceState = { customerCount: 0, maxSeats: 24, activeChefs: 0, weather: 'SUNNY' };

  private seqTimer: number | null = null;
  private clinkTimer: number | null = null;
  private barIdx = 0;
  private stepIdx = 0;
  private nextStepTime = 0;
  private loopCount = 0;
  private unlocked = false;
  private initialized = false;
  private lastSfxTime = new Map<SfxId, number>();

  constructor() {
    this.loadSettings();
  }

  private loadSettings(): void {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) this.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      // ignore storage errors
    }
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore storage errors
    }
  }

  init(): void {
    if (this.initialized) return;
    this.initialized = true;
    const onFirstGesture = () => {
      void this.unlock();
    };
    window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { once: true, passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  async unlock(): Promise<boolean> {
    if (this.unlocked && this.ctx?.state === 'running') return true;
    try {
      if (!this.ctx) {
        this.setupGraph();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      this.unlocked = true;
      this.applyVolumes();
      this.startSequencer();
      return true;
    } catch {
      return false;
    }
  }

  private setupGraph(): void {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    this.ctx = ctx;
    this.dsp = createSharedDsp(ctx);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.008;
    comp.release.value = 0.18;

    this.masterGain = ctx.createGain();
    comp.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Warm Wooden Café Reverb Bus
    this.revSend = ctx.createGain();
    this.revSend.gain.value = 0.42;
    const convolver = ctx.createConvolver();
    convolver.buffer = this.dsp.cafeReverbIR;
    this.revSend.connect(convolver);
    convolver.connect(comp);

    // BGM Bus
    this.bgmBus = ctx.createGain();
    this.bgmDuck = ctx.createGain();
    this.bgmDuck.gain.value = 1.0;
    this.bgmCompFilter = ctx.createBiquadFilter();
    this.bgmCompFilter.type = 'lowpass';
    this.bgmCompFilter.frequency.value = 2300;
    this.bgmCompFilter.Q.value = 0.7;
    this.bgmCompFilter.connect(this.bgmDuck);
    this.bgmDuck.connect(this.bgmBus);
    this.bgmBus.connect(comp);

    // SFX Bus
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(comp);

    // Ambience Bus + continuous beds
    this.ambBus = ctx.createGain();
    this.ambBus.connect(comp);
    this.setupAmbienceBeds(ctx);
    this.applyVolumes();
  }

  private setupAmbienceBeds(ctx: AudioContext): void {
    if (!this.dsp || !this.ambBus) return;
    // 1. Cozy restaurant formant murmur (pink noise through warm cafe bandpass)
    const murmurSrc = ctx.createBufferSource();
    murmurSrc.buffer = this.dsp.pinkNoise;
    murmurSrc.loop = true;
    const murmurBp = ctx.createBiquadFilter();
    murmurBp.type = 'bandpass';
    murmurBp.frequency.value = 680;
    murmurBp.Q.value = 1.6;
    this.murmurGain = ctx.createGain();
    this.murmurGain.gain.value = 0;
    murmurSrc.connect(murmurBp);
    murmurBp.connect(this.murmurGain);
    this.murmurGain.connect(this.ambBus);
    murmurSrc.start();

    // 2. Kitchen active stove sizzle
    const sizzleSrc = ctx.createBufferSource();
    sizzleSrc.buffer = this.dsp.whiteNoise;
    sizzleSrc.loop = true;
    const sizzleBp = ctx.createBiquadFilter();
    sizzleBp.type = 'bandpass';
    sizzleBp.frequency.value = 4600;
    sizzleBp.Q.value = 1.0;
    this.sizzleGain = ctx.createGain();
    this.sizzleGain.gain.value = 0;
    sizzleSrc.connect(sizzleBp);
    sizzleBp.connect(this.sizzleGain);
    this.sizzleGain.connect(this.ambBus);
    sizzleSrc.start();

    // 3. Soft rain window bed
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.dsp.pinkNoise;
    rainSrc.loop = true;
    const rainLp = ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 1450;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainLp);
    rainLp.connect(this.rainGain);
    this.rainGain.connect(this.ambBus);
    rainSrc.start();

    // Distant porcelain clinks timer
    this.clinkTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.ambience.customerCount < 3) return;
      if (Math.random() < 0.35) this.playDistantClink();
    }, 3200);
  }

  private playDistantClink(): void {
    if (!this.ctx || !this.ambBus || !this.revSend) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 2400 + Math.random() * 1400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.025, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() - 0.5) * 1.4;
    osc.connect(g);
    g.connect(pan);
    pan.connect(this.ambBus);
    pan.connect(this.revSend);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private onVisibilityChange = (): void => {
    if (!this.ctx) return;
    if (document.hidden) {
      void this.ctx.suspend();
    } else if (this.unlocked) {
      void this.ctx.resume().then(() => {
        if (this.ctx) this.nextStepTime = this.ctx.currentTime + 0.08;
      });
    }
  };

  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  updateSettings(patch: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...patch };
    this.applyVolumes();
    this.saveSettings();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.bgmBus || !this.sfxBus || !this.ambBus) return;
    const now = this.ctx.currentTime;
    const m = this.settings.masterMuted ? 0 : toPerceptual(this.settings.masterVolume);
    const b = this.settings.bgmMuted ? 0 : toPerceptual(this.settings.bgmVolume) * 0.42;
    const s = this.settings.sfxMuted ? 0 : toPerceptual(this.settings.sfxVolume) * 0.72;
    const a = this.settings.ambienceMuted ? 0 : toPerceptual(this.settings.ambienceVolume) * 0.65;
    this.masterGain.gain.setTargetAtTime(m, now, 0.03);
    this.bgmBus.gain.setTargetAtTime(b, now, 0.03);
    this.sfxBus.gain.setTargetAtTime(s, now, 0.03);
    this.ambBus.gain.setTargetAtTime(a, now, 0.03);
  }

  setBgmMood(mood: BgmMood): void {
    if (this.mood === mood) return;
    this.mood = mood;
    const next = mood === 'evening' ? EVENING_THEME : mood === 'daytime' ? DAYTIME_THEME : MORNING_THEME;
    if (next !== this.activeTheme) {
      this.activeTheme = next;
      this.barIdx = 0;
      this.stepIdx = 0;
    }
  }

  setRushIntensity(occupancyRatio: number): void {
    this.rushIntensity = Math.max(0, Math.min(1, (occupancyRatio - 0.55) / 0.35));
    if (this.ctx && this.bgmCompFilter) {
      this.bgmCompFilter.frequency.setTargetAtTime(2150 + this.rushIntensity * 1250, this.ctx.currentTime, 0.8);
    }
  }

  updateAmbience(state: Partial<AmbienceState>): void {
    this.ambience = { ...this.ambience, ...state };
    if (!this.ctx || !this.murmurGain || !this.sizzleGain || !this.rainGain) return;
    const now = this.ctx.currentTime;
    const ratio = Math.max(0, Math.min(1, this.ambience.customerCount / Math.max(1, this.ambience.maxSeats)));
    this.murmurGain.gain.setTargetAtTime(this.ambience.customerCount > 0 ? 0.02 + 0.14 * Math.pow(ratio, 0.75) : 0, now, 0.6);
    this.sizzleGain.gain.setTargetAtTime(this.ambience.activeChefs > 0 ? Math.min(0.08, 0.025 + this.ambience.activeChefs * 0.02) : 0, now, 0.4);
    this.rainGain.gain.setTargetAtTime(this.ambience.weather === 'RAIN' ? 0.065 : 0, now, 0.8);
  }

  private startSequencer(): void {
    if (this.seqTimer !== null || !this.ctx) return;
    this.nextStepTime = this.ctx.currentTime + 0.08;
    this.seqTimer = window.setInterval(() => this.schedulerTick(), 30);
  }

  private schedulerTick(): void {
    if (!this.ctx || this.ctx.state !== 'running' || this.mood === 'closed') return;
    const lookahead = 0.14;
    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      this.scheduleStep(this.activeTheme, this.barIdx, this.stepIdx, this.nextStepTime);
      const eighthSec = 60 / this.activeTheme.bpm / 2;
      const isEven = this.stepIdx % 2 === 0;
      const swingDur = isEven ? eighthSec * 2 * this.activeTheme.swingRatio : eighthSec * 2 * (1 - this.activeTheme.swingRatio);
      this.nextStepTime += swingDur;
      this.stepIdx += 1;
      if (this.stepIdx >= this.activeTheme.stepsPerBar) {
        this.stepIdx = 0;
        this.barIdx = (this.barIdx + 1) % this.activeTheme.bars.length;
        if (this.barIdx === 0) this.loopCount += 1;
      }
    }
  }

  private scheduleStep(theme: ThemeDef, barIdx: number, stepIdx: number, t: number): void {
    if (!this.ctx || !this.bgmCompFilter || !this.dsp) return;
    const bar = theme.bars[barIdx];
    const eighth = 60 / theme.bpm / 2;
    const jitter = (Math.random() - 0.5) * 0.008;
    const time = Math.max(this.ctx.currentTime + 0.005, t + jitter);

    // 1. Upright Acoustic Bass
    if (theme.id === 'morning') {
      if (stepIdx === 0 && this.mood !== 'title') this.playBass(bar.bass[0], eighth * 3.5, time, 0.24);
      if (stepIdx === 4 && bar.bass[1] && this.mood !== 'title') this.playBass(bar.bass[1], eighth * 2, time, 0.2);
    } else if (theme.id === 'daytime') {
      if (stepIdx === 0) this.playBass(bar.bass[0], eighth * 2.8, time, 0.26);
      if (stepIdx === 3) this.playBass(bar.bass[1] ?? bar.bass[0] + 7, eighth * 1.8, time, 0.2);
      if (stepIdx === 4) this.playBass(bar.bass[1] ?? bar.bass[0] + 7, eighth * 2.5, time, 0.22);
    } else {
      // Walking bass every beat!
      if (stepIdx % 2 === 0) {
        const note = bar.bass[Math.floor(stepIdx / 2) % bar.bass.length];
        this.playBass(note, eighth * 1.8, time, 0.25);
      }
    }

    // 2. Warm Rhodes / Nylon Comping
    const compTrigger =
      theme.id === 'morning'
        ? stepIdx === 2 || stepIdx === 4
        : theme.id === 'daytime'
          ? stepIdx === 0 || stepIdx === 3 || stepIdx === 6
          : stepIdx === 0 || stepIdx === 3;
    if (compTrigger) {
      bar.comp.forEach((m, idx) => {
        this.playRhodes(m, eighth * 2.6, time + idx * 0.012, theme.id === 'evening' ? 0.055 : 0.068);
      });
    }

    // 3. Lead Melody (Accordion / Vibraphone alternating loops for zero fatigue!)
    for (const n of bar.melody) {
      if (n.step === stepIdx) {
        const vel = 0.095;
        if (this.mood === 'title') {
          this.playVibe(n.midi, n.dur * eighth, time, 0.075);
        } else if (theme.id === 'evening' || this.loopCount % 2 === 1) {
          this.playVibe(n.midi, n.dur * eighth, time, vel);
        } else {
          this.playAccordion(n.midi, n.dur * eighth, time, vel * 0.85);
        }
      }
    }

    // 4. Subtle Brushed Percussion & Rush Hour energy shaker
    if (this.mood !== 'title') {
      if (theme.id === 'daytime' && (stepIdx === 2 || stepIdx === 6)) this.playBrush(time, 0.032);
      if (theme.id === 'evening' && (stepIdx === 2 || stepIdx === 6)) this.playBrush(time, 0.025);
      if (this.rushIntensity > 0.15 && theme.id !== 'morning') {
        const acc = stepIdx % 2 === 0 ? 0.026 : 0.014;
        this.playBrush(time, acc * this.rushIntensity);
      }
    }
  }

  private playBass(midi: number, dur: number, t: number, vol: number): void {
    if (!this.ctx || !this.bgmCompFilter) return;
    const f = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f * 1.01, t);
    osc.frequency.exponentialRampToValueAtTime(f, t + 0.025);
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(750, t);
    lpf.frequency.exponentialRampToValueAtTime(240, t + 0.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.12, dur));
    osc.connect(lpf);
    lpf.connect(g);
    g.connect(this.bgmCompFilter);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  private playRhodes(midi: number, dur: number, t: number, vol: number): void {
    if (!this.ctx || !this.bgmCompFilter || !this.revSend) return;
    const f = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;
    const mod = this.ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.value = f * 3;
    const modG = this.ctx.createGain();
    modG.gain.setValueAtTime(f * 0.45, t);
    modG.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
    mod.connect(modG);
    modG.connect(osc.frequency);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.2, dur));

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = -0.22;
    osc.connect(g);
    g.connect(pan);
    pan.connect(this.bgmCompFilter);
    pan.connect(this.revSend);
    osc.start(t);
    mod.start(t);
    osc.stop(t + dur + 0.05);
    mod.stop(t + dur + 0.05);
  }

  private playAccordion(midi: number, dur: number, t: number, vol: number): void {
    if (!this.ctx || !this.bgmCompFilter || !this.dsp || !this.revSend) return;
    const f = midiToFreq(midi);
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    o1.setPeriodicWave(this.dsp.accordionWave);
    o2.setPeriodicWave(this.dsp.accordionWave);
    o1.frequency.value = f;
    o2.frequency.value = f * 1.0035; // gentle musette chorus detune!

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(1100, t);
    lpf.frequency.linearRampToValueAtTime(2150, t + 0.09);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.045);
    g.gain.setValueAtTime(vol * 0.8, t + Math.max(0.08, dur * 0.75));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.18, dur));

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = 0.2;
    o1.connect(lpf);
    o2.connect(lpf);
    lpf.connect(g);
    g.connect(pan);
    pan.connect(this.bgmCompFilter);
    pan.connect(this.revSend);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  private playVibe(midi: number, dur: number, t: number, vol: number): void {
    if (!this.ctx || !this.bgmCompFilter || !this.revSend) return;
    const f = midiToFreq(midi);
    const o1 = this.ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = f;
    const o2 = this.ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = f * 4;
    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(vol * 0.16, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.45, dur + 0.35));

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = 0.18;
    o1.connect(g);
    o2.connect(g2);
    g2.connect(pan);
    g.connect(pan);
    pan.connect(this.bgmCompFilter);
    pan.connect(this.revSend);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.45);
    o2.stop(t + 0.18);
  }

  private playBrush(t: number, vol: number): void {
    if (!this.ctx || !this.dsp || !this.bgmCompFilter) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.dsp.pinkNoise;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.bgmCompFilter);
    src.start(t);
    src.stop(t + 0.15);
  }

  private duckBgm(target: number, holdSec: number): void {
    if (!this.ctx || !this.bgmDuck) return;
    const now = this.ctx.currentTime;
    this.bgmDuck.gain.setTargetAtTime(target, now, 0.06);
    this.bgmDuck.gain.setTargetAtTime(1.0, now + holdSec, 0.25);
  }

  playSfx(id: SfxId, opts?: SfxPlayOptions): void {
    if (!this.ctx || !this.sfxBus || !this.dsp || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    const minCd = id === 'ui_click' ? 40 : id === 'eat_bite' ? 600 : id === 'door_bell' ? 350 : 120;
    const prev = this.lastSfxTime.get(id) ?? 0;
    if (nowMs - prev < minCd) return;
    this.lastSfxTime.set(id, nowMs);

    const t = this.ctx.currentTime;
    const vol = (opts?.volume ?? 1.0) * 0.45;
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = Math.max(-1, Math.min(1, opts?.pan ?? 0));
    pan.connect(this.sfxBus);

    const tone = (freq: number, dur: number, startOffset = 0, type: OscillatorType = 'sine', amp = 1.0, rev = false) => {
      if (!this.ctx) return;
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      const g = this.ctx.createGain();
      const s = t + startOffset;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(vol * amp, s + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      o.connect(g);
      g.connect(pan);
      if (rev && this.revSend) g.connect(this.revSend);
      o.start(s);
      o.stop(s + dur + 0.04);
    };

    const noise = (bpFreq: number, q: number, dur: number, startOffset = 0, amp = 0.4) => {
      if (!this.ctx || !this.dsp) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.dsp.whiteNoise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = bpFreq;
      bp.Q.value = q;
      const g = this.ctx.createGain();
      const s = t + startOffset;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(vol * amp, s + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(pan);
      src.start(s);
      src.stop(s + dur + 0.04);
    };

    switch (id) {
      case 'door_bell':
        tone(784, 0.72, 0, 'sine', 0.45, true);
        tone(784 * 2, 0.3, 0, 'sine', 0.14);
        tone(659.25, 0.85, 0.17, 'sine', 0.48, true);
        tone(659.25 * 2, 0.35, 0.17, 'sine', 0.12);
        break;
      case 'cash_register':
        noise(1150, 1.5, 0.04, 0, 0.4);
        tone(160, 0.05, 0, 'triangle', 0.3);
        tone(3100, 0.08, 0.04, 'sine', 0.15);
        tone(3850, 0.08, 0.055, 'sine', 0.15);
        tone(988, 0.65, 0.075, 'sine', 0.5, true);
        tone(1480, 0.55, 0.075, 'sine', 0.25, true);
        break;
      case 'order_ticket':
        noise(2600, 2.0, 0.06, 0, 0.32);
        tone(1900, 0.03, 0.05, 'sine', 0.22);
        break;
      case 'cook_sizzle':
        noise(4200, 1.2, 0.32, 0, 0.22);
        break;
      case 'cook_complete':
        tone(1046.5, 0.55, 0, 'sine', 0.52, true);
        tone(2093, 0.28, 0, 'sine', 0.18);
        break;
      case 'plate_serve':
        noise(2200, 4.0, 0.04, 0, 0.25);
        tone(165, 0.05, 0, 'sine', 0.2);
        break;
      case 'eat_bite':
        tone(3400, 0.04, 0, 'sine', 0.12);
        break;
      case 'customer_happy':
        [523.25, 659.25, 784, 1046.5].forEach((f, i) => tone(f, 0.24, i * 0.055, 'sine', 0.32, true));
        break;
      case 'vip_arrival':
        this.duckBgm(0.55, 1.2);
        [349.23, 440, 523.25, 659.25, 784].forEach((f, i) => tone(f, 0.65, i * 0.045, 'triangle', 0.32, true));
        break;
      case 'customer_impatient':
        tone(311, 0.16, 0, 'triangle', 0.28);
        tone(294, 0.22, 0.14, 'triangle', 0.25);
        break;
      case 'customer_angry':
        tone(196, 0.18, 0, 'triangle', 0.36);
        tone(185, 0.18, 0.15, 'triangle', 0.36);
        tone(175, 0.3, 0.3, 'triangle', 0.34);
        break;
      case 'low_ingredient':
        tone(880, 0.22, 0, 'sine', 0.42, true);
        tone(698.5, 0.26, 0.13, 'sine', 0.42, true);
        break;
      case 'build_place':
        tone(135, 0.09, 0, 'triangle', 0.55);
        noise(780, 2.5, 0.03, 0.01, 0.3);
        break;
      case 'build_rotate':
        noise(2400, 2.2, 0.02, 0, 0.25);
        tone(760, 0.03, 0, 'sine', 0.25);
        break;
      case 'build_remove':
        noise(1200, 1.2, 0.12, 0, 0.3);
        tone(420, 0.07, 0.02, 'sine', 0.28);
        break;
      case 'build_invalid':
        tone(150, 0.07, 0, 'triangle', 0.45);
        tone(125, 0.08, 0.08, 'triangle', 0.42);
        break;
      case 'ui_click':
        noise(1900, 2.0, 0.012, 0, 0.18);
        tone(960, 0.022, 0, 'sine', 0.16);
        break;
      case 'ui_panel':
        if (opts?.variant === 'close') {
          noise(1200, 1.5, 0.08, 0, 0.15);
          tone(660, 0.06, 0, 'sine', 0.14);
        } else {
          noise(1600, 1.5, 0.08, 0, 0.15);
          tone(523, 0.06, 0, 'sine', 0.14);
          tone(784, 0.08, 0.03, 'sine', 0.14);
        }
        break;
      case 'day_open':
        this.duckBgm(0.55, 1.1);
        [523.25, 659.25, 784, 987.77, 1046.5].forEach((f, i) => tone(f, 0.52, i * 0.075, 'sine', 0.38, true));
        break;
      case 'eod_tally_done':
        [587.33, 739.99, 880, 1046.5].forEach((f, i) => tone(f, 0.75, i * 0.06, 'sine', 0.34, true));
        break;
      case 'star_upgrade':
        this.duckBgm(0.35, 2.2);
        [523.25, 659.25, 784, 1046.5, 1174.66, 1318.5].forEach((f, i) =>
          tone(f, 0.85, i * 0.09, 'triangle', 0.42, true)
        );
        break;
    }
  }

  dispose(): void {
    if (this.seqTimer !== null) clearInterval(this.seqTimer);
    if (this.clinkTimer !== null) clearInterval(this.clinkTimer);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    void this.ctx?.close();
    this.ctx = null;
  }
}

export const audioEngine = new AudioEngine();
