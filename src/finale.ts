/* ============================================================================
   THE FINALE — "Submit final report".

   The lights go down. Each recovered file lifts off the trail as a card,
   the cards fan out and collapse into a stack, and a creature traces itself
   onto the dark in glowing lines. Its jaw drops, the stack goes in, the jaw
   snaps shut, and the lights come back up.

   How the swallowing works: the creature is two SVGs in the same box. The
   BACK one holds the head, eyes, upper teeth, body and the dark of the
   mouth; the FRONT one holds only the lower jaw. The cards fly between the
   two, so as they sink they pass behind the lower teeth and vanish.

   Everything here is plain DOM and the Web Animations API. Anyone whose
   computer asks for reduced motion skips straight to the end.
   ========================================================================== */

import { h } from './dom';

export interface ReportCard {
  file: string;
  title: string;
  color: string;          // a CSS colour for the card's header strip
  lines: string[];        // a few short lines of the student's own answers
  from?: DOMRect;         // where it lifts off from (a trail chip)
}

const SVG = 'http://www.w3.org/2000/svg';
/** Playback speed, for the demo page: 0.5 plays at half speed. */
let speed = 1;
export function setFinaleSpeed(s: number) { speed = s; }
const t = (ms: number) => ms / speed;
const wait = (ms: number) => new Promise((r) => setTimeout(r, t(ms)));

/* ---- the creature ----------------------------------------------------------
   An original design: four stubby horns, big round worried eyes, a lumpy
   brow, a round maw of mismatched fangs, and a neck with no end of chins.
   Coordinates are in a 600 × 640 box; the mouth's centre is at (300, 412). */

const BACK_PATHS = [
  // Paths starting with "~" are fine detail, drawn thinner.
  // head: a lumpy dome that bulges into jowls
  'M128 360 C112 300 126 250 160 222 C170 196 196 176 222 172 C232 152 256 144 276 152 C290 140 316 140 330 152 C350 144 374 152 382 172 C410 176 432 196 440 222 C474 250 488 300 472 360',
  // horns, with ridges: tall outer left, inner left, small inner right, outer right
  'M168 236 C132 200 120 140 140 92 C150 150 178 186 208 204',
  '~M146 168 c8 4 16 4 22 0', '~M156 194 c8 4 16 3 22 -2',
  'M236 168 C226 136 232 104 254 80 C252 112 258 140 272 156',
  '~M240 132 c6 3 12 3 18 0',
  'M330 154 C342 134 346 112 344 94 C360 112 362 138 354 164',
  'M394 202 C424 184 448 156 456 112 C470 152 462 200 434 232',
  '~M452 152 c-8 4 -16 4 -22 0', '~M444 180 c-8 4 -16 3 -22 -2',
  // brow lumps and wrinkles
  '~M214 196 c8 -10 22 -10 28 0', '~M250 178 c6 -8 18 -8 24 0', '~M296 172 c6 -8 18 -8 24 0',
  '~M336 180 c6 -8 18 -8 24 0', '~M362 198 c8 -10 22 -10 28 0',
  '~M262 206 C280 198 320 198 338 206', '~M276 222 C290 216 310 216 324 222', '~M290 236 c6 -3 14 -3 20 0',
  // heavy lids, eyes, wonky pupils with a glint
  'M178 258 C182 212 278 212 282 258', 'M318 258 C322 212 418 212 422 258',
  'M230 262 m-44 0 a44 44 0 1 0 88 0 a44 44 0 1 0 -88 0',
  'M370 262 m-44 0 a44 44 0 1 0 88 0 a44 44 0 1 0 -88 0',
  'M218 254 m-13 0 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0',
  'M384 272 m-11 0 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0',
  '~M213 249 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0', '~M380 267 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0',
  // bags under the eyes, nostrils, cheek folds
  '~M190 306 C210 320 250 320 270 306', '~M200 320 C218 330 244 330 262 322',
  '~M330 306 C350 320 390 320 410 306', '~M338 322 C356 330 382 330 400 320',
  'M284 300 c-12 0 -14 14 -4 18 c4 2 8 0 8 -4', 'M316 300 c12 0 14 14 4 18 c-4 2 -8 0 -8 -4',
  '~M150 328 C160 352 162 380 150 410', '~M450 328 C440 352 438 380 450 410',
  '~M168 300 C176 312 178 326 174 338', '~M432 300 C424 312 422 326 426 338',
  // upper lip, doubled
  'M170 344 C220 318 380 318 430 344', '~M182 356 C226 336 374 336 418 356',
  // upper teeth: two fangs and a jumble of small ones
  'M198 352 L212 414 L228 348', 'M372 348 L388 414 L402 352',
  'M236 346 L240 368 L252 368 L254 343', 'M262 341 L266 360 L278 361 L279 339',
  'M288 339 L291 363 L304 363 L306 339', 'M314 340 L322 362 L330 341',
  'M338 342 L340 362 L352 362 L355 345',
  // shoulders, spikes and skin texture
  'M128 360 C112 420 92 450 60 478 C30 506 18 570 16 636',
  'M472 360 C488 420 508 450 540 478 C570 506 582 570 584 636',
  'M70 472 L52 432 L94 456', 'M530 472 L548 432 L506 456',
  'M40 540 L14 518 L46 512', 'M560 540 L586 518 L554 512',
  '~M74 562 c6 -8 6 -18 0 -24', '~M526 562 c-6 -8 -6 -18 0 -24',
  '~M102 604 c-4 -10 -2 -20 6 -26', '~M498 604 c4 -10 2 -20 -6 -26',
  '~M118 500 c4 6 10 8 16 6', '~M482 500 c-4 6 -10 8 -16 6',
  // chins
  'M200 510 C250 532 350 532 400 510', '~M222 534 C262 550 338 550 378 534', '~M290 514 c6 4 14 4 20 0',
  // neck rolls (keep these last: the gulp ripples them)
  '~M204 578 c12 6 26 8 40 8',
  'M176 560 C240 588 360 588 424 560', 'M158 600 C232 632 368 632 442 600',
];

