/**
 * RibosomeKit - the machine of L06-04-02 "Run the ribosome": the ribosome cut
 * open, its three tRNA slots, the mRNA tape running through the small subunit,
 * the tRNA characters that dock against a codon, and the two run models the
 * three scenes of this folder share. Not a scene: no class here extends
 * StoryScene.
 *
 * The props are the ones the learner has already met, so the world stays one
 * world: the letters and the tick are the ones L06-02-02 draws, the bead is the
 * chain bead of L04-05-02, the codon to bead table is the one L06-03-02 cracked,
 * and Kabir is CastKit's.
 *
 * What the kit holds:
 *   LAY          where every part sits in the 680 x 520 design space
 *   compBase / anticodonOf / codonAt / trnaFor    the reading rules
 *   drawMachine  the two subunits, cut open, with n wells (n = 1, 2 or 3)
 *   drawTape     the mRNA tape and the codons under the three slots
 *   drawTrna     a tRNA character: base, anticodon, hook, bead, face
 *   drawChain    the chain leaving the hook, and the released protein
 *   drawReleaseFactor / drawPool / drawSupplyTank / drawReadout
 *   Ribosome     the guided cycle: place, check, join, shift, stop, release
 *   MassRun      a hundred codons with one tRNA turned low
 *   SlotWorld    Kabir's one-, two- and three-slot machines
 *
 * Numbers (the scene's own; the batch log carries them):
 *   the guided message is AUG GCU UUC UAA: methionine, alanine, phenylalanine,
 *   then the stop signal, so the chain is three beads long and the walk is short
 *   enough to follow;
 *   a cell's own ribosome puts on twenty beads a second (slide s03), so the
 *   hundred-codon run is watched at ten a second, twice as slow as life;
 *   a hundred codons take 10 s with every tRNA in stock, and 20 s with one kind
 *   low, because the machine waits half a second for each of the nineteen it
 *   needs: ten a second becomes five;
 *   Kabir's machines read one message, WORLD_MSG, and the first five codons of it
 *   name five beads with no stop in them.
 */
import {
  W, H, rr, stadium, ellipse, blob, pill, popAt, leader, font, mix, alpha,
  darken, lighten, outBack, mulberry32, drawCard, drawWall, drawShelf, sparkle,
} from '../shared/StoryKit.js';
import { drawRnaToken, mark, drawProtein } from '../L06-02-02/TranscribeKit.js';
import { chainBead, beadCol } from '../L04-05-02/ChainBuilderKit.js';
import { beadOfCodon, isStopCodon } from '../L06-03-02/CodebreakerKit.js';
import { drawKabir } from '../shared/CastKit.js';

export {
  drawRnaToken, mark, drawProtein, chainBead, beadCol, beadOfCodon, isStopCodon, drawKabir,
  drawCard, drawWall, drawShelf, pill, popAt, leader, font, mix, alpha, darken, lighten,
  rr, stadium, ellipse, blob, sparkle, mulberry32, W, H,
};

// -- The reading rules --------------------------------------------------------

/** A and U pair with each other; C and G pair with each other. */
export function compBase(b) {
  return b === 'A' ? 'U' : b === 'U' ? 'A' : b === 'C' ? 'G' : b === 'G' ? 'C' : '';
}

/**
 * The anticodon that pairs with a codon, drawn letter for letter under it. The
 * anticodon runs the other way (3-prime at the left), which is why the kit
 * labels its ends; pairing three letters against three is all the check is.
 */
export function anticodonOf(codon) {
  return String(codon).split('').map(compBase).join('');
}
/** Codon i of a message. */
export function codonAt(msg, i) {
  return String(msg).slice(i * 3, i * 3 + 3);
}
/** A charged tRNA for a codon: its anticodon, and the bead its charging enzyme hooked on. */
export function trnaFor(codon) {
  return { codon, anti: anticodonOf(codon), bead: beadOfCodon(codon), stop: isStopCodon(codon) };
}
/** True when the anticodon on a tRNA pairs with the codon in the slot. */
export function pairs(trna, codon) {
  return !!trna && !!codon && trna.anti === anticodonOf(codon);
}

// -- Layout, in the 680 x 520 design space ------------------------------------

export const LAY = {
  slotX: [220, 340, 460],      // exit, chain, new - the three wells, left to right
  cap: { x: 340, y: 168, rx: 235, ry: 86 },   // the large subunit, cut open
  wellY: 208,
  wellR: 50,
  hookY: 200,
  beadY: 184,
  bodyY: 236,
  bodyHw: 42,                  // half width of a tRNA's base
  bodyHh: 24,
  antiY: 276,
  dashY: 302,
  tapeY: 328,
  letterPitch: 40,
  small: { x: 340, y: 386, rx: 235, ry: 32 },  // the small subunit
  band: { x: 20, y: 430, w: 640, h: 84 },
  poolX: [110, 214, 318],      // the three charged tRNAs waiting in the cell
  poolY: 472,
  exitX: -70,                  // where a spent tRNA flies out to
  chainMax: 5,                 // beads drawn before the chain becomes a rope
  chainY: 184,                 // where the chain leaves the hook
};

/** The x of well k (0 = the left-most of the n the machine has). */
export function slotXOf(n, k) {
  return LAY.slotX[LAY.slotX.length - n + k];
}

/** Where bead i of the chain lies, leaving the hook of the middle tRNA. */
export function chainPos(i, x0 = LAY.slotX[1], y0 = LAY.chainY) {
  const pts = [[0, 0], [0, -22], [-2, -44], [-8, -66], [-20, -82], [-34, -90], [-50, -92], [-70, -92]];
  const p = pts[Math.max(0, Math.min(pts.length - 1, i))];
  return { x: x0 + p[0], y: y0 + p[1] };
}

// -- The numbers the runs are made of -----------------------------------------

