/**
 * ChargeTrnaKit - lesson L06-04-01, "The true translators": the clover leaf
 * that is a tRNA, the charging enzyme with its two pockets, the ATP coin, the
 * bead tray and the record of charged leaves.
 *
 * All three scenes in the folder share this file, so it holds the DATA and the
 * DRAWING; each scene keeps its own model (the charge sequence, the explain
 * replay, the what-if dial).
 *
 *   TRNAS      the ten clover leaves of the record board: a codon, the
 *              anticodon that pairs with it, and the bead the charging enzyme
 *              puts on the hook. Every pair is a real one from the standard
 *              code (AAA = lysine, AAG = lysine, CAU = histidine, ...), and
 *              the anticodon is the codon read the other way round, so the three
 *              bonds between them really do pair. AAA and AAG both name lysine
 *              and carry different anticodons: the two leaves that make the
 *              slide's point that one enzyme charges every tRNA reading for
 *              its bead.
 *   CHARGERS   the twenty enzymes of the slide, as the nine this record board
 *              needs: one per BEAD, never one per leaf. That is why leaves 0
 *              and 1 are both lysine and share the first enzyme. A cell's tRNA
 *              anticodons differ far more often than its beads do, so an enzyme
 *              matches the part of the fold every tRNA for its bead shares (in a real cell that
 *              often includes some anticodon letters).
 *   RACK       the order the five enzymes stand in on the tray, so the fit is a
 *              trial and not a guess from the position.
 *   beadTray   the five beads on offer, built around the bead the docked
 *              enzyme wants, at a seeded place in the row.
 *   drawLeaf   the clover leaf: four lobes, a face, three anticodon tiles at
 *              the bottom loop and the hook at the other end.
 *   drawAdaptor the same molecule small and flat, for pocket 1 and for the
 *              ribosome, where the full clover would not fit.
 *   drawEnzyme the charging enzyme: a protein, pocket 1 as the clamp that takes
 *              the tRNA's shape, pocket 2 as the socket that takes one bead.
 *   drawRibo   the ribosome of tomorrow, in the violet the Codebreaker lesson
 *              used, dashed while it is still tomorrow.
 *   drawRow    one cell of the record board.
 *
 * Numbers (the scene's own; the batch log carries them):
 *   ten clover leaves but nine beads, so nine enzymes: lysine alone is read by
 *   two leaves, AAA and AAG, and one enzyme takes both;
 *   a leaf is 76 letters (the strand from IV.7) and shows three of them, the
 *   anticodon, at the bottom loop;
 *   the three anticodon letters are the only ones the small leaf draws at full
 *   size; the rest of the fold is a silhouette with a chip that says 76.
 *
 * Not a scene: nothing here extends StoryScene. Theme tokens and mixes only.
 */
import {
  W, H, rr, ellipse, blob, font, pill, mix, alpha, darken, lighten, mulberry32,
  drawCard,
} from '../shared/StoryKit.js';
import { clover, drawStrand, REAL, BASE_KEY } from '../L04-07-03/HairpinKit.js';
import {
  beadOfCodon, chainBead, beadCol, drawCoin, drawKabir, drawMark, AMINO_BY, aaName,
} from '../L06-03-02/CodebreakerKit.js';

export {
  beadOfCodon, chainBead, beadCol, drawCoin, drawKabir, drawMark, aaName,
  clover, drawStrand, REAL, BASE_KEY,
};

// -- The code ----------------------------------------------------------------

/** A pairs with U, G with C: the only pairing in this lesson. */
const COMP = { A: 'U', U: 'A', G: 'C', C: 'G' };

/**
 * The anticodon of a codon: the complement, read the other way round, because
 * the two strands run in opposite directions. AAA pairs with UUU, AAG with CUU.
 */
export function anticodonOf(codon) {
  return [...codon].reverse().map((b) => COMP[b]).join('');
}

/** Bead -> the one enzyme for it, filled in as CHARGERS is built. */
const CHARGERS_BY_BEAD = {};

