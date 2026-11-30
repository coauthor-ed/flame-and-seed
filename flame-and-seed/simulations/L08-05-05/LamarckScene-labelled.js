/**
 * LamarckScene-labelled - blk-l08-05-05-s04 (explain). The five paragraphs of
 * the slide, one beat each: what an animal does in its life and what its gametes
 * carry, the finch that got the big-beak slip by chance, a population with
 * nothing to choose from, the four things that nails, and the honest footnote
 * about the marks on the tape's spools.
 *
 * Beats (splitSteps() counts 5):
 *   0 Body    - a mouse on a wheel: its body changes and the tape in the gamete
 *               beside it does not. Below, a blacksmith's arms and his child's.
 *   1 Chance  - finches with every beak size over a sieve, and a track where the
 *               big-beak slip turns up at a generation nobody chose.
 *               "Run the slips again" re-rolls it somewhere else.
 *   2 NoVar   - the same island with 12 identical finches: the sieve has nothing
 *               to keep, the world changes, and all 12 go.
 *   3 Nails   - the four takeaways over a quiet bench: the tape and the sieve.
 *   4 Wrinkle - a mark on the tape's spools that passes a few generations, is
 *               lost, and leaves the spellings alone. "Wear the mark" toggles it.
 *
 * Canvas: the wheel turning, slips arriving on a track and finches falling
 * through a sieve are all motion, so this is a canvas scene. Labels are chips
 * only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, popAt, alpha, darken, rr } from '../shared/StoryKit.js';
// The finch is the course's own, from the island lesson that came before this one.
import { drawFinch } from '../L08-05-04/IslandSplitKit.js';
import {
  POP, TRACK,
  Held, chipOff, panel, drawMouse, drawKid, drawCell, drawTape, drawSieve,
  drawTrack, SlipRun, Nudge, SEED,
} from './LamarckKit.js';

const S_BODY = 0, S_CHANCE = 1, S_NOVAR = 2, S_NAILS = 3, S_WRINKLE = 4;

const BEAT_STEP_MAP = [
  [{ idx: S_BODY, dwellMs: null }],
  [{ idx: S_CHANCE, dwellMs: null }],
  [{ idx: S_NOVAR, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
  [{ idx: S_WRINKLE, dwellMs: null }],
];

/** The two halves of beat 0: what the body does, and what the gametes carry. */
const BODY_CARD = { x: 20, y: 62, w: 300, h: 240 };
const GENE_CARD = { x: 360, y: 62, w: 300, h: 240 };
const SMITH_CARD = { x: 20, y: 316, w: 640, h: 154 };
const SIEVE_CARD = { x: 20, y: 62, w: 640, h: 400 };
const NAIL_CARD = { x: 20, y: 62, w: 640, h: 400 };
const WRINK_CARD = { x: 20, y: 62, w: 640, h: 400 };

const POP_X = 100, POP_STEP = 46, POP_Y = 118;
const SIEVE = { x: 340, y: 176, w: 340, h: 62 };
const KEPT_X = 100, KEPT_STEP = 46, KEPT_Y = 286;
const TL_Y = 356;

const NAILS = [
  { text: 'the body cannot write the tape', col: 's4', at: 0.2 },
  { text: 'mutations are random', col: 's1', at: 0.7 },
  { text: 'nothing is ordered', col: 's2', at: 1.2 },
  { text: 'selection needs variation', col: 's3', at: 1.7 },
];

