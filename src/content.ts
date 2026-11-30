/* ============================================================================
   CONTENT — every word students see, and every answer the checker accepts.

   Edit this file to change the activity. You shouldn't need to touch any
   other file for wording, answers or tolerances.

   How paragraphs work:
     · {{some_id}} drops a blank into the sentence. The blank's details
       (dropdown options, answer, tolerance) live in that entry's `blanks`.
     · **bold** and *italic* work as in Markdown.

   How number blanks are checked (see check.ts for the details):
     · `answer` + `tol`: right if within ±tol of the answer.
     · `min` + `max`: right if anywhere in that range.
     · `ignoreSign`: −0.6 and 0.6 both count (for "decreased by about ___").
     · `expect`: works the answer out from the student's OWN earlier blanks,
       so one misread graph value doesn't make every later calculation
       wrong. `rel` is the tolerance as a fraction (0.05 = 5%).
   Students can type commas, units, ~ or a typographic minus; the checker
   reads the number out of whatever they type.
   ========================================================================== */

export type Values = Record<string, string>;

export type Blank =
  | { kind: 'choice'; options: string[]; answer: string; label?: string }
  | {
      kind: 'number';
      label?: string;
      answer?: number;
      tol?: number;
      min?: number;
      max?: number;
      ignoreSign?: boolean;
      /** Work out the expected value from the student's own earlier answers.
          `num(id)` is that blank's number, or undefined if it isn't one. */
      expect?: (num: (id: string) => number | undefined) => number | undefined;
      rel?: number;
      width?: number;
    }
  | { kind: 'text'; label?: string; model: string; minWords?: number };

/** Blanks where either order is fine, e.g. "1) fossil fuels or 2) living plants". */
export interface Group { members: string[]; answers: string[] }

export type Block =
  | { type: 'p'; text: string }
  | { type: 'chart' }
  | { type: 'table'; head: string[]; rows: string[][] };

export type MatColor = 'slate' | 'moss' | 'tan' | 'indigo' | 'plum';

export interface Entry {
  id: string;
  file: string;
  title: string;
  color: MatColor;
  /** Figures that join the archive when this entry opens. */
  figures: string[];
  blocks: Block[];
  blanks: Record<string, Blank>;
  groups?: Group[];
  button: string;
}

/* ---- shared dropdown lists ------------------------------------------------ */

const ISOTOPES = ['¹²C', '¹³C', '¹⁴C'];
const TRENDS = ['increasing', 'decreasing', 'stable'];
const COLORS = ['black', 'red'];
const LOW_HIGH = ['low', 'high'];
const SOURCES = ['Fossil Fuels', 'Volcanoes', 'Ocean Water', 'Living Plants', 'Rock Weathering'];
const CHART_SOURCES = ['Volcanoes', 'Living Plants', 'Ocean', 'Atmosphere', 'Fossil Fuels', 'Marine Carbonates'];

/* ---- boot and intro ------------------------------------------------------- */

export const boot = ['BIOS CHECK... OK', 'RECOVERING OLD_COLUMBIA_SERVER... OK'];

export const intro = {
  title: 'OLD COLUMBIA RECOVERY',
  before: [
    'The year is 2500. In future Earth, CO₂ levels are stable at 280 ppm (thank goodness). Unfortunately, the Coffee Spill Incident of 2101 wiped out practically all our archives of past history, and little is known about life or civilization before then.',
    'You are a data archaeologist who has been working to revive the ancient computer servers in the ruins of Old Columbia University. With luck, recovering these long-lost files will shed light on what life was like so long ago.',
    'One recovered file catches your eye, as it includes this image:',
  ],
  figure: 'image-1',
  after: [
    'This figure seems to suggest that CO₂ was rising very quickly in the late 20th and early 21st century. But where did this CO₂ come from? What caused this massive rise? One research assistant suggests that it this period must have been filled with volcanic activity. Another suggests massive forest fires. Your hunch is that it was human activity, specifically the burning of fossil fuels.',
    'There are more journal files available, but they are partially corrupted. Restore these files as best you can, and perhaps the question can be answered.',
  ],
  button: 'ACCESS RESTORED FILES',
};

