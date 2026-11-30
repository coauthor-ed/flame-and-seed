/**
 * CodebreakerKit - lesson L06-03-02, "Codebreaker": Nirenberg and Khorana's
 * cell-free test tube, the made-to-order messages they fed it, and the codon
 * table the answers went into.
 *
 * The lesson's claim is arithmetic you can watch: a made-to-order message of one
 * letter names one bead, a repeating pair names two, a repeating triplet read
 * from three starts names three. So the Kit holds:
 *
 *   CODE_TABLE  all sixty-four codons, in the standard layout (rows of the first
 *               two bases, columns of the third), '*' for the three that name
 *               no bead. beadOfCodon() is the whole model.
 *   MESSAGES    the six messages of the slide: one U, one A, one C, one G, the
 *               pair UC, the triplet UUC. buildMessage() repeats a unit.
 *   Reader      the run: the strip scrolls, a codon is read at the ribosome, a
 *               bead comes to the P site and flies to its place on the record
 *               board. One frame for a message of period 1 or 2, three frames
 *               for a message of period 3.
 *   drawTube     the glass vessel and the cell-free soup inside it.
 *   drawSynth    Khorana's synthesiser: four letter keys that build the message.
 *   drawRibosome the machine: two lobes, a channel for the message, a face.
 *   drawMrna     the message strip and the codon being read.
 *   drawRecord   the record board: one row per reading, codon chip and bead.
 *   drawTable    the codon table, the learner's record of every answer.
 *   drawChart    the full table, one block of sixteen codons at a time.
 *
 * Numbers (the scene's own; the batch log carries them):
 *   a message is nine letters long, the length the slide writes its messages at,
 *   so a message of one letter or of a pair is exactly three whole codons and the
 *   run ends on a codon; the two shifted readings of a triplet run off the end
 *   of a finite message, and the letters they never reach stay on the strip;
 *   a codon takes 0.5 s on screen (0.36 s when three frames run);
 *   the real experiments of 1961-1966 assigned all sixty-four codons in five
 *   years, of which three turned out to be stop signals and name no bead.
 *
 * Not a scene: no class here extends StoryScene. Colours are theme tokens and
 * mixes of them only.
 */
