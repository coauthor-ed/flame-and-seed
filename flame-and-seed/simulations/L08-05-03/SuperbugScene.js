/**
 * SuperbugScene - blk-l08-05-03-s02 (observe). A colony of a million bacteria in
 * a patient, a drug that jams the bacterial ribosome, and the four things the
 * slide asks the learner to do: stop a course early and run a second infection,
 * finish a course and run a second infection, watch a year with no drug at all,
 * and then run the mustard panel for fifty generations.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - the Lens card over a full dish. The loupe magnifies the one
 *              changed cell in a thousand, because at dish scale it cannot be seen.
 *   1 Low    - low dose, stopped when the patient feels better. The dish empties
 *              to 1,095, they breed back 91% changed, and a second infection
 *              clears 9%: the drug does nothing.
 *   2 Full   - reset. Full dose, course finished. 111 left, 10% changed, and a
 *              second infection clears 90%: the drug clears it.
 *   3 None   - reset. No antibiotic, and a year of generations: the share drifts
 *              down, because the changed ribosome is a little slower.
 *   4 Mustard- the panel the Lens names: twelve wild mustard plants, a farmer
 *              choosing a trait, fifty generations, and the vegetable it makes.
 *
 * Canvas: a dish emptying and refilling, cells dividing, a drug descending into
 * a ribosome and a generation of plants growing are all motion. Labels are
 * chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, rr, mix, alpha, drawClockIcon } from '../shared/StoryKit.js';
import {
  DISH, LOUPE, READ, CUT, SOIL, TRACK, MBAR, M_LABEL, M_PHASE, PLANT_N,
  ARROW, clamp, N0, CAP,
  resCol, ordCol, count, shareStr, drawMark,
  drawDish, drawBact, drawLoupe, drawDrug, drawCellCut, drawPatient,
  drawShareBar, drawDayTrack, drawLogCard, drawSoil, drawMustard, drawVeg,
  Colony, MustardRun, ROUTE_BY_BEAT, TRAITS,
  MUSTARD_GENS,
} from './SuperbugKit.js';

const S_LENS = 0, S_LOW = 1, S_FULL = 2, S_NONE = 3, S_MUSTARD = 4;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_LOW, dwellMs: null }],
  [{ idx: S_FULL, dwellMs: null }],
  [{ idx: S_NONE, dwellMs: null }],
  [{ idx: S_MUSTARD, dwellMs: null }],
];

/** The state chip under the patient's face. Short, so it fits the card. */
const PATIENT_WORD = { fever: 'sick', better: 'better', good: 'well', bad: 'no better', gone: 'well' };
const STAGE_ROUTE = { [S_LENS]: 'low', [S_LOW]: 'low', [S_FULL]: 'full', [S_NONE]: 'none' };
const STAGE_CHIP = {
  [S_LENS]: 'before the drug',
  [S_LOW]: 'stop a course early',
  [S_FULL]: 'finish the course',
  [S_NONE]: 'no drug: a year',
};
const VERDICT_AT = { x: 190, y: 62 };

const PAT = { x: READ.x + 50, y: READ.y + 42, r: 24 };
const NUM = { x: READ.x + 84, y: READ.y + 18 };
const BAR = { x: READ.x + 84, y: READ.y + 124, w: 208, h: 14 };
const DAYS = { x: READ.x + 84, y: READ.y + 154, w: 130 };
const CUT_CELLS = [
  { x: CUT.x + 82, y: CUT.y + 112, changed: false },
  { x: CUT.x + 230, y: CUT.y + 112, changed: true },
];
const NAME_Y = CUT.y + 186;
const FIT_Y = CUT.y + 212;
const PLANT_S = 1.5;
const PLANT_DX = (SOIL.x1 - SOIL.x - 56) / (PLANT_N - 1);
const plantX = (i) => SOIL.x + 28 + i * PLANT_DX;
const VEG_BASE = 200;
const VEG_Y = 452;
const SHELF_Y = 484;

