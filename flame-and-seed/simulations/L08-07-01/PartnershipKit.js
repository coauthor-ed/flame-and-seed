/**
 * PartnershipKit - the shared model, art and look for L08-07-01, the pink
 * nodules lesson. One file holds all three scenes: the ledger the observe
 * slide fills in, the nitrogen mechanism the explain slide replays, and the
 * two rows of the sterile-soil what-if.
 *
 * THE MODEL. A partnership is an account with two sides. Side A gives one
 * thing and gets another; side B gives what A gets and gets what A gives.
 * Run the two sides together and each grows more than it can on its own, so
 * the lesson's one word is mutualism - both gain. The growth bars are an
 * INDEX, not a measurement: 100 is what a side grows in eight weeks with its
 * partner, and the other bar is what the same side manages alone. Every
 * number in this kit is the scene's own, and the Lens card says so.
 *
 * MODEL NUMBERS (the slides give none; these are the scene's own index):
 *   air four-fifths nitrogen (the bar is drawn at the slide's own 4/5; the
 *   measured figure is 78%, and the scene does not contradict the slide) - the
 *   only part of the air a plant cannot use
 *   moong  + rhizobia: the plant alone 34, together 100; the rhizobia
 *           alone 0, with the plant 82. Eight weeks, no nitrogen fertiliser.
 *   tree   + fungus:  the tree alone 58, together 100; the fungus alone
 *           12, with the tree 71. A potted sapling, one season.
 *   lichen on bare rock: the green cell alone 0 (no water held for it),
 *           together 90; the fungus alone 20, together 100.
 *   cow    + stomach microbes: the cow alone 8 (it cannot cut grass),
 *           together 100; the microbes alone 0, together 100.
 *   you    + gut microbes: you alone 62, together 100; the microbes
 *           alone 0, together 100.
 *   sterile-soil what-if, eight weeks: no rhizobia 16 cm / 2 pods, pale;
 *           rhizobia 42 cm / 16 pods, dark green; sterile plus a nitrogen
 *           sack 40 cm / 15 pods. A sack of fertiliser per field is the
 *           slide's own figure, and it is what the other row paid in sugar.
 * Colours are var(--sim-*) only. Not a scene: no class export.
 */
import { esc } from 'simulations/base/SimUi.js';

// -- Ink and faces -------------------------------------------------------------

/** Character ink. --sim-waste is a warm dark grey in BOTH themes, so eyes and
 *  mouths read the same on the light and the dark backdrop. */
const INK = 'var(--sim-waste)';

