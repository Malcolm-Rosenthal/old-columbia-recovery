/* ============================================================================
   FINALE DEMO — plays only the "Submit final report" sequence, with sample
   cards, so it can be tuned without playing through the activity.
   Open demo.html (npm run dev, then /demo.html).
   ========================================================================== */

import './styles.css';
import { h } from './dom';
import { runFinale, setFinaleSpeed, type ReportCard } from './finale';
import { ending } from './content';

const chips = [
  { key: 'e1', file: 'JOURNAL_ENTRY_1', color: 'slate' },
  { key: 'e2', file: 'JOURNAL_ENTRY_2', color: 'moss' },
  { key: 'e3', file: 'JOURNAL_ENTRY_3', color: 'indigo' },
  { key: 'e4', file: 'JOURNAL_ENTRY_4', color: 'plum' },
  { key: 'end', file: 'CASE_FILE', color: 'tan' },
];

const sample: Omit<ReportCard, 'from'>[] = [
  { file: 'JOURNAL_ENTRY_1.LOG', title: 'Carbon isotopes at Mauna Loa and the South Pole', color: 'var(--mc-slate)',
    lines: ['δ¹³C: decreasing', '−7.5‰ → −8.5‰', 'Δ¹⁴C: decreasing'] },
  { file: 'JOURNAL_ENTRY_2.LOG', title: 'Where the carbon comes from', color: 'var(--mc-moss)',
    lines: ['Low δ¹³C: Fossil Fuels, Living Plants', 'Least ¹⁴C: Fossil Fuels', 'Source: Fossil Fuels'] },
  { file: 'JOURNAL_ENTRY_3.LOG', title: 'The Antarctic ice core', color: 'var(--mc-indigo)',
    lines: ['Then: 0.03 ppm/yr', 'Now: 2.29 ppm/yr', '76× faster'] },
  { file: 'JOURNAL_ENTRY_4.LOG', title: 'Mount Pinatubo, 1991', color: 'var(--mc-plum)',
    lines: ['Pinatubo: 0.054 Gt', 'Needed: 648 a year', 'Actual: ~0.6 a year'] },
  { file: 'SUSPECTS.LOG', title: 'Suspect board', color: 'var(--mc-tan)',
    lines: ['Volcanoes: ruled out', 'Forest fires: ruled out', 'Fossil fuels: fits the evidence'] },
  { file: 'NOTES.LOG', title: 'In my own words', color: 'var(--paper)',
    lines: ['Plants take up CO₂ in summer and release it in winter.', 'Reflected back out to space.'] },
];
const origin = ['e1', 'e2', 'e3', 'e4', 'board', 'end'];

let speed = 1;
let playing = false;
const status = h('span', { class: 'footNoteDemo' }, 'Ready.');

async function play() {
  if (playing) return;
  playing = true;
  status.textContent = `Playing at ${speed}×…`;
  setFinaleSpeed(speed);
  const rect = (k: string) => document.querySelector<HTMLElement>(`[data-key="${k}"]`)?.getBoundingClientRect();
  const t0 = performance.now();
  await runFinale(sample.map((c, i) => ({ ...c, from: rect(origin[i]) })), { ignoreReducedMotion: true });
  status.textContent = `Done in ${((performance.now() - t0) / 1000).toFixed(1)} s at ${speed}×.`;
  // The "Report submitted" card, as students see it. Click outside it to close.
  const pop = h('div', { class: 'submittedBackdrop', onclick: (e: Event) => { if (e.target === e.currentTarget) pop.remove(); } },
    h('section', { class: 'submittedMat mc-tan fresh' },
      h('span', { class: 'matTab' }, ending.submittedTab),
      h('h1', {}, ending.submittedTitle),
      h('p', {}, ending.submittedLine),
      h('button', { class: 'primary', onclick: () => pop.remove() }, ending.reviewButton),
    ),
  );
  document.body.append(pop);
  playing = false;
}

const speedButtons = [0.25, 0.5, 1, 1.5].map((s) => h('button', {
  class: `segBtn${s === speed ? ' on' : ''}`, 'data-speed': String(s),
  onclick: (e: Event) => {
    speed = s;
    document.querySelectorAll('[data-speed]').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
  },
}, `${s}×`));

document.getElementById('app')!.append(
  h('header', { class: 'bar' },
    h('span', { class: 'brand' }, h('span', {}, 'OLD COLUMBIA')),
    h('nav', { class: 'trail' }, chips.map((c, i) => [
      i ? h('span', { class: 'tether', 'aria-hidden': 'true' }) : null,
      h('button', { class: `link restored mc-${c.color}`, 'data-key': c.key },
        h('span', { class: 'linkInner' }, h('span', { class: 'linkFile' }, c.file))),
    ])),
    h('button', { class: 'boardChip', 'data-key': 'board' }, h('span', {}, 'SUSPECT BOARD')),
  ),
  h('div', { class: 'stage' },
    h('main', { class: 'desk' },
      h('article', { class: 'card mc-tan' },
        h('div', { class: 'cardHead' }, h('div', {},
          h('div', { class: 'fileName' }, 'DEMO · FINALE ONLY'),
          h('h1', {}, 'Final report: demo'),
        )),
        h('div', { class: 'cardBody', style: { lineHeight: '1.6' } },
          h('p', {}, 'Plays only the "Submit final report" sequence, with sample cards, so it can be tuned without playing through the activity. The sequence lives in src/finale.ts. Click outside the Report submitted card to close it; its button here just closes it too.'),
          h('p', {}, h('strong', {}, 'Speed: '), h('span', { class: 'speedRow' }, speedButtons)),
          h('p', {}, status),
        ),
        h('div', { class: 'cardFoot' }, h('button', { class: 'primary', onclick: play }, 'SUBMIT FINAL REPORT')),
      ),
    ),
  ),
);
