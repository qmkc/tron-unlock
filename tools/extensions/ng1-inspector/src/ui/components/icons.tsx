import styles from '../styles/shared.module.css';

interface IconProps {
  class?: string;
}

/** Hand-drawn, theme-colored (`stroke="currentColor"`) icons for this extension's UI.
 * Deliberately not Unicode glyphs (↻ ⧉ ✎ ✕ ▸ …) — some of those have emoji presentations
 * on certain platforms/fonts, which looks out of place next to flat UI text. SVG guarantees
 * the icon always renders as a plain, monochrome shape that inherits the surrounding color. */

export function RefreshIcon({ class: className }: IconProps) {
  return (
    <svg
      class={`${styles.icon} ${className ?? ''}`}
      viewBox="0 0 24 24"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      stroke-width="2.4"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10M3.51 15A9 9 0 0 0 18.36 18.36L23 14" />
    </svg>
  );
}

export function CopyIcon({ class: className }: IconProps) {
  return (
    <svg
      class={`${styles.icon} ${className ?? ''}`}
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      stroke-width="1.3"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="1.5" y="5.5" width="8" height="8" rx="1.2" />
      <path d="M5.5 5.5V3.3C5.5 2.58 6.08 2 6.8 2H12.7C13.42 2 14 2.58 14 3.3V9.2C14 9.92 13.42 10.5 12.7 10.5H10.5" />
    </svg>
  );
}

export function PencilIcon({ class: className }: IconProps) {
  return (
    <svg
      class={`${styles.icon} ${className ?? ''}`}
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      stroke-width="1.3"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M11 2.5 13.5 5 5 13.5 2 14 2.5 11 11 2.5Z" />
      <path d="M9.5 4 12 6.5" />
    </svg>
  );
}

export function CloseIcon({ class: className }: IconProps) {
  return (
    <svg
      class={`${styles.icon} ${className ?? ''}`}
      viewBox="0 0 16 16"
      width="11"
      height="11"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <line x1="3" y1="3" x2="13" y2="13" />
      <line x1="13" y1="3" x2="3" y2="13" />
    </svg>
  );
}

/** Disclosure chevron for the collapsible object/array toggle (and tree-row expand/collapse)
 * — rotates in place instead of swapping glyphs, so it reads as one icon turning. */
export function ChevronIcon({
  class: className,
  collapsed,
}: IconProps & { collapsed: boolean }) {
  return (
    <svg
      class={`${styles.icon} ${styles.chevron} ${collapsed ? styles.chevronCollapsed : ''} ${className ?? ''}`}
      viewBox="0 0 16 16"
      width="10"
      height="10"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <polyline points="4 2 12 8 4 14" />
    </svg>
  );
}

/** Crosshair for "Inspect in Elements" — jumping from a scope-tree node to its DOM element. */
export function TargetIcon({ class: className }: IconProps) {
  return (
    <svg
      class={`${styles.icon} ${className ?? ''}`}
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      stroke-width="1.3"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="5.5" />
      <circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none" />
      <line x1="8" y1="0.5" x2="8" y2="3" />
      <line x1="8" y1="13" x2="8" y2="15.5" />
      <line x1="0.5" y1="8" x2="3" y2="8" />
      <line x1="13" y1="8" x2="15.5" y2="8" />
    </svg>
  );
}

/** Run/play triangle for the Eval bar. */
export function PlayIcon({ class: className }: IconProps) {
  return (
    <svg
      class={`${styles.icon} ${className ?? ''}`}
      viewBox="0 0 16 16"
      width="11"
      height="11"
      fill="currentColor"
      stroke="none"
      aria-hidden="true"
    >
      <path d="M3.5 2.2 13.5 8 3.5 13.8Z" />
    </svg>
  );
}
