import { describe, expect, it } from 'vitest';
import { parseProblemRoute } from '../src/parsers/problem';
import { DEFAULT_PREFERENCES } from '../src/shared/preferences';
import { mountSplitWorkspace } from '../src/content/workspace/WorkspaceMount';

describe('mountSplitWorkspace', () => {
  it('mounts left problem pane and right editor host side-by-side even with intermediate wrapper', () => {
    document.body.innerHTML = `
      <div id="outer">
        <div id="body">
          <div id="sidebar">Sidebar</div>
          <div class="inner-wrap">
            <div id="pageContent" class="content-with-sidebar">
              <div class="problem-statement">Problem A</div>
            </div>
          </div>
        </div>
      </div>
    `;

    const route = parseProblemRoute('/contest/1950/problem/A')!;
    const unmount = mountSplitWorkspace(route, DEFAULT_PREFERENCES);

    const workspace = document.querySelector('.cf-enh-workspace') as HTMLElement | null;
    const leftPane = document.querySelector('.cf-enh-left-pane') as HTMLElement | null;
    const rightPane = document.querySelector('.cf-enh-right-pane') as HTMLElement | null;
    const editorHost = document.getElementById('cf-enh-editor-host');
    const sidebar = document.getElementById('sidebar') as HTMLElement;

    expect(workspace).not.toBeNull();
    expect(leftPane?.querySelector('#pageContent')).not.toBeNull();
    expect(rightPane?.contains(editorHost)).toBe(true);
    expect(sidebar.style.display).toBe('none');
    expect(workspace?.style.flexDirection).toBe('row');

    unmount();

    expect(document.querySelector('.cf-enh-workspace')).toBeNull();
    expect(document.querySelector('.inner-wrap #pageContent')).not.toBeNull();
  });
});
