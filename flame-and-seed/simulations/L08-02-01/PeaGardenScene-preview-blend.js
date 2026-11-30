/**
 * PeaGardenScene-preview-blend - blk-l08-02-01-s05 (what-if). Kabir wants
 * medium-height hybrids and the sim tells him to wait. The dial builds the
 * blending world: if versions blend like paint, the hybrids come out medium and
 * the short version is gone for good, with not one short plant in a thousand
 * grandchildren. With the dial off, Mendel's own counts: no medium at all, and
 * about one short in four.
 *
 * Beats (splitSteps() counts 3, STEP ids setup / run / nails):
 *   0 setup - Kabir and his wish, a medium plant in his thought bubble, and the
 *             prediction to commit to first. No controls: the dial is hidden.
 *   1 run   - the Blending traits dial. OFF: children all tall, grandchildren
 *             three to one. ON: children all medium, no short ever, and the
 *             real count marked against it.
 *   2 nails  - the same patch with both worlds' verdicts standing: blending
 *             loses the short for good, and the count that was measured is
 *             three to one.
 *
 * Canvas: two generations growing in the beds, the needle swinging between two
 * worlds and Kabir's face changing with it. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawCard, pill, popAt, mix, darken, lighten, ellipse } from '../shared/StoryKit.js';
import {
  T_HEIGHT, SEED_BASE, sampleGen, ratioText, pheno, GardenRun,
  drawGarden, drawBed, drawPot, drawPea, drawBrush, drawPollen,
} from './PeaGardenKit.js';

const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: STEP_SETUP, dwellMs: null }],
  [{ idx: STEP_RUN, dwellMs: null }],
  [{ idx: STEP_NAILS, dwellMs: null }],
];

const N = 1000;                 // the cross is made with a thousand plants either way
const BED_X0 = 290, BED_X1 = 664, GUTTER = 424;
const BED_Y = { p: 196, f1: 302, f2: 408 };
const POTS = [430, 580];
const ROW = 6;
const PARENT_S = 0.95, CHILD_S = 0.72;
const POT_W = 44;
const VERDICT_S = 2.4;

function rowX(i) { return GUTTER + i * ((BED_X1 - 14 - GUTTER) / (ROW - 1)); }

export class PeaGardenScenePreviewBlend extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir wants the hybrids to come out medium, and the sim tells him to wait. With blending off, crossing a pure '
    + 'tall line with a pure short line gives children who are all tall, and crossing those children with each other '
    + 'gives three tall to one short, which is the count that was actually measured. With blending on, the children '
    + 'all come out medium instead, and crossing them with each other gives medium plants only: not one short plant '
    + 'in a thousand grandchildren, so the short version never comes back.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Blending traits: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Blending traits: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Cross them again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new GardenRun();
    // What was really measured, from the same model at the same size. It does
    // not move when the dial does: that is the whole point of the dial.
    this._measured = sampleGen('f2', N, SEED_BASE + T_HEIGHT * 977 + N * 13 + 3, false);
    this.mode = 'off';
  }

  enter(stage) {
    this._run.reset();
    this._dialled = false;
    this._needle = 0;
    this._queue = [];
    this._wait = 0.35;
    this._verdictAt = -1;
    this._fired = false;
    this._plan(stage);
  }

  _plan(stage) {
    if (stage === STEP_SETUP) return;
    this._queue = this._run.f1 ? ['f2'] : ['f1', 'f2'];
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === STEP_SETUP; }
  isControlDisabled() { return this._run.busy; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._run.reset();
      this._queue = ['f1', 'f2'];
      this._wait = 0.25;
      this._verdictAt = -1;
    } else if (id === 'again') {
      this._run.stop();
      this._queue = this._run.f1 ? ['f2'] : ['f1', 'f2'];
      this._wait = 0.25;
      this._verdictAt = -1;
    }
    this.requestUiUpdate?.();
  }

  // -- the model --------------------------------------------------------------

  update(d) {
    const target = this.mode === 'on' ? 1 : 0;
    if (Math.abs(this._needle - target) > 0.002) this._needle += (target - this._needle) * Math.min(1, d * 7);
    if (this._run.busy) {
      const ended = this._run.step(d);
      if (ended === 'done') this._landed();
    } else if (this._queue.length) {
      this._wait -= d;
      if (this._wait <= 0) {
        this._run.start(this._queue.shift(), T_HEIGHT, N, this.mode === 'on');
        this._wait = 0.5;
      }
    }
    if (this._verdictAt >= 0) this._verdictAt = Math.min(VERDICT_S, this._verdictAt + d);
  }

  busy() {
    const needleOut = Math.abs(this._needle - (this.mode === 'on' ? 1 : 0)) > 0.002;
    return this._run.busy || this._queue.length > 0 || needleOut
      || (this._verdictAt >= 0 && this._verdictAt < VERDICT_S);
  }

  _landed() {
    this._verdictAt = 0;
    if (this.stage === STEP_NAILS && !this._fired) {
      this._fired = true;
      this.celebrate(474, 458, 30);
    }
    this.requestUiUpdate?.();
  }

  _growFor(bed, i) {
    const r = this._run;
    if (!r[bed]) return 0;
    if (r.busy && r.kind === bed) return r.growOf(i);
    return 1;
  }

  // -- draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawGarden(ctx, c);
    drawBed(ctx, c, BED_X0, BED_X1, BED_Y.p);
    drawBed(ctx, c, BED_X0, BED_X1, BED_Y.f1);
    drawBed(ctx, c, BED_X0, BED_X1, BED_Y.f2);
    this._drawRow(ctx, c, 'f1', t);
    this._drawRow(ctx, c, 'f2', t);
    this._drawParents(ctx, c, t);
    this._drawCross(ctx, c);
    this._drawBedLabels(ctx, c);
    this._drawLeft(ctx, c, t);
  }

  _plantBaseY() { return BED_Y.p - 2 - POT_W * 0.62 - 5; }

  _drawParents(ctx, c, t) {
    const by = this._plantBaseY();
    const run = this._run;
    for (let i = 0; i < 2; i++) {
      const x = POTS[i];
      const grow = run.busy && run.kind === 'f1' && run.phaseKey === 'grow' ? run.growOf(0) : 1;
      const swell = run.busy && run.kind === 'f1' && i === 1 && run.phaseKey === 'pod' ? run.phaseT : 0;
      drawPot(ctx, c, x, BED_Y.p - 2, POT_W, { face: true, mood: 'happy', tint: i ? c.s2 : c.s8 });
      drawPea(ctx, c, x, by, pheno(T_HEIGHT, i), {
        grow, scale: PARENT_S, t, ph: i * 2.1, swell, showSeeds: true,
      });
    }
  }

  _drawRow(ctx, c, bed, t) {
    const g = this._run[bed];
    if (!g) return;
    const by = BED_Y[bed] - 3;
    const run = this._run;
    for (let i = 0; i < ROW; i++) {
      const grow = this._growFor(bed, i);
      if (grow <= 0.002) continue;
      const swell = run.busy && run.kind === bed && run.phaseKey === 'pod' && i < 2 ? run.phaseT : 0;
      drawPea(ctx, c, rowX(i), by, pheno(T_HEIGHT, g.list[i]), {
        grow, scale: CHILD_S, t, ph: i * 1.7, swell, showSeeds: true,
      });
    }
  }

  _drawCross(ctx, c) {
    const r = this._run;
    if (!r.busy) return;
    const f1 = r.kind === 'f1';
    const from = f1
      ? { x: POTS[0], y: this._plantBaseY() - 86 * PARENT_S }
      : { x: rowX(0), y: BED_Y.f1 - 3 - 86 * CHILD_S };
    const to = f1
      ? { x: POTS[1], y: this._plantBaseY() - 86 * PARENT_S }
      : { x: rowX(1), y: BED_Y.f1 - 3 - 86 * CHILD_S };
    if (r.phaseKey === 'brush') {
      const u = Math.min(1, r.phaseT * 1.3);
      drawBrush(ctx, c, from.x - 56 + u * 36, from.y + 44 - u * 32, -0.95 + u * 0.5);
    } else if (r.phaseKey === 'pollen') {
      for (let i = 0; i < r.pollenCount; i++) {
        const u = r.pollen(i);
        if (u != null) drawPollen(ctx, c, from, to, u);
      }
    }
  }

  _drawBedLabels(ctx, c) {
    const rows = [['p', 'parents'], ['f1', 'children'], ['f2', 'grandchildren']];
    for (const [bed, word] of rows) {
      const shown = bed === 'p' || !!this._run[bed];
      pill(ctx, c, word, BED_X0, BED_Y[bed] - 16, {
        bg: shown ? c.mold : c.labelMuted, size: 14, align: 'left', alpha: shown ? 1 : 0.7,
      });
    }
  }

  // -- the left column: Kabir, the dial, the prediction or the result ---------

  _drawLeft(ctx, c, t) {
    const setup = this.stage === STEP_SETUP;
    const blend = this.mode === 'on';
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, 'Kabir wants medium', 150, 34, { bg: c.s5, size: 15, ...q });
    if (setup) {
      this._thinkBubble(ctx, c, t);
      this._halo(ctx, c);
      drawKabir(ctx, c, 86, 334, 0.5, 'think', t);
    } else {
      this._halo(ctx, c);
      drawKabir(ctx, c, 86, 334, 0.5, blend ? 'proud' : 'oops', t);
      this._drawDial(ctx, c);
    }
    this._drawCard(ctx, c);
    if (this.stage === STEP_NAILS) this._drawNails(ctx, c);
    else if (!setup && !this._dialled && !this._run.busy) {
      pill(ctx, c, 'turn the dial', 150, 186, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** A soft warm halo behind Kabir: his line art is dark, and the garden is dark. */
  _halo(ctx, c) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.ellipse(86, 278, 78, 86, 0, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.mold, c.warning, 0.4);
    ctx.fill();
    ctx.restore();
  }

  _thinkBubble(ctx, c, t) {
    const x = 202, y = 214, r = 44;
    const q = popAt(this.age, 0.6);
    if (!q) return;
    ctx.save();
    ctx.globalAlpha *= q.alpha;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x - 66 + i * 22, y + 32 + i * 19, 9 - i * 3, 0, Math.PI * 2);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + 4, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 3, r, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    drawPea(ctx, c, x, y + 26, pheno(T_HEIGHT, 1), { scale: 0.5, grow: 1, t, ph: 1 });
    ctx.restore();
  }

  /** The dial: one needle, two worlds. The control bar's OFF and ON light up too. */
  _drawDial(ctx, c) {
    const x = 150, y = 116, r = 40;
    const n = this._needle;
    pill(ctx, c, 'blending traits', x, 62, { bg: c.labelMuted, size: 14 });
    ctx.beginPath();
    ctx.arc(x, y + 4, r + 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r + 8, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI - n * Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r - 8, 0);
    ctx.strokeStyle = n > 0.5 ? c.warning : c.accent;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r - 8, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = n > 0.5 ? c.warning : c.accent;
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.2);
    ctx.fill();
    ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.22, r * 0.12, -0.5);
    ctx.fillStyle = lighten(c.bgSurface, 0.3);
    ctx.fill();
    pill(ctx, c, 'OFF', x - 58, y + 32, { bg: n < 0.5 ? c.accent : c.labelMuted, size: 14 });
    pill(ctx, c, 'ON', x + 58, y + 32, { bg: n > 0.5 ? c.warning : c.labelMuted, size: 14 });
  }

  _drawCard(ctx, c) {
    const x = 16, y = 330, w = 260, h = 172;
    const setup = this.stage === STEP_SETUP;
    const blend = this.mode === 'on';
    const q = popAt(this.age, setup ? 0.5 : 0.2);
    if (!q) return;
    drawCard(ctx, c, x, y, w, h);
    ctx.save();
    ctx.globalAlpha *= q.alpha;
    const row = (i, label, value, bg) => {
      const ry = y + 58 + i * 44;
      pill(ctx, c, label, x + 12, ry, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, value, x + w - 12, ry, { bg, size: 15, align: 'right' });
    };
    if (setup) {
      pill(ctx, c, 'predict first', x + w / 2, y + 28, { bg: c.accent, size: 15 });
      row(0, 'children', '?', c.accent);
      row(1, 'grandchildren', '?', c.accent);
    } else {
      pill(ctx, c, blend ? 'blending world' : 'real garden', x + w / 2, y + 28, {
        bg: blend ? c.warning : c.accent, size: 15,
      });
      const g2 = this._run.f2;
      row(0, 'children', blend ? 'all medium' : 'all tall', blend ? c.warning : c.good);
      row(1, 'grandchildren', !g2 ? 'counting' : blend ? 'no short' : ratioText(T_HEIGHT, g2),
        !g2 ? c.labelMuted : blend ? c.bad : c.good);
      if (blend) row(2, 'measured', ratioText(T_HEIGHT, this._measured), c.good);
    }
    ctx.restore();
  }

  _drawNails(ctx, c) {
    if (this._verdictAt < 0) return;
    const p = popAt(this._verdictAt, 0.1);
    if (!p) return;
    pill(ctx, c, this.mode === 'on' ? 'blending: short gone for good' : 'no blending: short returns',
      474, 458, { bg: this.mode === 'on' ? c.bad : c.good, size: 15, ...p });
    pill(ctx, c, 'measured: 3 to 1', 474, 492, { bg: c.good, size: 15, ...p });
  }
}
