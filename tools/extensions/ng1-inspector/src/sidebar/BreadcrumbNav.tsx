import { t } from '@/core/i18n';

import styles from './sidebar.module.css';
import { ChevronIcon } from '../ui/components/icons';
import { useElementHighlight } from '../ui/hooks/useElementHighlight';

import { Fragment } from 'preact';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';

interface BreadcrumbNavProps {
  /** Root-first ancestor chain down to (and including) the currently active scope. */
  chain: number[];
  activeId: number | undefined;
  /** Jump to this scope — used both for a plain click on a chain item and for picking a
   * sibling out of the per-item menu (sibling selection is just "jump to this other id"). */
  onSelect: (id: number) => void;
  /** Fetches the sibling ids (including `id` itself) for one chain item, lazily, only when
   * its menu is opened — rejects with a message to show in the menu on failure. */
  loadSiblings: (id: number) => Promise<number[]>;
}

/** The ancestor breadcrumb, with two ways to jump sideways as well as up/down the chain:
 * right-click a chain item, or use its small sibling-menu button, to see and pick any other
 * scope sharing the same parent — not just the direct ancestors shown in the chain itself. */
export function BreadcrumbNav({
  chain,
  activeId,
  onSelect,
  loadSiblings,
}: BreadcrumbNavProps) {
  const [menuFor, setMenuFor] = useState<number | undefined>(undefined);
  const [siblingIds, setSiblingIds] = useState<number[] | undefined>(undefined);
  const [siblingError, setSiblingError] = useState<string | undefined>(
    undefined,
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const { onHoverStart, onHoverEnd } = useElementHighlight();

  const closeMenu = useCallback(() => {
    setMenuFor(undefined);
    setSiblingIds(undefined);
    setSiblingError(undefined);
    // Closing the menu can remove a hovered sibling row outright (no natural `mouseleave`
    // fires for a node that's just been unmounted) — clear defensively so nothing is stuck.
    onHoverEnd();
  }, [onHoverEnd]);

  const toggleMenu = useCallback(
    (id: number) => {
      if (menuFor === id) {
        closeMenu();
        return;
      }
      setMenuFor(id);
      setSiblingIds(undefined);
      setSiblingError(undefined);
      loadSiblings(id).then(setSiblingIds, (err) => {
        setSiblingError(err instanceof Error ? err.message : String(err));
      });
    },
    [menuFor, closeMenu, loadSiblings],
  );

  useEffect(() => {
    if (menuFor === undefined) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) closeMenu();
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeMenu();
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuFor, closeMenu]);

  return (
    <div class={styles.breadcrumb} ref={containerRef}>
      {chain.map((id, i) => (
        <Fragment key={id}>
          {i > 0 && <span class={styles.breadcrumbSep}>›</span>}
          <span class={styles.breadcrumbItemWrap}>
            <span
              class={`${styles.breadcrumbItem} ${id === activeId ? styles.breadcrumbItemActive : ''}`}
              role="button"
              tabIndex={0}
              aria-current={id === activeId}
              title={t('titleBreadcrumbItem')}
              onClick={() => onSelect(id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(id);
                }
              }}
              onContextMenu={(event) => {
                event.preventDefault();
                toggleMenu(id);
              }}
              onMouseEnter={() => onHoverStart(id)}
              onMouseLeave={onHoverEnd}
              onFocus={() => onHoverStart(id)}
              onBlur={onHoverEnd}
            >
              {t('scopeLabel', String(id))}
            </span>
            <span
              class={styles.breadcrumbSiblingBtn}
              title={t('titleSiblingScopes')}
              role="button"
              tabIndex={0}
              onClick={(event) => {
                event.stopPropagation();
                toggleMenu(id);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  event.stopPropagation();
                  toggleMenu(id);
                }
              }}
            >
              <ChevronIcon collapsed={false} />
            </span>

            {menuFor === id && (
              <div class={styles.breadcrumbMenu} role="menu">
                {siblingError && (
                  <div class={styles.breadcrumbMenuNote}>{siblingError}</div>
                )}
                {!siblingError && siblingIds === undefined && (
                  <div class={styles.breadcrumbMenuNote}>
                    {t('loadingEllipsis')}
                  </div>
                )}
                {!siblingError && siblingIds && siblingIds.length <= 1 && (
                  <div class={styles.breadcrumbMenuNote}>
                    {t('noSiblingScopes')}
                  </div>
                )}
                {!siblingError &&
                  siblingIds &&
                  siblingIds.length > 1 &&
                  siblingIds.map((siblingId) => (
                    <span
                      key={siblingId}
                      class={`${styles.breadcrumbMenuItem} ${siblingId === id ? styles.breadcrumbMenuItemCurrent : ''}`}
                      role="menuitem"
                      tabIndex={0}
                      onClick={() => {
                        onSelect(siblingId);
                        closeMenu();
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onSelect(siblingId);
                          closeMenu();
                        }
                      }}
                      onMouseEnter={() => onHoverStart(siblingId)}
                      onMouseLeave={onHoverEnd}
                      onFocus={() => onHoverStart(siblingId)}
                      onBlur={onHoverEnd}
                    >
                      {t('scopeLabel', String(siblingId))}
                    </span>
                  ))}
              </div>
            )}
          </span>
        </Fragment>
      ))}
    </div>
  );
}
