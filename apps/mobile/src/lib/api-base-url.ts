import { ENV } from '@mobile/lib/env';

function normalizeBaseUrl(raw?: string): string {
  const fallback = 'http://127.0.0.1:3000';
  const base = (raw && raw.trim().length > 0 ? raw : fallback).replace(/\/+$/, '');
  return base.endsWith('/v1') ? base : `${base}/v1`;
}

export const API_BASE_URL_CANDIDATES = [ENV.apiBaseUrl]
  .map((entry) => normalizeBaseUrl(entry))
  .filter((entry, index, all) => all.indexOf(entry) === index);

let activeApiBaseUrl = API_BASE_URL_CANDIDATES[0] ?? normalizeBaseUrl();

/** The API base URL (ending in /v1) that last answered. */
export function getActiveApiBaseUrl() {
  return activeApiBaseUrl;
}

export function setActiveApiBaseUrl(url: string) {
  activeApiBaseUrl = url;
}

export function getApiDebugInfo() {
  return { activeApiBaseUrl, candidates: API_BASE_URL_CANDIDATES };
}
