/**
 * BuildTreeKit - the family kit for L08-06-03 "From DNA": the animals and the
 * plants, each one filed into a ladder tree twice over, once from the features
 * you can see and once from the tape, plus the little critters and sprouts that
 * sit at the branch tips. Not a scene: no class export.
 *
 *   SPECIES, PLANTS      the tip tokens and their names
 *   ANIMAL_TREE, PLANT_TREE   the two topologies for each group
 *   layoutTree, drawTree, drawLeafLabel, drawSpine, drawGhostBar
 *   drawCritter, drawSprout, drawTapeStrand, movedClades, ladderLabels
 *
 * A topology is a node: { id, label, keys, kids } where a node with `keys` is an
 * internal branch and a node with a `k` is a single tip. The ladder always
 * draws the leaves in ANIMAL_ORDER, so the two trees sit on one board and only
 * the BRANCHES move between them - which is the point the Lens card makes.
 * Every moved clade comes from blk-l08-06-03-s03, which names exactly two:
 * whales beside the hippos, birds inside the reptiles.
 */
import { mix, lighten, darken, alpha, rr, ellipse, pill, outBack, font } from '../shared/StoryKit.js';

// -- The animals ----------------------------------------------------------------

/**
 * The ten animals the lesson files, in the order they are drawn on the board.
 * `feats` are the visible keys the looks-tree sorts by. `col` is a theme
 * series colour; the colour is a group colour, not a species colour, so the
 * whale is drawn in the mammal colour and the shark in the fish colour.
 */
export const ANIMAL_ORDER = ['octopus', 'shark', 'frog', 'lizard', 'crocodile', 'bird', 'whale', 'hippo', 'mouse', 'bat'];
export const ANIMALS = {
  octopus:   { name: 'octopus',   col: 's6', feats: ['muscle', 'legs'] },
  shark:     { name: 'shark',     col: 's1', feats: ['backbone', 'gills', 'fins', 'eggs'] },
  fish:      { name: 'fish',      col: 's1', feats: ['backbone', 'gills', 'fins', 'eggs'] },
  moth:      { name: 'moth',      col: 's6', feats: ['wings', 'six legs'] },
  frog:      { name: 'frog',      col: 's3', feats: ['backbone', 'legs', 'wet skin', 'eggs'] },
  lizard:    { name: 'lizard',    col: 's5', feats: ['backbone', 'legs', 'scales', 'eggs'] },
  crocodile: { name: 'crocodile', col: 's5', feats: ['backbone', 'legs', 'scales', 'eggs'] },
  bird:      { name: 'bird',      col: 's4', feats: ['backbone', 'legs', 'feathers', 'warm blood', 'eggs'] },
  whale:     { name: 'whale',     col: 's2', feats: ['backbone', 'milk', 'warm blood', 'lungs'] },
  hippo:     { name: 'hippo',     col: 's2', feats: ['backbone', 'milk', 'warm blood', 'legs', 'hooves'] },
  mouse:     { name: 'mouse',     col: 's2', feats: ['backbone', 'milk', 'warm blood', 'legs', 'teeth'] },
  bat:       { name: 'bat',       col: 's2', feats: ['backbone', 'milk', 'warm blood', 'legs', 'wings', 'teeth'] },
};

/** The looks-tree, the way a shelf of visible features files it. */
export const LOOKS_TREE = c(
  'roots', 'living things', ANIMAL_ORDER, [
    c('backbone', 'backbone', ANIMAL_ORDER.slice(1), [
      c('fish', 'gills, fins', ['shark']),
      c('frog', 'amphibian', ['frog']),
      c('reptile', 'scales', ['lizard', 'crocodile']),
      c('bird', 'feathers', ['bird']),
      c('mammal', 'fur, milk', ['whale', 'hippo', 'mouse', 'bat'], [
        c('hooves', 'hooves', ['hippo']),
        c('sharp', 'sharp teeth', ['mouse']),
        c('teats', 'teats', ['bat']),
        c('flippers', 'flippers', ['whale']),
      ]),
    ]),
  ]
);

/** The tape's tree. Birds sit inside the reptiles, the whale beside the hippo. */
export const DNA_TREE = c(
  'roots', 'living things', ANIMAL_ORDER, [
    c('backbone', 'chordate', ANIMAL_ORDER.slice(1), [
      c('bony', 'gills, fins', ['shark']),
      c('limbs', 'four limbs', ANIMAL_ORDER.slice(2), [
        c('frog', 'amphibian', ['frog']),
        c('land', 'land vertebrate', ANIMAL_ORDER.slice(4), [
          c('mammal', 'mammal', ['whale', 'hippo', 'mouse', 'bat'], [
            c('hooves', 'even-toed hoof', ['whale', 'hippo']),
            c('sharp', 'sharp teeth', ['mouse']),
            c('teats', 'teats', ['bat']),
          ]),
          c('reptile', 'reptile', ['lizard', 'crocodile', 'bird'], [
            c('lizard', 'lizard', ['lizard']),
            c('croc', 'crocodile, bird', ['crocodile', 'bird']),
          ]),
        ]),
      ]),
    ]),
  ]
);

