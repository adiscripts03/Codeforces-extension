import type { ProblemRoute } from '../../parsers/problem';
import { detectCaptchaInHtml } from '../../shared/loginParser';
import type {
  AutoLoginErrorCode,
  AutoLoginReason,
  AutoLoginResult,
  SubmissionVerdict,
} from '../../shared/types';

export interface LanguageOption {
  value: string; // programTypeId on Codeforces (e.g. "89", "54", "31") or fallback name
  label: string;
}

export interface DiscoveredSubmitForm {
  action: string;
  submitPageUrl: string;
  method: string;
  hiddenFields: Record<string, string>;
  csrfToken: string | null;
  problemFieldName: string;
  langFieldName: string;
  codeFieldName: string;
  fileFieldName: string | null;
  languages: LanguageOption[];
}

export interface SubmitOutcome {
  ok: boolean;
  sessionExpired?: boolean;
  autoLoginRetried?: boolean;
  autoLoginError?: string;
  autoLoginErrorCode?: AutoLoginErrorCode;
  submissionId?: string;
  verdict: SubmissionVerdict;
  verdictText?: string;
  resultUrl?: string;
  fallbackUrl: string;
  message: string;
}

const FALLBACK_LANGUAGES: LanguageOption[] = [
  { value: '89', label: 'GNU G++20 13.2 (64 bit)' },
  { value: '91', label: 'GNU G++23 14.2 (64 bit)' },
  { value: '54', label: 'GNU G++17 7.3.0' },
  { value: '31', label: 'Python 3.8.10' },
  { value: '70', label: 'PyPy 3-64 (7.3.15)' },
  { value: '87', label: 'Java 21 64bit' },
  { value: '75', label: 'Rust 1.75.0 (2021)' },
  { value: '55', label: 'Node.js 15.8.0' },
];

export function getFallbackLanguages(): LanguageOption[] {
  return FALLBACK_LANGUAGES;
}

export function matchLanguageOption(
  languages: LanguageOption[],
  preferred: string,
): LanguageOption {
  const exact = languages.find(
    (l) => l.value === preferred || l.label === preferred,
  );
  if (exact) return exact;

  const lower = preferred.toLowerCase();
  if (lower.includes('c++23') || lower.includes('g++23')) {
    const m = languages.find((l) => l.label.toLowerCase().includes('g++23'));
    if (m) return m;
  }
  if (lower.includes('c++20') || lower.includes('g++20')) {
    const m = languages.find((l) => l.label.toLowerCase().includes('g++20'));
    if (m) return m;
  }
  if (lower.includes('c++17') || lower.includes('g++17')) {
    const m = languages.find((l) => l.label.toLowerCase().includes('g++17'));
    if (m) return m;
  }
  if (lower.includes('c++') || lower.includes('g++')) {
    const m = languages.find(
      (l) => l.label.toLowerCase().includes('g++') || l.label.toLowerCase().includes('c++'),
    );
    if (m) return m;
  }
  if (lower.includes('pypy')) {
    const m = languages.find((l) => l.label.toLowerCase().includes('pypy'));
    if (m) return m;
  }
  if (lower.includes('python')) {
    const m = languages.find((l) => l.label.toLowerCase().includes('python'));
    if (m) return m;
  }
  if (lower.includes('java')) {
    const m = languages.find((l) => l.label.toLowerCase().includes('java'));
    if (m) return m;
  }
  if (lower.includes('rust')) {
    const m = languages.find((l) => l.label.toLowerCase().includes('rust'));
    if (m) return m;
  }
  if (lower.includes('node') || lower.includes('js')) {
    const m = languages.find(
      (l) => l.label.toLowerCase().includes('node') || l.label.toLowerCase().includes('javascript'),
    );
    if (m) return m;
  }
  return languages[0] ?? FALLBACK_LANGUAGES[0];
}

function readCookieValue(name: string): string | null {
  try {
    const parts = document.cookie.split(';');
    for (const part of parts) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const k = part.slice(0, idx).trim();
      if (k === name) {
        return decodeURIComponent(part.slice(idx + 1).trim());
      }
    }
  } catch {
    // ignore cookie errors
  }
  return null;
}

export function computeCodeforcesTta(cookieVal: string): string {
  let res = 0;
  for (let i = 0; i < cookieVal.length; i++) {
    res = (res + (i + 1) * (i + 2) * cookieVal.charCodeAt(i)) % 1009;
    if (i % 3 === 0) res++;
    if (i % 2 === 0) res *= 2;
    if (i > 0) res -= Math.floor(cookieVal.charCodeAt(Math.floor(i / 2)) / 2) * (res % 5);
    while (res < 0) res += 1009;
    while (res >= 1009) res -= 1009;
  }
  return String(res);
}

