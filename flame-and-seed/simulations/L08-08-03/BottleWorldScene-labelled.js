/**
 * BottleWorldScene-labelled - blk-l08-08-03-s03 (explain). The loops, one
 * paragraph at a time: first what a jar without decomposers does to its soil,
 * then the crowd that undoes it, then the three loops that close, and finally
 * what the whole thing adds up to.
 *
 * Beats (the slide's four paragraphs, splitSteps counts 4):
 *   0 Locked up  - the jar in section with a heap of dead leaves and a yellow
 *                  plant; the nitrogen loop with the two legs the crowd would
 *                  have closed broken: "locked in the dead", "usable N: 0", and
 *                  the day the plants yellow.
 *   1 The crowd  - fungi and bacteria at work on the dead, the two broken legs
 *                  whole again: carbon up to the air, nitrogen down to the soil.
 *   2 Three loops - the nitrogen ring labelled leg by leg, the water going up
 *                  and back, and the energy passing through once.
 *   3 The loops close - all three at once, and the two takeaways.
 *
 * Canvas: a soil cross-section, a walking atom, a moving water droplet and
 * labels. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  mix, alpha, darken, rr, pill, popAt, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import {
  Bottle, drawSoilPanel, drawLoopLane, drawLoopNodes, drawLoopArrows,
  drawLoopToken, drawLoopUptake, drawCycleRing, loopLane, loopNodeY, NODES,
} from './BottleWorldKit.js';

const S_LOCKED = 0, S_CROWD = 1, S_LOOPS = 2, S_CLOSE = 3;
const DEMO_S = 10;

const BEAT_STEP_MAP = [
  [{ idx: S_LOCKED, dwellMs: null }],
  [{ idx: S_CROWD, dwellMs: null }],
  [{ idx: S_LOOPS, dwellMs: null }],
  [{ idx: S_CLOSE, dwellMs: null }],
];

const PANEL = { x: 22, y: 80, w: 300, h: 360 };
const CHAIN = { x: 344, y: 80, w: 316, h: 380 };
/** The ring beat: the ring on the left, the small loops and takeaways right. */
const RING = { cx: 246, cy: 262, r: 108, cardW: 112, cardH: 62 };
const SIDE = { x: 452, y: 96, w: 210, h: 344 };

/**
 * The five legs the ring's lane carries, with what each one carries. The sixth,
 * the soil straight back into the plants, is drawn as a chord across the middle
 * of the ring and tagged there.
 */
const LEGS = [
  { from: 'air', to: 'plant', tag: 'N2, fixed' },
  { from: 'plant', to: 'animal', tag: 'protein' },
  { from: 'animal', to: 'dead', tag: 'waste' },
  { from: 'dead', to: 'soil', tag: 'usable N' },
  { from: 'soil', to: 'air', tag: 'some back as gas' },
];

export class BottleWorldSceneLabelled extends StoryScene {
  static CONTINUOUS = false;     // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'The loops of a sealed bottle, one at a time. Without decomposers the dead pile up, the soil has no usable ' +
    'nitrogen left and the plants yellow in the second month. Adding fungi and bacteria takes the dead apart and ' +
    'sends carbon up to the air and nitrogen down to the soil. Nitrogen then goes round air, plants, animals, the ' +
    'dead and soil for ever, with the roots taking it back out of the soil; water goes up from the leaves and comes ' +
    'back as drops on the glass; and the energy passes through once and out as heat.';

