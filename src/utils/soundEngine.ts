import { TickSoundType, WinSoundType } from '../types/wheel';

class WheelSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /**
   * Plays a crisp peg-tick sound when a segment boundary passes the pointer.
   * speedRatio (0..1) subtly shapes pitch and punch so fast spins sound snappy
   * and slow final ticks feel tactile and suspenseful.
   */
  public playTick(type: TickSoundType, volume: number, speedRatio = 0.5): void {
    if (type === 'none' || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterVol = Math.min(1, Math.max(0, volume));

    if (type === 'wood') {
      // Crisp wooden peg click (similar to physical prize wheel flapper)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      const baseFreq = 680 + speedRatio * 240;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.032);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.Q.setValueAtTime(2.2, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.42 * masterVol, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.042);

      // Tiny dry transient click
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'highpass';
      nFilter.frequency.setValueAtTime(1800, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.14 * masterVol, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.018);
    } else if (type === 'marimba') {
      // Soft melodic marimba/kalimba tick
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const note = scale[Math.floor(Math.random() * scale.length)];

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26 * masterVol, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === 'synth') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920 + speedRatio * 320, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22 * masterVol, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    }
  }

  public playWin(type: WinSoundType, volume: number): void {
    if (type === 'none' || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterVol = Math.min(1, Math.max(0, volume));

    if (type === 'chime') {
      // Joyful bright arpeggio C5 - E5 - G5 - C6 - E6
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.095;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.28 * masterVol, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.7);
      });
    } else if (type === 'fanfare') {
      // Classic upbeat brass-like celebratory triad
      const pattern = [
        { freq: 523.25, time: 0, dur: 0.14 },
        { freq: 659.25, time: 0.13, dur: 0.14 },
        { freq: 783.99, time: 0.26, dur: 0.16 },
        { freq: 1046.5, time: 0.42, dur: 0.75 },
        { freq: 783.99, time: 0.42, dur: 0.75 },
        { freq: 659.25, time: 0.42, dur: 0.75 },
      ];
      pattern.forEach((n) => {
        const start = now + n.time;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(n.freq, start);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, start);
        filter.frequency.exponentialRampToValueAtTime(1100, start + n.dur);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.16 * masterVol, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + n.dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + n.dur + 0.04);
      });
    } else if (type === 'applause') {
      // Bright celebration chime + realistic layered crowd applause burst
      const chimeNotes = [523.25, 659.25, 783.99, 1046.5];
      chimeNotes.forEach((freq, idx) => {
        const start = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.22 * masterVol, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.6);
      });

      // Synthesized classroom applause (18 overlapping soft hand-clap bursts)
      const clapCount = 24;
      const noiseBuf = this.getNoiseBuffer(ctx);
      for (let i = 0; i < clapCount; i++) {
        const delay = 0.08 + i * 0.065 + (Math.random() * 0.03 - 0.015);
        const start = now + Math.max(0, delay);
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(950 + Math.random() * 900, start);
        filter.Q.setValueAtTime(1.4, start);

        // Fade out towards the end of applause
        const envScale = i < clapCount - 6 ? 1 : (clapCount - i) / 6;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.16 * masterVol * envScale, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.095);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(start, Math.random() * 0.5, 0.11);
      }
    }
  }

  public speakName(name: string): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(name);
      const voices = window.speechSynthesis.getVoices();
      const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
      if (viVoice) {
        utterance.voice = viVoice;
      }
      utterance.lang = 'vi-VN';
      utterance.rate = 0.98;
      utterance.pitch = 1.05;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore speech synthesis errors on unsupported browsers
    }
  }
}

export const soundEngine = new WheelSoundEngine();
