import type { FeatureId } from '@/core/feature/types';

import { Field } from './Field';
import type { PanelFeatureItem } from '../client';

import { memo } from 'preact/compat';

export interface FeatureRowProps {
  item: PanelFeatureItem;
  onToggle: (id: FeatureId, enabled: boolean) => void;
  onFieldChange: (id: FeatureId, key: string, value: unknown) => void;
}

export const FeatureRow = memo(function FeatureRow({
  item,
  onToggle,
  onFieldChange,
}: FeatureRowProps) {
  const blocked = Boolean(item.blockedReason);

  return (
    <div class={`mk-panel-row${blocked ? ' is-blocked' : ''}`}>
      <div class="mk-panel-row-main">
        <div class="mk-panel-row-text">
          <div class="mk-panel-row-name">{item.label.name}</div>
          {item.label.description ? (
            <div class="mk-panel-row-desc">{item.label.description}</div>
          ) : null}
        </div>
        <label
          class={`mk-panel-switch${item.enabled ? ' is-on' : ''}`}
          title={blocked ? item.blockedReason : undefined}
        >
          <input
            type="checkbox"
            checked={item.enabled}
            onChange={(e) =>
              onToggle(item.id, (e.target as HTMLInputElement).checked)
            }
          />
          <span class="mk-panel-switch-knob" />
        </label>
      </div>
      {item.enabled && item.fields.length > 0 ? (
        <div class="mk-panel-fields">
          {item.fields.map((field) => (
            <Field
              key={field.key}
              field={field}
              label={item.label.fields[field.key]?.name}
              description={item.label.fields[field.key]?.description}
              value={item.config[field.key]}
              onChange={(value) => onFieldChange(item.id, field.key, value)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
});
