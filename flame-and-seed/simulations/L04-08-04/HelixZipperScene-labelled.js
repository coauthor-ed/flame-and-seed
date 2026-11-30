/**
 * HelixZipperScene-labelled - blk-l04-08-04-s03 (explain). The paragraph-by-
 * paragraph replay: the two strands run opposite ways, so a partner has to be
 * swapped and then read backwards; each strand is a template for the other; and
 * the A-T rungs let go before the G-C rungs, which is why the A-T rich helix
 * opens first.
 *
 * Beats (splitSteps() counts 5):
 *   0 Ways   - the two strands side by side, the axes running opposite ways;
 *               the word "antiparallel" pops in.
 *   1 Swap   - ATGGCA, swapped for its partners (TACCGT, marked wrong), then
 *               read the other way: TGCCAT. The learner's Replay does it again.
 *   2 Tmpl   - give the top strand to the builder and the bottom is decided;
 *               then the bottom is the template and the top is rebuilt. The
 *               learner picks which strand is the template.
 *   3 Zip    - the two helices again, heated side by side; two bonds versus
 *               three, rung by rung.
 *   4 Rule   - the three things the paragraph says, as chips.
 *
 * Canvas: the strand turns over to be read backwards, the built partner writes
 * itself in, and the rungs snap open in order. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, drawWall, drawShelf, drawCard, pill, popAt, rr, mix, alpha, darken, lighten,
} from '../shared/StoryKit.js';
import {
  MER, DUPLEX_KEYS, AMP, PHI,
  HeatRig, underRow, drawHelix, drawRail, drawStrandAxis, drawHeatRow, drawHeatThermo,
  bondsOf, mark, drawBaseToken,
} from './HelixZipperKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_WAYS = 0, S_SWAP = 1, S_TMPL = 2, S_ZIP = 3, S_RULE = 4;

/** The six-letter strand, written out big on a rail. */
const STR_X0 = 148, STR_PITCH = 76, STR_R = 24;
const STR_X1 = STR_X0 + 5 * STR_PITCH;
const Y_TOP = 168, Y_BOT = 296;
const STEP_S = 0.42;                       // one letter of the partner
const TURN_S = 0.9;                        // the strand turning over to be read backwards
const WRITE_S = 2.6;

/** The heat board, the same two duplexes the observe scene uses. */

