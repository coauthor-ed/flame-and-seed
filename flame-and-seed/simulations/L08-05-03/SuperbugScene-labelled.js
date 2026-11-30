/**
 * SuperbugScene-labelled - blk-l08-05-03-s03 (explain). The slide's six
 * paragraphs, one beat each, with the part each paragraph names named on the
 * bench: the tiny changed minority, the drug taking everything else, the full
 * course catching the stragglers too, a year with no drug, the farmer, and the
 * three words the slide ends on.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Few     - a full dish, the loupe on the one changed cell in a thousand,
 *               and the label that it was neither help nor harm.
 *   1 Select  - the drug goes in, the ordinary cells go, the changed ones stay
 *               and breed back. One label lights per phase, so the run is
 *               named while it happens.
 *   2 Full    - a full course: nearly all die, most of the changed ones too,
 *               fewer survivors.
 *   3 None    - a year with no drug: the changed ribosome is slower, and the
 *               share falls a little without the drug.
 *   4 Farmer  - the same rules with a chooser: fifty generations of the
 *               leafiest mustard, and the plant is a cabbage.
 *   5 A week  - the chain, one card per step, and the three words it ends on.
 *
 * Canvas: the colony dividing and dying, and a generation of plants growing,
 * are motion; the labels ride on top of the same bench the observe slide uses,
 * so the two read as one world. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, rr, mix, alpha } from '../shared/StoryKit.js';
import {
  DISH, LOUPE, SOIL, TRACK, MBAR, M_LABEL, M_PHASE, PLANT_N,
  ARROW, clamp,
  ordCol, resCol, count, shareStr,
  drawDish, drawBact, drawLoupe, drawDrug, drawCellCut,
  drawDayTrack, drawLogCard, drawSoil, drawMustard, drawVeg,
  Colony, MustardRun, TRAITS, MUSTARD_GENS,
} from './SuperbugKit.js';

const S_FEW = 0, S_SELECT = 1, S_FULL = 2, S_NONE = 3, S_FARMER = 4, S_WEEK = 5;

const BEAT_STEP_MAP = [
  [{ idx: S_FEW, dwellMs: null }],
  [{ idx: S_SELECT, dwellMs: null }],
  [{ idx: S_FULL, dwellMs: null }],
  [{ idx: S_NONE, dwellMs: null }],
  [{ idx: S_FARMER, dwellMs: null }],
  [{ idx: S_WEEK, dwellMs: null }],
];

const LAB = { x: 348, y: 62, w: 312, h: 238 };
const LAB_ROWS = [96, 144, 192, 240, 286];
const CUT = { x: 348, y: 306, w: 312, h: 170 };
const CUT_S = 0.78;
const CUT_CELLS = [
  { x: CUT.x + 80, y: CUT.y + 74, changed: false },
  { x: CUT.x + 232, y: CUT.y + 74, changed: true },
];
const CUT_DOCK = 2 * CUT_S;
const NAME_Y = 430;
const FIT_Y = 458;
const PLANT_S = 1.5;
const PLANT_DX = (SOIL.x1 - SOIL.x - 56) / (PLANT_N - 1);
const plantX = (i) => SOIL.x + 28 + i * PLANT_DX;
const VEG_BASE = 200;
const VEG_Y = 452;
const SHELF_Y = 484;
const CLAIM_AT = { x: 176, y: 62 };
const MBAR_W = 310;

/** The labels each beat names, and the one that is live at each phase. */
const LABELS = {
  [S_FEW]: ['a million cells', '1 in 1,000 changed', 'neither help nor harm'],
  [S_SELECT]: ['the drug goes in', 'almost all the ordinary cells go', 'the changed ones stay', 'they breed back'],
  [S_FULL]: ['nearly all die', 'most changed ones too', 'fewer survivors'],
  [S_NONE]: ['no drug at all', 'a slower ribosome', 'the share falls'],
  [S_FARMER]: ['a farmer chooses', 'fifty generations', 'a cabbage'],
};
const LIVE = {
  [S_FEW]: { '': -1 },
  [S_SELECT]: { dose: 0, clear: 1, hold: 1, breed: 2, rest: 3 },
  [S_FULL]: { dose: 0, clear: 0, breed: 1, rest: 2 },
  [S_NONE]: { dose: 0, breed: 0, year: 1, rest: 2 },
  [S_FARMER]: { '': -1 },
};
const CLAIM = {
  [S_FEW]: 'a tiny minority',
  [S_SELECT]: 'the survivors breed back',
  [S_FULL]: 'fewer survivors, less selection',
  [S_NONE]: 'no advantage without the drug',
  [S_FARMER]: 'a cabbage, from a weed',
  [S_WEEK]: 'natural selection, in a week',
};
const STAGE_ROUTE = { [S_FEW]: { dose: 'low', course: 'stop' }, [S_SELECT]: { dose: 'low', course: 'stop' }, [S_FULL]: { dose: 'full', course: 'finish' }, [S_NONE]: { dose: 'none', course: 'none' } };
const ROUTE_CHIP = { [S_FEW]: 'before the drug', [S_SELECT]: 'low dose, stopped early', [S_FULL]: 'full dose, course finished', [S_NONE]: 'no antibiotic, a year' };

