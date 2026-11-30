/**
 * CrowdScene (preset: walk, labelled) - blk-l03-05-03-s03 (explain). Random
 * walks and diffusion with the words laid on them: each bounce a new direction,
 * twice the distance four times the steps, the thousand spreading with nobody
 * aiming, hotter and bigger, and the rule.
 *
 * Beats (eight paragraphs, splitSteps() counts 8):
 *   0 Random walk - bounce, new direction, bounce.
 *   1 Distance    - twice as far takes about four times the steps.
 *   2 Ink         - a drop of ink is denser than the water: it sinks, colour and all.
 *   3 Draught     - the air in a room is always moving; a smell crosses in seconds.
 *   4 Steps       - long steps between collisions in air, short ones in water.
 *   5 Diffusion   - more walkers on the crowded side to wander away from it.
 *   6 Speed       - hotter: faster steps; bigger: shorter steps; sugar, ion, smell.
 *   7 Rule        - diffusion is what the walks add up to.
 *
 * Canvas: looping walks and a spreading cloud; labels are chips only.
 */
import { StoryScene } from './StoryScene.js';
import {
  pill, popAt, drawHillBackdrop, drawBox, drawNeighbours, drawParticles, arrow, ParticleBox, STICK,
  Walker, DotCloud, walkSpeed, walkStep,
} from './CrowdKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
  [{ idx: 7, dwellMs: null }],
];
const S_WALK = 0, S_DIST = 1, S_SINK = 2, S_DRAUGHT = 3, S_STEPS = 4, S_DIFF = 5, S_SPEED = 6, S_RULE = 7;
/** The long step an air molecule gets between collisions, against water's short one. */
const AIR_STEP = 190, WATER_STEP = 16;

export class CrowdSceneWalkLabelled extends StoryScene {
  static CONTINUOUS = true;   // a looping demo: walkers and clouds restart
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A tagged particle bounces from neighbour to neighbour, each bounce in a new direction: a random walk. Twice the ' +
    'distance takes about four times the steps. A thousand walkers spread from the crowded side to the empty side ' +
    'with nobody aiming: diffusion. Hotter is faster; bigger particles are slower.';

  constructor(container, config) {
    super(container, config);
    this._items = [];
  }

