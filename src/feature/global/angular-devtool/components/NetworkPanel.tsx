import { win } from '@/utils/dom/element';

import {
  createRule,
  isValidJson,
  type NetworkOverrideRule,
  type OverrideMatchType,
  type OverrideMethod,
  registerNetworkOverride,
} from '../network/rule';
import { loadNetworkRules, saveNetworkRules } from '../persistence';

import { useCallback, useEffect, useRef, useState } from 'preact/hooks';

const METHODS: OverrideMethod[] = [
  'ANY',
  'GET',
  'POST',
  'PUT',
  'DELETE',
  'PATCH',
  'HEAD',
  'OPTIONS',
];

const SAVE_DEBOUNCE_MS = 300;

export const NetworkPanel = () => {
  // `null` = still loading from storage.
  const [rules, setRules] = useState<NetworkOverrideRule[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadNetworkRules().then((loaded) => {
      if (!cancelled) setRules(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep live `httpRequestHookManager` registrations in sync with the rule
  // list - every change re-registers all enabled rules from scratch, which
  // is simple and cheap enough for a handful of dev-tool rules.
  useEffect(() => {
    if (rules === null) return;

    const unregisterAll = rules
      .filter((rule) => rule.enabled)
      .map((rule) => registerNetworkOverride(rule));

    return () => unregisterAll.forEach((unregister) => unregister());
  }, [rules]);

  const saveTimerRef = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (rules === null) return;
    win.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = win.setTimeout(
      () => void saveNetworkRules(rules),
      SAVE_DEBOUNCE_MS,
    );
    return () => win.clearTimeout(saveTimerRef.current);
  }, [rules]);

  const updateRule = useCallback(
    (id: string, patch: Partial<NetworkOverrideRule>) => {
      setRules(
        (prev) =>
          prev?.map((rule) =>
            rule.id === id ? { ...rule, ...patch } : rule,
          ) ?? prev,
      );
    },
    [],
  );

  const addRule = useCallback(() => {
    setRules((prev) => [...(prev ?? []), createRule()]);
  }, []);

  const removeRule = useCallback((id: string) => {
    setRules((prev) => prev?.filter((rule) => rule.id !== id) ?? prev);
  }, []);

  if (rules === null) {
    return <div class="mk-ngdt-empty">Loading…</div>;
  }

  return (
    <div class="mk-ngdt-net">
      <div class="mk-ngdt-net-toolbar">
        <button class="mk-ngdt-pick-btn" onClick={addRule}>
          + Add Rule
        </button>
        <span class="mk-ngdt-net-hint">
          Applies to both fetch and XHR. "Mock" skips the real request entirely.
        </span>
      </div>

      {rules.length === 0 && (
        <div class="mk-ngdt-empty">No override rules yet.</div>
      )}

      <div class="mk-ngdt-net-list">
        {rules.map((rule) => (
          <div
            key={rule.id}
            class={`mk-ngdt-net-rule${rule.enabled ? '' : ' is-disabled'}`}
          >
            <div class="mk-ngdt-net-row">
              <input
                type="checkbox"
                checked={rule.enabled}
                title="Enabled"
                onChange={(e) =>
                  updateRule(rule.id, { enabled: e.currentTarget.checked })
                }
              />
              <label
                class="mk-ngdt-net-mock"
                title="Skip the real network call entirely and synthesize this response"
              >
                <input
                  type="checkbox"
                  checked={rule.mock}
                  onChange={(e) =>
                    updateRule(rule.id, { mock: e.currentTarget.checked })
                  }
                />
                Mock
              </label>
              <select
                class="mk-ngdt-net-method"
                value={rule.method}
                onChange={(e) =>
                  updateRule(rule.id, {
                    method: e.currentTarget.value as OverrideMethod,
                  })
                }
              >
                {METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
              <select
                class="mk-ngdt-net-matchtype"
                value={rule.matchType}
                onChange={(e) =>
                  updateRule(rule.id, {
                    matchType: e.currentTarget.value as OverrideMatchType,
                  })
                }
              >
                <option value="contains">contains</option>
                <option value="regex">regex</option>
              </select>
              <input
                class="mk-ngdt-net-pattern"
                placeholder="/api/activities or a /regex/ body"
                value={rule.pattern}
                onInput={(e) =>
                  updateRule(rule.id, { pattern: e.currentTarget.value })
                }
              />
              <input
                class="mk-ngdt-net-status"
                type="number"
                placeholder={rule.mock ? '200' : 'status'}
                value={rule.status ?? ''}
                onInput={(e) => {
                  const raw = e.currentTarget.value;
                  updateRule(rule.id, {
                    status: raw === '' ? null : Number(raw),
                  });
                }}
              />
              <button
                class="mk-ngdt-net-remove"
                title="Remove rule"
                onClick={() => removeRule(rule.id)}
              >
                ×
              </button>
            </div>

            <textarea
              class="mk-ngdt-net-body"
              placeholder={
                rule.mock
                  ? 'Mocked response body (raw text - no real response exists to fall back on)'
                  : 'Replacement response body (raw text - type JSON for a JSON response)'
              }
              value={rule.body}
              onInput={(e) =>
                updateRule(rule.id, { body: e.currentTarget.value })
              }
            />
            {!isValidJson(rule.body) && (
              <div class="mk-ngdt-net-warning">
                Not valid JSON - will still be sent as raw text.
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