export const messages = {
  server: 'OLD_COLUMBIA_SERVER_V7.2',
  session: 'Session: ADMIN',
  archive: 'SECURE ARCHIVE',
  idle: '_AWAITING_INPUT',
  success: 'SUCCESS: DATA BLOCK RESTORED.',
  error: 'ERROR: DATA CORRUPTION DETECTED.',
};

/* ---- the archive ---------------------------------------------------------- */

export interface Figure { title: string; src?: string; table?: 'isotopes' }

export const figures: Record<string, Figure> = {
  'image-1': { title: 'MAUNA LOA CO₂ LEVELS', src: 'figures/image-1.png' },
  'image-2': { title: 'δ¹³C AT MAUNA LOA AND THE SOUTH POLE', src: 'figures/image-2.png' },
  'image-3': { title: 'GLOBAL STATIONS Δ¹⁴C', src: 'figures/image-3.png' },
  'image-4': { title: 'DRAFT PRESENTATION GRAPHIC', src: 'figures/image-4.png' },
  'table-1': { title: 'COLLECTED ISOTOPE DATA', table: 'isotopes' },
  'image-5': { title: 'CO₂ LEVELS AT MAUNA LOA', src: 'figures/image-5.png' },
  'image-6': { title: 'CO₂ CONCENTRATIONS IN ICE CORE', src: 'figures/image-6.png' },
  'image-7': { title: 'CLIMATE MODELS VS OBSERVED', src: 'figures/image-7.png' },
  'image-8': { title: 'CO₂ FROM VOLCANOES VS FOSSIL', src: 'figures/image-8.png' },
  'image-9': { title: 'VEI 4+ ERUPTIONS PER YEAR', src: 'figures/image-9.png' },
};

/** Collected Isotope Data (the rebuilt Table_1). */
export const isotopeTable = {
  head: ['Source', 'δ¹³C (‰)', 'Δ¹⁴C (‰)'],
  rows: [
    ['Living plants', '−26', '+45'],
    ['Fossil fuels', '−28', '−1,000'],
    ['Volcanoes', '−6', '−1,000'],
    ['Ocean (surface seawater)', '0', '+45'],
    ['Current atmosphere', '−8', '+45'],
  ],
};

/** The isotope chart in Entry 2. A row's `label` is printed; a row's `blank`
    is a dropdown the student fills. Values are in per mil. */
export const isotopeChart = {
  title: 'DIGITAL RECONSTRUCTION: ISOTOPE SPECTRUM',
  axis: 'δ¹³C (per mil)',
  from: -35,
  to: 5,
  rows: [
    { label: 'Non-Marine Carbonates', low: -33, high: -29, mean: -31 },
    { blank: 'e2_row2', low: -31, high: -26, mean: -28 },
    { blank: 'e2_row3', low: -28.5, high: -23, mean: -26 },
    { label: 'Coal', low: -26, high: -22, mean: -24 },
    { label: 'Non-Marine Biology', low: -31, high: -14, mean: -23 },
    { label: 'Marine Invertebrates', low: -18, high: -10, mean: -14 },
    { blank: 'e2_row7', low: -1, high: 2, mean: 0 },
    { blank: 'e2_row8', low: -11, high: -5.6, mean: -8.5 },
    { blank: 'e2_row9', low: -8.5, high: -3, mean: -5.7 },
    { label: 'Marine Carbonates', low: -3, high: 5, mean: 1 },
  ] as { label?: string; blank?: string; low: number; high: number; mean: number }[],
};

/* ---- the journal entries -------------------------------------------------- */