/** From blk-l08-06-03-s03: the two branches that really move. */
export const ANIMAL_MOVED = ['whale', 'bird'];

/**
 * Where a species lands in each tree, for the "find it" beat.
 *
 * The bat's `dna` line negates the old "a mammal, by the mouse", which was
 * backwards: a bat is a laurasiatherian, like the whale and the hippo, so its
 * most recent ancestor with the whale is younger than with the mouse. The chip
 * only has ~190px in the key panel, so it cannot say all of that, and the drawn
 * mammal node is a polytomy that asserts no closeness at all - "not the mouse"
 * is what both the drawing and the width will carry. blk-l08-06-03-s05 and the
 * convergence scene's ARIA_LABEL carry the same correction in words, so nothing
 * a learner hears or reads ranks the bat against the mouse.
 */
export const ANIMAL_FIND = {
  whale: { looks: 'a corner of its own', dna: 'beside the hippo', tag: 'whale', moved: true },
  bird:  { looks: 'beside the mammals', dna: 'inside the reptiles', tag: 'birds', moved: true },
  hippo: { looks: 'hooves', dna: 'even-toed, with the whale', tag: 'hippo', moved: false },
  bat:   { looks: 'teats: a mammal', dna: 'a mammal, not the mouse', tag: 'bat', moved: false },
};

// -- The plants -----------------------------------------------------------------

export const PLANT_ORDER = ['moss', 'fern', 'pine', 'moong', 'mango'];
export const PLANTS = {
  moss:  { name: 'moss',  col: 's3', feats: ['no pipes'] },
  fern:  { name: 'fern',  col: 's3', feats: ['pipes', 'no seeds'] },
  pine:  { name: 'pine',  col: 's7', feats: ['pipes', 'seeds', 'no flowers'] },
  moong: { name: 'moong', col: 's2', feats: ['pipes', 'seeds', 'flowers'] },
  mango: { name: 'mango', col: 's2', feats: ['pipes', 'seeds', 'flowers'] },
};

/** Looks and tape agree on the plants, so one tree does both. */
export const PLANT_TREE = c(
  'plants', 'plants', PLANT_ORDER, [
    c('pipes', 'pipes', PLANT_ORDER.slice(1), [
      c('noseed', 'no seeds', ['fern']),
      c('seed', 'seeds', ['pine', 'moong', 'mango'], [
        c('pine', 'cones', ['pine']),
        c('flower', 'flowers', ['moong', 'mango']),
      ]),
    ]),
  ]
);

/**
 * The two keys a plant set can be filed by, and what the wrong one costs. A
 * broad-leaves filing puts the mosses in with the conifers and the ferns in
 * with the flowers, so every one of the five lands in a group the tape does
 * not recognise: 0 of 5 hold.
 */
export const PLANT_KEYS = [
  { key: 'inherit', label: 'inheritance', moved: [] },
  { key: 'leaves', label: 'broad leaves', moved: ['moss', 'fern', 'pine', 'moong', 'mango'] },
];

/**
 * The two false groups PLANT_KEYS[1] actually makes, so a scene can draw them
 * as groups. They interleave in PLANT_ORDER - the pine sits between the moss
 * and the fern - so they must be drawn member by member, never as one y-range:
 * a range would put the fern in the first bracket and the pine in both.
 */
export const PLANT_GROUPS = [['moss', 'pine'], ['fern', 'moong', 'mango']];

// -- Topology helpers ------------------------------------------------------------

/**
 * A branch: an id, the label the key panel shows, the tips inside it, and its
 * own branches. A branch with no children of its own is a polytomy - the looks
 * -tree's reptiles really are one undivided group.
 */
function c(id, label, keys, kids = []) { return { id, label, keys, kids }; }

/** Public so a scene can build its own small topology for the same ladder. */
export function clade(id, label, keys, kids = []) { return c(id, label, keys, kids); }

/** Ids of a tree, deepest last. */
export function pathOf(tree, key) {
  const path = [];
  (function walk(node) {
    if (!node.keys.includes(key)) return;
    if (node.label) path.push(node.label);
    for (const k of node.kids) if (walk(k)) return true;
    return true;
  })(tree);
  return path;
}

/** Every id in a tree, so a call can tell a moved branch from a new one. */
export function allIds(tree) {
  const out = new Set();
  (function walk(node) { out.add(node.id); node.kids.forEach(walk); })(tree);
  return out;
}

function find(tree, id) {
  let hit = null;
  (function walk(node) { if (hit) return; if (node.id === id) hit = node; else node.kids.forEach(walk); })(tree);
  return hit;
}

