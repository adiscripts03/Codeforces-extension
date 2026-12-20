import { PREFERENCES_STORAGE_KEY, sanitizePreferences } from '../../shared/preferences';
import { CUSTOM_WALLPAPER_KEY, loadCustomWallpaper } from '../../shared/storage';
import { buildSceneBackdropHtml } from '../../shared/themeScenes';
import {
  buildCssVarsDeclaration,
  getCfDarkState,
  hasVisualBackdrop,
  resolveTheme,
  type ThemeDefinition,
} from '../../shared/themes';
import type { EditorSettings } from '../../shared/types';

const THEME_STYLE_ID = 'cf-enh-leetcode-css';
const BG_LAYER_ID = 'cf-enh-bg-layer';

function buildWorkspaceThemeCss(
  theme: ThemeDefinition,
  panelOpacity: number,
  customWallpaper: string | null,
): string {
  const c = theme.colors;
  const backdrop = hasVisualBackdrop(theme, customWallpaper);
  const surfaceBg = backdrop ? `rgba(${theme.rgbSurface}, ${panelOpacity})` : c.bgSurface;
  const glass = backdrop ? 'backdrop-filter: blur(12px) saturate(130%) !important;' : '';
  const glowBorder = theme.glowBorder ?? c.border;
  const headingShadow =
    backdrop && theme.isDark ? 'text-shadow: 0 1px 8px rgba(0, 0, 0, 0.72) !important;' : '';
  const displayFont = theme.displayFont ? `font-family: ${theme.displayFont} !important;` : '';

  // Strictly scoped to the split workspace container so the rest of Codeforces UI stays 100% native
  return `
  .cf-enh-workspace {
    ${buildCssVarsDeclaration(theme, panelOpacity, customWallpaper)}
    border: ${backdrop ? 'none' : `1px solid ${c.border}`} !important;
    border-radius: ${backdrop ? '0' : '10px'} !important;
    padding: ${backdrop ? '8px' : '0'} !important;
    background: transparent !important;
    position: relative;
    z-index: 1;
  }
  .cf-enh-left-pane {
    background: ${surfaceBg} !important;
    ${glass}
    color: ${c.textPrimary} !important;
    ${backdrop ? `border: 1px solid ${glowBorder} !important; border-radius: 12px !important; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28) !important;` : ''}
  }
  .cf-enh-splitter {
    background: ${backdrop ? 'transparent' : c.border} !important;
    border-radius: 9999px !important;
  }
  .cf-enh-splitter:hover {
    background: ${backdrop ? glowBorder : c.accent} !important;
  }
  .cf-enh-left-pane .problem-statement {
    line-height: 1.65 !important;
  }
  .cf-enh-left-pane .problem-statement,
  .cf-enh-left-pane .problem-statement p,
  .cf-enh-left-pane .problem-statement li,
  .cf-enh-left-pane .problem-statement div,
  .cf-enh-left-pane .problem-statement span,
  .cf-enh-left-pane .problem-statement i,
  .cf-enh-left-pane .problem-statement b,
  .cf-enh-left-pane .problem-statement strong,
  .cf-enh-left-pane .problem-statement em,
  .cf-enh-left-pane .problem-statement sub,
  .cf-enh-left-pane .problem-statement sup,
  .cf-enh-left-pane .problem-statement td,
  .cf-enh-left-pane .problem-statement th,
  .cf-enh-left-pane .problem-statement .tex-span,
  .cf-enh-left-pane .problem-statement .tex-formula,
  .cf-enh-left-pane .problem-statement .MathJax,
  .cf-enh-left-pane .problem-statement .MathJax *,
  .cf-enh-left-pane .problem-statement .MathJax_CHTML,
  .cf-enh-left-pane .problem-statement .MathJax_CHTML *,
  .cf-enh-left-pane .problem-statement .mjx-chtml,
  .cf-enh-left-pane .problem-statement .mjx-chtml *,
  .cf-enh-left-pane .problem-statement mjx-container,
  .cf-enh-left-pane .problem-statement mjx-container * {
    color: ${c.textPrimary} !important;
    ${headingShadow}
  }
  .cf-enh-left-pane .problem-statement mjx-container svg,
  .cf-enh-left-pane .problem-statement .MathJax_SVG svg {
    color: ${c.textPrimary} !important;
  }
  .cf-enh-left-pane .problem-statement mjx-container svg path,
  .cf-enh-left-pane .problem-statement mjx-container svg use,
  .cf-enh-left-pane .problem-statement mjx-container svg text,
  .cf-enh-left-pane .problem-statement .MathJax_SVG svg path,
  .cf-enh-left-pane .problem-statement .MathJax_SVG svg use,
  .cf-enh-left-pane .problem-statement .MathJax_SVG svg text {
    fill: currentColor !important;
  }
  ${
    theme.isDark
      ? `.cf-enh-left-pane .problem-statement img {
    background: #ffffff !important;
    border-radius: 6px !important;
    padding: 4px !important;
  }`
      : ''
  }
  .cf-enh-left-pane .problem-statement .header .title {
    color: ${c.textHeading} !important;
    ${displayFont}
    ${headingShadow}
  }
  .cf-enh-left-pane .problem-statement .header .time-limit,
  .cf-enh-left-pane .problem-statement .header .memory-limit,
  .cf-enh-left-pane .problem-statement .header .input-file,
  .cf-enh-left-pane .problem-statement .header .output-file {
    color: ${c.textPrimary} !important;
  }
  .cf-enh-left-pane .problem-statement .header .property-title {
    color: ${c.textMuted} !important;
  }
  .cf-enh-left-pane .problem-statement .section-title {
    color: ${c.textHeading} !important;
    ${displayFont}
    ${headingShadow}
  }
  .cf-enh-left-pane .problem-statement a {
    color: ${c.linkHover} !important;
  }
  .cf-enh-left-pane .problem-statement .tex-font-style-tt,
  .cf-enh-left-pane .problem-statement code {
    background: ${c.bgMuted} !important;
    color: ${c.codeText} !important;
    padding: 1px 5px !important;
    border-radius: 4px !important;
  }
  .cf-enh-left-pane .problem-statement .sample-test {
    border: 1px solid ${c.border} !important;
    border-radius: 8px !important;
    overflow: hidden !important;
  }
  .cf-enh-left-pane .problem-statement .sample-test .title {
    background: ${c.bgMuted} !important;
    color: ${c.textHeading} !important;
    border-bottom: 1px solid ${c.border} !important;
  }
  .cf-enh-left-pane .problem-statement .sample-test pre {
    background: ${backdrop ? `rgba(${theme.rgbPage}, ${Math.min(1, panelOpacity + 0.05)})` : c.bgPage} !important;
    color: ${c.textPrimary} !important;
  }
  .cf-enh-left-pane .problem-statement .sample-test .test-example-line-even {
    background: transparent !important;
  }
  .cf-enh-left-pane .problem-statement .sample-test .test-example-line-odd {
    background: rgba(128, 128, 128, 0.08) !important;
  }
  .cf-enh-left-pane .problem-statement .sample-test .input-output-copier {
    background: ${c.bgSurface} !important;
    color: ${c.textPrimary} !important;
    border-color: ${c.borderSubtle} !important;
  }
  .cf-enh-left-pane .second-level-menu {
    background: transparent !important;
    border-color: ${c.border} !important;
  }
  .cf-enh-left-pane .second-level-menu-list li a {
    color: ${c.textMuted} !important;
  }
  .cf-enh-left-pane .second-level-menu-list li.current a {
    color: ${c.success} !important;
  }
`;
}

