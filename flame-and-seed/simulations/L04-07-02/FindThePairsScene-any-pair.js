/**
 * FindThePairsScene-any-pair - blk-l04-07-02-s05 (what-if). Kabir's any-pair
 * world, where every base sticks to every other, and the reason pairing is
 * worth anything at all: it is choosy.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - two chains, one above the other, not yet joined, and the question
 *             on the bench. Every control is hidden: the prediction comes first.
 *   1 run   - the "any base pairs with any base" dial, then Bring them
 *             together. OFF: one partner chain fits the template, rung by rung,
 *             and only one. ON: a different chain fits every time - the bench
 *             shows five of the PARTNER_COUNT that fit, all different, so the
 *             copy carries nothing.
 *   2 nails - the result stays on the bench, the dial stays live, and pairing
 *             turns out to be useful precisely because it is choosy.
 *
 * Canvas: two strands zip, rungs light one at a time, partners slide in and
 * out, and the copy cards fill. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, mix, darken, lighten, font, rr } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  TEMPLATE, PARTNERS, PITCH, TOOTH_H, COPY_HOLD_S, COPY_STEP_S,
  drawStrand, drawRungBonds, drawPanel, drawTick, drawCross, drawBench,
  pairResult, AnyPairRun, popAt, pill,
} from './FindPairsKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/**
 * In Kabir's world every base fits every other, so each of the template's
 * positions takes any of the four letters independently: 4^5 partner chains
 * fit this template. The bench shows PARTNERS.length of them. The record says
 * so, because "five" on its own reads as the whole set and that is exactly the
 * false claim this beat exists to kill.
 */
const PARTNER_COUNT = 4 ** TEMPLATE.length;
const PARTNER_COUNT_NM = PARTNER_COUNT.toLocaleString('en-GB');

const DIAL = { x: 596, y: 72, r: 30 };
const TOP_Y = 168;            // top of the top strand's teeth
const ZIP_Y = 238;            // top of the bottom strand's teeth, zipped
const APART_Y = 254;          // and with a hand's width between them
const X0 = 212;
const COPY = { x: 24, y: 322, w: 632, h: 72, cell0: 36, cellW: 116, cellStep: 122, cellY: 354, cellH: 32 };
const STATUS_Y = 414;
const TAKE_Y = 444;
const ZIP_S = 0.5;            // seconds for the two strands to come together

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function lerp(a, b, t) { return a + (b - a) * t; }

