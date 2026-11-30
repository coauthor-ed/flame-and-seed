/**
 * SuperbugScene-no-variation - blk-l08-05-03-s05 (what-if). Kabir's
 * error-free bacteria: every cell in the dish is the same, so the drug fits
 * every ribosome, every cell dies and none of them is ever left. The learner
 * predicts that first, then turns the dial between Kabir's world and the real
 * one and runs the same dose in it, and every result is marked against what was
 * really measured.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup  - Kabir's identical cells, a pulsing "predict first" chip, and
 *              every control hidden, so the learner commits before the world moves.
 *   1 run    - the dial: "Kabir's error-free cells" OFF (the real colony, one in
 *              a thousand changed) or ON (all identical). One dose, one result.
 *   2 nails  - the result stays on screen, the dial stays live, and the three
 *              takeaway chips pop.
 *
 * Canvas: the same bench as the observe slide - a dish, a close-up of two
 * ribosomes, the patient's face and a record - because it is the same colony,
 * seen from the bacteria's side. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, mix, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  DISH, LOUPE, READ, CUT, LOG, M_LABEL, M_PHASE,
  resCol, ordCol, count, shareStr, drawMark,
  drawDish, drawBact, drawLoupe, drawDrug, drawCellCut, drawPatient,
  drawShareBar, drawDayTrack, drawLogCard,
  Colony, clamp, RUN_S,
} from './SuperbugKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const VERDICT_AT = { x: 190, y: 62 };
const CUT_CELLS = [
  { x: CUT.x + 82, y: CUT.y + 112, changed: false },
  { x: CUT.x + 230, y: CUT.y + 112, changed: true },
];
const NAME_Y = CUT.y + 186;
const FIT_Y = CUT.y + 212;
const LOG_BOX = { x: 20, y: 310, w: 220, h: 160 };
const KABIR = { x: 296, y: 500, s: 0.5 };
const SHELF_Y = 498;
const NAILS = [
  'resistance needs variation',
  'closed in, variation needs slips',
  'a germ is a species too',
];
const NAILS_Y = [110, 160, 210];
const WORLD = { on: "Kabir's error-free cells", off: 'the real colony' };

export class SuperbugSceneNoVariation extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s bacteria never make a copying slip, so every cell is identical and the drug fits every ribosome. ' +
    'Predict what the drug does, then turn the dial. In Kabir\'s world every cell dies, no survivors are left, there ' +
    'is no resistance and the drug works for ever. In the real colony one cell in a thousand carries a changed ' +
    'ribosome that the drug grips far more weakly: a low dose leaves 1,095 cells, 91 per cent of them changed, and a ' +
    'second infection with the same drug clears only 9 per cent. Kabir\'s world is a world in which a closed ' +
    'population of identical cells could never adapt on its own, which is why it does not exist. Antibiotic ' +
    'resistance needs variation, and in a closed population variation needs copying errors; a bacterium can also be ' +
    'handed a ready-made resistance gene by a neighbour. The same copying slips that let a species survive a ' +
    'changing world let a germ survive a drug.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's error-free cells: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's error-free cells: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Give the drug' },
    { type: 'button', id: 'second', label: 'Second infection' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Colony();
    this._mode = 'on';
    this._dialled = false;
    this.mode = 'on';
  }

  // -- Beats ------------------------------------------------------------------------------

  enter(stage) {
    if (stage === S_NAILS && this._app.started) return;      // keep the result on screen
    this._app.arm({ dose: 'low', course: 'stop', variation: this._mode === 'off' });
  }

  get errorFree() { return this._mode === 'on'; }

  // -- Controls ---------------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._app.go && !this._app.done; }

  onControlChange(id) {
    if (this.isControlHidden(id) || this.isControlDisabled(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._mode = id;
      this._dialled = true;
      this._app.arm({ dose: 'low', course: 'stop', variation: id === 'off' });
    } else if (id === 'run') {
      this._app.arm({ dose: 'low', course: 'stop', variation: this._mode === 'off' }).start();
    } else if (id === 'second') {
      this._app.second();
    }
    this.requestUiUpdate?.();
  }

  // -- The frame ---------------------------------------------------------------------------

  update(d) { if (this._app.go && !this._app.done) this._app.step(d); }
  busy() { return this._app.go && !this._app.done; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 668, SHELF_Y);
    pill(ctx, c, 'Kabir: my cells never slip', M_LABEL.x, M_LABEL.y, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, WORLD[this._mode], M_PHASE.x, M_PHASE.y, { bg: c.accent, size: 15, align: 'right' });
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, this._app.done ? 'think' : 'proud', t);

    drawDish(ctx, c, { sheen: true });
    for (const cell of this._app.dish.byRank) {
      if (!cell.in && (cell.dead >= 1 || cell.dead <= 0)) continue;
      drawBact(ctx, c, cell.x, cell.y, cell.r, {
        col: cell.res ? resCol(c) : ordCol(c), t, ph: cell.ph, rot: cell.rot,
        pop: cell.in ? cell.pop : 0, dead: cell.dying ? cell.dead : 0,
      });
    }
    if (this._app.drug > 0.02) this._drugInDish(ctx, c, t, this._app.drug);
    if (!this.errorFree && this._app.dish.shownChanged && this._app.shown.share < 0.5) {
      const ch = this._app.dish.changed;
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

    if (this.stage === S_NAILS) this._drawNails(ctx, c, t);
    else { this._drawRead(ctx, c, t); this._drawCut(ctx, c, t); }
    drawLogCard(ctx, c, this._app.rows, { title: 'the record', box: LOG_BOX });
    this._drawVerdict(ctx, c, t);
  }

  _drugInDish(ctx, c, t, k) {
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

  _drawRead(ctx, c, t) {
    const app = this._app;
    const s = app.shown;
    drawCard(ctx, c, READ.x, READ.y, READ.w, READ.h);
    const pat = { x: READ.x + 50, y: READ.y + 42, r: 24 };
    drawPatient(ctx, c, pat.x, pat.y, pat.r, s.patient, t);
    const word = { fever: 'sick', better: 'better', good: 'well', bad: 'no better', gone: 'well' }[s.patient] || 'sick';
    pill(ctx, c, word, pat.x, pat.y + pat.r + 20, {
      bg: s.patient === 'bad' ? c.bad : s.patient === 'good' ? c.good : c.labelMuted, size: 14,
    });
    const num = { x: READ.x + 84, y: READ.y + 18 };
    pill(ctx, c, 'bacteria', num.x, num.y, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = c.label;
    ctx.font = `800 26px ${c.fontDisplay}`;
    ctx.fillText(count(s.n), num.x, num.y + 36);
    pill(ctx, c, 'changed', num.x, num.y + 58, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.fillStyle = resCol(c);
    ctx.font = `800 20px ${c.fontDisplay}`;
    ctx.fillText(shareStr(s.share), num.x, num.y + 92);
    const bar = { x: READ.x + 84, y: READ.y + 124, w: 208, h: 14 };
    drawShareBar(ctx, c, bar.x, bar.y, bar.w, bar.h, s.share);
    const days = { x: READ.x + 84, y: READ.y + 154, w: 130 };
    pill(ctx, c, 'days', days.x - 10, days.y, { bg: c.labelMuted, size: 14, align: 'right' });
    drawDayTrack(ctx, c, days.x, days.y, days.w, app.def.days, app.dayU);
    pill(ctx, c, s.day > 0 ? `day ${s.day}` : app.def.chip, READ.x + READ.w - 14, days.y, { bg: c.s2, size: 14, align: 'right' });
  }

  _drawCut(ctx, c, t) {
    const app = this._app;
    drawCard(ctx, c, CUT.x, CUT.y, CUT.w, CUT.h);
    pill(ctx, c, this.errorFree ? 'every cell the same' : 'inside a cell', CUT.x + 16, CUT.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    const dosing = app.go && app.started && (app.kind === 'dose' || app.kind === 'clear');
    const k = dosing ? clamp(app.u * 2, 0, 1) : 1;
    for (const cell of CUT_CELLS) {
      const changed = cell.changed && !this.errorFree;
      drawCellCut(ctx, c, cell.x, cell.y, 1, t, { changed });
      // the changed one takes the same plug only part of the way in: a weak grip, not none
      const dk = changed ? Math.min(k, 0.65) : k;
      const y = cell.y + 2 - (1 - dk) * 66;
      drawDrug(ctx, c, cell.x + 68 * 0.2, y, 0.78, { k: dk, t });
      pill(ctx, c, changed ? 'one letter off' : this.errorFree ? 'no slip' : 'ordinary', cell.x, NAME_Y, {
        bg: changed ? c.s5 : c.labelMuted, size: 14,
      });
      pill(ctx, c, changed ? 'a poor fit' : 'it fits', cell.x, FIT_Y, { bg: changed ? c.bad : c.good, size: 14 });
    }
  }

  _drawNails(ctx, c, t) {
    drawCard(ctx, c, READ.x, READ.y, READ.w, READ.h);
    pill(ctx, c, 'what this nails', READ.x + 16, READ.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    NAILS.forEach((text, i) => {
      const p = popAt(this.age, 0.3 + i * 0.3);
      pill(ctx, c, text, READ.x + READ.w / 2, NAILS_Y[i], { bg: c.s3, size: 15, ...(p || {}) });
    });
    drawCard(ctx, c, CUT.x, CUT.y, CUT.w, CUT.h);
    pill(ctx, c, 'the same slips', CUT.x + 16, CUT.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    for (let i = 0; i < 3; i++) drawBact(ctx, c, CUT.x + 60 + i * 34, CUT.y + 92, 13, { col: resCol(c), t, ph: i });
    for (let i = 0; i < 3; i++) drawBact(ctx, c, CUT.x + 200 + i * 34, CUT.y + 92, 13, { col: ordCol(c), t, ph: i + 3 });
    pill(ctx, c, 'a species', CUT.x + 94, CUT.y + 132, { bg: c.s5, size: 14 });
    pill(ctx, c, 'a germ', CUT.x + 234, CUT.y + 132, { bg: c.s3, size: 14 });
    pill(ctx, c, 'the same copying error', CUT.x + CUT.w / 2, CUT.y + 176, { bg: c.accent, size: 15 });
  }

  _drawVerdict(ctx, c, t) {
    const app = this._app;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: what happens?', VERDICT_AT.x, VERDICT_AT.y, { bg: c.warning, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const v = app.shown.verdict;
    if (app.done && v) {
      const b = pill(ctx, c, v.text, VERDICT_AT.x, VERDICT_AT.y, { bg: v.ok ? c.good : c.bad, size: 16 });
      drawMark(ctx, c, b.x0 - 18, VERDICT_AT.y, 11, v.ok);
      if (this.errorFree) {
        const p = popAt(this.age - RUN_S, 0);
        if (p) pill(ctx, c, 'so it does not exist', 176, 292, { bg: c.warning, size: 14, ...p });
      }
      return;
    }
    if (app.go && !app.done) return;
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then run', VERDICT_AT.x, VERDICT_AT.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    pill(ctx, c, 'give the drug', VERDICT_AT.x, VERDICT_AT.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