export function parseSubmitFormHtml(
  html: string,
  route: ProblemRoute,
  submitPageUrl?: string,
): DiscoveredSubmitForm | null {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const form =
    doc.querySelector<HTMLFormElement>('form.submit-form') ??
    Array.from(doc.querySelectorAll<HTMLFormElement>('form')).find(
      (f) =>
        Boolean(f.querySelector('select[name="programTypeId"]')) ||
        Boolean(f.querySelector('textarea[name="source"]')),
    ) ??
    null;
  if (!form) return null;

  const hiddenFields: Record<string, string> = {};
  for (const input of Array.from(form.querySelectorAll<HTMLInputElement>('input[type="hidden"]'))) {
    const name = input.getAttribute('name');
    if (name) hiddenFields[name] = input.value ?? '';
  }

  const metaCsrf = doc.querySelector<HTMLMetaElement>('meta[name="X-Csrf-Token"]')?.content;
  if (!hiddenFields['csrf_token'] && metaCsrf) {
    hiddenFields['csrf_token'] = metaCsrf;
  }
  if (!hiddenFields['action']) {
    hiddenFields['action'] = 'submitSolutionFormSubmitted';
  }

  const langSelect =
    form.querySelector<HTMLSelectElement>('select[name="programTypeId"]') ??
    form.querySelector<HTMLSelectElement>('select');
  const textarea =
    form.querySelector<HTMLTextAreaElement>('textarea[name="source"]') ??
    form.querySelector<HTMLTextAreaElement>('textarea');
  const fileInput = form.querySelector<HTMLInputElement>('input[type="file"]');

  if (!langSelect || !textarea) return null;

  const problemSelect = form.querySelector<HTMLSelectElement>('select[name="submittedProblemIndex"]');
  const problemInput = form.querySelector<HTMLInputElement>('input[name="submittedProblemCode"]');
  const problemFieldName =
    problemSelect?.getAttribute('name') ??
    problemInput?.getAttribute('name') ??
    'submittedProblemIndex';

  const languages = Array.from(langSelect.options)
    .filter((o) => o.value)
    .map((o) => ({ value: o.value, label: o.textContent?.trim() || o.value }));

  const resolvedPageUrl =
    submitPageUrl ||
    (typeof window !== 'undefined'
      ? new URL(route.submitUrl, window.location.origin).toString()
      : `https://codeforces.com${route.submitUrl}`);

  return {
    action: form.getAttribute('action') || `?csrf_token=${hiddenFields['csrf_token'] ?? ''}`,
    submitPageUrl: resolvedPageUrl,
    method: (form.getAttribute('method') || 'POST').toUpperCase(),
    hiddenFields,
    csrfToken: hiddenFields['csrf_token'] ?? null,
    problemFieldName,
    langFieldName: langSelect.getAttribute('name') || 'programTypeId',
    codeFieldName: textarea.getAttribute('name') || 'source',
    fileFieldName: fileInput?.getAttribute('name') || null,
    languages: languages.length > 0 ? languages : FALLBACK_LANGUAGES,
  };
}

export function mapCfVerdictText(text: string): {
  verdict: SubmissionVerdict;
  pending: boolean;
} {
  const upper = text.toUpperCase();
  if (
    upper.includes('IN QUEUE') ||
    upper.includes('RUNNING') ||
    upper.includes('JUDGING') ||
    upper.includes('TESTING') ||
    upper.includes('COMPILING') ||
    upper.trim() === ''
  ) {
    return { verdict: 'PENDING', pending: true };
  }
  if (upper.includes('ACCEPTED') || upper === 'OK') return { verdict: 'ACCEPTED', pending: false };
  if (upper.includes('WRONG ANSWER')) return { verdict: 'WRONG_ANSWER', pending: false };
  if (upper.includes('TIME LIMIT')) return { verdict: 'TIME_LIMIT', pending: false };
  if (upper.includes('MEMORY LIMIT')) return { verdict: 'MEMORY_LIMIT', pending: false };
  if (upper.includes('COMPILATION ERROR') || upper.includes('COMPILE ERROR')) {
    return { verdict: 'COMPILE_ERROR', pending: false };
  }
  if (upper.includes('RUNTIME ERROR')) return { verdict: 'RUNTIME_ERROR', pending: false };
  if (upper.includes('PRESENTATION ERROR')) return { verdict: 'PRESENTATION_ERROR', pending: false };
  if (upper.includes('CHALLENGED') || upper.includes('HACKED')) return { verdict: 'CHALLENGED', pending: false };
  if (upper.includes('SKIPPED')) return { verdict: 'SKIPPED', pending: false };
  return { verdict: 'UNKNOWN', pending: false };
}

