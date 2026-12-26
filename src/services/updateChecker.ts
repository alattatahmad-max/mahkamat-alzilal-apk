import { Capacitor, CapacitorHttp } from '@capacitor/core';
import {
  APP_VERSION_CODE,
  UPDATE_MANIFEST_URL,
  UPDATE_PAGE_URL,
} from '../config/appVersion';

export interface AppVersionInfo {
  version: string;
  versionCode: number;
  forceUpdate: boolean;
  releaseDate: string;
  notes: string[];
  downloadUrl: string;
  fallbackPageUrl?: string;
  updatePageUrl: string;
}

function parseManifest(raw: unknown): Partial<AppVersionInfo> | null {
  if (raw && typeof raw === 'object') {
    return raw as Partial<AppVersionInfo>;
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Partial<AppVersionInfo>) : null;
    } catch {
      return null;
    }
  }
  return null;
}

async function fetchManifestNative(url: string): Promise<Partial<AppVersionInfo> | null> {
  try {
    // Use native Android HTTP so missing CORS headers on the live site never block the check.
    const response = await CapacitorHttp.get({
      url,
      connectTimeout: 6000,
      readTimeout: 6000,
      headers: {
        Accept: 'application/json',
        'Cache-Control': 'no-cache',
      },
    });
    if (response.status < 200 || response.status >= 300) {
      return null;
    }
    return parseManifest(response.data);
  } catch {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) return null;
      return parseManifest(await response.json());
    } catch {
      return null;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }
}

/**
 * Checks the live version manifest when running inside the standalone Android APK.
 * Silently returns null on web/PWA (auto-updates via SW) or when offline.
 */
export async function checkForAppUpdate(): Promise<AppVersionInfo | null> {
  if (!Capacitor.isNativePlatform()) {
    return null;
  }

  try {
    const data = await fetchManifestNative(`${UPDATE_MANIFEST_URL}?t=${Date.now()}`);
    if (!data) return null;

    const remoteCode = Number(data.versionCode);
    if (!Number.isFinite(remoteCode) || remoteCode <= APP_VERSION_CODE) {
      return null;
    }

    const safeUrl = (url: unknown, fallback: string): string => {
      if (typeof url !== 'string') return fallback;
      const trimmed = url.trim();
      return /^https:\/\//i.test(trimmed) ? trimmed : fallback;
    };

    const notes = Array.isArray(data.notes)
      ? data.notes.filter((n): n is string => typeof n === 'string' && n.trim().length > 0).slice(0, 8)
      : [];

    return {
      version: typeof data.version === 'string' && data.version.trim() ? data.version.trim() : `${remoteCode}.0`,
      versionCode: Math.floor(remoteCode),
      forceUpdate: Boolean(data.forceUpdate),
      releaseDate: typeof data.releaseDate === 'string' ? data.releaseDate.trim() : '',
      notes,
      downloadUrl: safeUrl(data.downloadUrl, UPDATE_PAGE_URL),
      fallbackPageUrl:
        typeof data.fallbackPageUrl === 'string' && /^https:\/\//i.test(data.fallbackPageUrl.trim())
          ? data.fallbackPageUrl.trim()
          : undefined,
      updatePageUrl: safeUrl(data.updatePageUrl, UPDATE_PAGE_URL),
    };
  } catch {
    return null;
  }
}
