/**
 * AminoKit - the twenty amino acids of L04-05-01 (Paneer). One shared family:
 *   AMINO        the twenty beads, each a one-letter code, a name, a class and
 *                how long its side chain is; two carry sulphur.
 *   drawBead     a bead character: one flat body, a cushion shade, a highlight,
 *                eyes and a mouth, and a flap over the side chain.
 *   drawSideChain the one thing that differs: the real number of carbons, a
 *                ring drawn as a ring where there is one, ending in a
 *                hydrocarbon tail, a hydroxyl, an amine (+) or a carboxyl (-).
 *   drawRig*     the three bench tests: a water bath, a charged plate, an oil drop.
 *   drawBin      a personality bin with a count.
 *   BeadBench    the observe scene's model: pick, test x3, sort into a bin, lift flaps.
 *   Curdle       milk plus a nimbu: charges change, chains clump, paneer.
 * Not a scene: no class here. Re-exports StoryKit for the scenes beside it.
 */
import {
  W, H, alpha, mix, darken, lighten, rr, ellipse, font, pill, mulberry32, outBack, drawWall, drawShelf,
} from '../shared/StoryKit.js';

export * from '../shared/StoryKit.js';

// -- The twenty ---------------------------------------------------------------

/** The four side-chain personalities, with the counts the lesson gives. */
export const CLASSES = [
  { id: 'oily', label: 'oily', col: 's2', n: 8, sub: 'hydrocarbon' },
  { id: 'polar', label: 'polar', col: 's3', n: 7, sub: 'happy in water' },
  { id: 'plus', label: 'plus', col: 's6', n: 3, sub: 'extra amine' },
  { id: 'minus', label: 'minus', col: 's1', n: 2, sub: 'extra carboxyl' },
];

/**
 * The twenty, in a deliberately mixed order so the tray never shows one
 * personality in a block. n = carbons in the side chain, counted the way the
 * card counts them: every carbon of the R group, ring carbons included, and
 * none from the core. carries = what that one side chain actually carries,
 * because the class label is a summary and the card is about this bead.
 * ring = the ring it is drawn as, if it has one. S = carries sulphur.
 * Counts: oily 8, polar 7, plus 3, minus 2.
 */
export const AMINO = [
  { code: 'A', name: 'alanine', cls: 'oily', n: 1, carries: 'a hydrocarbon tail' },
  { code: 'S', name: 'serine', cls: 'polar', n: 1, carries: 'a hydroxyl, -OH' },
  { code: 'K', name: 'lysine', cls: 'plus', n: 4, carries: 'an extra amine' },
  { code: 'V', name: 'valine', cls: 'oily', n: 3, carries: 'a hydrocarbon tail' },
  { code: 'D', name: 'aspartate', cls: 'minus', n: 2, carries: 'an extra carboxyl' },
  { code: 'G', name: 'glycine', cls: 'polar', n: 0, carries: 'a lone hydrogen' },
  { code: 'M', name: 'methionine', cls: 'oily', n: 3, S: true, carries: 'a hydrocarbon tail' },
  { code: 'R', name: 'arginine', cls: 'plus', n: 4, carries: 'a chain to an extra amine' },
  { code: 'T', name: 'threonine', cls: 'polar', n: 2, carries: 'a hydroxyl, -OH' },
  { code: 'I', name: 'isoleucine', cls: 'oily', n: 4, carries: 'a hydrocarbon tail' },
  { code: 'E', name: 'glutamate', cls: 'minus', n: 3, carries: 'a chain to an extra carboxyl' },
  { code: 'C', name: 'cysteine', cls: 'polar', n: 1, S: true, carries: 'a thiol, -SH' },
  { code: 'L', name: 'leucine', cls: 'oily', n: 4, carries: 'a hydrocarbon tail' },
  { code: 'H', name: 'histidine', cls: 'plus', n: 4, carries: 'a ring with a nitrogen' },
  { code: 'Y', name: 'tyrosine', cls: 'polar', n: 7, ring: 'benzene', carries: 'a ring of six, and an -OH' },
  { code: 'F', name: 'phenylalanine', cls: 'oily', n: 7, ring: 'benzene', carries: 'a flat ring of six carbons' },
  { code: 'N', name: 'asparagine', cls: 'polar', n: 2, carries: 'an amide, -CONH2' },
  { code: 'W', name: 'tryptophan', cls: 'oily', n: 9, ring: 'indole', carries: 'a flat ring and a five ring' },
  { code: 'Q', name: 'glutamine', cls: 'polar', n: 3, carries: 'an amide, -CONH2' },
  { code: 'P', name: 'proline', cls: 'oily', n: 3, carries: 'a chain of three carbons' },
];

