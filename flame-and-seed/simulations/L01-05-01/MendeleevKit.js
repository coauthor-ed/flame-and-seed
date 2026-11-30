/**
 * MendeleevKit - the element cards, the family table and the two models the
 * Mendeleev solitaire scenes share (lesson L01-05-01, "Mendeleev's card game").
 * Not a scene: no class export.
 *
 * One card size, two layouts, so "lay the cards out in one long line" to "the
 * look-alikes sit in a column" is a pure glide and never a resize:
 *   LINE  (x 8..668, three wrapped rows)  26 cards, mass order, lightest first
 *   TABLE (x 24..652, 8 columns x 5 rows) one column per family
 * The deck is Mendeleev's 1869 deck of 63 cards; 26 of them are drawn here, and
 * the two dashed "?" slots are the two elements he named and predicted. The deck
 * has no noble-gas column: none of them had a place in 1869.
 *
 * Colours are theme tokens only (c.s1..c.s8 for the eight families, everything
 * else a mix/lighten/darken of those).
 */
import {
  rr, pill, mix, darken, lighten, font, outBack, alpha, ellipse, sparkle,
  drawStink, drawFlame, W, H,
} from '../shared/StoryKit.js';

export const CARD = { w: 68, h: 60 };
export const LINE = { x0: 8, y0: 78, dx: 74, dy: 66, per: 9 };
export const TABLE = { x0: 24, y0: 82, dx: 80, dy: 66, cols: 8, rows: 5 };
/** Where the unplayed cards sit: on a little side table, bottom right. */
export const DECK = { x: 612, y: 420 };
export const DECK_SHELF = { x0: 512, x1: 668, y: 448 };

/**
 * The eight columns, left to right: one family each. A caption has to be true
 * of every card in its column, because the scene ticks all of them: H sits in
 * the alkali column but does not fizz, N does not burn, B does not melt, C is
 * soft graphite rather than the hard grey one, and O is the gas the others burn
 * in. So the captions say what the whole column does, not what one of its cards
 * does. The trait is the little picture beside them and has to match the
 * caption: a stink picture only ever sits under a caption about smell.
 */
export const FAMS = [
  { word: 'fizz in water, and one gas', trait: 'fizz', key: 's1' },
  { word: 'burns bright', trait: 'spark', key: 's2' },
  { word: 'one hard, one soft', trait: 'spark', key: 's3' },
  { word: 'grey solids, one of them hard', trait: 'spark', key: 's4' },
  { word: 'smells when burned, not N', trait: 'stink', key: 's5' },
  { word: 'burns blue, or lets it burn', trait: 'spark', key: 's6' },
  { word: 'sharp smell', trait: 'stink', key: 's7' },
  { word: 'shiny, coins', trait: 'shine', key: 's8' },
];

/** The 26 cards drawn from the deck: symbol, mass as printed, column, row. */
const RAW = [
  ['H', '1', 0, 0], ['Li', '7', 0, 1], ['Be', '9', 1, 1], ['B', '11', 2, 1],
  ['C', '12', 3, 1], ['N', '14', 4, 1], ['O', '16', 5, 1], ['F', '19', 6, 1],
  ['Na', '23', 0, 2], ['Mg', '24', 1, 2], ['Al', '27', 2, 2], ['Si', '28', 3, 2],
  ['P', '31', 4, 2], ['S', '32', 5, 2], ['Cl', '35.5', 6, 2], ['K', '39', 0, 3],
  ['Ca', '40', 1, 3], ['Cu', '63.5', 7, 2], ['As', '75', 4, 3], ['Se', '79', 5, 3],
  ['Br', '80', 6, 3], ['Rb', '85.5', 0, 4], ['Sr', '88', 1, 4], ['Ag', '108', 7, 3],
  ['I', '126.9', 6, 4], ['Te', '127.6', 5, 4],
];

const NAMES = {
  H: 'hydrogen', Li: 'lithium', Be: 'beryllium', B: 'boron', C: 'carbon',
  N: 'nitrogen', O: 'oxygen', F: 'fluorine', Na: 'sodium', Mg: 'magnesium',
  Al: 'aluminium', Si: 'silicon', P: 'phosphorus', S: 'sulphur', Cl: 'chlorine',
  K: 'potassium', Ca: 'calcium', Cu: 'copper', As: 'arsenic', Se: 'selenium',
  Br: 'bromine', Rb: 'rubidium', Sr: 'strontium', Ag: 'silver', I: 'iodine',
  Te: 'tellurium',
};

