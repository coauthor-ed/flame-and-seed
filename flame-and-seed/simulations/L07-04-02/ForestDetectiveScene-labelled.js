/**
 * ForestDetectiveScene-labelled - blk-l07-04-02-s03 (explain). The bench
 * again, one beat per paragraph, with the moving parts named as the text names
 * them: the plume of small volatile molecules, plant B's receptors and relay
 * turning on the bitter genes, and the wasp reading the same plume off its
 * antennae and flying up the concentration gradient to the caterpillar.
 *
 * Beats (splitSteps counts 4):
 *   0 The channel - a chew, a plume of molecules, and the word for it.
 *   1 Inside B    - receptors fit, a relay runs, the genes for bitter
 *                   chemicals switch on, and B arms before anything arrives.
 *   2 The wasp    - the same plume, read from downwind off the antennae; the
 *                   wasp flies up the gradient to the caterpillar.
 *   3 The shape   - the whole loop at once: wound, signal, arm, parasite.
 *
 * Canvas: the plume drifting, the relay bead running, the wasp climbing the
 * gradient. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, mix, darken, sparkle } from '../shared/StoryKit.js';
import {
  GEO, TWO, woundPoint, drawGarden, drawPot, drawMaize, drawCaterpillar, drawWasp,
  drawRoots, drawWind, drawReadout, drawMeter, tag, Bench,
} from './ForestKit.js';

const S_CHANNEL = 0, S_INSIDE = 1, S_WASP = 2, S_LOOP = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_CHANNEL, dwellMs: null }],
  [{ idx: S_INSIDE, dwellMs: null }],
  [{ idx: S_WASP, dwellMs: null }],
  [{ idx: S_LOOP, dwellMs: null }],
];

// Every chip in this scene sits in one of these measured lanes, so nothing ever
// lands on a leaf, on a face or on another chip.
const LANE = { x: 246, head: 100, one: 160, two: 210, low: 420, lowX: 234, left: 92 };
const CARD = { x: 430, y: 70, w: 236, h: 158 };
// the relay, drawn on the open ground between the two pots
const SPINE = { x: 232, y0: 268, y1: 372 };
const RECEPTOR = { x: TWO.B + 7, y: GEO.rimY - 100 };

export class ForestDetectiveSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One maize plant is chewed and releases a plume of small volatile molecules into the air; the drift is the ' +
    'airborne signal. Plant B has receptors that fit these molecules, and they trigger a relay ending in switches ' +
    'that turn on genes for bitter, indigestible chemicals, so B is armed before any caterpillar arrives. A ' +
    'parasitoid wasp reads the same plume from downwind, its receptors on its antennae tuned to the blend a chewed ' +
    'maize leaf gives off, and flies up the concentration gradient to the caterpillar, so maize calls in wasps. The ' +
    'channel is the air.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Chew another leaf' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new Bench({ key: 'none', a: TWO.A, b: TWO.B });
  }

  enter(stage) {
    this._bench = new Bench({ key: 'none', a: TWO.A, b: TWO.B });
    this._bench.wound();
  }

  isControlHidden() { return false; }
  isControlDisabled() { return this._bench.running; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._bench = new Bench({ key: 'none', a: TWO.A, b: TWO.B });
      this._bench.wound();
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._bench.running; }

  update(d) { this._bench.step(d); }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    const b = this._bench;
    const inside = this.stage >= S_INSIDE;
    const waspBeat = this.stage >= S_WASP;
    drawGarden(ctx, c, t);
    drawWind(ctx, c, 170, 400, GEO.windY, t);
    drawPot(ctx, c, TWO.A);
    drawPot(ctx, c, TWO.B);
    drawMaize(ctx, c, TWO.A, t, { wound: true, seed: 0 });
    drawMaize(ctx, c, TWO.B, t, { armed: inside ? b.armed : 0, seed: 2 });
    b.drawPuff(ctx, c, t);
    const w = woundPoint(TWO.A);
    drawCaterpillar(ctx, c, w.x - 2, w.y + 2, t, { chew: b.chew, s: 0.95 });
    if (waspBeat) {
      const p = b.waspAt();
      drawWasp(ctx, c, p.x, p.y, Math.atan2(w.y - 22 - p.y, w.x + 8 - p.x), t,
        { fly: !b.waspArrived, s: 0.95 });
      if (b.eggs > 0) {
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(w.x + 12 - i * 6, w.y + 14, 2.6 * b.eggs, 0, Math.PI * 2);
          ctx.fillStyle = c.label;
          ctx.fill();
        }
      }
    }
    drawRoots(ctx, c, { a: TWO.A, b: TWO.B, threadCut: false });
    if (inside) this._drawRelay(ctx, c, t, b);
    this._drawCard(ctx, c, t, b);
    this._drawLabels(ctx, c, t, b);
  }

  _drawCard(ctx, c, t, b) {
    const rows = {
      [S_CHANNEL]: [
        { label: 'wound', value: 'one leaf' },
        { label: 'plume', value: 'in the air', col: c.s7 },
        { label: 'plant B', value: 'reads it', col: c.good },
      ],
      [S_INSIDE]: [
        { label: 'receptors', value: 'they fit', col: c.s7 },
        { label: 'relay', value: b.armed > 0 ? 'running' : 'waiting', col: c.s2 },
        { label: 'genes', value: b.armed > 0.02 ? 'on' : 'off', col: b.armed > 0.02 ? c.good : c.label },
      ],
      [S_WASP]: [
        { label: 'the wasp', value: b.waspArrived ? 'arrived' : 'in flight', col: c.s1 },
        { label: 'reads it on', value: 'antennae' },
        { label: 'flies to', value: 'the caterpillar' },
      ],
      [S_LOOP]: [
        { label: 'the signal', value: 'in the air', col: c.s7 },
        { label: 'plant B', value: 'armed', col: c.good },
        { label: 'the wasp', value: 'called in', col: c.s1 },
      ],
    }[this.stage];
    drawReadout(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, 'the bench', rows);
    drawMeter(ctx, c, CARD.x + 14, CARD.y + CARD.h - 20, CARD.w - 28,
      this.stage === S_CHANNEL ? 0 : b.armed, c.good);
  }

  /** The relay: a receptor cup, a bead running down, a switch at the bottom. */
  _drawRelay(ctx, c, t, b) {
    const lit = b.armed;
    // the receptor on plant B's stalk: a molecule only counts if it fits
    ctx.beginPath();
    ctx.arc(RECEPTOR.x, RECEPTOR.y, 7, Math.PI * 0.05, Math.PI * 0.95, false);
    ctx.strokeStyle = mix(c.s7, c.bgDeep, 0.15);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (lit > 0) {
      const p = (Math.sin(t * 2.4) + 1) / 2;
      sparkle(ctx, RECEPTOR.x, RECEPTOR.y, 4 + 2 * p, c.s7);
    }
    // the bead running down the open ground between the pots
    const u = Math.max(0, Math.min(1, (b.h - 0.2) / 0.5));
    if (u > 0 && u < 1) {
      const by = SPINE.y0 + (SPINE.y1 - SPINE.y0) * u;
      ctx.beginPath();
      ctx.moveTo(SPINE.x, SPINE.y0 - 10);
      ctx.lineTo(SPINE.x, by - 10);
      ctx.strokeStyle = alpha(c.s2, 0.5);
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      sparkle(ctx, SPINE.x, by, 8, c.s2);
    }
    // the switch that flips the genes
    const on = lit > 0.02;
    ctx.beginPath();
    ctx.arc(SPINE.x, SPINE.y1 + 16, 10, 0, Math.PI * 2);
    ctx.fillStyle = darken(on ? c.good : c.stroke, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(SPINE.x, SPINE.y1 + 12, 10, 0, Math.PI * 2);
    ctx.fillStyle = on ? c.good : c.stroke;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(SPINE.x - 5, SPINE.y1 + 8);
    ctx.lineTo(SPINE.x + 6, SPINE.y1 + 17);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  _drawLabels(ctx, c, t, b) {
    const a = this.age;
    const w = woundPoint(TWO.A);
    const head = {
      [S_CHANNEL]: ['airborne signal', c.s3],
      [S_INSIDE]: ['plant B is listening', c.good],
      [S_WASP]: ['maize calls in wasps', c.s1],
      [S_LOOP]: ['the whole loop', c.s3],
    }[this.stage];
    const hp = popAt(a, 0.1);
    if (hp) pill(ctx, c, head[0], LANE.x, LANE.head, { bg: head[1], size: 16, ...hp });

    if (this.stage === S_CHANNEL) {
      tag(ctx, c, 'a chewed leaf', LANE.x, LANE.one, w.x - 4, w.y - 8, c.mold, a, 0.35);
      tag(ctx, c, 'small, light molecules', LANE.x, LANE.two, 168, GEO.plumeY, c.s7, a, 0.7);
      tag(ctx, c, 'it evaporates', LANE.lowX, LANE.low, 150, 330, c.s7, a, 1.05);
    }
    if (this.stage === S_INSIDE) {
      tag(ctx, c, 'receptors fit', LANE.x, LANE.one, RECEPTOR.x, RECEPTOR.y, c.s7, a, 0.35);
      tag(ctx, c, 'a relay runs', LANE.x, LANE.two, SPINE.x, SPINE.y0 + 30, c.s2, a, 0.7);
      tag(ctx, c, 'switches flip', LANE.lowX, LANE.low, SPINE.x, SPINE.y1 + 12, c.good, a, 1.05);
    }
    if (this.stage === S_WASP) {
      const p = b.waspAt();
      tag(ctx, c, 'reads it off the antennae', LANE.x, LANE.one, p.x, p.y, c.s2, a, 0.35);
      tag(ctx, c, 'up the gradient', LANE.x, LANE.two, Math.min(400, p.x + 40), p.y + 26, c.s1, a, 0.7);
      tag(ctx, c, 'to the caterpillar', LANE.lowX, LANE.low, w.x + 4, w.y + 12, c.s1, a, 1.05);
    }
    if (this.stage === S_LOOP) {
      const r = popAt(a, 0.3);
      if (r) pill(ctx, c, 'wound', 92, LANE.one, { bg: c.mold, size: 14, ...r });
      const q = popAt(a, 0.6);
      if (q) pill(ctx, c, 'signal in the air', LANE.x, LANE.two, { bg: c.s7, size: 14, ...q });
      const s = popAt(a, 0.9);
      if (s) pill(ctx, c, 'B armed', TWO.B, LANE.low, { bg: c.good, size: 14, ...s });
      const u = popAt(a, 1.2);
      if (u) pill(ctx, c, 'wasp called', 228, LANE.low, { bg: c.s1, size: 14, ...u });
    }
  }
}
