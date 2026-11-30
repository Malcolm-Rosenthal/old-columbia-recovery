/* ============================================================================
   MAIN — the screens, the cards, the archive, and saved progress.

   One rule keeps this simple: typing never redraws the page. Inputs write
   straight into `state.values` (and save). The page is redrawn only when
   something structural happens: moving to another file, or running a
   recovery check.
   ========================================================================== */

import './styles.css';
import { h, rich } from './dom';
import { renderTrail, transition, type TrailStep } from './trail';
import { runFinale, type ReportCard } from './finale';
import { checkEntry, checkBoard, cellKey, type Result } from './check';
import {
  boot, intro, messages, figures, isotopeTable, isotopeChart, entries, ending, board, verdictNames,
  type Blank, type Entry, type Values, type MatColor, type Verdict, type BoardRow,
} from './content';

/* ---- state ---------------------------------------------------------------- */

interface State {
  values: Values;
  locked: Record<string, boolean>;   // blanks checked and right: they stay right
  results: Record<string, Result>;   // last check, to mark wrong ones
  restored: string[];                // entry ids fully restored
  unlocked: string[];                // screens reachable from the trail
  current: string;                   // 'intro' | entry id | 'end'
  bootSeen: boolean;
  verdict: string;
  cells: Record<string, Verdict>;       // the suspect board
  boardResults: Record<string, Result>; // last 'close the case' check
  submitted: boolean;                   // final report sent
}

const KEY = 'old-columbia-recovery-v1';
const fresh = (): State => ({
  values: {}, locked: {}, results: {}, restored: [], unlocked: ['intro'],
  current: 'intro', bootSeen: false, verdict: '', cells: {}, boardResults: {}, submitted: false,
});

function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return s && typeof s === 'object' ? { ...fresh(), ...s } : fresh();
  } catch { return fresh(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: carry on */ }
}

let state = load();
let feedback: { kind: 'ok' | 'err'; text: string } | null = null;
let justUnlocked: string | null = null;
let confirmingReset = false;
let boardOpen = false;
let reviewOpen = false;
let justSubmitted = false;
let boardMessage: { kind: 'ok' | 'err'; text: string } | null = null;

const SCREENS = ['intro', ...entries.map((e) => e.id), 'end'];
const entryById = (id: string) => entries.find((e) => e.id === id);

/* ---- top-level layout ------------------------------------------------------ */

const app = document.getElementById('app')!;

