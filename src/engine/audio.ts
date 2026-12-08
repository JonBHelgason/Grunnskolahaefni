import { getParentRecording } from './voiceStore';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private manifestKeys: Set<string> = new Set();
  private manifestLoaded = false;
  private currentAudio: HTMLAudioElement | null = null;
  private currentObjectUrl: string | null = null;
  public soundEnabled = true;
  public speechEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
    void this.loadManifest();
  }

  public async loadManifest(): Promise<void> {
    if (this.manifestLoaded) return;
    this.manifestLoaded = true;
    try {
      const res = await fetch('./audio/manifest.json');
      if (!res.ok) return;
      const data = (await res.json()) as { keys?: string[] };
      if (Array.isArray(data.keys)) {
        this.manifestKeys = new Set(data.keys);
      }
    } catch {
      // Manifest optional; Web Speech API fallback remains active
    }
  }

  private stopCurrentSpeech(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public async speak(key: string, fallbackText: string): Promise<void> {
    if (!this.speechEnabled) return;
    this.unlock();
    this.stopCurrentSpeech();

    // 1. Check custom parent recording in IndexedDB
    const customBlob = await getParentRecording(key);
    if (customBlob) {
      try {
        const url = URL.createObjectURL(customBlob);
        this.currentObjectUrl = url;
        const audio = new Audio(url);
        this.currentAudio = audio;
        audio.onended = () => {
          if (this.currentObjectUrl === url) {
            URL.revokeObjectURL(url);
            this.currentObjectUrl = null;
          }
        };
        await audio.play();
        return;
      } catch {
        // Fall through to bundled audio or speechSynthesis
      }
    }

    // 2. Check pre-generated Piper TTS MP3
    await this.loadManifest();
    if (this.manifestKeys.has(key)) {
      try {
        const audio = new Audio(`./audio/${key}.mp3`);
        this.currentAudio = audio;
        await audio.play();
        return;
      } catch {
        // Fall through to Web Speech API
      }
    }

    // 3. Fallback to Web Speech API (is-IS)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utterance = new SpeechSynthesisUtterance(fallbackText);
        utterance.lang = 'is-IS';
        utterance.rate = 0.92;
        utterance.pitch = 1.05;
        const voices = window.speechSynthesis.getVoices();
        const isVoice = voices.find((v) => v.lang.toLowerCase().startsWith('is'));
        if (isVoice) {
          utterance.voice = isVoice;
        }
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore speech synthesis errors on restricted environments
      }
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainLevel = 0.14, delay = 0): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const startTime = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(gainLevel, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {
      // Ignore audio errors
    }
  }

  public playClick(): void {
    this.playTone(520, 0.06, 'triangle', 0.1);
  }

  public playPop(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {
      // Ignore
    }
  }

  public playSuccess(): void {
    this.playTone(523.25, 0.14, 'triangle', 0.14, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.14, 0.09);
    this.playTone(783.99, 0.24, 'triangle', 0.16, 0.18);
  }

  public playRetry(): void {
    this.playTone(310, 0.16, 'sine', 0.1, 0);
    this.playTone(255, 0.2, 'sine', 0.08, 0.1);
  }

  public playFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === 3 ? 0.42 : 0.14, 'triangle', 0.15, idx * 0.1);
    });
  }

  public playDrum(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.24, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);

      // Brief wooden rim click
      this.playTone(320, 0.04, 'triangle', 0.12, 0);
    } catch {
      // Ignore audio errors
    }
  }

  public playMagic(): void {
    const notes = [587.33, 783.99, 987.77, 1318.51];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.16, 'sine', 0.13, idx * 0.055);
    });
  }

  public playCoin(): void {
    this.playTone(1318.51, 0.08, 'sine', 0.13, 0);
    this.playTone(1760, 0.16, 'sine', 0.13, 0.055);
  }
}

export const audioEngine = new AudioEngine();