/** The guided message: AUG GCU UUC UAA - Met, Ala, Phe, stop. */
export const GUIDED_MSG = 'AUGGCUUUCUAA';
/** The guided codons, in order, with the stop last. */
export const GUIDED_CODONS = ['AUG', 'GCU', 'UUC', 'UAA'];
/** A cell's own ribosome: twenty beads a second (slide s03). */
export const SIM_RATE = 20;
/** What the learner watches: ten a second, half of a cell's own. */
export const WATCH_RATE = 10;
/** Seconds a codon takes on screen with every tRNA in stock. */
export const CODON_S = 1 / WATCH_RATE;
/** Seconds the machine waits for one tRNA when its supply is low. */
export const WAIT_S = 0.5;
/** The hundred-codon run of beat 4. */
export const RUN_N = 100;
/** The five codons the long run cycles through, so every supply is used 20 times. */
export const RUN_CYCLE = ['GCU', 'UUC', 'AAG', 'CCA', 'GUA'];
/** The tRNA whose supply is turned low: the first of the five, alanine. */
export const RARE = RUN_CYCLE[0];

/** The hundred-codon message: AUG, then the five cycled, then a stop signal. */
export function runMessage() {
  const codons = ['AUG'];
  for (let i = 1; i < RUN_N; i++) codons.push(RUN_CYCLE[i % RUN_CYCLE.length]);
  codons.push('UAA');
  return codons.join('');
}

// -- Drawing: the machine -----------------------------------------------------

/**
 * The ribosome, cut open: the large subunit above, the small one below, with
 * `n` wells cut into the underside of the large one and a groove in the small
 * one for the tape. o: {
 *   n      wells, 1 to 3, counted from the right
 *   split  0..1, the two subunits letting go
 *   read   the slot being checked (-1 for none)
 *   hidden draw the missing wells as dashed outlines
 * }
 */
export function drawMachine(ctx, c, o = {}) {
  const n = Math.max(1, Math.min(3, o.n ?? 3));
  const split = o.split ?? 0;
  const cap = LAY.cap;
  const cy = -22 * split + (o.capLift ?? 0);
  const t = o.t ?? 0;

  // -- the large subunit: a lobed lump of RNA, cut open
  blob(ctx, cap.x, cap.y + cy + 6, cap.rx, cap.ry, 11, 0.05, 1.1);
  ctx.fillStyle = darken(c.s5, 0.5);
  ctx.fill();
  blob(ctx, cap.x, cap.y + cy, cap.rx, cap.ry, 11, 0.05, 1.1);
  ctx.fillStyle = mix(c.s5, c.bgSurface, 0.16);
  ctx.fill();
  ctx.save();
  blob(ctx, cap.x, cap.y + cy, cap.rx, cap.ry, 11, 0.05, 1.1);
  ctx.clip();
  // the cut face: the inside of the machine, darker than its skin
  blob(ctx, cap.x, cap.y + cy + 6, cap.rx - 16, cap.ry - 12, 9, 0.03, 2.4);
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.2);
  ctx.fill();
  // the folded RNA inside, a row of hairpin squiggles
  ctx.save();
  ctx.strokeStyle = mix(c.s5, c.label, o.rna ? 0.7 : 0.28);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const sx = cap.x - 196 + i * 56;
    const sy = cap.y + cy - 22 + (i % 2) * 46;
    ctx.beginPath();
    ctx.moveTo(sx - 13, sy - 8);
    ctx.quadraticCurveTo(sx, sy - 18, sx + 13, sy - 8);
    ctx.quadraticCurveTo(sx + 20, sy + 4, sx + 8, sy + 10);
    ctx.stroke();
  }
  ctx.restore();
  // a highlight along the top of the skin
  ctx.beginPath();
  ctx.moveTo(cap.x - 150, cap.y + cy - cap.ry + 12);
  ctx.quadraticCurveTo(cap.x, cap.y + cy - cap.ry - 6, cap.x + 150, cap.y + cy - cap.ry + 12);
  ctx.strokeStyle = lighten(c.s5, 0.35);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // the wells cut into the underside: the machine has the right-hand n of the three
  for (let k = 0; k < 3; k++) {
    const wx = LAY.slotX[k];
    const on = k >= 3 - n;
    if (!on) {
      if (!o.hidden) continue;
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = alpha(c.s5, 0.8);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wx, LAY.wellY + cy, LAY.wellR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    const hot = o.read === k;
    ctx.beginPath();
    ctx.arc(wx, LAY.wellY + cy + 5, LAY.wellR, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgDeep, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(wx, LAY.wellY + cy, LAY.wellR, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.s5, hot ? 0.2 : 0.1);
    ctx.fill();
    ctx.strokeStyle = hot ? c.accent : mix(c.s5, c.bgDeep, 0.15);
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // the proteins tucked round the outside of the large subunit
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.2 + i * 0.15);
    const px = cap.x + Math.cos(a) * (cap.rx - 16);
    const py = cap.y + cy - Math.sin(a) * (cap.ry - 10);
    ctx.beginPath();
    ctx.arc(px, py + 3, 10, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s5, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = o.rna ? mix(c.s1, c.bgSurface, 0.62) : mix(c.s1, c.bgSurface, 0.28);
    ctx.fill();
    ellipse(ctx, px - 2.5, py - 2.5, 3.4, 2, -0.5);
    ctx.fillStyle = lighten(c.s1, 0.4);
    ctx.fill();
  }

  // -- the small subunit, with a channel for the tape
  const sm = LAY.small;
  const sy = sm.y + 12 * split;
  blob(ctx, sm.x, sy + 5, sm.rx, sm.ry, 9, 0.06, 3.1);
  ctx.fillStyle = darken(c.s7, 0.5);
  ctx.fill();
  blob(ctx, sm.x, sy, sm.rx, sm.ry, 9, 0.06, 3.1);
  ctx.fillStyle = mix(c.s7, c.bgSurface, 0.18);
  ctx.fill();
  ctx.save();
  blob(ctx, sm.x, sy, sm.rx, sm.ry, 9, 0.06, 3.1);
  ctx.clip();
  // the channel the tape runs in
  rr(ctx, sm.x - sm.rx + 20, LAY.tapeY - 10, (sm.rx - 20) * 2, 44, 14);
  ctx.fillStyle = mix(c.bgDeep, c.s7, 0.16);
  ctx.fill();
  // two proteins tucked round the outside, one at each end
  ctx.restore();
  for (const px of [sm.x - 150, sm.x + 150]) {
    ctx.beginPath();
    ctx.arc(px, sy + 20, 16, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s5, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, sy + 16, 13, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.s5, c.bgSurface, 0.28);
    ctx.fill();
    ellipse(ctx, px - 4, sy + 12, 4.5, 2.6, -0.5);
    ctx.fillStyle = lighten(c.s5, 0.4);
    ctx.fill();
  }
  void t;
}

/**
 * The mRNA tape with its letters, sliding under the wells. `read` is the codon
 * in the NEW (right-hand) well, so the chain well under it is the one before,
 * and the well the spent tRNA leaves by is the one before that. The tape is
 * drawn one codon along from that, so that a tRNA in a well and the codon
 * printed under it are always the same three letters.
 * o: {
 *   msg, read (codon in the new slot), slip (0..1 while the machine shifts),
 *   n (wells), readSlot (which well is being checked, -1 for none),
 *   stop (draw the stop signal's plate)
 * }
 */
export function drawTape(ctx, c, o = {}) {
  const msg = o.msg ?? '';
  const n = o.n ?? 3;
  const read = o.read ?? 0;
  const slip = o.slip ?? 0;
  const inU = o.slideIn ?? 1;
  const cx = LAY.slotX[1];
  const lp = LAY.letterPitch;
  const xOf = (i) => cx + (i - read * 3 + 2 - slip * 3) * lp + (1 - inU) * (W + 60);

  // the tape itself, a band that runs off both sides
  ctx.save();
  rr(ctx, -20, LAY.tapeY - 14, W + 40, 44, 12);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s3, 0.5 * inU), 0.5);
  ctx.fill();
  rr(ctx, -20, LAY.tapeY - 18, W + 40, 44, 12);
  ctx.fillStyle = mix(c.bgSurface, c.s3, 0.5 * inU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, LAY.tapeY - 13);
  ctx.lineTo(W, LAY.tapeY - 13);
  ctx.strokeStyle = alpha(mix(c.bgSurface, c.s3, 0.95), 0.8 * inU);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // the plate under each codon the machine is looking at, in the wells it has
  for (let k = Math.max(0, 3 - n); k < 3; k++) {
    const ci = read - 2 + k;
    if (ci < 0 || 3 * ci + 2 >= msg.length) continue;
    const mid = xOf(3 * ci + 1);
    if (mid < 60 || mid > 620) continue;
    const hot = o.readSlot === k;
    rr(ctx, mid - 58, LAY.tapeY - 18, 116, 44, 9);
    ctx.fillStyle = hot ? mix(c.bgSurface, c.accent, 0.45) : mix(c.bgDeep, c.s3, 0.42);
    ctx.fill();
  }
  const from = Math.max(0, read * 3 - 9);
  const to = Math.min(msg.length, read * 3 + 16);
  for (let i = from; i < to; i++) {
    const x = xOf(i);
    if (x < 12 || x > W - 12) continue;
    const spent = i < (read - 2) * 3;
    drawRnaToken(ctx, c, msg[i], x, LAY.tapeY, 15, {
      alpha: spent ? 0.5 : 1,
      ring: o.ringAt === i ? (o.ringCol ?? c.warning) : null,
    });
  }
  // the arrows that say which way the machine walks
  ctx.save();
  ctx.globalAlpha = 0.8;
  for (const ax of [LAY.slotX[0] - 74, LAY.slotX[1] - 74, LAY.slotX[2] - 74]) {
    arrowLeft(ctx, mix(c.s7, c.label, 0.4), ax, LAY.tapeY + 46);
  }
  ctx.restore();
}

