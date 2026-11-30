/* Run with: npm run check
   Plays every entry with the key's answers, then with the mistakes students
   are most likely to make, and checks the verdicts. */

import assert from 'node:assert/strict';
import { checkEntry, checkBoard, cellKey, readNumber } from '../src/check';
import { entries, board, type Values, type Verdict } from '../src/content';

const e = (id: string) => entries.find((x) => x.id === id)!;
const verdict = (id: string, values: Values) => checkEntry(e(id), values, {});

let passed = 0;
function test(name: string, fn: () => void) {
  try { fn(); passed++; } catch (err) { console.error(`✗ ${name}\n  ${(err as Error).message}`); process.exitCode = 1; }
}

/* ---- reading numbers ---- */
test('reads typographic minus', () => assert.equal(readNumber('−7.5'), -7.5));
test('reads units and tildes', () => assert.equal(readNumber('~425 ppm'), 425));
test('reads thousands commas', () => assert.equal(readNumber('54,036'), 54036));
test('reads leading decimal', () => assert.equal(readNumber('.054 Gt'), 0.054));
test('no number is undefined', () => assert.equal(readNumber('lots'), undefined));

/* ---- the key passes every entry ---- */
const key: Record<string, Values> = {
  e1: { e1_iso_a: '¹³C', e1_iso_b: '¹²C', e1_iso_c: 'less', e1_trend1: 'decreasing', e1_val1: '-7.5', e1_val2: '−8.5',
        e1_season1: 'black', e1_text1: 'plants growing in summer', e1_season2: 'red', e1_trend2: 'decreasing' },
  e2: { e2_row2: 'Fossil Fuels', e2_row3: 'Living Plants', e2_row7: 'Ocean', e2_row8: 'Atmosphere', e2_row9: 'Volcanoes',
        e2_source_d13: 'low', e2_p2_source_1: 'Living Plants', e2_p2_source_2: 'Fossil Fuels', e2_source_c12: 'high',
        e2_p3_source_1: 'Ocean Water', e2_p3_source_2: 'Living Plants', e2_source_d14: 'low',
        e2_c14_comparison: 'Fossil Fuels', e2_final_source: 'Fossil Fuels' },
  e3: { t_0: '425', t_1960: '316', t_5kyr: '230', t_8kyr: '320', t_10kyr_label: '10', t_12kyr: '220', t_14kyr: '180',
        t_15kyr_label: '15', t_20kyr: '175', t_22kyr: '205', t_23kyr: '325', t_25kyr_label: '25',
        e3_max: '325', e3_last: '425', e3_rate_paleo: '0.03', e3_rate_modern: '2.29', e3_times: '76' },
  e4: { e4_agree: 'agree', e4_temp_trend: 'decreased', e4_temp_val: '0.6', e4_years: '3', e4_reflectivity: 'reflectivity',
        e4_space: 'reflected back to space', e4_mass_pinatubo: '0.054', e4_mass_fossil: '35', e4_eruptions: '648',
        e4_avg: '0.6', e4_max: '4', e4_volc_trend: 'stable' },
};
for (const id of Object.keys(key)) {
  test(`key passes ${id}`, () => {
    const r = verdict(id, key[id]);
    const bad = Object.entries(r).filter(([, v]) => v !== 'right');
    assert.deepEqual(bad, [], `${id}: ${JSON.stringify(bad)}`);
    assert.equal(Object.keys(r).length, Object.keys(e(id).blanks).length);
  });
}

/* ---- likely mistakes ---- */
test('missing sign is wrong', () => assert.equal(verdict('e1', { ...key.e1, e1_val1: '7.5' }).e1_val1, 'wrong'));
test('one-word explanation is not enough', () => assert.equal(verdict('e1', { ...key.e1, e1_text1: 'plants' }).e1_text1, 'wrong'));
test('either-order pair: repeats are wrong', () => {
  const r = verdict('e2', { ...key.e2, e2_p2_source_1: 'Fossil Fuels', e2_p2_source_2: 'Fossil Fuels' });
  assert.equal(r.e2_p2_source_1, 'wrong'); assert.equal(r.e2_p2_source_2, 'wrong');
});
test('ocean water no longer counts as a low-δ¹³C source', () =>
  assert.equal(verdict('e2', { ...key.e2, e2_p2_source_1: 'Ocean Water' }).e2_p2_source_1, 'wrong'));

