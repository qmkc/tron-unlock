/**
 * Everything in this file is converted to a source string (via `Function.prototype.toString`)
 * and shipped through `chrome.devtools.inspectedWindow.eval`, which runs it inside the
 * *inspected page's* JS realm — a completely different context from this extension.
 *
 * Rules that keep that trick safe:
 *  - Every helper below must be a plain, named `function` (not an arrow) with NO closure over
 *    module-level state — only its own parameters, globals, and other helpers in this file.
 *  - Don't import anything here. Nothing from node_modules/this extension exists on the page.
 */

/**
 * Converts arbitrary scope data into something JSON-safe. Anything that isn't plain data
 * (a function, a cycle, a DOM node, a Date, or something cut off by our depth/length caps)
 * comes back as a tagged `{ __ng1_tag, text }` object instead of a bare string, so the panel
 * can tell "real string value" apart from "placeholder describing something we skipped" and
 * only let the former be edited.
 */
function ng1InspectorSerialize(
  value: any,
  depth: number,
  seen?: WeakSet<any>,
): any {
  if (depth > 6) return { __ng1_tag: 'depth-limit', text: '…' };
  if (value === null || value === undefined) return value;
  const type = typeof value;
  if (type === 'function') return { __ng1_tag: 'function', text: '[Function]' };
  if (type !== 'object') return value;

  const visited = seen || new WeakSet<any>();
  if (visited.has(value)) return { __ng1_tag: 'circular', text: '[Circular]' };

  if (value instanceof Date) {
    return { __ng1_tag: 'date', text: value.toISOString() };
  }

  if (Array.isArray(value)) {
    visited.add(value);
    const arr = value
      .slice(0, 100)
      .map((item: any) => ng1InspectorSerialize(item, depth + 1, visited));
    if (value.length > 100) {
      arr.push({
        __ng1_tag: 'truncated',
        text: `… ${value.length - 100} more`,
      });
    }
    // Backtrack so `visited` tracks only the current ancestor path, not every object seen
    // anywhere in the tree — otherwise the same array/object reused at two sibling properties
    // (common for shared config/data, not an actual cycle) would wrongly show as `[Circular]`.
    visited.delete(value);
    return arr;
  }

  if (value.nodeType) {
    const tag = value.tagName ? String(value.tagName).toLowerCase() : 'node';
    return { __ng1_tag: 'dom', text: `[DOMElement <${tag}>]` };
  }

  visited.add(value);
  const out: Record<string, unknown> = {};
  const keys = Object.keys(value);
  let count = 0;
  for (const key of keys) {
    if (count >= 100) {
      out['…'] = {
        __ng1_tag: 'truncated',
        text: `${keys.length - 100} more keys`,
      };
      break;
    }
    if (key.startsWith('$$')) continue;
    if (key === '$parent' || key === '$root' || key === '$id') continue;
    try {
      out[key] = ng1InspectorSerialize(value[key], depth + 1, visited);
      count++;
    } catch {
      out[key] = { __ng1_tag: 'unserializable', text: '[Unserializable]' };
    }
  }
  visited.delete(value);
  return out;
}

function ng1InspectorFindRootScope(): any {
  const win = window as any;
  if (!win.angular) return null;

  // Primary: Angular stores the `$injector` as inherited data on whichever
  // element it was bootstrapped on. jqLite's `injector()` climbs ancestors
  // the same way `.scope()` does, so starting from <body> finds it even
  // when the app has no `ng-app`/`data-ng-app` attribute anywhere (common
  // for apps bootstrapped manually via `angular.bootstrap(...)`).
  try {
    const bootstrapRoot = document.body || document.documentElement;
    const injector = win.angular.element(bootstrapRoot).injector();
    const rootScope = injector && injector.get('$rootScope');
    if (rootScope) return rootScope;
  } catch {
    // fall through
  }

  // Fallback: starting from a handful of likely candidates, climb up via
  // `parentElement` (as a safety net on top of jqLite's own ancestor walk)
  // until `.scope()` returns anything, then use its `$root`.
  const candidates: Array<Element | null> = [];
  try {
    const marked = document.querySelectorAll(
      '.ng-scope, [ng-app], [data-ng-app], [ng-controller], [data-ng-controller]',
    );
    for (let i = 0; i < marked.length; i++) candidates.push(marked[i]);
  } catch {
    // ignore selector failures
  }
  candidates.push(document.body, document.documentElement);

  for (const start of candidates) {
    let node = start;
    while (node) {
      try {
        const scope = win.angular.element(node).scope();
        if (scope) return scope.$root;
      } catch {
        // try the next node/candidate
      }
      node = node.parentElement;
    }
  }

  return null;
}