/** The ten leaves. `bead` is checked against the code table, not trusted. */
export const TRNAS = [
  { codon: 'AAA', bead: 'K' },
  { codon: 'AAG', bead: 'K' },   // lysine again, a different anticodon: same enzyme
  { codon: 'CAU', bead: 'H' },
  { codon: 'GCU', bead: 'A' },
  { codon: 'GAU', bead: 'D' },
  { codon: 'AUA', bead: 'I' },
  { codon: 'UCA', bead: 'S' },
  { codon: 'CUG', bead: 'L' },
  { codon: 'AUG', bead: 'M' },
  { codon: 'GAA', bead: 'E' },
].map((t, i) => ({
  ...t,
  i,
  anticodon: anticodonOf(t.codon),
  name: AMINO_BY[t.bead]?.name ?? t.bead,
}));

/**
 * The twenty enzymes of the slide, as the nine this record board needs: ONE PER
 * BEAD, built in the order the beads first appear. Two leaves reading for the
 * same bead share an enzyme, which is the point the slide's takeaway makes and
 * the reason `fits` below tests the bead rather than the leaf.
 */
export const CHARGERS = TRNAS.reduce((out, t) => {
  if (!CHARGERS_BY_BEAD[t.bead]) {
    const c = { i: out.length, tag: `E${out.length + 1}`, bead: t.bead };
    out.push(c);
    CHARGERS_BY_BEAD[t.bead] = c;
  }
  return out;
}, []);

/** The order the five tray enzymes stand in: not the order of their beads. */
export const RACK = [2, 0, 4, 1, 3];

/** The enzyme that takes leaf i: the one for that leaf's bead. */
export const enzymeFor = (trna) => CHARGERS_BY_BEAD[trnaAt(trna).bead] || CHARGERS[0];

/**
 * Five beads for the tray, the wanted one at a seeded place in the row and four
 * others that are not it. Seeded off the enzyme, so the same enzyme always
 * brings the same row: only the learner's choice changes the trial.
 */
export function beadTray(bead) {
  const rnd = mulberry32(97 + (bead ? bead.charCodeAt(0) : 0));
  const all = Object.keys(AMINO_BY).filter((k) => k !== bead);
  const out = [];
  for (let i = 0; i < 4; i++) {
    let k = all[Math.floor(rnd() * all.length)];
    while (out.includes(k)) k = all[Math.floor(rnd() * all.length)];
    out.push(k);
  }
  out.splice(Math.floor(rnd() * 5), 0, bead);
  return out;
}

/** A leaf by index, clamped: every index in this lesson is one of the ten. */
export function trnaAt(i) {
  return TRNAS[Math.max(0, Math.min(TRNAS.length - 1, i | 0))];
}

// -- The 76-letter fold, with any anticodon spliced in -------------------------

/**
 * The strand of IV.7 with a different anticodon in it. The seven letters of the
 * anticodon loop do not pair with anything, so the fold is unchanged: only the
 * three the scene is talking about move. ANTICODON_IDX are their positions.
 */
export const ANTICODON_IDX = [35, 36, 37];

export function cloverSeq(anticodon) {
  const s = REAL.seq.split('');
  [...anticodon].forEach((b, k) => { s[ANTICODON_IDX[k]] = b; });
  return s.join('');
}

/**
 * The real clover leaf, drawn flat as the Lens card says, with every letter but
 * the anticodon dimmed. Returns the two points the scene labels: the anticodon
 * loop and the free end that carries the hook.
 */
export function drawBigClover(ctx, c, o = {}) {
  const ac = o.anticodon || TRNAS[0].anticodon;
  const lay = clover(1, o.dy ?? 0);
  const dim = new Set();
  for (let i = 0; i < REAL.seq.length; i++) if (!ANTICODON_IDX.includes(i)) dim.add(i);
  drawStrand(ctx, c, lay, { seq: cloverSeq(ac), r: o.r ?? 8, dimSet: dim, bonds: true });
  const loop = lay.pts[36];
  const tip = lay.pts[75];
  // the free 3' end carries on to the hook
  ctx.save();
  ctx.strokeStyle = mix(c.s7, c.bgDeep, 0.42);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(tip.x + 26, tip.y);
  ctx.stroke();
  ctx.restore();
  return {
    lay,
    loop: { x: loop.bx, y: loop.by },
    hook: { x: tip.x + 26, y: tip.y },
  };
}

// -- Layout, in the 680 x 520 design space -----------------------------------

