/**
 * KitchenCircuitScene-kabir-rule - blk-l01-04-01-s05 (what-if). Kabir's rule,
 * "anything dissolved in water conducts", against the six glasses. The rule
 * survives five and is wrong about one.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir, his rule, the six glasses and the question. Predict first:
 *             tap the glass you think breaks his rule. Controls hidden.
 *   1 run   - the dial appears. ON: every glass gets a second, dashed bulb
 *             showing what the rule predicts, above the bulb showing what
 *             really happens. Test the six; the wire dips into whichever glass
 *             is being tried, its bulb comes up, the wire comes out, and the
 *             glass gets a tick or a cross - the one that breaks the rule gets
 *             a confetti burst. OFF: the six real bulbs only, and no marks.
 *   2 nails - the broken rule stays up: sugar water keeps its bright dashed
 *             bulb and its dark real one. "dissolving is not enough" and
 *             "of the two solids, only salt carries charge" pop. The dial
 *             stays live.
 *
 * Canvas: the dial turning, bulbs coming up to their reading, marks stamped on
 * the bench. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard, font, mix, alpha } from '../shared/StoryKit.js';
import {
  ORDER, LIQ, truthLit, ruleLit, ruleAgrees, drawGlass, drawLed, mark, drawDial, smooth,
  drawMeniscus, dipCycle,
} from './CircuitKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const BENCH_Y = 356, COL0 = 126, COLW = 104;
const colX = (i) => COL0 + COLW * i;
const REAL_Y = 240, RULE_Y = 196, MARK_Y = 392, NAME_Y = 424;
const GW = 52, GH = 68;                 // the little bench glass
const STEP_S = 1.1, ONE_S = 0.9, NAIL_S = 0.9;
const BREAKER = 'sugar';

export class KitchenCircuitSceneKabirRule extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s rule says: anything dissolved in water conducts. Six glasses stand on the bench, each with a real ' +
    'bulb showing whether it lights the LED, and, when the rule is switched on, a dashed bulb above it showing ' +
    'what the rule predicts. The rule is right about distilled water, tap water, salt water, nimbu pani and ' +
    'mustard oil. It is wrong about sugar water: the rule says a bright LED, the LED stays dark, and that one ' +
    'glass breaks it.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Kabir\'s rule: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s rule: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'test', label: 'Test the six' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._dial = 0;
    this._marks = {};
    this._pick = null;
    this._run = -1;
    this._runI = 0;
    this._one = -1;
    this._oneId = null;
    this._now = null;
    this._litNow = 0;
    this._final = false;
    this._doneAt = -1;
    this._nail = -1;
    this._depth = 0;   // how far the test wire is down in the glass being tried
  }

  enter(stage) {
    this._marks = {};
    this._run = -1;
    this._runI = 0;
    this._one = -1;
    this._oneId = null;
    this._now = null;
    this._litNow = 0;
    this._final = false;
    this._doneAt = -1;
    this._nail = -1;
    this._depth = 0;
    if (stage === S_SETUP) {
      this.mode = 'off';
      this._dialled = false;
      this._dial = 0;
      this._pick = null;
    } else if (stage === S_RUN) {
      this._dial = 0;
    } else {
      this.mode = 'on';
      this._dialled = true;
      this._dial = 1;
      this._final = true;
      ORDER.forEach((id) => { this._marks[id] = ruleAgrees(id); });
      this._doneAt = -10;
      this._nail = 0;
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return this.busy() || (id === 'test' && this._run >= 0); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._dial = id === 'on' ? 1 : 0;
      this._marks = {};
      this._run = -1;
      this._runI = 0;
      this._one = -1;
      this._doneAt = -1;
    } else if (id === 'test') {
      this._run = 0;
      this._runI = 0;
      this._marks = {};
      this._final = false;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.busy()) return;
    const i = Math.floor((p.x - COL0 + COLW / 2) / COLW);
    if (i < 0 || i >= ORDER.length) return;
    if (Math.abs(p.x - colX(i)) > 30 || p.y < 170 || p.y > NAME_Y + 20) return;
    if (this.stage === S_SETUP) {
      this._pick = ORDER[i];
    } else {
      this._one = 0;
      this._oneId = ORDER[i];
    }
    this.requestUiUpdate?.();
  }

  _litOf(id) {
    if (this._final) return truthLit(id, 0);
    if (this._now === id) return this._litNow;
    if (this._oneId === id && this._one >= 0) return truthLit(id, 0) * smooth(this._one / (ONE_S * 0.5));
    return 0;
  }

  update(d) {
    const target = this.mode === 'on' ? 1 : 0;
    this._dial += (target - this._dial) * Math.min(1, d * 10);
    if (Math.abs(target - this._dial) < 0.002) this._dial = target;
    if (this._one >= 0 && (this._one += d) >= ONE_S) {
      this._one = -1;
      this._oneId = null;
    }
    if (this._run >= 0) {
      this._run += d;
      const i = Math.min(ORDER.length, Math.floor(this._run / STEP_S));
      const done = Math.min(ORDER.length, Math.floor(this._run / STEP_S));
      for (let k = this._runI; k < done; k++) {
        const id = ORDER[k];
        if (!this._dialled) continue;
        this._marks[id] = ruleAgrees(id);
        if (!this._marks[id]) {
          this._doneAt = this.clock;
          this.celebrate(colX(k), REAL_Y, 26);
        }
      }
      this._runI = done;
      this._now = ORDER[Math.min(i, ORDER.length - 1)];
      // The wire goes down into whichever glass is being tried, the bulb comes
      // up to its reading, and the wire comes out before the next one.
      const cyc = dipCycle((this._run - i * STEP_S) / STEP_S, i < ORDER.length ? truthLit(ORDER[i], 0) : 0);
      this._depth = cyc.depth;
      this._litNow = cyc.lit;
      if (this._run >= ORDER.length * STEP_S) {
        this._run = -1;
        this._depth = 0;
        if (this._dialled && this._doneAt < 0) this._doneAt = this.clock;
        this.requestUiUpdate?.();
      }
    } else if (this._one >= 0 && this._oneId) {
      // A single glass tapped on its own gets the same small dip.
      const cyc = dipCycle(this._one / ONE_S, truthLit(this._oneId, 0));
      this._depth = cyc.depth;
      this._litNow = cyc.lit;
    } else {
      this._depth = 0;
    }
    if (this._nail >= 0 && (this._nail += d) >= NAIL_S) {
      this._nail = -1;
      this.celebrate(colX(ORDER.indexOf(BREAKER)), REAL_Y, 30);
    }
  }

  busy() {
    return this._run >= 0 || this._one >= 0 || this._dial !== (this.mode === 'on' ? 1 : 0)
      || (this._nail >= 0 && this._nail < NAIL_S);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage !== S_SETUP) {
      drawDial(ctx, c, 86, 80, 30, this.mode === 'on', 'Kabir\'s rule', this._dial * 2 - 1, false, t);
    }
    drawShelf(ctx, c, 500, 672, 140);
    drawKabir(ctx, c, 574, 140, 0.95, this._doneAt >= 0 && this._dialled ? 'oops' : this.mode === 'on' ? 'proud' : 'think', t);
    this._drawRuleCard(ctx, c, t);
    this._drawGlasses(ctx, c, t);
    drawShelf(ctx, c, 8, 672, BENCH_Y);
    this._drawChips(ctx, c, t);
  }

  _drawRuleCard(ctx, c, t) {
    const x = 190, y = 30, w = 280, h = 98;
    drawCard(ctx, c, x, y, w, h);
    // a tail, pointing at Kabir
    ctx.beginPath();
    ctx.moveTo(x + w - 2, y + 34);
    ctx.lineTo(x + w + 28, y + 50);
    ctx.lineTo(x + w - 2, y + 64);
    ctx.closePath();
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('anything dissolved', x + 16, y + 38);
    ctx.fillText('in water conducts', x + 16, y + 70);
  }

  _drawGlasses(ctx, c, t) {
    const on = this._dial > 0.5;
    // The one glass being tried this instant: only that wire goes down.
    const trying = this._run >= 0 ? this._now : this._oneId;
    ORDER.forEach((id, i) => {
      const x = colX(i);
      const lq = LIQ[id];
      const rimY = BENCH_Y - GH;
      const surfY = BENCH_Y - GH * (1 - lq.level);
      const depth = id === trying ? this._depth : 0;
      const tipY = rimY - 8 + (surfY + 15 - (rimY - 8)) * depth;
      drawGlass(ctx, c, x, BENCH_Y, {
        w: GW, h: GH, col: c[lq.key], level: lq.level, char: lq.char, t,
      });
      if (this._pick === id) {
        ctx.beginPath();
        ctx.ellipse(x, BENCH_Y - 2, 30, 9, 0, 0, Math.PI * 2);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      // The wire: down from the bulb, through the mouth, and into the liquid
      // while this glass is being tried.
      ctx.beginPath();
      ctx.moveTo(x, tipY);
      ctx.lineTo(x, REAL_Y + 16);
      ctx.strokeStyle = mix(c.labelMuted, c.warning, 0.35);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      if (depth > 0.02) {
        if (tipY > surfY) {
          ctx.beginPath();
          ctx.moveTo(x, surfY);
          ctx.lineTo(x, tipY);
          ctx.strokeStyle = alpha(mix(c[lq.key], c.bgDeep, 0.3), 0.5);
          ctx.lineWidth = 4;
          ctx.stroke();
        }
        drawMeniscus(ctx, c, x, surfY, GW, lq.wets);
      }
      // what the rule says: a dashed ghost bulb, only when the rule is on
      if (on) {
        drawLed(ctx, c, x, RULE_Y, 13, ruleLit(id), { ghost: true, legs: false });
        ctx.beginPath();
        ctx.moveTo(x, RULE_Y + 15);
        ctx.lineTo(x, RULE_Y + 28);
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawLed(ctx, c, x, REAL_Y, 13, this._litOf(id), { legs: false });
      const got = this._marks[id];
      if (got === true) mark(ctx, c, x, MARK_Y, true, 12);
      else if (got === false) mark(ctx, c, x, MARK_Y, false, 12);
      else pill(ctx, c, '?', x, MARK_Y, { bg: this._pick === id ? c.accent : c.labelMuted, size: 14 });
      pill(ctx, c, LIQ[id].tag, x, NAME_Y, { bg: this._pick === id ? c.accent : c.labelMuted, size: 14 });
    });
  }

  _drawChips(ctx, c, t) {
    const mid = 334;
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'which glass breaks his rule?', mid, 166, { bg: c.warning, size: 15, ...q });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial', mid, 166, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'of the two solids, only salt carries charge', mid, 166, { bg: c.good, size: 15, ...q });
    } else {
      // The two row captions sit either side of the middle column, clear of
      // the six test wires, which run down through the middle of the picture.
      pill(ctx, c, 'the rule says', 232, 166, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, 'what really happens', 444, 166, { bg: c.labelMuted, size: 15 });
    }
    // The two slots under the bench.
    if (this.stage === S_SETUP) {
      if (this._pick) {
        pill(ctx, c, `your pick: ${LIQ[this._pick].name}`, 340, 466, { bg: c.accent, size: 15 });
      } else {
        pill(ctx, c, 'tap a glass to pick', 340, 466, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      return;
    }
    if (this.stage === S_NAILS) {
      if (!this._pick) pill(ctx, c, 'you did not pick', 340, 466, { bg: c.labelMuted, size: 15 });
      else pill(ctx, c, this._pick === BREAKER ? 'your pick was right' : 'your pick was wrong', 340, 466,
        { bg: this._pick === BREAKER ? c.good : c.bad, size: 15 });
      const q = popAt(this.age, 0.7);
      if (q) pill(ctx, c, 'dissolving is not enough', 340, 500, { bg: c.warning, size: 15, ...q });
      return;
    }
    if (this._run >= 0 || this.busy()) return;
    if (this._doneAt >= 0) {
      const q = popAt(this._doneAt === -10 ? 9 : this.clock - this._doneAt, 0.2);
      if (q) pill(ctx, c, 'one glass breaks it', 340, 466, { bg: c.bad, size: 15, ...q });
    } else {
      pill(ctx, c, this._dialled ? 'test the six' : 'turn the dial on, then test', 340, 466,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
