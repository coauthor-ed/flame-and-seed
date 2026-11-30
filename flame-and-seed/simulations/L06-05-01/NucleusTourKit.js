/**
 * NucleusTourKit - the nucleus's double wall, the pore wheels in it, the seven
 * things the learner pushes at one, the carrier that escorts the tagged ones,
 * the chromatin inside, and the bench that runs a push. Drawn once for the
 * three NucleusTourScene presets in L06-05-01 (Book VI.5, the pores). Not a
 * scene: no class export.
 *
 * Borrowed rather than redrawn, because they are the same objects the learner
 * already owns:
 *   - SpoolItKit (L06-01-03): drawSpool, drawRope, drawHelix - the thread on
 *     its protein spools, the packed rope, the bare thread.
 *   - TranscribeKit (L06-02-02): drawCopyist, the little cart that writes a
 *     message, drawRnaToken for a letter of it, drawProtein for a chain, mark.
 *   - MessageBudgetKit (L06-02-04): drawRibosome, the workshop's two lobes,
 *     and drawShears, the cell's cutters.
 * New here: the two bilayers and the pore wheels, the molecules in order of
 * size, the tag flag, the carrier, the bench, the chromatin and the cell with
 * the envelope taken away.
 *
 * Numbers that are the scene's own: a pore wheel 92 px across (a real nuclear
 * pore complex is about 120 nm), an open channel 40 px across and 54 px once
 * a carrier dilates it, a small protein 5 nm drawn 16 px, a large protein
 * 20 nm drawn 48 px, water and an ion smaller than a small protein, a message
 * sample of five letters, a DNA sample 44 px long, six proteins made per run.
 * The molecules are in the right order but not to one scale: the two proteins
 * work out at 3.2 and 2.4 px to the nm, and water and an ion are drawn far
 * larger than they could be at either. That is deliberate, since a water
 * molecule at this scale would be about one pixel and could not be pushed at
 * a pore. The Lens card says so rather than claiming true size.
 */
import {
  rr, ellipse, pill, font, mix, alpha, darken, lighten, drawCard, leader, blob,
} from '../shared/StoryKit.js';
import { drawSpool, drawRope, drawHelix } from '../L06-01-03/SpoolItKit.js';
import { drawCopyist, drawRnaToken, drawProtein, mark, rnaCol } from '../L06-02-02/TranscribeKit.js';
import { drawRibosome, drawShears } from '../L06-02-04/MessageBudgetKit.js';

export { drawSpool, drawRope, drawHelix, drawCopyist, drawRnaToken, drawProtein, mark, drawRibosome, drawShears };

const lerp = (a, b, u) => a + (b - a) * u;
const ease = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 2);

// -- Where everything sits, for the pore bench ----------------------------------------------------

export const LAY = {
  room: { x: 16, y: 46, w: 444, h: 178 },     // the nucleoplasm, above the wall
  memO: 290,                                  // outer membrane, band centre
  memI: 246,                                  // inner membrane, band centre
  poreX: 296,
  poreR: 46,                                  // the drawn wheel
  chanR: 16,                                  // the open channel
  chanOpen: 24,                               // dilated by a carrier
  midY: 268,                                  // between the two membranes
  mouth: 336,                                 // where a molecule waits outside
  gate: 204,                                  // just inside the inner membrane
  card: { x: 470, y: 46, w: 194, h: 400 },
};

/** The bench of things to try, in two rows so every name chip has room. */
export const TRAY = {
  rows: [
    { keys: ['water', 'ion', 'small', 'large'], molY: 352, chipY: 390 },
    { keys: ['tagged', 'mrna', 'dna'], molY: 446, chipY: 484 },
  ],
};
/**
 * Where each molecule sits on the bench, from a fixed chip-width table (14 px
 * bold Nunito is 7.7 px a character here, plus 24 of padding). The bench and
 * the tray drawing share this one table, so a molecule always flies home to
 * the chip that names it.
 */
const CHIP_W = { water: 62, 'an ion': 70, 'small protein': 124, 'large protein': 124, 'tagged large': 116, mRNA: 55, DNA: 47 };
let TRAY_PLACE = null;
export function trayLayout() {
  if (TRAY_PLACE) return TRAY_PLACE;
  const out = {};
  for (const row of TRAY.rows) {
    const total = row.keys.reduce((a, k) => a + CHIP_W[SHORT[k]], 0) + 12 * (row.keys.length - 1);
    let x = 16 + (LAY.room.w - total) / 2;
    for (const key of row.keys) {
      const w = CHIP_W[SHORT[key]];
      out[key] = { x: x + w / 2, y: row.molY, chipY: row.chipY };
      x += w + 12;
    }
  }
  TRAY_PLACE = out;
  return out;
}
export function trayPos(key) { return trayLayout()[key] ?? { x: 80, y: 352 }; }

/** Where a molecule rests once it is inside: two rows of four, then three. */
export const SPOTS = [
  { x: 68, y: 94 }, { x: 168, y: 94 }, { x: 268, y: 94 }, { x: 368, y: 94 },
  { x: 118, y: 158 }, { x: 218, y: 158 }, { x: 318, y: 158 },
];

// -- The seven things the learner pushes --------------------------------------------------------

/**
 * Each molecule: its drawn size, which way it goes, and what the pore does to
 * it. dir 'in' is cytoplasm to nucleoplasm, 'out' is nucleoplasm to cytoplasm.
 * rule: free (diffuses straight through), escort (a carrier grips the tag and
 * walks it through), blocked (too big, no tag), never (not let out at all).
 */
export const MOLS = {
  water: { key: 'water', name: 'water', kind: 'water', r: 4.5, dir: 'in', rule: 'free' },
  ion: { key: 'ion', name: 'an ion', kind: 'ion', r: 3, dir: 'in', rule: 'free' },
  small: { key: 'small', name: 'a small protein', kind: 'prot', r: 8, dir: 'in', rule: 'free' },
  large: { key: 'large', name: 'a large protein', kind: 'prot', r: 24, dir: 'in', rule: 'blocked' },
  tagged: { key: 'tagged', name: 'the same, tagged', kind: 'prot', r: 24, dir: 'in', rule: 'escort' },
  mrna: { key: 'mrna', name: 'an mRNA', kind: 'rna', r: 8, dir: 'out', rule: 'escort' },
  dna: { key: 'dna', name: 'a DNA strand', kind: 'dna', r: 10, dir: 'out', rule: 'never' },
};
export const MOL_KEYS = ['water', 'ion', 'small', 'large', 'tagged', 'mrna', 'dna'];

