import type { CSSProperties } from 'react';
import type { ThemeId } from './types';

export type ThemeCategory = 'default' | 'world';
export type ConcreteThemeId = Exclude<ThemeId, 'sync'>;

export type ThemeSceneType =
  | 'none'
  | 'web-crawler'
  | 'anime-sakura'
  | 'anime-cyber'
  | 'vintage-paper';

export interface ThemeColors {
  bgPage: string;
  bgSurface: string;
  bgMuted: string;
  bgHover: string;
  border: string;
  borderSubtle: string;
  textPrimary: string;
  textHeading: string;
  textMuted: string;
  accent: string;
  accentText: string;
  linkHover: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  codeText: string;
}

export interface SyntaxPalette {
  bg: string;
  gutterBg: string;
  gutterText: string;
  selection: string;
  cursor: string;
  activeLine: string;
  keyword: string;
  string: string;
  number: string;
  comment: string;
  function: string;
  type: string;
  operator: string;
  variable: string;
}

export interface ThemeDefinition {
  id: ConcreteThemeId;
  name: string;
  category: ThemeCategory;
  isDark: boolean;
  description: string;
  scene: ThemeSceneType;
  rgbPage: string;
  rgbSurface: string;
  glowBorder?: string;
  displayFont?: string;
  pageBgCss?: string;
  colors: ThemeColors;
  syntax: SyntaxPalette;
}