export const entries: Entry[] = [
  {
    id: 'e1',
    file: 'JOURNAL_ENTRY_1.LOG',
    title: 'Carbon isotopes at Mauna Loa and the South Pole',
    color: 'slate',
    figures: ['image-2', 'image-3'],
    button: 'RUN RECOVERY',
    blocks: [
      { type: 'p', text: 'I finally finished plotting all the δ¹³C and Δ¹⁴C measurements.' },
      { type: 'p', text: "δ¹³C compares the ratio of {{e1_iso_a}} to {{e1_iso_b}} in the sample to the same ratio in a reference standard. Negative values mean the sample has {{e1_iso_c}} ¹³C than the standard. Nearly everything on Earth has less ¹³C than the standard, so our measurements are all negative. But we can still compare measurements to track changes in the atmosphere's ¹³C." },
      { type: 'p', text: 'Δ¹⁴C is similar: it compares the ratio of ¹⁴C to ¹²C in the sample to the same ratio in a reference. A high Δ¹⁴C means the sample has more ¹⁴C than the reference. The capital Δ means the value has been corrected, so it tracks only how much ¹⁴C is left.' },
      { type: 'p', text: 'Our measurements taken from the Mauna Loa Observatory in Hawaii, as well as the South Pole in Antarctica, indicate that δ¹³C levels are {{e1_trend1}} over time, from {{e1_val1}} ‰ in 1980 to {{e1_val2}} ‰ in 2020.' },
      { type: 'p', text: 'There are differences between the two sites. Because Hawaii is in the Northern hemisphere, we see a much larger seasonal variation in the data (colored here in {{e1_season1}}), caused by {{e1_text1}}' },
      { type: 'p', text: 'On the other hand, because Antarctica is in the southern hemisphere, we see much less seasonal variation in the data (colored here in {{e1_season2}}).' },
      { type: 'p', text: 'There’s a similar trend for the Δ¹⁴C data as well. Across all 7 sites that we measured, it is clear that Δ¹⁴C levels are {{e1_trend2}} over time.' },
    ],
    blanks: {
      e1_iso_a: { kind: 'choice', options: ISOTOPES, answer: '¹³C' },
      e1_iso_b: { kind: 'choice', options: ISOTOPES, answer: '¹²C' },
      e1_iso_c: { kind: 'choice', options: ['less', 'more'], answer: 'less' },
      e1_trend1: { kind: 'choice', options: TRENDS, answer: 'decreasing' },
      e1_val1: { kind: 'number', answer: -7.5, tol: 0.2, label: 'δ¹³C in 1980' },
      e1_val2: { kind: 'number', answer: -8.5, tol: 0.2, label: 'δ¹³C in 2020' },
      e1_season1: { kind: 'choice', options: COLORS, answer: 'black' },
      e1_text1: {
        kind: 'text',
        label: 'What causes the seasonal variation?',
        model: 'Plants. The Northern Hemisphere has far more land and plant life. In spring and summer, photosynthesis pulls CO₂ out of the air (preferring ¹²C); in fall and winter, decay puts it back.',
      },
      e1_season2: { kind: 'choice', options: COLORS, answer: 'red' },
      e1_trend2: { kind: 'choice', options: TRENDS, answer: 'decreasing' },
    },
  },

  {
    id: 'e2',
    file: 'JOURNAL_ENTRY_2.LOG',
    title: 'Where the carbon comes from',
    color: 'moss',
    figures: ['image-4', 'table-1'],
    button: 'RUN RECOVERY',
    blocks: [
      { type: 'p', text: 'Whoops, looks like I had more analysis to do! Here’s the rest of that carbon data.' },
      { type: 'p', text: 'Our measurements of carbon isotopes from different materials are also complete. The data are in the archive (Collected Isotope Data), and the plot below shows how these δ¹³C values compare with other carbon-containing materials.' },
      { type: 'chart' },
      { type: 'p', text: "Atmospheric δ¹³C is falling. For that to happen, the added carbon dioxide must have a relatively {{e2_source_d13}} δ¹³C, lower than the atmosphere's. That could come from either 1) {{e2_p2_source_1}} or 2) {{e2_p2_source_2}}. We know that these sources both have a relatively {{e2_source_c12}} amount of ¹²C because photosynthesis prefers the lightest isotope, and fossil fuels are the remains of ancient plants." },
      { type: 'p', text: 'Current atmospheric Δ¹⁴C is similar to {{e2_p3_source_1}} and {{e2_p3_source_2}}. For it to be falling, the added carbon dioxide must have a relatively {{e2_source_d14}} Δ¹⁴C. Of the two sources left from above, {{e2_c14_comparison}} have the least ¹⁴C. ¹⁴C is radioactive, with a half-life of about 5,700 years, and fossil fuels are millions of years old, so theirs has all decayed.' },
      { type: 'p', text: 'Thus, based on our analysis, the only source that fits both of these conditions is {{e2_final_source}}.' },
      { type: 'p', text: 'However, we need more information to provide **converging evidence** to further support this result.' },
      { type: 'p', text: 'Also, a note to the lab group: can someone check out this draft graphic for my presentation next week? Does it make sense?' },
    ],
    blanks: {
      e2_row2: { kind: 'choice', options: CHART_SOURCES, answer: 'Fossil Fuels', label: 'Chart row 2' },
      e2_row3: { kind: 'choice', options: CHART_SOURCES, answer: 'Living Plants', label: 'Chart row 3' },
      e2_row7: { kind: 'choice', options: CHART_SOURCES, answer: 'Ocean', label: 'Chart row 7' },
      e2_row8: { kind: 'choice', options: CHART_SOURCES, answer: 'Atmosphere', label: 'Chart row 8' },
      e2_row9: { kind: 'choice', options: CHART_SOURCES, answer: 'Volcanoes', label: 'Chart row 9' },
      e2_source_d13: { kind: 'choice', options: LOW_HIGH, answer: 'low' },
      e2_p2_source_1: { kind: 'choice', options: SOURCES, answer: 'Fossil Fuels' },
      e2_p2_source_2: { kind: 'choice', options: SOURCES, answer: 'Living Plants' },
      e2_source_c12: { kind: 'choice', options: LOW_HIGH, answer: 'high' },
      e2_p3_source_1: { kind: 'choice', options: SOURCES, answer: 'Living Plants' },
      e2_p3_source_2: { kind: 'choice', options: SOURCES, answer: 'Ocean Water' },
      e2_source_d14: { kind: 'choice', options: LOW_HIGH, answer: 'low' },
      e2_c14_comparison: { kind: 'choice', options: SOURCES, answer: 'Fossil Fuels' },
      e2_final_source: { kind: 'choice', options: SOURCES, answer: 'Fossil Fuels' },
    },
    groups: [
      { members: ['e2_p2_source_1', 'e2_p2_source_2'], answers: ['Fossil Fuels', 'Living Plants'] },
      { members: ['e2_p3_source_1', 'e2_p3_source_2'], answers: ['Living Plants', 'Ocean Water'] },
    ],
  },

  {
    id: 'e3',
    file: 'JOURNAL_ENTRY_3.LOG',
    title: 'The Antarctic ice core',
    color: 'indigo',
    figures: ['image-5', 'image-6'],
    button: 'RUN RECOVERY',
    blocks: [
      { type: 'p', text: 'Just got back from my trip to Antarctica - man was it cold! But we got the ice core we needed. Notes are below:' },
      { type: 'p', text: 'These are measurements of air bubbles trapped in the ice core, which we drilled from the Antarctic ice sheet. These data provide a **proxy** for what the atmosphere was made of when each bubble was sealed in.' },
      { type: 'p', text: 'My data is below. You can clearly see all the data in the table [FILL IN ALL MISSING BLANKS USING BOTH FIGURES].' },
      {
        type: 'table',
        head: ['Source', 'Year data was measured', 'Thousand Yrs BP', 'CO₂ (ppm)'],
        rows: [
          ['Mauna Loa', '2024', '0', '{{t_0}}'],
          ['Mauna Loa', '2000', '0.023', '370'],
          ['Mauna Loa', '1960', '0.063', '{{t_1960}}'],
          ['Ice core', '1750', '0.273', '280'],
          ['Ice core', '2024', '3', '250'],
          ['Ice core', '2024', '3.2', '275'],
          ['Ice core', '2024', '5', '{{t_5kyr}}'],
          ['Ice core', '2024', '6', '280'],
          ['Ice core', '2024', '8', '{{t_8kyr}}'],
          ['Ice core', '2024', '{{t_10kyr_label}}', '260'],
          ['Ice core', '2024', '12', '{{t_12kyr}}'],
          ['Ice core', '2024', '14', '{{t_14kyr}}'],
          ['Ice core', '2024', '{{t_15kyr_label}}', '200'],
          ['Ice core', '2024', '20.8', '{{t_20kyr}}'],
          ['Ice core', '2024', '22', '{{t_22kyr}}'],
          ['Ice core', '2024', '23', '{{t_23kyr}}'],
          ['Ice core', '2024', '{{t_25kyr_label}}', '270'],
          ['Ice core', '2024', '27', '275'],
        ],
      },
      { type: 'p', text: 'The data show that the highest CO₂ concentration in the air-bubble data was {{e3_max}} ppm, while the last measurement, in 2024, was {{e3_last}} ppm.' },
      { type: 'p', text: 'Assuming a constant rate of CO₂ increase each year, the rate of change of CO₂ concentration (in ppm/year) from approximately 10,000 years ago to 8,000 years ago (when there was a large increase in atmospheric CO₂) was {{e3_rate_paleo}} ppm CO₂ per year.' },
      { type: 'p', text: 'The rate of change in CO₂ concentration (in ppm/year) from 2000 to 2024 was {{e3_rate_modern}} ppm CO₂ per year. This rate of change is {{e3_times}} times faster than the rate from 10,000 to 8,000 years ago!' },
    ],
    blanks: {
      t_0: { kind: 'number', answer: 425, tol: 5, label: 'CO₂ in 2024' },
      t_1960: { kind: 'number', answer: 316, tol: 5, label: 'CO₂ in 1960' },
      t_5kyr: { kind: 'number', answer: 230, tol: 10, label: 'CO₂ 5,000 years ago' },
      t_8kyr: { kind: 'number', answer: 320, tol: 10, label: 'CO₂ 8,000 years ago' },
      t_10kyr_label: { kind: 'number', answer: 10, tol: 0.5, label: 'Age of the 260 ppm bubble' },
      t_12kyr: { kind: 'number', answer: 220, tol: 10, label: 'CO₂ 12,000 years ago' },
      t_14kyr: { kind: 'number', answer: 180, tol: 10, label: 'CO₂ 14,000 years ago' },
      t_15kyr_label: { kind: 'number', answer: 15, tol: 0.5, label: 'Age of the 200 ppm bubble' },
      t_20kyr: { kind: 'number', answer: 175, tol: 10, label: 'CO₂ 20,800 years ago' },
      t_22kyr: { kind: 'number', answer: 205, tol: 10, label: 'CO₂ 22,000 years ago' },
      t_23kyr: { kind: 'number', answer: 325, tol: 10, label: 'CO₂ 23,000 years ago' },
      t_25kyr_label: { kind: 'number', answer: 25, tol: 0.5, label: 'Age of the 270 ppm bubble' },
      e3_max: {
        kind: 'number', answer: 325, tol: 5, label: 'Highest ice-core CO₂',
        expect: (n) => n('t_23kyr'), rel: 0.01,
      },
      e3_last: {
        kind: 'number', answer: 425, tol: 5, label: 'CO₂ in 2024',
        expect: (n) => n('t_0'), rel: 0.005,
      },
      e3_rate_paleo: {
        kind: 'number', answer: 0.03, tol: 0.01, label: 'Rate, 10,000 to 8,000 years ago',
        // (CO₂ at 8,000 years − 260 ppm at 10,000 years) ÷ 2,000 years
        expect: (n) => { const c = n('t_8kyr'); return c === undefined ? undefined : (c - 260) / 2000; },
        rel: 0.15,
      },
      e3_rate_modern: {
        kind: 'number', answer: 2.29, tol: 0.1, label: 'Rate, 2000 to 2024',
        // (CO₂ in 2024 − 370 ppm in 2000) ÷ 24 years
        expect: (n) => { const c = n('t_0'); return c === undefined ? undefined : (c - 370) / 24; },
        rel: 0.05,
      },
      e3_times: {
        kind: 'number', answer: 76, tol: 3, label: 'How many times faster',
        expect: (n) => {
          const modern = n('e3_rate_modern'), paleo = n('e3_rate_paleo');
          return modern === undefined || !paleo ? undefined : modern / paleo;
        },
        rel: 0.06,
      },
    },
  },

  {
    id: 'e4',
    file: 'JOURNAL_ENTRY_4.LOG',
    title: 'Mount Pinatubo, 1991',
    color: 'plum',
    figures: ['image-7', 'image-8', 'image-9'],
    button: 'FINAL DECRYPT',
    blocks: [
      { type: 'p', text: 'Shailee just got back from collecting data at Mount Pinatubo in the Philippines - of course she gets the better field site visits! She is presenting her results for the lab this afternoon, I’ll record the most important bits:' },
      { type: 'p', text: 'Volcanoes are known to release aerosols, which can have a major impact on climate. In 1991, the eruption of Mount Pinatubo in the Philippines ejected roughly 20 million tons of sulfur dioxide - a gas that reacts with other substances to produce sulfate aerosol - as high as 35–40 kilometers above the surface, creating particles in the stratosphere. Those bright particles remained above the clouds and didn’t get washed from the sky by rain; they settled only after several years.' },
      { type: 'p', text: 'After the eruption, our colleagues used climate modeling to predict that global temperatures would decrease for a few years as a result of the global sulfate infusion from the Pinatubo eruption. They then collected data from 1991 to 1994 to test the accuracy of their modeling, shown in the figure. We can see from the figure that their observations and models {{e4_agree}}.' },
      { type: 'p', text: 'The data in this figure also indicate that after the Pinatubo eruption, the global temperature {{e4_temp_trend}} by about {{e4_temp_val}} °C, which lasted for about {{e4_years}} years. This is likely because the bright particles produced by sulfate aerosols increase {{e4_reflectivity}} in the upper atmosphere, causing incoming solar radiation to be {{e4_space}}' },
      { type: 'p', text: "One estimate puts this eruption's SO₂ at 18,194 kilotons. There's so much CO₂ in the atmosphere already that it's hard to measure the CO₂ a single eruption adds, but we can use the measured ratio of CO₂ to SO₂ to estimate it. That ratio was 2.97 for this eruption, so the estimated mass of CO₂ released during the Pinatubo eruption was {{e4_mass_pinatubo}} gigatons." },
      { type: 'p', text: 'The figure shows that by the 2010s, fossil fuel use released {{e4_mass_fossil}} gigatons (billions of metric tons) of CO₂ per year. Assuming all volcanic eruptions of this size emit a similar amount of CO₂, we would need {{e4_eruptions}} Pinatubo-sized eruptions every year to produce the same amount of CO₂.' },
      { type: 'p', text: 'However, we can see from additional data in the next figure that the number of eruptions of VEI 4 or larger (more than 0.1 km³ of material) averages {{e4_avg}} per year, has not gone over {{e4_max}} in a year since 1800, and appears to be {{e4_volc_trend}} over time.' },
    ],
    blanks: {
      e4_agree: { kind: 'choice', options: ['agree', 'disagree'], answer: 'agree' },
      e4_temp_trend: { kind: 'choice', options: ['increased', 'decreased'], answer: 'decreased' },
      e4_temp_val: { kind: 'number', min: 0.4, max: 0.8, ignoreSign: true, label: 'Temperature change (°C)' },
      e4_years: { kind: 'number', min: 2, max: 4, label: 'How many years' },
      e4_reflectivity: { kind: 'choice', options: ['absorption', 'reflectivity'], answer: 'reflectivity' },
      e4_space: {
        kind: 'text',
        label: 'What happens to the incoming sunlight?',
        model: 'Reflected back out to space before it can reach and warm the surface.',
      },
      e4_mass_pinatubo: {
        kind: 'number', answer: 0.054, tol: 0.004, label: 'CO₂ from Pinatubo (Gt)', width: 6,
      },
      e4_mass_fossil: { kind: 'number', answer: 35, tol: 1.5, label: 'Fossil fuel CO₂ per year (Gt)' },
      e4_eruptions: {
        kind: 'number', answer: 648, tol: 15, label: 'Eruptions needed per year',
        expect: (n) => {
          const fossil = n('e4_mass_fossil'), pina = n('e4_mass_pinatubo');
          return fossil === undefined || !pina ? undefined : fossil / pina;
        },
        rel: 0.03,
      },
      e4_avg: { kind: 'number', min: 0.3, max: 1.0, label: 'Average eruptions per year' },
      e4_max: { kind: 'number', answer: 4, tol: 0.1, label: 'Most in one year' },
      e4_volc_trend: { kind: 'choice', options: ['rising', 'falling', 'stable'], answer: 'stable' },
    },
  },
];

