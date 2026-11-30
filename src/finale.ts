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
   Coordinates are in a 600 × 640 box; the mouth's centre is at (300, 385). */

const BACK_PATHS = [
  // head dome, lumpy on top
  'M150 335 C138 265 160 205 205 182 C222 160 248 150 268 158 C282 146 318 146 332 158 C352 150 378 160 395 182 C440 205 462 265 450 335',
  // horns: outer left, inner left, inner right, outer right
  'M182 210 C150 182 140 138 150 104 C164 146 186 168 214 184',
  'M246 160 C238 132 242 108 258 88 C258 116 264 140 276 152',
  'M324 152 C336 140 342 116 342 88 C358 108 362 132 354 160',
  'M386 184 C414 168 436 146 450 104 C460 138 450 182 418 210',
  // brow lumps and wrinkles
  'M226 200 C238 190 254 190 262 198', 'M338 198 C346 190 362 190 374 200',
  'M284 182 C294 176 306 176 316 182', 'M278 206 C292 200 308 200 322 206',
  // eyes and pupils
  'M230 255 m-42 0 a42 42 0 1 0 84 0 a42 42 0 1 0 -84 0',
  'M370 255 m-42 0 a42 42 0 1 0 84 0 a42 42 0 1 0 -84 0',
  'M222 262 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0',
  'M362 262 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0',
  // bags under the eyes
  'M196 296 C214 308 246 308 262 296', 'M338 296 C354 308 386 308 404 296',
  // nostrils
  'M282 300 c-8 2 -10 12 -2 14', 'M318 300 c8 2 10 12 2 14',
  // upper lip
  'M172 338 C220 318 380 318 428 338',
  // upper teeth: big fangs and little ones
  'M204 333 L214 384 L226 328', 'M366 328 L382 384 L394 333',
  'M240 325 L248 352 L258 323', 'M272 322 L278 344 L286 321',
  'M314 321 L322 344 L328 322', 'M342 323 L352 352 L360 325',
  // shoulders and spikes
  'M150 335 C130 392 112 430 78 462 C46 494 30 560 26 630',
  'M450 335 C470 392 488 430 522 462 C554 494 570 560 574 630',
  'M84 456 L70 420 L104 440', 'M516 456 L530 420 L496 440',
  'M60 520 L36 500 L66 498', 'M540 520 L564 500 L534 498',
  // neck rolls below the jaw
  'M182 548 C240 572 360 572 418 548', 'M168 590 C236 618 364 618 432 590',
];

const JAW_PATHS = [
  // lower lip and chin
  'M172 338 C160 430 222 470 300 472 C378 470 440 430 428 338',
  // lower teeth
  'M210 432 L222 392 L234 440', 'M366 440 L378 392 L390 432',
  'M252 452 L260 424 L270 456', 'M330 456 L340 424 L348 452',
  'M290 460 L300 438 L310 460',
  // chins
  'M206 494 C250 514 350 514 394 494', 'M224 520 C262 534 338 534 376 520',
];

function svgEl(paths: string[], extra?: (svg: SVGSVGElement) => void) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 600 640');
  svg.setAttribute('aria-hidden', 'true');
  extra?.(svg);
  const g = document.createElementNS(SVG, 'g');
  g.setAttribute('class', 'lines');
  for (const d of paths) {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', d);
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
    mouth.setAttribute('cx', '300'); mouth.setAttribute('cy', '400');
    mouth.setAttribute('rx', '118'); mouth.setAttribute('ry', '72');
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
  jaw.style.transform = 'translateY(-78px)';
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
  const mouthX = mon.left + 300 * scale, mouthY = mon.top + 395 * scale;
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
  await jaw.animate([{ transform: 'translateY(-78px)' }, { transform: 'translateY(6px)', offset: 0.8 }, { transform: 'translateY(0)' }],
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
  await jaw.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-82px)', offset: 0.7 }, { transform: 'translateY(-78px)' }],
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
