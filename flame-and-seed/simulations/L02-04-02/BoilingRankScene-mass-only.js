/**
 * BoilingRankScene-mass-only - blk-l02-04-02-s05 (what-if). Kabir's rule:
 * heavier molecules boil higher. A mass column on the left, a ladder of real
 * boiling points on the right, and a dial that swaps one world for the other.
 *
 * Beats (splitSteps() counts 3, the STEP sentinels):
 *   0 setup - Kabir's claim, with hydrogen sulphide above water. He crosses it
 *             out himself: reality puts it 160 degrees below. Controls stay
 *             hidden, so the learner commits the prediction by tapping one of
 *             the two pairs.
 *   1 run   - the dial. In his world the boiling point is just mass, anchored
 *             on water: methane 89, water 100, hydrogen sulphide 189. The
 *             measured markers stay underneath as ghosts, and each gap gets a
 *             cross. Methane and water, 11 apart by the rule and 262 apart in
 *             life. Hydrogen sulphide, 89 higher by the rule and 160 lower in
 *             life.
 *   2 nails - the dial stays live; the two verdicts sit under it.
 *
 * Canvas: the three markers ease between the rule's ladder and the real one, a
 * cross strikes each failure, and Kabir's face changes. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, font, drawWall, drawShelf, drawCard, mix, darken } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  RL, RULE_SET, RuleBoard, ruleTemp, ruleY, drawStructure, markCross, markTick,
} from './BoilingRankKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const PAIRS = [
  { id: 'methane', text: 'methane \u2194 water' },
  { id: 'h2s', text: 'water \u2194 sulphide' },
];
const PICK_ROW = 428;
const FAILS = [
  { pick: 'methane', y: 412, chip: 'methane \u2194 water: 11 \u2192 262' },
  { pick: 'h2s', y: 450, chip: '34 vs 18: 89 higher \u2192 160 lower' },
];

export class BoilingRankSceneMassOnly extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's rule says heavier molecules boil higher. Hydrogen sulphide is heavier than water, so the rule puts it " +
    'above water, but it really boils at minus 60 degrees, 160 degrees below water, and Kabir crosses his own rule ' +
    'out. Turn the dial to his world and the boiling point becomes just the mass, anchored on water: methane 89 and ' +
    'water 100, only 11 degrees apart, against 262 degrees apart in life. Hydrogen sulphide then goes to 189 by the ' +
    'rule and minus 60 in life. Mass matters a little; the kind of pull between molecules matters far more.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's rule: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's rule: ON", inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._b = new RuleBoard();
    this.mode = 'off';
    this._hit = [];
    this._fired = false;
  }

  enter() {
    this._b.reset();
    this.mode = 'off';
    this._fired = false;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._b.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') this._b.setMode(id);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._b.busy()) return;
    if (this.stage === S_SETUP) {
      for (const h of this._hit) {
        if (p.x > h.x0 && p.x < h.x0 + h.w && Math.abs(p.y - h.y) < h.h / 2) {
          this._b.predict(h.id);
          this.requestUiUpdate?.();
          return;
        }
      }
      return;
    }
    // on the other two beats, tapping a marker turns the rule on or off
    for (const s of RULE_SET) {
      if (Math.abs(p.y - this._b.y[s.id]) < 14 && Math.abs(p.x - RL.axisX) < 150) {
        this._b.setMode(this._b.mode === 'on' ? 'off' : 'on');
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  update(d) {
    this._b.step(d);
    // the resolve: the moment the dial lands on his world and both failures show
    if (!this._fired && this._b.showFail >= 1) {
      this._fired = true;
      this.celebrate(508, 300, 24);
    }
  }
  busy() { return this._b.busy(); }

  draw(ctx, c, t) {
    const b = this._b;
    const on = b.mode === 'on';
    this._hit = [];
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 500);

    // -- Kabir and the header ----------------------------------------------------
    const mood = on || b.struck >= 1 ? 'oops' : b.pick ? 'proud' : 'think';
    drawKabir(ctx, c, 54, 132, 0.52, mood, t);
    pill(ctx, c, "Kabir's rule", 140, 34, { bg: c.flame, size: 16, display: true, align: 'left' });
    pill(ctx, c, 'heavier boils higher', 140, 62, { bg: c.raised, ink: c.label, size: 15, align: 'left' });
    pill(ctx, c, on ? 'his rule ON' : 'reality', 664, 34, { bg: on ? c.flame : c.good, size: 15, align: 'right' });

    // -- the mass column ---------------------------------------------------------
    pill(ctx, c, 'by mass', 160, RL.rowsY[0] - 34, { bg: c.labelMuted, size: 15 });
    const byMass = [...RULE_SET].sort((a, b2) => a.mass - b2.mass);
    const RANK_WORD = { methane: 'the lightest', water: 'one step up', h2s: 'the heaviest' };
    byMass.forEach((s, i) => {
      const y = RL.rowsY[i];
      drawStructure(ctx, c, s.id === 'h2s' ? 'water' : s.id, 48, y, 0.9, t, { charges: false });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16, true);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.id === 'h2s' ? 'hydrogen sulphide' : s.name, 76, y - 9);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.fillText(RANK_WORD[s.id], 76, y + 12);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 26, true);
      ctx.textAlign = 'right';
      ctx.fillText(String(s.mass), RL.massX, y);
    });

    // -- the ladder --------------------------------------------------------------
    pill(ctx, c, 'boiling point, C', RL.axisX + 150, RL.rowsY[0] - 34, { bg: c.labelMuted, size: 15 });
    rr(ctx, RL.axisX - 5, RL.top - 8, 10, RL.bot - RL.top + 16, 5);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.35);
    ctx.fill();
    ctx.fillStyle = c.stroke;
    ctx.fillRect(RL.axisX - 2, RL.top - 4, 4, RL.bot - RL.top + 8);
    ctx.save();
    ctx.strokeStyle = darken(c.stroke, 0.1);
    ctx.lineWidth = 2;
    for (let temp = -100; temp <= 200; temp += 100) {
      const ty = ruleY(temp);
      ctx.beginPath();
      ctx.moveTo(RL.axisX - 8, ty);
      ctx.lineTo(RL.axisX + 8, ty);
      ctx.stroke();
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(temp), RL.axisX - 12, ty);
    }
    ctx.restore();

    // the three markers: solid in the world the dial is on, ghost in the other
    for (const s of RULE_SET) {
      const solid = on ? ruleTemp(s.mass) : s.bp;
      const sy = b.y[s.id];
      const gy = b.ruleY[s.id];
      const cy = b.cy[s.id];
      this.errorMark(ctx, c, s, sy, gy, on ? b.showFail : 0);
      const cc = c[s.col];
      // where the other world puts it: a hollow ring, so the rule's near-miss on
      // methane and water shows as one ring round one dot
      ctx.beginPath();
      ctx.arc(RL.axisX, gy, 11, 0, Math.PI * 2);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(RL.axisX, sy, 10, 0, Math.PI * 2);
      ctx.fillStyle = cc;
      ctx.fill();
      if (Math.abs(cy - sy) > 3) {
        ctx.save();
        ctx.strokeStyle = c.labelMuted;
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(RL.axisX + 4, sy);
        ctx.lineTo(RL.axisX + 20, cy);
        ctx.stroke();
        ctx.restore();
      }
      pill(ctx, c, s.id === 'h2s' ? 'sulphide' : s.name, RL.chipX, cy, { bg: cc, size: 15, align: 'left' });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 18, true);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(solid), RL.numX, cy);
    }

    // -- the beat's own verdict ---------------------------------------------------
    if (this.stage === S_SETUP) this.drawSetup(ctx, c, t, b);
    else this.drawRun(ctx, c, t, b);
  }

  /** The gap between where the rule puts a substance and where it really is. A
   *  zero gap gets a tick: the rule is anchored on water, so it gets that one right. */
  errorMark(ctx, c, s, solidY, realY, k) {
    if (k <= 0.02) return;
    const x = RL.axisX + 22;
    if (Math.abs(solidY - realY) < 8) { markTick(ctx, x, solidY, 11, c.good); return; }
    ctx.save();
    ctx.globalAlpha *= Math.min(1, k);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(x, solidY);
    ctx.lineTo(x, realY);
    ctx.stroke();
    ctx.restore();
    markCross(ctx, x, (solidY + realY) / 2, 11, c.bad);
  }

  drawSetup(ctx, c, t, b) {
    // Kabir's claim, struck out, and the pair the learner has to commit to
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, 'which pair breaks it too?', 160, 390, { bg: c.warning, size: 15, ...q });
    PAIRS.forEach((p, i) => {
      const y = PICK_ROW + i * 38;
      const chosen = b.pick === p.id;
      const r = pill(ctx, c, p.text, 160, y, {
        bg: b.pick == null ? c.accent : chosen ? c.good : c.bgSurface,
        ink: b.pick == null || chosen ? undefined : c.label,
        size: 15, scale: b.pick == null ? 1 + 0.04 * Math.sin(t * 5) : 1,
      });
      this._hit.push({ id: p.id, x0: r.x0, y, w: r.w, h: r.h });
      if (chosen) markTick(ctx, r.x0 - 15, y, 10, c.good);
    });
    if (b.struck > 0.35) {
      const p = popAt(this.age, 0.2);
      if (p) pill(ctx, c, '160 below, in life', 508, 208, { bg: c.bad, size: 15, ...p });
    }
    ctx.save();
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(444, 428);
    ctx.lineTo(400, 356);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'heaviest, and lowest', 508, 440, { bg: c.raised, ink: c.label, size: 14 });
  }

  drawRun(ctx, c, t, b) {
    const on = b.mode === 'on';
    if (!b.dialled) {
      pill(ctx, c, 'turn the dial', 508, 200, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (on) {
      FAILS.forEach((f, i) => {
        const p = popAt(this.age, 0.3 + i * 0.5);
        if (!p) return;
        const mine = b.pick === f.pick;
        markCross(ctx, 26, f.y, 11, c.bad);
        pill(ctx, c, f.chip, 188, f.y, { bg: mine ? c.warning : c.bad, size: 14, ...p });
        if (mine) markTick(ctx, 322, f.y, 10, c.warning);
      });
      if (b.showFail > 0.9 && this.stage !== S_NAILS) {
        const p = popAt(this.age, 1.4);
        if (p) pill(ctx, c, 'every real number: the other way', 508, 480, { bg: c.bad, size: 14, ...p });
      }
    }
    if (this.stage === S_NAILS) {
      const p = popAt(this.age, 0.2);
      if (p) {
        pill(ctx, c, 'mass: a little', 508, 440, { bg: c.warning, size: 15, ...p });
        pill(ctx, c, 'the kind of pull: far more', 508, 480, { bg: c.good, size: 15, ...p });
      }
    } else if (!on) {
      pill(ctx, c, 'the measured ladder', 508, 440, { bg: c.good, size: 15 });
      pill(ctx, c, 'boils 262 above methane', 508, 480, { bg: c.raised, ink: c.label, size: 14 });
    }
  }
}