/** Atomic numbers (proton counts) for every card here, plus the 1871 cards and the gaps. */
export const Z = {
  H: 1, Li: 3, Be: 4, B: 5, C: 6, N: 7, O: 8, F: 9,
  Na: 11, Mg: 12, Al: 13, Si: 14, P: 15, S: 16, Cl: 17,
  K: 19, Ca: 20, Cu: 29, Zn: 30, Ga: 31, Ge: 32, As: 33, Se: 34, Br: 35,
  Rb: 37, Sr: 38, Ag: 47, In: 49, Te: 52, I: 53,
};

export const DECK_CARDS = RAW.map(([sym, mass, col, row], i) => ({
  sym, mass, col, row, i, name: NAMES[sym], key: FAMS[col].key, Z: Z[sym],
}));

/**
 * Two 1871 reference cards, the gallium gap's neighbours in Mendeleev's 1871
 * table: Zn left of it, In below it. Kept out of DECK_CARDS on purpose (the
 * 1869 scenes, cardAt and the deck count stay as they were; Zn's cell is Ca's
 * in this 1869 grid). mass is the course's rounded value, as on the other
 * cards and in Missing Cards; mass1871 is the weight printed in the 1871 table
 * (Mendeleev moved In from 75.6 to 113 that year).
 */
export const CARDS_1871 = [
  ['Zn', '65', 1, 3, 'zinc', '65'],
  ['In', '115', 2, 4, 'indium', '113'],
].map(([sym, mass, col, row, name, mass1871], k) => ({
  sym, mass, col, row, i: RAW.length + k, name, key: FAMS[col].key, Z: Z[sym],
  year: 1871, mass1871,
}));

/**
 * The two holes: the elements Mendeleev named and predicted, and the only two
 * the deck was really missing. Every other empty cell of the grid stays a plain
 * socket, so a dashed "?" always means a prediction he wrote down.
 */
export const GAPS = [
  {
    col: 2, row: 3, id: 'al', name: 'eka-aluminium', pred: 68, sym: 'Ga', mass: '70',
    when: 'Six years later', year: 1875, who: 'Lecoq de Boisbaudran',
    word: 'a soft metal, melts in your hand',
  },
  {
    col: 3, row: 3, id: 'si', name: 'eka-silicon', pred: 72, sym: 'Ge', mass: '72.6',
    when: 'Seventeen years later', year: 1886, who: 'Winkler',
    word: 'a grey metal with a family of its own',
  },
];

export function gapById(id) { return GAPS.find((g) => g.id === id) || GAPS[0]; }
export function cardAt(col, row) {
  return DECK_CARDS.find((k) => k.col === col && k.row === row) || null;
}

export function linePos(i) {
  return { x: LINE.x0 + (i % LINE.per) * LINE.dx, y: LINE.y0 + Math.floor(i / LINE.per) * LINE.dy };
}
export function tablePos(col, row) {
  return { x: TABLE.x0 + col * TABLE.dx, y: TABLE.y0 + row * TABLE.dy };
}

// -- The card ---------------------------------------------------------------------

/**
 * One element card: flat fill, one cushion shade, one highlight, the symbol big
 * and the mass under it. o: { hot, mark ('right' | 'wrong' | 'ask'), big }
 */