/* ---- the suspect board -----------------------------------------------------
   Columns are the suspects; rows are lines of evidence. A row unlocks when
   its entry is restored. For each cell the student picks one of three
   verdicts. `answers` lists the verdicts that count as right for each
   suspect; give two where either is defensible (the rate row).
   A row with no `answers` is a statement only, with no cells to fill.

   PLACEHOLDER WORDING: the labels and questions below are drafts for Mal
   to rewrite. */

export type Verdict = 'fits' | 'doesnt' | 'silent';

export const verdictNames: Record<Verdict, string> = {
  fits: 'Fits',
  doesnt: "Doesn't fit",
  silent: "Doesn't tell us",
};

export interface BoardRow {
  id: string;
  entry: string;               // the entry that unlocks this row
  label: string;
  question: string;
  answers?: Record<string, Verdict[]>;
}

export const board = {
  title: 'SUSPECT BOARD',
  intro: 'Three explanations are on the table. As you restore each file, judge every suspect against the new evidence: does it fit, does it not fit, or does this evidence not tell us either way?',
  suspects: [
    { id: 'volcanoes', name: 'Volcanoes' },
    { id: 'fires', name: 'Forest fires' },
    { id: 'fossil', name: 'Fossil fuels' },
  ],
  rows: [
    {
      id: 'fingerprint', entry: 'e1', label: 'The fingerprint',
      question: 'Atmospheric δ¹³C and Δ¹⁴C are both falling. Whatever is adding the CO₂ must have less ¹³C and less ¹⁴C than the air. Every suspect has to match this description.',
    },
    {
      id: 'd13c', entry: 'e2', label: 'δ¹³C of each source',
      question: "Could carbon from this source pull the air's δ¹³C (−8‰) down?",
      answers: { volcanoes: ['doesnt'], fires: ['fits'], fossil: ['fits'] },
    },
    {
      id: 'd14c', entry: 'e2', label: 'Δ¹⁴C of each source',
      question: "Could carbon from this source pull the air's Δ¹⁴C down?",
      answers: { volcanoes: ['fits'], fires: ['doesnt'], fossil: ['fits'] },
    },
    {
      id: 'rate', entry: 'e3', label: 'How fast CO₂ is rising',
      question: 'Today’s rise is many times faster than anything in the ice-core record. Does a rise this sudden fit this source?',
      answers: { volcanoes: ['doesnt', 'silent'], fires: ['doesnt', 'silent'], fossil: ['fits'] },
    },
    {
      id: 'eruptions', entry: 'e4', label: 'Pinatubo and eruption rates',
      question: 'Could this source produce as much CO₂ as fossil fuels do, given how much one big eruption releases and how often they happen?',
      answers: { volcanoes: ['doesnt'], fires: ['silent'], fossil: ['silent', 'fits'] },
    },
  ] as BoardRow[],
  closeButton: 'CLOSE THE CASE',
  needsAll: 'Fill in every cell on the board to close the case.',
  wrong: 'SOME VERDICTS DON’T MATCH THE EVIDENCE. CHECK THE OUTLINED CELLS.',
};

