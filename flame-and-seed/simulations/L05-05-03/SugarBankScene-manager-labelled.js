/**
 * SugarBankScene-manager-labelled - blk-l05-05-03-s03 (explain). The two
 * enzymes of the withdraw, one paragraph at a time: the end-clipper and what it
 * puts on a bead, the four-bead limit at a fork, the fork-clearer that moves the
 * stub across, and the coin bar that throttles the clipper.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Clip    - the end-clipper at one end of a three-bead close-up. It cuts
 *                with a phosphate, so the bead comes off already tagged: no
 *                coin spent. A second close-up shows the hydrolysis cut, with
 *                nothing on the bead and a coin beside it, and the "with water"
 *                / "with a phosphate" pair marks which is which.
 *   1 Stalls  - the same granule, clipped down: the end-clipper works only so
 *                far, four beads short of every fork, and stops. Watch the
 *                live-ends count fall to nothing while forty beads are still
 *                on the arms.
 *   2 Clear   - the fork-clearer on a stalled stub: three beads move across to
 *                the neighbouring chain, the fourth leaves by hydrolysis, and
 *                the arms come back to life.
 *   3 Twice   - the bead the clearer's jaw takes off comes off UNTAGGED, and a
 *                tag is a coin. So this is the one bead in the lesson that is
 *                paid for twice, and the panel says how often.
 *   4 Throttle- the coin bar is the switch: a full bar slows the clipper, an
 *                empty one runs it. The external switch is held for Book VII.
 *   5 Takeaway- the three labels of the slide's last line, in order, popped in.
 *
 * Canvas: the same granule from the observe scene, cut close and annotated, so
 * the tags and callouts have something to sit next to. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, lighten, pill, popAt, leader } from '../shared/StoryKit.js';
import {
  Bank, drawBank, drawBead, drawClipper, drawClearer, drawBand, drawCoinBar,
  drawStoreBar, drawMeter, drawPanel, drawBench, drawPhosphate, drawCoin,
  STALL, MOVE_BEADS, BAND_LO, BAND_HI, CORE_LEN, CLIP_S, PLENTY_FACTOR, TIMES,
} from './SugarBankKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_CLIP = 0, S_STALL = 1, S_CLEAR = 2, S_THROTTLE = 3, S_TAKE = 4, S_FREE = 5;

const TREE = { x: 18, y: 52, w: 380, h: 320 };
const BANK_BOX = { x: 44, y: 88, w: 328, h: 244 };
const METER_P = { x: 414, y: 52, w: 250, h: 196 };
const METER_B = { x: 426, y: 76, w: 226, h: 80 };
const BAND_B = { x: 456, y: 216, w: 166, h: 16 };
const NOTE_P = { x: 414, y: 260, w: 250, h: 112 };
const NOTE_ROWS = [288, 312, 336, 360];
const COIN_B = { x: TREE.x + 16, y: 352, w: TREE.w - 32, h: 10 };
const STORE_B = { x: TREE.x + 16, y: 330, w: TREE.w - 32, h: 12 };
const BENCH_Y = 380;
const CHIP_A = 424;
const CHIP_B = 466;
const CHIP_C = 508;

/** The close-up: three rings and the bridge, at a size a tag can point at. */
const ZOOM = { x: 132, y: 196, r: 27, n: 3 };

/**
 * What each beat's paragraph is about, as label/value pairs. Four rows is all
 * the panel takes, and four short labels is all a label is allowed to be - the
 * why stays in the slide's markdown.
 */
