import { t } from '@/core/i18n';
import { evalInInspectedWindow } from '@/core/inspected-eval';
import {
  expressionForEval,
  expressionForInspectElement,
  expressionForScopeProperties,
  expressionForScopeTree,
  expressionForSetValue,
} from '@/core/page-scripts';
import type {
  EvalResult,
  InspectElementResult,
  ScopePath,
  ScopePropertiesResult,
  ScopeTreeResult,
  SetValueResult,
} from '@/core/types';
import {
  diffTopLevelKeys,
  filterTopLevelKeys,
  toPlainJson,
} from '@/core/value-utils';

import styles from './scope-panel.module.css';
import { EvalBar } from '../ui/components/EvalBar';
import { RefreshIcon, TargetIcon } from '../ui/components/icons';
import { ScopeSection } from '../ui/components/ScopeSection';
import { ScopeTree } from '../ui/components/ScopeTree';
import shared from '../ui/styles/shared.module.css';

import { useCallback, useEffect, useRef, useState } from 'preact/hooks';

const AUTO_REFRESH_INTERVAL_MS = 1000;

export function ScopePanelApp() {
  const [treeResult, setTreeResult] = useState<ScopeTreeResult | null>(null);
  const [treeError, setTreeError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const [selectedId, setSelectedId] = useState<number | undefined>(undefined);
  const [properties, setProperties] = useState<ScopePropertiesResult | null>(
    null,
  );
  const [propertiesError, setPropertiesError] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState('');
  const [copied, setCopied] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);

  const prevPropertiesRef = useRef<ScopePropertiesResult | null>(null);
  const inFlightRef = useRef(false);
  const copyToastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const refreshTree = useCallback(async () => {
    const data = await evalInInspectedWindow<ScopeTreeResult>(
      expressionForScopeTree(),
    );
    setTreeResult(data);
    setTreeError(data.error ?? null);
  }, []);

  const refreshProperties = useCallback(async (id: number) => {
    const data = await evalInInspectedWindow<ScopePropertiesResult>(
      expressionForScopeProperties(id),
    );
    const prev = prevPropertiesRef.current;
    setHighlights(
      !data.error
        ? diffTopLevelKeys(prev?.properties, data.properties)
        : new Set(),
    );
    prevPropertiesRef.current = data;
    setProperties(data);
    setPropertiesError(data.error ?? null);
  }, []);

  const refreshAll = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setRefreshing(true);
    try {
      await refreshTree();
      if (selectedId !== undefined) await refreshProperties(selectedId);
    } catch (err) {
      setTreeError(err instanceof Error ? err.message : String(err));
    } finally {
      inFlightRef.current = false;
      setRefreshing(false);
    }
  }, [refreshTree, refreshProperties, selectedId]);

  // Intentionally run once on mount only — `refreshAll`'s identity changes with
  // `selectedId`, but re-running this effect on every selection is handled by
  // `handleSelect` itself, not this initial load.
  useEffect(() => {
    refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(refreshAll, AUTO_REFRESH_INTERVAL_MS);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoRefresh, refreshAll]);

  const handleSelect = useCallback(
    (id: number) => {
      setSelectedId(id);
      prevPropertiesRef.current = null;
      setInspectError(null);
      refreshProperties(id).catch((err) => {
        setPropertiesError(err instanceof Error ? err.message : String(err));
      });
    },
    [refreshProperties],
  );

  const commitEdit = useCallback(
    async (path: ScopePath, newValue: unknown) => {
      if (selectedId === undefined) return;
      try {
        const data = await evalInInspectedWindow<SetValueResult>(
          expressionForSetValue(selectedId, path, newValue),
        );
        if (data.error) {
          setPropertiesError(data.error);
        } else {
          setPropertiesError(null);
          await refreshProperties(selectedId);
        }
      } catch (err) {
        setPropertiesError(err instanceof Error ? err.message : String(err));
      }
    },
    [selectedId, refreshProperties],
  );

  const copyAsJson = useCallback(async (value: unknown) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(value, null, 2));
      setCopied(true);
      if (copyToastTimeoutRef.current)
        clearTimeout(copyToastTimeoutRef.current);
      copyToastTimeoutRef.current = setTimeout(() => {
        setCopied(false);
        copyToastTimeoutRef.current = null;
      }, 1500);
    } catch (err) {
      setPropertiesError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    return () => {
      if (copyToastTimeoutRef.current)
        clearTimeout(copyToastTimeoutRef.current);
    };
  }, []);

  const inspectInElements = useCallback(async () => {
    if (selectedId === undefined) return;
    try {
      const data = await evalInInspectedWindow<InspectElementResult>(
        expressionForInspectElement(selectedId),
      );
      setInspectError(data.found ? null : (data.error ?? t('inspectNotFound')));
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : String(err));
    }
  }, [selectedId]);

  const runEval = useCallback(
    async (
      expression: string,
      options: { commit: boolean },
    ): Promise<EvalResult> => {
      if (selectedId === undefined) {
        return { error: t('selectScopeFirstError') };
      }
      return evalInInspectedWindow<EvalResult>(
        expressionForEval(selectedId, expression, options.commit),
      );
    },
    [selectedId],
  );

  // A committed eval can be an assignment (`course.grade.name = "44"`) that really mutates
  // the scope — refresh the properties view so it's not left showing a stale snapshot.
  // `refreshProperties` has no internal try/catch (unlike the sidebar's equivalents), so a
  // real eval exception here would otherwise be an unhandled rejection the user never sees.
  const handleEvalCommitted = useCallback(() => {
    if (selectedId === undefined) return;
    refreshProperties(selectedId).catch((err) => {
      setPropertiesError(err instanceof Error ? err.message : String(err));
    });
  }, [selectedId, refreshProperties]);

  const filteredProperties =
    properties?.properties !== undefined
      ? filterTopLevelKeys(properties.properties, filter)
      : undefined;

  return (
    <div class={styles.root}>
      <div class={styles.sidebar}>
        <div class={styles.sidebarToolbar}>
          <button class={shared.btn} onClick={refreshAll} disabled={refreshing}>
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
            {t('labelAuto')}
          </label>
        </div>
        {treeError && (
          <div class={`${shared.banner} ${shared.bannerError}`}>
            {treeError}
          </div>
        )}
        {treeResult?.truncated && (
          <div class={`${shared.banner} ${shared.bannerError}`}>
            {t('treeTruncatedWarning')}
          </div>
        )}
        <ScopeTree
          root={treeResult?.root}
          selectedId={selectedId}
          onSelect={handleSelect}
        />
      </div>

      <div class={styles.main}>
        {selectedId === undefined ? (
          <div class={styles.placeholder}>{t('placeholderSelectScope')}</div>
        ) : (
          <>
            <div class={styles.mainToolbar}>
              <button class={shared.btn} onClick={inspectInElements}>
                <TargetIcon /> {t('btnInspectInElements')}
              </button>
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

            {inspectError && (
              <div class={`${shared.banner} ${shared.bannerError}`}>
                {inspectError}
              </div>
            )}
            {propertiesError && (
              <div class={`${shared.banner} ${shared.bannerError}`}>
                {propertiesError}
              </div>
            )}

            {filteredProperties !== undefined && (
              <ScopeSection
                title={t('scopeLabel', String(selectedId))}
                filteredProperties={filteredProperties}
                filterQuery={filter}
                copied={copied}
                onCopy={() => copyAsJson(toPlainJson(filteredProperties))}
                onCommit={commitEdit}
                highlightKeys={highlights}
              />
            )}

            <EvalBar
              placeholder={t('evalPlaceholderForScope', String(selectedId))}
              onEval={runEval}
              completionSource={properties?.properties}
              onCommitted={handleEvalCommitted}
            />
          </>
        )}
      </div>
    </div>
  );
}
