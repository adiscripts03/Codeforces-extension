import type { AuthState, AutoLoginErrorCode } from './types';

export const CF_LOGIN_URL = 'https://codeforces.com/enter';

export interface ParsedLoginForm {
  alreadyAuthenticated: boolean;
  username: string | null;
  profileUrl: string | null;
  ratingClass: string | null;
  actionUrl: string;
  csrfToken: string | null;
  hiddenFields: Record<string, string>;
  handleFieldName: string;
  passFieldName: string;
  rememberFieldName: string | null;
  hasCaptcha: boolean;
}

export interface ParsedLoginOutcome {
  ok: boolean;
  username: string | null;
  profileUrl: string | null;
  ratingClass: string | null;
  errorCode?: AutoLoginErrorCode;
  error?: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
}

function parseAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(tag)) !== null) {
    const key = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[key] = decodeHtmlEntities(val);
  }
  return attrs;
}

export function isSafeLoginTargetUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl, CF_LOGIN_URL);
    return (
      parsed.origin === 'https://codeforces.com' &&
      (parsed.pathname === '/enter' || parsed.pathname === '/enter/')
    );
  } catch {
    return false;
  }
}

function extractHeaderSection(html: string): string {
  const langIdx = html.indexOf('class="lang-chooser"');
  if (langIdx !== -1) {
    return html.slice(Math.max(0, langIdx - 200), Math.min(html.length, langIdx + 2500));
  }
  const headerMatch = html.match(/<div\b[^>]*id=["']header["'][^>]*>[\s\S]{0,4000}/i);
  return headerMatch ? headerMatch[0] : html.slice(0, 6000);
}

export function parseAuthFromHtml(html: string, now = Date.now()): AuthState {
  const section = extractHeaderSection(html);
  const hasLogout = /href=["'][^"']*\/logout\b/i.test(section) || /href=["'][^"']*\/logout\b/i.test(html);

  if (!hasLogout) {
    return { isAuthenticated: false, username: null, profileUrl: null, ratingClass: null, checkedAt: now };
  }

  const anchorRegex = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(section)) !== null) {
    const attrs = parseAttributes(match[1]);
    const href = attrs['href'] ?? '';
    if (!href.startsWith('/profile/')) continue;

    const username = stripTags(match[2]) || decodeURIComponent(href.slice('/profile/'.length));
    if (!username) continue;

    return {
      isAuthenticated: true,
      username,
      profileUrl: href,
      ratingClass: attrs['class'] ?? null,
      checkedAt: now,
    };
  }

  return { isAuthenticated: false, username: null, profileUrl: null, ratingClass: null, checkedAt: now };
}

export function detectCaptchaInHtml(html: string): boolean {
  const patterns = [
    /class=["'][^"']*\b(g-recaptcha|h-captcha|cf-turnstile)\b/i,
    /id=["']cf-challenge-running["']/i,
    /src=["'][^"']*(recaptcha\/api|hcaptcha\.com|challenges\.cloudflare\.com\/turnstile)/i,
    /(verify\s+you\s+are\s+human|just\s+a\s+moment\.\.\.|checking\s+your\s+browser|solve\s+the\s+captcha)/i,
  ];
  return patterns.some((re) => re.test(html));
}

export function extractCsrfFromHtml(html: string): string | null {
  const metaRegex = /<meta\b([^>]*)>/gi;
  let match: RegExpExecArray | null;
  while ((match = metaRegex.exec(html)) !== null) {
    const attrs = parseAttributes(match[1]);
    if ((attrs['name'] ?? '').toLowerCase() === 'x-csrf-token' && attrs['content']) {
      return attrs['content'];
    }
  }
  const inputRegex = /<input\b([^>]*)>/gi;
  while ((match = inputRegex.exec(html)) !== null) {
    const attrs = parseAttributes(match[1]);
    if ((attrs['name'] ?? '') === 'csrf_token' && attrs['value']) {
      return attrs['value'];
    }
  }
  return null;
}

export function parseLoginFormHtml(html: string): ParsedLoginForm {
  const auth = parseAuthFromHtml(html);
  const hasCaptcha = detectCaptchaInHtml(html);

  const formRegex = /<form\b([^>]*)>([\s\S]*?)<\/form>/gi;
  let selectedFormAttrs: Record<string, string> = {};
  let selectedFormBody = '';

  let match: RegExpExecArray | null;
  while ((match = formRegex.exec(html)) !== null) {
    const attrs = parseAttributes(match[1]);
    const body = match[2];
    if (
      attrs['id'] === 'enterForm' ||
      body.includes('name="handleOrEmail"') ||
      body.includes("name='handleOrEmail'") ||
      body.includes('name="password"') ||
      body.includes("name='password'")
    ) {
      selectedFormAttrs = attrs;
      selectedFormBody = body;
      break;
    }
  }

  const hiddenFields: Record<string, string> = {};
  let handleFieldName = 'handleOrEmail';
  let passFieldName = 'password';
  let rememberFieldName: string | null = null;

  const inputRegex = /<input\b([^>]*)>/gi;
  let inputMatch: RegExpExecArray | null;
  while ((inputMatch = inputRegex.exec(selectedFormBody)) !== null) {
    const attrs = parseAttributes(inputMatch[1]);
    const type = (attrs['type'] ?? 'text').toLowerCase();
    const name = attrs['name'];
    if (!name) continue;

    if (type === 'hidden') {
      hiddenFields[name] = attrs['value'] ?? '';
    } else if (type === 'password') {
      passFieldName = name;
    } else if (type === 'checkbox' && name.toLowerCase().includes('remember')) {
      rememberFieldName = name;
    } else if (type === 'text' && (name === 'handleOrEmail' || name.includes('handle') || name.includes('user'))) {
      handleFieldName = name;
    }
  }

  const csrfToken = hiddenFields['csrf_token'] || extractCsrfFromHtml(html);
  if (csrfToken && !hiddenFields['csrf_token']) {
    hiddenFields['csrf_token'] = csrfToken;
  }
  if (!hiddenFields['action']) {
    hiddenFields['action'] = 'enter';
  }

  const rawAction = selectedFormAttrs['action'] ?? '';
  let actionUrl = CF_LOGIN_URL;
  if (rawAction.trim()) {
    try {
      actionUrl = new URL(rawAction, CF_LOGIN_URL).toString();
    } catch {
      actionUrl = CF_LOGIN_URL;
    }
  }

  return {
    alreadyAuthenticated: auth.isAuthenticated,
    username: auth.username,
    profileUrl: auth.profileUrl ?? null,
    ratingClass: auth.ratingClass ?? null,
    actionUrl,
    csrfToken: csrfToken ?? null,
    hiddenFields,
    handleFieldName,
    passFieldName,
    rememberFieldName,
    hasCaptcha,
  };
}

function extractErrorBannerText(html: string): string | null {
  const errRegex = /<(span|p|div)\b[^>]*class=["'][^"']*\berror\b[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;
  while ((match = errRegex.exec(html)) !== null) {
    const txt = stripTags(match[2]);
    if (txt) return txt;
  }
  return null;
}

export function parseLoginOutcomeHtml(html: string, responseUrl: string): ParsedLoginOutcome {
  const auth = parseAuthFromHtml(html);
  if (auth.isAuthenticated) {
    return {
      ok: true,
      username: auth.username,
      profileUrl: auth.profileUrl ?? null,
      ratingClass: auth.ratingClass ?? null,
    };
  }

  if (detectCaptchaInHtml(html)) {
    return {
      ok: false,
      username: null,
      profileUrl: null,
      ratingClass: null,
      errorCode: 'captcha_required',
      error: 'Codeforces requires CAPTCHA or Cloudflare verification. Please sign in manually on codeforces.com/enter.',
    };
  }

  const bannerText = extractErrorBannerText(html);
  const lower = `${bannerText ?? ''} ${stripTags(html)}`.toLowerCase();

  if (
    lower.includes('too many') ||
    lower.includes('rate limit') ||
    lower.includes('try again later')
  ) {
    return {
      ok: false,
      username: null,
      profileUrl: null,
      ratingClass: null,
      errorCode: 'rate_limited',
      error: bannerText || 'Too many login attempts on Codeforces. Please wait and sign in manually.',
    };
  }

  const stillOnLogin =
    responseUrl.includes('/enter') ||
    (html.includes('name="handleOrEmail"') && html.includes('name="password"'));

  if (
    bannerText ||
    lower.includes('invalid handle') ||
    lower.includes('invalid password') ||
    lower.includes('invalid handle/email') ||
    stillOnLogin
  ) {
    return {
      ok: false,
      username: null,
      profileUrl: null,
      ratingClass: null,
      errorCode: 'invalid_credentials',
      error:
        bannerText ||
        'Invalid Codeforces handle/email or password. Update your credentials in Settings or sign in manually.',
    };
  }

  return {
    ok: false,
    username: null,
    profileUrl: null,
    ratingClass: null,
    errorCode: 'unknown',
    error: 'Codeforces login did not establish an authenticated session. Please sign in manually.',
  };
}