const NOTES = {
  [S_CLIP]: [
    ['the cut: a phosphate', 's5'],
    ['the bead: tagged already', 's5'],
    ['no coin spent', 'good'],
    ['by water: free glucose', 's6'],
  ],
  [S_STALL]: [
    ['works at ends only', 'accent'],
    [`stops ${STALL} beads short`, 'warning'],
    ['no reach at a fork', 'warning'],
    ['the clip rate: 0/s', 'bad'],
  ],
  [S_CLEAR]: [
    [`${MOVE_BEADS} beads move across`, 's3'],
    ['1 freed by water', 's6'],
    ['the fork is gone', 'good'],
    ['ends ready again', 'accent'],
  ],
  [S_FREE]: [
    ['the fourth bead: free', 's6'],
    ['no phosphate on it', 'labelMuted'],
    ['a coin to tag it', 'warning'],
    ['about 1 in 10', 'accent'],
  ],
  [S_THROTTLE]: [
    ['a full coin bar: slower', 'warning'],
    ['a spent bar: runs', 'good'],
    [`${PLENTY_FACTOR}${TIMES} at the top`, 'labelMuted'],
    ['the switch: held', 's5'],
  ],
  [S_TAKE]: [
    ['the end-clipper', 's4'],
    ['pre-tagged, no coin', 'good'],
    ['the fork-clearer', 's3'],
    ['many ends, fast', 'accent'],
  ],
};
const SINK = { x: 436, y: 118 };

