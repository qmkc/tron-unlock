import { t } from '@/core/i18n';
import type { ScopePath, SerializedValue } from '@/core/types';
import { topLevelKeyCount } from '@/core/value-utils';

import { CopyIcon } from './icons';
import styles from './ScopeSection.module.css';
import { ValueView } from './ValueView';
import shared from '../styles/shared.module.css';

interface ScopeSectionProps {
  title: string;
  badge?: string;
  /** Already filtered by the caller (so "Copy" and this view agree on what's shown —
   * copying should match what's on screen, not silently ignore an active filter). */
  filteredProperties: SerializedValue;
  filterQuery: string;
  copied: boolean;
  onCopy: () => void;
  onCommit: (path: ScopePath, newValue: unknown) => void;
  highlightKeys?: Set<string>;
}

/** Header (title/badge/Copy) + filter-aware empty state + `ValueView` for one scope's
 * properties — shared by the sidebar's scope/isolate-scope blocks and the full tree panel's
 * single details pane, which used to duplicate this block twice over. */
export function ScopeSection({
  title,
  badge,
  filteredProperties,
  filterQuery,
  copied,
  onCopy,
  onCommit,
  highlightKeys,
}: ScopeSectionProps) {
  const trimmedQuery = filterQuery.trim();

  return (
    <section class={styles.section}>
      <div class={styles.sectionHeader}>
        <h3 class={styles.sectionTitle}>
          {title}
          {badge && <span class={shared.scopeBadge}>{badge}</span>}
        </h3>
        {copied && <span class={styles.copyToast}>{t('toastCopied')}</span>}
        <button
          class={styles.copyBtn}
          title={trimmedQuery ? t('titleCopyFiltered') : t('titleCopy')}
          onClick={onCopy}
        >
          <CopyIcon /> {t('btnCopy')}
        </button>
      </div>
      <div class={shared.properties}>
        {trimmedQuery && topLevelKeyCount(filteredProperties) === 0 ? (
          <div class={shared.emptyState}>{t('noKeysMatch', trimmedQuery)}</div>
        ) : (
          <ValueView
            value={filteredProperties}
            depth={0}
            path={[]}
            editable
            onCommit={onCommit}
            highlightKeys={highlightKeys}
          />
        )}
      </div>
    </section>
  );
}
