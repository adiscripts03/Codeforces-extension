import { resetAutoLoginState } from '../shared/credentials';
import { loadPreferences, savePreferences } from '../shared/preferences';
import { loadAuthState, saveAuthState } from '../shared/storage';
import type { AutoLoginResult, RunCodeRequest, RunCodeResult, RuntimeMessage } from '../shared/types';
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

function mapLanguageToGodbolt(language: string): { compiler: string; userArguments: string } | null {
  const lower = language.toLowerCase();
  if (lower.includes('c++23') || lower.includes('g++23')) {
    return { compiler: 'g142', userArguments: '-std=c++23 -O2' };
  }
  if (lower.includes('c++20') || lower.includes('g++20')) {
    return { compiler: 'g132', userArguments: '-std=c++20 -O2' };
  }
  if (lower.includes('c++17') || lower.includes('g++17')) {
    return { compiler: 'g132', userArguments: '-std=c++17 -O2' };
  }
  if (lower.includes('c++') || lower.includes('g++')) {
    return { compiler: 'g132', userArguments: '-std=c++20 -O2' };
  }
  return null;
}

function mapLanguageToWandbox(language: string): { compiler: string; options?: string } {
  const lower = language.toLowerCase();
  if (lower.includes('c++23') || lower.includes('g++23')) return { compiler: 'gcc-head', options: 'c++2b' };
  if (lower.includes('c++20') || lower.includes('g++20')) return { compiler: 'gcc-13.2.0', options: 'c++20' };
  if (lower.includes('c++17') || lower.includes('g++17')) return { compiler: 'gcc-13.2.0', options: 'c++17' };
  if (lower.includes('c++') || lower.includes('g++')) return { compiler: 'gcc-13.2.0', options: 'c++20' };
  if (lower === 'c' || lower.includes('gnu c')) return { compiler: 'gcc-13.2.0-c' };
  if (lower.includes('python') || lower.includes('pypy')) return { compiler: 'cpython-3.12.2' };
  if (lower.includes('java')) return { compiler: 'openjdk-jdk-21+35' };
  if (lower.includes('rust')) return { compiler: 'rust-1.76.0' };
  if (lower.includes('node') || lower.includes('javascript') || lower.includes('js')) return { compiler: 'nodejs-20.11.0' };
  return { compiler: 'gcc-13.2.0', options: 'c++20' };
}

function joinGodboltLines(lines: unknown): string {
  if (!Array.isArray(lines)) return '';
  return lines
    .map((item) => (item && typeof item === 'object' && 'text' in item ? String((item as { text: unknown }).text) : ''))
    .join('\n');
}

async function runCodeViaGodbolt(
  req: RunCodeRequest,
  compiler: string,
  userArguments: string,
): Promise<RunCodeResult | null> {
  const start = performance.now();
  try {
    const res = await fetch(`https://godbolt.org/api/compiler/${compiler}/compile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        source: req.code,
        options: {
          userArguments,
          executeParameters: { stdin: req.stdin },
          compilerOptions: { executorRequest: true },
        },
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      code?: number;
      timedOut?: boolean;
      didExecute?: boolean;
      execTime?: number;
      stdout?: unknown;
      stderr?: unknown;
      buildResult?: { code?: number; stderr?: unknown; timedOut?: boolean };
    };
    const buildCode = json.buildResult?.code ?? 0;
    const compilerError = buildCode !== 0 ? joinGodboltLines(json.buildResult?.stderr) : '';
    const stdout = joinGodboltLines(json.stdout);
    const stderr = joinGodboltLines(json.stderr);
    const elapsedMs =
      typeof json.execTime === 'number' && Number.isFinite(json.execTime)
        ? Math.max(1, Math.round(json.execTime))
        : Math.round(performance.now() - start);

    if (json.timedOut || json.buildResult?.timedOut) {
      return {
        ok: false,
        stdout,
        stderr,
        compilerError,
        exitCode: String(json.code ?? -1),
        elapsedMs,
        error: 'Execution timed out',
      };
    }

    return {
      ok: buildCode === 0 && json.code === 0,
      stdout,
      stderr,
      compilerError,
      exitCode: String(buildCode !== 0 ? buildCode : json.code ?? 0),
      elapsedMs,
    };
  } catch {
    return null;
  }
}

async function runCodeViaWandbox(req: RunCodeRequest): Promise<RunCodeResult> {
  const gb = mapLanguageToGodbolt(req.language);
  if (gb) {
    const fastRes = await runCodeViaGodbolt(req, gb.compiler, gb.userArguments);
    if (fastRes) return fastRes;
  }

  const start = performance.now();
  const { compiler, options } = mapLanguageToWandbox(req.language);
  try {
    const res = await fetch('https://wandbox.org/api/compile.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        compiler,
        code: req.code,
        stdin: req.stdin,
        ...(options ? { options } : {}),
      }),
    });
    const elapsedMs = Math.round(performance.now() - start);
    if (!res.ok) {
      return {
        ok: false,
        stdout: '',
        stderr: '',
        compilerError: '',
        exitCode: String(res.status),
        elapsedMs,
        error: `Runner returned HTTP ${res.status}`,
      };
    }
    const json = await res.json();
    return {
      ok: json.status === '0',
      stdout: json.program_output ?? '',
      stderr: json.program_error ?? '',
      compilerError: json.compiler_error ?? '',
      exitCode: String(json.status ?? ''),
      elapsedMs,
    };
  } catch (err) {
    return {
      ok: false,
      stdout: '',
      stderr: '',
      compilerError: '',
      exitCode: '-1',
      elapsedMs: Math.round(performance.now() - start),
      error: `Execution request failed: ${String(err)}`,
    };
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
        case 'RUN_CODE':
          sendResponse({ ok: true, data: await runCodeViaWandbox(message.payload) });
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