function eyes(x, y, r = 2.7) {
  return `<circle cx="${x - r * 2}" cy="${y}" r="${r}" fill="${INK}"/>`
    + `<circle cx="${x + r * 2}" cy="${y}" r="${r}" fill="${INK}"/>`;
}
function smile(x, y, w = 6) {
  return `<path d="M${x - w} ${y} q${w} ${w * 0.9} ${w * 2} 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
}
function face(x, y, r = 2.7, w = 6) { return eyes(x, y, r) + smile(x, y + r + 2.2, w); }

// -- Art -----------------------------------------------------------------------

const S = (body, cls = '') => `<svg class="pk-art ${cls}" viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;

const SOIL = '<ellipse class="pk-soil" cx="50" cy="88" rx="40" ry="8"/>';

/** A cushion: the same shapes again, dropped a few px and darkened, so every
 *  thing in the course art sits on its own shade (house style 4.5). */
const cushion = (body, dy = 5) => `<g class="pk-cushion" transform="translate(0 ${dy})">${body}</g>`;

/** A moong leaf is three leaflets. That is what makes the plant recognisable. */
const triptych = (x, y, r, rot) => `<g transform="rotate(${rot} ${x} ${y})">
  <ellipse class="pk-leaf" cx="${x - r * 0.95}" cy="${y + r * 0.3}" rx="${r}" ry="${r * 0.48}" transform="rotate(-32 ${x - r * 0.95} ${y + r * 0.3})"/>
  <ellipse class="pk-leaf" cx="${x + r * 0.95}" cy="${y + r * 0.3}" rx="${r}" ry="${r * 0.48}" transform="rotate(32 ${x + r * 0.95} ${y + r * 0.3})"/>
  <ellipse class="pk-leaf" cx="${x}" cy="${y - r * 0.35}" rx="${r * 0.85}" ry="${r * 0.55}"/></g>`;

const PODS = '<ellipse class="pk-pod" cx="30" cy="72" rx="5" ry="12" transform="rotate(-14 30 72)"/>'
  + '<ellipse class="pk-pod" cx="41" cy="64" rx="4.4" ry="10" transform="rotate(-8 41 64)"/>'
  + '<ellipse class="pk-pod" cx="62" cy="70" rx="4.6" ry="11" transform="rotate(10 62 70)"/>';

/** A young moong: three leaflets a leaf, pods hanging, and the pink nodules
 *  the whole lesson is about, sitting on the roots in the soil. */
const MOONG_BODY = `<path class="pk-stem" d="M50 88 L50 34" fill="none"/>
  ${triptych(24, 60, 10, -8)}${triptych(76, 52, 10, 8)}${triptych(50, 38, 11, 0)}
  ${PODS}
  <ellipse class="pk-shine" cx="45" cy="30" rx="5" ry="3" transform="rotate(-30 45 30)"/>
  ${face(50, 37, 2.5, 5)}`;
const ART_MOONG = S(`${cushion(MOONG_BODY)}
  ${SOIL}
  <path class="pk-root" d="M50 86 q-9 3 -16 3 M50 86 q9 4 16 4" fill="none"/>
  <circle class="pk-nodule" cx="32" cy="88" r="6"/><circle class="pk-nodule" cx="68" cy="89" r="5"/>
  ${MOONG_BODY}`);

/** Rhizobia: a cluster of faced bacteria, the pink of a cut nodule. */
const RHIZ_BODY = `<circle class="pk-bug" cx="32" cy="50" r="15"/>
  <circle class="pk-bug" cx="64" cy="44" r="18"/>
  <circle class="pk-bug" cx="48" cy="72" r="13"/>
  <ellipse class="pk-shine" cx="58" cy="36" rx="6" ry="3.2" transform="rotate(-25 58 36)"/>
  ${face(64, 43, 3.2, 7.5)}`;
const ART_RHIZOBIA = S(`${cushion(RHIZ_BODY)}${RHIZ_BODY}`);

/** A young tree. */
const ART_TREE = S(`${SOIL}
  <path class="pk-wood" d="M50 86 L50 50" fill="none"/>
  <circle class="pk-leaf" cx="32" cy="50" r="16"/>
  <circle class="pk-leaf" cx="68" cy="50" r="16"/>
  <circle class="pk-leaf" cx="50" cy="33" r="23"/>
  <ellipse class="pk-shine" cx="40" cy="24" rx="7" ry="4" transform="rotate(-25 40 24)"/>
  ${face(50, 32, 3.2, 7)}`);

/** The fungus on a tree's roots: a cap with a face. */
const ART_FUNGUS = S(`<ellipse class="pk-shade" cx="50" cy="82" rx="26" ry="7"/>
  <path class="pk-cream" d="M50 80 L50 54" fill="none"/>
  <path class="pk-cap" d="M22 56 Q50 20 78 56 Z"/>
  <ellipse class="pk-shine" cx="38" cy="42" rx="7" ry="3.4" transform="rotate(-28 38 42)"/>
  ${face(50, 48, 3, 6.5)}`);

/** A lichen: a crust on bare rock. */
const ART_LICHEN = S(`<path class="pk-rock" d="M12 86 L30 54 L70 54 L88 86 Z"/>
  <ellipse class="pk-shine" cx="34" cy="64" rx="7" ry="3" transform="rotate(-24 34 64)"/>
  <path class="pk-crust" d="M20 82 Q24 60 44 57 Q64 54 76 66 Q82 74 78 84 Z"/>
  ${face(48, 70, 2.9, 6.5)}`);

/** The green cell half of the lichen. */
const CELL_BODY = `<circle class="pk-cell" cx="50" cy="50" r="27"/>
  <ellipse class="pk-chl" cx="30" cy="66" rx="9" ry="4.6" transform="rotate(-18 30 66)"/>
  <ellipse class="pk-chl" cx="71" cy="34" rx="8" ry="4.2" transform="rotate(22 71 34)"/>
  <ellipse class="pk-shine" cx="37" cy="31" rx="6" ry="3.2" transform="rotate(-30 37 31)"/>
  ${face(50, 48, 3.6, 8)}`;
const ART_GREENCELL = S(`${cushion(CELL_BODY)}${CELL_BODY}`);

/** A cow, chewing. */
const ART_COW = S(`${SOIL}
  <path class="pk-grass" d="M13 86 q1 -10 5 -12 M19 86 q-1 -8 1 -11" fill="none"/>
  <rect class="pk-cow" x="16" y="50" width="50" height="28" rx="13"/>
  <rect class="pk-cow-leg" x="24" y="72" width="8" height="14" rx="4"/>
  <rect class="pk-cow-leg" x="52" y="72" width="8" height="14" rx="4"/>
  <ellipse class="pk-spot" cx="36" cy="58" rx="9" ry="6.5"/>
  <path class="pk-cow" d="M66 32 q-8 -9 -3 -13 q7 3 9 9Z"/>
  <path class="pk-cow" d="M86 32 q8 -9 3 -13 q-7 3 -9 9Z"/>
  <rect class="pk-cow" x="62" y="28" width="28" height="28" rx="12"/>
  <ellipse class="pk-muzzle" cx="76" cy="50" rx="8" ry="5.5"/>
  ${eyes(70, 38, 2.5)}${eyes(82, 38, 2.5)}<ellipse class="pk-nostril" cx="73" cy="50" rx="1.3" ry="1.8"/><ellipse class="pk-nostril" cx="79" cy="50" rx="1.3" ry="1.8"/>`);

/** The microbes in a cow's first stomach: a warm vat and three of them. */
const VAT_BODY = `<path class="pk-vat" d="M14 30 L86 30 Q80 80 50 80 Q20 80 14 30Z"/>
  <ellipse class="pk-vatlip" cx="50" cy="30" rx="36" ry="7"/>
  <circle class="pk-bug" cx="33" cy="50" r="11"/>
  <circle class="pk-bug" cx="64" cy="47" r="13"/>
  <circle class="pk-bug" cx="48" cy="69" r="10"/>
  <ellipse class="pk-shine" cx="60" cy="40" rx="5" ry="2.8" transform="rotate(-25 60 40)"/>
  ${face(64, 46, 2.6, 5.5)}`;
const ART_VATMICROBES = S(`${cushion(VAT_BODY)}${VAT_BODY}`);

/** You: Kabir, eight, the one doing the dealing. */
const ART_YOU = S(`<circle class="pk-ear" cx="20" cy="54" r="6"/>
  <circle class="pk-ear" cx="80" cy="54" r="6"/>
  <circle class="pk-skin" cx="50" cy="52" r="28"/>
  <path class="pk-hair" d="M22 46 Q24 18 50 18 Q76 18 78 46 Q68 33 50 33 Q32 33 22 46Z"/>
  <ellipse class="pk-blush" cx="33" cy="58" rx="6" ry="3.6"/>
  <ellipse class="pk-blush" cx="67" cy="58" rx="6" ry="3.6"/>
  ${face(50, 50, 3.2, 7)}`);

/** Your gut microbes: a row of them along a gut tube. */
const ART_GUTMICROBES = S(`<path class="pk-gut" d="M12 50 Q30 24 50 40 Q70 56 88 34" fill="none"/>
  <path class="pk-gut" d="M12 66 Q34 48 56 64 Q72 76 88 60" fill="none"/>
  <circle class="pk-bug" cx="30" cy="42" r="10"/>
  <circle class="pk-bug" cx="56" cy="46" r="12"/>
  <circle class="pk-bug" cx="76" cy="58" r="10"/>
  <ellipse class="pk-shine" cx="52" cy="40" rx="5" ry="2.8" transform="rotate(-25 52 40)"/>
  ${face(56, 45, 2.5, 5.5)}`);

export const ART = {
  moong: ART_MOONG, rhizobia: ART_RHIZOBIA, tree: ART_TREE, fungus: ART_FUNGUS,
  lichen: ART_LICHEN, greencell: ART_GREENCELL, cow: ART_COW,
  vatmicrobes: ART_VATMICROBES, you: ART_YOU, gutmicrobes: ART_GUTMICROBES,
};

// -- The five partnerships -----------------------------------------------------

/**
 * One account. `give` is what side A hands over, `get` is what side A receives;
 * side B's two columns are the same pair read the other way round. `apart` and
 * `together` are the growth index for (side A, side B) in each run.
 */
export const PARTNERSHIPS = [
  {
    key: 'moong',
    pair: 'moong + rhizobia',
    short: 'moong',
    title: 'Moong and root bacteria',
    host: 'Moong and rhizobia',
    sides: [{ name: 'moong', art: 'moong' }, { name: 'rhizobia', art: 'rhizobia' }],
    give: { who: 'the moong gives', options: ['sugar', 'water', 'nitrogen'], answer: 'sugar', flows: 'sugar', col: '--sim-glucose' },
    get: { who: 'the moong gets', options: ['nitrogen', 'sugar', 'minerals'], answer: 'nitrogen', flows: 'nitrogen', col: '--sim-nutrient' },
    apart: { a: 34, b: 0, note: 'no rhizobia' },
    together: { a: 100, b: 82 },
    zoom: { art: 'nodule', c1: 'nodule: 10x', c2: 'bacteria: 1000x' },
    verdict: 'sugar for nitrogen',
  },
  {
    key: 'tree',
    pair: 'tree + fungus',
    short: 'tree',
    title: 'Tree and fungus',
    host: 'Tree and fungus',
    sides: [{ name: 'tree', art: 'tree' }, { name: 'fungus', art: 'fungus' }],
    give: { who: 'the tree gives', options: ['sugar', 'minerals', 'water'], answer: 'sugar', flows: 'sugar', col: '--sim-glucose' },
    get: { who: 'the tree gets', options: ['water', 'nitrogen', 'minerals'], answer: 'minerals', flows: 'minerals', col: '--sim-series-5' },
    apart: { a: 58, b: 12, note: 'no fungus' },
    together: { a: 100, b: 71 },
    zoom: { art: 'sheath', c1: 'root tip: 10x', c2: 'fungus: 1000x' },
    verdict: 'sugar for minerals',
  },
  {
    key: 'lichen',
    pair: 'green cell + fungus',
    short: 'lichen',
    title: 'A lichen on bare rock',
    host: 'Lichen on bare rock',
    sides: [{ name: 'green cell', art: 'greencell' }, { name: 'fungus', art: 'fungus' }],
    give: { who: 'the green cell gives', options: ['sugar', 'minerals', 'water'], answer: 'sugar', flows: 'sugar', col: '--sim-glucose' },
    get: { who: 'the green cell gets', options: ['water', 'sugar', 'minerals'], answer: 'water', flows: 'water', col: '--sim-water' },
    apart: { a: 0, b: 20, note: 'on bare rock' },
    together: { a: 90, b: 100 },
    zoom: { art: 'wrapped', c1: 'wrapped: 10x', c2: 'each: 1000x' },
    verdict: 'sugar for water',
  },
  {
    key: 'cow',
    pair: 'cow + microbes',
    short: 'cow',
    title: 'A cow and its stomach microbes',
    host: 'Cow and stomach microbes',
    sides: [{ name: 'cow', art: 'cow' }, { name: 'stomach microbes', art: 'vatmicrobes' }],
    give: { who: 'the cow gives', options: ['a warm, wet vat', 'grass', 'sunlight'], answer: 'a warm, wet vat', flows: 'a warm vat', col: '--sim-series-8' },
    get: { who: 'the cow gets', options: ['cut cellulose', 'made vitamins', 'fixed nitrogen'], answer: 'cut cellulose', flows: 'cut cellulose', col: '--sim-series-3' },
    apart: { a: 8, b: 0, note: 'no microbes' },
    together: { a: 100, b: 100 },
    zoom: { art: 'vat', c1: 'stomach: 10x', c2: 'microbes: 1000x' },
    verdict: 'a vat for cut cellulose',
  },
  {
    key: 'human',
    pair: 'you + microbes',
    short: 'you',
    title: 'You and your gut microbes',
    host: 'You and gut microbes',
    sides: [{ name: 'you', art: 'you' }, { name: 'gut microbes', art: 'gutmicrobes' }],
    give: { who: 'you give', options: ['food and a home', 'sunlight', 'sugar'], answer: 'food and a home', flows: 'food, a home', col: '--sim-series-7' },
    get: { who: 'you get', options: ['vitamins, cut fibre', 'made starch', 'fixed nitrogen'], answer: 'vitamins, cut fibre', flows: 'vitamins, cut fibre', col: '--sim-series-3' },
    apart: { a: 62, b: 0, note: 'no microbes' },
    together: { a: 100, b: 100 },
    zoom: { art: 'gut', c1: 'gut: 10x', c2: 'microbes: 1000x' },
    verdict: 'a home for vitamins',
  },
];

export const byKey = (k) => PARTNERSHIPS.find((p) => p.key === k) || PARTNERSHIPS[0];

/** The zoomed-in detail each account carries on its partner card: the Lens says
 *  every one of them is a close-up drawn at ten times, with what is inside it
 *  at a thousand. */
const ZOOM = {
  nodule: `<circle class="pk-zshade" cx="30" cy="30" r="28"/><circle class="pk-zoom-nodule" cx="30" cy="30" r="25"/>
    <circle class="pk-zoom-bug" cx="21" cy="24" r="3.4"/><circle class="pk-zoom-bug" cx="38" cy="26" r="3.8"/>
    <circle class="pk-zoom-bug" cx="29" cy="38" r="3.2"/><circle class="pk-zoom-bug" cx="16" cy="35" r="2.6"/>
    <circle class="pk-zoom-bug" cx="41" cy="38" r="2.4"/>`,
  sheath: `<circle class="pk-zshade" cx="30" cy="30" r="28"/><circle class="pk-zoom-root" cx="30" cy="30" r="25"/>
    <path class="pk-zoom-hypha" d="M14 40 Q22 30 18 20 M30 44 Q30 30 30 16 M46 40 Q38 30 42 20" fill="none"/>
    <circle class="pk-zoom-hyphadot" cx="30" cy="14" r="4"/>`,
  wrapped: `<circle class="pk-zshade" cx="30" cy="30" r="28"/><circle class="pk-zoom-hypha" cx="30" cy="30" r="25"/>
    <circle class="pk-zoom-cell" cx="30" cy="30" r="13"/><circle class="pk-zoom-bug" cx="19" cy="20" r="3.4"/>
    <circle class="pk-zoom-bug" cx="42" cy="22" r="3.4"/><circle class="pk-zoom-bug" cx="20" cy="41" r="3"/>
    <circle class="pk-zoom-bug" cx="41" cy="40" r="3"/>`,
  vat: `<circle class="pk-zshade" cx="30" cy="30" r="28"/><circle class="pk-zoom-vat" cx="30" cy="30" r="25"/>
    <circle class="pk-zoom-bug" cx="22" cy="24" r="4.2"/><circle class="pk-zoom-bug" cx="37" cy="26" r="4.6"/>
    <circle class="pk-zoom-bug" cx="30" cy="40" r="3.8"/>`,
  gut: `<circle class="pk-zshade" cx="30" cy="30" r="28"/><circle class="pk-zoom-vat" cx="30" cy="30" r="25"/>
    <path class="pk-zoom-hypha" d="M12 38 Q22 22 30 30 Q40 40 48 24" fill="none"/>
    <circle class="pk-zoom-bug" cx="21" cy="28" r="3.8"/><circle class="pk-zoom-bug" cx="38" cy="30" r="4.2"/>`,
};

export function zoomSvg(art) {
  return `<svg class="pk-zoom" viewBox="0 0 60 60" aria-hidden="true">${ZOOM[art] || ZOOM.nodule}</svg>`;
}

// -- Markup builders -----------------------------------------------------------

/** One partner card: the character, its name, and the Lens's magnified detail. */
export function sideCard(p, i, withZoom) {
  const s = p.sides[i];
  const zoom = withZoom && i === 1 && p.zoom
    ? `<span class="pk-zoomwrap">${zoomSvg(p.zoom.art)}
        <span class="sim-tag pk-zoomsay">${esc(p.zoom.c1)}</span>
        <span class="sim-tag pk-zoomsay">${esc(p.zoom.c2)}</span></span>`
    : '';
  return `<div class="pk-side pk-side--${i}">
    <span class="pk-side__art">${ART[s.art]}</span>
    <span class="pk-side__body"><span class="pk-side__name">${esc(s.name)}</span>${zoom}</span></div>`;
}

/** The exchange strip between the two cards: what goes one way, what comes back. */
export function flowHtml(p) {
  return `<div class="pk-flows" role="img" aria-label="${esc(p.give.flows)} one way, ${esc(p.get.flows)} the other">
    <span class="pk-flow pk-flow--out" style="--c:var(${p.give.col})"><span class="pk-flow__n">${esc(p.give.flows)}</span>
      <span class="pk-flow__a" aria-hidden="true">\u2192</span></span>
    <span class="pk-flow__mid" aria-hidden="true"></span>
    <span class="pk-flow pk-flow--back" style="--c:var(${p.get.col})"><span class="pk-flow__a" aria-hidden="true">\u2192</span>
      <span class="pk-flow__n">${esc(p.get.flows)}</span></span></div>`;
}

/** One ledger column: the question, the learner's answer, and the three choices. */
export function columnHtml(p, which) {
  const q = which === 'give' ? p.give : p.get;
  const opts = q.options.map((o, i) =>
    `<button type="button" class="pk-opt" data-col="${which}" data-opt="${esc(o)}" data-i="${i}"
       aria-label="${esc(q.who)}: ${esc(o)}">${esc(o)}</button>`).join('');
  return `<div class="pl-col" data-col="${which}">
    <span class="pk-colwho">${esc(q.who)}</span>
    <span class="pk-colval" data-val="${which}"><span class="pk-q" aria-hidden="true">?</span></span>
    <div class="pk-opts">${opts}</div></div>`;
}

/** One growth bar: a name, a track that fills, and the index it reached. */
export function barHtml(name, value, colVar) {
  return `<div class="pk-bar">
    <span class="pk-bar__n">${esc(name)}</span>
    <span class="pk-track" style="--w:${Math.max(0, Math.min(100, value))}%;--c:var(${colVar})">
      <span class="pk-fill"></span></span>
    <span class="pk-bar__v">${value}</span></div>`;
}

/** The two runs of one account: each side alone, then each side with its partner. */
export function runsHtml(p) {
  const a = p.sides[0].name;
  const b = p.sides[1].name;
  return `<div class="pl-runs">
    <div class="pl-run">
      <span class="pk-runhead"><b>apart</b><span>${esc(p.apart.note)}</span></span>
      ${barHtml(a, p.apart.a, '--sim-series-3')}${barHtml(b, p.apart.b, '--sim-series-5')}
    </div>
    <div class="pl-run">
      <span class="pk-runhead"><b>together</b><span>${esc(p.host)}</span></span>
      ${barHtml(a, p.together.a, '--sim-series-3')}${barHtml(b, p.together.b, '--sim-series-5')}
    </div></div>`;
}

/** A moong seedling for the sterile-soil what-if: three leaflets a leaf, a
 *  couple of pods, and the face that goes cross-eyed when the row is short of
 *  nitrogen. `pale` yellows the leaves; `pods` counts the pods on the plant. */
export function seedlingSvg(o = {}) {
  const cls = `pk-seedling${o.pale ? ' pk-seedling--pale' : ''}${o.big ? ' pk-seedling--big' : ''}`;
  const n = Math.max(0, Math.min(3, o.pods ?? 2));
  const pods = [[16, 58], [30, 50], [45, 60]].slice(0, n)
    .map(([x, y], i) => `<ellipse class="pk-pod" cx="${x}" cy="${y}" rx="3.4" ry="8" transform="rotate(${i % 2 ? 9 : -9} ${x} ${y})"/>`).join('');
  return `<svg class="${cls}" viewBox="0 0 60 90" aria-hidden="true">
    <ellipse class="pk-soil" cx="30" cy="80" rx="26" ry="6"/>
    <path class="pk-stem" d="M30 80 L30 32" fill="none"/>
    ${triptych(12, 52, 7, -10)}${triptych(48, 46, 7, 10)}
    ${pods}
    <circle class="pk-leaf" cx="30" cy="26" r="10"/>
    <ellipse class="pk-shine" cx="26" cy="22" rx="4" ry="2.2" transform="rotate(-30 26 22)"/>
    ${o.pale ? eyes(30, 25, 2.2) : face(30, 25, 2.2, 4.6)}</svg>`;
}

// -- Shared look -----------------------------------------------------------------

/** The art's own palette, shared by all three scenes. */
export const PART_ART_CSS = `
.pk-art { width: 100%; max-width: 92px; height: auto; display: block; }
.pk-soil { fill: color-mix(in oklab, var(--sim-waste) 62%, var(--sim-bg-deep)); }
.pk-stem, .pk-root, .pk-wood, .pk-cream, .pk-grass, .pk-gut {
  stroke: var(--sim-series-3); stroke-width: 6; stroke-linecap: round; }
.pk-root, .pk-grass, .pk-gut { stroke: color-mix(in oklab, var(--sim-series-3) 60%, var(--sim-waste)); stroke-width: 3; }
.pk-wood { stroke: var(--sim-waste); stroke-width: 9; }
.pk-cream { stroke: color-mix(in oklab, var(--sim-glucose) 45%, var(--sim-label)); stroke-width: 11; }
.pk-leaf { fill: var(--sim-series-3); }
.pk-pod { fill: var(--sim-glucose); }
.pk-pod--few { fill: color-mix(in oklab, var(--sim-glucose) 45%, var(--sim-waste)); }
.pk-nodule { fill: var(--sim-protein); }
.pk-bug, .pk-spot { fill: var(--sim-protein); }
.pk-cushion { fill: color-mix(in oklab, var(--sim-bg-deep) 70%, var(--sim-waste)); }
.pk-shade { fill: color-mix(in oklab, var(--sim-protein) 40%, var(--sim-bg-deep)); }
.pk-shine { fill: color-mix(in oklab, var(--sim-label) 45%, var(--sim-series-3)); opacity: 0.6; }
.pk-cell { fill: color-mix(in oklab, var(--sim-series-3) 70%, var(--sim-water)); }
.pk-chl { fill: color-mix(in oklab, var(--sim-series-3) 60%, var(--sim-nucleus)); }
.pk-rock { fill: color-mix(in oklab, var(--sim-stroke) 62%, var(--sim-bg-deep)); }
.pk-crust { fill: color-mix(in oklab, var(--sim-series-3) 45%, var(--sim-stroke)); }
.pk-cap { fill: var(--sim-glucose); }
.pk-cow { fill: color-mix(in oklab, var(--sim-label) 76%, var(--sim-glucose)); }
.pk-cow-leg { fill: color-mix(in oklab, var(--sim-label) 60%, var(--sim-glucose)); }
.pk-muzzle { fill: var(--sim-protein); }
.pk-nostril { fill: var(--sim-waste); }
.pk-vat { fill: color-mix(in oklab, var(--sim-protein) 34%, var(--sim-bg-surface)); }
.pk-vatlip { fill: color-mix(in oklab, var(--sim-protein) 60%, var(--sim-bg-surface)); }
.pk-skin { fill: var(--sim-series-8); }
.pk-ear { fill: color-mix(in oklab, var(--sim-series-8) 80%, var(--sim-waste)); }
.pk-hair { fill: var(--sim-deep); }
.pk-blush { fill: color-mix(in oklab, var(--sim-series-6) 55%, var(--sim-series-8)); opacity: 0.8; }

/* the Lens's magnified detail */
.pk-tick { display: inline-block; width: 13px; height: 7px; margin-right: 5px;
  border-left: 3px solid currentColor; border-bottom: 3px solid currentColor;
  transform: rotate(-45deg) translate(1px, -2px); vertical-align: middle; }
.pk-zoom { width: 100%; max-width: 46px; height: auto; display: block; }
.pk-zoomwrap { display: flex; flex-direction: column; align-items: center; gap: 3px; }
.pk-zoomsay { font-size: var(--sim-text-sm); background: var(--sim-accent); color: var(--sim-bg-deep);
  border-color: var(--sim-accent); padding: 2px var(--sim-space-2); white-space: nowrap; }
.pk-zshade { fill: color-mix(in oklab, var(--sim-label-muted) 40%, var(--sim-bg-deep)); }
.pk-zoom-nodule { fill: color-mix(in oklab, var(--sim-protein) 72%, var(--sim-label)); }
.pk-zoom-root { fill: color-mix(in oklab, var(--sim-glucose) 40%, var(--sim-waste)); }
.pk-zoom-hypha { fill: color-mix(in oklab, var(--sim-glucose) 55%, var(--sim-label)); }
.pk-zoom-hyphadot { fill: var(--sim-glucose); }
.pk-zoom-cell { fill: var(--sim-series-3); }
.pk-zoom-vat { fill: color-mix(in oklab, var(--sim-protein) 40%, var(--sim-bg-surface)); }
.pk-zoom-bug { fill: var(--sim-protein); }
.pk-seedling { width: 100%; max-width: 46px; height: auto; display: block; }
.pk-seedling--pale .pk-leaf, .pk-seedling--pale .pk-pod { fill: var(--sim-glucose); }
.pk-seedling--pale .pk-pod { fill: color-mix(in oklab, var(--sim-glucose) 40%, var(--sim-waste)); }
.pk-seedling--big { max-width: 58px; }
`;

/** A checkmark drawn in CSS, not a glyph: the course font's tick does not
 *  survive every host, and a box where a tick should be is worse than a shape. */
export function tickMark() { return '<span class="pk-tick" aria-hidden="true"></span>'; }