/** The short names that fit the record card. */
export const SHORT = {
  water: 'water', ion: 'an ion', small: 'small protein', large: 'large protein',
  tagged: 'tagged large', mrna: 'mRNA', dna: 'DNA',
};

/** The five letters of the message sample the course has been writing since VI.2. */
export const MRNA_SAMPLE = 'AUGCA';

/**
 * The message as a short ribbon of letters. o.plain drops the letters and draws
 * bare beads: a ribbon that is on the move wears no letters, because a label
 * that travels is the one thing the legibility pairing cannot follow.
 */
export function drawMrna(ctx, c, x, y, t, o = {}) {
  const s = o.plain ? 20 : 24;
  const pitch = o.plain ? 15 : 17;
  const r = s / 2;
  for (let i = 0; i < MRNA_SAMPLE.length; i++) {
    const ch = MRNA_SAMPLE[i];
    const col = rnaCol(c, ch);
    const px = x + (i - 2) * pitch;
    const py = y + (o.plain ? 0 : Math.sin(i * 1.1 + t * 1.2) * 1.4);
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.beginPath(); ctx.arc(px, py + 3, r - 1, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, r - 1, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, px - r * 0.3, py - r * 0.42, r * 0.3, r * 0.16, -0.5);
    ctx.fillStyle = lighten(col, 0.6); ctx.fill();
    if (o.plain) { ctx.restore(); continue; }
    rr(ctx, px - r, py - r, s, s, r);
    ctx.fillStyle = col; ctx.fill();
    ctx.fillStyle = darken(col, 0.72);
    ctx.font = font(c, 800, 14, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, px, py + 1);
    ctx.restore();
  }
}

/** The verdict a key earns, as a chip label and a tone. */
export const VERDICT = {
  free: { in: ['in', 'good'], out: ['out', 'good'] },
  escort: { in: ['in, escorted', 'good'], out: ['out, escorted', 'good'] },
  blocked: { in: ['blocked', 'bad'], out: ['blocked', 'bad'] },
  never: { in: ['never', 'bad'], out: ['never', 'bad'] },
};
export function verdictOf(key) {
  const m = MOLS[key];
  const v = VERDICT[m.rule][m.dir];
  return { text: v[0], tone: v[1], ok: m.rule === 'free' || m.rule === 'escort' };
}

/** Which pushes each beat of the observe slide asks for, keyed by stage id:
 *  the small things in, the large one with and without its tag, then out. */
export const BEAT_TESTS = {
  1: ['water', 'ion', 'small'],
  2: ['large', 'tagged'],
  3: ['mrna', 'dna'],
};

/** How long the mark of a stopped molecule stays at the pore. */
export const MARK_S = 1.6;

/** How long each stage of a push takes, in seconds. */
export const T = {
  fly: 0.62, outFly: 0.7, fetch: 0.5, grip: 0.22, through: 0.62, outThrough: 0.7,
  land: 0.5, bump: 0.32, hold: 0.9, recoil: 0.55,
};

// -- The room and the wall -----------------------------------------------------------------------

/** The nucleoplasm: a soft panel, a nucleolus, and two threads of chromatin. */
export function drawRoom(ctx, c, o = {}) {
  const { x, y, w, h } = LAY.room;
  const t = o.t ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x, y + 5, w, h, 14);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = mix(c.bgSurface, c.s7, 0.14);
  ctx.fill();
  const nx = x + w - 54, ny = y + h - 34;
  blob(ctx, nx, ny + 3, 24, 20, 7, 0.09, t * 1.1);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s5, 0.4), 0.35);
  ctx.fill();
  blob(ctx, nx, ny, 24, 20, 7, 0.09, t * 1.1);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.4);
  ctx.fill();
  for (const [ay, amp, ph] of [[y + 104, 13, 0], [y + 150, 9, 1.7]]) {
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const u = i / 22;
      pts.push({ x: x + 20 + u * (w - 40), y: ay + Math.sin(u * Math.PI * 3 + ph) * amp });
    }
    drawHelix(ctx, c, pts, { half: 5, turn: 0.5, w: 2.5, rungEvery: 4, colA: c.s1, colB: c.s4 });
  }
  ctx.restore();
}

