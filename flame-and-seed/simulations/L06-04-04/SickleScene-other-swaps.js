/**
 * SickleScene-other-swaps - blk-l06-04-04-s06 (what-if). Kabir tries every bead
 * at position six and only the oily ones stack. The dial is the bead itself: four
 * buttons, one per bead, and the blood shows what each one is worth.
 *
 * Beats (splitSteps() counts 3, from the STEP ids):
 *   0 setup - the four beads on the bench and Kabir thinking. The blood is shut
 *             and the controls are hidden: predict which swaps cause sickling.
 *   1 run   - the dial. The chosen bead goes onto position six, the copies chain
 *             into that many rods, that many cells crescent, and at four or more
 *             the vessel jams and the front cell breaks.
 *   2 nails - the four results stay on screen and three short takeaways pop in.
 *
 * Canvas: the bead drops onto the chain, the rods form in the blood, the cells
 * sickle and jam; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  pill, drawCard, drawWall, drawShelf, popAt,
  clsCol, drawBeadChar, drawChainPanel, drawVesselPanel, drawO2Meter, drawPips,
  Hemo, Vessel, BEAD6, BEADS6, LAY_W, VES_W, BEAD_X, COL_X,
} from './SickleKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The three short chips the nails beat pops in, chained by their measured width. */
const NAILS = [
  { text: 'not every missense is a disease', col: 'bad', at: 0.3 },
  { text: 'minus to oily', col: 'warning', at: 0.8 },
  { text: 'big bead, more rods', col: 's2', at: 1.3 },
];

