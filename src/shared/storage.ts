import type { AuthState } from './types';

export const AUTH_STATE_KEY = 'cf_auth_state_v1';
export const CUSTOM_WALLPAPER_KEY = 'cf_custom_wallpaper_v1';

export async function loadAuthState(): Promise<AuthState> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) {
    return { isAuthenticated: false, username: null, checkedAt: 0 };
  }
  const res = await chrome.storage.local.get(AUTH_STATE_KEY);
  return (
    (res[AUTH_STATE_KEY] as AuthState | undefined) ?? {
      isAuthenticated: false,
      username: null,
      checkedAt: 0,
    }
  );
}

export async function saveAuthState(auth: AuthState): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
  await chrome.storage.local.set({ [AUTH_STATE_KEY]: auth });
}

export async function loadCustomWallpaper(): Promise<string | null> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return null;
  const res = await chrome.storage.local.get(CUSTOM_WALLPAPER_KEY);
  const val = res[CUSTOM_WALLPAPER_KEY];
  return typeof val === 'string' && val.length > 0 ? val : null;
}

export async function saveCustomWallpaper(dataUrl: string | null): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
  if (!dataUrl) {
    await chrome.storage.local.remove(CUSTOM_WALLPAPER_KEY);
  } else {
    await chrome.storage.local.set({ [CUSTOM_WALLPAPER_KEY]: dataUrl });
  }
}