export const AMINO_BY = Object.fromEntries(AMINO.map((a) => [a.code, a]));

export function clsOf(code) {
  return AMINO_BY[code]?.cls ?? 'oily';
}

export function classInfo(id) {
  return CLASSES.find((k) => k.id === id) ?? CLASSES[0];
}

/** The two beads that carry sulphur, by code. */
export const SULPHUR = AMINO.filter((a) => a.S).map((a) => a.code);

// -- The three tests ----------------------------------------------------------

export const TESTS = [
  { id: 'water', label: 'water bath', short: 'water' },
  { id: 'plate', label: 'charged plate', short: 'plate' },
  { id: 'oil', label: 'oil drop', short: 'oil' },
];

/** What a test does to a bead: { text, col }, col is a palette key. */
export function outcome(code, test) {
  const cl = clsOf(code);
  if (test === 'water') {
    return cl === 'oily'
      ? { text: 'squeezed out', col: 'bad', head: '-' }
      : { text: 'sinks in happily', col: 'good', head: '+' };
  }
  if (test === 'plate') {
    if (cl === 'plus') return { text: 'sticks to the - plate', col: 's6', head: '-' };
    if (cl === 'minus') return { text: 'sticks to the + plate', col: 's1', head: '+' };
    return { text: 'sticks to neither', col: 'labelMuted', head: '0' };
  }
  return cl === 'oily'
    ? { text: 'goes into the oil', col: 's2', head: '+' }
    : { text: 'stays in the water', col: 'good', head: '0' };
}

/** A one-glyph mark of a result, for the tray (no text, so it stays readable). */
export function markCol(code, test) {
  return outcome(code, test).col;
}

// -- The bead -----------------------------------------------------------------

/** Body colour of an unsorted bead: neutral, so the class is never given away. */
export function beadBody(c, col = null) {
  return col ?? mix(c.raised, c.label, 0.3);
}

function signShape(ctx, x, y, r, sign, col) {
  ctx.fillStyle = col;
  rr(ctx, x - r, y - r * 0.2, r * 2, r * 0.4, r * 0.2);
  ctx.fill();
  if (sign > 0) {
    rr(ctx, x - r * 0.2, y - r, r * 0.4, r * 2, r * 0.2);
    ctx.fill();
  }
}

/**
 * A bead character. o: {
 *   t, ph, r, col (class colour once sorted, else neutral), lift (0..1 raise),
 *   flap (0 closed -> 1 open), core (draw the four-group core), marks (array of
 *   three results or null), charge (+1 / -1 / 0), face ('happy'|'squint'|'wow'),
 *   alpha, dim
 * }
 */
