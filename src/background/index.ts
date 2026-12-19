import { resetAutoLoginState } from '../shared/credentials';
import { loadPreferences, savePreferences } from '../shared/preferences';
import { loadAuthState, saveAuthState } from '../shared/storage';
import type { AutoLoginResult, RuntimeMessage } from '../shared/types';
import { getAutoLoginStatusSnapshot, performAutoLogin } from './autoLogin';

async function broadcastAuthToTabs(result: AutoLoginResult): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.tabs?.query) return;
  try {
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (typeof tab.id === 'number') {
        chrome.tabs
          .sendMessage(tab.id, { type: 'CF_AUTH_UPDATED', payload: result })
          .catch(() => {});
      }
    }
  } catch {
    // ignore tab broadcast errors
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const current = await loadPreferences();
  await savePreferences(current);
});

function isAuthorizedSender(sender: chrome.runtime.MessageSender): boolean {
  if (sender.id !== chrome.runtime.id) {
    return false;
  }
  const extOrigin = `chrome-extension://${chrome.runtime.id}`;
  if (sender.tab) {
    return (
      sender.origin === 'https://codeforces.com' ||
      sender.origin === extOrigin ||
      Boolean(sender.url?.startsWith('https://codeforces.com/')) ||
      Boolean(sender.url?.startsWith(extOrigin))
    );
  }
  return true;
}

function isExtensionPageSender(sender: chrome.runtime.MessageSender): boolean {
  if (sender.id !== chrome.runtime.id) return false;
  const extOrigin = `chrome-extension://${chrome.runtime.id}`;
  return (
    !sender.tab ||
    sender.origin === extOrigin ||
    Boolean(sender.url?.startsWith(extOrigin))
  );
}

chrome.runtime.onMessage.addListener(
  (message: RuntimeMessage, sender, sendResponse): boolean => {
    if (!isAuthorizedSender(sender)) {
      return false;
    }

    (async () => {
      switch (message.type) {
        case 'GET_PREFERENCES':
          sendResponse({ ok: true, data: await loadPreferences() });
          break;
        case 'SET_PREFERENCES':
          sendResponse({ ok: true, data: await savePreferences(message.payload) });
          break;
        case 'SET_AUTH_STATE':
          await saveAuthState(message.payload);
          sendResponse({ ok: true });
          break;
        case 'GET_AUTH_STATE':
          sendResponse({ ok: true, data: await loadAuthState() });
          break;
        case 'AUTH_SESSION_OBSERVED':
          await saveAuthState(message.payload);
          if (message.payload.isAuthenticated) {
            await resetAutoLoginState();
          }
          sendResponse({ ok: true });
          break;
        case 'AUTO_LOGIN': {
          const requestedReason = message.reason ?? 'page_load';
          const reason =
            requestedReason === 'manual_test' && !isExtensionPageSender(sender)
              ? 'page_load'
              : requestedReason;
          const result = await performAutoLogin(reason);
          if (result.ok) {
            broadcastAuthToTabs(result).catch(() => {});
          }
          sendResponse({ ok: true, data: result });
          break;
        }
        case 'GET_AUTO_LOGIN_STATUS':
          sendResponse({ ok: true, data: await getAutoLoginStatusSnapshot() });
          break;
        case 'RESET_AUTO_LOGIN_STATE':
          if (!isExtensionPageSender(sender)) {
            sendResponse({ ok: false, error: 'Unauthorized' });
            break;
          }
          sendResponse({ ok: true, data: await resetAutoLoginState() });
          break;
        case 'OPEN_OPTIONS':
          await chrome.runtime.openOptionsPage();
          sendResponse({ ok: true });
          break;
        default:
          sendResponse({ ok: false, error: 'Unknown message type' });
      }
    })().catch((err) => {
      sendResponse({ ok: false, error: String(err) });
    });

    return true;
  },
);
