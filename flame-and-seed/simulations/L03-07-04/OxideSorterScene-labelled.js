/**
 * OxideSorterScene (preset: labelled) - blk-l03-07-04-s03 (explain). One beat
 * per paragraph of the slide: the metals and their lattices, the non-metals and
 * their molecules, aluminium and silicon, the Tug-of-War the border comes from,
 * the rule itself, and finally chuna on acid soil with the carbon dioxide of
 * every fire and breath coming down as rain.
 *
 * Beats (splitSteps counts 6):
 *   0 metals     - the cut-away: an oxide ion takes a hydrogen off a water
 *                  molecule and becomes hydroxide; the water turns base.
 *   1 non-metals - the cut-away: a molecule joins a water molecule and lets a
 *                  bright hydrogen-ion ball go; the water turns acid.
 *   2 both       - alumina sits at the bottom, and so does sand.
 *   3 the tug    - a metal hands its electrons over wholly, a non-metal shares;
 *                  tap the panel to pull the rope again.
 *   4 the rule   - the table with the staircase, both beakers, confetti.
 *   5 the world  - chuna on sour soil, and the rain that is slightly acid.
 *
 * Canvas: ions crossing to a water molecule, a hydrogen ball drifting off, rain
 * falling and the indicator colour spreading are all motion. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  mix, darken, lighten, alpha, rr, ellipse, pill, popAt, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { atomCol, drawTug, bondKind } from '../shared/TugKit.js';
import {
  ELEMENTS, el, waterCol, liquidCol, WATER_CHIP, drawOxideArt, drawBeaker, drawOxideTable,
  drawWaterMol, drawHPlus, drawOxideIon, drawChuna, drawSoilPot, drawDiya, tableSize,
} from './OxideKit.js';

const S_METAL = 0, S_NONMETAL = 1, S_ODD = 2, S_TUG = 3, S_RULE = 4, S_WORLD = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_METAL, dwellMs: null }],
  [{ idx: S_NONMETAL, dwellMs: null }],
  [{ idx: S_ODD, dwellMs: null }],
  [{ idx: S_TUG, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_WORLD, dwellMs: null }],
];

const PANEL = { x: 16, y: 56, w: 396, h: 230 };
const SHELF = 462;
const BEAKER = { x: 110, w: 104, h: 130 };
const TBL = { x: 448, y: 74, s: 26 };
const TRAY_X = [478, 610], TRAY_Y = 252, TRAY_STEP = 46;
const DROP_S = 1.5;
const RAIN_S = 2.6;

/** The oxide each beat plays for itself, and the group each beat is about. */
const BEAT_SYM = ['Na', 'C', 'Al', 'Na', 'C', 'Ca'];
const BEAT_GROUP = [['Na', 'Mg', 'Ca'], ['C', 'S', 'P', 'N'], ['Al', 'Si'], [], [], [], []];
/** The result every oxide gets, shown on the corner table throughout. */
const RECORD = { Na: 'base', Mg: 'base', Ca: 'base', Al: 'none', C: 'acid', S: 'acid', P: 'acid', N: 'acid', Si: 'none' };

export class OxideSorterSceneLabelled extends StoryScene {
  static CONTINUOUS = false;    // comes to rest: see busy() - only the replays move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One beat per paragraph. Metals on the left give ionic lattices: in water an oxide ion takes a hydrogen off a ' +
    'water molecule, becomes hydroxide, and the water turns base. Non-metals on the right give covalent ' +
    'molecules: they join a water molecule and let a hydrogen ion go, and the water turns acid. Aluminium near ' +
    'the staircase does both depending on what it meets, and sand does almost nothing. The border is the same ' +
    'one that divides metals from non-metals: a metal hands its electrons over wholly, a non-metal shares. ' +
    'Most metal oxides are bases and most non-metal oxides are acids, the staircase is the border, and the ' +
    'elements nearest it are the exceptions. Chuna sweetens acid soil, and the carbon dioxide of every fire ' +
    'and breath turns rain slightly acid and very slowly pushes the sea pH down, though the sea is still ' +
    'alkaline at about pH 8.';

