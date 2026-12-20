import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Indent,
  Maximize2,
  Minimize2,
  Play,
  Redo2,
  RotateCcw,
  Search,
  Send,
  Settings,
  Undo2,
} from 'lucide-react';
import type { ProblemRoute } from '../../parsers/problem';
import { getDraft, getTemplate, saveDraft } from '../../shared/idb';
import { PREFERENCES_STORAGE_KEY, sanitizePreferences, savePreferences } from '../../shared/preferences';
import { CUSTOM_WALLPAPER_KEY, loadCustomWallpaper } from '../../shared/storage';
import { ThemeSceneLayer } from '../../shared/ThemeSceneLayer';
import { findBuiltinTemplate, resolveTemplateCursor } from '../../shared/templateUtils';
import { getCfDarkState, getThemeInlineStyle, hasVisualBackdrop, resolveTheme } from '../../shared/themes';
import type { AutoLoginResult, CodeDraft, Preferences, RunCodeResult } from '../../shared/types';
import {
  fetchSubmitForm,
  getFallbackLanguages,
  matchLanguageOption,
  pollSubmissionRow,
  submitSolutionWithAutoLogin,
  type LanguageOption,
  type SubmitOutcome,
} from '../submission/SubmissionBridge';
import { CodeMirrorPane, type CodeMirrorHandle } from './CodeMirrorPane';
import { EditorSettingsModal } from './EditorSettingsModal';
import { extractAllSampleTests } from './SampleCopy';

interface TestCaseItem {
  id: string;
  input: string;
  expected: string;
  isSample: boolean;
  result?: RunCodeResult;
}

interface WorkspaceAppProps {
  route: ProblemRoute;
  initialPreferences: Preferences;
  shadowRoot: ShadowRoot;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSplitRatioChange: (ratio: number) => void;
}

type DrawerTab = 'run' | 'verdict' | 'drafts';