/** One bilayer: two rows of lipid heads with tails meeting in the middle. */
export function drawBilayer(ctx, c, yc, o = {}) {
  const { x, w } = LAY.room;
  const pitch = 15, hr = 6.4;
  const head = o.head ?? c.s7;
  const gap = o.poreGap ?? LAY.poreR * 0.66;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const hy = yc + side * 9;
    for (let bx = x + 8; bx <= x + w - 8; bx += pitch) {
      if (Math.abs(bx - o.poreX) < gap) continue;
      ctx.beginPath();
      ctx.moveTo(bx, hy);
      ctx.lineTo(bx, yc - side * 1.5);
      ctx.strokeStyle = alpha(darken(head, 0.4), 0.8);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath(); ctx.arc(bx, hy + 2, hr, 0, Math.PI * 2);
      ctx.fillStyle = darken(head, 0.42); ctx.fill();
      ctx.beginPath(); ctx.arc(bx, hy, hr, 0, Math.PI * 2);
      ctx.fillStyle = head; ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * A pore complex: a ring of eight protein lobes round a channel. o.open 0..1
 * dilates the channel and spreads the lobes, which is what lets an escorted
 * cargo through; o.t turns the ring.
 */
export function drawPore(ctx, c, x, y, o = {}) {
  const open = o.open ?? 0;
  const spread = LAY.poreR + 9 * open;
  const chan = lerp(LAY.chanR, LAY.chanOpen, open);
  const spin = (o.t ?? 0) * (0.12 + 0.34 * open);
  const col = mix(c.s7, c.label, 0.16);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the eight spokes that tie the lobes to the channel
  ctx.strokeStyle = alpha(darken(col, 0.05), 0.75);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + spin;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (chan - 2), y + Math.sin(a) * (chan - 2));
    ctx.lineTo(x + Math.cos(a) * (spread - 6), y + Math.sin(a) * (spread - 6));
    ctx.stroke();
  }
  // the channel: a dark hole right through both membranes
  ctx.beginPath(); ctx.arc(x, y, chan + 4, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.25); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, chan, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.2); ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + spin;
    ctx.save();
    ctx.translate(x + Math.cos(a) * spread, y + Math.sin(a) * spread);
    ctx.rotate(a);
    rr(ctx, -12, -5, 24, 15, 7);
    ctx.fillStyle = darken(col, 0.45); ctx.fill();
    rr(ctx, -12, -9, 24, 15, 7);
    ctx.fillStyle = i % 2 ? col : lighten(col, 0.16); ctx.fill();
    ellipse(ctx, -3, -4, 6, 3, -0.2);
    ctx.fillStyle = lighten(col, 0.55); ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(x, y, spread - 13, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(lighten(col, 0.3), 0.5);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/** Both bilayers and the pore between them. o.open dilates the one pore. */
export function drawWall(ctx, c, o = {}) {
  drawBilayer(ctx, c, LAY.memI, { alpha: o.alpha, poreX: LAY.poreX, head: mix(c.s7, c.label, 0.14) });
  drawBilayer(ctx, c, LAY.memO, { alpha: o.alpha, poreX: LAY.poreX, head: c.s7 });
  drawPore(ctx, c, LAY.poreX, LAY.midY, { t: o.t ?? 0, open: o.open ?? 0, alpha: o.alpha });
}

// -- Molecules -----------------------------------------------------------------------------------

/** The tag: a short bead sequence on a little pole, drawn as a flag. */
export function drawTag(ctx, c, x, y, s = 1) {
  const cols = [c.s2, c.s3, c.s4];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + 6 * s); ctx.lineTo(x, y - 10 * s);
  ctx.strokeStyle = darken(c.labelMuted, 0.4);
  ctx.lineWidth = 3 * s;
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const bx = x + (5 + i * 8) * s, by = y - 10 * s - Math.sin(i * 1.2) * 1.5 * s;
    ctx.beginPath(); ctx.arc(bx, by + 2, 4.4 * s, 0, Math.PI * 2);
    ctx.fillStyle = darken(cols[i], 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, 4.4 * s, 0, Math.PI * 2);
    ctx.fillStyle = cols[i]; ctx.fill();
  }
  ctx.restore();
}

function drawFace(ctx, c, x, y, r, col, t, mood) {
  const ex = r * 0.32, er = Math.max(1.6, r * 0.19);
  const blink = Math.sin(t * 1.1 + x * 0.02) > 0.97 ? 0.16 : 1;
  for (const s of [-1, 1]) {
    if (mood === 'oops') {
      ctx.beginPath();
      ctx.moveTo(x + s * ex - er, y - er); ctx.lineTo(x + s * ex + er, y + er);
      ctx.moveTo(x + s * ex + er, y - er); ctx.lineTo(x + s * ex - er, y + er);
      ctx.strokeStyle = darken(col, 0.7);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      continue;
    }
    ellipse(ctx, x + s * ex, y - r * 0.05, er, er * 1.15 * blink);
    ctx.fillStyle = lighten(col, 0.92); ctx.fill();
    ellipse(ctx, x + s * ex + er * 0.3, y - r * 0.03, er * 0.55, er * 0.62 * blink);
    ctx.fillStyle = darken(col, 0.8); ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = darken(col, 0.65);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'oops') ctx.arc(x, y + r * 0.5, r * 0.2, Math.PI * 1.15, Math.PI * 1.85);
  else ctx.arc(x, y + r * 0.26, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/**
 * One of the seven, drawn to size. o: { mood, alpha }. Water and an ion are too
 * small for a face; the two proteins get one. The tagged one carries its flag.
 */
export function drawMolecule(ctx, c, key, x, y, t, o = {}) {
  const m = MOLS[key];
  const r = m.r;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (key === 'water') {
    const col = c.s1;
    for (const [dx, dy, rr_] of [[-2.4, 1.4, 2.2], [2.4, 1.6, 2.1], [0, -2.6, 2.3]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy + 1.6, rr_ + 0.6, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.35); ctx.fill();
      ctx.beginPath(); ctx.arc(x + dx, y + dy, rr_, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill();
    }
  } else if (key === 'ion') {
    const col = c.s7;
    ctx.beginPath(); ctx.arc(x, y + 2, r + 0.8, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.32, r * 0.2, -0.5);
    ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  } else if (m.kind === 'prot') {
    const col = key === 'large' || key === 'tagged' ? c.s4 : c.s3;
    blob(ctx, x, y + 3.5, r, r * 0.95, 7, 0.07, t * 1.4 + x * 0.01);
    ctx.fillStyle = darken(col, 0.35); ctx.fill();
    blob(ctx, x, y, r, r * 0.95, 7, 0.07, t * 1.4 + x * 0.01);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.16, -0.5);
    ctx.fillStyle = lighten(col, 0.55); ctx.fill();
    drawFace(ctx, c, x, y, r, col, t, o.mood);
    if (key === 'tagged') drawTag(ctx, c, x + r * 0.62, y - r * 0.62, r / 19);
  } else if (key === 'mrna') {
    drawMrna(ctx, c, x, y, t, { plain: !!o.plain });
  } else if (key === 'dna') {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      pts.push({ x: x - 22 + u * 44, y: y + Math.sin(u * Math.PI * 2 + t * 0.6) * 2.5 });
    }
    drawHelix(ctx, c, pts, { half: 7, turn: 0.75, w: 3, rungEvery: 2, colA: c.s1, colB: c.s4 });
  }
  ctx.restore();
}

/**
 * The carrier that grips a tag and walks its cargo through. o.grip 0..1 closes
 * both hands. It faces the way it is travelling.
 */
export function drawCarrier(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s5;
  const grip = o.grip ?? 0;
  const wob = Math.sin(t * 7) * (o.moving ? 1.6 : 0.5);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const ax = x + s * (10 + 7 * (1 - grip));
    ctx.beginPath();
    ctx.moveTo(x + s * 5, y - 2);
    ctx.lineTo(ax, y + 4 + wob * s * 0.4);
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ax, y + 4 + wob * s * 0.4, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.25);
    ctx.fill();
  }
  blob(ctx, x, y + 3, r, r * 0.92, 6, 0.06, t * 1.6);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  blob(ctx, x, y, r, r * 0.92, 6, 0.06, t * 1.6);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.4, r * 0.32, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  drawFace(ctx, c, x, y, r, col, t, o.mood === 'oops' ? 'oops' : null);
  ctx.restore();
}

