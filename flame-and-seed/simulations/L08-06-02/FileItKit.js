/**
 * FileItKit - the Flame and the Seed, L08-06-02 "File it": Ajji's filing
 * cabinet with its seven drawers, the nine organisms the lesson files, the old
 * five-kingdom scheme and the three-domain redraw of the top drawer, and the
 * window of ribosome RNA that settles the argument. Not a scene: nothing here
 * extends StoryScene, so the check runner can see every scene's own skeleton.
 *
 * The numbers are real. The seven ranks are Ajji's (kingdom, group, class,
 * order, family, genus, species) and every organism's ladder is its own real
 * one: Panthera tigris, Vigna radiata (the moong), Agaricus bisporus,
 * Saccharomyces cerevisiae, Lactobacillus bulgaricus (yoghurt), Amoeba
 * protea, Homo sapiens, Pteris vittata, Spongilla lacustris. The RNA distances
 * are small-subunit ribosomal RNA divergences in the order 16S/18S rRNA
 * comparisons actually gave: bacteria to archaea about 30 per cent, bacteria
 * to eukaryotes about 26, archaea to eukaryotes about 24, yeast to human
 * about 20. The window drawn on screen is fifty letters and the mismatches in
 * it are counted, so the numbers on the chips are the drawn ones.
 *
 * Colours come from the theme only.
 */
import {
  rr, ellipse, blob, pill, mix, darken, lighten, alpha, font,
} from '../shared/StoryKit.js';
import { drawTick as tapeTick, drawCross as tapeCross } from '../L04-07-04/TapeKit.js';

/** A tick and a cross, at the size this course uses them (the tape kit's take pixels). */
export function drawTick(ctx, c, x, y, col, s = 18) { tapeTick(ctx, x, y, s, col); }
export function drawCross(ctx, c, x, y, col, s = 18) { tapeCross(ctx, x, y, s, col); }

// -- the seven ranks ---------------------------------------------------------

export const RANKS = ['kingdom', 'group', 'class', 'order', 'family', 'genus', 'species'];

/** The five kingdoms as they were taught for fifty years: a filing by looks. */
export const KINGDOMS = [
  { key: 'animals', name: 'animals', col: 's4', holds: 'with and without backbones' },
  { key: 'plants', name: 'plants', col: 's3', holds: 'green, with pipes' },
  { key: 'fungi', name: 'fungi', col: 's6', holds: 'no green, spore makers' },
  { key: 'onecell', name: 'single-celled', col: 's5', holds: 'one cell, with a nucleus' },
  { key: 'prokaryotes', name: 'prokaryotes', col: 's1', holds: 'no nucleus: all bacteria' },
];
export const kingdom = (k) => KINGDOMS.find((x) => x.key === k) ?? KINGDOMS[0];

/** What the tape says the top drawer is. The three kingdoms of animals, plants and fungi sit inside Eukarya. */
export const DOMAINS = [
  { key: 'bacteria', name: 'Bacteria', col: 's1', holds: 'the ordinary bacteria' },
  { key: 'archaea', name: 'Archaea', col: 's8', holds: 'the other prokaryotes' },
  { key: 'eukarya', name: 'Eukarya', col: 's5', holds: 'animals, plants, fungi' },
];
export const domain = (k) => DOMAINS.find((x) => x.key === k) ?? DOMAINS[0];

/**
 * The nine organisms the lesson files, in the order the slide lists them.
 * `awkward` is where the old five-kingdom scheme rubs: the amoeba drawer was a
 * catch-all for anything single-celled with a nucleus, and a yeast is a fungus
 * with a one-cell body plan, which is not what a kingdom is sorted on.
 */
