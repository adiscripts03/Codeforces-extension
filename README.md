# Codeforces Enhanced

A local-first Chrome & Edge (Manifest V3) extension for [codeforces.com](https://codeforces.com/) that adds a **split-screen CodeMirror 6 code editor**, **Theme Studio**, and **encrypted Auto-Login** directly on problem pages—while keeping the rest of Codeforces completely native and untouched.

---

## Preview

![Codeforces Enhanced Split-Screen Workspace](docs/screenshots/workspace-preview.jpg)

---

## Features

### 1. Split-Screen Code Editor (Right-Side IDE)
Automatically mounts on Codeforces problem pages (`/problemset/problem/...`, `/contest/.../problem/...`, `/gym/.../problem/...`, `/group/.../contest/.../problem/...`, and `/edu/.../contest/.../problem/...`), placing the problem statement on the left (with MathJax math & diagrams preserved) and a full-height **CodeMirror 6** editor on the right.

- **Resizable & Focus Mode:** Drag the vertical divider between the problem statement and editor to adjust the split width (`25%`–`75%`), or click the Maximize button (`Ctrl/Cmd + Shift + M`) for full-screen coding.
- **Compiler & Language Sync:** Automatically discovers active `programTypeId` compilers from Codeforces (GNU G++20/17/23, Python 3, PyPy 3, Java 21, Rust, Node.js, and more) with syntax highlighting.
- **IDE Controls:** Font-size selector (`13px`–`24px`, customizable up to `28px`), tab size (`2` or `4` spaces), line numbers, soft line wrapping, bracket matching, auto-indentation, Undo/Redo, Indent, Search/Replace (`Ctrl/Cmd + F`), and Reset to Template.
- **Built-in Stopwatch Timer:** Click the timer badge (`00:00`) in the toolbar to start/pause, and double-click to reset.
- **Templates with `$0` Cursor Placement:** Built-in competitive programming templates for C++20/17/23, Python 3, PyPy 3, Java 21, Rust, and Node.js. Customize per-language templates in **Editor Settings → Default Code Template** using `$0` to set the initial cursor position (applied to new drafts).
- **Local Drafts & Rolling Snapshots:** Automatically saves your code per problem (`1950A`, `1418N`, etc.) in browser IndexedDB (`cf_enhanced_db`), and keeps up to **5 rolling manual snapshots** (`Ctrl/Cmd + S`) that can be restored from the **Drafts** tab.

### 2. Fast Inline Run & Direct Submit
Run sample tests and submit directly from the editor toolbar without leaving the problem page:

- **Run (`Ctrl/Cmd + Enter`):**
  - Automatically extracts all sample Input/Output test cases from the problem statement (supporting both `.test-example-line` and plain `<pre>` blocks).
  - Supports adding custom test cases (`+`), editing inputs/expected outputs, and removing cases inside the resizable bottom **Run** drawer.
  - Executes all test cases **in parallel** — using **Godbolt** (`godbolt.org`, with build caching & actual execution time in `ms`) for C++ with automatic fallback to **Wandbox** (`wandbox.org`), and Wandbox for Python/PyPy/Java/Rust/Node.js.
  - Displays clear status badges (`Accepted`, `Wrong Answer`, `Compile Error`, `Runtime Error`) and runtime (`ms`).
- **Submit (`Ctrl/Cmd + Shift + Enter`):**
  - Submits directly to Codeforces (`/contest/{id}/submit`, `/gym/{id}/submit`, or `/problemset/submit`) with `csrf_token`, `ftaa`, `bfaa`, and `_tta` handling.
  - Automatically retries via background Auto-Login if your Codeforces session expired.
  - Live-polls your submission status in the **Verdict** tab (`In queue` → `Running` → `Accepted` / `Wrong answer` / etc.) with direct links to the submission details and `My Submissions`.
  - Copies your code to the clipboard and surfaces exact Codeforces errors (such as duplicate submission notices or CAPTCHA/Cloudflare prompts) if a submission is rejected.

### 3. Theme Studio (Workspace-Scoped)
Styles **only** the split-screen problem workspace (`cf-enh-workspace`) so the Codeforces header, navigation, home page, contests, standings, problemset, and blogs remain 100% native.

- **11 Built-in Themes:**
  - *Classic:* **One Dark**, **GitHub Light**, **Sync with System** (follows OS dark/light mode).
  - *Theme Studio Worlds:* **Web Crawler** (animated crimson spiders & corner webs), **Anime: Sakura Shrine** (torii gate, moon, Mt. Fuji & drifting petals), **Anime: Cyber Rain** (neon skyline & animated rain), **Vintage Paper** (archival parchment & botanical corners), **Grid Drafting Table**, **Orchid Bloom**, **Pixel Art**, and **Moonlit Realm**.
- **Glass & Custom Wallpapers:** Adjust **Panel Glass Opacity** (`35%`–`100%`), toggle world animations, or upload your own custom background wallpaper image (resized locally).
- **Legible Math & Diagrams:** Automatically keeps MathJax/TeX variables, constraints (`1 ≤ t ≤ 10⁴`), and black-line PNG diagrams readable across all dark themes.

### 4. Encrypted Auto-Login (Opt-In)
Disabled by default. When enabled, automatically restores your Codeforces session in the background on page load or when a submission hits an expired session.

- **Local Web Crypto Encryption:** Credentials (handle/email and password) are encrypted using **AES-256-GCM** with a non-extractable `CryptoKey` stored in IndexedDB (`cf_enhanced_keystore`), and ciphertext + IV stored only in `chrome.storage.local` (never synced to Chrome Sync and never sent anywhere other than `https://codeforces.com/enter`).
- **Safety Guards:** Includes a 30-second cooldown, consecutive failure cap (`3` retries), and immediate halt on invalid credentials, rate limits, or CAPTCHA/Cloudflare Turnstile challenges (never attempts to bypass CAPTCHAs).
- **Quick Management:** Toggle Auto-Login, add/update/clear credentials, or trigger a manual login test directly from the extension **Popup** or **Settings** page.

### 5. Independent Toggles & Local Backup
- Enable or disable **Split-Screen Code Editor**, **Custom Themes**, or **Focus / Full-Screen Mode** anytime from the Popup or Settings page—disabling a feature immediately restores the native Codeforces layout.
- Export or import your preferences, local drafts, and custom templates as a JSON backup from **Settings & Backup** (`options.html`).

---

## Installation

### Option 1: Download from GitHub Releases (Recommended)

No build tools required.

1. Go to the [**Releases**](../../releases) page and download the latest `codeforces-enhanced-vX.Y.Z.zip` file under **Assets**.
2. Extract (unzip) the downloaded archive into a folder.
3. Open `chrome://extensions` in Chrome (or `edge://extensions` in Edge).
4. Enable **Developer mode** (toggle in the top-right corner).
5. Click **Load unpacked** and select the extracted folder (the one containing `manifest.json`).
6. Open any Codeforces problem (for example [https://codeforces.com/problemset/problem/4/A](https://codeforces.com/problemset/problem/4/A)) and start coding!

### Option 2: Build from Source

Requires [Node.js](https://nodejs.org/) (v18+) and `npm`.

```bash
git clone https://github.com/adiscripts03/Codeforces-extension.git
cd Codeforces-extension
npm install
npm run build
```

1. Open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode**.
2. Click **Load unpacked** and select the generated **`dist/`** folder.

---

## Default Keyboard Shortcuts

| Action | Default Shortcut |
| :--- | :--- |
| Run Sample / Custom Tests | `Ctrl/Cmd + Enter` |
| Submit to Codeforces (with confirmation) | `Ctrl/Cmd + Shift + Enter` |
| Save Draft Snapshot | `Ctrl/Cmd + S` |
| Indent Selection | `Ctrl/Cmd + Shift + F` |
| Search in Editor | `Ctrl/Cmd + F` |
| Toggle Full-Screen Editor | `Ctrl/Cmd + Shift + M` |
| Open Editor Settings | `Ctrl/Cmd + ,` |

All shortcuts can be customized in **Editor Settings → Shortcuts**.

---

## Privacy & Permissions

- **Minimal Permissions:** Requests only `storage` permission and host access to `https://codeforces.com/*`, `https://godbolt.org/*`, and `https://wandbox.org/*` (the latter two are used only when you click **Run**).
- **100% Local Data:** Drafts, templates, preferences, and encrypted Auto-Login credentials remain on your device—no external servers, telemetry, or tracking.
