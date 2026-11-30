/**
 * PhDilutionScene-labelled - blk-l03-07-02-s04 (explain). The pH scale, told in
 * five beats: one ten-fold step at a time on a draining cut-away; the whole
 * 0-14 ruler with a slider and the counts it stands for; the nimbu-vinegar gap
 * beside the chemist's acid; and the two rooms from III.6, where a strong acid
 * lets all sixty-three of its hydrogens out and a weak one lets one out and
 * keeps the rest at equilibrium.
 *
 * Beats (splitSteps counts 5):
 *   0 Step    - pH 1 to pH 2 to pH 3, the count falling to a tenth each time.
 *   1 Scale   - pH 0-14 as a small number: drag the marker, read the count;
 *               pure water at 7, acid below, base above.
 *   2 Gap     - nimbu 2.4 and vinegar 2.8 are not close, and the chemist's
 *               acid at 1 is sixty-odd times vinegar.
 *   3 Rooms   - the strong acid's wide door and the weak acid's narrow one:
 *               63 hydrogens out, or 1 out and 62 held back at equilibrium.
 *   4 Nails   - each step is ten times; strong gives up all, weak holds most back.
 *
 * Canvas: a ball field draining, a marker walking the ruler, sixty-three
 * hydrogen balls walking out of a door. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, font, drawCard } from '../shared/StoryKit.js';
import {
  SAMPLES, countFor, timesBetween, fmtCount, fmtTimes, fmtPh, phCol, litFor, liquidCol,
  drawBallField, drawCount, drawBeaker, drawRuler, drawRulerMark,
  drawLadder, drawLadderMark, drawRows, drawRoom, drawH, drawBench,
} from './PhKit.js';

const S_STEP = 0, S_SCALE = 1, S_GAP = 2, S_ROOMS = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_STEP, dwellMs: null }],
  [{ idx: S_SCALE, dwellMs: null }],
  [{ idx: S_GAP, dwellMs: null }],
  [{ idx: S_ROOMS, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const RULER = { x: 30, y: 46, w: 620, h: 20 };
const STEP_S = 1.05;              // one ten-fold step, compressed
const WALK_LAST = 3;              // pH 1 -> 2 -> 3
const ROOM_H = 63;                // hydrogens on each acid: 1 in 63 is the 63x gap
const RUN_S = 2.1;
const GAP = [
  { key: 'acid', ph: 1.0, note: '63\u00d7 vinegar' },
  { key: 'nimbu', ph: 2.4, note: '2.5\u00d7 vinegar' },
  { key: 'vinegar', ph: 2.8, note: 'the one to match' },
];

export class PhDilutionSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The pH scale in five beats. Each ten-fold dilution raises the pH by exactly one and cuts the loose hydrogen ' +
    'ions to a tenth: 1,000,000 at pH 1, then 100,000, then 10,000. A slider over the 0 to 14 scale prints the ' +
    'count for any pH, with pure water at 7 where one hydrogen ion meets one hydroxide ion, acid below and base ' +
    'above. The chemist\'s acid at pH 1 carries 63 times the hydrogen ions of vinegar at 2.8, and nimbu at 2.4 ' +
    'carries 2.5 times vinegar. And the two rooms show why: the strong acid lets all 63 of its hydrogens out, ' +
    'the weak one lets one out and holds 62 at equilibrium.';

  static CONTROLS = [
    { type: 'slider', id: 'ph', label: 'pH:', min: 0, max: 14, step: 0.1, value: 7, suffix: '' },
    { type: 'button', id: 'again', label: 'Walk it again' },
    { type: 'button', id: 'gap', label: 'Show the gap again' },
    { type: 'button', id: 'run', label: 'Let the acids run again' },
    { type: 'button', id: 'nails', label: 'Say the nails again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pH = 1;
    this._walkOn = false;
    this._wait = 0;
    this._mark = 7;
    this._markAt = -9;
    this._runT = -1;
    this._ran = false;
    this._seqAge = -9;       // clock at which the current beat's own sequence began
    this._fired = false;    // that sequence's one burst of confetti
    this._acted = false;
  }

  // -- Beats ------------------------------------------------------------------------------

  enter(stage) {
    this._acted = false;
    this._runT = -1;
    this._ran = false;
    this._seqAge = this.clock;
    this._fired = false;
    this._pH = 1;
    // Reset on every beat, not only on the one that walks: otherwise a beat
    // mounted straight onto inherits however long the earlier beat was watched.
    this._wait = 0;
    if (stage === S_STEP) {
      this._walkOn = true;
    } else {
      this._walkOn = false;
    }
    if (stage === S_SCALE) { this._mark = 7; this._markAt = -9; }
    if (stage === S_ROOMS) this._runT = 0;
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'ph') return this.stage !== S_SCALE;
    if (id === 'again') return this.stage !== S_STEP;
    if (id === 'gap') return this.stage !== S_GAP;
    if (id === 'run') return this.stage !== S_ROOMS;
    if (id === 'nails') return this.stage !== S_NAILS;
    return false;
  }
  isControlDisabled() { return this._walkOn || this._runT >= 0; }
  getControlValue(id) { return id === 'ph' ? this._mark : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'ph') {
      this._mark = Math.max(0, Math.min(14, Number(value)));
      this._markAt = this.clock;
    } else {
      this._acted = true;
      this._seqAge = this.clock;
      this._fired = false;
      if (id === 'again') { this._pH = 1; this._wait = 0; this._walkOn = true; }
      else if (id === 'run') { this._runT = 0; this._ran = false; }
    }
    this.requestUiUpdate?.();
  }

  // -- Frame --------------------------------------------------------------------------------

  busy() { return this._walkOn || this._runT >= 0; }

  update(d) {
    if (this._walkOn) {
      this._wait += d;
      if (this._wait >= STEP_S) {
        this._wait = 0;
        if (this._pH < WALK_LAST) this._pH += 1;
        if (this._pH >= WALK_LAST) this._walkOn = false;
      }
    }
    if (this._runT >= 0) {
      this._runT += d;
      if (this._runT > RUN_S) { this._runT = -1; this._ran = true; }
    }
  }

  /** Seconds since this beat's own sequence began, for pop-in staggering. */
  get _seq() { return this.clock - this._seqAge; }
  _pop() { return Math.max(0, Math.min(1, 1 - (this.clock - this._markAt) / 0.5)); }
  _fire(x, y) {
    if (this._fired) return;
    this._fired = true;
    this.celebrate(x, y, 28);
  }

  // -- Draw ---------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, 486, 672);
    drawRuler(ctx, c, RULER, this._rulerOpts());
    this._drawProp(ctx, c, t);
    if (this.stage === S_STEP) this._drawStep(ctx, c, t);
    else if (this.stage === S_SCALE) this._drawScale(ctx, c, t);
    else if (this.stage === S_GAP) this._drawGap(ctx, c, t);
    else if (this.stage === S_ROOMS) this._drawRooms(ctx, c, t);
    else this._drawNails(ctx, c, t);
  }

  _rulerOpts() {
    if (this.stage === S_SCALE) return { numbers: true, ends: true, neutralBelow: true };
    return { numbers: true, ends: false, neutral: null };
  }

  /** A jar of the chemist's acid on the bench, so every beat stands in one room. */
  _drawProp(ctx, c, t) {
    drawBeaker(ctx, c, { x0: 596, x1: 656, y0: 420, y1: 486 }, { depth: 0.5, col: liquidCol(c, 'glass'), t, bubbles: 4 });
    pill(ctx, c, 'acid', 626, 406, { bg: c.s5, size: 14 });
  }

  // -- Beat 0: one step, a tenth ------------------------------------------------------------

  _drawStep(ctx, c, t) {
    const card = { x: 20, y: 96, w: 310, h: 252 };
    pill2(ctx, c, card, 'one step, a tenth');
    drawBallField(ctx, c, { x: card.x + 16, y: card.y + 36, w: 150, h: 150 }, litFor(this._pH, 16 * 16), { cols: 16, col: c.s2 });
    drawCount(ctx, c, 260, 200, this._pH, { size: 22, lines: ['hydrogen ions', 'per 550 million', 'water'] });

    const lad = drawLadder(ctx, c, { x: 420, y: 110, w: 24, h: 220 }, { neutral: null });
    drawLadderMark(ctx, c, lad, this._pH, { label: `pH ${fmtPh(this._pH)}`, col: phCol(c, this._pH) });
    pill(ctx, c, 'ten times', 560, 170, { bg: c.accent, size: 15 });
    pill(ctx, c, 'a tenth', 560, 210, { bg: c.s2, size: 15 });
    if (!this._acted && !this._walkOn) {
      pill(ctx, c, 'walk it again', 560, 260, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }

    const strip = { x: 20, y: 360, w: 560, h: 112 };
    pill2(ctx, c, strip, 'the same beaker, thinner each time');
    for (let i = 0; i < WALK_LAST; i++) {
      const ph = i + 1;
      const cx = 118 + i * 182;
      const done = this._pH >= ph;
      pill(ctx, c, `pH ${ph}.0`, cx, 410, { bg: done ? phCol(c, ph) : c.labelMuted, size: 15 });
      ctx.save();
      ctx.fillStyle = done ? c.s2 : c.labelMuted;
      ctx.font = font(c, 800, 20, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(done ? fmtCount(countFor(ph)) : '?', cx, 450);
      ctx.restore();
      if (i < WALK_LAST - 1) pill(ctx, c, 'x10', cx + 91, 450, { bg: done ? c.accent : c.labelMuted, size: 15 });
    }
  }

  // -- Beat 1: pH as a small number ----------------------------------------------------------

  _drawScale(ctx, c, t) {
    const card = { x: 20, y: 130, w: 320, h: 232 };
    pill2(ctx, c, card, 'at this pH');
    drawBallField(ctx, c, { x: card.x + 14, y: card.y + 40, w: 108, h: 108 }, litFor(this._mark, 14 * 14), { cols: 14, col: c.s2 });
    drawCount(ctx, c, 238, 182, this._mark, { size: 22, pop: this._pop(), lines: ['hydrogen ions', 'per 550 million', 'water'] });
    const ratio = countFor(this._mark);
    const rel = ratio === 1 ? 'the same as pH 7'
      : ratio > 1 ? `${fmtTimes(ratio)} pH 7` : `pH 7 \u00d7 ${fmtCount(1 / ratio)}`;
    pill(ctx, c, rel, 238, 288, { bg: c.s5, size: 14 });
    drawRulerMark(ctx, c, RULER, this._mark, { text: `pH ${fmtPh(this._mark)}`, up: true, col: phCol(c, this._mark) });

    drawRows(ctx, c, { x: 352, y: 130, w: 308, h: 232 }, 'pH 2 against the rest', [
      { l: 'pH 3', r: 'ten times fewer', col: c.s3 },
      { l: 'pH 4', r: 'a hundred times fewer', col: c.s4 },
      { l: 'pH 8', r: 'a million times fewer', col: c.s2 },
    ], { rh: 34, dimLeft: false });
    pill(ctx, c, 'each step is ten times', 506, 320, { bg: c.accent, size: 15 });

    pill(ctx, c, 'below 7: acid', 150, 400, { bg: c.s6, size: 15 });
    pill(ctx, c, 'above 7: base', 320, 400, { bg: c.water, size: 15 });
    if (!this._acted) pill(ctx, c, 'drag the marker', 500, 400, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  // -- Beat 2: the gap between nimbu and vinegar ----------------------------------------------

  _drawGap(ctx, c, t) {
    for (let i = 0; i < GAP.length; i++) {
      const g = GAP[i];
      const s = SAMPLES[g.key];
      const box = { x: 20 + i * 220, y: 176, w: 200, h: 176 };
      const q = popAt(this._seq, 0.3 * i);
      const a = q ? Math.max(0.35, q.alpha) : 0.35;
      drawCardA(ctx, c, box, a);
      if (!q) continue;
      dashedLine(ctx, box.x + box.w / 2, box.y - 8, rulerXAt(RULER, g.ph), 78, alpha(c.labelMuted, 0.9 * q.alpha));
      drawRulerMark(ctx, c, RULER, g.ph, { col: c[s.col] });
      pill(ctx, c, s.name, box.x + box.w / 2, 198, { bg: c[s.col], size: 15, ...q });
      pill(ctx, c, `pH ${fmtPh(g.ph)}`, box.x + box.w / 2, 234, { bg: phCol(c, g.ph), size: 15, ...q });
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      ctx.fillStyle = c.s2;
      ctx.font = font(c, 800, 22, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fmtCount(countFor(g.ph)), box.x + box.w / 2, 274);
      ctx.restore();
      pill(ctx, c, g.note, box.x + box.w / 2, 320, { bg: i === 2 ? c.labelMuted : c.warning, size: 14, ...q });
    }
    pill(ctx, c, 'not one step: sixty-three', 330, 396, { bg: c.warning, size: 15 });
    pill(ctx, c, 'nimbu to vinegar: 2.5x', 330, 438, { bg: c.warning, size: 15 });
  }

  // -- Beat 3: the two rooms ------------------------------------------------------------------

  _drawRooms(ctx, c, t) {
    const panels = [
      { x: 20, ph: 1.0, name: "chemist's acid", kind: 'strong', out: ROOM_H, door: 1.0, col: c.s5, chip: c.s6 },
      { x: 350, ph: 2.8, name: "vinegar's acid", kind: 'weak', out: 1, door: 0.22, col: c.s2, chip: c.s2 },
    ];
    for (const P of panels) {
      const box = { x: P.x, y: 110, w: 310, h: 262 };
      drawCardA(ctx, c, box, 1);
      pill(ctx, c, P.name, box.x + 16, box.y + 18, { bg: P.col, size: 14, align: 'left' });
      pill(ctx, c, P.kind, box.x + box.w - 16, box.y + 18, { bg: P.chip, size: 14, align: 'right' });
      const room = drawRoom(ctx, c, { x: box.x + 12, y: box.y + 44, w: 286, h: 160 }, { roomW: 148, door: P.door });
      this._drawBalls(ctx, c, P, room, box);
      pill(ctx, c, `${P.out} of ${ROOM_H} out`, box.x + box.w / 2, box.y + 224, { bg: P.out > 1 ? c.bad : c.warning, size: 15 });
      pill(ctx, c, fmtCount(countFor(P.ph)), box.x + box.w / 2, box.y + 252, { bg: c.s2, size: 15 });
    }
    pill(ctx, c, 'gives up every hydrogen', 190, 404, { bg: c.s6, size: 15 });
    pill(ctx, c, 'holds most back, at equilibrium', 440, 404, { bg: c.s2, size: 15 });
    if (!this._acted && this._runT < 0) pill(ctx, c, 'run the doors', 340, 444, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    this._fire(175, 200);
  }

  /**
   * Sixty-three hydrogens. Each one leaves its row in the room, walks to the
   * doorway, and only then spreads out into the water - so they all go through
   * the door, and a narrow door is visibly a slow way out.
   */
  _drawBalls(ctx, c, P, room, box) {
    const t = this._runT < 0 ? (this._ran ? 1 : 0) : Math.min(1, this._runT / RUN_S);
    const inX = room.rx0 + 66, inW = room.rx1 - inX - 12;
    const outX = room.rx1 + 12, outW = box.x + box.w - 16 - outX;
    const y0 = room.y0 + 10, h = room.y1 - y0 - 26;
    const doorY = room.doorY;
    for (let i = 0; i < ROOM_H; i++) {
      // the strong acid empties; the weak one lets a single hydrogen slip out
      const u = P.out > 1
        ? Math.max(0, Math.min(1, (t * RUN_S - i * 0.019) / 0.7))
        : i === 0 ? Math.max(0, Math.min(1, (t * RUN_S - 0.4) / 0.5)) : 0;
      const e = u * u * (3 - 2 * u);
      const icol = Math.floor(i / 8), irow = i % 8;
      const oc = P.out > 1 ? i : 0;
      const ocol = Math.floor(oc / 9), orow = oc % 9;
      const ax = inX + (irow / 7) * inW;
      const ay = y0 + (icol / 7) * h;
      const bx = outX + ((orow + 0.5) / 9) * outW;
      const by = y0 + ((ocol + 0.5) / 7) * h + 5;
      // two legs: into the doorway, then out of it
      const first = e < 0.5 ? ease(e * 2) : 1;
      const second = e < 0.5 ? 0 : ease((e - 0.5) * 2);
      const x = ax + (room.rx1 - ax) * first + (bx - room.rx1) * second;
      const y = ay + (doorY - ay) * first + (by - doorY) * second;
      const inDoor = e > 0.03 && e < 0.97;
      drawH(ctx, x, y, inDoor ? 4.4 : 5, c.s2, 0, { face: !inDoor });
    }
  }

  // -- Beat 4: the nails -----------------------------------------------------------------------

  _drawNails(ctx, c, t) {
    const lad = drawLadder(ctx, c, { x: 44, y: 140, w: 24, h: 250 }, { neutral: null });
    drawLadderMark(ctx, c, lad, 1.0, { label: "chemist's acid", col: c.s5 });
    pill(ctx, c, 'pure water', 96, 270, { bg: c.good, size: 15, align: 'left' });
    drawRulerMark(ctx, c, RULER, 1.0, { up: true, col: c.s5 });
    const chips = [
      { y: 180, text: 'each step of pH is ten times', bg: c.accent },
      { y: 240, text: 'a strong acid gives up every hydrogen ion', bg: c.s6 },
      { y: 300, text: 'a weak one holds most back, at equilibrium', bg: c.s2 },
    ];
    for (let i = 0; i < chips.length; i++) {
      const q = popAt(this._seq, 0.25 + i * 0.45);
      if (q) pill(ctx, c, chips[i].text, 460, chips[i].y, { bg: chips[i].bg, size: 15, ...q });
    }
    const card = { x: 268, y: 348, w: 300, h: 112 };
    pill2(ctx, c, card, 'at pH 7, one of each');
    drawBallField(ctx, c, { x: card.x + 16, y: card.y + 38, w: 58, h: 58 }, 1, { cols: 12, col: c.s2 });
    pill(ctx, c, '1 hydrogen ion', 452, 394, { bg: c.s2, size: 15 });
    pill(ctx, c, '1 hydroxide ion', 452, 432, { bg: c.s3, size: 15 });
    if (this._seq > 1.5) this._fire(460, 200);
    if (!this._acted) pill(ctx, c, 'say the nails again', 140, 440, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}

// -- small local pieces --------------------------------------------------------------------

/** Smoothstep, so the hydrogens ease out of the door instead of sliding. */
function ease(u) { return u * u * (3 - 2 * u); }

function pill2(ctx, c, box, title) {
  drawCardA(ctx, c, box, 1);
  pill(ctx, c, title, box.x + 16, box.y + 18, { bg: c.s5, size: 14, align: 'left' });
}

function drawCardA(ctx, c, box, a = 1) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h, a);
}

function rulerXAt(box, ph) { return box.x + 1 + (ph / 14) * (box.w - 2); }

function dashedLine(ctx, x1, y1, x2, y2, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}
