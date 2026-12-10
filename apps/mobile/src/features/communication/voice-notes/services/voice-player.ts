import { createSound } from 'react-native-nitro-sound';

type SoundType = ReturnType<typeof createSound>;

export type PlayerState = {
  url: string | null;
  playing: boolean;
  positionMs: number;
  durationMs: number;
};

type Listener = (state: PlayerState) => void;

const IDLE: PlayerState = { url: null, playing: false, positionMs: 0, durationMs: 0 };

/**
 * One player for the whole app, so starting a voice note stops any other. Screens subscribe
 * to its state and only react when it is about their own note.
 */
class VoicePlayer {
  private sound: SoundType | null = null;
  private state: PlayerState = IDLE;
  private listeners = new Set<Listener>();

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private set(next: Partial<PlayerState>) {
    this.state = { ...this.state, ...next };
    this.listeners.forEach((listener) => listener(this.state));
  }

  private ensureSound() {
    if (this.sound) return this.sound;
    const sound = createSound();
    sound.setSubscriptionDuration(0.2);
    sound.addPlayBackListener((meta) =>
      this.set({ positionMs: meta.currentPosition, durationMs: meta.duration }),
    );
    sound.addPlaybackEndListener(() => this.set({ playing: false, positionMs: 0 }));
    this.sound = sound;
    return sound;
  }

  async toggle(url: string) {
    const sound = this.ensureSound();
    if (this.state.url === url) {
      if (this.state.playing) {
        await sound.pausePlayer();
        this.set({ playing: false });
        return;
      }
      if (this.state.positionMs > 0) {
        await sound.resumePlayer();
        this.set({ playing: true });
        return;
      }
    } else if (this.state.url) {
      await sound.stopPlayer().catch(() => undefined);
    }
    this.set({ url, playing: true, positionMs: 0, durationMs: 0 });
    try {
      await sound.startPlayer(url);
    } catch (error) {
      this.set(IDLE);
      throw error;
    }
  }

  /** Stops whatever is playing (leaving a conversation, starting a recording). */
  async stop() {
    if (!this.sound || !this.state.url) return;
    await this.sound.stopPlayer().catch(() => undefined);
    this.set(IDLE);
  }
}

export const voicePlayer = new VoicePlayer();
