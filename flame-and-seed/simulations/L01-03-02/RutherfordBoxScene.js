/**
 * RutherfordBoxScene - blk-l01-03-02-s03 (observe). Fire a thousand fast
 * positive particles at the plum-pudding model of the atom, read the detector
 * ring, then switch to the nuclear model and fire a thousand again, and count
 * the ones that come straight back.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens   - slowed a billion times; the box is cut open; the models are
 *              drawings; one particle in 8000 is aimed dead centre.
 *   1 Pudding- the model is a soft ball of positive stuff. Fire 1000: every
 *              particle goes through with a small wobble, nothing comes back.
 *   2 Nuclear- the ball collapses into a tiny hard core. Fire 1000 again: most
 *              go straight through untouched, a few tilt, and on the last
 *              round of a full trial one is thrown straight back.
 *   3 Count   - both tallies side by side on the card: how many came back in
 *              each case.
 *
 * Canvas: a thousand particles streaming, scattering and one coming home; the
 * ring lighting sector by sector. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, drawWall } from '../shared/StoryKit.js';
import {
  AIM, BOX, RING_R, MUZZLE, CARD, MODEL_NAME, MODEL_CONC, ROUNDS_PER_TRIAL,
  Beam, drawBox, drawGun, drawTarget, drawRing, drawPlay, drawRecord, drawBeamCone,
  drawBackFlash, num,
} from './RutherfordKit.js';

const S_LENS = 0, S_PUDDING = 1, S_NUCLEAR = 2, S_COUNT = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PUDDING, dwellMs: null }],
  [{ idx: S_NUCLEAR, dwellMs: null }],
  [{ idx: S_COUNT, dwellMs: null }],
];
const BEAT_MODEL = { [S_PUDDING]: 'pudding', [S_NUCLEAR]: 'nuclear', [S_COUNT]: 'nuclear' };
const ID_MODELS = ['pudding', 'nuclear'];

export class RutherfordBoxScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Rutherford\'s black box, with one gold atom as the target. At the plum-pudding model every particle passes ' +
    'through with a small wobble and none comes back. At the nuclear model most pass straight through untouched, ' +
    'a few are thrown far off line, and one particle in eight thousand is aimed dead centre and comes straight ' +
    'back. The record card counts what came back in each case.';

  static CONTROLS = [
    { type: 'select', id: 'model', label: 'Model inside:', options: ID_MODELS.map((m) => ({ value: m, label: MODEL_NAME[m] })) },
    { type: 'button', id: 'one', label: 'Fire one at the centre' },
    { type: 'button', id: 'thousand', label: 'Fire 1000' },
  ];

  constructor(container, config) {
    super(container, config);
    this._beams = { pudding: new Beam(MODEL_CONC.pudding), nuclear: new Beam(MODEL_CONC.nuclear) };
    this._model = 'pudding';
    this._kick = 0;
    this._queued = null;
    this._foundAt = -1;         // clock when the first straight-back particle landed
    this._puddingAt = -1;       // clock when the pudding finished a full trial
    this._probeAt = -1;         // clock when a single shot finished
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y, t) => {
          g.beginPath();
          g.arc(x, y, 14, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
          g.strokeStyle = c.bgDeep;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(t * 5) * 9, y + Math.sin(t * 5) * 9);
          g.stroke();
        },
        text: 'a billion times slower',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 17, y - 12, 34, 24, 6);
          g.fillStyle = mix(c.bgSurface, c.glass, 0.4);
          g.fill();
          g.beginPath();
          g.moveTo(x - 17, y - 12);
          g.lineTo(x - 4, y - 6);
          g.lineTo(x + 4, y - 13);
          g.lineTo(x + 17, y - 8);
          g.strokeStyle = c.s2;
          g.lineWidth = 2;
          g.stroke();
        },
        text: 'the box is cut open',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 13, 0, Math.PI * 2);
          g.fillStyle = c.s4;
          g.fill();
          g.beginPath();
          g.arc(x - 10, y + 8, 3, 0, Math.PI * 2);
          g.beginPath();
          g.arc(x + 9, y - 7, 3, 0, Math.PI * 2);
          g.fillStyle = c.s1;
          g.fill();
        },
        text: 'the models are drawings',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 16, y);
          g.lineTo(x + 16, y);
          g.strokeStyle = c.accent;
          g.lineWidth = 2.5;
          g.stroke();
          g.beginPath();
          g.arc(x, y, 5, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
        },
        text: 'one in 8000 aimed dead centre',
      },
    ];
  }

  enter(stage) {
    const m = BEAT_MODEL[stage];
    if (m) this._model = m;
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return false; }   // a press during a run queues the next round instead
  getControlValue(id) { return id === 'model' ? this._model : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'model' && MODEL_CONC[value] != null) {
      this._model = value;
      this._queued = null;
    } else if (id === 'one') this._probe();
    else if (id === 'thousand') this._fire();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (p.x < MUZZLE.x + 60 && Math.abs(p.y - MUZZLE.y) < 70) this._probe();
    else if (p.x > BOX.x0 - 10 && p.x < BOX.x1 + 10 && p.y > BOX.y0 - 10 && p.y < BOX.y1 + 10) this._fire();
  }

  _active() { return this._beams[this._model]; }

  _fire() {
    if (this._active().busy) { this._queued = 'thousand'; return; }
    this._queued = null;
    this._active().fireRound();
    this._kick = 1;
    this.requestUiUpdate?.();
  }

  /** One particle, aimed dead centre, slow enough to watch. */
  _probe() {
    if (this._active().busy) { this._queued = 'one'; return; }
    this._queued = null;
    this._active().fireStream(1, { aimedSlot: 0, stagger: 0, dur: 2.2 });
    this._probeAt = -1;
    this._kick = 1;
    this.requestUiUpdate?.();
  }

  update(d) {
    for (const id of ID_MODELS) {
      const end = this._beams[id].step(d);
      if (end !== 'round') continue;
      this._kick = 0;
      const tally = this._beams[id].tally;
      if (id === 'nuclear' && tally.back > 0 && this._foundAt < 0) {
        this._foundAt = this.clock;
        this.celebrate(AIM.x - RING_R + 26, AIM.y, 34);
      }
      if (id === 'pudding' && tally.rounds >= ROUNDS_PER_TRIAL && this._puddingAt < 0) this._puddingAt = this.clock;
      this.requestUiUpdate?.();
    }
    if (this._queued && !this._active().busy) {
      const q = this._queued;
      this._queued = null;
      if (q === 'one') this._probe();
      else this._fire();
    }
    if (this._probeAt < 0 && this._beams[this._model].play?.done && this._beams[this._model].play.parts.length === 1) {
      this._probeAt = this.clock;
    }
    this._kick = Math.max(0, this._kick - d * 5);
  }

  busy() {
    return this._beams.pudding.busy || this._beams.nuclear.busy || this._kick > 0;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const beam = this._active();
    const tally = beam.tally;
    const nuclear = this._model === 'nuclear';
    drawBox(ctx, c, t);
    drawBeamCone(ctx, c, beam.busy ? 1 : 0.3);
    drawRing(ctx, c, tally.bins);
    drawTarget(ctx, c, AIM.x, AIM.y, AIM.R, MODEL_CONC[this._model], t, { glow: beam.busy ? 1 : 0.75 });
    drawPlay(ctx, c, beam);
    drawGun(ctx, c, t, this._kick, beam.busy ? 0.5 : 0);
    if (this._foundAt >= 0) drawBackFlash(ctx, c, 0.6);
    this._drawRecord(ctx, c, t, beam, nuclear);
    if (this.stage === S_LENS) return;
    this._drawChips(ctx, c, t, beam, nuclear);
  }

  _drawRecord(ctx, c, t, beam, nuclear) {
    const rows = this.stage === S_COUNT ? ID_MODELS.map((id) => this._row(id)) : [this._row(this._model)];
    const h = drawRecord(ctx, c, rows, { title: this.stage === S_COUNT ? 'both trials' : 'the ring says' });
    if (this.stage !== S_COUNT) return;
    // The two readings, said out loud beside the card.
    const a = this._beams.pudding.tally, b = this._beams.nuclear.tally;
    const cx = CARD.x + CARD.w / 2;
    if (a.rounds >= ROUNDS_PER_TRIAL && a.back === 0) {
      const q = this._puddingAt < 0 ? null : popAt(this.clock - this._puddingAt, 0);
      if (q) pill(ctx, c, 'none in 8000', cx, CARD.y + h + 34, { bg: c.good, size: 15, ...q });
    }
    if (b.back > 0) {
      const q = this._foundAt < 0 ? null : popAt(this.clock - this._foundAt, 0.2);
      if (q) pill(ctx, c, `${num(b.back)} in ${num(b.fired)}`, cx, CARD.y + h + 76, { bg: c.warning, size: 15, ...q });
    }
  }

  _row(id) {
    const ty = this._beams[id].tally;
    return { name: id, fired: ty.fired, back: ty.back, pips: ty.rounds };
  }

  _drawChips(ctx, c, t, beam, nuclear) {
    const tally = beam.tally;
    // What is inside the box, top left.
    pill(ctx, c, MODEL_NAME[this._model], 16, 30, { bg: nuclear ? c.s2 : c.s4, size: 15, align: 'left' });
    pill(ctx, c, 'one gold atom', AIM.x, AIM.y + AIM.R + 44, { bg: c.labelMuted, size: 14 });
    // The ring's back arc, named once something has landed on it.
    if (tally.back > 0) {
      const q = this._foundAt < 0 ? null : popAt(this.clock - this._foundAt, 0.1);
      if (q) pill(ctx, c, 'straight back', AIM.x - RING_R - 4, AIM.y - 46, { bg: c.warning, size: 15, ...q });
    }
    // The bottom line: what to do, then what happened.
    const bx = 250, by = 474;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (beam.busy) {
      pill(ctx, c, beam.play.parts.length > 8 ? 'firing 1000' : 'one, aimed centre', bx, by, { bg: c.accent, size: 15 });
      return;
    }
    if (this.stage === S_COUNT) {
      // The count beat asks for a fair trial on both models before it will sum up.
      const pd = this._beams.pudding.tally;
      if (pd.rounds < ROUNDS_PER_TRIAL) {
        pill(ctx, c, 'fire 8 rounds each', bx, by, { bg: c.accent, size: 15, ...pulse });
      } else if (this._foundAt >= 0) {
        const q = popAt(this.clock - this._foundAt, 0.4);
        if (q) pill(ctx, c, '8 000 each', bx, by, { bg: c.labelMuted, size: 15, ...q });
      }
      return;
    }
    const probe = beam.play?.done && beam.play.parts.length === 1;
    if (probe && this._probeAt >= 0) {
      const q = popAt(this.clock - this._probeAt, 0.2);
      if (q) pill(ctx, c, nuclear ? 'thrown back' : 'straight through', bx, by, { bg: nuclear ? c.warning : c.good, size: 15, ...q });
      return;
    }
    if (this._foundAt >= 0 && nuclear) {
      const q = popAt(this.clock - this._foundAt, 0.4);
      if (q) pill(ctx, c, 'one came back!', bx, by, { bg: c.good, size: 16, ...q });
      return;
    }
    if (tally.rounds > 0 && tally.back === 0) {
      pill(ctx, c, tally.rounds >= ROUNDS_PER_TRIAL ? 'still nothing' : 'nothing came back', bx, by, { bg: c.labelMuted, size: 15 });
      return;
    }
    pill(ctx, c, 'fire 1000', bx, by, { bg: c.accent, size: 15, ...pulse });
  }
}