function extractSubmitFormError(doc: Document, html: string): string | null {
  const candidates = doc.querySelectorAll(
    '.error, span.error, div.error, [class*="for__"].error',
  );
  for (const el of Array.from(candidates)) {
    const text = el.textContent?.replace(/\s+/g, ' ').trim();
    if (text) return text;
  }
  const msgMatch = html.match(/Codeforces\.showMessage\(\s*["']([^"']+)["']/);
  if (msgMatch?.[1]) return msgMatch[1].trim();
  if (/you have submitted exactly the same code before/i.test(html)) {
    return 'You have submitted exactly the same code before.';
  }
  return null;
}

export { extractSubmitFormError };

export function parseLatestSubmissionFromStatusHtml(html: string): {
  submissionId?: string;
  verdict: SubmissionVerdict;
  verdictText: string;
  pending: boolean;
  timeText?: string;
  memoryText?: string;
} | null {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const row = doc.querySelector<HTMLTableRowElement>(
    'table.status-frame-datatable tr[data-submission-id]',
  );
  if (!row) return null;

  const submissionId = row.getAttribute('data-submission-id') ?? undefined;
  const verdictCell = row.querySelector('td.status-cell, td[submissionid]');
  const verdictText = verdictCell?.textContent?.replace(/\s+/g, ' ').trim() || 'In queue';
  const timeText = row.querySelector('td.time-consumed-cell')?.textContent?.trim();
  const memoryText = row.querySelector('td.memory-consumed-cell')?.textContent?.trim();

  const mapped = mapCfVerdictText(verdictText);
  return {
    submissionId,
    verdict: mapped.verdict,
    verdictText,
    pending: mapped.pending,
    timeText,
    memoryText,
  };
}

async function tryFetchSubmitUrl(
  url: string,
  route: ProblemRoute,
): Promise<{
  form: DiscoveredSubmitForm | null;
  sessionExpired: boolean;
  hasCaptcha: boolean;
}> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (res.status === 404 || res.url.includes('/enter')) {
    return { form: null, sessionExpired: true, hasCaptcha: false };
  }
  const html = await res.text();
  if (html.includes('name="handleOrEmail"') && html.includes('name="password"')) {
    return { form: null, sessionExpired: true, hasCaptcha: false };
  }
  if (detectCaptchaInHtml(html)) {
    return { form: null, sessionExpired: false, hasCaptcha: true };
  }
  const resolvedPageUrl = res.url || new URL(url, window.location.origin).toString();
  const form = parseSubmitFormHtml(html, route, resolvedPageUrl);
  return { form, sessionExpired: false, hasCaptcha: false };
}

export async function fetchSubmitForm(route: ProblemRoute): Promise<{
  form: DiscoveredSubmitForm | null;
  sessionExpired: boolean;
  hasCaptcha?: boolean;
}> {
  try {
    const primary = await tryFetchSubmitUrl(route.submitUrl, route);
    if (primary.form || primary.sessionExpired || primary.hasCaptcha) {
      return primary;
    }
    if (!route.isGym && route.submitUrl !== '/problemset/submit') {
      return await tryFetchSubmitUrl('/problemset/submit', route);
    }
    return primary;
  } catch {
    return { form: null, sessionExpired: false };
  }
}