export const THEME_PRESETS: ThemeDefinition[] = [
  {
    id: 'dark',
    name: 'One Dark',
    category: 'default',
    isDark: true,
    description: 'Default Codeforces Enhanced dark IDE palette',
    scene: 'none',
    rgbPage: '15, 17, 23',
    rgbSurface: '22, 25, 34',
    colors: {
      bgPage: '#0f1117',
      bgSurface: '#161922',
      bgMuted: '#21262d',
      bgHover: '#1c212b',
      border: '#262b36',
      borderSubtle: '#30363d',
      textPrimary: '#e6edf3',
      textHeading: '#f0f6fc',
      textMuted: '#8b949e',
      accent: '#238636',
      accentText: '#ffffff',
      linkHover: '#58a6ff',
      success: '#3fb950',
      successBg: 'rgba(35, 134, 54, 0.2)',
      warning: '#d29922',
      warningBg: 'rgba(210, 153, 34, 0.14)',
      danger: '#f85149',
      dangerBg: 'rgba(207, 34, 46, 0.15)',
      codeText: '#79c0ff',
    },
    syntax: {
      bg: '#282c34',
      gutterBg: '#282c34',
      gutterText: '#636d83',
      selection: '#3e4451',
      cursor: '#528bff',
      activeLine: '#2c313c',
      keyword: '#c678dd',
      string: '#98c379',
      number: '#d19a66',
      comment: '#5c6370',
      function: '#61afef',
      type: '#e5c07b',
      operator: '#56b6c2',
      variable: '#e06c75',
    },
  },
  {
    id: 'light',
    name: 'GitHub Light',
    category: 'default',
    isDark: false,
    description: 'Clean high-contrast daylight workspace',
    scene: 'none',
    rgbPage: '247, 248, 250',
    rgbSurface: '255, 255, 255',
    colors: {
      bgPage: '#f7f8fa',
      bgSurface: '#ffffff',
      bgMuted: '#f0f2f5',
      bgHover: '#eaeef2',
      border: '#d0d7de',
      borderSubtle: '#d8dee4',
      textPrimary: '#1f2328',
      textHeading: '#111827',
      textMuted: '#57606a',
      accent: '#1a7f37',
      accentText: '#ffffff',
      linkHover: '#0969da',
      success: '#1a7f37',
      successBg: 'rgba(26, 127, 55, 0.14)',
      warning: '#9a6700',
      warningBg: 'rgba(210, 153, 34, 0.16)',
      danger: '#cf222e',
      dangerBg: 'rgba(207, 34, 46, 0.12)',
      codeText: '#0550ae',
    },
    syntax: {
      bg: '#ffffff',
      gutterBg: '#f6f8fa',
      gutterText: '#8c959f',
      selection: '#ddf4ff',
      cursor: '#0969da',
      activeLine: '#f6f8fa',
      keyword: '#cf222e',
      string: '#0a3069',
      number: '#0550ae',
      comment: '#6e7781',
      function: '#8250df',
      type: '#953800',
      operator: '#0550ae',
      variable: '#1f2328',
    },
  },
  {
    id: 'web-crawler',
    name: 'Web Crawler',
    category: 'world',
    isDark: true,
    description: 'Corner spiderwebs, hanging crimson spiders & obsidian glass',
    scene: 'web-crawler',
    rgbPage: '10, 10, 13',
    rgbSurface: '23, 23, 28',
    glowBorder: 'rgba(224, 34, 63, 0.36)',
    pageBgCss: 'radial-gradient(circle at 6% 0%, rgba(224, 34, 63, 0.10), transparent 48%), #0a0a0d',
    colors: {
      bgPage: '#0a0a0d',
      bgSurface: '#17171c',
      bgMuted: '#202027',
      bgHover: '#26262e',
      border: '#26262e',
      borderSubtle: '#38384a',
      textPrimary: '#f2f2f5',
      textHeading: '#ffffff',
      textMuted: '#86868f',
      accent: '#e0223f',
      accentText: '#ffffff',
      linkHover: '#3da9ff',
      success: '#35e07a',
      successBg: 'rgba(53, 224, 122, 0.16)',
      warning: '#ffcc4d',
      warningBg: 'rgba(255, 204, 77, 0.16)',
      danger: '#ff4d6a',
      dangerBg: 'rgba(255, 77, 106, 0.18)',
      codeText: '#fb7185',
    },
    syntax: {
      bg: '#17171c',
      gutterBg: '#101013',
      gutterText: '#86868f',
      selection: 'rgba(224, 34, 63, 0.26)',
      cursor: '#e0223f',
      activeLine: 'rgba(255, 255, 255, 0.04)',
      keyword: '#ff4d6a',
      string: '#a7f3d0',
      number: '#ffcc4d',
      comment: '#86868f',
      function: '#3da9ff',
      type: '#c084fc',
      operator: '#94a3b8',
      variable: '#f2f2f5',
    },
  },
  {
    id: 'sakura-night',
    name: 'Anime: Sakura Shrine',
    category: 'world',
    isDark: true,
    description: 'Moonlit torii gate, Mt. Fuji & drifting cherry blossom petals',
    scene: 'anime-sakura',
    rgbPage: '18, 16, 31',
    rgbSurface: '33, 29, 60',
    glowBorder: 'rgba(255, 126, 182, 0.34)',
    displayFont: 'Georgia, "Times New Roman", serif',
    pageBgCss:
      'radial-gradient(circle at 10% 0%, rgba(255, 126, 182, 0.17), transparent 42%), radial-gradient(circle at 90% 4%, rgba(110, 231, 240, 0.13), transparent 42%), #12101f',
    colors: {
      bgPage: '#12101f',
      bgSurface: '#211d3c',
      bgMuted: '#1a1730',
      bgHover: '#2d2752',
      border: '#332c5a',
      borderSubtle: '#4a3f80',
      textPrimary: '#ece9ff',
      textHeading: '#ffffff',
      textMuted: '#908ab8',
      accent: '#ff7eb6',
      accentText: '#12101f',
      linkHover: '#6ee7f0',
      success: '#7ee8a5',
      successBg: 'rgba(126, 232, 165, 0.16)',
      warning: '#ffd479',
      warningBg: 'rgba(255, 212, 121, 0.16)',
      danger: '#ff6b8b',
      dangerBg: 'rgba(255, 107, 139, 0.18)',
      codeText: '#6ee7f0',
    },
    syntax: {
      bg: '#211d3c',
      gutterBg: '#1a1730',
      gutterText: '#908ab8',
      selection: 'rgba(255, 126, 182, 0.26)',
      cursor: '#ff7eb6',
      activeLine: 'rgba(255, 255, 255, 0.04)',
      keyword: '#ff7eb6',
      string: '#7ee8a5',
      number: '#ffd479',
      comment: '#908ab8',
      function: '#6ee7f0',
      type: '#c084fc',
      operator: '#b8b2dd',
      variable: '#ece9ff',
    },
  },
  {
    id: 'anime-cyber',
    name: 'Anime: Cyber Rain',
    category: 'world',
    isDark: true,
    description: 'Neon Tokyo skyline with animated rain streaks & glass blur',
    scene: 'anime-cyber',
    rgbPage: '10, 14, 24',
    rgbSurface: '15, 20, 34',
    glowBorder: 'rgba(34, 211, 238, 0.34)',
    pageBgCss:
      'radial-gradient(circle at 20% 80%, rgba(236, 72, 153, 0.12), transparent 45%), radial-gradient(circle at 80% 20%, rgba(34, 211, 238, 0.12), transparent 45%), #0a0e18',
    colors: {
      bgPage: '#0a0e18',
      bgSurface: '#0f1422',
      bgMuted: '#192238',
      bgHover: '#212d4a',
      border: '#23304d',
      borderSubtle: '#32456e',
      textPrimary: '#e2f1ff',
      textHeading: '#ffffff',
      textMuted: '#88a1c4',
      accent: '#06b6d4',
      accentText: '#04131a',
      linkHover: '#22d3ee',
      success: '#34d399',
      successBg: 'rgba(52, 211, 153, 0.16)',
      warning: '#fbbf24',
      warningBg: 'rgba(251, 191, 36, 0.16)',
      danger: '#f43f5e',
      dangerBg: 'rgba(244, 63, 94, 0.18)',
      codeText: '#67e8f9',
    },
    syntax: {
      bg: '#0f1422',
      gutterBg: '#0c101c',
      gutterText: '#4e6387',
      selection: 'rgba(34, 211, 238, 0.22)',
      cursor: '#22d3ee',
      activeLine: 'rgba(255, 255, 255, 0.04)',
      keyword: '#ec4899',
      string: '#34d399',
      number: '#fbbf24',
      comment: '#5e749c',
      function: '#22d3ee',
      type: '#a78bfa',
      operator: '#67e8f9',
      variable: '#e2f1ff',
    },
  },
  {
    id: 'vintage-paper',
    name: 'Vintage Paper',
    category: 'world',
    isDark: false,
    description: 'Archival parchment paper with botanical ink corner flourishes',
    scene: 'vintage-paper',
    rgbPage: '194, 165, 110',
    rgbSurface: '203, 173, 118',
    glowBorder: 'rgba(109, 25, 14, 0.28)',
    displayFont: 'Georgia, "Palatino Linotype", "Book Antiqua", serif',
    pageBgCss:
      'radial-gradient(circle at 80% 10%, rgba(180, 83, 9, 0.08), transparent 45%), radial-gradient(circle at 20% 85%, rgba(120, 53, 15, 0.07), transparent 50%), #f0e4c8',
    colors: {
      bgPage: '#c2a56e',
      bgSurface: '#cbad76',
      bgMuted: '#b99a62',
      bgHover: '#ac8d55',
      border: '#8a7145',
      borderSubtle: '#6d5832',
      textPrimary: '#1c1610',
      textHeading: '#1c1610',
      textMuted: '#3b3120',
      accent: '#6d190e',
      accentText: '#e0c68f',
      linkHover: '#083170',
      success: '#204113',
      successBg: 'rgba(32, 65, 19, 0.14)',
      warning: '#523307',
      warningBg: 'rgba(82, 51, 7, 0.15)',
      danger: '#6d190e',
      dangerBg: 'rgba(109, 25, 14, 0.12)',
      codeText: '#083170',
    },
    syntax: {
      bg: '#cbad76',
      gutterBg: '#b99a62',
      gutterText: '#3b3120',
      selection: 'rgba(252, 240, 203, 0.62)',
      cursor: '#6d190e',
      activeLine: 'rgba(58, 38, 12, 0.08)',
      keyword: '#6d190e',
      string: '#204113',
      number: '#083170',
      comment: '#6b5838',
      function: '#083170',
      type: '#523307',
      operator: '#6d190e',
      variable: '#1c1610',
    },
  },
  {
    id: 'grid',
    name: 'Grid Drafting Table',
    category: 'world',
    isDark: true,
    description: 'Technical navy, mint accents, and precise cool-blue lines',
    scene: 'none',
    rgbPage: '11, 16, 23',
    rgbSurface: '20, 28, 40',
    pageBgCss:
      'linear-gradient(rgba(130,175,215,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(130,175,215,.08) 1px, transparent 1px), #0b1017',
    colors: {
      bgPage: '#0b1017',
      bgSurface: '#141c28',
      bgMuted: '#1e2937',
      bgHover: '#111823',
      border: '#25303f',
      borderSubtle: '#3a4a5f',
      textPrimary: '#d7e0ec',
      textHeading: '#f4f7fb',
      textMuted: '#7d8ea4',
      accent: '#35e0a1',
      accentText: '#0b1017',
      linkHover: '#58a6ff',
      success: '#35e0a1',
      successBg: 'rgba(53, 224, 161, 0.16)',
      warning: '#e3b341',
      warningBg: 'rgba(227, 179, 65, 0.16)',
      danger: '#ff7b72',
      dangerBg: 'rgba(255, 123, 114, 0.16)',
      codeText: '#58a6ff',
    },
    syntax: {
      bg: '#141c28',
      gutterBg: '#111823',
      gutterText: '#7d8ea4',
      selection: 'rgba(53, 224, 161, 0.22)',
      cursor: '#35e0a1',
      activeLine: 'rgba(130, 175, 215, 0.06)',
      keyword: '#ff7b72',
      string: '#a7f3d0',
      number: '#e3b341',
      comment: '#7d8ea4',
      function: '#58a6ff',
      type: '#a78bfa',
      operator: '#35e0a1',
      variable: '#d7e0ec',
    },
  },
  {
    id: 'orchid-bloom',
    name: 'Orchid Bloom',
    category: 'world',
    isDark: true,
    description: 'Velvet plum with orchid, mint, and rose-gold accents',
    scene: 'none',
    rgbPage: '20, 13, 26',
    rgbSurface: '34, 23, 48',
    glowBorder: 'rgba(227, 168, 143, 0.28)',
    displayFont: '"Palatino Linotype", "Book Antiqua", Georgia, serif',
    pageBgCss:
      'radial-gradient(ellipse at 14% 0%, rgba(227,168,143,.10), transparent 55%), radial-gradient(ellipse at 88% 4%, rgba(216,155,255,.08), transparent 52%), #140d1a',
    colors: {
      bgPage: '#140d1a',
      bgSurface: '#221730',
      bgMuted: '#33243f',
      bgHover: '#281c35',
      border: '#3f2d50',
      borderSubtle: '#5b4272',
      textPrimary: '#f4ecf7',
      textHeading: '#fff8ff',
      textMuted: '#9b86a9',
      accent: '#e3a88f',
      accentText: '#1a1124',
      linkHover: '#d89bff',
      success: '#7fe3c0',
      successBg: 'rgba(127, 227, 192, 0.16)',
      warning: '#f0c27b',
      warningBg: 'rgba(240, 194, 123, 0.16)',
      danger: '#ff9ab0',
      dangerBg: 'rgba(255, 154, 176, 0.16)',
      codeText: '#e9c2ff',
    },
    syntax: {
      bg: '#221730',
      gutterBg: '#1e1428',
      gutterText: '#9b86a9',
      selection: 'rgba(216, 155, 255, 0.26)',
      cursor: '#e3a88f',
      activeLine: 'rgba(255, 255, 255, 0.04)',
      keyword: '#d89bff',
      string: '#7fe3c0',
      number: '#f0c27b',
      comment: '#9b86a9',
      function: '#d89bff',
      type: '#e9c2ff',
      operator: '#e3a88f',
      variable: '#f4ecf7',
    },
  },
  {
    id: 'pixel-art',
    name: 'Pixel Art',
    category: 'world',
    isDark: true,
    description: '8-bit navy, coin-yellow highlights, and 1UP green',
    scene: 'none',
    rgbPage: '20, 22, 36',
    rgbSurface: '38, 43, 68',
    glowBorder: 'rgba(255, 205, 117, 0.3)',
    displayFont: '"Trebuchet MS", "Segoe UI", sans-serif',
    pageBgCss:
      'radial-gradient(circle at 50% 100%, rgba(41,54,111,.55), transparent 58%), #141624',
    colors: {
      bgPage: '#141624',
      bgSurface: '#262b44',
      bgMuted: '#333c57',
      bgHover: '#1f2338',
      border: '#333c57',
      borderSubtle: '#566c86',
      textPrimary: '#f4f4f4',
      textHeading: '#ffffff',
      textMuted: '#94a7ba',
      accent: '#ffcd75',
      accentText: '#1a1c2c',
      linkHover: '#73eff7',
      success: '#a7f070',
      successBg: 'rgba(167, 240, 112, 0.16)',
      warning: '#ffcd75',
      warningBg: 'rgba(255, 205, 117, 0.16)',
      danger: '#ff6f86',
      dangerBg: 'rgba(255, 111, 134, 0.16)',
      codeText: '#73eff7',
    },
    syntax: {
      bg: '#1f2338',
      gutterBg: '#1a1c2c',
      gutterText: '#94a7ba',
      selection: 'rgba(255, 205, 117, 0.28)',
      cursor: '#ffcd75',
      activeLine: 'rgba(244, 244, 244, 0.04)',
      keyword: '#ff6f86',
      string: '#a7f070',
      number: '#ffcd75',
      comment: '#94a7ba',
      function: '#73eff7',
      type: '#c4b5fd',
      operator: '#73eff7',
      variable: '#f4f4f4',
    },
  },
  {
    id: 'moonlit-game',
    name: 'Moonlit Realm',
    category: 'world',
    isDark: true,
    description: 'Crystal-blue fantasy palette with silver text and a calm glow',
    scene: 'none',
    rgbPage: '16, 26, 44',
    rgbSurface: '28, 44, 71',
    glowBorder: 'rgba(125, 211, 252, 0.35)',
    displayFont: 'Georgia, "Palatino Linotype", serif',
    pageBgCss:
      'radial-gradient(ellipse at 50% 0%, rgba(56,189,248,.15), transparent 55%), linear-gradient(180deg, #1d3f72, #101a2c 80%)',
    colors: {
      bgPage: '#101a2c',
      bgSurface: '#1c2c47',
      bgMuted: '#173349',
      bgHover: '#243d5d',
      border: 'rgba(125, 211, 252, 0.35)',
      borderSubtle: 'rgba(125, 211, 252, 0.5)',
      textPrimary: '#e6edf3',
      textHeading: '#f8fafc',
      textMuted: '#94a3b8',
      accent: '#7dd3fc',
      accentText: '#0b1220',
      linkHover: '#a6f4ff',
      success: '#00fa9a',
      successBg: 'rgba(0, 250, 154, 0.16)',
      warning: '#e0b45a',
      warningBg: 'rgba(224, 180, 90, 0.16)',
      danger: '#ee204d',
      dangerBg: 'rgba(238, 32, 77, 0.16)',
      codeText: '#a6f4ff',
    },
    syntax: {
      bg: '#101a2c',
      gutterBg: '#0b1220',
      gutterText: '#94a3b8',
      selection: 'rgba(125, 211, 252, 0.25)',
      cursor: '#7dd3fc',
      activeLine: 'rgba(210, 230, 255, 0.05)',
      keyword: '#c4b5fd',
      string: '#86efac',
      number: '#e0b45a',
      comment: '#94a3b8',
      function: '#7dd3fc',
      type: '#a6f4ff',
      operator: '#38bdf8',
      variable: '#e6edf3',
    },
  },
];