export function drawElCard(ctx, c, el, x, y, o = {}) {
  const w = o.big ? CARD.w + 16 : CARD.w;
  const h = o.big ? CARD.h + 14 : CARD.h;
  const col = c[el.key] || c.s4;
  const fill = o.hot ? mix(c.raised, col, 0.5) : mix(c.raised, col, 0.2);
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(fill, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = fill;
  ctx.fill();
  rr(ctx, x + 6, y + 5, w - 12, 5, 2.5);
  ctx.fillStyle = lighten(col, 0.15);
  ctx.fill();
  if (o.hot || o.mark) {
    rr(ctx, x, y, w, h, 9);
    ctx.strokeStyle = o.mark === 'wrong' ? c.bad : col;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= Math.max(0, Math.min(1, o.alpha));
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, o.big ? 28 : 21, true);
  ctx.fillText(el.sym, x + w / 2, y + (o.big ? 27 : 23));
  ctx.fillStyle = o.hot ? c.label : c.labelMuted;
  ctx.font = font(c, 700, o.big ? 16 : 14);
  ctx.fillText(el.mass, x + w / 2, y + (o.big ? 60 : 48));
  ctx.restore();
  if (o.mark) drawMark(ctx, c, x + w - 10, y + 10, o.mark);
}

/** A filled badge: a tick or a cross, drawn with strokes, never a glyph. */
export function drawMark(ctx, c, x, y, kind) {
  const col = kind === 'wrong' ? c.bad : c.good;
  ctx.beginPath();
  ctx.arc(x, y + 2, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (kind === 'wrong') {
    ctx.moveTo(x - 4.5, y - 4.5); ctx.lineTo(x + 4.5, y + 4.5);
    ctx.moveTo(x + 4.5, y - 4.5); ctx.lineTo(x - 4.5, y + 4.5);
  } else {
    ctx.moveTo(x - 5, y + 0.5); ctx.lineTo(x - 1.5, y + 4); ctx.lineTo(x + 5.5, y - 4);
  }
  ctx.stroke();
}

/** A dashed "?" slot: one of the two elements nobody had found. */
export function drawGapSlot(ctx, c, x, y, o = {}) {
  const w = o.w || CARD.w, h = o.h || CARD.h;
  const pulse = 1 + 0.04 * Math.sin((o.t || 0) * 4);
  ctx.save();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  rr(ctx, x, y, w, h, 9);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  pill(ctx, c, o.label || '?', x + w / 2, y + h / 2, {
    bg: c.warning, size: o.big ? 24 : 20, scale: pulse,
  });
}

/** Every empty slot of the grid, and (optionally) the two dashed holes. */
export function drawSlots(ctx, c, o = {}) {
  for (let r = 0; r < TABLE.rows; r++) {
    for (let col = 0; col < TABLE.cols; col++) {
      if (cardAt(col, r)) continue;
      const p = tablePos(col, r);
      const gap = o.gaps ? GAPS.find((g) => g.col === col && g.row === r) : null;
      if (gap && o.skipCol === col && o.skipRow === r) continue;
      if (gap) drawGapSlot(ctx, c, p.x, p.y, { t: o.t, label: o.holeLabel });
      else {
        // an empty socket, clearly not a card: cool grey with a dimple
        rr(ctx, p.x, p.y + 3, CARD.w, CARD.h, 9);
        ctx.fillStyle = darken(mix(c.bgSurface, c.stroke, 0.3), 0.25);
        ctx.fill();
        rr(ctx, p.x, p.y, CARD.w, CARD.h, 9);
        ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x + CARD.w / 2, p.y + CARD.h / 2, 5, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
        ctx.fill();
      }
    }
  }
}

// -- Traits (how a family behaves) --------------------------------------------------

/** A family trait drawn small: fizzing bubbles, stink lines, a burn, a shine. */
export function drawTrait(ctx, c, kind, x, y, s, t) {
  if (kind === 'fizz') {
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.5 + i / 3) % 1;
      const bx = x + Math.sin(u * 7 + i) * 4 * s;
      const by = y + 12 * s - u * 24 * s;
      ctx.beginPath();
      ctx.arc(bx, by, (2 + i * 0.8) * s, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.water, 0.5);
      ctx.fill();
    }
    return;
  }
  if (kind === 'stink') {
    drawStink(ctx, x, y + 10 * s, t, c.labelMuted, 0.9);
    return;
  }
  if (kind === 'shine') {
    const p = 1 + 0.08 * Math.sin(t * 3);
    sparkle(ctx, x, y, 5 * s * p, c.warning);
    sparkle(ctx, x + 14 * s, y + 8 * s, 3.5 * s * p, c.accent);
    return;
  }
  drawFlame(ctx, c, x, y + 8 * s, 0.55 * s, t);
  sparkle(ctx, x + 14 * s, y - 6 * s, 5 * s, c.warning);
}