export const SPECIES = {
  tiger: {
    key: 'tiger', name: 'tiger', kingdom: 'animals', col: 's8',
    levels: ['animals', 'backbones', 'mammals', 'meat-eaters', 'cats', 'Panthera', 'tigris'],
  },
  moong: {
    key: 'moong', name: 'moong plant', kingdom: 'plants', col: 's3',
    levels: ['plants', 'pipes', 'beans', 'bean-flowers', 'legumes', 'Vigna', 'radiata'],
  },
  mushroom: {
    key: 'mushroom', name: 'mushroom', kingdom: 'fungi', col: 's6',
    levels: ['fungi', 'mushrooms', 'gilled', 'gilled caps', 'agarics', 'Agaricus', 'bisporus'],
  },
  yeast: {
    key: 'yeast', name: 'yeast', kingdom: 'fungi', col: 's2',
    levels: ['fungi', 'yeasts', 'yeasts', 'budding yeasts', 'sugar-fungi', 'Saccharomyces', 'cerevisiae'],
    awkward: { at: 0, chip: 'a fungus with one cell' },
  },
  yoghurt: {
    key: 'yoghurt', name: 'yoghurt bug', kingdom: 'prokaryotes', col: 's1',
    levels: ['prokaryotes', 'bacteria', 'rods', 'lactic bacteria', 'lactobacilli', 'Lactobacillus', 'bulgaricus'],
  },
  amoeba: {
    key: 'amoeba', name: 'amoeba', kingdom: 'onecell', col: 's5',
    levels: ['single-celled', 'amoebas', 'naked cells', 'amoebidas, free-living', 'amoebae', 'Amoeba', 'proteus'],
    awkward: { at: 0, chip: 'a catch-all drawer' },
  },
  human: {
    key: 'human', name: 'human', kingdom: 'animals', col: 's4',
    levels: ['animals', 'backbones', 'mammals', 'primates', 'humans', 'Homo', 'sapiens'],
  },
  fern: {
    key: 'fern', name: 'fern', kingdom: 'plants', col: 'mold',
    levels: ['plants', 'pipes', 'ferns', 'polypodiales, ferns', 'bracken', 'Pteris', 'vittata'],
  },
  sponge: {
    key: 'sponge', name: 'sponge', kingdom: 'animals', col: 's2',
    levels: ['animals', 'pores', 'sponges', 'tube sponges', 'spongillids', 'Spongilla', 'lacustris'],
  },
};
export const ORDER = ['tiger', 'moong', 'mushroom', 'yeast', 'yoghurt', 'amoeba', 'human', 'fern', 'sponge'];
export const sp = (k) => SPECIES[k] ?? SPECIES.tiger;
/** The two the slide calls awkward, and the reason is a chip, not a sentence. */
export const AWKWARD = ['amoeba', 'yeast'];

// -- the ribosome RNA window -------------------------------------------------

export const RNA_TAXA = ['bact', 'hotspring', 'yeast', 'human'];
export const RNA_NAME = { bact: 'gut bacterium', hotspring: 'hot-spring microbe', yeast: 'yeast', human: 'you' };
export const RNA_SHORT = { bact: 'bacterium', hotspring: 'hot spring', yeast: 'yeast', human: 'you' };
export const RNA_COL = { bact: 's1', hotspring: 's8', yeast: 's2', human: 's4' };
export const RNA_WINDOW = 50;
/**
 * How many of the window's fifty positions each taxon is the odd one out. The
 * other three share a letter there, so this is exactly the number of letters
 * that taxon differs from every other one, and the number two taxa differ in is
 * the sum of their two counts. Real rRNA orders: archaea sit as far from
 * bacteria as bacteria sit from us, and nearer to us than to bacteria.
 */
export const RNA_ODD = { bact: 8, hotspring: 7, yeast: 5, human: 5 };
const BASES = ['A', 'U', 'G', 'C'];

/** The window: 25 positions where one taxon is the odd letter out, 25 where all four agree. */
export function rnaWindow() {
  // spread the odd positions over the window instead of blocking them
  const pool = [];
  for (const k of RNA_TAXA) for (let i = 0; i < RNA_ODD[k]; i++) pool.push(k);
  const slots = [];
  for (let i = 0; i < RNA_WINDOW; i++) slots.push(i % 2 === 0 ? pool.shift() ?? null : null);
  for (let i = 1; i < RNA_WINDOW && pool.length; i += 2) slots[i] = pool.shift() ?? null;
  const out = {};
  for (const k of RNA_TAXA) out[k] = '';
  for (let i = 0; i < RNA_WINDOW; i++) {
    // the shared letter turns over every two positions, so the window reads as
    // a tape and not as one repeated block
    const block = Math.floor(i / 2) % 4;
    const shared = BASES[block];
    const odd = BASES[(block + 1) % 4];
    for (const k of RNA_TAXA) out[k] += slots[i] === k ? odd : shared;
  }
  return out;
}

export const RNA = rnaWindow();

