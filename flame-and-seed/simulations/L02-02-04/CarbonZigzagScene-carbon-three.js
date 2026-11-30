/**
 * CarbonZigzagScene-carbon-three - blk-l02-02-04-s05 (what-if). Kabir's carbon
 * makes three bonds instead of four. The sim builds a lump of atta either way:
 * with four bonds the lump closes round a ball and has an inside; with three the
 * fourth sticks and one spoke go, and every ball drops into a single plane, a
 * flat sheet with nothing inside it.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the four-bond lump, Kabir's rule, and "predict: what can three-bond
 *             carbon build?". Controls hidden, so the prediction comes first.
 *   1 run   - the dial. OFF: the cage holds and the middle ball is enclosed. ON:
 *             the cage cannot close, the lump flattens into one plane seen
 *             edge-on, the middle ball loses its ring, and the sim says so.
 *   2 nails - the sheet stays; four directions, an inside and an outside, no
 *             folded machines and no seed. The dial stays live.
 *
 * Canvas: a lump that collapses into a plane, and Kabir watching; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader } from '../shared/StoryKit.js';
import { FlatWorld, viewLump, drawLump, drawSheet, drawBench, drawCross, drawSlot } from './ZigzagKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const TABLE_Y = 452;
const BOX = { cx: 430, cy: 246, hw: 232, hh: 158 };
const KABIR_X = 104;
// One pose for both worlds: what changes is the lump, not the camera.
const CAGE_YAW = 0.72, CAGE_PITCH = 0.42;

export class CarbonZigzagSceneCarbonThree extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s carbon makes three bonds instead of four. Off, the lump of atta closes into a cage with a ball ' +
    'completely inside it: four directions in three dimensions give a shape with an inside and an outside. On, all ' +
    'three bonds lie in one plane. Three bonds can still branch, but every chain and every ring they make is flat, ' +
    'so nothing folds out of the plane and nothing has an inside. Seen edge-on the sheet is a line. No folded ' +
    'machines, no seed.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Carbon makes three bonds: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Carbon makes three bonds: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._world = new FlatWorld();
    this._yaw = CAGE_YAW;
    this._pitch = CAGE_PITCH;
    this._tyaw = this._yaw;
    this._tpitch = this._pitch;
    this._moving = false;
    this._sheetAt = -1;
  }

  enter(stage) {
    this.mode = stage === S_NAILS ? 'on' : 'off';
    this._dialled = stage === S_NAILS;
    this._world.reset();
    this._world.flat = this.mode === 'on';
    this._world.u = this.mode === 'on' ? 1 : 0;
    this._yaw = this._tyaw = CAGE_YAW;
    this._pitch = this._tpitch = CAGE_PITCH;
    this._sheetAt = -1;
  }

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._world.u > 0 && this._world.u < 1; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      const flat = id === 'on';
      if (flat === this._world.flat) return;
      this.mode = id;
      this._dialled = true;
      this._world.set(flat, this.age);
      this._sheetAt = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    // this.age, not this.clock: a run launched on one beat must settle the same
    // way whether the learner walked here or the lesson resumed onto this beat.
    this._world.step(d);
    const flat = this._world.flat;
    if (this.stage !== S_SETUP) {
      this._tyaw = CAGE_YAW;
      this._tpitch = CAGE_PITCH;
    }
    const k = Math.min(1, d * 2.4);
    let dy = this._tyaw - this._yaw;
    while (dy > Math.PI) dy -= 2 * Math.PI;
    while (dy < -Math.PI) dy += 2 * Math.PI;
    this._yaw += dy * k;
    this._pitch += (this._tpitch - this._pitch) * k;
    if (Math.abs(dy) < 0.01) { this._yaw = this._tyaw; dy = 0; }
    if (Math.abs(this._tpitch - this._pitch) < 0.01) this._pitch = this._tpitch;
    const settled = flat && this._world.u >= 1 && !this._world.settledShown;
    if (settled && this._sheetAt < 0) {
      this._sheetAt = this.age;
      this._world.settledShown = true;
      if (this.stage === S_RUN) this.celebrate(BOX.cx, BOX.cy + 40, 26);
    }
    if (!flat) this._world.settledShown = false;
    this._moving = this.stage !== S_SETUP
      && (Math.abs(dy) > 0.001 || Math.abs(this._tpitch - this._pitch) > 0.001
        || (flat && this._world.u < 1) || (!flat && this._world.u > 0));
  }

  busy() { return this._moving; }

  draw(ctx, c, t) {
    drawBench(ctx, c, TABLE_Y);
    const w = this._world;
    const v = viewLump(w, { yaw: this._yaw, pitch: this._pitch, box: BOX });
    const flat = w.flat;
    drawSheet(ctx, c, v, w.u);
    drawLump(ctx, c, v, {});
    // The inside, and what happens to it.
    const mid = v.nodes[0];
    if (mid) {
      const inside = w.enclosed();
      drawSlot(ctx, c, mid.x, mid.y, v.r * 1.7, inside ? c.good : c.bad);
      if (!inside) drawCross(ctx, c, mid.x, mid.y, 15);
    }
    this._drawKabir(ctx, c, t, flat);
    this._drawChips(ctx, c, t, v);
  }

  _drawKabir(ctx, c, t, flat) {
    const stage = this.stage;
    const mood = stage === S_SETUP ? 'think' : flat ? 'oops' : 'proud';
    drawKabir(ctx, c, KABIR_X, TABLE_Y + 3, 1.15, mood, t);
    const col = flat ? c.bad : c.accent;
    const q = popAt(this.age, stage === S_SETUP ? 0.3 : 0.1);
    if (!q) return;
    pill(ctx, c, flat ? 'Kabir: three bonds' : 'Kabir: four bonds', 122, 300, { bg: col, size: 15, ...q });
  }

  _drawChips(ctx, c, t, v) {
    const st = this.stage;
    const w = this._world;
    const flat = w.flat;
    const settling = flat ? w.u < 1 : w.u > 0;
    if (st === S_SETUP) {
      pill(ctx, c, 'a lump of atta: one ball, four around it', BOX.cx, 66, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, 'the middle ball is closed in', BOX.cx, 402, { bg: c.good, size: 15 });
      const q = popAt(this.age, 0.9);
      if (q) pill(ctx, c, 'predict: what can three-bond carbon build?', BOX.cx, 496, { bg: c.warning, size: 15, ...q });
      return;
    }
    if (st === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', BOX.cx, 496, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      if (settling) {
        pill(ctx, c, flat ? 'the lump is going flat...' : 'the cage is closing...', BOX.cx, 496, { bg: c.labelMuted, size: 15 });
        return;
      }
      if (!flat) {
        pill(ctx, c, 'four bonds: the cage holds', BOX.cx, 496, { bg: c.good, size: 15 });
        return;
      }
      pill(ctx, c, 'every ball in one plane', BOX.cx, 66, { bg: c.warning, size: 15 });
      const mid = v.nodes[0];
      if (mid) {
        const age = this._sheetAt >= 0 ? this.age - this._sheetAt : 0;
        const q = popAt(age, 0);
        if (q) {
          // The chip stands clear of the sheet and points at the empty ring.
          const lx = BOX.cx + 158, ly = BOX.cy;
          leader(ctx, lx - 70, ly, mid.x + v.r * 1.7, mid.y, c.bad, q.alpha);
          pill(ctx, c, 'nothing inside', lx, ly, { bg: c.bad, size: 15, ...q });
        }
      }
      const q2 = popAt(this.age, 0.4), q3 = popAt(this.age, 0.9);
      let x = 30;
      if (q2) x += pill(ctx, c, 'one plane: a sheet', x, 496, { bg: c.bad, size: 15, align: 'left', ...q2 }).w + 12;
      if (q3) pill(ctx, c, 'nothing leaves the plane', x, 496, { bg: c.bad, size: 15, align: 'left', ...q3 });
      return;
    }
    // S_NAILS
    pill(ctx, c, 'four directions in three dimensions', BOX.cx, 66, { bg: c.good, size: 15 });
    const q = popAt(this.age, 0.3), q2 = popAt(this.age, 0.8), q3 = popAt(this.age, 1.3);
    if (q) pill(ctx, c, 'an inside and an outside', 180, 496, { bg: c.good, size: 15, ...q });
    if (q2) pill(ctx, c, 'no folded machines', 420, 496, { bg: c.warning, size: 15, ...q2 });
    if (q3) pill(ctx, c, 'no seed', 590, 496, { bg: c.bad, size: 15, ...q3 });
  }
}