export class SugarBankSceneManagerLabelled extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTINUOUS = false;   // comes to rest: see busy()
  static ARIA_LABEL =
    'The two enzymes that empty the sugar bank, shown one at a time on the same granule of a hundred glucose beads. ' +
    'The end-clipper cuts a link with a phosphate, so the bead it removes comes off already tagged and costs no coin, ' +
    'while the fork-clearer cuts with water, so the fourth bead leaves as free glucose. The end-clipper works only at ' +
    'chain ends, and only down to four beads from a fork, where it stalls: with a full granule clipped back to its ' +
    'forks the rate is zero and forty beads are still on the arms, every arm stalled four beads short of its fork. ' +
    'The fork-clearer then moves the last three beads of a stalled stub onto a neighbouring chain and frees the ' +
    'fourth, and the free ends come back. That fourth bead is the exception: it leaves by hydrolysis with no ' +
    'phosphate on it, so unlike every other bead it still costs a coin to tag, and about one bead in ten is paid ' +
    'for twice. A full coin bar slows the end-clipper and an empty one runs it: one end ' +
    'takes about a bead every third of a second, and ten of them together pay out about thirty a second.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Clip again' },
    { type: 'button', id: 'clear', label: 'Clear a fork' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bank = new Bank(BANK_BOX, { r: 4.6, fill: 1, coins: 8 });
    this._flag = false;
    this._cleared = 0;
    this._pay = [];
    this._popAt = -1;
  }

  lensRows() { return []; }

  // -- Stage -------------------------------------------------------------------

  enter(stage) {
    const b = this._bank;
    this._flag = false;
    this._cleared = 0;
    this._pay.length = 0;
    this._popAt = -1;
    b.setFill(1);
    b.coins = 8;
    b.glucose = 6.4;
    // the stall beat opens on a full granule, not on the answer: the learner
    // has to watch ten live ends run down to none to see where the clipper
    // stops. A part-full store would open with every arm already stalled, and
    // the beat would have nothing to show.
    if (stage === S_CLEAR) { b.setFill(0.5); b.glucose = 4.2; }
    if (stage === S_FREE) { b.setFill(0.5); b.glucose = 4.2; }
    if (stage === S_THROTTLE) { b.setFill(0.7); b.coins = 16; }
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'again') return this.stage !== S_CLIP && this.stage !== S_STALL && this.stage !== S_THROTTLE;
    if (id === 'clear') return this.stage !== S_CLEAR && this.stage !== S_FREE;
    return true;
  }
  isControlDisabled(id) { return id === 'again' ? this._flag : id === 'clear' ? this._flag : false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    const b = this._bank;
    if (id === 'again') {
      // the same beat, run again from the same starting store
      b.setFill(this.stage === S_THROTTLE ? 0.7 : 1);
      b.coins = this.stage === S_THROTTLE ? 16 : 8;
      b.glucose = this.stage === S_THROTTLE ? 6.4 : 6.4;
      this._flag = true;
    } else if (id === 'clear') {
      b.setFill(0.5);
      b.glucose = 4.2;
      this._cleared = 0;
      this._flag = true;
    }
    this.requestUiUpdate?.();
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    const b = this._bank;
    if (this._flag) {
      const before = b.total;
      const ev = b.advance(d, {
        withdraw: this.stage === S_CLIP || this.stage === S_STALL || this.stage === S_THROTTLE,
        clear: this.stage === S_CLEAR || this.stage === S_FREE,
        sink: SINK,
      });
      if (ev.includes('clear')) this._cleared++;
      const n = before - b.total;
      if (n > 0) {
        let tip = null;
        for (const a of b.arms_) if (a.len > b.limit) { tip = a.pts[a.len]; break; }
        tip = tip ?? b.core[0];
        for (let k = 0; k < Math.min(3, n) && this._pay.length < 2; k++) this._pay.push({ x: tip.x, y: tip.y, u: -k * 0.2 });
      }
      const done = this.stage === S_CLEAR || this.stage === S_FREE
        ? b.liveEnds > 0 || b.done
        : b.liveEnds === 0 && b.stalls > 0;
      if (done) {
        this._flag = false;
        this._popAt = this.clock;
        this.celebrate(TREE.x + TREE.w / 2, 210, this.stage === S_TAKE ? 18 : 26);
        this.requestUiUpdate?.();
      }
    }
    for (const p of this._pay) p.u += d / 0.42;
    this._pay = this._pay.filter((p) => p.u < 1);
  }

  busy() { return this._flag || this._pay.length > 0; }

  // -- Draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, BENCH_Y);
    this._tree(ctx, c, t);
    this._meter(ctx, c, t);
    this._notesPanel(ctx, c);
    this._chips(ctx, c, t);
  }

  _tree(ctx, c, t) {
    const b = this._bank;
    drawPanel(ctx, c, TREE.x, TREE.y, TREE.w, TREE.h, 'the sugar bank');
    if (this.stage === S_CLIP) { this._zoom(ctx, c, t); return; }
    drawStoreBar(ctx, c, { box: STORE_B, frac: b.frac });
    drawCoinBar(ctx, c, { box: COIN_B, frac: b.coins / b.coinsMax });
    drawBank(ctx, c, b, t);
    this._fly(ctx, c);
    this._tool(ctx, c, t);
    if (this.stage === S_STALL) this._stallNote(ctx, c, t);
    if (this.stage === S_FREE) this._freeNote(ctx, c, t);
    if (this.stage === S_THROTTLE) this._throttleNote(ctx, c, t);
  }

  /**
   * Beat 0: the cut, close up, at a size a tag can point at. The bridge is
   * being opened with a phosphate, so the bead that comes off already carries
   * one - and no coin is spent on it. The contrast with the hydrolysis cut is
   * in the label panel beside it.
   */
  _zoom(ctx, c, t) {
    const b = this._bank;
    const working = this._flag && b.liveEnds > 0;
    const r = 30;
    const step = 62;
    const x0 = 104;
    const y = 206;
    const beads = [];
    for (let i = 0; i < 3; i++) beads.push({ x: x0 + i * step, y });
    // the two bridges; the second one is the one being cut
    for (let i = 0; i < 2; i++) {
      const a = beads[i], q = beads[i + 1];
      const mx = (a.x + q.x) / 2;
      ctx.save();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x + r - 4, a.y + 4);
      ctx.lineTo(mx, a.y + 20);
      ctx.lineTo(q.x - r + 4, q.y + 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx, a.y + 20, 9, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.accent, 0.3);
      ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < beads.length; i++) {
      drawBead(ctx, c, beads[i].x, beads[i].y, r, { rot: 0, detail: true, face: i === 1 && !working });
    }
    // the end-clipper, working on the right-hand end
    const ex = beads[2].x + 62;
    drawClipper(ctx, c, ex, y - 4, 1.15, t, { working, fits: true });
    const p = popAt(this.age, 0.15);
    if (p) pill(ctx, c, 'the end-clipper', ex, 106, { bg: c.s4, size: 15, ...p });
    // the bead on its way out, already tagged, with the phosphate on it
    for (const q of this._pay) {
      const u = Math.max(0, q.u);
      const x = beads[2].x + (336 - beads[2].x) * u;
      const yy = y + (300 - y) * u - Math.sin(u * Math.PI) * 18;
      const rr2 = 22 * (q.u < 0 ? 1 : 1 + 0.2 * (1 - u));
      drawBead(ctx, c, x, yy, rr2, { rot: 0, detail: false });
      drawPhosphate(ctx, c, x, yy, rr2);
    }
    // the two tags, each tied to the ring it names
    const q2 = popAt(this.age, 0.4);
    if (q2) {
      pill(ctx, c, 'already tagged', beads[2].x, 140, { bg: c.s5, size: 16, ...q2 });
      pill(ctx, c, 'no coin spent', beads[0].x, 262, { bg: c.good, size: 16, ...q2 });
    }
    leader(ctx, beads[2].x, 154, beads[2].x, y - r - 2, c.s5, 0.85);
    leader(ctx, beads[0].x, 248, beads[0].x, y + r + 2, c.good, 0.85);
    drawStoreBar(ctx, c, { box: STORE_B, frac: b.frac });
    drawCoinBar(ctx, c, { box: COIN_B, frac: b.coins / b.coinsMax });
  }

  _fly(ctx, c) {
    for (const p of this._pay) {
      const u = Math.max(0, p.u);
      const x = p.x + (SINK.x - p.x) * u;
      const y = p.y + (SINK.y - p.y) * u - Math.sin(u * Math.PI) * 26;
      const r = this._bank.r * 0.82 * (p.u < 0 ? 1 : 1 + 0.3 * (1 - u));
      drawBead(ctx, c, x, y, r, { rot: 0, detail: false });
      drawPhosphate(ctx, c, x, y, r);
    }
  }

  _tool(ctx, c, t) {
    const b = this._bank;
    // the takeaway beat is the still: nothing is working, so no tool is drawn
    if (this.stage === S_TAKE) return;
    const live = b.arms_.filter((a) => a.len > b.limit);
    const stalled = b.arms_.filter((a) => a.len > 0 && a.len <= b.limit);
    if (this.stage === S_CLEAR || this.stage === S_FREE) {
      if (stalled.length) {
        const arm = stalled.reduce((m, a) => (a.pts[a.len].y > m.pts[m.len].y ? a : m), stalled[0]);
        const tip = arm.pts[arm.len];
        const prev = arm.pts[Math.max(0, arm.len - 1)];
        const L = Math.hypot(tip.x - prev.x, tip.y - prev.y) || 1;
        const q = { x: tip.x + ((tip.x - prev.x) / L) * 42, y: tip.y + ((tip.y - prev.y) / L) * 42, tx: tip.x, ty: tip.y };
        drawClearer(ctx, c, q.x, q.y, 1, t, { working: this._flag });
        const p = popAt(this.age, 0.1);
        if (p) pill(ctx, c, 'fork-clearer', q.x, Math.max(TREE.y + 26, q.y - 34), { bg: c.s3, size: 15, ...p });
      }
      return;
    }
    if (live.length && this.stage !== S_THROTTLE) {
      const arm = live.reduce((m, a) => (a.pts[a.len].y < m.pts[m.len].y ? a : m), live[0]);
      const tip = arm.pts[arm.len];
      const prev = arm.pts[Math.max(0, arm.len - 1)];
      const L = Math.hypot(tip.x - prev.x, tip.y - prev.y) || 1;
      const q = { x: tip.x + ((tip.x - prev.x) / L) * 40, y: tip.y + ((tip.y - prev.y) / L) * 40, tx: tip.x, ty: tip.y };
      const fits = this.stage !== S_STALL || b.liveEnds > 0;
      drawClipper(ctx, c, q.x, q.y, 1, t, { working: this._flag, fits });
      const p = popAt(this.age, 0.1);
      if (p) pill(ctx, c, this.stage === S_STALL && b.liveEnds === 0 ? 'no reach' : 'end-clipper', q.x, q.y - 34, {
        bg: this.stage === S_STALL && b.liveEnds === 0 ? c.bad : c.s4, size: 15, ...p,
      });
    } else if (this.stage === S_STALL && stalled.length) {
      const arm = stalled.reduce((m, a) => (a.pts[a.len].y < m.pts[m.len].y ? a : m), stalled[0]);
      const tip = arm.pts[arm.len];
      drawClipper(ctx, c, tip.x + 36, tip.y, 1, t, { working: false, fits: false });
    }
  }

  /**
   * Beat 1's note: the limit is four beads, bracketed on the topmost arm, and
   * one chip naming it. The fork itself is already drawn as a collar on the
   * core bead, so it does not need a chip of its own on top of that.
   */
  _stallNote(ctx, c, t) {
    const b = this._bank;
    const arms = b.arms_.filter((a) => a.len > 0 && a.len <= b.limit);
    if (!arms.length) return;
    const arm = arms.reduce((m, a) => (a.pts[a.len].y < m.pts[m.len].y ? a : m), arms[0]);
    const tip = arm.pts[arm.len], fork = arm.pts[0];
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(fork.x, fork.y);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    const mx = (tip.x + fork.x) / 2, my = (tip.y + fork.y) / 2;
    const p = popAt(this.age, 0.15);
    pill(ctx, c, `stops ${STALL} beads short`, mx, TREE.y + 30, { bg: c.warning, size: 15, ...(p || {}) });
    leader(ctx, mx, TREE.y + 44, mx, my, c.warning, 0.85);
  }

  /**
   * Beat 3's note: the coin bar is the throttle, and the outside switch is
   * held. Both rates are named, because they are different numbers: the coin
   * bar lengthens the interval for ONE end-clipper, and the granule pays out
   * at that rate once per live end. s03's own line is about the ten of them,
   * so the big number is the granule's.
   */
  _throttleNote(ctx, c, t) {
    const b = this._bank;
    const slow = b.throttle;
    const rows = [
      [`clip rate ${b.rate.toFixed(1)}/s`, slow > 2 ? c.warning : c.s3],
      [`${b.liveEnds} ends, ${(1 / (CLIP_S * slow)).toFixed(1)}/s each`, c.labelMuted],
    ];
    let x = TREE.x + 16;
    for (const [txt, bg] of rows) {
      x += pill(ctx, c, txt, x, CHIP_A - 34, { bg, size: 15, align: 'left' }).w + 10;
    }
    const p = popAt(this.age, 0.5);
    if (p) pill(ctx, c, 'the outside switch: for later', TREE.x + TREE.w / 2, CHIP_A + 6, { bg: c.s5, size: 15, ...p });
  }

  /**
   * Beat 3's note: the one bead in this lesson that is paid for twice. The
   * fourth bead comes off the fork bond by hydrolysis, so it carries no
   * phosphate - and a tag is a coin. One coin is drawn beside the sink, and
   * the count says how often this happens: about one bead in ten.
   */
  _freeNote(ctx, c, t) {
    const p = popAt(this.age, 0.25);
    pill(ctx, c, 'the fourth bead comes off untagged', TREE.x + TREE.w / 2, TREE.y + 28, {
      bg: c.s6, size: 15, ...(p || {}),
    });
    // the coin it costs, drawn once per bead the jaw has freed
    for (let k = 0; k < this._cleared; k++) {
      drawCoin(ctx, c, SINK.x + 60 + k * 26, SINK.y + 66, 11, c.s2);
    }
    const q = popAt(this.age, 0.75);
    if (q) pill(ctx, c, 'so it costs a coin: about one bead in ten', TREE.x + TREE.w / 2, CHIP_A - 34, {
      bg: c.warning, size: 15, ...q,
    });
  }

  _meter(ctx, c, t) {
    const b = this._bank;
    const inb = b.glucose >= BAND_LO && b.glucose <= BAND_HI;
    drawPanel(ctx, c, METER_P.x, METER_P.y, METER_P.w, METER_P.h, 'blood sugar');
    const pop = this._popAt >= 0 && this.clock - this._popAt < 0.4 ? (this.clock - this._popAt) / 0.4 : 0;
    drawMeter(ctx, c, { box: METER_B, value: b.glucose.toFixed(1), delta: b.glucose - 6.4, rise: b.glucose > BAND_HI, pop });
    pill(ctx, c, inb ? 'in the band' : b.glucose > BAND_HI ? 'above the band' : 'below the band',
      METER_P.x + METER_P.w / 2, 170, { bg: inb ? c.good : c.bad, size: 15 });
    pill(ctx, c, 'the band', METER_P.x + 16, 192, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._cleared > 0 && this._flag) {
      pill(ctx, c, 'free glucose', METER_P.x + METER_P.w / 2, 240, { bg: c.s6, size: 14 });
    }
    drawBand(ctx, c, { box: BAND_B, value: b.glucose, inBand: inb });
  }

  /** The note panel: this beat's labels, one per line, popped in. */
  _notesPanel(ctx, c) {
    drawPanel(ctx, c, NOTE_P.x, NOTE_P.y, NOTE_P.w, NOTE_P.h, 'the labels');
    const rows = (NOTES[this.stage] ?? []).slice(0, NOTE_ROWS.length);
    rows.forEach(([text, key], i) => {
      const p = popAt(this.age, 0.15 + i * 0.18);
      pill(ctx, c, text, NOTE_P.x + NOTE_P.w / 2, NOTE_ROWS[i], { bg: c[key] ?? c.accent, size: 15, ...(p || {}) });
    });
  }

  /** What this beat is about, as a short line, plus the numbers. */
  _chips(ctx, c, t) {
    const b = this._bank;
    const line = this._line(c);
    if (line) {
      const p = popAt(this.age, 0.1);
      pill(ctx, c, line.text, W / 2, CHIP_B, { bg: line.bg, size: 16, ...(p || {}) });
    }
    const rows = [
      [`stored: ${b.total}`, c.broth],
      [`ends: ${b.liveEnds}`, b.liveEnds > 0 ? c.accent : c.bad],
      [`at the forks: ${b.stalls}`, b.stalls > 0 ? c.warning : c.labelMuted],
    ];
    if (this.stage === S_CLEAR) rows.push([`forks cleared: ${this._cleared}`, this._cleared > 0 ? c.s3 : c.labelMuted]);
    let x = 20;
    for (const [txt, bg] of rows) x += pill(ctx, c, txt, x, CHIP_C, { bg, size: 15, align: 'left' }).w + 10;
  }

  /** The one line each beat is making. Short: the why stays on the slide. */
  _line(c) {
    const b = this._bank;
    if (this.stage === S_CLIP) return { text: 'pre-tagged, coin-free', bg: c.s5 };
    if (this.stage === S_STALL) {
      return b.liveEnds === 0
        ? { text: `rate 0/s, ${b.total - CORE_LEN} beads left on the arms`, bg: c.bad }
        : { text: 'only so far down each arm', bg: c.accent };
    }
    if (this.stage === S_CLEAR) {
      return b.liveEnds > 0
        ? { text: `${MOVE_BEADS} across, 1 freed, ends back`, bg: c.good }
        : { text: 'a fork with four beads on it', bg: c.accent };
    }
    if (this.stage === S_FREE) {
      return this._cleared > 0
        ? { text: 'untagged, so it costs a coin', bg: c.warning }
        : { text: 'one bead in ten', bg: c.s6 };
    }
    if (this.stage === S_THROTTLE) {
      return { text: b.coins > 8 ? 'a full bar slows it' : 'a spent bar runs it', bg: b.coins > 8 ? c.warning : c.good };
    }
    return { text: 'many ends, fast withdrawal', bg: c.good };
  }
}
