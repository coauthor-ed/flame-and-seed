/**
 * BurnOMeterScene - blk-l04-02-03-s03 (observe). Ajji's Burn-o-meter: one gram of
 * a chosen fuel under a real cup of 250 g of water. Watch the water warm, read
 * the heat per gram and the average score of the fuel's carbons, and plot the
 * heat per gram against that score.
 *
 * Beats (five paragraphs, splitSteps() counts 5):
 *   0 Lens      - the burn is 150x faster than life; the heat is read from the
 *                 water's rise; the carbon's score is the Book III rule.
 *   1 Wax       - wax is on the spoon. Burn it, read both numbers.
 *   2 Sugar     - sugar instead. Same two numbers.
 *   3 Charcoal  - charcoal instead. Same two numbers.
 *   4 Plot      - every fuel is on the table now: burn methane, spirit alcohol
 *                 and carbon monoxide, and the plot fills in.
 *
 * Canvas: the flame, the warming water and the filling plot are continuous
 * motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawWall, drawShelf, drawFlame, drawClockIcon, font, mix, alpha, lighten, rr,
} from '../shared/StoryKit.js';
import {
  FUELS, fuelById, fallOf, riseOf, endTemp, fuelCol, drawCup, drawFuel, drawLadder,
  drawPlot, drawCardBox, drawTherm, pop, kjText, T0, SCORE_TOP, KJ_MAX,
} from './BurnOKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_WAX = 1, S_SUGAR = 2, S_CHARCOAL = 3, S_PLOT = 4;
const BEAT_FUEL = { 1: 'wax', 2: 'sugar', 3: 'charcoal', 4: 'wax' };
/** The six the lesson's own beats ask for; octane is on the shelf but not in the plot's brief. */
const LESSON_FUELS = ['wax', 'sugar', 'charcoal', 'methane', 'spirit', 'co'];

// The apparatus, in design coordinates.
const CUP = { x: 76, y: 62, w: 168, h: 122 };
const HOLDER = { x: 160, y: 236 };
const SHELF_Y = 282;
const CARD = { x: 16, y: 298, w: 320, h: 202 };
const LAD = { x0: 56, x1: 228, y: 372, h: 14 };
const PLOT = { x: 348, y: 30, w: 316, h: 460 };
const BOX = { x0: 382, x1: 638, y0: 100, y1: 420 };