test('carry-forward: misread 2024 value, consistent rate is right', () => {
  const r = verdict('e3', { ...key.e3, t_0: '421', e3_last: '421', e3_rate_modern: (51 / 24).toFixed(2), e3_times: String((51 / 24 / 0.03).toFixed(0)) });
  assert.equal(r.e3_rate_modern, 'right'); assert.equal(r.e3_times, 'right'); assert.equal(r.e3_last, 'right');
});
test('forgetting to divide by years is wrong', () => assert.equal(verdict('e3', { ...key.e3, e3_rate_modern: '55' }).e3_rate_modern, 'wrong'));
test('ages typed in years are wrong', () => assert.equal(verdict('e3', { ...key.e3, t_10kyr_label: '10000' }).t_10kyr_label, 'wrong'));
test('rate ratio upside down is wrong', () => assert.equal(verdict('e3', { ...key.e3, e3_times: '0.013' }).e3_times, 'wrong'));

test('−0.6 °C with "decreased" is right', () => assert.equal(verdict('e4', { ...key.e4, e4_temp_val: '-0.6' }).e4_temp_val, 'right'));
test('kilotons in a gigaton blank are wrong', () => assert.equal(verdict('e4', { ...key.e4, e4_mass_pinatubo: '54036' }).e4_mass_pinatubo, 'wrong'));
test('eruptions carry forward from the student\'s own masses', () => {
  const r = verdict('e4', { ...key.e4, e4_mass_fossil: '36', e4_eruptions: String(Math.round(36 / 0.054)) });
  assert.equal(r.e4_eruptions, 'right');
});
test('a wrong Pinatubo mass does not carry forward (0.54 Gt → 64 eruptions)', () => {
  const r = verdict('e4', { ...key.e4, e4_mass_pinatubo: '0.54', e4_eruptions: '64' });
  assert.equal(r.e4_mass_pinatubo, 'wrong'); assert.equal(r.e4_eruptions, 'wrong');
});
test('a wrong rate does not carry into "times faster"', () => {
  const r = verdict('e3', { ...key.e3, e3_rate_paleo: '0.3', e3_times: String((2.29 / 0.3).toFixed(1)) });
  assert.equal(r.e3_rate_paleo, 'wrong'); assert.equal(r.e3_times, 'wrong');
});
test('average of zero is wrong', () => assert.equal(verdict('e4', { ...key.e4, e4_avg: '0' }).e4_avg, 'wrong'));
test('peak of 4 as the average is wrong', () => assert.equal(verdict('e4', { ...key.e4, e4_avg: '4' }).e4_avg, 'wrong'));

/* ---- the suspect board ---- */
const suspects = board.suspects.map((s) => s.id);
const keyCells: Record<string, Verdict> = {};
for (const r of board.rows) for (const sp of suspects) if (r.answers) keyCells[cellKey(r.id, sp)] = r.answers[sp][0];
test('board key passes', () => {
  const r = checkBoard(board.rows, suspects, keyCells);
  assert.ok(Object.values(r).every((v) => v === 'right'), JSON.stringify(r));
});
test('board: both answers accepted on the rate row', () => {
  const r = checkBoard(board.rows, suspects, { ...keyCells, [cellKey('rate', 'volcanoes')]: 'silent' });
  assert.equal(r[cellKey('rate', 'volcanoes')], 'right');
});
test('board: volcanoes fitting δ¹³C is wrong', () => {
  const r = checkBoard(board.rows, suspects, { ...keyCells, [cellKey('d13c', 'volcanoes')]: 'fits' });
  assert.equal(r[cellKey('d13c', 'volcanoes')], 'wrong');
});
test('board: statement row has no cells', () => {
  const r = checkBoard(board.rows, suspects, keyCells);
  assert.ok(!Object.keys(r).some((k) => k.startsWith('fingerprint')));
});

console.log(`${passed} checks passed${process.exitCode ? ', some FAILED' : ''}.`);