/** A small filled arrow pointing left: the machine's direction of travel. */
function arrowLeft(ctx, col, x, y) {
  ctx.beginPath();
  ctx.moveTo(x + 11, y - 8); ctx.lineTo(x - 1, y); ctx.lineTo(x + 11, y + 8);
  ctx.lineTo(x + 7, y); ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
}

/** The two or three little dashes that say "these three letters pair". */
export function drawPairing(ctx, c, x, o = {}) {
  const col = o.ok == null ? c.accent : o.ok ? c.good : c.bad;
  const w = o.ok == null ? 2.5 : 4;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 5, LAY.dashY - 8);
    ctx.lineTo(x + s * 5, LAY.dashY + 8);
    ctx.stroke();
  }
  ctx.restore();
}

// -- Drawing: a tRNA ---------------------------------------------------------

/**
 * One tRNA, standing on its codon: a broad base carrying the anticodon, a face,
 * a stem and a hook. o: {
 *   anti    the three letters of the anticodon (omit for an empty base)
 *   letters print those letters on the base; false while the tRNA is in motion
 *   bead    the one-letter code on the hook (omit when it is spent)
 *   x, y    the anticodon's centre
 *   s       scale (1 = full size in a slot)
 *   mood    'idle' | 'check' | 'happy' | 'spent' | 'cross'
 *   alpha, flash (a bond that has just been made)
 * }
 */
