import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

type MediaSaver = {
  saveToPictures: (url: string, fileName: string, mimeType: string | null) => Promise<number>;
};

const saver = NativeModules.VipexMediaSaver as MediaSaver | undefined;

/** Android 9 and older need the storage permission to write to Pictures. */
async function ensureWriteAccess() {
  if (Platform.OS !== 'android' || Number(Platform.Version) >= 29) return true;
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

/**
 * Starts saving a picture to Pictures/VIPEX through the system download manager; Android shows
 * the progress and a notification when it is done.
 */
export async function saveImageToPhone(url: string, fileName: string) {
  if (Platform.OS !== 'android' || !saver) {
    throw new Error('Saving pictures needs the new Android app build.');
  }
  if (!(await ensureWriteAccess())) throw new Error('Allow storage access to save pictures.');
  await saver.saveToPictures(url, fileName, null);
}
