/**
 * DamTurbineScene-preview-leak - blk-l05-07-04-s05 (what-if). Kabir wants to
 * punch holes in the dam. The learner commits to a prediction about ATP and
 * heat, then turns the dial and punches holes while the cell's two answers stay
 * masked: the run is previewed, the result is held for the next lesson.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - the dam, the chain running, the two gauges masked; the predict
 *              chip asks about ATP and heat. Every control is hidden.
 *   1 run   - the dial: Holes in the dam OFF/ON, and a button to punch the next
 *              of the three holes. The dam leaks, the meter drops, the turbine
 *              slows. The ATP and heat readings stay '?'.
 *   2 nails - the heat is answered (the thermometer fills, 'heat, not coins'),
 *              ATP stays masked, and the foot chips hand over to tomorrow.
 *
 * Canvas: the same apparatus, with ions draining out through a hole in the
 * wall; the labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { DamRig, drawReadRow, HOLES, HEAT, HEAD_Y, WALL_CY } from './DamKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const FOOT_Y = 504;

export class DamTurbineScenePreviewLeak extends StoryScene {
  static CONTINUOUS = false;      // the leak and every run are bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if about punching holes in the dam. The dam, its chain and its turbine run as they do in the lesson, ' +
    'but the two readings the question asks about are masked: ATP per second and heat both show a question mark, ' +
    'because the result is held for the next lesson. Turning the dial punches the first of three holes in the ' +
    'inner wall; the hydrogen ions leak out, the volts across the wall fall and the turbine slows. The heat is ' +
    'answered at the end - heat, not coins - while the ATP reading stays hidden.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Holes in the dam: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Holes in the dam: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'more', label: 'Punch another hole' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new DamRig();
    this.mode = 'off';
    this._dialled = false;
    this._reveal = -1;
  }

  enter(stage) {
    const r = new DamRig();
    r.setNadh('plenty');
    r.setOxygen('plenty');
    r.fillTo(15);
    r.run();
    this._rig = r;
    this.mode = 'off';
    this._dialled = false;
    this._reveal = -1;
    if (stage === S_NAILS) this._dialled = true;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'more' && this._rig.holes >= HOLES.length; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    const r = this._rig;
    if (id === 'off') { this.mode = 'off'; this._dialled = true; r.setHoles(0); }
    else if (id === 'on') { this.mode = 'on'; this._dialled = true; r.setHoles(1); }
    else if (id === 'more') {
      r.setHoles(r.holes + 1);
      this.mode = r.holes > 0 ? 'on' : 'off';
      this._dialled = true;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    const r = this._rig;
    for (let i = 0; i < HOLES.length; i++) {
      if (Math.hypot(p.x - HOLES[i].x, p.y - WALL_CY) < 22) {
        const next = i < r.holes ? i : i + 1;
        r.setHoles(next);
        this.mode = next > 0 ? 'on' : 'off';
        this._dialled = true;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  update(d) {
    const r = this._rig;
    r.step(d);
    if (this.stage === S_NAILS && this._reveal < 0 && this.age > 0.8) {
      this._reveal = this.age;
      this.celebrate(HEAT.x, HEAT.yTop - 20, 26);
    }
  }

  busy() { return this._rig.busy; }

  // -- draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rig;
    const s = this.stage;
    r.draw(ctx, c, t, {
      outer: true,
      meter: true,
      heat: true,
      heatMasked: this._reveal < 0,
      showBucket: false,
      water: false,
      maskTill: true,
      holes: r.holes,
      planned: HOLES.length,
    });
    drawKabir(ctx, c, 86, 216, 0.45, s === S_RUN ? 'oops' : 'think', t);
    this._names(ctx, c, t);
    this._readRow(ctx, c, r);
    this._header(ctx, c, t);
    if (s === S_NAILS) this._foot(ctx, c);
  }

  _readRow(ctx, c, r) {
    const v = r.shown || { ions: r.ions, volts: r.volts, turns: r.spin, atp: r.atp, full: r.blockedNow };
    drawReadRow(ctx, c, [
      { label: 'ions in the gap', value: v.ions, col: v.full ? c.warning : c.s1 },
      { label: 'volts across', value: `${v.volts.toFixed(2)} V`, col: c.s3 },
      { label: 'turns a second', value: '?', col: c.labelMuted },
      { label: 'ATP a second', value: '?', col: c.labelMuted },
    ]);
  }

  /** The part tags: the holes Kabir can punch, and the masked heat gauge. */
  _names(ctx, c, t) {
    const r = this._rig;
    const s = this.stage;
    for (let i = r.holes; i < (s === S_SETUP ? 0 : HOLES.length); i++) {
      pill(ctx, c, `${i + 1}`, HOLES[i].x, 262, { bg: c.labelMuted, size: 14 });
    }
    if (s === S_SETUP) {
      pill(ctx, c, 'a hole in the dam', 240, 300, { bg: c.bad, size: 14 });
    }
    const q = this._reveal < 0 ? null : popAt(this.age - this._reveal, 0);
    pill(ctx, c, this._reveal < 0 ? 'heat: ?' : 'heat up', HEAT.x, 330,
      { bg: this._reveal < 0 ? c.labelMuted : c.flame, size: 14, ...(q || {}) });
  }

  _header(ctx, c, t) {
    const r = this._rig;
    const s = this.stage;
    if (s === S_SETUP) {
      pill(ctx, c, 'predict first: ATP and heat?', 340, HEAD_Y,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, HEAD_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (s === S_RUN) {
      const text = r.holes >= HOLES.length ? 'three holes in the dam' : `${r.holes} hole${r.holes === 1 ? '' : 's'} in the dam`;
      pill(ctx, c, text, 340, HEAD_Y, { bg: c.warning, size: 15 });
      pill(ctx, c, 'held for tomorrow', 656, HEAD_Y, { bg: c.labelMuted, size: 14, align: 'right' });
      return;
    }
    pill(ctx, c, 'one of the three: heat, not coins', 340, HEAD_Y, { bg: c.flame, size: 15 });
  }

  _foot(ctx, c) {
    const a = this._reveal < 0 ? 0 : this.age - this._reveal;
    const items = [
      { text: 'tomorrow: three ways', col: c.s7, q: popAt(a, 0.15) },
      { text: 'heat, not coins', col: c.flame, q: popAt(a, 0.3) },
      { text: 'babies: tomorrow', col: c.labelMuted, q: popAt(a, 0.45) },
    ].filter((m) => m.q);
    if (!items.length) return;
    const widths = items.map((m) => m.text.length * 14 * 0.62 + 24);
    let x = 340 - (widths.reduce((u, v) => u + v, 0) + 8 * (items.length - 1)) / 2;
    for (const m of items) {
      x += pill(ctx, c, m.text, x, FOOT_Y, { bg: m.col, size: 14, align: 'left', ...m.q }).w + 8;
    }
  }
}