// -- The bench: one push at the pore ---------------------------------------------------------------

/**
 * The bench owns the queue, the molecule in flight, its carrier, the molecules
 * resting inside and the record. step(d) returns 'done' on the frame a push
 * finishes, so the scene can celebrate it. moving is true from the moment a
 * push is queued until the queue is empty and nothing is in flight.
 */
export class PoreBench {
  constructor() { this.reset([]); }

  reset(queue = []) {
    this.queue = queue.slice();
    this.test = null;
    this.rows = [];            // the record: one entry per finished push
    this.parked = [];          // molecules resting inside: { key, x, y }
    this.dilate = 0;           // the channel, opened by a carrier
    this.markAt = -1;          // frame age of the last blocked / never mark
    this.markKind = null;
    this.markX = 0;
    this.markY = 0;
    this.busy = this.queue.length > 0;
  }

  get moving() { return this.busy || !!this.test; }

  /** A tick or a cross left at the pore by a stopped molecule, for MARK_S. */
  get markVisible() { return this.markAt >= 0 && this.markAt < MARK_S; }

  /** Queue a push. Ignored while one is already in flight. */
  push(key) {
    if (!MOLS[key] || this.test) return false;
    this.queue.push(key);
    this.busy = true;
    return true;
  }

  _start(key) {
    const m = MOLS[key];
    const idx = MOL_KEYS.indexOf(key);
    const out = m.dir === 'out';
    const from = out ? { x: LAY.poreX - 34, y: LAY.gate - 30 } : trayPos(key);
    const to = out ? trayPos(key) : SPOTS[Math.min(this.parked.length, SPOTS.length - 1)];
    this.test = {
      key, m, idx, out, from, to, ph: out ? 'ofly' : 'fly', pt: 0,
      x: from.x, y: from.y, mood: null, from_away: false,
      carrier: m.rule === 'escort' ? { x: from.x + (out ? -62 : 62), y: from.y, grip: 0, moving: false } : null,
    };
  }

  step(d) {
    const t = this.test;
    if (this.markAt >= 0 && this.markAt < MARK_S) this.markAt += d;
    if (!t) {
      if (this.queue.length) this._start(this.queue.shift());
      this.dilate = Math.max(0, this.dilate - d * 2.2);
      return null;
    }
    if (t.m.dir === 'out' && !t.from_away) {
      t.from_away = true;
      this.parked = this.parked.filter((p) => p.key !== t.key);
    }
    t.pt += d;
    const lane = { x: LAY.poreX, y: t.out ? LAY.gate : LAY.mouth };
    const inside = { x: LAY.poreX, y: t.out ? LAY.mouth : LAY.gate };
    const wall = { x: LAY.poreX, y: LAY.midY };
    const k = (dur) => ease(Math.min(1, t.pt / dur));
    const go = (a, b, u) => { t.x = lerp(a.x, b.x, u); t.y = lerp(a.y, b.y, u); };
    let ended = false;
    switch (t.ph) {
      case 'fly':
      case 'ofly': {
        const dur = t.ph === 'fly' ? T.fly : T.outFly;
        go(t.from, lane, k(dur));
        if (t.carrier) {
          t.carrier.x = lerp(t.carrier.x, t.x + (t.out ? -36 : 36), k(dur));
          t.carrier.y = t.y;
          t.carrier.moving = t.pt < dur;
        }
        if (t.pt >= dur) { t.ph = t.m.rule === 'escort' ? 'fetch' : t.m.rule === 'free' ? 'through' : 'bump'; t.pt = 0; }
        break;
      }
      case 'fetch':
        t.x = lane.x; t.y = lane.y;
        t.carrier.x = lerp(t.carrier.x, t.x + (t.out ? -32 : 32), k(T.fetch));
        t.carrier.y = t.y;
        t.carrier.moving = true;
        if (t.pt >= T.fetch) { t.ph = 'grip'; t.pt = 0; }
        break;
      case 'grip':
        t.x = lane.x; t.y = lane.y;
        t.carrier.grip = k(T.grip);
        t.carrier.moving = true;
        if (t.pt >= T.grip) { t.ph = 'through'; t.pt = 0; }
        break;
      case 'through': {
        const dur = t.m.rule === 'escort' ? T.through + 0.25 : t.out ? T.outThrough : T.through;
        const u = k(dur);
        t.x = lane.x;
        t.y = lerp(lane.y, inside.y, u);
        if (t.carrier) {
          t.carrier.grip = 1;
          t.carrier.x = t.x + (t.out ? -32 : 32) * (1 - u * 0.4);
          t.carrier.y = t.y;
          t.carrier.moving = true;
        }
        this.dilate = t.m.rule === 'escort' ? 1 : 0;
        if (t.pt >= dur) { t.ph = t.carrier ? 'land' : 'rest'; t.pt = 0; }
        break;
      }
      case 'rest': {
        go(inside, t.to, k(T.land));
        this.dilate = Math.max(0, this.dilate - d * 1.6);
        if (t.pt >= T.land) ended = true;
        break;
      }
      case 'land': {
        const u = k(T.land);
        go(inside, t.to, u);
        this.dilate = Math.max(0, this.dilate - d * 1.6);
        if (t.carrier) {
          t.carrier.x = lerp(t.carrier.x, t.to.x + (t.out ? 30 : -30), u);
          t.carrier.y = lerp(t.carrier.y, t.to.y, u);
          t.carrier.moving = t.pt < T.land;
        }
        if (t.pt >= T.land) {
          if (t.m.rule === 'escort') { t.ph = 'release'; t.pt = 0; } else ended = true;
        }
        break;
      }
      case 'release':
        t.carrier.grip = 1 - k(0.4);
        t.carrier.x = lerp(t.carrier.x, t.to.x + (t.out ? 62 : -62), k(0.4));
        t.carrier.y = lerp(t.carrier.y, t.to.y + 26, k(0.4));
        if (t.pt >= 0.4) ended = true;
        break;
      case 'bump': {
        const u = Math.min(1, t.pt / T.bump);
        t.x = lane.x;
        t.y = lane.y + (t.out ? -1 : 1) * (1 - Math.sin(u * Math.PI)) * 17;
        t.mood = t.m.rule === 'never' ? 'oops' : null;
        if (t.pt >= T.bump) {
          this.markAt = 0;
          this.markKind = t.m.rule === 'never' ? 'never' : 'blocked';
          this.markX = wall.x;
          this.markY = wall.y + (t.out ? -40 : 40);
          t.ph = t.m.rule === 'never' ? 'hold' : 'recoil';
          t.pt = 0;
        }
        break;
      }
      case 'hold':
        t.x = lane.x; t.y = lane.y + Math.sin(t.pt * 9) * 1.4;
        t.mood = 'oops';
        if (t.pt >= T.hold) { t.ph = 'recoil'; t.pt = 0; }
        break;
      case 'recoil': {
        const u = k(T.recoil);
        t.x = lerp(lane.x, trayPos(t.key).x, u);
        t.y = lerp(lane.y, trayPos(t.key).y, u);
        if (t.carrier) t.carrier.grip = 0;
        if (t.pt >= T.recoil) ended = true;
        break;
      }
      default: ended = true;
    }
    if (ended) {
      const through = t.m.rule === 'free' || t.m.rule === 'escort';
      if (!t.out && through) this.parked.push({ key: t.key, x: t.to.x, y: t.to.y });
      this.rows.push({ key: t.key });
      this.test = null;
      this.busy = this.queue.length > 0;
      return 'done';
    }
    return null;
  }

