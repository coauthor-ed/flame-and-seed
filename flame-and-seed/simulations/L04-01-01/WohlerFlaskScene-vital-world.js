/**
 * WohlerFlaskScene-vital-world - blk-l04-01-01-s06 (what-if). Kabir's world,
 * where a vital force really is needed: heat the mineral salt and you get some
 * other mineral salt, as 1828 predicted, and then the world runs forward to
 * sugar, medicine, vitamins, plastic and dye - none of which any factory can
 * make, because every organic molecule has to be cut out of something that was
 * alive. Our world gets a tick on all five.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir's shelf: sugar, medicine, vitamins, plastic and dye, all
 *             of them missing, and no paracetamol. Predict first: what happens
 *             when Wohler heats the mineral salt here? Every control is hidden.
 *   1 run   - the "vital force is real" dial, then Run it: the salt becomes a
 *             different salt. Run the world on: the five marks go over, one a
 *             second, and the harvest line fills in underneath.
 *   2 nails - back in the real world, the same five get a tick. The dial stays
 *             live and the shelf stays on screen.
 *
 * Canvas: the melt, the crystals and the 1828-today line all move. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, darken, alpha, rr, font } from '../shared/StoryKit.js';
import {
  LAB, LAY, Flask, WorldSweep, LOST, HARVEST, drawBench, drawStand, drawBurner,
  drawRetort, drawThing, drawTick, drawCross, drawKabir,
} from './WohlerKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The shelf on the right: five rows, each a name, our world, their world. */
const SHELF = { x: 372, y: 28, w: 292, h: 262, row0: 74, step: 38 };
/** The 1828-today line under it, and the harvest strip below that. */
const LINE = { x0: 400, x1: 640, y: 336 };
const HIVE = { x: 372, y: 456, right: 656, labelY: 424 };
const ROW = { x: 250, y1: 338, y2: 372, y3: 406 };

