export interface ResolvedTemplate {
  code: string;
  cursorOffset: number;
}

export const BUILTIN_DEFAULT_TEMPLATES: Record<string, string> = {
  'C++20': `#include <bits/stdc++.h>
using namespace std;

void solve() {
    $0
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t = 1;
    // cin >> t;
    while (t--) {
        solve();
    }
    return 0;
}
`,
  'C++17': `#include <bits/stdc++.h>
using namespace std;

void solve() {
    $0
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t = 1;
    // cin >> t;
    while (t--) {
        solve();
    }
    return 0;
}
`,
  'C++23': `#include <bits/stdc++.h>
using namespace std;

void solve() {
    $0
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t = 1;
    // cin >> t;
    while (t--) {
        solve();
    }
    return 0;
}
`,
  'Python 3': `import sys
input = sys.stdin.readline

def solve():
    $0

if __name__ == "__main__":
    solve()
`,
  'PyPy 3': `import sys
input = sys.stdin.readline

def solve():
    $0

if __name__ == "__main__":
    solve()
`,
  'Java 21': `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        $0
    }
}
`,
  Rust: `use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    $0
}
`,
  'Node.js': `'use strict';
const fs = require('fs');
const input = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
let idx = 0;

function solve() {
    $0
}

solve();
`,
};

export function findBuiltinTemplate(language: string): string {
  if (BUILTIN_DEFAULT_TEMPLATES[language]) return BUILTIN_DEFAULT_TEMPLATES[language];
  const lower = language.toLowerCase();
  if (lower.includes('c++23') || lower.includes('g++23')) return BUILTIN_DEFAULT_TEMPLATES['C++23'];
  if (lower.includes('c++20') || lower.includes('g++20')) return BUILTIN_DEFAULT_TEMPLATES['C++20'];
  if (lower.includes('c++') || lower.includes('g++')) return BUILTIN_DEFAULT_TEMPLATES['C++17'];
  if (lower.includes('pypy')) return BUILTIN_DEFAULT_TEMPLATES['PyPy 3'];
  if (lower.includes('python')) return BUILTIN_DEFAULT_TEMPLATES['Python 3'];
  if (lower.includes('java')) return BUILTIN_DEFAULT_TEMPLATES['Java 21'];
  if (lower.includes('rust')) return BUILTIN_DEFAULT_TEMPLATES['Rust'];
  if (lower.includes('node') || lower.includes('js')) return BUILTIN_DEFAULT_TEMPLATES['Node.js'];
  return BUILTIN_DEFAULT_TEMPLATES['C++20'];
}

export function resolveTemplateCursor(template: string): ResolvedTemplate {
  const idx = template.indexOf('$0');
  if (idx === -1) {
    return { code: template, cursorOffset: template.length };
  }
  const code = template.slice(0, idx) + template.slice(idx + 2);
  return { code, cursorOffset: idx };
}