/** Letters that differ between two taxa in the drawn window (out of 50). */
export function rnaDiff(a, b) {
  const A = RNA[a], B = RNA[b];
  let n = 0;
  for (let i = 0; i < RNA_WINDOW; i++) if (A[i] !== B[i]) n += 1;
  return n;
}
/** The same thing as a percentage of the window. */
export const rnaPct = (a, b) => Math.round((rnaDiff(a, b) / RNA_WINDOW) * 100);
/** The three readings the lesson is about, largest first. */
export const RNA_HEADLINES = [
  { a: 'bact', b: 'hotspring', key: 'apart' },
  { a: 'bact', b: 'human', key: 'us' },
  { a: 'hotspring', b: 'human', key: 'nearer' },
];

// -- layout ------------------------------------------------------------------

export const LAY = {
  stateY: 30,
  hintY: 504,
  cab: { x: 16, y: 62, w: 300, h: 420 },
  drawer: { y0: 72, h: 52, gap: 6 },
  card: { x: 328, y: 74, w: 336, h: 408 },
  row: { y0: 168, pitch: 44, h: 38 },
  grid: { x: 328, y: 96, cw: 108, ch: 108, gap: 6 },
  avatar: { x0: 344, y: 128, pitch: 34, r: 13 },
  tape: { x: 334, y0: 126, pitch: 50, barH: 16, w: 320 },
};
export const drawerY = (i) => LAY.drawer.y0 + i * (LAY.drawer.h + LAY.drawer.gap);
export const gridX = (i) => LAY.grid.x + i * (LAY.grid.cw + LAY.grid.gap);
export const gridY = (i) => LAY.grid.y + i * (LAY.grid.ch + LAY.grid.gap);
export const avatarX = (i) => LAY.avatar.x0 + i * LAY.avatar.pitch;
export const tapeY = (i) => LAY.tape.y0 + i * LAY.tape.pitch;

// -- the creatures -----------------------------------------------------------
//
// Every organism is a small character: a flat fill, one darker cushion under it,
// one lighter highlight, two eyes and a mouth. Nominal radius 18 at s = 1.

