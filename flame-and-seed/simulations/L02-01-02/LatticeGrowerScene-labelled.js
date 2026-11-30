/**
 * LatticeGrowerScene-labelled - blk-l02-01-02-s03 (explain). Replay the result
 * one beat at a time: a sodium beside a sodium is thrown off, a sodium beside a
 * chloride snaps in, every ion is held by six of the opposite kind, the pattern
 * is a cube, a grain of salt is one enormous lattice and not a molecule, and
 * that is why it needs a very hot flame and shatters instead of bending.
 *
 * Beats (splitSteps counts 6):
 *   0 Snap  - two verdicts on the left (thrown off, snaps in) and the six
 *             neighbours of the middle ion named on the right.
 *   1 Bonds - the six links light one at a time; it is not one pair.
 *   2 Cube  - the block turns once and the saucer of tiny cubes is on the counter.
 *   3 Ratio - no such thing as a molecule of salt; the recipe is one to one.
 *   4 Web   - every bond in the block, lit: one giant checkerboard.
 *   5 Melt  - a very hot flame and the reading climbing to 801, the cube going
 *             to a puddle, the flame out, and the cube struck cold breaking
 *             into grains while the copper sheet only dents.
 *
 * Canvas: the block turns and the links light; a flame, a glossy puddle, a
 * falling hammer, a burst of grains and a denting copper sheet. Labels are
 * chips and three short rows.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, mix, darken, lighten, font, drawWall, drawShelf, ellipse, drawFlame,
} from '../shared/StoryKit.js';
import { drawThermo } from '../shared/HillKit.js';
import {
  Block, IONS, drawIon, drawBlock, drawCage, drawGrain, drawSaucer, drawHammer, drawCopperSheet, drawBoard,
} from './LatticeKit.js';

const TAU = Math.PI * 2;
const S_SNAP = 0, S_BONDS = 1, S_CUBE = 2, S_RATIO = 3, S_WEB = 4, S_MELT = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_SNAP, dwellMs: null }],
  [{ idx: S_BONDS, dwellMs: null }],
  [{ idx: S_CUBE, dwellMs: null }],
  [{ idx: S_RATIO, dwellMs: null }],
  [{ idx: S_WEB, dwellMs: null }],
  [{ idx: S_MELT, dwellMs: null }],
];

const N = 3;                     // a 3 x 3 x 3 patch: enough to show a whole neighbourhood
const BOPT = { ox: 300, oy: 320, sp: 62, lift: 46, stepX: 9, tilt: 0.5, filled: true };
const CX = 446, CW = 214, CM = CX + CW / 2;
const COUNTER = 394;
const BOTTOM = 470;
const BOND_S = 0.34;              // seconds between one link lighting and the next
const HEAT_S = 3.4;               // the whole run: melt, set again, break
const BURN_S = 1.2;               // the climb from cold up to the melt
const POOL_S = 0.5;               // the puddle, held at full heat
const SET_S = 0.6;                // the flame out: the puddle sets back to a cube
const HIT_S = 1.1;                // the hammer, and the break
const T_POOL = BURN_S;                          // the cube has gone to a liquid
const T_SET = BURN_S + POOL_S;                  // the flame comes off
const T_HIT = BURN_S + POOL_S + SET_S;          // the hammer starts its fall
const STRIKE_S = 0.28;                          // how long the hammer takes to land
const MELT_C = 801;               // rock salt melts at 801 degrees Celsius

function smooth(u) { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); }

export class LatticeGrowerSceneLabelled extends StoryScene {
  static CONTINUOUS = false;     // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A patch of the rock-salt lattice. A sodium ion dropped beside a sodium is thrown off the board, and a ' +
    'sodium dropped beside a chloride snaps in. The middle ion is ringed: it is held by six neighbours of the ' +
    'opposite kind, left and right, front and back, above and below, and each of those is held by six more, out ' +
    'to the edge of the grain. The pattern repeats in all three directions and is a cube, which is why the grains ' +
    'in the saucer are cubes and why rock salt breaks into cubes under a hammer. There is no molecule of salt: ' +
    'a grain is one enormous lattice, one sodium to one chloride. The last beat heats a cube on the board ' +
    'under a very hot flame: the reading climbs to 801 degrees, and at that temperature the cube sinks into ' +
    'a glossy liquid. Take the flame away and it sets back into a cube. Struck cold, that cube breaks into ' +
    'smaller cubes instead of bending, while the copper sheet beside it only dents.';

  static CONTROLS = [
    { type: 'button', id: 'turn', label: 'Turn the block' },
    { type: 'button', id: 'count', label: 'Count the six' },
    { type: 'button', id: 'heat', label: 'Heat it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._b = new Block(N, N, N, BOPT);
    this._b.focus = { x: 1, y: 1, z: 1 };
    this._yaw = 0; this._yawFrom = 0; this._yawTo = 0; this._yawT = 0.9; this._yawDur = 0.9;
    this._bonds = 0; this._bondT = 0;
    this._heatT = -1;
    this._popped = false;
  }

  enter(stage) {
    this._b = new Block(N, N, N, BOPT);
    this._b.focus = { x: 1, y: 1, z: 1 };
    this._yaw = 0; this._yawFrom = 0; this._yawTo = 0; this._yawT = this._yawDur;
    this._bonds = 0; this._bondT = 0;
    this._heatT = stage === S_MELT ? 0 : -1;
    this._popped = false;
    if (stage === S_CUBE) this._turn(Math.PI * 0.7);
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'count') return this.stage !== S_BONDS;
    if (id === 'heat') return this.stage !== S_MELT;
    if (id === 'turn') return this.stage === S_MELT;
    return false;
  }

  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'turn') this._turn();
    else if (id === 'count') { this._bonds = 0; this._bondT = 0; }
    else if (id === 'heat') { this._heatT = 0; this._popped = false; }
    this.requestUiUpdate?.();
  }

  _turn(q = Math.PI / 2) {
    this._yawFrom = this._yaw;
    this._yawTo = this._yaw + q;
    this._yawT = 0;
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._yawT < this._yawDur) {
      this._yawT = Math.min(this._yawDur, this._yawT + d);
      const u = this._yawT / this._yawDur;
      this._yaw = this._yawFrom + (this._yawTo - this._yawFrom) * (u * u * (3 - 2 * u));
    }
    if (this._bondT >= 0) {
      this._bondT += d;
      while (this._bondT >= BOND_S && this._bonds < 6) { this._bondT -= BOND_S; this._bonds++; }
      if (this._bonds >= 6) this._bondT = -1;
    }
    if (this._heatT >= 0) {
      this._heatT = Math.min(HEAT_S, this._heatT + d);
      if (this._heatT >= T_HIT + STRIKE_S && !this._popped) {
        this._popped = true;
        this.celebrate(300, 330, 30);
      }
    }
  }

  busy() {
    return this._yawT < this._yawDur || this._bondT >= 0 || (this._heatT >= 0 && this._heatT < HEAT_S);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 430, COUNTER);
    if (this.stage === S_MELT) { this._drawMelt(ctx, c, t); this._drawChips(ctx, c, t); return; }
    ellipse(ctx, 300, 380, 86, 13);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    ellipse(ctx, 300, 376, 86, 13);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.28); ctx.fill();
    drawCage(ctx, c, this._b, t, { yaw: this._yaw });
    drawBlock(ctx, c, this._b, t, {
      yaw: this._yaw,
      focus: this._b.focus,
      bonds: this.stage === S_BONDS ? this._bonds : 0,
      web: this.stage === S_WEB,
    });
    if (this.stage === S_SNAP) this._drawVerdicts(ctx, c, t);
    if (this.stage === S_CUBE) {
      drawSaucer(ctx, c, 92, 348, 0.6, { n: 7, s: 7 });
      drawHammer(ctx, c, 186, 344, 0.85, { rot: -0.8 });
      pill(ctx, c, 'tiny cubes', 78, 384, { bg: c.s3, size: 15 });
    }
    this._drawCard(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  /** Beat 0: the two verdicts the board gives, drawn as the board gives them. */
  _drawVerdicts(ctx, c, t) {
    const pairs = [
      { y: 214, k: ['na', 'na'], chip: 'thrown off', bg: c.bad, bad: true },
      { y: 330, k: ['na', 'cl'], chip: 'snaps in', bg: c.good, bad: false },
    ];
    for (const p of pairs) {
      drawIon(ctx, c, p.k[0], 72, p.y, IONS[p.k[0]].r, t, { mood: p.bad ? 'wince' : 'calm' });
      drawIon(ctx, c, p.k[1], 134, p.y, IONS[p.k[1]].r, t, { mood: p.bad ? 'wince' : 'happy' });
      ctx.beginPath(); ctx.arc(184, p.y + 3, 15, 0, TAU);
      ctx.fillStyle = darken(p.bg, 0.35); ctx.fill();
      ctx.beginPath(); ctx.arc(184, p.y, 15, 0, TAU);
      ctx.fillStyle = p.bg; ctx.fill();
      ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      if (p.bad) {
        ctx.moveTo(177, p.y - 7); ctx.lineTo(191, p.y + 7);
        ctx.moveTo(191, p.y - 7); ctx.lineTo(177, p.y + 7);
      } else {
        ctx.moveTo(176, p.y + 1); ctx.lineTo(182, p.y + 7); ctx.lineTo(193, p.y - 7);
      }
      ctx.stroke();
      pill(ctx, c, p.chip, 184, p.y + 38, { bg: p.bg, size: 14 });
    }
  }

  /** The right-hand card: one short thing per beat, a title and two or three rows. */
  _drawCard(ctx, c, t) {
    const st = this.stage;
    const card = { y: 96, h: 150 };
    if (st === S_SNAP) {
      card.h = 176;
      this._card(ctx, c, card, 'one ion');
      const rows = ['left, right', 'front, back', 'above, below'];
      rows.forEach((s, i) => this._row(ctx, c, CX + 16, 158 + i * 28, s));
      pill(ctx, c, 'six neighbours', CM, 246, { bg: c.accent, size: 15 });
    } else if (st === S_BONDS) {
      this._card(ctx, c, card, 'one ion, six grips');
      for (let i = 0; i < 6; i++) {
        const on = i < this._bonds;
        ctx.beginPath();
        ctx.arc(CX + 34 + i * 29, 170, 8, 0, TAU);
        ctx.fillStyle = on ? c.accent : mix(c.bgSurface, c.labelMuted, 0.4);
        ctx.fill();
      }
      this._row(ctx, c, CX + 16, 214, 'held by six');
      this._row(ctx, c, CX + 16, 236, 'and six more');
    } else if (st === S_CUBE) {
      this._card(ctx, c, card, 'the pattern');
      const rows = ['in, across, up', 'the same, always'];
      rows.forEach((s, i) => this._row(ctx, c, CX + 16, 162 + i * 30, s));
      pill(ctx, c, 'a cube', CM, 232, { bg: c.s3, size: 15 });
    } else if (st === S_RATIO) {
      card.h = 176;
      this._card(ctx, c, card, 'the recipe');
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 26, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1 : 1', CM, 172);
      drawIon(ctx, c, 'na', CM - 62, 214, IONS.na.r, t, {});
      drawIon(ctx, c, 'cl', CM + 62, 214, IONS.cl.r, t, {});
      pill(ctx, c, 'Na+', CM - 62, 250, { bg: c.s5, size: 14 });
      pill(ctx, c, 'Cl\u2212', CM + 62, 250, { bg: c.s3, size: 14 });
    } else if (st === S_WEB) {
      card.h = 204;
      this._card(ctx, c, card, 'the whole web');
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          ctx.fillStyle = (x + y) % 2 ? c.s5 : c.s3;
          rr(ctx, CX + 30 + x * 30, 158 + y * 26, 26, 22, 5);
          ctx.fill();
        }
      }
      pill(ctx, c, 'opposite, opposite', CM, 282, { bg: c.accent, size: 14 });
    }
  }

  _card(ctx, c, o, title) {
    rr(ctx, CX, o.y + 4, CW, o.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    rr(ctx, CX, o.y, CW, o.h, 11);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.8);
    ctx.lineWidth = 2; ctx.stroke();
    pill(ctx, c, title, CM, o.y + 24, { bg: c.s5, size: 15 });
  }

  _row(ctx, c, x, y, s) {
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }

  /**
   * Beat 5: the two halves of the sentence the slide ends on, kept apart. A very
   * hot flame takes the cube to 801 degrees and it goes to a liquid; the flame
   * comes off, it sets again, and the hammer breaks the cold cube into grains.
   */
  _drawMelt(ctx, c, t) {
    const u = this._heatT;
    const GX = 300, GY = 322, BOARD_Y = 366;
    // The burner is on for the melt and off for the break: heat rises, holds, falls.
    const heat = u < T_POOL ? u / BURN_S
      : u < T_SET ? 1
        : Math.max(0, 1 - (u - T_SET) / SET_S);
    // How far the cube has sunk into the pool, 0 cube and 1 puddle. It climbs
    // over the last of the climb, holds, then runs back as the pool sets.
    const melt = u < T_POOL ? smooth((u - BURN_S * 0.55) / (BURN_S * 0.45))
      : u < T_SET ? 1
        : Math.max(0, 1 - (u - T_SET) / SET_S);
    const strike = u < T_HIT ? 0 : smooth((u - T_HIT) / STRIKE_S);
    const burst = u < T_HIT + STRIKE_S ? 0 : smooth((u - T_HIT - STRIKE_S) / (HIT_S - STRIKE_S));
    drawBoard(ctx, c, 270, BOARD_Y, 240, 26);
    // The burner: a little stand with a ring, and the flame off it.
    rr(ctx, 168, 350, 40, 18, 5);
    ctx.fillStyle = darken(mix(c.s5, c.labelMuted, 0.4), 0.35); ctx.fill();
    rr(ctx, 168, 346, 40, 18, 5);
    ctx.fillStyle = mix(c.s5, c.labelMuted, 0.4); ctx.fill();
    ellipse(ctx, 188, 346, 22, 6);
    ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 3; ctx.stroke();
    if (heat > 0.03) drawFlame(ctx, c, 188, 348, 1.15 + 0.55 * heat, t);
    this._drawPuddle(ctx, c, GX, GY + 4, melt);
    if (burst < 1) {
      if (melt < 0.92) {
        const k = 1 + 0.03 * Math.sin(u * 14) * (1 - melt) * (1 - burst);
        drawGrain(ctx, c, GX, GY, 44 * k * (1 - 0.82 * melt), {
          col: mix(c.labelMuted, c.flame, 0.3 * heat), alpha: 1 - burst,
        });
      }
    } else {
      // The cube has burst: grains thrown out, three of them settled on the board.
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU - 1.2;
        const d = 58 + 44 * burst;
        drawGrain(ctx, c, GX + Math.cos(a) * d * 1.5, GY + Math.sin(a) * d * 0.46 + 22 * burst * burst, 15, {
          col: lighten(c.labelMuted, 0.68), alpha: 1 - burst * 0.3,
        });
      }
      drawGrain(ctx, c, 252, 342, 13, { col: lighten(c.labelMuted, 0.68) });
      drawGrain(ctx, c, 354, 348, 13, { col: lighten(c.labelMuted, 0.68) });
      drawGrain(ctx, c, 300, 350, 12, { col: lighten(c.labelMuted, 0.68) });
    }
    // The hammer only comes into this beat for the break, and the copper dents
    // where the salt bursts: the other half of lesson one.
    if (u >= T_HIT) {
      drawHammer(ctx, c, 294, 252 - 74 * (1 - strike), 0.85, { rot: Math.PI - 0.4 });
    }
    const dent = smooth((burst - 0.15) / 0.4);
    drawCopperSheet(ctx, c, 592, 268, 120, 54, dent);
    pill(ctx, c, dent > 0.9 ? 'copper dents' : 'copper', 592, 350, { bg: dent > 0.9 ? c.s8 : c.labelMuted, size: 14 });
    this._drawThermo(ctx, c, heat);
    // While the hammer is up and falling, no chip: it would sit where the
    // handle is, and the fall is saying enough on its own.
    if (u >= T_HIT + STRIKE_S) {
      const q = popAt(u - T_HIT - STRIKE_S, 0.1);
      if (q) pill(ctx, c, 'it shatters', GX, 150, { bg: c.good, size: 15, ...q });
    } else if (u < T_HIT && u >= T_SET) {
      pill(ctx, c, 'it sets again', GX, 150, { bg: c.s3, size: 15 });
    } else if (u >= T_POOL && u < T_SET) {
      pill(ctx, c, `it melts at ${MELT_C} °C`, GX, 150, { bg: c.flame, size: 15 });
    } else if (u < T_POOL && heat > 0.5) {
      pill(ctx, c, 'salt on the fire', GX, 150, { bg: c.warning, size: 15 });
    }
  }

  /** The glossy pool a cube of salt becomes at 801 degrees, and the cube's return. */
  _drawPuddle(ctx, c, x, y, k) {
    if (k <= 0.01) return;
    const col = lighten(c.labelMuted, 0.7);
    const rx = 24 + 32 * k, ry = 8 + 8 * k;
    ctx.save();
    ctx.globalAlpha *= k;
    ellipse(ctx, x, y + 4, rx, ry);
    ctx.fillStyle = darken(col, 0.35); ctx.fill();
    ellipse(ctx, x, y, rx, ry);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, x - rx * 0.28, y - ry * 0.34, rx * 0.4, ry * 0.3, -0.2);
    ctx.fillStyle = lighten(col, 0.45); ctx.fill();
    ctx.restore();
  }

  /**
   * The thermometer, ticked so the column is a reading and not a decoration:
   * 0 at the foot of the scale, the melt point at the top of it. The house
   * idiom is a labelled column rather than a live number (see EnergyJarKit's
   * drawThermometer), and the beat's chip says the 801 at the moment the column
   * reaches it.
   */
  _drawThermo(ctx, c, heat) {
    const X = 438, Y = 300;
    drawThermo(ctx, c, X, Y, heat, c.flame);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 11);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const [k, text] of [[0, '0'], [0.5, ''], [1, `${MELT_C} \u00b0C`]]) {
      const y = Y - 2 - 24 * k;
      ctx.fillRect(X + 5, y - 1, 4, 2);
      if (text) ctx.fillText(text, X + 12, y);
    }
  }

  _drawChips(ctx, c, t) {
    const st = this.stage;
    if (st === S_MELT) {
      if (this._heatT < HEAT_S) {
        const hot = this._heatT < T_SET;
        pill(ctx, c, hot ? 'a very hot flame' : 'out of the heat', 300, BOTTOM, {
          bg: hot ? c.flame : c.labelMuted, size: 15, scale: hot ? 1 + 0.04 * Math.sin(t * 5) : 1,
        });
      } else {
        pill(ctx, c, 'no bending: it bursts', 300, BOTTOM, { bg: c.good, size: 15 });
      }
      return;
    }
    if (st === S_BONDS) {
      const done = this._bonds >= 6;
      const q = popAt(done ? 9 : this.clock - (this._bonds ? BOND_S : 0), 0);
      if (done) pill(ctx, c, 'not one pair: six', 300, BOTTOM, { bg: c.warning, size: 15, ...q });
      else if (!this._bondT && !this._bonds) pill(ctx, c, 'count them', 300, BOTTOM, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (st === S_RATIO) pill(ctx, c, 'one enormous lattice', 300, BOTTOM, { bg: c.s3, size: 15 });
    if (st === S_WEB) pill(ctx, c, 'one giant checkerboard', 300, BOTTOM, { bg: c.good, size: 15 });
    if (st === S_SNAP) pill(ctx, c, 'six of the opposite kind', 300, BOTTOM, { bg: c.accent, size: 15 });
  }
}