const JAW_PATHS = [
  // lower lip, doubled, and chin
  'M170 344 C152 446 222 494 300 496 C378 494 448 446 430 344',
  '~M184 356 C172 440 232 480 300 482 C368 480 428 440 416 356',
  // lower teeth: fangs, small ones, a square one and a broken stub
  'M212 450 L228 400 L244 460', 'M356 460 L372 400 L388 450',
  'M258 472 L266 446 L276 476', 'M324 476 L334 446 L342 472',
  'M286 480 L288 460 L302 460 L304 480', 'M246 466 L249 455 L257 455 L259 468',
];

/** The jaw hinges at the corners of the mouth: shut, it is folded to this
    fraction of its open height. */
const SHUT = 0.2;
const shut = (k = SHUT) => `scaleY(${k})`;

function svgEl(paths: string[], extra?: (svg: SVGSVGElement) => void) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 600 640');
  svg.setAttribute('aria-hidden', 'true');
  extra?.(svg);
  const g = document.createElementNS(SVG, 'g');
  g.setAttribute('class', 'lines');
  for (const d of paths) {
    const p = document.createElementNS(SVG, 'path');
    const fine = d.startsWith('~');
    p.setAttribute('d', fine ? d.slice(1) : d);
    if (fine) p.setAttribute('class', 'fine');
    g.append(p);
  }
  svg.append(g);
  return { svg, g };
}

/* ---- the cards -------------------------------------------------------------- */

function cardEl(c: ReportCard) {
  return h('div', { class: 'reportCard' },
    h('div', { class: 'rcHead', style: { background: c.color } },
      h('span', { class: 'rcFile' }, c.file),
      h('span', { class: 'rcTitle' }, c.title),
    ),
    h('div', { class: 'rcBody' }, c.lines.map((l) => h('span', {}, l))),
  );
}

/* ---- the sequence ------------------------------------------------------------ */