const THEME_MAP = new Map<ConcreteThemeId, ThemeDefinition>(
  THEME_PRESETS.map((t) => [t.id, t]),
);

export const ALL_THEME_IDS: ThemeId[] = ['sync', ...THEME_PRESETS.map((t) => t.id)];

export function isValidThemeId(val: unknown): val is ThemeId {
  return typeof val === 'string' && ALL_THEME_IDS.includes(val as ThemeId);
}

export function getCfDarkState(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveTheme(themeId: ThemeId, isDarkPreferred: boolean): ThemeDefinition {
  if (themeId === 'sync') {
    return THEME_MAP.get(isDarkPreferred ? 'dark' : 'light')!;
  }
  return THEME_MAP.get(themeId) ?? THEME_MAP.get('dark')!;
}

export function hasVisualBackdrop(theme: ThemeDefinition, customWallpaper?: string | null): boolean {
  return theme.scene !== 'none' || Boolean(customWallpaper);
}

export function getThemeCssVarEntries(
  theme: ThemeDefinition,
  panelOpacity = 0.64,
  hasBackdrop = false,
): Array<[string, string]> {
  const c = theme.colors;
  const surfaceGlass = hasBackdrop
    ? `rgba(${theme.rgbSurface}, ${panelOpacity})`
    : c.bgSurface;
  const pageGlass = hasBackdrop
    ? `rgba(${theme.rgbPage}, ${Math.min(1, panelOpacity + 0.06)})`
    : c.bgPage;

  return [
    ['--cf-bg-page', c.bgPage],
    ['--cf-bg-surface', c.bgSurface],
    ['--cf-bg-page-glass', pageGlass],
    ['--cf-bg-surface-glass', surfaceGlass],
    ['--cf-bg-muted', c.bgMuted],
    ['--cf-bg-hover', c.bgHover],
    ['--cf-border', c.border],
    ['--cf-border-subtle', c.borderSubtle],
    ['--cf-glow-border', theme.glowBorder ?? c.borderSubtle],
    ['--cf-display-font', theme.displayFont ?? 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'],
    ['--cf-text-primary', c.textPrimary],
    ['--cf-text-heading', c.textHeading],
    ['--cf-text-muted', c.textMuted],
    ['--cf-accent', c.accent],
    ['--cf-accent-text', c.accentText],
    ['--cf-link-hover', c.linkHover],
    ['--cf-success', c.success],
    ['--cf-success-bg', c.successBg],
    ['--cf-warning', c.warning],
    ['--cf-warning-bg', c.warningBg],
    ['--cf-danger', c.danger],
    ['--cf-danger-bg', c.dangerBg],
    ['--cf-code-text', c.codeText],
  ];
}

export function getThemeInlineStyle(
  theme: ThemeDefinition,
  panelOpacity = 0.86,
  customWallpaper?: string | null,
): CSSProperties {
  const vars: Record<string, string> = {};
  const backdrop = hasVisualBackdrop(theme, customWallpaper);
  for (const [key, value] of getThemeCssVarEntries(theme, panelOpacity, backdrop)) {
    vars[key] = value;
  }
  vars.colorScheme = theme.isDark ? 'dark' : 'light';
  return vars as CSSProperties;
}

export function buildCssVarsDeclaration(
  theme: ThemeDefinition,
  panelOpacity = 0.86,
  customWallpaper?: string | null,
): string {
  const backdrop = hasVisualBackdrop(theme, customWallpaper);
  const decls = getThemeCssVarEntries(theme, panelOpacity, backdrop)
    .map(([k, v]) => `${k}: ${v};`)
    .join('\n  ');
  return `${decls}\n  color-scheme: ${theme.isDark ? 'dark' : 'light'};`;
}

export function applyDocumentThemeVars(
  theme: ThemeDefinition,
  panelOpacity = 0.86,
  customWallpaper?: string | null,
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const backdrop = hasVisualBackdrop(theme, customWallpaper);
  for (const [k, v] of getThemeCssVarEntries(theme, panelOpacity, backdrop)) {
    root.style.setProperty(k, v);
  }
  root.style.colorScheme = theme.isDark ? 'dark' : 'light';
  if (theme.pageBgCss) {
    document.body.style.background = theme.pageBgCss;
    document.body.style.backgroundSize = '';
  } else {
    document.body.style.background = '';
    document.body.style.backgroundColor = theme.colors.bgPage;
  }
}
