/**
 * High-quality procedural cosmic audio synthesizer and sound effect player
 * Built on Web Audio API with zero external audio file dependencies,
 * but seamlessly supports custom MP3 files if configured.
 */

class CosmicAudioManager {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private isSynthesizedPlaying: boolean = false;
  private synthInterval: number | null = null;
  private customAudio: HTMLAudioElement | null = null;
  private isUsingCustomAudio: boolean = false;
  private volume: number = 0.6;
  private isMuted: boolean = false;

  private initContext() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();
      
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
      this.musicGain.connect(this.ctx.destination);
      
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.isMuted ? 0 : Math.min(1, this.volume * 1.2), this.ctx.currentTime);
      this.sfxGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    const effectiveVol = this.isMuted ? 0 : this.volume;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(effectiveVol * 0.4, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(effectiveVol, this.ctx.currentTime, 0.05);
    }
    if (this.customAudio) {
      this.customAudio.volume = effectiveVol;
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    this.setVolume(this.volume);
  }

  public playPortalSfx() {
    try {
      this.initContext();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;

      const now = this.ctx.currentTime;
      // Cosmic riser sweep
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 1.2);
      
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      
      osc.connect(gain);
      gain.connect(this.sfxGain);
      
      osc.start(now);
      osc.stop(now + 1.4);
    } catch (e) {
      console.warn('Audio sfx error', e);
    }
  }

  public playBlowCandleSfx() {
    try {
      this.initContext();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;

      const now = this.ctx.currentTime;
      
      // Wind / breath noise puff
      const bufferSize = this.ctx.sampleRate * 0.5;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(450, now);
      filter.frequency.exponentialRampToValueAtTime(150, now + 0.4);
      filter.Q.value = 3.0;
      
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      
      noise.start(now);
      noise.stop(now + 0.5);

      // Celestial chime celebration
      setTimeout(() => this.playChimeCelebration(), 250);
    } catch (e) {
      console.warn('Audio sfx error', e);
    }
  }

  public playChimeCelebration() {
    try {
      this.initContext();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;

      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C E G C E
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const noteTime = this.ctx.currentTime + idx * 0.08;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, noteTime);
        
        gain.gain.setValueAtTime(0.18, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.8);
        
        osc.connect(gain);
        gain.connect(this.sfxGain);
        
        osc.start(noteTime);
        osc.stop(noteTime + 0.9);
      });
    } catch (e) {
      console.warn('Audio sfx error', e);
    }
  }

  public playGiftOpenSfx() {
    try {
      this.initContext();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;

      const now = this.ctx.currentTime;
      // Sparkle chime sequence
      const freqs = [392.00, 523.25, 659.25, 783.99, 1046.50, 1567.98];
      freqs.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const time = now + idx * 0.06;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, time);
        
        gain.gain.setValueAtTime(0.2, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.7);
        
        osc.connect(gain);
        gain.connect(this.sfxGain);
        
        osc.start(time);
        osc.stop(time + 0.8);
      });
    } catch (e) {
      console.warn('Audio sfx error', e);
    }
  }

  public playFireworkSfx(variant: 'normal' | 'heavy' | 'crackle' = 'normal') {
    try {
      this.initContext();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;

      const ctx = this.ctx;
      const sfxGain = this.sfxGain;
      const now = ctx.currentTime;
      const isHeavy = variant === 'heavy';

      // Layer 1: Sub-bass boom
      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(isHeavy ? 120 : 135, now);
      boom.frequency.exponentialRampToValueAtTime(isHeavy ? 26 : 30, now + (isHeavy ? 0.64 : 0.52));
      boomGain.gain.setValueAtTime(isHeavy ? 0.34 : 0.26, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.68 : 0.56));
      boom.connect(boomGain);
      boomGain.connect(sfxGain);
      boom.start(now);
      boom.stop(now + (isHeavy ? 0.72 : 0.6));

      // Layer 2: Filtered air detonation burst
      const burstLen = Math.floor(ctx.sampleRate * 0.52);
      const burstBuf = ctx.createBuffer(1, burstLen, ctx.sampleRate);
      const burstData = burstBuf.getChannelData(0);
      for (let i = 0; i < burstLen; i++) {
        burstData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / burstLen, 1.6);
      }
      const burst = ctx.createBufferSource();
      burst.buffer = burstBuf;
      const burstFilter = ctx.createBiquadFilter();
      burstFilter.type = 'bandpass';
      burstFilter.frequency.setValueAtTime(900, now);
      burstFilter.frequency.exponentialRampToValueAtTime(160, now + 0.5);
      burstFilter.Q.value = 0.85;
      const burstGain = ctx.createGain();
      burstGain.gain.setValueAtTime(isHeavy ? 0.24 : 0.16, now);
      burstGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      burst.connect(burstFilter);
      burstFilter.connect(burstGain);
      burstGain.connect(sfxGain);
      burst.start(now);
      burst.stop(now + 0.54);

      // Layer 3: Delayed crackle sparkle pops
      const shouldCrackle = variant === 'crackle' || isHeavy || Math.random() < 0.65;
      if (shouldCrackle) {
        const popCount = variant === 'crackle' ? 11 : isHeavy ? 9 : 7;
        const popLen = Math.max(128, Math.floor(ctx.sampleRate * 0.025));
        const popBuf = ctx.createBuffer(1, popLen, ctx.sampleRate);
        const popData = popBuf.getChannelData(0);
        for (let i = 0; i < popLen; i++) {
          popData[i] = (Math.random() * 2 - 1) * (1 - i / popLen);
        }

        for (let p = 0; p < popCount; p++) {
          const offset = 0.16 + Math.random() * 0.79;
          const t = now + offset;
          const src = ctx.createBufferSource();
          src.buffer = popBuf;
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(2200 + Math.random() * 2600, t);
          const pg = ctx.createGain();
          pg.gain.setValueAtTime(0.045 + Math.random() * 0.04, t);
          pg.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
          src.connect(hp);
          hp.connect(pg);
          pg.connect(sfxGain);
          src.start(t);
          src.stop(t + 0.03);
        }
      }
    } catch (e) {
      console.warn('Audio sfx error', e);
    }
  }

  public playFireworkLaunchSfx() {
    try {
      this.initContext();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;

      const ctx = this.ctx;
      const now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.32);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(550, now);
      filter.frequency.exponentialRampToValueAtTime(1650, now + 0.3);
      filter.Q.value = 3.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      src.start(now);
      src.stop(now + 0.34);
    } catch (e) {
      console.warn('Audio sfx error', e);
    }
  }

  public playCountdownTickSfx(isFinalThree = false) {
    try {
      this.initContext();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;

      const now = this.ctx.currentTime;
      const baseFreq = isFinalThree ? 880 : 660;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isFinalThree ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.19);

      if (isFinalThree) {
        const harm = this.ctx.createOscillator();
        const harmGain = this.ctx.createGain();
        harm.type = 'sine';
        harm.frequency.setValueAtTime(baseFreq * 2, now);
        harmGain.gain.setValueAtTime(0.001, now);
        harmGain.gain.linearRampToValueAtTime(0.06, now + 0.012);
        harmGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        harm.connect(harmGain);
        harmGain.connect(this.sfxGain);
        harm.start(now);
        harm.stop(now + 0.18);
      }
    } catch (e) {
      console.warn('Audio sfx error', e);
    }
  }

  public playMidnightFanfareSfx() {
    try {
      this.initContext();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;

      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];

      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const start = now + idx * 0.075;

        const tri = this.ctx.createOscillator();
        const triGain = this.ctx.createGain();
        tri.type = 'triangle';
        tri.frequency.setValueAtTime(freq, start);
        triGain.gain.setValueAtTime(0.001, start);
        triGain.gain.linearRampToValueAtTime(0.16, start + 0.025);
        triGain.gain.exponentialRampToValueAtTime(0.001, start + 1.15);
        tri.connect(triGain);
        triGain.connect(this.sfxGain);
        tri.start(start);
        tri.stop(start + 1.2);

        const shimmer = this.ctx.createOscillator();
        const shimGain = this.ctx.createGain();
        shimmer.type = 'sine';
        shimmer.frequency.setValueAtTime(freq * 2, start);
        shimGain.gain.setValueAtTime(0.001, start);
        shimGain.gain.linearRampToValueAtTime(0.055, start + 0.03);
        shimGain.gain.exponentialRampToValueAtTime(0.001, start + 0.9);
        shimmer.connect(shimGain);
        shimGain.connect(this.sfxGain);
        shimmer.start(start);
        shimmer.stop(start + 0.95);
      });

      this.playFireworkSfx();
    } catch (e) {
      console.warn('Audio sfx error', e);
    }
  }

  public playButtonSfx() {
    try {
      this.initContext();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08); // A5
      
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      
      osc.connect(gain);
      gain.connect(this.sfxGain);
      
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {
      console.warn('Audio sfx error', e);
    }
  }

  public playCompanionPatSfx() {
    try {
      this.initContext();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;

      const now = this.ctx.currentTime;
      const notes = [659.25, 880]; // E5 -> A5 gentle warm chime
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const start = now + idx * 0.08;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.26);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(start);
        osc.stop(start + 0.28);
      });
    } catch (e) {
      console.warn('Audio sfx error', e);
    }
  }

  /**
   * Ambient Cosmic Lofi / Music Box Synthesizer
   * Plays a dreamy, comforting cosmic rendition of Happy Birthday & star chords.
   */
  public startBackgroundMusic(customSource?: string) {
    this.initContext();

    if (customSource) {
      if (!this.customAudio || this.customAudio.getAttribute('src') !== customSource) {
        if (this.customAudio) {
          this.customAudio.pause();
        }
        this.customAudio = new Audio(customSource);
        this.customAudio.setAttribute('src', customSource);
        this.customAudio.loop = true;
        this.customAudio.preload = 'auto';
        this.customAudio.volume = this.isMuted ? 0 : this.volume * 0.7;
      }
      this.customAudio.play().then(() => {
        this.isUsingCustomAudio = true;
      }).catch((err) => {
        console.warn('Audio play request interrupted or prevented by browser policy, falling back to synth', err);
        this.startCosmicSynth();
      });
      return;
    }

    this.startCosmicSynth();
  }

  private startCosmicSynth() {
    if (this.isSynthesizedPlaying) return;
    this.isSynthesizedPlaying = true;

    // Ambient chords and gentle birthday notes in celestial pentatonic scale
    // C4, D4, E4, G4, A4, C5, D5, E5, G5
    const birthdayNotes = [
      261.63, 261.63, 293.66, 261.63, 349.23, 329.63, // Happy birthday to you
      261.63, 261.63, 293.66, 261.63, 392.00, 349.23, // Happy birthday to you
      261.63, 261.63, 523.25, 440.00, 349.23, 329.63, 293.66, // Happy birthday dear friend
      466.16, 466.16, 440.00, 349.23, 392.00, 349.23  // Happy birthday to you
    ];

    let noteIndex = 0;

    const playNextNote = () => {
      if (!this.isSynthesizedPlaying || !this.ctx || !this.musicGain || this.isMuted) return;

      const freq = birthdayNotes[noteIndex % birthdayNotes.length];
      noteIndex++;

      const now = this.ctx.currentTime;

      // Soft music-box chime oscillator
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();

      // Subtle warm detune
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      // Attack, sustain, long warm decay
      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.linearRampToValueAtTime(0.12, now + 0.05);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

      osc.connect(noteGain);
      noteGain.connect(this.musicGain);

      osc.start(now);
      osc.stop(now + 1.3);

      // Play soft harmonic drone pad every 4th note
      if (noteIndex % 4 === 0) {
        const drone = this.ctx.createOscillator();
        const droneGain = this.ctx.createGain();
        drone.type = 'triangle';
        drone.frequency.setValueAtTime(freq * 0.5, now); // Octave lower

        droneGain.gain.setValueAtTime(0.001, now);
        droneGain.gain.linearRampToValueAtTime(0.04, now + 0.2);
        droneGain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);

        drone.connect(droneGain);
        droneGain.connect(this.musicGain);

        drone.start(now);
        drone.stop(now + 2.2);
      }
    };

    // Play every 750ms in relaxed dreamy tempo
    this.synthInterval = window.setInterval(playNextNote, 750);
    playNextNote();
  }

  public pauseBackgroundMusic() {
    if (this.isUsingCustomAudio && this.customAudio) {
      this.customAudio.pause();
    }
    this.isSynthesizedPlaying = false;
    if (this.synthInterval !== null) {
      clearInterval(this.synthInterval);
      this.synthInterval = null;
    }
  }

  public isPlaying(): boolean {
    if (this.isUsingCustomAudio && this.customAudio) {
      return !this.customAudio.paused;
    }
    return this.isSynthesizedPlaying;
  }
}

export const audioManager = new CosmicAudioManager();