function ng1InspectorFindScopeById(root: any, id: number): any {
  if (!root) return null;
  if (root.$id === id) return root;
  let child = root.$$childHead;
  while (child) {
    const found = ng1InspectorFindScopeById(child, id);
    if (found) return found;
    child = child.$$nextSibling;
  }
  return null;
}

/** Walks `$parent` up to `$rootScope`, collecting ids only (no properties) — cheap context
 * for the sidebar's breadcrumb without duplicating any ancestor's full data. */
function ng1InspectorAncestorIds(scope: any): number[] {
  const ids: number[] = [];
  let cur = scope.$parent;
  let guard = 0;
  while (cur && guard++ < 200) {
    ids.push(cur.$id);
    cur = cur.$parent;
  }
  return ids;
}

/** Used by the Elements-panel sidebar: resolves the scope (and isolate scope, if distinct)
 * that live directly on a given element. */
function ng1InspectorScopeForElement(el: any): any {
  if (!el || !el.nodeType) {
    return { error: 'Select an element in the Elements panel.' };
  }
  const win = window as any;
  if (!win.angular) {
    return { error: 'AngularJS was not found on this page.' };
  }

  const $el = win.angular.element(el);
  let scope: any;
  let isolate: any;
  try {
    scope = $el.scope();
  } catch {
    // no scope on this element
  }
  try {
    isolate = $el.isolateScope();
  } catch {
    // no isolate scope on this element
  }

  if (!scope && !isolate) {
    return {
      error:
        'This element has no AngularJS scope attached (not compiled by Angular, or the scope has not been created yet).',
    };
  }

  const result: any = {};
  if (scope) {
    result.scope = {
      id: scope.$id,
      properties: ng1InspectorSerialize(scope, 0),
      ancestorIds: ng1InspectorAncestorIds(scope),
    };
  }
  if (isolate && (!scope || isolate.$id !== scope.$id)) {
    result.isolateScope = {
      id: isolate.$id,
      properties: ng1InspectorSerialize(isolate, 0),
    };
  }
  return result;
}

/** Runs a digest after an edit so the view re-renders; falls back to `$evalAsync` when called from inside an already-running digest. */
function ng1InspectorApply(scope: any): void {
  try {
    if ((scope.$root || scope).$$phase) {
      scope.$evalAsync(function () {});
    } else {
      scope.$apply();
    }
  } catch {
    try {
      scope.$evalAsync(function () {});
    } catch {
      // nothing more we can do
    }
  }
}

function ng1InspectorSetValue(
  scopeId: number,
  path: Array<string | number>,
  newValue: any,
): any {
  const root = ng1InspectorFindRootScope();
  if (!root) {
    return {
      error: 'Could not locate a bootstrapped $rootScope on this page.',
    };
  }

  const scope = ng1InspectorFindScopeById(root, scopeId);
  if (!scope) {
    return {
      error: `Scope #${scopeId} no longer exists. Try reselecting the element.`,
    };
  }

  if (!path || path.length === 0) return { error: 'Nothing to set.' };

  let target = scope;
  for (let i = 0; i < path.length - 1; i++) {
    target = target[path[i]];
    if (target === null || target === undefined) {
      return {
        error: `Path "${path.slice(0, i + 1).join('.')}" does not exist on this scope anymore.`,
      };
    }
  }

  const lastKey = path[path.length - 1];
  try {
    target[lastKey] = newValue;
  } catch (e) {
    return { error: (e as Error)?.message || String(e) };
  }

  ng1InspectorApply(scope);

  return { value: ng1InspectorSerialize(target[lastKey], 0) };
}

/** Shape-only walk of the whole scope tree (ids + child structure, no properties) for the
 * full-panel's tree view. Deliberately doesn't try to flag isolate scopes: once you're
 * walking the `$$childHead`/`$$nextSibling` structure rather than starting from a known
 * element, AngularJS gives no reliable generic way to tell an isolate scope apart from a
 * normal child scope — `isolateScope()` only resolves relative to an element. */
function ng1InspectorScopeTreeShape(): any {
  const root = ng1InspectorFindRootScope();
  if (!root) {
    return {
      error: 'Could not locate a bootstrapped $rootScope on this page.',
    };
  }

  const maxTreeNodes = 5000;
  let count = 0;
  let truncated = false;

  function build(scope: any): any {
    count++;
    if (count > maxTreeNodes) {
      truncated = true;
      return { id: scope.$id, children: [] };
    }
    const children: any[] = [];
    let child = scope.$$childHead;
    while (child) {
      if (count > maxTreeNodes) {
        truncated = true;
        break;
      }
      children.push(build(child));
      child = child.$$nextSibling;
    }
    return { id: scope.$id, children };
  }

  return { root: build(root), truncated };
}

