import { getApiDebugInfo } from './api-base-url';
import { absoluteMediaUrl } from './media-url';

/** A loadable address for an uploaded file, using the API the app is connected to. */
export function resolveMediaUrl(url: string) {
  return absoluteMediaUrl(url, getApiDebugInfo().activeApiBaseUrl);
}
