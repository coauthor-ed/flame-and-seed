/**
 * LipidDropScene - blk-l05-01-01-s03 (observe). The live experiment: tip
 * one-tailed and two-tailed molecules into the same tank of water and watch
 * what each one builds, then cut a finished wall open and feed it more.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens   - the molecules are drawn huge and cartoon-shaped; the assembly is
 *              slowed a million times; nobody arranges anything.
 *   1 Ball   - tip in the one-tail kind: the molecules pack into solid balls
 *              with tails to a centre and nothing inside.
 *   2 Sheet  - tip in the two-tail kind, a few: a flat strip with its oily tails
 *              showing at the edges. Then many: the strip grows long enough, the
 *              edges meet, and it is a bubble. This is the resolve.
 *   3 Cut    - cut a finished bubble open and look at the wall in cross-section:
 *              a head row, an oily middle two tails thick, a head row.
 *   4 More   - tip in more two-tail molecules beside the bubble and watch them
 *              leave the water and join the wall it already has.
 *
 * Canvas: molecules falling through water, a sheet that grows and curls, and a
 * ring closing are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, ellipse, alpha, darken, lighten, drawWall } from '../shared/StoryKit.js';
import { LIP, Drop, drawLipid, drawKinds, drawRecord, drawSection } from './LipidKit.js';
import { drawTank, drawCounter } from '../L04-03-04/SoapKit.js';

const S_LENS = 0, S_BALL = 1, S_SHEET = 2, S_CUT = 3, S_MORE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BALL, dwellMs: null }],
  [{ idx: S_SHEET, dwellMs: null }],
  [{ idx: S_CUT, dwellMs: null }],
  [{ idx: S_MORE, dwellMs: null }],
];

const TANK = { x0: 30, y0: 86, x1: 402, y1: 424, surf: 150 };
const REC = { x: 418, y: 34, w: 246, h: 190 };
const SEC = { x: 418, y: 236, w: 246, h: 196 };
const BENCH_Y = 424;
const CUT_S = 0.8;
const AUTO_N = 36;            // 18 slots: the bubble a resumed mount lands on already has
const MORE_N = 8;             // how many arrive on beat 4

export class LipidDropScene extends StoryScene {
  static CONTINUOUS = false;  // comes to rest: every run is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A glass tank of water on the counter. Tip in soap, which has one oily tail per head, and the molecules pack ' +
    'into small solid balls with tails pointing to the middle and nothing inside. Tip in phospholipids, which ' +
    'have two tails, and a few of them line up into a flat sheet whose oily tails show at the edges; tip in many ' +
    'and the sheet grows, curls until its edges meet, and becomes a closed bubble. Cut the bubble open and the ' +
    'wall is two layers with charged heads facing the water on both sides and the oily tails packed in the middle.';

  static CONTROLS = [
    { type: 'select', id: 'mol', label: 'Molecule:', options: [
      { value: 'soap', label: 'soap, one tail' },
      { value: 'phos', label: 'phospholipid, two tails' },
    ] },
    { type: 'select', id: 'n', label: 'How many:', options: [
      { value: 'few', label: 'a few' },
      { value: 'many', label: 'many' },
    ] },
    { type: 'button', id: 'tip', label: 'Tip into water' },
    { type: 'button', id: 'cut', label: 'Cut a bubble open' },
    { type: 'button', id: 'more', label: 'Tip in more' },
  ];

  constructor(container, config) {
    super(container, config);
    this._drop = new Drop(TANK, { seed: 71, s: 0.95 });
    this._mol = 'soap';
    this._n = 'few';
    this._got = {};
    this._cut = 0;
    this._won = false;
    this._pending = false;
    this._wantMore = false;    // the "more in" row is earned by the button, not by the mount
    this._foundAge = -1;       // seconds since the last result landed
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); },
        text: 'assembly slowed a million times', sub: 'really: under a second' },
      { icon: (g, x, y) => { g.fillStyle = alpha(c.water, 0.9); for (let i = 0; i < 5; i++) g.fillRect(x - 16 + i * 7, y - 6 + (i % 2) * 9, 5, 5); },
        text: 'water drawn as a few dots', sub: 'a real drop: a billion molecules' },
      { icon: (g, x, y) => drawLipid(g, c, x, y + 1, Math.PI / 2, 2, 0.72, {}),
        text: 'heads and tails are cartoon shapes', sub: 'a real tail is a bent chain' },
    ];
  }

  // -- Beats and the record ---------------------------------------------------------

  enter(stage) {
    this._drop.reset();
    this._got = {};
    this._cut = 0;
    this._won = false;
    this._pending = false;
    this._wantMore = false;
    this._foundAge = -1;
    if (stage === S_BALL) this._mol = 'soap';
    if (stage === S_SHEET) { this._mol = 'phos'; this._n = 'few'; }
    // beats 3 and 4 draw only the finished wall, and build it from the two-tail
    // kind below: say so, so a resumed mount shows the same molecule as a walk
    if (stage === S_CUT || stage === S_MORE) { this._mol = 'phos'; this._n = 'many'; }
    // beats 3 and 4 need a finished wall, so a resumed mount builds one for itself
    if (stage === S_CUT || stage === S_MORE) this._drop.tip(2, AUTO_N);
  }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS || st < 0) return true;
    if (id === 'cut') return st !== S_CUT;
    if (id === 'more') return st !== S_MORE;
    return st === S_CUT || st === S_MORE;
  }

  isControlDisabled() { return this._drop.busy || this._cutting(); }

  _cutting() { return this._cut > 0 && this._cut < 1; }

  getControlValue(id) { return id === 'mol' ? this._mol : id === 'n' ? this._n : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'mol') {
      this._mol = value;
      this._drop.reset();
      this._got = {};
      this._won = false;
    } else if (id === 'n') {
      this._n = value;
    } else if (id === 'tip') {
      if (this._mol === 'soap') this._drop.tip(1, this._n === 'few' ? 14 : 28);
      else this._drop.tip(2, this._n === 'few' ? 16 : 20);
    } else if (id === 'cut') {
      this._cut = 0.0001;
    } else if (id === 'more') {
      this._wantMore = true;
      this._drop.tip(2, MORE_N);
    }
    this.requestUiUpdate?.();
  }

  // -- Model --------------------------------------------------------------------------

  update(d) {
    if (this._cutting()) {
      this._cut = Math.min(1, this._cut + d / CUT_S);
      if (this._cut >= 1) this._got.cut = true;
    }
    if (this._foundAge >= 0) this._foundAge += d;
    this._drop.step(d);
    if (this._drop.busy) {
      this._pending = true;
    } else if (this._pending) {
      this._pending = false;
      this._foundAge = 0;
      const r = this._drop.result;
      if (r === 'bubble') {
        this._got.bubble = true;
        if (!this._won && this.stage === S_SHEET) {
          this._won = true;
          this.celebrate(this._drop.mem.cx, this._drop.mem.ringY, 30);
        }
      } else if (r === 'sheet') this._got.sheet = true;
      else if (r === 'ball') this._got.ball = true;
      if (this.stage === S_MORE && this._wantMore) this._got.more = true;
    }
  }

  busy() { return this._drop.busy || this._cutting(); }

  // -- Draw ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawCounter(ctx, c, BENCH_Y);
    drawTank(ctx, c, TANK);
    this._drop.draw(ctx, c, t);
    this._drawFace(ctx, c, this.stage === S_CUT ? 20 : 0);
    if (this.stage === S_LENS) return;
    this._drawStageTag(ctx, c);
    this._drawEdgeNote(ctx, c);
    if (this.stage === S_CUT) this._drawCut(ctx, c);
    else {
      this._drawBenchNote(ctx, c, t);
      drawKinds(ctx, c, SEC, this._got.ball ? 'a solid ball' : '', this._wordTwo());
    }
    drawRecord(ctx, c, REC, this._got);
  }

  /** What the two-tailed kind turned into, for the reference card. */
  _wordTwo() {
    if (this._got.bubble) return 'a bubble';
    if (this._got.sheet) return 'a flat sheet';
    return '';
  }

  /** A finished bubble gets a face, so the resolve is unmistakable in one glance. */
  _drawFace(ctx, c, dy = 0) {
    const m = this._drop.mem;
    if (!m.closed) return;
    // the face is inked dark against water, so it reads in either theme
    const ink = darken(c.water, 0.72);
    const cy = m.ringY;
    const r = Math.max(6, m.R - 1.7 * LIP.tail * m.s);
    const ey = cy - r * 0.12 + dy, er = Math.max(3, r * 0.125);
    for (const s of [-1, 1]) {
      ellipse(ctx, m.cx + s * r * 0.36, ey, er, er * 1.25);
      ctx.fillStyle = ink;
      ctx.fill();
      ellipse(ctx, m.cx + s * r * 0.36 - er * 0.36, ey - er * 0.4, er * 0.3, er * 0.26, -0.5);
      ctx.fillStyle = lighten(c.water, 0.6);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(m.cx, cy + r * 0.16 + dy, r * 0.3, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(2.5, r * 0.075);
    ctx.lineCap = 'round';
    ctx.stroke();
    for (const s of [-1, 1]) {
      ellipse(ctx, m.cx + s * r * 0.62, cy + r * 0.08 + dy, er * 0.85, er * 0.48);
      ctx.fillStyle = alpha(c.bad, 0.45);
      ctx.fill();
    }
  }

  _drawStageTag(ctx, c) {
    const st = this.stage;
    if (st === S_BALL) pill(ctx, c, 'soap: one tail', 24, 32, { bg: c.labelMuted, size: 15, align: 'left' });
    else if (st === S_SHEET) pill(ctx, c, 'phospholipid: two tails', 24, 32, { bg: c.accent, size: 15, align: 'left' });
    else pill(ctx, c, 'the finished wall', 24, 32, { bg: c.s3, size: 15, align: 'left' });
  }

  /** The one thing this beat waits for, at the top of the bench, and what it found. */
  _drawBenchNote(ctx, c, t) {
    const d = this._drop;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    let ask = null, found = null;
    if (this.stage === S_BALL) {
      if (!d.mol.length) ask = 'tip in the one-tail kind';
      else if (this._got.ball) found = 'one tail: a solid ball';
    } else if (this.stage === S_SHEET) {
      if (!d.mol.length) ask = 'tip in the two-tail kind';
      else if (d.mem.n && !d.mem.closed) ask = 'now tip in many';
      else if (this._got.bubble) found = 'the edges met';
    } else if (this.stage === S_MORE) {
      if (!this._got.more) ask = 'tip in more beside it';
      else found = 'they joined the wall';
    }
    if (ask) pill(ctx, c, ask, 216, 452, { bg: c.accent, size: 15, scale: pulse });
    if (found) pill(ctx, c, found, 216, 496, { bg: c.good, size: 15, ...(popAt(this._foundAge, 0) || {}) });
  }

  /** A flat strip shows its oily edges: the whole reason it goes on curling. */
  _drawEdgeNote(ctx, c) {
    const m = this._drop.mem;
    if (this.stage !== S_SHEET || !m.n || m.close > 0.12) return;
    const p = popAt(this.clock, 1.1);
    if (!p) return;
    const ex = m.cx + m.len / 2;
    pill(ctx, c, 'tails at the edge', 216, 210, { bg: c.warning, size: 15, ...p });
    leader(ctx, 250, 226, ex - 4, m.cy - 6, c.warning, 0.85);
  }

  _drawCut(ctx, c) {
    const m = this._drop.mem;
    if (!m.closed) return;
    const ringY = m.cy - m.R;
    ctx.beginPath();
    ctx.arc(m.cx, ringY, 26, 0, Math.PI * 2);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(m.cx, ringY, 20, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.glass, 0.8);
    ctx.lineWidth = 4;
    ctx.stroke();
    leader(ctx, m.cx + 28, ringY + 8, SEC.x - 8, SEC.y + 64, c.accent, 0.8);
    const g = drawSection(ctx, c, SEC, { u: this._cut });
    const p = popAt(this._cut, 0.15);
    if (p) {
      pill(ctx, c, 'charged head', SEC.x + 123, SEC.y + 22, { bg: c.s1, size: 15, ...p });
      pill(ctx, c, 'two tails thick', SEC.x + 123, SEC.y + 176, { bg: c.warning, size: 15, ...p });
    }
    if (this._cut > 0.5) {
      leader(ctx, SEC.x + 82, SEC.y + 40, SEC.x + 58, g.cy - g.t - 10, c.s1, 0.9);
      leader(ctx, SEC.x + 178, SEC.y + 158, SEC.x + 198, g.cy + 8, c.warning, 0.9);
      pill(ctx, c, 'water in', m.cx, m.ringY - 22, { bg: c.water, size: 15 });
      pill(ctx, c, 'water out', 84, 196, { bg: c.water, size: 15 });
    }
  }
}
