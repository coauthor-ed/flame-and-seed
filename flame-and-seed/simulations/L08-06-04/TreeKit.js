/**
 * TreeKit - the filing cabinet, the animals, the tree of descent and the virus
 * card for lesson 08-06-04 (BuildTheTreeScene, presets -habitat and -virus).
 * Not a scene: no scene class here. Exports the case table, the layout, the
 * drawings and the two models the scenes drive (Filing, VirusRun).
 *
 * Colours are theme tokens only (c.<key> with mix / lighten / darken).
 * Labels are chips: the why stays in the slide markdown.
 */
import {
  pill, popAt, rr, ellipse, blob, font, mix, lighten, darken, alpha, sparkle,
} from '../shared/StoryKit.js';

// -- The lesson's data --------------------------------------------------------

/** The four habitat drawers the Lens names, top to bottom. */
export const DRAWERS = [
  { id: 'sea', label: 'sea', holds: 'fish' },
  { id: 'air', label: 'air', holds: 'birds' },
  { id: 'land', label: 'land', holds: 'land beasts' },
  { id: 'under', label: 'underground', holds: 'rooted life' },
];

/** The animal cards a learner can file. home = the drawer a habitat filing gives it. */
export const CARDS = {
  whale: { id: 'whale', label: 'whale', home: 'sea' },
  bat: { id: 'bat', label: 'bat', home: 'air' },
  penguin: { id: 'penguin', label: 'penguin', home: 'sea' },
};

/**
 * One filing = one case: what the drawer says, what the animal is, and whether
 * the prediction held. The order of the keys below is the order of the rows.
 * `say` is the filing's prediction, `is` the truth; a hit means they agree.
 */
export const CASES = {
  'whale/sea': {
    card: 'whale', filing: 'sea', filingLabel: 'sea', holds: 'fish',
    rows: [
      { f: 'breathing', say: 'gills', is: 'lungs', hit: false },
      { f: 'young', say: 'eggs', is: 'milk', hit: false },
      { f: 'skeleton', say: 'bony fin', is: 'a hand', hit: false },
      { f: 'blood', say: 'cold', is: 'warm', hit: false },
      { f: 'tail', say: 'sideways', is: 'up-down', hit: false },
    ],
  },
  'bat/air': {
    card: 'bat', filing: 'air', filingLabel: 'air', holds: 'birds',
    rows: [
      { f: 'breathing', say: 'lungs', is: 'lungs', hit: true },
      { f: 'skeleton', say: 'a bony wing', is: 'a hand for a wing', hit: false },
      { f: 'milk', say: 'none', is: 'milk', hit: false },
      { f: 'teeth', say: 'a beak', is: 'teeth', hit: false },
    ],
  },
  'penguin/sea': {
    card: 'penguin', filing: 'sea', filingLabel: 'sea', holds: 'fish',
    rows: [
      { f: 'breathing', say: 'gills', is: 'lungs', hit: false },
      { f: 'young', say: 'eggs', is: 'eggs', hit: true },
      { f: 'blood', say: 'cold blood', is: 'warm blood', hit: false },
      { f: 'skeleton', say: 'a bony fin', is: 'a bony flipper', hit: false },
    ],
    // Two hits, and the sea filing cannot say why either one holds: a penguin
    // lays eggs and is fish-shaped, and neither follows from living in water.
    shapeHit: 'the shape fits',
  },
  'whale/family': {
    card: 'whale', filing: 'family', filingLabel: 'mammal', holds: 'mammals',
    rows: [
      { f: 'breathing', say: 'lungs', is: 'lungs', hit: true },
      { f: 'young', say: 'milk', is: 'milk', hit: true },
      { f: 'skeleton', say: 'finger bones', is: 'a hand', hit: true },
      { f: 'blood', say: 'warm', is: 'warm', hit: true },
      { f: 'tail', say: 'up-down', is: 'up-down', hit: true },
    ],
  },
};

export const CASE_KEYS = Object.keys(CASES);
export const caseIndex = (key) => Math.max(0, CASE_KEYS.indexOf(key));
export const hitsOf = (def) => def.rows.filter((r) => r.hit).length;