export function drawBead(ctx, c, x, y, r, o = {}) {
  const t = o.t ?? 0;
  const ph = o.ph ?? 0;
  const bob = o.bob ? Math.sin(t * 1.7 + ph) * 1.6 : 0;
  const yy = y + bob - (o.lift ?? 0) * 10;
  const body = beadBody(c, o.col);
  const ink = darken(body, 0.72);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.dim) ctx.globalAlpha *= 0.5;

  // cushion, then body
  rr(ctx, x - r, yy - r + 4, r * 2, r * 2, r * 0.55);
  ctx.fillStyle = darken(body, 0.32);
  ctx.fill();
  rr(ctx, x - r, yy - r, r * 2, r * 2, r * 0.55);
  ctx.fillStyle = body;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, yy - r * 0.42, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(body, 0.5);
  ctx.fill();

  // the four groups on the central carbon, only when the bead is big enough
  if (o.core) drawCoreGroups(ctx, c, x, yy, r, { t, ph, code: o.code, chain: o.chain });

  // face
  const fr = r * 0.11;
  const squint = o.face === 'squint';
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.3, ey = yy - r * 0.02;
    if (squint) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(2, r * 0.09);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - fr, ey + fr * 0.4);
      ctx.lineTo(ex + fr, ey - fr * 0.4);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, fr, fr * 1.2);
      ctx.fillStyle = ink;
      ctx.fill();
      if (o.face === 'wow') {
        ellipse(ctx, ex + fr * 0.3, ey - fr * 0.35, fr * 0.4, fr * 0.45);
        ctx.fillStyle = lighten(body, 0.85);
        ctx.fill();
      }
    }
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (o.face === 'squint') ctx.arc(x, yy + r * 0.4, r * 0.18, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (o.face === 'wow') ellipse(ctx, x, yy + r * 0.34, r * 0.16, r * 0.16);
  else ctx.arc(x, yy + r * 0.22, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.58, yy + r * 0.22, r * 0.13, r * 0.075);
    ctx.fillStyle = alpha(lighten(body, 0.35), 0.55);
    ctx.fill();
  }

  // the flap over the side chain
  if (o.flap != null && o.flap < 1) drawFlap(ctx, c, x, yy, r, o.flap, body);

  // a charge mark, when the bead has one
  if (o.charge) signShape(ctx, x, yy - r - 7, Math.max(3.5, r * 0.26), o.charge, o.charge > 0 ? c.s6 : c.s1);

  // three test marks in a row underneath
  if (o.marks) {
    const mr = Math.max(2.6, r * 0.16);
    for (let i = 0; i < 3; i++) {
      const mx = x + (i - 1) * (mr * 3.1), my = yy + r + 8;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      if (o.marks[i]) {
        ctx.fillStyle = c[o.marks[i]] ?? c.good;
        ctx.fill();
      } else {
        ctx.strokeStyle = alpha(c.stroke, 0.9);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/**
 * The flap: a hinged lid over the side chain, hinged along the bead's lower edge.
 * open 0 = shut over the chain; open 1 = swung up and out of the way.
 */
function drawFlap(ctx, c, x, yy, r, open, body) {
  const w = r * 1.34, h = r * 0.78;
  const hy = yy + r;                     // hinged on the bead's own lower edge
  ctx.save();
  ctx.translate(x, hy);
  ctx.rotate(-open * 2.35);
  rr(ctx, -w / 2, 0, w, h + 4, 6);
  ctx.fillStyle = darken(body, 0.45);
  ctx.fill();
  rr(ctx, -w / 2, -1, w, h, 6);
  ctx.fillStyle = mix(body, c.stroke, 0.5);
  ctx.fill();
  rr(ctx, -w / 2 + 5, 4, w - 10, Math.max(2, r * 0.1), 3);
  ctx.fillStyle = lighten(body, 0.45);
  ctx.fill();
  // the hinge bar the lid swings on
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.2, r * 0.11), 0, Math.PI * 2);
  ctx.fillStyle = lighten(body, 0.6);
  ctx.fill();
  ctx.restore();
}

/** The four groups on the central carbon: H, carboxyl, amine, and the side chain slot. */
export function drawCoreGroups(ctx, c, x, y, r, o = {}) {
  const gs = r * 0.5;
  const spots = [
    { dx: 0, dy: -r - gs * 0.55, col: c.labelMuted, tag: 'H' },
    { dx: -r - gs * 0.6, dy: 0, col: c.warning, tag: 'sour' },
    { dx: r + gs * 0.6, dy: 0, col: c.s7, tag: 'base' },
    { dx: 0, dy: r + gs * 0.55, col: c.accent, tag: 'R' },
  ];
  for (const s of spots) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + s.dx, y + s.dy);
    ctx.strokeStyle = alpha(c.stroke, 0.95);
    ctx.lineWidth = 3;
    ctx.stroke();
    const px = x + s.dx, py = y + s.dy;
    rr(ctx, px - gs / 2, py - gs / 2, gs, gs, gs * 0.28);
    ctx.fillStyle = darken(s.col, 0.3);
    ctx.fill();
    rr(ctx, px - gs / 2, py - gs / 2 - 3, gs, gs, gs * 0.28);
    ctx.fillStyle = s.col;
    ctx.fill();
  }
  // the side chain itself, emerging from the fourth spot. A ring is taller than
  // the space under the bead, and a beat that draws its own larger chain says
  // so, so the core never doubles it.
  const a = AMINO_BY[o.code ?? 'V'];
  if (o.chain !== false && !a?.ring) {
    drawSideChain(ctx, c, x, y + r + gs * 0.9, r * 0.62, o.code ?? 'V', { t: o.t ?? 0, ph: o.ph ?? 0 });
  }
}

// -- The side chain: the one thing that differs -------------------------------