export function WorkspaceApp({
  route,
  initialPreferences,
  shadowRoot,
  isFullscreen,
  onToggleFullscreen,
  onSplitRatioChange,
}: WorkspaceAppProps) {
  const { problemId } = route;
  const editorRef = useRef<CodeMirrorHandle | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const [prefs, setPrefs] = useState<Preferences>(initialPreferences);
  const [languages, setLanguages] = useState<LanguageOption[]>(getFallbackLanguages());
  const [selectedLang, setSelectedLang] = useState<string>(initialPreferences.editor.defaultLanguage);
  const [loadedDraft, setLoadedDraft] = useState<{
    code: string;
    cursorOffset?: number;
    ready: boolean;
    draftRecord?: CodeDraft;
  }>({ code: '', ready: false });
  const [saveStatus, setSaveStatus] = useState<string>('Ready');

  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('run');
  const [drawerHeight, setDrawerHeight] = useState<number>(260);
  const rightPaneContainerRef = useRef<HTMLDivElement | null>(null);
  const draggingDrawerRef = useRef<boolean>(false);
  const [running, setRunning] = useState<boolean>(false);
  const [testCases, setTestCases] = useState<TestCaseItem[]>(() => {
    const samples = extractAllSampleTests();
    if (samples.length > 0) {
      return samples.map((s, idx) => ({
        id: `sample-${idx}`,
        input: s.input,
        expected: s.output,
        isSample: true,
      }));
    }
    return [{ id: 'case-0', input: '', expected: '', isSample: false }];
  });
  const [activeCaseIdx, setActiveCaseIdx] = useState<number>(0);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitStatusText, setSubmitStatusText] = useState<string>('Submitting to Codeforces...');
  const [submitOutcome, setSubmitOutcome] = useState<SubmitOutcome | null>(null);
  const [autoLoginBanner, setAutoLoginBanner] = useState<string | null>(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState<boolean>(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const [sysDark, setSysDark] = useState<boolean>(getCfDarkState);
  const [customWallpaper, setCustomWallpaper] = useState<string | null>(null);

  useEffect(() => {
    loadCustomWallpaper().then(setCustomWallpaper);
    if (typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = () => setSysDark(mq.matches);
      mq.addEventListener?.('change', onChange);
      return () => mq.removeEventListener?.('change', onChange);
    }
  }, []);

  useEffect(() => {
    const onAuthUpdated = (event: Event) => {
      const detail = (event as CustomEvent<AutoLoginResult>).detail;
      if (!detail) return;
      if (detail.ok) {
        setAutoLoginBanner(null);
        fetchSubmitForm(route).then((res) => {
          if (res.form?.languages?.length) {
            setLanguages(res.form.languages);
          }
        });
      } else if (!detail.skipped && detail.error) {
        setAutoLoginBanner(detail.error);
      }
    };
    window.addEventListener('cf-enh-auth-updated', onAuthUpdated);
    return () => window.removeEventListener('cf-enh-auth-updated', onAuthUpdated);
  }, [route]);

  useEffect(() => {
    const onStorageChange = (
      changes: Record<string, chrome.storage.StorageChange>,
      area: string,
    ) => {
      if (area === 'sync' && changes[PREFERENCES_STORAGE_KEY]) {
        const next = sanitizePreferences(changes[PREFERENCES_STORAGE_KEY].newValue);
        setPrefs(next);
        onSplitRatioChange(next.workspace.splitRatio);
      }
      if (area === 'local' && changes[CUSTOM_WALLPAPER_KEY]) {
        const val = changes[CUSTOM_WALLPAPER_KEY].newValue;
        setCustomWallpaper(typeof val === 'string' && val.length > 0 ? val : null);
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
        setPrefs(next);
        onSplitRatioChange(next.workspace.splitRatio);
      }
    };
    chrome.runtime?.onMessage?.addListener(onRuntimeMessage);
    return () => {
      chrome.storage?.onChanged?.removeListener(onStorageChange);
      chrome.runtime?.onMessage?.removeListener(onRuntimeMessage);
    };
  }, [onSplitRatioChange]);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!draggingDrawerRef.current || !rightPaneContainerRef.current) return;
      const rect = rightPaneContainerRef.current.getBoundingClientRect();
      const statusBarH = prefs.workspace.showStatusBar ? 28 : 0;
      const nextH = rect.bottom - statusBarH - e.clientY;
      setDrawerHeight(Math.max(120, Math.min(rect.height - 140, nextH)));
    };
    const onMouseUp = () => {
      if (!draggingDrawerRef.current) return;
      draggingDrawerRef.current = false;
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [prefs.workspace.showStatusBar]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [draft, formResult] = await Promise.all([
        getDraft(problemId),
        fetchSubmitForm(route),
      ]);

      if (cancelled) return;

      const available = formResult.form?.languages?.length
        ? formResult.form.languages
        : getFallbackLanguages();
      setLanguages(available);

      if (draft) {
        const matched = matchLanguageOption(available, draft.language);
        setSelectedLang(matched.label);
        setLoadedDraft({
          code: draft.code,
          ready: true,
          draftRecord: draft,
        });
        setSaveStatus('Restored local draft');
      } else {
        const matched = matchLanguageOption(available, initialPreferences.editor.defaultLanguage);
        const lang = matched.label;
        const customTpl =
          (await getTemplate(lang)) ??
          (await getTemplate(initialPreferences.editor.defaultLanguage));
        const rawTpl = customTpl?.code ?? findBuiltinTemplate(lang);
        const resolved = resolveTemplateCursor(rawTpl);
        setSelectedLang(lang);
        setLoadedDraft({
          code: resolved.code,
          cursorOffset: resolved.cursorOffset,
          ready: true,
        });
        setSaveStatus('New draft from template');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [problemId, route, initialPreferences.editor.defaultLanguage]);

  const handleCodeChange = useCallback(
    (code: string) => {
      setSaveStatus('Unsaved...');
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(async () => {
        const saved = await saveDraft(problemId, selectedLang, code, false);
        setLoadedDraft((prev) => ({ ...prev, draftRecord: saved }));
        setSaveStatus(
          `Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        );
      }, 500);
    },
    [problemId, selectedLang],
  );

  const handleManualSave = useCallback(async () => {
    const code = editorRef.current?.getValue() ?? '';
    const saved = await saveDraft(problemId, selectedLang, code, true);
    setLoadedDraft((prev) => ({ ...prev, draftRecord: saved }));
    setSaveStatus('Snapshot saved');
  }, [problemId, selectedLang]);

  const executeRun = useCallback(async () => {
    const code = editorRef.current?.getValue() ?? '';
    if (!code.trim()) return;
    setRunning(true);
    setDrawerOpen(true);
    setDrawerTab('run');

    const updated: TestCaseItem[] = await Promise.all(
      testCases.map(async (tc) => {
        try {
          const resp = await chrome.runtime.sendMessage({
            type: 'RUN_CODE',
            payload: { language: selectedLang, code, stdin: tc.input },
          });
          if (resp?.ok && resp.data) {
            return { ...tc, result: resp.data as RunCodeResult };
          }
          return {
            ...tc,
            result: {
              ok: false,
              stdout: '',
              stderr: '',
              compilerError: '',
              exitCode: '-1',
              elapsedMs: 0,
              error: resp?.error || 'Runner error',
            },
          };
        } catch (err) {
          return {
            ...tc,
            result: {
              ok: false,
              stdout: '',
              stderr: '',
              compilerError: '',
              exitCode: '-1',
              elapsedMs: 0,
              error: String(err),
            },
          };
        }
      }),
    );
    setTestCases(updated);
    setRunning(false);
  }, [selectedLang, testCases]);

  const executeSubmit = useCallback(async () => {
    setConfirmSubmitOpen(false);
    const code = editorRef.current?.getValue() ?? '';
    if (!code.trim()) return;

    await saveDraft(problemId, selectedLang, code, true);
    setSubmitting(true);
    setSubmitStatusText('Submitting to Codeforces...');
    setDrawerOpen(true);
    setDrawerTab('verdict');

    const outcome = await submitSolutionWithAutoLogin(route, selectedLang, code, {
      onStatus: (msg) => setSubmitStatusText(msg),
    });
    if (!outcome.ok) {
      navigator.clipboard.writeText(code).catch(() => {});
      if (outcome.autoLoginError) {
        setAutoLoginBanner(outcome.autoLoginError);
      }
    } else {
      setAutoLoginBanner(null);
    }
    setSubmitOutcome(outcome);
    setSubmitting(false);

    if (outcome.ok && outcome.submissionId && outcome.verdict === 'PENDING') {
      const sid = outcome.submissionId;
      let attempts = 0;
      const pollTimer = window.setInterval(async () => {
        attempts++;
        const latest = await pollSubmissionRow(route, sid);
        if (!latest) {
          if (attempts >= 15) window.clearInterval(pollTimer);
          return;
        }
        setSubmitOutcome((prev) =>
          prev
            ? {
                ...prev,
                verdict: latest.verdict,
                verdictText: latest.verdictText,
                message: latest.pending
                  ? `Judging (#${sid}) — ${latest.verdictText}`
                  : `Verdict: ${latest.verdictText}${latest.timeText ? ` (${latest.timeText})` : ''}`,
              }
            : prev,
        );
        if (!latest.pending || attempts >= 15) {
          window.clearInterval(pollTimer);
        }
      }, 2000);
    }
  }, [problemId, route, selectedLang]);

  const handleSubmitShortcut = useCallback(() => {
    if (prefs.shortcuts.confirmSubmitShortcut) {
      setConfirmSubmitOpen(true);
    } else {
      executeSubmit();
    }
  }, [prefs.shortcuts.confirmSubmitShortcut, executeSubmit]);

  const handleResetToTemplate = async () => {
    setConfirmResetOpen(false);
    const customTpl = await getTemplate(selectedLang);
    const rawTpl = customTpl?.code ?? findBuiltinTemplate(selectedLang);
    const resolved = resolveTemplateCursor(rawTpl);
    editorRef.current?.setValue(resolved.code, resolved.cursorOffset);
    await saveDraft(problemId, selectedLang, resolved.code, true);
    setSaveStatus('Reset to template');
  };

  const handleUpdatePreferences = async (next: Preferences) => {
    const saved = await savePreferences(next);
    setPrefs(saved);
    onSplitRatioChange(saved.workspace.splitRatio);
  };

  const activeTheme = resolveTheme(prefs.editor.theme, sysDark);
  const backdropActive = hasVisualBackdrop(activeTheme, customWallpaper);
  const hasHostBgLayer = prefs.features.customThemes;
  const themeStyle = getThemeInlineStyle(activeTheme, prefs.editor.panelOpacity, customWallpaper);

  const ui = {
    root: backdropActive
      ? hasHostBgLayer
        ? 'bg-transparent text-[var(--cf-text-primary)]'
        : 'bg-[var(--cf-bg-page)] text-[var(--cf-text-primary)]'
      : 'bg-[var(--cf-bg-page)] text-[var(--cf-text-primary)]',
    cardShell: backdropActive
      ? 'rounded-xl border border-[var(--cf-glow-border)] bg-[var(--cf-bg-surface-glass)] backdrop-blur-md shadow-xl overflow-hidden'
      : 'overflow-hidden',
    bar: backdropActive
      ? 'border-[var(--cf-border)] bg-transparent text-[var(--cf-text-primary)]'
      : 'border-[var(--cf-border)] bg-[var(--cf-bg-surface)] text-[var(--cf-text-primary)]',
    editorArea: backdropActive ? 'bg-transparent' : '',
    input: 'border-[var(--cf-border)] bg-[var(--cf-bg-page-glass)] text-[var(--cf-text-primary)]',
    btn: 'bg-[var(--cf-bg-muted)] text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]',
    iconBtn: 'text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-muted)] hover:text-[var(--cf-text-heading)]',
    muted: 'text-[var(--cf-text-muted)]',
    tabActive: 'bg-[var(--cf-bg-muted)] text-[var(--cf-success)] font-semibold',
    modal: 'border-[var(--cf-border)] bg-[var(--cf-bg-surface)] text-[var(--cf-text-primary)]',
  };

  return (
    <div
      ref={rightPaneContainerRef}
      style={{
        ...themeStyle,
        ...(!hasHostBgLayer && activeTheme.pageBgCss ? { background: activeTheme.pageBgCss } : {}),
      }}
      className={`relative flex h-full w-full flex-col overflow-hidden ${backdropActive ? 'gap-2.5' : ''} ${ui.root}`}
    >
      {!hasHostBgLayer && (
        <ThemeSceneLayer
          scene={activeTheme.scene}
          animations={prefs.editor.themeAnimations}
          customWallpaper={customWallpaper}
        />
      )}
      <div className={`relative z-10 flex min-h-0 flex-1 flex-col ${ui.cardShell}`}>
        {autoLoginBanner && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cf-danger)] bg-[var(--cf-danger-bg)] px-3 py-1.5 text-[11px] text-[var(--cf-danger)]">
            <span>Auto-login failed: {autoLoginBanner}</span>
            <div className="flex items-center gap-2.5">
              <a href="/enter" className="underline">
                Sign in manually
              </a>
              <button
                type="button"
                onClick={() => chrome.runtime?.sendMessage?.({ type: 'OPEN_OPTIONS' })}
                className="underline"
              >
                Settings
              </button>
              <button
                type="button"
                onClick={() => setAutoLoginBanner(null)}
                aria-label="Dismiss auto-login error"
                className="opacity-80 hover:opacity-100"
              >
                ×
              </button>
            </div>
          </div>
        )}
        {prefs.workspace.showToolbar && (
          <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5 text-sm ${ui.bar}`}>
            <div className="flex items-center gap-2">
              <select
                aria-label="Language"
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value)}
                className={`max-w-[200px] truncate rounded border px-2.5 py-1.5 text-sm ${ui.input}`}
              >
                {languages.map((l) => (
                  <option key={l.value} value={l.label}>
                    {l.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Font size"
                value={prefs.editor.fontSizePx}
                onChange={(e) =>
                  handleUpdatePreferences({
                    ...prefs,
                    editor: { ...prefs.editor, fontSizePx: Number(e.target.value) },
                  })
                }
                className={`rounded border px-2 py-1.5 text-sm ${ui.input}`}
              >
                {[13, 14, 15, 16, 17, 18, 20, 22, 24].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}px
                  </option>
                ))}
              </select>

              <button
                type="button"
                title="Undo"
                onClick={() => editorRef.current?.triggerUndo()}
                className={`rounded p-1.5 ${ui.iconBtn}`}
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Redo"
                onClick={() => editorRef.current?.triggerRedo()}
                className={`rounded p-1.5 ${ui.iconBtn}`}
              >
                <Redo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Indent"
                onClick={() => editorRef.current?.triggerIndent()}
                className={`rounded p-1.5 ${ui.iconBtn}`}
              >
                <Indent className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Search"
                onClick={() => editorRef.current?.triggerSearch()}
                className={`rounded p-1.5 ${ui.iconBtn}`}
              >
                <Search className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Reset to template"
                onClick={() => setConfirmResetOpen(true)}
                className={`rounded p-1.5 ${ui.iconBtn} hover:text-[var(--cf-danger)]`}
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                title="Stopwatch (Click to start/pause, double-click to reset)"
                onClick={() => setTimerRunning((r) => !r)}
                onDoubleClick={() => {
                  setTimerRunning(false);
                  setTimerSeconds(0);
                }}
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-xs ${
                  timerRunning
                    ? 'border-[var(--cf-accent)] bg-[var(--cf-bg-muted)] text-[var(--cf-link-hover)]'
                    : `${ui.input} ${ui.muted}`
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatTimer(timerSeconds)}
              </button>
              <button
                type="button"
                title="Editor settings"
                onClick={() => setSettingsOpen(true)}
                className={`rounded p-1.5 ${ui.iconBtn}`}
              >
                <Settings className="h-4 w-4" />
              </button>
              {prefs.features.focusMode && (
                <button
                  type="button"
                  title={isFullscreen ? 'Exit full-screen' : 'Full-screen editor'}
                  onClick={onToggleFullscreen}
                  className={`rounded p-1.5 ${ui.iconBtn}`}
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
              )}
              <button
                type="button"
                disabled={running}
                onClick={executeRun}
                title="Run against sample/custom input"
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-medium disabled:opacity-50 ${ui.btn}`}
              >
                <Play className="h-4 w-4 text-[var(--cf-link-hover)]" />
                {running ? 'Running...' : 'Run'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={executeSubmit}
                className="inline-flex items-center gap-1.5 rounded bg-[var(--cf-accent)] px-3.5 py-1.5 font-medium text-[var(--cf-accent-text)] hover:opacity-90 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </div>
        )}

        <div className={`relative z-10 min-h-0 flex-1 ${ui.editorArea}`}>
          {loadedDraft.ready ? (
            <CodeMirrorPane
              ref={editorRef}
              initialCode={loadedDraft.code}
              initialCursorOffset={loadedDraft.cursorOffset}
              language={selectedLang}
              theme={activeTheme}
              hasBackdrop={backdropActive}
              editorSettings={prefs.editor}
              shortcuts={prefs.shortcuts}
              shadowRoot={shadowRoot}
              onChange={handleCodeChange}
              onRunShortcut={executeRun}
              onSaveShortcut={handleManualSave}
              onSubmitShortcut={handleSubmitShortcut}
              onToggleFullscreen={onToggleFullscreen}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          ) : (
            <div className={`p-4 text-xs ${ui.muted}`}>Loading editor...</div>
          )}
        </div>
      </div>

      {drawerOpen && (
        <div
          className={`relative z-10 flex shrink-0 flex-col text-sm ${backdropActive ? ui.cardShell : `border-t ${ui.bar}`}`}
          style={{ height: `${drawerHeight}px` }}
        >
          <div
            role="separator"
            aria-orientation="horizontal"
            title="Drag up or down to resize"
            onMouseDown={() => {
              draggingDrawerRef.current = true;
              document.body.style.userSelect = 'none';
            }}
            className="h-1.5 w-full shrink-0 cursor-row-resize transition hover:bg-[var(--cf-border-subtle)]"
          />
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--cf-border)] px-3 py-1.5">
            <div className="flex gap-2">
              {(['run', 'verdict', 'drafts'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDrawerTab(t)}
                  className={`rounded px-2 py-0.5 capitalize ${
                    drawerTab === t ? ui.tabActive : ui.muted
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className={ui.muted}
            >
              Close
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
            {drawerTab === 'run' &&
              (() => {
                const safeIdx = Math.min(activeCaseIdx, testCases.length - 1);
                const activeCase = testCases[safeIdx] ?? testCases[0];
                const res = activeCase?.result;
                const allRan = testCases.some((c) => Boolean(c.result));
                const anyError = testCases.some(
                  (c) => c.result && (c.result.error || c.result.compilerError || c.result.stderr),
                );
                const anyWrong = testCases.some(
                  (c) =>
                    c.result &&
                    !c.result.error &&
                    !c.result.compilerError &&
                    !c.result.stderr &&
                    c.expected.trim() !== '' &&
                    c.result.stdout.trim() !== c.expected.trim(),
                );
                const maxMs = Math.max(0, ...testCases.map((c) => c.result?.elapsedMs ?? 0));

                return (
                  <div className="space-y-3">
                    {allRan && !running && (
                      <div className="flex flex-wrap items-center gap-2">
                        {anyError ? (
                          <span className="rounded-md bg-[var(--cf-danger-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--cf-danger)]">
                            {testCases.some((c) => c.result?.compilerError)
                              ? 'Compile Error'
                              : 'Runtime Error'}
                          </span>
                        ) : anyWrong ? (
                          <span className="rounded-md bg-[var(--cf-danger-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--cf-danger)]">
                            Wrong Answer
                          </span>
                        ) : (
                          <span className="rounded-md bg-[var(--cf-success-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--cf-success)]">
                            Accepted
                          </span>
                        )}
                        <span className={`rounded-md px-2 py-0.5 font-mono text-[11px] ${ui.btn}`}>
                          Runtime: {maxMs} ms
                        </span>
                      </div>
                    )}

                    {running && (
                      <div className="rounded-md border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-muted)] px-3 py-2 text-xs text-[var(--cf-link-hover)]">
                        Running {testCases.length} test case{testCases.length > 1 ? 's' : ''}...
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5">
                      {testCases.map((tc, idx) => {
                        const r = tc.result;
                        const isActive = idx === safeIdx;
                        const caseErr = r && (r.error || r.compilerError || r.stderr);
                        const caseFail =
                          r &&
                          !caseErr &&
                          tc.expected.trim() !== '' &&
                          r.stdout.trim() !== tc.expected.trim();
                        const casePass = r && !caseErr && !caseFail;

                        return (
                          <div
                            key={tc.id}
                            className={`group inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                              isActive ? ui.btn : `${ui.muted} hover:opacity-90`
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setActiveCaseIdx(idx)}
                              className="inline-flex items-center gap-1.5"
                            >
                              {r && (
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    casePass ? 'bg-[var(--cf-success)]' : 'bg-[var(--cf-danger)]'
                                  }`}
                                />
                              )}
                              <span>Case {idx + 1}</span>
                            </button>
                            {testCases.length > 1 && (
                              <button
                                type="button"
                                title="Remove case"
                                onClick={() => {
                                  setTestCases((prev) => prev.filter((_, i) => i !== idx));
                                  setActiveCaseIdx(Math.max(0, idx - 1));
                                }}
                                className="ml-0.5 text-[11px] opacity-60 hover:opacity-100"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        title="Add test case"
                        onClick={() => {
                          const nextIdx = testCases.length;
                          setTestCases((prev) => [
                            ...prev,
                            {
                              id: `case-${Date.now()}`,
                              input: activeCase?.input ?? '',
                              expected: '',
                              isSample: false,
                            },
                          ]);
                          setActiveCaseIdx(nextIdx);
                        }}
                        className={`rounded-md px-2 py-1 text-xs font-semibold ${ui.btn}`}
                      >
                        +
                      </button>
                    </div>

                    {activeCase && (
                      <div className="space-y-2.5">
                        <div>
                          <div className={`mb-1 text-[11px] font-medium ${ui.muted}`}>Input</div>
                          <textarea
                            rows={2}
                            value={activeCase.input}
                            onChange={(e) => {
                              const val = e.target.value;
                              setTestCases((prev) =>
                                prev.map((c, i) => (i === safeIdx ? { ...c, input: val } : c)),
                              );
                            }}
                            placeholder="Enter stdin..."
                            className={`w-full resize-none rounded-md border p-2 font-mono text-[12px] leading-relaxed outline-none ${ui.input}`}
                          />
                        </div>

                        <div>
                          <div className={`mb-1 text-[11px] font-medium ${ui.muted}`}>Expected</div>
                          <textarea
                            rows={2}
                            value={activeCase.expected}
                            onChange={(e) => {
                              const val = e.target.value;
                              setTestCases((prev) =>
                                prev.map((c, i) => (i === safeIdx ? { ...c, expected: val } : c)),
                              );
                            }}
                            placeholder="(Optional) Expected stdout..."
                            className={`w-full resize-none rounded-md border p-2 font-mono text-[12px] leading-relaxed outline-none ${ui.input}`}
                          />
                        </div>

                        <div>
                          <div className={`mb-1 text-[11px] font-medium ${ui.muted}`}>Output</div>
                          <pre
                            className={`m-0 max-h-28 min-h-[42px] overflow-auto rounded-md border p-2 font-mono text-[12px] leading-relaxed ${ui.input} ${
                              res?.error || res?.compilerError || res?.stderr ? 'text-[var(--cf-danger)]' : ''
                            }`}
                          >
                            {running
                              ? '...'
                              : !res
                                ? '(Click Run to execute)'
                                : res.error ||
                                  res.compilerError ||
                                  res.stderr ||
                                  (res.stdout !== '' ? res.stdout : '(empty output)')}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

            {drawerTab === 'verdict' && (
              <div>
                {submitting && <div className="text-[var(--cf-warning)]">{submitStatusText}</div>}
                {!submitting && submitOutcome && (
                  <div className="space-y-2">
                    <div
                      className={
                        submitOutcome.verdict === 'ACCEPTED'
                          ? 'font-semibold text-[var(--cf-success)]'
                          : submitOutcome.verdict === 'PENDING'
                            ? 'font-semibold text-[var(--cf-warning)]'
                            : submitOutcome.ok
                              ? 'font-semibold text-[var(--cf-danger)]'
                              : 'text-[var(--cf-danger)]'
                      }
                    >
                      {submitOutcome.message}
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {submitOutcome.resultUrl && (
                        <a
                          href={submitOutcome.resultUrl}
                          className="inline-block text-[var(--cf-link-hover)] underline"
                        >
                          Open Submission Details
                        </a>
                      )}
                      <a
                        href={route.myStatusUrl}
                        className="inline-block text-[var(--cf-link-hover)] underline"
                      >
                        My Submissions
                      </a>
                      {!submitOutcome.ok && (
                        <a
                          href={submitOutcome.fallbackUrl}
                          className="inline-block text-[var(--cf-link-hover)] underline"
                        >
                          Open Native Submit Page
                        </a>
                      )}
                      {submitOutcome.sessionExpired && (
                        <>
                          <a href="/enter" className="inline-block text-[var(--cf-link-hover)] underline">
                            Go to Codeforces Login
                          </a>
                          <button
                            type="button"
                            onClick={() => chrome.runtime?.sendMessage?.({ type: 'OPEN_OPTIONS' })}
                            className="inline-block text-[var(--cf-link-hover)] underline"
                          >
                            Auto-Login Settings
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
                {!submitting && !submitOutcome && (
                  <div className={ui.muted}>Click Submit to send your code to Codeforces.</div>
                )}
              </div>
            )}

            {drawerTab === 'drafts' && (
              <div className="space-y-1.5">
                {(loadedDraft.draftRecord?.versions ?? []).map((v, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between rounded border px-2.5 py-1.5 ${ui.input}`}
                  >
                    <span>
                      {v.language} — {new Date(v.savedAt).toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => editorRef.current?.setValue(v.code)}
                      className={`rounded px-2 py-0.5 ${ui.btn}`}
                    >
                      Restore
                    </button>
                  </div>
                ))}
                {(loadedDraft.draftRecord?.versions ?? []).length === 0 && (
                  <div className={ui.muted}>
                    No snapshots yet. Press {prefs.shortcuts.saveDraft} to create one.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {prefs.workspace.showStatusBar && (
        <div
          className={`relative z-10 flex items-center justify-between px-3.5 py-1.5 text-xs ${
            backdropActive
              ? 'rounded-xl border border-[var(--cf-glow-border)] bg-[var(--cf-bg-surface-glass)] backdrop-blur-md'
              : `border-t ${ui.bar}`
          } ${ui.muted}`}
        >
          <div className="flex items-center gap-3">
            <span>Problem {problemId}</span>
            <span>{saveStatus}</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(true);
                setDrawerTab('run');
              }}
              className="hover:underline"
            >
              Run Output
            </button>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(true);
                setDrawerTab('verdict');
              }}
              className="hover:underline"
            >
              Verdict
            </button>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(true);
                setDrawerTab('drafts');
              }}
              className="hover:underline"
            >
              Drafts
            </button>
          </div>
        </div>
      )}

      {confirmSubmitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className={`w-80 rounded-lg border p-4 text-xs shadow-xl ${ui.modal}`}>
            <h3 className="mb-2 text-sm font-semibold">Submit to Codeforces?</h3>
            <p className={`mb-4 ${ui.muted}`}>
              Submit current <strong>{selectedLang}</strong> code for Problem {problemId}.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className={`rounded px-3 py-1.5 ${ui.btn}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeSubmit}
                className="rounded bg-[var(--cf-accent)] px-3 py-1.5 font-medium text-[var(--cf-accent-text)]"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className={`w-80 rounded-lg border p-4 text-xs shadow-xl ${ui.modal}`}>
            <h3 className="mb-2 text-sm font-semibold">Reset Editor?</h3>
            <p className={`mb-4 ${ui.muted}`}>
              Replace current editor contents with your {selectedLang} template? A snapshot will be
              saved first.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className={`rounded px-3 py-1.5 ${ui.btn}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetToTemplate}
                className="rounded bg-[var(--cf-danger)] px-3 py-1.5 font-medium text-white"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      <EditorSettingsModal
        isOpen={settingsOpen}
        preferences={prefs}
        customWallpaper={customWallpaper}
        availableLanguages={languages.map((l) => l.label)}
        currentLanguage={selectedLang}
        onClose={() => setSettingsOpen(false)}
        onUpdatePreferences={handleUpdatePreferences}
        onWallpaperChange={setCustomWallpaper}
      />
    </div>
  );
}