export function drawTrna(ctx, c, o = {}) {
  const x = o.x ?? 0;
  const y = o.y ?? 0;               // the anticodon's centre
  const s = o.s ?? 1;
  const col = c.s2;
  const bodyY = y - (LAY.antiY - LAY.bodyY) * s;
  const hw = LAY.bodyHw * s, hh = LAY.bodyHh * s;
  const t = o.t ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (s !== 1) { ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); }

  // the base: a broad wedge, narrow at the top
  const wedge = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x - hw * 0.42, bodyY - hh + dy);
    ctx.quadraticCurveTo(x, bodyY - hh - 7 * s + dy, x + hw * 0.42, bodyY - hh + dy);
    ctx.lineTo(x + hw, bodyY + hh + dy);
    ctx.quadraticCurveTo(x, bodyY + hh + 12 * s + dy, x - hw, bodyY + hh + dy);
    ctx.closePath();
  };
  wedge(4);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  wedge(0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - hw * 0.55, bodyY - hh * 0.35, hw * 0.3, 7 * s, -0.45);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();

  // the face
  const mood = o.mood ?? 'idle';
  const ey = bodyY - 2 * s;
  const spent = mood === 'spent';
  for (const sg of [-1, 1]) {
    const ex = x + sg * 15 * s;
    if (spent) {
      ctx.save();
      ctx.strokeStyle = darken(col, 0.72);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 5, ey - 5); ctx.lineTo(ex + 5, ey + 5);
      ctx.moveTo(ex + 5, ey - 5); ctx.lineTo(ex - 5, ey + 5);
      ctx.stroke();
      ctx.restore();
    } else if (mood === 'check') {
      ctx.save();
      ctx.strokeStyle = darken(col, 0.72);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 6, ey - 2); ctx.lineTo(ex + 6, ey + 2);
      ctx.stroke();
      ctx.restore();
    } else {
      ellipse(ctx, ex, ey, 7 * s, 8 * s);
      ctx.fillStyle = lighten(col, 0.92);
      ctx.fill();
      ellipse(ctx, ex + 2 * s, ey + 1.5 * s, 3.6 * s, 4.4 * s);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
  }
  ctx.save();
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'check' || spent) ellipse(ctx, x, ey + 14 * s, 4.5 * s, 4 * s);
  else if (mood === 'cross') ctx.arc(x, ey + 18 * s, 7 * s, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, ey + 11 * s, 8 * s, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();
  ctx.restore();
  if (mood === 'happy') {
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * 30 * s, ey + 8 * s, 8 * s, 4.5 * s);
      ctx.fillStyle = alpha(lighten(col, 0.3), 0.55);
      ctx.fill();
    }
  }

  // the stem and the hook, which follow the tRNA wherever it is drawn
  const topY = bodyY - hh - 4;
  const hookY = y - (LAY.antiY - LAY.hookY) * s;
  ctx.save();
  ctx.strokeStyle = darken(col, 0.22);
  ctx.lineWidth = 7 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, topY);
  ctx.lineTo(x, hookY + 6);
  ctx.stroke();
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.moveTo(x - 15 * s, hookY - 7);
  ctx.lineTo(x - 15 * s, hookY + 2);
  ctx.lineTo(x + 15 * s, hookY + 2);
  ctx.lineTo(x + 15 * s, hookY - 7);
  ctx.stroke();
  ctx.restore();

  // the anticodon: three letters on the base, so the learner can read which
  // tRNA this is and not have to learn the colour key off the tape. A tRNA in
  // motion is drawn plain - a letter in flight is read against the wrong box -
  // and the same tRNA carries its letters in the pool and once it is docked.
  if (o.anti) {
    for (let j = 0; j < 3; j++) {
      // on the tape's own pitch, so each anticodon letter sits directly above
      // the codon letter it pairs with, and the dashes fall between the two
      const lx = x + (j - 1) * LAY.letterPitch * s;
      drawRnaToken(ctx, c, o.anti[j], lx, y, 11 * s, { bare: o.letters === false });
    }
  }
  ctx.restore();

  // the bead on the hook, drawn untransformed so its letter stays legible
  if (o.bead) {
    chainBead(ctx, c, o.bead, x, y - (LAY.antiY - LAY.beadY) * s, 13 * s, {
      alpha: o.beadAlpha, glow: o.flash > 0 && o.flash < 0.45,
    });
  }
}

/** Where a tRNA's bead sits, in the same numbers drawTrna uses. */
export function beadPos(o = {}) {
  const s = o.s ?? 1;
  return { x: o.x ?? 0, y: (o.y ?? 0) - (LAY.antiY - LAY.beadY) * s, r: 13 * s };
}

// -- Drawing: the chain -------------------------------------------------------

/**
 * The chain of beads, leaving the hook of the middle tRNA and running up out of
 * the machine. o: { codes, x, y, u (0..1 flying to the hook), t, alpha, made }
 */
export function drawChain(ctx, c, o = {}) {
  const codes = (o.codes ?? []).slice().reverse();   // newest first: the one on the hook
  const x0 = o.x ?? LAY.slotX[1];
  const y0 = o.y ?? LAY.chainY;
  if (!codes.length) return;
  const n = Math.min(codes.length, LAY.chainMax);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const p = o.straight ? { x: x0, y: y0 - i * 25 } : chainPos(i, x0, y0);
    pts.push({ x: p.x, y: p.y, code: codes[i] });
  }
  const tailOf = () => (o.straight ? { x: x0, y: y0 - n * 25 } : chainPos(n, x0, y0));
  // the rope of the rest of the chain
  if (codes.length > n) {
    const tail = tailOf();
    ctx.save();
    ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.9);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    if (o.straight) ctx.lineTo(tail.x, tail.y - 30);
    else ctx.quadraticCurveTo(tail.x - 26, tail.y - 6, tail.x - 52, tail.y - 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = darken(c.stroke, 0.1);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  if (codes.length > n) {
    const tail = tailOf();
    ctx.lineTo(tail.x, tail.y);
  }
  ctx.stroke();
  ctx.restore();
  for (const p of pts) chainBead(ctx, c, p.code, p.x, p.y, 12, { alpha: o.alpha });
  if (o.tag) {
    // the chain always climbs to the left of the hook, so its top bead keeps the
    // space to its right clear: the count goes there, never on top of a letter
    const last = pts[pts.length - 1];
    pill(ctx, c, o.tag, last.x + 48, last.y - 2, { bg: c.good, size: 14, align: 'left' });
  }
}

/**
 * Everything inside the machine that moves with the model: the tRNA in each
 * well, the pairing under a docked one, the chain on the hook it is carried on,
 * the bead crossing between hooks, the tRNA drifting in, and the protein that
 * takes the new slot at a stop signal. Both scenes draw their machine through
 * this, so the two never drift apart.
 * o: { t, codes (the chain to draw, for the hundred-codon run), s }
 */
