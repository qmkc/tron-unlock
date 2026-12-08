import { t } from '@/core/i18n';
import type { ScopePath, SerializedValue } from '@/core/types';
import { isSentinel, parseLiteral, toPlainJson } from '@/core/value-utils';

import { ChevronIcon, PencilIcon } from './icons';
import styles from '../styles/shared.module.css';

import { useEffect, useRef, useState } from 'preact/hooks';

interface ValueViewProps {
  value: SerializedValue;
  depth?: number;
  path?: ScopePath;
  editable?: boolean;
  onCommit?: (path: ScopePath, newValue: unknown) => void;
  /** Top-level keys to flash-highlight once (e.g. values that just changed on auto-refresh) — only applied at depth 0. */
  highlightKeys?: Set<string>;
}

function typeLabel(value: SerializedValue): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function literalForEditing(value: SerializedValue): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  return String(value);
}

interface EditablePrimitiveProps {
  value: string | number | boolean | null | undefined;
  className: string;
  display: string;
  path: ScopePath;
  onCommit: (path: ScopePath, newValue: unknown) => void;
}

/** Click to edit; Enter, blur, or clicking elsewhere all apply the edit (Escape is the only
 * way to back out without writing anything) — a `handled` guard stops blur from re-applying
 * after Enter/Escape already settled it. */
function EditablePrimitive({
  value,
  className,
  display,
  path,
  onCommit,
}: EditablePrimitiveProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const handled = useRef(false);

  function startEditing() {
    handled.current = false;
    setDraft(literalForEditing(value));
    setEditing(true);
  }
  function commit() {
    if (handled.current) return;
    handled.current = true;
    onCommit(path, parseLiteral(draft));
    setEditing(false);
  }
  function cancel() {
    if (handled.current) return;
    handled.current = true;
    setEditing(false);
  }

  if (editing) {
    return (
      <input
        autoFocus
        class={styles.valEditInput}
        value={draft}
        onInput={(event) => setDraft((event.target as HTMLInputElement).value)}
        onBlur={commit}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === 'Enter') commit();
          else if (event.key === 'Escape') cancel();
        }}
        onClick={(event) => event.stopPropagation()}
      />
    );
  }

  return (
    <span
      class={`${className} ${styles.valEditable}`}
      title={t('titleClickToEdit')}
      role="button"
      tabIndex={0}
      onClick={(event) => {
        event.stopPropagation();
        startEditing();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          startEditing();
        }
      }}
    >
      {display}
    </span>
  );
}

interface EditableBooleanProps {
  value: boolean;
  path: ScopePath;
  onCommit: (path: ScopePath, newValue: unknown) => void;
}

function EditableBoolean({ value, path, onCommit }: EditableBooleanProps) {
  return (
    <label
      class={styles.valBoolEditable}
      onClick={(event) => event.stopPropagation()}
    >
      <input
        type="checkbox"
        checked={value}
        onChange={(event) =>
          onCommit(path, (event.target as HTMLInputElement).checked)
        }
      />
      <span class={styles.valBoolean}>{String(value)}</span>
    </label>
  );
}

interface RawEditButtonProps {
  onActivate: () => void;
}

/** Entry point into `RawJsonEditor`, offered next to every editable value (not just
 * objects/arrays) so a field can be retyped to any JSON value regardless of its current
 * type — e.g. turning a boolean into the string `"test"`, `null`, or back to a number. */
function RawEditButton({ onActivate }: RawEditButtonProps) {
  return (
    <span
      class={styles.valRawBtn}
      title={t('titleEditRawJson')}
      role="button"
      tabIndex={0}
      onClick={(event) => {
        event.stopPropagation();
        onActivate();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          onActivate();
        }
      }}
    >
      <PencilIcon />
    </span>
  );
}

interface RawJsonEditorProps {
  value: SerializedValue;
  path: ScopePath;
  onCommit: (path: ScopePath, newValue: unknown) => void;
  onDone: () => void;
}

/** A JSON textarea for replacing a whole object/array at once — the escape hatch for edits
 * `$eval`-style field clicking can't express (reordering keys, pasting a whole payload, …). */