  /** True while the given key is in flight: its tray slot is then empty. */
  away(key) { return !!this.test && this.test.key === key; }

  /** Tap the tray or the pore. Returns a key to push, or 'PORE', or null. */
  hit(p) {
    for (const key of MOL_KEYS) {
      const q = trayPos(key);
      if (Math.hypot(p.x - q.x, p.y - q.y) < 32) return key;
    }
    if (Math.hypot(p.x - LAY.poreX, p.y - (LAY.midY + 52)) < 62) return 'PORE';
    return null;
  }

  draw(ctx, c, t) {
    for (const p of this.parked) drawMolecule(ctx, c, p.key, p.x, p.y, t, { alpha: 0.98 });
    const live = this.test;
    if (!live) return;
    if (live.carrier && live.carrier.grip < 0.02) {
      drawCarrier(ctx, c, live.carrier.x, live.carrier.y, 11, t, { grip: 0, moving: !!live.carrier.moving });
    }
    drawMolecule(ctx, c, live.key, live.x, live.y, t, { mood: live.mood, plain: true });
    if (live.carrier && live.carrier.grip > 0.02) {
      drawCarrier(ctx, c, live.carrier.x, live.carrier.y, 11, t, { grip: live.carrier.grip, moving: true });
    }
  }
}

/** The bench's places, shared by the model and the drawing. */
/** The bench of waiting molecules: two rows, a name chip under each. */
export function drawTray(ctx, c, t, o = {}) {
  const place = trayLayout();
  for (const row of TRAY.rows) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(30, row.chipY - 21);
    ctx.lineTo(LAY.room.x + LAY.room.w - 30, row.chipY - 21);
    ctx.strokeStyle = alpha(c.wood, 0.5);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
    for (const key of row.keys) {
      const p = place[key];
      const sel = o.sel === key;
      if (sel) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 33, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.accent, 0.9);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (o.away?.(key)) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = alpha(c.labelMuted, 0.75);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        drawMolecule(ctx, c, key, p.x, p.y, t, { alpha: sel ? 1 : 0.82 });
      }
      pill(ctx, c, SHORT[key], p.x, p.chipY, { bg: sel ? c.accent : c.labelMuted, size: 14 });
    }
  }
}

/** A row of pips: one per thing to try, lit as each is done. Drawn, never
 *  written, so a live count can never collide with itself. */
export function drawPips(ctx, c, x, y, n, total, on) {
  for (let i = 0; i < total; i++) {
    const px = x + i * 13;
    ctx.beginPath();
    ctx.arc(px, y + 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = i < n ? on : alpha(c.labelMuted, 0.35);
    ctx.fill();
  }
}

/**
 * The record card: one row per finished push, the name and then the verdict.
 * A row is written once and never changes, so nothing on the card is re-laid.
 */
export function drawRecord(ctx, c, rows, o = {}) {
  const { x, y, w, h } = LAY.card;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, o.title ?? 'your record', x + 12, y + 20, { bg: c.s1, size: 15, align: 'left' });
  drawPips(ctx, c, x + 16, y + 46, rows.length, MOL_KEYS.length, c.s3);
  rows.slice(0, 7).forEach((r, i) => {
    const ry = y + 78 + i * 46;
    const v = verdictOf(r.key);
    pill(ctx, c, SHORT[r.key], x + 14, ry, { bg: mix(c.s3, c.bgSurface, 0.3), size: 14, align: 'left' });
    pill(ctx, c, v.text, x + 14, ry + 24, { bg: v.tone === 'good' ? c.good : c.bad, size: 14, align: 'left' });
  });
  if (!rows.length && o.hint) {
    pill(ctx, c, o.hint, x + w / 2, y + h - 34, { bg: c.accent, size: 14, scale: o.pulse ?? 1 });
  }
}

/**
 * The nucleoplasm as a whole field: a soft panel, a nucleolus with a cushion
 * and a highlight, a few hint threads on their spools and some free granules.
 * o.nx / o.ny put the nucleolus; o.hints are the faint threads.
 */
