import { webcrypto } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { performAutoLogin, MAX_CONSECUTIVE_FAILURES } from '../src/background/autoLogin';
import {
  loadAutoLoginState,
  loadDecryptedCredentials,
  saveAutoLoginConfig,
  saveEncryptedCredentials,
  type KeyProvider,
  type LocalStorageAdapter,
} from '../src/shared/credentials';
import { parseLoginFormHtml, parseLoginOutcomeHtml } from '../src/shared/loginParser';

if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
}

function createMemoryStorage(): LocalStorageAdapter {
  const map = new Map<string, unknown>();
  return {
    async get(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      const out: Record<string, unknown> = {};
      for (const k of list) {
        if (map.has(k)) out[k] = map.get(k);
      }
      return out;
    },
    async set(items) {
      for (const [k, v] of Object.entries(items)) map.set(k, v);
    },
    async remove(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      for (const k of list) map.delete(k);
    },
  };
}

function createMemoryKeyProvider(): KeyProvider {
  let cached: CryptoKey | null = null;
  return {
    async getExistingKey() {
      return cached;
    },
    async getOrCreateKey() {
      if (!cached) {
        cached = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
          'encrypt',
          'decrypt',
        ]);
      }
      return cached;
    },
    async clearKey() {
      cached = null;
    },
  };
}

describe('Codeforces loginParser & autoLogin', () => {
  it('parses login form with csrf_token and hidden fields', () => {
    const html = `
      <meta name="X-Csrf-Token" content="abc123csrf">
      <form id="enterForm" method="post" action="/enter">
        <input type="hidden" name="csrf_token" value="abc123csrf" />
        <input type="hidden" name="action" value="enter" />
        <input type="text" name="handleOrEmail" />
        <input type="password" name="password" />
        <input type="checkbox" name="remember" />
      </form>
    `;
    const form = parseLoginFormHtml(html);
    expect(form.alreadyAuthenticated).toBe(false);
    expect(form.csrfToken).toBe('abc123csrf');
    expect(form.handleFieldName).toBe('handleOrEmail');
    expect(form.passFieldName).toBe('password');
    expect(form.rememberFieldName).toBe('remember');
  });

  it('encrypts and decrypts credentials locally and logs in via mock fetch', async () => {
    const storage = createMemoryStorage();
    const keyProvider = createMemoryKeyProvider();
    await saveAutoLoginConfig(true, storage);
    await saveEncryptedCredentials('aditya_cf', 's3cr3t', { storage, keyProvider });

    const decrypted = await loadDecryptedCredentials({ storage, keyProvider });
    expect(decrypted).toEqual({ handleOrEmail: 'aditya_cf', password: 's3cr3t' });

    const fakeFetch: typeof fetch = async (_url, init) => {
      if (init?.method === 'POST') {
        return new Response(
          `<div id="header"><div class="lang-chooser"><a href="/profile/aditya_cf">aditya_cf</a> | <a href="/logout">Logout</a></div></div>`,
          { status: 200 },
        );
      }
      return new Response(
        `<form id="enterForm" method="post" action="/enter">
          <input type="hidden" name="csrf_token" value="tok999" />
          <input type="hidden" name="action" value="enter" />
          <input type="text" name="handleOrEmail" />
          <input type="password" name="password" />
        </form>`,
        { status: 200 },
      );
    };

    let authedUser: string | null = null;
    const res = await performAutoLogin('page_load', {
      storage,
      keyProvider,
      fetchFn: fakeFetch,
      onAuthUpdated: async (a) => {
        authedUser = a.username;
      },
    });

    expect(res.ok).toBe(true);
    expect(res.username).toBe('aditya_cf');
    expect(authedUser).toBe('aditya_cf');
  });

  it('halts immediately on invalid credentials or captcha', async () => {
    const storage = createMemoryStorage();
    const keyProvider = createMemoryKeyProvider();
    await saveAutoLoginConfig(true, storage);
    await saveEncryptedCredentials('aditya_cf', 'wrong', { storage, keyProvider });

    const badFetch: typeof fetch = async (_url, init) => {
      if (init?.method === 'POST') {
        return new Response(
          `<span class="error for__password">Invalid handle/email or password</span>`,
          { status: 200 },
        );
      }
      return new Response(
        `<form id="enterForm" method="post" action="/enter">
          <input type="hidden" name="csrf_token" value="tok" />
          <input type="text" name="handleOrEmail" />
          <input type="password" name="password" />
        </form>`,
        { status: 200 },
      );
    };

    const res = await performAutoLogin('manual_test', {
      storage,
      keyProvider,
      fetchFn: badFetch,
      onAuthUpdated: async () => {},
    });
    expect(res.ok).toBe(false);
    expect(res.halted).toBe(true);
    expect(res.errorCode).toBe('invalid_credentials');

    const state = await loadAutoLoginState(storage);
    expect(state.haltedReason).toBe('invalid_credentials');
    expect(MAX_CONSECUTIVE_FAILURES).toBe(3);

    const captchaOutcome = parseLoginOutcomeHtml('<div class="cf-turnstile"></div>', 'https://codeforces.com/enter');
    expect(captchaOutcome.errorCode).toBe('captcha_required');
  });
});