/** Looks a scope up by id and serializes it — the lazy per-node fetch the tree panel uses
 * once the user picks a node, instead of serializing every scope's properties up front.
 * Also returns `ancestorIds` so callers (the sidebar's breadcrumb) can describe this scope's
 * position in the tree even when it isn't the originally-selected element's own scope. */
function ng1InspectorScopePropertiesById(scopeId: number): any {
  const root = ng1InspectorFindRootScope();
  if (!root) {
    return {
      error: 'Could not locate a bootstrapped $rootScope on this page.',
    };
  }
  const scope = ng1InspectorFindScopeById(root, scopeId);
  if (!scope) {
    return {
      error: `Scope #${scopeId} no longer exists. Try refreshing the tree.`,
    };
  }
  return {
    properties: ng1InspectorSerialize(scope, 0),
    ancestorIds: ng1InspectorAncestorIds(scope),
  };
}

/** Every child of `scopeId`'s parent (including itself), in sibling order — lets the
 * breadcrumb offer "jump to a sibling branch" at any level, not just straight up/down the
 * direct ancestor chain. `$rootScope` has no parent, so it has no siblings. */
function ng1InspectorSiblingIds(scopeId: number): any {
  const root = ng1InspectorFindRootScope();
  if (!root) {
    return {
      error: 'Could not locate a bootstrapped $rootScope on this page.',
    };
  }
  const scope = ng1InspectorFindScopeById(root, scopeId);
  if (!scope) {
    return {
      error: `Scope #${scopeId} no longer exists. Try refreshing.`,
    };
  }
  if (!scope.$parent) return { ids: [scope.$id] };

  const ids: number[] = [];
  let sibling = scope.$parent.$$childHead;
  while (sibling) {
    ids.push(sibling.$id);
    sibling = sibling.$$nextSibling;
  }
  return { ids };
}

/** Evaluates an Angular expression against a scope via `$eval` — the same trust level as
 * typing into this page's own DevTools console, just scoped to one $scope's bindings.
 *
 * `applyDigest` should be true only for an explicitly *committed* eval (Enter/Run), never for
 * the Eval bar's live, debounced preview: the caller only ever sends non-side-effecting
 * expressions through that path, so there's nothing a digest could usefully re-render there
 * — but a digest is a real digest, and running one on every keystroke pause while the user is
 * just typing an exploratory read would needlessly re-run every watcher on the inspected page
 * (expensive, and visibly janky, on pages with a lot of them). An assignment (`a.b = 1`)
 * really does mutate the scope, though, and `$eval` alone never runs a digest — so a committed
 * eval still needs it, or the page's own template bindings for it would never re-render. */
function ng1InspectorEvalOnScope(
  scopeId: number,
  expression: string,
  applyDigest: boolean,
): any {
  const root = ng1InspectorFindRootScope();
  if (!root) {
    return {
      error: 'Could not locate a bootstrapped $rootScope on this page.',
    };
  }
  const scope = ng1InspectorFindScopeById(root, scopeId);
  if (!scope) {
    return {
      error: `Scope #${scopeId} no longer exists. Try refreshing the tree.`,
    };
  }
  try {
    const result = scope.$eval(expression);
    if (applyDigest) ng1InspectorApply(scope);
    return { value: ng1InspectorSerialize(result, 0) };
  } catch (e) {
    return { error: (e as Error)?.message || String(e) };
  }
}

/** Walks every element on the page looking for the one whose scope (or isolate scope)
 * matches `scopeId` — shared by the "select in Elements" and "highlight on hover" actions
 * below, which only differ in what they do once they've found it. Capped like the
 * serialize/tree walks above. */
function ng1InspectorFindDomElementForScope(scopeId: number): Element | null {
  const win = window as any;
  if (!win.angular) return null;

  const maxElementsScanned = 20000;
  let all: NodeListOf<Element>;
  try {
    all = document.querySelectorAll('*');
  } catch {
    return null;
  }

  const limit = Math.min(all.length, maxElementsScanned);
  for (let i = 0; i < limit; i++) {
    const el = all[i];
    let scope: any;
    let isolate: any;
    try {
      const $el = win.angular.element(el);
      scope = $el.scope();
      isolate = $el.isolateScope();
    } catch {
      continue;
    }
    if (scope?.$id === scopeId || isolate?.$id === scopeId) return el;
  }
  return null;
}