export async function runFinale(cards: ReportCard[], opts: { ignoreReducedMotion?: boolean } = {}): Promise<void> {
  if (!opts.ignoreReducedMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const stage = h('div', { class: 'finale', role: 'presentation' });
  const monster = h('div', { class: 'monster' });
  const back = svgEl(BACK_PATHS, (svg) => {
    // the dark of the open mouth, behind the cards
    const mouth = document.createElementNS(SVG, 'ellipse');
    mouth.setAttribute('cx', '300'); mouth.setAttribute('cy', '412');
    mouth.setAttribute('rx', '118'); mouth.setAttribute('ry', '74');
    mouth.setAttribute('class', 'maw');
    svg.append(mouth);
  });
  const front = svgEl(JAW_PATHS);
  back.svg.classList.add('back');
  front.svg.classList.add('front');
  const cardLayer = h('div', { class: 'cardLayer' });
  monster.append(back.svg, front.svg);
  stage.append(monster, cardLayer);
  document.body.append(stage);

  const allPaths = [...back.g.querySelectorAll('path'), ...front.g.querySelectorAll('path')];
  const maw = back.svg.querySelector('.maw') as SVGElement;
  const jaw = front.g;

  // Before anything shows: every line undrawn, the jaw shut, the mouth closed.
  for (const p of allPaths) {
    const len = p.getTotalLength();
    p.dataset.len = String(len);
    p.style.strokeDasharray = `${len}`;
    p.style.strokeDashoffset = `${len}`;
  }
  jaw.style.transformBox = 'fill-box';
  jaw.style.transformOrigin = '50% 0%';
  jaw.style.transform = shut();
  maw.style.opacity = '0';

  // 1. Lights down.
  await stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: t(500), fill: 'forwards' }).finished;

  // 2. Cards lift off the trail and fan out across the top of the screen.
  const W = window.innerWidth, H = window.innerHeight;
  const cw = Math.min(210, W / 4.2), ch = cw * 0.68;
  const els = cards.map((c) => {
    const el = cardEl(c);
    el.style.width = `${cw}px`; el.style.height = `${ch}px`;
    cardLayer.append(el);
    return el;
  });
  const fan = els.map((_, i) => {
    const n = els.length, t = n === 1 ? 0.5 : i / (n - 1);
    return { x: W * (0.14 + 0.72 * t) - cw / 2, y: H * 0.16 + Math.sin(t * Math.PI) * -18, r: (t - 0.5) * 18 };
  });
  await Promise.all(els.map((el, i) => {
    const from = cards[i].from;
    const start = from
      ? `translate(${from.left + from.width / 2 - cw / 2}px, ${from.top + from.height / 2 - ch / 2}px) scale(${Math.max(0.15, from.width / cw)}) rotate(0deg)`
      : `translate(${W / 2 - cw / 2}px, ${-ch}px) scale(.4)`;
    const f = fan[i];
    return el.animate([
      { transform: start, opacity: 0 },
      { opacity: 1, offset: 0.25 },
      { transform: `translate(${f.x}px, ${f.y}px) scale(1) rotate(${f.r}deg)`, opacity: 1 },
    ], { duration: t(900), delay: t(i * 110), easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'forwards' }).finished;
  }));

  // 3. The creature draws itself in while the cards collapse into a stack.
  const mon = monster.getBoundingClientRect();
  const scale = mon.width / 600;
  const mouthX = mon.left + 300 * scale, mouthY = mon.top + 412 * scale;
  const stackX = W / 2 - cw / 2, stackY = Math.max(16, mon.top - ch * 0.9);

  allPaths.forEach((p, i) => {
    const len = Number(p.dataset.len);
    p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
      { duration: t(900), delay: t(80 + (i % 12) * 55), easing: 'ease-out', fill: 'forwards' });
  });

  await Promise.all(els.map((el, i) =>
    el.animate([
      { transform: `translate(${fan[i].x}px, ${fan[i].y}px) scale(1) rotate(${fan[i].r}deg)` },
      { transform: `translate(${stackX + (i - 2) * 3}px, ${stackY + i * -3}px) scale(.62) rotate(${(i - 2) * 3}deg)` },
    ], { duration: t(650), delay: t(500 + i * 60), easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished,
  ));
  await wait(250);

  // 4. The jaw drops.
  maw.animate([{ opacity: 0 }, { opacity: 1 }], { duration: t(300), fill: 'forwards' });
  await jaw.animate([{ transform: shut() }, { transform: 'scaleY(1.06)', offset: 0.8 }, { transform: 'scaleY(1)' }],
    { duration: t(520), easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'forwards' }).finished;
  await wait(220);

  // 5. In they go: down, smaller, behind the lower teeth.
  await Promise.all(els.map((el, i) =>
    el.animate([
      { transform: `translate(${stackX + (i - 2) * 3}px, ${stackY + i * -3}px) scale(.62) rotate(${(i - 2) * 3}deg)`, opacity: 1 },
      { transform: `translate(${mouthX - cw / 2}px, ${mouthY - ch / 2 - 30 * scale}px) scale(.32) rotate(${(i - 2) * 8}deg)`, opacity: 1, offset: 0.7 },
      { transform: `translate(${mouthX - cw / 2}px, ${mouthY - ch / 2 + 60 * scale}px) scale(.14) rotate(${(i - 2) * 14}deg)`, opacity: 0 },
    ], { duration: t(760), delay: t(i * 70), easing: 'cubic-bezier(.55,0,.75,.4)', fill: 'forwards' }).finished,
  ));

  // 6. Snap. Shudder. Gulp.
  maw.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t(160), fill: 'forwards' });
  await jaw.animate([{ transform: 'scaleY(1)' }, { transform: shut(SHUT - 0.06), offset: 0.7 }, { transform: shut() }],
    { duration: t(220), easing: 'cubic-bezier(.6,0,.9,.6)', fill: 'forwards' }).finished;
  // Shake the two SVGs, not their box: a transform on the box would make it
  // its own layer, and the cards could no longer pass between back and front.
  for (const svg of [back.svg, front.svg]) svg.animate([
    { transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' },
    { transform: 'translateX(-5px)' }, { transform: 'translateX(0)' },
  ], { duration: t(360)});
  const rolls = [...back.g.querySelectorAll('path')].slice(-2);
  rolls.forEach((r, i) => r.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(1.12)' }, { transform: 'scaleX(1)' }],
    { duration: t(420), delay: t(380 + i * 150), easing: 'ease-in-out' }));
  await wait(1250);

  // 7. Lights up.
  await stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t(600), fill: 'forwards' }).finished;
  stage.remove();
}
