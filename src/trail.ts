/* ============================================================================
   THE TRAIL — the chain of files across the top bar, borrowed from Zucchini.

   The file you're in is a full plate (file name and title). The others are
   crumbs, tied together by tethers. Files you haven't unlocked are dithered
   stubs. Clicking any unlocked crumb takes you there; later files stay on
   the chain, because the activity is linear and nothing is lost going back.

   Motion: each piece carries a `view-transition-name`, so when the current
   file changes the browser morphs every piece from its old place and width
   to its new one in a single step: the plate shrinks to a crumb while the
   crumb you clicked grows into the plate, and the chain between them slides
   along. A newly unlocked file drops onto the end of the chain. Browsers
   without view transitions (Firefox, for now) just switch instantly.
   ========================================================================== */

import { h } from './dom';
import type { MatColor } from './content';

export interface TrailStep {
  key: string;
  file: string;
  title: string;
  color: MatColor;
  unlocked: boolean;
  restored: boolean;
  fresh: boolean;        // just unlocked: plays the drop-in once
}

export function renderTrail(steps: TrailStep[], current: string, go: (key: string) => void): HTMLElement {
  const nav = h('nav', { class: 'trail', 'aria-label': 'Recovered files' });
  steps.forEach((s, i) => {
    if (i > 0) {
      const tied = s.unlocked && steps[i - 1].unlocked;
      nav.append(h('span', {
        class: `tether${tied ? '' : ' loose'}`, 'aria-hidden': 'true',
        style: { viewTransitionName: `tether-${s.key}` },
      }));
    }
    const isHere = s.key === current;
    const cls = ['link', `mc-${s.color}`];
    if (isHere) cls.push('here');
    if (!s.unlocked) cls.push('locked', 'dmg');
    if (s.restored) cls.push('restored');
    if (s.fresh) cls.push('fresh');

    const btn = h('button', {
      class: cls.join(' '),
      disabled: !s.unlocked,
      'aria-current': isHere ? 'step' : undefined,
      'data-key': s.key,
      title: s.unlocked ? `${s.file} · ${s.title}` : `${s.file} · locked`,
      style: { viewTransitionName: `link-${s.key}` },
      onclick: () => { if (!isHere) go(s.key); },
    },
      h('span', { class: 'linkInner' },
        h('span', { class: 'linkFile' }, s.unlocked ? s.file.replace('.LOG', '') : 'LOCKED'),
        isHere ? h('span', { class: 'linkTitle' }, s.title) : null,
        s.restored && !isHere ? h('span', { class: 'linkCheck', 'aria-label': 'restored' }, '✓') : null,
      ),
    );
    nav.append(btn);
  });
  return nav;
}

/** Run a DOM update as a view transition where the browser supports it. */
export function transition(update: () => void) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (!reduce && typeof doc.startViewTransition === 'function') doc.startViewTransition(update);
  else update();
}