  static CONTROLS = [
    { type: 'button', id: 'round', label: 'Send an atom round' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._locked = new Bottle(11);
    this._locked.configure({ decomp: 'none' });
    this._crowd = new Bottle(11);
    this._crowd.configure({ decomp: 'many' });
    this._demoAge = 0;
    this._doneAge = -1;
    this._runAll();
  }

  /** Both worlds, run to their hundred days: they are the two jars, side by side. */
  _runAll() {
    this._runLocked();
    this._runCrowd();
  }

  /** The no-decomposer world, run to its hundred days, for the numbers it gives. */
  _runLocked() {
    this._locked.reset();
    this._locked.running = true;
    this._locked.advance(100);
    this._locked.running = false;
  }

  /** The same jar with a full crowd of decomposers, run the same hundred days. */
  _runCrowd() {
    this._crowd.reset();
    this._crowd.running = true;
    this._crowd.advance(100);
    this._crowd.running = false;
  }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    this._demoAge = 0;
    this._doneAge = -1;
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'round') return this.stage < S_LOOPS;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'round') this._demoAge = 0;
    else if (id === 'again') { this._runAll(); this._demoAge = 0; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage < S_LOOPS) return;
    this._demoAge = 0;
    this.requestUiUpdate?.();
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._demoAge >= 0) this._demoAge += d;
    if (this._doneAge >= 0) this._doneAge += d;
  }

  busy() {
    return (this._demoAge >= 0 && this._demoAge < DEMO_S) || (this._doneAge >= 0 && this._doneAge < 2.4);
  }

  // -- Draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LOOPS || this.stage === S_CLOSE) this._drawRingBeat(ctx, c, t);
    else {
      drawShelf(ctx, c, 22, 322, PANEL.y + PANEL.h - 2);
      this._drawSplit(ctx, c, t);
    }
  }

  /** Beats 0 and 1: the jar in section, and the loop with two legs missing. */
  _drawSplit(ctx, c, t) {
    const locked = this.stage === S_LOCKED;
    const world = locked ? this._locked : this._crowd;
    drawSoilPanel(ctx, c, PANEL, world, t, { title: locked ? 'no decomposers' : 'a full crowd' });
    // the panel's own reading sits on the title row: the row below it is full
    // of chips already, and two on one line clip each other
    if (locked) {
      pill(ctx, c, `yellow at ${this._locked.yellowDay}`, PANEL.x + PANEL.w - 12, PANEL.y + 16, { bg: c.s6, size: 13, align: 'right' });
      pill(ctx, c, 'locked in the dead', PANEL.x + 16, PANEL.y + PANEL.h - 56, { bg: c.s5, size: 14, align: 'left' });
      pill(ctx, c, `usable N: ${this._locked.verdict().n} mg/kg`, PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h - 20, { bg: c.warning, size: 14 });
    } else {
      pill(ctx, c, 'N to the soil', PANEL.x + PANEL.w - 12, PANEL.y + 16, { bg: c.s2, size: 13, align: 'right' });
      pill(ctx, c, 'CO2 to the air', PANEL.x + 16, PANEL.y + PANEL.h - 56, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, `usable N: ${this._crowd.verdict().n} mg/kg`, PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h - 20, { bg: c.good, size: 14 });
    }
    // the loop, with the two return legs missing while the crowd is missing
    rr(ctx, CHAIN.x, CHAIN.y + 4, CHAIN.w, CHAIN.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, CHAIN.x, CHAIN.y, CHAIN.w, CHAIN.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'the nitrogen loop', CHAIN.x + 12, CHAIN.y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
    const box = { x: CHAIN.x, y: CHAIN.y + 24, w: CHAIN.w, h: CHAIN.h - 34 };
    drawLoopLane(ctx, c, box, c.s3, { width: 3, dash: locked ? [7, 11] : [9, 8] });
    drawLoopNodes(ctx, c, box, {});
    const u = ((this._demoAge % DEMO_S) / DEMO_S) * 2 % 1;
    if (!locked) {
      drawLoopArrows(ctx, c, box, c.s3, 6, 0);
      drawLoopToken(ctx, c, box, u, c.s3, null);
    }
    // the sixth leg, soil to plants, which the closed lane cannot carry
    const up = drawLoopUptake(ctx, c, box);
    if (locked) {
      // the two legs the crowd would have closed: the dead to the soil, and the
      // soil back into the plants
      const lane = loopLane(box);
      const yDead = (loopNodeY(lane, 3) + loopNodeY(lane, 4)) / 2;
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (const [x, y] of [[lane.L, yDead], [up.x, up.mid]]) {
        ctx.beginPath();
        ctx.moveTo(x - 8, y - 8);
        ctx.lineTo(x + 8, y + 8);
        ctx.moveTo(x + 8, y - 8);
        ctx.lineTo(x - 8, y + 8);
        ctx.stroke();
      }
      pill(ctx, c, 'nothing gives it back', CHAIN.x + CHAIN.w / 2, CHAIN.y + CHAIN.h - 16, { bg: c.bad, size: 14 });
    } else {
      pill(ctx, c, 'a decomposer', CHAIN.x + CHAIN.w - 12, CHAIN.y + 16, { bg: c.good, size: 13, align: 'right' });
      pill(ctx, c, 'feeds on the dead, gives back', CHAIN.x + CHAIN.w / 2, CHAIN.y + CHAIN.h - 16, { bg: c.good, size: 13 });
    }
  }

  /** Beats 2 and 3: the whole ring, the water loop, and the energy through it. */
  _drawRingBeat(ctx, c, t) {
    const close = this.stage === S_CLOSE;
    const u = ((this._demoAge % DEMO_S) / DEMO_S) * 2 % 1;
    const a0 = -Math.PI / 2 - 0.02, a1 = Math.PI * 1.5 + 0.02;
    const lanes = [
      { col: 's3', d: 26, a0, a1 },
      { col: 's2', d: 44, a0, a1, on: close },
      { col: 's7', d: 62, a0, a1, on: close },
    ];
    drawCycleRing(ctx, c, {
      cx: RING.cx, cy: RING.cy, r: RING.r, cardW: RING.cardW, cardH: RING.cardH,
      lanes, on: close ? null : new Set(NODES.map((n) => n.key)),
      u, tokenCol: 's3', tokenOrbit: true,
      uptake: 'root uptake', t,
    });
    // the legend for the three lanes, inner to outer
    let lx = 54;
    for (const [name, col, on] of [['nitrogen', c.s3, true], ['carbon', c.s2, close], ['water', c.water, close]]) {
      lx += pill(ctx, c, name, lx, 466, { bg: col, size: 14, align: 'left', alpha: on ? 1 : 0.35 }).w + 10;
    }
    if (!close) lx += pill(ctx, c, 'goes round for ever', lx, 466, { bg: c.labelMuted, size: 14, align: 'left' }).w + 10;
    // what each leg of the nitrogen ring carries
    if (!close) {
      LEGS.forEach((leg, i) => {
        const a = -Math.PI / 2 + ((i + 0.5) / NODES.length) * Math.PI * 2 + 0.18;
        const x = RING.cx + Math.cos(a) * (RING.r + 70);
        const y = RING.cy + Math.sin(a) * (RING.r + 70);
        pill(ctx, c, leg.tag, x, y, { bg: c.s3, size: 13 });
      });
    }
    // the water loop and the energy, on the right
    this._drawSide(ctx, c, t, close);
    if (close) {
      const p = popAt(this.age, 0.5);
      if (p) {
        pill(ctx, c, 'energy flows through', 232, 42, { bg: c.s8, size: 16, ...p });
        pill(ctx, c, 'atoms cycle', 452, 42, { bg: c.s3, size: 16, ...p });
      }
      if (this._doneAge < 0) {
        this._doneAge = 0;
        this.celebrate(RING.cx, RING.cy);
      }
    }
  }

  _drawSide(ctx, c, t, close) {
    // water: up from the pool, down the glass, back to the pool
    const bx = SIDE.x, by = SIDE.y, bw = SIDE.w;
    rr(ctx, bx, by + 4, bw, 176, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, bx, by, bw, 176, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'the water loop', bx + 12, by + 16, { bg: c.water, size: 14, align: 'left' });
    const wx = bx + bw / 2, top = by + 40;
    const steps = [['up from leaves', 0], ['condenses on glass', 1], ['drips back', 2]];
    steps.forEach(([label, i]) => {
      pill(ctx, c, label, wx, top + i * 44, { bg: mix(c.bgSurface, c.water, 0.25), ink: c.label, size: 14 });
    });
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.35 + i / 3) % 1);
      const y = top - 16 + u * 140;
      ctx.beginPath();
      ctx.arc(bx + 24, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.water, 0.9);
      ctx.fill();
    }
    // energy: in through the leaves, out as heat
    const ey = by + 200;
    rr(ctx, bx, ey + 4, bw, 144, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, bx, ey, bw, 144, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'energy', bx + 12, ey + 16, { bg: c.s8, size: 14, align: 'left' });
    pill(ctx, c, 'light in', wx, ey + 48, { bg: c.warning, size: 14 });
    pill(ctx, c, 'heat out', wx, ey + 112, { bg: c.s6, size: 14 });
    ctx.strokeStyle = c.s8;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const w = 8 - i * 1.6;
      ctx.globalAlpha = 1 - i * 0.22;
      ctx.beginPath();
      ctx.moveTo(wx - w - 8, ey + 60 + i * 13);
      ctx.lineTo(wx + w + 8, ey + 60 + i * 13);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    pill(ctx, c, 'through once', wx, ey + 82, { bg: c.labelMuted, size: 13 });
  }
}
