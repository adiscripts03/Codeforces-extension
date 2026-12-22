export interface FeatureToggles {
  customThemes: boolean;
  splitScreenEditor: boolean;
  focusMode: boolean;
}

export type ThemeId =
  | 'sync'
  | 'dark'
  | 'light'
  | 'web-crawler'
  | 'sakura-night'
  | 'anime-cyber'
  | 'vintage-paper'
  | 'grid'
  | 'orchid-bloom'
  | 'pixel-art'
  | 'moonlit-game';

export interface EditorSettings {
  defaultLanguage: string;
  theme: ThemeId;
  panelOpacity: number;
  themeAnimations: boolean;
  fontFamily: string;
  fontSizePx: number;
  lineHeight: number;
  tabSize: 2 | 4;
  keyMap: 'default' | 'vim';
  lineNumbers: boolean;
  lineWrapping: boolean;
  bracketMatching: boolean;
  closeBrackets: boolean;
  autoIndent: boolean;
  autocompletion: boolean;
}

export interface ShortcutSettings {
  run: string;
  submit: string;
  saveDraft: string;
  formatIndent: string;
  search: string;
  toggleFullscreen: string;
  openSettings: string;
  confirmSubmitShortcut: boolean;
}

export interface WorkspaceLayoutSettings {
  splitRatio: number;
  showToolbar: boolean;
  showStatusBar: boolean;
}

export interface Preferences {
  schemaVersion: 1;
  features: FeatureToggles;
  editor: EditorSettings;
  shortcuts: ShortcutSettings;
  workspace: WorkspaceLayoutSettings;
}

export interface CodeDraftVersion {
  code: string;
  language: string;
  savedAt: number;
}

export interface CodeDraft {
  problemId: string;
  language: string;
  code: string;
  updatedAt: number;
  versions: CodeDraftVersion[];
}

export interface CodeTemplate {
  language: string;
  code: string;
  updatedAt: number;
}

export type SubmissionVerdict =
  | 'ACCEPTED'
  | 'WRONG_ANSWER'
  | 'TIME_LIMIT'
  | 'MEMORY_LIMIT'
  | 'RUNTIME_ERROR'
  | 'COMPILE_ERROR'
  | 'PRESENTATION_ERROR'
  | 'CHALLENGED'
  | 'SKIPPED'
  | 'PENDING'
  | 'UNKNOWN';

export interface AuthState {
  isAuthenticated: boolean;
  username: string | null;
  profileUrl?: string | null;
  ratingClass?: string | null;
  checkedAt: number;
}

export interface RunCodeRequest {
  language: string;
  code: string;
  stdin: string;
}

export interface RunCodeResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  compilerError: string;
  exitCode: string;
  elapsedMs: number;
  error?: string;
}

export type AutoLoginErrorCode =
  | 'disabled'
  | 'no_credentials'
  | 'decrypt_failed'
  | 'invalid_credentials'
  | 'captcha_required'
  | 'csrf_missing'
  | 'rate_limited'
  | 'network_error'
  | 'retry_limit_reached'
  | 'unsafe_target'
  | 'unknown';

export type AutoLoginReason = 'page_load' | 'submit_retry' | 'manual_test';

export interface AutoLoginConfig {
  enabled: boolean;
  updatedAt: number;
}

export interface EncryptedCredentialsRecord {
  version: 1;
  iv: string;
  ciphertext: string;
  updatedAt: number;
}

export interface CodeforcesCredentials {
  handleOrEmail: string;
  password: string;
}

export interface AutoLoginRuntimeState {
  consecutiveFailures: number;
  lastAttemptAt: number;
  lastSuccessAt: number | null;
  haltedReason: AutoLoginErrorCode | null;
  lastError: string | null;
  lastErrorCode: AutoLoginErrorCode | null;
}

export interface AutoLoginResult {
  ok: boolean;
  skipped?: boolean;
  halted?: boolean;
  alreadyAuthenticated?: boolean;
  username?: string | null;
  profileUrl?: string | null;
  error?: string;
  errorCode?: AutoLoginErrorCode;
}

export interface AutoLoginStatusSnapshot {
  enabled: boolean;
  hasCredentials: boolean;
  runtime: AutoLoginRuntimeState;
}

export type RuntimeMessage =
  | { type: 'GET_PREFERENCES' }
  | { type: 'SET_PREFERENCES'; payload: Preferences }
  | { type: 'SET_AUTH_STATE'; payload: AuthState }
  | { type: 'GET_AUTH_STATE' }
  | { type: 'RUN_CODE'; payload: RunCodeRequest }
  | { type: 'OPEN_OPTIONS' }
  | { type: 'AUTO_LOGIN'; reason?: AutoLoginReason }
  | { type: 'GET_AUTO_LOGIN_STATUS' }
  | { type: 'AUTH_SESSION_OBSERVED'; payload: AuthState }
  | { type: 'RESET_AUTO_LOGIN_STATE' };
