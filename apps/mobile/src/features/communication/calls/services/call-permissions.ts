import { PermissionsAndroid, Platform } from 'react-native';

/**
 * Asks for the microphone, and the camera for a video call. On iOS the system asks when the
 * call first opens the device, so this only gates Android.
 */
export async function ensureCallPermissions(video: boolean) {
  if (Platform.OS !== 'android') return { microphone: true, camera: video };
  const wanted = [
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ...(video ? [PermissionsAndroid.PERMISSIONS.CAMERA] : []),
  ];
  const result = await PermissionsAndroid.requestMultiple(wanted);
  const granted = (name: (typeof wanted)[number]) =>
    result[name] === PermissionsAndroid.RESULTS.GRANTED;
  return {
    microphone: granted(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO),
    camera: video && granted(PermissionsAndroid.PERMISSIONS.CAMERA),
  };
}
