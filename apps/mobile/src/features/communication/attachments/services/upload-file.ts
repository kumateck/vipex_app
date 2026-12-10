import { getApiDebugInfo } from '@mobile/lib/api-base-url';
import { loadDeviceCredential } from '@mobile/lib/device-registration';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import type { PickedFile, UploadedFile } from '../types/attachment.types';

/** Ten megabytes on a slow mobile connection can take a while; give up after 3 minutes. */
const UPLOAD_TIMEOUT_MS = 180_000;

export class UploadError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/**
 * POST /v1/uploads/file as multipart form data (the file's bytes, no base64), reporting
 * progress from 0 to 100. Used for chat attachments (`communication-message` / thread id).
 */
export async function uploadFile(
  accessToken: string,
  input: { file: PickedFile; modelType: string; modelId: string },
  onProgress: (percent: number) => void,
): Promise<UploadedFile> {
  const credential = await loadDeviceCredential();
  const body = new FormData();
  body.append('modelType', input.modelType);
  body.append('modelId', input.modelId);
  body.append('fileName', input.file.name);
  // React Native reads the file from its uri (file:// or content://) while sending.
  body.append('file', {
    uri: input.file.uri,
    name: input.file.name,
    type: input.file.type,
  } as never);

  return new Promise<UploadedFile>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${getApiDebugInfo().activeApiBaseUrl}/uploads/file`);
    xhr.setRequestHeader('authorization', `Bearer ${accessToken}`);
    xhr.setRequestHeader('x-vipex-client', 'mobile');
    if (credential) {
      xhr.setRequestHeader('x-vipex-device-id', credential.id);
      xhr.setRequestHeader('x-vipex-device-secret', credential.secret);
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress((event.loaded / event.total) * 100);
    };
    xhr.onload = () => {
      let json: unknown = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        json = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && json) {
        resolve(json as UploadedFile);
        return;
      }
      const fallback = xhr.status === 413 ? 'The file is too large to upload.' : 'Upload failed.';
      // The auth refresh looks for "401" in the message.
      const message =
        xhr.status === 401 ? 'Unauthorized (401)' : getMobileErrorMessage(json, fallback);
      reject(new UploadError(message, xhr.status));
    };
    xhr.onerror = () => reject(new UploadError('Network error. Check your connection.', 0));
    xhr.timeout = UPLOAD_TIMEOUT_MS;
    xhr.ontimeout = () => reject(new UploadError('The upload took too long. Try again.', 0));
    xhr.send(body);
  });
}