export class WohlerFlaskSceneVitalWorld extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only a run moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives this preset no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    "Kabir's world, where a vital force is real. Wohler heats the mineral salt in it and gets a different mineral " +
    'salt, exactly as people expected in 1828: no urea. Then the world runs forward, and sugar, medicine, ' +
    'vitamins, plastic and dye all go over, because no factory can make an organic molecule and every one has ' +
    'to be harvested from something that was alive - cane, oil seeds, herbs. There is no paracetamol. In our world ' +
    "the same five all get a tick: Wohler's flask made urea, and that is why molecules of life can be made in a "
    'flask at all.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Vital force is real: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Vital force is real: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'flask', label: 'Run the flask' },
    { type: 'button', id: 'world', label: 'Run the world on' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';            // this world starts with the vital force switched on
    this._dialled = false;
    this._flask = new Flask('other');
    this._sweep = new WorldSweep();
    this._resultAge = -1;
    this._sweepAge = -1;
    this._cheered = false;
  }

  // -- Beats --------------------------------------------------------------------

  enter(stage) {
    this._flask = new Flask('other');
    this._sweep = new WorldSweep();
    this._resultAge = -1;
    this._sweepAge = -1;
    if (stage === S_NAILS) {
      // Reached directly: the shelf still has to read as swept, so the model
      // is put where the beat talks about it.
      this._flask.phase = 'done';
      this._flask.p = 1;
      this._flask.melt = 0.35;
      this._flask.crystals = 1;
      this._flask.reading = LAB.ROOM;
      this._sweep.t = LOST.length * 0.95;
      this._sweep.ended = true;
      this._sweepAge = 0;
      this._resultAge = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled(id) {
    if (id === 'off' || id === 'on') return false;
    if (this._flask.busy || this._sweep.busy) return true;
    if (id === 'flask') return this._flask.phase !== 'cold';
    if (id === 'world') return this._sweep.started > 0;
    return false;
  }

  getControlValue() { return undefined; }

  onControlChange(id) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
    } else if (id === 'flask') {
      this._flask.heatAndCool();
    } else if (id === 'world') {
      this._sweep.start();
      this._sweepAge = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    const ev = this._flask.step(d);
    if (ev === 'done') {
      this._resultAge = 0;
      this.requestUiUpdate?.();
    }
    if (this._sweep.step(d) === 'done') this.requestUiUpdate?.();
    if (this._resultAge >= 0) this._resultAge += d;
    if (this._sweepAge >= 0) this._sweepAge += d;
  }

  busy() {
    return this._flask.busy || this._sweep.busy
      || (this._resultAge >= 0 && this._resultAge < 1.2)
      || (this._sweepAge >= 0 && this._sweepAge < LOST.length * 0.95 + 0.6)
      || (this.stage === S_NAILS && this.age < 2.4);
  }

  /** A tap on the retort throws the vital force switch, the same way the bar does. */
  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (Math.hypot(p.x - LAY.retort.x, p.y - LAY.retort.y) < LAY.retort.R + 14) {
      this.mode = this.mode === 'on' ? 'off' : 'on';
      this._dialled = true;
      this.requestUiUpdate?.();
    }
  }

  // -- Drawing ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    drawStand(ctx, c);
    this._apparatus(ctx, c, t);
    this._shelf(ctx, c, t);
    this._timeline(ctx, c, t);
    this._chips(ctx, c, t);
    drawKabir(ctx, c, 68, 500, 0.62, this._mood(), t);
  }

  _apparatus(ctx, c, t) {
    const f = this._flask;
    const aura = this.mode === 'on' ? 0.55 + 0.45 * Math.sin(t * 4) : 0;
    drawBurner(ctx, c, f.burner, t);
    drawRetort(ctx, c, { ...f.drawOptions(t), aura });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'mineral salt', LAY.retort.x, 302, { bg: c.labelMuted, size: 14 });
    }
  }

  /** The shelf: five things, and what happened to each of them. */
  _shelf(ctx, c, t) {
    const k = SHELF;
    rr(ctx, k.x, k.y + 5, k.w, k.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
    rr(ctx, k.x, k.y, k.w, k.h, 11);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, this.stage === S_SETUP ? "Kabir's vital world" : 'the five', k.x + 15, k.y + 2, {
      bg: this.stage === S_SETUP ? c.warning : c.accent, size: 14, align: 'left',
    });
    const done = this._sweep.started;
    const ourTicks = this.stage === S_NAILS ? Math.min(LOST.length, Math.floor(this.age / 0.38)) : 0;
    LOST.forEach((item, i) => {
      const y = k.row0 + i * k.step;
      const gone = i < done;
      const nOwn = this._sweepAge - i * 0.95;
      // Dashed from the start: this world has none of the five. The run puts the
      // crosses on them, and the nails beat gives our world the ticks.
      drawThing(ctx, c, item.kind, k.x + 30, y, 0.95, { ghost: 1 });
      ctx.fillStyle = gone ? c.labelMuted : c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.name, k.x + 54, y);
      if (item.note) {
        ctx.fillStyle = gone ? c.labelMuted : c.warning;
        ctx.font = font(c, 700, 14);
        ctx.fillText(item.note, k.x + 54, y + 19);
      }
      // Their world, then ours.
      if (gone) drawCross(ctx, c, k.x + k.w - 60, y, 10, c.bad);
      if (ourTicks > i) {
        const p = popAt(nOwn, 0);
        drawTick(ctx, c, k.x + k.w - 26, y, 10, c.good);
      }
    });
    if (this.stage === S_NAILS) {
      const all = ourTicks >= LOST.length;
      pill(ctx, c, all ? 'all five: made in flasks' : 'in our world:', k.x + k.w / 2, k.y + k.h - 18, {
        bg: all ? c.good : c.labelMuted, size: all ? 15 : 14,
      });
    }
  }

  /** The 1828-today line, and what has to be harvested when nothing is made. */
  _timeline(ctx, c, t) {
    const u = this._sweep.progress;
    ctx.beginPath();
    ctx.moveTo(LINE.x0, LINE.y);
    ctx.lineTo(LINE.x1, LINE.y);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(LINE.x0, LINE.y);
    ctx.lineTo(LINE.x0 + (LINE.x1 - LINE.x0) * u, LINE.y);
    ctx.strokeStyle = this.mode === 'on' ? c.warning : c.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(LINE.x0 + (LINE.x1 - LINE.x0) * u, LINE.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = this.mode === 'on' ? c.warning : c.accent;
    ctx.fill();
    pill(ctx, c, '1828', LINE.x0 - 14, LINE.y - 22, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, 'today', LINE.x1 + 14, LINE.y - 22, { bg: c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, 'vital force: ' + (this.mode === 'on' ? 'ON' : 'OFF'), LINE.x0 + (LINE.x1 - LINE.x0) / 2, LINE.y + 22, {
      bg: this.mode === 'on' ? c.warning : c.accent, size: 14,
    });

    if (this._sweep.started < LOST.length) return;
    // Nothing can be made, so everything has to be cut out of something alive.
    const q = popAt(this._sweepAge, LOST.length * 0.95);
    pill(ctx, c, 'every organic molecule:', (HIVE.x + HIVE.right) / 2, HIVE.labelY, {
      bg: c.labelMuted, size: 14, ...(q || {}),
    });
    let px = HIVE.x;
    for (const h of HARVEST) {
      px += pill(ctx, c, h, px, HIVE.y, { bg: c.s3, size: 14, align: 'left', ...(q || {}) }).w + 6;
    }
  }

  /** The one thing the learner should do next, and the result of the flask. */
  _chips(ctx, c, t) {
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const st = this.stage;
    if (st === S_SETUP) {
      pill(ctx, c, 'the salt will become: ?', ROW.x, ROW.y1, { bg: c.accent, size: 16, scale: pulse });
      pill(ctx, c, 'predict first', ROW.x, ROW.y2, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (this._resultAge < 0) {
      // The dial is already on and pressing it changes nothing in this world,
      // so the one thing to do next is to read it, not to turn it.
      if (!this._dialled) pill(ctx, c, 'read the dial', ROW.x, ROW.y1, { bg: c.accent, size: 15, scale: pulse });
      else if (this._flask.busy) pill(ctx, c, 'heating the mineral salt', ROW.x, ROW.y1, { bg: c.warning, size: 15 });
      else pill(ctx, c, 'run the flask', ROW.x, ROW.y1, { bg: c.accent, size: 15, scale: pulse });
      return;
    }
    const q = popAt(this._resultAge, 0.2);
    const r = pill(ctx, c, 'a different salt', ROW.x, ROW.y1, { bg: c.bad, size: 16, ...(q || {}) });
    drawCross(ctx, c, r.x0 + r.w + 16, ROW.y1, 10, c.bad);
    if (this._sweep.started === 0) {
      pill(ctx, c, 'run the world on', ROW.x, ROW.y2, { bg: c.accent, size: 15, scale: pulse });
    }
    if (st === S_NAILS) {
      const p = popAt(this.age, 2.4);
      pill(ctx, c, 'molecules of life: in flasks', ROW.x, ROW.y3, { bg: c.good, size: 15, ...(p || {}) });
    }
  }

  _mood() {
    if (this.stage === S_SETUP) return 'think';
    return this._sweep.started >= LOST.length ? 'oops' : this._flask.busy ? 'proud' : 'think';
  }
}
