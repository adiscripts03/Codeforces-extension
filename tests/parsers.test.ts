import { describe, expect, it } from 'vitest';
import { parseAuthState } from '../src/parsers/auth';
import { parseProblemMetadata, parseProblemRoute } from '../src/parsers/problem';
import { extractAllSampleTests } from '../src/content/workspace/SampleCopy';

describe('parseProblemRoute', () => {
  it('parses problemset, contest, group, edu, and gym URLs', () => {
    expect(parseProblemRoute('/problemset/problem/1950/A')).toEqual({
      problemId: '1950A',
      contestId: 1950,
      index: 'A',
      isGym: false,
      submitUrl: '/contest/1950/submit',
      statusUrl: '/contest/1950/status',
      myStatusUrl: '/contest/1950/my',
      contestProblemsUrl: '/contest/1950',
    });

    expect(parseProblemRoute('/contest/1950/problem/b1')?.problemId).toBe('1950B1');
    expect(parseProblemRoute('/group/mygroup/contest/500/problem/C')?.submitUrl).toBe(
      '/group/mygroup/contest/500/submit',
    );
    expect(parseProblemRoute('/gym/102951/problem/A')).toMatchObject({
      problemId: '102951A',
      isGym: true,
      submitUrl: '/gym/102951/submit',
    });
    expect(parseProblemRoute('/problemset')).toBeNull();
  });
});

describe('parseAuthState', () => {
  it('detects authenticated user from header', () => {
    const doc = new DOMParser().parseFromString(
      `<div id="header">
        <div class="lang-chooser">
          <a href="/profile/tourist" class="rated-user user-legendary">tourist</a> |
          <a href="/logout">Logout</a>
        </div>
      </div>`,
      'text/html',
    );
    const auth = parseAuthState(doc);
    expect(auth.isAuthenticated).toBe(true);
    expect(auth.username).toBe('tourist');
    expect(auth.profileUrl).toBe('/profile/tourist');
  });

  it('detects logged out state', () => {
    const doc = new DOMParser().parseFromString(
      `<div id="header"><div class="lang-chooser"><a href="/enter">Enter</a> | <a href="/register">Register</a></div></div>`,
      'text/html',
    );
    const auth = parseAuthState(doc);
    expect(auth.isAuthenticated).toBe(false);
    expect(auth.username).toBeNull();
  });
});

describe('parseProblemMetadata', () => {
  it('extracts rating and tags from sidebar', () => {
    const doc = new DOMParser().parseFromString(
      `<div class="problem-statement"><div class="header"><div class="title">A. Test</div><div class="time-limit">time limit per test 1 second</div><div class="memory-limit">memory limit per test 256 megabytes</div></div></div>
      <div id="sidebar"><span class="tag-box">dp</span><span class="tag-box">*1400</span></div>`,
      'text/html',
    );
    const meta = parseProblemMetadata(doc);
    expect(meta.rating).toBe(1400);
    expect(meta.tags).toEqual(['dp']);
  });
});

describe('extractAllSampleTests', () => {
  it('extracts both test-example-line and plain pre samples', () => {
    const doc = new DOMParser().parseFromString(
      `<div class="problem-statement">
        <div class="header"><div class="title">A. Watermelon</div></div>
        <div class="sample-tests">
          <div class="sample-test">
            <div class="input"><div class="title">Input</div><pre><div class="test-example-line">8</div><div class="test-example-line">1 2</div></pre></div>
            <div class="output"><div class="title">Output</div><pre>YES</pre></div>
          </div>
        </div>
      </div>`,
      'text/html',
    );
    const tests = extractAllSampleTests(doc);
    expect(tests).toEqual([{ input: '8\n1 2', output: 'YES' }]);
  });
});