/**
 * A side chain, at the real length and the real shape: `n` carbons ending in a
 * hydrocarbon tail (oily), a hydroxyl (polar), an amine (plus) or a carboxyl
 * (minus). Glycine has no side chain to draw, so it gets its hydrogen. F, Y
 * and W carry a ring and are drawn as one, so a learner has seen a flat ring
 * of six carbons before the question asks them to name it; where the chain
 * joins the ring is schematic. o: { letters }
 */

/** The six carbons of a benzene ring, in units of the ring radius, 3 o'clock first. */
const RING6 = [[1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0], [-0.5, -0.866], [0.5, -0.866]];
/**
 * The indole of tryptophan: a second five-ring fused onto the edge the two
 * carbons at 3 and 5 o'clock already share. The last vertex listed is the
 * nitrogen, so the drawn ring system holds 8 carbons and 1 nitrogen.
 */
const RING5 = [[1.1691, -1.6092], [2.0827, -1.2024], [1.9781, -0.2079]];

export function drawSideChain(ctx, c, x, y, s, code, o = {}) {
  const a = AMINO_BY[code] ?? AMINO_BY.V;
  const cl = a.cls;
  const info = classInfo(cl);
  const dot = s * 0.27;
  const step = s * 0.92;
  const capR = s * 0.36;
  const rad = s * 0.58;                // the radius of a drawn ring
  const rdot = dot * 0.84;             // a ring reads as a ring, not as a heap of dots
  const carbon = mix(c.bgSurface, c.label, 0.3);
  const n = a.ring ? 1 : a.n;          // a ring hangs off the one carbon that lifts it
  const nodes = [];                    // { x, y, r, col, kind }
  const links = [];                    // [i, j] bonds, drawn before the atoms
  const node = (px, py, r, col, kind) => nodes.push({ x: px, y: py, r, col, kind });
  for (let i = 0; i < n; i++) {
    node(i * step, i % 2 ? s * 0.1 : -s * 0.1, dot, carbon, 'c');
    if (i) links.push([i - 1, i]);
  }
  if (n === 0) {
    // glycine: the side chain is one hydrogen and not a single carbon
    node(0, 0, capR, c.labelMuted, 'H');
  }
  let capAt = null;                    // the hydroxyl, the amine or the carboxyl
  if (a.ring) {
    // the chain hands over at the ring's 9 o'clock carbon
    const r0 = nodes.length;
    RING6.forEach(([u, v]) => node(step + rad + rad * u, rad * v, rdot, carbon, 'c'));
    const r6 = RING6.map((_, i) => r0 + i);
    for (let i = 1; i < 6; i++) links.push([r6[i - 1], r6[i]]);
    links.push([0, r6[3]]);
    if (a.ring === 'indole') {
      const q0 = nodes.length;
      RING5.forEach(([u, v], i) => node(
        step + rad + rad * u, rad * v, rdot, i === 2 ? c.s7 : carbon, i === 2 ? 'N' : 'c',
      ));
      const r5 = RING5.map((_, i) => q0 + i);
      links.push([r6[5], r5[0]], [r5[0], r5[1]], [r5[1], r5[2]], [r5[2], r6[0]]);
    }
    if (cl !== 'oily') {
      // tyrosine's hydroxyl sits on the ring itself, two carbons along from the
      // far side, not on the end of a chain
      const [u, v] = RING6[5];
      capAt = [step + rad + rad * u + 0.5 * capR * 0.8, rad * v - 0.866 * capR * 0.8];
      links.push([r6[5], nodes.length]);
    }
  } else if (cl !== 'oily' && n > 0) {
    capAt = [(n - 1) * step + step * 0.95, 0];
    links.push([n - 1, nodes.length]);
  }
  if (capAt) node(capAt[0], capAt[1], capR, c[info.col], 'cap');

  // centre the whole thing on (x, y)
  const xs = nodes.map((p) => p.x), ys = nodes.map((p) => p.y);
  const ox = x - (Math.min(...xs) + Math.max(...xs)) / 2;
  const oy = y - (Math.min(...ys) + Math.max(...ys)) / 2;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, s * 0.14);
  ctx.strokeStyle = alpha(c.stroke, 0.95);
  for (const [i, j] of links) {
    ctx.beginPath();
    ctx.moveTo(nodes[i].x + ox, nodes[i].y + oy);
    ctx.lineTo(nodes[j].x + ox, nodes[j].y + oy);
    ctx.stroke();
  }
  for (const p of nodes) {
    const px = p.x + ox, py = p.y + oy;
    ctx.beginPath();
    ctx.arc(px, py + 2.5, p.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(p.col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.col;
    ctx.fill();
    if (o.letters && (p.kind === 'H' || p.kind === 'N')) {
      // glycine's hydrogen, and the one nitrogen in the ring, spelled out - the
      // same rule as the hydroxyl: a letter only where the scene is spelling
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, Math.max(10, Math.round(p.r * 1.5)));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.kind, px, py + 1);
    } else if (p.kind === 'cap' && (cl === 'plus' || cl === 'minus')) {
      signShape(ctx, px, py, s * 0.2, cl === 'plus' ? 1 : -1, c.bgDeep);
    } else if (p.kind === 'cap' && o.letters) {
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, Math.max(12, Math.round(s * 0.5)));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('O', px, py + 1);
    }
  }
  if (cl === 'oily' && n > 0 && !a.ring) {
    // a plain hydrocarbon tail: nothing more to give away
    ctx.beginPath();
    ctx.arc(ox, oy + s * 0.8, dot * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = carbon;
    ctx.fill();
  }
  ctx.restore();
}