/** Eyes and mouth, shared by all of them. mood: 'calm' | 'ooh' | 'x'. */
function face(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s1;
  const ink = darken(col, 0.8);
  const blink = Math.sin(t * 1.2 + (o.ph ?? 0)) > 0.965 ? 0.16 : 1;
  for (const s of [-1, 1]) {
    if (o.mood === 'x') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      const ex = x + s * r * 0.34;
      ctx.beginPath();
      ctx.moveTo(ex - 3, y - 3); ctx.lineTo(ex + 3, y + 3);
      ctx.moveTo(ex + 3, y - 3); ctx.lineTo(ex - 3, y + 3);
      ctx.stroke();
      continue;
    }
    ellipse(ctx, x + s * r * 0.34, y, r * 0.23, r * 0.27 * blink);
    ctx.fillStyle = lighten(col, 0.92);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.34 + r * 0.08, y + r * 0.06, r * 0.11, r * 0.15 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (o.mood === 'ooh') ctx.arc(x, y + r * 0.42, r * 0.15, 0, Math.PI * 2);
  else if (o.mood === 'x') ctx.arc(x, y + r * 0.46, r * 0.16, 0.1 * Math.PI, 0.9 * Math.PI);
  else ctx.arc(x, y + r * 0.36, r * 0.22, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.stroke();
}

/** Cushion + fill + highlight, the house three, for a round body. */
function ball(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
}

const ART = {
  tiger(ctx, c, t, o) {
    const col = o.col ?? c.s8, r = 17;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 5, -r * 0.62);
      ctx.lineTo(s * 14, -r * 1.12);
      ctx.lineTo(s * 15, -r * 0.42);
      ctx.closePath();
      ctx.fillStyle = darken(col, 0.25);
      ctx.fill();
    }
    ball(ctx, c, 0, 0, r, col);
    ctx.strokeStyle = darken(col, 0.42);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 6, -r * 0.72); ctx.lineTo(s * 5, -r * 0.34);
      ctx.moveTo(s * 14, -r * 0.5); ctx.lineTo(s * 11, -r * 0.18);
      ctx.stroke();
    }
    ellipse(ctx, 0, r * 0.36, r * 0.5, r * 0.3);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
    face(ctx, c, 0, -r * 0.06, r, t, { col: lighten(col, 0.35), ph: 0.4, mood: o.mood });
    ctx.beginPath();
    ctx.moveTo(-3, r * 0.24); ctx.lineTo(3, r * 0.24); ctx.lineTo(0, r * 0.33);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.6);
    ctx.fill();
  },
  moong(ctx, c, t, o) {
    const col = o.col ?? c.s3, r = 13;
    ellipse(ctx, 0, r * 0.95, r * 1.5, r * 0.5);
    ctx.fillStyle = darken(c.wood, 0.45);
    ctx.fill();
    ctx.strokeStyle = darken(col, 0.2);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const sway = Math.sin(t * 1.6) * 2;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.9);
    ctx.quadraticCurveTo(sway * 0.4, r * 0.2, sway, -r * 0.4);
    ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(sway, -r * 0.4);
      ctx.rotate(s * 0.5);
      ellipse(ctx, s * 12, -2, 9, 4.5);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
      ellipse(ctx, s * 12, -3.5, 9, 4.5);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.restore();
    }
    ball(ctx, c, sway, -r * 0.4, r, col);
    face(ctx, c, sway, -r * 0.44, r, t, { col, ph: 1.2, mood: o.mood });
  },
  mushroom(ctx, c, t, o) {
    const col = o.col ?? c.s6, r = 16;
    rr(ctx, -7, -2, 14, r * 1.1, 6);
    ctx.fillStyle = darken(c.label, 0.28);
    ctx.fill();
    rr(ctx, -7, -4, 14, r * 1.1, 6);
    ctx.fillStyle = lighten(c.label, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r, -2);
    ctx.quadraticCurveTo(-r * 0.9, -r * 1.3, 0, -r * 1.3);
    ctx.quadraticCurveTo(r * 0.9, -r * 1.3, r, -2);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.94, -5);
    ctx.quadraticCurveTo(-r * 0.85, -r * 1.24, 0, -r * 1.24);
    ctx.quadraticCurveTo(r * 0.85, -r * 1.24, r * 0.94, -5);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -r * 0.4, -r * 0.78, r * 0.32, r * 0.16, -0.4);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
    for (const dx of [3, 8, -2]) {
      ellipse(ctx, dx, -8, 2.4, 1.8);
      ctx.fillStyle = lighten(col, 0.75);
      ctx.fill();
    }
    face(ctx, c, 0, 3, 9, t, { col: lighten(c.label, 0.3), ph: 2.1, mood: o.mood });
  },
  yeast(ctx, c, t, o) {
    const col = o.col ?? c.s2, r = 15, wob = 1 + 0.07 * Math.sin(t * 3.4);
    const bud = 6 + 1.2 * Math.sin(t * 2.2);
    ctx.beginPath();
    ctx.arc(bud, -r * 0.62, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.36);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bud, -r * 0.68, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    blob(ctx, 0, 3, r, r * 0.92, 6, 0.05, t * 2);
    ctx.fillStyle = darken(col, 0.36);
    ctx.fill();
    blob(ctx, 0, 0, r * wob, r * 0.92 * wob, 6, 0.05, t * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -r * 0.36, -r * 0.4, r * 0.3, r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
    face(ctx, c, 0, 1, r * 0.8, t, { col, ph: 0.8, mood: o.mood });
  },
  yoghurt(ctx, c, t, o) {
    const col = o.col ?? c.s1;
    ctx.strokeStyle = darken(col, 0.2);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const y = -4 + i * 7;
      ctx.beginPath();
      ctx.moveTo(-13, y);
      ctx.quadraticCurveTo(-19 - i * 3, y + Math.sin(t * 4 + i) * 3, -24 - i * 3, y);
      ctx.stroke();
    }
    rr(ctx, -13, -8, 28, 17, 8.5);
    ctx.fillStyle = darken(col, 0.36);
    ctx.fill();
    rr(ctx, -13, -11, 28, 17, 8.5);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, -10, -8.5, 22, 4, 2);
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.75);
    ctx.fill();
    face(ctx, c, 1, -3, 8.5, t, { col, ph: 1.7, mood: o.mood });
  },
  amoeba(ctx, c, t, o) {
    const col = o.col ?? c.s5, r = 16;
    for (const s of [-1, 1]) {
      ellipse(ctx, s * 7, r * 0.82, 5, 3.2, s * 0.3);
      ctx.fillStyle = darken(col, 0.4);
      ctx.fill();
      ellipse(ctx, s * 7, r * 0.74, 5, 3.2, s * 0.3);
      ctx.fillStyle = col;
      ctx.fill();
    }
    blob(ctx, 0, 3, r, r * 0.86, 7, 0.1, t * 2.4);
    ctx.fillStyle = darken(col, 0.36);
    ctx.fill();
    blob(ctx, 0, 0, r, r * 0.86, 7, 0.1, t * 2.4);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -r * 0.36, -r * 0.4, r * 0.3, r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.3, r * 0.18, r * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.22);
    ctx.fill();
    face(ctx, c, -r * 0.14, -r * 0.12, r * 0.72, t, { col, ph: 2.6, mood: o.mood });
  },
  human(ctx, c, t, o) {
    const col = o.col ?? c.s4, r = 13;
    rr(ctx, -r * 1.1, r * 0.72, r * 2.2, r * 0.9, 6);
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    rr(ctx, -r * 1.1, r * 0.62, r * 2.2, r * 0.9, 6);
    ctx.fillStyle = mix(c.s5, c.bgSurface, 0.3);
    ctx.fill();
    ball(ctx, c, 0, -2, r, col);
    ctx.beginPath();
    ctx.arc(0, -5, r * 0.98, Math.PI * 1.08, Math.PI * 1.92);
    ctx.closePath();
    ctx.fillStyle = darken(c.broth, 0.35);
    ctx.fill();
    face(ctx, c, 0, -2, r, t, { col, ph: 3.3, mood: o.mood });
  },
  fern(ctx, c, t, o) {
    const col = o.col ?? c.mold, r = 12;
    ctx.strokeStyle = darken(col, 0.22);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, r * 0.8);
      ctx.quadraticCurveTo(s * 5, -r * 0.2, s * 12, -r * 0.9);
      ctx.stroke();
      for (let i = 1; i <= 3; i++) {
        const u = i / 3.6;
        const lx = s * (5 * u * 2), ly = r * 0.8 - u * r * 1.8;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(s * 0.6);
        ellipse(ctx, 0, 0, 6.5, 3, 0);
        ctx.fillStyle = i === 2 ? col : darken(col, 0.18);
        ctx.fill();
        ctx.restore();
      }
    }
    ball(ctx, c, 0, r * 0.86, r * 0.72, col);
    face(ctx, c, 0, r * 0.84, r * 0.72, t, { col, ph: 0.6, mood: o.mood });
  },
  sponge(ctx, c, t, o) {
    const col = o.col ?? c.s2, r = 16;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, r);
    ctx.quadraticCurveTo(-r * 0.95, 0, -r * 0.5, -r * 0.8);
    ctx.lineTo(r * 0.5, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.95, 0, r * 0.5, r);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, r * 0.92);
    ctx.quadraticCurveTo(-r * 0.86, 0, -r * 0.44, -r * 0.8);
    ctx.lineTo(r * 0.44, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.86, 0, r * 0.44, r * 0.92);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -r * 0.24, -r * 0.3, 3.2, 2.4, 0.4);
    ctx.fillStyle = darken(col, 0.5);
    ctx.fill();
    ellipse(ctx, r * 0.26, r * 0.12, 2.6, 2, -0.3);
    ctx.fillStyle = darken(col, 0.5);
    ctx.fill();
    ellipse(ctx, -r * 0.3, -r * 0.5, r * 0.3, r * 0.12, -0.3);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
    face(ctx, c, 0, r * 0.3, r * 0.62, t, { col, ph: 4.1, mood: o.mood });
  },
  hotspring(ctx, c, t, o) {
    const col = o.col ?? c.s8;
    ctx.strokeStyle = alpha(c.warning, 0.9);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const x = -4 + i * 9;
      ctx.beginPath();
      ctx.moveTo(x, -14);
      ctx.quadraticCurveTo(x + 4, -20 - i * 3, x, -25 - i * 4);
      ctx.quadraticCurveTo(x - 4, -30 - i * 4, x, -34 - i * 3);
      ctx.stroke();
    }
    rr(ctx, -13, -6, 28, 17, 8.5);
    ctx.fillStyle = darken(col, 0.36);
    ctx.fill();
    rr(ctx, -13, -9, 28, 17, 8.5);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, -10, -6.5, 22, 4, 2);
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.75);
    ctx.fill();
    face(ctx, c, 1, -1, 8.5, t, { col, ph: 5.2, mood: o.mood });
  },
};