export function injectLeetCodeTheme(initialEditor: EditorSettings): () => void {
  let activeThemeId = initialEditor.theme;
  let panelOpacity = initialEditor.panelOpacity;
  let animations = initialEditor.themeAnimations;
  let customWallpaper: string | null = null;

  const apply = () => {
    let style = document.getElementById(THEME_STYLE_ID) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = THEME_STYLE_ID;
      document.head.appendChild(style);
    }
    const theme = resolveTheme(activeThemeId, getCfDarkState());
    style.textContent = buildWorkspaceThemeCss(theme, panelOpacity, customWallpaper);

    let bgLayer = document.getElementById(BG_LAYER_ID);
    const sceneHtml = buildSceneBackdropHtml(theme.scene, animations, customWallpaper);
    if (sceneHtml) {
      if (!bgLayer) {
        bgLayer = document.createElement('div');
        bgLayer.id = BG_LAYER_ID;
        bgLayer.style.cssText =
          'position:fixed;inset:0;pointer-events:none;z-index:0;overflow:hidden;';
        document.body.prepend(bgLayer);
      }
      bgLayer.innerHTML = sceneHtml;
    } else if (bgLayer) {
      bgLayer.remove();
    }
  };

  apply();
  loadCustomWallpaper().then((wp) => {
    if (wp !== customWallpaper) {
      customWallpaper = wp;
      apply();
    }
  });

  const mq =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;
  mq?.addEventListener?.('change', apply);

  const onStorageChange = (
    changes: Record<string, chrome.storage.StorageChange>,
    area: string,
  ) => {
    if (area === 'sync' && changes[PREFERENCES_STORAGE_KEY]) {
      const next = sanitizePreferences(changes[PREFERENCES_STORAGE_KEY].newValue);
      activeThemeId = next.editor.theme;
      panelOpacity = next.editor.panelOpacity;
      animations = next.editor.themeAnimations;
      apply();
    }
    if (area === 'local' && changes[CUSTOM_WALLPAPER_KEY]) {
      const val = changes[CUSTOM_WALLPAPER_KEY].newValue;
      customWallpaper = typeof val === 'string' && val.length > 0 ? val : null;
      apply();
    }
  };
  chrome.storage?.onChanged?.addListener(onStorageChange);

  const onRuntimeMessage = (
    message: { type?: string; payload?: unknown },
    sender: chrome.runtime.MessageSender,
  ) => {
    if (sender.id !== chrome.runtime.id) return;
    if (message?.type === 'CF_PREFS_UPDATED' && message.payload) {
      const next = sanitizePreferences(message.payload);
      activeThemeId = next.editor.theme;
      panelOpacity = next.editor.panelOpacity;
      animations = next.editor.themeAnimations;
      apply();
    }
  };
  chrome.runtime?.onMessage?.addListener(onRuntimeMessage);

  return () => {
    mq?.removeEventListener?.('change', apply);
    chrome.storage?.onChanged?.removeListener(onStorageChange);
    chrome.runtime?.onMessage?.removeListener(onRuntimeMessage);
    document.getElementById(THEME_STYLE_ID)?.remove();
    document.getElementById(BG_LAYER_ID)?.remove();
  };
}