/** The trait in a round dish: what this family does, in one small picture. */
export function drawTraitVignette(ctx, c, kind, x, y, r, t) {
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.raised, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.4);
  ctx.fill();
  if (kind === 'fizz') {
    // a beaker of water, and the soft metal throwing bubbles in it
    rr(ctx, x - 21, y - 22, 42, 50, 8);
    ctx.fillStyle = darken(c.water, 0.3);
    ctx.fill();
    rr(ctx, x - 18, y - 19, 36, 44, 7);
    ctx.fillStyle = c.water;
    ctx.fill();
    rr(ctx, x - 18, y - 19, 36, 7, 3.5);
    ctx.fillStyle = lighten(c.water, 0.45);
    ctx.fill();
    rr(ctx, x - 24, y - 26, 48, 8, 4);
    ctx.fillStyle = lighten(c.water, 0.25);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      const u = (t * 0.6 + i / 7) % 1;
      ctx.beginPath();
      ctx.arc(x - 12 + (i % 4) * 8, y + 20 - u * 36, 2.5 + (i % 3), 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.water, 0.8);
      ctx.fill();
    }
    rr(ctx, x - 13, y + 12, 26, 9, 4);
    ctx.fillStyle = darken(c.s2, 0.2);
    ctx.fill();
    rr(ctx, x - 11, y + 13, 22, 5, 2.5);
    ctx.fillStyle = lighten(c.s2, 0.3);
    ctx.fill();
    return;
  }
  if (kind === 'stink') {
    blobStink(ctx, c, x, y, t);
    return;
  }
  if (kind === 'shine') {
    // coins catching the light: no flame, just the shine
    const p = 0.85 + 0.15 * Math.sin(t * 3);
    sparkle(ctx, x, y - 6, 9 * p, c.warning);
    sparkle(ctx, x - 20, y + 12, 6 * p, c.accent);
    sparkle(ctx, x + 20, y + 12, 6 * p, c.warning);
    return;
  }
  drawFlame(ctx, c, x - 2, y + 16, 1.25, t);
  sparkle(ctx, x + 20, y - 12, 7, c.warning);
  sparkle(ctx, x - 22, y - 2, 5, c.accent);
}

function blobStink(ctx, c, x, y, t) {
  ctx.beginPath();
  ctx.arc(x, y + 10, 15, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s5, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 8, 15, 0, Math.PI * 2);
  ctx.fillStyle = c.s5;
  ctx.fill();
  ellipse(ctx, x - 5, y + 2, 4, 2.6, -0.5);
  ctx.fillStyle = darken(c.s5, 0.5);
  ctx.fill();
  drawStink(ctx, x, y - 4, t, c.s5, 0.95);
}

// -- The deck, the board and the misplaced pair -------------------------------------------

/** The unplayed cards: a stack on its little table. */
export function drawDeckStack(ctx, c, t, frac = 1) {
  const x = DECK.x - CARD.w / 2, y = DECK.y - CARD.h / 2;
  const n = Math.max(1, Math.round(5 * Math.max(0, Math.min(1, frac))));
  for (let i = n - 1; i >= 0; i--) {
    const yy = y - i * 3 + (i === 0 ? 2 * Math.sin(t * 1.4) : 0);
    rr(ctx, x - i * 2, yy + 3, CARD.w, CARD.h, 9);
    ctx.fillStyle = darken(c.raised, 0.3);
    ctx.fill();
    rr(ctx, x - i * 2, yy, CARD.w, CARD.h, 9);
    ctx.fillStyle = i === 0 ? mix(c.raised, c.s2, 0.3) : mix(c.raised, c.s2, 0.18);
    ctx.fill();
  }
  rr(ctx, x + 16, y + 14, CARD.w - 32, CARD.h - 28, 6);
  ctx.fillStyle = darken(mix(c.raised, c.s2, 0.18), 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + CARD.w / 2, y + CARD.h / 2, 9, 0, Math.PI * 2);
  ctx.fillStyle = darken(mix(c.raised, c.s2, 0.5), 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + CARD.w / 2, y + CARD.h / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.raised, 0.3);
  ctx.fill();
}

/**
 * The board of cards: 26 cards with a current position, a target and a staggered
 * start, so a deal (line) and a re-flow (table) are the same motion.
 */
export class Board {
  constructor() {
    this.cards = DECK_CARDS.map((el) => ({
      el, x: 0, y: 0, sx: 0, sy: 0, tx: 0, ty: 0, t: 1, delay: 0,
      hot: false, mark: '', lit: 0,
    }));
    this.moving = false;
    this._t = 0;
    this.stack();
  }

  /** Every card face down on the deck stack. */
  stack() {
    for (const k of this.cards) {
      k.x = DECK.x - CARD.w / 2 + ((k.el.i % 5) - 2) * 2.5;
      k.y = DECK.y - CARD.h / 2 + ((k.el.i % 3) - 1) * 2.5;
      k.t = 1;
      k.fade = 0;
      k.lit = 0;
      k.out = false;
      // No flight is pending, so the flight endpoints are where the card is and
      // the stagger has nothing left to wait for.
      k.sx = k.x; k.sy = k.y; k.tx = k.x; k.ty = k.y; k.delay = 0;
    }
    this.moving = false;
    this._t = 0;
  }

