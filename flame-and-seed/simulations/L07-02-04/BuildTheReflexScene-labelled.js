/**
 * BuildTheReflexScene-labelled - blk-l07-02-04-s03 (explain). The whole slide in
 * five beats: the gap and its width, the eight steps of a release, the circuit
 * with its two synapses and the thirty-millisecond loop, the parts named, and
 * every place a drug or a toxin can land on it.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 The gap  - one fiftieth of a micrometre; the wave reaches it and stops.
 *   1 Release  - calcium in, the vesicles fuse, a molecule spills, crosses,
 *                fits a receptor, the receptor opens, a new wave starts. A
 *                neurotransmitter is the name for that molecule.
 *   2 Circuit  - fingertip to cord to muscle, one synapse each, every part
 *                named; the run gives 30 ms to pull and 150 ms to feel.
 *   3 Labelled - the gap again with every part of it named by a leader, and
 *                the whole loop named as a reflex arc.
 *   4 Targets  - a select picks which step a drug blocks; the gap is shown
 *                failing at exactly that step.
 *
 * Canvas: the release steps, the wave and the muscle are motion; the moves are
 * the explain beat's own. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader } from '../shared/StoryKit.js';
import {
  Arc, Synapse, drawArc, drawSynapse, drawBackdrop, drawStopwatch, stepChips, BLOCKS,
  SYN_ORDER, SYN_L, ARC_L, colNeuron, colMotor, colGap, colCa, colWave, SYN_SLOW,
} from './ReflexKit.js';

const S_GAP = 0, S_RELEASE = 1, S_CIRCUIT = 2, S_NAMED = 3, S_TARGETS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_GAP, dwellMs: null }],
  [{ idx: S_RELEASE, dwellMs: null }],
  [{ idx: S_CIRCUIT, dwellMs: null }],
  [{ idx: S_NAMED, dwellMs: null }],
  [{ idx: S_TARGETS, dwellMs: null }],
];

const CARD = { x: 452, y: 44, w: 212, h: 214 };
const STEPS = [
  { k: 'arrive', text: 'the wave arrives' },
  { k: 'calcium', text: 'calcium in' },
  { k: 'fuse', text: 'vesicles fuse: exocytosis' },
  { k: 'spill', text: 'a molecule spills out' },
  { k: 'cross', text: 'it crosses the gap' },
  { k: 'dock', text: 'it fits a receptor' },
  { k: 'open', text: 'the receptor opens' },
  { k: 'wave', text: 'enough of it: a new wave' },
];
const NAMED = [
  { text: 'calcium channel', at: { x: 20, y: 122, align: 'left' }, to: [162, 148], col: 'ca' },
  { text: 'axon', at: { x: 20, y: 172, align: 'left' }, to: [98, 196], col: 'neuron' },
  { text: 'vesicle', at: { x: 20, y: 452, align: 'left' }, to: [150, 300], col: 'gap' },
  { text: 'neurotransmitter', at: { x: 140, y: 452, align: 'left' }, to: [350, 262], col: 'gap' },
  { text: 'gap', at: { x: 520, y: 452, align: 'right' }, to: [364, 396], col: 'gap' },
  // the leader lands on a drawn receptor: SYN_L.post.x - 24, SYN_L.rec[2]
  { text: 'receptor', at: { x: 660, y: 500, align: 'right' }, to: [386, 288], col: 'motor' },
];

export class BuildTheReflexSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The gap between two neurons is a fiftieth of a micrometre wide, and a wave cannot cross it. What crosses is a ' +
    'molecule. The arriving wave opens calcium channels in the sending end; calcium makes the vesicles fuse with ' +
    'the wall and spill a neurotransmitter into the gap; the molecule diffuses across and fits a receptor on the ' +
    'next neuron, which is itself a channel; the fit opens it, ions flow, the voltage rises, and when it is high ' +
    'enough a new wave starts. A molecule spat across a gap to start the next wave is a neurotransmitter. The ' +
    'circuit is fingertip to spinal cord to muscle, one synapse at each junction, and it takes about thirty ' +
    'milliseconds; the branch up to the brain is slower, so the hand moves before the hurt arrives. That short loop ' +
    'is a reflex arc. Many pain, sleep, mood and seizure medicines work at synapses like this one, and so does ' +
    'botulinum toxin. Pick which step a drug blocks - the vesicles, the crossing or the receptor - and the gap ' +
    'fails at exactly that step.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Fire the wave again' },
    { type: 'select', id: 'block', label: 'A drug blocks:', options: BLOCKS },
  ];

  constructor(container, config) {
    super(container, config);
    this._syn = new Synapse();
    this._arc = new Arc().place('sensory').place('motor');
    this._phase = -1;
    this._foundAge = -1;
    this._blockedAge = -1;
  }

  enter(stage) {
    this._phase = -1;
    this._foundAge = -1;
    this._blockedAge = -1;
    this._dialled = false;
    this._arc.reset();
    this._arc.place('sensory').place('motor');
    if (stage === S_CIRCUIT) this._arc.fire().addBranch();
    this._syn.reset(this._blockValue()).fire();
    if (stage === S_GAP) this._syn.block = 'nocross';
    this.requestUiUpdate?.();
  }

  _blockValue() {
    for (const b of BLOCKS) if (b.value === this._block) return b.value;
    return 'none';
  }

  isControlHidden() { return this.stage === S_GAP; }
  // The block select stays live throughout: choosing a step restarts the release,
  // so the learner is never locked out of the one control the beat is about.
  isControlDisabled(id) { return id !== 'block' && (this._syn.busy || this._arc.busy); }
  getControlValue(id) { return id === 'block' ? this._blockValue() : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._syn.reset(this._blockValue()).fire();
      this._arc.reset();
      this._arc.place('sensory').place('motor');
      if (this.stage === S_CIRCUIT) this._arc.fire().addBranch();
    } else if (id === 'block') {
      this._block = value;
      this._dialled = true;
      this._blockedAge = -1;
      this._syn.reset(value).fire();
      this.requestUiUpdate?.();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this.stage === S_CIRCUIT) {
      const ended = this._arc.step(d);
      if (ended === 'gap' && this._foundAge < 0) {
        this._foundAge = 0;
        this.celebrate(ARC_L.syn.x, ARC_L.syn.y, 24);
      }
      if (this._arc.felt && this._foundAge < 0) this._foundAge = 0;
    } else {
      const k = this._syn.step(d);
      if (k) this._phase = SYN_ORDER.indexOf(k);
      if (this.stage === S_TARGETS && this._syn.done && this._blockedAge < 0 && this._blockValue() !== 'none') {
        this._blockedAge = 0;
        this.celebrate(376, SYN_L.cy, 22);
      }
      if (this.stage === S_RELEASE && this._syn.done && this._phase === SYN_ORDER.length - 1 && this._foundAge < 0) {
        this._foundAge = 0;
        this.celebrate(376, SYN_L.cy, 26);
      }
    }
    if (this._foundAge >= 0) this._foundAge += d;
    if (this._blockedAge >= 0) this._blockedAge += d;
  }

  busy() {
    if (this.stage === S_CIRCUIT) {
      if (this._arc.busy) return true;
      return this._foundAge >= 0 && this._foundAge < 1.6;
    }
    if (this._syn.busy) return true;
    if (this._foundAge >= 0 && this._foundAge < 1.6) return true;
    if (this._blockedAge >= 0 && this._blockedAge < 1.6) return true;
    if (this.stage === S_NAMED && this.age < 2.6) return true;
    return false;
  }

  draw(ctx, c, t) {
    if (this.stage === S_CIRCUIT) this._drawCircuit(ctx, c, t);
    else this._drawGap(ctx, c, t);
  }


  // -- the gap view -----------------------------------------------------------------

  _drawGap(ctx, c, t) {
    const syn = this._syn;
    drawBackdrop(ctx, c);
    drawSynapse(ctx, c, t, syn, { muscle: false });
    const title = {
      [S_GAP]: 'a synapse', [S_RELEASE]: 'a neurotransmitter',
      [S_NAMED]: 'every part, named', [S_TARGETS]: 'a drug hits here',
    }[this.stage];
    pill(ctx, c, title, 16, 28, { bg: colGap(c), size: 15, align: 'left' });
    pill(ctx, c, `gap 1/50 \u00b5m \u00b7 0.5 ms, slowed ${SYN_SLOW}\u00d7`, 664, 28, { bg: c.labelMuted, size: 14, align: 'right' });

    if (this.stage === S_GAP) this._drawStop(ctx, c, t, syn);
    if (this.stage === S_RELEASE) this._drawSteps(ctx, c, t, syn);
    if (this.stage === S_NAMED) this._drawNames(ctx, c, t);
    if (this.stage === S_TARGETS) this._drawTargets(ctx, c, t, syn);
    if (this.stage === S_GAP || this.stage === S_TARGETS) this._drawState(ctx, c, t, syn);
  }

  /** Beat 0: the wave arrives, and the gap stops it. Nothing else happens. */
  _drawStop(ctx, c, t, syn) {
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, 'an ion flip does nothing across', 420, SYN_L.stepsY, { bg: c.warning, size: 15, ...q });
    if (syn.stuckAt === 'arrive') {
      const q2 = popAt(this.age, 1.0);
      if (q2) pill(ctx, c, 'the wave stops here', 140, SYN_L.stepsY, { bg: c.bad, size: 15, ...q2 });
    }
  }

  /** Beat 1: the eight steps, one chip each, lighting as the release runs. */
  _drawSteps(ctx, c, t, syn) {
    stepChips(ctx, c, STEPS, { on: (it) => syn.seg(it.k) });
    if (syn.passed) {
      const q = popAt(this._foundAge, 0.2);
      if (q) pill(ctx, c, 'that molecule is a neurotransmitter', 382, 62, { bg: colGap(c), size: 15, ...q });
    }
  }

  /** Beat 4: the step a drug blocks, and the sentence that names it. */
  _drawTargets(ctx, c, t, syn) {
    const b = this._blockValue();
    const rows = [
      { v: 'release', text: 'no molecule leaves the tip', at: SYN_L.wall - 30 },
      { v: 'gap', text: 'the molecule cannot cross', at: (SYN_L.wall + SYN_L.post.x) / 2 },
      { v: 'receptor', text: 'the receptor will not open', at: SYN_L.post.x + 66 },
    ];
    for (const r of rows) {
      const on = b === r.v;
      if (!on && !syn.stuckAt) continue;
      const q = on ? popAt(this._blockedAge, 0.15) : popAt(this.age, 0.4);
      if (!q) continue;
      pill(ctx, c, r.text, r.at, SYN_L.promptY, { bg: on ? c.bad : c.labelMuted, size: 15, ...q });
    }
    if (syn.stuckAt) {
      const q = popAt(this._blockedAge, 0.4);
      if (q) pill(ctx, c, 'the next wave never starts', 140, SYN_L.stepsY, { bg: c.bad, size: 15, ...q });
      const q2 = popAt(this._blockedAge, 0.9);
      if (q2) {
        pill(ctx, c, b === 'release' ? 'botulinum toxin does this' : 'a medicine does this',
          400, SYN_L.stepsY, { bg: c.labelMuted, size: 14, ...q2 });
      }
    } else if (b === 'none' && this._dialled && syn.passed) {
      const q = popAt(this._foundAge, 0.2);
      if (q) pill(ctx, c, 'nothing blocked: the wave goes through', 340, SYN_L.promptY, { bg: c.good, size: 15, ...q });
    }
    if (!this._dialled) {
      pill(ctx, c, 'pick what the drug blocks', 340, SYN_L.promptY,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _drawState(ctx, c, t, syn) {
    if (!syn.started) pill(ctx, c, 'fire the wave again', 16, 62, { bg: c.accent, size: 14, align: 'left' });
    else if (syn.busy) pill(ctx, c, 'the release', 16, 62, { bg: colWave(c), size: 14, align: 'left' });
    else pill(ctx, c, 'the release is over', 16, 62, { bg: c.labelMuted, size: 14, align: 'left' });
  }

  // -- the circuit view ---------------------------------------------------------------

  _drawCircuit(ctx, c, t) {
    const arc = this._arc;
    drawArc(ctx, c, t, arc, { parts: true });
    drawStopwatch(ctx, c, {
      x: CARD.x, y: CARD.y, w: CARD.w, h: CARD.h, pullMs: arc.pullMs, feelMs: arc.feelMs,
      running: arc.running || arc.branchOn, hand: Math.min(1, arc.t / 2.2),
    });
    this._drawReadout(ctx, c, t, arc);
  }

  _drawReadout(ctx, c, t, arc) {
    const y = CARD.y + CARD.h + 22;
    if (arc.pullMs != null && arc.feelMs != null) {
      const q = popAt(arc.feelAge, 0.3);
      if (q) pill(ctx, c, 'the hand moves first', 560, y, { bg: c.good, size: 15, ...q });
      const q2 = popAt(arc.feelAge, 0.7);
      if (q2) pill(ctx, c, 'fingertip \u2192 spine \u2192 muscle', 560, y + 34, { bg: colMotor(c), size: 14, ...q2 });
    } else if (arc.pullMs != null) {
      const q = popAt(arc.pullAge, 0.5);
      if (q) pill(ctx, c, 'the branch is still climbing', 560, y, { bg: c.accent, size: 14, ...q });
    } else {
      pill(ctx, c, 'the wave is running', 560, y, { bg: colWave(c), size: 14 });
    }
    // the two synapses of the arc, each named in the margin with a leader
    tagChip(ctx, c, 'synapse 1', { x: 24, y: 500, align: 'left' }, colGap(c), [ARC_L.syn.x + 6, ARC_L.syn.y + 14]);
    tagChip(ctx, c, 'synapse 2', { x: 170, y: 500, align: 'left' }, colGap(c), [ARC_L.muscle.x + 30, ARC_L.muscle.y - 18]);
  }

  /** Beat 3: every part of the gap named, one at a time, each with a leader. */
  _drawNames(ctx, c, t) {
    const cols = { neuron: colNeuron(c), gap: colGap(c), motor: colMotor(c), ca: colCa(c) };
    for (const [i, n] of NAMED.entries()) {
      const q = popAt(this.age, 0.35 + i * 0.26);
      if (!q) continue;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      tagChip(ctx, c, n.text, n.at, cols[n.col], n.to, q);
      ctx.restore();
    }
    const q = popAt(this.age, 2.0);
    if (q) pill(ctx, c, 'fingertip to spine to muscle', 240, SYN_L.stepsY, { bg: colMotor(c), size: 15, ...q });
    const q2 = popAt(this.age, 2.4);
    if (q2) pill(ctx, c, 'a reflex arc', 450, SYN_L.stepsY, { bg: c.accent, size: 15, ...q2 });
  }
}

/** A chip plus a dashed leader to the thing it names. */
function tagChip(ctx, c, text, at, col, to, q) {
  const align = at.align ?? 'left';
  const b = pill(ctx, c, text, at.x, at.y, { bg: col, size: 14, align, ...q });
  if (to) leader(ctx, align === 'right' ? b.x0 : b.x0 + b.w, b.y0 + b.h / 2, to[0], to[1], col, 0.85);
  return b;
}
