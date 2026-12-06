import { angular } from '@/utils';

export interface AngularScopeHandle {
  scope: any;
  isolateScope: any | null;
  element: Element;
}

/**
 * jqLite's `.scope()`/`.isolateScope()` already climb ancestors via
 * `inheritedData`, but we still walk `parentElement` ourselves as a safety
 * net for wrappers where that lookup comes back empty on the exact node
 * (e.g. a transcluded text/comment-anchored element).
 */
export const getScopeAt = async (
  el: Element,
): Promise<AngularScopeHandle | null> => {
  const ng = await angular.catch(() => undefined);
  const wrap = ng?.element;
  if (!wrap) return null;

  let node: Element | null = el;
  while (node) {
    const $el = wrap(node);
    const scope = $el.scope?.();
    if (scope) {
      return {
        scope,
        isolateScope: $el.isolateScope?.() ?? null,
        element: node,
      };
    }
    node = node.parentElement;
  }
  return null;
};

export type JSType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'null'
  | 'undefined'
  | 'function'
  | 'array'
  | 'date'
  | 'object';

export const classify = (value: unknown): JSType => {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (Array.isArray(value)) return 'array';
  if (value instanceof Date) return 'date';
  const type = typeof value;
  if (type === 'function') return 'function';
  if (type === 'object') return 'object';
  return type as JSType;
};

export const hasChildren = (type: JSType) =>
  type === 'array' || type === 'object';

export const isEditable = (type: JSType) =>
  type === 'string' ||
  type === 'number' ||
  type === 'boolean' ||
  type === 'null' ||
  type === 'undefined';

export const previewValue = (value: unknown, type: JSType): string => {
  switch (type) {
    case 'string':
      return JSON.stringify(value);
    case 'function':
      return `ƒ ${(value as (...args: unknown[]) => unknown).name || 'anonymous'}()`;
    case 'array':
      return `Array(${(value as unknown[]).length})`;
    case 'date':
      return (value as Date).toISOString();
    case 'object': {
      const ctorName = (value as { constructor?: { name?: string } })
        ?.constructor?.name;
      return ctorName && ctorName !== 'Object' ? ctorName : '{…}';
    }
    default:
      return String(value);
  }
};

export interface ScopeEntry {
  key: string;
  value: unknown;
  type: JSType;
}

/** Angular's own bookkeeping keys - never useful to inspect/edit, and `$parent`/`$root` would make every node tree infinitely walkable upward. */
const isInternalKey = (key: string) =>
  key.startsWith('$$') ||
  key === '$parent' ||
  key === '$root' ||
  key === 'this';

export const topLevelEntries = (scope: Record<string, unknown>): ScopeEntry[] =>
  Object.keys(scope)
    .filter((key) => !isInternalKey(key))
    .sort()
    .map((key) => {
      const value = scope[key];
      return { key, value, type: classify(value) };
    });

export const childEntries = (value: unknown): ScopeEntry[] => {
  const type = classify(value);

  if (type === 'array') {
    return (value as unknown[]).map((item, index) => ({
      key: String(index),
      value: item,
      type: classify(item),
    }));
  }

  if (type === 'object') {
    return Object.keys(value as object)
      .filter((key) => !isInternalKey(key))
      .map((key) => {
        const child = (value as Record<string, unknown>)[key];
        return { key, value: child, type: classify(child) };
      });
  }

  return [];
};

export type ScopePath = (string | number)[];

const digestInProgress = (scope: any): boolean =>
  Boolean((scope.$root ?? scope).$$phase);

/** Runs a digest after an edit so the view re-renders; falls back to `$evalAsync` when called from inside an already-running digest (e.g. a watcher-triggered edit). */
export const applyScope = (scope: any) => {
  try {
    if (digestInProgress(scope)) {
      scope.$evalAsync(() => {});
    } else {
      scope.$apply();
    }
  } catch {
    scope.$evalAsync?.(() => {});
  }
};

export const setScopeValue = (
  scope: any,
  path: ScopePath,
  value: unknown,
): void => {
  if (path.length === 0) return;

  let target: any = scope;
  for (let i = 0; i < path.length - 1; i++) {
    target = target?.[path[i]];
    if (target == null) return;
  }

  target[path[path.length - 1]] = value;
  applyScope(scope);
};

/**
 * Parses a user-typed literal the way an editable field implies it should
 * be interpreted (mirrors how browser consoles read back edited values):
 * bare `true`/`false`/`null`/`undefined`, a numeric string, a quoted
 * string, or otherwise the raw text as-is.
 */
export const parseLiteral = (input: string): unknown => {
  const trimmed = input.trim();

  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;
  if (trimmed === 'undefined') return undefined;
  if (trimmed !== '' && !Number.isNaN(Number(trimmed))) return Number(trimmed);

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    try {
      return JSON.parse(`"${trimmed.slice(1, -1).replace(/"/g, '\\"')}"`);
    } catch {
      // fall through to raw text
    }
  }

  return input;
};