function render() {
  const oldSheet = app.querySelector<HTMLElement>('.boardSheet');
  const sheetScroll = oldSheet?.scrollTop ?? 0;
  app.replaceChildren(...[
    bar(),
    h('div', { class: 'stage' },
      h('main', { class: 'desk' }, screen()),
      archive(),
    ),
    statusBar(),
    boardOpen ? boardOverlay() : null,
    state.current === 'end' && state.submitted && !reviewOpen ? submittedPopup() : null,
    reviewOpen ? reviewOverlay() : null,
  ].filter((x): x is HTMLElement => !!x));
  const sheet = app.querySelector<HTMLElement>('.boardSheet');
  if (sheet) sheet.scrollTop = sheetScroll;
  justUnlocked = null;
  // Keep the file you're in visible when the chain is longer than the bar.
  app.querySelector('.trail .here')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function go(key: string) {
  if (!state.unlocked.includes(key)) return;
  transition(() => {
    state.current = key;
    state.results = {};
    feedback = null;
    save();
    render();
    window.scrollTo({ top: 0 });
  });
}

function bar() {
  const steps: TrailStep[] = SCREENS.map((key) => {
    const e = entryById(key);
    const meta = key === 'intro'
      ? { file: 'INTRO.LOG', title: 'A recovered file', color: 'slate' as MatColor }
      : key === 'end'
        ? { file: ending.file, title: ending.title, color: ending.color }
        : { file: e!.file, title: e!.title, color: e!.color };
    return {
      key, ...meta,
      unlocked: state.unlocked.includes(key),
      restored: state.restored.includes(key) || (key === 'intro' && state.unlocked.length > 1),
      fresh: justUnlocked === key,
    };
  });
  return h('header', { class: 'bar' },
    h('span', { class: 'brand' }, h('span', {}, 'OLD COLUMBIA')),
    renderTrail(steps, state.current, go),
    h('button', {
      class: `boardChip${boardPending() ? ' pending' : ''}`,
      onclick: () => openBoard(),
      'aria-label': boardPending() ? 'Suspect board: new evidence to judge' : 'Suspect board',
    }, h('span', {}, board.title), boardPending() ? h('span', { class: 'dot', 'aria-hidden': 'true' }) : null),
    h('span', { class: 'server' }, `${messages.server} · ${messages.session}`),
  );
}

function statusBar() {
  const msg = feedback
    ? h('span', { class: `msg ${feedback.kind}`, role: 'status' }, feedback.text)
    : h('span', { class: 'msg idle' }, messages.idle);
  const reset = confirmingReset
    ? h('span', { class: 'resetAsk' },
        'Erase all progress on this computer? ',
        h('button', { class: 'mini danger', onclick: () => { localStorage.removeItem(KEY); state = fresh(); state.bootSeen = true; confirmingReset = false; save(); render(); } }, 'Erase'),
        h('button', { class: 'mini', onclick: () => { confirmingReset = false; render(); } }, 'Keep'),
      )
    : h('button', { class: 'mini', onclick: () => { confirmingReset = true; render(); } }, 'Start over');
  return h('footer', { class: 'status' }, msg, reset);
}

/* ---- screens -------------------------------------------------------------- */

function screen(): HTMLElement {
  if (state.current === 'intro') return introCard();
  if (state.current === 'end') return endCard();
  return entryCard(entryById(state.current)!);
}

function cardShell(color: MatColor, file: string, title: string, right: HTMLElement | null, ...body: (HTMLElement | null)[]) {
  return h('article', { class: `card mc-${color}` },
    h('div', { class: 'cardHead' },
      h('div', {},
        h('div', { class: 'fileName' }, `${file} · RECOVERED FROM OLD_COLUMBIA / SECTOR 7`),
        h('h1', {}, title),
      ),
      right,
    ),
    ...body,
  );
}

function introCard() {
  const started = state.unlocked.includes('e1');
  return cardShell('slate', 'INTRO.LOG', intro.title, null,
    h('div', { class: 'cardBody' },
      intro.before.map((t) => h('p', {}, ...rich(t))),
      figureInline(intro.figure),
      intro.after.map((t) => h('p', {}, ...rich(t))),
    ),
    h('div', { class: 'cardFoot' },
      h('button', {
        class: 'primary',
        onclick: () => {
          if (!started) { state.unlocked.push('e1'); justUnlocked = 'e1'; }
          go('e1');
        },
      }, started ? 'OPEN JOURNAL_ENTRY_1 →' : intro.button),
    ),
  );
}

/** An entry's text, chart and tables, with its blanks (filled in, once locked). */
function entryBody(entry: Entry) {
  const body = h('div', { class: 'cardBody' });
  for (const block of entry.blocks) {
    if (block.type === 'p') {
      body.append(paragraph(block.text, entry));
      // A free-text blank in this paragraph? Show the model answer once it's in.
      for (const id of blanksIn(block.text)) {
        const b = entry.blanks[id];
        if (b?.kind === 'text' && state.locked[id]) {
          body.append(h('div', { class: 'model' },
            h('span', { class: 'tag' }, 'OUR ANSWER'),
            h('span', {}, b.model),
            h('span', { class: 'ask' }, 'Did yours say the same thing?'),
          ));
        }
      }
    } else if (block.type === 'chart') {
      body.append(chart(entry));
    } else {
      body.append(dataTable(block.head, block.rows, entry));
    }
  }
  return body;
}

function entryCard(entry: Entry) {
  const ids = Object.keys(entry.blanks);
  const done = ids.filter((id) => state.locked[id]).length;
  const restored = state.restored.includes(entry.id);

  const progress = h('div', { class: 'progress' },
    h('span', {}, `${done} OF ${ids.length} RESTORED`),
    h('div', { class: 'pips', 'aria-hidden': 'true' },
      ids.map((id) => h('span', {
        class: `pip ${state.locked[id] ? 'ok' : state.results[id] === 'wrong' ? 'bad' : 'dmg'}`,
      })),
    ),
  );

  const body = entryBody(entry);

  const next = SCREENS[SCREENS.indexOf(entry.id) + 1];
  const nextLabel = next === 'end' ? 'OPEN THE CASE FILE →' : `OPEN ${entryById(next)!.file.replace('.LOG', '')} →`;

  const rowsHere = board.rows.filter((r) => r.entry === entry.id && r.answers);
  const judged = rowsHere.every((r) => board.suspects.every((s) => state.cells[cellKey(r.id, s.id)]));
  const isLast = next === 'end';
  const foot = h('div', { class: 'cardFoot' },
    !restored
      ? h('button', { class: 'primary', onclick: () => runRecovery(entry) }, entry.button)
      : h('span', { class: 'footButtons' },
          rowsHere.length || isLast
            ? h('button', { class: judged && !isLast ? 'secondary' : 'primary', onclick: () => openBoard() }, 'UPDATE SUSPECT BOARD')
            : null,
          isLast
            ? (state.unlocked.includes('end') ? h('button', { class: 'secondary', onclick: () => go('end') }, nextLabel) : null)
            : h('button', { class: judged || !rowsHere.length ? 'primary' : 'secondary', onclick: () => go(next) }, nextLabel),
        ),
  );

  const card = cardShell(entry.color, entry.file, entry.title, progress, body, foot);
  if (restored) card.append(h('div', { class: 'stamp', 'aria-label': 'Restored' }, 'RESTORED'));
  return card;
}

function endCard() {
  const fill = (t: string) => t.replace(/\{\{(\w+)\}\}/g, (_, id) => (state.values[id] ?? '—').trim() || '—');
  const card = cardShell(ending.color, ending.file, ending.title, null,
    h('div', { class: 'cardBody' },
      h('p', {}, ending.lead),
      boardTable(false),
      h('ul', { class: 'findings' }, ending.findings.map((f) => h('li', {}, fill(f)))),
      ending.questions ? h('p', { class: 'questions' }, ending.questions) : null,
    ),
    state.submitted ? null : h('div', { class: 'cardFoot' },
      h('button', { class: 'primary', onclick: () => submitReport() }, ending.submit),
    ),
  );
  if (state.submitted) card.append(h('div', { class: 'stamp received', 'aria-label': 'Report received' }, 'REPORT RECEIVED'));
  return card;
}

let finaleRunning = false;
async function submitReport() {
  if (finaleRunning || state.submitted) return;
  finaleRunning = true;
  const v = (id: string) => (state.values[id] ?? '').trim() || '—';
  const chip = (key: string) => app.querySelector<HTMLElement>(`.trail .link[data-key="${key}"]`)?.getBoundingClientRect();
  const color = (c: MatColor) => `var(--mc-${c})`;
  const e = (id: string) => entryById(id)!;
  const verdictWord = (sid: string) => (ruledOut(sid) ? 'ruled out' : 'fits the evidence');
  const cards: ReportCard[] = [
    { file: e('e1').file, title: e('e1').title, color: color(e('e1').color), from: chip('e1'),
      lines: [`δ¹³C: ${v('e1_trend1')}`, `${v('e1_val1')}‰ → ${v('e1_val2')}‰`, `Δ¹⁴C: ${v('e1_trend2')}`] },
    { file: e('e2').file, title: e('e2').title, color: color(e('e2').color), from: chip('e2'),
      lines: [`Low δ¹³C: ${v('e2_p2_source_1')}, ${v('e2_p2_source_2')}`, `Least ¹⁴C: ${v('e2_c14_comparison')}`, `Source: ${v('e2_final_source')}`] },
    { file: e('e3').file, title: e('e3').title, color: color(e('e3').color), from: chip('e3'),
      lines: [`Then: ${v('e3_rate_paleo')} ppm/yr`, `Now: ${v('e3_rate_modern')} ppm/yr`, `${v('e3_times')}× faster`] },
    { file: e('e4').file, title: e('e4').title, color: color(e('e4').color), from: chip('e4'),
      lines: [`Pinatubo: ${v('e4_mass_pinatubo')} Gt`, `Needed: ${v('e4_eruptions')} a year`, `Actual: ~${v('e4_avg')} a year`] },
    { file: 'SUSPECTS.LOG', title: 'Suspect board', color: color('tan'),
      from: app.querySelector<HTMLElement>('.boardChip')?.getBoundingClientRect(),
      lines: board.suspects.map((s) => `${s.name}: ${verdictWord(s.id)}`) },
    { file: 'NOTES.LOG', title: 'In my own words', color: 'var(--paper)', from: chip('end'),
      lines: [v('e1_text1'), v('e4_space')] },
  ];
  try { await runFinale(cards); } catch { /* an animation failed: still mark it sent */ }
  state.submitted = true;
  justSubmitted = true;
  feedback = { kind: 'ok', text: ending.received };
  save();
  finaleRunning = false;
  window.scrollTo({ top: 0 });
  render();
  justSubmitted = false;
}

/* ---- running a recovery ------------------------------------------------------ */

function runRecovery(entry: Entry) {
  const results = checkEntry(entry, state.values, state.locked);
  state.results = results;
  for (const [id, r] of Object.entries(results)) if (r === 'right') state.locked[id] = true;

  const left = Object.values(results).filter((r) => r !== 'right').length;
  if (left === 0) {
    state.restored.push(entry.id);
    const next = SCREENS[SCREENS.indexOf(entry.id) + 1];
    // The case file opens from the suspect board, not from the last entry.
    if (next && next !== 'end' && !state.unlocked.includes(next)) { state.unlocked.push(next); justUnlocked = next; }
    const newRows = board.rows.some((r) => r.entry === entry.id);
    feedback = { kind: 'ok', text: newRows ? `${messages.success} NEW EVIDENCE FOR THE SUSPECT BOARD.` : messages.success };
    save();
    transition(render);
  } else {
    feedback = { kind: 'err', text: `${messages.error} ${left} BLOCK${left === 1 ? '' : 'S'} STILL CORRUPTED.` };
    save();
    render();
    document.querySelector('.card')?.classList.add('shake');
  }
}

/* ---- blanks ---------------------------------------------------------------- */

function blanksIn(text: string): string[] {
  return [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
}

function paragraph(text: string, entry: Entry) {
  const p = h('p');
  text.split(/(\{\{\w+\}\})/).forEach((part) => {
    const m = part.match(/^\{\{(\w+)\}\}$/);
    if (m) p.append(blank(m[1], entry));
    else if (part) p.append(...rich(part).map((c) => (typeof c === 'string' ? document.createTextNode(c) : c as Node)));
  });
  return p;
}

function blank(id: string, entry: Entry): HTMLElement {
  const b: Blank | undefined = entry.blanks[id];
  if (!b) return h('span', { class: 'missing' }, `[${id}?]`);
  const value = state.values[id] ?? '';

  if (state.locked[id]) {
    if (b.kind === 'text') return h('span', { class: 'chip restored block' }, value);
    return h('span', { class: 'chip restored' }, value);
  }

  const wrong = state.results[id] === 'wrong';
  const onInput = (e: Event) => {
    state.values[id] = (e.target as HTMLInputElement).value;
    // A fresh edit clears the "wrong" mark on this slot.
    if (state.results[id]) { delete state.results[id]; slot.classList.remove('wrong'); }
    save();
  };

  let control: HTMLElement;
  if (b.kind === 'choice') {
    const sel = h('select', { 'aria-label': b.label ?? id, onchange: onInput },
      h('option', { value: '' }, 'choose…'),
      b.options.map((o) => h('option', { value: o }, o)),
    );
    sel.value = value;
    control = sel;
  } else if (b.kind === 'number') {
    const input = h('input', {
      type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: false,
      'aria-label': b.label ?? id, oninput: onInput,
      style: { width: `${(b.width ?? 4.5) + 0.5}em` },
    });
    input.value = value;
    control = input;
  } else {
    const area = h('textarea', { rows: 2, 'aria-label': b.label ?? id, placeholder: 'Damaged — type your explanation…', oninput: onInput });
    area.value = value;
    control = area;
  }

  const slot = h('label', { class: `slot dmg${b.kind === 'text' ? ' block' : ''}${wrong ? ' wrong' : ''}` }, control);
  return slot;
}

/* ---- the isotope chart and data tables ------------------------------------ */

function chart(entry: Entry) {
  const { from, to } = isotopeChart;
  const pct = (v: number) => ((v - from) / (to - from)) * 100;
  const ticks: number[] = [];
  for (let v = from; v <= to; v += 5) ticks.push(v);

  return h('figure', { class: 'chart' },
    h('figcaption', {}, isotopeChart.title),
    h('div', { class: 'chartRows' },
      isotopeChart.rows.map((r) =>
        h('div', { class: 'chartRow' },
          h('div', { class: 'chartLabel' }, r.blank ? blank(r.blank, entry) : r.label),
          h('div', { class: 'track' },
            ticks.map((t) => h('span', { class: `grid${t === 0 ? ' zero' : ''}`, style: { left: `${pct(t)}%` } })),
            h('span', { class: 'range', style: { left: `${pct(r.low)}%`, width: `${pct(r.high) - pct(r.low)}%` } }),
            h('span', { class: 'mean', style: { left: `${pct(r.mean)}%` } }),
          ),
        ),
      ),
      h('div', { class: 'chartRow axisRow' },
        h('div', { class: 'chartLabel' }),
        h('div', { class: 'track axis' },
          ticks.map((t) => h('span', { class: 'tick', style: { left: `${pct(t)}%` } }, `${t > 0 ? '+' : t < 0 ? '−' : ''}${Math.abs(t)}‰`)),
        ),
      ),
    ),
    h('div', { class: 'axisTitle' }, isotopeChart.axis),
  );
}

function dataTable(head: string[], rows: string[][], entry?: Entry) {
  return h('div', { class: 'tableWrap' },
    h('table', { class: 'data' },
      h('thead', {}, h('tr', {}, head.map((c) => h('th', {}, c)))),
      h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => {
        const m = c.match(/^\{\{(\w+)\}\}$/);
        return h('td', {}, m && entry ? blank(m[1], entry) : c);
      })))),
    ),
  );
}