/** The three keys the virus panel offers, in the slide's order. */
export const VKEYS = [
  { id: 'cell', label: 'by cell type', say: 'a cell of its own', result: 'no cell' },
  { id: 'metab', label: 'by metabolism', say: 'a fire of its own', result: 'no fire' },
  { id: 'tape', label: 'by tape', say: 'one family of tapes', result: 'many origins' },
];

// -- Layout: one fixed slot per piece of text, so nothing ever overlaps ------

export const L = {
  stateY: 26,           // state chip (left) and the run tallies (right)
  titleY: 58,           // one title chip per case, by case index
  worldTop: 84,         // cabinet strip / tree panel
  worldBot: 262,        // animals stand on the shelf here
  cardY: 288,           // the check card
  rowPitch: 28,
  hintY: 496,           // one hint chip per phase
  colW: 322,            // a case column inside the card
  caseX: [16, 346],     // column left edges (two cases on one beat)
  caseSlotX: [16, 175, 334, 493],   // title chip left edges, by case index
  tallyX: [664, 524, 384],           // tally chip RIGHT edges, by run index
  hintX: [140, 340, 530],            // hint chip centres, by phase slot
  animX: [228, 170, 286, 400],       // where each animal stands, by case index
};

// -- Small marks -------------------------------------------------------------

/** A filled disc with a tick, a cross or a question mark, drawn not typed. */
export function mark(ctx, c, x, y, r, kind) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = kind === 'yes' ? c.good : kind === 'no' ? c.bad : c.labelMuted;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'yes') {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.42, y + r * 0.02);
    ctx.lineTo(x - r * 0.1, y + r * 0.34);
    ctx.lineTo(x + r * 0.44, y - r * 0.34);
    ctx.stroke();
  } else if (kind === 'no') {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.36, y - r * 0.36);
    ctx.lineTo(x + r * 0.36, y + r * 0.36);
    ctx.moveTo(x + r * 0.36, y - r * 0.36);
    ctx.lineTo(x - r * 0.36, y + r * 0.36);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y - r * 0.12, r * 0.42, Math.PI * 0.85, Math.PI * 2.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y + r * 0.42, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
}

/** A small coloured dot: which filing a record belongs to. */
export function dot(ctx, c, x, y, col, r = 7) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
}

// -- The animals -------------------------------------------------------------
// Each is drawn around (x, y): y is the ground line the animal stands on.

