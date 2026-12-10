import { PermissionsAndroid, Platform } from 'react-native';
import {
  AudioEncoderAndroidType,
  AudioSourceAndroidType,
  createSound,
  OutputFormatAndroidType,
} from 'react-native-nitro-sound';

type SoundType = ReturnType<typeof createSound>;

/** AAC in an .m4a file: small, and plays in browsers and on phones. */
const RECORDING_SETTINGS = {
  AudioSourceAndroid: AudioSourceAndroidType.MIC,
  OutputFormatAndroid: OutputFormatAndroidType.MPEG_4,
  AudioEncoderAndroid: AudioEncoderAndroidType.AAC,
  AudioSamplingRate: 44100,
  AudioChannels: 1,
  AudioEncodingBitRate: 64000,
  AVFormatIDKeyIOS: 'aac' as const,
};

export async function ensureMicrophonePermission() {
  if (Platform.OS !== 'android') return true;
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

/** One recording at a time; reports elapsed milliseconds while recording. */
export class VoiceRecorder {
  private sound: SoundType | null = null;

  async start(onProgress: (elapsedMs: number) => void) {
    const sound = createSound();
    this.sound = sound;
    sound.setSubscriptionDuration(0.25);
    sound.addRecordBackListener((meta) => onProgress(meta.currentPosition));
    return sound.startRecorder(undefined, RECORDING_SETTINGS);
  }

  /** Stops and returns the recorded file's uri. */
  async stop() {
    const sound = this.sound;
    this.sound = null;
    if (!sound) return null;
    sound.removeRecordBackListener();
    return sound.stopRecorder();
  }
}