/* ---- the archive ------------------------------------------------------------ */

function archiveIds(): { id: string; isNew: boolean }[] {
  const list: { id: string; isNew: boolean }[] = [];
  // Newest first: the current entry's figures, then earlier ones.
  const reachable = SCREENS.filter((s) => state.unlocked.includes(s));
  for (const s of [...reachable].reverse()) {
    const e = entryById(s);
    const ids = s === 'intro' ? [intro.figure] : e ? e.figures : [];
    const isNew = !!e && s === state.current && !state.restored.includes(s);
    for (const id of ids) list.push({ id, isNew });
  }
  return list;
}

function archive() {
  const list = archiveIds();
  return h('aside', { class: 'archive mat', 'aria-label': 'Secure archive' },
    h('div', { class: 'matHead' },
      h('span', {}, messages.archive),
      h('span', {}, `${list.length} FILE${list.length === 1 ? '' : 'S'}`),
    ),
    list.map(({ id, isNew }) => pinned(id, isNew)),
  );
}

function pinned(id: string, isNew: boolean) {
  const f = figures[id];
  const owner = entries.find((e) => e.figures.includes(id));
  return h('button', { class: `pinned mc-${owner?.color ?? 'slate'}`, onclick: () => zoom(id), 'aria-label': `Open ${f.title}` },
    h('span', { class: 'pin', 'aria-hidden': 'true' }),
    isNew ? h('span', { class: 'newBadge' }, 'NEW') : null,
    f.src
      ? h('img', { src: f.src, alt: f.title, loading: 'lazy' })
      : dataTable(isotopeTable.head, isotopeTable.rows),
    h('span', { class: 'caption' }, f.title),
  );
}