export function drawWhale(ctx, c, x, y, s = 1, o = {}) {
  const col = o.col || c.s1;
  const t = o.t || 0;
  const ph = o.ph || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // spout: three drops, rising while the model is doing something
  for (let i = 0; i < 3; i++) {
    let u = ((o.spout ?? 1) * 2.2 - i * 0.22 + t * 0.55) % 1;
    if (u < 0) u += 1;
    if (u > 0.8) continue;
    ctx.globalAlpha = 1 - u;
    ctx.beginPath();
    ctx.arc(24 + (i - 1) * 11 + (1 - u) * 6, -34 - u * 52, 6 - u * 2.6, 0, Math.PI * 2);
    ctx.fillStyle = c.glass;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // tail flukes
  const fluke = () => {
    ctx.beginPath();
    ctx.moveTo(-44, -10);
    ctx.quadraticCurveTo(-70, -32, -92, -26);
    ctx.quadraticCurveTo(-80, -6, -62, -1);
    ctx.quadraticCurveTo(-80, 6, -90, 24);
    ctx.quadraticCurveTo(-66, 28, -44, 10);
    ctx.closePath();
  };
  fluke();
  ctx.fillStyle = darken(col, 0.4);
  ctx.save(); ctx.translate(0, 7); ctx.fill(); ctx.restore();
  fluke();
  ctx.fillStyle = col;
  ctx.fill();
  // body: cushion, then flat
  blob(ctx, -2, 8, 66, 31, 8, 0.035, ph + t * 1.4);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  blob(ctx, -2, 0, 66, 31, 8, 0.035, ph + t * 1.4);
  ctx.fillStyle = col;
  ctx.fill();
  // pale belly and throat
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-2, 0, 66, 31, 0, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.lineTo(-2, 31);
  ctx.closePath();
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.restore();
  // back highlight
  ellipse(ctx, -6, -19, 34, 7, -0.1);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  // flipper, with the hand bones when the skeleton row is the evidence
  ellipse(ctx, 6, 16, 22, 9, 0.34);
  ctx.fillStyle = darken(col, 0.28);
  ctx.fill();
  if (o.bones) {
    ctx.strokeStyle = lighten(col, 0.8);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(15 + k * 2, 18);
      ctx.lineTo(22 + k * 8, 11 + k * 2);
      ctx.stroke();
    }
  }
  // throat grooves
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 2;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.moveTo(48 - k * 4, 6 + k * 6);
    ctx.lineTo(20 - k * 3, 12 + k * 5);
    ctx.stroke();
  }
  // the long mouth line
  ctx.beginPath();
  ctx.moveTo(62, 4);
  ctx.quadraticCurveTo(44, 16, 20, 15);
  ctx.strokeStyle = darken(col, 0.6);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  // face
  ellipse(ctx, 44, -13, 7.5, 8);
  ctx.fillStyle = c.label;
  ctx.fill();
  ellipse(ctx, 46, -13, 3.6, 4);
  ctx.fillStyle = darken(col, 0.8);
  ctx.fill();
  sparkle(ctx, 47, -15, 1.7, c.label);
  // blowhole
  ctx.beginPath();
  ctx.moveTo(18, -29);
  ctx.quadraticCurveTo(26, -36, 32, -28);
  ctx.strokeStyle = darken(col, 0.55);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

export function drawFish(ctx, c, x, y, s = 1, o = {}) {
  const col = o.col || c.s8;
  const t = o.t || 0;
  const ph = o.ph || 1.1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const tail = () => {
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(-50, -20);
    ctx.quadraticCurveTo(-42, 0, -50, 20);
    ctx.closePath();
  };
  tail();
  ctx.fillStyle = darken(col, 0.35);
  ctx.save(); ctx.translate(0, 5); ctx.fill(); ctx.restore();
  tail();
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, 0, 5, 38, 19);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, 0, 0, 38, 19);
  ctx.fillStyle = col;
  ctx.fill();
  // dorsal + tail-top fin
  ctx.beginPath();
  ctx.moveTo(-6, -17);
  ctx.quadraticCurveTo(2, -34, 14, -15);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.2);
  ctx.fill();
  ellipse(ctx, -4, -7, 20, 6, -0.2);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // pectoral fin, rayed when the skeleton row is the evidence
  ellipse(ctx, 4, 8, 14, 6, 0.35);
  ctx.fillStyle = darken(col, 0.22);
  ctx.fill();
  if (o.bones) {
    ctx.strokeStyle = lighten(col, 0.75);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(2 + k * 3, 8);
      ctx.lineTo(9 + k * 5, 4 + k * 2);
      ctx.stroke();
    }
  }
  // gills and face
  ctx.beginPath();
  ctx.arc(12, -2, 9, -1.1, 1.1);
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, 24, -5, 6, 6.5);
  ctx.fillStyle = c.label;
  ctx.fill();
  ellipse(ctx, 25.5, -5, 3, 3.4);
  ctx.fillStyle = darken(col, 0.75);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(30, 3, 7, 0.05 * Math.PI, 0.7 * Math.PI);
  ctx.strokeStyle = darken(col, 0.55);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
  void t; void ph;
}