import {
  W, H, rr, stadium, ellipse, blob, font, pill, popAt, leader, mix, alpha,
  darken, lighten, outBack, mulberry32, drawCard, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { AMINO, AMINO_BY, clsOf, classInfo, beadCol, chainBead } from '../L04-05-02/ChainBuilderKit.js';
import { drawCoin } from '../L05-05-04/MyosinKit.js';
import { drawKabir } from '../shared/CastKit.js';

export { AMINO, AMINO_BY, clsOf, classInfo, beadCol, chainBead, drawKabir, drawCoin };

// -- The code ----------------------------------------------------------------

/**
 * The genetic code as the slide lays it out: the key is the first two bases,
 * the value the four amino acids for the third base in the order U, C, A, G.
 * '*' marks a codon that names no bead.
 */
export const CODE_TABLE = {
  UU: 'FFLL', UC: 'SSSS', UA: 'YY**', UG: 'CC*W',
  CU: 'LLLL', CC: 'PPPP', CA: 'HHQQ', CG: 'RRRR',
  AU: 'IIIM', AC: 'TTTT', AA: 'NNKK', AG: 'SSRR',
  GU: 'VVVV', GC: 'AAAA', GA: 'DDEE', GG: 'GGGG',
};
const THIRD = 'UCAG';

/** The one-letter bead code a codon names, or null when it names none. */
export function beadOfCodon(codon) {
  const row = CODE_TABLE[codon.slice(0, 2)];
  if (!row) return null;
  const i = THIRD.indexOf(codon[2]);
  if (i < 0) return null;
  return row[i] === '*' ? null : row[i];
}

/** True for the three codons that stop the chain instead of naming a bead. */
export function isStopCodon(codon) {
  const row = CODE_TABLE[codon.slice(0, 2)];
  const i = THIRD.indexOf(codon[2]);
  return !!row && i >= 0 && row[i] === '*';
}

export function aaName(code) {
  return AMINO_BY[code]?.name ?? code;
}

/** Every codon of the table, in the standard reading order. */
export function allCodons() {
  const out = [];
  for (const two of Object.keys(CODE_TABLE)) {
    for (const one of THIRD) out.push(two + one);
  }
  return out;
}

/** The first two bases of the table, in reading order: one block of sixteen. */
export const BLOCK_HEADS = Object.keys(CODE_TABLE);

/** The four blocks of sixteen, in the table's own order. */
export const BLOCK_BASES = ['U', 'C', 'A', 'G'];

/** One block of sixteen codons: a first base and its four rows. */
export function blockOf(first) {
  const rows = BLOCK_HEADS.filter((two) => two[0] === first);
  return rows.map((two) => ({
    two,
    cells: [...THIRD].map((one) => {
      const codon = two + one;
      return { codon, bead: beadOfCodon(codon), stop: isStopCodon(codon) };
    }),
  }));
}

// -- The messages ------------------------------------------------------------

/** The six messages of the slide, as the synthesiser's menu. */
export const MESSAGES = [
  { unit: 'U', label: 'UUUUUUUUU', tag: 'one U' },
  { unit: 'A', label: 'AAAAAAAAA', tag: 'one A' },
  { unit: 'C', label: 'CCCCCCCCC', tag: 'one C' },
  { unit: 'G', label: 'GGGGGGGGG', tag: 'one G' },
  { unit: 'UC', label: 'UCUCUCUCU', tag: 'a pair: UC' },
  { unit: 'UUC', label: 'UUCUUCUUC', tag: 'a triplet: UUC' },
];

/** The shortest period of a repeating unit: 1, 2 or 3 letters. */
export function periodOf(unit) {
  for (let p = 1; p <= unit.length; p++) {
    let ok = true;
    for (let i = p; i < unit.length; i++) {
      if (unit[i] !== unit[i % p]) { ok = false; break; }
    }
    if (ok) return p;
  }
  return unit.length;
}

/** Repeat a unit into a whole message. Nine letters, the length the slide's
 *  menu writes at, so a message of one letter or of a pair is three whole
 *  codons. The record board holds three codons in a row, so nothing here may
 *  ask for a fourth. */
export function buildMessage(unit) {
  const n = 9;
  let s = '';
  while (s.length < n) s += unit;
  return s.slice(0, n);
}

/** A natural message: long, and using every codon, as the what-if's world has. */
export function naturalMessage(seed = 5, n = 96) {
  const rnd = mulberry32(seed);
  const bases = 'AUCG';
  let s = '';
  for (let i = 0; i < n; i++) s += bases[Math.floor(rnd() * 4)];
  return s;
}

// -- The run model -----------------------------------------------------------

/** Seconds one codon takes on screen, and where its two halves sit. */
export const CODON_S = 0.5;
export const CODON_S_MULTI = 0.36;
const POP_K = 0.26;                 // the bead pops at the P site over this much of a codon
const FLY_K = 0.40;                 // then flies to the board over this much
const FLY0 = POP_K;
const FLY1 = POP_K + FLY_K;

/** Layout of the whole folder, in the 680 x 520 design space. */
export const LAY = {
  chipsY: 22,
  board: { x: 24, y: 40, w: 420, h: 126 },
  rowY: [70, 106, 142],
  plankY: 172,
  synth: { x: 24, y: 248, w: 156, h: 84 },
  tube: { x: 196, y: 180, w: 460, h: 164 },
  liqTop: 198,
  liqBot: 336,
  stripY: 290,
  rib: { x: 430, y: 290 },
  pSite: { x: 430, y: 212 },
  slotX0: 188,
  slotDx: 112,
  chipX0: 116,
  table: { x: 24, y: 352, w: 632, h: 156 },
  cell: { w: 150, h: 56, x0: 32, y0: 388, dx: 156, dy: 60 },
  benchY: 512,
};

const ROW_DY = 36;

/**
 * Size the record board to the number of readings this beat can produce, so a
 * one-codon beat does not show a mostly empty card. Returns the row count.
 */
export function setBoardRows(n) {
  const k = Math.max(1, Math.min(3, n));
  LAY.rowY = [0, 1, 2].map((i) => (i < k ? LAY.board.y + 32 + i * ROW_DY : LAY.board.y + 32 + (k - 1) * ROW_DY));
  LAY.board.h = 32 + (k - 1) * ROW_DY + 34;
  LAY.plankY = LAY.board.y + LAY.board.h + 6;
  return k;
}

/** Size the codon table card to the cells it holds, and centre it. */
export function setTableCells(n) {
  const k = Math.max(1, Math.min(8, n));
  const cols = Math.max(2, Math.min(4, k));
  const rows = Math.ceil(k / cols);
  LAY.table.w = 16 + cols * LAY.cell.w + (cols - 1) * 6;
  LAY.table.x = Math.round((W - LAY.table.w) / 2);
  LAY.cell.x0 = LAY.table.x + 8;
  LAY.table.h = 52 + rows * LAY.cell.h + (rows - 1) * 4;
  LAY.cell.y0 = LAY.table.y + 52;
  LAY.cell.dy = LAY.cell.h + 4;
  return { cols, rows };
}

const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);

