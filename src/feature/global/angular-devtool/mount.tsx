import { skipHookFunc } from '@/hook';
import { createElement, doc } from '@/utils/dom';

import { DevtoolApp } from './DevtoolApp';

import { render } from 'preact';

export interface AngularDevtoolHandle {
  toggle: () => void;
}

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

const matchesToggleShortcut = (e: KeyboardEvent) =>
  e.key.toLowerCase() === 'a' && e.shiftKey && (e.ctrlKey || e.metaKey);

export const mountAngularDevtool = (): AngularDevtoolHandle => {
  const host = createElement('div');
  host.id = 'mk-ngdt-host';
  appendWhenBodyReady(host);

  const shadow = host.attachShadow({ mode: 'open' });

  let toggle = () => {};

  doc.addEventListener(
    'keydown',
    skipHookFunc((e: KeyboardEvent) => {
      if (!matchesToggleShortcut(e)) return;
      e.preventDefault();
      toggle();
    }),
  );

  render(
    <DevtoolApp
      hostElement={host}
      container={shadow}
      onToggleReady={(fn) => {
        toggle = fn;
      }}
    />,
    shadow,
  );

  return { toggle: () => toggle() };
};