  static CONTROLS = [
    {
      type: 'select', id: 'oxide', label: 'Oxide:',
      options: ELEMENTS.map((e) => ({ value: e.sym, label: e.name })),
    },
    { type: 'button', id: 'drop', label: 'Drop it in the water' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sel = 'Na';
    this._last = null;      // the oxide whose result is on show
    this._drop = null;      // { sym, k } while an oxide is going into the water
    this._hit = null;       // 'base' | 'acid' | 'none' once one has settled
    this._mix = 0;          // how far the indicator colour has spread
    this._rain = -1;        // seconds into the world beat, or -1
    this._sweet = 0;        // 1 once the chuna has sweetened the soil: it must stick
    this._tug = -1;         // seconds into a rope pull, or -1
    this._cheer = 0;        // the confetti on the rule beat
  }

  enter(stage) {
    this._drop = null;
    this._hit = null;
    this._last = null;
    this._mix = 0;
    this._rain = -1;
    this._sweet = 0;
    this._tug = -1;
    this._sel = BEAT_SYM[stage];
    this._cheer = 0;
    if (stage <= S_ODD) this._begin(this._sel);
  }

  isControlHidden() { return this.stage >= S_TUG; }
  isControlDisabled() { return !!this._drop; }
  getControlValue(id) { return id === 'oxide' ? this._sel : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'oxide' && el(value)) this._sel = value;
    else if (id === 'drop') this._begin(this._sel);
    this.requestUiUpdate?.();
  }

  _begin(sym) {
    this._sel = sym;
    this._drop = { sym, k: 0 };
    this._hit = null;
    this._last = null;
    this._mix = 0;
  }

  busy() { return !!this._drop || this._rain >= 0 || this._tug >= 0; }

  update(d) {
    if (this._drop) {
      this._drop.k = Math.min(1, this._drop.k + d / DROP_S);
      this._mix = Math.max(0, Math.min(1, (this._drop.k - 0.45) / 0.4));
      if (this._drop.k >= 1) {
        this._hit = el(this._drop.sym).water;
        this._last = this._drop.sym;
        this._mix = 1;
        this._drop = null;
        this.requestUiUpdate?.();
      }
    }
    if (this._rain >= 0) {
      this._rain += d;
      if (this._rain >= RAIN_S) { this._rain = -1; this._sweet = 1; }
    }
    if (this._tug >= 0) {
      this._tug += d / 1.2;
      if (this._tug >= 1) this._tug = -1;
    }
    if (this.stage === S_RULE && this._cheer === 0 && this.age > 0.7) {
      this._cheer = 1;
      this.celebrate(PANEL.x + PANEL.w / 2, 200, 32);
    }
  }

  pointerUp(p) {
    if (this._drop) return;
    if (this.stage === S_TUG) {
      if (p.x > PANEL.x && p.x < PANEL.x + PANEL.w && p.y > PANEL.y && p.y < PANEL.y + PANEL.h) {
        this._tug = 0;
        this.requestUiUpdate?.();
      }
      return;
    }
    if (this.stage === S_WORLD) {
      if (p.x < 216 && p.y > 170 && p.y < SHELF) { this._rain = 0; this.requestUiUpdate?.(); }
      return;
    }
    const hit = this._trayHit(p);
    if (hit) this._begin(hit);
  }

  _trayHit(p) {
    let found = null;
    ELEMENTS.forEach((e, i) => {
      const cx = TRAY_X[i % 2], cy = TRAY_Y + Math.floor(i / 2) * TRAY_STEP;
      if (!found && p.x > cx - 54 && p.x < cx + 54 && p.y > cy - 16 && p.y < cy + 16) found = e.sym;
    });
    return found;
  }

