import {
  childEntries,
  classify,
  hasChildren,
  isEditable,
  type JSType,
  parseLiteral,
  previewValue,
  type ScopePath,
} from '../scope';

import { useState } from 'preact/hooks';

export interface ScopeNodeProps {
  entryKey: string;
  value: unknown;
  type: JSType;
  path: ScopePath;
  depth: number;
  onEdit: (path: ScopePath, value: unknown) => void;
}

const MAX_DEPTH = 8;
const MAX_VISIBLE_CHILDREN = 300;

const typeClass = (type: JSType) => `mk-ngdt-v mk-ngdt-v-${type}`;

const EditableValue = ({
  value,
  type,
  onCommit,
}: {
  value: unknown;
  type: JSType;
  onCommit: (value: unknown) => void;
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  if (type === 'boolean') {
    return (
      <input
        class="mk-ngdt-checkbox"
        type="checkbox"
        checked={value as boolean}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onCommit(e.currentTarget.checked)}
      />
    );
  }

  if (!editing) {
    return (
      <span
        class={typeClass(type)}
        title="Click to edit"
        onClick={(e) => {
          e.stopPropagation();
          setDraft(
            type === 'string' ? String(value) : previewValue(value, type),
          );
          setEditing(true);
        }}
      >
        {previewValue(value, type)}
      </span>
    );
  }

  const commit = () => {
    setEditing(false);
    onCommit(type === 'string' ? draft : parseLiteral(draft));
  };

  return (
    <input
      class="mk-ngdt-edit-input"
      autoFocus
      value={draft}
      onClick={(e) => e.stopPropagation()}
      onInput={(e) => setDraft(e.currentTarget.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        if (e.key === 'Escape') setEditing(false);
      }}
      onBlur={commit}
    />
  );
};

export const ScopeNode = ({
  entryKey,
  value,
  type,
  path,
  depth,
  onEdit,
}: ScopeNodeProps) => {
  const [open, setOpen] = useState(false);
  const expandable = hasChildren(type) && depth < MAX_DEPTH;

  return (
    <div class="mk-ngdt-node">
      <div
        class={`mk-ngdt-row${expandable ? ' is-expandable' : ''}`}
        onClick={() => expandable && setOpen((v) => !v)}
      >
        {expandable ? (
          <span class={`mk-ngdt-caret${open ? ' is-open' : ''}`} />
        ) : (
          <span class="mk-ngdt-caret-spacer" />
        )}
        <span class="mk-ngdt-key">{entryKey}</span>
        <span class="mk-ngdt-colon">:</span>
        {isEditable(type) ? (
          <EditableValue
            value={value}
            type={type}
            onCommit={(next) => onEdit(path, next)}
          />
        ) : (
          <span class={typeClass(type)}>{previewValue(value, type)}</span>
        )}
      </div>

      {expandable && open && (
        <div class="mk-ngdt-children">
          {childEntries(value)
            .slice(0, MAX_VISIBLE_CHILDREN)
            .map((entry) => (
              <ScopeNode
                key={entry.key}
                entryKey={entry.key}
                value={entry.value}
                type={classify(entry.value)}
                path={[...path, entry.key]}
                depth={depth + 1}
                onEdit={onEdit}
              />
            ))}
        </div>
      )}
    </div>
  );
};