export function drawMachineState(ctx, c, rib, o = {}) {
  const t = o.t ?? 0;
  const n = Math.max(1, Math.min(3, o.n ?? 3));
  const mid = rib.phase === 'join' || rib.phase === 'shift';
  for (let k = 0; k < n; k++) {
    const tri = rib.slots[k];
    if (k === 0 && rib.out) {
      const p = rib.slotPos(n, 0);
      drawTrna(ctx, c, {
        x: p.x, y: p.y, anti: rib.out.anti, s: 1, t, mood: 'spent',
        alpha: Math.max(0, 1 - rib.leave * 1.1), letters: false,
      });
      continue;
    }
    if (!tri) continue;
    const p = rib.slotPos(n, k);
    const drop = k === 1 ? (1 - (o.seat ?? 1)) * -210 : 0;   // it settles into its slot
    const mood = k === 2 && rib.phase === 'check' ? 'check'
      : k === 0 ? 'spent' : (k === 2 && rib.bond >= 0) ? 'happy' : 'idle';
    // The chain carries the beads. The middle tRNA's own bead is the newest
    // bead of that chain and is drawn on its hook by drawChain below, so
    // drawing it here as well would stack two letters on one hook. The new
    // tRNA's bead is hidden while the hand-over runs, and the third tRNA
    // carries no bead at all while it is still dropping in from above the frame.
    const bead = k <= 1 || drop !== 0 ? null : (mid || o.holdBeads ? null : tri.bead);
    drawTrna(ctx, c, {
      x: p.x, y: p.y + drop, anti: tri.anti, bead, s: 1, t, mood,
      flash: k === 2 ? rib.bond : -1,
      // letters only once it is at rest: dropping in, sliding and leaving are
      // all motion, and a letter on the move is read against the wrong box
      letters: drop === 0 && rib.slip === 0,
    });
    if (k > 0) {
      for (let j = 0; j < 3; j++) {
        drawPairing(ctx, c, p.x + (j - 1) * LAY.letterPitch, {
          ok: k === 2 && rib.phase === 'check' ? (rib.checked == null ? null : rib.checked) : null,
        });
      }
    }
  }
  const codes = o.codes ?? rib.chain;
  const carrierX = mid ? LAY.slotX[2] - 120 * rib.slip : LAY.slotX[1];
  drawChain(ctx, c, {
    codes, x: carrierX, y: LAY.chainY,
    tag: codes.length > 1 ? `${codes.length} beads` : null,
  });
  if (rib.phase === 'join' && rib.slots[2]) {
    chainBead(ctx, c, rib.slots[2].bead, LAY.slotX[1] + rib.beadSlide, LAY.chainY, 12, {
      glow: rib.bond >= 0 && rib.bond < 0.45,
    });
  }
  const f = rib.flyPos();
  if (f) drawFlyer(ctx, c, f.tri, f.x, f.y, { t, s: 1 });
  if (rib.stopIn > 0) {
    drawReleaseFactor(ctx, c, LAY.slotX[2] + 150 * (1 - rib.stopIn), LAY.bodyY, t, { alpha: rib.stopIn });
  }
}

/** The chain as it leaves the machine: a real protein, a tidy squiggle. */
export function drawReleased(ctx, c, o = {}) {
  const codes = o.codes ?? [];
  const u = o.u ?? 1;
  const x = o.x ?? 340, y = o.y ?? 300;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const k = 0.5 + 0.5 * u;
  drawProtein(ctx, c, x, y, (o.r ?? 30) * k, o.t ?? 0, { col: c.good, pop: u });
  ctx.restore();
  void codes;
}

// -- Drawing: the pieces around the machine -----------------------------------

/** The protein that slips into the new slot at a stop signal. */
export function drawReleaseFactor(ctx, c, x, y, t, o = {}) {
  const col = c.s4;
  const s = o.s ?? 1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (s !== 1) { ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); }
  blob(ctx, x, y + 4, 24, 20, 6, 0.07, t * 1.6);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  blob(ctx, x, y, 24, 20, 6, 0.07, t * 1.6);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 9, y - 8, 7, 4, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, x + sg * 8, y - 2, 5.4, 6);
    ctx.fillStyle = lighten(col, 0.9);
    ctx.fill();
    ellipse(ctx, x + sg * 8 + 1.6, y - 1, 3, 3.6);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y + 7, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
  // two little arms
  ctx.save();
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sg * 20, y - 2);
    ctx.quadraticCurveTo(x + sg * 30, y - 12, x + sg * 24, y - 20);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

/**
 * One charged tRNA waiting in the cell, drawn small enough for the pool row:
 * the bead it carries on top, a stub of a body with a face, and its three
 * anticodon letters below. o: { gone (it has been used) }
 */
export function drawPoolTrna(ctx, c, x, cy, tri, o = {}) {
  const col = c.s2;
  const gone = !!o.gone;
  ctx.save();
  if (gone) ctx.globalAlpha *= 0.32;
  rr(ctx, x - 48, cy - 34, 96, 68, 10);
  ctx.fillStyle = gone ? mix(c.bgSurface, c.stroke, 0.35) : mix(c.bgSurface, c.s2, 0.13);
  ctx.fill();
  chainBead(ctx, c, tri.bead, x, cy - 20, 12, {});
  // the stem and the little body
  ctx.save();
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, cy - 9);
  ctx.lineTo(x, cy - 4);
  ctx.stroke();
  rr(ctx, x - 24, cy - 7, 48, 20, 7);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 20, cy - 18, 12, 5, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, x + sg * 8, cy + 1, 4.2, 5);
    ctx.fillStyle = lighten(col, 0.92);
    ctx.fill();
    ellipse(ctx, x + sg * 8 + 1.2, cy + 2, 2.4, 3);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (gone) ctx.arc(x, cy + 8, 5, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, cy + 5, 5, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.restore();
  // the anticodon, three letters under the base, spaced so the plates of one
  // letter do not run into the next
  for (let j = 0; j < 3; j++) drawRnaToken(ctx, c, tri.anti[j], x + (j - 1) * 30, cy + 24, 9, {});
  ctx.restore();
}

/**
 * A chip of a FIXED width. The legibility check measures a label against the
 * smallest box drawn anywhere in the run, boxes left over from an earlier frame
 * included, so a label that changes from beat to beat must not also change the
 * size of the chip it sits in. Give every call site the width of its longest
 * label: w = 16 + characters * size * 0.62, rounded up.
 * o: { bg, ink, size, display, pop (a popAt() result) }
 */
export function chipBox(ctx, c, text, cx, y, w, o = {}) {
  const size = o.size ?? 15;
  const bg = o.bg ?? c.accent;
  const ink = o.ink ?? c.bgDeep;
  const x0 = cx - w / 2;
  const h = size + 13;
  const y0 = y - h / 2;
  const s = o.pop?.scale ?? 1;
  ctx.save();
  ctx.font = font(c, 800, size, o.display);
  ctx.globalAlpha *= o.pop?.alpha ?? 1;
  if (s !== 1) {
    ctx.translate(x0 + w / 2, y);
    ctx.scale(s, s);
    ctx.translate(-(x0 + w / 2), -y);
  }
  stadium(ctx, x0, y0 + 3, w, h);
  ctx.fillStyle = darken(bg, 0.35);
  ctx.fill();
  rr(ctx, x0, y0, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + w / 2, y + 1);
  ctx.restore();
  return { x0, y0, w, h };
}