export class FindThePairsSceneAnyPair extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: one run per press, then still
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;      // the stub gives this preset no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Two RNA strands, one template reading A G C U G, waiting to be paired. With the dial off, exactly one partner '
    'chain fits it, rung by rung: U C G A C, with two, three, three, two and three hydrogen bonds, and one copy. '
    'With "any base pairs with any base" on, a different chain sticks at every position: five different partner '
    'chains fit the same template, out of the 1,024 that could, and a copy made from such a template could be '
    'anything. Pairing is worth having because it is choosy: A fits U and only U.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Any base pairs with any base: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Any base pairs with any base: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'zip', label: 'Bring them together' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._hasRun = false;
    this._dial = 0;
    this._run = new AnyPairRun();
    this._cheered = false;
    this._readOut = -1;
  }

  enter(stage) {
    this._dial = this.mode === 'on' ? 1 : 0;
    // Arriving from the run beat: the picture the learner just watched is still
    // the right one, so it is kept. Landed on directly, there is nothing to
    // keep and the bench starts empty.
    if (stage === S_NAILS && this._hasRun) { this._readOut = 0; return; }
    this._run.reset(this.mode === 'on');
    this._readOut = -1;
  }

  // -- controls --------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) {
    if (id === 'zip') return this._run.busy;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      if (this.mode === id) return;
      this.mode = id;
      this._dialled = true;
      this._run.reset(id === 'on');
      this._readOut = -1;
      this._cheered = false;
      this._hasRun = false;
    } else if (id === 'zip') {
      this._hasRun = true;
      this._run.start(this.mode === 'on');
      this._readOut = -1;
    }
    this.requestUiUpdate?.();
  }

  /** A tap on the dial throws the switch, the same way the bar does. */
  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (Math.hypot(p.x - DIAL.x, p.y - DIAL.y) < DIAL.r + 14) {
      this.onControlChange(this.mode === 'on' ? 'off' : 'on');
    }
  }

  // -- frame ------------------------------------------------------------------------

  update(d) {
    const target = this.mode === 'on' ? 1 : 0;
    this._dial += (target - this._dial) * Math.min(1, d * 9);
    if (this._run.step(d) === 'done') {
      this._readOut = 0;
      this.requestUiUpdate?.();
    }
    if (this._readOut >= 0 && this._readOut < 0.9) this._readOut += d;
    if (this.mode === 'on' && this._run.copies.length === PARTNERS.length && !this._cheered) {
      this._cheered = true;
      this.celebrate(340, 210, 30);
    }
  }

  busy() {
    return this._run.busy
      || (this._readOut >= 0 && this._readOut < 0.45)
      || Math.abs(this._dial - (this.mode === 'on' ? 1 : 0)) > 0.01;
  }

  /** 0 while the two strands are still apart, 1 once they are zipped. */
  get _zip() {
    if (this.stage === S_SETUP) return 0;
    if (!this._run.busy && !this._run.done) return 0;
    return this._run.busy ? clamp01(this._run.t / ZIP_S) : 1;
  }

  // -- the picture -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, 462);
    pill(ctx, c, this.stage === S_NAILS ? 'what this nails' : "Kabir's any-pair world", 16, 24,
      { bg: this.stage === S_NAILS ? c.accent : c.warning, size: 15, align: 'left' });
    this._dialDraw(ctx, c, t);
    this._strands(ctx, c, t);
    this._copies(ctx, c);
    this._chips(ctx, c, t);
    drawKabir(ctx, c, 58, 500, 0.52, this._mood(), t);
  }

  _dialDraw(ctx, c, t) {
    const { x, y, r } = DIAL;
    const on = this.mode === 'on';
    const locked = this.stage === S_SETUP;
    ctx.beginPath(); ctx.arc(x, y + 4, r + 9, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r + 9, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = locked ? c.stroke : (on ? c.bad : c.good);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y + 3, r - 6, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.raised, 0.3); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r - 6, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.raised, c.labelMuted, 0.25); ctx.fill();
    const a = -Math.PI / 2 + this._dial * 0.9;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
    ctx.lineTo(x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13));
    ctx.strokeStyle = locked ? c.labelMuted : (on ? c.bad : c.good);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    pill(ctx, c, 'OFF', x - 36, y + r + 24, { bg: on ? c.labelMuted : c.good, size: 14 });
    pill(ctx, c, 'ON', x + 36, y + r + 24, { bg: on ? c.bad : c.labelMuted, size: 14 });
    if (locked) {
      pill(ctx, c, 'predict first', x, y + r + 50, { bg: c.accent, size: 15 });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', x, y + r + 50, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The two strands: a template, and whatever comes up against it. */
  _strands(ctx, c, t) {
    const zip = this._zip;
    const botY = lerp(APART_Y, ZIP_Y, zip);
    const run = this._run;
    const any = this.mode === 'on';
    const sw = run.any ? run.swap : null;
    // In Kabir's world the partner chain changes one tooth at a time: the old
    // letters are swapped out, not slid away, so no tooth ever travels across a
    // label. The strand lifts while it changes, which is the motion.
    const bottom = this.stage === S_SETUP
      ? ['?', '?', '?', '?', '?']
      : (any
        ? TEMPLATE.map((_, i) => (run.t >= sw.k * COPY_STEP_S + COPY_HOLD_S + i * 0.07 ? sw.in[i] : sw.out[i]))
        : PARTNERS[0]);
    const lift = any && sw ? 5 * Math.sin(sw.u * Math.PI) : 0;

    drawStrand(ctx, c, TEMPLATE, { x0: X0, y: TOP_Y, dir: 1 });
    pill(ctx, c, 'the template', X0 - 46, TOP_Y - 10, { bg: c.accent, size: 14, align: 'right' });
    drawStrand(ctx, c, bottom, { x0: X0, y: botY, dir: -1, blank: this.stage === S_SETUP, lift });

    pill(ctx, c, this.stage === S_SETUP ? 'a partner chain' : 'the partner', X0 - 46, botY + 22,
      { bg: c.labelMuted, size: 14, align: 'right' });
    if (this.stage === S_SETUP) {
      pill(ctx, c, '?', X0 + 2 * PITCH, (TOP_Y + TOOTH_H + APART_Y) / 2, { bg: c.warning, size: 22, display: true });
      return;
    }
    // the rungs: one green bead per hydrogen bond, or a yellow band that holds anyway
    const shown = run.rungsShown;
    const sticky = any && (sw.k > 0 || sw.u > 0);
    for (let i = 0; i < TEMPLATE.length; i++) {
      const x = X0 + i * PITCH;
      if (i < shown) {
        drawRungBonds(ctx, c, x, TOP_Y + TOOTH_H, botY, pairResult(TEMPLATE[i], bottom[i]).n, { sticky: false });
      } else if (sticky && zip > 0.5) {
        drawRungBonds(ctx, c, x, TOP_Y + TOOTH_H, botY, 0, { sticky: true });
      }
    }
  }

  /** The record: one card for every copy the template could be read into. */
  _copies(ctx, c) {
    const got = this._run.copies;
    const any = this.mode === 'on';
    // The title has to be true in both worlds. With the dial off exactly one
    // chain fits, so the record is one copy; with it on, every one of the
    // 4^5 chains fits, and the five cells are a sample, not the whole set.
    drawPanel(ctx, c, COPY.x, COPY.y, COPY.w, COPY.h,
      any ? `five of the ${PARTNER_COUNT_NM} that fit` : 'the only copy that fits',
      { tint: c.accent });
    for (let i = 0; i < PARTNERS.length; i++) {
      const x = COPY.cell0 + i * COPY.cellStep;
      const letter = got[i];
      const q = letter ? popAt(this._readOut >= 0 ? Math.max(0, this._readOut - i * 0.12) : 99, 0) : null;
      rr(ctx, x, COPY.cellY + 3, COPY.cellW, COPY.cellH, 8);
      ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
      rr(ctx, x, COPY.cellY, COPY.cellW, COPY.cellH, 8);
      ctx.fillStyle = letter ? mix(c.bgSurface, c.s3, 0.2) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = letter ? c.s3 : mix(c.bgSurface, c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      const label = letter ? letter.split('').join(' ') : (this._run.done && !any ? 'never made' : 'not yet');
      ctx.fillStyle = letter ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + (letter ? COPY.cellW / 2 - 14 : COPY.cellW / 2), COPY.cellY + COPY.cellH / 2);
      if (letter) drawTick(ctx, x + COPY.cellW - 16, COPY.cellY + COPY.cellH / 2, 8, c.good);
    }
  }

  _chips(ctx, c, t) {
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.4);
      pill(ctx, c, 'predict: any base pairs with any other?', 340, STATUS_Y, { bg: c.accent, size: 15, ...(q ?? {}), scale: pulse });
      pill(ctx, c, 'one chain, waiting for its partner', 340, TAKE_Y, { bg: c.labelMuted, size: 14, ...(popAt(this.age, 0.9) ?? {}) });
      return;
    }
    if (this.stage === S_NAILS && !this._run.busy) { this._nails(ctx, c, t); return; }
    const run = this._run;
    if (run.busy) {
      pill(ctx, c, this.mode === 'on' ? 'it sticks again' : 'watch the rungs bond', 340, STATUS_Y,
        { bg: c.warning, size: 15, scale: pulse });
      return;
    }
    if (this._readOut < 0) {
      pill(ctx, c, this._dialled ? 'bring them together' : 'turn the dial, then bring them', 340, STATUS_Y,
        { bg: c.accent, size: 15, scale: pulse });
      return;
    }
    const q = popAt(this._readOut, 0.1);
    if (this.mode === 'on') {
      pill(ctx, c, `five of ${PARTNER_COUNT_NM} copies: all different`, 340, STATUS_Y, { bg: c.warning, size: 16, ...(q ?? {}) });
      pill(ctx, c, 'a copy could be anything', 340, TAKE_Y, { bg: c.bad, size: 15, ...(popAt(this._readOut, 0.5) ?? {}) });
    } else {
      pill(ctx, c, 'one partner only: U C G A C', 340, STATUS_Y, { bg: c.good, size: 16, ...(q ?? {}) });
      pill(ctx, c, '5 of 5 rungs paired', 340, TAKE_Y, { bg: c.good, size: 15, ...(popAt(this._readOut, 0.5) ?? {}) });
    }
  }

  /**
   * The nails beat: what the run was for, in two short lines. The punchline is
   * on this beat whether or not the learner has run anything, because this beat
   * may be the first one the scene ever sees.
   */
  _nails(ctx, c, t) {
    const done = this._hasRun || this._dialled;
    if (done) {
      pill(ctx, c, 'pairing is useful because it is choosy', 340, STATUS_Y,
        { bg: c.accent, size: 16, ...(popAt(this.age, 0.3) ?? {}) });
    } else {
      pill(ctx, c, 'turn the dial, then bring them', 340, STATUS_Y,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    pill(ctx, c, 'A fits U, and only U', 340, TAKE_Y,
      { bg: c.good, size: 16, ...(popAt(this.age, 0.8) ?? {}) });
  }

  _mood() {
    if (this.stage === S_SETUP) return 'think';
    if (this._run.busy) return 'proud';
    if (this.mode === 'on' && this._run.done) return 'oops';
    return 'think';
  }
}
