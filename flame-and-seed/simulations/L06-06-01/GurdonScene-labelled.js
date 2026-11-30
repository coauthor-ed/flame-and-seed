/**
 * GurdonScene-labelled - blk-l06-06-01-s04 (explain). Replays what came out of
 * the fifty eggs, part by part: what one gut nucleus built, why a gut cell and
 * a nerve cell keep the same tape, the egg letting the chromatin go, the fifty
 * years to the Nobel Prize, and the whole tape in every cell.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Built   - the fifty-try grid, and the six cell types one gut nucleus made.
 *   1 Pages   - a gut cell and a nerve cell: the same tape, one page open in
 *               each. Tap either cell to open the other's page instead.
 *   2 Book    - the tape as six knots, and the egg's proteins opening every one
 *               of them, left to right.
 *   3 Years   - 1962, 1996 and 2012 on one time axis, with a tadpole and a
 *               frog (both 1962), a sheep and a medal, and a marker walking the fifty years.
 *   4 Whole   - the same tape in three cells, three different pages open, and
 *               the gut nucleus given a fresh start.
 *
 * Canvas: the knots opening, the copies coming off them and the marker on the
 * timeline all move; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawCard, pill, popAt, mix, alpha, lighten } from '../shared/StoryKit.js';
import {
  CELL_TYPES, patchOf, typeCol, startLoose, UNWIND_S, TRIES, countsOf, makeRecord,
  GurdonRig, drawTries, drawTypeIcon, drawCellWithNucleus, drawTapeRun, drawCoilBadge,
  drawTadpole, drawFrog, drawSheep, drawMedal, drawNucleusDot,
} from './GurdonKit.js';

const S_BUILT = 0, S_PAGES = 1, S_BOOK = 2, S_YEARS = 3, S_WHOLE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_BUILT, dwellMs: null }],
  [{ idx: S_PAGES, dwellMs: null }],
  [{ idx: S_BOOK, dwellMs: null }],
  [{ idx: S_YEARS, dwellMs: null }],
  [{ idx: S_WHOLE, dwellMs: null }],
];

const CELL_X = { gut: 150, nerve: 530 };
const CELL_Y = 272, CELL_R = 70;
const YEARS_S = 4.0;
// 1962 gave swimming tadpoles, and the same year's paper reported adult frogs
// from single intestinal cells (the fertile frogs came in 1966). The stops sit
// on a real time axis, so the gaps between them are the gaps in the years.
const STOPS = [
  { year: 1962, what: 'a tadpole', col: 's1' },
  { year: 1962, what: 'a frog', col: 's3' },
  { year: 1996, what: 'a sheep', col: 's4' },
  { year: 2012, what: 'a Nobel Prize', col: 's2' },
];
const YEAR_MIN = 1962, YEAR_MAX = 2012;
const GUT = patchOf('gut');
const openOnly = (id, extra) => {
  const v = CELL_TYPES.map(() => false);
  v[patchOf(id)] = true;
  if (extra != null) v[patchOf(extra)] = true;
  return v;
};

/** A small chevron: this step leads to the next. */
function drawChevron(ctx, c, x, y) {
  ctx.save();
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 9); ctx.lineTo(x + 6, y); ctx.lineTo(x - 7, y + 9);
  ctx.stroke();
  ctx.restore();
}