/** Where bead `i` of record row `row` lands on the board. */
export function slotPos(row, i) {
  return { x: LAY.slotX0 + i * LAY.slotDx, y: LAY.rowY[Math.min(row, LAY.rowY.length - 1)] };
}

/** The codon chip that sits just left of that bead. */
export function chipPos(row, i) {
  return { x: LAY.chipX0 + i * LAY.slotDx, y: LAY.rowY[Math.min(row, LAY.rowY.length - 1)] };
}

/** The codon table cell for slot k, counting along and down. */
export function cellPos(k) {
  return {
    x: LAY.cell.x0 + (k % 4) * LAY.cell.dx,
    y: LAY.cell.y0 + Math.floor(k / 4) * LAY.cell.dy,
  };
}

/** The three letters of a codon, in reading order. */
export function codonOf(msg, frame, i) {
  const at = frame + i * 3;
  return at + 3 <= msg.length ? msg.slice(at, at + 3) : null;
}

/**
 * The run. going -> a codon is read -> a bead flies to the board -> the frame
 * ends -> the next frame. rows[] holds every frame of the run, open or not.
 */
export class Reader {
  constructor() {
    this.reset('U');
  }

  reset(unit) {
    this.unit = unit;
    this.msg = buildMessage(unit);
    this.frames = periodOf(unit) === 3 ? 3 : 1;
    this.codonS = this.frames > 1 ? CODON_S_MULTI : CODON_S;
    this.going = false;
    this.done = false;
    this.frame = 0;
    this.i = 0;
    this.k = 0;
    this.rows = [];
    this.openRow();
  }

  openRow() {
    this.rows.push({
      frame: this.frame, codons: [], beads: [], open: true,
      tag: this.frames > 1 ? this.frame + 1 : null,
    });
  }

  get row() {
    return this.rows[this.rows.length - 1];
  }

  /** The codon under the ribosome right now, or null between runs. */
  currentCodon() {
    if (!this.going) return null;
    return codonOf(this.msg, this.frame, this.i);
  }

  /** Letters already read, which is how far the strip has scrolled. */
  get offset() {
    return this.going ? this.frame + this.i * 3 : 0;
  }

  /** The bead at the P site, with where it is and how big, or null. */
  docked() {
    if (!this.going) return null;
    const codon = this.currentCodon();
    if (!codon) return null;
    const bead = beadOfCodon(codon);
    if (!bead) return null;
    const u = this.k / this.codonS;
    const to = slotPos(this.rows.length - 1, this.i);
    if (u < FLY0) {
      const s = 0.6 + 0.4 * outBack(clamp01(u / FLY0));
      return { bead, x: LAY.pSite.x, y: LAY.pSite.y, r: 15 * s, docked: true };
    }
    if (u < FLY1) {
      const v = outBack(clamp01((u - FLY0) / FLY_K));
      return {
        bead,
        x: LAY.pSite.x + (to.x - LAY.pSite.x) * v,
        y: LAY.pSite.y + (to.y - LAY.pSite.y) * v - Math.sin(v * Math.PI) * 14,
        r: 15,
        docked: false,
      };
    }
    return null;
  }

  run() {
    if (this.going || this.done) return false;
    this.going = true;
    this.done = false;
    this.frame = 0;
    this.i = 0;
    this.k = 0;
    this.rows = [];
    this.openRow();
    return true;
  }

  /** Advance; returns 'codon' when a bead lands and 'frame' when a frame ends. */
  step(d) {
    if (!this.going) return null;
    this.k += d;
    const u = this.k / this.codonS;
    const row = this.row;
    const codon = this.currentCodon();
    // the bead lands
    if (row && !row.beads[this.i] && codon && u >= FLY1) {
      const bead = beadOfCodon(codon);
      row.codons[this.i] = codon;
      row.beads[this.i] = bead;
    }
    if (u < 1) return null;
    this.k = 0;
    this.i += 1;
    if (codonOf(this.msg, this.frame, this.i) == null) {
      row.open = false;
      if (this.frame + 1 < this.frames) {
        this.frame += 1;
        this.i = 0;
        this.openRow();
        return 'frame';
      }
      this.going = false;
      this.done = true;
      return 'done';
    }
    return 'codon';
  }

  /** Every distinct bead this run has produced, in the order it appeared. */
  beadsSeen() {
    const out = [];
    for (const row of this.rows) {
      for (const b of row.beads) if (b && !out.includes(b)) out.push(b);
    }
    return out;
  }

