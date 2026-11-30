/**
 * CarbonTrackerScene-energy-world - blk-l05-07-06-s06 (what-if). Kabir's world
 * where fat simply turns into energy and stops existing. Turn the dial and the
 * ten kilograms of atoms wink out instead of leaving as gas and water: the
 * balance from Book I flags mass destroyed, the lungs vent nothing, and with
 * no carbon dioxide in the blood its buffer is gone and the pH has nothing to
 * hold it near 7.4.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - our world: the fat, the lungs breathing, the balance level. What
 *             does the balance check say in Kabir's world? All controls hidden.
 *   1 run   - the dial. OFF: the month runs and the beam stays level. ON: the
 *             atoms go up as light, nothing is breathed out, the beam drops
 *             hard and a red flag reads "mass destroyed".
 *   2 nails - the result stays up with the dial still live. "the Hill: the
 *             energy" and "the balance: the atoms" - both have to close.
 *
 * Canvas: the atoms leaving, the beam dropping and the flag coming up are
 * continuous motion; the labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, sparkle } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  FAT_KG, O2_KG, CO2_KG, H2O_KG, IN_KG, OUT_KG, kg,
  N_C, N_H, SCALE, FAT,
  FatRun, drawRig, drawPartNames, drawLedgerScale, drawBuffer, mark,
} from './CarbonTrackerKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const ROW_TOP = 40;      // the top row, where the two nails chips land
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const PH_NORM = 7.4;      // blood's normal pH, from Book III.7
const PH_KABIR = 6.4;     // no carbon dioxide, no bicarbonate, no buffer
const PH_S = 1.1;         // how long the reading takes to fall
const VANISH_S = 4.2;     // the time the atoms take to wink out
const SETTLE_S = 1.8;     // the beam dropping to its new place

export class CarbonTrackerSceneEnergyWorld extends StoryScene {
  static CONTINUOUS = false;      // every move is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s world, where fat turns into energy and disappears. With his rule on, ten kilograms of atoms wink out ' +
    'instead of leaving the body: the balance shows ten kilograms missing, no carbon dioxide is breathed out, and ' +
    'because the blood has no carbon dioxide it has no bicarbonate buffer, so its pH falls away from 7.4. With his ' +
    'rule off our world runs as measured: carbon dioxide and water leave, the balance closes, and the pH holds.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Kabir\'s rule: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s rule: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the month' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._run = new FatRun();
    this._dialled = false;
    this._phT = 0;        // 0 at 7.4, 1 at 6.5
    this._cheered = false;
    this._last = 0;
  }

  enter(stage) {
    this.mode = 'off';
    this._dialled = false;
    this._run.reset();
    this._phT = 0;
    this._cheered = false;
    // The nails beat is about the two ledgers that both have to close, so it
    // arrives with our world's month already run: a beat can be the first the
    // scene ever sees. The run beat does NOT, because there the learner has to
    // turn the dial and press Run themselves.
    if (stage === S_NAILS) { this._dialled = true; this._restart(); this._run.finish(); this._phT = 0; }
  }

  _restart() {
    this._run.start(this.mode === 'on');
    this._phT = this.mode === 'on' ? 1 : 0;
  }

  // -- controls -------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._run.busy; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._cheered = false;
      this._phT = 0;
      this._run.start(false);      // the dial alone does not run it
    } else if (id === 'run') {
      this._restart();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP || this._run.busy) return;
    // A tap on the fat itself flips the rule, so the phone path works too.
    if (Math.hypot(p.x - FAT.x, p.y - FAT.y) < FAT.r + 24) {
      this.mode = this.mode === 'on' ? 'off' : 'on';
      this._dialled = true;
      this._cheered = false;
      this._phT = 0;
      this._run.start(false);
      this.requestUiUpdate?.();
      return;
    }
    if (this._guard('run')) { this._restart(); this.requestUiUpdate?.(); }
  }

  update(d) {
    this._run.step(d);
    const r = this._run;
    // The pH falls once the atoms are gone: with no carbon dioxide arriving, the
    // blood has no bicarbonate to spend, so nothing holds it near 7.4.
    const want = this.mode === 'on' && r.co2 >= 1 && r.water >= 1 ? 1 : 0;
    this._phT += Math.max(-1, Math.min(1, want - this._phT)) * d / PH_S;
    // Snap once it is close, so the pH reading settles on an exact number
    // instead of creeping towards it for ever.
    if (Math.abs(this._phT - want) < 0.02) this._phT = want;
    const done = r.co2 >= 1 && r.water >= 1;
    if (done && !this._cheered) {
      this._cheered = true;
      this._last = this.age;
      if (this.mode === 'on') this.celebrate(FAT.x, FAT.y - 30, 26);
      else this.celebrate(SCALE.cx, SCALE.beamY - 30, 26);
    }
  }

  busy() {
    return this._run.busy || Math.abs(this._phT - (this.mode === 'on' ? 1 : 0)) > 0.02;
  }

  // -- draw -----------------------------------------------------------------

  draw(ctx, c, t) {
    const r = this._run;
    const on = this.mode === 'on';
    const st = this.stage;
    drawRig(ctx, c, t, {
      tag: 1,
      mood: on ? 'ok' : r.mood,
      vent: r.vent,
      wheelAng: r.wheelAng,
      turbineAng: r.turbineAng,
      bucketFill: r.bucketFill,
      jarFill: r.jarFill,
      coaSwing: r.coaSwing,
      dimmed: on,
    });
    if (on) this._vanishing(ctx, c, t);
    drawPartNames(ctx, c, on ? ['the chain', 'turbine', 'oxygen', 'buckets'] : []);
    this._balance(ctx, c, on, t);
    this._blood(ctx, c, t);
    this._chips(ctx, c, t, on);
  }

  /** Kabir's world: the atoms go up as light instead of leaving as gas. */
  _vanishing(ctx, c, t) {
    const r = this._run;
    // Only a run set to vanish has atoms to lose. The dial on its own does not
    // start one, and a run of our world is already told by the rig.
    if (!r.vanish) return;
    for (let i = 0; i < N_C + N_H; i++) {
      // carbonPos/hydrogenPos return a place, not a progress, and in Kabir's
      // world the place already carries the rise. The packet's own u is what
      // the fade and the shrink read.
      const a = i < N_C ? r.c[i] : r.h[i - N_C];
      const p = i < N_C ? r.carbonPos(i) : r.hydrogenPos(i - N_C);
      if (!p || a.u < 0) continue;
      const u = Math.min(1, a.u);
      if (u >= 1) {
        // gone: a last sparkle where the atom was
        const gx = p.x ?? FAT.x, gy = p.y ?? FAT.y;
        if (t * 3 % 1 < 0.4) sparkle(ctx, gx, gy, 5, alpha(c.warning, 0.5));
        continue;
      }
      ctx.save();
      ctx.globalAlpha = 1 - u * 0.8;
      const col = i < N_C ? c.s6 : c.s1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7 - u * 4, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.restore();
    }
  }

  /** The balance from Book I, and the flag it puts up. */
  _balance(ctx, c, on, t) {
    const r = this._run;
    const done = r.co2 >= 1 && r.water >= 1;
    const started = r.co2 > 0 || r.water > 0;
    // In our world the left pan is fat plus the oxygen breathed in; in Kabir's
    // only the fat goes on the pan and nothing comes back out, so the beam
    // drops by the ten kilograms that never left, and stays there.
    const inKg = started ? (on ? FAT_KG : FAT_KG + O2_KG * r.co2) : 0;
    const outKg = on ? 0 : CO2_KG * r.co2 + H2O_KG * r.water;
    const g = drawLedgerScale(ctx, c, {
      inRows: [{ v: started ? FAT_KG : 0, col: c.s2 }, { v: on ? 0 : O2_KG * r.co2, col: c.s1 }],
      outRows: [{ v: outKg, col: c.glass }, { v: on ? 0 : H2O_KG * r.water, col: c.water }],
      diff: inKg - outKg,
    });
    const gy = g.footY + 24;
    if (!done) {
      pill(ctx, c, 'the month is running', SCALE.cx, gy, { bg: c.labelMuted, size: 14 });
      return;
    }
    const p = popAt(this.age - this._last, 0.15);
    if (!p) return;
    if (on) {
      mark(ctx, c, 28, gy, 11, false);
      pill(ctx, c, 'mass destroyed', 128, gy, { bg: c.bad, size: 15, ...p });
      pill(ctx, c, `${kg(FAT_KG)} never left`, 296, gy, { bg: c.bad, size: 15, ...p });
      return;
    }
    mark(ctx, c, 28, gy, 11, true);
    pill(ctx, c, `in ${kg(IN_KG)}`, 112, gy, { bg: c.labelMuted, size: 15, ...p });
    pill(ctx, c, `out ${kg(OUT_KG)}`, 228, gy, { bg: c.labelMuted, size: 15, ...p });
    pill(ctx, c, 'closes', 332, gy, { bg: c.good, size: 15, ...p });
  }

  /** The blood's buffer: a drop and a reserve bar, emptied by no carbon dioxide.
   *  It stands on the bench beside the balance, not inside the cell, so it
   *  never sits on the jar or the lungs it is talking about. */
  _blood(ctx, c, t) {
    const x = 600, y = 430;
    const ph = PH_NORM - (PH_NORM - PH_KABIR) * this._phT;
    drawBuffer(ctx, c, x, y, ph);
    pill(ctx, c, 'the blood', x, y + 56, { bg: c.s6, size: 14 });
    pill(ctx, c, `pH ${ph.toFixed(1)}`, x, y - 40, { bg: ph >= 7.2 ? c.good : c.bad, size: 15 });
    const p = this._phT > 0.4 ? popAt(this._phT, 0.4) : null;
    if (p) {
      pill(ctx, c, 'no CO2, no buffer', 452, y - 12, { bg: c.bad, size: 14, align: 'right', ...p });
      pill(ctx, c, 'nothing holds it here', 452, y + 16, { bg: c.bad, size: 14, align: 'right', ...p });
    }
  }

  /** The state chip, the hints, and the labels of the things just named. */
  _chips(ctx, c, t, on) {
    const st = this.stage;
    const r = this._run;
    const done = r.co2 >= 1 && r.water >= 1;
    if (st === S_SETUP) {
      const p = popAt(this.age, 0.4);
      if (p) pill(ctx, c, 'predict: what does the balance say?', 340, 40, { bg: c.accent, size: 15, ...p });
      drawKabir(ctx, c, 56, 344, 0.55, 'proud', t);
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 400, 40, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    // The nails beat is the point of the slide, so its two takeaways land
    // whatever the run is doing; the run keeps playing behind them.
    if (st === S_NAILS) {
      const p = popAt(this.age, 0.4);
      const q = popAt(this.age, 1.0);
      if (p) pill(ctx, c, 'the Hill: the energy', 246, ROW_TOP, { bg: c.s2, size: 15, ...p });
      if (q) pill(ctx, c, 'the balance: the atoms', 456, ROW_TOP, { bg: c.s1, size: 15, ...q });
      const s = popAt(this.age, 1.7);
      if (s) pill(ctx, c, 'both have to close', 350, ROW_TOP + 34, { bg: c.good, size: 15, ...s });
      return;
    }
    if (!done) {
      pill(ctx, c, on ? 'the atoms are leaving' : 'running the month', 400, 40, { bg: c.s5, size: 15 });
      return;
    }
    pill(ctx, c, on ? 'nothing left the body' : 'nothing left over', 400, 40, {
      bg: on ? c.bad : c.good, size: 15,
    });
  }
}
