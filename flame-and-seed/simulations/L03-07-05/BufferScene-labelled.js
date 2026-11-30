/**
 * BufferScene-labelled - blk-l03-07-05-s04 (explain). One beat per paragraph:
 * carbon dioxide off every burning sugar joining water, then the two forms of
 * the weak acid swapping for ever; acid and base pushed in from both sides with
 * the reading barely stirring; what a buffer is, and the limits it runs into;
 * the lungs finishing the job; the takeaway; and the same bicarbonate holding
 * the sea near pH 8.
 *
 * Beats (splitSteps() counts 6):
 *   0 eq     - a sugar cube burning, its carbon dioxide joining water, and the
 *              two forms of carbonic acid swapping in the flask.
 *   1 push   - two flasks: hydrogen ions go in on the left, a base takes them
 *              out on the right. Both readings stay in the green.
 *   2 buffer - the same flask, pushed again and again, until a side runs out.
 *   3 lungs  - carbonic acid falls apart, the carbon dioxide is breathed out,
 *              and the reading follows the breathing.
 *   4 nail   - the bolded sentence, with confetti.
 *   5 sea    - the sea, a long history of volcanoes, and a reading still moving.
 *
 * Canvas: the two forms swap for ever, so the motion IS the model and never
 * stops. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, alpha } from '../shared/StoryKit.js';
import {
  Flask, Mix, PH_NORM,
  phCol, phWord, drawFlask, drawPhGauge, drawBall, drawLungs, drawSea, drawVolcano,
  drawChimneys, drawShore, drawBoat, drawSugarCube,
} from './BufferKit.js';

const S_EQ = 0, S_PUSH = 1, S_BUFFER = 2, S_LUNGS = 3, S_NAIL = 4, S_SEA = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_EQ, dwellMs: null }],
  [{ idx: S_PUSH, dwellMs: null }],
  [{ idx: S_BUFFER, dwellMs: null }],
  [{ idx: S_LUNGS, dwellMs: null }],
  [{ idx: S_NAIL, dwellMs: null }],
  [{ idx: S_SEA, dwellMs: null }],
];

const PRESS_S = 0.8;          // one push takes this long to land
const SEA_S = 12;             // the sea's slow drift, from 8.2 to 8.1

// How the crowd of carbon is arranged. 1 is a molecule that has given up its
// hydrogen ion and become bicarbonate; 0 is one still whole. Blood holds the
// pair about twenty to one; six balls cannot draw that, but they can draw the
// shape of it - a lopsided majority, never an even split. A three-three crowd
// would teach the wrong equilibrium, and with the two column labels under it,
// exactly backwards.
const EQ_SPLIT = [1, 1, 1, 1, 1, 0];
// The two-flask beat: the same majority in each flask, five to one.
const PUSH_SPLIT = [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1];

// The explain scene's own bench: one wide flask of blood left of centre, the
// pH scale above right, and whatever that beat is about in between.
const E = {
  flask: { x: 250, y: 452, w: 220, h: 270 },
  flask2: { x: 556, y: 452, w: 220, h: 270 },
  gauge: { x: 366, y: 40, w: 298, h: 128 },
  slots: [
    { x: 210, y: 326 }, { x: 296, y: 326 },
    { x: 210, y: 380 }, { x: 296, y: 380 },
    { x: 210, y: 434 }, { x: 296, y: 434 },
  ],
  slotsR: [
    { x: 516, y: 326 }, { x: 602, y: 326 },
    { x: 516, y: 380 }, { x: 602, y: 380 },
    { x: 516, y: 434 }, { x: 602, y: 434 },
  ],
  readX: 150,
  word: 108,
  read: 150,
  hint: 492,
};

export class BufferSceneLabelled extends StoryScene {
  static CONTINUOUS = true;   // the two forms of a weak acid never stop swapping: that is the model
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Blood carries carbon dioxide from every burning sugar, and some of it joins water to make carbonic acid, a ' +
    'weak acid that sits at equilibrium: most of it has given up its hydrogen ion and become bicarbonate, a small ' +
    'remainder has not, and the two forms swap for ever. Push hydrogen ions in and the bicarbonate takes them up; ' +
    'push a base and the carbonic acid gives more out to replace them. The reading barely moves either way, until ' +
    'a side runs out. The lungs finish the job: extra carbonic acid falls apart into carbon dioxide and water, and ' +
    'breathing the carbon dioxide out moves the reading slightly base, holding your breath slightly acid. A buffer ' +
    'is a weak acid and its partner at equilibrium: push it with acid or base and it leans back. The sea is buffered ' +
    'by the same bicarbonate, and has held near pH 8 through a long history of volcanoes.';

  static CONTROLS = [
    { type: 'button', id: 'acid', label: 'Push acid in' },
    { type: 'button', id: 'base', label: 'Push base in' },
    { type: 'button', id: 'fast', label: 'Breathe faster' },
    { type: 'button', id: 'hold', label: 'Hold your breath' },
  ];

  constructor(container, config) {
    super(container, config);
    this._mix = new Mix({ slots: E.slots, split: EQ_SPLIT, churn: true, seed: 11 });
    this._left = new Flask();
    this._right = new Flask();
    this._press = -1;          // 0 acid, 1 base, -1 idle
    this._pressU = 0;
    this._fly = null;          // a hydrogen ion on its way in
    this._last = 'acid';       // which flask the shared scale is following
    this._sea = 0;
    this._found = -1;
    this._mark = PH_NORM;
    this._limit = false;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._mix = stage === S_EQ || stage === S_NAIL
      ? new Mix({ slots: E.slots, split: EQ_SPLIT, churn: stage === S_EQ, seed: 11 })
      : new Mix({
        slots: stage === S_PUSH ? E.slots.concat(E.slotsR) : E.slots,
        split: stage === S_PUSH ? PUSH_SPLIT : EQ_SPLIT,
        seed: 11,
      });
    this._left = new Flask();
    this._right = new Flask();
    this._press = -1;
    this._pressU = 0;
    this._fly = null;
    this._last = 'acid';
    this._sea = 0;
    this._found = -1;
    this._mark = PH_NORM;
    this._limit = false;
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_PUSH || this.stage === S_BUFFER) return id === 'fast' || id === 'hold';
    if (this.stage === S_LUNGS) return id === 'acid' || id === 'base';
    return true;
  }

  isControlDisabled(id) {
    if (id === 'fast' || id === 'hold') return this._mix.busy;
    return this._press >= 0;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'acid') this._pressIn('acid');
    else if (id === 'base') this._pressIn('base');
    else if (id === 'fast') this._breathe();
    else if (id === 'hold') this._hold();
    this.requestUiUpdate?.();
  }

  /**
   * The host rebuilds the control bar on the busy -> idle edge and nowhere else,
   * and onControlChange's own refresh lands while the button that was pressed is
   * still busy - so a scene that hides its buttons by going busy and never says
   * when it stops leaves every control disabled until the next beat. The press
   * flight, the settle that moves the reading, and the swap it starts are the
   * busy span; the equilibrium beat churns for ever, so it never reports idle.
   */
  busy() {
    if (this._press >= 0 || this._fly != null || this._pressU > 0) return true;
    if (this._mix.busy || this._mix.churn) return true;
    return Math.abs(this._readPh() - this._mark) > 0.002;
  }

  _pressIn(kind) {
    if (this._press >= 0) return;
    this._press = kind === 'acid' ? 0 : 1;
    this._last = kind;
    this._pressU = 0;
    // the learner sees the hydrogen ion arrive before the reading moves
    this._fly = kind === 'acid'
      ? { x: 420, y: 300, tx: 300, ty: 356, u: 0, kind: 'acid' }
      : { x: 420, y: 430, tx: 300, ty: 404, u: 0, kind: 'base' };
  }

  _breathe() {
    this._left.overbreathe();
    this._mix.swap(this._mix.split.findIndex((v) => v > 0.5));
  }

  _hold() {
    this._left.addAcid();
    this._mix.swap(this._mix.split.findIndex((v) => v < 0.5));
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    this._mix.update(d);
    if (this._fly) {
      this._fly.u = Math.min(1, this._fly.u + d / PRESS_S);
      this._fly.x = this._fly.tx - (this._fly.tx - 420) * (1 - this._fly.u);
      this._fly.y = this._fly.ty - (this._fly.ty - (this._fly.kind === 'acid' ? 300 : 430)) * (1 - this._fly.u);
      if (this._fly.u >= 1) {
        this._fly = null;
        this._pressU = PRESS_S * 0.35;
      }
    }
    if (this._pressU > 0) {
      this._pressU -= d;
      if (this._pressU <= 0) {
        this._pressU = 0;
        // beat 1 has a flask per side; beat 2 is the same flask pushed both ways
        if (this._press === 0) this._left.addGlass();
        else if (this.stage === S_BUFFER) this._left.addBase();
        else this._right.addBase();
        this._press = -1;
        this._limit = this._left.atLimit || this._right.atLimit;
        if (this._mix.busy === false) this._mix.swap(this._mix.split.findIndex((v) => v > 0.5) || 0);
      }
    }
    if (this.stage === S_SEA && this._sea < SEA_S) this._sea = Math.min(SEA_S, this._sea + d);
    if (this.stage === S_NAIL && this._found < 0) {
      this._found = 0;
      this.celebrate(E.flask.x, 250, 30);
    }
    if (this._found >= 0) this._found = Math.min(3, this._found + d);
    const ph = this._readPh();
    if (Math.abs(ph - this._mark) > 0.002) this._mark = ph + (this._mark - ph) * Math.exp(-7 * d);
    else this._mark = ph;
  }

  _readPh() {
    if (this.stage === S_SEA) return 8.2 - 0.1 * Math.min(1, this._sea / SEA_S);
    if (this.stage === S_PUSH) return this._last === 'base' ? this._right.ph : this._left.ph;
    if (this.stage === S_BUFFER || this.stage === S_LUNGS) return this._left.ph;
    return PH_NORM;
  }

  // -- Draw ----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SEA) this._seaBeat(ctx, c, t);
    else {
      drawShelf(ctx, c, 8, 672, 452);
      if (this.stage === S_EQ) this._eqBeat(ctx, c, t);
      else if (this.stage === S_PUSH) this._pushBeat(ctx, c, t);
      else if (this.stage === S_BUFFER) this._bufferBeat(ctx, c, t);
      else if (this.stage === S_LUNGS) this._lungsBeat(ctx, c, t);
      else this._nailBeat(ctx, c, t);
      drawPhGauge(ctx, c, { box: E.gauge, ph: this._readPh(), mark: this._mark });
    }
  }

  /** A reading under the flask, on every beat that has one. */
  _readChips(ctx, c, t, ph) {
    pill(ctx, c, phWord(ph), E.readX, E.word, { bg: phCol(c, ph), size: 15 });
    pill(ctx, c, `pH ${ph.toFixed(2)}`, E.readX, E.read, {
      bg: phCol(c, ph), size: 24, display: true, ...(popAt(this.age, 0.15) || {}),
    });
  }

  // Beat 0: the sugar cube, the carbon dioxide, and the pair that never settles.
  _eqBeat(ctx, c, t) {
    drawSugarCube(ctx, c, 84, 452, 1.5, t);
    pill(ctx, c, 'burning sugar', 84, 344, { bg: c.s2, size: 15 });
    // its carbon dioxide on the way to the flask
    for (let i = 0; i < 5; i++) {
      const u = ((t * 0.22 + i * 0.2) % 1);
      const cx = 116 + u * 150;
      const cy = 330 - u * 126 + Math.sin(u * 3) * 12;
      ctx.beginPath();
      ctx.arc(cx, cy, 4 + 2.5 * u, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s8, 0.85 * (1 - u * 0.6));
      ctx.fill();
    }

    drawFlask(ctx, c, { ...E.flask, ph: PH_NORM, t, face: false });
    this._mix.draw(ctx, c, t);
    pill(ctx, c, 'CO2 in', 306, 150, { bg: c.s8, size: 15 });
    // the left column is the dissociated one and the right is still whole, so
    // the labels sit over the column each one actually names
    pill(ctx, c, 'H+ + HCO3', 206, 266, { bg: c.s1, size: 14 });
    pill(ctx, c, 'H2CO3', 312, 266, { bg: c.s5, size: 14 });

    pill(ctx, c, 'a weak acid, at equilibrium', E.gauge.x + E.gauge.w / 2, 196, {
      bg: c.accent, size: 15, ...(popAt(this.age, 0.2) || {}),
    });
    pill(ctx, c, 'the two forms swap for ever', E.gauge.x + E.gauge.w / 2, 232, {
      bg: c.labelMuted, size: 15, ...(popAt(this.age, 0.5) || {}),
    });
    this._readChips(ctx, c, t, PH_NORM);
  }

  // Beat 1: acid in on the left, a base taking hydrogen ions out on the right.
  _pushBeat(ctx, c, t) {
    drawFlask(ctx, c, { ...E.flask, ph: this._left.ph, t, face: false });
    drawFlask(ctx, c, { ...E.flask2, ph: this._right.ph, t, face: false });
    this._mix.draw(ctx, c, t);
    if (this._fly) {
      drawBall(ctx, c, this._fly.x, this._fly.y, this._fly.kind === 'acid' ? 'hp' : 'bicarb', {
        r: this._fly.kind === 'acid' ? 15 : 20, t, sym: this._fly.u > 0.4,
      });
      if (this._fly.kind === 'base') {
        pill(ctx, c, 'base', this._fly.x, this._fly.y - 34, { bg: c.s7, size: 14 });
      }
    }
    pill(ctx, c, 'acid in', E.flask.x, 268, { bg: c.warning, size: 15 });
    pill(ctx, c, 'base in', E.flask2.x, 268, { bg: c.s7, size: 15 });

    const l = this._left.ph, r = this._right.ph;
    pill(ctx, c, `pH ${l.toFixed(2)}`, 200, 214, { bg: phCol(c, l), size: 20, display: true });
    pill(ctx, c, `pH ${r.toFixed(2)}`, 556, 214, { bg: phCol(c, r), size: 20, display: true });
    const q = popAt(this.age, 0.3);
    pill(ctx, c, 'the reading barely moves', 340, 496, { bg: c.good, size: 16, ...(q || {}) });
  }

  // Beat 2: the same flask, pushed until a side runs out.
  _bufferBeat(ctx, c, t) {
    drawFlask(ctx, c, { ...E.flask, ph: this._left.ph, t, face: false });
    this._mix.draw(ctx, c, t);
    // two push arrows, one from each side
    for (const [x, y, col, word] of [[140, 300, c.warning, 'acid'], [360, 300, c.s7, 'base']]) {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - (x < 250 ? -46 : 46), y);
      ctx.lineTo(x + (x < 250 ? 26 : -26), y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + (x < 250 ? 32 : -32), y);
      ctx.lineTo(x + (x < 250 ? 18 : -18), y - 9);
      ctx.moveTo(x + (x < 250 ? 32 : -32), y);
      ctx.lineTo(x + (x < 250 ? 18 : -18), y + 9);
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, word, x, y - 24, { bg: col, size: 14 });
    }
    pill(ctx, c, 'weak acid + its partner', E.gauge.x + E.gauge.w / 2, 196, {
      bg: c.s1, size: 15, ...(popAt(this.age, 0.2) || {}),
    });
    const q2 = popAt(this.age, 0.5);
    pill(ctx, c, 'that is a buffer', E.gauge.x + E.gauge.w / 2, 232, { bg: c.good, size: 17, ...(q2 || {}) });
    if (this._limit) {
      const q3 = popAt(this.age, 0.7);
      pill(ctx, c, 'past the limit: it moves now', E.gauge.x + E.gauge.w / 2, 268, { bg: c.bad, size: 15, ...(q3 || {}) });
    } else {
      pill(ctx, c, 'within limits', E.gauge.x + E.gauge.w / 2, 268, { bg: c.warning, size: 15, ...(popAt(this.age, 0.7) || {}) });
    }
    this._readChips(ctx, c, t, this._left.ph);
  }

  // Beat 3: the lungs finish the job.
  _lungsBeat(ctx, c, t) {
    const venting = this._left.breaths > 0;
    drawLungs(ctx, c, { x: 68, y: 430, s: 1.2, t, vent: venting ? 1 : 0, rate: 2.2 });
    pill(ctx, c, 'the lungs', 68, 482, { bg: c.s4, size: 15 });
    drawFlask(ctx, c, { ...E.flask, ph: this._left.ph, t });
    // carbonic acid breaking up on the way out
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.3 + i * 0.25) % 1);
      const cx = 236 - u * 152;
      const cy = 318 + u * 22;
      ctx.beginPath();
      ctx.arc(cx, cy, 4 + 3 * u, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s8, 0.9 * (1 - u * 0.7));
      ctx.fill();
    }
    pill(ctx, c, 'CO2 out', 306, 150, { bg: c.s8, size: 15 });
    pill(ctx, c, 'breathing moves it a little', E.gauge.x + E.gauge.w / 2, 196, {
      bg: c.accent, size: 15, ...(popAt(this.age, 0.2) || {}),
    });
    const q2 = popAt(this.age, 0.5);
    pill(ctx, c, 'faster: slightly base', E.gauge.x + E.gauge.w / 2, 232, { bg: c.s7, size: 15, ...q2 });
    const q3 = popAt(this.age, 0.8);
    pill(ctx, c, 'held: slightly acid', E.gauge.x + E.gauge.w / 2, 268, { bg: c.warning, size: 15, ...q3 });
    this._readChips(ctx, c, t, this._left.ph);
  }

  // Beat 4: the bolded sentence.
  _nailBeat(ctx, c, t) {
    drawFlask(ctx, c, { ...E.flask, ph: PH_NORM, t });
    this._mix.draw(ctx, c, t);
    pill(ctx, c, 'a buffer', E.flask.x, 264, { bg: c.good, size: 22, display: true, ...(popAt(this.age, 0.1) || {}) });
    const rows = [['soaks up acid', c.warning], ['soaks up base', c.s7], ['pH barely moves', c.good]];
    rows.forEach(([word, col], i) => {
      const q = popAt(this.age, 0.45 + i * 0.25);
      pill(ctx, c, word, E.gauge.x + E.gauge.w / 2, 214 + i * 38, { bg: col, size: 16, ...(q || {}) });
    });
    this._readChips(ctx, c, t, PH_NORM);
    pill(ctx, c, 'push it either way: it leans back', 340, 492, {
      bg: c.accent, size: 16, ...(popAt(this.age, 0.9) || {}),
    });
  }

  // Beat 5: the sea, and the rock that answers the carbon dioxide.
  _seaBeat(ctx, c, t) {
    const u = Math.min(1, this._sea / SEA_S);
    const ph = 8.2 - 0.1 * u;
    const horizon = 322;
    drawVolcano(ctx, c, 150, horizon, 1.15, t);
    drawSea(ctx, c, { x: 0, y: horizon, w: 680, h: 520 - horizon, t });
    drawShore(ctx, c, 430, 680, horizon - 4);
    drawChimneys(ctx, c, 470, horizon - 2, 5, t);
    drawBoat(ctx, c, 250, 440, 1, t);
    pill(ctx, c, 'the same bicarbonate', 340, 74, { bg: c.s1, size: 16, ...(popAt(this.age, 0.2) || {}) });
    pill(ctx, c, `pH ${ph.toFixed(1)}`, 340, 122, { bg: c.good, size: 26, display: true, ...(popAt(this.age, 0.35) || {}) });
    pill(ctx, c, 'a long history of volcanoes', 340, 164, { bg: c.labelMuted, size: 15, ...(popAt(this.age, 0.6) || {}) });
    pill(ctx, c, 'volcanoes', 150, 200, { bg: c.s8, size: 15 });
    pill(ctx, c, 'every fire, every breath', 664, 200, { bg: c.s8, size: 15, align: 'right' });
    // the drift belongs with the chimneys, not the volcano: pre-industrial sea
    // was near 8.2 and is near 8.1 now, and the fires are what moved it
    pill(ctx, c, '8.2 \u2192 8.1 since the fires', 528, 242, { bg: c.good, size: 15, ...(popAt(this.age, 0.75) || {}) });
    pill(ctx, c, 'rock answers slowly', 310, 242, { bg: c.warning, size: 15, ...(popAt(this.age, 0.9) || {}) });
    pill(ctx, c, 'still moving', 340, 278, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
  }
}