  /** Every codon this run has read. */
  codonsRead() {
    const out = [];
    for (const row of this.rows) for (const cd of row.codons) if (cd && !out.includes(cd)) out.push(cd);
    return out;
  }

  busy() {
    return this.going;
  }
}

// -- The apparatus -----------------------------------------------------------

/** The glass vessel, the liquid in it, and the cell-free soup. */
export function drawTube(ctx, c, o = {}) {
  const b = LAY.tube;
  ctx.save();
  // the glass: cushion, wall, lip
  rr(ctx, b.x, b.y + 5, b.w, b.h, 22);
  ctx.fillStyle = darken(c.glass, 0.5);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 22);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.35);
  ctx.fill();
  // the liquid, clipped inside the wall
  ctx.save();
  rr(ctx, b.x + 7, b.y + 7, b.w - 14, b.h - 14, 16);
  ctx.clip();
  const liq = mix(c.bgSurface, c.water, 0.16);
  ctx.fillStyle = liq;
  ctx.fillRect(b.x, LAY.liqTop, b.w, LAY.liqBot - LAY.liqTop);
  ctx.fillStyle = lighten(liq, 0.3);
  ctx.beginPath();
  ctx.moveTo(b.x, LAY.liqTop);
  for (let i = 0; i <= 10; i++) {
    const px = b.x + (b.w * i) / 10;
    ctx.lineTo(px, LAY.liqTop + (i % 2 ? 1.6 : -1.6));
  }
  ctx.lineTo(b.x + b.w, LAY.liqTop + 8);
  ctx.lineTo(b.x, LAY.liqTop + 8);
  ctx.closePath();
  ctx.fill();
  // bubbles
  const t = o.t ?? 0;
  const rnd = mulberry32(9);
  ctx.fillStyle = alpha(c.glass, 0.4);
  for (let i = 0; i < 12; i++) {
    const bx = b.x + 20 + rnd() * (b.w - 40);
    const sp = 8 + rnd() * 10;
    const ph = rnd();
    const by = LAY.liqBot - (((t * sp + ph * 200) % 210));
    if (by < LAY.liqTop + 4) continue;
    ctx.beginPath();
    ctx.arc(bx, by, 2 + rnd() * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // the glass edge and the far rim
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 4;
  rr(ctx, b.x + 2, b.y + 2, b.w - 4, b.h - 4, 20);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(b.x + b.w / 2, b.y + 6, b.w / 2 - 12, 12, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 5;
  ctx.stroke();
  ellipse(ctx, b.x + b.w / 2, b.y + 6, b.w / 2 - 12, 12);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.16);
  ctx.fill();
  // the shine on the near wall
  rr(ctx, b.x + 16, b.y + 34, 10, b.h - 84, 5);
  ctx.fillStyle = alpha(c.glass, 0.22);
  ctx.fill();
  ctx.restore();
}

/** Free beads and ATP coins drifting in the cell-free soup. */
export function drawSoup(ctx, c, o = {}) {
  const t = o.t ?? 0;
  const b = LAY.tube;
  const rnd = mulberry32(21);
  const left = b.x + 16, right = b.x + b.w - 16;
  ctx.save();
  rr(ctx, b.x + 9, b.y + 9, b.w - 18, b.h - 18, 16);
  ctx.clip();
  const mixOfClasses = ['A', 'S', 'K', 'D', 'G', 'L', 'V', 'T', 'C'];
  for (let i = 0; i < mixOfClasses.length; i++) {
    const bx = left + 26 + rnd() * (right - left - 64);
    const by = LAY.liqTop + 24 + rnd() * (LAY.liqBot - LAY.liqTop - 36);
    if (by > LAY.stripY - 24 && by < LAY.stripY + 18) continue;   // the strip's lane stays clear
    if (Math.abs(bx - LAY.rib.x) < 58 && by < LAY.stripY) continue;   // and the machine's
    const ph = rnd() * 6.3;
    const x = bx + Math.sin(t * 0.4 + ph) * 5;
    const y = by + Math.cos(t * 0.5 + ph) * 4;
    chainBead(ctx, c, mixOfClasses[i], x, y, 10, { alpha: 0.85 });
  }
  for (let i = 0; i < 4; i++) {
    const bx = left + 30 + rnd() * (right - left - 70);
    const by = LAY.liqTop + 20 + rnd() * (LAY.liqBot - LAY.liqTop - 40);
    if (by > LAY.stripY - 24 && by < LAY.stripY + 18) continue;
    if (Math.abs(bx - LAY.rib.x) < 60 && by < LAY.stripY) continue;
    const ph = rnd() * 6.3;
    drawCoin(ctx, c, bx + Math.sin(t * 0.3 + ph) * 4, by + Math.cos(t * 0.45 + ph) * 4, 9, 3, { alpha: 0.8 });
  }
  ctx.restore();
}

/** Khorana's synthesiser: four letter keys and a screen showing the message unit. */
export function drawSynth(ctx, c, o = {}) {
  const s = LAY.synth;
  const unit = o.unit ?? 'U';
  const live = o.live !== false;
  ctx.save();
  rr(ctx, s.x, s.y + 5, s.w, s.h, 12);
  ctx.fillStyle = darken(c.raised, 0.4);
  ctx.fill();
  rr(ctx, s.x, s.y, s.w, s.h, 12);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the screen: the unit the keys have built
  rr(ctx, s.x + 10, s.y + 8, s.w - 20, 30, 7);
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 19, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(unit, s.x + s.w / 2, s.y + 24);
  // the four keys
  const boxes = synthKeys();
  for (const k of boxes) {
    const on = unit[unit.length - 1] === k.letter;
    const col = baseCol(c, k.letter);
    // the lift is a stroke under the cap, never a second filled rect: a filled
    // rect under a letter is taken for the letter's plate
    ctx.save();
    ctx.strokeStyle = darken(col, 0.5);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(k.x + 5, k.y + k.h + 2);
    ctx.lineTo(k.x + k.w - 5, k.y + k.h + 2);
    ctx.stroke();
    ctx.restore();
    rr(ctx, k.x, k.y, k.w, k.h, 8);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 17, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(k.letter, k.x + k.w / 2, k.y + k.h / 2 + 1);
    if (on) {
      rr(ctx, k.x - 2, k.y - 2, k.w + 4, k.h + 4, 9);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The four letter keys, in design coordinates, for hit-testing. */
export function synthKeys() {
  const s = LAY.synth;
  const letters = ['A', 'U', 'G', 'C'];
  return letters.map((letter, i) => ({
    letter,
    x: s.x + 6 + i * 36,
    y: s.y + 46,
    w: 32,
    h: 30,
  }));
}

/** A base's colour on the synthesiser keys and the chart. */
export function baseCol(c, letter) {
  if (letter === 'A') return c.s2;
  if (letter === 'U') return c.s7;
  if (letter === 'G') return c.s3;
  return c.s1;
}

/** The ribosome: two lobes round a channel, with a face that follows the read. */
export function drawRibosome(ctx, c, o = {}) {
  const x = LAY.rib.x;
  const t = o.t ?? 0;
  const reading = !!o.reading;
  const col = c.s5;
  ctx.save();
  // the small lobe, under the message
  ctx.beginPath();
  blob(ctx, x, 318, 44, 18, 7, 0.05, 1.1);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, x, 314, 44, 18, 7, 0.05, 1.1);
  ctx.fillStyle = mix(col, c.bgDeep, 0.28);
  ctx.fill();
  // the big lobe, over it
  ctx.beginPath();
  blob(ctx, x, 242, 48, 38, 9, 0.05, 2.4);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, x, 236, 48, 38, 9, 0.05, 2.4);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 17, 219, 15, 8, -0.5);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  // the face, looking down at the codon being read
  const ink = darken(col, 0.7);
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * 15, 240, 7.5, 9, 0);
    ctx.fillStyle = lighten(col, 0.75);
    ctx.fill();
    ellipse(ctx, x + s * 15 + (reading ? 0 : s * 2), 242 + (reading ? 2 : 0), 4.4, 5);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (reading) {
    ellipse(ctx, x, 257, 6, 5);
    ctx.stroke();
  } else {
    ctx.arc(x, 253, 8, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  // the exit tunnel the finished bead leaves by
  if (o.docking) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, LAY.pSite.y + 12, 15, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, col, 0.35);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * The message strip inside the tube. `offset` is how many letters have been read,
 * so the codon under the ribosome always sits in the middle of it.
 */
export function drawMrna(ctx, c, o = {}) {
  const msg = o.msg ?? '';
  const offset = o.offset ?? 0;
  const current = o.current ?? null;
  const b = LAY.tube;
  const y = LAY.stripY;
  const first = LAY.rib.x - 24;
  ctx.save();
  rr(ctx, b.x + 9, b.y + 9, b.w - 18, b.h - 18, 16);
  ctx.clip();
  const from = Math.max(0, offset - 3);
  const to = offset + Math.ceil((b.x + b.w - first) / 24) + 1;
  for (let j = from; j < to; j++) {
    if (j >= msg.length) break;
    const x = first + (j - offset) * 24;
    if (x < b.x - 10) continue;
    const inCodon = current && j >= offset && j < offset + 3;
    const spent = j < offset;
    const tile = spent
      ? mix(c.bgSurface, c.stroke, 0.45)
      : inCodon
        ? c.accent
        : c.labelMuted;
    // the lift is a stroke, not a second rect: a filled rect under the letter
    // would be taken for the letter's plate and flagged as unreadable ink
    ctx.save();
    ctx.strokeStyle = darken(tile, 0.45);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 12);
    ctx.lineTo(x + 6, y + 12);
    ctx.stroke();
    ctx.restore();
    rr(ctx, x - 9, y - 11, 18, 22, 6);
    ctx.fillStyle = tile;
    ctx.fill();
    ctx.fillStyle = spent ? c.label : c.bgDeep;
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(msg[j], x, y + 1);
  }
  ctx.restore();
}

/** The record board: the card, and one row per reading. The plank under it is
 *  drawn with the bench, so the tube stands in front of it. */
export function drawRecord(ctx, c, o = {}) {
  const b = LAY.board;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  if (o.empty) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.empty, b.x + 18, b.y + b.h / 2);
  }
}