function RawJsonEditor({ value, path, onCommit, onDone }: RawJsonEditorProps) {
  const [draft, setDraft] = useState(() =>
    JSON.stringify(toPlainJson(value), null, 2),
  );
  const [invalid, setInvalid] = useState(false);
  const handled = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function commit() {
    if (handled.current) return;
    try {
      const parsed = JSON.parse(draft);
      handled.current = true;
      onCommit(path, parsed);
      onDone();
    } catch {
      setInvalid(true);
    }
  }
  function cancel() {
    if (handled.current) return;
    handled.current = true;
    onDone();
  }

  // A failed commit from `onBlur` leaves the textarea unfocused right when the user most
  // needs to fix what they just typed — pull focus back so they can correct it in place.
  useEffect(() => {
    if (invalid) textareaRef.current?.focus();
  }, [invalid]);

  return (
    <span class={styles.valContainer}>
      <textarea
        autoFocus
        ref={textareaRef}
        class={`${styles.valRawInput} ${invalid ? styles.valRawInputError : ''}`}
        value={draft}
        onInput={(event) => {
          setInvalid(false);
          setDraft((event.target as HTMLTextAreaElement).value);
        }}
        onBlur={commit}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === 'Escape') cancel();
          else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey))
            commit();
        }}
      />
      {invalid && <div class={styles.valRawError}>{t('invalidJsonHint')}</div>}
    </span>
  );
}

export function ValueView({
  value,
  depth = 0,
  path = [],
  editable = false,
  onCommit,
  highlightKeys,
}: ValueViewProps) {
  const [collapsed, setCollapsed] = useState(depth > 1);
  const [rawEditing, setRawEditing] = useState(false);

  const canEdit = editable && !!onCommit && path.length > 0;

  // Checked before any type dispatch below so raw-JSON editing works for every editable
  // value, not just objects/arrays — `toPlainJson`/`JSON.parse` don't care what the value
  // used to be, so this is also how a primitive gets to become any other JSON type.
  if (rawEditing && canEdit) {
    return (
      <RawJsonEditor
        value={value}
        path={path}
        onCommit={onCommit!}
        onDone={() => setRawEditing(false)}
      />
    );
  }

  if (isSentinel(value)) {
    return <span class={styles.valSentinel}>{value.text}</span>;
  }

  if (value === null || value === undefined) {
    const display = value === null ? 'null' : 'undefined';
    const className = value === null ? styles.valNull : styles.valUndefined;
    if (!canEdit) return <span class={className}>{display}</span>;
    return (
      <span class={styles.valContainer}>
        <EditablePrimitive
          value={value}
          className={className}
          display={display}
          path={path}
          onCommit={onCommit!}
        />
        <RawEditButton onActivate={() => setRawEditing(true)} />
      </span>
    );
  }

  const type = typeof value;
  if (type === 'boolean') {
    if (!canEdit) return <span class={styles.valBoolean}>{String(value)}</span>;
    return (
      <span class={styles.valContainer}>
        <EditableBoolean
          value={value as boolean}
          path={path}
          onCommit={onCommit!}
        />
        <RawEditButton onActivate={() => setRawEditing(true)} />
      </span>
    );
  }
  if (type === 'string' || type === 'number') {
    const className = type === 'string' ? styles.valString : styles.valNumber;
    const display = type === 'string' ? `"${value}"` : String(value);
    if (!canEdit) return <span class={className}>{display}</span>;
    return (
      <span class={styles.valContainer}>
        <EditablePrimitive
          value={value as string | number}
          className={className}
          display={display}
          path={path}
          onCommit={onCommit!}
        />
        <RawEditButton onActivate={() => setRawEditing(true)} />
      </span>
    );
  }

  const isArray = Array.isArray(value);
  const entries: Array<[string, SerializedValue]> = isArray
    ? (value as SerializedValue[]).map((v, i) => [String(i), v])
    : Object.entries(value as Record<string, SerializedValue>);

  if (entries.length === 0 && !canEdit) {
    return <span class={styles.valEmpty}>{isArray ? '[]' : '{}'}</span>;
  }

  return (
    <span class={styles.valContainer}>
      <span
        class={
          entries.length > 0
            ? styles.valToggle
            : `${styles.valToggle} ${styles.valToggleStatic}`
        }
        role="button"
        tabIndex={entries.length > 0 ? 0 : -1}
        onClick={() => setCollapsed((c) => !c)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setCollapsed((c) => !c);
          }
        }}
      >
        {entries.length > 0 && <ChevronIcon collapsed={collapsed} />}
        {entries.length === 0 && (isArray ? '[]' : '{}')}{' '}
        {entries.length > 0 &&
          (isArray ? `Array(${entries.length})` : typeLabel(value))}
      </span>
      {canEdit && <RawEditButton onActivate={() => setRawEditing(true)} />}
      {!collapsed && entries.length > 0 && (
        <div class={styles.valEntries}>
          {entries.map(([key, v]) => (
            <div
              class={`${styles.valEntry} ${depth === 0 && highlightKeys?.has(key) ? styles.valEntryFlash : ''}`}
              key={key}
            >
              <span class={styles.valKey}>{key}:</span>{' '}
              <ValueView
                value={v}
                depth={depth + 1}
                path={[...path, isArray ? Number(key) : key]}
                editable={editable}
                onCommit={onCommit}
                highlightKeys={highlightKeys}
              />
            </div>
          ))}
        </div>
      )}
    </span>
  );
}