export async function submitSolutionToCodeforces(
  route: ProblemRoute,
  selectedLangLabelOrValue: string,
  code: string,
): Promise<SubmitOutcome> {
  const fallbackUrl = route.submitUrl;
  const { form, sessionExpired, hasCaptcha } = await fetchSubmitForm(route);

  if (sessionExpired) {
    return {
      ok: false,
      sessionExpired: true,
      verdict: 'UNKNOWN',
      fallbackUrl,
      message: 'Codeforces session not active. Please log in on codeforces.com and retry.',
    };
  }
  if (hasCaptcha) {
    return {
      ok: false,
      verdict: 'UNKNOWN',
      fallbackUrl,
      message: 'Codeforces requires CAPTCHA / Cloudflare verification. Open native submit page below.',
    };
  }
  if (!form) {
    return {
      ok: false,
      verdict: 'UNKNOWN',
      fallbackUrl,
      message: 'Could not detect Codeforces submit form. Open native submit page below.',
    };
  }

  const body = new FormData();
  for (const [k, v] of Object.entries(form.hiddenFields)) {
    body.set(k, v);
  }

  if (!body.get('csrf_token')) {
    const pageCsrf =
      document.querySelector<HTMLMetaElement>('meta[name="X-Csrf-Token"]')?.content ??
      document.querySelector<HTMLInputElement>('input[name="csrf_token"]')?.value;
    if (pageCsrf) body.set('csrf_token', pageCsrf);
  }

  if (!body.get('ftaa')) {
    const domFtaa = document.querySelector<HTMLInputElement>('input[name="ftaa"]')?.value;
    if (domFtaa) {
      body.set('ftaa', domFtaa);
    } else {
      try {
        const ftaa = window.localStorage.getItem('ftaa');
        if (ftaa) body.set('ftaa', ftaa);
      } catch {
        // ignore storage errors
      }
    }
  }

  if (!body.get('bfaa')) {
    const domBfaa = document.querySelector<HTMLInputElement>('input[name="bfaa"]')?.value;
    if (domBfaa) {
      body.set('bfaa', domBfaa);
    } else {
      try {
        const bfaa = window.localStorage.getItem('bfaa');
        if (bfaa) body.set('bfaa', bfaa);
      } catch {
        // ignore storage errors
      }
    }
  }

  if (!body.get('_tta')) {
    const domTta = document.querySelector<HTMLInputElement>('input[name="_tta"]')?.value;
    if (domTta) {
      body.set('_tta', domTta);
    } else {
      const c39 = readCookieValue('39ce7');
      if (c39) body.set('_tta', computeCodeforcesTta(c39));
    }
  }

  const problemVal =
    form.problemFieldName === 'submittedProblemCode' ? route.problemId : route.index;
  body.set(form.problemFieldName, problemVal);

  const matchedLang = matchLanguageOption(form.languages, selectedLangLabelOrValue);
  body.set(form.langFieldName, matchedLang.value);
  body.set(form.codeFieldName, code);
  body.set('tabSize', '4');

  if (form.fileFieldName) {
    body.set(form.fileFieldName, new Blob([], { type: 'application/octet-stream' }), '');
  }

  try {
    // Resolve relative action (e.g. "?csrf_token=...") against the submit page URL, NOT origin "/"
    const actionUrl = new URL(form.action, form.submitPageUrl).toString();
    const res = await fetch(actionUrl, {
      method: form.method,
      body,
      credentials: 'same-origin',
    });

    if (res.url.includes('/enter')) {
      return {
        ok: false,
        sessionExpired: true,
        verdict: 'UNKNOWN',
        fallbackUrl,
        message: 'Session expired during submission. Please log in again.',
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        verdict: 'UNKNOWN',
        fallbackUrl,
        message: `Codeforces returned HTTP ${res.status}. Use native submit page below (code copied to clipboard).`,
      };
    }

    const resultHtml = await res.text();
    if (detectCaptchaInHtml(resultHtml)) {
      return {
        ok: false,
        verdict: 'UNKNOWN',
        fallbackUrl,
        message: 'Cloudflare / CAPTCHA check required on Codeforces. Open native submit page below (code copied to clipboard).',
      };
    }

    const doc = new DOMParser().parseFromString(resultHtml, 'text/html');
    const formError = extractSubmitFormError(doc, resultHtml);
    if (formError) {
      return {
        ok: false,
        verdict: 'UNKNOWN',
        fallbackUrl,
        message: formError,
      };
    }

    const latest = parseLatestSubmissionFromStatusHtml(resultHtml);
    const redirectedToStatus =
      res.url.includes('/status') || res.url.includes('/my') || Boolean(latest);

    if (!redirectedToStatus) {
      return {
        ok: false,
        verdict: 'UNKNOWN',
        fallbackUrl,
        message:
          'Codeforces did not accept the submission (code copied to clipboard). Open native submit page below to submit.',
      };
    }

    const resultUrl = res.url.includes('/status') || res.url.includes('/my') ? res.url : route.myStatusUrl;

    if (!latest) {
      return {
        ok: true,
        verdict: 'PENDING',
        verdictText: 'Submitted',
        resultUrl,
        fallbackUrl,
        message: 'Submitted to Codeforces! Check My Submissions for verdict.',
      };
    }

    return {
      ok: true,
      submissionId: latest.submissionId,
      verdict: latest.verdict,
      verdictText: latest.verdictText,
      resultUrl: latest.submissionId
        ? `${route.isGym ? `/gym/${route.contestId}` : `/contest/${route.contestId}`}/submission/${latest.submissionId}`
        : resultUrl,
      fallbackUrl,
      message: latest.pending
        ? `Submitted (#${latest.submissionId ?? '?'}) — ${latest.verdictText}`
        : `Verdict: ${latest.verdictText}`,
    };
  } catch (err) {
    return {
      ok: false,
      verdict: 'UNKNOWN',
      fallbackUrl,
      message: `Submission request failed: ${String(err)}`,
    };
  }
}