/** The three charged tRNAs waiting in the cell, at the bottom of the bench. */
export function drawPool(ctx, c, o = {}) {
  const b = LAY.band;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  const tris = o.tris ?? [];
  tris.forEach((tri, i) => {
    drawPoolTrna(ctx, c, o.xs?.[i] ?? LAY.poolX[i], o.cy ?? (b.y + b.h / 2), tri, { gone: o.used?.[i] });
  });
}

/** The supply of one kind of tRNA: a tank of little tRNAs, most or few of them. */
export function drawSupplyTank(ctx, c, x, y, o = {}) {
  const col = o.low ? c.warning : c.good;
  const w = 108, h = 34;
  ctx.save();
  rr(ctx, x - w / 2, y - h / 2, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 9);
  ctx.fillStyle = mix(c.bgSurface, col, o.low ? 0.3 : 0.16);
  ctx.fill();
  const fill = o.filled ?? 6;
  const full = o.of ?? 6;
  ctx.save();
  rr(ctx, x - w / 2 + 4, y - h / 2 + 4, w - 8, h - 8, 7);
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, col, 0.55);
  const n = Math.round((w - 10) * Math.max(0, Math.min(1, fill / full)));
  rr(ctx, x - w / 2 + 5, y - h / 2 + 4, n, h - 8, 6);
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < full; i++) {
    const tx = x - w / 2 + 14 + i * 16;
    ctx.beginPath();
    ctx.moveTo(tx, y + 8);
    ctx.lineTo(tx, y - 8);
    ctx.strokeStyle = mix(c.bgSurface, c.label, 0.55);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/** A big number in a card: the label above, the reading below. */
export function drawReadout(ctx, c, x, y, w, h, label, value, o = {}) {
  const chipCol = o.chip ?? c.bgSurface;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, label, x + w / 2, y + 18, {
    bg: chipCol, ink: chipCol === c.bgSurface ? c.label : c.bgDeep, size: 14,
  });
  ctx.save();
  ctx.fillStyle = o.col ?? c.label;
  ctx.font = font(c, 800, Math.round(30 * (o.pop ?? 1)), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x + w / 2, y + h - 24);
  ctx.restore();
}

/**
 * A charged tRNA on its way in, drifting down into the new slot. Its anticodon
 * and its bead are both drawn plain: a moving letter passes over the docked
 * ones, and any box or letter it carried would be read against the wrong thing.
 * The tRNA carries its letters in the pool, and again once it is docked.
 */
export function drawFlyer(ctx, c, tri, x, y, o = {}) {
  const s = o.s ?? 1;
  drawTrna(ctx, c, { x, y, anti: tri.anti, s, t: o.t ?? 0, mood: o.mood ?? 'happy', letters: false });
  const by = y - (LAY.antiY - LAY.beadY) * s;
  const r = 14 * s;
  const col = beadCol(c, tri.bead);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); ctx.arc(x, by + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.32); ctx.fill();
  ctx.beginPath(); ctx.arc(x, by, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.34, by - r * 0.44, r * 0.3, r * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.5); ctx.fill();
  // no letter on a bead that is moving: it passes over the docked beads, and a
  // letter in flight is read against the wrong box. The three anticodon letters
  // on the tRNA below it say which bead it is, and the docked bead carries its letter.
  ctx.restore();
}

/** What the machine has made so far, as one short string. */
export function chainText(codes) {
  return codes.join('-');
}

// -- The model: the guided cycle ----------------------------------------------

/** How long each step of the cycle takes on screen, in seconds. */
const T_FLY = 0.5, T_CHECK = 0.95, T_JOIN = 0.9, T_SHIFT = 1.15, T_BOUNCE = 0.6, T_RELEASE = 2.4;
const ease = (u) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};

/**
 * The machine, one codon at a time. The slots are the wells of the large
 * subunit, left to right: the first is where a spent tRNA leaves, the second
 * holds the chain, the third takes the next charged tRNA.
 *
 * The cycle the learner watches: a tRNA is placed in the third slot, the small
 * subunit checks its three letters against the three of the codon, the bead on
 * the middle hook is handed across, and then everything shifts one codon left.
 * Fields: msg, read (codon in the third slot), slip (0..1 while shifting),
 * slots, chain, phase, pt, fly, out (the tRNA on its way out), leave,
 * beadSlide (the bead crossing to the new hook), checked, stopIn, released,
 * split, done.
 */
export class Ribosome {
  constructor(msg = GUIDED_MSG) { this.reset(msg); }

  reset(msg = GUIDED_MSG) {
    this.msg = msg;
    this.read = 1;                                  // AUG in the middle, GCU in the third
    this.slip = 0;
    this.slots = [null, trnaFor(codonAt(msg, 0)), null];
    this.chain = this.slots[1] ? [this.slots[1].bead] : [];
    this.phase = 'idle';
    this.pt = 0;
    this.fly = null;                                // the tRNA on its way into the third slot
    this.autoShift = false;                         // a machine running by itself carries on
    this.out = null;                                // the spent tRNA on its way out
    this.leave = 0;
    this.beadSlide = 0;
    this.bond = -1;                                 // seconds since the bond was made
    this.checked = null;                            // true, false, or null while checking
    this.stopIn = 0;                                // the release factor sliding in
    this.released = 0;                              // the chain leaving through the tunnel
    this.split = 0;                                 // the two subunits letting go
    this.done = false;
    return this;
  }

  get aCodon() { return codonAt(this.msg, this.read); }
  get pCodon() { return this.read >= 1 ? codonAt(this.msg, this.read - 1) : ''; }
  get eCodon() { return this.read >= 2 ? codonAt(this.msg, this.read - 2) : ''; }
  get busy() { return this.phase !== 'idle'; }
  /** At a stop signal with nothing in the third slot: no tRNA fits. */
  get stopped() { return this.phase === 'idle' && isStopCodon(this.aCodon); }
  get armed() { return this.phase === 'idle' && !!this.slots[2] && !this.done; }

  /** The chain as the learner has made it, oldest first. */
  get beads() { return this.chain.slice(); }

  /** The learner puts a tRNA in the third slot. from is where it flies from. */
  place(tri, from, autoShift = false) {
    if (this.phase !== 'idle' || this.stopped || this.done) return false;
    this.fly = { tri, x0: from?.x ?? 700, y0: from?.y ?? 300, u: 0 };
    this.autoShift = autoShift;
    this.phase = 'fly';
    this.pt = 0;
    return true;
  }

