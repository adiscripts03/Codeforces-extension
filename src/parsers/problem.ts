export interface ProblemRoute {
  problemId: string;
  contestId: number;
  index: string;
  isGym: boolean;
  submitUrl: string;
  statusUrl: string;
  myStatusUrl: string;
  contestProblemsUrl: string;
}

export interface ProblemMetadata {
  title: string;
  timeLimit: string;
  memoryLimit: string;
  rating: number | null;
  tags: string[];
}

export function parseProblemRoute(pathname: string): ProblemRoute | null {
  const clean = pathname.replace(/\/+$/, '');

  // /problemset/problem/1950/A
  let m = clean.match(/^\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)$/i);
  if (m) {
    const contestId = Number(m[1]);
    const index = m[2].toUpperCase();
    return {
      problemId: `${contestId}${index}`,
      contestId,
      index,
      isGym: false,
      submitUrl: `/contest/${contestId}/submit`,
      statusUrl: `/contest/${contestId}/status`,
      myStatusUrl: `/contest/${contestId}/my`,
      contestProblemsUrl: `/contest/${contestId}`,
    };
  }

  // /contest/1950/problem/A
  m = clean.match(/^\/contest\/(\d+)\/problem\/([A-Za-z0-9]+)$/i);
  if (m) {
    const contestId = Number(m[1]);
    const index = m[2].toUpperCase();
    return {
      problemId: `${contestId}${index}`,
      contestId,
      index,
      isGym: false,
      submitUrl: `/contest/${contestId}/submit`,
      statusUrl: `/contest/${contestId}/status`,
      myStatusUrl: `/contest/${contestId}/my`,
      contestProblemsUrl: `/contest/${contestId}`,
    };
  }

  // /group/{groupId}/contest/{contestId}/problem/{index}
  m = clean.match(/^\/group\/([^/]+)\/contest\/(\d+)\/problem\/([A-Za-z0-9]+)$/i);
  if (m) {
    const groupId = m[1];
    const contestId = Number(m[2]);
    const index = m[3].toUpperCase();
    return {
      problemId: `${groupId}-${contestId}${index}`,
      contestId,
      index,
      isGym: false,
      submitUrl: `/group/${groupId}/contest/${contestId}/submit`,
      statusUrl: `/group/${groupId}/contest/${contestId}/status`,
      myStatusUrl: `/group/${groupId}/contest/${contestId}/my`,
      contestProblemsUrl: `/group/${groupId}/contest/${contestId}`,
    };
  }

  // /edu/.../contest/{contestId}/problem/{index}
  m = clean.match(/^\/edu\/.+\/contest\/(\d+)\/problem\/([A-Za-z0-9]+)$/i);
  if (m) {
    const contestId = Number(m[1]);
    const index = m[2].toUpperCase();
    const base = clean.replace(/\/problem\/[^/]+$/i, '');
    return {
      problemId: `edu-${contestId}${index}`,
      contestId,
      index,
      isGym: false,
      submitUrl: `${base}/submit`,
      statusUrl: `${base}/status`,
      myStatusUrl: `${base}/my`,
      contestProblemsUrl: base,
    };
  }

  // /gym/102951/problem/A or /problemset/gymProblem/102951/A
  m =
    clean.match(/^\/gym\/(\d+)\/problem\/([A-Za-z0-9]+)$/i) ??
    clean.match(/^\/problemset\/gymProblem\/(\d+)\/([A-Za-z0-9]+)$/i);
  if (m) {
    const contestId = Number(m[1]);
    const index = m[2].toUpperCase();
    return {
      problemId: `${contestId}${index}`,
      contestId,
      index,
      isGym: true,
      submitUrl: `/gym/${contestId}/submit`,
      statusUrl: `/gym/${contestId}/status`,
      myStatusUrl: `/gym/${contestId}/my`,
      contestProblemsUrl: `/gym/${contestId}`,
    };
  }

  return null;
}

export function parseProblemMetadata(doc: Document): ProblemMetadata {
  const stmt = doc.querySelector('.problem-statement');
  const title = stmt?.querySelector('.header .title')?.textContent?.trim() ?? '';
  const timeLimit =
    stmt
      ?.querySelector('.header .time-limit')
      ?.textContent?.replace(/^time limit per test/i, '')
      .trim() ?? '';
  const memoryLimit =
    stmt
      ?.querySelector('.header .memory-limit')
      ?.textContent?.replace(/^memory limit per test/i, '')
      .trim() ?? '';

  const tags: string[] = [];
  let rating: number | null = null;
  for (const el of Array.from(doc.querySelectorAll('#sidebar .tag-box'))) {
    const text = el.textContent?.trim() ?? '';
    if (!text) continue;
    const rMatch = text.match(/^\*(\d+)$/);
    if (rMatch) {
      rating = Number(rMatch[1]);
    } else {
      tags.push(text);
    }
  }

  return { title, timeLimit, memoryLimit, rating, tags };
}