/** Finds the element for `scopeId` and hands it to Chrome's Command Line API `inspect()`
 * — available inside `chrome.devtools.inspectedWindow.eval` expressions the same way `$0`
 * is — which switches the Elements panel to that node. */
function ng1InspectorFindElementForScope(scopeId: number): any {
  const win = window as any;
  if (!win.angular) {
    return { found: false, error: 'AngularJS was not found on this page.' };
  }
  const el = ng1InspectorFindDomElementForScope(scopeId);
  if (!el) {
    return {
      found: false,
      error: `No element on the page currently has scope #${scopeId} attached.`,
    };
  }
  // `inspect` is one of Chrome's Command Line API globals (same family as the `$0` used
  // elsewhere in this file) — only available inside an inspectedWindow.eval call, which is
  // exactly the context every function in this file runs in.
  (window as any).inspect(el);
  return { found: true };
}

/** Shows (or moves) a Chrome-Elements-panel-style highlight overlay over an element, without
 * selecting it — used for hover-preview from the breadcrumb/tree, which shouldn't yank the
 * Elements panel's selection just because the pointer passed over something. The overlay
 * elements are created once and reused/repositioned on every call. */
function ng1InspectorShowHighlightOverlay(el: Element): void {
  const doc = document;
  let box = doc.getElementById(
    '__ng1InspectorHighlightBox__',
  ) as HTMLDivElement | null;
  let label = doc.getElementById(
    '__ng1InspectorHighlightLabel__',
  ) as HTMLDivElement | null;

  if (!box) {
    box = doc.createElement('div');
    box.id = '__ng1InspectorHighlightBox__';
    box.style.cssText =
      'position:fixed;pointer-events:none;z-index:2147483647;' +
      'background:rgba(111,168,220,0.35);outline:1px solid rgba(60,120,180,0.9);' +
      'box-sizing:border-box;';
    doc.documentElement.appendChild(box);
  }
  if (!label) {
    label = doc.createElement('div');
    label.id = '__ng1InspectorHighlightLabel__';
    label.style.cssText =
      'position:fixed;pointer-events:none;z-index:2147483647;' +
      'background:#1b1b1b;color:#fff;font:11px/1.4 monospace;' +
      'padding:1px 5px;border-radius:2px;white-space:nowrap;';
    doc.documentElement.appendChild(label);
  }

  const rect = el.getBoundingClientRect();
  box.style.left = rect.left + 'px';
  box.style.top = rect.top + 'px';
  box.style.width = rect.width + 'px';
  box.style.height = rect.height + 'px';
  box.style.display = 'block';

  const tag = el.tagName ? el.tagName.toLowerCase() : 'node';
  label.textContent = `${tag} ${Math.round(rect.width)}×${Math.round(rect.height)}`;
  label.style.left = Math.max(0, rect.left) + 'px';
  label.style.top = (rect.top > 20 ? rect.top - 18 : rect.bottom + 2) + 'px';
  label.style.display = 'block';
}

function ng1InspectorClearHighlightOverlay(): void {
  const box = document.getElementById('__ng1InspectorHighlightBox__');
  const label = document.getElementById('__ng1InspectorHighlightLabel__');
  if (box) box.style.display = 'none';
  if (label) label.style.display = 'none';
}

/** Finds the element for `scopeId` and shows the hover-highlight overlay over it. */
function ng1InspectorHighlightElementForScope(scopeId: number): any {
  const win = window as any;
  if (!win.angular) {
    return { found: false, error: 'AngularJS was not found on this page.' };
  }
  const el = ng1InspectorFindDomElementForScope(scopeId);
  if (!el) {
    ng1InspectorClearHighlightOverlay();
    return {
      found: false,
      error: `No element on the page currently has scope #${scopeId} attached.`,
    };
  }
  ng1InspectorShowHighlightOverlay(el);
  return { found: true };
}

const PAGE_HELPERS = [
  ng1InspectorSerialize,
  ng1InspectorFindRootScope,
  ng1InspectorFindScopeById,
  ng1InspectorAncestorIds,
  ng1InspectorScopeForElement,
  ng1InspectorApply,
  ng1InspectorSetValue,
  ng1InspectorScopeTreeShape,
  ng1InspectorScopePropertiesById,
  ng1InspectorSiblingIds,
  ng1InspectorEvalOnScope,
  ng1InspectorFindDomElementForScope,
  ng1InspectorFindElementForScope,
  ng1InspectorShowHighlightOverlay,
  ng1InspectorClearHighlightOverlay,
  ng1InspectorHighlightElementForScope,
];

