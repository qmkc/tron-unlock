import { httpRequestHookManager, type HTTPRequestInfo } from '@/hook';
import { win } from '@/utils/dom/element';

export type OverrideMethod =
  | 'ANY'
  | 'GET'
  | 'POST'
  | 'PUT'
  | 'DELETE'
  | 'PATCH'
  | 'HEAD'
  | 'OPTIONS';

export type OverrideMatchType = 'contains' | 'regex';

export interface NetworkOverrideRule {
  id: string;
  enabled: boolean;
  method: OverrideMethod;
  matchType: OverrideMatchType;
  pattern: string;
  /** `null` keeps the real response's status code (ignored when `mock` is on - there's no real response to keep the status of). */
  status: number | null;
  /** Replacement response body - whatever is typed here becomes the literal new body text, verbatim. */
  body: string;
  /** Skip the real network call entirely and synthesize this as the only response - the page never sees a real request go out. */
  mock: boolean;
}

export const createRule = (): NetworkOverrideRule => ({
  id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  enabled: true,
  method: 'ANY',
  matchType: 'contains',
  pattern: '',
  status: null,
  body: '',
  mock: false,
});

/** Mirrors `HTTPRequestHookManager`'s own same-origin-pathname-else-href matching target, so a rule behaves the same way the built-in matcher would. */
const targetUrlString = (url: URL): string =>
  url.origin === win.location.origin ? url.pathname : url.href;

export const ruleMatches = (
  rule: NetworkOverrideRule,
  info: HTTPRequestInfo,
): boolean => {
  if (!rule.enabled || !rule.pattern) return false;
  if (rule.method !== 'ANY' && info.method !== rule.method) return false;

  const target = targetUrlString(info.url);
  if (rule.matchType === 'regex') {
    try {
      return new RegExp(rule.pattern).test(target);
    } catch {
      return false;
    }
  }
  return target.includes(rule.pattern);
};

export const isValidJson = (text: string): boolean => {
  if (!text.trim()) return true;
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

/**
 * Turns a rule into a live `httpRequestHookManager` registration that force-
 * overrides every matching fetch/XHR response (body, and optionally status),
 * or - when `mock` is on - skips the real network call entirely and
 * synthesizes the response locally.
 *
 * This is also the "configure in code" entry point the DevTool UI itself is
 * built on - call it directly with a literal rule object from any
 * feature/module to install a permanent override without going through the
 * UI at all, the same way `src/feature/course/learning-activity` registers
 * its own hook directly against `httpRequestHookManager`.
 */
export const registerNetworkOverride = (
  rule: NetworkOverrideRule,
): (() => void) =>
  httpRequestHookManager.register(
    rule.mock
      ? {
          test: (info) => ruleMatches(rule, info),
          mockResponse() {
            return new Response(rule.body, { status: rule.status ?? 200 });
          },
        }
      : {
          test: (info) => ruleMatches(rule, info),
          onResponse(_request, response) {
            return rule.status != null
              ? new Response(rule.body, {
                  status: rule.status,
                  statusText: response.statusText,
                  headers: response.headers,
                })
              : rule.body;
          },
        },
  );
