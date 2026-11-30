/**
 * SolubilityDialScene - blk-l03-05-02-s03 (observe). A real-sized 250 mL beaker
 * with its front cut away, the Crowd from II.4 inside it, and a spoonful of
 * solute that either vanishes into the water or piles up on the floor. Sugar and
 * salt are added by hand; the two gases are already in balance with the air
 * above the water and only move when the water is warmed. The record card keeps
 * the reading at 5 C and at 60 C for every solute the learner has saturated.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens card  - the glass is real-sized, the cut-away is the Crowd from II.4,
 *                  and the gram readouts are the real published numbers.
 *   1 Sugar      - add spoonfuls until one sits, read, then warm and add more.
 *   2 Salt       - the same again, and the comparison the slide asks for.
 *   3 CO2        - pick the gas: read it cold, warm it, watch it leave.
 *   4 Oxygen     - cold, then warm, once more.
 *
 * Canvas: a jiggling crowd, grains falling from a spoon, bubbles climbing out
 * of the water and crystals growing on the floor are all continuous motion.
 * Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, font, alpha, mix, darken, leader, rr } from '../shared/StoryKit.js';
import {
  SOLUTES, SOLUTE_KEYS, Beaker, Cutaway, OBS, REC_C, COLD_C, LADDER_C,
  fmt, fmtNum, dotTag, recKey, soluteCol, shortName, tName, isSolid, capacity,
  TEMP_OPTIONS, soluteOptions, drawGlass, drawThermo, drawMark, dotBall, DOSE,
} from './SolubilityKit.js';

const S_LENS = 0, S_SUGAR = 1, S_SALT = 2, S_CO2 = 3, S_O2 = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SUGAR, dwellMs: null }],
  [{ idx: S_SALT, dwellMs: null }],
  [{ idx: S_CO2, dwellMs: null }],
  [{ idx: S_O2, dwellMs: null }],
];
/** What each beat puts in the glass when the learner lands on it. */
const BEAT_SETUP = { [S_SUGAR]: 'sugar', [S_SALT]: 'salt', [S_CO2]: 'co2', [S_O2]: 'o2' };
const BEAT_GAS = { [S_CO2]: 'co2', [S_O2]: 'o2' };
/**
 * A gas reads itself off as soon as it settles, so the readings card is a tally
 * the learner can see. A mount that arrives straight at a later gas beat must
 * still show the reading the earlier gas beat landed, credited to that beat's
 * cold water - the solids are left alone, because a solid only reads once the
 * learner has spooned past saturation.
 */
const BEAT_ORDER = [S_SUGAR, S_SALT, S_CO2, S_O2];
const CELLS = [[474, 560], [566, 652]];
const CELL_C = [517, 609];