export class LamarckSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What an animal does in its life changes its body and not the DNA it hands on: a mouse put on a wheel grows ' +
    'stronger arms while the tape in the cell set aside early keeps the same six marks, and a blacksmith\'s child ' +
    'grows arms of his own. A species cannot order the slip it needs: on an island the deep beaks were already there, ' +
    'the big-beak slip turned up by chance, the ones that did not have it starved, and each replay puts the slip on ' +
    'a different generation. A population with no variation cannot change at all, because the sieve has nothing to ' +
    'keep when the world changes. One small honest footnote: some marks on the tape\'s spools pass through a few ' +
    'generations and open or close genes. They are real, small and reversible, and they do not change the spellings.';

  static CONTROLS = [
    { type: 'button', id: 'use', label: 'Use it: spin the wheel' },
    { type: 'button', id: 'slips', label: 'Run the slips again' },
    { type: 'button', id: 'mark', label: 'Wear the mark' },
  ];

  constructor(container, config) {
    super(container, config);
    this._hold = new Held();
    this._slips = new SlipRun(SEED);
    this._nudge = new Nudge(1.2);
    this._wear = 0;
    this._marks = 6;
    this._seedCounter = 0;
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    // reset on every beat, not only the two that draw the sieve: the nails beat
    // still shows the "the slips are running" chip and still offers the button
    // that starts the run, so a scene mounted straight onto it has to hold the
    // same run as one that walked there
    this._slips.reset(SEED + this._seedCounter, stage === S_NOVAR);
    if (stage === S_BODY) { this._nudge.reset(); this._wear = 0; }
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (id === 'use') return this.stage !== S_BODY;
    if (id === 'slips') return this.stage < S_CHANCE || this.stage > S_NAILS;
    if (id === 'mark') return this.stage !== S_WRINKLE;
    return true;
  }

  isControlDisabled(id) {
    if (id === 'use') return this._nudge.busy;
    if (id === 'slips') return this._slips.busy;
    return false;
  }

  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'use') this._nudge.go();
    else if (id === 'slips') {
      this._seedCounter += 1;
      this._slips.reset(SEED + this._seedCounter, this.stage === S_NOVAR);
      this._slips.run();
    } else if (id === 'mark') this._wear = this._wear ? 0 : 1;
    this.requestUiUpdate?.();
  }

  update(d) {
    this._slips.step(d);
    this._nudge.step(d);
  }

  busy() { return this._slips.busy || this._nudge.busy; }

  // -- Draw ------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    switch (this.stage) {
      case S_BODY: this._drawBody(ctx, c, t); break;
      case S_CHANCE: this._drawSieve(ctx, c, t, false); break;
      case S_NOVAR: this._drawSieve(ctx, c, t, true); break;
      case S_NAILS: this._drawNails(ctx, c, t); break;
      default: this._drawWrinkle(ctx, c, t); break;
    }
  }

  // -- Beat 0: the body and the gametes --------------------------------------------------------

  _drawBody(ctx, c, t) {
    const u = this._nudge.v;
    panel(ctx, c, BODY_CARD.x, BODY_CARD.y, BODY_CARD.w, BODY_CARD.h, null, c.s7);
    pill(ctx, c, 'what the animal does', BODY_CARD.x + 16, BODY_CARD.y + 22, { bg: c.s7, size: 14, align: 'left' });
    this._drawWheel(ctx, c, 170, 190, 46, u * 9, t);
    drawMouse(ctx, c, { x: 170, y: 152 - u * 8, s: 0.9 + u * 0.34, tail: 1, t, col: c.waste });
    pill(ctx, c, u > 0.9 ? 'the body grew' : 'the body', 170, 254, { bg: u > 0.9 ? c.good : chipOff(c), size: 15 });
    // the wall the body's history cannot cross
    ctx.save();
    rr(ctx, 330, BODY_CARD.y + 8, 20, BODY_CARD.h - 16, 5);
    ctx.fillStyle = darken(c.bgDeep, 0.1);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 10; i++) {
      const yy = BODY_CARD.y + 14 + i * 22;
      ctx.beginPath();
      ctx.moveTo(333, yy);
      ctx.lineTo(347, yy + 12);
      ctx.stroke();
    }
    ctx.restore();

    panel(ctx, c, GENE_CARD.x, GENE_CARD.y, GENE_CARD.w, GENE_CARD.h, null, c.s4);
    pill(ctx, c, 'what the gametes carry', GENE_CARD.x + 16, GENE_CARD.y + 22, { bg: c.s4, size: 14, align: 'left' });
    // a short line of cells set aside early, with the tape inside the big one
    ctx.strokeStyle = alpha(c.s4, 0.5);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(420, 130);
    ctx.lineTo(470, 152);
    ctx.moveTo(430, 202);
    ctx.lineTo(472, 172);
    ctx.stroke();
    ctx.setLineDash([]);
    drawCell(ctx, c, { x: 508, y: 158, r: 30, col: c.s4, t, ph: 1 });
    drawTape(ctx, c, { x: 508, y: 158, s: 0.85, marks: this._marks });
    drawCell(ctx, c, { x: 420, y: 130, r: 15, col: c.s4, t, ph: 2 });
    drawCell(ctx, c, { x: 430, y: 202, r: 13, col: c.s4, t, ph: 3 });
    pill(ctx, c, 'set aside early', 508, 226, { bg: c.s4, size: 14 });
    pill(ctx, c, `tape: ${this._marks} marks`, 508, 252, { bg: c.s5, size: 15 });
    pill(ctx, c, u > 0.9 ? 'unchanged' : 'no edits to the letters', 508, 280, { bg: u > 0.9 ? c.s2 : chipOff(c), size: 14 });

    panel(ctx, c, SMITH_CARD.x, SMITH_CARD.y, SMITH_CARD.w, SMITH_CARD.h, null, c.s2);
    pill(ctx, c, 'a blacksmith and his child', SMITH_CARD.x + 16, SMITH_CARD.y + 22, { bg: c.s2, size: 14, align: 'left' });
    drawKid(ctx, c, { x: 220, y: 424, s: 1.3, arm: 9, t, col: c.s2 });
    pill(ctx, c, 'the blacksmith: strong arms', 220, 456, { bg: c.s2, size: 14 });
    drawKid(ctx, c, { x: 470, y: 432, s: 1, arm: 5, t, col: c.s7 });
    pill(ctx, c, 'the child: arms of his own', 470, 456, { bg: c.s7, size: 14 });
  }

  /** The wheel the mouse runs on: spokes turning with the nudge. */
  _drawWheel(ctx, c, x, y, r, spin, t) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.wood, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = c.wood;
    ctx.fill();
    ctx.strokeStyle = darken(c.bgDeep, 0.05);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = spin + (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7);
      ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.wood, 0.5);
    ctx.fill();
    ctx.restore();
  }

  // -- Beats 1 and 2: the sieve ----------------------------------------------------------------

  _drawSieve(ctx, c, t, identical) {
    const s = this._slips;
    const gone = s.gen >= s.gens;
    panel(ctx, c, SIEVE_CARD.x, SIEVE_CARD.y, SIEVE_CARD.w, SIEVE_CARD.h, null, identical ? c.s4 : c.s5);
    pill(ctx, c, identical ? 'no variation' : 'every beak size there is', SIEVE_CARD.x + 16, SIEVE_CARD.y + 22, { bg: identical ? c.s4 : c.s5, size: 14, align: 'left' });
    const gen = this._hold.get('eg', s.gen, this.clock);
    pill(ctx, c, gone ? 'the run is over' : `gen ${gen} of ${TRACK}`, SIEVE_CARD.x + SIEVE_CARD.w - 16, SIEVE_CARD.y + 22, { bg: chipOff(c), size: 14, align: 'right' });

    // Ranked by beak, largest first. Survival here is decided by position in this
    // array (lost = i >= aliveNow, and the kept row redraws beaks[0..kept-1]), so
    // the ranking IS the sieve: the deep-beaked birds are the ones that feed, and
    // the shallow ones are the ones marked lost. Do not reorder it to tidy.
    const beaks = identical
      ? new Array(POP).fill(9)
      : [12, 12, 12, 12, 9, 9, 9, 9, 6, 6, 6, 6];
    for (let i = 0; i < POP; i++) {
      const lost = i >= s.aliveNow;
      // The four deep beaks were standing before the drought, so they are the
      // ones that fit from the first generation - no slip has to arrive first.
      const big = !identical && beaks[i] >= 12;
      drawFinch(ctx, c, POP_X + i * POP_STEP, lost ? POP_Y + 10 : POP_Y + 2, 0.9, beaks[i],
        big ? c.s3 : c.s5, t, { mood: lost ? 'x' : 'calm', alpha: lost ? 0.4 : 1 });
    }
    pill(ctx, c, `${POP} in`, SIEVE_CARD.x + 16, 254, { bg: chipOff(c), size: 14, align: 'left' });

    drawSieve(ctx, c, { x: SIEVE.x, y: SIEVE.y, w: SIEVE.w, h: SIEVE.h, col: identical ? c.s4 : c.stroke });
    pill(ctx, c, identical ? 'a sieve with nothing to keep' : 'a sieve', SIEVE.x, SIEVE.y - 24, { bg: identical ? c.s4 : chipOff(c), size: 14 });

    const kept = s.aliveNow;
    for (let i = 0; i < kept; i++) {
      drawFinch(ctx, c, KEPT_X + i * KEPT_STEP, KEPT_Y, 0.9, beaks[i], c.s3, t);
    }
    pill(ctx, c, `${kept} kept`, SIEVE_CARD.x + SIEVE_CARD.w - 16, 254, { bg: kept ? c.good : c.bad, size: 14, align: 'right' });

    drawTrack(ctx, c, {
      x0: 60, x1: 620, y: TL_Y, gens: TRACK, upto: s.gen, hot: c.accent,
      marks: s.slips().map((m) => ({ gen: m.gen, col: c[m.col] })),
    });
    if (!identical) {
      pill(ctx, c, 'a slip, by chance', trackXAt(s.big), TL_Y - 26, { bg: c.s2, size: 14 });
      pill(ctx, c, 'big beaks already here: 4', 20, 414, { bg: gone ? c.warning : c.accent, size: 15, align: 'left' });
      pill(ctx, c, gone ? 'nobody ordered it' : 'the slips keep coming', 660, 414, {
        bg: gone ? c.s2 : c.accent, size: 15, align: 'right', scale: gone ? 1 : 1 + 0.05 * Math.sin(t * 5),
      });
    } else {
      pill(ctx, c, '12 identical beaks', 340, 414, { bg: c.s4, size: 15 });
      pill(ctx, c, gone ? 'all 12 gone' : 'the world changes', 660, 414, {
        bg: gone ? c.bad : c.accent, size: 15, align: 'right', scale: gone ? 1 : 1 + 0.05 * Math.sin(t * 5),
      });
    }
    if (gone && identical) {
      const p = popAt(this.age, 0.1);
      if (p) pill(ctx, c, 'nothing to choose from', 20, 414, { bg: c.bad, size: 15, align: 'left', ...p });
    } else if (gone) {
      const p = popAt(this.age, 0.1);
      if (p) pill(ctx, c, 'the ones that got it by chance fed', 20, 444, { bg: c.good, size: 15, align: 'left', ...p });
    }
  }

  // -- Beat 3: the four nails -------------------------------------------------------------------

  _drawNails(ctx, c, t) {
    panel(ctx, c, NAIL_CARD.x, NAIL_CARD.y, NAIL_CARD.w, NAIL_CARD.h, null, c.s5);
    pill(ctx, c, 'what this nails', NAIL_CARD.x + 16, NAIL_CARD.y + 22, { bg: c.s5, size: 14, align: 'left' });
    drawShelf(ctx, c, 70, 610, 300);
    drawTape(ctx, c, { x: 168, y: 272, s: 1.2, marks: 6 });
    pill(ctx, c, 'the tape', 168, 196, { bg: c.s5, size: 15 });
    drawCell(ctx, c, { x: 292, y: 268, r: 20, col: c.s4, t, ph: 1 });
    drawSieve(ctx, c, { x: 500, y: 214, w: 250, h: 60, col: c.stroke });
    for (let i = 0; i < 4; i++) {
      drawFinch(ctx, c, 404 + i * 62, 190, 0.85, [7, 9, 12, 9][i], c.s5, t);
    }
    pill(ctx, c, 'variation, and a sieve', 500, 336, { bg: c.s3, size: 15 });
    for (let i = 0; i < NAILS.length; i++) {
      const n = NAILS[i];
      const q = popAt(this.age, n.at);
      if (!q) continue;
      const col = i % 2 ? 480 : 200;
      const row = i < 2 ? 386 : 432;
      pill(ctx, c, n.text, col, row, { bg: c[n.col], size: 15, ...q });
    }
    if (this._slips.moving) pill(ctx, c, 'the slips are running', 660, NAIL_CARD.y + 22, { bg: c.accent, size: 14, align: 'right' });
  }

  // -- Beat 4: the honest footnote --------------------------------------------------------------

  _drawWrinkle(ctx, c, t) {
    const on = this._wear === 1;
    panel(ctx, c, WRINK_CARD.x, WRINK_CARD.y, WRINK_CARD.w, WRINK_CARD.h, null, c.s5);
    pill(ctx, c, 'one honest footnote', WRINK_CARD.x + 16, WRINK_CARD.y + 22, { bg: c.s5, size: 14, align: 'left' });
    drawTape(ctx, c, { x: 210, y: 210, s: 1.5, marks: on ? 7 : 6 });
    pill(ctx, c, 'the tape, a few generations on', 210, 140, { bg: c.s5, size: 15 });
    pill(ctx, c, on ? 'one mark open' : 'no marks open', 210, 282, { bg: on ? c.warning : chipOff(c), size: 15 });
    pill(ctx, c, 'the spellings do not change', 210, 320, { bg: c.good, size: 15 });

    drawFinch(ctx, c, 500, 214, 1.7, 12, on ? c.s3 : c.s5, t);
    pill(ctx, c, on ? 'a finch, a few generations on' : 'a finch, as before', 500, 288, { bg: on ? c.warning : chipOff(c), size: 15 });
    pill(ctx, c, on ? 'passed on for a few generations' : 'lost within a few', 500, 326, { bg: on ? c.s3 : chipOff(c), size: 15 });

    const p = popAt(this.age, 0.2);
    if (p) pill(ctx, c, 'real, small and reversible', 20, 412, { bg: c.warning, size: 16, align: 'left', ...p });
    pill(ctx, c, on ? 'off again' : 'wear it, then lose it', 660, 412, { bg: on ? c.s3 : c.accent, size: 15, align: 'right', scale: on ? 1 : 1 + 0.05 * Math.sin(t * 5) });
    pill(ctx, c, 'a wrinkle, not a return', 340, 444, { bg: c.s4, size: 16 });
  }
}

function trackXAt(gen) { return 60 + (560 * gen) / TRACK; }