/**
 * One organism as a character, centred on (x, y), nominal radius 18 at s = 1.
 * o: { mood: 'calm' | 'ooh' | 'x', alpha, col (override the body colour) }
 */
export function drawCreature(ctx, c, key, x, y, s, t, o = {}) {
  const fn = ART[key] ?? ART.tiger;
  const col = o.col ?? sp(key).col;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.scale(s, s);
  fn(ctx, c, t, { ...o, col: c[col] ?? col });
  ctx.restore();
}

/** A tap target that matches what drawCreature painted. */
export function creatureHit(p, x, y, r = 22) {
  return Math.abs(p.x - x) <= r && Math.abs(p.y - y) <= r;
}

// -- the cabinet -------------------------------------------------------------

const woodOf = (c) => mix(c.bgSurface, c.wood, 0.34);
const frontOf = (c) => mix(c.bgSurface, c.wood, 0.5);

/** A wide drawer front with a pull: the piece the whole lesson is about. */
export function drawWideDrawer(ctx, c, x, y, w, h, o = {}) {
  const open = o.open ?? 0;
  const dx = x + open * 12;
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
  ctx.fill();
  rr(ctx, dx, y + 5, w, h, 9);
  ctx.fillStyle = darken(woodOf(c), 0.42);
  ctx.fill();
  rr(ctx, dx, y, w, h, 9);
  ctx.fillStyle = o.col ? mix(woodOf(c), c[o.col], 0.34) : frontOf(c);
  ctx.fill();
  ctx.strokeStyle = alpha(darken(woodOf(c), 0.5), 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, dx + 7, y + 4, w - 14, Math.max(3, h * 0.16), 2);
  ctx.fillStyle = alpha(lighten(woodOf(c), 0.4), 0.5);
  ctx.fill();
  if (o.handle !== false) {
    rr(ctx, dx + w - 34, y + h / 2 - 5, 22, 10, 5);
    ctx.fillStyle = darken(c.labelMuted, 0.25);
    ctx.fill();
    rr(ctx, dx + w - 34, y + h / 2 - 7, 22, 10, 5);
    ctx.fillStyle = c.labelMuted;
    ctx.fill();
  }
  return { x: dx, y, w, h };
}