export function drawBat(ctx, c, x, y, s = 1, o = {}) {
  const col = o.col || c.s5;
  const t = o.t || 0;
  const flap = o.flap ?? Math.sin(t * 2.2) * 0.1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const sgn of [-1, 1]) {
    ctx.save();
    ctx.translate(0, -18);
    ctx.rotate(sgn * flap);
    const wing = () => {
      ctx.beginPath();
      ctx.moveTo(sgn * 6, 0);
      ctx.quadraticCurveTo(sgn * 34, -26, sgn * 66, -12);
      ctx.quadraticCurveTo(sgn * 48, -2, sgn * 60, 10);
      ctx.quadraticCurveTo(sgn * 36, 10, sgn * 6, 8);
      ctx.closePath();
    };
    wing();
    ctx.fillStyle = darken(col, 0.4);
    ctx.save(); ctx.translate(0, 5); ctx.fill(); ctx.restore();
    wing();
    ctx.fillStyle = darken(col, 0.15);
    ctx.fill();
    ctx.strokeStyle = darken(col, 0.45);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(sgn * 6, 1);
      ctx.lineTo(sgn * (14 + k * 15), -14 + k * 7);
      ctx.stroke();
    }
    ctx.restore();
  }
  ellipse(ctx, 0, 5, 14, 24);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, 0, 0, 14, 24);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -4, -10, 6, 4, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * 4, -20);
    ctx.quadraticCurveTo(sgn * 12, -40, sgn * 14, -20);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.1);
    ctx.fill();
  }
  for (const sgn of [-1, 1]) {
    ellipse(ctx, sgn * 5.5, -6, 3.4, 4);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, sgn * 5.5, -6, 1.7, 2);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 2, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.6);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export function drawBird(ctx, c, x, y, s = 1, o = {}) {
  const col = o.col || c.s2;
  const t = o.t || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const sgn of [-1, 1]) {
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sgn * 5, -14);
    ctx.lineTo(sgn * 5, -2);
    ctx.moveTo(sgn * 5, -2);
    ctx.lineTo(sgn * 11, 0);
    ctx.stroke();
  }
  // tail feathers
  ctx.beginPath();
  ctx.moveTo(-20, -18);
  ctx.lineTo(-46, -30);
  ctx.lineTo(-43, -14);
  ctx.lineTo(-46, -4);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.25);
  ctx.fill();
  ellipse(ctx, 0, -17, 27, 17);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, 0, -22, 27, 17);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -4, -24, 15, 9, -0.25);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
  ellipse(ctx, 13, -44, 13, 12);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, 13, -48, 13, 12);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(25, -50);
  ctx.lineTo(40, -45);
  ctx.lineTo(25, -41);
  ctx.closePath();
  ctx.fillStyle = c.flame;
  ctx.fill();
  ellipse(ctx, 16, -51, 4.2, 4.6);
  ctx.fillStyle = c.label;
  ctx.fill();
  ellipse(ctx, 17, -51, 2.1, 2.3);
  ctx.fillStyle = darken(col, 0.8);
  ctx.fill();
  sparkle(ctx, 17.8, -52.4, 1.2, c.label);
  ctx.restore();
  void t;
}

