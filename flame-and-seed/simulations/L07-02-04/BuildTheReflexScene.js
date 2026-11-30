/**
 * BuildTheReflexScene - blk-l07-02-04-s02 (observe). Build the circuit Ajji
 * asks for: place the two neurons, watch each gap let a wave through, then
 * touch the diya and read the two times off the stopwatch.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens    - the Lens card: a cartoon arm, cables 1000x, gaps 100000x, and
 *               vesicles from V.3 drawn at the tip. Timings are real.
 *   1 Place   - place the sensory neuron, then the motor neuron. Their two
 *               ends land either side of a gap in the cord and do not touch.
 *   2 Cord    - zoom on the gap in the spinal cord: the tip is loaded with
 *               vesicles; fire a wave and watch the whole release.
 *   3 Muscle  - the same gap at the muscle: fire, and the muscle fires with it.
 *   4 Touch   - touch the diya, read time to pull; add the branch to the brain
 *               and read time to feel.
 *
 * Canvas: waves travelling down cables, vesicles fusing, a muscle bulging and a
 * stopwatch hand are all motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, font, darken, drawClockIcon } from '../shared/StoryKit.js';
import {
  Arc, Synapse, drawArc, drawSynapse, drawBackdrop, drawStopwatch, stepChips,
  ARC_L, SYN_L, colNeuron, colMotor, colMuscle, colWave, PULL_MS, FEEL_MS, SYN_SLOW,
} from './ReflexKit.js';

const S_LENS = 0, S_PLACE = 1, S_CORD = 2, S_MUSCLE = 3, S_TOUCH = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PLACE, dwellMs: null }],
  [{ idx: S_CORD, dwellMs: null }],
  [{ idx: S_MUSCLE, dwellMs: null }],
  [{ idx: S_TOUCH, dwellMs: null }],
];

const CARD = { x: 452, y: 44, w: 212, h: 214 };
const LOG = { x: 452, y: 306, w: 212, h: 128 };
const TIPS = { sensory: { x: 560, y: 150 }, motor: { x: 560, y: 250 } };

export class BuildTheReflexScene extends StoryScene {
  static CONTINUOUS = false;    // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Build the reflex arc. Place a sensory neuron from the fingertip to the spinal cord and a motor neuron from ' +
    'the cord to the arm muscle; their ends do not touch, and there is a gap between them. Zoom on the gap at the ' +
    'cord and fire a wave: calcium enters the tip, the vesicles fuse and spill a neurotransmitter into the gap, it ' +
    'fits a receptor across the gap, and the rise it causes can start a new wave in the next neuron. The same thing ' +
    'happens at the muscle, and the muscle fires. Touch the diya and the hand is off the flame thirty milliseconds ' +
    'after the touch; add the branch to the brain and the pain is reported one hundred and fifty milliseconds after it.';

  static CONTROLS = [
    { type: 'button', id: 'sensory', label: 'Place the sensory neuron' },
    { type: 'button', id: 'motor', label: 'Place the motor neuron' },
    { type: 'button', id: 'fire', label: 'Fire a wave into the tip' },
    { type: 'button', id: 'touch', label: 'Touch the diya' },
    { type: 'button', id: 'branch', label: 'Add the branch to the brain' },
  ];

  constructor(container, config) {
    super(container, config);
    this._arc = new Arc();
    this._syn = new Synapse();
    this._log = [];
    this._doneAge = -1;
    this._muscleAge = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => drawClockIcon(g, c, x, y, 0), text: 'timings are real' },
      { icon: (g, x, y) => { rr(g, x - 18, y - 7, 36, 14, 7); g.fillStyle = colNeuron(c); g.fill(); },
        text: 'cables 1000\u00d7 bigger' },
      { icon: (g, x, y) => {
          rr(g, x - 20, y - 12, 14, 24, 4); g.fillStyle = colNeuron(c); g.fill();
          rr(g, x + 6, y - 12, 14, 24, 4); g.fillStyle = colMotor(c); g.fill();
        }, text: 'gaps 100000\u00d7 bigger', sub: 'vesicles drawn at the tip' },
    ];
  }

  enter(stage) {
    this._log = [];
    this._doneAge = -1;
    this._muscleAge = -1;
    this._arc.reset();
    this._syn.reset('none');
    if (stage >= S_CORD) this._arc.place('sensory').place('motor');
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'sensory' || id === 'motor') return st !== S_PLACE;
    if (id === 'fire') return st !== S_CORD && st !== S_MUSCLE;
    if (id === 'touch') return st !== S_TOUCH;
    if (id === 'branch') return st !== S_TOUCH || this._arc.felt;
    return false;
  }

  isControlDisabled() { return this._arc.busy || this._syn.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'sensory' || id === 'motor') {
      this._arc.place(id);
      this._log.push(`${id === 'sensory' ? 'sensory' : 'motor'} neuron placed`);
    } else if (id === 'fire') {
      this._syn.reset('none').fire();
      this._log = ['wave fired into the tip'];
      this._muscleAge = -1;
    } else if (id === 'touch') {
      this._log = ['finger on the diya'];
      this._arc.fire();
    } else if (id === 'branch') {
      this._arc.addBranch();
      this._log.push('branch added');
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_PLACE) {
      if (!this._arc.sensory && near(p, TIPS.sensory)) this.onControlChange('sensory');
      else if (!this._arc.motor && near(p, TIPS.motor)) this.onControlChange('motor');
      return;
    }
    if (this.stage === S_CORD || this.stage === S_MUSCLE) {
      if (p.x > 100 && p.x < 400 && p.y > 110 && p.y < 400) this.onControlChange('fire');
      return;
    }
    if (this.stage === S_TOUCH && near(p, { x: ARC_L.diya.x, y: ARC_L.diya.y - 8 })) {
      this.onControlChange('touch');
    }
  }

  update(d) {
    if (this.stage === S_CORD || this.stage === S_MUSCLE) {
      this._syn.step(d);
      if (this.stage === S_MUSCLE && this._muscleAge < 0 && this._syn.passed) this._muscleAge = 0;
    }
    if (this.stage === S_TOUCH && this._arc.busy) {
      const ended = this._arc.step(d);
      if (ended === 'gap') this._log.push('the cord gap crossed');
      if (ended === 'pull') this._log.push(`hand off: ${PULL_MS} ms`);
      if (ended === 'feel') this._log.push(`pain reported: ${FEEL_MS} ms`);
      if (this._arc.felt && this._doneAge < 0) {
        this._doneAge = 0;
        this.celebrate(ARC_L.brain.x, ARC_L.brain.y, 26);
        this.requestUiUpdate?.();
      }
    }
    if (this._doneAge >= 0) this._doneAge += d;
    if (this._muscleAge >= 0) this._muscleAge += d;
  }

  busy() {
    if (this.stage === S_CORD || this.stage === S_MUSCLE) {
      if (this._syn.busy) return true;
      return this._muscleAge >= 0 && this._muscleAge < 1.8;
    }
    if (this.stage === S_TOUCH && this._arc.busy) return true;
    if (this._doneAge >= 0 && this._doneAge < 1.6) return true;
    return false;
  }

  draw(ctx, c, t) {
    const st = this.stage;
    if (st === S_CORD || st === S_MUSCLE) { this._drawGap(ctx, c, t); return; }
    // On the Lens beat the card is the whole picture, and the apparatus behind
    // it only puts small dark fills under the card's own text - so the wall
    // alone stands behind it, and the Lens dims that.
    if (st === S_LENS) { drawBackdrop(ctx, c); return; }
    this._drawCircuit(ctx, c, t);
  }

  // -- the circuit view -------------------------------------------------------------

  _drawCircuit(ctx, c, t) {
    const arc = this._arc;
    drawArc(ctx, c, t, arc, { parts: this.stage === S_TOUCH, ghosts: this.stage === S_PLACE });
    if (this.stage === S_PLACE) {
      if (!arc.sensory) {
        const q = popAt(this.age, 0.3);
        if (q) pill(ctx, c, 'place the sensory neuron', TIPS.sensory.x, TIPS.sensory.y,
          { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...q });
      }
      if (!arc.motor) {
        const q = popAt(this.age, 0.7);
        if (q) pill(ctx, c, 'place the motor neuron', TIPS.motor.x, TIPS.motor.y,
          { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...q });
      }
      if (arc.joined) {
        const q = popAt(this.age, 1.1);
        if (q) pill(ctx, c, 'their ends do not touch', 320, 300, { bg: c.warning, size: 15, ...q });
      }
    }
    if (this.stage === S_TOUCH) this._drawReadouts(ctx, c, t);
    else this._drawLog(ctx, c, t);
  }

  _drawReadouts(ctx, c, t) {
    const arc = this._arc;
    drawStopwatch(ctx, c, {
      x: CARD.x, y: CARD.y, w: CARD.w, h: CARD.h,
      pullMs: arc.pullMs, feelMs: arc.feelMs,
      running: arc.running || arc.branchOn, hand: Math.min(1, arc.t / 2.2),
    });
    const y = CARD.y + CARD.h + 22;
    if (arc.pullMs != null && arc.feelMs != null) {
      const q = popAt(arc.feelAge, 0.3);
      if (q) pill(ctx, c, 'the hand moves first', CARD.x + CARD.w / 2, y, { bg: c.good, size: 15, ...q });
      const q2 = popAt(arc.feelAge, 0.8);
      if (q2) pill(ctx, c, 'a reflex arc', CARD.x + CARD.w - 14, y, { bg: c.accent, size: 14, align: 'right', ...q2 });
    } else if (arc.pullMs != null) {
      const q = popAt(arc.pullAge, 0.5);
      if (q) pill(ctx, c, 'now add the branch', CARD.x + CARD.w / 2, y, { bg: c.accent, size: 14, ...q });
    } else if (arc.running) {
      pill(ctx, c, 'the wave is running', CARD.x + CARD.w / 2, y, { bg: colWave(c), size: 14 });
    } else {
      pill(ctx, c, 'touch the diya', CARD.x + CARD.w / 2, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    this._drawLog(ctx, c, t);
  }

  _drawLog(ctx, c, t) {
    const x = LOG.x, y = LOG.y, w = LOG.w, h = LOG.h;
    rr(ctx, x + 3, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    pill(ctx, c, 'the record', x + 14, y + 2, { bg: c.labelMuted, size: 14, align: 'left' });
    const rows = this._log.slice(-4);
    if (!rows.length) {
      ctx.save();
      ctx.font = font(c, 700, 14);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('nothing yet', x + 18, y + 30);
      ctx.restore();
      return;
    }
    rows.forEach((r, i) => {
      ctx.save();
      ctx.font = font(c, 800, 14);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r, x + 18, y + 30 + i * 22);
      ctx.restore();
    });
  }

  // -- the gap view -----------------------------------------------------------------

  _drawGap(ctx, c, t) {
    const syn = this._syn;
    const muscle = this.stage === S_MUSCLE;
    drawBackdrop(ctx, c);
    drawSynapse(ctx, c, t, syn, { muscle, fire: this._muscleFire() });
    pill(ctx, c, muscle ? 'gap at the muscle' : 'gap in the spinal cord', 16, 30, {
      bg: muscle ? colMuscle(c) : colNeuron(c), size: 15, align: 'left',
    });
    pill(ctx, c, `0.5 ms, slowed ${SYN_SLOW}\u00d7`, 664, 30, { bg: c.labelMuted, size: 14, align: 'right' });
    this._drawGapPhase(ctx, c, t, syn);
    if (!syn.started) {
      pill(ctx, c, 'fire a wave into the tip', 340, SYN_L.promptY,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (syn.busy) {
      pill(ctx, c, 'the release is playing', 340, SYN_L.promptY, { bg: colWave(c), size: 14 });
    } else if (syn.stuckAt) {
      pill(ctx, c, 'nothing crossed the gap', 340, SYN_L.promptY, { bg: c.bad, size: 15 });
    } else {
      pill(ctx, c, 'a new wave started', 340, SYN_L.promptY, { bg: c.good, size: 15 });
    }
    if (muscle && this._muscleAge >= 0) {
      const q = popAt(this._muscleAge, 0.2);
      if (q) pill(ctx, c, 'the muscle fired too', 566, 60, { bg: c.good, size: 15, ...q });
    }
  }

  _muscleFire() {
    if (this._muscleAge < 0) return 0;
    return clamp01(this._muscleAge / 0.3) * (1 - clamp01((this._muscleAge - 1.2) / 0.8));
  }

  /** The release steps, chained by measured width, lighting as the gap runs. */
  _drawGapPhase(ctx, c, t, syn) {
    stepChips(ctx, c, [
      { k: 'calcium', text: 'calcium in' },
      { k: 'fuse', text: 'vesicles fuse' },
      { k: 'spill', text: 'a molecule spills' },
      { k: 'cross', text: 'it crosses' },
      { k: 'dock', text: 'it fits a receptor' },
      { k: 'open', text: 'the receptor opens' },
      { k: 'wave', text: 'a new wave starts' },
    ], { on: (it) => syn.seg(it.k) });
  }
}

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function near(p, q) { return Math.hypot(p.x - q.x, p.y - q.y) < 62; }
