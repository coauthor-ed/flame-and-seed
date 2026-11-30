/**
 * WhoIsTheThiefScene - blk-l03-03-04-s02 (observe). Score every atom before and
 * after in five reactions, mark the one whose score went up and the one whose
 * score went down, then cut an apple and find out what keeps it pale.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens   - the Lens card: before-and-after tiles, scores hidden until you
 *              score them, the cut face drawn 1000x bigger.
 *   1 Score  - the two tiles stand empty; pick a reaction and score its atoms.
 *   2 List   - the five reactions of the slide, numbered, one after another.
 *   3 Apple  - the apple panel: cut, watch it brown, squeeze nimbu, cut again.
 *
 * Canvas: the tiles' vignettes run (bubbles rising, a burning wick, copper
 * drifting) and the magnified cut face keeps browning, so this cannot be a card
 * board. Labels are chips only; the why stays in the slide markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  mix, font, rr, pill, popAt, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import {
  REACTIONS, TILE, tileRowRects, drawScoreTile, tickDot,
  ApplePanel, drawAppleStage, APPLE_LAYOUT,
} from './ThiefKit.js';

const S_LENS = 0, S_SCORE = 1, S_LIST = 2, S_APPLE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SCORE, dwellMs: null }],
  [{ idx: S_LIST, dwellMs: null }],
  [{ idx: S_APPLE, dwellMs: null }],
];

// -- Layout, in the 680 x 520 design space -----------------------------------------
const CHIP = { x: 12, y0: 54, pitch: 46, h: 34 };
const CARD_B = { x: 162, y: 40 };
const CARD_A = { x: 420, y: 40 };
const FOOT_Y = 296;
const SHELF_Y = 330;
const REC = { y: 344, h: 108, w: 124, pitch: 132, x0: 12 };
const HINT_Y = 498;
const ALL_Y = 476;
const APP = { mag: APPLE_LAYOUT.mag, hintY: 506 };

export class WhoIsTheThiefScene extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Five reactions, each shown as a before tile and an after tile. Score every atom yourself: in the iron nail and ' +
    'copper sulphate iron goes from 0 to plus 2 and copper from plus 2 to 0, so iron gave and copper took. Zinc and ' +
    'hydrogen do the same in acid, hydrogen gives and chlorine takes, magnesium gives to the carbon of carbon dioxide, ' +
    'and the oil\'s carbon goes from minus 2 to plus 4. Then cut an apple: the face browns within a minute, but a ' +
    'squeeze of nimbu keeps it pale, because vitamin C gives its electrons to the oxygen first.';

  static CONTROLS = [
    { type: 'button', id: 'panel', label: 'Open the apple panel' },
    { type: 'button', id: 'score', label: 'Score the atoms' },
    { type: 'button', id: 'thief', label: 'Mark the thief' },
    { type: 'button', id: 'giver', label: 'Mark the giver' },
    { type: 'button', id: 'cut', label: 'Cut again' },
    { type: 'button', id: 'nimbu', label: 'Squeeze nimbu' },
  ];

  constructor(container, config) {
    super(container, config);
    this._panel = 'react';
  }

  // -- Beats -----------------------------------------------------------------------------

  enter(stage) {
    this._rx = -1;
    this._scored = false;
    this._scoreAt = -1;
    this._marks = {};
    this._arm = null;
    this._wrongAt = -9;
    this._wrongMsg = '';
    this._doneAt = -9;
    this._foundAt = -9;
    this._chipW = [];
    this._panel = stage === S_APPLE ? 'apple' : 'react';
    this._apple = new ApplePanel();
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 18, y - 11, 17, 22, 5);
          g.fillStyle = c.labelMuted;
          g.fill();
          rr(g, x + 1, y - 11, 17, 22, 5);
          g.fillStyle = c.s5;
          g.fill();
        },
        text: 'reactions as before and after',
        sub: 'two tiles, not a running mix',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 12, y - 9, 24, 18, 5);
          g.fillStyle = c.raised;
          g.fill();
          g.fillStyle = c.label;
          g.font = font(c, 800, 15, true);
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('?', x, y + 1);
        },
        text: 'scores hidden until you score them',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 12, 0, Math.PI * 2);
          g.fillStyle = c.glass;
          g.fill();
          g.beginPath();
          g.moveTo(x + 9, y + 9);
          g.lineTo(x + 19, y + 19);
          g.strokeStyle = c.waste;
          g.lineWidth = 4;
          g.lineCap = 'round';
          g.stroke();
        },
        text: 'the cut face is 1000\u00d7 bigger',
        sub: 'one molecule coloured, not the rest',
      },
    ];
  }

  // -- Controls --------------------------------------------------------------------------

  _rec() { return (this._rx >= 0 && this._marks[REACTIONS[this._rx].id]) || {}; }

  isControlHidden(id) {
    if (id === 'panel') return this.stage === S_APPLE;
    if (id === 'cut' || id === 'nimbu') return this._panel !== 'apple';
    return this._panel !== 'react';
  }

  isControlDisabled(id) {
    if (id === 'score') return this._rx < 0 || this._scored;
    if (id === 'thief' || id === 'giver') return this._rx < 0 || !this._scored || !!this._rec()[id];
    if (id === 'nimbu') return this._apple.nimbu;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'panel') {
      this._panel = this._panel === 'react' ? 'apple' : 'react';
      this._arm = null;
      if (this._panel === 'apple') this._apple.reset();
    } else if (id === 'score') {
      this._scored = true;
      this._scoreAt = this.clock;
    } else if (id === 'thief' || id === 'giver') {
      this._arm = this._arm === id ? null : id;
    } else if (id === 'cut') {
      this._apple.cut();
    } else if (id === 'nimbu') {
      this._apple.squeeze();
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer ---------------------------------------------------------------------------

  pointerUp(p) {
    if (this._panel === 'apple') return;
    const list = this.stage === S_LIST;
    for (let i = 0; i < REACTIONS.length; i++) {
      const w = this._chipW[i] ?? 132;
      const y0 = CHIP.y0 + i * CHIP.pitch;
      if (p.x >= CHIP.x - 2 && p.x <= CHIP.x + w && p.y >= y0 - CHIP.h / 2 && p.y <= y0 + CHIP.h / 2) {
        this._pick(i);
        return;
      }
    }
    if (this._rx < 0 || !this._scored || !this._arm) return;
    const rx = REACTIONS[this._rx];
    const rects = [tileRowRects(rx, CARD_B.x, CARD_B.y), tileRowRects(rx, CARD_A.x, CARD_A.y)];
    for (let wI = 0; wI < 2; wI++) {
      for (let i = 0; i < rects[wI].length; i++) {
        const r = rects[wI][i];
        if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
          this._mark(rx.rows[i][0]);
          return;
        }
      }
    }
    void list;
  }

  _pick(i) {
    this._rx = i;
    this._scored = false;
    this._scoreAt = -1;
    this._arm = null;
    this._wrongAt = -9;
    this.requestUiUpdate?.();
  }

  _mark(sym) {
    const rx = REACTIONS[this._rx];
    const row = rx.rows.find((r) => r[0] === sym);
    const up = row[2] > row[1];
    const down = row[2] < row[1];
    const id = this._arm;
    const ok = (id === 'thief' && down) || (id === 'giver' && up);
    if (ok) {
      const rec = (this._marks[rx.id] ??= {});
      rec[id] = sym;
      this._wrongAt = -9;
      if (rec.thief && rec.giver) this._arm = null;
      if (this._markedCount() === REACTIONS.length && this._doneAt < 0) {
        this._doneAt = this.clock;
        this.celebrate(340, 296);
      }
    } else {
      this._wrongAt = this.clock;
      this._wrongMsg = !up && !down ? 'unchanged: that score did not move'
        : id === 'thief' ? 'this one went up' : 'this one went down';
    }
    this.requestUiUpdate?.();
  }

  _markedCount() {
    return REACTIONS.filter((r) => this._marks[r.id]?.thief && this._marks[r.id]?.giver).length;
  }

  // -- Frame ----------------------------------------------------------------------------

  update(d) {
    if (this._panel !== 'apple') return;
    this._apple.step(d);
    if (this._apple.discovered && this._foundAt < 0) {
      this._foundAt = this.clock;
      this.celebrate(APP.mag.x, APP.mag.y);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._panel === 'apple' && this._apple.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this._panel === 'apple') this._drawApple(ctx, c, t);
    else this._drawReactions(ctx, c, t);
    if (this.stage !== S_LENS) this._drawHint(ctx, c, t);
  }

  _drawReactions(ctx, c, t) {
    const rx = this._rx >= 0 ? REACTIONS[this._rx] : null;
    const n = this._markedCount();
    pill(ctx, c, rx ? rx.name : 'no reaction picked', 14, 20, { bg: rx ? c.s5 : c.accent, size: 15, align: 'left' });
    pill(ctx, c, `marked ${n * 2} of ${REACTIONS.length * 2}`, 666, 20, { bg: c.raised, ink: c.label, size: 15, align: 'right' });
    drawShelf(ctx, c, 4, 676, SHELF_Y);

    // the five reactions, as the slide lists them
    const list = this.stage === S_LIST;
    REACTIONS.forEach((r, i) => {
      const label = list ? `${i + 1}. ${r.short}` : r.short;
      const y0 = CHIP.y0 + i * CHIP.pitch;
      const done = this._marks[r.id]?.thief && this._marks[r.id]?.giver;
      const bg = done ? c.good : i === this._rx ? c.accent : c.raised;
      const p = pill(ctx, c, label, CHIP.x, y0, { bg, ink: i === this._rx || done ? c.bgDeep : c.label, size: 14, align: 'left' });
      this._chipW[i] = p.w;
      if (done) tickDot(ctx, c, p.x0 + p.w + 14, y0, 9, c.good);
    });

    if (rx) {
      const shown = this._scored;
      const pop = shown ? this.clock - this._scoreAt : 0;
      [CARD_B, CARD_A].forEach((cd, i) => {
        drawScoreTile(ctx, c, rx, cd.x, cd.y, {
          after: i === 1, shown, t: pop, clock: t, marks: this._rec(),
        });
      });
      this._drawFoot(ctx, c, t, rx);
    } else {
      drawCard(ctx, c, CARD_B.x, CARD_B.y, 504, TILE.h);
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'pick a reaction', CARD_B.x + 252, CARD_B.y + 96, { bg: c.accent, size: 15, ...q });
      const q2 = popAt(this.age, 1.2);
      if (q2) pill(ctx, c, 'then score every atom', CARD_B.x + 252, CARD_B.y + 140, { bg: c.labelMuted, size: 15, ...q2 });
    }
    this._drawRecord(ctx, c);
  }

  _drawFoot(ctx, c, t, rx) {
    const rec = this._marks[rx.id] ?? {};
    if (rec.thief && rec.giver) {
      const a = pill(ctx, c, `thief: ${rec.thief}`, 656, FOOT_Y, { bg: c.bad, size: 15, align: 'right' });
      pill(ctx, c, `giver: ${rec.giver}`, 656 - a.w - 10, FOOT_Y, { bg: c.good, size: 15, align: 'right' });
    } else if (this._arm) {
      pill(ctx, c, rx.eq, 414, FOOT_Y, { bg: c.raised, ink: c.label, size: 15 });
    } else if (!this._scored) {
      pill(ctx, c, 'scores are hidden: compute them', 414, FOOT_Y, { bg: c.labelMuted, size: 15 });
    }
  }

  _drawRecord(ctx, c) {
    if (this._doneAt > 0) {
      const q = popAt(this.clock - this._doneAt, 0);
      if (q) pill(ctx, c, 'all five: one gave, one took', 338, ALL_Y, { bg: c.good, size: 15, ...q });
    }
    REACTIONS.forEach((r, i) => {
      const x = REC.x0 + i * REC.pitch;
      drawCard(ctx, c, x, REC.y, REC.w, REC.h);
      const rec = this._marks[r.id] ?? {};
      const blank = c.raised;
      pill(ctx, c, r.short, x + REC.w / 2, REC.y + 24, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, rec.thief ? `thief: ${rec.thief}` : 'thief: ?', x + REC.w / 2, REC.y + 54,
        { bg: rec.thief ? c.bad : blank, ink: rec.thief ? c.bgDeep : c.labelMuted, size: 14 });
      pill(ctx, c, rec.giver ? `giver: ${rec.giver}` : 'giver: ?', x + REC.w / 2, REC.y + 84,
        { bg: rec.giver ? c.good : blank, ink: rec.giver ? c.bgDeep : c.labelMuted, size: 14 });
      if (rec.thief && rec.giver) tickDot(ctx, c, x + REC.w - 16, REC.y + 16, 8, c.good);
    });
  }

  /** The one-line prompt, or a short correction after a wrong tap. */
  _drawHint(ctx, c, t) {
    const pulse = 1 + 0.04 * Math.sin(t * 5);
    if (this._panel === 'apple') {
      if (this._foundAt > 0) {
        pill(ctx, c, 'nimbu: still pale', 338, APP.hintY, { bg: c.good, size: 15 });
        return;
      }
      const msg = this._apple.nimbu ? 'cut again: it stays pale' : 'let it brown first, then squeeze and cut again';
      pill(ctx, c, msg, 338, APP.hintY, { bg: c.accent, size: 15, scale: pulse });
      return;
    }
    if (this.clock - this._wrongAt < 1.8) {
      pill(ctx, c, this._wrongMsg, 338, HINT_Y, { bg: c.warning, size: 15 });
      return;
    }
    if (this._doneAt > 0) return;
    const rx = this._rx >= 0 ? REACTIONS[this._rx] : null;
    let msg = 'tap a reaction on the shelf';
    let bg = c.accent;
    if (rx && !this._scored) { msg = 'now score every atom'; bg = c.accent; }
    else if (rx && this._arm) { msg = this._arm === 'thief' ? 'tap the one that took' : 'tap the one that gave'; bg = c.accent; }
    else if (rx && this._rec().thief && this._rec().giver) { msg = 'now the next reaction'; bg = c.accent; }
    else if (rx) { msg = 'mark the thief, then the giver'; bg = c.s5; }
    pill(ctx, c, msg, 338, HINT_Y, { bg, size: 15, scale: pulse });
  }

  // -- The apple panel ---------------------------------------------------------------------

  _drawApple(ctx, c, t) {
    drawAppleStage(ctx, c, this._apple, t);
  }
}
