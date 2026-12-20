# Codeforces Enhanced

A focused, local-first Chrome & Edge (Manifest V3) extension for [codeforces.com](https://codeforces.com/) with:

1. **Right-Side Split-Screen Code Editor:** Opens on Codeforces problem pages (`/problemset/problem/...`, `/contest/.../problem/...`, `/gym/.../problem/...`, `/group/.../contest/.../problem/...`) with the problem statement on the left and a full-height CodeMirror 6 editor on the right, direct Codeforces submission + live verdict polling, local draft autosave + snapshots, `$0` cursor templates, stopwatch timer, and Full-Screen focus mode (`Ctrl/Cmd + Shift + M`).
2. **Theme Studio:** One Dark, GitHub Light, Web Crawler, Anime: Sakura Shrine, Anime: Cyber Rain, Vintage Paper, Grid Drafting Table, Orchid Bloom, Pixel Art, Moonlit Realm, System Sync, custom wallpapers, and glass opacity — scoped cleanly to the problem workspace so the rest of Codeforces stays completely native. The added palettes adapt the corresponding LeetCode themes to Codeforces; image-driven Anime Studio scenes remain available through the existing wallpaper and scene options.
3. **Encrypted Auto-Login:** Opt-in local credential storage using Web Crypto AES-256-GCM (non-extractable key in IndexedDB, ciphertext in `chrome.storage.local`) that restores expired sessions in the background.

## Build & Load in Chrome

```bash
npm install
npm run build
```

1. Open `chrome://extensions` in Chrome (or `edge://extensions` in Edge).
2. Enable **Developer mode** (top-right).
3. Click **Load unpacked** and select the **`dist/`** folder inside this project.
