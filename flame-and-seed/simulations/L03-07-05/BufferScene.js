/**
 * BufferScene - blk-l03-07-05-s02 (observe). Ajji's flask of blood on a bench,
 * with a pH scale beside it. The learner pours in glasses of nimbu pani and
 * watches the reading barely stir, opens the cut-away to watch the hydrogen
 * ions get grabbed, then switches the buffer off and pours one glass.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens     - the flask stands in for blood; the ions are drawn huge; a dose
 *                is scaled to the flask; the liquid is tinted by pH.
 *   1 Buffer on- add a glass, add another, add a minute of breath: 7.40, 7.35,
 *                7.30, and a breath back to 7.40. Confetti when it comes back.
 *   2 Cut-away - open it: four hydrogen ions from the nimbu pani fly into the
 *                bicarbonate pool, and every pool ball they land on turns into
 *                carbonic acid. A counter counts the grabs. The lungs stand at
 *                the end of it, but nothing leaves here: s03's nails beat is
 *                where the carbon dioxide actually goes.
 *   3 Sabotage - switch the buffer off and pour one glass: 7.40 to 3.80, far
 *                past the 7.0 coma line and the 6.8 death line. Confetti on the
 *                cross.
 *
 * Canvas: the pouring glass, the diving marker and the ions in flight are all
 * continuous motion. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, drawWall, drawShelf, rr, mix, lighten, darken, alpha, ellipse } from '../shared/StoryKit.js';
import {
  Flask, Cutaway, LAY, CUT_GEO, PH_NORM, PH_DEAD, PH_COMA, GLASS,
  phCol, phWord, drawFlask, drawPhGauge, phX, drawNimbuGlass, drawLungs, drawLog,
} from './BufferKit.js';

const S_LENS = 0, S_BUFFER = 1, S_CUT = 2, S_SABOTAGE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BUFFER, dwellMs: null }],
  [{ idx: S_CUT, dwellMs: null }],
  [{ idx: S_SABOTAGE, dwellMs: null }],
];

const POUR_S = 0.9;          // one glass takes this long to fall in
const N_IONS = 4;            // hydrogen ions one glass brings

export class BufferScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only pours and grabs move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A flask standing in for blood, with a pH scale beside it. With the buffer on, a glass of nimbu pani moves ' +
    'the reading from 7.40 to 7.35, a second glass to 7.30, and one minute of breath brings it back to 7.40. ' +
    'Open the cut-away and the hydrogen ions the nimbu pani brought are grabbed by bicarbonate ions and become ' +
    'carbonic acid, four for four. Then switch the buffer off: the same one glass drops the reading from 7.40 to ' +
    '3.80, far past the 7.0 coma line and the 6.8 death line.';

  static CONTROLS = [
    { type: 'button', id: 'glass', label: 'Add a glass of nimbu pani' },
    { type: 'button', id: 'breath', label: 'Add a minute of breath' },
    { type: 'button', id: 'off', label: 'The buffer: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'The buffer: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'cut', label: 'Open the cut-away' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._flask = new Flask();
    this._cut = new Cutaway({ box: LAY.cut, lane: CUT_GEO.lane, slots: CUT_GEO.slots, vent: CUT_GEO.vent });
    this._pour = -1;
    this._mark = PH_NORM;
    this._open = false;
    this._log = [];
    this._found = -1;
    this._verdict = -1;
    this._cheered = false;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._flask = new Flask();
    this._pour = -1;
    this._mark = PH_NORM;
    this._open = false;
    this._log = [];
    this._found = -1;
    this._verdict = -1;
    this._cheered = false;
    this.mode = 'on';
    this._cut.reset();
    this.requestUiUpdate?.();
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 7, y - 11); g.lineTo(x - 7, y - 2);
          g.quadraticCurveTo(x - 7, y + 3, x - 13, y + 11);
          g.lineTo(x + 13, y + 11);
          g.quadraticCurveTo(x + 7, y + 3, x + 7, y - 2);
          g.lineTo(x + 7, y - 11);
          g.closePath();
          g.fillStyle = mix(c.bgDeep, c.glass, 0.3);
          g.fill();
          g.fillStyle = c.s4;
          g.fillRect(x - 11, y + 3, 22, 8);
        },
        text: 'the flask stands in for blood',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x - 4, y - 4, 4, 0, Math.PI * 2);
          g.fillStyle = lighten(c.s1, 0.6); g.fill();
        },
        text: 'the ions are drawn huge', sub: 'a real flask holds billions',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 9, y - 12); g.lineTo(x + 9, y - 12); g.lineTo(x + 7, y + 12); g.lineTo(x - 7, y + 12);
          g.closePath();
          g.fillStyle = alpha(c.glass, 0.6); g.fill();
          g.fillStyle = c.s2;
          g.fillRect(x - 8, y - 3, 16, 15);
        },
        text: 'one glass is scaled up', sub: 'against this flask\'s own reserve',
      },
      {
        icon: (g, x, y) => {
          ellipse(g, x, y, 10, 13);
          g.fillStyle = c.s4; g.fill();
          g.beginPath(); g.arc(x - 3, y - 5, 3.5, 0, Math.PI * 2);
          g.fillStyle = lighten(c.s4, 0.6); g.fill();
        },
        text: 'the liquid is tinted by pH', sub: 'real blood does not change colour',
      },
    ];
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_CUT) return id !== 'cut';
    if (this.stage === S_SABOTAGE) return id === 'breath' || id === 'cut';
    return id === 'off' || id === 'on' || id === 'cut';
  }

  isControlDisabled(id) {
    if (id === 'off' || id === 'on') return this._pouring;
    return this._pouring || this._cut.busy;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'glass') this._startPour();
    else if (id === 'breath') this._breath();
    else if (id === 'off' || id === 'on') this._setBuffer(id === 'on');
    else if (id === 'cut') this._openCut();
    this.requestUiUpdate?.();
  }

  get _pouring() { return this._pour >= 0; }

  _startPour() {
    if (this._pouring || this._cut.busy) return;
    if (this.stage === S_CUT) { this._openCut(); return; }
    this._pour = 0;
  }

  _breath() {
    this._flask.breathe();
    this._log.unshift({ text: 'a minute of breath', value: `pH ${this._flask.shown}`, bg: phCol(this.colors, this._flask.ph) });
  }

  _setBuffer(on) {
    this.mode = on ? 'on' : 'off';
    this._flask.setBuffered(on);
    this._pour = -1;
    this._mark = PH_NORM;
    this._log = [];
    this._found = -1;
    this._verdict = -1;
    this._cheered = false;
  }

  _openCut() {
    this._open = true;
    this._cut.reset();
    this._cut.addAcid();
  }

  // -- Pointer -------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._pouring) return;
    const inBox = (b) => p.x > b.x - b.w / 2 - 8 && p.x < b.x + b.w / 2 + 8 && p.y > b.y - b.h - 8 && p.y < b.y + 8;
    if (this.stage === S_SABOTAGE && this.mode === 'on') { this._setBuffer(false); this.requestUiUpdate?.(); return; }
    if (inBox(LAY.glass)) { this._startPour(); return; }
    if (this.stage === S_BUFFER && inBox(LAY.lungs)) { this._breath(); return; }
    if (this.stage === S_CUT) { this._openCut(); return; }
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    if (this._pouring) {
      this._pour += d;
      if (this._pour >= POUR_S) {
        this._pour = -1;
        this._flask.addGlass();
        this._log.unshift({
          text: `glass ${this._flask.glasses} of nimbu pani`, value: `pH ${this._flask.shown}`,
          bg: phCol(this.colors, this._flask.ph),
        });
        if (this.stage === S_CUT) this._cut.addAcid();
      }
    }
    this._cut.update(d);
    const ph = this._flask.ph;
    if (Math.abs(ph - this._mark) > 0.002) this._mark = ph + (this._mark - ph) * Math.exp(-7 * d);
    else this._mark = ph;

    // the breath that undoes the acid: the lungs finishing the job
    if (this.stage === S_BUFFER && this._found < 0 && this._flask.glasses >= 1 && this._flask.breaths >= 1
        && this._flask.ph >= PH_NORM - 0.005) {
      this._found = 0;
      this.celebrate(LAY.flask.x, 240);
    }
    if (this._found >= 0) this._found = Math.min(3, this._found + d);
    if (this.stage === S_SABOTAGE && !this._cheered && this._flask.ph < PH_DEAD) {
      this._cheered = true;
      this._verdict = 0;
      this.celebrate(LAY.flask.x + 60, 250, 30);
    }
    if (this._verdict >= 0) this._verdict = Math.min(3, this._verdict + d);
  }

  busy() {
    if (this._pouring || this._cut.busy) return true;
    return Math.abs(this._flask.ph - this._mark) > 0.002;
  }

  // -- Draw ----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, LAY.bench);

    const ph = this._flask.ph;
    const pouring = this._pouring;
    const shake = pouring ? 1 : 0;
    const mood = this._mood(ph);
    drawFlask(ctx, c, { ...LAY.flask, ph, t, mood, shake });

    if (this.stage === S_LENS) {
      // the Lens card is the whole of this beat: the apparatus behind it, and
      // no labels of its own to read through the dim
      drawNimbuGlass(ctx, c, { ...LAY.glass, t, fill: 0.62 });
      drawLungs(ctx, c, { x: LAY.lungs.x, y: LAY.lungs.y - 6, t });
      return;
    }

    if (this.stage !== S_CUT) {
      drawNimbuGlass(ctx, c, { ...LAY.glass, t, shake, fill: Math.max(0.1, 0.62 - this._flask.glasses * 0.26) });
      const venting = this._cut.venting && this._cut.popped > 0;
      drawLungs(ctx, c, { x: LAY.lungs.x, y: LAY.lungs.y - 6, t, vent: venting ? 1 : 0 });
      pill(ctx, c, 'lungs', LAY.lungs.x, LAY.lungs.y + 22, { bg: c.s4, size: 14 });
    }

    if (this.stage === S_CUT) {
      if (this._open) this._cutAway(ctx, c, t);
      else this._closedCut(ctx, c, t);
    }
    else {
      drawLog(ctx, c, this._log);
      drawPhGauge(ctx, c, { ph, mark: this._mark });
    }
    if (this.stage === S_SABOTAGE) this._sabotageChips(ctx, c, t);
    if (this.stage === S_BUFFER || this.stage === S_SABOTAGE) this._benchChips(ctx, c, t);

    const word = phWord(ph);
    const q = popAt(this.age, 0.1);
    pill(ctx, c, word, LAY.flask.x, 122, { bg: phCol(c, ph), size: 15, ...(q || {}) });
    pill(ctx, c, `pH ${this._flask.shown}`, LAY.flask.x, 162, { bg: phCol(c, ph), size: 26, display: true, ...(popAt(this.age, 0.25) || {}) });
  }

  _mood(ph) {
    if (ph < PH_DEAD) return 'dead';
    if (ph < PH_NORM - 0.06) return 'worry';
    if (this._found >= 0) return 'happy';
    return 'ok';
  }

  /** Chips over the bench on the two reading beats. */
  _benchChips(ctx, c, t) {
    const on = this.mode === 'on';
    pill(ctx, c, on ? 'the buffer is on' : 'the buffer is off', 16, 28, { bg: on ? c.good : c.bad, size: 15, align: 'left' });
    const dose = this._flask.glasses;
    if (this.stage === S_BUFFER) {
      if (dose === 0) pill(ctx, c, 'tap the glass, or add one', 340, LAY.hint.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      else if (!this._flask.breaths) pill(ctx, c, 'add another, then breathe', 340, LAY.hint.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this._found >= 0 && this.stage === S_BUFFER) {
      const q = popAt(this._found, 0.05);
      pill(ctx, c, `one breath: back to ${this._flask.shown}`, 340, LAY.hint.y, { bg: c.good, size: 16, ...(q || {}) });
    }
    if (this.stage === S_SABOTAGE) {
      if (on) pill(ctx, c, 'switch the buffer off, then pour', 340, LAY.hint.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      else if (dose === 0) pill(ctx, c, 'now one glass', 340, LAY.hint.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this._flask.glasses > 0 && this.stage === S_BUFFER) {
      pill(ctx, c, `soaked up: ${(this._flask.glasses * GLASS).toFixed(2)}`, 16, 66, { bg: c.s1, size: 14, align: 'left' });
    }
  }

  /** The cut-away, once the learner has opened it. */
  _cutAway(ctx, c, t) {
    const K = LAY.cut;
    const ph = this._flask.ph;
    ctx.save();
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    rr(ctx, K.x + 3, K.y + 4, K.w, K.h, 11);
    ctx.fill();
    rr(ctx, K.x, K.y, K.w, K.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.accent, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    pill(ctx, c, 'inside the flask', K.x + 16, K.y + 24, { bg: c.accent, size: 14, align: 'left' });
    leader(ctx, K.x, K.y + 150, LAY.flask.x + LAY.flask.w / 2 - 10, 320, alpha(c.accent, 0.7), 0.9);
    pill(ctx, c, phWord(ph), LAY.flask.x, 122, { bg: phCol(c, ph), size: 15 });
    pill(ctx, c, `pH ${this._flask.shown}`, LAY.flask.x, 162, { bg: phCol(c, ph), size: 26, display: true });

    drawNimbuGlass(ctx, c, { ...CUT_GEO.glass, t, shake: this._pouring ? 1 : 0 });
    pill(ctx, c, 'nimbu pani', CUT_GEO.glass.x, CUT_GEO.glass.y + 22, { bg: c.s2, size: 14 });
    pill(ctx, c, 'H+ + HCO3 \u2192 H2CO3', 452, 150, { bg: c.s1, size: 14 });

    // the lungs: nothing has left through them on this beat, so the chip names
    // the organ and stops there. The exit is drawn where it happens, on s03.
    drawLungs(ctx, c, { x: CUT_GEO.vent.x, y: CUT_GEO.vent.y + 34, s: 0.46, t, vent: 0 });
    pill(ctx, c, 'the lungs', CUT_GEO.vent.x, CUT_GEO.vent.y - 30, { bg: c.s4, size: 14 });

    this._cut.draw(ctx, c, t);

    const n = this._cut.grabbed;
    pill(ctx, c, `grabbed ${n} of ${N_IONS}`, 470, K.y + K.h - 24, {
      bg: n === N_IONS ? c.good : c.labelMuted, size: 15,
    });
    if (n === N_IONS && this._cut.ready) {
      const q = popAt(this.age, 0.1);
      pill(ctx, c, 'all four taken up', 556, K.y + K.h - 58, { bg: c.good, size: 15, ...(q || {}) });
    }
  }

  /** The closed cut-away, before the learner opens it. */
  _closedCut(ctx, c, t) {
    const K = LAY.cut;
    ctx.save();
    ctx.strokeStyle = alpha(c.accent, 0.65);
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    rr(ctx, K.x, K.y, K.w, K.h, 11);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    pill(ctx, c, 'the cut-away is shut', K.x + K.w / 2, K.y + K.h / 2 - 12, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'open it to see the swap', K.x + K.w / 2, K.y + K.h / 2 + 24, {
      bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
    });
  }

  /** The two verdicts the sabotage beat earns. */
  _sabotageChips(ctx, c, t) {
    const ph = this._flask.ph;
    const G = LAY.gauge;
    const cross = (v, word, col) => {
      const x = phX(v, G.x, G.w);
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 9, G.y + 46);
      ctx.lineTo(x + 9, G.y + 64);
      ctx.moveTo(x + 9, G.y + 46);
      ctx.lineTo(x - 9, G.y + 64);
      ctx.stroke();
      ctx.restore();
    };
    if (ph < PH_COMA) cross(PH_COMA, 'coma', c.warning);
    if (ph < PH_DEAD) cross(PH_DEAD, 'dead', c.bad);
    if (this._verdict >= 0) {
      const q = popAt(this._verdict, 0.15);
      pill(ctx, c, 'past 7.0, past 6.8', G.x + G.w / 2, G.y + G.h + 28, { bg: c.bad, size: 15, ...(q || {}) });
    }
    if (!this._flask.buffered) pill(ctx, c, 'nothing left to take them up', LAY.flask.x, 196, { bg: c.bad, size: 14 });
  }
}
