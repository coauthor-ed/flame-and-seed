/**
 * BufferScene-no-buffer - blk-l03-07-05-s03 (what-if). Kabir's flask has no
 * bicarbonate in it. The learner commits to a prediction, then turns the dial:
 * with the buffer off one glass of nimbu pani stays in the water as free
 * hydrogen ion and takes the reading from 7.40 to 3.80, far past the coma line
 * and the death line; with the buffer on, the same glass moves it by 0.05. The
 * cut-away then shows the hydrogen ions being grabbed and turned into carbonic
 * acid, which the lungs breathe out.
 *
 * Beats (splitSteps() counts 3):
 *   0 setup - the unbuffered flask, a full glass, and a forced prediction.
 *             Controls hidden: the learner must commit before the dial appears.
 *   1 run   - the "The buffer" dial and the pour. Each world is measured in
 *             turn; the reading only really moves in the world with no buffer.
 *   2 nails - the cut-away: hydrogen ion into bicarbonate, carbonic acid out of
 *             the lungs. The dial stays live, and the whole run can be replayed.
 *
 * Canvas: the pouring glass, the diving pointer and the ions in flight are
 * continuous motion. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard, rr, mix, darken, alpha, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Flask, Cutaway, LAY, CUT_GEO, PH_NORM, PH_DEAD, PH_COMA,
  phCol, phWord, drawFlask, drawPhGauge, phX, drawNimbuGlass, drawLungs,
} from './BufferKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const POUR_S = 0.9;
const N_IONS = 4;

// The what-if's own bench: the flask left of centre, Kabir and the lungs on the
// right, and the two cards stacked above them.
const W = {
  flask: { x: 186, y: 452, w: 176, h: 228 },
  glass: { x: 330, y: 452, w: 70, h: 94 },
  lungs: { x: 470, y: 446 },
  kabir: { x: 606, y: 452, s: 0.55 },
  gauge: { x: 366, y: 40, w: 298, h: 128 },
  verdict: { x: 366, y: 176, w: 298, h: 114 },
  word: 150,
  read: 190,
  hint: 492,
};

export class BufferSceneNoBuffer extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only pours and grabs move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if with a buffer dial. The flask starts with no buffer in it. Predicted: one glass of nimbu pani. ' +
    'With the buffer off, the same glass takes the reading from 7.40 to 3.80, far past the 7.0 coma line and the ' +
    '6.8 death line. With the buffer on, that same glass moves it by 0.05, from 7.40 to 7.35. The cut-away shows ' +
    'why: the nimbu hydrogen ions are grabbed by bicarbonate ions and become carbonic acid, which the lungs ' +
    'breathe out as carbon dioxide.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'The buffer: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'The buffer: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'glass', label: 'Pour one glass' },
    { type: 'button', id: 'again', label: 'Watch the swap again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._flask = new Flask({ buffered: false });
    this._cut = new Cutaway({ box: LAY.cut, lane: CUT_GEO.lane, slots: CUT_GEO.slots, vent: CUT_GEO.vent });
    this._pour = -1;
    this._mark = PH_NORM;
    this._dialled = false;
    this._seen = { off: null, on: null };
    this._verdict = -1;
    this._found = -1;
    this._vent = 0;
    // what one glass of nimbu pani does in each world, read off the model itself
    this._worlds = {
      off: new Flask({ buffered: false }).addGlass(),
      on: new Flask({ buffered: true }).addGlass(),
    };
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._flask = new Flask({ buffered: stage === S_NAILS });
    this._pour = -1;
    this._mark = PH_NORM;
    this._seen = { off: null, on: null };
    this._verdict = -1;
    this._found = -1;
    this._vent = stage === S_NAILS ? 1 : 0;
    this._dialled = stage !== S_RUN;
    this.mode = stage === S_NAILS ? 'on' : 'off';
    this._cut.reset();
    if (stage === S_NAILS) this._cut.primed();
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;              // the prediction comes first
    if (this.stage === S_NAILS) return id === 'glass';
    return id === 'again';
  }

  isControlDisabled(id) {
    if (id === 'off' || id === 'on') return this._pouring;
    return this._pouring || this._cut.busy;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') this._setWorld(id === 'on');
    else if (id === 'glass') this._startPour();
    else if (id === 'again') this._replay();
    this.requestUiUpdate?.();
  }

  get _pouring() { return this._pour >= 0; }

  _setWorld(on) {
    this.mode = on ? 'on' : 'off';
    this._dialled = true;
    this._flask.setBuffered(on);
    this._pour = -1;
    this._mark = PH_NORM;
    this._verdict = -1;
  }

  _startPour() {
    if (this._pouring || this._cut.busy) return;
    this._pour = 0;
  }

  /** The cut-away, from the nimbu pani in to the carbon dioxide out. */
  _replay() {
    this._vent = 0;
    this._cut.reset();
    this._cut.addAcid();
  }

  // -- Pointer -------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_NAILS || this._pouring) return;
    const g = W.glass;
    if (p.x > g.x - g.w / 2 - 8 && p.x < g.x + g.w / 2 + 8 && p.y > g.y - g.h - 8 && p.y < g.y + 8) this._startPour();
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    if (this._pouring) {
      this._pour += d;
      if (this._pour >= POUR_S) {
        this._pour = -1;
        this._flask.addGlass();
        this._seen[this.mode] = this._flask.shown;
        this._verdict = 0;
        if (!this._seen.on && !this._seen.off) this.celebrate(W.flask.x, 250);
        else if (this._seen.off && this._seen.on && this._found < 0) {
          this._found = 0;
          this.celebrate(W.flask.x + 70, 230, 30);
        }
      }
    }
    this._cut.update(d);
    if (this.stage === S_NAILS && !this._cut.venting && this._cut.spent <= 0 && !this._cut.flyers.length
        && this._cut.grabbed >= this._cut.pool.length && this._cut.ready) {
      this._cut.startVent();
    }
    if (this._cut.popped > 0) this._vent = 1;
    const ph = this._flask.ph;
    if (Math.abs(ph - this._mark) > 0.002) this._mark = ph + (this._mark - ph) * Math.exp(-7 * d);
    else this._mark = ph;
    // both clocks are capped, so a run that has already resolved holds still
    if (this._verdict >= 0) this._verdict = Math.min(3, this._verdict + d);
    if (this._found >= 0) this._found = Math.min(3, this._found + d);
  }

  busy() {
    if (this._pouring || this._cut.busy) return true;
    return Math.abs(this._flask.ph - this._mark) > 0.002;
  }

  // -- Draw ----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 452);

    const ph = this._flask.ph;
    drawFlask(ctx, c, { ...W.flask, ph, t, mood: this._mood(ph), shake: this._pouring ? 1 : 0 });

    if (this.stage === S_NAILS) this._nails(ctx, c, t);
    else {
      drawNimbuGlass(ctx, c, {
        ...W.glass, t, shake: this._pouring ? 1 : 0,
        fill: Math.max(0.1, 0.62 - (this._flask.glasses ? 0.52 : 0)),
      });
      drawLungs(ctx, c, { x: W.lungs.x, y: W.lungs.y, t, vent: this._vent });
      drawPhGauge(ctx, c, { box: W.gauge, ph, mark: this._mark });
      this._verdictCard(ctx, c, t);
      drawKabir(ctx, c, W.kabir.x, W.kabir.y, W.kabir.s, this._mood4kabir(), t);
      pill(ctx, c, 'Kabir', W.kabir.x, 316, { bg: c.s4, size: 14 });
    }

    this._topChips(ctx, c, t);
    pill(ctx, c, phWord(ph), W.flask.x, W.word, { bg: phCol(c, ph), size: 15 });
    pill(ctx, c, `pH ${this._flask.shown}`, W.flask.x, W.read, {
      bg: phCol(c, ph), size: 26, display: true, ...(popAt(this.age, 0.2) || {}),
    });
  }

  _mood(ph) {
    if (ph < PH_DEAD) return 'dead';
    if (ph < PH_NORM - 0.06) return 'worry';
    if (this._found >= 0) return 'happy';
    return 'ok';
  }

  _mood4kabir() {
    if (this._flask.ph < PH_DEAD) return 'oops';
    return this._found >= 0 ? 'proud' : 'think';
  }

  /** The state line at the top, and the hint until the learner acts. */
  _topChips(ctx, c, t) {
    const on = this.mode === 'on';
    if (this.stage === S_NAILS) {
      pill(ctx, c, 'the buffer holds it', 16, 28, { bg: c.s1, size: 15, align: 'left' });
      pill(ctx, c, 'holds, not eats', W.flask.x, W.hint, { bg: c.good, size: 16, ...(popAt(this.age, 0.2) || {}) });
      pill(ctx, c, 'lungs: CO2 out', 478, W.hint, { bg: c.s4, size: 15, ...(popAt(this.age, 0.5) || {}) });
      return;
    }
    pill(ctx, c, on ? 'the buffer is in the flask' : 'no buffer in the flask', 16, 28, {
      bg: on ? c.good : c.bad, size: 15, align: 'left',
    });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: one glass of nimbu pani?', 340, W.hint, {
        bg: c.warning, size: 16, scale: 1 + 0.05 * Math.sin(t * 5),
      });
      return;
    }
    if (this._found >= 0) {
      // the same glass, counted the only way the count means something: pH is a
      // log, so what matters is how many times as many hydrogen ions are left.
      const drop = (w) => PH_NORM - w.ph;
      const raw = Math.pow(10, drop(this._worlds.off) - drop(this._worlds.on));
      const fold = raw >= 100 ? Math.round(raw / 100) * 100 : Math.round(raw);
      const q = popAt(this._found, 0.05);
      pill(ctx, c, `the same glass, ${fold} times the hydrogen ions`, 340, W.hint, {
        bg: c.good, size: 16, ...(q || {}),
      });
      return;
    }
    if (!this._dialled) pill(ctx, c, 'turn the dial', 340, W.hint, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    else if (this._seen[this.mode] == null) pill(ctx, c, 'now pour one glass', 340, W.hint, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    else {
      const q = popAt(this._verdict, 0.05);
      const dead = this._flask.ph < PH_DEAD;
      pill(ctx, c, dead ? 'past 6.8: dead' : 'pH barely moved', 340, W.hint, {
        bg: dead ? c.bad : c.good, size: 16, ...(q || {}),
      });
    }
  }

  /** The two worlds, side by side, each with the reading its glass earned. */
  _verdictCard(ctx, c, t) {
    const V = W.verdict;
    drawCard(ctx, c, V.x, V.y, V.w, V.h);
    pill(ctx, c, 'one glass, both worlds', V.x + 14, V.y + 20, { bg: c.accent, size: 14, align: 'left' });
    for (const r of [{ id: 'off', y: V.y + 56 }, { id: 'on', y: V.y + 92 }]) {
      const w = this._worlds[r.id];
      const done = this._seen[r.id] != null;
      const live = this.mode === r.id;
      if (live && done) {
        ctx.beginPath();
        ctx.arc(V.x + 22, r.y, 12, 0, Math.PI * 2);
        ctx.fillStyle = c.good;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(V.x + 15, r.y - 1);
        ctx.lineTo(V.x + 21, r.y + 6);
        ctx.lineTo(V.x + 30, r.y - 7);
        ctx.strokeStyle = c.bgDeep;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.fillStyle = done ? c.label : c.labelMuted;
      ctx.font = font(c, done ? 800 : 700, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.id === 'off' ? 'no buffer' : 'with buffer', V.x + 42, r.y);
      if (done) {
        const d = w.ph - PH_NORM;
        ctx.fillStyle = phCol(c, w.ph);
        ctx.font = font(c, 800, 14);
        ctx.fillText(`${d < 0 ? '-' : '+'}${Math.abs(d).toFixed(2)}`, V.x + 152, r.y);
      }
      pill(ctx, c, done ? `pH ${w.shown}` : 'not poured', V.x + V.w - 16, r.y, {
        bg: done ? phCol(c, w.ph) : mix(c.bgSurface, c.stroke, 0.4),
        ink: done ? undefined : c.label, size: 14, align: 'right',
      });
    }
    if (this._verdict >= 0) {
      const cross = (v, col) => {
        const x = phX(v, W.gauge.x, W.gauge.w);
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 9, W.gauge.y + 46);
        ctx.lineTo(x + 9, W.gauge.y + 64);
        ctx.moveTo(x + 9, W.gauge.y + 46);
        ctx.lineTo(x - 9, W.gauge.y + 64);
        ctx.stroke();
        ctx.restore();
      };
      if (this._flask.ph < PH_COMA) cross(PH_COMA, c.warning);
      if (this._flask.ph < PH_DEAD) cross(PH_DEAD, c.bad);
    }
  }

  /** The nails: the swap, magnified, ending at the lungs. */
  _nails(ctx, c, t) {
    const K = LAY.cut;
    ctx.save();
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    rr(ctx, K.x + 3, K.y + 4, K.w, K.h, 11);
    ctx.fill();
    rr(ctx, K.x, K.y, K.w, K.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.s1, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    pill(ctx, c, 'inside the flask', K.x + 16, K.y + 24, { bg: c.accent, size: 14, align: 'left' });
    drawNimbuGlass(ctx, c, { ...CUT_GEO.glass, t, fill: 0.25 });
    pill(ctx, c, 'nimbu pani', CUT_GEO.glass.x, CUT_GEO.glass.y + 22, { bg: c.s2, size: 14 });
    pill(ctx, c, 'H+ + HCO3 \u2192 H2CO3', 452, 150, { bg: c.s1, size: 14 });
    drawLungs(ctx, c, { x: CUT_GEO.vent.x, y: CUT_GEO.vent.y + 34, s: 0.46, t, vent: this._vent });
    pill(ctx, c, 'CO2 out', CUT_GEO.vent.x, CUT_GEO.vent.y - 30, { bg: c.s4, size: 14 });
    this._cut.draw(ctx, c, t);
    pill(ctx, c, `grabbed ${this._cut.grabbed} of ${N_IONS}`, 470, K.y + K.h - 24, {
      bg: this._cut.grabbed === N_IONS ? c.good : c.labelMuted, size: 15,
    });
  }
}
