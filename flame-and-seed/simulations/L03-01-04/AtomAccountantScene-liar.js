/**
 * AtomAccountantScene-liar - blk-l03-01-04-s02 (observe). Ajji's board has ten
 * equations on it, some true and some lies. Open one on the two pans, count
 * every element on both sides, decide: true, unbalanced, or balanced but not
 * the reaction you meant. Commit all ten, then see the marks.
 *
 * Beats (splitSteps counts 3):
 *   0 Lens  - the equations exactly as written, the pans count atoms, the sim
 *             will not peep until you commit.
 *   1 Count  - the board down the right, one equation on the pans. Tap a row of
 *             the tally to light up that element's atoms on both pans; give each
 *             of the ten one of three verdicts.
 *   2 Commit - the same bench with the commit live. Nothing is revealed until
 *             all ten are judged and the commit is pressed; then a tick or a
 *             cross goes beside every row, and the score lands.
 *
 * Canvas: the pans tilt and the tally fills as you work; a committed mark flips
 * row by row. Labels are chips and counts only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  font, pill, popAt, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import {
  EQ_LIST, TRUTH, VERDICT_NAME, LAYOUT, tallyOf, gapsOf, drawPans, drawTally,
  drawEquationCard, drawBoardTiles,
} from './AtomKit.js';

const S_LENS = 0, S_COUNT = 1, S_COMMIT = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_COUNT, dwellMs: null }],
  [{ idx: S_COMMIT, dwellMs: null }],
];
const REVEAL_S = 0.9;          // how long the commit marks take to flip in

export class AtomAccountantSceneLiar extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Ajji has written ten equations on the board. Open one on two pans that count atoms, ' +
    'element by element: hydrogen four against four, oxygen two against two, so the pans level. ' +
    'Judge each of the ten true, unbalanced, or balanced but not the reaction you meant, then ' +
    'commit. Four are true and four claim atoms that do not match. The last two level the pans ' +
    'without being the reaction wanted: one ends in a lone oxygen atom that no fire gives out, ' +
    'the other gives hydrogen peroxide instead of water.';

  static CONTROLS = [
    { type: 'select', id: 'eq', label: 'Equation:', options: EQ_LIST.map((e) => ({ value: String(e.id), label: `${e.id} ${e.name}` })) },
    { type: 'button', id: 'true', label: 'true' },
    { type: 'button', id: 'unbal', label: 'unbalanced' },
    { type: 'button', id: 'wrong', label: 'not this reaction' },
    { type: 'button', id: 'commit', label: 'Commit all ten' },
    { type: 'button', id: 'again', label: 'Start again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._id = 1;
    this._picks = {};
    this._hot = null;
    this._revealed = false;
    this._revealAt = -1;
    this._score = 0;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.fillStyle = c.label;
        g.font = font(c, 800, 17, true);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('H2O', x, y);
      }, text: 'equations as written', sub: 'nothing tidied up for you' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 9, y - 3, 6, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill();
        g.beginPath(); g.arc(x + 9, y + 3, 6, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill();
        g.beginPath(); g.moveTo(x - 18, y + 9); g.lineTo(x + 18, y + 9); g.strokeStyle = c.labelMuted; g.lineWidth = 2.5; g.stroke();
      }, text: 'the pans count atoms', sub: 'not grams: every H weighs the same' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.strokeStyle = c.warning; g.lineWidth = 3; g.stroke();
        g.fillStyle = c.warning;
        g.beginPath(); g.arc(x, y - 5, 2.4, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(x, y + 3, 2.4, 0, Math.PI * 2); g.fill();
      }, text: 'no answer until you commit', sub: 'the sim will not peep' },
    ];
  }

  enter(stage) {
    if (stage === S_LENS) return;               // the card covers the bench anyway
    if (stage === S_COUNT) {
      this._picks = {};
      this._id = 1;
      this._hot = null;
      this._revealed = false;
      this._revealAt = -1;
      this._score = 0;
      this.mode = undefined;
    }
    // S_COMMIT keeps the work the learner has already done on S_COUNT.
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'commit') return this.stage !== S_COMMIT;
    if (id === 'again') return !this._revealed;
    return false;
  }

  isControlDisabled(id) {
    if (this._revealed && id !== 'again') return true;
    if (id === 'commit' && Object.keys(this._picks).length < EQ_LIST.length) return true;
    return false;
  }

  getControlValue(id) { return id === 'eq' ? String(this._id) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'eq') this._open(Number(value));
    else if (id === 'true' || id === 'unbal' || id === 'wrong') this._judge(id);
    else if (id === 'commit') this._commit();
    else if (id === 'again') { this._picks = {}; this._revealed = false; this._revealAt = -1; this._open(1); }
    this.requestUiUpdate?.();
  }

  _open(id) {
    if (!EQ_LIST.some((e) => e.id === id)) return;
    this._id = id;
    this._hot = null;
    this.mode = this._picks[id];
  }

  _judge(v) {
    this._picks[this._id] = v;
    this.mode = v;
  }

  _commit() {
    if (Object.keys(this._picks).length < EQ_LIST.length) return;
    this._score = EQ_LIST.filter((e) => this._picks[e.id] === TRUTH[e.id]).length;
    this._revealed = true;
    this._revealAt = this.clock;
    this.celebrate(LAYOUT.pans.x + LAYOUT.pans.w / 2, 250, this._score === 10 ? 40 : 24);
  }

  // -- Pointer: the board list, the tally rows --------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const hit = this._listHit(p);
    if (hit != null) { this._open(hit); this.requestUiUpdate?.(); return; }
    const el = this._tallyHit(p);
    if (el) { this._hot = this._hot === el ? null : el; this.requestUiUpdate?.(); }
  }

  _listHit(p) {
    return this._boardApi?.hit(p) ?? null;
  }

  _tallyHit(p) {
    const rows = this._rows ?? [];
    const T = LAYOUT.tally;
    if (p.x < T.x + 4 || p.x > T.x + T.w - 4) return null;
    for (let i = 0; i < rows.length; i++) {
      const ry = T.y + 32 + i * 26;
      if (Math.abs(p.y - ry) < 13) return rows[i].el;
    }
    return null;
  }

  // -- Frame -------------------------------------------------------------------

  update(d) { /* nothing to advance: every move is the learner's */ }

  busy() { return this._revealAt >= 0 && this.clock - this._revealAt < REVEAL_S; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 6, 674, 496);
    const entry = EQ_LIST.find((e) => e.id === this._id) ?? EQ_LIST[0];
    const rows = tallyOf(entry.eq);
    const gaps = gapsOf(rows);
    const level = gaps.length === 0;
    this._rows = rows;

    // The ten numbered tiles along the top, so the record is always in view.
    pill(ctx, c, 'the board', 16, LAYOUT.boardY, { bg: c.labelMuted, size: 14, align: 'left' });
    this._boardApi = drawBoardTiles(ctx, c, 112, LAYOUT.boardY, {
      picks: this._picks, revealed: this._revealed, on: this._id,
    });
    this._drawScore(ctx, c, t);

    drawEquationCard(ctx, c, entry.eq, LAYOUT.eqCard, { name: entry.name });
    drawPans(ctx, c, entry.eq, LAYOUT.pans, t, {
      level, chipY: LAYOUT.pans.chipY, hot: this._hot ? new Set([this._hot]) : null,
      panNames: ['what you start with', 'what you get'],
    });
    drawTally(ctx, c, rows, LAYOUT.tally.x, LAYOUT.tally.y, LAYOUT.tally.w, t, {
      hot: this._hot, h: LAYOUT.tally.h,
    });

    this._drawVerdict(ctx, c, t, level, gaps);
    if (this.stage === S_LENS) return;
    this._drawHint(ctx, c, t);
  }

  /** What the pans are short of, or, after the commit, what the row really was. */
  _drawVerdict(ctx, c, t, level, gaps) {
    const y = LAYOUT.verdictY;
    if (this._revealed) {
      const truth = TRUTH[this._id];
      const right = this._picks[this._id] === truth;
      pill(ctx, c, `the truth: ${VERDICT_NAME[truth]}`, 340, y, {
        bg: right ? c.good : c.warning, size: 15,
      });
      return;
    }
    if (level) {
      pill(ctx, c, 'every element matches', 340, y, { bg: c.good, size: 15 });
      return;
    }
    let gx = 30;
    for (const g of gaps) {
      const r = pill(ctx, c, `${g.el} by ${g.n}`, gx, y, { bg: c.bad, size: 15, align: 'left' });
      gx += r.w + 10;
    }
  }

  _drawHint(ctx, c, t) {
    const y = LAYOUT.hintY;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this._revealed) {
      if (this._score === 10) pill(ctx, c, 'all ten caught', 340, y, { bg: c.good, size: 15 });
      else if (this._score >= 6) pill(ctx, c, 'good eyes', 340, y, { bg: c.s3, size: 15 });
      else pill(ctx, c, 'open a row and read it again', 340, y, { bg: c.accent, size: 15, ...pulse });
      return;
    }
    const q = popAt(this.age, 0.4);
    if (this.stage === S_COMMIT && Object.keys(this._picks).length === EQ_LIST.length) {
      pill(ctx, c, 'commit all ten now', 340, y, { bg: c.accent, size: 15, ...pulse });
    } else if (q) {
      pill(ctx, c, this.stage === S_COMMIT ? 'judge all ten first' : 'tap a tile, then judge it',
        340, y, { bg: c.accent, size: 15, ...q });
    }
  }

  _drawScore(ctx, c, t) {
    const judged = Object.keys(this._picks).length;
    if (this._revealed) {
      const pop = Math.max(0, 1 - (this.clock - this._revealAt) * 2);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, Math.round(26 * (1 + 0.15 * pop)), true);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${this._score} of 10 right`, 664, LAYOUT.boardY);
      return;
    }
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.stage === S_COMMIT ? `${judged} of 10 judged` : `${judged} of 10 judged`,
      664, LAYOUT.boardY);
  }
}