/**
 * One row of the record board: a codon chip, the bead it gave, and the bond
 * between beads. `row` carries its own board row number as row.n.
 */
export function drawRecordRow(ctx, c, row, o = {}) {
  const n = row.codons.length;
  // the bonds first, so the beads sit on top
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.95);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < n - 1; i++) {
    if (!row.beads[i] || !row.beads[i + 1]) continue;
    const a = slotPos(row.n, i), b = slotPos(row.n, i + 1);
    ctx.beginPath();
    ctx.moveTo(a.x + 14, a.y);
    ctx.lineTo(b.x - 14, b.y);
    ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < n; i++) {
    const cp = chipPos(row.n, i);
    const sp = slotPos(row.n, i);
    const lit = o.lit === i;
    pill(ctx, c, row.codons[i] ?? '...', cp.x, cp.y, {
      bg: lit ? c.accent : c.labelMuted, size: 15, display: true,
    });
    if (row.beads[i]) {
      const glow = o.pick === row.beads[i] ? { glow: true } : {};
      chainBead(ctx, c, row.beads[i], sp.x, sp.y, lit ? 16 : 15, glow);
      if (row.names) {
        ctx.fillStyle = c.labelMuted;
        ctx.font = font(c, 800, 14);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(aaName(row.beads[i]), sp.x, sp.y + 28);
      }
    } else if (o.hole !== false) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = alpha(c.labelMuted, 0.9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  if (row.tag && row.codons.length) {
    // a numbered badge: which starting point this reading came from. Drawn as
    // a rounded square, so the number has a plate of its own to sit on.
    const y = chipPos(row.n, 0).y;
    ctx.save();
    ctx.strokeStyle = darken(c.accent, 0.5);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(37, y + 17);
    ctx.lineTo(55, y + 17);
    ctx.stroke();
    ctx.restore();
    rr(ctx, 31, y - 15, 30, 30, 15);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 17, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(row.tag), 46, y + 1);
  }
}