function injectedExpression(callExpression: string): string {
  const helperSource = PAGE_HELPERS.map((fn) => fn.toString()).join('\n');
  return `(function(){\n${helperSource}\n${callExpression}\n})()`;
}

/** Builds the expression the Elements-panel sidebar uses: the scope (and isolate scope) of
 * whatever element the Elements panel currently has selected (`$0`). */
export function expressionForElementScope(): string {
  return injectedExpression(`
    if (typeof window.angular === 'undefined') {
      return { error: 'AngularJS was not found on this page.' };
    }
    if (typeof $0 === 'undefined' || !$0) {
      return { error: 'Select an element in the Elements panel.' };
    }
    return ng1InspectorScopeForElement($0);
  `);
}

/** Builds the expression that sets `scope<path> = newValue` and runs a digest, used by inline editing. */
export function expressionForSetValue(
  scopeId: number,
  path: Array<string | number>,
  newValue: unknown,
): string {
  const safeScopeId = JSON.stringify(scopeId);
  const safePath = JSON.stringify(path);
  const safeValue = JSON.stringify(newValue);
  return injectedExpression(`
    if (typeof window.angular === 'undefined') {
      return { error: 'AngularJS was not found on this page.' };
    }
    return ng1InspectorSetValue(${safeScopeId}, ${safePath}, ${safeValue});
  `);
}

/** Builds the expression for the full scope-tree panel's tree fetch. */
export function expressionForScopeTree(): string {
  return injectedExpression(`
    if (typeof window.angular === 'undefined') {
      return { error: 'AngularJS was not found on this page.' };
    }
    return ng1InspectorScopeTreeShape();
  `);
}

/** Builds the expression for loading one scope's properties by id (tree-panel selection). */
export function expressionForScopeProperties(scopeId: number): string {
  const safeScopeId = JSON.stringify(scopeId);
  return injectedExpression(`
    if (typeof window.angular === 'undefined') {
      return { error: 'AngularJS was not found on this page.' };
    }
    return ng1InspectorScopePropertiesById(${safeScopeId});
  `);
}

/** Builds the expression for the breadcrumb's "jump to a sibling" menu. */
export function expressionForSiblingIds(scopeId: number): string {
  const safeScopeId = JSON.stringify(scopeId);
  return injectedExpression(`
    if (typeof window.angular === 'undefined') {
      return { error: 'AngularJS was not found on this page.' };
    }
    return ng1InspectorSiblingIds(${safeScopeId});
  `);
}

/** Builds the expression the Eval bar uses to run an expression against a scope.
 * `applyDigest` should be true only for a committed (Enter/Run) eval — see
 * `ng1InspectorEvalOnScope` for why the live preview must always pass false. */
export function expressionForEval(
  scopeId: number,
  expression: string,
  applyDigest: boolean,
): string {
  const safeScopeId = JSON.stringify(scopeId);
  const safeExpression = JSON.stringify(expression);
  const safeApplyDigest = JSON.stringify(applyDigest);
  return injectedExpression(`
    if (typeof window.angular === 'undefined') {
      return { error: 'AngularJS was not found on this page.' };
    }
    return ng1InspectorEvalOnScope(${safeScopeId}, ${safeExpression}, ${safeApplyDigest});
  `);
}

/** Builds the expression for "Inspect in Elements" — finds and selects the element owning
 * the given scope id. */
export function expressionForInspectElement(scopeId: number): string {
  const safeScopeId = JSON.stringify(scopeId);
  return injectedExpression(`
    if (typeof window.angular === 'undefined') {
      return { found: false, error: 'AngularJS was not found on this page.' };
    }
    return ng1InspectorFindElementForScope(${safeScopeId});
  `);
}

/** Builds the expression for hover-preview: highlights the element for `scopeId` without
 * selecting it in the Elements panel. */
export function expressionForHighlightElement(scopeId: number): string {
  const safeScopeId = JSON.stringify(scopeId);
  return injectedExpression(`
    if (typeof window.angular === 'undefined') {
      return { found: false, error: 'AngularJS was not found on this page.' };
    }
    return ng1InspectorHighlightElementForScope(${safeScopeId});
  `);
}

/** Builds the expression that hides the hover-preview highlight overlay. */
export function expressionForClearHighlight(): string {
  return injectedExpression(`
    ng1InspectorClearHighlightOverlay();
    return { found: false };
  `);
}