  /** Everything moves one codon along. */
  shiftNow() {
    if (!this.armed) return false;
    this.phase = 'shift';
    this.pt = 0;
    this.out = this.slots[0];
    return true;
  }

  /** One press of the machine: put the next tRNA in if the slot is empty, else shift. */
  advance(from) {
    if (this.phase !== 'idle' || this.stopped || this.done) return false;
    if (!this.slots[2]) return this.place(trnaFor(this.aCodon), from, true);
    return this.shiftNow();
  }

  /** The stop signal: the release factor slips in and the chain is let go. */
  release() {
    if (!this.stopped || this.done) return false;
    this.phase = 'release';
    this.pt = 0;
    return true;
  }

  /** Advance by d seconds; returns the name of the step that just ended, or ''. */
  step(d) {
    if (this.phase === 'idle') return '';
    this.pt += d;
    if (this.bond >= 0) { this.bond += d; if (this.bond > 1.2) this.bond = -1; }
    switch (this.phase) {
      case 'fly': {
        this.fly.u = Math.min(1, this.pt / T_FLY);
        if (this.fly.u >= 1) {
          this.slots[2] = this.fly.tri;
          this.fly = null;
          this.phase = 'check';
          this.pt = 0;
          this.checked = null;
          return 'placed';
        }
        return '';
      }
      case 'check': {
        if (this.pt > T_CHECK * 0.45) this.checked = pairs(this.slots[2], this.aCodon);
        if (this.pt >= T_CHECK) {
          if (this.checked) { this.phase = 'join'; this.pt = 0; return 'checked-ok'; }
          this.phase = 'bounce';
          this.pt = 0;
          return 'checked-no';
        }
        return '';
      }
      case 'join': {
        this.beadSlide = ease(Math.min(1, this.pt / T_JOIN)) * 120;
        if (this.pt >= T_JOIN) {
          this.chain.push(this.slots[2].bead);
          this.beadSlide = 0;
          this.bond = 0;
          // a machine running by itself carries straight on into the shift
          this.phase = this.autoShift ? 'shift' : 'idle';
          this.pt = 0;
          return 'joined';
        }
        return '';
      }
      case 'bounce': {
        if (this.pt >= T_BOUNCE) {
          this.slots[2] = null;
          this.checked = null;
          this.phase = 'idle';
          return 'rejected';
        }
        return '';
      }
      case 'shift': {
        this.slip = Math.min(1, this.pt / T_SHIFT);
        this.leave = this.slip;
        if (this.pt >= T_SHIFT) {
          this.slots = [this.slots[1], this.slots[2], null];
          this.read += 1;
          this.slip = 0;
          this.leave = 0;
          this.out = null;
          this.phase = 'idle';
          return 'shifted';
        }
        return '';
      }
      case 'release': {
        const u = this.pt / T_RELEASE;
        this.stopIn = Math.max(0, Math.min(1, u / 0.22));
        this.released = Math.max(0, Math.min(1, (u - 0.14) / 0.46));
        this.split = Math.max(0, Math.min(1, (u - 0.3) / 0.7));
        if (this.pt >= T_RELEASE) {
          this.phase = 'idle';
          this.done = true;
          this.slots = [null, null, null];
          return 'released';
        }
        return '';
      }
      default:
        return '';
    }
  }

  /** Where the tRNA that is flying in is right now. */
  flyPos() {
    if (!this.fly) return null;
    const u = ease(this.fly.u);
    return {
      x: this.fly.x0 + (LAY.slotX[2] - this.fly.x0) * u,
      y: this.fly.y0 + (LAY.antiY - this.fly.y0) * u,
      tri: this.fly.tri,
    };
  }

  /** Where a slot's tRNA is right now, the shift included. */
  slotPos(n, k) {
    const base = slotXOf(n, k);
    if (k === 0 && this.out) return { x: base - 210 * this.leave, y: LAY.antiY - 20 * this.leave, gone: true };
    return { x: base - 120 * this.slip, y: LAY.antiY, gone: false };
  }
}

// -- The model: the hundred-codon run -----------------------------------------

/**
 * A hundred codons read in one go. With every tRNA in stock it runs at the
 * watched rate, ten a second. With one kind low the machine waits half a second
 * for each of the twenty it needs, so the same hundred beads take twice as long.
 * Fields: codons, made, frac, stall, waits, low, running, done, t, rate.
 */
export class MassRun {
  constructor() { this.reset(); }

  reset() {
    this.codons = runMessage().match(/.{3}/g);
    this.seq = this.codons.map((cd) => beadOfCodon(cd));
    this.rare = this.codons.slice(0, RUN_N).filter((cd) => cd === RARE).length;
    this.made = 0;
    this.frac = 0;
    this.stall = 0;
    this.waits = 0;
    this.waitedFor = -1;          // the codon it has already waited for
    this.t = 0;
    this.rate = 0;
    this.low = false;
    this.running = false;
    this.done = false;
    this.waiting = -1;
    return this;
  }

  get busy() { return this.running && !this.done; }
  /** The beads made so far, oldest first; the last few are the ones drawn. */
  get beads() { return this.seq.slice(0, this.made); }
  /** What the run costs in seconds, once it has finished. */
  get seconds() { return this.done ? this.t : 0; }

  start(low) {
    this.reset();
    this.low = !!low;
    this.running = true;
  }

  /** Advance by d seconds; true on the frame the run finishes. */
  step(d) {
    if (!this.running || this.done) return false;
    this.t += d;
    if (this.waiting >= 0) { this.waiting += d; if (this.waiting > WAIT_S * 0.9) this.waiting = -1; }
    if (this.stall > 0) {
      this.stall = Math.max(0, this.stall - d);
      return false;
    }
    this.rate = WATCH_RATE;
    this.frac += d * WATCH_RATE;
    while (this.frac >= 1) {
      const codon = this.codons[this.made];
      if (isStopCodon(codon)) {
        this.done = true;
        this.running = false;
        return true;
      }
      if (this.low && codon === RARE && this.waitedFor !== this.made) {
        // the tRNA it needs is low: wait for one, then carry on with this codon
        this.waitedFor = this.made;
        this.waits += 1;
        this.stall = WAIT_S;
        this.waiting = 0;
        this.rate = 0;
        return false;
      }
      this.frac -= 1;
      this.made += 1;
      this.rate = this.made / this.t;
    }
    return false;
  }
}

