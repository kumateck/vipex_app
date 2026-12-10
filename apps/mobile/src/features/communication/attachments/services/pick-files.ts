import { PermissionsAndroid, Platform } from 'react-native';
import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import { launchCamera, launchImageLibrary, type Asset } from 'react-native-image-picker';
import type { PickedFile } from '../types/attachment.types';
import { MAX_ATTACHMENTS_PER_PICK } from '../utils/attachment-message';

function fromAsset(asset: Asset, index: number): PickedFile | null {
  if (!asset.uri) return null;
  const extension = asset.type?.split('/')[1] ?? 'jpg';
  return {
    uri: asset.uri,
    name: asset.fileName ?? `photo-${Date.now()}-${index}.${extension}`,
    type: asset.type ?? 'image/jpeg',
    size: asset.fileSize ?? null,
  };
}

function assetsOf(response: { didCancel?: boolean; errorMessage?: string; assets?: Asset[] }) {
  if (response.didCancel) return [];
  if (response.errorMessage) throw new Error(response.errorMessage);
  return (response.assets ?? []).map(fromAsset).filter((file): file is PickedFile => file !== null);
}

/** Photos and videos from the gallery (system photo picker; no storage permission needed). */
export async function pickFromGallery(): Promise<PickedFile[]> {
  const response = await launchImageLibrary({
    mediaType: 'mixed',
    selectionLimit: MAX_ATTACHMENTS_PER_PICK,
  });
  return assetsOf(response);
}

/** One photo from the camera; asks for the camera permission on Android first. */
export async function takePhoto(): Promise<PickedFile[]> {
  if (Platform.OS === 'android') {
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
    if (result !== PermissionsAndroid.RESULTS.GRANTED) {
      throw new Error('Allow camera access in Settings to take a photo.');
    }
  }
  const response = await launchCamera({ mediaType: 'photo', saveToPhotos: false });
  return assetsOf(response);
}

/** Any documents from the system file picker. */
export async function pickDocuments(): Promise<PickedFile[]> {
  try {
    const results = await pick({ allowMultiSelection: true, type: [types.allFiles] });
    return results.slice(0, MAX_ATTACHMENTS_PER_PICK).map((file) => ({
      uri: file.uri,
      name: file.name ?? 'File',
      type: file.type ?? 'application/octet-stream',
      size: file.size ?? null,
    }));
  } catch (error) {
    if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) return [];
    throw error;
  }
}
