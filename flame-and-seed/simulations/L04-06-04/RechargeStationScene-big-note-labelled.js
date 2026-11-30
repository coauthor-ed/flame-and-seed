/**
 * RechargeStationScene (preset: big-note-labelled) - blk-l04-06-04-s04
 * (explain). Five beats, one per paragraph, each showing the part of the
 * picture that paragraph is about: the fall, the lift, the heat between them,
 * and then the two ways the seed can spend a glucose burn.
 *
 *   0 coupling - one fall coupled to one lift. Almost all of the fall misses the
 *                lift and goes past as heat. The column is drawn to scale, so
 *                the heat is eighty-nine times the lift.
 *   1 fall     - the fall is a whole glucose burn: ninety coins, printed on the
 *                note. The jobs in the seed are tiny lifts: two beads joined,
 *                one ion across a wall, one protein bent.
 *   2 break    - the seed breaks the note into about thirty small falls and
 *                spends one coin per job. The heat left over drops from
 *                eighty-nine units to ten, all thirty slots fill, and the shop
 *                stays cool.
 *   3 coin     - a coin has to be the size of the job: ATP is small change, and
 *                the note is a big note that has to be broken first.
 *   4 flame    - the flame does not break the note. It spends the whole fall at
 *                once, as heat and light, and the shop cooks.
 *
 * Canvas: a column of heat, coins flying into thirty slots, a flame eating a
 * note and a thermometer racing to 70 - continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  GAUGE, LIFT_Y, UNIT_PX, NOTE_COINS, CAUGHT, NOTE_WASTE, ATP_WASTE, START_C, DENAT_C, TEMP_MAX,
  tempCol, tempText, drawGauge, drawGaugeHeat, drawCoupling, drawCoinRow, drawWallThermo,
  drawNote, drawCoin, drawATP, drawJobTag, drawShopSeed, drawPuff, drawFlame, seedMood,
  pill, popAt, leader, font, mix, alpha, lighten, darken, ellipse, rr, DEG, MIDDOT, ARROW_R,
} from './RechargeKit.js';
import { drawKabir } from '../shared/CastKit.js';

const E_COUPLE = 0, E_FALL = 1, E_BREAK = 2, E_COIN = 3, E_FLAME = 4;

const BEAT_STEP_MAP = [
  [{ idx: E_COUPLE, dwellMs: null }],
  [{ idx: E_FALL, dwellMs: null }],
  [{ idx: E_BREAK, dwellMs: null }],
  [{ idx: E_COIN, dwellMs: null }],
  [{ idx: E_FLAME, dwellMs: null }],
];

/** Coins out of the note, one every COIN_EVERY seconds, and the flight time. */
const COIN_EVERY = 0.16;
const FLIGHT_S = 0.5;
const BREAK_S = COIN_EVERY * CAUGHT + FLIGHT_S;
const FLAME_S = 1.8;                       // the flame's ramp, then the shop holds
/** A coin's share of the fall that misses the job: one in three, of each coin. */
const HEAT_AT_END = ATP_WASTE * CAUGHT;

const CHAPTER = ['coupling', 'the glucose fall', 'ATP, one coin a job', 'small change', 'the flame'];
const ANNOT = [
  { text: 'a huge fall', col: 's1', y: 132 },
  { text: '89 of 90 wasted', col: 'bad', y: 232 },
  { text: 'one small lift', col: 'good', y: 316 },
];
const NAILS_COIN = ['a coin fits its job', 'the note is too big', 'break it first'];
const NAILS_FLAME = ['whole fall at once', 'as heat and light', 'the flame never breaks'];

export class RechargeStationSceneBigNoteLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy() - only a break plays
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;         // s04 has no Lens card
  static ARIA_LABEL =
    'A glucose burn is one huge fall of energy, worth about ninety coins, of which a cell keeps about thirty as ' +
    'ATP coins. The jobs in a seed are tiny lifts. Coupled straight to one small lift, eighty-nine of every ' +
    'ninety parts miss the job and go out as heat. Break the note into thirty coins instead, spend one coin per ' +
    'job, and only a third of each coin is wasted, so the shop stays cool. A flame spends the whole fall at once, ' +
    'as heat and light, and the thermometer reaches 70 degrees.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Break the note again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._k = 0;                  // the break, 0 (whole note) .. 1 (thirty coins out)
    this._pending = -1;           // seconds before the break starts by itself
    this._broke = false;
    this._flight = -1;            // the coin in the air, or -1
    this._flame = 0;              // the flame's ramp, 0 .. 1
    this._flameT = -1;
    this._spark = 0;
    this._dialled = false;
    this._shownTemp = START_C;
    this._showIn = 0;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._shownTemp = START_C;
    this._showIn = 0;
    this._k = 0;
    this._broke = false;
    this._pending = -1;
    this._flight = -1;
    this._dialled = false;
    if (stage === E_BREAK) {
      this._flame = 0;
      this._pending = 0.7;        // it breaks itself once, then waits for the learner
    } else if (stage === E_COIN) {
      this._k = 1;                // the note already broken: one coin, one job
      this._pending = -1;
      this._broke = true;
    } else if (stage === E_FLAME) {
      this._k = 0;
      this._flame = 0;
      this._flameT = 0.5;
    } else {
      this._flame = 0;
      this._flameT = -1;
    }
    this.requestUiUpdate?.();
  }

  isControlHidden(id) { return id === 'again' && this.stage < E_BREAK; }
  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this._replay();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    // tapping the note is the same as the button: the note is the thing to press.
    // The flame beat is included, because its own ask is "tap the note to light
    // it" - a caption that points at a control which ignores the tap teaches
    // that the scene is not listening.
    if (this.stage < E_FALL || this.stage > E_FLAME) return;
    if (p.x > GAUGE.note.x - 78 && p.x < GAUGE.note.x + 78 && p.y > GAUGE.note.y - 48 && p.y < GAUGE.note.y + 48) {
      this._replay();
    }
  }

  _replay() {
    this._dialled = true;
    this._broke = false;
    this._k = 0;
    this._flight = -1;
    this._pending = 0.35;
    this._flame = 0;
    this._flameT = this.stage === E_FLAME ? 0.2 : -1;
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    if (this._flameT >= 0) {
      this._flameT += d;
      this._flame = Math.min(1, this._flameT / FLAME_S);
      if (this._flameT > FLAME_S + 0.2) { this._flameT = -1; this._shownTemp = this._temp; }  // the ramp is over
    }
    if (this._pending > 0) {
      this._pending = Math.max(0, this._pending - d);
    } else if (this._k < 1 && this._breaking) {
      // one coin out of the note every COIN_EVERY seconds
      const next = Math.min(1, this._k + d / (COIN_EVERY * CAUGHT));
      const from = Math.floor(this._k * CAUGHT);
      const to = Math.floor(next * CAUGHT);
      if (to > from && to <= CAUGHT) this._flight = 0;
      this._k = next;
      if (this._k >= 1 && !this._broke) {
        this._broke = true;
        this.celebrate(GAUGE.slots.x0 + 120, GAUGE.slots.y - 10, 26);
      }
    }
    if (this._flight >= 0) {
      this._flight += d;
      if (this._flight >= FLIGHT_S) this._flight = -1;
    }
    if (this._spark > 0) this._spark = Math.max(0, this._spark - d * 1.6);
    // a live reading is held, not redrawn every frame, and it only ticks while
    // the flame is climbing: nothing changes once the shop has come to rest
    if (this._flameT >= 0) {
      this._showIn -= d;
      if (this._showIn <= 0) { this._showIn = 0.9; this._shownTemp = this._temp; }
    }
  }

  /** The break only plays where the beat is about breaking the note. */
  get _breaking() { return this.stage === E_BREAK || this.stage === E_COIN; }

  /** Coins paid out so far, and whether one is in the air. */
  get _filled() { return Math.min(CAUGHT, Math.floor(this._k * CAUGHT + 1e-9)); }

  /** The heat left in the column: all of it, then one third of each coin. */
  get _heat() {
    if (this.stage === E_FLAME) return NOTE_COINS;
    if (this.stage === E_COIN) return HEAT_AT_END;
    return NOTE_COINS * NOTE_WASTE * (1 - this._k) + HEAT_AT_END * this._k;
  }

  get _temp() {
    if (this.stage === E_FLAME) return START_C + (TEMP_MAX - START_C) * this._flame;
    return START_C;
  }

  busy() {
    if (this._pending > 0 || this._flight >= 0) return true;
    if (this._breaking && this._k < 1) return true;      // the note is still being broken
    return this._flameT >= 0 && this._flameT < FLAME_S;  // the flame is still climbing
  }

  // -- Drawing ------------------------------------------------------------------

  draw(ctx, c, t) {
    const st = this.stage;
    const heat = this._heat;
    const temp = this._temp;
    const mood = seedMood(temp);

    // the wall, and the two instruments this lesson is about
    ctx.fillStyle = c.bgDeep;
    ctx.fillRect(0, 0, 680, 520);
    this._backdrop(ctx, c, t);

    drawGauge(ctx, c, { heat });
    if (heat > 1) drawGaugeHeat(ctx, c, t, Math.max(LIFT_Y + 10, GAUGE.bot - heat * UNIT_PX), st === E_FLAME ? 5 : 4);
    drawJobTag(ctx, c, GAUGE.job.x, GAUGE.job.y, st === E_COIN ? 0 : 2, { hot: false });
    if (st <= E_FALL || st === E_BREAK) drawCoupling(ctx, c);

    // the note, and the thirty coins it is worth catching
    if (st === E_FLAME) this._flameNote(ctx, c, t);
    else if (st === E_COIN) this._oneCoin(ctx, c, t);
    else this._wholeNote(ctx, c, t);

    // one slot per job, from the beat that names the jobs onward
    if (st >= E_FALL) {
      const label = st === E_FLAME ? 'no coin is made' : st === E_FALL ? 'thirty jobs, one minute' : 'one coin, one job';
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, label, GAUGE.slots.x0 + 118, GAUGE.labY, { bg: st === E_FLAME ? c.bad : c.accent, size: 15, ...q });
      drawCoinRow(ctx, c, this._filled);
    }
    if (this._flight >= 0) this._coinInAir(ctx, c);

    // the wall thermometer, and the seed it is cooking
    drawWallThermo(ctx, c, temp, { tube: GAUGE.tube });
    const shown = this._shownTemp;
    pill(ctx, c, tempText(shown), GAUGE.tube.x, GAUGE.tube.y1 + 48, { bg: tempCol(c, shown), size: 18, display: true });
    if (temp >= DENAT_C) {
      const p = popAt(this.age, 1.2);
      if (p) pill(ctx, c, 'denaturing', GAUGE.tube.x, GAUGE.tube.y1 + 84, { bg: c.bad, size: 14, ...p });
    } else if (st >= E_BREAK) {
      pill(ctx, c, 'stays cool', GAUGE.tube.x, GAUGE.tube.y1 + 84, { bg: c.good, size: 14 });
    }
    drawShopSeed(ctx, c, GAUGE.seed.x, GAUGE.seed.y, GAUGE.seed.s, t, { mood });

    this._top(ctx, c, t);
  }

  /** A warm wall with the shelf of sweets, so this is the same shop. */
  _backdrop(ctx, c, t) {
    ctx.strokeStyle = alpha(c.stroke, 0.35);
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let y = 14; y < 520; y += 34) {
      for (let x = 14 + ((y / 34) % 2) * 17; x < 680; x += 34) {
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x + 5, y);
        ctx.lineTo(x, y + 5);
        ctx.lineTo(x - 5, y);
      }
    }
    ctx.stroke();
    // the counter the seed stands behind: a lit top edge, then a plank front
    const wood = mix(c.wood, c.bgDeep, 0.55);
    ctx.fillStyle = darken(wood, 0.35);
    ctx.fillRect(0, 452, 680, 10);
    ctx.fillStyle = lighten(wood, 0.12);
    ctx.fillRect(0, 448, 680, 6);
    ctx.fillStyle = wood;
    ctx.fillRect(0, 460, 680, 60);
    ctx.strokeStyle = alpha(darken(wood, 0.4), 0.7);
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 74; x < 680; x += 104) { ctx.moveTo(x, 466); ctx.lineTo(x, 520); }
    ctx.stroke();
    // the shelf of sweets, high on the wall and well clear of every chip
    ctx.fillStyle = darken(c.wood, 0.32);
    ctx.fillRect(20, 176, 86, 10);
    ctx.fillStyle = c.wood;
    ctx.fillRect(20, 168, 86, 9);
    for (let i = 0; i < 2; i++) {
      const col = [c.s6, c.warning][i];
      rr(ctx, 30 + i * 34, 140, 26, 28, 5);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
      rr(ctx, 30 + i * 34, 137, 26, 28, 5);
      ctx.fillStyle = col;
      ctx.fill();
    }
  }

  /** The whole note, sitting on top of the column. */
  _wholeNote(ctx, c, t) {
    const n = GAUGE.note;
    const pop = this._k > 0 ? 1 - this._k * 0.12 : 1;
    drawNote(ctx, c, n.x, n.y, n.s * pop, { face: this._k < 0.05, rot: Math.sin(t * 1.2) * 0.02 });
  }

  /** One coin, the size of one job: the note is small in the corner. */
  _oneCoin(ctx, c, t) {
    const g = GAUGE;
    drawNote(ctx, c, g.note.x - 6, g.note.y - 4, 0.5, { face: true, warm: true });
    pill(ctx, c, 'break it first', g.note.x + 106, g.note.y, { bg: c.warning, size: 14 });
    leader(ctx, g.note.x + 44, g.note.y, g.note.x + 24, g.note.y, c.warning, 0.8);
    const bob = Math.sin(t * 2.2) * 3;
    const cx = g.x0 + (g.x1 - g.x0) / 2, cy = g.top + 46 + bob;
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.warning, 0.5);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.save();
    ctx.translate(cx - 12, cy);
    ctx.scale(1.25, 1.25);
    drawATP(ctx, c, 0, 0, 3);
    ctx.restore();
  }

  /** The note going into the flame, whole, without ever being broken. */
  _flameNote(ctx, c, t) {
    const n = GAUGE.note;
    const k = this._flame;
    drawFlame(ctx, c, n.x + 62, n.y + 18, 1.5 + 0.4 * k, t);
    const shrink = 1 - 0.5 * k;
    drawNote(ctx, c, n.x - 18 * k, n.y, n.s * shrink, { face: false, warm: true, rot: k * 0.5 });
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.8 + i / 5) % 1;
      drawPuff(ctx, c, n.x + 30 + i * 16, n.y - 30 - u * 50, u, c.flame);
    }
    for (let i = 0; i < 4; i++) {
      const a = t * 3 + i * 1.7;
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(a);
      ctx.beginPath();
      ctx.arc(n.x + 20 + Math.cos(a) * 60, n.y - 30 + Math.sin(a * 1.3) * 40, 3, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
      ctx.restore();
    }
  }

  /** The coin in the air, from the note to the next empty slot. */
  _coinInAir(ctx, c) {
    const s = GAUGE.slots;
    const i = this._filled;
    const to = { x: s.x0 + s.pitch / 2 + i * s.pitch, y: s.y };
    const from = { x: GAUGE.note.x, y: GAUGE.note.y + 20 };
    const u = Math.min(1, this._flight / FLIGHT_S);
    const e = u * u * (3 - 2 * u);
    const x = from.x + (to.x - from.x) * e;
    const y = from.y + (to.y - from.y) * e - Math.sin(u * Math.PI) * 40;
    drawCoin(ctx, c, x, y, 9 - 4 * e, false);
  }

  /** The strip along the top: the chapter, and what the beat wants. */
  _top(ctx, c, t) {
    if (this.beatCount == null) return;          // the engine's very first frame
    pill(ctx, c, CHAPTER[this.stage], 16, 26, { bg: c.labelMuted, size: 15, align: 'left' });
    const ask = this._ask(c, t);
    if (ask) {
      const pulse = ask.still ? {} : { scale: 1 + 0.05 * Math.sin(t * 5) };
      pill(ctx, c, ask.text, 340, 26, { bg: ask.bg, size: 15, ...pulse });
    }
    this._notes(ctx, c);
  }

  /** What this beat wants, or null when it is playing by itself. */
  _ask(c, t) {
    const st = this.stage;
    if (st === E_BREAK && !this._dialled && !this.busy()) return { text: 'tap the note to break it', bg: c.accent };
    if (st === E_COIN && !this.busy()) return { text: 'break it again', bg: c.accent };
    if (st === E_FLAME && !this._dialled && !this.busy()) return { text: 'tap the note to light it', bg: c.accent };
    return null;
  }

  /**
   * The takeaway chips, on the bare wall to the right of the column: chained by
   * measured width, and wrapped before they reach the thermometer.
   */
  _row(ctx, c, texts, cols, at, x = 296, y = 206, gap = 34) {
    texts.forEach((t, i) => {
      const q = popAt(this.age, at + i * 0.3);
      if (q) pill(ctx, c, t, x, y + i * gap, { bg: cols, size: 15, align: 'left', ...q });
    });
  }

  /** This beat's labels and leaders: one per paragraph. */
  _notes(ctx, c) {
    const st = this.stage;
    if (st === E_COUPLE || st === E_FALL) {
      for (const a of ANNOT) {
        const col = a.col === 'good' ? c.good : a.col === 'bad' ? c.bad : c.s1;
        const text = a.y === 232 && st === E_FALL ? 'only 1 in 90 works' : a.text;
        pill(ctx, c, text, 420, a.y, { bg: col, size: 15 });
        const top = a.y < 200;
        const left = top ? GAUGE.x1 : a.y < 300 ? GAUGE.x1 : GAUGE.lift.x1 + 10;
        leader(ctx, 360, a.y, left, top ? 150 : a.y < 300 ? 262 : LIFT_Y, col, 0.75);
      }

    }
    if (st === E_BREAK) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'thirty small falls', 420, 196, { bg: c.s1, size: 15, ...q });
    }
    if (st === E_COIN) this._row(ctx, c, NAILS_COIN, c.good, 0.2, 300, 208);
    if (st === E_FLAME) {
      this._row(ctx, c, NAILS_FLAME, c.warning, 0.4, 300, 208);
      this._row(ctx, c, ['no change made'], c.bad, 1.0, 300, 310);
    }
  }
}