/** The codon under the ribosome, named beside it. Drawn after the ribosome, so
 *  the chip is never hidden behind the machine. */
export function drawCodonChip(ctx, c, codon) {
  if (!codon) return;
  const x = LAY.rib.x + 96;
  const y = LAY.stripY - 30;
  const p = pill(ctx, c, codon, x, y, { bg: c.accent, size: 16, display: true });
  leader(ctx, p.x0, y, LAY.rib.x + 52, LAY.stripY - 12, c.accent, 0.55);
}

/** The whole record board: one row per reading, top to bottom. */
export function drawRecordRows(ctx, c, rows, o = {}) {
  rows.forEach((row, i) => drawRecordRow(ctx, c, { ...row, n: i }, o));
}

// -- The codon table ---------------------------------------------------------

/** The learner's table. cells: [{ codon, bead }] in the order they were found. */
export function drawTable(ctx, c, cells, o = {}) {
  const tb = LAY.table;
  drawCard(ctx, c, tb.x, tb.y, tb.w, tb.h);
  if (o.tally) {
    const tall = pill(ctx, c, o.tally, tb.x + tb.w - 12, tb.y + 24, {
      bg: o.tallyCol ?? c.labelMuted, size: 15, align: 'right',
    });
    // the title only when the two chips cannot collide
    if (tall.x0 - tb.x - 12 > 96) {
      pill(ctx, c, o.title ?? 'the table', tb.x + 12, tb.y + 24, { bg: c.accent, size: 15, align: 'left' });
    }
  }
  cells.forEach((cell, k) => {
    const p = cellPos(k);
    const hot = o.hot === cell.codon;
    rr(ctx, p.x, p.y + 3, LAY.cell.w, LAY.cell.h, 10);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, p.x, p.y, LAY.cell.w, LAY.cell.h, 10);
    ctx.fillStyle = hot ? mix(c.bgSurface, c.accent, 0.22) : mix(c.bgSurface, c.label, 0.08);
    ctx.fill();
    ctx.strokeStyle = hot ? c.accent : alpha(c.stroke, 0.85);
    ctx.lineWidth = hot ? 4 : 2;
    ctx.stroke();
    // the codon, in its three base colours
    const bx = p.x + 16;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = baseCol(c, cell.codon[i]);
      ctx.font = font(c, 800, 21, true);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(cell.codon[i], bx + i * 15, p.y + 28);
    }
    if (cell.bead) {
      chainBead(ctx, c, cell.bead, p.x + LAY.cell.w - 40, p.y + 28, 17, {});
      if (o.names) {
        ctx.fillStyle = c.labelMuted;
        ctx.font = font(c, 800, 14);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(aaName(cell.bead), p.x + LAY.cell.w - 14, p.y + 48);
      }
    } else if (o.cross) {
      // a cross says the assignment was tried and came out wrong. Nothing in
      // this lesson's what-if was ever refuted, so no scene here passes it: an
      // unanswered cell is the dashed "?" below, which means "not yet known"
      drawMark(ctx, c, p.x + LAY.cell.w - 40, p.y + 28, false, 13);
    } else {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x + LAY.cell.w - 40, p.y + 28, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 20);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', p.x + LAY.cell.w - 40, p.y + 29);
    }
  });
}

