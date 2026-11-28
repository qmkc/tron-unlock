import { ENV, Environment } from '@/utils/base';
import { createElement, doc } from '@/utils/dom';

import type { PanelClient } from './client';
import { PanelApp } from './PanelApp';
import { loadPanelState } from './persistence';

import { render } from 'preact';

export interface InlinePanelHandle {
  toggle: () => void;
}

const MODIFIER_KEYS = new Set(['ctrl', 'cmd', 'meta', 'shift', 'alt']);

const parseShortcut = (shortcut: string) => {
  const parts = shortcut
    .toLowerCase()
    .split('+')
    .map((part) => part.trim());

  return {
    mod:
      parts.includes('ctrl') || parts.includes('cmd') || parts.includes('meta'),
    shift: parts.includes('shift'),
    alt: parts.includes('alt'),
    key: parts.filter((part) => !MODIFIER_KEYS.has(part)).pop() ?? '',
  };
};

const matchesShortcut = (event: KeyboardEvent, shortcut: string): boolean => {
  if (!shortcut) return false;
  const parsed = parseShortcut(shortcut);

  return (
    parsed.mod === (event.ctrlKey || event.metaKey) &&
    parsed.shift === event.shiftKey &&
    parsed.alt === event.altKey &&
    parsed.key === event.key.toLowerCase()
  );
};

const appendWhenBodyReady = (el: HTMLElement) => {
  if (doc.body) {
    doc.body.appendChild(el);
    return;
  }

  const observer = new MutationObserver(() => {
    if (!doc.body) return;
    doc.body.appendChild(el);
    observer.disconnect();
  });
  observer.observe(doc.documentElement, { childList: true });
};

export const mountInlinePanel = async (
  client: PanelClient,
): Promise<InlinePanelHandle> => {
  const host = createElement('div');
  host.id = 'mk-panel-container';
  appendWhenBodyReady(host);

  // Firefox has no sidePanel-equivalent API, so "plugin" placement is
  // Chrome-only - Firefox always falls back to the inline/"web" panel
  // (the keyboard shortcut below still works there regardless).
  const canUsePlugin = ENV === Environment.ChromeExtension;

  let toggle = () => {};

  await loadPanelState().then((state) => {
    doc.addEventListener('keydown', (event) => {
      if (matchesShortcut(event, state.toggleShortcut)) {
        event.preventDefault();
        toggle();
      }
    });
  });

  const container = host.attachShadow({ mode: 'open' });
  render(
    <PanelApp
      client={client}
      mode="inline"
      canUsePlugin={canUsePlugin}
      container={container}
      onToggleReady={(fn) => {
        toggle = fn;
      }}
    />,
    container,
  );

  return {
    toggle: () => toggle(),
  };
};