export class GurdonSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What came out of the fifty eggs: two reached a swimming tadpole and one became a frog, and that single gut ' +
    'nucleus had built muscle, nerve, skin, blood and eye as well, so nothing had been thrown away. A gut cell ' +
    'and a nerve cell keep exactly the same tape; what differs is which pages are open and copied. Put the gut ' +
    'nucleus in an egg and the egg\u2019s own proteins let every knot go, so the whole tape is readable again. ' +
    'Gurdon published the swimming tadpoles and whole frogs in 1962; Dolly the sheep in 1996 was the ' +
    'same experiment done with a mammal, and Gurdon shared the Nobel Prize in 2012, fifty years after the first ' +
    'paper.';

  static CONTROLS = [
    { type: 'button', id: 'swap', label: 'Open the other page' },
    { type: 'button', id: 'book', label: 'Open them again' },
    { type: 'button', id: 'years', label: 'Walk the fifty years' },
    { type: 'button', id: 'whole', label: 'Give the gut nucleus a fresh start' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new GurdonRig({ donor: 'gut' });
    this._open = 'gut';
    this._yearsT = -1;
    this._fresh = -1;
    this._freshDone = false;
    this._done = false;
    this._fifty = makeRecord('gut');
  }

  enter(stage) {
    this._done = false;
    this._rig.reset('gut');
    this._yearsT = -1;
    this._fresh = -1;
    this._freshDone = false;
    this._open = 'gut';
    if (stage === S_BUILT) this.celebrate(498, 226, 30);
    if (stage === S_BOOK) this._rig.startUnwind();
  }

  isControlHidden(id) {
    if (this.stage === S_BUILT) return true;
    if (this.stage === S_PAGES) return id !== 'swap';
    if (this.stage === S_BOOK) return id !== 'book';
    if (this.stage === S_YEARS) return id !== 'years';
    return id !== 'whole';
  }

  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'swap') this._open = this._open === 'gut' ? 'nerve' : 'gut';
    else if (id === 'book') this._rig.startUnwind();
    else if (id === 'years') this._yearsT = 0;
    else if (id === 'whole') { this._fresh = 0; this._freshDone = false; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_PAGES) return;
    for (const id of ['gut', 'nerve']) {
      if (Math.hypot(p.x - CELL_X[id], p.y - CELL_Y) < CELL_R + 22) {
        if (this._open !== id) { this._open = id; this.requestUiUpdate?.(); }
        return;
      }
    }
  }

  update(d) {
    const ev = this._rig.step(d);
    if (ev === 'unwound' && !this._done) {
      this._done = true;
      this.celebrate(W / 2, 250, 26);
    }
    if (this._yearsT >= 0) {
      this._yearsT += d;
      if (this._yearsT >= YEARS_S) this._yearsT = -1;
    }
    if (this._fresh >= 0 && this._fresh < 1) {
      this._fresh += d / (UNWIND_S * 0.7);
      if (this._fresh >= 1) {
        this._fresh = 1;
        if (!this._freshDone) { this._freshDone = true; this.celebrate(566, 352, 30); }
      }
    }
  }

  busy() {
    return (this._rig.unwind >= 0 && this._rig.unwind < 1) || this._yearsT >= 0
      || (this._fresh >= 0 && this._fresh < 1);
  }

  // -- Drawing -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_BUILT) this._drawBuilt(ctx, c, t);
    else if (this.stage === S_PAGES) this._drawPages(ctx, c, t);
    else if (this.stage === S_BOOK) this._drawBook(ctx, c, t);
    else if (this.stage === S_YEARS) this._drawYears(ctx, c, t);
    else this._drawWhole(ctx, c, t);
  }

  /** Beat 0: the fifty eggs, and everything the one lucky nucleus went on to build. */
  _drawBuilt(ctx, c, t) {
    const A = { x: 20, y: 76, w: 300, h: 254 };
    const B = { x: 336, y: 76, w: 324, h: 254 };
    drawCard(ctx, c, A.x, A.y, A.w, A.h);
    drawCard(ctx, c, B.x, B.y, B.w, B.h);
    pill(ctx, c, 'fifty eggs', A.x + 14, A.y + 22, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, 'only some', A.x + A.w - 14, A.y + 22, { bg: c.warning, size: 14, align: 'right' });
    drawTries(ctx, c, { x: A.x + A.w / 2, y: A.y + 124, cols: 10, rows: 5, gap: 24 }, {
      filled: this._fifty.length, rec: this._fifty, t, pulse: 0,
    });
    const n = countsOf(this._fifty);
    // a frog is one of the attempts that reached a swimming tadpole and went on
    const reached = n.tadpole + n.frog;
    pill(ctx, c, `${reached} of ${TRIES} a tadpole`, A.x + A.w / 2, A.y + 206, { bg: c.s1, size: 15 });
    pill(ctx, c, n.frog === 1 ? '1 of those a frog' : `${n.frog} frogs`, A.x + A.w / 2, A.y + 238, { bg: c.good, size: 14 });

    pill(ctx, c, 'and that one nucleus made', B.x + 14, B.y + 22, { bg: c.accent, size: 14, align: 'left' });
    CELL_TYPES.forEach((k, i) => {
      const col = typeCol(c, k.id);
      const cx = B.x + 72 + (i % 3) * 104;
      const cy = B.y + 74 + Math.floor(i / 3) * 82;
      const q = popAt(this.age, 0.3 + i * 0.2);
      if (!q) return;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      const sc = 0.4 + 0.6 * q.scale;
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.translate(-cx, -cy);
      ctx.beginPath(); ctx.arc(cx, cy, 23, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, col, 0.3); ctx.fill();
      drawTypeIcon(ctx, c, k.id, cx, cy, 13, lighten(col, 0.25));
      pill(ctx, c, k.label, cx, cy + 40, { bg: col, size: 14 });
      ctx.restore();
    });
    const v = popAt(this.age, 1.6);
    if (v) pill(ctx, c, 'every gene still there', B.x + B.w / 2, B.y + 232, { bg: c.good, size: 15, ...v });
    pill(ctx, c, 'one nucleus, six kinds of cell', W / 2, 364, { bg: c.s4, size: 15 });
    // the whole journey, end to end
    drawNucleusDot(ctx, c, 200, 444, 13, { t, ph: 0.5 });
    drawChevron(ctx, c, 306, 444);
    drawTadpole(ctx, c, 392, 444, 0.85, t, { g: 1, col: lighten(mix(c.bgSurface, c.s3, 0.5), 0.18) });
    drawChevron(ctx, c, 492, 444);
    drawFrog(ctx, c, 576, 448, 1.15, t, 'happy');
    pill(ctx, c, 'one gut nucleus', 200, 496, { bg: c.s5, size: 14 });
    pill(ctx, c, 'a tadpole', 392, 496, { bg: c.s1, size: 14 });
    pill(ctx, c, 'a frog', 576, 496, { bg: c.good, size: 14 });
  }

  /** Beat 1: two cells, the same tape, one page open in each. */
  _drawPages(ctx, c, t) {
    pill(ctx, c, 'the same tape in both', W / 2, 34, { bg: c.s5, size: 15 });
    for (const id of ['gut', 'nerve']) {
      const x = CELL_X[id];
      const mine = id === this._open;
      const col = typeCol(c, id);
      drawTapeRun(ctx, c, x - 90, 152, 180, 30, startLoose(id), t);
      drawCellWithNucleus(ctx, c, x, CELL_Y, CELL_R, startLoose(id), t, { col });
      if (mine) {
        ctx.save();
        ctx.globalAlpha *= 0.7 + 0.3 * Math.sin(t * 4);
        ctx.beginPath(); ctx.arc(x, CELL_Y, CELL_R + 9, 0, Math.PI * 2);
        ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
        ctx.restore();
      }
      pill(ctx, c, `${id} cell`, x, CELL_Y + CELL_R + 36, { bg: mine ? col : c.labelMuted, size: 15 });
      pill(ctx, c, mine ? 'its page: copied' : 'wound tight, silent', x, CELL_Y + CELL_R + 64,
        { bg: mine ? c.good : mix(c.bgSurface, c.labelMuted, 0.82), size: 14 });
    }
    pill(ctx, c, 'only the open page differs', W / 2, 452, { bg: c.accent, size: 15 });
  }

  /** Beat 2: the tape as six knots, and the egg opening every one of them. */
  _drawBook(ctx, c, t) {
    const u = this._rig.unwind < 0 ? 0 : this._rig.unwind;
    pill(ctx, c, 'a nucleus out of a gut cell', 20, 30, { bg: c.s3, size: 15, align: 'left' });
    pill(ctx, c, 'the egg\u2019s own proteins let every knot go', W / 2, 66, { bg: c.s5, size: 15 });
    drawCoilBadge(ctx, c, 244, 122, 13, 0, c.s5, t, 0);
    pill(ctx, c, 'wound tight, silent', 260, 122, { bg: mix(c.bgSurface, c.labelMuted, 0.82), size: 14, align: 'left' });
    drawCoilBadge(ctx, c, 244, 162, 13, 1, c.good, t, 0);
    pill(ctx, c, 'loose, and copied', 260, 162, { bg: c.good, size: 14, align: 'left' });
    const open = CELL_TYPES.map((_, k) => ((k + 1) / 6 <= u ? 1 : 0));
    drawTapeRun(ctx, c, 66, 250, 548, 80, open, t);
    CELL_TYPES.forEach((k, i) => {
      const x = 108 + i * 92;
      drawCoilBadge(ctx, c, x, 372, 16, open[i], typeCol(c, k.id), t, i * 1.7);
      pill(ctx, c, k.label, x, 414, {
        bg: open[i] ? typeCol(c, k.id) : mix(c.bgSurface, c.labelMuted, 0.82), size: 14,
      });
    });
    const n = open.filter(Boolean).length;
    pill(ctx, c, `${n} of 6 pages open`, W / 2, 468, { bg: n === 6 ? c.good : c.accent, size: 15 });
  }

  /** Beat 3: 1962, 1996 and 2012 on a real time axis, and a marker
   *  walking the fifty years from the first paper to the Nobel Prize. */
  _drawYears(ctx, c, t) {
    pill(ctx, c, 'Ajji\u2019s history replay', 20, 30, { bg: c.s4, size: 15, align: 'left' });
    const axis = 300, x0 = 110, x1 = 590;
    const px = (yr) => x0 + ((yr - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * (x1 - x0);
    ctx.save();
    ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.9);
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, axis); ctx.lineTo(x1, axis); ctx.stroke();
    ctx.restore();
    const u = this._yearsT < 0 ? 1 : Math.min(1, this._yearsT / YEARS_S);
    const litAt = (yr) => u >= (px(yr) - x0) / (x1 - x0) - 0.002;

    // the tadpole and the frog share one year, so they share one tick; the
    // pictures sit above it and a leader from the tick reaches both
    const pair = [STOPS[0], STOPS[1]];
    const mid = px(1962);
    ctx.save();
    ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.7);
    ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mid, axis - 12); ctx.lineTo(mid, 196); ctx.lineTo(78, 196);
    ctx.moveTo(mid, 196); ctx.lineTo(212, 196);
    ctx.stroke();
    ctx.restore();
    const lit62 = litAt(1962);
    pill(ctx, c, '1962', 145, 172, { bg: lit62 ? c.s1 : mix(c.bgSurface, c.labelMuted, 0.7), size: 15 });
    pair.forEach((s, i) => {
      const lx = i === 0 ? 78 : 212;
      pill(ctx, c, s.what, lx, 226, { bg: lit62 ? c[s.col] : mix(c.bgSurface, c.labelMuted, 0.7), size: 14 });
    });
    drawTadpole(ctx, c, 78, 120, 0.9, t, { g: 1, col: lighten(mix(c.bgSurface, c.s1, 0.5), 0.18) });
    drawChevron(ctx, c, 145, 120);
    drawFrog(ctx, c, 212, 124, 1.05, t, 'happy');

    STOPS.slice(2).forEach((s) => {
      const sx = px(s.year);
      const lit = litAt(s.year);
      pill(ctx, c, String(s.year), sx, 228, { bg: lit ? c[s.col] : mix(c.bgSurface, c.labelMuted, 0.7), size: 15 });
      pill(ctx, c, s.what, sx, 264, { bg: c.bgSurface, size: 14, ink: c.labelMuted });
      if (s.year === 1996) drawSheep(ctx, c, sx, 140, 1.5, t);
      else drawMedal(ctx, c, sx, 148, 1.4, t);
    });

    for (const s of STOPS) {
      const sx = px(s.year);
      const lit = litAt(s.year);
      ctx.beginPath(); ctx.arc(sx, axis, lit ? 11 : 8, 0, Math.PI * 2);
      ctx.fillStyle = lit ? c[s.col] : mix(c.bgSurface, c.labelMuted, 0.7);
      ctx.fill();
    }
    if (this._yearsT >= 0) {
      const mx = x0 + u * (x1 - x0);
      ctx.beginPath(); ctx.arc(mx, axis, 17, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.accent, 0.3); ctx.fill();
      ctx.beginPath(); ctx.arc(mx, axis, 7, 0, Math.PI * 2);
      ctx.fillStyle = c.accent; ctx.fill();
    }
    pill(ctx, c, 'the same experiment, bigger animals', W / 2, 440, { bg: c.accent, size: 15 });

    // the whole span, labelled as a span: 1962 to 2012 is the fifty years
    const by = 486;
    ctx.save();
    ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, by); ctx.lineTo(302, by);
    ctx.moveTo(398, by); ctx.lineTo(x1, by);
    ctx.moveTo(x0, by - 7); ctx.lineTo(x0, by + 7);
    ctx.moveTo(x1, by - 7); ctx.lineTo(x1, by + 7);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'fifty years', 350, by, { bg: c.accent, size: 14 });
  }

  /** Beat 4: the same tape in three cells, and the gut nucleus given a fresh start. */
  _drawWhole(ctx, c, t) {
    pill(ctx, c, 'every cell keeps the whole tape', 20, 30, { bg: c.s3, size: 15, align: 'left' });
    pill(ctx, c, 'only the open pages differ', W / 2, 66, { bg: c.s5, size: 15 });
    const u = this._fresh < 0 ? 0 : this._fresh;
    const gutOpen = CELL_TYPES.map((_, k) => (k === GUT ? 1 : (k + 1) / 6 <= u ? 1 : 0));
    const rows = [
      { id: 'muscle', open: openOnly('muscle', 'blood') },
      { id: 'nerve', open: openOnly('nerve') },
      { id: 'gut', open: gutOpen },
    ];
    rows.forEach((row, i) => {
      const y = 148 + i * 102;
      const col = typeCol(c, row.id);
      pill(ctx, c, `${row.id} cell`, 100, y, { bg: col, size: 15 });
      drawTapeRun(ctx, c, 180, y, 300, 30, row.open, t);
      if (row.id === 'gut' && u > 0.55) {
        drawTadpole(ctx, c, 560, y - 6, 0.5, t, { g: 1, col: lighten(mix(c.bgSurface, c.s3, 0.5), 0.18) });
        if (u > 0.8) drawFrog(ctx, c, 570, y + 6, 0.5 + 0.55 * Math.min(1, (u - 0.8) * 5), t, 'happy');
      } else {
        ctx.beginPath(); ctx.arc(560, y, 22, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.bgSurface, col, 0.3); ctx.fill();
        drawTypeIcon(ctx, c, row.id, 560, y, 12, col);
      }
    });
    const done = u >= 1;
    pill(ctx, c, done ? 'given a fresh start: a whole frog' : 'a gut nucleus, a whole frog',
      W / 2, 462, { bg: c.good, size: 15 });
  }
}