  /** Put every card straight into a layout, with no animation. */
  place(which) {
    this.stack();
    for (const k of this.cards) {
      const p = which === 'table' ? tablePos(k.el.col, k.el.row) : linePos(k.el.i);
      k.x = p.x; k.y = p.y;
      k.sx = p.x; k.sy = p.y; k.tx = p.x; k.ty = p.y; k.delay = 0;
      k.out = true;
      k.fade = 1;
    }
  }

  /** Fly every card to a layout, staggered down a column or along the line. */
  send(which, per) {
    let n = 0;
    for (const k of this.cards) {
      const p = which === 'table' ? tablePos(k.el.col, k.el.row) : linePos(k.el.i);
      k.sx = k.x; k.sy = k.y; k.tx = p.x; k.ty = p.y;
      k.t = 0;
      k.fade = 0;
      k.delay = which === 'table' ? (k.el.col * TABLE.rows + k.el.row) * per : n * per;
      n++;
    }
    this._t = 0;
    this.moving = true;
  }

  step(d) {
    if (!this.moving) return;
    this._t += d;
    let any = false;
    for (const k of this.cards) {
      if (k.t >= 1) continue;
      if (this._t < k.delay) { any = true; continue; }
      if (!k.out) k.out = true;
      k.t = Math.min(1, k.t + d / 0.45);
      // no overshoot past the slot: the arc is what gives the card its lift
      const u = Math.min(1, outBack(k.t));
      k.x = k.sx + (k.tx - k.sx) * u;
      k.y = k.sy + (k.ty - k.sy) * u - 30 * Math.sin(Math.PI * u);
      // The flight is over: collapse the endpoints onto where the card landed, so
      // a beat reached directly and a beat reached by walking leave the same
      // state behind rather than a stale record of the trip.
      if (k.t >= 1) { k.sx = k.tx; k.sy = k.ty; k.delay = 0; }
      any = true;
    }
    let settling = false;
    for (const k of this.cards) {
      if (k.t >= 1 && k.fade < 1) { k.fade = Math.min(1, k.fade + d / 0.28); settling = true; }
    }
    this.moving = any || settling;
  }

  /** How many of the cards are still face down in the deck. */
  inDeck() { return this.cards.filter((k) => !k.out).length; }

  hotColumn(col) {
    for (const k of this.cards) k.hot = k.el.col === col;
  }
  hotNone() { for (const k of this.cards) k.hot = false; }
  markOf(sym, kind) {
    const k = this.cards.find((q) => q.el.sym === sym);
    if (k) k.mark = kind;
  }
  clearMarks() { for (const k of this.cards) k.mark = ''; }

  /** Light cards one at a time (the repeating pattern wave). */
  light(sym, level) {
    const k = this.cards.find((q) => q.el.sym === sym);
    if (k) k.lit = level;
  }
  clearLights() { for (const k of this.cards) k.lit = 0; }