export function drawNucleoplasm(ctx, c, t, o = {}) {
  const w = o.w ?? LAY.room.w, h = o.h ?? LAY.room.h;
  const x = o.x ?? LAY.room.x, y = o.y ?? LAY.room.y;
  ctx.save();
  rr(ctx, x, y, w, h, o.r ?? 14);
  ctx.fillStyle = mix(c.bgSurface, c.s7, 0.2);
  ctx.fill();
  ctx.clip();
  for (const [hx, hy, hw] of o.hints ?? [[70, 110, 150], [220, 160, 130], [w - 120, 90, 120]]) {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      pts.push({ x: x + hx + u * hw, y: y + hy + Math.sin(u * Math.PI * 2.4) * 9 });
    }
    drawHelix(ctx, c, pts, { half: 6, turn: 0.45, w: 3, rungEvery: 3, colA: c.s1, colB: c.s4 });
  }
  ctx.restore();
  const nx = o.nx ?? x + w - 60, ny = o.ny ?? y + 48, nr = o.nr ?? 26;
  blob(ctx, nx, ny + 4, nr, nr * 0.94, 8, 0.07, t * 0.9);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s5, 0.4), 0.35);
  ctx.fill();
  blob(ctx, nx, ny, nr, nr * 0.94, 8, 0.07, t * 0.9);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.42);
  ctx.fill();
  ellipse(ctx, nx - nr * 0.34, ny - nr * 0.36, nr * 0.34, nr * 0.18, -0.5);
  ctx.fillStyle = alpha(lighten(c.s5, 0.5), 0.55);
  ctx.fill();
  for (const [gx, gy, gr] of o.granules ?? [[x + 40, y + h - 44, 5], [x + w - 90, y + h - 60, 3.6], [x + 120, y + 30, 3.2]]) {
    ellipse(ctx, gx, gy, gr, gr * 0.86);
    ctx.fillStyle = alpha(c.s7, 0.4);
    ctx.fill();
  }
}

// -- Chromatin ------------------------------------------------------------------------------------

/**
 * Two stretches of the same thread, side by side, as the slide describes them:
 * LOOSE is the spread stretch, with the promoter on its third spool; TIGHT is
 * the bundle, spool on spool, and TIGHT_OPEN is where that bundle sits once it
 * has been spread out. spoolAt(i, u) puts spool i where it belongs: the first
 * five never move, the last six move with u, 0 packed and 1 spread.
 */
export const LOOSE = [
  { x: 58, y: 200 }, { x: 120, y: 174 }, { x: 182, y: 200 },
  { x: 244, y: 174 }, { x: 306, y: 200 }, { x: 368, y: 174 },
];
export const TIGHT = [
  { x: 466, y: 292 }, { x: 508, y: 292 }, { x: 550, y: 292 },
  { x: 487, y: 332 }, { x: 529, y: 332 }, { x: 571, y: 332 },
];
export const TIGHT_OPEN = [
  { x: 404, y: 322 }, { x: 462, y: 294 }, { x: 520, y: 322 },
  { x: 578, y: 294 }, { x: 636, y: 322 }, { x: 636, y: 276 },
];
export const LOOSE_N = LOOSE.length;
export const PROMOTER = 2;            // the spool carrying the promoter
export const TIGHT_PROMOTER = 1;      // and the one under the bundle
export const SPREAD_S = 1.1;          // how long the bundle takes to pack or spread
export const TIGHT_ROPE = { x: 520, y: 366, w: 250, h: 34, turns: 4 };

/** Where spool i sits at spread u (0 packed tight, 1 loose). */
export function spoolAt(i, u) {
  if (i < LOOSE_N) return { x: LOOSE[i].x, y: LOOSE[i].y };
  const k = i - LOOSE_N;
  return { x: lerp(TIGHT[k].x, TIGHT_OPEN[k].x, u), y: lerp(TIGHT[k].y, TIGHT_OPEN[k].y, u) };
}
export const SPOOL_N = LOOSE_N + TIGHT.length;

/**
 * The chromatin: eleven spools on one thread, the rope the bundle is packed
 * into, the promoter marked, and the copyist wherever it can reach.
 * o.promoter names which stretch carries the marked promoter: 'loose', 'tight'
 * or false for neither.
 */
export function drawChromatin(ctx, c, t, u, o = {}) {
  const n = SPOOL_N;
  drawRope(ctx, c, TIGHT_ROPE.x, TIGHT_ROPE.y, TIGHT_ROPE.w, TIGHT_ROPE.h, TIGHT_ROPE.turns, t, {
    alpha: 0.35 + 0.6 * (1 - u),
  });
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = spoolAt(i, u), b = spoolAt(i + 1 < n ? i + 1 : 0, u);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = darken(c.s1, 0.2);
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < n; i++) {
    const p = spoolAt(i, u);
    const face = (o.promoter === 'loose' && i === PROMOTER) || (o.promoter === 'tight' && i === LOOSE_N + TIGHT_PROMOTER);
    drawSpool(ctx, c, p.x, p.y, 19, t, { col: c.s5, face });
  }
  if (o.promoter) {
    const i = o.promoter === 'loose' ? PROMOTER : LOOSE_N + TIGHT_PROMOTER;
    const pr = spoolAt(i, u);
    pill(ctx, c, 'promoter', pr.x, pr.y + 48, { bg: c.accent, size: 14 });
    leader(ctx, pr.x, pr.y + 34, pr.x, pr.y + 21, alpha(c.accent, 0.9), 0.9);
  }
}

/**
 * The chromatin model. `open` is the discrete version the observe slide uses:
 * it sends the copyist to one stretch or the other and the stretch reports
 * what came of it. `slide` is the continuous version a slider uses: the
 * bundle spreads and packs under the learner's hand, and the copyist's reach
 * follows u.
 */
export class Chromatin {
  constructor() { this.reset(); }

  reset() {
    this.u = 0;
    this.uTo = 0;
    this.read = { loose: null, tight: null };
    this.probe = null;
    this.wrote = 0;
    this.busy = false;
  }

  open(key) {
    const to = key === 'loose'
      ? { x: LOOSE[PROMOTER].x, y: LOOSE[PROMOTER].y - 26 }
      : { x: TIGHT[0].x - 30, y: TIGHT[0].y - 34 };
    this.probe = { key, from: { x: 96, y: 452 }, to, pt: 0, ph: 'fly' };
    this.busy = true;
  }