export class SolubilityDialScene extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A real-sized beaker of 100 millilitres of water with its front cut away, so the jiggling water ' +
    'molecules are visible. Add spoonfuls of sugar: after eight they stop dissolving and about 188 grams ' +
    'have gone in at 5 degrees. Warm the water to 60 degrees and it now holds 287 grams, so the pile ' +
    'vanishes. Salt is different: 36 grams whether cold or warm. Pick carbon dioxide gas and only 2.8 ' +
    'grams per litre stay in cold water, 0.6 in warm; oxygen is 13.2 milligrams per litre cold and 4.7 ' +
    'warm. Warm water holds more solid and less gas.';

  static CONTROLS = [
    { type: 'select', id: 'solute', label: 'Solute:', options: soluteOptions() },
    { type: 'select', id: 'temp', label: 'Water:', options: TEMP_OPTIONS },
    { type: 'button', id: 'add', label: 'Add a spoonful' },
    { type: 'button', id: 'again', label: 'Empty the glass' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bk = new Beaker();
    this._cw = new Cutaway(OBS.glass, 7);
    this._plate = { d: 0, u: 0 };
    this._pop = -1;
    this._foundAge = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath();
        g.moveTo(x - 11, y - 12); g.lineTo(x - 9, y + 12); g.lineTo(x + 9, y + 12); g.lineTo(x + 11, y - 12);
        g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = c.glass; g.stroke();
        g.beginPath(); g.moveTo(x - 13, y - 12); g.lineTo(x + 13, y - 12);
        g.lineWidth = 4; g.stroke();
        rr(g, x - 8, y + 2, 16, 10, 3); g.fillStyle = c.glass; g.fill();
      }, text: 'the glass is real-sized' },
      { icon: (g, x, y) => {
        for (let i = 0; i < 4; i += 1) {
          g.beginPath();
          g.arc(x - 14 + (i % 2) * 14, y - 7 + Math.floor(i / 2) * 14, 5.5, 0, Math.PI * 2);
          g.fillStyle = i < 3 ? c.glass : c.s2; g.fill();
        }
      }, text: 'the cut-away is the Crowd from II.4', sub: 'dissolved and undissolved both shown' },
      { icon: (g, x, y) => {
        rr(g, x - 16, y - 12, 32, 24, 5); g.fillStyle = mix(c.bgSurface, c.s2, 0.4); g.fill();
        g.beginPath();
        g.moveTo(x - 9, y - 4); g.lineTo(x - 1, y - 4);
        g.moveTo(x - 9, y + 3); g.lineTo(x + 5, y + 3);
        g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = c.label; g.stroke();
      }, text: 'the gram readouts are real values', sub: 'gases over 1 atm of the gas' },
    ];
  }

  enter(stage) {
    this._bk.set(BEAT_SETUP[stage] ?? 'sugar', COLD_C);
    // Credit each earlier gas beat's cold reading to that beat, so a resumed
    // mount reads the same card as one that watched the gas settle.
    for (const g of BEAT_ORDER.slice(0, BEAT_ORDER.indexOf(stage) + 1)) {
      const k = BEAT_SETUP[g];
      if (!isSolid(k)) this._bk.readings[recKey(k, COLD_C)] = capacity(k, COLD_C);
    }
    this._plate = { d: 0, u: 0 };
    this._pop = -1;
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'add' && !isSolid(this._bk.solute)) return true;
    return false;
  }

  isControlDisabled() { return this._bk.busy; }

  getControlValue(id) {
    if (id === 'solute') return this._bk.solute;
    if (id === 'temp') return String(this._bk.temp);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'solute') this._bk.set(value, this._bk.temp);
    else if (id === 'temp') this._setTemp(Number(value));
    else if (id === 'add') this._bk.add();
    else if (id === 'again') this._bk.set(this._bk.solute, this._bk.temp);
    this.requestUiUpdate?.();
  }

  _setTemp(C) {
    if (LADDER_C.includes(C)) this._bk.setTemp(C);
  }

  /** Tap the glass to add a spoonful; tap the thermometer to step the ladder. */
  pointerUp(p) {
    if (this.stage === S_LENS || this._bk.busy) return;
    const bk = this._bk;
    const g = OBS.glass;
    if (p.x > g.x0 - 16 && p.x < g.x1 + 16 && p.y > g.top - 12 && p.y < g.bot + 10) { bk.add(); return; }
    const th = OBS.thermo;
    if (p.x > th.x - 40 && p.x < th.x + 20 && p.y > th.top - 20 && p.y < th.bot + 14) {
      const i = LADDER_C.indexOf(bk.temp);
      bk.setTemp(LADDER_C[(i + 1) % LADDER_C.length]);
    }
  }

  // -- Frame ------------------------------------------------------------------

  update(d) {
    const bk = this._bk;
    if (bk.step(d) === 'spoon') this._pop = 0;
    // The plate is the one number display, so it is only ever written when the
    // water has stopped moving: a number that redrew every frame would read as
    // a different label in the same place.
    if (!bk.busy) {
      this._plate.d = bk.dissolved;
      this._plate.u = bk.solid ? bk.undissolved : bk.inAir;
    }
    if (this._pop >= 0) this._pop = Math.min(0.5, this._pop + d);
    if (bk.remember() && this._pattern() && this._foundAge < 0) {
      this._foundAge = 0;
      this.celebrate(OBS.glass.x0 + 78, 300, 30);
    }
    if (this._foundAge >= 0) this._foundAge += d;
  }

  /** True once the record holds both ends of the ladder for a solid and a gas. */
  _pattern() {
    let n = 0;
    for (const k of SOLUTE_KEYS) {
      if (REC_C.every((C) => this._bk.readings[recKey(k, C)] != null)) n += 1;
    }
    return n >= 2;
  }

  busy() {
    if (this._bk.busy) return true;
    return this._pop >= 0 && this._pop < 0.5;
  }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const bk = this._bk;
    drawShelf(ctx, c, OBS.shelfX0, OBS.shelfX1, OBS.shelfY);
    drawGlass(ctx, c, OBS.glass, this._cw, {
      solute: bk.solute, T: bk.shown, dissolved: bk.dissolved,
      undissolved: bk.undissolved, inAir: bk.inAir, bubbles: bk.bubbles, t,
    });
    if (bk.spoon) this._spoon(ctx, c, bk.spoon.u, t);
    drawThermo(ctx, c, OBS.thermo, bk.shown, !bk.warming);
    this._plateCard(ctx, c);
    this._recordCard(ctx, c);
    this._chrome(ctx, c, t);
  }

  /** The spoon, tipping over the rim with a stream of grains falling in. */
  _spoon(ctx, c, u, t) {
    const g = OBS.glass;
    const cx = g.x0 + (g.x1 - g.x0) * 0.62;
    const topY = 96;
    const drop = Math.min(1, u * 1.5);
    const col = soluteCol(c, this._bk.solute);
    ctx.save();
    ctx.translate(cx, topY);
    ctx.rotate(0.15 + 1.15 * drop);
    rr(ctx, -22, -13, 44, 26, 12);
    ctx.fillStyle = darken(c.waste, 0.4);
    ctx.fill();
    rr(ctx, -22, -16, 44, 26, 12);
    ctx.fillStyle = mix(c.waste, c.bgSurface, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -8); ctx.lineTo(52, -16);
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.strokeStyle = mix(c.waste, c.bgSurface, 0.2);
    ctx.stroke();
    const n = Math.max(2, Math.round(6 * (1 - drop * 0.7)));
    for (let i = 0; i < n; i += 1) dotBall(ctx, -13 + i * 5, -3 + (i % 2) * 5, 4, col, 'grain');
    ctx.restore();
    for (let i = 0; i < 5; i += 1) {
      const k = (u - i * 0.07) / 0.5;
      if (k <= 0 || k >= 1) continue;
      const y = topY + 26 + k * (g.waterY - topY - 28);
      dotBall(ctx, cx - 14 + i * 7 + Math.sin(t * 9 + i) * 1.5, y, 4, col, 'grain');
    }
  }

  _plateCard(ctx, c) {
    const p = OBS.plate;
    const bk = this._bk;
    const sol = SOLUTES[bk.solute];
    drawCard(ctx, c, p.x, p.y, p.w, p.h);

    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${sol.short ?? sol.name} in 100 mL of water`, p.x + 12, p.y + 16);
    ctx.beginPath();
    ctx.moveTo(p.x + p.w / 2, p.y + 30);
    ctx.lineTo(p.x + p.w / 2, p.y + p.h - 10);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();
    const halves = [
      { cx: p.x + 71, label: 'dissolved', val: this._plate.d, pop: this._pop >= 0 && this._pop < 0.5 },
      { cx: p.x + p.w - 71, label: bk.solid ? 'undissolved' : 'in the air', val: this._plate.u, pop: false },
    ];
    for (const half of halves) {
      pill(ctx, c, half.label, half.cx, p.y + 36, { bg: c.labelMuted, size: 14 });
      const big = half.pop ? Math.round(20 + 3 * (1 - this._pop / 0.5)) : 20;
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, big, true);
      ctx.textAlign = 'center';
      ctx.fillText(fmt(bk.solute, half.val), half.cx, p.y + 59);
    }
  }

  _recordCard(ctx, c) {
    const r = OBS.rec;
    const bk = this._bk;
    drawCard(ctx, c, r.x, r.y, r.w, r.h);
    pill(ctx, c, 'your readings', r.labelX, r.y + 24, { bg: c.labelMuted, size: 14, align: 'left' });
    for (let j = 0; j < 2; j += 1) pill(ctx, c, `${REC_C[j]} \u00b0C`, CELL_C[j], r.y + 52, { bg: c.s5, size: 14 });
    let filled = 0;
    SOLUTE_KEYS.forEach((k, i) => {
      const y = r.rows[i];
      const col = soluteCol(c, k);
      pill(ctx, c, shortName(k), r.labelX, y, {
        bg: k === bk.solute ? col : mix(c.bgSurface, col, 0.4),
        ink: k === bk.solute ? c.bgDeep : c.label, size: 14, align: 'left',
      });
      ctx.beginPath();
      ctx.moveTo(r.labelX, y + 25);
      ctx.lineTo(r.x + r.w - 14, y + 25);
      ctx.lineWidth = 2;
      ctx.strokeStyle = alpha(c.stroke, 0.45);
      ctx.stroke();
      for (let j = 0; j < 2; j += 1) {
        const [x0, x1] = CELLS[j];
        const val = bk.readings[recKey(k, REC_C[j])];
        if (val == null) {
          rr(ctx, x0, y - 22, x1 - x0, 44, 9);
          ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.15);
          ctx.fill();
          ctx.beginPath();
          ctx.arc((x0 + x1) / 2, y, 6, 0, Math.PI * 2);
          ctx.lineWidth = 2;
          ctx.strokeStyle = alpha(c.labelMuted, 0.55);
          ctx.stroke();
          continue;
        }
        filled += 1;
        rr(ctx, x0, y - 22, x1 - x0, 44, 9);
        ctx.fillStyle = col;
        ctx.fill();
        drawMark(ctx, c, x0 + 14, y, true, 5);
        ctx.fillStyle = c.bgDeep;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = font(c, 800, 17, true);
        ctx.fillText(fmtNum(k, val), (x0 + x1) / 2 + 6, y - 10);
        ctx.font = font(c, 800, 14);
        ctx.fillText(SOLUTES[k].unit, (x0 + x1) / 2 + 6, y + 10);
        if (k === bk.solute && bk.temp === REC_C[j] && !bk.busy) {
          rr(ctx, x0 - 2, y - 24, x1 - x0 + 4, 48, 10);
          ctx.lineWidth = 3;
          ctx.strokeStyle = c.accent;
          ctx.stroke();
        }
      }
    });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${filled} of 8`, r.labelX, r.y + 282);
  }

  _chrome(ctx, c, t) {
    const bk = this._bk;
    if (this.stage === S_LENS) return;
    pill(ctx, c, this._phase(), 24, 30, { bg: this._phaseCol(c), size: 15, align: 'left' });
    pill(ctx, c, dotTag(bk.solute), 24, 64, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, isSolid(bk.solute) ? `a spoonful = ${DOSE} g` : '1 atm of gas above', 24, 98, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, `${tName(bk.temp)} water`, 664, 30, { bg: c.s5, size: 15, align: 'right' });
    const tag = pill(ctx, c, 'the Crowd, magnified', 208, 152, { bg: c.accent, size: 14 });
    leader(ctx, tag.x0 + tag.w / 2, tag.y0 + tag.h, 240, 322, alpha(c.accent, 0.8), 0.8);
    this._tip(ctx, c);
    const hint = this._hint();
    if (hint) pill(ctx, c, hint, 208, 490, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _phase() {
    const bk = this._bk;
    if (bk.spoon) return 'spoonful in';
    if (bk.warming) return 'warming';
    if (bk.gasMoving) return bk.cap < bk.dissolved ? 'gas leaving' : 'gas coming back';
    if (bk.saturated) return 'saturated';
    return 'ready';
  }

  _phaseCol(c) {
    const bk = this._bk;
    if (bk.spoon || bk.warming || bk.gasMoving) return c.accent;
    return bk.saturated ? c.good : c.s5;
  }

  /** A chip beside the record when this beat's own job is done, and the discovery. */
  _tip(ctx, c) {
    const bk = this._bk;
    const done = (k) => REC_C.every((C) => bk.readings[recKey(k, C)] != null);
    let msg = null, col = c.s5;
    if (this.stage === S_SUGAR && done('sugar')) { msg = 'sugar: more dissolves'; col = c.good; }
    else if (this.stage === S_SALT && done('salt')) { msg = 'barely changes'; col = c.s5; }
    else if (BEAT_GAS[this.stage] && done(BEAT_GAS[this.stage])) { msg = 'cold holds more'; col = c.s6; }
    if (msg) pill(ctx, c, msg, 518, 440, { bg: col, size: 15 });
    if (this._foundAge >= 0) {
      const q = popAt(this._foundAge, 0.15);
      if (q) pill(ctx, c, 'warm: more solid, less gas', 518, 478, { bg: c.good, size: 15, ...q });
    }
  }

  _hint() {
    const bk = this._bk;
    if (bk.busy) return null;
    const done = (k) => REC_C.every((C) => bk.readings[recKey(k, C)] != null);
    if (isSolid(bk.solute)) {
      if (!bk.saturated) return 'keep adding spoonfuls';
      if (bk.temp === COLD_C) return 'now warm the water';
    } else if (bk.temp === COLD_C) {
      return 'warm the water and watch';
    }
    if (this.stage === S_SUGAR && done('sugar')) return 'try the salt next';
    if (this.stage === S_SALT && done('salt')) return 'try a gas next';
    if (this.stage === S_CO2 && done('co2')) return 'now the oxygen';
    return null;
  }
}
