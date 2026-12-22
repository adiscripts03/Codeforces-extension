import type { Preferences } from './types';
import { isValidThemeId } from './themes';

export const PREFERENCES_STORAGE_KEY = 'cf_preferences_v1';

export const DEFAULT_PREFERENCES: Preferences = {
  schemaVersion: 1,
  features: {
    customThemes: true,
    splitScreenEditor: true,
    focusMode: true,
  },
  editor: {
    defaultLanguage: 'C++20',
    theme: 'dark',
    panelOpacity: 0.64,
    themeAnimations: true,
    fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSizePx: 16,
    lineHeight: 1.55,
    tabSize: 4,
    keyMap: 'default',
    lineNumbers: true,
    lineWrapping: false,
    bracketMatching: true,
    closeBrackets: true,
    autoIndent: true,
    autocompletion: true,
  },
  shortcuts: {
    run: 'Mod-Enter',
    submit: 'Mod-Shift-Enter',
    saveDraft: 'Mod-s',
    formatIndent: 'Mod-Shift-f',
    search: 'Mod-f',
    toggleFullscreen: 'Mod-Shift-m',
    openSettings: 'Mod-,',
    confirmSubmitShortcut: true,
  },
  workspace: {
    splitRatio: 0.48,
    showToolbar: true,
    showStatusBar: true,
  },
};

function clamp(val: number, min: number, max: number, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val)
    ? Math.min(max, Math.max(min, val))
    : fallback;
}

export function sanitizePreferences(raw: unknown): Preferences {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_PREFERENCES);
  }
  const obj = raw as Partial<Preferences>;
  const features = { ...DEFAULT_PREFERENCES.features, ...(obj.features ?? {}) };
  const rawEditor = (obj.editor ?? {}) as Partial<Preferences['editor']>;
  const rawShortcuts = (obj.shortcuts ?? {}) as Partial<Preferences['shortcuts']>;
  const rawWorkspace = (obj.workspace ?? {}) as Partial<Preferences['workspace']>;

  return {
    schemaVersion: 1,
    features,
    editor: {
      defaultLanguage:
        typeof rawEditor.defaultLanguage === 'string' && rawEditor.defaultLanguage.trim()
          ? rawEditor.defaultLanguage
          : DEFAULT_PREFERENCES.editor.defaultLanguage,
      theme: isValidThemeId(rawEditor.theme) ? rawEditor.theme : DEFAULT_PREFERENCES.editor.theme,
      panelOpacity: clamp(rawEditor.panelOpacity ?? 0.64, 0.35, 1.0, 0.64),
      themeAnimations: rawEditor.themeAnimations ?? DEFAULT_PREFERENCES.editor.themeAnimations,
      fontFamily:
        typeof rawEditor.fontFamily === 'string' && rawEditor.fontFamily.trim()
          ? rawEditor.fontFamily
          : DEFAULT_PREFERENCES.editor.fontFamily,
      fontSizePx: clamp(rawEditor.fontSizePx ?? 16, 12, 28, 16),
      lineHeight: clamp(rawEditor.lineHeight ?? 1.55, 1.2, 2.0, 1.55),
      tabSize: rawEditor.tabSize === 2 || rawEditor.tabSize === 4 ? rawEditor.tabSize : 4,
      keyMap: rawEditor.keyMap === 'vim' ? 'vim' : 'default',
      lineNumbers: rawEditor.lineNumbers ?? DEFAULT_PREFERENCES.editor.lineNumbers,
      lineWrapping: rawEditor.lineWrapping ?? DEFAULT_PREFERENCES.editor.lineWrapping,
      bracketMatching: rawEditor.bracketMatching ?? DEFAULT_PREFERENCES.editor.bracketMatching,
      closeBrackets: rawEditor.closeBrackets ?? DEFAULT_PREFERENCES.editor.closeBrackets,
      autoIndent: rawEditor.autoIndent ?? DEFAULT_PREFERENCES.editor.autoIndent,
      autocompletion: rawEditor.autocompletion ?? DEFAULT_PREFERENCES.editor.autocompletion,
    },
    shortcuts: {
      ...DEFAULT_PREFERENCES.shortcuts,
      ...rawShortcuts,
    },
    workspace: {
      splitRatio: clamp(rawWorkspace.splitRatio ?? 0.48, 0.25, 0.75, 0.48),
      showToolbar: rawWorkspace.showToolbar ?? DEFAULT_PREFERENCES.workspace.showToolbar,
      showStatusBar: rawWorkspace.showStatusBar ?? DEFAULT_PREFERENCES.workspace.showStatusBar,
    },
  };
}

export async function loadPreferences(): Promise<Preferences> {
  if (typeof chrome === 'undefined' || !chrome.storage?.sync) {
    return structuredClone(DEFAULT_PREFERENCES);
  }
  const result = await chrome.storage.sync.get(PREFERENCES_STORAGE_KEY);
  return sanitizePreferences(result[PREFERENCES_STORAGE_KEY]);
}

export async function savePreferences(prefs: Preferences): Promise<Preferences> {
  const clean = sanitizePreferences(prefs);
  if (typeof chrome !== 'undefined' && chrome.storage?.sync) {
    await chrome.storage.sync.set({ [PREFERENCES_STORAGE_KEY]: clean });
  }
  if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
    try {
      const tabs = await chrome.tabs.query({});
      for (const tab of tabs) {
        if (typeof tab.id === 'number') {
          chrome.tabs
            .sendMessage(tab.id, { type: 'CF_PREFS_UPDATED', payload: clean })
            .catch(() => {});
        }
      }
    } catch {
      // ignore tab broadcast errors
    }
  }
  return clean;
}