  slide(u) { this.uTo = Math.max(0, Math.min(1, u)); }

  step(d) {
    const diff = this.uTo - this.u;
    if (Math.abs(diff) > 0.002) this.u += Math.sign(diff) * Math.min(d / SPREAD_S, Math.abs(diff));
    else this.u = this.uTo;
    const p = this.probe;
    if (p) {
      if (p.ph !== 'done') p.pt += d;
      if (p.ph === 'fly') {
        const k = Math.min(1, p.pt / 0.95);
        p.x = lerp(p.from.x, p.to.x, ease(k));
        p.y = lerp(p.from.y, p.to.y, ease(k)) - Math.sin(k * Math.PI) * 44;
        if (k >= 1) { p.ph = p.key === 'loose' ? 'land' : 'bump'; p.pt = 0; }
      } else if (p.ph === 'land') {
        p.x = p.to.x; p.y = p.to.y;
        this.wrote = Math.min(1, p.pt / 1.0);
        if (p.pt >= 1.3) { p.ph = 'done'; this.read.loose = 'landed'; this.wrote = 1; }
      } else if (p.ph === 'bump') {
        p.x = p.to.x + Math.sin(p.pt * 12) * 3;
        p.y = p.to.y + Math.sin(p.pt * 9) * 2;
        if (p.pt >= 1.1) { p.ph = 'done'; this.read.tight = 'blocked'; }
      }
    }
    this.busy = Math.abs(this.uTo - this.u) > 0.002 || !!(p && p.ph !== 'done');
    return null;
  }

  /** Where the copyist is, and how it looks: straining, working or shut out. */
  copyistAt() {
    const p = this.probe;
    if (p) {
      return { x: p.x, y: p.y, mood: p.key === 'tight' ? 'oops' : null, working: p.ph === 'land' };
    }
    const s = spoolAt(LOOSE_N + TIGHT_PROMOTER, this.u);
    return { x: s.x, y: s.y - 26, mood: this.u < 0.35 ? 'oops' : null, working: this.u > 0.6 };
  }
}

// -- The cell with the envelope taken away (the what-if) --------------------------------------------

/** The what-if's own layout: the room above the wall, the workshop below. */
export const CELL = {
  room: { x: 16, y: 44, w: 648, h: 152 },
  memI: 216, memO: 272, midY: 244, poreX: 236,
  dnaY: 126, dnaX0: 40, dnaX1: 640,
  mrnaY: 180,
  ribo: { x: 236, y: 320 },
  grid: { x: 404, y: 262, cols: 2, rows: 3, dx: 108, dy: 74 },
};

/** A row of the six proteins the run makes, with a mark beside each. */
export const PROTEINS = 6;
/**
 * Which of the six come out odd when the message is read before it has been
 * edited. Fixed, not computed: what decides this is the editing, which is the
 * next lesson, so this run does not model it and cannot derive the pattern.
 * The card says the tally is illustrative rather than leaving the learner to
 * ask why protein four comes out right.
 */
export const ODD = [false, true, true, false, true, true];

/** The room of the what-if, above its wall: a panel, a nucleolus, two hints
 *  of the thread's spools. */
export function drawCellRoom(ctx, c, o = {}) {
  const { x, y, w, h } = CELL.room;
  const t = o.t ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x, y + 5, w, h, 14);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = mix(c.bgSurface, c.s7, 0.14);
  ctx.fill();
  const nx = x + w - 76, ny = y + h - 40;
  blob(ctx, nx, ny + 3, 24, 20, 7, 0.09, t * 1.1);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s5, 0.4), 0.35);
  ctx.fill();
  blob(ctx, nx, ny, 24, 20, 7, 0.09, t * 1.1);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.4);
  ctx.fill();
  for (const [sx, sy, sr] of [[70, 68, 13], [620, 72, 11]]) {
    drawSpool(ctx, c, sx, sy, sr, t, { col: c.s5 });
  }
  ctx.restore();
}

/** The DNA thread inside the what-if's room, with the nicks the cutters left. */
export function drawDnaThread(ctx, c, t, o = {}) {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    pts.push({ x: CELL.dnaX0 + u * (CELL.dnaX1 - CELL.dnaX0), y: CELL.dnaY + Math.sin(u * Math.PI * 2.4) * 5 });
  }
  drawHelix(ctx, c, pts, { half: 12, turn: 0.3, w: 4, rungEvery: 2, colA: c.s1, colB: c.s4, bases: o.bases });
  for (const nx of o.nicks ?? []) {
    const p = pts[Math.max(0, Math.min(pts.length - 1, nx))];
    ctx.beginPath();
    ctx.moveTo(p.x - 9, p.y - 9);
    ctx.lineTo(p.x + 9, p.y + 9);
    ctx.moveTo(p.x + 9, p.y - 9);
    ctx.lineTo(p.x - 9, p.y + 9);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** The grid card of proteins the run fills in. */
export function drawProteinGrid(ctx, c, made, o = {}) {
  const g = CELL.grid;
  drawCard(ctx, c, g.x - 12, g.y - 46, 232, 232);
  pill(ctx, c, 'the proteins', g.x - 2, g.y - 28, { bg: c.s5, size: 15, align: 'left' });
  for (let i = 0; i < PROTEINS; i++) {
    const cx = g.x + (i % g.cols) * g.dx + 34;
    const cy = g.y + 14 + Math.floor(i / g.cols) * g.dy;
    if (made[i] == null) {
      ctx.beginPath();
      ctx.setLineDash([3, 5]);
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.labelMuted, 0.6);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }
    drawProtein(ctx, c, cx, cy, 20, o.t ?? 0, { junk: !made[i], col: made[i] ? c.good : c.bad, phase: i * 1.3 });
    mark(ctx, c, cx + 30, cy, made[i], 10);
  }
}

