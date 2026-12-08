import { t } from '@/core/i18n';
import type { EvalResult, SerializedValue } from '@/core/types';
import { completionKeysAt } from '@/core/value-utils';

import { PlayIcon } from './icons';
import { ValueView } from './ValueView';
import styles from '../styles/shared.module.css';

import { useCallback, useEffect, useRef, useState } from 'preact/hooks';

interface EvalBarProps {
  disabled?: boolean;
  placeholder?: string;
  /** `commit` is true only for an explicit Enter/Run/history-click, never for the live,
   * debounced preview — the caller should skip triggering a digest on the inspected page
   * unless `commit` is true (previews only ever evaluate non-side-effecting expressions
   * anyway, so there's nothing a digest would usefully re-render, and running one on every
   * keystroke pause would needlessly re-run every watcher on the page). */
  onEval: (
    expression: string,
    options: { commit: boolean },
  ) => Promise<EvalResult>;
  /** The currently-active scope's properties — used only client-side to compute
   * autocomplete suggestions (no extra eval round-trip per keystroke). */
  completionSource?: SerializedValue;
  /** Fired after a *committed* eval (Enter/Run/history-click) finishes, success or not —
   * an expression like `course.grade.name = "44"` really does mutate the scope, so the
   * caller should re-fetch properties to show it. Not fired for the live, debounced preview
   * (which would otherwise refetch on every keystroke pause while the user is still typing). */
  onCommitted?: () => void;
}

const HISTORY_LIMIT = 10;
const PREVIEW_DEBOUNCE_MS = 300;
const COMPLETION_LIMIT = 20;

/** Splits trailing `foo.bar.ba` off the end of an input into a base path (`['foo', 'bar']`)
 * to look up and a partial last segment (`'ba'`) to filter by — the piece autocomplete can
 * offer to complete. Returns null when the input doesn't end in an identifier/dot-chain at
 * all (e.g. it ends in `)` or a space), since there's nothing sensible to complete there. */
function parseTrailingPath(
  text: string,
): { basePath: string[]; partial: string } | null {
  const match = /([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*\.?)$/.exec(text);
  if (!match) return null;
  const chain = match[1];
  if (chain.endsWith('.')) {
    return { basePath: chain.slice(0, -1).split('.'), partial: '' };
  }
  const segments = chain.split('.');
  return { basePath: segments.slice(0, -1), partial: segments.at(-1)! };
}

/** Whether `text` ends with an open (unterminated) string literal — a naive scan, but enough
 * to stop autocomplete from treating the tail of `name = "te` as the bare identifier `te`
 * and suggesting unrelated property names while the user is still typing a string value. */
function endsInsideStringLiteral(text: string): boolean {
  let quote: string | null = null;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote) {
      if (char === '\\') {
        i++; // skip the escaped character
      } else if (char === quote) {
        quote = null;
      }
    } else if (char === '"' || char === "'" || char === '`') {
      quote = char;
    }
  }
  return quote !== null;
}

/** Rough heuristic for "this expression might mutate something" — a top-level-ish
 * assignment (`=`, but not `==`/`!=`/`<=`/`>=`) or anything that looks like a function call
 * (an identifier/`]`/`)` immediately followed by `(`, as opposed to `(` used for grouping).
 * `scope.$eval` doesn't distinguish reads from writes — it really performs an assignment or
 * calls a method — so the live, debounced preview must never run one of these just because
 * the user paused mid-typing. Only an explicit commit (Enter/Run) should. */
function looksSideEffecting(expression: string): boolean {
  if (/[^=!<>]=(?!=)/.test(expression)) return true;
  if (/[\w$\]]\s*\(/.test(expression)) return true;
  return false;
}

/** Text input that runs an arbitrary Angular expression via `scope.$eval` against whichever
 * scope the caller currently has selected, and renders the result the same way every other
 * value in this extension is rendered (read-only — this isn't an editable field).
 *
 * Also shows a live, debounced preview of whatever's currently typed — console-style — so
 * you see the value *before* pressing Enter; Enter/Run additionally logs it to history. */
