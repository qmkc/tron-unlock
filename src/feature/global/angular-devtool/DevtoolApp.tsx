import { skipHookFunc } from '@/hook';
import { doc, injectStyle, win } from '@/utils';

import { NetworkPanel } from './components/NetworkPanel';
import { ScopeNode } from './components/ScopeNode';
import { useDraggable } from './drag';
import {
  type AngularScopeHandle,
  classify,
  getScopeAt,
  type ScopePath,
  setScopeValue,
  topLevelEntries,
} from './scope';
import * as styleModule from './style.scss?inline&hot';

import { useCallback, useEffect, useRef, useState } from 'preact/hooks';

export interface DevtoolAppProps {
  hostElement: HTMLElement;
  container: ParentNode;
  onToggleReady?: (toggle: () => void) => void;
}

type ScopeKind = 'scope' | 'isolate';
type DevtoolView = 'scope' | 'network';

const elementLabel = (el: Element) => {
  const id = el.id ? `#${el.id}` : '';
  const cls = el.classList.length
    ? `.${Array.from(el.classList).slice(0, 3).join('.')}`
    : '';
  return `${el.tagName.toLowerCase()}${id}${cls}`;
};

const eventTouchesHost = (e: Event, host: HTMLElement) =>
  (e.composedPath?.() ?? []).includes(host);

