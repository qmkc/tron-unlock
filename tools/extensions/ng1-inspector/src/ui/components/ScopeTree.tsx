import { t } from '@/core/i18n';
import type { ScopeTreeNode } from '@/core/types';

import { ChevronIcon } from './icons';
import { useElementHighlight } from '../hooks/useElementHighlight';
import styles from '../styles/shared.module.css';

import { useEffect, useRef, useState } from 'preact/hooks';

interface ScopeTreeProps {
  root: ScopeTreeNode | undefined;
  selectedId: number | undefined;
  onSelect: (id: number) => void;
}

/** Full `$rootScope`-down tree navigator for the scope panel. The whole shape (ids + child
 * structure, no properties) arrives in one cheap call, so there's no per-node lazy-children
 * fetch here — only the selected node's properties get loaded on demand by the caller. */
export function ScopeTree({ root, selectedId, onSelect }: ScopeTreeProps) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const { onHoverStart, onHoverEnd } = useElementHighlight();
  const didAutoExpandRef = useRef(false);

  // Expand the root node once its id is known, so the tree isn't a single collapsed row
  // the first time it loads. Guarded by a ref rather than `expanded.size === 0` — the tree
  // re-fetches a fresh object graph on every refresh, so keying off "currently empty" would
  // also fire (and fight) a deliberate collapse of everything, including the root itself.
  useEffect(() => {
    if (root && !didAutoExpandRef.current) {
      didAutoExpandRef.current = true;
      setExpanded(new Set([root.id]));
    }
  }, [root]);

  function toggle(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (!root) {
    return <div class={styles.emptyState}>{t('emptyNoScopeTree')}</div>;
  }

  return (
    <div class={styles.tree} role="tree">
      <ScopeTreeRow
        node={root}
        expanded={expanded}
        selectedId={selectedId}
        onToggle={toggle}
        onSelect={onSelect}
        onHoverStart={onHoverStart}
        onHoverEnd={onHoverEnd}
      />
    </div>
  );
}

interface ScopeTreeRowProps {
  node: ScopeTreeNode;
  expanded: Set<number>;
  selectedId: number | undefined;
  onToggle: (id: number) => void;
  onSelect: (id: number) => void;
  onHoverStart: (id: number) => void;
  onHoverEnd: () => void;
}

function ScopeTreeRow({
  node,
  expanded,
  selectedId,
  onToggle,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: ScopeTreeRowProps) {
  const hasChildren = node.children.length > 0;
  const isExpanded = expanded.has(node.id);
  const isSelected = node.id === selectedId;

  return (
    <div>
      <div
        class={`${styles.treeRow} ${isSelected ? styles.treeRowSelected : ''}`}
        role="treeitem"
        aria-selected={isSelected}
        aria-expanded={hasChildren ? isExpanded : undefined}
        tabIndex={0}
        onClick={() => onSelect(node.id)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onSelect(node.id);
          } else if (event.key === 'ArrowRight' && hasChildren && !isExpanded) {
            event.preventDefault();
            onToggle(node.id);
          } else if (event.key === 'ArrowLeft' && hasChildren && isExpanded) {
            event.preventDefault();
            onToggle(node.id);
          }
        }}
        onMouseEnter={() => onHoverStart(node.id)}
        onMouseLeave={onHoverEnd}
        onFocus={() => onHoverStart(node.id)}
        onBlur={onHoverEnd}
      >
        <span
          class={`${styles.treeToggle} ${!hasChildren ? styles.treeToggleHidden : ''}`}
          onClick={(event) => {
            event.stopPropagation();
            if (hasChildren) onToggle(node.id);
          }}
        >
          {hasChildren && <ChevronIcon collapsed={!isExpanded} />}
        </span>
        <span>{t('scopeLabel', String(node.id))}</span>
      </div>
      {hasChildren && isExpanded && (
        <div class={styles.treeChildren}>
          {node.children.map((child) => (
            <ScopeTreeRow
              key={child.id}
              node={child}
              expanded={expanded}
              selectedId={selectedId}
              onToggle={onToggle}
              onSelect={onSelect}
              onHoverStart={onHoverStart}
              onHoverEnd={onHoverEnd}
            />
          ))}
        </div>
      )}
    </div>
  );
}
