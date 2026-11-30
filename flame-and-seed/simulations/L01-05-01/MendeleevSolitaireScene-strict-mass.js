/**
 * MendeleevSolitaireScene-strict-mass - blk-l01-05-01-s05 (what-if). Two cards
 * that sit the wrong way round on the mass ruler: tellurium 127.6 and iodine
 * 126.9. Mendeleev swapped them, because the families were clearly right. What
 * happens if no card may be placed before a lighter one?
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - the two cards are homeless between the oxygen family and the
 *              fluorine family, and the learner is asked to predict first.
 *              The dial stays hidden until they have committed.
 *   1 run   - the dial: Mendeleev's order (OFF) or obey mass exactly (ON).
 *              Strict mass puts iodine before tellurium, so iodine lands in the
 *              oxygen family and tellurium in the fluorine family, and both
 *              cards are flagged. Two misfits.
 *   2 nails - the flagged pair stays on screen and the takeaway chips pop: mass
 *              is nearly the right order, and something else decides it.
 *
 * Canvas: the two cards gliding into (or out of) their columns, one at a time,
 * is the only motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard, rr, mix, darken, font } from '../shared/StoryKit.js';
import { Misfit } from './MendeleevKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const BARS = { x: 126, i: 198, te: 240, y1: 42, y2: 70, h: 20 };

export class MendeleevSolitaireSceneStrictMass extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Tellurium, mass one hundred and twenty-seven point six, and iodine, mass one hundred and twenty-six point ' +
    'nine, sit the wrong way round on the mass ruler. Predict which family each card joins, then turn the dial. ' +
    'With Mendeleev order off, iodine lands below bromine in the fluorine family and tellurium below selenium in ' +
    'the oxygen family, and both look right. With obey mass exactly on, the lighter card must come first, so ' +
    'iodine lands in the oxygen family and tellurium in the fluorine family, and both cards are flagged: two ' +
    'misfits. Mass is nearly the right order but not quite; something else underlies the pattern.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Mendeleev order: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Obey mass exactly: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pair = new Misfit();
    this.mode = 'off';
    this._dialled = false;
    this._misfitAt = -1;
    this._cheered = false;
  }

  enter(stage) {
    // The nails beat keeps whatever the learner dialled: the result stays up.
    // Reached directly there is nothing dialled yet and the pair is still loose
    // between the columns - the setup beat's picture - so land it on Mendeleev's
    // order, the state this beat's chips are written for.
    if (stage === S_NAILS) {
      if (!this._pair.placed) this._pair.reset('ok');
      return;
    }
    this.mode = 'off';
    this._dialled = false;
    this._misfitAt = -1;
    if (stage === S_SETUP) this._pair.reset(null);
    else this._pair.reset('ok');
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._pair.moving; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'off' && id !== 'on') return;
    this.mode = id;
    this._dialled = true;
    this._pair.place(id === 'on' ? 'strict' : 'ok');
    this._misfitAt = this.age;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP || this._pair.moving) return;
    this.onControlChange(this.mode === 'on' ? 'off' : 'on');
  }

  update(d) {
    const wasMoving = this._pair.moving;
    this._pair.step(d);
    if (wasMoving && !this._pair.moving) {
      if (this.mode === 'on' && !this._cheered) {
        this._cheered = true;
        this.celebrate(300, 330, 30);
      }
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._pair.moving; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 502);
    this._pair.draw(ctx, c, t);
    this._drawRuler(ctx, c, t);
    this._drawState(ctx, c, t);
    this._drawVerdict(ctx, c, t);
    this._drawNails(ctx, c, t);
  }

  /** The two masses, drawn to scale so the reader can see how close they are. */
  _drawRuler(ctx, c, t) {
    drawCard(ctx, c, 24, 18, 368, 80);
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('mass', 40, 33);
    const rows = [['iodine', c.s7, BARS.y1, BARS.i, '126.9'], ['tellurium', c.s6, BARS.y2, BARS.te, '127.6']];
    for (const [name, col, y, w, num] of rows) {
      const fill = mix(c.bgSurface, col, 0.38);
      rr(ctx, BARS.x, y + 3, w, BARS.h, 9);
      ctx.fillStyle = darken(fill, 0.3);
      ctx.fill();
      rr(ctx, BARS.x, y, w, BARS.h, 9);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.fillText(num, BARS.x + 12, y + BARS.h / 2 + 2);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'right';
      ctx.fillText(name, BARS.x - 12, y + BARS.h / 2);
    }
    ctx.save();
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(BARS.x + BARS.i, BARS.y1 + BARS.h + 2);
    ctx.lineTo(BARS.x + BARS.i, BARS.y2 - 2);
    ctx.moveTo(BARS.x + BARS.te, BARS.y2 - 2);
    ctx.lineTo(BARS.x + BARS.te, BARS.y1 + BARS.h + 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0.7 apart', BARS.x + (BARS.i + BARS.te) / 2, 33);
  }

  /** Which rule is in charge, and how many cards it misfits. */
  _drawState(ctx, c, t) {
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict first', 533, 46, { bg: c.warning, size: 16 });
      pill(ctx, c, '?', 533, 82, { bg: c.accent, size: 24 });
      return;
    }
    const on = this.mode === 'on';
    pill(ctx, c, on ? 'mass decides' : 'families decide', 533, 46, { bg: on ? c.warning : c.good, size: 15 });
    pill(ctx, c, on ? '2 misfits' : '0 misfits', 533, 82, { bg: on ? c.bad : c.labelMuted, size: 20, display: true });
  }

  /** What each column makes of the card that landed in it. */
  _drawVerdict(ctx, c, t) {
    if (this.stage === S_SETUP) return;
    const q = popAt(this.age - this._misfitAt, 0.2);
    if (!q) return;
    const on = this.mode === 'on';
    pill(ctx, c, on ? 'iodine is not sulphur' : 'iodine below bromine', 140, 458, { bg: on ? c.bad : c.good, size: 14, ...q });
    pill(ctx, c, on ? 'tellurium is not chlorine' : 'tellurium below selenium', 456, 458, { bg: on ? c.bad : c.good, size: 14, ...q });
  }

  /** The question on setup, the prompt to turn the dial, then the two nails. */
  _drawNails(ctx, c, t) {
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: which family does each card join?', 340, 482, { bg: c.accent, size: 15 });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 482, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this.stage === S_RUN) {
      pill(ctx, c, this.mode === 'on' ? 'two cards in the wrong family' : 'the pair is out of mass order',
        340, 482, { bg: this.mode === 'on' ? c.bad : c.warning, size: 15 });
      return;
    }
    const q = popAt(this.age, 0.2);
    if (!q) return;
    let x = 24;
    x += pill(ctx, c, 'mass: nearly right', x, 482, { bg: c.warning, size: 15, align: 'left', ...q }).w + 10;
    pill(ctx, c, 'something else decides', x, 482, { bg: c.accent, size: 15, align: 'left', ...q });
  }
}
