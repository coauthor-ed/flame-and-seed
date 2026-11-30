/**
 * BuildABodyScene-no-xylem - blk-l07-05-02-s05 (what-if). Kabir's plant with
 * the water pipes pulled out, and a dial to put them back. The run is a year of
 * growth read off a height gauge, so the whole argument is one number: with
 * pipes a plant climbs into the trees, without them water moves by diffusion a
 * few millimetres and the plant is a green smear at ground level.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - the plant with the pipes out, Kabir holding them, and a height
 *             to commit to before anything runs. Every control is hidden.
 *   1 run   - the dial: water pipes OUT, or water pipes IN. Either way a year
 *             plays, and the tip walks up the gauge or stops at 3 mm. The
 *             learner's prediction is held for the result.
 *   2 nails - both worlds side by side with their readings, and the takeaway.
 *
 * Canvas: a stem lengthening over a year, and drying back to the soil when the
 * water stops, are the whole point, so they are drawn. Chips only, no sentences.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawCard, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Plant, drawGauge, drawTallPlant, drawGround, drawMoss, fmtHeight, gaugeOf,
  drawDrop, tickMark, crossMark,
} from './BuildABodyKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The three heights the learner can commit to, and how each world ends. */
const PICKS = [
  { h: 0.01, text: '1 cm' },
  { h: 0.3, text: '30 cm' },
  { h: 12, text: '12 m' },
];
const RESULT = {
  off: { h: 0.003, text: 'a green smear', col: 'bad' },
  on: { h: 12, text: 'stands up', col: 'good' },
};
/** Mosses have no true xylem either, but they reach about 2 cm: they get by on
 *  hydroids, a simpler pipe than xylem, so they are never held to the 3 mm. */
const MOSS_H = 0.02;

const PICK_Y = 236;                        // the row of prediction marks
const PICK_X = 220;
const GROUND = { x: 200, y: 360, w: 300, h: 72 };
const PLANT_X = 340;
const GROUND_Y = 376;
const GAUGE_CARD = { x: 16, y: 52, w: 176, h: 396 };
const CARD = { x: 508, y: 52, w: 160, h: 396 };
const HINT_Y = 486;
/** The gauge's scale, ending on the ground line so a height reads where it grows. */
const SCALE = { x: 84, y: 96, w: 84, h: GROUND_Y - 96 };

