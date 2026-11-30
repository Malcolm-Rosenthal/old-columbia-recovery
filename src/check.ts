/* ============================================================================
   CHECK — decides whether each blank is right. No DOM here, so it can be
   tested on its own (test/check.test.ts).
   ========================================================================== */

import type { Blank, BoardRow, Entry, Values, Verdict } from './content';

/** Pull a number out of whatever a student typed: "−7.5 ‰", "~425 ppm",
    "54,036", "0.054 Gt". Returns undefined if there isn't one. */
export function readNumber(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const s = raw
    .replace(/[−–—]/g, '-')     // typographic minus and dashes
    .replace(/(\d),(?=\d{3}\b)/g, '$1')        // thousands commas
    .replace(/(\d)\s+(?=\d{3}\b)/g, '$1');     // thousands spaces
  const m = s.match(/[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i);
  if (!m) return undefined;
  const n = parseFloat(m[0]);
  return Number.isFinite(n) ? n : undefined;
}

const norm = (s: string | undefined) => (s ?? '').trim().toLowerCase();

function words(s: string | undefined): number {
  return (s ?? '').trim().split(/\s+/).filter(Boolean).length;
}

export type Result = 'right' | 'wrong' | 'empty';

/** One number blank. `num` reads the student's other answers, for blanks
    that are worked out from earlier ones. */
function checkNumber(b: Extract<Blank, { kind: 'number' }>, raw: string, num: (id: string) => number | undefined): Result {
  let v = readNumber(raw);
  if (v === undefined) return raw.trim() ? 'wrong' : 'empty';
  if (b.ignoreSign) v = Math.abs(v);

  if (b.min !== undefined && b.max !== undefined && v >= b.min && v <= b.max) return 'right';
  if (b.answer !== undefined && b.tol !== undefined && Math.abs(v - b.answer) <= b.tol + 1e-9) return 'right';

  if (b.expect) {
    const e = b.expect(num);
    if (e !== undefined && Number.isFinite(e)) {
      const slack = Math.max(Math.abs(e) * (b.rel ?? 0.05), 1e-9);
      if (Math.abs(v - e) <= slack) return 'right';
    }
  }
  return 'wrong';
}

/** Check every blank in an entry. Blanks already locked as right stay right.

    Blanks are checked in the order content.ts lists them, so a calculation
    can build on the answers above it, but only on ones that were RIGHT. A
    misread graph value that's still within tolerance carries forward; a
    wrong answer (e.g. 0.54 Gt for Pinatubo) doesn't, so the calculation
    after it falls back to the key. */
export function checkEntry(entry: Entry, values: Values, locked: Record<string, boolean>): Record<string, Result> {
  const out: Record<string, Result> = {};
  const num = (id: string) =>
    locked[id] || out[id] === 'right' ? readNumber(values[id]) : undefined;

  for (const [id, b] of Object.entries(entry.blanks)) {
    if (locked[id]) { out[id] = 'right'; continue; }
    const raw = values[id] ?? '';
    if (b.kind === 'choice') {
      out[id] = !raw ? 'empty' : norm(raw) === norm(b.answer) ? 'right' : 'wrong';
    } else if (b.kind === 'number') {
      out[id] = checkNumber(b, raw, num);
    } else {
      // Free text: any honest attempt counts. The model answer appears after.
      out[id] = !raw.trim() ? 'empty' : words(raw) >= (b.minWords ?? 2) ? 'right' : 'wrong';
    }
  }

  // Either-order pairs: each member must be one of the answers, no repeats.
  for (const g of entry.groups ?? []) {
    const picked = g.members.map((m) => norm(values[m]));
    const wanted = g.answers.map(norm);
    g.members.forEach((m, i) => {
      if (locked[m]) return;
      const p = picked[i];
      if (!p) { out[m] = 'empty'; return; }
      const dup = picked.filter((x) => x === p).length > 1;
      out[m] = wanted.includes(p) && !dup ? 'right' : 'wrong';
    });
  }
  return out;
}

/* ---- the suspect board ---------------------------------------------------- */

export const cellKey = (row: string, suspect: string) => `${row}:${suspect}`;

/** Check every cell in the given rows. A cell is right if its verdict is one
    of that row's accepted answers for that suspect. */
export function checkBoard(rows: BoardRow[], suspects: string[], cells: Record<string, Verdict>): Record<string, Result> {
  const out: Record<string, Result> = {};
  for (const row of rows) {
    if (!row.answers) continue;
    for (const s of suspects) {
      const k = cellKey(row.id, s);
      const v = cells[k];
      out[k] = !v ? 'empty' : row.answers[s]?.includes(v) ? 'right' : 'wrong';
    }
  }
  return out;
}
