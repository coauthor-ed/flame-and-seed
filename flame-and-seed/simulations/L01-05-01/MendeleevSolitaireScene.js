/**
 * MendeleevSolitaireScene - blk-l01-05-01-s02 (observe). Mendeleev's card game:
 * deal the deck, lay it out in one long line lightest first, find the families,
 * start a new row every time a family repeats, then leave the holes alone and
 * predict what is missing.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens    - the Lens card: 1869's deck, its wrong masses, the two elements
 *               Mendeleev named and predicted, nothing drawn smaller than a card.
 *   1 Line    - the 26 cards deal out of the stack and lay themselves in one
 *               long line, lightest first. The learner presses Lay them out.
 *   2 Repeats - one family at a time, ringed in the line and shown big below:
 *               fizzing metals, sharp smell, and the rest.
 *   3 Rows    - Start a new row: the cards glide into eight columns, one family
 *               each, and the look-alikes stack up.
 *   4 Holes   - two dashed holes, the ones he named. The one below aluminium
 *               pulses: the learner guesses its mass and its behaviour, then
 *               finds the card.
 *
 * Canvas: the deal and the re-flow are continuous motion and the table needs
 * eight columns of drawn cards; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawKabir } from '../shared/CastKit.js';
import { W, pill, popAt, drawWall, drawShelf, rr, font, alpha } from '../shared/StoryKit.js';
import {
  DECK_CARDS, GAPS, FAMS, CARD, TABLE, DECK, DECK_SHELF,
  Board, drawElCard, drawDeckStack, drawSlots, drawTraitVignette, ringColumn,
} from './MendeleevKit.js';

const S_LENS = 0, S_LINE = 1, S_FAMILY = 2, S_ROWS = 3, S_GAP = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_LINE, dwellMs: null }],
  [{ idx: S_FAMILY, dwellMs: null }],
  [{ idx: S_ROWS, dwellMs: null }],
  [{ idx: S_GAP, dwellMs: null }],
];
const SHELF_Y = 272;
const AL = GAPS[0];

export class MendeleevSolitaireScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A deck of sixty-three element cards, as they were known in 1869. Twenty-six cards deal out and lie in one ' +
    'long line, lightest first. Choosing a family rings the look-alikes: hydrogen, lithium, sodium, potassium and ' +
    'rubidium share a column, and all but hydrogen fizz in water, while fluorine, chlorine, bromine and iodine are ' +
    'all sharp-smelling. Starting a new row every time a family repeats glides the cards into eight columns, one ' +
    'family each. Two of the empty cells then show a dashed hole, and they are the elements Mendeleev named and ' +
    'predicted: guess the mass and the behaviour of the one below aluminium, and the card that turned up there is ' +
    'gallium, mass seventy.';

  static CONTROLS = [
    { type: 'button', id: 'deal', label: 'Lay them out' },
    { type: 'select', id: 'family', label: 'Family:', options: FAMS.map((f, i) => ({ value: String(i), label: f.word })) },
    { type: 'button', id: 'rows', label: 'Start a new row' },
    { type: 'slider', id: 'mass', label: 'Guess its mass:', min: 40, max: 100, step: 1, value: 60, suffix: '' },
    { type: 'select', id: 'behaviour', label: 'It should be:', options: [
      { value: 'soft', label: 'a soft metal' },
      { value: 'gas', label: 'a sharp gas' },
      { value: 'hard', label: 'a hard shiny metal' },
      { value: 'dull', label: 'a dull grey solid' },
    ] },
    { type: 'button', id: 'reveal', label: 'Find the card' },
  ];

  constructor(container, config) {
    super(container, config);
    this._board = new Board();
    this._fam = 0;
    this._mass = 60;
    this._beh = 'soft';
    this._reveal = false;
    this._tabledAt = -1;
    this._revealAt = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { rr(g, x - 20, y - 13, 40, 26, 6); g.fillStyle = c.s2; g.fill(); },
        text: '63 cards: only 1869 knew them' },
      { icon: (g, x, y) => {
          g.strokeStyle = c.warning; g.lineWidth = 3; g.setLineDash([5, 4]);
          rr(g, x - 13, y - 13, 26, 26, 6); g.stroke(); g.setLineDash([]);
        }, text: 'two elements he named and predicted' },
      { icon: (g, x, y) => { rr(g, x - 11, y - 15, 22, 30, 4); g.fillStyle = c.raised; g.fill();
          g.fillStyle = c.label; g.font = font(c, 800, 13, true); g.textAlign = 'center';
          g.textBaseline = 'middle'; g.fillText('H', x, y - 6); g.fillText('1', x, y + 10); },
        text: 'masses as they were then', sub: 'some are a long way out' },
    ];
  }

  enter(stage) {
    this._tabledAt = -1;
    this._revealAt = -1;
    if (stage === S_LINE) {
      this._board.stack();
      this._board.send('line', 0.05);
      this._fam = 0;
    } else if (stage < S_LINE) {
      this._board.stack();
      this._fam = 0;
    } else if (stage <= S_ROWS) this._board.place('line');
    else {
      this._board.place('table');
      this._reveal = false;
      this._tabledAt = 0;
    }
    this._board.hotColumn(stage >= S_FAMILY ? this._fam : -1);
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'deal') return this.stage !== S_LINE;
    if (id === 'family') return this.stage !== S_FAMILY;
    if (id === 'rows') return this.stage !== S_ROWS;
    if (id === 'reveal') return this.stage !== S_GAP || this._reveal;
    return this.stage !== S_GAP;
  }

  isControlDisabled(id) {
    if (id === 'rows') return this._board.moving;
    if (id === 'deal') return this._board.moving || this._board.cards[0].t < 1;
    if (id === 'reveal') return this._board.moving;
    return false;
  }

  getControlValue(id) {
    if (id === 'family') return String(this._fam);
    if (id === 'mass') return this._mass;
    if (id === 'behaviour') return this._beh;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'deal') this._board.send('line', 0.035);
    else if (id === 'rows') this._board.send('table', 0.1);
    else if (id === 'family') {
      const n = Number(value);
      if (!FAMS[n]) return;
      this._fam = n;
      this._board.hotColumn(n);
    } else if (id === 'mass') this._mass = Math.round(Number(value));
    else if (id === 'behaviour') this._beh = String(value);
    else if (id === 'reveal') this._revealCard();
    this.requestUiUpdate?.();
  }

  _revealCard() {
    if (this._reveal) return;
    this._reveal = true;
    this._revealAt = this.age;
    const close = Math.abs(this._mass - AL.pred) <= 4 && this._beh === 'soft';
    this.celebrate(TABLE.x0 + AL.col * TABLE.dx + 34, TABLE.y0 + AL.row * TABLE.dy + 24, close ? 34 : 16);
    this._close = close;
  }

  pointerUp(p) {
    if (this._board.moving) return;
    if (this.stage === S_LINE) {
      if (this._onDeck(p)) this.onControlChange('deal');
      return;
    }
    if (this.stage === S_ROWS) { this.onControlChange('rows'); return; }
    if (this.stage === S_GAP) {
      const gx = TABLE.x0 + AL.col * TABLE.dx, gy = TABLE.y0 + AL.row * TABLE.dy;
      if (p.x >= gx - 6 && p.x <= gx + CARD.w + 6 && p.y >= gy - 6 && p.y <= gy + CARD.h + 6) this.onControlChange('reveal');
      return;
    }
    if (this.stage === S_FAMILY) {
      const k = this._cardAt(p);
      if (k) {
        this._fam = k.el.col;
        this._board.hotColumn(this._fam);
        this.requestUiUpdate?.();
      }
    }
  }

  _onDeck(p) {
    return p.x >= DECK.x - 48 && p.x <= DECK.x + 48 && p.y >= DECK.y - 60 && p.y <= DECK.y + 40;
  }

  _cardAt(p) {
    for (const k of this._board.cards) {
      if (p.x >= k.x - 4 && p.x <= k.x + CARD.w + 4 && p.y >= k.y - 4 && p.y <= k.y + CARD.h + 4) return k;
    }
    return null;
  }

  update(d) {
    const wasMoving = this._board.moving;
    this._board.step(d);
    if (wasMoving && !this._board.moving) {
      if (this.stage === S_ROWS && this._tabledAt < 0) {
        this._tabledAt = this.age;
        this.celebrate(W / 2, 250, 30);
      }
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._board.moving; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LENS) { this._deck(ctx, c, t); return; }
    if (this.stage === S_GAP) this._drawTable(ctx, c, t, true);
    else if (this.stage === S_ROWS) this._drawTable(ctx, c, t, false);
    else {
      drawShelf(ctx, c, 8, 672, SHELF_Y);
      this._board.draw(ctx, c, t);
      if (this.stage === S_FAMILY) this._drawFamily(ctx, c, t);
      else this._drawLine(ctx, c, t);
      this._deck(ctx, c, t);
    }
    this._drawTitle(ctx, c, t);
  }

  _title() {
    if (this.stage === S_LINE) return ['one long line', 'accent'];
    if (this.stage === S_FAMILY) return ['look for repeats', 's1'];
    if (this.stage === S_ROWS) return ['a new row each time', 's3'];
    return ['leave the hole', 'warning'];
  }

  _drawTitle(ctx, c, t) {
    const [text, key] = this._title();
    const col = c[key];
    const q = popAt(this.age, 0.2);
    pill(ctx, c, text, 24, 30, { bg: col, size: 15, align: 'left', ...(q ?? {}) });
    if (this.stage === S_GAP) pill(ctx, c, 'two holes', 656, 30, { bg: c.s2, size: 14, align: 'right' });
  }

  /** The unplayed stack, and its count. It empties as the deal runs. */
  _deck(ctx, c, t) {
    if (this.stage >= S_ROWS) return;
    const inDeck = this._board.inDeck();
    drawShelf(ctx, c, DECK_SHELF.x0, DECK_SHELF.x1, DECK_SHELF.y);
    drawDeckStack(ctx, c, t, 0.45 + 0.55 * (inDeck / 26));
    // only while the deal is at rest, so the count never flickers mid-flight
    if (this._board.moving) return;
    pill(ctx, c, `${63 - (26 - inDeck)} in the deck`, 600, 480, { bg: c.s2, size: 14 });
  }

  /** Beat 1: the mass ruler under the line, and the hint to deal. */
  _drawLine(ctx, c, t) {
    const y0 = 306, x0 = 30, x1 = 650;
    ctx.save();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 - 12, y0);
    ctx.stroke();
    ctx.fillStyle = c.stroke;
    ctx.beginPath();
    ctx.moveTo(x1, y0);
    ctx.lineTo(x1 - 12, y0 - 6);
    ctx.lineTo(x1 - 12, y0 + 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // the cards are laid out at even spacing, so this is a direction, not a
    // scale: it says which end is heavy, not where any card sits on it
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('lightest', x0, y0 + 18);
    ctx.textAlign = 'right';
    ctx.fillText('heaviest shown', x1, y0 + 18);
    ctx.textAlign = 'center';
    ctx.fillText('mass', 340, y0 + 18);
    // Kabir, still on his first answer from the last slide
    drawShelf(ctx, c, 24, 300, 500);
    drawKabir(ctx, c, 86, 498, 0.7, 'proud', t);
    pill(ctx, c, 'alphabetical!', 200, 440, { bg: c.bad, size: 15 });
    if (!this._board.moving) {
      pill(ctx, c, 'tap the deck again', 400, 500, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** Beat 2: one family, ringed in the line and shown big below it. */
  _drawFamily(ctx, c, t) {
    const fam = FAMS[this._fam];
    const cards = this._board.cards.filter((k) => k.hot);
    ringColumn(ctx, c, cards, t);
    pill(ctx, c, fam.word, 250, 302, { bg: c[fam.key], size: 16 });
    DECK_CARDS.filter((k) => k.col === this._fam).slice(0, 5).forEach((el, i) => {
      drawElCard(ctx, c, el, 24 + i * 74, 330, { mark: 'right' });
    });
    drawTraitVignette(ctx, c, fam.trait, 486, 372, 40, t);
    if (this.age < 0.6) {
      pill(ctx, c, 'pick a family', 340, 490, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, `${cards.length} look-alikes`, 340, 490, { bg: c.good, size: 15 });
    }
  }

  /** Beats 3 and 4: the grid, the family that is lit, and the holes. */
  _drawTable(ctx, c, t, holes) {
    if (holes) drawSlots(ctx, c, {
      gaps: true, t,
      skipCol: this._reveal ? AL.col : -1, skipRow: this._reveal ? AL.row : -1,
    });
    else this._drawGuides(ctx, c);
    this._board.draw(ctx, c, t);
    const gx = TABLE.x0 + AL.col * TABLE.dx, gy = TABLE.y0 + AL.row * TABLE.dy;
    if (holes && this._reveal) {
      drawElCard(ctx, c, { sym: AL.sym, mass: AL.mass, key: FAMS[AL.col].key }, gx, gy, { hot: true, mark: 'right' });
    } else if (holes) {
      const k = 1 + 0.06 * Math.sin(t * 3.5);
      ctx.save();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -14 * t;
      rr(ctx, gx - 5, gy - 5, CARD.w + 10, CARD.h + 10, 12);
      ctx.stroke();
      ctx.restore();
    }
    if (this.stage === S_ROWS) {
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, 'look-alikes stack up', 340, 442, { bg: c.good, size: 15, ...q });
      if (!this._board.moving) {
        pill(ctx, c, 'tap a card to start the rows', 340, 486, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      return;
    }
    this._drawPredict(ctx, c, t);
  }

  /** Beat 3: where the eight columns will be, drawn as guides, not slots. */
  _drawGuides(ctx, c) {
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 7]);
    for (let col = 0; col < TABLE.cols; col++) {
      const x = TABLE.x0 + col * TABLE.dx - 6;
      ctx.beginPath();
      ctx.moveTo(x, 56);
      ctx.lineTo(x, TABLE.y0 + TABLE.rows * TABLE.dy + CARD.h - 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Beat 4: the learner's guess about the hole, then the card that turned up. */
  _drawPredict(ctx, c, t) {
    const off = this._mass - AL.pred;
    const word = this._beh === 'soft' ? 'a soft metal' : this._beh === 'gas' ? 'a sharp gas'
      : this._beh === 'hard' ? 'a hard shiny metal' : 'a dull grey solid';
    pill(ctx, c, 'below aluminium', 100, 434, { bg: c.s3, size: 15 });
    pill(ctx, c, `predicted ${this._mass}`, 280, 434, { bg: c.warning, size: 16 });
    pill(ctx, c, word, 470, 434, { bg: c.labelMuted, size: 15 });
    if (!this._reveal) {
      pill(ctx, c, 'set the mass, then find the card', 340, 486, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const q = popAt(this.age - this._revealAt, 0.1);
    if (!q) return;
    pill(ctx, c, `${AL.sym} gallium ${AL.mass}`, 170, 486, { bg: c.good, size: 15, ...q });
    const near = Math.abs(off) <= 4;
    const massWord = off === 0 ? 'spot on' : near ? `${Math.abs(off)} off, so close` : `${Math.abs(off)} ${off > 0 ? 'too high' : 'too low'}`;
    const verdict = this._beh === 'soft' ? massWord : `${massWord}, wrong behaviour`;
    pill(ctx, c, verdict, 400, 486, { bg: near && this._beh === 'soft' ? c.good : c.warning, size: 15, ...q });
  }
}