export class SickleSceneOtherSwaps extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: every run is inside busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Four beads offered for position six of the beta chain. Aspartate, another minus bead, does nothing. Lysine, a ' +
    'plus bead, does not stack here either, but glutamate to lysine at position six is real: it is haemoglobin C, '
    + 'common across West Africa. It does not sickle on its own, and one copy of it together with one copy of valine '
    + 'still makes a milder sickle disease. Alanine, small and oily, makes two stiff rods and bends three red cells ' +
    'into crescents. Valine, oily and bulky, makes five rods, bends all seven cells into crescents, jams the narrow ' +
    'part of the vessel and breaks the cell at the front.';

  static CONTROLS = BEAD6.map((b) => ({
    type: 'button', id: b.id, label: `${b.name[0].toUpperCase()}${b.name.slice(1)} ${b.codon}`,
    inactiveBg: 'var(--bg-surface)',
  }));

  constructor(container, config) {
    super(container, config);
    this._hemo = new Hemo();
    this._vessel = new Vessel({ n: 7 });
    this._tried = new Set();
    this._pop = -1;
    this.mode = 'val';
  }

  async setup() {
    await super.setup();
    this._clear();
  }

  _clear() {
    this._hemo.reset();
    this._hemo.setO2('low');
    this._vessel.reset();
    this._tried = new Set();
    this._pop = -1;
    this.mode = 'val';
  }

  // -- beats ----------------------------------------------------------------------------

  enter(stage) {
    if (stage === S_SETUP) {
      this._clear();
    } else if (stage === S_NAILS && this._tried.size === 0) {
      // reached without a run: put the slide's own bead on so there is a result
      this._try('val');
    }
    this.requestUiUpdate?.();
  }

  /** Put one of Kabir's beads on position six and run the blood. */
  _try(id) {
    const b = BEADS6[id];
    if (!b) return;
    this.mode = id;
    this._hemo.setO2('low');
    this._hemo.setCodon(b.codon);
    this._vessel.open(b.rods, b.sick);
    this._tried.add(id);
    this.requestUiUpdate?.();
  }

  // -- controls -------------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._try(id);
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    for (let i = 0; i < BEAD6.length; i++) {
      if (Math.hypot(p.x - BEAD_X[i], p.y - 218) < 26) this._try(BEAD6[i].id);
    }
  }

  // -- the frame -------------------------------------------------------------------------

  update(d) {
    this._hemo.step(d);
    const ev = this._vessel.step(d);
    if ((ev === 'jam' || ev === 'sickle') && this._pop < 0) {
      this._pop = 0;
      if (this._tried.size >= BEAD6.length) this.celebrate(340, 180, 30);
    }
    if (this._pop >= 0) this._pop = Math.min(1.4, this._pop + d);
  }

  busy() { return this._vessel.busy || this._hemo.busy || (this._pop >= 0 && this._pop < 1.4); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 502);
    const silent = this.clock <= 0;
    if (!silent) {
      pill(ctx, c, 'position 6', 16, 30, { bg: c.warning, size: 14, align: 'left' });
      pill(ctx, c, this._tried.size >= 4 ? 'all four tried' : `tried: ${this._tried.size} of 4`, 664, 30,
        { bg: this._tried.size >= 4 ? c.good : c.labelMuted, size: 14, align: 'right' });
    }
    this._drawBench(ctx, c, t, silent);
    this._drawVessel(ctx, c, t, silent);
    this._drawResult(ctx, c, t, silent);
    if (!silent) {
      this._drawHeader(ctx, c, t);
      drawKabir(ctx, c, 630, LAY_W.result.y + 58, 0.23,
        this.stage === S_SETUP ? 'think' : this._vessel.jammed ? 'oops' : 'proud', t);
    }
  }

  _drawHeader(ctx, c, t) {
    const box = LAY_W.result;
    const y = box.y + 16;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict first', box.x + 16, y, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, 'which swaps cause sickling?', 360, y,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this.stage === S_RUN && this._tried.size === 0 && !this._vessel.busy) {
      pill(ctx, c, 'turn the dial', 340, 30, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      pill(ctx, c, 'what each bead does', box.x + 16, y, { bg: c.accent, size: 15, align: 'left' });
      return;
    }
    if (this.stage === S_NAILS) {
      let x = box.x + 16;
      for (const n of NAILS) {
        const q = popAt(this.age, n.at);
        if (q) x += pill(ctx, c, n.text, x, y, { bg: c[n.col], size: 14, align: 'left', ...q }).w + 8;
      }
      return;
    }
    pill(ctx, c, 'what each bead does', box.x + 16, y, { bg: c.accent, size: 15, align: 'left' });
  }

  // -- the bench -------------------------------------------------------------------------

  _drawBench(ctx, c, t, silent) {
    const box = LAY_W.bench;
    const b = BEADS6[this.mode] ?? BEAD6[0];
    drawChainPanel(ctx, c, box, { x: 165, y: 140, scale: 0.85, hemo: this._hemo, t });
    BEAD6.forEach((q, i) => {
      const chosen = q.id === this.mode;
      drawBeadChar(ctx, c, BEAD_X[i], 218, 17 * q.size, {
        t, ph: i * 1.7, col: clsCol(c, q.cls), face: true, mood: chosen ? 'happy' : 'happy',
        charge: q.cls === 'plus' ? 1 : q.cls === 'minus' ? -1 : 0, bob: chosen,
      });
      if (chosen) {
        ctx.beginPath();
        ctx.arc(BEAD_X[i], 218, 17 * q.size + 8, 0, Math.PI * 2);
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      pill(ctx, c, q.code, BEAD_X[i], 252, { bg: c.labelMuted, size: 14 });
    });
    if (silent) return;
    pill(ctx, c, `${b.name}, ${b.tag}`, box.x + 16, box.y + 20, { bg: clsCol(c, b.cls), size: 14, align: 'left' });
    pill(ctx, c, b.codon, box.x + box.w - 16, box.y + 20, { bg: c.s5, size: 14, align: 'right' });
  }

  // -- the blood -------------------------------------------------------------------------

  _drawVessel(ctx, c, t, silent) {
    const box = LAY_W.vessel;
    const v = this._vessel;
    const open = drawVesselPanel(ctx, c, box, VES_W, v, t, { silent });
    if (silent) return;
    pill(ctx, c, 'the blood', box.x + 16, box.y + 20, { bg: c.s6, size: 15, align: 'left' });
    pill(ctx, c, 'o2: low', box.x + box.w - 16, box.y + 20, { bg: c.warning, size: 14, align: 'right' });
    drawO2Meter(ctx, c, box.x + 16, box.x + box.w - 16, box.y + 48, 'low');
    if (!open) {
      pill(ctx, c, 'not tried yet', box.x + box.w / 2, box.y + box.h / 2, { bg: c.labelMuted, size: 15 });
      return;
    }
    pill(ctx, c, this._bloodText(), box.x + box.w / 2, box.y + box.h - 16, { bg: this._bloodCol(c), size: 15 });
  }

  _bloodText() {
    const v = this._vessel;
    if (v.jammed && v.broken) return 'jams, and one breaks';
    if (v.jammed) return `jams: ${v.jam} cells`;
    if (v.sickled > 0) return `${v.sickled} crescent`;
    if (v.rods > 0) return `rods: ${v.rods}, cells fine`;
    return 'nothing happens';
  }

  _bloodCol(c) {
    const v = this._vessel;
    if (v.jammed) return c.bad;
    if (v.sickled > 0) return c.warning;
    if (v.rods > 0) return c.s2;
    return c.labelMuted;
  }

  // -- the record ------------------------------------------------------------------------

  _drawResult(ctx, c, t, silent) {
    const box = LAY_W.result;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    BEAD6.forEach((q, i) => {
      const cx = COL_X[i];
      const tried = this._tried.has(q.id);
      const chosen = q.id === this.mode;
      pill(ctx, c, q.name, cx, box.y + 54, { bg: clsCol(c, q.cls), size: 14 });
      drawBeadChar(ctx, c, cx, box.y + 82, 13 * q.size, {
        t, ph: i * 1.3, col: clsCol(c, q.cls), face: true,
        charge: q.cls === 'plus' ? 1 : q.cls === 'minus' ? -1 : 0,
      });
      drawPips(ctx, c, cx, box.y + 110, tried ? q.rods : 0, 5, { gap: 14 });
      pill(ctx, c, tried ? `sickles: ${q.sick}` : 'sickles: ?', cx, box.y + 138,
        { bg: tried ? (q.sick ? c.warning : c.labelMuted) : c.labelMuted, size: 14 });
      pill(ctx, c, tried ? (q.jam ? 'jams' : 'clear') : '?', cx, box.y + 170,
        { bg: tried ? (q.jam ? c.bad : c.good) : c.labelMuted, size: 14 });
      if (silent || !chosen) return;
      ctx.beginPath();
      ctx.arc(cx, box.y + 82, 13 * q.size + 7, 0, Math.PI * 2);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.stroke();
    });
  }
}
