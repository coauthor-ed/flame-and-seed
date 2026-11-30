/**
 * ForestDetectiveScene-deaf-neighbour - blk-l07-04-02-s05 (what-if). Kabir
 * takes plant B's receptors out and watches. The learner commits to a
 * prediction, then turns the dial and runs the field: A still releases the
 * plume and the wasp still comes, but deaf B cannot read either one, and when
 * the caterpillar's siblings arrive the herd settles on B.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - three plants in a row, the herd on A, the predict chip. Every
 *             control is hidden, so the learner commits before the dial opens.
 *   1 run   - the dial and Run. B armed or deaf; the wasp comes either way;
 *             the siblings spread and eat, and the leaf lost is read off.
 *   2 nails - the result stays, the dial stays live, and two takeaway chips
 *             pop in.
 *
 * Canvas: the plume crossing two gaps, the wasp flying, three plants losing
 * leaf to a moving herd. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  GEO, THREE, RACE_LEAF, woundPoint, drawGarden, drawPot, drawMaize,
  drawCaterpillar, drawWasp, drawWind, drawMeter, drawReadout, tag, LeafRace,
} from './ForestKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
// The two answer chips. 'eaten' sits right of the "no receptors" tag that the
// deaf state puts above plant B, so the two never touch.
const GUESS = { y: 206, spared: 186, eaten: 500 };
const CARD = { x: 444, y: 70, w: 222, h: 142 };

export class ForestDetectiveSceneDeafNeighbour extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Three maize plants in pots in a row, a caterpillar on plant A, and its three siblings waiting. Predict what ' +
    'happens to plant B when its neighbour is eaten, then turn the dial. With plant B deaf, A still releases the ' +
    'plume and the wasp still comes, but B does nothing; three of the four caterpillars then settle on B and it ' +
    'loses 42 percent of its leaf, while the alert neighbour loses 5 percent. With B able to hear, it arms itself ' +
    'before they arrive, they split evenly and B loses 9 percent, the same as its neighbour. A signal needs a ' +
    'receiver: the plume is only a warning to plants whose receptors fit it.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "B's receptors: KEPT", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "B's receptors: OUT", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the field' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';             // the host lights the button whose id matches.
                                  // The what-if opens in the state the slide
                                  // describes: B deaf, so the predict chips have
                                  // a single right answer and the frame agrees
                                  // with the setup chip that says so.
    this._pred = null;
    this._dialled = false;
    this._doneAge = -1;
    this._last = null;
    this._shown = { arm: '0%', B: '0%', C: '0%' };
    this._held = 0;
    this._race = new LeafRace({ p: THREE, deaf: true });
  }

  enter(stage) {
    if (stage === S_SETUP) { this._pred = null; this._dialled = false; }
    this._race = new LeafRace({ p: THREE, deaf: this.mode === 'on' });
    this._doneAge = -1;
    this._last = null;
    this._shown = { arm: '0%', B: '0%', C: '0%' };
    this._held = 0;
  }

  // -- Controls --------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._race.running; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._race = new LeafRace({ p: THREE, deaf: id === 'on' });
      this._doneAge = -1;
      this._last = null;
      this._shown = { arm: '0%', B: '0%', C: '0%' };
      this._held = 0;
    } else if (id === 'run') {
      this._race.run();
      this._doneAge = -1;
      this._last = null;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pred) return;
    if (Math.abs(p.y - GUESS.y) > 24) return;
    if (Math.abs(p.x - GUESS.spared) < 110) this._pred = 'spared';
    else if (Math.abs(p.x - GUESS.eaten) < 110) this._pred = 'eaten';
    else return;
    this.requestUiUpdate?.();
  }

  // -- Model -----------------------------------------------------------------

  busy() { return this._race.running; }

  update(d) {
    if (this._race.step(d) === 'done') this._finish();
    if (this._doneAge >= 0) this._doneAge += d;
    // hold the shown readings, then refresh them about twice a second: a
    // number that re-renders every frame reads as two labels stacked together
    if (this._race.running) {
      this._held += d;
      if (this._held > 0.5) {
        this._held = 0;
        this._shown.arm = `${Math.round((this._race.deaf ? 0 : this._race.armedB) * 100)}%`;
        this._shown.B = `${Math.round(this._race.eaten.B)}%`;
        this._shown.C = `${Math.round(this._race.eaten.C)}%`;
      }
    }
  }

  _finish() {
    const deaf = this._race.deaf;
    this._last = {
      deaf,
      B: Math.round(this._race.lossB),
      C: Math.round(this._race.lossC),
      sibs: this._race.sibs.filter((s) => s.host === 'B').length,
    };
    this._doneAge = 0;
    if (!deaf) this.celebrate(THREE.B + 20, 250, 28);
    this.requestUiUpdate?.();
  }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    const r = this._race;
    const P = r.p;
    drawGarden(ctx, c, t);
    drawWind(ctx, c, 300, 470, GEO.windY, t);
    drawPot(ctx, c, P.A);
    drawPot(ctx, c, P.B);
    drawPot(ctx, c, P.C);
    const armedB = r.deaf ? 0 : r.armedB;
    drawMaize(ctx, c, P.A, t, { wound: true, hurt: 0, seed: 0 });
    drawMaize(ctx, c, P.B, t, { armed: armedB, hurt: Math.min(1, r.eaten.B / 60), seed: 2, deaf: r.deaf });
    drawMaize(ctx, c, P.C, t, { armed: 0.96, hurt: Math.min(1, r.eaten.C / 60), seed: 4 });
    r.drawPuff(ctx, c, t);
    drawCaterpillar(ctx, c, woundPoint(P.A).x - 2, woundPoint(P.A).y + 2, t, { chew: r.chew, s: 0.9 });
    for (const s of r.sibs) {
      drawCaterpillar(ctx, c, s.x, s.y, t + s.wob, { chew: s.eat, s: 0.62, dir: 1 });
    }
    if (r.waspU > 0) {
      const w = r.waspAt();
      const p = woundPoint(P.A);
      drawWasp(ctx, c, w.x, w.y, Math.atan2(p.y - 22 - w.y, p.x + 8 - w.x), t,
        { fly: !r.arrived, s: 0.9 });
    }
    if (r.eggs > 0) {
      const w = woundPoint(P.A);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(w.x + 12 - i * 6, w.y + 14, 2.6 * r.eggs, 0, Math.PI * 2);
        ctx.fillStyle = c.label;
        ctx.fill();
      }
    }
    this._drawPlants(ctx, c, t);
    // The plant B card reports a run. Where no run has happened its three rows
    // all read 0% and its meter is empty, and on the predict beat the two answer
    // chips sit right on top of it - so it appears only once there is a result.
    if (this._last || this._race.running) this._drawVerdict(ctx, c, t);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else this._drawRun(ctx, c, t);
  }

  _drawPlants(ctx, c, t) {
    const r = this._race;
    const P = r.p;
    pill(ctx, c, 'A \u00b7 wounded', P.A, GEO.benchY - 66, { bg: c.mold, size: 15 });
    pill(ctx, c, r.deaf ? 'B \u00b7 deaf' : 'B \u00b7 hearing', P.B, GEO.benchY - 66,
      { bg: r.deaf ? c.bad : c.good, size: 15 });
    pill(ctx, c, 'C \u00b7 hearing', P.C, GEO.benchY - 66, { bg: c.labelMuted, size: 15 });
    if (r.deaf) tag(ctx, c, 'no receptors', P.B, 232, P.B, GEO.rimY - 100, c.bad, this.age, 0.3);
    if (this.stage === S_RUN && r.armedB > 0.02 && !r.deaf) {
      pill(ctx, c, 'B armed', P.B, 214, { bg: c.good, size: 14, scale: 1 + 0.03 * Math.sin(t * 4) });
    }
    // the herd, counted where it settles
    if (r.sibs.length) {
      const onB = r.sibs.filter((s) => s.host === 'B').length;
      const onC = r.sibs.length - onB;
      let x = 200;
      for (let i = 0; i < onB; i++) {
        x += pill(ctx, c, 'sib', x, 490, { bg: c.bad, size: 13, align: 'left' }).w + 6;
      }
      if (!onB) pill(ctx, c, 'no siblings on B', 270, 490, { bg: c.good, size: 14 });
      if (onC) pill(ctx, c, `${onC} on C`, 620, 490, { bg: c.labelMuted, size: 13, align: 'right' });
    }
  }

  _drawVerdict(ctx, c, t) {
    const r = this._race;
    drawReadout(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, 'plant B', [
      { label: 'defence', value: this._shown.arm, col: r.armedB > 0.5 && !r.deaf ? c.good : c.label },
      { label: 'leaf lost on B', value: this._shown.B, col: r.eaten.B > 1 ? c.bad : c.label },
      { label: 'the neighbour', value: this._shown.C, col: c.label },
    ]);
    drawMeter(ctx, c, CARD.x + 14, CARD.y + CARD.h - 20, CARD.w - 28,
      r.eaten.B / RACE_LEAF.deaf, c.bad);
    // The takeaway beat owns the chip lane above the plants, and its card
    // already carries every number these three pills would repeat - so a run
    // started from the takeaway beat reports through the card alone.
    if (this._last && this.stage !== S_NAILS) {
      const p = popAt(this._doneAge, 0.15);
      const deaf = this._last.deaf;
      pill(ctx, c, `B lost ${this._last.B}% of its leaf`,
        300, 118, { bg: deaf ? c.bad : c.good, size: 16, ...p });
      const q = popAt(this._doneAge, 0.5);
      pill(ctx, c, `the alert neighbour lost ${this._last.C}%`,
        300, 156, { bg: c.labelMuted, size: 14, ...(q || {}) });
      if (this._pred) {
        const right = this._pred === (deaf ? 'eaten' : 'spared');
        const r2 = popAt(this._doneAge, 0.8);
        pill(ctx, c, right ? 'your guess: right' : 'your guess: the other way',
          300, 194, { bg: right ? c.good : c.bad, size: 15, ...(r2 || {}) });
      }
    }
  }

  _drawSetup(ctx, c, t) {
    drawKabir(ctx, c, 62, 156, 0.58, 'proud', t);
    pill(ctx, c, "Kabir takes B's receptors out", 24, GEO.windY, { bg: c.s5, size: 15, align: 'left' });
    const p = popAt(this.age, 0.4);
    if (p) pill(ctx, c, 'when the siblings arrive, B keeps its leaf?', 320, 118,
      { bg: c.warning, size: 15, scale: 1 + 0.04 * Math.sin(t * 5), ...p });
    pill(ctx, c, 'B is spared', GUESS.spared, GUESS.y, { bg: this._pred === 'spared' ? c.good : c.accent, size: 15 });
    pill(ctx, c, 'B is eaten first', GUESS.eaten, GUESS.y, { bg: this._pred === 'eaten' ? c.good : c.accent, size: 15 });
    if (this._pred) {
      const q = popAt(this.age, 0.9);
      if (q) pill(ctx, c, 'prediction locked', 320, 244, { bg: c.good, size: 14, ...q });
    }
  }

  _drawRun(ctx, c, t) {
    const deaf = this.mode === 'on';
    const r = this._race;
    pill(ctx, c, deaf ? "Kabir deafens B: ON" : "Kabir deafens B: OFF", 24, GEO.windY,
      { bg: deaf ? c.bad : c.good, size: 15, align: 'left' });
    if (r.running) {
      const phase = {
        bite: 'A is chewed', drift: 'the plume crosses', wasp: 'the wasp comes',
        spread: 'the siblings spread', eat: 'they eat', over: 'done',
      }[r.phase];
      pill(ctx, c, phase, 300, 118, { bg: c.accent, size: 15 });
    } else if (!this._last && this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial, then run', 300, 118,
        { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (!this._last && this.stage === S_RUN) {
      pill(ctx, c, 'run the field', 300, 118, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this.stage === S_NAILS) {
      const a = popAt(this.age, 0.3);
      if (a) pill(ctx, c, 'a signal needs a receiver', 300, 118, { bg: c.s3, size: 16, ...a });
      const b = popAt(this.age, 0.9);
      if (b) pill(ctx, c, 'the plume warns only plants that fit', 250, 158, { bg: c.s2, size: 14, ...b });
    }
  }
}