  enter(stage) {
    const sp = walkSpeed(25), st = walkStep('small');
    const box = (x0, y0, w, h) => ({ x0, y0, x1: x0 + w, y1: y0 + h });
    this._items = [];
    if (stage === S_WALK) this._items.push({ kind: 'walker', box: box(40, 110, 600, 300), obj: new Walker(box(40, 110, 600, 300), { step: st, speed: sp * 0.35, seed: 4 }) });
    if (stage === S_DIST) {
      this._items.push({ kind: 'walker', label: 'one width', box: box(40, 90, 300, 150), obj: new Walker(box(40, 90, 300, 150), { step: st, speed: sp, seed: 6 }) });
      this._items.push({ kind: 'walker', label: 'double width', box: box(40, 290, 600, 150), obj: new Walker(box(40, 290, 600, 150), { step: st, speed: sp, seed: 7 }) });
    }
    // The ink drop: a dense red cloud in a tall box, sinking under gravity with its
    // colour, which is the beat's whole claim - a random walk never sinks anything.
    if (stage === S_SINK) {
      const b = new ParticleBox({ x0: 40, y0: 110, x1: 340, y1: 420, gravity: 34, stick: STICK.low, temp: 25, seed: 8 });
      b.fill(70, 6, 1, { x0: 90, y0: 130, x1: 290, y1: 240 });
      this._items.push({ kind: 'box', box: box(40, 110, 300, 310), obj: b });
    }
    // The draught: scent molecules carried bodily across, on a straight line, because
    // the air in a room is always moving. Not a walk, and the box says so.
    if (stage === S_DRAUGHT) {
      const bb = box(40, 150, 600, 200);
      this._items.push({ kind: 'draught', box: bb, puffs: Array.from({ length: 16 }, (_, i) => ({
        x: bb.x0 + 8 + (i * (bb.x1 - bb.x0 - 16)) / 16,
        y: bb.y0 + 34 + (i % 3) * 62,
      })) });
    }
    // The same walk in two media: the step between collisions is the whole difference.
    if (stage === S_STEPS) {
      // DotCloud spreads at `speed` px/s whatever the step length, so the air box gets
      // both the long step and the higher speed: the jumps look long and the front runs
      // ahead, which is the slide's claim. The loop is short so the two fronts are
      // caught mid-spread rather than both settled.
      const bw = box(40, 130, 290, 250), ba = box(350, 130, 290, 250);
      this._items.push({ kind: 'cloud', label: 'in water: short steps', box: bw, obj: new DotCloud(bw, { n: 260, step: WATER_STEP, speed: sp, fast: 1.4 }) });
      this._items.push({ kind: 'cloud', label: 'in air: long steps', box: ba, obj: new DotCloud(ba, { n: 260, step: AIR_STEP, speed: sp * 6, fast: 1.4 }) });
    }
    if (stage === S_DIFF || stage === S_RULE) this._items.push({ kind: 'cloud', box: box(40, 110, 600, 280), obj: new DotCloud(box(40, 110, 600, 280), { step: st, speed: sp, fast: 2 }) });
    if (stage === S_SPEED) {
      this._items.push({ kind: 'cloud', label: 'hot, small', box: box(40, 100, 290, 250), obj: new DotCloud(box(40, 100, 290, 250), { n: 400, step: walkStep('small'), speed: walkSpeed(100), fast: 1.5 }) });
      this._items.push({ kind: 'cloud', label: 'cold, big', box: box(350, 100, 290, 250), obj: new DotCloud(box(350, 100, 290, 250), { n: 400, step: walkStep('big'), speed: walkSpeed(0), fast: 1.5 }) });
    }
    for (const it of this._items) if (it.obj) it.obj.running = true;
    this._t = 0;
  }

  _loopLen() { return this.stage === S_SPEED ? 30 : this.stage === S_STEPS ? 4 : 16; }

  update(d) {
    this._t += d;
    for (const it of this._items) {
      if (it.kind === 'draught') {
        // Carried, not walking: a constant drift to the right, wrapped at the wall.
        for (const q of it.puffs) {
          q.x += 150 * d;
          q.y += Math.sin((q.x - it.box.x0) / 90) * 6 * d;
          if (q.x > it.box.x1 - 6) q.x = it.box.x0 + 6;
        }
        continue;
      }
      // ParticleBox (the sinking ink) is stepped with step(); the walkers and the
      // clouds with update().
      if (it.kind === 'box') it.obj.step(d);
      else it.obj.update(d);
      if (it.kind === 'walker' && it.obj.done) {
        it.hold = (it.hold ?? 0) + d;
        if (it.hold > 2) { it.last = it.obj.bumps; it.obj.reset(); it.obj.running = true; it.hold = 0; }
      }
      if (it.kind === 'cloud' && this._t > this._loopLen()) { it.obj.reset(); it.obj.running = true; }
    }
    if (this._t > this._loopLen()) this._t = 0;
  }