/**
 * Ajji's cabinet: seven drawers, widest rank at the top. o: {
 *   reached  highest rank the filed organism has reached (-1 before it starts),
 *   checked  Set of ranks the learner has ticked,
 *   lit      'walk' | 'old' | 'three' | null  - a highlight for the top drawer
 * }
 */
export function drawCabinet(ctx, c, o = {}) {
  const b = LAY.cab;
  rr(ctx, b.x, b.y + 6, b.w, b.h, 13);
  ctx.fillStyle = darken(woodOf(c), 0.5);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 13);
  ctx.fillStyle = woodOf(c);
  ctx.fill();
  ctx.strokeStyle = alpha(darken(woodOf(c), 0.55), 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, b.x + 10, b.y + 8, b.w - 20, 5, 2.5);
  ctx.fillStyle = alpha(lighten(woodOf(c), 0.45), 0.5);
  ctx.fill();
  for (let i = 0; i < RANKS.length; i++) {
    const y = drawerY(i);
    const on = o.reached != null && i <= o.reached;
    const top = i === 0 && o.lit;
    const f = drawWideDrawer(ctx, c, b.x + 8, y, b.w - 16, LAY.drawer.h, {
      open: on ? 1 : 0,
      col: top ? o.lit : on ? 'good' : null,
    });
    const bg = on ? c.good : top ? c.warning : c.labelMuted;
    pill(ctx, c, RANKS[i], f.x + 12, f.y + f.h / 2, { bg, size: 14, align: 'left' });
    if (o.checked?.has(i)) drawTick(ctx, c, f.x + f.w - 14, f.y + f.h / 2, c.good);
  }
  return b;
}