export function drawPenguin(ctx, c, x, y, s = 1, o = {}) {
  const col = o.col || c.waste;
  const t = o.t || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ellipse(ctx, 0, 10, 24, 40);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, 0, 4, 24, 40);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, 0, 8, 15, 30);
  ctx.fillStyle = lighten(col, 0.72);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, sgn * 24, 4 + Math.sin(t * 2 + sgn) * 2, 8, 17, sgn * 0.25);
    ctx.fillStyle = darken(col, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sgn * 10, 40);
    ctx.lineTo(sgn * 24, 40);
    ctx.lineTo(sgn * 22, 48);
    ctx.lineTo(sgn * 9, 48);
    ctx.closePath();
    ctx.fillStyle = c.flame;
    ctx.fill();
  }
  ellipse(ctx, 0, -34, 19, 17);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, 0, -39, 19, 17);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, 0, -35, 12, 11);
  ctx.fillStyle = lighten(col, 0.72);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, -37);
  ctx.lineTo(6, -37);
  ctx.lineTo(0, -28);
  ctx.closePath();
  ctx.fillStyle = c.warning;
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, sgn * 7, -44, 4, 4.4);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, sgn * 7, -44, 2, 2.2);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCow(ctx, c, x, y, s = 1, o = {}) {
  const col = o.col || c.s6;
  const t = o.t || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // tail
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-42, -38);
  ctx.quadraticCurveTo(-54, -30, -50, -20);
  ctx.stroke();
  for (const sgn of [-1, 1]) {
    for (const k of [0, 1]) {
      const lx = sgn * (16 + k * 18);
      rr(ctx, lx - 5, -30, 10, 30, 5);
      ctx.fillStyle = darken(col, 0.4);
      ctx.fill();
      rr(ctx, lx - 5, -34, 10, 30, 5);
      ctx.fillStyle = darken(col, 0.1);
      ctx.fill();
      rr(ctx, lx - 6, -8, 12, 10, 4);
      ctx.fillStyle = darken(col, 0.6);
      ctx.fill();
    }
  }
  ellipse(ctx, 0, -30, 45, 24);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, 0, -35, 45, 24);
  ctx.fillStyle = col;
  ctx.fill();
  for (const [px, py, k] of [[-18, -42, 11], [8, -28, 9], [28, -46, 7]]) {
    ellipse(ctx, px, py, k, k * 0.7, 0.4);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
  }
  ellipse(ctx, 40, -48, 21, 18);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, 40, -53, 21, 18);
  ctx.fillStyle = lighten(col, 0.22);
  ctx.fill();
  ellipse(ctx, 51, -47, 12, 8);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, 40 + sgn * 15, -62, 7, 4, sgn * 0.5);
    ctx.fillStyle = darken(col, 0.2);
    ctx.fill();
    ellipse(ctx, 44, -68, 5, 3, -0.3);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, 45, -68, 2.4, 1.5);
    ctx.fillStyle = darken(col, 0.85);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(50, -50, 4, 0.1 * Math.PI, 0.7 * Math.PI);
  ctx.strokeStyle = darken(col, 0.55);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
  void t;
}

// -- The virus and the cell ---------------------------------------------------