/** Branches of a that exist in b but hold a different set of tips. */
export function movedClades(a, b) {
  const ids = allIds(b);
  const out = [];
  (function walk(node) {
    if (ids.has(node.id)) {
      const other = find(b, node.id);
      if (other && other.keys.slice().sort().join() === node.keys.slice().sort().join()) return;
    }
    out.push(node.id);
    node.kids.forEach(walk);
  })(a);
  return out;
}

// -- Geometry --------------------------------------------------------------------

export const BOX = {
  x0: 52, step: 34, tipX: 268, labelX: 292, trunk: 22,
  y0: 96, pitch: 34, leaf: 15,
};

/**
 * Where every branch and every tip sits. Computed from the topology and the
 * leaf order, so the looks-tree and the tape's tree share one board: the tips
 * never move, the bars do.
 * box: { x0, step, tipX, labelX, y0, pitch, leaf }
 */
export function layoutTree(tree, order, box = BOX) {
  const y = new Map();
  order.forEach((k, i) => y.set(k, box.y0 + i * box.pitch));
  const nodes = [];
  (function walk(node, depth, parent) {
    if (!node.kids.length) {
      const ys = node.keys.map((k) => y.get(k) ?? box.y0);
      const y0 = Math.min(...ys), y1 = Math.max(...ys);
      nodes.push({ ...node, depth, parent, y0, y1, x: box.x0 + depth * box.step, tip: node.keys.length === 1 });
      return { y0, y1 };
    }
    let y0 = Infinity, y1 = -Infinity;
    for (const kid of node.kids) {
      const got = walk(kid, depth + 1, node.id);
      y0 = Math.min(y0, got.y0); y1 = Math.max(y1, got.y1);
    }
    nodes.push({ ...node, depth, parent, y0, y1, x: box.x0 + depth * box.step, tip: false });
    return { y0, y1 };
  })(tree, 0, null);
  const byId = new Map(nodes.map((nd) => [nd.id, nd]));
  // The bar each tip hangs off: the deepest branch that still contains it.
  const fromX = new Map();
  for (const key of order) {
    let best = box.x0;
    for (const nd of nodes) {
      if (nd.tip || !nd.keys.includes(key)) continue;
      best = Math.max(best, nd.x);
    }
    fromX.set(key, best);
  }
  return { nodes, byId, fromX, y, box, order, tree };
}

/** The nesting of a tree, root first, as label strings. */
export function ladderLabels(tree, order) {
  const lay = layoutTree(tree, order);
  return lay.nodes.filter((nd) => !nd.tip && nd.depth > 0).map((nd) => nd.label);
}

// -- Drawing ---------------------------------------------------------------------

/**
 * One ladder. o: { col, dim, lw, head, a } where a is 0..1 growth, and each
 * branch grows in order of depth, left to right.
 */
export function drawTree(ctx, c, lay, o = {}) {
  const col = o.col ?? c.s1;
  const lw = o.lw ?? 3;
  const head = o.head ?? 6;
  const dx = o.dx ?? 0;                       // the same tree drawn on a second board
  const deep = Math.max(...lay.nodes.map((nd) => nd.depth), 1);
  const ink = o.dim ? mix(c.bgDeep, col, 0.45) : col;
  for (const key of lay.order) {
    const from = lay.fromX.get(key) ?? lay.box.x0;
    const yy = lay.y.get(key);
    const g = growAt(o.a ?? 1, 0, deep);
    if (g <= 0.02) continue;
    bar(ctx, c, dx + from + (lay.box.tipX - from) * g, yy, dx + lay.box.tipX, yy, lw, ink, o.alpha);
  }
  for (const nd of lay.nodes) {
    const g = growAt(o.a ?? 1, nd.depth, deep);
    if (g <= 0.02) continue;
    const mid = (nd.y0 + nd.y1) / 2;
    const inX = nd.depth === 0 ? dx + nd.x - lay.box.trunk : dx + nd.x - lay.box.step;
    const y0 = mid - (mid - nd.y0) * g;
    const y1 = mid + (nd.y1 - mid) * g;
    bar(ctx, c, inX, mid, dx + nd.x, mid, lw, ink, o.alpha);
    if (nd.y1 - nd.y0 > 1) bar(ctx, c, dx + nd.x, y0, dx + nd.x, y1, lw, ink, o.alpha);
    if (nd.id === o.head) knot(ctx, c, dx + nd.x, mid, ink, o.alpha);
  }
}

function growAt(a, depth, deep) {
  return Math.max(0, Math.min(1, (a * (1 + deep * 0.1) - depth * 0.1) / 0.42));
}

function bar(ctx, c, x0, y0, x1, y1, lw, col, a) {
  if (a != null) { ctx.save(); ctx.globalAlpha *= a; }
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineCap = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = col;
  ctx.stroke();
  if (a != null) ctx.restore();
}

function knot(ctx, c, x, y, col, a) {
  if (a != null) { ctx.save(); ctx.globalAlpha *= a; }
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (a != null) ctx.restore();
}