// -- The model: Kabir's one-, two- and three-slot machines ---------------------

/** The one message Kabir's little machines read, one bead each, and no stop in
 *  it: AUG GCU UUC AAG CCA GUA GCU. */
export const WORLD_MSG = 'AUGGCUUUCAAGCCAGUAGCU';
/** How many codons a world reads before it lets go of whatever it is holding. */
export const WORLD_CYCLES = 5;

const W_FLY = 0.45, W_DOCK = 0.35, W_JOIN = 0.6, W_DROP = 0.6, W_OUT = 0.5, W_SHIFT = 0.7;

/**
 * Kabir's machines. One slot: a tRNA arrives, pairs, and its bead is let go
 * alone, because there is nowhere to hand a chain from. Two: the pair joins, and
 * then one bead has to be dropped so the spent tRNA can get out. Three: the chain
 * is handed forward and the spent tRNA leaves in the same motion, so the chain
 * grows. Every world reads the same message, so only the slot count differs.
 * The codon a world is on is codon `cycles` of that message, and the anticodon,
 * the bead and the tape's `read` are all taken from it, so a tRNA in the well
 * and the three letters printed under it always agree.
 * Fields: n, msg, chain, phase, pt, fly, incoming, leaveU, dropU, fell, out,
 * dropped, cycles, finished.
 */
export class SlotWorld {
  constructor(n = 1, msg = WORLD_MSG) { this.reset(n, msg); }

  reset(n, msg = WORLD_MSG) {
    this.n = Math.max(1, Math.min(3, n));
    this.msg = msg || WORLD_MSG;
    this.chain = [];
    this.phase = 'idle';
    this.pt = 0;
    this.fly = null;
    this.incoming = null;
    this.joinU = 0;
    this.leaveU = 0;
    this.dropU = 0;
    this.fell = null;             // the bead on its way down, during a drop
    this.out = [];                // what has come out: { codes, chain }
    this.dropped = 0;
    this.cycles = 0;
    this.bond = -1;
    this.checked = null;
    this.pop = -1;
    this.finished = false;
    return this;
  }

  get busy() { return this.phase !== 'idle'; }
  /** True while a tRNA is sitting in the new slot. */
  get docked() {
    return this.phase === 'dock' || this.phase === 'join' || this.phase === 'drop' || this.phase === 'letgo';
  }
  /** The longest chain that has ever come out of this machine. */
  get best() { return this.out.reduce((m, o) => Math.max(m, o.codes.length), 0); }
  /** The codon this world is standing on. */
  get codon() { return codonAt(this.msg, this.cycles); }
  /** The bead that codon names, and the charged tRNA that carries it. */
  get bead() { return beadOfCodon(this.codon); }
  get tri() { return trnaFor(this.codon); }

  /** A charged tRNA flies in from outside the picture. */
  advance(from) {
    if (this.phase !== 'idle' || this.finished) return false;
    this.incoming = this.bead;
    this.fly = { x0: from?.x ?? 700, y0: from?.y ?? 300, u: 0 };
    this.phase = 'fly';
    this.pt = 0;
    return true;
  }

  step(d) {
    if (this.phase === 'idle') return '';
    if (this.bond >= 0) { this.bond += d; if (this.bond > 1.2) this.bond = -1; }
    if (this.pop >= 0) { this.pop += d; if (this.pop > 0.8) this.pop = -1; }
    this.pt += d;
    switch (this.phase) {
      case 'fly': {
        this.fly.u = Math.min(1, this.pt / W_FLY);
        if (this.fly.u < 1) return '';
        this.fly = null;
        this.checked = true;
        this.phase = 'dock';
        this.pt = 0;
        return 'arrived';
      }
      case 'dock': {
        if (this.pt < W_DOCK) return '';
        this.pt = 0;
        if (this.n === 1) { this.phase = 'letgo'; return 'checked'; }
        if (this.chain.length === 0) { this.chain.push(this.incoming); this.pop = 0; this.phase = 'shift'; return 'checked'; }
        this.phase = 'join';
        return 'checked';
      }
      case 'join': {
        this.joinU = Math.min(1, this.pt / W_JOIN);
        if (this.pt < W_JOIN) return '';
        this.chain.push(this.incoming);
        this.joinU = 0;
        this.bond = 0;
        this.pop = 0;
        this.phase = this.n === 2 ? 'drop' : 'shift';
        this.pt = 0;
        return 'joined';
      }
      case 'letgo': {
        if (this.pt < W_OUT) return '';
        this.out.push({ codes: [this.incoming], chain: false });
        this.phase = 'shift';
        this.pt = 0;
        return 'let-go';
      }
      case 'drop': {
        this.dropU = Math.min(1, this.pt / W_DROP);
        if (this.pt < W_DROP) return '';
        this.fell = this.chain.pop();
        this.dropped += 1;
        this.out.push({ codes: this.chain.slice(), chain: false });
        this.dropU = 0;
        this.phase = 'shift';
        this.pt = 0;
        return 'dropped';
      }
      case 'shift': {
        this.leaveU = Math.min(1, this.pt / W_SHIFT);
        if (this.pt < W_SHIFT) return '';
        this.leaveU = 0;
        this.cycles += 1;
        if (this.cycles >= WORLD_CYCLES) {
          if (this.n === 3) this.out.push({ codes: this.chain.slice(), chain: true });
          this.chain = [];
          this.phase = 'idle';
          this.finished = true;
          return 'chain-out';
        }
        this.phase = 'idle';
        return 'shifted';
      }
      default:
        return '';
    }
  }
}

/** Where a well of an n-slot world is, counting from the left of the machine. */
export function worldSlotX(n, k) {
  return slotXOf(n, k);
}

/** Hit-testing: which of the pool's charged tRNAs a tap at p is on, or -1. */
export function hitPool(p, xs = LAY.poolX, cy = LAY.poolY) {
  for (let i = 0; i < xs.length; i++) {
    if (Math.abs(p.x - xs[i]) <= 48 && Math.abs(p.y - cy) <= 34) return i;
  }
  return -1;
}

void beadCol;