/** Where the filed organism stands while the filing walks it down the cabinet. */
export function filingSpot(i) {
  return {
    x: LAY.cab.x + LAY.cab.w - 64,
    y: i < 0 ? LAY.cab.y - 18 : drawerY(i) + LAY.drawer.h / 2,
  };
}

// -- the ribosome RNA window, drawn ------------------------------------------

/**
 * One row of the window. letters is the taxon's row; o.diff marks the cells
 * that differ from the row being read against (null = this is the reference).
 * Every cell is a rounded bar, never a fillRect, so the legibility check does
 * not read the row as a label's container.
 */
export function drawRibbon(ctx, c, letters, x, y, w, h, o = {}) {
  const n = letters.length;
  const pitch = w / n;
  const bw = Math.max(2, pitch - 1.5);
  const same = o.sameCol ?? mix(c.bgDeep, c.labelMuted, 0.42);
  const diff = o.diffCol ?? c.warning;
  for (let i = 0; i < n; i++) {
    const d = o.diff ? o.diff[i] : false;
    rr(ctx, x + i * pitch, y + (d ? 0 : 2), bw, h - (d ? 0 : 4), 1.6);
    ctx.fillStyle = d ? diff : same;
    ctx.fill();
    if (d) {
      rr(ctx, x + i * pitch, y, bw, 3, 1.5);
      ctx.fillStyle = lighten(diff, 0.35);
      ctx.fill();
    }
  }
  return { pitch, bw };
}

/** Which cells of one taxon's row differ from another's (null for the reference itself). */
export function diffMask(a, b) {
  if (!b) return null;
  const A = RNA[a], B = RNA[b];
  return A.split('').map((ch, i) => ch !== B[i]);
}

/** A zoom on two changed cells, so the letters themselves are readable once. */
export function drawZoomPair(ctx, c, x, y, s) {
  const a = RNA.bact, b = RNA.hotspring;
  const i = a.split('').findIndex((ch, k) => ch !== b[k]);
  const j = a.split('').findIndex((ch, k) => ch !== b[k] && k > i);
  for (const [n, k, col] of [[0, i, c.warning], [1, j, c.warning]]) {
    const bx = x + n * (34 * s);
    // the cushion is drawn first and LARGER, so the tile itself is the panel the
    // legibility check reads the letter against (a smaller cushion wins instead)
    rr(ctx, bx - 3 * s, y + 3 * s, 32 * s, 32 * s, 8);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, bx, y, 26 * s, 26 * s, 6);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, bx + 3 * s, y + 3 * s, 20 * s, 4 * s, 2);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, Math.round(17 * s), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(n === 0 ? a[k] : b[k], bx + 13 * s, y + 14 * s);
  }
}

// -- the two schemes, drawn --------------------------------------------------

/** A trunk down the left with three branches, one per domain. Eukarya carries its kingdoms. */
export function drawDomainTree(ctx, c, x, y, w, o = {}) {
  const hBar = 44, gap = 24, kH = 26;
  const bx = x + 30, bw = w - 30;
  const yEuk = y + 2 * (hBar + gap);
  const mid = [y + hBar / 2, y + hBar + gap + hBar / 2, yEuk + hBar / 2];
  ctx.strokeStyle = alpha(c.labelMuted, 0.75);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 12, mid[0]);
  ctx.lineTo(x + 12, mid[2]);
  ctx.stroke();
  DOMAINS.forEach((d, i) => {
    const ry = i === 2 ? yEuk : y + i * (hBar + gap);
    const col = c[d.col];
    ctx.beginPath();
    ctx.moveTo(x + 12, mid[i]);
    ctx.lineTo(bx, mid[i]);
    ctx.stroke();
    rr(ctx, bx, ry + 5, bw, hBar, 10);
    ctx.fillStyle = darken(mix(c.bgSurface, col, 0.24), 0.4);
    ctx.fill();
    rr(ctx, bx, ry, bw, hBar, 10);
    ctx.fillStyle = mix(c.bgSurface, col, 0.24);
    ctx.fill();
    ctx.strokeStyle = alpha(col, 0.85);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    pill(ctx, c, d.name, bx + 14, ry + hBar / 2, { bg: col, size: 15, align: 'left' });
    if (o.quiet !== true) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.holds, bx + bw - 14, ry + hBar / 2);
    }
    if (o.specimen) drawCreature(ctx, c, o.specimen, bx + bw - 22, mid[i], 0.72 * (o.s ?? 1), o.t ?? 0, { mood: o.mood });
  });
  let kx = bx + 16;
  for (const k of [KINGDOMS[0], KINGDOMS[1], KINGDOMS[2]]) {
    kx += pill(ctx, c, k.name, kx, yEuk + hBar + kH / 2 + 4, { bg: c[k.col], size: 14, align: 'left' }).w + 8;
  }
  return yEuk + hBar + kH + 8;
}

