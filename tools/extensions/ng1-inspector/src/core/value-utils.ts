import type { SerializedSentinel, SerializedValue } from './types';

export function isSentinel(
  value: SerializedValue,
): value is SerializedSentinel {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    typeof (value as SerializedSentinel).__ng1_tag === 'string'
  );
}

/** Strips sentinel placeholders down to their display text so a value can round-trip through
 * `JSON.stringify`/`JSON.parse` for the raw-edit textarea. Lossy on purpose: editing raw JSON
 * is an escape hatch for plain data, not a way to recreate a function or a DOM reference. */
export function toPlainJson(value: SerializedValue): unknown {
  if (isSentinel(value)) return value.text;
  if (Array.isArray(value)) return value.map(toPlainJson);
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) out[key] = toPlainJson(v);
    return out;
  }
  return value;
}

/** Keeps only top-level keys matching `query` (case-insensitive substring) — a scope with
 * 50+ properties is as unreadable as a flat scope tree was, so filtering is the same fix. */
export function filterTopLevelKeys(
  value: SerializedValue,
  query: string,
): SerializedValue {
  const q = query.trim().toLowerCase();
  if (!q) return value;
  if (
    value === null ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    isSentinel(value)
  ) {
    return value;
  }
  const out: Record<string, SerializedValue> = {};
  for (const [key, v] of Object.entries(
    value as Record<string, SerializedValue>,
  )) {
    if (key.toLowerCase().includes(q)) out[key] = v;
  }
  return out;
}

/** Top-level key count of a (possibly already-filtered) scope object — used to tell
 * "filtered down to nothing" apart from "this scope genuinely has no properties". */
export function topLevelKeyCount(value: SerializedValue | undefined): number {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    isSentinel(value)
  ) {
    return 0;
  }
  return Object.keys(value).length;
}

/** Shallow diff of top-level keys between two serialized objects — which keys differ by
 * value identity/JSON shape, used to flash what just changed on auto-refresh. */
export function diffTopLevelKeys(
  prev: SerializedValue | undefined,
  next: SerializedValue,
): Set<string> {
  const changed = new Set<string>();
  if (
    next === null ||
    typeof next !== 'object' ||
    Array.isArray(next) ||
    isSentinel(next)
  ) {
    return changed;
  }
  const prevObj =
    prev &&
    typeof prev === 'object' &&
    !Array.isArray(prev) &&
    !isSentinel(prev)
      ? (prev as Record<string, SerializedValue>)
      : {};
  for (const [key, v] of Object.entries(
    next as Record<string, SerializedValue>,
  )) {
    if (key in prevObj && prevObj[key] === v) continue;
    if (
      !(key in prevObj) ||
      JSON.stringify(prevObj[key]) !== JSON.stringify(v)
    ) {
      changed.add(key);
    }
  }
  return changed;
}

/** Property names available at `path` inside a serialized scope-properties tree — the data
 * source for the Eval bar's autocomplete. Only walks plain objects (arrays/sentinels/
 * primitives have no dot-path-reachable named properties, matching real property access). */
export function completionKeysAt(
  value: SerializedValue,
  path: string[],
): string[] {
  let node: SerializedValue = value;
  for (const segment of path) {
    if (
      node === null ||
      typeof node !== 'object' ||
      Array.isArray(node) ||
      isSentinel(node)
    ) {
      return [];
    }
    node = (node as Record<string, SerializedValue>)[segment];
  }
  if (
    node === null ||
    typeof node !== 'object' ||
    Array.isArray(node) ||
    isSentinel(node)
  ) {
    return [];
  }
  return Object.keys(node as Record<string, SerializedValue>).sort();
}

/**
 * Parses a user-typed literal the way an editable field implies it should be interpreted
 * (mirrors how browser consoles read back edited values): bare `true`/`false`/`null`/
 * `undefined`, a numeric string, or otherwise the raw text as a plain string.
 */
export function parseLiteral(input: string): unknown {
  const trimmed = input.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;
  if (trimmed === 'undefined') return undefined;
  if (trimmed !== '' && !Number.isNaN(Number(trimmed))) return Number(trimmed);
  return input;
}