export class SuperbugScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A colony of a million bacteria in a patient, and a drug that jams the bacterial ribosome. One cell in a thousand ' +
    'carries a one-letter change in the ribosome\'s slot, so the drug grips it far more weakly. Give a low dose and ' +
    'stop when the patient feels better: 1,095 cells are left, 91 per cent of them changed, and they breed back to a ' +
    'million. A second infection with the same drug then clears only 9 per cent, so the drug does nothing. Give a full ' +
    'dose and finish the course: 111 cells are left, 10 per cent changed, and a second infection clears 90 per cent. ' +
    'With no antibiotic at all the share drifts down over a year, because the changed ribosome is a little slower. ' +
    'Choosing the leafiest mustard for fifty generations makes a cabbage.';

  static CONTROLS = [
    { type: 'select', id: 'dose', label: 'Dose:', options: [
      { value: 'none', label: 'no antibiotic' },
      { value: 'low', label: 'low' },
      { value: 'full', label: 'full' },
    ] },
    { type: 'select', id: 'course', label: 'Course:', options: [
      { value: 'stop', label: 'stop when better' },
      { value: 'finish', label: 'finish the course' },
    ] },
    { type: 'button', id: 'run', label: 'Give the drug' },
    { type: 'button', id: 'second', label: 'Second infection' },
    { type: 'select', id: 'choose', label: 'Choose:', options: [
      { value: 'leaf', label: 'the leafiest' },
      { value: 'bud', label: 'the biggest buds' },
      { value: 'stem', label: 'the fattest stems' },
      { value: 'none', label: 'nobody chooses' },
    ] },
    { type: 'button', id: 'gens', label: 'Run 50 generations' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Colony();
    this._mustard = new MustardRun();
    this._dose = 'low';
    this._course = 'stop';
    this._choose = 'leaf';
    this._popped = false;
  }

  // -- The Lens card ---------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'a week of illness in 10 seconds' },
      { icon: (g, x, y) => {
        rr(g, x - 17, y - 10, 34, 20, 6);
        g.fillStyle = mix(c.bgDeep, c.s3, 0.55);
        g.fill();
        rr(g, x - 10, y - 6, 8, 8, 2);
        g.fillStyle = c.s5;
        g.fill();
      }, text: `${CAP} of a million cells drawn`, sub: 'a sample with a changed cell in it' },
      { icon: (g, x, y) => drawDrug(g, c, x, y, 0.62, { k: 1 }), text: 'the drug is drawn as a plug', sub: 'a poor fit still takes it part way in' },
      { icon: (g, x, y) => drawVeg(g, c, x, y + 14, 0.42, 'leaf', true, 0),
        text: 'the mustard panel: real varieties' },
    ];
  }

  // -- Beats ------------------------------------------------------------------------------

  enter(stage) {
    this._popped = false;
    const preset = ROUTE_BY_BEAT[STAGE_ROUTE[stage]] || ROUTE_BY_BEAT.low;
    this._dose = preset.dose;
    this._course = preset.course;
    // armed on every beat, including the mustard beat that does not draw the
    // dish: a scene mounted straight onto it must hold the same route as one
    // that walked there, or the saved run credits a dish the learner never saw
    this._app.arm({ dose: this._dose, course: this._course });
    if (stage === S_MUSTARD) this._mustard.reset(this._choose);
  }

  // -- Controls ---------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'choose' || id === 'gens') return this.stage !== S_MUSTARD;
    if (this.stage === S_LENS || this.stage === S_MUSTARD) return true;
    if (id === 'second') return this._app.def.dose === 'none';
    return false;
  }

  isControlDisabled(id) {
    if (this.stage === S_MUSTARD) return this._mustard.go && !this._mustard.done;
    const running = this._app.go && !this._app.done;
    if (id === 'run' || id === 'dose' || id === 'course') return running;
    if (id === 'second') return running || !this._app.done;
    return false;
  }

  getControlValue(id) {
    if (id === 'dose') return this._dose;
    if (id === 'course') return this._course;
    if (id === 'choose') return this._choose;
    return undefined;
  }

  onControlChange(id, value) {
    if (this.isControlHidden(id) || this.isControlDisabled(id)) return;
    if (id === 'dose' || id === 'course') {
      this._dose = id === 'dose' ? value : this._dose;
      this._course = id === 'course' ? value : this._course;
      this._app.arm({ dose: this._dose, course: this._course });
    } else if (id === 'run') {
      this._app.arm({ dose: this._dose, course: this._course }).start();
    } else if (id === 'second') {
      this._app.second();
    } else if (id === 'choose') {
      this._choose = value;
      this._mustard.reset(value);
    } else if (id === 'gens') {
      this._mustard.reset(this._choose).start();
    }
    this.requestUiUpdate?.();
  }

  // -- The frame ---------------------------------------------------------------------------

  update(d) {
    if (this.stage === S_MUSTARD) {
      const e = this._mustard.step(d);
      if (e === 'done' && !this._popped) { this._popped = true; this._mustard.freeze(); this.celebrate(340, 300); }
      return;
    }
    if (this._app.go && !this._app.done) this._app.step(d);
  }

  busy() {
    if (this.stage === S_MUSTARD) return this._mustard.go && !this._mustard.done;
    return this._app.go && !this._app.done;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 668, SHELF_Y);
    if (this.stage === S_MUSTARD) this._drawMustard(ctx, c, t);
    else this._drawColony(ctx, c, t);
    if (this.stage === S_LENS) return;          // the card covers the rest
    if (this.stage === S_MUSTARD) return;
    this._drawVerdict(ctx, c, t);
  }

  // -- the colony beats ----------------------------------------------------------------------

  _drawColony(ctx, c, t) {
    const app = this._app;
    const s = app.shown;
    const lens = this.stage === S_LENS;
    pill(ctx, c, 'in the patient', M_LABEL.x, M_LABEL.y, { bg: c.labelMuted, size: 15, align: 'left' });
    if (!lens) pill(ctx, c, STAGE_CHIP[this.stage], M_PHASE.x, M_PHASE.y, { bg: c.accent, size: 15, align: 'right' });

    drawDish(ctx, c, { sheen: true });
    for (const cell of app.dish.byRank) {
      if (!cell.in && cell.dead >= 1) continue;
      if (!cell.in && cell.dead <= 0) continue;
      drawBact(ctx, c, cell.x, cell.y, cell.r, {
        col: cell.res ? resCol(c) : ordCol(c), t, ph: cell.ph, rot: cell.rot,
        pop: cell.in ? cell.pop : 0, dead: cell.dying ? cell.dead : 0,
      });
    }
    // when only a handful are left, ring them: those are the ones the drug
    // could not reach, and at dish scale a single cell is easy to miss
    const few = app.dish.aliveCells();
    if (few.length && few.length <= 4) {
      for (const cell of few) {
        ctx.beginPath();
        ctx.arc(cell.x, cell.y, cell.r * 1.7, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.warning, 0.55 + 0.2 * Math.sin(t * 4));
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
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
      drawLoupe(ctx, c, LOUPE.x, LOUPE.y, LOUPE.r, t, { tip: !lens });
      if (!lens) pill(ctx, c, '1 in 1,000', LOUPE.x, LOUPE.y + LOUPE.r + 18, { bg: c.s5, size: 14 });
    }

    if (lens) {
      // The card is the content of this beat, so only the dish and one number
      // sit behind it: the Lens card's own rows own the middle of the canvas.
      pill(ctx, c, `${count(N0)} cells`, DISH.cx, 462, { bg: c.accent, size: 15 });
      return;
    }
    this._drawRead(ctx, c, t, app);
    this._drawCut(ctx, c, t, app);
    drawLogCard(ctx, c, app.rows, { title: 'your record' });
  }

  /** The drug as drops going into the broth, then the broth tinted. */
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

  /** The readout card: the patient, the count, the share, the days. */
  _drawRead(ctx, c, t, app) {
    const s = app.shown;
    drawCard(ctx, c, READ.x, READ.y, READ.w, READ.h);
    drawPatient(ctx, c, PAT.x, PAT.y, PAT.r, s.patient, t);
    const word = PATIENT_WORD[s.patient] || 'sick';
    pill(ctx, c, word, PAT.x, PAT.y + PAT.r + 20, {
      bg: s.patient === 'bad' ? c.bad : s.patient === 'good' ? c.good : c.labelMuted, size: 14,
    });

    pill(ctx, c, 'bacteria', NUM.x, NUM.y, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = c.label;
    ctx.font = `800 26px ${c.fontDisplay}`;
    ctx.fillText(count(s.n), NUM.x, NUM.y + 36);
    pill(ctx, c, 'changed', NUM.x, NUM.y + 58, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.fillStyle = resCol(c);
    ctx.font = `800 20px ${c.fontDisplay}`;
    ctx.fillText(shareStr(s.share), NUM.x, NUM.y + 92);
    drawShareBar(ctx, c, BAR.x, BAR.y, BAR.w, BAR.h, s.share);
    pill(ctx, c, 'days', DAYS.x - 10, DAYS.y, { bg: c.labelMuted, size: 14, align: 'right' });
    drawDayTrack(ctx, c, DAYS.x, DAYS.y, DAYS.w, app.def.days, app.dayU);
    const dayWord = s.day > 0 ? (app.def.days > 100 ? 'a year' : `day ${s.day}`) : app.def.chip;
    pill(ctx, c, dayWord, READ.x + READ.w - 14, DAYS.y, { bg: c.s2, size: 14, align: 'right' });
  }

  /** The close-up: two cells, two ribosomes, and the drug that grips one of them. */
  _drawCut(ctx, c, t, app) {
    drawCard(ctx, c, CUT.x, CUT.y, CUT.w, CUT.h);
    pill(ctx, c, 'inside a cell', CUT.x + 16, CUT.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    const dosing = app.go && app.started && (app.kind === 'dose' || app.kind === 'clear');
    const k = dosing ? clamp(app.u * 2, 0, 1) : 1;
    for (const cell of CUT_CELLS) {
      drawCellCut(ctx, c, cell.x, cell.y, 1, t, { changed: cell.changed });
      // the changed one takes the same plug only part of the way in: a weak grip, not none
      const dk = cell.changed ? Math.min(k, 0.65) : k;
      drawDrug(ctx, c, cell.x + 68 * 0.2, cell.y + 2 - (1 - dk) * 66, 0.78, { k: dk, t });
      pill(ctx, c, cell.changed ? 'one letter off' : 'ordinary', cell.x, NAME_Y, {
        bg: cell.changed ? c.s5 : c.labelMuted, size: 14,
      });
      pill(ctx, c, cell.changed ? 'a poor fit' : 'it fits', cell.x, FIT_Y, {
        bg: cell.changed ? c.bad : c.good, size: 14,
      });
    }
  }

  /** The one line that names the result, above the dish. */
  _drawVerdict(ctx, c, t) {
    const app = this._app;
    const v = app.shown.verdict;
    if (app.done && v) {
      const b = pill(ctx, c, v.text, VERDICT_AT.x, VERDICT_AT.y, {
        bg: v.ok ? c.good : c.bad, size: 16,
      });
      drawMark(ctx, c, b.x0 - 18, VERDICT_AT.y, 11, v.ok);
      return;
    }
    if (app.go && !app.done) return;
    const hint = this.stage === S_NONE ? 'run a year without a drug' : 'give the drug';
    pill(ctx, c, hint, VERDICT_AT.x, VERDICT_AT.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  // -- the mustard beat -----------------------------------------------------------------------

  _drawMustard(ctx, c, t) {
    const m = this._mustard;
    const tr = m.top();
    const barTrait = tr.id === 'none' ? 'leaf' : tr.id;
    pill(ctx, c, 'the mustard panel', M_LABEL.x, M_LABEL.y, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, MUSTARD_GENS + ' generations', M_PHASE.x, M_PHASE.y, { bg: c.accent, size: 15, align: 'right' });

    // the three real varieties this panel can make, the chosen one lit
    TRAITS.forEach((tt, i) => {
      const vx = 130 + i * 210;
      drawVeg(ctx, c, vx, VEG_BASE, 1, tt.id, m.choose === tt.id, t);
      pill(ctx, c, tt.veg, vx, VEG_BASE + 26, { bg: m.choose === tt.id ? c.s3 : c.bgSurface, size: 15, ink: m.choose === tt.id ? c.bgDeep : c.label });
    });

    pill(ctx, c, tr.name, 20, 258, { bg: c.s2, size: 15, align: 'left' });
    m.drawBar(ctx, c, MBAR.x, MBAR.y, MBAR.w, MBAR.h, barTrait);
    pill(ctx, c, 'a seed kept is a seed sown', 660, 258, { bg: c.labelMuted, size: 14, align: 'right' });

    drawSoil(ctx, c);
    m.plants.forEach((p, i) => drawMustard(ctx, c, plantX(i), SOIL.base, PLANT_S, p, { t, ph: p.ph }));
    if (tr.id !== 'none') {
      let bi = 0;
      m.plants.forEach((p, i) => { if (p[tr.id] > m.plants[bi][tr.id]) bi = i; });
      const bx = plantX(bi);
      rr(ctx, bx - 27, SOIL.base - 9, 54, 9, 4);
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
      pill(ctx, c, 'choose a trait, then run', 660, 62, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
