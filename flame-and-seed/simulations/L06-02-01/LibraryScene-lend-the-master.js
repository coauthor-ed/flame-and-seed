/**
 * LibraryScene-lend-the-master - blk-l06-02-01-s06 (what-if). Kabir's rule:
 * the DNA itself goes out to the workshop instead of a copy, and the world
 * answers. One master, one trip at a time, a hundred handlings.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir at the pore with the master, and the question hanging:
 *             what happens to it after a hundred trips? No controls at all.
 *   1 run   - the dial. OFF, the library rule: copies go out, the master is
 *             never handled, all four bays work at once. ON, Kabir's rule: the
 *             master itself travels, the workshop's enzymes handle it, every
 *             handling makes a nick, and the cell's repair crew takes all but
 *             one of a hundred back - so on the hundredth handling the gene
 *             is a letter short, and only one bay can work at a time.
 *   2 nails - both worlds side by side, the dial still live, and two words.
 *
 * Canvas: a master flying out through the pore, handled and coming back;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, drawCard, pill, popAt, outBack, alpha, mix, darken, mulberry32, drawMicrobe,
} from '../shared/StoryKit.js';
import { drawBaseToken, drawEmptyToken, mark } from '../L04-08-03/ChargaffKit.js';
import {
  NUC, THREAD, RIGHT, PORE_Y, FOOT,
  RECIPE_BY_KEY, GENE_LEN, GENE_BY_KEY,
  drawNucleus, drawBook, drawCopy, drawBay, drawPanel, drawKid, miniBook, chipRow,
} from './LibraryKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const RECIPE = 'sprout';
const R = RECIPE_BY_KEY[RECIPE];
const GENE = GENE_BY_KEY[RECIPE];
const TRIPS = 100;                 // the slide's own number
const SLOW_TRIPS = 4;              // the first four are watched, not skipped past
const TRIP_S = 0.72;               // one handling, at a speed a hand can follow
const FF_RATE = 34;                // handlings a second once the pattern is clear
const DROP_S = 0.8;
const REPAIR_S = 0.34;
/** One handling in a hundred is not repaired, so after a hundred handlings
 *  one nick is still there and a letter of the gene has gone. The hundred is
 *  the slide's; the one-in-a-hundred is the scene's own model, and the run
 *  beat says so on a chip rather than hiding it. */
const MISS_TRIP = 8 + Math.floor(mulberry32(19)() * 88);
const BAY_X = [366, 442, 518, 594];
const BAY_Y = 290, BAY_W = 68, BAY_H = 46;
const LANE_Y = 272;
const GRID_X = 372, GRID_Y = 350, GRID_P = 9.6;
const geneMid = (g) => (g.y0 + g.y1) / 2;

