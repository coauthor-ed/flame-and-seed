/**
 * HookeLeeuwenhoekScene-labelled - blk-l05-01-02-s03 (explain). The cell theory
 * slide, one beat per paragraph: Hooke's dead boxes beside Leeuwenhoek's living
 * ones, the three rules of 1839, a cell as a bubble with a bilayer and a fence,
 * the two kinds of cell, the takeaway, and the two things the word "nucleus"
 * has meant.
 *
 * Beats (splitSteps() counts 6):
 *   0 History  - cork (dead, empty boxes) | pond water (alive: swimming,
 *                 spinning, dividing) | teeth (more of them); 1665, 1676, 1683.
 *   1 Rules    - the three rules of cell theory, with 1839 and Virchow after.
 *   2 Bubble   - a plant cell: bilayer, then the cellulose fence; a blood disc
 *                 with no fence.
 *   3 Two kinds- a bacterium (one bubble, no rooms) beside a plant cell (rooms
 *                 inside); prokaryote and eukaryote.
 *   4 Nails    - the takeaway, with the confetti.
 *   5 Word     - "nucleus": the centre of an atom, and a room inside a cell.
 *
 * Canvas: the swimmers wriggle and divide, the fence lifts off, rooms appear;
 * labels are short chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, mix, darken, font, leader, drawWall } from '../shared/StoryKit.js';
import {
  drawCorkSlice, drawCorkBoxes, drawTooth, drawBacterium,
  drawCell, drawDisc, drawAtom, dropPath, pondFish, drawSprig, drawKid,
} from './CellKit.js';

const S_HISTORY = 0, S_RULES = 1, S_BUBBLE = 2, S_KINDS = 3, S_NAILS = 4, S_WORD = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_HISTORY, dwellMs: null }],
  [{ idx: S_RULES, dwellMs: null }],
  [{ idx: S_BUBBLE, dwellMs: null }],
  [{ idx: S_KINDS, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
  [{ idx: S_WORD, dwellMs: null }],
];
const WATCH_S = 7;

const RULES = [
  { n: 1, a: 'all living things', b: 'made of cells', col: 's1' },
  { n: 2, a: 'the cell', b: 'the smallest unit alive', col: 's3' },
  { n: 3, a: 'every cell', b: 'comes from a cell', col: 's4' },
];

export class HookeLeeuwenhoekSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = true;
  static ARIA_LABEL =
    'Cell theory, one step at a time. Hooke\'s cork of 1665 holds empty boxes; Leeuwenhoek\'s pond water of 1676 ' +
    'holds the same boxes alive, swimming, spinning and dividing, and his tooth scrapings of 1683 hold more. In ' +
    '1839 the three rules appear: all living things are made of cells, the cell is the smallest unit that is ' +
    'alive, and every cell comes from a cell, the last added by Virchow. A cell is a self-built bubble: the ' +
    'moong root\'s box has a phospholipid bilayer with a cellulose fence outside, and a blood disc has no fence. ' +
    'Bacteria are one bubble with no rooms inside and are prokaryotes; plant and animal cells are bubbles with ' +
    'rooms inside and are eukaryotes, though a red blood cell is the odd one out and keeps no rooms at all. The ' +
    'word nucleus has meant the centre of an atom, and will mean a room inside a cell.';

  static CONTROLS = [
    { type: 'button', id: 'watch', label: 'Watch again' },
    { type: 'button', id: 'rules', label: 'Read the rules again' },
    { type: 'button', id: 'peel', label: 'Take it apart' },
    { type: 'button', id: 'rooms', label: 'Hide the rooms' },
    { type: 'button', id: 'cover', label: 'Cover the labels' },
  ];

  constructor(container, config) {
    super(container, config);
    this._peel = false;
    this._rooms = true;
    this._covered = false;
    this._watchFrom = 0;
    this._replayAt = 0;
  }

  enter(stage) {
    this._peel = false;
    this._rooms = true;
    this._covered = false;
    this._watchFrom = 0;
    this._replayAt = 0;
    // one burst per visit to the takeaway: no sticky flag, so a beat mounted
    // cold and a beat reached by autoplay fire the same confetti
    if (stage === S_NAILS) this.celebrate(340, 250, 30);
  }

  isControlHidden(id) {
    return !(id === 'watch' && this.stage === S_HISTORY)
      && !(id === 'rules' && this.stage === S_RULES)
      && !(id === 'peel' && this.stage === S_BUBBLE)
      && !(id === 'rooms' && this.stage === S_KINDS)
      && !(id === 'cover' && this.stage === S_WORD);
  }

  onControlChange(id) {
    if (this.isControlHidden(id)) return;
    if (id === 'watch') this._watchFrom = this.clock;
    else if (id === 'rules') this._replayAt = this.clock;
    else if (id === 'peel') this._peel = !this._peel;
    else if (id === 'rooms') this._rooms = !this._rooms;
    else if (id === 'cover') this._covered = !this._covered;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_BUBBLE && Math.hypot(p.x - 196, p.y - 236) < 120) this._peel = !this._peel;
    if (this.stage === S_KINDS && p.x > 400) this._rooms = !this._rooms;
  }

  busy() {
    return this.stage === S_HISTORY && this.clock - this._watchFrom < WATCH_S;
  }

  // -- Draw ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_HISTORY) this._history(ctx, c, t);
    else if (this.stage === S_RULES) this._rules(ctx, c, t);
    else if (this.stage === S_BUBBLE) this._bubble(ctx, c, t);
    else if (this.stage === S_KINDS) this._kinds(ctx, c, t);
    else if (this.stage === S_NAILS) this._nails(ctx, c, t);
    else this._word(ctx, c, t);
  }

  // Beat 0: the three specimens, then the timeline.
  _history(ctx, c, t) {
    const wt = this.clock - this._watchFrom;
    pill(ctx, c, '1665  -  11 years  -  7 more', 340, 34, { bg: c.s5, size: 15 });
    this._specimen(ctx, c, 24, 132, 'cork, 1665', 's2', 'dead: empty boxes', (g, x, y) => {
      drawCorkSlice(g, c, x, y - 18, 108, 34);
      drawCorkBoxes(g, c, x - 46, y + 6, 92, 62, {});
    }, wt);
    this._specimen(ctx, c, 240, 132, 'pond water, 1676', 's3', 'alive: swimming', (g, x, y) => {
      dropPath(g, x, y + 26, 52, 42);
      g.fillStyle = darken(mix(c.water, c.mold, 0.4), 0.35);
      g.fill();
      dropPath(g, x, y + 20, 52, 42);
      g.fillStyle = mix(c.water, c.mold, 0.4);
      g.fill();
      for (const f of pondFish(x, y + 22, 44, wt, t)) {
        drawBacterium(g, c, f.x, f.y, f.r * 0.7, f.a, t, { face: f.face });
      }
    }, wt);
    this._specimen(ctx, c, 456, 132, 'teeth, 1683', 's4', 'more of them', (g, x, y) => {
      drawTooth(g, c, x, y + 12, 0.95, t);
      drawBacterium(g, c, x - 54, y + 30, 9, -0.5, t + 1, {});
      drawBacterium(g, c, x + 52, y + 26, 10, 0.5, t + 2, {});
    }, wt);
    const q = popAt(this.age, 0.5 + (this._watchFrom > 0 ? 3 : 0));
    if (q) pill(ctx, c, 'the same boxes, alive', 340, 452, { bg: c.good, size: 16, display: true, ...q });
  }

  _specimen(ctx, c, x, y, title, col, tag, inner, wt) {
    rr(ctx, x, y + 5, 200, 236, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, x, y, 200, 236, 12);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, title, x + 100, y + 26, { bg: c[col], size: 14 });
    const a = Math.min(1, wt / 0.8);
    if (a > 0) {
      ctx.save();
      ctx.globalAlpha = a;
      inner(ctx, x + 100, y + 92);
      ctx.restore();
    }
    const q = popAt(this.clock - this._watchFrom, 0.35);
    if (q) pill(ctx, c, tag, x + 100, y + 200, { bg: col === 's3' ? c.s3 : c.labelMuted, size: 14, ...q });
  }

  // Beat 1: the three rules, and who said them.
  _rules(ctx, c, t) {
    pill(ctx, c, 'cell theory', 340, 32, { bg: c.s1, size: 16, display: true });
    RULES.forEach((r, i) => {
      const y = 96 + i * 104;
      const q = popAt(this.clock - this._replayAt, 0.15 + i * 0.25);
      if (!q) return;
      rr(ctx, 40, y + 4, 384, 84, 12);
      ctx.fillStyle = darken(c.bgSurface, 0.35);
      ctx.fill();
      rr(ctx, 40, y, 384, 84, 12);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();
      rr(ctx, 50, y + 22, 52, 52, 14);
      ctx.fillStyle = darken(c[r.col], 0.35);
      ctx.fill();
      rr(ctx, 54, y + 16, 44, 44, 12);
      ctx.fillStyle = c[r.col];
      ctx.fill();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, 24, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(r.n), 76, y + 43);
      pill(ctx, c, r.a, 232, y + 28, { bg: c[r.col], size: 15, ...q });
      pill(ctx, c, r.b, 232, y + 60, { bg: c.labelMuted, size: 15, ...q });
    });
    // who, and when
    rr(ctx, 452, 96, 188, 296, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, 452, 96, 188, 296, 12);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 46, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1839', 546, 146);
    pill(ctx, c, 'Schleiden', 546, 208, { bg: c.s5, size: 15 });
    pill(ctx, c, 'Schwann', 546, 244, { bg: c.s5, size: 15 });
    pill(ctx, c, 'added later:', 546, 300, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'Virchow', 546, 336, { bg: c.s4, size: 15 });
    // all three are made of the same boxes
    const q3 = popAt(this.clock - this._replayAt, 0.6);
    if (q3) {
      drawSprig(ctx, c, 168, 448, 1.1, t);
      drawBacterium(ctx, c, 340, 436, 15, -0.35, t, { face: true });
      drawKid(ctx, c, 512, 452, 0.95, t);
      pill(ctx, c, 'a sprig, a microbe, a boy', 340, 500, { bg: c.s1, size: 15, ...q3 });
    }
  }

  // Beat 2: a cell as a bubble, with its layers named.
  _bubble(ctx, c, t) {
    const peel = this._peel ? 1 : 0;
    const q = popAt(this.age, 0.2);
    drawCell(ctx, c, 196, 236, 96, { rooms: 0, bilayer: true, fence: true, peel });
    if (!this._peel) {
      const a = pill(ctx, c, 'phospholipid bilayer', 556, 176, { bg: c.s1, size: 14, align: 'right', ...(q || {}) });
      leader(ctx, a.x0 - 8, 176, 196 + 96, 214, alpha(c.s1, 0.9));
      const b = pill(ctx, c, 'cellulose fence', 556, 226, { bg: c.s3, size: 14, align: 'right', ...(q || {}) });
      leader(ctx, b.x0 - 8, 226, 196 + 116, 226, alpha(c.s3, 0.9));
    } else {
      const a = pill(ctx, c, 'fence lifted off', 556, 176, { bg: c.s3, size: 14, align: 'right' });
      leader(ctx, a.x0 - 8, 176, 196, 104, alpha(c.s3, 0.9));
      const b = pill(ctx, c, 'two rows of heads', 556, 226, { bg: c.s1, size: 14, align: 'right' });
      leader(ctx, b.x0 - 8, 226, 196 + 96, 236, alpha(c.s1, 0.9));
    }
    const d = pill(ctx, c, 'one cell', 556, 276, { bg: c.labelMuted, size: 14, align: 'right', ...(q || {}) });
    leader(ctx, d.x0 - 8, 276, 236, 276, alpha(c.labelMuted, 0.9));
    // a blood disc has the same bubble, but no fence
    drawDisc(ctx, c, 128, 420, 44, { ang: 0.2, face: true });
    pill(ctx, c, 'blood disc', 128, 492, { bg: c.s6, size: 15 });
    const e2 = pill(ctx, c, 'no fence', 340, 420, { bg: c.labelMuted, size: 15 });
    leader(ctx, e2.x0 - 8, 420, 190, 420, alpha(c.labelMuted, 0.8));
    const f2 = pill(ctx, c, 'same bubble', 560, 420, { bg: c.glass, size: 15 });
    leader(ctx, f2.x0 - 8, 420, 196, 330, alpha(c.glass, 0.8));
  }

  // Beat 3: two kinds of cell.
  _kinds(ctx, c, t) {
    pill(ctx, c, 'two kinds', 340, 32, { bg: c.s5, size: 16, display: true });
    // left: a bacterium, one bubble, no rooms
    drawCell(ctx, c, 172, 216, 44, { rooms: 0, bilayer: false, face: true });
    drawBacterium(ctx, c, 100, 306, 13, -0.4, t, { face: false });
    pill(ctx, c, 'bacterium', 172, 362, { bg: c.s3, size: 16, display: true });
    pill(ctx, c, 'one bubble, no rooms', 172, 398, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'prokaryote', 172, 438, { bg: c.s3, size: 15 });
    pill(ctx, c, 'before the kernel', 172, 474, { bg: c.labelMuted, size: 14 });
    // right: a plant cell with rooms inside
    drawCell(ctx, c, 508, 216, 86, { rooms: this._rooms ? 3 : 0, bilayer: true, face: true });
    pill(ctx, c, 'plant and animal cells', 508, 362, { bg: c.s1, size: 15 });
    pill(ctx, c, this._rooms ? 'bubbles with rooms' : 'rooms hidden', 508, 398, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'eukaryote', 508, 438, { bg: c.s1, size: 15 });
    pill(ctx, c, 'true kernel', 508, 474, { bg: c.labelMuted, size: 14 });
    if (!this._rooms) {
      const q = popAt(this.age, 0.2);
      pill(ctx, c, 'nothing to hide here', 172, 508, { bg: c.warning, size: 14, ...(q || {}) });
    }
  }

  // Beat 4: the takeaway.
  _nails(ctx, c, t) {
    drawCell(ctx, c, 340, 226, 88, { rooms: 3, bilayer: true, fence: true });
    const q = popAt(this.age, 0.3);
    pill(ctx, c, 'all living things', 148, 92, { bg: c.s1, size: 15, ...(q || {}) });
    pill(ctx, c, 'made of cells', 148, 126, { bg: c.s1, size: 15, ...(q || {}) });
    pill(ctx, c, 'every cell', 540, 92, { bg: c.s4, size: 15, ...(q || {}) });
    pill(ctx, c, 'comes from a cell', 540, 126, { bg: c.s4, size: 15, ...(q || {}) });
    const q2 = popAt(this.age, 0.7);
    pill(ctx, c, 'a cell is a self-built bubble', 340, 372, { bg: c.s2, size: 16, display: true, ...(q2 || {}) });
    pill(ctx, c, 'with chemistry inside', 340, 408, { bg: c.s2, size: 15, ...(q2 || {}) });
    pill(ctx, c, 'bacteria: one bubble', 190, 466, { bg: c.s3, size: 15, ...(q2 || {}) });
    pill(ctx, c, 'plants and animals: rooms', 520, 466, { bg: c.s1, size: 15, ...(q2 || {}) });
  }

  // Beat 5: the word, twice.
  _word(ctx, c, t) {
    pill(ctx, c, 'nucleus', 340, 36, { bg: c.s5, size: 18, display: true });
    // left: Book I, the centre of an atom
    rr(ctx, 60, 74, 260, 268, 12);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    drawAtom(ctx, c, 190, 190, 74, t);
    leader(ctx, 190, 240, 190, 216, alpha(c.s2, 0.9));
    if (!this._covered) {
      pill(ctx, c, 'an atom', 190, 312, { bg: c.s2, size: 15 });
      pill(ctx, c, 'the middle of it', 190, 348, { bg: c.labelMuted, size: 14 });
    } else {
      pill(ctx, c, 'A', 190, 312, { bg: c.s2, size: 15 });
    }
    // right: tomorrow, a room inside a cell
    rr(ctx, 360, 74, 260, 268, 12);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    drawCell(ctx, c, 490, 190, 74, { rooms: 1, bilayer: true });
    if (!this._covered) {
      pill(ctx, c, 'tomorrow: a cell', 490, 312, { bg: c.s1, size: 15 });
      pill(ctx, c, 'a room inside it', 490, 348, { bg: c.labelMuted, size: 14 });
    } else {
      pill(ctx, c, 'B', 490, 312, { bg: c.s1, size: 15 });
    }
    if (this._covered) {
      const q = popAt(this.age, 0.2);
      pill(ctx, c, 'which one is the atom?', 340, 400, { bg: c.warning, size: 15, ...(q || {}) });
    } else {
      pill(ctx, c, 'same word, two things', 340, 400, { bg: c.s5, size: 16, display: true });
    }
    pill(ctx, c, 'an accident of history', 340, 444, { bg: c.labelMuted, size: 15 });
  }
}