export class BuildABodySceneNoXylem extends StoryScene {
  static CONTINUOUS = false;   // comes to rest after a run: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives no Lens card for this slide
  static DRAGGABLE = true;
  static ARIA_LABEL =
    'A seedling on a bed of soil with a height gauge beside it, marked from one millimetre to a hundred metres. ' +
    'First commit to a prediction by tapping a height. Then turn the dial. With the water pipes out, water moves ' +
    'by diffusion only and reaches about three millimetres above the soil, so the plant stays a green smear at ' +
    'ground level, shorter than the moss drawn beside it, and the leaf above dries and dies. Mosses have no true ' +
    'xylem either, and most stand a centimetre or two tall. With the pipes in, water climbs the whole stem and ' +
    'the plant reaches about 12 metres in the same year. Pipes are what let a plant be taller than diffusion ' +
    'allows, and xylem is why there are trees.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Water pipes: OUT', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Water pipes: IN', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run a year' },
  ];

  constructor(container, config) {
    super(container, config);
    this._plant = new Plant();
    this.mode = 'off';
    this._dialled = false;
    this._pick = null;
    this._landAge = -1;
    this._seen = { off: false, on: false };
    this._found = -1;
  }

  enter(stage) {
    this._plant.reset(this.mode === 'on');
    if (stage === S_NAILS) {
      // the nails beat holds the world the learner last dialled, at its result
      this._plant.h = RESULT[this.mode].h;
      this._plant.t = 1;
      this._landAge = 0.4;
      if (this._seen.off && this._seen.on) this._found = 0;
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._plant.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._landAge = -1;
      this._play();
    } else if (id === 'run') {
      this._landAge = -1;
      this._play();
    }
    this.requestUiUpdate?.();
  }

  _play() {
    this._seen[this.mode] = true;
    this._plant.reset(this.mode === 'on').go();
  }

  /** The learner locks in a predicted height, on the setup beat only. */
  pointerDown(p) {
    if (this.stage !== S_SETUP) return;
    if (p.y < PICK_Y - 16 || p.y > PICK_Y + 16 || p.x < PICK_X - 10 || p.x > 470) return;
    let x = PICK_X;
    for (const pick of PICKS) {
      const w = pick.text.length * 15 * 0.55 + 24;
      if (p.x >= x - 8 && p.x <= x + w + 8) { this._pick = pick; break; }
      x += w + 8;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._found >= 0) this._found += d;
    if (this._landAge >= 0) this._landAge += d;
    if (this._plant.step(d) === 'land') this._landed();
  }

  /** The celebration is for standing a collapsed plant up, not for a click. */
  _landed() {
    this._landAge = 0;
    if (this.mode === 'on' && this._seen.off && this._found < 0) {
      this._found = 0;
      this.celebrate(PLANT_X, 200, 28);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._plant.busy; }

  // -- drawing ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._bed(ctx, c, t);
    this._gauge(ctx, c);
    this._picks(ctx, c, t);
    this._card(ctx, c, t);
    this._foot(ctx, c, t);
  }

  /** Where the tip sits on the canvas, from its height on the gauge. */
  _topY() {
    const g = this._gaugeBox();
    return g.y + g.h - gaugeOf(this._plant.h) * g.h;
  }

  _gaugeBox() { return SCALE; }

  /** The soil, the plant on it, and the moss beside it for scale. */
  _bed(ctx, c, t) {
    drawCard(ctx, c, GAUGE_CARD.x, GAUGE_CARD.y, GAUGE_CARD.w, GAUGE_CARD.h, 0.96);
    pill(ctx, c, 'how tall', GAUGE_CARD.x + GAUGE_CARD.w / 2, GAUGE_CARD.y + GAUGE_CARD.h - 20, { bg: c.labelMuted, size: 14 });
    drawGround(ctx, c, GROUND.x, GROUND.y, GROUND.w, GROUND.h);
    pill(ctx, c, 'the soil drinks it', PLANT_X, GROUND.y + GROUND.h + 20, { bg: c.labelMuted, size: 14 });
    const topY = this._topY();
    const h = GROUND_Y - topY;
    const pipes = this.mode === 'on' && this._plant.dry < 0.5;
    if (pipes && h > 8) {
      ctx.fillStyle = alpha(c.water, 0.5);
      ctx.fillRect(PLANT_X - 4.5, topY + 8, 9, h - 8);
      for (let i = 0; i < 5; i++) {
        const u = (t * 0.28 + i / 5) % 1;
        drawDrop(ctx, c, PLANT_X, GROUND_Y - u * h, 4, Math.sin(u * Math.PI) * 0.9);
      }
    } else if (!pipes) {
      // diffusion: a faint halo a few millimetres up, and nothing above it
      ctx.beginPath();
      ctx.ellipse(PLANT_X, GROUND_Y - 15, 32, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.water, 0.3);
      ctx.fill();
    }
    drawTallPlant(ctx, c, PLANT_X, GROUND_Y, 20, topY, { pipes, dry: this._plant.dry, t });
    // the moss beside it: taller than the smear the no-pipe plant stops at
    const g = this._gaugeBox();
    drawMoss(ctx, c, PLANT_X + 118, GROUND_Y - 2, 30);
    const mossY = g.y + g.h - gaugeOf(MOSS_H) * g.h;
    const mg = pill(ctx, c, 'mosses', PLANT_X + 118, mossY - 8, { bg: c.s3, size: 14 });
    ctx.save();
    ctx.globalAlpha *= 0.7;
    ctx.strokeStyle = c.s3;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(PLANT_X + 118 + mg.w / 2, mg.y0 + mg.h);
    ctx.lineTo(PLANT_X + 118, GROUND_Y - 28);
    ctx.stroke();
    ctx.restore();
  }

  _gauge(ctx, c) {
    const g = this._gaugeBox();
    const pipes = this.mode === 'on' && this._plant.dry < 0.5;
    // the reading only changes on the frame the year ends, so the number never
    // changes frame by frame in the same place
    const title = this._landAge >= 0 ? fmtHeight(this._plant.h) : 'a year';
    drawGauge(ctx, c, g, {
      u: gaugeOf(this._plant.h), pipes, title, titleDx: 24,
      ghost: pipes ? RESULT.off.h : RESULT.on.h,
    });
  }

  /** The prediction marks: three heights the learner can commit to on setup. */
  _picks(ctx, c, t) {
    if (this.stage !== S_SETUP) return;
    const g = this._gaugeBox();
    pill(ctx, c, 'predict: how tall?', PLANT_X, PICK_Y - 46, { bg: c.warning, size: 15 });
    let x = PICK_X;
    for (const pick of PICKS) {
      const on = this._pick === pick;
      const w = pick.text.length * 15 * 0.55 + 24;
      pill(ctx, c, pick.text, x, PICK_Y, { bg: on ? c.accent : c.labelMuted, size: 15, align: 'left' });
      // a dashed guide from the mark to the gauge, so the heights compare
      const y = g.y + g.h - gaugeOf(pick.h) * g.h;
      ctx.save();
      ctx.globalAlpha *= on ? 0.9 : 0.35;
      ctx.strokeStyle = on ? c.accent : c.stroke;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(x + w / 2, PICK_Y - 14);
      ctx.lineTo(g.x + g.w - 4, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      x += w + 8;
    }
  }

  /** The result card: the reading, the world it came from, and the mark. */
  _card(ctx, c, t) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, 0.97);
    const cx = CARD.x + CARD.w / 2;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'a year from seed', cx, CARD.y + 22, { bg: c.accent, size: 15 });
      pill(ctx, c, 'no water pipes', cx, CARD.y + 62, { bg: c.warning, size: 15 });
      pill(ctx, c, 'diffusion only', cx, CARD.y + 96, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'a few mm', cx, CARD.y + 130, { bg: c.s1, size: 15 });
      pill(ctx, c, 'then turn it', cx, CARD.y + CARD.h - 22, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (this.stage === S_RUN) { this._world(ctx, c, cx, t); return; }
    // the nails beat: both worlds, one above the other, with their readings
    pill(ctx, c, 'a year, both ways', cx, CARD.y + 22, { bg: c.s1, size: 15 });
    ['off', 'on'].forEach((id, i) => {
      const y0 = CARD.y + 42 + i * 132;
      drawCard(ctx, c, CARD.x + 8, y0, CARD.w - 16, 124, 0.9);
      pill(ctx, c, id === 'on' ? 'pipes IN' : 'pipes OUT', CARD.x + 24, y0 + 20,
        { bg: id === 'on' ? c.good : c.warning, size: 14 });
      pill(ctx, c, fmtHeight(RESULT[id].h), CARD.x + CARD.w - 24, y0 + 20,
        { bg: c.label, size: 15, align: 'right' });
      pill(ctx, c, 'in a year', CARD.x + CARD.w - 24, y0 + 46, { bg: c.labelMuted, size: 14, align: 'right' });
      pill(ctx, c, RESULT[id].text, CARD.x + 24, y0 + 72, { bg: c[RESULT[id].col], size: 14, align: 'left' });
      // the learner's prediction, marked against this world
      if (this._pick) {
        const ok = (this._pick.h >= 1) === (id === 'on');
        const pg = pill(ctx, c, `you said ${this._pick.text}`, CARD.x + 24, y0 + 100,
          { bg: c.labelMuted, size: 14, align: 'left' });
        if (ok) tickMark(ctx, pg.x0 - 14, y0 + 100, 7, c.good);
        else crossMark(ctx, pg.x0 - 14, y0 + 100, 6, c.bad);
      }
    });
    pill(ctx, c, '4000 times taller', cx, CARD.y + 330, { bg: c.warning, size: 15 });
    pill(ctx, c, 'trees need xylem', cx, CARD.y + CARD.h - 22, { bg: c.s5, size: 15 });
  }

  /** One world on the run beat: its name, its reading, and how the water got there. */
  _world(ctx, c, cx, t) {
    const pipes = this.mode === 'on';
    pill(ctx, c, pipes ? 'pipes IN' : 'pipes OUT', cx, CARD.y + 22, { bg: pipes ? c.good : c.warning, size: 15 });
    if (this._plant.busy) {
      pill(ctx, c, 'the year runs', cx, CARD.y + 78, { bg: c.accent, size: 15 });
      pill(ctx, c, pipes ? 'water climbing' : 'water soaking', cx, CARD.y + 112, { bg: c.labelMuted, size: 14 });
      return;
    }
    pill(ctx, c, fmtHeight(this._plant.h), cx, CARD.y + 78, { bg: c.label, size: 15 });
    pill(ctx, c, 'in a year', cx, CARD.y + 108, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, pipes ? 'up the pipe' : 'diffusion: 3 mm', cx, CARD.y + 142, { bg: pipes ? c.water : c.s1, size: 14 });
    if (this._landAge >= 0) {
      const q = popAt(this._landAge, 0.12);
      if (q) {
        pill(ctx, c, RESULT[this.mode].text, cx, CARD.y + 184, { bg: c[RESULT[this.mode].col], size: 15, ...q });
        pill(ctx, c, pipes ? 'the leaf lives' : 'the leaf dries', cx, CARD.y + 216, { bg: c.labelMuted, size: 14, ...q });
      }
    }
    pill(ctx, c, pipes ? 'trees need xylem' : 'a moss: 2 cm', cx, CARD.y + CARD.h - 22, { bg: c.s3, size: 14 });
  }

  /** The beat's own call to action. */
  _foot(ctx, c, t) {
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'tap a height', 340, HINT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      drawKabir(ctx, c, 74, HINT_Y + 4, 0.44, 'think', t);
      pill(ctx, c, 'no pipes yet', 168, HINT_Y, { bg: c.warning, size: 14 });
      return;
    }
    if (this.stage === S_RUN) {
      drawKabir(ctx, c, 74, HINT_Y + 4, 0.44, this.mode === 'on' ? 'proud' : 'think', t);
      if (!this._plant.busy) {
        const text = !this._dialled ? 'turn the dial' : 'the other way';
        pill(ctx, c, text, 340, HINT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      if (this._pick) pill(ctx, c, `your pick: ${this._pick.text}`, 664, HINT_Y, { bg: c.s5, size: 15, align: 'right' });
      if (this._found > 0.4) {
        const q = popAt(this._found, 0.4);
        if (q) pill(ctx, c, 'pipes buy height', 340, HINT_Y - 32, { bg: c.good, size: 15, ...q });
      }
      return;
    }
    pill(ctx, c, 'pipes let a plant be tall', 380, HINT_Y, { bg: c.good, size: 15 });
  }
}