export const LAY = {
  chipsY: 24,
  work: { x: 20, y: 46, w: 450, h: 254 },
  rec: { x: 482, y: 46, w: 178, h: 424 },
  tray: { x: 20, y: 312, w: 450, h: 152 },
  trayY: 402,                                  // the row of items on the tray
  shelfY: 470,
  leaf: { x: 134, y: 198 },                     // the pedestal, on the bench
  hook: { x: 174, y: 130, r: 12 },
  loop: { x: 134, y: 250 },
  enz: { x: 320, y: 180 },
  p2: { x: 320, y: 134, r: 25 },                // pocket 2, the bead socket
  coin: { x: 446, y: 92, r: 19 },
  recRowY: 94,
  recRowDy: 37,
};

/** Slot i of n items on the tray, centred in the tray card. */
export function traySlot(i, n, pitch) {
  return { x: LAY.tray.x + LAY.tray.w / 2 + (i - (n - 1) / 2) * pitch, y: LAY.trayY };
}

export function inBox(p, x, y, w, h) {
  return p.x >= x - w / 2 && p.x <= x + w / 2 && p.y >= y - h / 2 && p.y <= y + h / 2;
}

// -- Small parts -------------------------------------------------------------

/**
 * One base: a rounded tile with the letter on it, a cushion under it and a
 * glint. The same four tile colours as the folds of IV.7, so A, U, G and C are
 * told apart the way the learner has been told to tell them apart.
 */
export function baseTile(ctx, c, letter, x, y, r, o = {}) {
  const col = o.col || c[BASE_KEY[letter]] || c.s1;
  ctx.save();
  if (o.dim) ctx.globalAlpha *= 0.4;
  ellipse(ctx, x, y + 3.5, r * 1.02, r * 1.02);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  rr(ctx, x - r, y - r, r * 2, r * 2, r * 0.45);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.4, r * 0.32, r * 0.16, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, Math.max(14, Math.round(r * 1.25)));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, x, y);
  ctx.restore();
}

/** A row of three base tiles: a codon on the tape, or an anticodon on a leaf. */
export function codonRow(ctx, c, codon, x, y, pitch, r, o = {}) {
  const s = codon.length;
  for (let i = 0; i < s; i++) {
    baseTile(ctx, c, codon[i], x + (i - (s - 1) / 2) * pitch, y, r, o);
  }
}

/**
 * A face: two eyes with a sparkle and a mouth that follows the state. Shared by
 * the clover leaf and the charging enzyme, so both read as characters.
 * mood: 'calm' | 'happy' | 'squint' | 'sad' | 'worry'
 */