/** The name of a tip, as a chip chained to the right of its token. */
export function drawLeafLabel(ctx, c, key, lay, o = {}) {
  const yy = lay.y.get(key);
  const name = (o.nameOf ?? defaultName)(key);
  const col = o.col ?? c.labelMuted;
  return pill(ctx, c, name, lay.box.labelX + (o.dx ?? 0), yy, {
    bg: col, size: o.size ?? 14, align: 'left', alpha: o.alpha, display: o.display,
  });
}

/** A board for one tree: the panel, the heading chip and the key down the side. */
export function treePanel(ctx, c, box, o = {}) {
  rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (o.title) pill(ctx, c, o.title, box.x + 18, box.y + 24, { bg: o.col ?? c.accent, size: 14, align: 'left' });
}

/** The keys of a tree as a wrapped column of chips beside the board. */
export function keyColumn(ctx, c, x, y, w, rows, o = {}) {
  let yy = y;
  for (const row of rows) {
    let p = pill(ctx, c, row.text, x, yy, {
      bg: row.bg ?? mix(c.bgSurface, c.labelMuted, 0.75), size: 14, align: 'left',
    });
    if (row.after) {
      pill(ctx, c, row.after, p.x0 + p.w + 6, yy, { bg: row.afterBg ?? c.good, size: 13, align: 'left' });
    }
    yy += o.gap ?? 30;
  }
  return yy;
}

/** Chips chained left to right, wrapping at maxW. Returns the next free y. */
export function chipRow(ctx, c, items, x, y, maxW, o = {}) {
  let xx = x, yy = y;
  for (const it of items) {
    const p = pill(ctx, c, it.text, xx, yy, {
      bg: it.bg ?? mix(c.bgSurface, c.labelMuted, 0.75), size: o.size ?? 14, align: 'left', alpha: it.alpha,
    });
    xx += p.w + 7;
    if (xx > x + maxW) { xx = x; yy += o.gap ?? 26; }
  }
  return yy;
}

/** A tick and a cross, drawn as filled shapes. */
export function tick(ctx, c, x, y, col, r = 9) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = col;
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 0.2, y + r * 0.7);
  ctx.lineTo(x + r, y - r * 0.7);
  ctx.stroke();
  ctx.restore();
}
export function cross(ctx, c, x, y, col, r = 9) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = col;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.7, y - r * 0.7);
  ctx.lineTo(x + r * 0.7, y + r * 0.7);
  ctx.moveTo(x + r * 0.7, y - r * 0.7);
  ctx.lineTo(x - r * 0.7, y + r * 0.7);
  ctx.stroke();
  ctx.restore();
}

/** A row of tokens, each a critter in a ring, for a species tray. */
export function drawTray(ctx, c, keys, x, y, w, o = {}) {
  const n = keys.length;
  const slot = w / n;
  const r = o.r ?? 21;
  for (let i = 0; i < n; i++) {
    const key = keys[i];
    const cx = x + slot * (i + 0.5);
    const hit = o.state?.[key];
    rr(ctx, cx - slot / 2 + 4, y - r - 8, slot - 8, r * 2 + 42, 10);
    ctx.fillStyle = hit ? mix(c.bgSurface, c[hit], 0.24) : c.raised;
    ctx.fill();
    drawCritter(ctx, c, key, cx, y, r, { t: o.t ?? 0, plant: false, s: o.scale ?? 1 });
    pill(ctx, c, (o.nameOf ?? defaultName)(key), cx, y + r + 16, {
      bg: hit ? c[hit] : mix(c.bgSurface, c.labelMuted, 0.8), size: 14,
    });
  }
}

// -- Critters -------------------------------------------------------------------

/** A small animal with a face: flat fill, cushion shade, highlight, eyes. */
export function drawCritter(ctx, c, key, x, y, r, o = {}) {
  const col = o.col ?? c[ANIMALS[key]?.col ?? 's1'];
  const t = o.t ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.pop) { const s = 1 + 0.12 * (1 - o.pop); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); }
  face(ctx, c, col, x, y, r, key, t, o);
  ctx.restore();
}

/** A small plant: a cushion of leaves, a face on the pot. */
export function drawSprout(ctx, c, key, x, y, r, o = {}) {
  const col = o.col ?? c[PLANTS[key]?.col ?? 's3'];
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.pop) { const s = 1 + 0.12 * (1 - o.pop); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); }
  sprout(ctx, c, col, x, y, r, key, o.t ?? 0, o);
  ctx.restore();
}

/** Whichever token a key needs. */
export function drawToken(ctx, c, key, x, y, r, o = {}) {
  if (PLANTS[key]) drawSprout(ctx, c, key, x, y, r, o);
  else drawCritter(ctx, c, key, x, y, r, o);
}

export function defaultName(key) {
  return ANIMALS[key]?.name ?? PLANTS[key]?.name ?? key;
}