/** The three steps of the chain, and the three words it ends on. */
const CHAIN = [
  { id: 'slip', text: 'a copying slip' },
  { id: 'drug', text: 'the drug takes nearly all' },
  { id: 'breed', text: 'the survivors breed' },
];
const TAKEAWAY = ['a weak dose breeds it', 'the drug is the selector', 'mustard became cabbage'];
const CHAIN_X = [20, 240, 460];

export class SuperbugSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Among a million bacteria about a thousand carry a copying slip that changed one letter in the ribosome\'s ' +
    'drug-binding slot, so the drug grips them far more weakly, and before the drug that change was neither help nor ' +
    'harm. Dose the colony and the drug kills almost all the ordinary bacteria and leaves the changed ones, and a ' +
    'few dormant ordinary cells survive it too; stopped early, the survivors are nearly all changed, they breed ' +
    'back to a million, and the next infection is a strain the drug does nothing about. A full dose held long ' +
    'enough kills nearly all, including most changed cells, so there are fewer survivors and less selection. With ' +
    'no antibiotic the share drifts or falls slightly, because the changed ribosome is a little slower. The ' +
    'mustard is the same thing with a farmer as the chooser: fifty generations of the leafiest plants make a cabbage.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Give the drug' },
    { type: 'button', id: 'second', label: 'Second infection' },
    { type: 'select', id: 'choose', label: 'Choose:', options: [
      { value: 'leaf', label: 'the leafiest' },
      { value: 'bud', label: 'the biggest buds' },
      { value: 'none', label: 'nobody chooses' },
    ] },
    { type: 'button', id: 'gens', label: 'Run 50 generations' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Colony();
    this._mustard = new MustardRun();
    this._choose = 'leaf';
    this._popped = false;
    this._week = 0;
  }

  // -- Beats ------------------------------------------------------------------------------

  enter(stage) {
    this._popped = false;
    this._week = 0;
    // the colony is armed on every beat, including the two beats that do not
    // draw it: a scene mounted straight onto the mustard or the week frame
    // must hold the same route as one that walked there, or the saved run
    // credits a dish the learner never saw
    this._app.arm(STAGE_ROUTE[stage] || STAGE_ROUTE[S_FEW]);
    if (stage === S_FARMER) this._mustard.reset(this._choose);
  }

  // -- Controls ---------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'choose' || id === 'gens') return this.stage !== S_FARMER;
    if (this.stage === S_FARMER || this.stage === S_WEEK) return true;
    if (id === 'second') return this.stage !== S_SELECT && this.stage !== S_FULL;
    return false;
  }

  isControlDisabled(id) {
    if (this.stage === S_FARMER) return this._mustard.go && !this._mustard.done;
    const running = this._app.go && !this._app.done;
    if (id === 'run') return running;
    if (id === 'second') return running || !this._app.done;
    return false;
  }

  getControlValue(id) { return id === 'choose' ? this._choose : undefined; }

  onControlChange(id, value) {
    if (this.isControlHidden(id) || this.isControlDisabled(id)) return;
    if (id === 'run') this._app.arm(STAGE_ROUTE[this.stage]).start();
    else if (id === 'second') this._app.second();
    else if (id === 'choose') { this._choose = value; this._mustard.reset(value); }
    else if (id === 'gens') this._mustard.reset(this._choose).start();
    this.requestUiUpdate?.();
  }

  // -- The frame ---------------------------------------------------------------------------

  update(d) {
    if (this.stage === S_FARMER) {
      const e = this._mustard.step(d);
      if (e === 'done' && !this._popped) { this._popped = true; this._mustard.freeze(); this.celebrate(340, 300); }
      return;
    }
    if (this.stage === S_WEEK) {
      if (this._week < 1.2) { this._week += d; if (this._week >= 1.2) this.celebrate(340, 180); }
      return;
    }
    if (this._app.go && !this._app.done) this._app.step(d);
  }

  busy() {
    if (this.stage === S_FARMER) return this._mustard.go && !this._mustard.done;
    if (this.stage === S_WEEK) return this._week < 1.2;
    return this._app.go && !this._app.done;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 668, SHELF_Y);
    if (this.stage === S_WEEK) this._drawWeek(ctx, c, t);
    else if (this.stage === S_FARMER) this._drawFarmer(ctx, c, t);
    else this._drawDish(ctx, c, t);
  }

  // -- the four bench beats -------------------------------------------------------------------

  _drawDish(ctx, c, t) {
    const app = this._app;
    const s = app.shown;
    pill(ctx, c, 'in the patient', M_LABEL.x, M_LABEL.y, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, ROUTE_CHIP[this.stage], M_PHASE.x, M_PHASE.y, { bg: c.accent, size: 15, align: 'right' });

    drawDish(ctx, c, { sheen: true });
    for (const cell of app.dish.byRank) {
      if (!cell.in && (cell.dead >= 1 || cell.dead <= 0)) continue;
      drawBact(ctx, c, cell.x, cell.y, cell.r, {
        col: cell.res ? resCol(c) : ordCol(c), t, ph: cell.ph, rot: cell.rot,
        pop: cell.in ? cell.pop : 0, dead: cell.dying ? cell.dead : 0,
      });
    }
    if (app.drug > 0.02) this._drawDrugInDish(ctx, c, t, app.drug);

    if (app.dish.shownChanged && s.share < 0.5) {
      const ch = app.dish.changed;
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = alpha(c.s5, 0.8);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(LOUPE.x - 20, LOUPE.y - 10);
      ctx.lineTo(ch.x + 2, ch.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      drawLoupe(ctx, c, LOUPE.x, LOUPE.y, LOUPE.r, t, { tip: true });
      pill(ctx, c, '1 in 1,000', LOUPE.x, LOUPE.y + LOUPE.r + 18, { bg: c.s5, size: 14 });
    }

    this._drawLabels(ctx, c, t, app);
    this._drawCut(ctx, c, t, app);
    drawLogCard(ctx, c, app.rows, { title: 'the record' });
    if (app.go && !app.done) return;
    const p = popAt(this.age, 0.25);
    if (p) pill(ctx, c, CLAIM[this.stage], CLAIM_AT.x, CLAIM_AT.y, { bg: c.accent, size: 15, ...p });
  }

  _drawDrugInDish(ctx, c, t, k) {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const u = (t * 0.7 + i / n) % 1;
      const x = DISH.cx - DISH.rx * 0.55 + (i / (n - 1)) * DISH.rx * 1.1;
      const y = DISH.cy - DISH.ry * 0.7 + u * DISH.ry * 0.5;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, 0.75 * (1 - u) * k);
      ctx.fill();
    }
    ctx.save();
    ctx.globalAlpha = 0.1 * k;
    ctx.beginPath();
    ctx.ellipse(DISH.cx, DISH.cy, DISH.rx, DISH.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.restore();
  }

  /** The label column: one row per thing this paragraph names, one lit at a time. */
  _drawLabels(ctx, c, t, app) {
    drawCard(ctx, c, LAB.x, LAB.y, LAB.w, LAB.h);
    const rows = LABELS[this.stage] || [];
    const map = LIVE[this.stage] || { '': -1 };
    const live = this.stage === S_FARMER ? (this._mustard.done ? 2 : 0) : (map[this._app.kind] ?? -1);
    rows.forEach((text, i) => {
      const on = i === live;
      pill(ctx, c, text, LAB.x + 20, LAB_ROWS[i], { bg: on ? c.accent : c.raised, size: 15, align: 'left', ink: on ? c.bgDeep : c.label });
      if (on) {
        ctx.beginPath();
        ctx.arc(LAB.x + LAB.w - 26, LAB_ROWS[i] - 1, 6, 0, Math.PI * 2);
        ctx.fillStyle = c.accent;
        ctx.fill();
      }
    });
    if (!rows.length) return;
    // the numbers, under the names, so the counts belong to the labels
    const s = app.shown;
    pill(ctx, c, `${count(s.n)} cells`, LAB.x + 20, LAB_ROWS[4], { bg: c.raised, size: 15, align: 'left', ink: c.label });
    pill(ctx, c, shareStr(s.share), LAB.x + LAB.w - 20, LAB_ROWS[4], { bg: resCol(c), size: 15, align: 'right' });
  }

  /** The close-up, small: the drug, the slot, and the one letter that changed. */
  _drawCut(ctx, c, t, app) {
    drawCard(ctx, c, CUT.x, CUT.y, CUT.w, CUT.h);
    pill(ctx, c, 'in the cell', CUT.x + 16, CUT.y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
    const dosing = app.go && app.started && (app.kind === 'dose' || app.kind === 'clear');
    const k = dosing ? clamp(app.u * 2, 0, 1) : 1;
    for (const cell of CUT_CELLS) {
      drawCellCut(ctx, c, cell.x, cell.y, CUT_S, t, { changed: cell.changed });
      // the changed one takes the same plug only part of the way in: a weak grip, not none
      const dk = cell.changed ? Math.min(k, 0.65) : k;
      const y = cell.y + CUT_DOCK - (1 - dk) * 60;
      drawDrug(ctx, c, cell.x + 68 * CUT_S * 0.2, y, 0.6, { k: dk, t });
      pill(ctx, c, cell.changed ? 'one letter off' : 'ordinary', cell.x, NAME_Y, { bg: cell.changed ? c.s5 : c.labelMuted, size: 14 });
      pill(ctx, c, cell.changed ? 'a poor fit' : 'it fits', cell.x, FIT_Y, { bg: cell.changed ? c.bad : c.good, size: 14 });
    }
  }

  // -- the farmer beat ------------------------------------------------------------------------

  _drawFarmer(ctx, c, t) {
    const m = this._mustard;
    const tr = m.top();
    pill(ctx, c, 'the same rules, a farmer', M_LABEL.x, M_LABEL.y, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, MUSTARD_GENS + ' generations', M_PHASE.x, M_PHASE.y, { bg: c.accent, size: 15, align: 'right' });
    drawCard(ctx, c, LAB.x, LAB.y, LAB.w, LAB.h);
    const rows = LABELS[S_FARMER];
    const live = m.done ? 2 : 0;
    rows.forEach((text, i) => {
      const on = i === live;
      pill(ctx, c, text, LAB.x + 20, LAB_ROWS[i], { bg: on ? c.accent : c.raised, size: 15, align: 'left', ink: on ? c.bgDeep : c.label });
      if (on) {
        ctx.beginPath();
        ctx.arc(LAB.x + LAB.w - 26, LAB_ROWS[i] - 1, 6, 0, Math.PI * 2);
        ctx.fillStyle = c.accent;
        ctx.fill();
      }
    });
    pill(ctx, c, m.done ? m.shown.veg : 'still wild mustard', LAB.x + 20, LAB_ROWS[4], { bg: c.s3, size: 15, align: 'left' });

    pill(ctx, c, tr.name, 20, 258, { bg: c.s2, size: 15, align: 'left' });
    m.drawBar(ctx, c, MBAR.x, MBAR.y, MBAR_W, MBAR.h, tr.id === 'none' ? 'leaf' : tr.id);
    drawSoil(ctx, c);
    m.plants.forEach((p, i) => drawMustard(ctx, c, plantX(i), SOIL.base, PLANT_S, p, { t, ph: p.ph }));
    if (tr.id !== 'none') {
      let bi = 0;
      m.plants.forEach((p, i) => { if (p[tr.id] > m.plants[bi][tr.id]) bi = i; });
      rr(ctx, plantX(bi) - 27, SOIL.base - 9, 54, 9, 4);
      ctx.fillStyle = mix(c.bgDeep, c.s2, 0.45);
      ctx.fill();
    }
    pill(ctx, c, 'generations', TRACK.x - 12, TRACK.y, { bg: c.labelMuted, size: 14, align: 'right' });
    drawDayTrack(ctx, c, TRACK.x, TRACK.y, TRACK.x1 - TRACK.x, MUSTARD_GENS, m.gen / MUSTARD_GENS);
    let px = 20;
    for (const tt of TRAITS) {
      const on = m.choose === tt.id;
      px += pill(ctx, c, `${tt.name} ${ARROW} ${tt.veg}`, px, VEG_Y, {
        bg: on ? c.s3 : c.raised, size: 14, align: 'left', ink: on ? c.bgDeep : c.label,
      }).w + 8;
    }
    if (m.done) {
      const p = popAt(this.age - MUSTARD_GENS * 0.14, 0);
      if (p) pill(ctx, c, `${m.shown.veg}: 50 generations`, 660, 62, { bg: c.good, size: 15, align: 'right', ...p });
    } else if (!m.go) {
      pill(ctx, c, 'choose, then run', 660, 62, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- the last beat: the chain -------------------------------------------------------------------

  _drawWeek(ctx, c, t) {
    pill(ctx, c, 'in a week', M_LABEL.x, M_LABEL.y, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'antibiotic resistance', M_PHASE.x, M_PHASE.y, { bg: c.accent, size: 15, align: 'right' });
    CHAIN.forEach((link, i) => {
      const x = CHAIN_X[i];
      const p = popAt(this.age, 0.15 + i * 0.22);
      drawCard(ctx, c, x, 90, 200, 132);
      if (i === 2) {
        drawBact(ctx, c, x + 100, 150, 15, { col: resCol(c), t });
        drawBact(ctx, c, x + 74, 178, 10, { col: resCol(c), t });
        drawBact(ctx, c, x + 126, 178, 10, { col: resCol(c), t });
      } else if (i === 1) {
        drawDrug(ctx, c, x + 100, 148, 1, { k: 1, t });
        drawBact(ctx, c, x + 66, 182, 9, { col: ordCol(c), t, dead: 0.6 });
        drawBact(ctx, c, x + 100, 186, 9, { col: ordCol(c), t, dead: 0.85 });
        drawBact(ctx, c, x + 134, 182, 9, { col: ordCol(c), t, dead: 0.4 });
      } else {
        drawBact(ctx, c, x + 100, 160, 22, { col: resCol(c), t });
        rr(ctx, x + 96, 132, 8, 8, 2);
        ctx.fillStyle = c.bad;
        ctx.fill();
      }
      pill(ctx, c, link.text, x + 100, 206, { bg: c.accent, size: 14, ...(p || {}) });
      if (i < 2) {
        ctx.beginPath();
        ctx.moveTo(x + 206, 156);
        ctx.lineTo(x + 228, 156);
        ctx.moveTo(x + 222, 150);
        ctx.lineTo(x + 230, 156);
        ctx.lineTo(x + 222, 162);
        ctx.strokeStyle = c.labelMuted;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    });
    let py = 274;
    for (const text of TAKEAWAY) {
      const p = popAt(this.age, 0.5 + (py - 274) * 0.16);
      pill(ctx, c, text, 40, py, { bg: c.s3, size: 15, align: 'left', ...(p || {}) });
      py += 42;
    }
    // and the mustard, in one line, as the second way the same thing happens
    for (let i = 0; i < 4; i++) drawMustard(ctx, c, 90 + i * 46, 484, 0.9, { leaf: 1, bud: 0.4, stem: 0.4 }, { t, ph: i });
    drawVeg(ctx, c, 320, 484, 0.8, 'leaf', true, t);
    pill(ctx, c, 'a cabbage, with a farmer choosing', 660, 462, { bg: c.good, size: 15, align: 'right' });
  }
}