/** A tape: one squiggle, or two with rungs. */
export function drawTape(ctx, c, x, y, w, strand, t) {
  const n = strand === 2 ? 2 : 1;
  const yoff = n === 2 ? 7 : 0;
  ctx.save();
  ctx.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 26; i++) {
      const u = i / 26;
      const px = x - w / 2 + u * w;
      const py = y + (k ? yoff : -yoff) + Math.sin(u * Math.PI * 4 + t * 2 + k * 1.2) * 4.5;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.strokeStyle = k ? c.s7 : c.warning;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (n === 2) {
    ctx.strokeStyle = darken(c.s7, 0.3);
    ctx.lineWidth = 2.5;
    for (let i = 1; i < 9; i++) {
      const u = i / 9;
      const px = x - w / 2 + u * w;
      ctx.beginPath();
      ctx.moveTo(px, y - yoff + Math.sin(u * Math.PI * 4 + t * 2) * 4.5);
      ctx.lineTo(px, y + yoff + Math.sin(u * Math.PI * 4 + t * 2 + 1.2) * 4.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A virus: a protein coat with spikes, a tape inside, and eyes when it is big. */
export function drawVirus(ctx, c, x, y, r, t, o = {}) {
  const col = o.col || c.s4;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = Math.max(3, r * 0.15);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
    ctx.lineTo(Math.cos(a) * r * (1.16 + 0.04 * Math.sin(t * 3 + i)), Math.sin(a) * r * (1.16 + 0.04 * Math.sin(t * 3 + i)));
    ctx.stroke();
  }
  const coat = (k) => {
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const px = Math.cos(a) * r * k, py = Math.sin(a) * r * k;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  };
  coat(1);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  coat(0.94);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.34, -r * 0.4, r * 0.24, r * 0.13, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ctx.save();
  ctx.rotate(-0.12);
  drawTape(ctx, c, 0, 0, r * 1.1, o.strand ?? 1, t);
  ctx.restore();
  if (r >= 15) {
    for (const sgn of [-1, 1]) {
      ellipse(ctx, sgn * r * 0.34, -r * 0.62, r * 0.14, r * 0.16);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, sgn * r * 0.34, -r * 0.62, r * 0.07, r * 0.08);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, -r * 0.22);
    ctx.lineTo(r * 0.14, -r * 0.22);
    ctx.strokeStyle = darken(col, 0.6);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/** A cell: a wall with a pore, cytoplasm, a nucleus, drifting ribosomes. */
export function drawCell(ctx, c, x, y, r, t, o = {}) {
  const wall = c.s3;
  const gap = o.open ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(wall, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(wall, c.bgSurface, 0.45);
  ctx.fill();
  ctx.beginPath();
  if (gap > 0.01) {
    const g = gap * 0.5;
    ctx.arc(0, 0, r, -g, Math.PI * 2 - g);
    ctx.moveTo(r * Math.cos(-g), r * Math.sin(-g));
    ctx.arc(0, 0, r, Math.PI * 2 - g, -g);
    ctx.closePath();
  } else {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  }
  ctx.strokeStyle = wall;
  ctx.lineWidth = 7;
  ctx.stroke();
  ellipse(ctx, -r * 0.2, r * 0.16, r * 0.3, r * 0.26);
  ctx.fillStyle = darken(wall, 0.22);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = t * 0.5 + (i / 5) * Math.PI * 2;
    const rr2 = r * 0.66;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rr2, Math.sin(a) * rr2, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(wall, 0.3);
    ctx.fill();
  }
  ctx.restore();
}

// -- The filing cabinet and the tree -----------------------------------------

/** The four habitat drawers, as a cabinet seen from the front. The active one is pulled out. */
export function drawCabinet(ctx, c, o = {}) {
  const y0 = L.worldTop, h = 46;
  DRAWERS.forEach((d, i) => {
    const r = drawerRect(i, o.active === d.id);
    const x = r.x, y = r.y;
    const locked = o.home && o.home !== d.id;
    rr(ctx, x, y + 5, r.w, h, 8);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, x, y, r.w, h, 8);
    ctx.fillStyle = locked ? mix(c.bgSurface, c.bgDeep, 0.45) : c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = o.active === d.id ? c.accent : alpha(c.stroke, 0.8);
    ctx.lineWidth = o.active === d.id ? 3 : 2;
    ctx.stroke();
    // handle above the label, so the label reads first
    rr(ctx, x + r.w / 2 - 24, y + 9, 48, 9, 4.5);
    ctx.fillStyle = locked ? alpha(c.stroke, 0.45) : darken(c.accent, 0.1);
    ctx.fill();
    pill(ctx, c, d.label, x + r.w / 2, y + 32, {
      bg: o.active === d.id ? c.accent : c.labelMuted, size: 14, alpha: locked ? 0.55 : 1,
    });
  });
}

/** Where a drawer front sits, for hit-testing. */
export function drawerRect(i, open) {
  const w = 152, gap = 12;
  return { x: L.caseSlotX[0] + i * (w + gap), y: L.worldTop + (open ? 12 : 0), w, h: 46 };
}

/**
 * A small tree of descent: one root, a tapered trunk, three branches, one tip
 * dot each. o: { highlight, whale (0..1 onto the mammal branch), t, scatter }.
 * Returns the tip points so the scene can put the animals and labels on them.
 */
export function drawTree(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const rootX = x + w / 2, rootY = y + h - 26;
  const splitY = y + h * 0.50;
  const tips = [
    { id: 'mammals', tx: x + w * 0.24, ty: y + h * 0.26 },
    { id: 'birds', tx: x + w * 0.5, ty: y + h * 0.05 },
    { id: 'fish', tx: x + w * 0.78, ty: y + h * 0.26 },
  ];
  const limb = (k) => {
    ctx.beginPath();
    ctx.moveTo(rootX - 13 * k, rootY);
    ctx.lineTo(rootX - 6 * k, splitY);
    ctx.lineTo(rootX + 6 * k, splitY);
    ctx.lineTo(rootX + 13 * k, rootY);
    ctx.closePath();
  };
  for (const t of tips) {
    ctx.beginPath();
    ctx.moveTo(rootX, splitY);
    ctx.quadraticCurveTo((rootX + t.tx) / 2, splitY - 4, t.tx, t.ty);
    ctx.lineWidth = 4;
    ctx.strokeStyle = darken(c.mold, 0.4);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.mold;
    ctx.stroke();
  }
  limb(1.08);
  ctx.fillStyle = darken(c.mold, 0.4);
  ctx.fill();
  limb(1);
  ctx.fillStyle = c.mold;
  ctx.fill();
  // the root: the tape every branch is drawn from
  ctx.beginPath();
  ctx.ellipse(rootX, rootY + 5, 20, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.mold, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(rootX, rootY, 20, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.s4, c.mold, 0.35);
  ctx.fill();
  pill(ctx, c, 'the tape', rootX, rootY + 22, { bg: c.s4, size: 14 });
  for (const t of tips) {
    const hot = o.highlight === t.id;
    ctx.beginPath();
    ctx.arc(t.tx, t.ty + 3, 7, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.mold, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(t.tx, t.ty, 7, 0, Math.PI * 2);
    ctx.fillStyle = hot ? c.accent : c.good;
    ctx.fill();
  }
  if (o.scatter) {
    const spots = [[x + w * 0.36, y + h * 0.62], [x + w * 0.64, y + h * 0.16], [x + w * 0.13, y + h * 0.14]];
    spots.forEach((p, i) => {
      ctx.globalAlpha = 0.35 + 0.65 * o.scatter;
      drawVirus(ctx, c, p[0], p[1], 11, (o.t || 0) + i, { strand: i === 1 ? 2 : 1 });
      ctx.globalAlpha = 1;
    });
  }
  return { tips, rootX, rootY, splitY };
}

// -- The check card ----------------------------------------------------------

/**
 * One case's rows inside the card at (x, cardY), w wide. shown: how many rows
 * have been marked so far.
 */
export function drawRows(ctx, c, x, cardY, w, def, shown, o = {}) {
  const n = def.rows.length;
  for (let i = 0; i < n; i++) {
    const r = def.rows[i];
    const ry = cardY + 40 + i * L.rowPitch;
    const done = i < shown;
    rr(ctx, x, ry - 13, w, 26, 8);
    ctx.fillStyle = i % 2 ? mix(c.raised, c.bgSurface, 0.5) : c.raised;
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.f, x + 12, ry);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(r.say, x + 96, ry);
    const ax = x + w - 40;
    const chx = Math.min(x + 96 + ctx.measureText(r.say).width + 14, ax - 50);
    ctx.save();
    ctx.strokeStyle = done ? (r.hit ? c.good : c.bad) : c.stroke;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(chx - 4, ry - 6);
    ctx.lineTo(chx + 4, ry);
    ctx.lineTo(chx - 4, ry + 6);
    ctx.stroke();
    ctx.restore();
    if (done) {
      pill(ctx, c, r.is, ax, ry, { bg: r.hit ? c.good : c.bad, size: 14, align: 'right' });
      mark(ctx, c, x + w - 22, ry, 10, r.hit ? 'yes' : 'no');
    } else {
      mark(ctx, c, x + w - 22, ry, 10, 'open');
    }
  }
  if (def.shapeHit && shown >= n) {
    const q = popAt(o.age ?? 1, 0.2);
    pill(ctx, c, def.shapeHit, x + w / 2, cardY + 40 + n * L.rowPitch, { bg: c.good, size: 14, ...(q || {}) });
  }
}

/** Empty slots: a filing that has not been checked yet. */
export function drawSlots(ctx, c, x, cardY, w, def) {
  for (let i = 0; i < def.rows.length; i++) {
    const ry = cardY + 40 + i * L.rowPitch;
    rr(ctx, x, ry - 13, w, 26, 8);
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.rows[i].f, x + 12, ry);
    ctx.fillStyle = alpha(c.labelMuted, 0.75);
    ctx.font = font(c, 700, 14);
    ctx.fillText(def.rows[i].say, x + 96, ry);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.fillText('?', x + w - 24, ry);
  }
}

/** The header above one case's column: where the predictions come from. */
export function filingHead(def) {
  return def.filing === 'family' ? 'the mammal branch predicts' : `the ${def.filingLabel} drawer predicts`;
}

// -- Models ------------------------------------------------------------------

export const ROW_S = 0.42;     // seconds between one row's mark and the next
export const FLY_S = 0.95;     // the whale's flight onto the mammal branch

/**
 * One learner's filing: which card is in which drawer, what the drawer says, and
 * the check that marks each row. No randomness: the outcome is the case's data.
 */
export class Filing {
  constructor() { this.reset(); }

  reset() {
    this.key = null;
    this.phase = 'idle';       // idle | flying | predict | checking | done
    this.shown = 0;
    this.age = 0;
    this.flyT = 0;
    this.runs = [];            // [{ key, hits, total }]
    this.tap = null;           // a wrong tap: { text, x, y, t }
  }

  get def() { return this.key ? CASES[this.key] : null; }
  get n() { return this.def ? this.def.rows.length : 0; }
  get hits() { return this.def ? hitsOf(this.def) : 0; }
  get busy() { return this.phase === 'checking' || this.phase === 'flying'; }
  get allHit() { return !!this.def && this.hits === this.n; }

  /** Put a card into a filing. fly: the card walks from the sea drawer to the mammal branch. */
  file(key, fly) {
    if (!CASES[key] || this.phase === 'checking') return false;
    this.key = key;
    this.shown = 0;
    this.age = 0;
    this.flyT = 0;
    this.phase = fly ? 'flying' : 'predict';
    return true;
  }

  check() {
    if (this.phase !== 'predict' || !this.def) return false;
    this.phase = 'checking';
    this.age = 0;
    this.shown = 0;
    return true;
  }

  miss(x, y) { this.tap = { text: 'not its home', x, y, t: 0 }; }

  step(d) {
    if (this.tap) {
      this.tap.t += d;
      if (this.tap.t > 2.6) this.tap = null;
    }
    if (this.phase === 'flying') {
      this.flyT += d;
      if (this.flyT >= FLY_S) { this.phase = 'predict'; this.flyT = FLY_S; return 'landed'; }
      return null;
    }
    if (this.phase !== 'checking') return null;
    this.age += d;
    this.shown = Math.min(this.n, Math.floor(this.age / ROW_S));
    if (this.age >= this.n * ROW_S + 0.4) {
      this.phase = 'done';
      this.shown = this.n;
      if (!this.runs.some((r) => r.key === this.key)) this.runs.push({ key: this.key, hits: this.hits, total: this.n });
      return 'checked';
    }
    return null;
  }
}

export const BORROW = { dock: 1.2, in: 2.4, make: 4.6, out: 6.2, done: 6.5 };
export const MADE = 4;

/**
 * The virus borrowing a cell: it reaches the wall, its tape goes in, the cell's
 * machines build four coats, and the coats go out again. One scripted run.
 */
export class VirusRun {
  constructor() { this.reset(); }

  reset() { this.t = 0; this.on = false; this.made = 0; this.everDone = false; }

  start() { this.reset(); this.on = true; }

  step(d) {
    if (!this.on) return null;
    this.t += d;
    this.made = Math.max(0, Math.min(MADE, Math.floor((this.t - BORROW.in) / ((BORROW.make - BORROW.in) / MADE))));
    if (this.t >= BORROW.done) {
      this.on = false;
      this.made = MADE;
      this.everDone = true;
      return 'done';
    }
    return null;
  }

  /** 0..1: the coat's travel from outside the cell to its pore. */
  get dockK() { return Math.max(0, Math.min(1, this.t / BORROW.dock)); }
  /** 0..1: the tape's travel into the cytoplasm. */
  get inK() { return Math.max(0, Math.min(1, (this.t - BORROW.dock) / (BORROW.in - BORROW.dock))); }
  /** 0..1: the new coats leaving. */
  get outK() { return Math.max(0, Math.min(1, (this.t - BORROW.make) / (BORROW.out - BORROW.make))); }
  /** How many of the cell's five lends have been shown, 0..5. */
  get lends() {
    if (this.t < BORROW.in) return 0;
    if (this.t < BORROW.make) return Math.max(1, Math.floor((this.t - BORROW.in) / 0.55) + 1);
    return MADE + 1;
  }
  get busy() { return this.on; }
}