function gloss(ctx, col, x, y, r) {
  ellipse(ctx, x - r * 0.3, y - r * 0.36, r * 0.3, r * 0.18, -0.6);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

function eyes(ctx, col, x, y, r, mood = 'calm', blink = 1) {
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.3, y - r * 0.06, r * 0.2, r * 0.24 * blink);
    ctx.fillStyle = lighten(col, 0.92);
    ctx.fill();
    if (mood === 'strain') {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.3 - r * 0.16, y - r * 0.02);
      ctx.lineTo(x + s * r * 0.3 + r * 0.16, y - r * 0.02);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = darken(col, 0.7);
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * r * 0.3 + r * 0.06, y - r * 0.02, r * 0.11, r * 0.14 * blink);
      ctx.fillStyle = darken(col, 0.75);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'strain') ctx.arc(x, y + r * 0.3, r * 0.22, 1.1 * Math.PI, 1.9 * Math.PI);
  else ctx.arc(x, y + r * 0.28, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(col, 0.65);
  ctx.stroke();
}

function face(ctx, c, col, x, y, r, key, t, o) {
  const blink = Math.sin(t * 1.1 + r) > 0.96 ? 0.2 : 1;
  ctx.save();
  switch (key) {
    case 'octopus': {
      ctx.beginPath(); ctx.arc(x, y + r * 0.1, r * 0.86, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.3); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y + r * 0.05, r * 0.86, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 0.3, y + r * 0.6);
        ctx.quadraticCurveTo(x + s * r * 0.75, y + r * 1.0, x + s * r * 0.42, y + r * 1.3);
        ctx.quadraticCurveTo(x + s * r * 0.5, y + r * 0.85, x + s * r * 0.1, y + r * 0.7);
        ctx.closePath();
        ctx.fillStyle = darken(col, 0.3); ctx.fill();
      }
      gloss(ctx, col, x, y, r);
      eyes(ctx, col, x, y, r, o.mood === 'strain' ? 'strain' : 'calm', blink);
      break;
    }
    case 'shark': case 'fish': {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.95, y + r * 0.05);
      ctx.quadraticCurveTo(x - r * 1.5, y - r * 0.5, x - r * 1.5, y + r * 0.05);
      ctx.quadraticCurveTo(x - r * 1.5, y + r * 0.6, x - r * 0.95, y + r * 0.3);
      ctx.closePath();
      ctx.fillStyle = darken(col, 0.28); ctx.fill();
      ellipse(ctx, x, y + r * 0.12, r * 0.95, r * 0.6);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, x, y + r * 0.06, r * 0.95, r * 0.6);
      ctx.fillStyle = col; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - r * 0.1, y - r * 0.55);
      ctx.lineTo(x + r * 0.28, y - r * 1.05);
      ctx.lineTo(x + r * 0.46, y - r * 0.45);
      ctx.closePath();
      ctx.fillStyle = darken(col, 0.15); ctx.fill();
      gloss(ctx, col, x, y, r);
      eyes(ctx, col, x + r * 0.34, y, r, o.mood === 'strain' ? 'strain' : 'calm');
      break;
    }
    case 'frog': {
      for (const s of [-1, 1]) {
        ellipse(ctx, x + s * r * 0.62, y + r * 0.5, r * 0.4, r * 0.26);
        ctx.fillStyle = darken(col, 0.3); ctx.fill();
      }
      ellipse(ctx, x, y + r * 0.12, r * 0.9, r * 0.62);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, x, y + r * 0.06, r * 0.9, r * 0.62);
      ctx.fillStyle = col; ctx.fill();
      for (const s of [-1, 1]) {
        ellipse(ctx, x + s * r * 0.4, y - r * 0.42, r * 0.28, r * 0.28);
        ctx.fillStyle = col; ctx.fill();
      }
      gloss(ctx, col, x, y, r);
      eyes(ctx, col, x, y - r * 0.12, r, o.mood === 'strain' ? 'strain' : 'calm', blink);
      break;
    }
    case 'lizard': case 'crocodile': {
      const long = key === 'crocodile';
      const h = long ? 0.4 : 0.52;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.9, y + r * 0.1);
      ctx.quadraticCurveTo(x - r * 1.7, y - r * 0.2, x - r * 1.9, y - r * 0.75);
      ctx.quadraticCurveTo(x - r * 1.3, y - r * 0.2, x - r * 0.75, y + r * 0.2);
      ctx.closePath();
      ctx.fillStyle = darken(col, 0.3); ctx.fill();
      for (const s of [-1, 1]) {
        for (const dx of [-0.5, 0.35]) {
          ellipse(ctx, x + s * r * dx, y + r * (h + 0.2), r * 0.3, r * 0.16);
          ctx.fillStyle = darken(col, 0.34); ctx.fill();
        }
      }
      ellipse(ctx, x, y + r * 0.1, r, r * h);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, x, y + r * 0.04, r, r * h);
      ctx.fillStyle = col; ctx.fill();
      if (long) {
        rr(ctx, x + r * 0.6, y - r * 0.24, r * 0.85, r * 0.42, r * 0.2);
        ctx.fillStyle = darken(col, 0.34); ctx.fill();
        rr(ctx, x + r * 0.6, y - r * 0.3, r * 0.85, r * 0.42, r * 0.2);
        ctx.fillStyle = col; ctx.fill();
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(x - r * 0.5 + i * r * 0.35, y - r * 0.35);
          ctx.lineTo(x - r * 0.36 + i * r * 0.35, y - r * 0.72);
          ctx.lineTo(x - r * 0.22 + i * r * 0.35, y - r * 0.35);
          ctx.closePath();
          ctx.fillStyle = darken(col, 0.15); ctx.fill();
        }
      } else {
        ctx.beginPath();
        ctx.arc(x + r * 0.82, y - r * 0.1, r * 0.36, 0, Math.PI * 2);
        ctx.fillStyle = darken(col, 0.15); ctx.fill();
      }
      gloss(ctx, col, x, y, r);
      eyes(ctx, col, x + (long ? 0.5 : 0.62) * r, y - r * (long ? 0.02 : 0.14), r, o.mood === 'strain' ? 'strain' : 'calm', blink);
      break;
    }
    case 'bird': {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.8, y + r * 0.2);
      ctx.lineTo(x - r * 1.5, y - r * 0.1);
      ctx.lineTo(x - r * 0.8, y - r * 0.3);
      ctx.closePath();
      ctx.fillStyle = darken(col, 0.3); ctx.fill();
      ellipse(ctx, x, y + r * 0.12, r * 0.78, r * 0.66);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, x, y + r * 0.06, r * 0.78, r * 0.66);
      ctx.fillStyle = col; ctx.fill();
      ellipse(ctx, x - r * 0.05, y + r * 0.1, r * 0.44, r * 0.3, -0.35);
      ctx.fillStyle = lighten(col, 0.22); ctx.fill();
      ellipse(ctx, x + r * 0.42, y - r * 0.4, r * 0.34, r * 0.34);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, x + r * 0.42, y - r * 0.46, r * 0.34, r * 0.34);
      ctx.fillStyle = col; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + r * 0.72, y - r * 0.5);
      ctx.lineTo(x + r * 1.16, y - r * 0.36);
      ctx.lineTo(x + r * 0.72, y - r * 0.24);
      ctx.closePath();
      ctx.fillStyle = c.s2; ctx.fill();
      gloss(ctx, col, x, y, r);
      eyes(ctx, col, x + r * 0.42, y - r * 0.48, r * 0.7, o.mood === 'strain' ? 'strain' : 'calm', blink);
      break;
    }
    case 'whale': {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.85, y + r * 0.05);
      ctx.lineTo(x - r * 1.6, y - r * 0.55);
      ctx.lineTo(x - r * 1.5, y + r * 0.55);
      ctx.closePath();
      ctx.fillStyle = darken(col, 0.3); ctx.fill();
      ellipse(ctx, x, y + r * 0.12, r * 0.95, r * 0.58);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, x, y + r * 0.06, r * 0.95, r * 0.58);
      ctx.fillStyle = col; ctx.fill();
      ellipse(ctx, x + r * 0.1, y + r * 0.55, r * 0.42, r * 0.2, 0.25);
      ctx.fillStyle = darken(col, 0.3); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + r * 0.4, y - r * 0.6);
      ctx.quadraticCurveTo(x + r * 0.2, y - r * 1.0, x + r * 0.06, y - r * 0.8);
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.strokeStyle = c.glass;
      ctx.stroke();
      gloss(ctx, col, x, y, r);
      eyes(ctx, col, x + r * 0.42, y, r, o.mood === 'strain' ? 'strain' : 'calm', blink);
      break;
    }
    case 'hippo': {
      for (const s of [-1, 1]) {
        for (const dx of [-0.55, 0.5]) {
          ellipse(ctx, x + s * r * dx, y + r * 0.72, r * 0.28, r * 0.2);
          ctx.fillStyle = darken(col, 0.34); ctx.fill();
        }
      }
      rr(ctx, x - r * 0.95, y - r * 0.42, r * 1.9, r * 1.06, r * 0.42);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      rr(ctx, x - r * 0.95, y - r * 0.48, r * 1.9, r * 1.06, r * 0.42);
      ctx.fillStyle = col; ctx.fill();
      for (const s of [-1, 1]) {
        ellipse(ctx, x + s * r * 0.36, y - r * 0.52, r * 0.17, r * 0.15);
        ctx.fillStyle = darken(col, 0.2); ctx.fill();
      }
      rr(ctx, x + r * 0.5, y - r * 0.08, r * 0.66, r * 0.5, r * 0.22);
      ctx.fillStyle = lighten(col, 0.2); ctx.fill();
      gloss(ctx, col, x, y, r);
      eyes(ctx, col, x - r * 0.18, y - r * 0.24, r * 0.62, o.mood === 'strain' ? 'strain' : 'calm', blink);
      break;
    }
    case 'mouse': {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.6, y + r * 0.4);
      ctx.quadraticCurveTo(x - r * 1.5, y + r * 0.8, x - r * 1.1, y - r * 0.1);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.strokeStyle = darken(col, 0.2);
      ctx.stroke();
      for (const s of [-1, 1]) {
        ellipse(ctx, x + s * r * 0.42, y - r * 0.52, r * 0.36, r * 0.36);
        ctx.fillStyle = darken(col, 0.32); ctx.fill();
        ellipse(ctx, x + s * r * 0.42, y - r * 0.58, r * 0.36, r * 0.36);
        ctx.fillStyle = lighten(col, 0.12); ctx.fill();
        ellipse(ctx, x + s * r * 0.42, y - r * 0.58, r * 0.18, r * 0.18);
        ctx.fillStyle = mix(col, c.bgDeep, 0.35); ctx.fill();
      }
      ellipse(ctx, x, y + r * 0.1, r * 0.7, r * 0.56);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, x, y + r * 0.04, r * 0.7, r * 0.56);
      ctx.fillStyle = col; ctx.fill();
      gloss(ctx, col, x, y, r);
      eyes(ctx, col, x + r * 0.16, y - r * 0.06, r * 0.7, o.mood === 'strain' ? 'strain' : 'calm', blink);
      break;
    }
    case 'bat': {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 0.35, y - r * 0.2);
        ctx.quadraticCurveTo(x + s * r * 1.4, y - r * 0.95, x + s * r * 1.5, y - r * 0.05);
        ctx.quadraticCurveTo(x + s * r * 1.35, y + r * 0.15, x + s * r * 1.05, y + r * 0.05);
        ctx.quadraticCurveTo(x + s * r * 0.85, y + r * 0.4, x + s * r * 0.4, y + r * 0.35);
        ctx.closePath();
        ctx.fillStyle = darken(col, 0.3); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x + s * r * 0.35, y - r * 0.28);
        ctx.quadraticCurveTo(x + s * r * 1.4, y - r * 1.03, x + s * r * 1.5, y - r * 0.13);
        ctx.quadraticCurveTo(x + s * r * 1.35, y + r * 0.07, x + s * r * 1.05, y - r * 0.03);
        ctx.quadraticCurveTo(x + s * r * 0.85, y + r * 0.32, x + s * r * 0.4, y + r * 0.27);
        ctx.closePath();
        ctx.fillStyle = col; ctx.fill();
      }
      ellipse(ctx, x, y + r * 0.12, r * 0.4, r * 0.52);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, x, y + r * 0.06, r * 0.4, r * 0.52);
      ctx.fillStyle = col; ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 0.26, y - r * 0.36);
        ctx.lineTo(x + s * r * 0.36, y - r * 0.92);
        ctx.lineTo(x + s * r * 0.06, y - r * 0.5);
        ctx.closePath();
        ctx.fillStyle = col; ctx.fill();
      }
      gloss(ctx, col, x, y, r * 0.4);
      eyes(ctx, col, x, y - r * 0.1, r * 0.62, o.mood === 'strain' ? 'strain' : 'calm', blink);
      break;
    }
    case 'moth': {
      for (const s of [-1, 1]) {
        ellipse(ctx, x + s * r * 0.68, y - r * 0.1, r * 0.6, r * 0.44, s * 0.35);
        ctx.fillStyle = darken(col, 0.3); ctx.fill();
        ellipse(ctx, x + s * r * 0.68, y - r * 0.16, r * 0.6, r * 0.44, s * 0.35);
        ctx.fillStyle = col; ctx.fill();
      }
      ellipse(ctx, x, y + r * 0.06, r * 0.3, r * 0.66);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, x, y, r * 0.3, r * 0.66);
      ctx.fillStyle = col; ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 0.12, y - r * 0.5);
        ctx.quadraticCurveTo(x + s * r * 0.7, y - r * 1.1, x + s * r * 0.34, y - r * 1.24);
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.strokeStyle = darken(col, 0.2);
        ctx.stroke();
      }
      gloss(ctx, col, x, y, r * 0.3);
      eyes(ctx, col, x, y - r * 0.34, r * 0.62, o.mood === 'strain' ? 'strain' : 'calm', blink);
      break;
    }
    default: {
      ellipse(ctx, x, y + r * 0.1, r, r);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, x, y + r * 0.04, r, r);
      ctx.fillStyle = col; ctx.fill();
      gloss(ctx, col, x, y, r);
      eyes(ctx, col, x, y, r, o.mood === 'strain' ? 'strain' : 'calm', blink);
    }
  }
  ctx.restore();
}