export function face(ctx, c, x, y, s, mood, col) {
  const ink = darken(col, 0.72);
  const eye = (sx) => {
    if (mood === 'squint' || mood === 'worry') {
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + sx * 13 * s - 5 * s, y + (mood === 'worry' ? -2 : 1) * s);
      ctx.lineTo(x + sx * 13 * s + 5 * s, y + (mood === 'worry' ? 2.5 : -1) * s);
      ctx.stroke();
      ctx.restore();
      return;
    }
    ellipse(ctx, x + sx * 13 * s, y, 6.5 * s, 7.5 * s);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ellipse(ctx, x + sx * 13 * s - 2 * s, y - 2.4 * s, 2.2 * s, 2.2 * s);
    ctx.fillStyle = lighten(col, 0.85);
    ctx.fill();
  };
  eye(-1);
  eye(1);
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + 7 * s, 8 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (mood === 'sad') ctx.arc(x, y + 18 * s, 8 * s, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, y + 9 * s, 7 * s, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** The hook at the free end of a leaf: a ring the bead lands on. */
export function drawHook(ctx, c, x, y, r, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ellipse(ctx, x, y + 3, r * 1.05, r * 1.05);
  ctx.fillStyle = darken(o.col || c.s7, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = o.col || c.s7;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, o.col || c.s7, 0.2);
  ctx.fill();
  ctx.restore();
}

// -- The clover leaf ---------------------------------------------------------

/** The four lobes of the fold at s = 1: top (acceptor), D, T, anticodon. */
const LOBES = [[0, -48, 36], [-40, -4, 31], [40, -4, 31], [0, 44, 31]];

const union = (ctx, x, y, s, dy) => {
  ctx.beginPath();
  for (const [dx, dy0, r] of LOBES) {
    const cx = x + dx * s, cy = y + dy0 * s + dy;
    ctx.moveTo(cx + r * s, cy);
    ctx.ellipse(cx, cy, r * s, r * s, 0, 0, Math.PI * 2);
  }
};

/** The anticodon loop, where the three letters sit. */
export function loopAt(x, y, s = 1) {
  return { x, y: y + 52 * s };
}

/** The hook, at the far end from the loop. */
export function hookAt(x, y, s = 1) {
  return { x: x + 40 * s, y: y - 68 * s, r: Math.max(11, 12 * s) };
}

/**
 * The clover leaf: the fold drawn flat, its three exposed anticodon letters,
 * its hook, and a face. o:
 *   x, y, s, t, anticodon, bead (on the hook), mood, shake (px), alpha, dim
 * The tile size never falls below r = 11, so the three letters stay readable
 * however small the leaf is drawn.
 */
export function drawLeaf(ctx, c, o = {}) {
  const s = o.s ?? 1;
  const t = o.t ?? 0;
  const col = o.col || c.s7;
  const x = o.x + (o.shake ? Math.sin(t * 26) * o.shake : 0);
  const y = o.y;
  const lp = loopAt(x, y, s);
  const hk = hookAt(o.x, y, s);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  union(ctx, x, y, s, 4.5 * s);                       // cushion
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  union(ctx, x, y, s, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();                                     // one glint on the top lobe
  ctx.ellipse(x - 13 * s, y - 62 * s, 11 * s, 5.5 * s, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // the fold itself: four paired stems running out of the middle
  ctx.strokeStyle = mix(col, c.bgDeep, 0.26);
  ctx.lineWidth = Math.max(2, 2 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
    for (const off of [-5, 5]) {
      const px = x - dy * off * s, py = y + dx * off * s;
      ctx.moveTo(px + dx * 12 * s, py + dy * 12 * s);
      ctx.lineTo(px + dx * 27 * s, py + dy * 27 * s);
    }
  }
  ctx.stroke();
  face(ctx, c, x, y - 48 * s, s * 0.85, o.mood || 'calm', col);
  if (o.hook !== false) drawHook(ctx, c, hk.x, hk.y, hk.r, { col });
  if (o.anticodon) {
    const r = Math.max(11, 10.5 * s);
    const pitch = Math.max(26, 26 * s);
    codonRow(ctx, c, o.anticodon, lp.x, lp.y, pitch, r, { dim: o.dim });
  }
  if (o.bead) chainBead(ctx, c, o.bead, hk.x, hk.y, Math.max(11, 12 * s), { dim: o.dim });
  ctx.restore();
  return { loop: lp, hook: hk };
}

/** A tiny leaf for a record row: the silhouette and the hook, no letters. */
export function drawLeafMark(ctx, c, x, y, s, col) {
  const cc = col || c.s7;
  ctx.save();
  union(ctx, x, y, s, 3 * s);
  ctx.fillStyle = darken(cc, 0.4);
  ctx.fill();
  union(ctx, x, y, s, 0);
  ctx.fillStyle = cc;
  ctx.fill();
  const hk = hookAt(x, y, s);
  ctx.beginPath();
  ctx.arc(hk.x, hk.y, Math.max(4, 5 * s), 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.restore();
}

/**
 * The same molecule small and flat, for pocket 1 and for the ribosome: a
 * folded strand with its three letters at one end and the hook at the other.
 * (x, y) is the anticodon end, where the three tiles sit. o:
 *   x, y, s, anticodon, bead, t, alpha
 */
export function drawAdaptor(ctx, c, o = {}) {
  const s = o.s ?? 1;
  const col = o.col || c.s7;
  const x = o.x, y = o.y;
  const h = 52 * s;
  const hk = { x: x + 13 * s, y: y - h - 7 * s, r: Math.max(9, 10 * s) };
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = darken(col, 0.42);
  ctx.lineWidth = 17 * s;
  ctx.beginPath();
  ctx.moveTo(x, y - 4 * s);
  ctx.lineTo(x, y - h);
  ctx.lineTo(hk.x, hk.y);
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 10 * s;
  ctx.stroke();
  ellipse(ctx, x - 2.6 * s, y - h * 0.52, 2 * s, 7 * s, 0);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  if (o.anticodon) {
    codonRow(ctx, c, o.anticodon, x, y, Math.max(26, 26 * s), Math.max(11, 10.5 * s));
  }
  drawHook(ctx, c, hk.x, hk.y, hk.r, { col });
  if (o.bead) chainBead(ctx, c, o.bead, hk.x, hk.y, Math.max(10, 11 * s));
  ctx.restore();
  return { hook: hk };
}

/** Where the hook of a small adaptor sits, for the beads that fly to it. */
export function adaptorHook(x, y, s = 1) {
  return { x: x + 13 * s, y: y - 59 * s, r: Math.max(9, 10 * s) };
}

// -- The charging enzyme -----------------------------------------------------

/**
 * The charging enzyme, a protein with two pockets. o:
 *   x, y, s, t, pocket (bead code or null), open (pocket 2 is open),
 *   grip ({x, y}: where pocket 1 holds the tRNA), mood, flash (0..1: a wrong
 *   bead hitting the socket), name (drawn as a chip by the caller, not here)
 */
export function drawEnzyme(ctx, c, o = {}) {
  const s = o.s ?? 1;
  const x = o.x, y = o.y;
  const col = o.col || c.meat;
  const t = o.t ?? 0;
  const flash = o.flash ?? 0;
  const p2 = { x: x, y: y - 46 * s, r: 25 * s };
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // pocket 1: its mouth, always; the clamp arm reaches out of it to the tRNA
  const lift = o.lift ?? 1;
  rr(ctx, x - 78 * s, y + 34 * s, 30 * s, 18 * s, 8 * s);
  ctx.fillStyle = mix(c.bgDeep, col, 0.3);
  ctx.fill();
  if (o.grip && lift > 0.02) {
    const gx = o.grip.x, gy = o.grip.y;
    const ang = Math.atan2(gy - y, gx - x);          // enzyme -> the tRNA's end
    const ex = x + Math.cos(ang) * 80 * s, ey = y + Math.sin(ang) * 62 * s;
    const cd = 64 * s;                                // the claw sits clear of the tiles
    const cx = gx - Math.cos(ang) * cd, cy = gy - Math.sin(ang) * cd;
    const a2 = ang + Math.PI;                         // the claw opens toward the tRNA
    ctx.lineCap = 'round';
    ctx.strokeStyle = darken(col, 0.42);
    ctx.lineWidth = 21 * s;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 15 * s;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 33 * s, a2 - 0.62, a2 + 0.62);
    ctx.lineWidth = 21 * s;
    ctx.stroke();
    ctx.lineWidth = 15 * s;
    ctx.stroke();
  }
  const sq = 1 + 0.06 * Math.sin(t * 18) * flash;      // it flinches on a wrong bead
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * sq, s * (2 - sq));
  ctx.translate(-x, -y);
  blob(ctx, x, y + 5, 92, 86, 9, 0.04, 1.3);           // cushion
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  blob(ctx, x, y, 92, 86, 9, 0.04, 1.3);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 34, y - 44, 26, 13, -0.5);          // glint
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  ctx.restore();
  // pocket 2: a socket, or a closed bulge until pocket 1 is filled
  const socket = o.open;
  ellipse(ctx, p2.x, p2.y + 4, p2.r, p2.r);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p2.x, p2.y, p2.r, 0, Math.PI * 2);
  ctx.fillStyle = socket ? mix(c.bgDeep, col, 0.3) : mix(col, c.bgDeep, 0.12);
  ctx.fill();
  if (socket) {
    ctx.beginPath();
    ctx.arc(p2.x, p2.y, p2.r, 0, Math.PI * 2);
    ctx.strokeStyle = lighten(col, 0.35);
    ctx.lineWidth = 3;
    ctx.stroke();
    if (flash > 0) {
      ctx.beginPath();
      ctx.arc(p2.x, p2.y, p2.r + 7 * (1 - flash), 0, Math.PI * 2);
      ctx.strokeStyle = mix(c.bgDeep, c.bad, 0.5);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(p2.x - p2.r * 0.3, p2.y - p2.r * 0.35, p2.r * 0.32, p2.r * 0.18, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fill();
  }
  if (o.pocket) chainBead(ctx, c, o.pocket, p2.x, p2.y, Math.max(11, 13 * s));
  face(ctx, c, x, y + 30 * s, s * 1.15, o.mood || 'calm', col);
  ctx.restore();
  return { p2 };
}

/** Where pocket 2 is, for the bead that flies into it. */
export function pocket2At(x, y, s = 1) {
  return { x, y: y - 46 * s, r: 25 * s };
}

// -- The ribosome of tomorrow ------------------------------------------------

/**
 * The ribosome, in the violet the Codebreaker lesson used. o:
 *   x, y, s, t, ghost (drawn dashed, because it is tomorrow), mood
 */
export function drawRibo(ctx, c, o = {}) {
  const s = o.s ?? 1;
  const x = o.x, y = o.y;
  const col = o.col || c.s5;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.ghost) {
    ctx.globalAlpha *= 0.55;
    ctx.setLineDash([5, 5]);
  }
  // the small lobe, under the channel
  blob(ctx, x, y + 52 * s, 54 * s, 22 * s, 8, 0.05, 2.1);
  if (o.ghost) {
    ctx.fillStyle = mix(c.bgDeep, col, 0.4);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  else {
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
    blob(ctx, x, y + 48 * s, 54 * s, 22 * s, 8, 0.05, 2.1);
    ctx.fillStyle = mix(col, c.bgDeep, 0.28);
    ctx.fill();
  }
  // the channel the message and the tRNA meet in
  rr(ctx, x - 62 * s, y - 20 * s, 124 * s, 44 * s, 10 * s);
  ctx.fillStyle = o.ghost ? mix(c.bgDeep, col, 0.22) : mix(c.bgDeep, c.glass, 0.2);
  ctx.fill();
  if (!o.ghost) {
    ctx.beginPath();
    ctx.moveTo(x - 40 * s, y - 20 * s);
    ctx.lineTo(x - 20 * s, y - 20 * s);
    ctx.strokeStyle = lighten(col, 0.3);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // the big lobe, over it
  blob(ctx, x, y - 54 * s, 62 * s, 42 * s, 9, 0.05, 2.4);
  if (o.ghost) {
    ctx.fillStyle = mix(c.bgDeep, col, 0.4);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  else {
    ctx.fillStyle = darken(col, 0.42);
    ctx.fill();
    blob(ctx, x, y - 58 * s, 62 * s, 42 * s, 9, 0.05, 2.4);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - 25 * s, y - 82 * s, 20 * s, 10 * s, -0.5);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
    face(ctx, c, x, y - 60 * s, s * 1.1, o.mood || 'calm', col);
  }
  ctx.restore();
}

/** The three bonds between an anticodon and the codon it pairs with. */
export function drawPairing(ctx, c, x, yTop, yBot, pitch, o = {}) {
  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = o.col || c.glass;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) {
    ctx.moveTo(x + i * pitch, yTop);
    ctx.lineTo(x + i * pitch, yBot);
  }
  ctx.stroke();
  ctx.restore();
}

// -- The record board --------------------------------------------------------

/**
 * One cell of the record board: the leaf that was charged, the codon it reads,
 * the bead it now carries, and a tick. o: { filled, bead, right }
 */
export function drawRow(ctx, c, x, y, w, h, o = {}) {
  const done = !!o.filled;
  rr(ctx, x, y + 3, w, h, 8);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = done ? mix(c.bgSurface, c.s7, 0.14) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  const cy = y + h / 2;
  drawLeafMark(ctx, c, x + 17, cy, 0.2, done ? c.s7 : c.stroke);
  ctx.fillStyle = done ? c.label : c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.codon || '---', x + 60, cy);
  if (done) chainBead(ctx, c, o.bead, x + 106, cy, 10);
  else {
    ctx.beginPath();
    ctx.arc(x + 106, cy, 9, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.5);
    ctx.fill();
  }
  if (done) drawMark(ctx, c, x + w - 19, cy, o.right !== false, 8);
  return cy;
}

/** A card with a title chip on it, for the two cards of the observe bench. */
export function cardWithTitle(ctx, c, box, title, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  if (!title) return;
  pill(ctx, c, title, box.x + 14, box.y + 20, {
    bg: o.bg || c.s5, size: 14, align: 'left',
  });
}

/**
 * True when the pocket-1 fit is the right one: the enzyme for that leaf's BEAD.
 * Two leaves reading for the same bead both fit the same enzyme, which is the
 * slide's point; pocket 1 is not keyed to the anticodon.
 */
export function fits(trnaIdx, enzIdx) {
  return CHARGERS[enzIdx]?.bead === trnaAt(trnaIdx).bead;
}

/** True when pocket 2 takes the bead: the enzyme's own bead. */
export function takes(enzIdx, bead) {
  return CHARGERS[enzIdx]?.bead === bead;
}
