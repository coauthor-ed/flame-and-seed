/**
 * CalvinLollipopScene-labelled - blk-l05-10-03-s03 (explain). The order the
 * labelled carbon turns up in: the paper on the left darkens spot by spot as
 * the clock runs, the wheel on the right lights its five stages in the same
 * order, and closing the ring names the thing. Then the lights go out and the
 * wheel stops, and the uphill beat splits the bill for one G3P into the two
 * parts it is actually paid in.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Two s   - one spot: a three-carbon piece with a phosphate, straight out
 *               of RuBisCO's pocket. Held at the two seconds the paragraph
 *               names; the next beat, or "Run the clock again", runs the minute.
 *   1 Later   - the clock runs on from two seconds: G3P at 5 s, the acceptor at
 *               10, the sugars at 30, starch at 60.
 *   2 Wheel   - the order of the spots is the order of the wheel; the ring
 *               closes. 1950 to 1961.
 *   3 Dark    - lights off: no new ATP and no new NADPH, so the wheel stops.
 *   4 Uphill  - every step is uphill and every step is paid for.
 *   5 Third   - the whole order again, ticked; the third isotope of five.
 *
 * Canvas: the solvent climbing the paper, the label riding the wheel and the
 * coins draining are motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, font, drawCard, mix, alpha, darken } from '../shared/StoryKit.js';
import { drawWall, drawSunbeam } from '../shared/StoryKit.js';
import {
  SPOTS, TIMES, N_SPOTS, drawSun, drawRing, drawStrip, drawCoinRow, paperOf, inkOf,
} from './CalvinKit.js';

const S_TWO = 0, S_LATER = 1, S_WHEEL = 2, S_DARK = 3, S_UPHILL = 4, S_THIRD = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_LATER, dwellMs: null }],
  [{ idx: S_WHEEL, dwellMs: null }],
  [{ idx: S_DARK, dwellMs: null }],
  [{ idx: S_UPHILL, dwellMs: null }],
  [{ idx: S_THIRD, dwellMs: null }],
];

const TAU = Math.PI * 2;
/** 60 s of the slide, compressed; the chip on the floor says so. */
const RATE = 6;
const X = {
  strip: { x: 40, y: 96, w: 130, h: 294 },
  spotY: [134, 190, 246, 302, 358],
  spotX: 105,
  nameX: 210,
  ring: { x: 404, y: 210, r: 86 },
  panel: { x: 512, y: 110, w: 152, h: 200 },
  sun: { x: 596, y: 62, r: 18 },
  side: 532,
};
/**
 * The bill for one G3P, in the two parts it is actually paid in. Of the nine
 * ATP and six NADPH, six ATP and all six NADPH reduce the three-carbon pieces
 * to G3P, and the last three ATP rebuild the acceptor. Bar height counts the
 * coins that part spends, 12 against 3, which is why the second is a quarter of
 * the first.
 */
const BARS = {
  x0: 44, w: 170, gap: 36, base: 500, hs: [44, 11],
  rows: [
    { name: 'reduction', cost: '6 ATP + 6 NADPH' },
    { name: 'regeneration', cost: '3 ATP' },
  ],
};