function sprout(ctx, c, col, x, y, r, key, t, o) {
  const base = y + r * 0.82;
  const mood = o.mood === 'strain' ? 'strain' : 'calm';
  ctx.save();
  // a soil mound so every plant stands on something
  ellipse(ctx, x, base + 2, r * 0.78, r * 0.15);
  ctx.fillStyle = darken(c.wood, 0.45);
  ctx.fill();
  ellipse(ctx, x, base, r * 0.76, r * 0.14);
  ctx.fillStyle = darken(c.wood, 0.2);
  ctx.fill();
  let faceX = x, faceY = y - r * 0.2, faceR = r * 0.42;
  switch (key) {
    case 'moss': {
      for (let i = 0; i < 6; i++) {
        const px = x - r * 0.66 + i * r * 0.26;
        const h = r * (0.7 + 0.3 * Math.abs(Math.sin(t * 1.4 + i * 1.7)));
        ctx.beginPath();
        ctx.moveTo(px, base);
        ctx.quadraticCurveTo(px + r * 0.1, base - h * 0.6, px + r * 0.02, base - h);
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        ctx.strokeStyle = col;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px + r * 0.02, base - h, r * 0.1, 0, Math.PI * 2);
        ctx.fillStyle = lighten(col, 0.25);
        ctx.fill();
      }
      faceX = x; faceY = base - r * 0.9; faceR = r * 0.34;
      break;
    }
    case 'fern': {
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.quadraticCurveTo(x - r * 0.16, y - r * 0.3, x + r * 0.08, y - r * 0.95);
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = darken(col, 0.25);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const f = i / 4;
        const py = base - f * r * 1.1;
        const px = x - f * r * 0.1;
        for (const sg of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + sg * r * 0.32, py - r * 0.14, px + sg * r * 0.5, py + r * 0.08);
          ctx.quadraticCurveTo(px + sg * r * 0.26, py + r * 0.1, px, py);
          ctx.closePath();
          ctx.fillStyle = i % 2 ? col : darken(col, 0.18);
          ctx.fill();
        }
      }
      faceX = x + r * 0.05; faceY = y - r * 0.1; faceR = r * 0.36;
      break;
    }
    case 'pine': {
      rr(ctx, x - r * 0.11, base - r * 0.4, r * 0.22, r * 0.42, r * 0.08);
      ctx.fillStyle = darken(c.wood, 0.42);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const w = r * (0.92 - i * 0.2);
        const yy = base - r * 0.34 - i * r * 0.44;
        ctx.beginPath();
        ctx.moveTo(x, yy - r * 0.66);
        ctx.lineTo(x + w, yy);
        ctx.lineTo(x - w, yy);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? lighten(col, 0.2) : col;
        ctx.fill();
      }
      faceX = x; faceY = base - r * 0.72; faceR = r * 0.36;
      break;
    }
    case 'moong': {
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.lineTo(x, y - r * 0.42);
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.strokeStyle = c.s3;
      ctx.stroke();
      for (const sg of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(x + sg * r * 0.38, y - r * 0.5, r * 0.42, r * 0.28, sg * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x + sg * r * 0.38, y - r * 0.56, r * 0.2, r * 0.1, sg * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = lighten(col, 0.45);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(x, y - r * 0.92, r * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.s2, 0.2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y - r * 0.92, r * 0.1, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
      faceX = x; faceY = y - r * 0.1; faceR = r * 0.3;
      break;
    }
    default: {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.1, base);
      ctx.lineTo(x - r * 0.06, y - r * 0.35);
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = darken(c.wood, 0.36);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - r * 0.86, r * 0.76, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - r * 0.92, r * 0.76, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      for (const sg of [-1, 1]) {
        ellipse(ctx, x + sg * r * 0.4, y - r * 0.74, r * 0.2, r * 0.27);
        ctx.fillStyle = c.s6;
        ctx.fill();
      }
      ellipse(ctx, x - r * 0.3, y - r * 1.24, r * 0.26, r * 0.14, -0.5);
      ctx.fillStyle = lighten(col, 0.5);
      ctx.fill();
      faceX = x; faceY = y - r * 0.9; faceR = r * 0.34;
      break;
    }
  }
  eyes(ctx, col, faceX, faceY, faceR, mood);
  ctx.restore();
}

/** A short length of tape, the thing the second tree is read off. */
export function drawTapeStrand(ctx, c, x, y, w, o = {}) {
  const col = o.col ?? c.s5;
  const amp = o.amp ?? 7;
  const t = o.t ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.lineCap = 'round';
  for (const [k, a, lw] of [[0.72, 0.45, 4], [1, 1, 3]]) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const py = y + Math.sin(u * Math.PI * 2.4 + t * 0.6) * amp * k;
      i ? ctx.lineTo(x + u * w, py) : ctx.moveTo(x + u * w, py);
    }
    ctx.globalAlpha = (o.alpha ?? 1) * a;
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.restore();
}

export { mix, lighten, darken, alpha, rr, ellipse, pill, outBack, font };