/** Which table cell a tap at (x, y) lands in, or -1. */
export function hitCell(cells, p) {
  for (let k = 0; k < cells.length; k++) {
    const c0 = cellPos(k);
    if (p.x >= c0.x && p.x <= c0.x + LAY.cell.w && p.y >= c0.y && p.y <= c0.y + LAY.cell.h) return k;
  }
  return -1;
}

/** Which record bead a tap at (x, y) lands on, or null. */
export function hitBead(rows, p) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let i = 0; i < row.codons.length; i++) {
      if (!row.beads[i]) continue;
      const s = slotPos(r, i);
      if (Math.hypot(p.x - s.x, p.y - s.y) <= 20) return { row: r, i, bead: row.beads[i] };
    }
  }
  return null;
}

// -- The full table, one block of sixteen at a time ---------------------------

/** The wall chart: sixteen codons of one block, each with the bead it names. */
export function drawChart(ctx, c, first, o = {}) {
  const x0 = o.x ?? 40;
  const y0 = o.y ?? 96;
  const cw = o.cw ?? 142;
  const ch = o.ch ?? 52;
  const rows = blockOf(first);
  const t = o.t ?? 0;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    // the row head: the first two bases
    rr(ctx, x0 - 4, y0 + r * (ch + 6), 34, ch, 8);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.2);
    ctx.fill();
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = baseCol(c, row.two[i]);
      ctx.font = font(c, 800, 17, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.two[i], x0 + 12 + i * 12, y0 + r * (ch + 6) + ch / 2);
    }
    row.cells.forEach((cell, i) => {
      const cx = x0 + 38 + i * (cw + 6);
      const age = o.fill ? Math.max(0, Math.min(1, (o.fill - r * 4 - i) * 3)) : 1;
      if (age <= 0) return;
      const s = 0.9 + 0.1 * outBack(age);
      ctx.save();
      ctx.globalAlpha *= age;
      rr(ctx, cx, y0 + r * (ch + 6), cw, ch, 9);
      ctx.fillStyle = mix(c.bgSurface, c.raised, 0.7);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = baseCol(c, cell.codon[k]);
        ctx.font = font(c, 800, 19 * s, true);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(cell.codon[k], cx + 12 + k * 14, y0 + r * (ch + 6) + ch / 2);
      }
      if (cell.bead) {
        chainBead(ctx, c, cell.bead, cx + cw - 34, y0 + r * (ch + 6) + ch / 2, 16 * s, {});
      } else {
        // a codon that names no bead gets a plain bar where the bead would be:
        // not the "?" the table uses for a cell nobody has answered yet, and not
        // a cross, which would say the cell was wrong
        rr(ctx, cx + cw - 44, y0 + r * (ch + 6) + ch / 2 - 3 * s, 20 * s, 6 * s, 3 * s);
        ctx.fillStyle = c.labelMuted;
        ctx.fill();
      }
      if (o.hi === cell.codon) {
        rr(ctx, cx - 3, y0 + r * (ch + 6) - 3, cw + 6, ch + 6, 11);
        ctx.strokeStyle = c.good;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.restore();
    });
  }
}

