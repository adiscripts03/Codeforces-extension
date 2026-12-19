import type { AuthState } from '../shared/types';

export function parseAuthState(doc: Document): AuthState {
  const now = Date.now();
  const header = doc.getElementById('header') ?? doc.body;
  if (!header) {
    return { isAuthenticated: false, username: null, profileUrl: null, ratingClass: null, checkedAt: now };
  }

  const logoutLink = header.querySelector<HTMLAnchorElement>('a[href*="/logout"]');
  if (!logoutLink) {
    return { isAuthenticated: false, username: null, profileUrl: null, ratingClass: null, checkedAt: now };
  }

  const profileLink =
    header.querySelector<HTMLAnchorElement>('.lang-chooser a[href^="/profile/"]') ??
    header.querySelector<HTMLAnchorElement>('a[href^="/profile/"]');

  if (!profileLink) {
    return { isAuthenticated: false, username: null, profileUrl: null, ratingClass: null, checkedAt: now };
  }

  const href = profileLink.getAttribute('href') ?? '';
  const username =
    profileLink.textContent?.trim() ||
    decodeURIComponent(href.replace(/^\/profile\//, '').split(/[?#]/)[0]) ||
    null;

  return {
    isAuthenticated: Boolean(username),
    username,
    profileUrl: href || null,
    ratingClass: profileLink.className || null,
    checkedAt: now,
  };
}

export function extractCsrfToken(doc: Document): string | null {
  const meta = doc.querySelector<HTMLMetaElement>('meta[name="X-Csrf-Token"]');
  if (meta?.content) return meta.content;
  const input = doc.querySelector<HTMLInputElement>('input[name="csrf_token"]');
  return input?.value || null;
}