// -- The three rigs -----------------------------------------------------------

/** A water bath. o: { k } fill 0..1, { oily } beads are squeezed to the top. */
export function drawRigWater(ctx, c, x, y, w, h, o = {}) {
  const k = o.k ?? 0.8;
  ctx.save();
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.glass, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.2);
  ctx.fill();
  const iw = w - 12, ih = (h - 12) * k;
  rr(ctx, x + 6, y + 6, iw, ih, 7);
  ctx.fillStyle = c.water;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 6 + ih);
  for (let i = 0; i <= 6; i++) {
    const px = x + 6 + (iw * i) / 6;
    ctx.lineTo(px, y + 6 + ih + (i % 2 ? 1.5 : -1.5));
  }
  ctx.strokeStyle = lighten(c.water, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** A charged plate pair: + on the left, - on the right, beads drift to one. */
export function drawRigPlate(ctx, c, x, y, w, h, o = {}) {
  const gap = w * 0.42;
  const px = x + (w - gap) / 2 - 5;
  ctx.save();
  for (const [i, col] of [[0, c.s6], [1, c.s1]]) {
    const gx = px + i * (gap + 10);
    rr(ctx, gx, y + 3, 10, h, 5);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, gx, y, 10, h, 5);
    ctx.fillStyle = col;
    ctx.fill();
    signShape(ctx, gx + 5, y - 10, 5, i === 0 ? 1 : -1, col);
  }
  ctx.restore();
}

/** An oil drop floating on water. */
export function drawRigOil(ctx, c, x, y, r, o = {}) {
  const k = o.k ?? 1;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s2, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.s2, c.bgSurface, 0.15 + 0.1 * (1 - k));
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(c.s2, 0.55);
  ctx.fill();
  ctx.restore();
}

// -- Bins ---------------------------------------------------------------------