/** A stack of small labelled bars: the five kingdoms, or the three domains, as a panel. */
export function drawMiniBars(ctx, c, items, x, y, w, pitch, o = {}) {
  const h = o.h ?? 34;
  items.forEach((it, i) => {
    const ry = y + i * pitch;
    const col = c[it.col];
    rr(ctx, x, ry + 4, w, h, 8);
    ctx.fillStyle = darken(mix(c.bgSurface, col, 0.2), 0.4);
    ctx.fill();
    rr(ctx, x, ry, w, h, 8);
    ctx.fillStyle = o.on ? mix(c.bgSurface, col, 0.42) : mix(c.bgSurface, col, 0.18);
    ctx.fill();
    rr(ctx, x + 6, ry + 5, 7, h - 10, 3.5);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(it.name, x + 24, ry + h / 2);
    if (o.mark === i) drawTick(ctx, c, x + w - 18, ry + h / 2, c.good);
    if (o.cross === i) drawCross(ctx, c, x + w - 18, ry + h / 2, c.bad);
  });
  return y + items.length * pitch;
}

/** The amber "look here" badge, drawn as shapes: the course font has no bang. */
export function drawBadge(ctx, c, x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y + 4.4, 1.4, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
}

/** One rung of the seven-level ladder: a nested bar with the rank and what it says. */
export function drawRung(ctx, c, i, x, y, w, value, o = {}) {
  const h = 32;
  const col = i === 0 ? c.warning : mix(c.s5, c.bgSurface, 0.72 - i * 0.06);
  rr(ctx, x, y + 4, w, h, 8);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s5, 0.3), 0.42);
  ctx.fill();
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = i === 0 ? mix(c.bgSurface, c.warning, 0.28) : col;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  const tag = pill(ctx, c, RANKS[i], x + 12, y + h / 2, { bg: i === 0 ? c.warning : c.s5, size: 14, align: 'left', ...(o.pop ?? {}) });
  if (o.tick) drawBadge(ctx, c, tag.x0 + tag.w + 14, y + h / 2);
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x + w - 14, y + h / 2);
}

// -- the model ---------------------------------------------------------------

export const WALK_PER_RANK = 0.26;
export const WALK_S = WALK_PER_RANK * 7;

/** One organism being filed down seven drawers, and what the learner has ticked. */
export class Filing {
  constructor() { this.reset('tiger'); }

  reset(key = 'tiger') {
    this.key = key;
    this.at = -1;            // the rank the organism is standing at (-1 = in hand)
    this.reached = -1;       // the widest rank it has entered
    this.phase = 'idle';
    this.t = 0;
    this.checked = new Set();
    return this;
  }

  get spec() { return sp(this.key); }
  get busy() { return this.phase !== 'idle'; }
  get walked() { return this.phase === 'idle' && this.reached >= 6; }
  get allChecked() { return this.reached >= 6 && this.checked.size === 7; }

  walk() {
    if (this.phase !== 'idle') return;
    this.phase = 'walk';
    this.t = 0;
    this.at = -1;
    this.reached = -1;
  }

  check(i) {
    if (i > this.reached) return false;
    this.checked.add(i);
    return true;
  }

  /** Where the organism is now, as a rank plus a fraction of the next one. */
  get progress() {
    if (this.phase !== 'walk') return this.at;
    return Math.min(6, this.t / WALK_PER_RANK - 1);
  }

  step(d) {
    if (this.phase !== 'walk') return null;
    this.t += d;
    this.at = Math.max(-1, Math.min(6, Math.floor(this.t / WALK_PER_RANK) - 1));
    this.reached = Math.max(this.reached, this.at);
    if (this.t >= WALK_S) {
      this.phase = 'idle';
      this.at = 6;
      this.reached = 6;
      this.t = 0;
      return 'walked';
    }
    return null;
  }
}