/**
 * The what-if run. With the envelope up, the message is finished inside, a
 * carrier walks it out, and only then does a ribosome read it: all six
 * proteins are right and the thread is unmarked. With the wall gone the
 * ribosome can reach the message while the copyist is still writing, so the
 * grid fills as the message grows, and the cutters get at the open thread.
 *
 * The two worlds therefore differ in two ways, and only two: the ribosome
 * starts before the message is finished, and the message has had no chance to
 * be edited on the way out. The second is the next lesson's, so the run does
 * not model it. The tally is a consequence of nothing else, and the card says
 * so where the learner can read it: which proteins come out odd is a fixed
 * ODD pattern, not a number this run computes. What the run does compute is
 * the overlap, and that is the part the slide asks about.
 *
 * step(d) returns a phase name when one ends, so the scene can log it. The
 * cell sits still until run() is called.
 */
export class OpenCell {
  constructor() { this.reset(true); }

  reset(envelope) {
    this.envelope = envelope;
    this.started = false;
    this.ph = 'idle';
    this.pt = 0;
    this.written = 0;
    this.coupled = false;
    this.exported = false;
    this.made = new Array(PROTEINS).fill(null);
    this.flying = null;
    this.next = 0;
    this.mkT = 0;                    // the workshop's own clock, not the phase's
    this.nicks = [];
    this.dilate = 0;
    this.open = envelope ? 1 : 0;   // the pore, open or shut
    this.gone = 0;                   // 1 = the wall has lifted away
    this.busy = false;
    this.odd = 0;
  }

  get message() { return MRNA_SAMPLE + 'A'; }

  get moving() { return this.busy || !!this.flying; }

  /** How many of the cell's cutters are at work on the thread right now. */
  get cutting() { return this.ph === 'damage' ? Math.min(2, 1 + Math.floor(this.pt / 0.9)) : 0; }

  /** Where cutter k sits over the thread. */
  cutterAt(k) { return { x: 210 + k * 230, y: CELL.dnaY - 26 - (k % 2) * 6 }; }

  /** Recount the odd proteins once one more has landed. */
  _tally() { this.odd = this.made.reduce((a, v) => a + (v === false ? 1 : 0), 0); }

  run(envelope) {
    this.reset(envelope);
    this.started = true;
    this.busy = true;
  }

  /** The protein on its way to its slot in the grid. */
  _advanceFlying(d) {
    const f = this.flying;
    if (!f) return;
    f.pt += d;
    const k = Math.min(1, f.pt / 0.5);
    f.x = lerp(f.x0, f.x1, ease(k));
    f.y = lerp(f.y0, f.y1, ease(k)) - Math.sin(k * Math.PI) * 34;
    if (k >= 1) {
      this.made[f.i] = f.ok;
      this.flying = null;
      this._tally();
    }
  }

  /**
   * Launch the next protein, on its own clock rather than the phase's, so the
   * workshop can run during the write (no wall) or after the export (wall up)
   * without either phase having to know which world it is in. mkT starts when
   * the ribosome first reaches the message.
   *
   * ok is the fixed ODD pattern, not something this run derives: the editing
   * that decides it belongs to the next lesson, so the run does not model it.
   */
  _make(d) {
    this.mkT = (this.mkT ?? 0) + d;
    if (!this.flying && this.next < PROTEINS && this.mkT >= this.next * 0.42) {
      const i = this.next++;
      this.flying = {
        i, ok: this.envelope || !ODD[i], pt: 0,
        x0: CELL.ribo.x + 30, y0: CELL.ribo.y + 6,
        x1: CELL.grid.x + (i % CELL.grid.cols) * CELL.grid.dx + 34,
        y1: CELL.grid.y + 16 + Math.floor(i / CELL.grid.cols) * CELL.grid.dy,
      };
    }
  }

  step(d) {
    if (!this.started) return null;
    this._advanceFlying(d);
    if (this.ph === 'done') {
      if (!this.envelope) this.gone = Math.min(1, this.gone + d * 1.4);
      this.dilate = Math.max(0, this.dilate - d * 2);
      return null;
    }
    this.pt += d;
    switch (this.ph) {
      case 'idle':
        this.ph = 'open';
        this.pt = 0;
        return 'open';
      case 'open': {
        const dur = this.envelope ? 0.45 : 1.0;
        if (this.envelope) this.open = 1;
        else {
          this.gone = Math.min(1, this.pt / dur);
          this.open = 1 - ease(this.pt / dur);
        }
        if (this.pt >= dur) { this.ph = 'write'; this.pt = 0; return 'write'; }
        break;
      }
      case 'write': {
        const dur = 1.9;
        this.written = Math.min(1, this.pt / dur);
        if (!this.envelope) {
          if (this.written > 0.34 && !this.coupled) { this.coupled = true; this.mkT = 0; return 'couple'; }
          // With no wall the ribosome is already on the message, so the grid
          // fills while the copyist is still writing. That overlap is the
          // whole difference the slide is asking about, and it has to be in
          // the run rather than only in a chip.
          if (this.coupled) this._make(d);
        }
        if (this.pt >= dur) {
          this.written = 1;
          if (this.envelope) { this.ph = 'export'; this.pt = 0; return 'export'; }
          if (this.next < PROTEINS || this.flying) { this.ph = 'make'; this.pt = 0; return 'made-early'; }
          this.ph = 'damage';
          return 'made';
        }
        break;
      }
      case 'export': {
        const dur = 0.9;
        this.dilate = Math.sin(Math.min(1, this.pt / dur) * Math.PI);
        if (this.pt >= dur) { this.exported = true; this.ph = 'make'; this.pt = 0; return 'made-room'; }
        break;
      }
      case 'make': {
        this._make(d);
        if (!this.flying && this.next >= PROTEINS) {
          this.pt = 0;
          if (this.envelope) { this.ph = 'done'; this.busy = false; return 'end'; }
          this.ph = 'damage';        // the cutters still have to work: stay busy
          return 'made';
        }
        break;
      }
      case 'damage': {
        const dur = 2.2;
        const want = Math.min(5, 1 + Math.floor((this.pt / dur) * 5));
        while (this.nicks.length < want) this.nicks.push(7 + this.nicks.length * 7);
        if (this.pt >= dur) { this.ph = 'done'; this.busy = false; return 'end'; }
        break;
      }
      default: break;
    }
    return null;
  }
}