function figureInline(id: string) {
  const f = figures[id];
  return h('button', { class: 'inlineFigure', onclick: () => zoom(id), 'aria-label': `Enlarge ${f.title}` },
    h('img', { src: f.src!, alt: f.title }),
  );
}

function zoom(id: string) {
  const f = figures[id];
  const close = () => { box.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
  const box = h('div', { class: 'lightbox', role: 'dialog', 'aria-label': f.title, onclick: close },
    h('div', { class: 'lightboxInner' },
      f.src ? h('img', { src: f.src, alt: f.title }) : dataTable(isotopeTable.head, isotopeTable.rows),
      h('div', { class: 'caption' }, f.title),
    ),
  );
  document.addEventListener('keydown', onKey);
  document.body.append(box);
}

/* ---- the suspect board ------------------------------------------------------ */

const rowOpen = (r: BoardRow) => state.restored.includes(r.entry);
const judgedRows = () => board.rows.filter((r) => r.answers && rowOpen(r));

function boardPending(): boolean {
  return judgedRows().some((r) => board.suspects.some((s) => !state.cells[cellKey(r.id, s.id)]));
}
function boardComplete(): boolean {
  return board.rows.every((r) => !r.answers || (rowOpen(r) && board.suspects.every((s) => state.cells[cellKey(r.id, s.id)])));
}

function openBoard() { boardOpen = true; boardMessage = null; render(); }
function closeBoard() { boardOpen = false; render(); }

function setCell(row: string, suspect: string, v: Verdict) {
  const k = cellKey(row, suspect);
  state.cells[k] = v;
  delete state.boardResults[k];
  boardMessage = null;
  save();
  render();
}

function closeTheCase() {
  if (!boardComplete()) { boardMessage = { kind: 'err', text: board.needsAll }; render(); return; }
  const results = checkBoard(board.rows, board.suspects.map((s) => s.id), state.cells);
  state.boardResults = results;
  if (Object.values(results).every((r) => r === 'right')) {
    if (!state.unlocked.includes('end')) { state.unlocked.push('end'); justUnlocked = 'end'; }
    boardOpen = false;
    feedback = { kind: 'ok', text: 'CASE FILE UNLOCKED.' };
    save();
    go('end');
  } else {
    boardMessage = { kind: 'err', text: board.wrong };
    save();
    render();
  }
}

/** A suspect is stamped out as soon as the student marks any evidence
    against it. The stamp follows their choices, right or wrong. */
const ruledOut = (suspect: string) =>
  board.rows.some((r) => r.answers && rowOpen(r) && state.cells[cellKey(r.id, suspect)] === 'doesnt');

function boardTable(editable: boolean) {
  const icon: Record<Verdict, string> = { fits: '✓', doesnt: '✗', silent: '–' };
  return h('div', { class: 'tableWrap' },
    h('table', { class: 'board' },
      h('thead', {}, h('tr', {},
        h('th', { class: 'evidenceHead' }, 'Evidence'),
        board.suspects.map((s) => h('th', { class: `suspect${ruledOut(s.id) ? ' out' : ''}` },
          h('span', {}, s.name),
          ruledOut(s.id) ? h('span', { class: 'outStamp' }, 'RULED OUT') : null,
        )),
      )),
      h('tbody', {}, board.rows.map((r) => {
        const open = rowOpen(r);
        const entry = entryById(r.entry)!;
        if (!open) {
          return h('tr', { class: 'lockedRow' },
            h('td', { colspan: board.suspects.length + 1 },
              h('span', { class: 'lockedLabel dmg' }, h('span', {}, `LOCKED · RESTORE ${entry.file.replace('.LOG', '')}`)),
            ),
          );
        }
        const pending = r.answers && board.suspects.some((s) => !state.cells[cellKey(r.id, s.id)]);
        const label = h('td', { class: 'evidence' },
          h('span', { class: 'evFile' }, entry.file.replace('.LOG', ''), pending && editable ? h('span', { class: 'newTag' }, 'NEW') : null),
          h('strong', {}, r.label),
          h('span', { class: 'evQ' }, r.question),
        );
        if (!r.answers) {
          // A statement row: nothing to judge, so the text spans the whole board.
          label.colSpan = board.suspects.length + 1;
          label.classList.add('statement');
          return h('tr', { class: `mc-${entry.color}` }, label);
        }
        return h('tr', { class: `mc-${entry.color}` }, label,
          board.suspects.map((s) => {
            const k = cellKey(r.id, s.id);
            const v = state.cells[k];
            const wrong = state.boardResults[k] === 'wrong';
            if (!editable) return h('td', { class: `verdictRO ${v ?? ''}` }, v ? `${icon[v]} ${verdictNames[v]}` : '');
            return h('td', { class: `verdictCell${wrong ? ' wrong' : ''}` },
              h('div', { class: 'seg', role: 'radiogroup', 'aria-label': `${s.name}: ${r.label}` },
                (['fits', 'doesnt', 'silent'] as Verdict[]).map((opt) =>
                  h('button', {
                    class: `segBtn ${opt}${v === opt ? ' on' : ''}`,
                    role: 'radio', 'aria-checked': v === opt ? 'true' : 'false',
                    onclick: () => setCell(r.id, s.id, opt),
                  }, h('span', { class: 'segIcon', 'aria-hidden': 'true' }, icon[opt]), h('span', { class: 'segText' }, verdictNames[opt])),
                ),
              ),
            );
          }),
        );
      })),
    ),
  );
}

function boardOverlay() {
  const allRestored = entries.every((e) => state.restored.includes(e.id));
  return h('div', { class: 'boardBackdrop', onclick: (e: Event) => { if (e.target === e.currentTarget) closeBoard(); } },
    h('section', { class: 'boardSheet card mc-tan', role: 'dialog', 'aria-label': 'Suspect board' },
      h('div', { class: 'cardHead' },
        h('div', {},
          h('div', { class: 'fileName' }, 'SUSPECTS.LOG · OPEN CASE'),
          h('h1', {}, 'Suspect board'),
        ),
        h('button', { class: 'mini', onclick: closeBoard, 'aria-label': 'Close the suspect board' }, 'Close ✕'),
      ),
      h('div', { class: 'cardBody' },
        h('p', {}, board.intro),
        boardTable(true),
      ),
      h('div', { class: 'cardFoot' },
        boardMessage
          ? h('span', { class: `boardMsg ${boardMessage.kind}`, role: 'status' }, boardMessage.text)
          : null,
        allRestored && !state.unlocked.includes('end')
          ? h('button', { class: 'primary', onclick: closeTheCase }, board.closeButton)
          : state.unlocked.includes('end')
            ? h('button', { class: 'primary', onclick: () => { boardOpen = false; go('end'); } }, 'OPEN THE CASE FILE →')
            : h('button', { class: 'primary', onclick: closeBoard }, 'BACK TO THE FILES'),
      ),
    ),
  );
}

/* ---- after submitting --------------------------------------------------------- */

function submittedPopup() {
  return h('div', { class: 'submittedBackdrop' },
    h('section', { class: `submittedMat mc-tan${justSubmitted ? ' fresh' : ''}`, role: 'dialog', 'aria-label': ending.submittedTitle },
      h('span', { class: 'matTab' }, ending.submittedTab),
      h('h1', {}, ending.submittedTitle),
      h('p', {}, ending.submittedLine),
      h('button', { class: 'primary', onclick: () => { reviewOpen = true; render(); } }, ending.reviewButton),
    ),
  );
}

function reviewOverlay() {
  const fill = (t: string) => t.replace(/\{\{(\w+)\}\}/g, (_, id) => (state.values[id] ?? '—').trim() || '—');
  const close = () => { reviewOpen = false; render(); };
  return h('div', { class: 'boardBackdrop', onclick: (e: Event) => { if (e.target === e.currentTarget) close(); } },
    h('section', { class: 'boardSheet card mc-tan reviewSheet', role: 'dialog', 'aria-label': 'Copy of final report' },
      h('div', { class: 'cardHead' },
        h('div', {},
          h('div', { class: 'fileName' }, 'FINAL_REPORT.LOG · COPY'),
          h('h1', {}, 'Copy of final report'),
        ),
        h('button', { class: 'mini', onclick: close, 'aria-label': 'Close the copy of the report' }, 'Close ✕'),
      ),
      entries.map((e) => h('section', { class: `reviewEntry mc-${e.color}` },
        h('div', { class: 'reviewHead' },
          h('span', { class: 'fileName' }, e.file), h('h2', {}, e.title)),
        entryBody(e),
      )),
      h('section', { class: 'reviewEntry mc-tan' },
        h('div', { class: 'reviewHead' }, h('span', { class: 'fileName' }, 'SUSPECTS.LOG'), h('h2', {}, 'Suspect board')),
        h('div', { class: 'cardBody' },
          boardTable(false),
          h('ul', { class: 'findings' }, ending.findings.map((f) => h('li', {}, fill(f)))),
        ),
      ),
    ),
  );
}

/* ---- boot ------------------------------------------------------------------ */

function startBoot() {
  if (state.bootSeen) { render(); return; }
  const skip = () => { clearTimeout(timer); screenEl.remove(); state.bootSeen = true; save(); render(); };
  const screenEl = h('div', { class: 'boot', onclick: skip },
    h('div', { class: 'bootInner' },
      boot.map((line, i) => h('p', { style: { animationDelay: `${i * 0.5}s` } }, line)),
      h('div', { class: 'bootBar' }, h('span', {})),
    ),
  );
  document.body.append(screenEl);
  const timer = setTimeout(skip, 2200);
}

// Escape closes the suspect board (the lightbox handles its own Escape).
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || document.querySelector('.lightbox')) return;
  if (reviewOpen) { reviewOpen = false; render(); } else if (boardOpen) closeBoard();
});

startBoot();