export class LibrarySceneLendTheMaster extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if with two worlds. With the library rule off, copies travel out of the nucleus and the master is never ' +
    'handled: after a hundred trips out it has been through the workshop\'s enzymes zero times, has lost no ' +
    'letters, and all four workshop bays can use the recipe at once. With Kabir\'s rule on, the DNA itself ' +
    'travels through the pore: every handling makes a nick, the cell\'s repair crew puts back ninety-nine of every ' +
    'hundred, and the one that was missed has left the gene a letter short, while only one bay works at a time ' +
    'because there is one book.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Lend the master out: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Lend the master out: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'one', label: 'One trip' },
    { type: 'button', id: 'hundred', label: '100 trips' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';            // read by the host to light the active dial button
    this._dialled = false;
    this._reset();
  }

  _reset() {
    this.trips = 0;
    this.fly = 0;
    this.going = false;
    this._oneTarget = null;       // set by a one-trip run, null for the hundred
    this.dropping = false;
    this.dropT = 0;
    this.lost = false;
    this.missed = false;
    this.nicks = [];
    this._rnd = mulberry32(5);
    this._doneAt = -9;
    this._fired = false;
  }

  enter(stage) {
    this._reset();
    if (stage === S_NAILS) this._dialled = true;
  }

  // -- Controls ------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    if (id === 'off' || id === 'on') return false;
    return this.stage !== S_RUN;
  }

  isControlDisabled(id) { return (id === 'one' || id === 'hundred') && (this.going || this.dropping); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this.animateFor();
    if (id === 'off' || id === 'on') { this.mode = id; this._dialled = true; this._reset(); }
    else if (id === 'one' || id === 'hundred') {
      if (!this.going && !this.dropping && this.trips < TRIPS) {
        this.going = true; this.fly = 0;
        // "One trip" is one trip: it is bounded at the trip it started on.
        // "100 trips" is the unbounded run to the hundred.
        this._oneTarget = id === 'one' ? this.trips + 1 : null;
      }
    }
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (this.stage !== S_RUN || this.going || this.dropping || this.trips >= TRIPS) return;
    if (p.x > 360 && p.x < 654 && p.y > LANE_Y - 30 && p.y < LANE_Y + 30) {
      // tapping the lane sends the book out once, same as "One trip"
      this.going = true; this.fly = 0; this._oneTarget = this.trips + 1; this.requestUiUpdate?.();
    }
  }

  // -- Model ---------------------------------------------------------------------------------

  /** One handling lands: a nick is made, and the repair crew takes it back
   *  unless this is the one handling in a hundred that slips past them. */
  _land() {
    this.trips++;
    if (this.mode === 'on') {
      const kept = this.trips === MISS_TRIP;
      this.nicks.push({ y: 112 + this._rnd() * 296, t: 0, kept });
      if (kept) this.missed = true;
    }
    if (this.trips >= TRIPS) { this.going = false; this.fly = 0; this.dropping = true; this.dropT = 0; }
    else if (this._oneTarget != null && this.trips >= this._oneTarget) { this.going = false; this.fly = 0; }
  }

  update(d) {
    if (this.nicks.length) {
      let changed = false;
      for (const n of this.nicks) n.t += d;
      const before = this.nicks.length;
      this.nicks = this.nicks.filter((n) => n.kept || n.t < REPAIR_S);
      if (this.nicks.length !== before) changed = true;
      if (changed) this.requestUiUpdate?.();
    }
    if (this.going) {
      const dur = this.trips < SLOW_TRIPS ? TRIP_S : 1 / FF_RATE;
      this.fly += d / dur;
      let guard = 0;
      while (this.fly >= 1 && this.going && guard++ < 64) { this.fly -= 1; this._land(); }
    }
    if (this.dropping) {
      this.dropT += d;
      if (this.dropT >= DROP_S) { this.dropping = false; this.lost = true; }
    }
    if (!this._fired && this.trips >= TRIPS && !this.dropping) {
      this._fired = true;
      this._doneAt = this._clock;
      const c = this.colors;
      if (this.mode === 'on') this._burst.fire(510, 152, [c.warning, c.bad, c.s6, c.warning], 24);
      else this.celebrate(THREAD.cx, 250, 26);
    }
  }

  busy() { return this.going || this.dropping; }

  // -- What the run has done so far ----------------------------------------------------------

  get masterTravels() { return this.mode === 'on'; }
  /** Out-trips made: handlings of the master under Kabir's rule, copies out under the library rule. */
  get made() { return this.trips; }
  get handlings() { return this.masterTravels ? this.trips : 0; }
  get missedNow() { return this.masterTravels && this.trips >= MISS_TRIP ? 1 : 0; }
  get repaired() { return this.masterTravels ? this.trips - this.missedNow : 0; }
  get lostNow() { return this.masterTravels && this.lost ? 1 : 0; }
  get baysLit() { return this.masterTravels ? 1 : 4; }
  get wrecked() { return this.masterTravels && this.trips >= TRIPS && this.lost; }
  get finished() { return this.trips >= TRIPS; }

  // -- Draw ----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawTags(ctx, c);
    this._drawRoom(ctx, c, t);
    drawShelf(ctx, c, 12, 668, 472);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else if (this.stage === S_RUN) this._drawRun(ctx, c, t);
    else this._drawNails(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  _drawTags(ctx, c) {
    const on = this.masterTravels;
    const rows = {
      [S_SETUP]: [['one chained master', c.s5], ["Kabir wants to lend it out", c.warning]],
      [S_RUN]: [
        [on ? "Kabir's rule: ON" : 'library rule: OFF', on ? c.warning : c.good],
        [on ? `handlings: ${this.trips} of ${TRIPS}` : `copies out: ${this.trips} of ${TRIPS}`, c.accent],
        [`bays working: ${this.baysLit} of 4`, c.labelMuted],
      ],
      [S_NAILS]: [['the master stays in', c.good], ['copies: many at once', c.accent], ['copies wear out', c.warning]],
    }[this.stage];
    chipRow(ctx, c, rows.map(([text, bg]) => ({ text, bg })), 14, 24, { gap: 10 });
  }

  _drawRoom(ctx, c, t) {
    const on = this.masterTravels;
    drawNucleus(ctx, c, { poreY: PORE_Y, poreOpen: this.fly > 0 ? 1 : 0 });
    drawBook(ctx, c, {
      pick: RECIPE, head: null, open: 0, t,
      nicks: on ? this.nicks.map((n) => n.y) : [],
      lost: on && this.lostNow ? GENE.y0 + 0.5 * ((GENE.y1 - GENE.y0) / (GENE_LEN - 1)) : null,
    });
    pill(ctx, c, RECIPE, NUC.x + NUC.w - 14, geneMid(GENE), { bg: c.accent, size: 15, align: 'right' });
    // the repair crew: two little enzymes that come for each fresh nick
    for (const n of this.nicks.slice(-2)) {
      const u = Math.min(1, n.t / REPAIR_S);
      drawMicrobe(ctx, THREAD.cx + 32, n.y, 9, c.s3, t, { face: true, alpha: 1 - u * 0.7, ph: n.y });
    }
    if (this.fly <= 0 && !this.dropping && this.stage !== S_SETUP) {
      pill(ctx, c, on ? 'the master travels' : 'a copy travels', NUC.x + NUC.w - 14, 448,
        { bg: on ? c.warning : c.good, size: 15, align: 'right' });
    }
    if (this.finished) mark(ctx, c, THREAD.cx + 66, geneMid(GENE), !this.wrecked, 11);
  }

  /** What is travelling: a copy under the library rule, the master under Kabir's. */
  _drawTraveller(ctx, c, x, y, a = 1) {
    if (this.masterTravels) miniBook(ctx, c, x, y, { alpha: a, lost: this.lostNow });
    else drawCopy(ctx, c, R.mrna, x, y, { alpha: a, bw: 13, h: 18 });
  }

  /** Out along the lane, down into a bay, and back. -1 when nothing is moving. */
  _flyPos() {
    if (this.fly <= 0 || this.dropping || this.finished) return -1;
    const u = this.fly;
    const bayX = BAY_X[this.trips % 4] + BAY_W / 2;
    const startX = NUC.x + NUC.w + 16, startY = PORE_Y;
    if (u < 0.42) {
      const v = outBack(Math.min(1, u / 0.42));
      return { x: startX + (bayX - startX) * v, y: startY + (LANE_Y - startY) * v, held: false };
    }
    if (u < 0.56) {
      const v = (u - 0.42) / 0.14;
      return { x: bayX, y: LANE_Y + (BAY_Y + BAY_H / 2 - LANE_Y) * v, held: v > 0.7 };
    }
    const v = (u - 0.56) / 0.44;
    if (v < 0.5) return { x: bayX, y: BAY_Y + BAY_H / 2 + (LANE_Y - BAY_Y - BAY_H / 2) * (v / 0.5), held: false };
    const w = (v - 0.5) / 0.5;
    return { x: bayX + (startX - bayX) * w, y: LANE_Y + (startY - LANE_Y) * w, held: false };
  }

  /** Beat 0: the question, and Kabir at the pore. No controls. */
  _drawSetup(ctx, c, t) {
    drawPanel(ctx, c, "Kabir's plan", c.warning);
    pill(ctx, c, 'the master goes out', 510, 148, { bg: c.warning, size: 16 });
    pill(ctx, c, 'to the workshop', 510, 184, { bg: c.labelMuted, size: 15 });
    drawKid(ctx, c, 470, 300, 1.7, t, { mood: 'happy' });
    miniBook(ctx, c, 520, 236, {});
    pill(ctx, c, 'and comes back', 510, 372, { bg: c.labelMuted, size: 15 });
    drawCard(ctx, c, RIGHT.x + 12, 398, RIGHT.w - 24, 62);
    pill(ctx, c, `predict: master after ${TRIPS} trips?`, 510, 429, {
      bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5),
    });
  }

  /** Beat 1: the dial, the hundred handlings and the four bays. */
  _drawRun(ctx, c, t) {
    const on = this.masterTravels;
    drawPanel(ctx, c, on ? "Kabir's rule: the master travels" : 'the library rule: copies travel',
      on ? c.warning : c.good);
    // the gene, letter by letter
    drawCard(ctx, c, RIGHT.x + 12, 88, RIGHT.w - 24, 100);
    pill(ctx, c, 'the gene', 510, 108, { bg: c.labelMuted, size: 14 });
    const drop = this.dropping ? Math.min(1, this.dropT / 0.4) : 0;
    for (let k = 0; k < GENE_LEN; k++) {
      const x = 442 + k * 34;
      if (k === 0 && this.lostNow) {
        drawEmptyToken(ctx, c, x, 152, 12, c.bad);
        if (drop > 0) pill(ctx, c, 'gone', x, 180, { bg: c.bad, size: 13, alpha: drop });
      } else {
        ctx.save();
        ctx.globalAlpha *= 1 - (k === 0 ? drop * 0.7 : 0);
        drawBaseToken(ctx, c, R.template[k], x, 152, 12, t, {});
        ctx.restore();
      }
    }
    // the tally
    chipRow(ctx, c, [
      { text: `nicks made: ${on ? this.trips : 0}`, bg: on ? c.warning : c.labelMuted, size: 14 },
      { text: `repaired: ${this.repaired}`, bg: on ? c.accent : c.labelMuted, size: 14 },
    ], RIGHT.x + 12, 204);
    chipRow(ctx, c, [
      { text: `letters lost: ${this.lostNow}`, bg: this.lostNow ? c.bad : c.good, size: 14 },
      { text: on ? `missed: ${this.missedNow} of 1` : 'handlings: 0', bg: on ? (this.missedNow ? c.s6 : c.labelMuted) : c.good, size: 14 },
    ], RIGHT.x + 12, 234);
    // the four bays
    for (let i = 0; i < 4; i++) {
      drawBay(ctx, c, BAY_X[i], BAY_Y, BAY_W, BAY_H, {
        lit: on ? i === this.trips % 4 : true, t, ph: i * 1.7, worker: i % 2 ? c.s7 : c.s3,
      });
    }
    // the hundred, one pip each
    for (let i = 0; i < TRIPS; i++) {
      const x = GRID_X + (i % 10) * GRID_P, y = GRID_Y + Math.floor(i / 10) * GRID_P;
      const lit = i < this.made;
      ctx.beginPath(); ctx.arc(x, y + 2, 4, 0, Math.PI * 2);
      ctx.fillStyle = darken(lit ? (on ? c.warning : c.accent) : c.stroke, 0.45); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = lit ? (on ? c.warning : c.accent) : mix(c.bgSurface, c.stroke, 0.4);
      ctx.fill();
    }
    pill(ctx, c, `${this.made} of ${TRIPS}`, 556, 372,
      { bg: this.finished ? (on ? c.warning : c.good) : c.s5, size: 15 });
    pill(ctx, c, `bays: ${this.baysLit} of 4`, 556, 408, { bg: c.labelMuted, size: 15 });
    // the traveller
    const fp = this._flyPos();
    if (fp) this._drawTraveller(ctx, c, fp.x, fp.y, fp.held ? 0.7 : 1);
    else if (!this.dropping) this._drawTraveller(ctx, c, NUC.x + NUC.w + 16, PORE_Y, 0.4);
    // the resolve
    if (this.finished) {
      pill(ctx, c, on ? 'a letter is gone' : 'the master never left', 510, 460, {
        bg: on ? c.bad : c.good, size: 16, ...popAt(this._doneAt, 0),
      });
    }
  }

  /** Beat 2: the two worlds side by side, the dial still live. */
  _drawNails(ctx, c, t) {
    const on = this.masterTravels;
    drawPanel(ctx, c, 'the two worlds', c.s5);
    const rowY = [110, 196, 282, 368];
    const labels = ['the master', 'letters lost', 'bays at once', 'nicks made'];
    const offV = ['stays in', 'none lost', '4 of 4', 'none'];
    const onV = ['goes out', 'one letter', '1 of 4', '100'];
    labels.forEach((label, i) => {
      pill(ctx, c, label, 510, rowY[i], { bg: c.labelMuted, size: 14 });
      pill(ctx, c, offV[i], 436, rowY[i] + 34, { bg: c.good, size: 15, alpha: on ? 0.45 : 1 });
      pill(ctx, c, onV[i], 584, rowY[i] + 34, { bg: c.s6, size: 15, alpha: on ? 1 : 0.45 });
    });
    pill(ctx, c, on ? "Kabir's rule: ON" : 'library rule: OFF', 510, 442,
      { bg: on ? c.warning : c.good, size: 16, ...popAt(this.age, 0.2) });
  }

  _drawFoot(ctx, c, t) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(14, 482); ctx.lineTo(666, 482);
    ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const items = {
      [S_SETUP]: [
        { text: `predict first: the master after ${TRIPS} trips`, bg: c.accent, size: 15, pop: pulse },
        { text: 'one book, one bay', bg: c.s5, size: 15 },
      ],
      [S_RUN]: this._dialled
        ? [{
          text: this.wrecked ? 'one letter of the gene is gone' : this.finished ? `${TRIPS} trips, and the master is whole` : this.going ? 'a trip is out' : 'one trip, or a hundred',
          bg: this.wrecked ? c.bad : c.accent, size: 15, pop: this.going ? 1 : pulse,
        }]
        : [{ text: 'turn the dial', bg: c.accent, size: 16, pop: pulse }],
      [S_NAILS]: [{ text: 'protection', bg: c.good, size: 15 }, { text: 'parallelism', bg: c.accent, size: 15 }],
    }[this.stage];
    chipRow(ctx, c, items, 16, FOOT.y);
  }
}