  draw(ctx, c, t) {
    for (const k of this.cards) {
      if (!k.out) continue;
      if (k.t < 1) { this._ghost(ctx, c, k); continue; }
      // lit 1 = the wave has been here, lit 2 = the wave is here now. No clock
      // in it, so the trail still reads when the loop is parked.
      const lit = k.lit;
      drawElCard(ctx, c, k.el, k.x, k.y, { hot: k.hot || !!lit, mark: k.mark, alpha: k.fade });
      if (lit === 2) {
        ctx.save();
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(k.x + 10, k.y + CARD.h + 4);
        ctx.lineTo(k.x + CARD.w - 10, k.y + CARD.h + 4);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  /**
   * A card in flight is a dashed outline that grows as it closes on its slot,
   * and the solid card with its label appears as it lands. Nothing that carries
   * a label ever moves, so no two labels can ever collide mid-flight.
   */
  _ghost(ctx, c, k) {
    const u = Math.min(1, outBack(k.t));
    const w = CARD.w * (0.66 + 0.34 * u), h = CARD.h * (0.66 + 0.34 * u);
    const x = k.x + (CARD.w - w) / 2, y = k.y + (CARD.h - h) / 2;
    ctx.save();
    ctx.globalAlpha *= 0.4 + 0.6 * u;
    ctx.strokeStyle = c[k.el.key] || c.s4;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    rr(ctx, x, y, w, h, 9);
    ctx.stroke();
    ctx.restore();
  }
}

/** A dashed ring round the cards of one family, wherever they are lying. */
export function ringColumn(ctx, c, cards, t) {
  for (const k of cards) {
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    rr(ctx, k.x - 4, k.y - 4, CARD.w + 8, CARD.h + 8, 11);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * The two misplaced cards of the what-if: tellurium and iodine, the two columns
 * they belong to, and where each of them lands under each rule.
 */
export class Misfit {
  constructor() {
    this.loose = { I: { x: 250, y: 232 }, Te: { x: 352, y: 232 } };
    this.seat = { ok: { I: 'B', Te: 'A' }, strict: { I: 'A', Te: 'B' } };
    this.reset('ok');
  }

  reset(rule) {
    this.rule = rule;
    this.moving = false;
    this._t = 0;
    this._placed = rule !== null;
    for (const s of ['I', 'Te']) {
      const k = this._card(s);
      const p = rule === null ? this.loose[s] : this.goal(s);
      k.sx = p.x; k.sy = p.y; k.tx = p.x; k.ty = p.y;
      k.x = p.x; k.y = p.y; k.t = 1;
    }
  }

  /** The two columns the cards can go into: oxygen family, fluorine family. */
  seats() {
    const rows = [132, 210, 288, 366];
    return {
      A: { x: 140, fam: 5, cards: [['O', '16'], ['S', '32'], ['Se', '79']] },
      B: { x: 456, fam: 6, cards: [['F', '19'], ['Cl', '35.5'], ['Br', '80']] },
      rows,
    };
  }

  /** True once the pair has been given a rule and put into the columns. */
  get placed() { return this._placed; }

  goal(sym) {
    const s = this.seats();
    const col = sym === 'I' ? (this.rule === 'strict' ? 'A' : 'B') : (this.rule === 'strict' ? 'B' : 'A');
    return { x: s[col].x, y: s.rows[3] };
  }

  _card(sym) {
    if (!this._cards) {
      this._cards = {
        I: { el: { sym: 'I', mass: '126.9', key: 's7' } },
        Te: { el: { sym: 'Te', mass: '127.6', key: 's6' } },
      };
    }
    return this._cards[sym];
  }

  /** Put the pair into the columns: the dial's rule decides which way they go. */
  place(rule) {
    this.rule = rule;
    for (const s of ['I', 'Te']) {
      const k = this._card(s);
      k.sx = k.x; k.sy = k.y;
      const g = this.goal(s);
      k.tx = g.x; k.ty = g.y;
      k.t = 0;
      k.delay = s === 'I' ? 0.12 : 0;
    }
    this._t = 0;
    this._placed = true;
    this.moving = true;
  }

  step(d) {
    if (!this.moving) return;
    this._t += d;
    let any = false;
    for (const s of ['I', 'Te']) {
      const k = this._card(s);
      if (k.t >= 1) continue;
      if (this._t < k.delay) { any = true; continue; }
      k.t = Math.min(1, k.t + d / 0.55);
      const u = Math.min(1, outBack(k.t));
      k.x = k.sx + (k.tx - k.sx) * u;
      k.y = k.sy + (k.ty - k.sy) * u - 22 * Math.sin(Math.PI * u);
      any = true;
    }
    this.moving = any;
  }

  /** How many of the two look wrong in their column under the current rule. */
  misfits() { return this.rule === 'strict' ? 2 : 0; }

  draw(ctx, c, t) {
    const s = this.seats();
    for (const key of ['A', 'B']) {
      pill(ctx, c, key === 'A' ? 'the oxygen family' : 'the fluorine family', s[key].x, 116,
        { bg: c[FAMS[s[key].fam].key], size: 14 });
      s[key].cards.forEach(([sym, mass], i) => {
        drawElCard(ctx, c, { sym, mass, key: FAMS[s[key].fam].key }, s[key].x, s.rows[i], { big: true });
      });
      if (key === 'A' && !this._placed) {
        drawGapSlot(ctx, c, s[key].x, s.rows[3], { t, w: CARD.w + 16, h: CARD.h + 14 });
        drawGapSlot(ctx, c, s.B.x, s.rows[3], { t, w: CARD.w + 16, h: CARD.h + 14 });
      }
    }
    for (const sym of ['I', 'Te']) {
      const k = this._card(sym);
      drawElCard(ctx, c, k.el, k.x, k.y, { hot: true, big: true, mark: this._placed && this.rule === 'strict' ? 'wrong' : '' });
    }
  }
}