/**
 * The frame key, for a message of period three: the same six letters cut three
 * ways, so the three rows of the record board are visibly three cuts of one
 * message and not three messages. Drawn in the free column beside the board.
 */
export function drawFrameKey(ctx, c, msg, o = {}) {
  const x0 = o.x ?? 448;
  const oy = o.y ?? 0;
  const ys = [72 + oy, 116 + oy, 160 + oy];
  pill(ctx, c, 'one message', x0 + 66, 44 + oy, { bg: c.labelMuted, size: 14 });
  for (let f = 0; f < 3; f++) {
    const y = ys[f];
    const six = msg.slice(0, 6);
    for (let j = 0; j < 6; j++) {
      const x = x0 + 8 + j * 16;
      const inFirst = j < 3;
      const live = j >= f && j < f + 3;
      rr(ctx, x - 7, y - 11, 14, 22, 5);
      ctx.fillStyle = live ? c.accent : mix(c.bgSurface, c.stroke, 0.45);
      ctx.fill();
      ctx.fillStyle = live ? c.bgDeep : c.label;
      ctx.font = font(c, 800, 14, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(six[j], x, y);
    }
    // the cut: a short dashed line before the first letter of the reading
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x0 + 10 + f * 19 - 11, y - 13);
    ctx.lineTo(x0 + 10 + f * 19 - 11, y + 13);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, `${f + 1}`, x0 + 122, y, { bg: c.accent, size: 14 });
  }
}

/** A small tick or cross for a verdict. */
export function drawMark(ctx, c, x, y, ok, r = 11) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, r * 0.3);
  ctx.strokeStyle = ok ? c.good : c.bad;
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.5, y + r * 0.05);
    ctx.lineTo(x - r * 0.1, y + r * 0.45);
    ctx.lineTo(x + r * 0.55, y - r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.45, y - r * 0.45);
    ctx.lineTo(x + r * 0.45, y + r * 0.45);
    ctx.moveTo(x + r * 0.45, y - r * 0.45);
    ctx.lineTo(x - r * 0.45, y + r * 0.45);
  }
  ctx.stroke();
  ctx.restore();
}

/** The bench and the wall every scene in this lesson stands on, and the plank
 *  the record board rests on (behind the tube). */
export function drawBench(ctx, c) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 14, 424, LAY.plankY);
  drawShelf(ctx, c, 14, W - 14, LAY.benchY);
}

// -- The table so far --------------------------------------------------------

/**
 * The progress meter: sixty-four ticks, one per codon, filled as the code is
 * read. o: { n, x, y, dx, dy, s } - drawn small enough to sit under a card.
 */
export function drawMeter(ctx, c, filled, o = {}) {
  const n = o.n ?? 64;
  const cols = o.cols ?? 16;
  const dx = o.dx ?? 36;
  const dy = o.dy ?? 36;
  const s = o.s ?? 28;
  const x0 = o.x ?? Math.round((W - (cols - 1) * dx - s) / 2);
  const y0 = o.y ?? 356;
  for (let k = 0; k < n; k++) {
    const x = x0 + (k % cols) * dx;
    const y = y0 + Math.floor(k / cols) * dy;
    const on = k < filled;
    rr(ctx, x, y + 2, s, s, 7);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, s, s, 7);
    ctx.fillStyle = on ? c.accent : mix(c.bgSurface, c.stroke, 0.5);
    ctx.fill();
  }
}

/**
 * One message with its cut marks: the strip as it was fed to the tube, with the
 * places a reading could start marked on it. o: { x, y, cuts, pitch }.
 */
export function drawCutStrip(ctx, c, msg, o = {}) {
  const pitch = o.pitch ?? 20;
  const x0 = o.x ?? Math.round((W - msg.length * pitch) / 2);
  const y = o.y ?? 300;
  for (let j = 0; j < msg.length; j++) {
    const x = x0 + pitch / 2 + j * pitch;
    rr(ctx, x - 8, y - 11, 16, 22, 5);
    ctx.fillStyle = c.labelMuted;
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 14, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(msg[j], x, y);
  }
  const cuts = o.cuts ?? [0, 1, 2];
  for (const f of cuts) {
    const x = x0 + f * pitch;
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x, y - 16);
    ctx.lineTo(x, y + 16);
    ctx.stroke();
    ctx.restore();
  }
}