export class HelixZipperSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The two strands of a double helix run in opposite directions, so they are antiparallel: where one runs ' +
    'five-prime to three-prime its partner runs three-prime to five-prime, and that is the only way round the ' +
    'pairs fit. The partner of adenine thymine guanine guanine cytosine adenine, written in its own five-prime ' +
    'to three-prime direction, is thymine guanine cytosine cytosine adenine thymine: swap every letter for its ' +
    'pair and then read it backwards, not left to right. Either strand can be the template - give the top one to ' +
    'a builder and the bottom is decided letter by letter, and the bottom is a template for the top in exactly the ' +
    'same way. Heating an adenine-thymine rich helix beside a guanine-cytosine rich one shows the difference: ' +
    'the A-T rungs carry two hydrogen bonds and let go at forty degrees, while the G-C rungs carry three and hold ' +
    'until fifty-six.';

  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay the swap' },
    { type: 'button', id: 'build', label: 'Build the partner' },
    { type: 'select', id: 'template', label: 'Template:', options: [
      { value: 'top', label: 'the top strand' },
      { value: 'bottom', label: 'the bottom strand' },
    ] },
    { type: 'button', id: 'heat', label: 'Heat both slowly' },
  ];

  constructor(container, config) {
    super(container, config);
    this._turned = 0;       // 0 = read left to right, 1 = read the other way
    this._turning = -1;     // >= 0 while the turn runs
    this._written = 0;      // letters of the partner written
    this._writeT = -1;
    this._tmpl = 'top';
    this._rig = new HeatRig();
    this._heatOn = false;
    this._found = false;
    this._rng = [0, 1, 2, 3, 4, 5];
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    this._turned = 0;
    this._turning = -1;
    this._written = 0;
    this._writeT = -1;
    this._tmpl = 'top';
    this._heatOn = false;
    this._rig.reset();
    this._found = false;
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_SWAP) return id !== 'replay';
    if (this.stage === S_TMPL) return id !== 'build' && id !== 'template';
    if (this.stage === S_ZIP) return id !== 'heat';
    // the two framing beats: the sentence and the summary carry them, the bar
    // belongs to the middle beats only (nothing here is a control's to press)
    return true;
  }

  isControlDisabled(id) {
    if (id === 'build') return this._written > 0 || this._writeT >= 0;
    return false;
  }

  getControlValue(id) { return id === 'template' ? this._tmpl : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'replay') { this._turning = 0; this.animateFor?.(); }
    else if (id === 'build') { this._writeT = 0; this._written = 0; this.animateFor?.(); }
    else if (id === 'template') {
      this._tmpl = value === 'bottom' ? 'bottom' : 'top';
      this._writeT = 0; this._written = 0;
      this.animateFor?.();
    } else if (id === 'heat') { this._rig.start(); this._heatOn = true; this.animateFor?.(); }
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    if (this._turning >= 0) {
      this._turning += d;
      const u = Math.min(1, this._turning / TURN_S);
      this._turned = u < 0.5 ? 0 : 1;                     // the flip, at the halfway point
      if (u >= 1) { this._turning = -1; this._turned = 1; }
    }
    if (this._writeT >= 0) {
      this._writeT += d;
      const n = Math.min(MER.length, Math.floor(this._writeT / STEP_S));
      this._written = n;
      if (this._writeT >= STEP_S * MER.length) { this._writeT = -1; this._written = MER.length; }
    }
    if (this.stage === S_ZIP && this._heatOn) {
      const e = this._rig.step(d);
      if (e === 'open' || e === 'done') this._checkFinding();
    }
  }

  _checkFinding() {
    if (this._found || !this._rig.logged.at || !this._rig.logged.gc) return;
    this._found = true;
    this.celebrate(W / 2, 250, 30);
  }

  busy() {
    if (this._turning >= 0 || this._writeT >= 0) return true;
    if (this.stage === S_ZIP && this._heatOn && (this._rig.sweeping || this._rig.moving)) return true;
    return false;
  }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_WAYS) { this._drawWays(ctx, c, t); return; }
    if (this.stage === S_SWAP) { this._drawSwap(ctx, c, t); return; }
    if (this.stage === S_TMPL) { this._drawTemplate(ctx, c, t); return; }
    if (this.stage === S_ZIP) { this._drawZip(ctx, c, t); return; }
    this._drawRule(ctx, c, t);
  }

  _strX(i) { return STR_X0 + i * STR_PITCH; }

  // -- Beat 0: the two ways round -------------------------------------------------------------

  _drawWays(ctx, c, t) {
    pill(ctx, c, 'the two strands, side by side', W / 2, 36, { bg: c.s5, size: 15 });
    drawCard(ctx, c, 40, 62, 600, 366);
    drawHelix(ctx, c, {
      x0: STR_X0, pitch: STR_PITCH, yc: (Y_TOP + Y_BOT) / 2, half: (Y_BOT - Y_TOP) / 2,
      amp: 0, r: STR_R, t, top: MER, bot: underRow(MER),
    });
    drawStrandAxis(ctx, c, {
      x0: STR_X0 - 36, x1: STR_X1 + 36, y: Y_TOP - 52, left: "5'", right: "3'", dir: 1,
      col: c.s1, label: 'runs 5\u2032 to 3\u2032',
    });
    drawStrandAxis(ctx, c, {
      x0: STR_X0 - 36, x1: STR_X1 + 36, y: Y_BOT + 52, left: "3'", right: "5'", dir: -1,
      col: c.s4, label: 'runs 3\u2032 to 5\u2032',
    });
    const q = popAt(this.age, 0.5);
    pill(ctx, c, 'antiparallel', W / 2, 400, { bg: c.good, size: 18, ...(q || { scale: 0.7 }) });
    pill(ctx, c, 'the pairs only fit this way round', W / 2, 452, { bg: c.labelMuted, size: 15, ...(q || { scale: 0.8 }) });
    pill(ctx, c, 'every rung the same width', W / 2, 492, { bg: c.s5, size: 15, ...(popAt(this.age, 1.1) || { scale: 0.8 }) });
  }

  // -- Beat 1: swap, then read backwards ---------------------------------------------------------

  _drawSwap(ctx, c, t) {
    pill(ctx, c, 'the partner, two ways of writing it', W / 2, 36, { bg: c.s5, size: 15 });
    drawCard(ctx, c, 40, 62, 600, 240);
    drawStrandAxis(ctx, c, {
      x0: STR_X0 - 36, x1: STR_X1 + 36, y: Y_TOP - 52, left: "5'", right: "3'", dir: 1,
      col: c.s1, label: 'the top strand',
    });
    // the bottom row: swapped letters, shown either as written or as read back
    drawRowRail(ctx, c, Y_TOP, MER.length);
    drawRowRail(ctx, c, Y_BOT, MER.length);
    const under = underRow(MER);
    const turned = this._turned >= 1;
    for (let i = 0; i < MER.length; i++) {
      const x = this._strX(i);
      const b = turned ? under[MER.length - 1 - i] : under[i];
      ctx.beginPath();
      ctx.moveTo(x, Y_TOP + STR_R + 6); ctx.lineTo(x, Y_BOT - STR_R - 6);
      ctx.strokeStyle = alpha(c.labelMuted, 0.55);
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      drawToken(ctx, c, b, x, Y_BOT, STR_R, t);
    }
    // the top row
    for (let i = 0; i < MER.length; i++) drawToken(ctx, c, MER[i], this._strX(i), Y_TOP, STR_R, t);
    drawStrandAxis(ctx, c, {
      x0: STR_X0 - 36, x1: STR_X1 + 36, y: Y_BOT + 52, left: "3'", right: "5'", dir: -1,
      col: c.s4, label: turned ? 'read the other way' : 'the bottom strand',
    });
    // the two candidate answers
    const wrongOn = this._turned < 1;
    pill(ctx, c, 'left to right: TACCGT', 190, 398, { bg: wrongOn ? c.bad : c.labelMuted, size: 16 });
    if (wrongOn) mark(ctx, c, 318, 398, false, 12);
    const goodOn = this._turned >= 1;
    const q = popAt(this.age, 0.2);
    pill(ctx, c, 'its own way: TGCCAT', 500, 398, { bg: goodOn ? c.good : c.labelMuted, size: 16, ...(goodOn ? q : { scale: 0.8 }) });
    if (goodOn) mark(ctx, c, 630, 398, true, 12);
    if (this._turning >= 0 || this._turned < 1) {
      pill(ctx, c, 'press Replay the swap', W / 2, 444, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, 'swap every letter, then reverse', W / 2, 444, { bg: c.s5, size: 16, ...(q || { scale: 0.8 }) });
    }
    pill(ctx, c, 'not TACCGT', 190, 490, { bg: c.bad, size: 15, ...(q || { scale: 0.8 }) });
    pill(ctx, c, 'one letter per pair', 500, 490, { bg: c.labelMuted, size: 15, ...(q || { scale: 0.8 }) });
  }

  // -- Beat 2: template -------------------------------------------------------------------------

  _drawTemplate(ctx, c, t) {
    const given = this._tmpl === 'top' ? MER : underRow(MER);
    const built = this._tmpl === 'top' ? underRow(MER) : MER;
    const givenY = this._tmpl === 'top' ? Y_TOP : Y_BOT;
    const builtY = this._tmpl === 'top' ? Y_BOT : Y_TOP;
    const givenDir = this._tmpl === 'top' ? 1 : -1;
    pill(ctx, c, 'each strand is a template for the other', W / 2, 36, { bg: c.s5, size: 15 });
    drawCard(ctx, c, 40, 62, 600, 240);
    for (let i = 0; i < MER.length; i++) {
      const x = this._strX(i);
      ctx.beginPath();
      ctx.moveTo(x, Y_TOP + STR_R + 6); ctx.lineTo(x, Y_BOT - STR_R - 6);
      ctx.strokeStyle = alpha(c.labelMuted, i < this._written ? 0.55 : 0.25);
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawRowRail(ctx, c, Y_TOP, MER.length);
    drawRowRail(ctx, c, Y_BOT, MER.length);
    // the template strand, whole
    for (let i = 0; i < MER.length; i++) drawToken(ctx, c, given[i], this._strX(i), givenY, STR_R, t, true);
    // the strand being built, letter by letter
    for (let i = 0; i < this._written; i++) {
      const x = this._strX(i);
      const nb = bondsOf(given[i]);
      for (let k = 0; k < nb; k++) {
        const ox = x + (k - (nb - 1) / 2) * 9;
        ctx.beginPath();
        ctx.moveTo(ox, givenY + (givenY < Y_TOP ? 1 : -1) * (STR_R + 6));
        ctx.lineTo(ox, builtY - (builtY > Y_TOP ? 1 : -1) * (STR_R + 6));
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.setLineDash([3, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawToken(ctx, c, built[i], x, builtY, STR_R, t);
    }
    // each axis is named for the strand on its own row, and runs its own way
    const topIsGiven = this._tmpl === 'top';
    drawStrandAxis(ctx, c, {
      x0: STR_X0 - 36, x1: STR_X1 + 36, y: Y_TOP - 52, left: topIsGiven ? "5'" : "3'",
      right: topIsGiven ? "3'" : "5'", dir: topIsGiven ? 1 : -1, col: topIsGiven ? c.s1 : c.s4,
      label: topIsGiven ? 'the template' : 'being built',
    });
    drawStrandAxis(ctx, c, {
      x0: STR_X0 - 36, x1: STR_X1 + 36, y: Y_BOT + 52, left: topIsGiven ? "3'" : "5'",
      right: topIsGiven ? "5'" : "3'", dir: topIsGiven ? -1 : 1, col: topIsGiven ? c.s4 : c.s1,
      label: topIsGiven ? 'being built' : 'the template',
    });
    pill(ctx, c, 'template: ' + (this._tmpl === 'top' ? 'the top strand' : 'the bottom strand'), W / 2, 398, {
      bg: c.accent, size: 16,
    });
    if (this._written < MER.length) {
      pill(ctx, c, 'pairing decides every letter', W / 2, 444, {
        bg: this._writeT >= 0 ? c.warning : c.accent, size: 16,
        scale: this._writeT >= 0 ? 1 : 1 + 0.04 * Math.sin(t * 5),
      });
    } else {
      const q = popAt(this.age, 0.2);
      pill(ctx, c, 'each strand holds the recipe for the other', W / 2, 444, { bg: c.good, size: 16, ...(q || { scale: 0.7 }) });
    }
    pill(ctx, c, 'pick the template in the bar', W / 2, 490, { bg: c.labelMuted, size: 15 });
  }

  // -- Beat 3: the zip, rung by rung -------------------------------------------------------------

  _drawZip(ctx, c, t) {
    pill(ctx, c, 'two bonds let go before three', W / 2, 34, { bg: c.s5, size: 15 });
    for (const k of DUPLEX_KEYS) drawHeatRow(ctx, c, k, this._rig, t, { bondChip: true });
    drawHeatThermo(ctx, c, this._rig.T);
    this._drawFoot(ctx, c, t);
  }

  _drawFoot(ctx, c, t) {
    if (this._found) {
      pill(ctx, c, 'A-T rungs let go first', W / 2, 500, { bg: c.good, size: 16, ...(popAt(this.age, 0.2) || { scale: 0.7 }) });
      return;
    }
    if (this._rig.sweeping || this._rig.moving) {
      pill(ctx, c, 'the mercury is climbing', W / 2, 500, { bg: c.flame, size: 15 });
      return;
    }
    if (this._rig.logged.at && !this._rig.logged.gc) {
      pill(ctx, c, 'the A-T rich one is open. keep heating', W / 2, 500, { bg: c.accent, size: 15 });
      return;
    }
    pill(ctx, c, 'press Heat both slowly', W / 2, 500, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
  }

  // -- Beat 4: the rule -------------------------------------------------------------------------

  _drawRule(ctx, c, t) {
    pill(ctx, c, 'the zipper, in three parts', W / 2, 36, { bg: c.s5, size: 15 });
    drawCard(ctx, c, 40, 62, 600, 300);
    drawHelix(ctx, c, {
      x0: STR_X0, pitch: STR_PITCH, yc: (Y_TOP + Y_BOT) / 2 + 6, half: (Y_BOT - Y_TOP) / 2,
      amp: 0, r: STR_R, t, top: MER, bot: underRow(MER),
    });
    drawStrandAxis(ctx, c, {
      x0: STR_X0 - 36, x1: STR_X1 + 36, y: Y_TOP - 46, left: "5'", right: "3'", dir: 1, col: c.s1,
    });
    drawStrandAxis(ctx, c, {
      x0: STR_X0 - 36, x1: STR_X1 + 36, y: Y_BOT + 58, left: "3'", right: "5'", dir: -1, col: c.s4,
    });
    const q0 = popAt(this.age, 0.2);
    const q1 = popAt(this.age, 0.7);
    const q2 = popAt(this.age, 1.2);
    pill(ctx, c, 'the strands run opposite ways', 340, 396, { bg: c.s1, size: 16, ...(q0 || { scale: 0.7 }) });
    pill(ctx, c, 'each is a template for the other', 340, 444, { bg: c.s4, size: 16, ...(q1 || { scale: 0.7 }) });
    pill(ctx, c, 'A-T rungs open first', 340, 492, { bg: c.good, size: 17, ...(q2 || { scale: 0.7 }) });
  }
}

/** The backbone rope through a written row of bases. */
function drawRowRail(ctx, c, y, n) {
  drawRail(ctx, c, Array.from({ length: n }, (_, i) => ({ x: STR_X0 + i * STR_PITCH, y, r: STR_R })),
    mix(c.labelMuted, c.bgSurface, 0.2));
}

function drawToken(ctx, c, b, x, y, r, t, ring = false) {
  drawBaseToken(ctx, c, b, x, y, r, t, { ring: ring ? c.warning : undefined });
}