export class BurnOMeterScene extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static CONTINUOUS = false;   // comes to rest: see busy()
  static ARIA_LABEL =
    'A burn-o-meter: one gram of fuel is burned under a cup holding 250 grams of water, and the heat is read from ' +
    'how far the water warms. Wax gives about 46 kilojoules per gram and its carbons sit at about minus 2; sugar ' +
    'gives about 16 and sits at 0; charcoal gives about 33 and sits at 0. Methane sits lowest, at minus 4, and gives ' +
    'about 55. So among fuels that are nothing but carbon and hydrogen, the lower the carbon starts on the scoreboard, ' +
    'the further it falls to plus 4, and the more heat per gram it gives. Spirit alcohol is the exception the plot shows: ' +
    'it sits low and still gives only about 30, because the oxygen it carries is mass that cannot fall.';

  static CONTROLS = [
    {
      type: 'select', id: 'fuel', label: 'Molecule:', options: [
        { value: 'wax', label: 'wax' },
        { value: 'octane', label: 'octane' },
        { value: 'methane', label: 'methane' },
        { value: 'charcoal', label: 'charcoal' },
        { value: 'sugar', label: 'sugar' },
        { value: 'spirit', label: 'spirit alcohol' },
        { value: 'co', label: 'carbon monoxide' },
      ],
    },
    { type: 'button', id: 'burn', label: 'Burn one gram' },
  ];

  constructor(container, config) {
    super(container, config);
    this._fuel = 'wax';
    this._phase = 'idle';
    this._rt = 0;
    this._lit = 0;
    this._walk = 0;
    this._temp = T0;
    this._shown = T0;
    this._hold = 0;
    this._pts = new Map();     // id -> age, for the plot's pop
    this._read = null;         // { id } once a fuel has been burnt
    this._verdictAge = -1;
    this._done = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y, t) => { drawClockIcon(g, c, x, y, t); },
        text: 'burns: 150\u00d7 faster than life', sub: '1 g: 4 s here, 10 min for real',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 16, y - 13, 32, 26, 7);
          g.fillStyle = c.water;
          g.fill();
          rr(g, x - 16, y - 16, 32, 6, 3);
          g.fillStyle = lighten(c.water, 0.4);
          g.fill();
        },
        text: 'heat from the water\u2019s rise', sub: '250 g of water, nothing lost to the air',
      },
      {
        icon: (g, x, y) => {
          g.fillStyle = c.raised;
          rr(g, x - 18, y - 5, 36, 10, 5);
          g.fill();
          g.beginPath(); g.arc(x + 18, y - 12, 7, 0, Math.PI * 2);
          g.fillStyle = c.flame;
          g.fill();
        },
        text: 'score: the Book III rule', sub: 'the average score of the carbons',
      },
    ];
  }

  enter(stage) {
    // Every beat owns a fuel, including the plot beat, so the spoon is the same
    // whether the learner walked here or mounted straight onto it. Falling back
    // to "whatever was there" left a walked-to plot beat holding charcoal.
    this._fuel = BEAT_FUEL[stage] ?? BEAT_FUEL[S_PLOT];
    this._phase = 'idle';
    this._rt = 0;
    this._lit = 0;
    this._walk = 0;
    this._temp = T0;
    this._shown = T0;
    this._hold = 0;
    this._read = null;
    this._verdictAge = -1;
    this._done = false;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._isBurning(); }
  getControlValue(id) { return id === 'fuel' ? this._fuel : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'fuel') this._pick(value);
    else if (id === 'burn') this._run();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage < S_WAX || this._isBurning()) return;
    if (p.x > 56 && p.x < 250 && p.y > 186 && p.y < 268) this._run();
  }

  // -- the model -------------------------------------------------------------------------

  _isBurning() { return this._phase === 'light' || this._phase === 'burn' || this._phase === 'end'; }

  _pick(id) {
    if (this._isBurning() || !FUELS.some((f) => f.id === id)) return;
    this._fuel = id;
    this._phase = 'idle';
    this._rt = 0;
    this._lit = 0;
    this._walk = 0;
    this._temp = T0;
    this._shown = T0;
    this._read = null;
  }

  _run() {
    if (this._isBurning()) return;
    this._phase = 'light';
    this._rt = 0;
    this._walk = 0;
    this._read = null;
  }

  _fuelNow() { return fuelById(this._fuel); }

  _step(d) {
    if (!this._isBurning()) { this._lit = Math.max(0, this._lit - d * 2.5); return; }
    this._rt += d;
    const f = this._fuelNow();
    if (this._phase === 'light') {
      this._lit = 0.32 * Math.min(1, this._rt / 0.55);
      if (this._rt >= 0.55) { this._rt -= 0.55; this._phase = 'burn'; }
    } else if (this._phase === 'burn') {
      const u = Math.min(1, this._rt / 3.4);
      this._walk = u;
      this._temp = T0 + riseOf(f) * (u * u * (3 - 2 * u));
      if (this._rt >= 3.4) { this._rt -= 3.4; this._phase = 'end'; this._temp = endTemp(f); this._landed(f); }
    } else {
      this._lit = Math.max(0, this._lit * (1 - d * 2.2));
      if (this._rt >= 0.9) { this._rt -= 0.9; this._phase = 'done'; this._lit = 0; }
    }
    this._hold -= d;
    if (this._hold <= 0) { this._shown = Math.round(this._temp); this._hold = 0.5; }
  }

  /** The burn is over: keep the reading and drop a point on the plot. */
  _landed(f) {
    this._read = { id: f.id, kj: f.kj, temp: Math.round(endTemp(f)) };
    this._verdictAge = this.age;
    if (!this._pts.has(f.id)) this._pts.set(f.id, 0);
    if (this._allIn() && !this._done) {
      this._done = true;
      this.celebrate(510, 250, 30);
    }
  }

  _allIn() { return LESSON_FUELS.every((id) => this._pts.has(id)); }

  update(d) {
    this._step(d);
    for (const [k, v] of [...this._pts]) if (v < 1.2) this._pts.set(k, v + d);
  }

  busy() { return this._isBurning(); }

  // -- the picture -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._apparatus(ctx, c, t);
    drawShelf(ctx, c, 16, 336, SHELF_Y);
    this._reading(ctx, c, t);
    this._plotCard(ctx, c, t);
    if (this.stage === S_LENS) return;
    if (this._plotHint() && this._pts.size) { /* the plot card asks for the rest */ }
  }

  /** Beat 4 asks for the rest of the shelf; the chip sits in the plot's title row. */
  _plotHint() { return this.stage === S_PLOT && !this._allIn(); }

  _apparatus(ctx, c, t) {
    const f = this._fuelNow();
    const hot = Math.max(0, Math.min(1, (this._temp - T0) / 55));
    const q = popAt(this.age, 0.25);
    if (q) pill(ctx, c, f.label, 16, 42, { bg: c.labelMuted, size: 15, align: 'left', ...q });
    drawCup(ctx, c, CUP.x, CUP.y, CUP.w, CUP.h, 0.62, hot, t);
    const hotCol = mix(c.water, c.bad, hot);
    drawTherm(ctx, c, 262, 64, 116, Math.max(0, Math.min(1, (this._shown - T0) / 60)), hotCol);
    pill(ctx, c, `${this._shown} \u00b0C`, 310, 200, { bg: c.broth, size: 16 });
    if (this._phase === 'light' || this._phase === 'burn' || this._phase === 'end') {
      if (f.kind === 'spoon') drawFlame(ctx, c, HOLDER.x - 2, HOLDER.y - 10, 0.85 * Math.max(0.35, this._lit + 0.65), t);
      // Heat shimmer between the flame and the cup.
      if (this._lit > 0.02) {
        ctx.save();
        ctx.globalAlpha = this._lit * 0.7;
        for (let i = 0; i < 3; i++) {
          const x = CUP.x + 34 + i * 36;
          const u = (t * 1.5 + i * 0.4) % 1;
          ctx.beginPath();
          ctx.moveTo(x, 186 - u * 8);
          ctx.quadraticCurveTo(x + 5, 190 - u * 12, x, 196 - u * 18);
          ctx.strokeStyle = lighten(c.flame, 0.3);
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    drawFuel(ctx, c, f, HOLDER.x, HOLDER.y, t, { lit: this._lit });
    const q2 = popAt(this.age, 0.55);
    if (q2) pill(ctx, c, f.label, HOLDER.x, 262, { bg: c.labelMuted, size: 14, ...q2 });
    pill(ctx, c, '1.0 g', 334, HOLDER.y, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  _reading(ctx, c, t) {
    const f = this._fuelNow();
    drawCardBox(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    if (this._read && this._read.id === f.id) {
      pop(ctx, c, `${kjText(this._read.kj)} kJ per gram`, 30, 320, c.good, this._verdictAge, 0, { size: 15, align: 'left' });
      pop(ctx, c, `falls ${fallOf(f).toFixed(1)}`, 322, 320, c.accent, this._verdictAge, 0.25, { size: 15, align: 'right' });
    } else if (!this._isBurning()) {
      const p = popAt(this.age, 0.4);
      if (p) pill(ctx, c, 'burn one gram', 30, 320, { bg: c.accent, size: 15, align: 'left', ...p });
    }
    const walk = this._isBurning() ? this._walk : (this._read && this._read.id === f.id ? 1 : 0);
    const now = this._isBurning() ? null : walk >= 0.999 ? SCORE_TOP : f.score;
    drawLadder(ctx, c, {
      x0: LAD.x0, x1: LAD.x1, y: LAD.y, h: LAD.h, at: f.score, from: f.score, k: walk,
      tickY: 406, now, nowSize: 17,
    });
    // The fall, with its number, in a bar under the track.
    const bx = LAD.x0 + 4, bw = LAD.x1 - LAD.x0 - 8;
    rr(ctx, bx, 428, bw, 26, 9);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
    ctx.fill();
    const w2 = Math.max(0, bw * walk);
    if (w2 > 4) {
      rr(ctx, bx, 428, w2, 26, 9);
      ctx.fillStyle = c.flame;
      ctx.fill();
      rr(ctx, bx, 428, w2, 9, 5);
      ctx.fillStyle = alpha(lighten(c.flame, 0.45), 0.7);
      ctx.fill();
    }
    if (walk > 0.02) {
      const cx = bx + w2 / 2;
      if (walk > 0.45) pill(ctx, c, `${fallOf(f).toFixed(1)}`, Math.max(28, Math.min(300, cx)), 441, { bg: c.flame, size: 16, display: true });
    }
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('carbon\u2019s score', (LAD.x0 + LAD.x1) / 2, 480);
  }

  _plotCard(ctx, c, t) {
    drawCardBox(ctx, c, PLOT.x, PLOT.y, PLOT.w, PLOT.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('plot', PLOT.x + 14, 48);
    ctx.textAlign = 'right';
    ctx.fillText('burnt', 572, 48);
    ctx.textAlign = 'left';
    if (this._plotHint()) {
      const left = LESSON_FUELS.filter((id) => !this._pts.has(id)).length;
      pill(ctx, c, `${left} to burn`, 462, 48, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(this.clock * 5) });
    }
    FUELS.forEach((f, i) => {
      const x = 586 + i * 10;
      ctx.beginPath();
      ctx.arc(x, 48, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = this._pts.has(f.id) ? fuelCol(c, f) : c.raised;
      ctx.fill();
    });
    pill(ctx, c, 'kJ per gram', PLOT.x + 14, 84, { bg: c.labelMuted, size: 14, align: 'left' });
    const pts = [...this._pts.entries()].map(([id, age]) => ({ fuel: fuelById(id), age }));
    const ghosts = FUELS.filter((f) => !this._pts.has(f.id));
    drawPlot(ctx, c, BOX, pts, { ghosts, pad: 12 });
    for (const k of [20, 40, 60]) {
      const y = BOX.y1 - (k / KJ_MAX) * (BOX.y1 - BOX.y0);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(k), 656, y);
    }
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.fillText('carbon\u2019s score', (BOX.x0 + BOX.x1) / 2, 464);
  }
}