/** A personality bin. o: { label, col, count, total, hot, n } */
export function drawBin(ctx, c, x, y, w, h, o = {}) {
  const col = c[o.col ?? 's2'];
  ctx.save();
  rr(ctx, x, y + 5, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = mix(c.bgSurface, col, o.hot ? 0.3 : 0.16);
  ctx.fill();
  ctx.strokeStyle = alpha(col, 0.95);
  ctx.lineWidth = o.hot ? 4 : 3;
  ctx.stroke();
  // the shaded floor the beads stand on
  rr(ctx, x + 6, y + h - 20, w - 12, 14, 6);
  ctx.fillStyle = mix(c.bgSurface, col, 0.05);
  ctx.fill();
  // the lip
  rr(ctx, x - 6, y - 9, w + 12, 16, 8);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  rr(ctx, x - 6, y - 12, w + 12, 16, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

/** The pile of beads already in a bin, drawn as a compact stack. */
export function drawBinBeads(ctx, c, x, y, w, h, items, t) {
  const per = 7;
  items.slice(0, per).forEach((it, i) => {
    const bx = x + 16 + (i % 4) * ((w - 32) / 3);
    const by = y + 26 + Math.floor(i / 4) * 26;
    drawBead(ctx, c, bx, by, 10, {
      t, ph: i * 0.7, col: c[classInfo(it.cls).col], flap: 1, face: 'happy',
    });
  });
  if (items.length > per) {
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+${items.length - per}`, x + w - 30, y + h - 18);
  }
}

// -- The observe bench --------------------------------------------------------

/** Tray of twenty beads, 5 columns x 4 rows. Two sizes: the roomy tray for the
 *  testing beats, the tighter one for the sorting beat, where the bins need the
 *  lower half. */
export const TRAY = { x0: 72, y0: 136, dx: 56, dy: 54, cols: 5, rows: 4, r: 17 };
export const TRAY_SORT = { x0: 72, y0: 132, dx: 56, dy: 46, cols: 5, rows: 4, r: 15 };

export function trayPosOf(cfg, i) {
  return {
    x: cfg.x0 + (i % cfg.cols) * cfg.dx,
    y: cfg.y0 + Math.floor(i / cfg.cols) * cfg.dy,
  };
}

export const BINS = [
  { id: 'oily', label: 'oily', col: 's2', x: 22, y: 356, w: 148, h: 86 },
  { id: 'polar', label: 'polar', col: 's3', x: 186, y: 356, w: 148, h: 86 },
  { id: 'plus', label: 'plus', col: 's6', x: 350, y: 356, w: 148, h: 86 },
  { id: 'minus', label: 'minus', col: 's1', x: 514, y: 356, w: 148, h: 86 },
];

/**
 * The observe model. results: code -> [w, p, o] marks. placed: code -> bin id.
 * nextTest is the first bead with no marks; nextSort the first bead in no bin.
 */
export class BeadBench {
  constructor() {
    this.reset();
  }

  reset() {
    this.marks = new Map(AMINO.map((a) => [a.code, [null, null, null]]));
    this.placed = new Map();
    this.sel = 0;
    this.nextTest = 0;
    this.flaps = 0;
    this.wrongT = 0;
    this.solved = false;
    this.wrongBin = null;
  }

  testOf(i) {
    return this.marks.get(AMINO[i].code);
  }

  tested(i) {
    return this.testOf(i).every(Boolean);
  }

  testedCount() {
    let n = 0;
    for (const v of this.marks.values()) if (v.every(Boolean)) n++;
    return n;
  }

  placedCount() {
    return this.placed.size;
  }

  /** Record a test result; returns the result, and moves on when all three are in. */
  applyTest(i, testId) {
    const k = TESTS.findIndex((t) => t.id === testId);
    const code = AMINO[i].code;
    const row = this.marks.get(code);
    if (k < 0 || row[k]) return null;
    row[k] = markCol(code, testId);
    if (row.every(Boolean)) {
      while (this.nextTest < AMINO.length && this.tested(this.nextTest)) this.nextTest++;
      if (this.nextTest >= AMINO.length) this.nextTest = -1;
    }
    return outcome(code, testId);
  }

  /** The first bead still waiting for a bin. */
  nextSort() {
    for (let i = 0; i < AMINO.length; i++) if (!this.placed.has(AMINO[i].code)) return i;
    return -1;
  }

  /** Put a bead in a bin. Returns 'ok', 'wrong' or 'full'. */
  place(i, binId) {
    const code = AMINO[i].code;
    if (this.placed.has(code)) return 'full';
    if (clsOf(code) === binId) {
      this.placed.set(code, binId);
      if (this.placed.size === AMINO.length) this.solved = true;
      return 'ok';
    }
    this.wrongT = 0.7;
    this.wrongBin = binId;
    return 'wrong';
  }

  inBin(binId) {
    return AMINO.filter((a) => this.placed.get(a.code) === binId);
  }

  step(d) {
    if (this.wrongT > 0) {
      this.wrongT = Math.max(0, this.wrongT - d);
      if (this.wrongT === 0) this.wrongBin = null;
    }
  }

  busy() {
    return this.wrongT > 0;
  }
}

// -- Milk and the nimbu -------------------------------------------------------

/** The pot: a wide bowl of milk. */
export const POT = { x: 116, y: 210, w: 448, h: 232 };

/**
 * Milk plus a squeeze of nimbu. In the real world the acid hands a hydrogen
 * ion back to the minus ends, the charge that was holding the chains apart is
 * gone, chains that were repelling clump, and paneer is left. In Kabir's
 * all-oily world the white was never dispersed at all: the chains rise as a
 * grease layer and no curd forms.
 */
export class Curdle {
  constructor(o = {}) {
    this.allOily = !!o.allOily;
    this.rnd = mulberry32(o.seed ?? 19);
    this.t = 0;
    this.done = false;
    this.started = false;
    this.chains = this._build();
  }

  _build() {
    const r = this.rnd;
    const real = ['A', 'S', 'K', 'V', 'D', 'G', 'R', 'T', 'I', 'E', 'C', 'L'];
    const out = [];
    for (let i = 0; i < 8; i++) {
      const len = 4 + Math.floor(r() * 2);
      const beads = [];
      for (let j = 0; j < len; j++) {
        const code = this.allOily ? 'V' : real[Math.floor(r() * real.length)];
        beads.push({ code, charge: chargeOf(code) });
      }
      out.push({
        beads,
        x: POT.x + 70 + r() * (POT.w - 170),
        y: POT.y + 46 + r() * (POT.h - 110),
        ph: r() * 6.3,
        tx: POT.x + POT.w * (0.3 + r() * 0.4),
        ty: POT.y + POT.h * (0.4 + r() * 0.28),
      });
    }
    return out;
  }

  start() {
    this.started = true;
  }

  /** 0 -> 1 over ~3 s; the timeliest result to see is the clump. */
  step(d) {
    if (!this.started || this.done) return;
    this.t = Math.min(1, this.t + d / 3);
    if (this.t >= 1) this.done = true;
  }

  /**
   * How much of a minus bead's charge is left: 1 before the nimbu, 0 after.
   * The acid hands a hydrogen ion back to the carboxylates, so the minus ends
   * are the ones that change. A plus end is already protonated and keeps its
   * mark, which is why the pot fades the two signs at different times.
   */
  chargeK() {
    return Math.max(0, 1 - this.t / 0.3);
  }

  /** 0 spread apart, 1 clumped into the curd. */
  clumpK() {
    if (this.allOily) return Math.max(0, (this.t - 0.25) / 0.6);
    return Math.max(0, (this.t - 0.4) / 0.5);
  }

  /** In the all-oily world the chains rise to the top instead. */
  riseK() {
    if (!this.allOily) return 0;
    return Math.max(0, (this.t - 0.15) / 0.6);
  }

  /** How big the paneer block is, 0..1. Never grows in the all-oily world. */
  curdK() {
    return this.allOily ? 0 : Math.max(0, (this.t - 0.55) / 0.45);
  }

  busy() {
    return this.started && !this.done;
  }
}

export function chargeOf(code) {
  const cl = clsOf(code);
  if (cl === 'plus') return 1;
  if (cl === 'minus') return -1;
  return 0;
}

/** A nimbu, halved, with a face: the acid Ajji squeezes in. */
export function drawNimbu(ctx, c, x, y, r, o = {}) {
  const tilt = o.tilt ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.arc(0, 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s2, 0.32);
  ctx.fill();
  ellipse(ctx, 0, 0, r * 1.18, r, 0);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ellipse(ctx, -r * 0.45, -r * 0.38, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(c.s2, 0.6);
  ctx.fill();
  // the cut face
  ellipse(ctx, r * 0.72, 0, r * 0.3, r * 0.78, 0);
  ctx.fillStyle = lighten(c.s2, 0.4);
  ctx.fill();
  const ink = darken(c.s2, 0.62);
  for (const s of [-1, 1]) {
    ellipse(ctx, -r * 0.1 + s * r * 0.24, -r * 0.14, r * 0.07, r * 0.09);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-r * 0.1, r * 0.16, r * 0.2, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** Draw the pot of milk with every chain in it, at the current curdle time. */
export function drawPot(ctx, c, o = {}) {
  const cu = o.curdle;
  const t = o.t ?? 0;
  const x = POT.x, y = POT.y, w = POT.w, h = POT.h;
  const cx = x + w / 2;
  const mouthY = y + 20;                 // where the rim sits
  const ry = 16;
  const bodyTop = mouthY, bodyH = h - 22;
  const iw = w - 24, ih = bodyH - 16;

  ctx.save();
  // the pot's shadow on the bench
  ellipse(ctx, cx, y + h + 2, w / 2 + 10, 14, 0);
  ctx.fillStyle = darken(c.bgSurface, 0.45);
  ctx.fill();
  // the wall
  rr(ctx, x, bodyTop, w, bodyH, 20);
  ctx.fillStyle = darken(c.glass, 0.5);
  ctx.fill();
  rr(ctx, x, bodyTop - 4, w, bodyH, 20);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.5);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, x + 14, bodyTop + 20, 20, bodyH - 48, 10);
  ctx.fillStyle = mix(c.glass, c.label, 0.4);
  ctx.fill();
  // the milk, inside the wall
  const milk = cu.allOily ? mix(c.bgSurface, c.s2, 0.3) : lighten(mix(c.bgSurface, c.broth, 0.5), 0.3);
  ctx.save();
  rr(ctx, x + 12, bodyTop, iw, bodyH, 12);
  ctx.clip();
  ctx.fillStyle = milk;
  ctx.fillRect(x + 12, bodyTop, iw, bodyH);
  // the whey rises and clears as the curd forms
  const whey = cu.curdK();
  if (whey > 0.02) {
    ctx.fillStyle = alpha(mix(c.glass, c.s1, 0.4), 0.6 * whey);
    ctx.fillRect(x + 12, bodyTop + ih * (1 - whey * 0.78), iw, ih * whey * 0.78);
  }
  ctx.restore();
  // the mouth: the far rim, the open top, then the near lip over the milk
  ctx.beginPath();
  ctx.ellipse(cx, bodyTop - 4, (w - 24) / 2, ry, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 4;
  ctx.stroke();
  ellipse(ctx, cx, bodyTop - 4, (w - 24) / 2, ry, 0);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.2);
  ctx.fill();
  ellipse(ctx, cx, bodyTop + 2, (w - 44) / 2, ry - 6, 0);
  ctx.fillStyle = lighten(milk, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, bodyTop - 4, (w - 24) / 2, ry, 0, 0, Math.PI);
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  const k = cu.clumpK(), rise = cu.riseK();
  for (const ch of cu.chains) {
    const gx = ch.x + (ch.tx - ch.x) * k;
    const gy = ch.y + (ch.ty - ch.y) * k - rise * 74;
    const n = ch.beads.length;
    const step = 20;
    for (let i = 0; i < n; i++) {
      const b = ch.beads[i];
      const bx = gx + (i - (n - 1) / 2) * step;
      const by = gy + Math.sin(t * 2 + ch.ph + i) * 1.8;
      drawBead(ctx, c, bx, by, 9, {
        t, ph: ch.ph + i, flap: 1, bob: false,
        charge: b.charge < 0 ? b.charge * cu.chargeK() : b.charge,
        col: c[cu.allOily ? 's2' : classInfo(clsOf(b.code)).col],
        face: cu.done && cu.allOily ? 'squint' : 'happy',
      });
    }
  }
  // the grease layer in the all-oily world
  if (rise > 0.02) {
    ctx.save();
    rr(ctx, x + 12, POT.y + 20, POT.w - 24, POT.h - 22, 12);
    ctx.clip();
    ctx.fillStyle = alpha(mix(c.s2, c.bgSurface, 0.2), 0.8 * rise);
    ctx.fillRect(x + 12, POT.y + 20, POT.w - 24, 48 * rise);
    ctx.restore();
  }
  // the paneer block
  const curd = cu.curdK();
  if (curd > 0.02) {
    const bw = 96 * outBack(Math.min(1, curd)), bh = 58 * outBack(Math.min(1, curd));
    const bx = x + w * 0.5 - bw / 2, by = y + h - 34 - bh;
    ctx.save();
    rr(ctx, bx, by + 5, bw, bh, 9);
    ctx.fillStyle = darken(c.broth, 0.32);
    ctx.fill();
    rr(ctx, bx, by, bw, bh, 9);
    ctx.fillStyle = c.broth;
    ctx.fill();
    ellipse(ctx, bx + bw * 0.3, by + bh * 0.26, bw * 0.2, bh * 0.1, -0.4);
    ctx.fillStyle = lighten(c.broth, 0.5);
    ctx.fill();
    const ink = darken(c.broth, 0.55);
    for (const s of [-1, 1]) {
      ellipse(ctx, bx + bw * 0.5 + s * bw * 0.14, by + bh * 0.45, 4, 5);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(bx + bw * 0.5, by + bh * 0.58, 10, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }
}

/** Shelf and wall, so a pot scene has a floor and a kitchen behind it. */
export function drawBenchBackdrop(ctx, c) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 14, W - 14, 452);
}

/** A small charge that fades as the acid takes it away. */
export function drawChargeFade(ctx, c, x, y, r, k, sign) {
  if (k <= 0.02) return;
  ctx.save();
  ctx.globalAlpha *= k;
  signShape(ctx, x, y, r, sign, sign > 0 ? c.s6 : c.s1);
  ctx.restore();
}
