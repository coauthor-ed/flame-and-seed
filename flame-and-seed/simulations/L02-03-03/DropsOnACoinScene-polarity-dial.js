/**
 * DropsOnACoinScene-polarity-dial - blk-l02-03-03-s06 (what-if). Kabir turns
 * water's partial charges down to zero. The hydrogen bonds in the cut-away fade
 * one by one, the molecules lose their places and start sliding past each other
 * with nothing to grab, the dome on the coin slumps from a proud bead to a flat
 * lens, and the drop count falls from thirty-one to four, fewer than the oil's
 * fourteen. Turn it back up and
 * the dome returns.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup  - Kabir at the dial, the padlock on, the coin at thirty-one drops.
 *              All controls hidden: the learner commits to a prediction first,
 *              by tapping one of three answers.
 *   1 run    - the dial is live. The bonds fade, the crowd comes loose, the dome
 *              collapses, the count falls. The mustard oil is the yardstick.
 *   2 nails  - the result stays on the coin; two short takeaways; the dial stays
 *              live, and turning it back to full brings the dome home.
 *
 * Canvas: the cut-away is a live crowd, always jostling and, at zero polarity,
 * sliding - that motion is the model, so this scene never parks. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, font, ellipse, mix, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LIQUIDS, LAY, MoleculeField, drawCoin, drawDome, capFor, drawDropper, drawDial,
  drawMark, drawTumbler, liqCol, dropsForPolarity,
} from './DropletKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const DIAL = { x: 140, y: 426, r: 46 };
const ANSWERS = [
  { v: 'four', label: 'about 4 drops', right: true },
  { v: 'half', label: 'about 16 drops', right: false },
  { v: 'same', label: 'still 31 drops', right: false },
];
const SETTLE = 1.2;            // how long the crowd takes to answer a turn of the dial

export class DropsOnACoinScenePolarityDial extends StoryScene {
  static CONTINUOUS = true;    // the cut-away crowd is the model: it always jostles, and at zero it slides
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s polarity dial, on a one-rupee coin of water beside a magnified cut-away. At full polarity water ' +
    'stands 31 drops high and each molecule is held by four hydrogen bonds. Turn the dial down and the bonds ' +
    'fade, the molecules lose their places and slide past one another, the dome slumps, and at zero the same ' +
    'water holds 4 drops, fewer than the 14 this coin gives the mustard oil. Turn it back up and the dome returns.';

  static CONTROLS = [
    { type: 'slider', id: 'polarity', label: 'Water polarity', min: 0, max: 100, step: 5, value: 100 },
  ];

  constructor(container, config) {
    super(container, config);
    this._p = 1;
    this._field = new MoleculeField({
      box: { x: LAY.cut.x + 6, y: LAY.cut.y + 34, w: LAY.cut.w - 12, h: LAY.cut.h - 66 },
      cols: 4, rows: 3, pad: 24, scale: 0.95, stagger: 0.5,
    });
    this._field.set('water', 1);
    this._pred = null;
    this._dialled = false;
    this._settle = 0;
    this._zero = false;
    this._full = false;
    this._hit = [];
  }

  // -- the model -------------------------------------------------------------------

  get _cap() { return dropsForPolarity(this._p); }

  setPolarity(p) {
    const v = Math.max(0, Math.min(1, p));
    if (Math.abs(v - this._p) < 0.001) return;
    this._p = v;
    this._dialled = true;
    this._settle = SETTLE;
    this._field.set('water', v);
  }

  enter(stage) {
    this._p = 1;
    this._field.set('water', 1);
    this._settle = 0;
    this._zero = false;
    this._full = false;
    this._dialled = stage !== S_SETUP;
    if (stage !== S_SETUP && !this._pred) this._pred = 'four';
  }

  // -- controls --------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP && !this._pred; }
  isControlDisabled() { return this.stage === S_SETUP; }
  getControlValue(id) { return id === 'polarity' ? Math.round(this._p * 100) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'polarity') this.setPolarity(Number(value) / 100);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    // Tapping a prediction chip commits to it, whatever the beat.
    const chip = this._hit.find((h) => h.pred && p.x >= h.x0 && p.x <= h.x1 && p.y >= h.y0 && p.y <= h.y1);
    if (chip) {
      this._pred = chip.pred;
      this.requestUiUpdate?.();
      return;
    }
    // Tapping the dial face sets it: the angle under the finger is the reading.
    if (this.stage === S_SETUP || !this._pred) return;
    const d = Math.hypot(p.x - DIAL.x, p.y - DIAL.y);
    if (d > DIAL.r + 8) return;
    const a0 = Math.PI * 0.78, a1 = Math.PI * 2.22;
    let ang = Math.atan2(p.y - DIAL.y, p.x - DIAL.x);
    if (ang < 0) ang += Math.PI * 2;
    const f = Math.max(0, Math.min(1, (ang - a0) / (a1 - a0)));
    this.setPolarity(f);
  }

  update(d) {
    this._field.step(d);
    if (this._settle > 0) this._settle -= d;
    if (!this._zero && this._p <= 0.08) {
      this._zero = true;
      this.celebrate(LAY.coinC.x, LAY.coinC.y - 30, 26);
    }
    if (this._zero && !this._full && this._p >= 0.95) {
      this._full = true;
      this._zero = false;
      this.celebrate(LAY.coinC.x, LAY.coinC.y - 40, 30);
    }
    if (this._p > 0.15) this._full = false;
  }

  busy() { return this._settle > 0 || this._field.moving; }

  // -- the frame ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._hit = [];
    this._drawCut(ctx, c, t);
    this._drawCoin(ctx, c, t);
    this._drawDialPanel(ctx, c, t);
    this._drawSide(ctx, c, t);
  }

  _hitChip(pillRect, pred) {
    this._hit.push({ x0: pillRect.x0, y0: pillRect.y0, x1: pillRect.x0 + pillRect.w, y1: pillRect.y0 + pillRect.h, pred });
    return pillRect;
  }

  // -- the cut-away --------------------------------------------------------------------

  _drawCut(ctx, c, t) {
    const b = LAY.cut;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    this._field.draw(ctx, c, t);
    pill(ctx, c, 'cut-away', b.x + 12, b.y + 20, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, 'water', b.x + 12, b.y + b.h - 20, { bg: liqCol(c, 'water'), size: 15, align: 'left' });
    // What the crowd is doing, in one word.
    const word = this._p > 0.75 ? 'four links each'
      : this._p > 0.2 ? 'bonds fading' : 'nothing to grab';
    const bg = this._p > 0.75 ? c.accent : this._p > 0.2 ? c.warning : c.bad;
    pill(ctx, c, word, b.x + b.w / 2, b.y + b.h - 20, { bg, size: 14 });
  }

  // -- the coin ------------------------------------------------------------------------

  _drawCoin(ctx, c, t) {
    const b = LAY.coin;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const cc = LAY.coinC;
    const w = LIQUIDS.water;
    const o = LIQUIDS.oil;
    drawCoin(ctx, c, cc.x, cc.y, cc.r);
    // The dome is always full of the same water; only its hold on itself changes.
    const cap = this._cap;
    const tall = o.tall + (w.tall - o.tall) * this._p;
    const spread = o.spread + (w.spread - o.spread) * this._p;
    const { a, h } = capFor(cap, cap, cc.r, tall, spread);
    drawDome(ctx, c, { x: cc.x, yBase: cc.y, a, h, col: liqCol(c, 'water'), rCoin: cc.r, ripple: null });
    drawDropper(ctx, c, LAY.dropper.x, LAY.dropper.tip, { t, col: liqCol(c, 'water'), fill: 0.45, bead: false });
    pill(ctx, c, 'one rupee', b.x + 12, b.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    const state = this._p > 0.75 ? 'stands' : this._p > 0.2 ? 'slumping' : 'slumped';
    pill(ctx, c, state, b.x + b.w - 12, b.y + 20, { bg: this._p > 0.75 ? c.good : c.warning, size: 14, align: 'right' });
    pill(ctx, c, `${cap} drops`, b.x + b.w / 2, b.y + b.h - 20, {
      bg: this._p > 0.2 ? liqCol(c, 'water') : c.labelMuted, size: 22,
    });
  }

  // -- Kabir's dial ---------------------------------------------------------------------

  _drawDialPanel(ctx, c, t) {
    const b = { x: 16, y: 332, w: 300, h: 168 };
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const locked = this.stage === S_SETUP;
    pill(ctx, c, 'polarity', DIAL.x, b.y + 26, { bg: locked ? c.labelMuted : c.accent, size: 14 });
    drawDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, this._p, { locked, col: c.accent, t });
    // A readout window in the middle of the dial, so the needle never crosses the number.
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, 21, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.save();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 20, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(this._p * 100)}`, DIAL.x, DIAL.y + 1);
    ctx.restore();
    pill(ctx, c, 'zero', b.x + 44, b.y + b.h - 18, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'full', b.x + 240, b.y + b.h - 18, { bg: c.labelMuted, size: 14 });
    if (this.stage === S_SETUP) {
      drawKabir(ctx, c, b.x + 246, DIAL.y - 4, 0.6, 'proud', t);
      pill(ctx, c, 'Kabir', b.x + 246, DIAL.y - 4 + 26, { bg: c.flame, size: 14 });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial', b.x + b.w - 12, b.y + b.h - 18, {
        bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  // -- the right-hand panel ----------------------------------------------------------------

  _drawSide(ctx, c, t) {
    const b = LAY.rec;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const mid = b.x + b.w / 2;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict first', b.x + 16, b.y + 20, { bg: c.s5, size: 14, align: 'left' });
      pill(ctx, c, 'at zero polarity, how many?', mid, b.y + 54, { bg: c.accent, size: 14 });
      ANSWERS.forEach((a, i) => {
        const y = b.y + 90 + i * 32;
        const got = this._pred === a.v;
        const r = pill(ctx, c, a.label, mid, y, {
          bg: got ? c.warning : mix(c.bgSurface, c.stroke, 0.14),
          ink: got ? undefined : c.labelMuted, size: 15,
        });
        this._hitChip(r, a.v);
        if (got) drawMark(ctx, c, r.x0 - 14, y, 8, true);
      });
      return;
    }
    // run and nails both keep the reading on the coin; the big number is the verdict.
    ctx.save();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 44, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this._cap), mid, b.y + 52);
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('drops on the coin', mid, b.y + 90);
    ctx.restore();
    if (this.stage === S_NAILS) {
      if (this._p > 0.75) {
        pill(ctx, c, 'polarity back', mid, b.y + 118, { bg: c.accent, size: 15 });
        pill(ctx, c, 'the dome returns', mid, b.y + 150, { bg: c.good, size: 15 });
      } else {
        pill(ctx, c, 'no partial charges', mid, b.y + 118, { bg: c.warning, size: 15 });
        pill(ctx, c, 'only the weakest tug', mid, b.y + 150, { bg: c.labelMuted, size: 15 });
      }
      return;
    }
    // run: the mustard oil is the yardstick the count is measured against.
    if (this._pred && this._p <= 0.08) {
      const a = ANSWERS.find((x) => x.v === this._pred);
      const q = popAt(this.age, 0.2);
      if (q) pill(ctx, c, a.right ? 'as predicted' : 'not this one', mid, b.y + 118, {
        bg: a.right ? c.good : c.bad, size: 14, ...q,
      });
    }
    drawTumbler(ctx, c, b.x + 66, b.y + 150, 34, 48, liqCol(c, 'oil'));
    pill(ctx, c, `mustard oil: ${LIQUIDS.oil.drops}`, b.x + 118, b.y + 150, {
      bg: liqCol(c, 'oil'), size: 15, align: 'left',
    });
  }
}
