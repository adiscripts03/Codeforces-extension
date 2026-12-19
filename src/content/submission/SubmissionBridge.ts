import type { ProblemRoute } from '../../parsers/problem';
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
  { value: 'C++20', label: 'GNU G++20 13.2 (64 bit)' },
  { value: 'C++23', label: 'GNU G++23 14.2 (64 bit)' },
  { value: 'C++17', label: 'GNU G++17 7.3.0' },
  { value: 'Python 3', label: 'Python 3.8.10' },
  { value: 'PyPy 3', label: 'PyPy 3-64 (7.3.15)' },
  { value: 'Java 21', label: 'Java 21 64bit' },
  { value: 'Rust', label: 'Rust 1.75.0 (2021)' },
  { value: 'Node.js', label: 'Node.js 15.8.0' },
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

export function parseSubmitFormHtml(html: string, route: ProblemRoute): DiscoveredSubmitForm | null {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const form =
    doc.querySelector<HTMLFormElement>('form.submit-form') ??
    doc.querySelector<HTMLFormElement>('form[action*="submit"]') ??
    doc.querySelector<HTMLFormElement>('form[method="post"]');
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

  return {
    action: form.getAttribute('action') || `${route.submitUrl}?csrf_token=${hiddenFields['csrf_token'] ?? ''}`,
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

export async function fetchSubmitForm(route: ProblemRoute): Promise<{
  form: DiscoveredSubmitForm | null;
  sessionExpired: boolean;
}> {
  try {
    const res = await fetch(route.submitUrl, {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (res.status === 404 || res.url.includes('/enter')) {
      return { form: null, sessionExpired: true };
    }
    const html = await res.text();
    if (html.includes('name="handleOrEmail"') && html.includes('name="password"')) {
      return { form: null, sessionExpired: true };
    }
    const form = parseSubmitFormHtml(html, route);
    return { form, sessionExpired: false };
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
  const { form, sessionExpired } = await fetchSubmitForm(route);

  if (sessionExpired) {
    return {
      ok: false,
      sessionExpired: true,
      verdict: 'UNKNOWN',
      fallbackUrl,
      message: 'Codeforces session not active. Please log in on codeforces.com and retry.',
    };
  }
  if (!form) {
    return {
      ok: false,
      verdict: 'UNKNOWN',
      fallbackUrl,
      message: 'Could not detect Codeforces submit form (or Cloudflare check active). Open native submit page below.',
    };
  }

  const body = new FormData();
  for (const [k, v] of Object.entries(form.hiddenFields)) {
    body.set(k, v);
  }

  if (!body.get('ftaa')) {
    try {
      const ftaa = window.localStorage.getItem('ftaa');
      if (ftaa) body.set('ftaa', ftaa);
    } catch {
      // ignore storage errors
    }
  }
  if (!body.get('bfaa')) {
    try {
      const bfaa = window.localStorage.getItem('bfaa');
      if (bfaa) body.set('bfaa', bfaa);
    } catch {
      // ignore storage errors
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
    const actionUrl = new URL(form.action, window.location.origin).toString();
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
    const doc = new DOMParser().parseFromString(resultHtml, 'text/html');
    const formError = doc.querySelector('.error.for__source, .error.for__programTypeId, .error.for__submittedProblemIndex, span.error');
    if (formError && formError.textContent?.trim()) {
      return {
        ok: false,
        verdict: 'UNKNOWN',
        fallbackUrl,
        message: formError.textContent.trim(),
      };
    }

    const latest = parseLatestSubmissionFromStatusHtml(resultHtml);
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
