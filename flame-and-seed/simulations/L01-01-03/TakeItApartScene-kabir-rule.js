/**
 * TakeItApartScene-kabir-rule - blk-l01-01-03-s05 (what-if). Kabir's rule, "if
 * it looks like one thing, it is one thing", against a glass of salt water.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir, his rule, the clear glass and three bins; "predict: which bin?".
 *             Controls hidden.
 *   1 run   - turn the dial. ON: the rule drops the glass in the element bin at a
 *             glance. Evaporate it: the water boils off, salt is left in the pan, and
 *             the rule gets a big red cross (confetti: the rule is broken). OFF: no
 *             rule; after evaporating, the glass goes in the mixture bin (salt + water).
 *   2 nails - the broken rule stays up; "looks do not sort" and "what comes out
 *             does" pop. The dial stays live.
 *
 * Canvas: a pour, a pan boiling dry, salt crystals appearing, a flying card.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, font, drawWall, drawShelf, drawCard, outBack, darken,
} from '../shared/StoryKit.js';
import { drawBin, drawSaltWater, drawEvapPan, drawDial, tickChip } from './TakeApartKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const COUNTER_Y = 420, GLASS_X = 292, PAN_X = 470, KABIR_X = 112;
const BIN_Y = 172, BIN_W = 100, BIN_H = 62;
const BINS = [
  { id: 'mixture', x: 360, key: 's3' },
  { id: 'compound', x: 482, key: 's4' },
  { id: 'element', x: 604, key: 's1' },
];
const FLY_S = 0.8, RUN_S = 3.0;
const binX = (id) => BINS.find((b) => b.id === id).x;

export class TakeItApartSceneKabirRule extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s rule says: if it looks like one thing, it is one thing. Salt water looks like one clear liquid, so ' +
    'with the rule on it goes straight into the element bin. Evaporate it and salt is left in the pan: the rule is ' +
    'wrong by the second tool. With the rule off, evaporating shows salt and water, so the glass goes in the ' +
    'mixture bin.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Kabir\'s rule: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s rule: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'evap', label: 'Evaporate it' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._resetRig();
  }

  _resetRig() {
    this._placed = null;      // bin the glass card sits in
    this._flyU = -1;          // seconds into a card flight (-1: none)
    this._flyTo = null;
    this._runU = -1;          // seconds into the pour-and-boil (-1: not run)
    this._doneAt = -1;        // clock when the salt showed
    this._dialAngle = this.mode === 'on' ? 1 : -1;
  }

  enter(stage) {
    this.mode = stage === S_NAILS ? 'on' : 'off';
    this._dialled = stage === S_NAILS;
    this._resetRig();
    if (stage === S_NAILS) {       // the result the slide nails, drawn at rest
      this._placed = 'element';
      this._runU = RUN_S;
      this._doneAt = -10;
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) {
    if (this.busy()) return true;
    return id === 'evap' && (this._runU >= 0 || !this._dialled);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._resetRig();
      if (id === 'on') this._fly('element');
    } else if (id === 'evap') {
      this._runU = 0;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (Math.hypot(p.x - 74, p.y - 96) < 46) this.onControlChange(this.mode === 'on' ? 'off' : 'on');
    else if (Math.abs(p.x - PAN_X) < 90 && p.y > 300 && p.y < COUNTER_Y + 10 && !this.isControlDisabled('evap')) this.onControlChange('evap');
  }

  _fly(to) {
    this._flyTo = to;
    this._flyU = 0;
  }

  update(d) {
    const target = this.mode === 'on' ? 1 : -1;
    this._dialAngle += (target - this._dialAngle) * Math.min(1, d * 10);
    if (Math.abs(target - this._dialAngle) < 0.002) this._dialAngle = target;
    if (this._flyU >= 0) {
      this._flyU += d;
      if (this._flyU >= FLY_S) {
        this._placed = this._flyTo;
        this._flyU = -1;
        this.requestUiUpdate?.();
      }
    }
    if (this._runU >= 0 && this._runU < RUN_S) {
      this._runU = Math.min(RUN_S, this._runU + d);
      if (this._runU >= RUN_S) {
        this._doneAt = this.clock;
        if (this.mode === 'on') this.celebrate(binX('element'), BIN_Y - 40, 30);
        else this._fly('mixture');
        this.requestUiUpdate?.();
      }
    }
  }

  busy() {
    return this._flyU >= 0 || (this._runU >= 0 && this._runU < RUN_S) || this._dialAngle !== (this.mode === 'on' ? 1 : -1);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const on = this.mode === 'on';
    const done = this._runU >= RUN_S;
    const broken = on && done && this._placed === 'element';
    // Bins on the high shelf.
    drawShelf(ctx, c, 300, 670, BIN_Y);
    for (const b of BINS) {
      const glow = this._placed === b.id || this._flyTo === b.id && this._flyU >= 0 ? 1 : 0;
      drawBin(ctx, c, b.x, BIN_Y, BIN_W, BIN_H, c[b.key], glow);
      pill(ctx, c, b.id, b.x, BIN_Y + 32, { bg: c[b.key], size: 14 });
    }
    if (this._placed) this._drawCard(ctx, c, binX(this._placed), BIN_Y - 30, 1);
    if (broken) this._drawCross(ctx, c, binX('element'), BIN_Y - 32);
    if (this._placed === 'mixture' && this._flyU < 0) {
      tickChip(ctx, c, binX('mixture') + 44, BIN_Y - 62, { size: 15 });
    }
    // Kabir, the counter, the glass and the pan.
    const mood = broken ? 'oops' : on || this.stage === S_SETUP ? 'proud' : 'think';
    drawKabir(ctx, c, KABIR_X, COUNTER_Y + 3, 1.3, mood, t);   // neck just behind the counter
    drawShelf(ctx, c, 10, 670, COUNTER_Y);
    this._drawGlassAndPan(ctx, c, t);
    if (this._flyU >= 0) {
      const u = outBack(Math.min(1, this._flyU / FLY_S));
      const k = Math.min(1, this._flyU / FLY_S);
      const x0 = this._flyTo === 'element' ? GLASS_X : PAN_X, y0 = 330;
      const x1 = binX(this._flyTo), y1 = BIN_Y - 30;
      this._drawCard(ctx, c, x0 + (x1 - x0) * u, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 60, 1);
    }
    // Speech: the rule, in Kabir's words (short).
    if (this.stage === S_SETUP || on) {
      const q = this.stage === S_SETUP ? popAt(this.age, 0.3) : { scale: 1, alpha: 1 };
      if (q) {
        drawCard(ctx, c, 178, 218, 196, 62, q.alpha);
        ctx.save();
        ctx.globalAlpha *= q.alpha;
        ctx.beginPath();
        ctx.moveTo(186, 262); ctx.lineTo(160, 286); ctx.lineTo(206, 272);
        ctx.fillStyle = c.bgSurface;
        ctx.fill();
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 15);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('looks like one thing?', 192, 238);
        ctx.fillText('then it IS one thing!', 192, 261);
        ctx.restore();
      }
    }
    // The dial (drawn, plus the host's OFF/ON buttons).
    if (this.stage !== S_SETUP) {
      drawDial(ctx, c, 74, 96, 32, on, 'Kabir\'s rule', this._dialAngle, this.stage === S_RUN && !this._dialled, t);
    }
    this._drawChips(ctx, c, t, broken);
  }

  _drawGlassAndPan(ctx, c, t) {
    const u = this._runU;
    drawEvapPan(ctx, c, PAN_X, COUNTER_Y, u, t);
    // Glass: idle at GLASS_X; during the pour it lifts, tilts over the pan, then returns empty.
    let gx = GLASS_X, gy = COUNTER_Y, rot = 0, level = 0.75;
    if (u >= 0) {
      const go = Math.min(1, u / 0.35), back = Math.max(0, Math.min(1, (u - 0.8) / 0.4));
      const k = go * (1 - back);
      gx = GLASS_X + (PAN_X - 70 - GLASS_X) * k;
      gy = COUNTER_Y - 90 * k;
      rot = 1.7 * k;
      level = 0.75 * (1 - Math.max(0, Math.min(1, (u - 0.25) / 0.5)));
      if (u > 0.3 && u < 0.78) {
        ctx.strokeStyle = c.water;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gx + 64, gy - 34);
        ctx.quadraticCurveTo(PAN_X - 10, gy - 30, PAN_X - 8, COUNTER_Y - 72);
        ctx.stroke();
      }
    }
    ctx.save();
    ctx.translate(gx, gy - 30);
    ctx.rotate(rot);
    drawSaltWater(ctx, c, 0, 30, 1, level);
    ctx.restore();
  }

  /** The glass as a small card, for the bins. */
  _drawCard(ctx, c, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.5 * s, 0.5 * s);
    drawSaltWater(ctx, c, 0, 38, 1, 0.75);
    ctx.restore();
  }

  _drawCross(ctx, c, x, y) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const [col, dy, w] of [[darken(c.bad, 0.35), 3, 4], [c.bad, 0, 4]]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x - 30, y - 28 + dy); ctx.lineTo(x + 30, y + 28 + dy);
      ctx.moveTo(x + 30, y - 28 + dy); ctx.lineTo(x - 30, y + 28 + dy);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawChips(ctx, c, t, broken) {
    const cx = 482;
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.8);
      if (q) pill(ctx, c, 'predict: which bin?', cx, 50, { bg: c.warning, size: 15, ...q });
      pill(ctx, c, 'salt water', GLASS_X, COUNTER_Y + 34, { bg: c.labelMuted, size: 14 });
      return;
    }
    pill(ctx, c, this._runU >= 0 ? 'salt water, poured' : 'salt water', GLASS_X, COUNTER_Y + 34, { bg: c.labelMuted, size: 14 });
    const on = this.mode === 'on';
    if (this._placed === 'element' && on && !broken) {
      pill(ctx, c, 'the rule: element, at a glance', cx, 50, { bg: c.s1, size: 15 });
    }
    if (this._doneAt >= 0 || this._doneAt === -10) {
      const age = this._doneAt === -10 ? 9 : this.clock - this._doneAt;
      const q = popAt(age, 0);
      if (q) pill(ctx, c, 'salt in the pan!', PAN_X, 250, { bg: c.good, size: 15, ...q });
      const q2 = popAt(age, 0.5);
      if (q2 && broken) pill(ctx, c, 'the rule lasted one tool', cx, 50, { bg: c.bad, size: 15, ...q2 });
      if (q2 && !on) pill(ctx, c, 'salt + water: a mixture', cx, 50, { bg: c.s3, size: 15, ...q2 });
    }
    if (this.stage === S_RUN && this._dialled && this._runU < 0 && !this.busy()) {
      pill(ctx, c, 'now evaporate it', PAN_X, 250, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.5), q2 = popAt(this.age, 1.0);
      if (q) pill(ctx, c, 'looks do not sort stuff', 200, 496, { bg: c.warning, size: 15, ...q });
      if (q2) pill(ctx, c, 'what comes out does', 490, 496, { bg: c.good, size: 15, ...q2 });
    }
  }
}