export function EvalBar({
  disabled,
  placeholder,
  onEval,
  completionSource,
  onCommitted,
}: EvalBarProps) {
  const [expression, setExpression] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [hasResult, setHasResult] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [result, setResult] = useState<SerializedValue | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  // Console-style history browsing: -1 means "not browsing" (the input holds whatever the
  // user actually typed). `draftRef` remembers that in-progress typing so ArrowDown can hand
  // it back once you've paged past the most recent history entry.
  const [historyIndex, setHistoryIndex] = useState(-1);
  const draftRef = useRef('');

  // Autocomplete: `completionIndex` is the highlighted suggestion (-1 = none); dismissing
  // with Escape hides suggestions until the input changes again.
  const [completionIndex, setCompletionIndex] = useState(0);
  const [completionsDismissed, setCompletionsDismissed] = useState(false);

  // Guards against a slow/stale eval (e.g. a debounced preview from a few keystrokes ago)
  // overwriting the result for whatever's currently typed once it finally resolves.
  const latestRequestRef = useRef('');
  // Tracks the last *committed* (Enter/Run/history-click) expression so the debounce effect
  // below doesn't immediately re-run an identical, redundant preview right after a commit.
  const lastCommittedRef = useRef<string | undefined>(undefined);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const parsedPath = endsInsideStringLiteral(expression)
    ? null
    : parseTrailingPath(expression);
  const allCandidates = parsedPath
    ? completionKeysAt(completionSource ?? null, parsedPath.basePath).filter(
        (key) => key.startsWith(parsedPath!.partial),
      )
    : [];
  // Nothing left to offer once the only match is exactly what's already typed.
  const candidates =
    completionsDismissed ||
    (allCandidates.length === 1 && allCandidates[0] === parsedPath?.partial)
      ? []
      : allCandidates.slice(0, COMPLETION_LIMIT);
  const activeCompletionIndex = Math.min(
    completionIndex,
    candidates.length - 1,
  );
  const isUnsafeToPreview = looksSideEffecting(expression.trim());

  const evaluate = useCallback(
    async (expr: string, options: { commit: boolean }) => {
      const trimmed = expr.trim();
      if (!trimmed || disabled) return;
      latestRequestRef.current = trimmed;
      if (options.commit) setRunning(true);
      try {
        const res = await onEval(trimmed, { commit: options.commit });
        if (latestRequestRef.current !== trimmed) return; // superseded, drop it
        setHasResult(true);
        setIsPreview(!options.commit);
        if (res.error) {
          setError(res.error);
          setResult(undefined);
        } else {
          setError(undefined);
          setResult(res.value);
        }
        if (options.commit) {
          lastCommittedRef.current = trimmed;
          setHistory((prev) =>
            [trimmed, ...prev.filter((h) => h !== trimmed)].slice(
              0,
              HISTORY_LIMIT,
            ),
          );
          setHistoryIndex(-1);
        }
      } catch (err) {
        if (latestRequestRef.current !== trimmed) return;
        setHasResult(true);
        setIsPreview(!options.commit);
        setResult(undefined);
        setError(err instanceof Error ? err.message : String(err));
        if (options.commit) lastCommittedRef.current = trimmed;
      } finally {
        if (options.commit) {
          setRunning(false);
          onCommitted?.();
        }
      }
    },
    [disabled, onEval, onCommitted],
  );

  // Live preview: re-evaluate (without committing) a short pause after the input changes,
  // for any reason — typing, or landing on a history entry via ArrowUp/ArrowDown.
  useEffect(() => {
    const trimmed = expression.trim();
    if (!trimmed) {
      latestRequestRef.current = '';
      setHasResult(false);
      setResult(undefined);
      setError(undefined);
      return;
    }
    if (trimmed === lastCommittedRef.current) return;
    if (looksSideEffecting(trimmed)) return;
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      void evaluate(trimmed, { commit: false });
    }, PREVIEW_DEBOUNCE_MS);
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [expression, evaluate]);

  function run(expr: string) {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    void evaluate(expr, { commit: true });
  }

  function updateExpression(value: string) {
    setHistoryIndex(-1);
    setCompletionIndex(0);
    setCompletionsDismissed(false);
    setExpression(value);
  }

  function applyCompletion(candidate: string) {
    if (!parsedPath) return;
    const replaced =
      expression.slice(0, expression.length - parsedPath.partial.length) +
      candidate;
    setCompletionsDismissed(true);
    setExpression(replaced);
  }

  /** `direction` is +1 for ArrowUp (older) and -1 for ArrowDown (newer, then back to draft). */
  function navigateHistory(direction: 1 | -1) {
    setCompletionIndex(0);
    setCompletionsDismissed(false);
    if (direction > 0) {
      const next = historyIndex + 1;
      if (next >= history.length) return;
      if (historyIndex === -1) draftRef.current = expression;
      setHistoryIndex(next);
      setExpression(history[next]);
    } else {
      if (historyIndex <= 0) {
        if (historyIndex === -1) return;
        setHistoryIndex(-1);
        setExpression(draftRef.current);
        return;
      }
      const next = historyIndex - 1;
      setHistoryIndex(next);
      setExpression(history[next]);
    }
  }

  return (
    <div class={styles.evalBar}>
      <div class={styles.evalRow}>
        <div class={styles.evalInputWrap}>
          <input
            class={styles.evalInput}
            type="text"
            placeholder={t(
              'evalPlaceholderWithHistory',
              placeholder ?? t('evalPlaceholderDefault'),
            )}
            title={t('evalInputTitle')}
            value={expression}
            disabled={disabled}
            onInput={(event) =>
              updateExpression((event.target as HTMLInputElement).value)
            }
            onKeyDown={(event) => {
              if (candidates.length > 0 && activeCompletionIndex >= 0) {
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  setCompletionIndex(
                    (activeCompletionIndex + 1) % candidates.length,
                  );
                  return;
                }
                if (event.key === 'ArrowUp') {
                  event.preventDefault();
                  setCompletionIndex(
                    (activeCompletionIndex - 1 + candidates.length) %
                      candidates.length,
                  );
                  return;
                }
                if (event.key === 'Tab' || event.key === 'Enter') {
                  event.preventDefault();
                  applyCompletion(candidates[activeCompletionIndex]);
                  return;
                }
                if (event.key === 'Escape') {
                  event.preventDefault();
                  setCompletionsDismissed(true);
                  return;
                }
              }
              if (event.key === 'Enter') run(expression);
              else if (event.key === 'ArrowUp') {
                event.preventDefault();
                navigateHistory(1);
              } else if (event.key === 'ArrowDown') {
                event.preventDefault();
                navigateHistory(-1);
              }
            }}
          />
          {candidates.length > 0 && (
            <div class={styles.evalCompletions} role="listbox">
              {candidates.map((candidate, index) => (
                <span
                  key={candidate}
                  class={`${styles.evalCompletionItem} ${index === activeCompletionIndex ? styles.evalCompletionItemActive : ''}`}
                  role="option"
                  aria-selected={index === activeCompletionIndex}
                  onMouseDown={(event) => {
                    // mousedown (not click) so this fires before the input's blur.
                    event.preventDefault();
                    applyCompletion(candidate);
                  }}
                  onMouseEnter={() => setCompletionIndex(index)}
                >
                  {candidate}
                </span>
              ))}
            </div>
          )}
        </div>
        <button
          class={styles.btn}
          disabled={disabled || running || !expression.trim()}
          onClick={() => run(expression)}
        >
          <PlayIcon /> {t('btnRun')}
        </button>
      </div>

      {history.length > 0 && (
        <div class={styles.evalHistory}>
          {history.map((item) => (
            <span
              key={item}
              class={styles.evalHistoryItem}
              title={item}
              role="button"
              tabIndex={0}
              onClick={() => {
                updateExpression(item);
                run(item);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  updateExpression(item);
                  run(item);
                }
              }}
            >
              {item}
            </span>
          ))}
        </div>
      )}

      {isUnsafeToPreview && (
        <div class={styles.evalHint}>{t('evalUnsafeHint')}</div>
      )}
      {hasResult && !(isUnsafeToPreview && isPreview) && (
        <div
          class={
            isPreview
              ? `${styles.evalResult} ${styles.evalResultPreview}`
              : styles.evalResult
          }
        >
          {isPreview && (
            <span class={styles.evalPreviewTag}>{t('evalPreviewTag')}</span>
          )}
          {error ? (
            <span class={styles.evalError}>{error}</span>
          ) : (
            <ValueView value={result} depth={0} path={[]} />
          )}
        </div>
      )}
    </div>
  );
}
