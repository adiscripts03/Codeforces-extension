import { describe, expect, it } from 'vitest';
import { parseProblemRoute } from '../src/parsers/problem';
import {
  computeCodeforcesTta,
  extractSubmitFormError,
  mapCfVerdictText,
  matchLanguageOption,
  parseLatestSubmissionFromStatusHtml,
  parseSubmitFormHtml,
  submitSolutionWithAutoLogin,
} from '../src/content/submission/SubmissionBridge';

describe('Codeforces SubmissionBridge', () => {
  it('parses Codeforces submit form, resolves query action against submitPageUrl, and matches languages', () => {
    const route = parseProblemRoute('/contest/1950/problem/A')!;
    const html = `
      <form class="submit-form" method="post" action="?csrf_token=xyz" enctype="multipart/form-data">
        <input type="hidden" name="csrf_token" value="xyz" />
        <input type="hidden" name="action" value="submitSolutionFormSubmitted" />
        <select name="submittedProblemIndex"><option value="A">A</option></select>
        <select name="programTypeId">
          <option value="54">GNU G++17 7.3.0</option>
          <option value="89">GNU G++20 13.2 (64 bit)</option>
          <option value="31">Python 3.8.10</option>
        </select>
        <textarea name="source"></textarea>
        <input type="file" name="sourceFile" />
      </form>
    `;
    const form = parseSubmitFormHtml(html, route, 'https://codeforces.com/contest/1950/submit');
    expect(form).not.toBeNull();
    expect(form?.csrfToken).toBe('xyz');
    expect(new URL(form!.action, form!.submitPageUrl).toString()).toBe(
      'https://codeforces.com/contest/1950/submit?csrf_token=xyz',
    );
    expect(form?.languages.length).toBe(3);
    expect(matchLanguageOption(form!.languages, 'C++20').value).toBe('89');
    expect(matchLanguageOption(form!.languages, 'Python 3').value).toBe('31');
    expect(computeCodeforcesTta('samplecookie')).toMatch(/^\d+$/);
  });

  it('parses status row verdicts', () => {
    expect(mapCfVerdictText('Accepted')).toEqual({ verdict: 'ACCEPTED', pending: false });
    expect(mapCfVerdictText('Wrong answer on test 4')).toEqual({ verdict: 'WRONG_ANSWER', pending: false });
    expect(mapCfVerdictText('Running on test 2')).toEqual({ verdict: 'PENDING', pending: true });

    const html = `
      <table class="status-frame-datatable">
        <tr data-submission-id="250000123">
          <td>250000123</td>
          <td class="status-cell">Accepted</td>
          <td class="time-consumed-cell">31 ms</td>
          <td class="memory-consumed-cell">100 KB</td>
        </tr>
      </table>
    `;
    const parsed = parseLatestSubmissionFromStatusHtml(html);
    expect(parsed).toMatchObject({
      submissionId: '250000123',
      verdict: 'ACCEPTED',
      pending: false,
      timeText: '31 ms',
    });
  });

  it('retries submission after auto-login when session expired', async () => {
    const route = parseProblemRoute('/contest/1950/problem/A')!;
    let attempts = 0;
    const outcome = await submitSolutionWithAutoLogin(route, 'C++20', 'int main(){}', {
      submitFn: async () => {
        attempts++;
        if (attempts === 1) {
          return {
            ok: false,
            sessionExpired: true,
            verdict: 'UNKNOWN',
            fallbackUrl: route.submitUrl,
            message: 'Session expired',
          };
        }
        return {
          ok: true,
          submissionId: '999',
          verdict: 'ACCEPTED',
          fallbackUrl: route.submitUrl,
          message: 'Verdict: Accepted',
        };
      },
      autoLoginFn: async () => ({ ok: true, username: 'aditya' }),
    });

    expect(attempts).toBe(2);
    expect(outcome.ok).toBe(true);
    expect(outcome.autoLoginRetried).toBe(true);
  });

  it('extracts duplicate-submission error even when an earlier .error element is empty', () => {
    const html = `
      <form class="submit-form">
        <span class="error for__submittedProblemIndex"></span>
        <span class="error for__source">You have submitted exactly the same code before</span>
      </form>
    `;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(extractSubmitFormError(doc, html)).toBe(
      'You have submitted exactly the same code before',
    );
  });
});
