import { MK_BASE_CLASS } from '@/constants';

import type { VNode } from 'preact';
import { options } from 'preact';

type ClassProps = {
  class?: unknown;
  className?: unknown;
};

const prevVnode = options.vnode;

options.vnode = (vnode: VNode) => {
  if (typeof vnode.type === 'string') {
    const p = vnode.props as ClassProps;
    const cur = p.class ?? p.className;

    if (cur == null || cur === '') {
      p.class = MK_BASE_CLASS;
    } else if (typeof cur === 'string') {
      if (!cur.split(/\s+/).includes(MK_BASE_CLASS)) {
        p.class = `${cur} ${MK_BASE_CLASS}`;
      }
    }

    if ('className' in p) delete p.className;
  }
  prevVnode?.(vnode);
};
