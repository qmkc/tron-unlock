export interface SerializedSentinel {
  /** Tags a value that isn't real scope data: a placeholder we invented to describe
   * something we deliberately didn't serialize as-is (a function, a cycle, a DOM node,
   * a depth/length cutoff, or a Date — shown as its ISO string but not editable as plain text). */
  __ng1_tag:
    | 'function'
    | 'circular'
    | 'dom'
    | 'unserializable'
    | 'truncated'
    | 'depth-limit'
    | 'date';
  text: string;
}

export type SerializedValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | SerializedSentinel
  | SerializedValue[]
  | { [key: string]: SerializedValue };

export interface SetValueResult {
  value?: SerializedValue;
  error?: string;
}

export interface ElementScopeResult {
  scope?: { id: number; properties: SerializedValue; ancestorIds: number[] };
  isolateScope?: { id: number; properties: SerializedValue };
  error?: string;
}

export type ScopePath = Array<string | number>;

/** Shape-only node for the full-tree panel — no properties, just enough to draw the
 * tree and let the user pick a scope id to load properties for on demand. */
export interface ScopeTreeNode {
  id: number;
  children: ScopeTreeNode[];
}

export interface ScopeTreeResult {
  root?: ScopeTreeNode;
  /** True when the walk hit the node-count safety cap — the tree shown is a prefix,
   * not the whole thing. */
  truncated?: boolean;
  error?: string;
}

export interface ScopePropertiesResult {
  properties?: SerializedValue;
  /** Root-ward ancestor ids, nearest parent first — same shape as `ElementScopeResult.scope.
   * ancestorIds` — so the sidebar can draw an accurate breadcrumb for whichever scope is
   * currently being previewed, not just the originally-selected element's own chain. */
  ancestorIds?: number[];
  error?: string;
}

export interface EvalResult {
  value?: SerializedValue;
  error?: string;
}

export interface InspectElementResult {
  found: boolean;
  error?: string;
}

export interface SiblingIdsResult {
  /** Every child of this scope's parent, including the scope itself, in sibling order —
   * `undefined` parent (i.e. `$rootScope`) means no siblings. */
  ids?: number[];
  error?: string;
}