  // -- Drawing ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 668, SHELF);
    const stage = this.stage;
    if (stage <= S_ODD) this._drawCutaway(ctx, c, t);
    else if (stage === S_TUG) this._drawTug(ctx, c, t);
    else if (stage === S_RULE) this._drawRule(ctx, c, t);
    else this._drawWorld(ctx, c, t);
    if (stage !== S_RULE) this._drawTable(ctx, c, t);
    if (stage <= S_ODD) this._drawTray(ctx, c, t);
    this._drawBand(ctx, c, t);
  }

  /** Beats 0-2: the cut-away of water, magnified, with the oxide going in. */
  _drawCutaway(ctx, c, t) {
    const e = el(this._drop ? this._drop.sym : this._sel);
    const water = this._hit || e.water;
    const k = this._drop ? this._drop.k : 1;
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    const px = PANEL.x + 4, py = PANEL.y + 4, pw = PANEL.w - 8, ph = PANEL.h - 8;
    rr(ctx, px, py, pw, ph, 9);
    ctx.fillStyle = mix(mix(c.bgSurface, c.glass, 0.16), liquidCol(c, water, 0.3), this._mix);
    ctx.fill();
    ctx.save();
    rr(ctx, px, py, pw, ph, 9);
    ctx.clip();
    const spots = [[px + 76, py + 118], [px + 198, py + 150], [px + 320, py + 118]];
    spots.forEach((s, i) => {
      const grabbed = i === 1 && water === 'base' && k > 0.62;
      drawWaterMol(ctx, c, s[0], s[1], 28, {
        h: grabbed ? 1 : 2,
        mood: water === 'base' ? 'happy' : 'flat',
      });
    });
    const down = Math.min(1, k / 0.35);
    const dy = py + 34 - (1 - down) * 12;
    if (water === 'base') {
      drawOxideArt(ctx, c, e, px + 198, dy, 42, t, { col: atomCol(c, e.sym), breathe: false });
      if (k > 0.4) {
        const grab = Math.max(0, Math.min(1, (k - 0.4) / 0.22));
        drawOxideIon(ctx, c, px + 150 + 10 * grab, py + 142, 15, { happy: grab > 0.6 });
        if (grab > 0.55) {
          const u = (grab - 0.55) / 0.45;
          const hx = px + 160 + u * 20, hy = py + 128 - u * 20;
          const hCol = lighten(atomCol(c, 'H'), 0.2);
          ctx.beginPath();
          ctx.arc(hx, hy + 2, 5, 0, Math.PI * 2);
          ctx.fillStyle = darken(hCol, 0.3);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(hx, hy, 5, 0, Math.PI * 2);
          ctx.fillStyle = hCol;
          ctx.fill();
        }
      }
    } else if (water === 'acid') {
      drawOxideArt(ctx, c, e, px + 198, dy, 44, t, { breathe: false });
      if (k > 0.42) {
        const go = Math.max(0, Math.min(1, (k - 0.42) / 0.25));
        drawHPlus(ctx, c, px + 198 + go * 96, py + 108 - go * 44 + Math.sin(t * 2) * 2, 10, t);
      }
    } else {
      const sink = Math.min(1, k / 0.4);
      drawOxideArt(ctx, c, e, px + 198, py + 40 + sink * (ph - 68), 52, t, { breathe: false });
      if (k > 0.6) pill(ctx, c, 'nothing happens', px + 198, py + ph - 16, { bg: c.labelMuted, size: 15 });
    }
    ctx.restore();
    // The beaker below, and the three labels the slide gives the exchange.
    drawBeaker(ctx, c, BEAKER.x, SHELF, BEAKER.w, BEAKER.h, {
      col: waterCol(c, water),
      liq: mix(mix(c.bgSurface, c.glass, 0.32), liquidCol(c, water, 0.62), this._mix),
      level: 0.6,
    });
    if (this._drop) return;
    if (this.stage === S_ODD) {
      const rows = [
        ['with an acid: a base', c.s7],
        ['with a base: an acid', c.s6],
        ['sand: nothing', c.labelMuted],
      ];
      rows.forEach((r, i) => {
        const q = popAt(this.age, DROP_S * 0.8 + i * 0.14);
        if (q) pill(ctx, c, r[0], 268, 348 + i * 38, { bg: r[1], size: 15, ...q });
      });
    } else {
      const notes = {
        base: ['oxide ion grabs an H', 'becomes hydroxide', 'the water turns base'],
        acid: ['joins a water molecule', 'lets a hydrogen ion go', 'the water turns acid'],
        none: ['will not react', 'with plain water', 'nothing at all'],
      }[water];
      notes.forEach((n, i) => {
        const q = popAt(this.age, DROP_S * 0.8 + i * 0.14);
        if (q) pill(ctx, c, n, 268, 348 + i * 38, { bg: i === 2 ? waterCol(c, water) : c.labelMuted, size: 15, ...q });
      });
    }
  }

  /** Beat 3: where the border comes from - the Tug-of-War, twice. */
  _drawTug(ctx, c, t) {
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    const g = this._tug >= 0 ? Math.sin(this._tug * Math.PI) : 0;
    const kC = bondKind('C', 'O');
    drawTug(ctx, c, 'Na', 'O', 1, PANEL.x + 56, PANEL.x + 300, PANEL.y + 48, t, { charges: true });
    drawTug(ctx, c, 'C', 'O', 0.5 + 0.5 * g, PANEL.x + 56, PANEL.x + 300, PANEL.y + 164, t);
    pill(ctx, c, 'hands them all over', 150, 320, { bg: c.s1, size: 15 });
    pill(ctx, c, 'an oxide ion', 150, 356, { bg: c.s7, size: 15 });
    pill(ctx, c, 'shares them', 330, 320, { bg: c.s4, size: 15 });
    pill(ctx, c, `${kC.short}: an acid`, 330, 356, { bg: c.s6, size: 15 });
    if (this._tug < 0) {
      pill(ctx, c, 'tap the rope to pull again', PANEL.x + PANEL.w / 2, 404,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** Beat 4: the rule, with the table big and both beakers beneath it. */
  _drawRule(ctx, c, t) {
    const s = 40, x = PANEL.x + 26, y = PANEL.y + 12;
    const sz = tableSize(s);
    drawCard(ctx, c, x - 18, y - 18, sz.w + 36, sz.h + 30);
    drawOxideTable(ctx, c, x, y, s, { result: RECORD, border: true });
    const rules = [
      ['metal oxides: bases', c.s7, 0.2],
      ['non-metal oxides: acids', c.s6, 0.5],
      ['the odd two: depends', c.warning, 0.8],
      ['the staircase: the border', c.accent, 1.0],
    ];
    rules.forEach((r, i) => {
      const q = popAt(this.age, r[2]);
      if (q) pill(ctx, c, r[0], 552, 86 + i * 48, { bg: r[1], size: 15, ...q });
    });
    const q2 = popAt(this.age, 1.3);
    if (q2) pill(ctx, c, 'one border, both words', 552, 274, { bg: c.warning, size: 15, ...q2 });
    [['basic', 200, c.s7, 'base'], ['acidic', 320, c.s6, 'acid']].forEach(([lab, bx, col, key]) => {
      pill(ctx, c, lab, bx, 314, { bg: col, size: 15 });
      drawBeaker(ctx, c, bx, SHELF, 92, 110, { col, liq: liquidCol(c, key, 0.62), level: 0.6 });
    });
  }

  /** Beat 5: chuna on sour soil, and the rain that is slightly acid. */
  _drawWorld(ctx, c, t) {
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    const raining = this._rain >= 0;
    const sweet = raining ? Math.max(0, Math.min(1, (this._rain - 0.5) / 0.9)) : this._sweet;
    drawSoilPot(ctx, c, 108, 264, { acid: 1 - sweet });
    drawChuna(ctx, c, 108, raining ? 216 - sweet * 4 : 224, 62, t, {});
    pill(ctx, c, 'chuna', 108, 330, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, sweet > 0.5 ? 'sweetened' : 'acid soil', 108, 300, { bg: sweet > 0.5 ? c.good : c.s6, size: 15 });
    drawDiya(ctx, c, 306, 236, t);
    const rise = raining ? this._rain : t * 0.3;
    for (let i = 0; i < 8; i++) {
      const u = Math.max(0, Math.min(1, (rise * 0.55 + i * 0.11) % 1));
      if (u <= 0) continue;
      dot(ctx, 306 + Math.sin(i * 1.7 + u * 3) * (8 + u * 18), 206 - u * 62, c.s6, 5 - u);
    }
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(268 + i * 38, 124 + (i === 1 ? -7 : 0), 21, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.4);
      ctx.fill();
    }
    if (raining) {
      for (let i = 0; i < 14; i++) {
        const u = (this._rain * 1.7 + i * 0.37) % 1;
        ctx.beginPath();
        ctx.moveTo(250 + i * 8, 134 + u * 84);
        ctx.lineTo(246 + i * 8, 146 + u * 84);
        ctx.strokeStyle = alpha(c.water, 0.85);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
    ellipse(ctx, 306, 252, 52, 11);
    ctx.fillStyle = darken(mix(c.bgSurface, c.water, 0.5), 0.3);
    ctx.fill();
    ellipse(ctx, 306, 249, 52, 11);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.5);
    ctx.fill();
    ellipse(ctx, 292, 246, 20, 4);
    ctx.fillStyle = lighten(mix(c.bgSurface, c.water, 0.5), 0.35);
    ctx.fill();
    pill(ctx, c, 'every fire, every breath', 306, 70, { bg: c.s6, size: 15 });
    pill(ctx, c, 'rain: slightly acid', 306, 300, { bg: c.accent, size: 15 });
    pill(ctx, c, 'the sea: near pH 8', 306, 336, { bg: c.good, size: 15 });
    if (!raining && !this._sweet) {
      pill(ctx, c, 'tap the pot to sweeten it', 216, SHELF - 22, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The Book I table, in the corner, coloured by what every oxide did. */
  _drawTable(ctx, c, t) {
    const sz = tableSize(TBL.s);
    drawCard(ctx, c, TBL.x - 18, TBL.y - 18, sz.w + 36, sz.h + 30);
    drawOxideTable(ctx, c, TBL.x, TBL.y, TBL.s, {
      result: RECORD,
      sel: BEAT_GROUP[this.stage],
      border: this.stage === S_ODD || this.stage === S_TUG,
    });
  }

  /** The tray of nine oxides: the one live control of this scene. */
  _drawTray(ctx, c, t) {
    const group = BEAT_GROUP[this.stage];
    pill(ctx, c, 'the nine oxides', 478, 222, { bg: c.labelMuted, size: 14 });
    ELEMENTS.forEach((e, i) => {
      const cx = TRAY_X[i % 2], cy = TRAY_Y + Math.floor(i / 2) * TRAY_STEP;
      const bg = e.sym === this._last ? waterCol(c, e.water) : e.sym === this._sel ? c.accent : c.labelMuted;
      const r = pill(ctx, c, e.oxide, cx, cy, { bg, size: 15 });
      if (group.includes(e.sym)) {
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2.5;
        rr(ctx, r.x0 - 5, r.y0 - 5, r.w + 10, r.h + 10, r.h / 2 + 5);
        ctx.stroke();
      }
    });
  }

  _drawBand(ctx, c, t) {
    const stage = this.stage;
    let text = 'tap an oxide, then drop it in';
    let bg = c.accent;
    if (stage === S_ODD) { text = 'the odd two: Al and Si'; bg = c.warning; }
    else if (stage === S_TUG) { text = 'one border, two different givings'; bg = c.warning; }
    else if (stage === S_RULE) { text = 'the metal and non-metal line'; bg = c.good; }
    else if (stage === S_WORLD) { text = 'rock and soil hold the sea near pH 8'; bg = c.good; }
    pill(ctx, c, text, 20, 498, { bg, size: 15, align: 'left' });
    if (stage <= S_NONMETAL) {
      let x = 660;
      for (const b of [['a lattice: ions', c.s1, this._hit === 'base'], ['a molecule: sharing', c.s4, this._hit === 'acid']]) {
        x -= pill(ctx, c, b[0], x, 498, { bg: b[2] ? b[1] : c.labelMuted, size: 14, align: 'right' }).w + 8;
      }
    }
  }
}

function dot(ctx, x, y, col, r) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
}
