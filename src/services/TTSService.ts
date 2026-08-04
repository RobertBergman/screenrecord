/**
 * Service for browser-native text-to-speech functionality.
 *
 * Provider API credentials must remain on a server. This client deliberately
 * uses the Web Speech API rather than accepting or persisting secret keys.
 */
export class TTSService {
  private static instance: TTSService;
  private audio: HTMLAudioElement | null = null;
  private isSpeaking = false;
  private currentAudioUrl: string | null = null;

  private constructor() {
    // Private constructor for singleton pattern
  }

  /**
   * Get the singleton instance of TTSService
   */
  public static getInstance(): TTSService {
    if (!TTSService.instance) {
      TTSService.instance = new TTSService();
    }
    return TTSService.instance;
  }

  /**
   * Check if speech is currently being played
   */
  public isSpeakingNow(): boolean {
    return this.isSpeaking;
  }

  /**
   * Speak text using the Web Speech API (fallback)
   * @param text The text to speak
   * @returns Promise that resolves when speech ends or is canceled
   */
  public speakWithWebSpeech(text: string): Promise<void> {
    // Cancel any ongoing speech
    this.stop();

    return new Promise((resolve) => {
      // Use browser's native speech synthesis if available
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);

        utterance.onend = () => {
          this.isSpeaking = false;
          resolve();
        };

        utterance.onerror = () => {
          this.isSpeaking = false;
          resolve();
        };

        this.isSpeaking = true;
        window.speechSynthesis.speak(utterance);
      } else {
        // No speech synthesis available
        console.warn('Speech synthesis not supported in this browser');
        resolve();
      }
    });
  }

  /**
   * Stop any ongoing speech
   */
  public stop(): void {
    // Stop Web Speech API speech
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    // Stop audio element if playing
    if (this.audio) {
      this.audio.pause();
      this.cleanupAudio();
    }
  }

  /**
   * Clean up audio resources
   */
  private cleanupAudio(): void {
    if (this.currentAudioUrl) {
      URL.revokeObjectURL(this.currentAudioUrl);
      this.currentAudioUrl = null;
    }

    this.audio = null;
    this.isSpeaking = false;
  }
}

export default TTSService.getInstance();