  draw(ctx, c, t) {
    drawHillBackdrop(ctx, c, t);
    const st = this.stage;
    const say = (txt, bg, at, x = 340, y = 480) => {
      const q = popAt(this.age, at);
      if (q) pill(ctx, c, txt, x, y, { bg, size: 15, ...q });
    };
    for (const it of this._items) {
      drawBox(ctx, c, it.box);
      if (it.kind === 'walker') {
        drawNeighbours(ctx, c, it.box, t, Math.round((it.box.x1 - it.box.x0) * (it.box.y1 - it.box.y0) / 1500), 5);
        const w = it.obj;
        ctx.beginPath();
        w.path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.lineTo(w.x, w.y);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2;
        ctx.stroke();
        if (st === S_WALK) {
          for (const [x, y] of w.path.slice(-12)) {
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fillStyle = c.warning;
            ctx.fill();
          }
        }
        ctx.beginPath();
        ctx.arc(w.x, w.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = c.bad;
        ctx.fill();
        if (it.label) pill(ctx, c, `${it.label}${it.last ? `: crossed in ${it.last} bumps` : ''}`, it.box.x0, it.box.y0 - 20, { bg: c.bad, size: 14, align: 'left' });
      } else if (it.kind === 'box') {
        drawParticles(ctx, c, it.obj);   // by kind, so the ink reads as one colour
      } else if (it.kind === 'draught') {
        for (const q of it.puffs) {
          ctx.beginPath();
          ctx.moveTo(q.x - 16, q.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = c.s6;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(q.x + 3, q.y, 4, 0, Math.PI * 2);
          ctx.fillStyle = c.s6;
          ctx.fill();
        }
        arrow(ctx, it.box.x0 + 40, it.box.y0 + 24, it.box.x1 - 40, it.box.y0 + 24, c.labelMuted, 4);
      } else {
        it.obj.draw(ctx, c, c.s5);
        const done = it.obj.evenAt >= 0;
        // The two-media beat is about a front still moving, so it never claims "even".
        const txt = done && st !== S_STEPS ? `${it.label}: even` : it.label;
        if (it.label) pill(ctx, c, txt, (it.box.x0 + it.box.x1) / 2, it.box.y0 - 20, { bg: done ? c.good : c.s5, size: 14 });
      }
    }
    if (st === S_WALK) {
      pill(ctx, c, 'bump, bounce, new direction', 340, 70, { bg: c.warning, size: 15 });
      say('a random walk', c.bad, 0.8);
    }
    if (st === S_DIST) say('twice as far: about four times the steps', c.accent, 0.6);
    if (st === S_SINK) {
      pill(ctx, c, 'ink: denser than the water it falls into', 340, 70, { bg: c.bad, size: 15 });
      say('it sinks, and takes its colour down with it', c.labelMuted, 0.8, 340, 470);
    }
    if (st === S_DRAUGHT) {
      pill(ctx, c, 'the air in a room is always moving', 340, 70, { bg: c.accent, size: 15 });
      say('carried the length of a verandah, in seconds', c.s6, 0.8, 340, 400);
      say('no amount of random walking does that', c.labelMuted, 1.6, 340, 470);
    }
    if (st === S_STEPS) {
      pill(ctx, c, 'the same walk, in two media', 340, 70, { bg: c.accent, size: 15 });
      say('in air: thrown a long way between collisions', c.s1, 0.5, 340, 430);
      say('in water: nudged a short way', c.s5, 1.1, 340, 462);
      say('still going long after both have settled', c.labelMuted, 1.9, 340, 494);
    }
    if (st === S_DIFF) {
      const [l, r] = this._items[0].obj.halves();
      pill(ctx, c, `crowded: ${Math.max(l, r)}`, 40, 80, { bg: c.s5, size: 14, align: 'left' });
      pill(ctx, c, `emptier: ${Math.min(l, r)}`, 640, 80, { bg: c.labelMuted, size: 14, align: 'right' });
      if (Math.abs(l - r) > 80) arrow(ctx, 260, 250, 420, 250, c.warning, 6);
      say('more walkers here to wander away: nobody aims', c.warning, 0.8, 340, 420);
      say('crowded to empty: diffusion', c.accent, 1.8);
    }
    if (st === S_SPEED) {
      say('hotter: faster steps', c.bad, 0.4, 185, 390);
      say('bigger: shorter steps', c.s1, 1.0, 495, 390);
      // Three short chips, not one sentence: the old single line ran from x=-47 to
      // x=726, half of it off the canvas.
      say('sugar: the slowest', c.labelMuted, 1.8, 340, 432);
      say('an ion: ten times faster', c.s5, 2.4, 340, 466);
      say('a scent in air: thousands faster', c.s6, 3.0, 340, 500);
    }
    if (st === S_RULE) {
      say('every particle takes a random walk', c.bad, 0.3, 340, 70);
      say('diffusion: what the walks add up to', c.accent, 1.0, 340, 440);
    }
  }
}