/* ---- the ending ------------------------------------------------------------
   A placeholder until the ending summary is written. It uses the questions
   from the intro, and fills in numbers from the student's own answers. */

export const ending = {
  file: 'CASE_FILE.LOG',
  title: 'Case closed?',
  color: 'tan' as MatColor,
  lead: 'All four journal files are restored, and every suspect has been judged against the evidence.',
  findings: [
    'δ¹³C in the atmosphere is {{e1_trend1}}, and so is Δ¹⁴C ({{e1_trend2}}).',
    'The only source that fits both isotope signals: {{e2_final_source}}.',
    'CO₂ is rising {{e3_times}} times faster today than in the fastest stretch of the ice-core record.',
    'Matching fossil fuel emissions would take {{e4_eruptions}} Pinatubo-sized eruptions every year. The real average is about {{e4_avg}}.',
  ],
  submit: 'SUBMIT FINAL REPORT',
  received: 'FINAL REPORT RECEIVED BY THE DEPARTMENT OF DATA ARCHAEOLOGY.',
  submittedTab: 'SECTOR 7 · RECEIVED',
  submittedTitle: 'Report submitted',
  submittedLine: 'The Department of Data Archaeology thanks you for your work. A copy has been kept on file.',
  reviewButton: 'REVIEW COPY OF REPORT',
  // Shown as a closing prompt for discussion. Set to '' to hide it.
  questions: 'Was your research assistant right? If not, what is the alternative? And what evidence supports your conclusion?',
};