export class CalvinLollipopSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The order the labelled carbon appears in. The paper on the left darkens one spot at two seconds: a ' +
    'three-carbon piece with a phosphate, straight out of RuBisCO\'s pocket. G3P at five seconds; the five-carbon ' +
    'acceptor at ten, which means the label has gone round the wheel; the sugars at thirty; starch at sixty. The ' +
    'wheel on the right lights its five stages in the same order, and closing the ring is Calvin\'s wheel, 1950 to ' +
    '1961. With the lights off, ATP and NADPH stop being filled and the wheel stops inside a minute. Every step is ' +
    'uphill and every step is paid for: nine ATP and six NADPH for each G3P.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run the clock again' },
    { type: 'button', id: 'lightsOn', label: 'Lights: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'lightsOff', label: 'Lights: OFF', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'lightsOn';
    this._sec = 0;
    this._playing = false;
    this._dark = SPOTS.map(() => 0);
    this._angle = 0;
    this._coins = 6;
    this._foundAge = -1;
    this._settling = false;
    this._shownSec = 0;
    this._spinning = false;
    this._turning = false;
  }

  /** Lights on? The dial, not the coins: the dark beat opens with them off. */
  get _lit() { return this.mode === 'lightsOn'; }

  enter(stage) {
    this._foundAge = -1;
    this._settling = false;
    this._coins = 6;
    // The ring's rotation is the wheel turning, not a count the learner reads.
    // It is rewound on every beat, so a learner who walked here and one who
    // opened here both find the wheel standing where that beat says it stands.
    this._angle = 0;
    this._spinning = false;
    this._turning = false;
    if (stage === S_DARK) {
      this.mode = 'lightsOff';
      this._sec = TIMES[N_SPOTS - 1];
      this._playing = false;
    } else {
      this.mode = 'lightsOn';
      // The clock only ever runs forward. Beat 0 holds the two-second state its
      // own paragraph describes (one dark spot) and beat 1 runs on from there to
      // the end of the minute. A learner who ran the minute on beat 0 arrives
      // at a finished clock, and the paper is never wound back.
      if (stage === S_LATER) this._sec = Math.max(TIMES[0], this._sec);
      else if (stage === S_TWO) this._sec = TIMES[0];
      else this._sec = TIMES[N_SPOTS - 1];
      this._playing = stage === S_LATER && this._sec < TIMES[N_SPOTS - 1];
    }
    this._dark = SPOTS.map((s) => (this._sec >= s.at ? 1 : 0));
    this._shownSec = Math.floor(this._sec);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._sec = 0;
      this._playing = true;
      this._coins = 6;
      this._dark = SPOTS.map(() => 0);
      this._foundAge = -1;
      this._settling = false;
    } else {
      this.mode = id;
      if (this._lit) this._coins = 6;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._playing) {
      this._sec = Math.min(TIMES[N_SPOTS - 1], this._sec + d * RATE);
      if (this._sec >= TIMES[N_SPOTS - 1]) this._playing = false;
    }
    // the light reactions fill the coins; in the dark they run out in four seconds
    if (this._lit) this._coins = Math.min(6, this._coins + d * 1.5);
    else this._coins = Math.max(0, this._coins - d * 1.5);
    // the ring turns while the clock runs, and coasts down as the coins go
    this._spinning = this._playing || (!this._lit && this._coins > 0);
    this._angle += d * 0.8 * (this._spinning ? 1 : 0);
    let moving = false;
    for (let i = 0; i < N_SPOTS; i++) {
      const goal = this._sec >= SPOTS[i].at ? 1 : 0;
      const diff = goal - this._dark[i];
      if (Math.abs(diff) < 0.02) this._dark[i] = goal;
      else { this._dark[i] += diff * Math.min(1, d * 5); moving = true; }
    }
    this._settling = moving;
    this._turning = this._spinning;
    if (this.stage === S_WHEEL && this._foundAge < 0 && this.age > 0.9) {
      this._foundAge = 0;
      this.celebrate(X.ring.x, X.ring.y, 30);
    }
    if (this._foundAge >= 0) this._foundAge += d;
    if (this._sec - this._shownSec >= 1) this._shownSec = Math.floor(this._sec);
  }

  busy() {
    if (this._playing || this._settling) return true;
    if (this.stage === S_WHEEL && this._foundAge < 0) return true;
    if (this.stage === S_DARK && !this._lit && this._coins > 0.02) return true;
    if (this._turning) return true;
    if (this.stage === S_UPHILL && this.age < 2.4) return true;
    if (this._foundAge >= 0 && this._foundAge < 1.4) return true;
    return false;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this._lit) drawSunbeam(ctx, c, X.sun.x - 12, X.sun.x + 12, X.ring.x - 70, X.ring.x + 70, 82, 300, 0.8);
    drawSun(ctx, c, t, this._lit, X.sun);
    drawStrip(ctx, c, t, {
      dark: this._dark,
      box: X.strip,
      spotY: X.spotY,
      spotX: X.spotX,
      // The solvent leads the spots: each sample was run to the top of the
      // strip before it was developed, so no compound is ever visualised above
      // a front that has not reached it.
      front: Math.min(1, this._sec / TIMES[0]),
    });
    this._drawNames(ctx, c, t);
    this._drawWheel(ctx, c, t);
    this._drawPanel(ctx, c, t);
    if (this.stage === S_UPHILL) this._drawBars(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  // -- pieces -----------------------------------------------------------------------

  _drawNames(ctx, c, t) {
    const numbered = this.stage >= S_WHEEL;
    for (let i = 0; i < N_SPOTS; i++) {
      if (this._dark[i] < 0.5) continue;
      const y = X.spotY[i];
      if (numbered) {
        pill(ctx, c, String(i + 1), X.nameX - 32, y, { bg: this.stage === S_THIRD ? c.good : c.accent, size: 14 });
      }
      ctx.beginPath();
      ctx.arc(X.nameX - 10, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = mix(paperOf(c), inkOf(c), 0.75);
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(SPOTS[i].name, X.nameX, y);
    }
  }

  _drawWheel(ctx, c, t) {
    const R = X.ring;
    drawRing(ctx, c, R.x, R.y, R.r, {
      angle: this._angle, lit: this._dark, dim: !this._lit, numbers: true, label: this._lit,
    });
    if (this.stage >= S_WHEEL) {
      // the gap in the circle closes: the order of the spots is now a cycle
      ctx.beginPath();
      ctx.arc(R.x, R.y, R.r, TAU - 1.0, -1.5, true);
      ctx.strokeStyle = mix(c.bgDeep, c.warning, 0.5);
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    drawCoinRow(ctx, c, R.x - 30, R.y + 32, Math.round(this._coins), this._lit);
    if (this.stage >= S_UPHILL) {
      // The store, not the bill: the bars carry what one G3P costs, so this row
      // must not read as that budget.
      pill(ctx, c, 'in the store', R.x, R.y + 120, { bg: this._coins > 0.5 ? c.labelMuted : c.warning, size: 14 });
    }
  }

  _drawPanel(ctx, c, t) {
    const P = X.panel;
    drawCard(ctx, c, P.x, P.y, P.w, P.h);
    pill(ctx, c, 'scene clock', P.x + P.w / 2, P.y + 20, { bg: c.labelMuted, size: 14 });
    for (let k = 0; k < N_SPOTS; k++) {
      const y = P.y + 50 + k * 32;
      const done = this._sec >= TIMES[k];
      pill(ctx, c, `${TIMES[k]} s`, P.x + 28, y, { bg: done ? c.accent : c.labelMuted, size: 14 });
      ctx.fillStyle = done ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(done ? SPOTS[k].name : '- - -', P.x + 58, y);
    }
  }

  _drawBars(ctx, c, t) {
    const B = BARS;
    for (let i = 0; i < B.rows.length; i++) {
      const x = B.x0 + i * (B.w + B.gap);
      const row = B.rows[i];
      const h = B.hs[i] * Math.max(0, Math.min(1, (this.age - 0.3 - i * 0.5) / 0.6));
      rr(ctx, x, B.base - h + 4, B.w, Math.max(1, h), 7);
      ctx.fillStyle = darken(c.s3, 0.3);
      ctx.fill();
      rr(ctx, x, B.base - h, B.w, Math.max(1, h), 7);
      ctx.fillStyle = mix(c.bgSurface, c.s3, 0.42 + 0.1 * i);
      ctx.fill();
      if (h < 4) continue;
      // The two lines naming the part, above the bar, in the order the eye reads
      // them: which step, then what it costs. 44 and 14 keep the two chips from
      // touching (a chip is its text plus 13px, so centres want 30 between).
      const p = popAt(this.age, 0.9 + i * 0.5);
      if (!p) continue;
      pill(ctx, c, row.name, x + B.w / 2, B.base - h - 44, { bg: c.labelMuted, size: 14, ...p });
      pill(ctx, c, row.cost, x + B.w / 2, B.base - h - 14, { bg: c.s2, size: 15, ...p });
    }
    ctx.beginPath();
    ctx.moveTo(B.x0 - 6, B.base + 0.5);
    ctx.lineTo(B.x0 + B.rows.length * (B.w + B.gap) - B.gap + 6, B.base + 0.5);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  _drawChips(ctx, c, t) {
    const st = this.stage;
    pill(ctx, c, this._lit ? 'lights on' : 'lights off', 16, 28, {
      bg: this._lit ? c.warning : c.labelMuted, size: 15, align: 'left',
    });
    pill(ctx, c, `${this._shownSec} s`, 200, 28, { bg: c.s2, size: 16, display: true });
    pill(ctx, c, '60 s in 10 s here', 400, 28, { bg: c.labelMuted, size: 14, align: 'right' });
    if (this._playing) pill(ctx, c, 'the clock is running', 616, 28, { bg: c.accent, size: 14, align: 'right' });

    if (st <= S_LATER) {
      pill(ctx, c, 'the paper', X.spotX, 414, { bg: c.labelMuted, size: 14 });
      let last = -1;
      for (let i = 0; i < N_SPOTS; i++) if (this._dark[i] > 0.5) last = i;
      if (last >= 0 && last < N_SPOTS - 1 && SPOTS[last].note) {
        const p = popAt(this.age, 0.4 + last * 0.4);
        if (p) pill(ctx, c, SPOTS[last].note, X.side, 452, { bg: c.s3, size: 15, ...p });
      }
    }
    if (st === S_WHEEL) {
      const p = popAt(this._foundAge, 0);
      if (p) pill(ctx, c, 'the order of the spots is the wheel', X.ring.x, 410, { bg: c.good, size: 15, ...p });
      const q = popAt(this.age, 1.5);
      if (q) pill(ctx, c, '1950 - 10 years - 1961', X.ring.x, 444, { bg: c.labelMuted, size: 15, ...q });
    }
    if (st === S_DARK) {
      pill(ctx, c, 'lights off', X.ring.x, 410, { bg: c.warning, size: 15 });
      const p = popAt(this.age, 0.6);
      if (p) pill(ctx, c, 'no new ATP, no new NADPH', X.ring.x, 444, { bg: c.s5, size: 15, ...p });
      if (this._coins <= 0.05) {
        const q = popAt(this.age, 1.7);
        if (q) pill(ctx, c, 'the wheel stops', X.ring.x, 478, { bg: c.bad, size: 15, ...q });
      }
    }
    if (st === S_UPHILL) {
      pill(ctx, c, 'every step is uphill', X.side, 452, { bg: c.s3, size: 15 });
      const p = popAt(this.age, 1.0);
      if (p) pill(ctx, c, '9 ATP + 6 NADPH per G3P', X.side, 484, { bg: c.s2, size: 15, ...p });
    }
    if (st === S_THIRD) {
      pill(ctx, c, 'order of appearance = the wheel', 500, 452, { bg: c.good, size: 14 });
      const p = popAt(this.age, 0.9);
      if (p) pill(ctx, c, 'isotope 3 of 5', 500, 484, { bg: c.s5, size: 15, ...p });
    }
  }
}
