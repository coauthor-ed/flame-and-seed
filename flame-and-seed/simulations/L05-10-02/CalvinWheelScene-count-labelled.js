/**
 * CalvinWheelScene-count-labelled - blk-l05-10-02-s03 (explain). Replay the
 * counting the observe slide did, one paragraph at a time: the ledger of three
 * turns (three in, fifteen back, three out), what the leaving piece is and what
 * it becomes, what each turn costs, and the whole sum in one line.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Ledger  - the three turns run and balance: 3 carbon dioxide in, 6 pieces
 *               of 18 carbons, 15 of them back into three acceptors, 1 left.
 *   1 G3P     - the piece that leaves is G3P, half a glucose; two of them join
 *               into one glucose, and G3P is the start of sucrose, starch,
 *               cellulose, fatty acids and amino acids.
 *   2 Cost    - what a turn costs: 3 ATP and 2 NADPH at the two marked points,
 *               and the three new carbons walking from +4 to a zero average.
 *   3 Sum     - the whole sum on one strip: three in, fifteen back, one G3P
 *               out, nine ATP and six NADPH spent.
 *
 * Canvas: the wheel turning, pieces travelling and tokens flying to the two
 * spend points is motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader, mix, rr, font, darken, lighten, outBack } from '../shared/StoryKit.js';
import {
  CalvinWheel, drawWorld, drawBackdrop, drawStrip, drawPiece, drawAtpCoin, drawNadph,
  POCKET, BASKET, TOP, ATP_IN, NADPH_IN, GATE_ATP, GATE_NADPH, ATP_PER_TURN, NADPH_PER_TURN,
} from './CalvinWheelKit.js';

const lerp = (a, b, u) => a + (b - a) * u;
const S_LEDGER = 0, S_G3P = 1, S_COST = 2, S_SUM = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LEDGER, dwellMs: null }],
  [{ idx: S_G3P, dwellMs: null }],
  [{ idx: S_COST, dwellMs: null }],
  [{ idx: S_SUM, dwellMs: null }],
];
const FLY = 0.8;              // how long the tokens take to reach the gate
const JOIN = 1.5;             // the whole join-two-G3P move
const FAMILIES = ['glucose', 'sucrose', 'starch', 'cellulose', 'fatty acids', 'amino acids'];

export class CalvinWheelSceneCountLabelled extends StoryScene {
  static CONTINUOUS = false;      // every move is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The carbon count of the Calvin cycle. Three turns take in three carbon dioxide and make six ' +
    'three-carbon pieces holding eighteen carbons; fifteen of those carbons go back to rebuild three ' +
    'five-carbon acceptors and one three-carbon piece is left. That piece is G3P, half a glucose: two ' +
    'of them make one glucose, and G3P is the start of sucrose, starch, cellulose, fatty acids and amino ' +
    'acids. Each turn costs three ATP and two NADPH, so one G3P exported costs nine ATP and six NADPH, ' +
    'and the three new carbons walk from plus four down to a zero average, not to a flat zero each.';

  static CONTROLS = [
    { type: 'button', id: 'play', label: 'Play the three turns' },
    { type: 'button', id: 'join', label: 'Join two G3P' },
    { type: 'button', id: 'pay', label: 'Pay one turn' },
  ];

  constructor(container, config) {
    super(container, config);
    this._wheel = new CalvinWheel();
    this._auto = false;
    this._paid = 0;
    this._flyAge = FLY;
    this._joinAge = -1;
    this._doneAge = -1;
  }

  /** Every beat opens on the state its own paragraph talks about. */
  enter(stage) {
    const w = new CalvinWheel();
    this._auto = false;
    this._paid = 0;
    this._flyAge = FLY;
    this._joinAge = -1;
    this._doneAge = -1;
    if (stage === S_COST) w.set(0);
    else w.set(3, { rebuilt: true, exported: true });
    this._wheel = w;
    this.requestUiUpdate?.();
  }

  // -- controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'play') return !(this.stage === S_LEDGER || this.stage === S_SUM);
    if (id === 'join') return this.stage !== S_G3P || this._joinAge >= 0;
    if (id === 'pay') return this.stage !== S_COST || this._paid >= 3;
    return true;
  }
  isControlDisabled(id) {
    if (id === 'play') return this._wheel.busy || this._auto;
    if (id === 'pay') return this._flyAge < FLY;
    return this._wheel.busy;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'play') {
      this._wheel.reset();
      this._auto = true;
      this._doneAge = -1;
    } else if (id === 'join') {
      this._joinAge = 0;
    } else if (id === 'pay') {
      this._paid++;
      this._flyAge = 0;
      this._wheel.atp += ATP_PER_TURN;
      this._wheel.nadph += NADPH_PER_TURN;
    }
    this.requestUiUpdate?.();
  }

  // -- frame ----------------------------------------------------------------------

  update(d) {
    if (this._flyAge < FLY) this._flyAge += d;
    if (this._joinAge >= 0 && this._joinAge < JOIN) this._joinAge += d;
    const w = this._wheel;
    w.step(d);
    if (this._auto && !w.busy) {
      if (w.canTurn) w.turn();
      else if (w.canRebuild) w.rebuild();
      else if (w.canExport) w.export();
      else this._auto = false;
    }
    if (w.exported > 0 && this._doneAge < 0) {
      this._doneAge = this.age;
      this.celebrate(BASKET.x, BASKET.y - 20, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._wheel.busy || this._flyAge < FLY || (this._joinAge >= 0 && this._joinAge < JOIN); }

  // -- draw -------------------------------------------------------------------------

  draw(ctx, c, t) {
    const w = this._wheel;
    const st = this.stage;
    if (st === S_COST) this._drawCost(ctx, c, t, w);
    else if (st === S_G3P) this._drawG3P(ctx, c, t, w);
    else {
      drawWorld(ctx, c, t, w, { dim: false });
      this._names(ctx, c);
    }
    this._strip(ctx, c, w);
    this._chips(ctx, c, t, w);
  }

  /** The part names, on the two beats that are about the wheel. */
  _names(ctx, c) {
    pill(ctx, c, 'RuBisCO', 250, 106, { bg: c.s5, size: 14, align: 'right' });
    leader(ctx, 256, 106, POCKET.x - 40, POCKET.y - 4, c.labelMuted, 0.8);
    pill(ctx, c, 'ATP', 216, 150, { bg: c.s1, size: 14 });
    pill(ctx, c, 'NADPH', 464, 150, { bg: c.s4, size: 14 });
    pill(ctx, c, 'from the air', 600, 96, { bg: c.glass, size: 14, align: 'right' });
    leader(ctx, 470, 92, POCKET.x + 6, 66, c.labelMuted, 0.8);
  }

  // -- beat 1: what the leaving piece is -------------------------------------------

  _drawG3P(ctx, c, t, w) {
    drawBackdrop(ctx, c, t, { dim: true });
    const a = this._joinAge;
    const join = () => {
      if (a < 0) {
        drawPiece(ctx, c, 250, 196, { r: 8, step: 18, up: true });
        drawPiece(ctx, c, 430, 196, { r: 8, step: 18, up: true, alpha: 0.4 });
        pill(ctx, c, 'G3P', 250, 158, { bg: c.s3, size: 15 });
        pill(ctx, c, 'and one more', 430, 158, { bg: c.labelMuted, size: 14 });
        return;
      }
      const u = Math.min(1, a / JOIN);
      const meet = Math.min(1, u / 0.7);
      if (u < 0.7) {
        drawPiece(ctx, c, lerp(250, 300, meet), 196, { r: 8, step: 18, up: true });
        drawPiece(ctx, c, lerp(430, 380, meet), 196, { r: 8, step: 18, up: true, alpha: 0.4 });
        pill(ctx, c, 'two of them', 340, 158, { bg: c.s3, size: 15, scale: 0.9 + 0.1 * meet });
        return;
      }
      const p = outBack((u - 0.7) / 0.3);
      this._glucose(ctx, c, 340, 196, 32);
      pill(ctx, c, 'one glucose', 340, 158, { bg: c.good, size: 15, scale: p });
      if (u > 0.8) {
        const q = popAt(a - JOIN * 0.8, 0);
        if (q) {
          this._row(ctx, c, FAMILIES.slice(0, 3), 302, c.warning, q);
          this._row(ctx, c, FAMILIES.slice(3), 350, c.warning, q);
        }
      }
    };
    join();
    void w;
  }

  // -- beat 2: what a turn costs -----------------------------------------------------

  _drawCost(ctx, c, t, w) {
    drawWorld(ctx, c, t, w, { dim: false, mood: 'work' });
    pill(ctx, c, 'ATP', 216, 150, { bg: c.s1, size: 14 });
    pill(ctx, c, 'NADPH', 464, 150, { bg: c.s4, size: 14 });
    pill(ctx, c, 'from the air', 600, 96, { bg: c.glass, size: 14, align: 'right' });
    leader(ctx, 470, 92, POCKET.x + 6, 66, c.labelMuted, 0.8);

    // the tokens on their way in
    if (this._flyAge < FLY) {
      const u = this._flyAge / FLY;
      for (let i = 0; i < ATP_PER_TURN; i++) {
        const k = Math.max(0, Math.min(1, (u - i * 0.14) / 0.7));
        drawAtpCoin(ctx, c, lerp(ATP_IN.x, GATE_ATP.x, k), lerp(ATP_IN.y, GATE_ATP.y, k) - 40 * Math.sin(k * Math.PI), 1);
      }
      for (let i = 0; i < NADPH_PER_TURN; i++) {
        const k = Math.max(0, Math.min(1, (u - 0.16 - i * 0.18) / 0.68));
        drawNadph(ctx, c, lerp(NADPH_IN.x, GATE_NADPH.x, k), lerp(NADPH_IN.y, GATE_NADPH.y, k) - 40 * Math.sin(k * Math.PI), 1);
      }
    }

    // the three carbons that came in: each one walks from +4 down, and the three
    // together land on a zero average, not each on a flat zero
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const bx = 220 + i * 71;
      const done = i < this._paid;
      const col = done ? c.good : c.warning;
      rr(ctx, bx - 15, 292, 30, 30, 9);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      rr(ctx, bx - 15, 288, 30, 30, 9);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, 15);
      ctx.fillText(done ? '0' : '+4', bx, 304);
    }
    const box = pill(ctx, c, 'new carbons, on average', 620, 300, { bg: c.s3, size: 14, align: 'right' });
    leader(ctx, box.x0 - 4, 300, 380, 300, c.labelMuted, 0.8);
  }

  /** A glucose: a hexagon, flat, cushioned, with one highlight. */
  _glucose(ctx, c, x, y, r) {
    const ring = (dy) => {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2 - Math.PI / 2;
        const px = x + Math.cos(ang) * r;
        const py = y + dy + Math.sin(ang) * r;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    ctx.save();
    ring(5);
    ctx.fillStyle = darken(c.s3, 0.4);
    ctx.fill();
    ring(0);
    ctx.fillStyle = c.s3;
    ctx.fill();
    ctx.strokeStyle = darken(c.s3, 0.55);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x - r * 0.34, y - r * 0.42, r * 0.3, r * 0.15, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.s3, 0.45);
    ctx.fill();
    ctx.restore();
  }

  /** A row of chips chained by measured width, so nothing can overlap. */
  _row(ctx, c, texts, y, bg, pop) {
    const widths = texts.map((s) => s.length * 14 * 0.55 + 24);
    const gap = 10;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (texts.length - 1);
    let x = W / 2 - total / 2;
    for (let i = 0; i < texts.length; i++) {
      x += pill(ctx, c, texts[i], x, y, { bg, size: 14, align: 'left', ...(pop || {}) }).w + gap;
    }
  }

  // -- read-outs ---------------------------------------------------------------------

  _strip(ctx, c, w) {
    const st = this.stage;
    if (st === S_COST) {
      drawStrip(ctx, c, [
        { label: 'turns paid', value: this._paid, col: this._paid ? c.good : c.label },
        { label: 'ATP spent', value: w.atp, col: w.atp ? c.s1 : c.label },
        { label: 'NADPH spent', value: w.nadph, col: w.nadph ? c.s4 : c.label },
      ]);
      return;
    }
    if (st === S_SUM) {
      drawStrip(ctx, c, [
        { label: 'CO2 in', value: w.co2, col: c.glass },
        { label: 'carbons made', value: w.made, col: c.label },
        { label: 'carbons back', value: w.back, col: c.s3 },
        { label: 'G3P out', value: w.exported, col: w.exported ? c.good : c.label },
        { label: 'ATP spent', value: w.atp, col: c.s1 },
        { label: 'NADPH spent', value: w.nadph, col: c.s4 },
      ]);
      return;
    }
    drawStrip(ctx, c, [
      { label: 'CO2 in', value: w.co2, col: c.glass },
      { label: 'carbons made', value: w.made, col: c.label },
      { label: 'carbons back', value: w.back, col: w.back ? c.s3 : c.label },
      { label: 'G3P out', value: w.exported, col: w.exported ? c.good : c.label },
    ]);
  }

  /** The one chip that says what this beat is for. */
  _chips(ctx, c, t, w) {
    const st = this.stage;
    if (st === S_LEDGER) {
      if (this._auto || w.busy) {
        pill(ctx, c, 'counting', W / 2, TOP, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      if (this._doneAge >= 0) {
        const p = popAt(this.age - this._doneAge, 0.15);
        if (p) pill(ctx, c, 'the books balance', W / 2, TOP, { bg: c.good, size: 15, ...p });
        return;
      }
      pill(ctx, c, 'play the three turns', W / 2, TOP, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (st === S_G3P) {
      if (this._joinAge < 0) {
        pill(ctx, c, 'two of them make one glucose', W / 2, TOP, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      const p = popAt(this._joinAge, 0.9);
      if (p) pill(ctx, c, 'G3P is the start of everything', W / 2, TOP, { bg: c.good, size: 15, ...p });
      return;
    }
    if (st === S_SUM) {
      if (this._auto || w.busy) {
        pill(ctx, c, 'counting', W / 2, TOP, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      if (this._doneAge >= 0) {
        const p = popAt(this.age - this._doneAge, 0.15);
        if (p) pill(ctx, c, '3 in, 15 back, 1 out', W / 2, TOP, { bg: c.good, size: 15, ...p });
        return;
      }
      pill(ctx, c, 'play the three turns', W / 2, TOP, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this._paid >= 3) {
      const p = popAt(this._flyAge - 0.25, 0);
      if (p) pill(ctx, c, '9 ATP, 6 NADPH, new carbons average 0', W / 2, TOP, { bg: c.good, size: 15, ...p });
    } else {
      pill(ctx, c, 'pay for one more turn', W / 2, TOP, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
