import { t } from '@/core/i18n';
import { evalInInspectedWindow } from '@/core/inspected-eval';
import {
  expressionForElementScope,
  expressionForInspectElement,
  expressionForScopeProperties,
  expressionForSetValue,
  expressionForSiblingIds,
} from '@/core/page-scripts';
import type {
  ElementScopeResult,
  InspectElementResult,
  ScopePath,
  ScopePropertiesResult,
  SerializedValue,
  SetValueResult,
  SiblingIdsResult,
} from '@/core/types';
import {
  diffTopLevelKeys,
  filterTopLevelKeys,
  toPlainJson,
} from '@/core/value-utils';

import { BreadcrumbNav } from './BreadcrumbNav';
import styles from './sidebar.module.css';
import { CloseIcon, RefreshIcon, TargetIcon } from '../ui/components/icons';
import { ScopeSection } from '../ui/components/ScopeSection';
import shared from '../ui/styles/shared.module.css';

import { useCallback, useEffect, useRef, useState } from 'preact/hooks';

const AUTO_REFRESH_INTERVAL_MS = 1000;
const AUTO_REFRESH_STORAGE_KEY = 'ng1-inspector:autoRefresh';

function readStoredAutoRefresh(): boolean {
  try {
    const stored = localStorage.getItem(AUTO_REFRESH_STORAGE_KEY);
    return stored === null ? true : stored === 'true';
  } catch {
    return true;
  }
}

