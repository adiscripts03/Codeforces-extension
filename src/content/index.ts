import { parseAuthState } from '../parsers/auth';
import { parseProblemRoute } from '../parsers/problem';
import { loadPreferences, PREFERENCES_STORAGE_KEY, sanitizePreferences } from '../shared/preferences';
import { AUTH_STATE_KEY, saveAuthState } from '../shared/storage';
import { requestAutoLogin } from './submission/SubmissionBridge';
import { injectLeetCodeTheme } from './theme/LeetCodeTheme';
import { mountSplitWorkspace } from './workspace/WorkspaceMount';
import type { AuthState, AutoLoginResult, Preferences } from '../shared/types';

const AUTH_EXEMPT_PATHS = ['/enter', '/logout', '/register', '/passwordRecovery'];

function isAuthExemptPath(pathname: string): boolean {
  return AUTH_EXEMPT_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function updateHeaderAccountDom(username: string | null, profileUrl: string | null | undefined): void {
  if (!username) return;
  const langChooser = document.querySelector('#header .lang-chooser');
  if (!langChooser) return;
  const enterLink = langChooser.querySelector<HTMLAnchorElement>('a[href^="/enter"]');
  const regLink = langChooser.querySelector<HTMLAnchorElement>('a[href^="/register"]');
  if (enterLink && enterLink.parentElement) {
    const authContainer = enterLink.parentElement;
    authContainer.innerHTML = '';
    const profileA = document.createElement('a');
    profileA.href = profileUrl || `/profile/${encodeURIComponent(username)}`;
    profileA.textContent = username;
    profileA.className = 'rated-user';
    const sep = document.createTextNode(' | ');
    const logoutA = document.createElement('a');
    logoutA.href = '/logout';
    logoutA.textContent = 'Logout';
    authContainer.appendChild(profileA);
    authContainer.appendChild(sep);
    authContainer.appendChild(logoutA);
  }
  if (regLink) regLink.remove();
}

function showAutoLoginErrorBanner(errorMessage: string): void {
  const container = document.getElementById('pageContent') ?? document.body;
  if (!container || document.getElementById('cf-enh-autologin-error')) return;

  const banner = document.createElement('div');
  banner.id = 'cf-enh-autologin-error';
  banner.style.cssText =
    'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;margin-bottom:12px;border-radius:6px;border:1px solid #f85149;background:rgba(248,81,73,0.12);color:#f85149;font-size:12px;';

  const msgSpan = document.createElement('span');
  msgSpan.textContent = `Auto-login failed: ${errorMessage}`;
  banner.appendChild(msgSpan);

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;align-items:center;gap:10px;';

  const loginLink = document.createElement('a');
  loginLink.href = '/enter';
  loginLink.textContent = 'Sign in manually';
  loginLink.style.cssText = 'color:inherit;text-decoration:underline;';
  actions.appendChild(loginLink);

  const settingsBtn = document.createElement('button');
  settingsBtn.type = 'button';
  settingsBtn.textContent = 'Settings';
  settingsBtn.style.cssText =
    'background:none;border:none;color:inherit;text-decoration:underline;cursor:pointer;padding:0;font:inherit;';
  settingsBtn.addEventListener('click', () => {
    chrome.runtime?.sendMessage?.({ type: 'OPEN_OPTIONS' });
  });
  actions.appendChild(settingsBtn);

  const dismissBtn = document.createElement('button');
  dismissBtn.type = 'button';
  dismissBtn.textContent = '×';
  dismissBtn.setAttribute('aria-label', 'Dismiss auto-login error');
  dismissBtn.style.cssText =
    'background:none;border:none;color:inherit;cursor:pointer;padding:0 4px;font-size:14px;line-height:1;';
  dismissBtn.addEventListener('click', () => banner.remove());
  actions.appendChild(dismissBtn);

  banner.appendChild(actions);
  container.insertBefore(banner, container.firstChild);
}

async function init(): Promise<void> {
  if (document.documentElement.dataset.cfEnhancedInit === '1') {
    return;
  }
  document.documentElement.dataset.cfEnhancedInit = '1';

  const currentPrefs = await loadPreferences();
  const auth = parseAuthState(document);
  let sessionAuthenticated = auth.isAuthenticated;
  await saveAuthState(auth);

  if (auth.isAuthenticated) {
    chrome.runtime?.sendMessage?.({ type: 'AUTH_SESSION_OBSERVED', payload: auth }).catch(() => {});
  }

  const path = window.location.pathname;
  const route = parseProblemRoute(path);

  let cleanupTheme: (() => void) | null =
    route && currentPrefs.features.customThemes
      ? injectLeetCodeTheme(currentPrefs.editor)
      : null;

  let unmountWorkspace: (() => void) | null = null;
  if (route && currentPrefs.features.splitScreenEditor) {
    unmountWorkspace = mountSplitWorkspace(route, currentPrefs);
  }

  const applyAuthenticatedSession = (username: string | null, profileUrl?: string | null) => {
    if (sessionAuthenticated) return;
    sessionAuthenticated = true;

    if (path === '/enter' || path.startsWith('/enter/')) {
      window.location.replace('/problemset');
      return;
    }

    document.getElementById('cf-enh-autologin-error')?.remove();
    updateHeaderAccountDom(username, profileUrl);
    window.dispatchEvent(
      new CustomEvent<AutoLoginResult>('cf-enh-auth-updated', {
        detail: { ok: true, username, profileUrl },
      }),
    );
  };

  const triggerAutoLoginFlow = () => {
    if (sessionAuthenticated || isAuthExemptPath(path)) return;
    requestAutoLogin('page_load')
      .then((result: AutoLoginResult) => {
        if (result.ok) {
          applyAuthenticatedSession(result.username ?? null, result.profileUrl);
        } else {
          window.dispatchEvent(
            new CustomEvent<AutoLoginResult>('cf-enh-auth-updated', { detail: result }),
          );
          if (!result.skipped && result.error && !unmountWorkspace) {
            showAutoLoginErrorBanner(result.error);
          }
        }
      })
      .catch(() => {});
  };

  const applyLivePreferences = (next: Preferences) => {
    if (route) {
      if (next.features.customThemes && !cleanupTheme) {
        cleanupTheme = injectLeetCodeTheme(next.editor);
      } else if (!next.features.customThemes && cleanupTheme) {
        cleanupTheme();
        cleanupTheme = null;
      }

      if (next.features.splitScreenEditor && !unmountWorkspace) {
        unmountWorkspace = mountSplitWorkspace(route, next);
      } else if (!next.features.splitScreenEditor && unmountWorkspace) {
        unmountWorkspace();
        unmountWorkspace = null;
      }
    }
  };

  chrome.runtime?.onMessage?.addListener(
    (
      message: { type?: string; payload?: unknown },
      sender: chrome.runtime.MessageSender,
    ) => {
      if (sender.id !== chrome.runtime.id) return;
      if (message?.type === 'CF_PREFS_UPDATED' && message.payload) {
        applyLivePreferences(sanitizePreferences(message.payload));
      } else if (message?.type === 'CF_AUTH_UPDATED' && message.payload) {
        const res = message.payload as AutoLoginResult;
        if (res.ok) {
          applyAuthenticatedSession(res.username ?? null, res.profileUrl);
        }
      }
    },
  );

  chrome.storage?.onChanged?.addListener((changes, area) => {
    if (area === 'sync' && changes[PREFERENCES_STORAGE_KEY]) {
      applyLivePreferences(sanitizePreferences(changes[PREFERENCES_STORAGE_KEY].newValue));
    }
    if (area === 'local') {
      if (changes[AUTH_STATE_KEY]?.newValue) {
        const nextAuth = changes[AUTH_STATE_KEY].newValue as AuthState;
        if (nextAuth.isAuthenticated) {
          applyAuthenticatedSession(nextAuth.username, nextAuth.profileUrl);
        } else {
          sessionAuthenticated = false;
        }
      }
      if (
        (changes['cf_auto_login_config_v1']?.newValue as { enabled?: boolean } | undefined)?.enabled ===
          true ||
        changes['cf_auto_login_credentials_v1']?.newValue
      ) {
        triggerAutoLoginFlow();
      }
    }
  });

  if (!auth.isAuthenticated && !isAuthExemptPath(path)) {
    triggerAutoLoginFlow();
  }
}

init().catch((err) => {
  console.warn('[Codeforces Enhanced] Initialization error:', err);
});
