import { createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { ProblemRoute } from '../../parsers/problem';
import shadowCss from '../../styles/shadow.css?inline';
import { savePreferences } from '../../shared/preferences';
import type { Preferences } from '../../shared/types';
import { WorkspaceApp } from './WorkspaceApp';

export function mountSplitWorkspace(
  route: ProblemRoute,
  initialPreferences: Preferences,
): () => void {
  const pageContent =
    document.getElementById('pageContent') ??
    document.querySelector<HTMLElement>('.problemindexholder')?.parentElement ??
    null;
  const parent = pageContent?.parentElement;
  if (!pageContent || !parent) return () => {};

  const bodyEl = document.getElementById('body');
  const sidebar = document.getElementById('sidebar');
  const outerWrap = bodyEl?.parentElement && bodyEl.parentElement !== document.body
    ? bodyEl.parentElement
    : null;

  const originalOuterCss = outerWrap?.style.cssText ?? '';
  const originalBodyCss = bodyEl?.style.cssText ?? '';
  const originalParentCss = parent !== bodyEl ? parent.style.cssText : '';
  const originalPageContentCss = pageContent.style.cssText;
  const originalPageContentClass = pageContent.className;
  const originalSidebarCss = sidebar?.style.cssText ?? '';
  const nextSiblingAfterPage = pageContent.nextSibling;

  if (outerWrap) {
    outerWrap.style.setProperty('max-width', 'none', 'important');
    outerWrap.style.setProperty('width', '100%', 'important');
  }
  if (bodyEl) {
    bodyEl.style.setProperty('max-width', 'none', 'important');
    bodyEl.style.setProperty('width', '100%', 'important');
    bodyEl.style.setProperty('margin', '0', 'important');
    bodyEl.style.setProperty('padding', '8px 12px', 'important');
    bodyEl.style.setProperty('box-sizing', 'border-box', 'important');
  }
  if (parent !== bodyEl) {
    parent.style.setProperty('max-width', 'none', 'important');
    parent.style.setProperty('width', '100%', 'important');
  }
  if (sidebar) {
    sidebar.style.setProperty('display', 'none', 'important');
  }

  pageContent.classList.remove('content-with-sidebar');
  pageContent.style.setProperty('width', '100%', 'important');
  pageContent.style.setProperty('max-width', 'none', 'important');
  pageContent.style.setProperty('margin', '0', 'important');
  pageContent.style.setProperty('padding', '0', 'important');
  pageContent.style.setProperty('float', 'none', 'important');

  const container = document.createElement('div');
  container.className = 'cf-enh-workspace';
  container.style.cssText =
    'display:flex !important;flex-direction:row !important;align-items:stretch !important;width:100% !important;height:calc(100vh - 68px);min-height:580px;gap:0;border:1px solid var(--cf-border, #d0d7de);border-radius:8px;overflow:hidden;box-sizing:border-box;';

  const leftPane = document.createElement('div');
  leftPane.className = 'cf-enh-left-pane';
  let ratio = initialPreferences.workspace.splitRatio;
  leftPane.style.cssText = `flex:0 0 ${ratio * 100}% !important;width:${ratio * 100}%;min-width:280px;overflow-y:auto;overflow-x:auto;padding:14px 18px;box-sizing:border-box;`;

  const splitter = document.createElement('div');
  splitter.className = 'cf-enh-splitter';
  splitter.style.cssText =
    'width:6px;flex:0 0 6px;cursor:col-resize;background:var(--cf-border, #d0d7de);transition:background 0.15s ease;';

  const rightPane = document.createElement('div');
  rightPane.className = 'cf-enh-right-pane';
  rightPane.style.cssText =
    'flex:1 1 0% !important;min-width:340px;height:100%;overflow:hidden;box-sizing:border-box;';

  parent.insertBefore(container, pageContent);
  leftPane.appendChild(pageContent);

  const shadowHost = document.createElement('div');
  shadowHost.id = 'cf-enh-editor-host';
  shadowHost.style.cssText = 'display:block;width:100%;height:100%;';
  rightPane.appendChild(shadowHost);

  const shadowRoot = shadowHost.attachShadow({ mode: 'open' });
  const styleEl = document.createElement('style');
  styleEl.textContent = shadowCss;
  shadowRoot.appendChild(styleEl);

  const mountPoint = document.createElement('div');
  mountPoint.style.cssText = 'width:100%;height:100%;';
  shadowRoot.appendChild(mountPoint);

  container.appendChild(leftPane);
  container.appendChild(splitter);
  container.appendChild(rightPane);

  let isFullscreen = false;
  let currentPrefs = initialPreferences;
  let root: Root | null = createRoot(mountPoint);

  const applyRatio = (nextRatio: number) => {
    ratio = Math.min(0.75, Math.max(0.25, nextRatio));
    if (!isFullscreen) {
      leftPane.style.flex = `0 0 ${ratio * 100}%`;
      leftPane.style.width = `${ratio * 100}%`;
    }
  };

  const renderApp = () => {
    root?.render(
      createElement(WorkspaceApp, {
        route,
        initialPreferences: currentPrefs,
        shadowRoot,
        isFullscreen,
        onToggleFullscreen: () => {
          isFullscreen = !isFullscreen;
          leftPane.style.display = isFullscreen ? 'none' : 'block';
          splitter.style.display = isFullscreen ? 'none' : 'block';
          renderApp();
        },
        onSplitRatioChange: applyRatio,
      }),
    );
  };

  renderApp();

  let dragging = false;
  const onMouseDown = () => {
    dragging = true;
    document.body.style.userSelect = 'none';
  };
  const onMouseMove = (e: MouseEvent) => {
    if (!dragging) return;
    const rect = container.getBoundingClientRect();
    const next = (e.clientX - rect.left) / rect.width;
    applyRatio(next);
  };
  const onMouseUp = async () => {
    if (!dragging) return;
    dragging = false;
    document.body.style.userSelect = '';
    currentPrefs = {
      ...currentPrefs,
      workspace: { ...currentPrefs.workspace, splitRatio: ratio },
    };
    await savePreferences(currentPrefs);
  };

  splitter.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);

  return () => {
    splitter.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    root?.unmount();
    root = null;
    if (nextSiblingAfterPage && nextSiblingAfterPage.parentNode === parent) {
      parent.insertBefore(pageContent, nextSiblingAfterPage);
    } else {
      parent.insertBefore(pageContent, container);
    }
    container.remove();
    if (outerWrap) outerWrap.style.cssText = originalOuterCss;
    if (bodyEl) bodyEl.style.cssText = originalBodyCss;
    if (parent !== bodyEl) parent.style.cssText = originalParentCss;
    pageContent.className = originalPageContentClass;
    pageContent.style.cssText = originalPageContentCss;
    if (sidebar) sidebar.style.cssText = originalSidebarCss;
  };
}