export function SidebarApp() {
  const [result, setResult] = useState<ElementScopeResult | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefreshState] = useState(readStoredAutoRefresh);
  const [editError, setEditError] = useState<string | null>(null);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('');
  const [scopeHighlights, setScopeHighlights] = useState<Set<string>>(
    new Set(),
  );
  const [isolateHighlights, setIsolateHighlights] = useState<Set<string>>(
    new Set(),
  );
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  // When set, the main scope section previews this scope's properties instead of the
  // directly-selected element's own scope — reached via the breadcrumb (an ancestor, or a
  // sibling picked from its menu).
  const [pinnedId, setPinnedId] = useState<number | undefined>(undefined);
  const [pinnedProperties, setPinnedProperties] = useState<
    SerializedValue | undefined
  >(undefined);
  const [pinnedAncestorIds, setPinnedAncestorIds] = useState<number[]>([]);
  const [pinnedError, setPinnedError] = useState<string | null>(null);
  const [pinnedHighlights, setPinnedHighlights] = useState<Set<string>>(
    new Set(),
  );

  const prevResultRef = useRef<ElementScopeResult | null>(null);
  const prevPinnedPropertiesRef = useRef<SerializedValue | undefined>(
    undefined,
  );
  const inFlightRef = useRef(false);
  const pinnedInFlightRef = useRef(false);
  const copyToastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const setAutoRefresh = useCallback((value: boolean) => {
    setAutoRefreshState(value);
    try {
      localStorage.setItem(AUTO_REFRESH_STORAGE_KEY, String(value));
    } catch {
      // best-effort only
    }
  }, []);

  const refresh = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setRefreshing(true);
    try {
      const data = await evalInInspectedWindow<ElementScopeResult>(
        expressionForElementScope(),
      );
      const prev = prevResultRef.current;

      // Only flash values as "changed" when it's the same scope as last time — switching to
      // a different element shouldn't make its whole scope look like it just changed.
      setScopeHighlights(
        data.scope && prev?.scope?.id === data.scope.id
          ? diffTopLevelKeys(prev.scope.properties, data.scope.properties)
          : new Set(),
      );
      setIsolateHighlights(
        data.isolateScope && prev?.isolateScope?.id === data.isolateScope.id
          ? diffTopLevelKeys(
              prev.isolateScope.properties,
              data.isolateScope.properties,
            )
          : new Set(),
      );

      prevResultRef.current = data;
      setResult(data);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err));
    } finally {
      inFlightRef.current = false;
      setRefreshing(false);
    }
  }, []);

  const refreshPinned = useCallback(async (id: number) => {
    if (pinnedInFlightRef.current) return;
    pinnedInFlightRef.current = true;
    try {
      const data = await evalInInspectedWindow<ScopePropertiesResult>(
        expressionForScopeProperties(id),
      );
      if (data.error) {
        setPinnedError(data.error);
      } else {
        setPinnedError(null);
        setPinnedHighlights(
          diffTopLevelKeys(prevPinnedPropertiesRef.current, data.properties),
        );
        prevPinnedPropertiesRef.current = data.properties;
        setPinnedProperties(data.properties);
        setPinnedAncestorIds(data.ancestorIds ?? []);
      }
    } catch (err) {
      setPinnedError(err instanceof Error ? err.message : String(err));
    } finally {
      pinnedInFlightRef.current = false;
    }
  }, []);

  // Re-running the selection-change listener's handler also drops any pinned preview —
  // picking a new element in the Elements panel is a clear signal to go back to following it.
  const handleSelectionChanged = useCallback(() => {
    setPinnedId(undefined);
    setInspectError(null);
    refresh();
  }, [refresh]);

  // The Elements panel keeps `$0` pointed at whatever's selected, so re-running the same
  // eval on selection change is enough to follow it — no message passing needed.
  useEffect(() => {
    handleSelectionChanged();
    chrome.devtools.panels.elements.onSelectionChanged.addListener(
      handleSelectionChanged,
    );
    return () =>
      chrome.devtools.panels.elements.onSelectionChanged.removeListener(
        handleSelectionChanged,
      );
  }, [handleSelectionChanged]);

  const tick = useCallback(() => {
    refresh();
    if (pinnedId !== undefined) refreshPinned(pinnedId);
  }, [refresh, refreshPinned, pinnedId]);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(tick, AUTO_REFRESH_INTERVAL_MS);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoRefresh, tick]);

  const selectScope = useCallback(
    (id: number) => {
      setInspectError(null);
      if (id === result?.scope?.id) {
        // Jumping back to the directly-selected element's own entry goes back to following
        // it live instead of previewing a fixed snapshot.
        setPinnedId(undefined);
        return;
      }
      setPinnedId(id);
      prevPinnedPropertiesRef.current = undefined;
      refreshPinned(id);
    },
    [result?.scope?.id, refreshPinned],
  );

  const loadSiblings = useCallback(async (id: number) => {
    const data = await evalInInspectedWindow<SiblingIdsResult>(
      expressionForSiblingIds(id),
    );
    if (data.error) throw new Error(data.error);
    return data.ids ?? [];
  }, []);

  const commitEdit = useCallback(
    async (scopeId: number, path: ScopePath, newValue: unknown) => {
      try {
        const data = await evalInInspectedWindow<SetValueResult>(
          expressionForSetValue(scopeId, path, newValue),
        );
        if (data.error) {
          setEditError(data.error);
        } else {
          setEditError(null);
          // Refresh whichever section was actually edited — not just "a pin happens to be
          // active": the isolate-scope section is always live (never pinned), so editing it
          // while a breadcrumb item is pinned must still refresh `result`, not the unrelated
          // pinned scope (which would otherwise leave the isolate section stale).
          if (scopeId === pinnedId) await refreshPinned(pinnedId);
          else await refresh();
        }
      } catch (err) {
        setEditError(err instanceof Error ? err.message : String(err));
      }
    },
    [refresh, refreshPinned, pinnedId],
  );

  const copyAsJson = useCallback(
    async (label: string, value: SerializedValue) => {
      try {
        await navigator.clipboard.writeText(
          JSON.stringify(toPlainJson(value), null, 2),
        );
        setCopiedLabel(label);
        if (copyToastTimeoutRef.current) {
          clearTimeout(copyToastTimeoutRef.current);
        }
        copyToastTimeoutRef.current = setTimeout(() => {
          setCopiedLabel((current) => (current === label ? null : current));
          copyToastTimeoutRef.current = null;
        }, 1500);
      } catch (err) {
        setEditError(err instanceof Error ? err.message : String(err));
      }
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (copyToastTimeoutRef.current) {
        clearTimeout(copyToastTimeoutRef.current);
      }
    };
  }, []);

  const hasAnyScope = Boolean(result?.scope || result?.isolateScope);

  const isPinned = pinnedId !== undefined;
  const activeScopeId = isPinned ? pinnedId : result?.scope?.id;
  const activeProperties = isPinned
    ? pinnedProperties
    : result?.scope?.properties;
  const activeAncestorIds = isPinned
    ? pinnedAncestorIds
    : (result?.scope?.ancestorIds ?? []);
  const activeHighlights = isPinned ? pinnedHighlights : scopeHighlights;
  const activeError = isPinned ? pinnedError : null;

  const breadcrumbChain =
    activeScopeId !== undefined
      ? [...activeAncestorIds].reverse().concat(activeScopeId)
      : [];

  const inspectInElements = useCallback(async () => {
    if (activeScopeId === undefined) return;
    try {
      const data = await evalInInspectedWindow<InspectElementResult>(
        expressionForInspectElement(activeScopeId),
      );
      setInspectError(data.found ? null : (data.error ?? t('inspectNotFound')));
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : String(err));
    }
  }, [activeScopeId]);

  // Computed once per section so "Copy" and the property view agree on what the filter
  // narrowed down to — copying should match what's on screen, not silently ignore it.
  const filteredScope =
    activeProperties !== undefined
      ? filterTopLevelKeys(activeProperties, filter)
      : undefined;
  const filteredIsolate = result?.isolateScope
    ? filterTopLevelKeys(result.isolateScope.properties, filter)
    : undefined;

  return (
    <div class={styles.root}>
      <div class={styles.toolbar}>
        <button class={shared.btn} onClick={refresh} disabled={refreshing}>
          <span class={refreshing ? styles.spin : ''}>
            <RefreshIcon />
          </span>{' '}
          {t('btnRefresh')}
        </button>
        <label class={shared.checkbox}>
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(event) =>
              setAutoRefresh((event.target as HTMLInputElement).checked)
            }
          />
          {t('labelAutoRefresh')}
        </label>
        <input
          class={styles.filterInput}
          type="text"
          placeholder={t('placeholderFilterKeys')}
          value={filter}
          onInput={(event) =>
            setFilter((event.target as HTMLInputElement).value)
          }
        />
      </div>

      {breadcrumbChain.length > 1 && (
        <div class={styles.breadcrumbRow}>
          <BreadcrumbNav
            chain={breadcrumbChain}
            activeId={activeScopeId}
            onSelect={selectScope}
            loadSiblings={loadSiblings}
          />
          {isPinned && (
            <button
              class={styles.breadcrumbInspectBtn}
              title={t('titleInspectInElements')}
              onClick={inspectInElements}
            >
              <TargetIcon /> {t('btnInspectInElements')}
            </button>
          )}
        </div>
      )}

      {loadError && (
        <div class={`${shared.banner} ${shared.bannerError}`}>{loadError}</div>
      )}
      {result?.error && (
        <div class={`${shared.banner} ${shared.bannerError}`}>
          {result.error}
        </div>
      )}
      {activeError && (
        <div class={`${shared.banner} ${shared.bannerError}`}>
          {activeError}
        </div>
      )}
      {inspectError && (
        <div class={`${shared.banner} ${shared.bannerError}`}>
          {inspectError}
        </div>
      )}
      {editError && (
        <div class={`${shared.banner} ${shared.bannerError}`}>
          {editError}
          <span
            class={shared.bannerDismiss}
            role="button"
            tabIndex={0}
            title={t('titleDismiss')}
            onClick={() => setEditError(null)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setEditError(null);
              }
            }}
          >
            <CloseIcon />
          </span>
        </div>
      )}

      {activeScopeId !== undefined && filteredScope !== undefined && (
        <ScopeSection
          title={t('scopeLabel', String(activeScopeId))}
          badge={isPinned ? t('badgePreviewing') : undefined}
          filteredProperties={filteredScope}
          filterQuery={filter}
          copied={copiedLabel === 'scope'}
          onCopy={() => copyAsJson('scope', filteredScope)}
          onCommit={(path, newValue) =>
            commitEdit(activeScopeId, path, newValue)
          }
          highlightKeys={activeHighlights}
        />
      )}

      {result?.isolateScope && filteredIsolate !== undefined && (
        <ScopeSection
          title={t('isolateScopeLabel', String(result.isolateScope.id))}
          badge={t('badgeIsolate')}
          filteredProperties={filteredIsolate}
          filterQuery={filter}
          copied={copiedLabel === 'isolate'}
          onCopy={() => copyAsJson('isolate', filteredIsolate)}
          onCommit={(path, newValue) =>
            commitEdit(result.isolateScope!.id, path, newValue)
          }
          highlightKeys={isolateHighlights}
        />
      )}

      {!hasAnyScope && !result?.error && !loadError && (
        <div class={shared.emptyState}>{t('emptyNoScopeData')}</div>
      )}
    </div>
  );
}