export async function pollSubmissionRow(
  route: ProblemRoute,
  submissionId: string,
): Promise<{
  verdict: SubmissionVerdict;
  verdictText: string;
  pending: boolean;
  timeText?: string;
  memoryText?: string;
} | null> {
  try {
    const res = await fetch(route.myStatusUrl, { credentials: 'same-origin', cache: 'no-store' });
    if (!res.ok) return null;
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const row = doc.querySelector<HTMLTableRowElement>(
      `table.status-frame-datatable tr[data-submission-id="${submissionId}"]`,
    );
    if (!row) return null;
    const verdictText =
      row.querySelector('td.status-cell, td[submissionid]')?.textContent?.replace(/\s+/g, ' ').trim() ||
      'In queue';
    const timeText = row.querySelector('td.time-consumed-cell')?.textContent?.trim();
    const memoryText = row.querySelector('td.memory-consumed-cell')?.textContent?.trim();
    const mapped = mapCfVerdictText(verdictText);
    return {
      verdict: mapped.verdict,
      verdictText,
      pending: mapped.pending,
      timeText,
      memoryText,
    };
  } catch {
    return null;
  }
}

export async function requestAutoLogin(
  reason: AutoLoginReason = 'page_load',
): Promise<AutoLoginResult> {
  if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
    return { ok: false, skipped: true, errorCode: 'disabled' };
  }
  try {
    const resp = (await chrome.runtime.sendMessage({
      type: 'AUTO_LOGIN',
      reason,
    })) as { ok?: boolean; data?: AutoLoginResult; error?: string } | undefined;
    if (resp?.ok && resp.data) {
      return resp.data;
    }
    return {
      ok: false,
      errorCode: 'unknown',
      error: resp?.error || 'Auto-login request failed.',
    };
  } catch (err) {
    return {
      ok: false,
      errorCode: 'unknown',
      error: `Auto-login communication error: ${String(err)}`,
    };
  }
}

export async function submitSolutionWithAutoLogin(
  route: ProblemRoute,
  selectedLanguage: string,
  code: string,
  options?: {
    submitFn?: typeof submitSolutionToCodeforces;
    autoLoginFn?: (reason: AutoLoginReason) => Promise<AutoLoginResult>;
    onStatus?: (message: string) => void;
  },
): Promise<SubmitOutcome> {
  const submitFn = options?.submitFn ?? submitSolutionToCodeforces;
  const autoLoginFn = options?.autoLoginFn ?? requestAutoLogin;

  const firstAttempt = await submitFn(route, selectedLanguage, code);
  if (firstAttempt.ok || !firstAttempt.sessionExpired) {
    return firstAttempt;
  }

  options?.onStatus?.('Codeforces session expired. Re-authenticating in background...');
  const loginRes = await autoLoginFn('submit_retry');

  if (loginRes.ok) {
    options?.onStatus?.('Session restored. Retrying submission...');
    const retried = await submitFn(route, selectedLanguage, code);
    if (!retried.ok && retried.sessionExpired) {
      return {
        ...retried,
        autoLoginRetried: true,
        message:
          'Auto-login succeeded, but Codeforces still reported an expired session. Please sign in manually on codeforces.com/enter and retry.',
      };
    }
    return {
      ...retried,
      autoLoginRetried: true,
    };
  }

  if (loginRes.skipped) {
    return firstAttempt;
  }

  return {
    ...firstAttempt,
    autoLoginError: loginRes.error,
    autoLoginErrorCode: loginRes.errorCode,
    message: `Session expired. Auto-login failed: ${loginRes.error ?? 'Unknown error.'}`,
  };
}
