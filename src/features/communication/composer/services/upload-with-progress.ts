import { refreshAuthSession } from '@/features/auth/session';
import type { UploadedImage } from '@/features/uploads/api/uploads.api';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useAuthStore } from '@/stores/auth-store';

type UploadBody = { modelType: string; modelId: string; fileName: string; file: Blob };

class UploadHttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function errorMessageOf(xhr: XMLHttpRequest) {
  const fallback = xhr.status === 413 ? 'The file is too large to upload.' : 'Upload failed.';
  try {
    return getErrorMessage(JSON.parse(xhr.responseText), fallback);
  } catch {
    return fallback;
  }
}

function send(body: FormData, onProgress: (percent: number) => void) {
  return new Promise<UploadedImage>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    // The browser sets the multipart boundary; the raw bytes go up with no base64 step.
    xhr.open('POST', '/v1/uploads/file');
    const token = useAuthStore.getState().accessToken;
    if (token) xhr.setRequestHeader('authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress((event.loaded / event.total) * 100);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as UploadedImage);
        } catch {
          reject(new UploadHttpError('Upload failed.', xhr.status));
        }
        return;
      }
      reject(new UploadHttpError(errorMessageOf(xhr), xhr.status));
    };
    xhr.onerror = () => reject(new UploadHttpError('Network error. Check your connection.', 0));
    xhr.send(body);
  });
}

/**
 * POST /v1/uploads/file as multipart form data through XMLHttpRequest, so the composer can show
 * how many bytes have been sent. A 401 renews the session once and retries.
 */
export async function uploadWithProgress(
  input: UploadBody,
  onProgress: (percent: number) => void,
): Promise<UploadedImage> {
  const body = new FormData();
  body.append('modelType', input.modelType);
  body.append('modelId', input.modelId);
  body.append('fileName', input.fileName);
  body.append('file', input.file, input.fileName);
  try {
    return await send(body, onProgress);
  } catch (error) {
    if (!(error instanceof UploadHttpError) || error.status !== 401) throw error;
    const refreshed = await refreshAuthSession();
    if (refreshed.status !== 'refreshed' && refreshed.status !== 'superseded') throw error;
    return send(body, onProgress);
  }
}