export const DevtoolApp = ({
  hostElement,
  container,
  onToggleReady,
}: DevtoolAppProps) => {
  useEffect(() => {
    const { remove } = injectStyle(styleModule, {
      target: container,
      id: 'mk-ngdt-style',
    });
    return remove;
  }, []);

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<DevtoolView>('scope');
  const [picking, setPicking] = useState(false);
  const [hover, setHover] = useState<{ rect: DOMRect; label: string } | null>(
    null,
  );
  const [target, setTarget] = useState<AngularScopeHandle | null>(null);
  const [scopeKind, setScopeKind] = useState<ScopeKind>('scope');
  const [error, setError] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const bumpTick = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    onToggleReady?.(() => setOpen((v) => !v));
  }, [onToggleReady]);

  const launcherDrag = useDraggable('launcherPosition', () =>
    setOpen((v) => !v),
  );
  const panelDrag = useDraggable('panelPosition');

  const selectElement = useCallback(async (el: Element) => {
    setError(null);
    const handle = await getScopeAt(el);
    if (!handle) {
      setTarget(null);
      setError(
        'No Angular scope found on this element (page may not use AngularJS, or app has not bootstrapped yet).',
      );
      return;
    }
    setTarget(handle);
    setScopeKind('scope');
  }, []);

  // Picker mode: highlight the hovered page element and resolve its scope on click.
  useEffect(() => {
    if (!picking) return;

    const onMove = skipHookFunc((e: MouseEvent) => {
      // The `level-detector` feature dispatches a steady stream of synthetic
      // (untrusted) `mousemove` events at a fake wandering position to spoof
      // activity detection - without this check the highlight box chases
      // those fake coordinates instead of the real cursor.
      if (!e.isTrusted) return;
      if (eventTouchesHost(e, hostElement)) return;
      const el = doc.elementFromPoint(e.clientX, e.clientY);
      if (!el) {
        setHover(null);
        return;
      }
      setHover({ rect: el.getBoundingClientRect(), label: elementLabel(el) });
    });

    const onClick = skipHookFunc((e: MouseEvent) => {
      if (eventTouchesHost(e, hostElement)) return;
      e.preventDefault();
      e.stopPropagation();

      const el = doc.elementFromPoint(e.clientX, e.clientY);
      setPicking(false);
      setHover(null);
      if (el) void selectElement(el);
    });

    const onKeyDown = skipHookFunc((e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPicking(false);
        setHover(null);
      }
    });

    win.addEventListener('mousemove', onMove, true);
    win.addEventListener('click', onClick, true);
    win.addEventListener('keydown', onKeyDown, true);
    return () => {
      win.removeEventListener('mousemove', onMove, true);
      win.removeEventListener('click', onClick, true);
      win.removeEventListener('keydown', onKeyDown, true);
    };
  }, [picking, hostElement, selectElement]);

  // Periodic refresh so values changed elsewhere (http responses, timers, user
  // interaction) show up without the user having to re-pick the element.
  // Fields currently mid-edit keep their own local draft state, so this can't
  // clobber what the user is typing.
  const skipNextIntervalRef = useRef(false);
  useEffect(() => {
    if (!open || !target) return;
    const id = win.setInterval(() => {
      if (skipNextIntervalRef.current) return;
      bumpTick();
    }, 1000);
    return () => win.clearInterval(id);
  }, [open, target, bumpTick]);

  // Keep the selected element's highlight box in sync with scrolling/resizing
  // too, not just the 1s poll above - `selectedRect` itself is derived fresh
  // on every render below, this just makes sure a render actually happens.
  useEffect(() => {
    if (!open || !target) return;
    const onViewportChange = () => bumpTick();
    win.addEventListener('scroll', onViewportChange, true);
    win.addEventListener('resize', onViewportChange);
    return () => {
      win.removeEventListener('scroll', onViewportChange, true);
      win.removeEventListener('resize', onViewportChange);
    };
  }, [open, target, bumpTick]);

  const handleEdit = useCallback(
    (path: ScopePath, value: unknown) => {
      if (!target) return;
      const activeScope =
        scopeKind === 'isolate' ? target.isolateScope : target.scope;
      if (!activeScope) return;
      setScopeValue(activeScope, path, value);
      bumpTick();
    },
    [target, scopeKind, bumpTick],
  );

  const activeScope =
    scopeKind === 'isolate' ? target?.isolateScope : target?.scope;
  const entries = activeScope ? topLevelEntries(activeScope) : [];

  const selectedRect =
    open && target && doc.contains(target.element)
      ? target.element.getBoundingClientRect()
      : null;

  return (
    <div class="mk-ngdt-root">
      <button
        class={`mk-ngdt-launcher${launcherDrag.dragging ? ' is-dragging' : ''}`}
        onPointerDown={launcherDrag.onPointerDown}
        style={launcherDrag.style}
        title="DevTool: Angular Scope + Network (Ctrl+Shift+A) - drag to move"
      >
        DT
      </button>

      {open && (
        <div class="mk-ngdt-panel" style={panelDrag.style}>
          <div
            class={`mk-ngdt-header${panelDrag.dragging ? ' is-dragging' : ''}`}
            onPointerDown={panelDrag.onPointerDown}
          >
            <span class="mk-ngdt-title">DevTool</span>
            <button
              class="mk-ngdt-close"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>

          <div class="mk-ngdt-tabs mk-ngdt-view-tabs">
            <button
              class={`mk-ngdt-tab${view === 'scope' ? ' is-active' : ''}`}
              onClick={() => setView('scope')}
            >
              Angular Scope
            </button>
            <button
              class={`mk-ngdt-tab${view === 'network' ? ' is-active' : ''}`}
              onClick={() => setView('network')}
            >
              Network
            </button>
          </div>

          {view === 'network' ? (
            <NetworkPanel />
          ) : (
            <>
              <div class="mk-ngdt-toolbar">
                <button
                  class={`mk-ngdt-pick-btn${picking ? ' is-active' : ''}`}
                  onClick={() => setPicking((v) => !v)}
                >
                  {picking ? 'Picking… (Esc to cancel)' : 'Pick Element'}
                </button>
                {target && (
                  <button class="mk-ngdt-refresh-btn" onClick={bumpTick}>
                    Refresh
                  </button>
                )}
              </div>

              {error && <div class="mk-ngdt-error">{error}</div>}

              {target && (
                <>
                  <div class="mk-ngdt-target">
                    {elementLabel(target.element)}
                  </div>

                  {target.isolateScope && (
                    <div class="mk-ngdt-tabs">
                      <button
                        class={`mk-ngdt-tab${scopeKind === 'scope' ? ' is-active' : ''}`}
                        onClick={() => setScopeKind('scope')}
                      >
                        Scope
                      </button>
                      <button
                        class={`mk-ngdt-tab${scopeKind === 'isolate' ? ' is-active' : ''}`}
                        onClick={() => setScopeKind('isolate')}
                      >
                        Isolate Scope
                      </button>
                    </div>
                  )}

                  <div
                    class="mk-ngdt-tree"
                    onFocusIn={() => (skipNextIntervalRef.current = true)}
                    onFocusOut={() => (skipNextIntervalRef.current = false)}
                  >
                    {entries.length === 0 && (
                      <div class="mk-ngdt-empty">No own properties.</div>
                    )}
                    {entries.map((entry) => (
                      <ScopeNode
                        key={entry.key}
                        entryKey={entry.key}
                        value={entry.value}
                        type={classify(entry.value)}
                        path={[entry.key]}
                        depth={0}
                        onEdit={handleEdit}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {selectedRect && (
        <div
          class="mk-ngdt-highlight is-selected"
          style={{
            top: `${selectedRect.top}px`,
            left: `${selectedRect.left}px`,
            width: `${selectedRect.width}px`,
            height: `${selectedRect.height}px`,
          }}
        />
      )}

      {picking && hover && (
        <div
          class="mk-ngdt-highlight"
          style={{
            top: `${hover.rect.top}px`,
            left: `${hover.rect.left}px`,
            width: `${hover.rect.width}px`,
            height: `${hover.rect.height}px`,
          }}
        >
          <span class="mk-ngdt-highlight-label">{hover.label}</span>
        </div>
      )}
    </div>
  );
};
