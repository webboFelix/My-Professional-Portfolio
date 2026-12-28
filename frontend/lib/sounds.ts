/**
 * Sound Effects Manager
 * Generates interface sound effects with the Web Audio API.
 */

export type SoundType = "click" | "navigate" | "success" | "error";

class SoundManager {
  private audioContext: AudioContext | null = null;
  private muted = false;

  private getAudioContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (
        window.AudioContext || (window as any).webkitAudioContext
      )();
    }
    return this.audioContext;
  }

  /**
   * Generate a simple beep sound using Web Audio API
   */
  private playBeep(
    frequency: number = 440,
    duration: number = 100,
    volume: number = 0.3,
  ) {
    try {
      const audioContext = this.getAudioContext();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = "sine";

      gainNode.gain.setValueAtTime(
        Math.max(0, Math.min(1, volume)),
        audioContext.currentTime,
      );
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioContext.currentTime + duration / 1000,
      );

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + duration / 1000);
    } catch (error) {
      console.debug("Web Audio API error:", error);
    }
  }

  /**
   * Play a sound effect
   */
  playSound(soundType: SoundType, volume: number = 0.3): void {
    if (!this.muted) this.playSoundFallback(soundType, volume);
  }

  /**
   * Fallback: Generate sound effects using Web Audio API
   */
  private playSoundFallback(soundType: SoundType, volume: number): void {
    try {
      switch (soundType) {
        case "click":
          this.playBeep(800, 50, volume);
          break;
        case "navigate":
          this.playBeep(600, 80, volume);
          setTimeout(() => this.playBeep(800, 80, volume), 100);
          break;
        case "success":
          this.playBeep(523, 150, volume);
          setTimeout(() => this.playBeep(659, 150, volume), 160);
          break;
        case "error":
          this.playBeep(300, 150, volume);
          setTimeout(() => this.playBeep(200, 150, volume), 160);
          break;
      }
    } catch (error) {
      console.debug("Sound fallback error:", error);
    }
  }

  /**
   * Disable all sounds
   */
  mute(): void {
    this.muted = true;
  }

  /**
   * Resume audio context if suspended
   */
  resumeAudioContext(): void {
    if (this.audioContext && this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }
  }
}

// Singleton instance
let soundManager: SoundManager | null = null;

export function getSoundManager(): SoundManager {
  if (!soundManager) {
    soundManager = new SoundManager();
  }
  return soundManager;
}
