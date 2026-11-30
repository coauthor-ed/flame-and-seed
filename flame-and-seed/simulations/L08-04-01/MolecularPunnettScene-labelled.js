/**
 * MolecularPunnettScene-labelled - blk-l08-04-01-s03 (explain). The summary
 * slide's five paragraphs as five boards: the two spellings of the gene and the
 * protein each makes; the three seeds and what each one's starch does; the words
 * allele, genotype and phenotype with a square that counts one way and shows the
 * other; the three definitions; and the history, from the enzyme in Book V to the
 * gene read out in 1990.
 *
 * Beats (splitSteps() counts 5):
 *   0 Spell  - R and r side by side: the tape with its 800-letter block at the 3'
 *              end, the whole protein beside the same chain stopped early.
 *   1 Seeds  - RR, rr and Rr, each with its starch and the shape it dries to.
 *   2 Words  - allele, genotype, phenotype, and a live count-by dial: the square
 *              says 1 : 2 : 1, the seeds say 3 : 1.
 *   3 Say    - the three definitions, and which spelling works and which is broken.
 *   4 Book   - the timeline: the enzyme, then the gene, then the reading of it.
 *
 * DomSimulation: cards, definition rows, tally bins and a timeline are all
 * columns and chips, so the moves are CSS transitions and there is no frame
 * loop (S5). One live control per beat: replay the fold, replay the drying, the
 * count-by dial, point at the working spelling, and step the timeline.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';
import {
  geneTapeSvg, proteinSvg, starchSvg, seedSvg,
  fraction, phenotypeOf, GENES,
} from './MolecularPunnettKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_SPELL = 0, S_SEEDS = 1, S_WORDS = 2, S_SAY = 3, S_BOOK = 4;

/** The F1 square's four boxes, and the sixteen seeds a bigger sample would give. */
const SQUARE_BOXES = ['RR', 'Rr', 'rR', 'rr'];
const F2_ROUND = 12, F2_WRINKLED = 4;
const STOPS = [
  { book: 'Book V', say: 'the enzyme: it works, or it does not' },
  { book: 'Book VI', say: 'the factor: a gene' },
  { book: '1990', say: 'the gene, read letter by letter' },
];
const RECAP = [
  'the factor: a gene',
  'dominant: a working enzyme',
  'recessive: a broken one',
  'what he counted: chemistry',
];

const CSS = STORY_DOM_CSS + `
.mp { display: flex; flex-direction: column; gap: var(--sim-space-4); padding: var(--sim-space-4); }
.mp-beat { display: none; flex-direction: column; gap: var(--sim-space-3); }
.sim-ui[data-step="0"] .mp-beat--spell,
.sim-ui[data-step="1"] .mp-beat--seeds,
.sim-ui[data-step="2"] .mp-beat--words,
.sim-ui[data-step="3"] .mp-beat--say,
.sim-ui[data-step="4"] .mp-beat--book { display: flex; }
.mp-head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sim-space-2); }
.mp-title { margin: 0; font-weight: 800; font-size: var(--sim-text-lg); color: var(--sim-label); }
.mp-tag { font-weight: 800; font-size: var(--sim-text-sm); color: var(--sim-bg-deep);
  background: var(--sim-accent); border-radius: var(--sim-radius-pill);
  padding: var(--sim-space-1) var(--sim-space-3); }
.mp-tag--good { background: var(--sim-good); }
.mp-tag--bad { background: var(--sim-bad); }
.mp-tag--mute { background: var(--sim-label-muted); }

/* the cards, used on beats 0, 1 and 2 */
.mp-row { display: grid; gap: var(--sim-space-3); }
.mp-row--2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.mp-row--3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.mp-card { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2);
  padding: var(--sim-space-3); border-radius: var(--sim-radius-lg);
  background: var(--sim-bg-surface); border: 3px solid transparent;
  box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-bg-deep) 55%, transparent);
  transition: border-color 0.35s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); }
.mp-card--lit { border-color: var(--sim-accent); transform: translateY(-5px); }
.mp-card__head { display: flex; flex-wrap: wrap; justify-content: center;
  align-items: center; gap: var(--sim-space-2); }
.mp-letter { display: grid; place-items: center; width: 34px; height: 34px;
  border-radius: 50%; font-weight: 800; font-size: var(--sim-text-lg); color: var(--sim-bg-deep); }
.mp-letter--R { background: var(--sim-series-3); }
.mp-letter--r { background: var(--sim-glucose); }
.mp-say { margin: 0; font-weight: 700; font-size: var(--sim-text-sm);
  color: var(--sim-label-muted); text-align: center; }

/* the art */
.mp-tape { width: 100%; max-width: 210px; height: auto; display: block; }
.mp-cell { fill: var(--sim-series-3); }
.mp-cell--ins { fill: var(--sim-glucose); }
.mp-protein { width: 100%; max-width: 128px; height: auto; display: block; }
.mp-pocket { fill: none; stroke: var(--sim-accent); stroke-width: 2.5;
  stroke-dasharray: 5 4; }
.mp-cut { stroke: var(--sim-glucose); stroke-width: 2.5; stroke-dasharray: 3 4;
  stroke-linecap: round; }
.mp-bead--a { fill: var(--sim-series-1); }
.mp-bead--b { fill: var(--sim-series-5); }
.mp-bead--squint .mp-face { stroke: var(--sim-bg-deep); fill: none; stroke-width: 2.4; stroke-linecap: round; }
.mp-face { fill: var(--sim-bg-deep); }
.mp-cushion { fill: color-mix(in oklab, var(--sim-bg-deep) 55%, var(--sim-label)); opacity: 0.55; }
.mp-shine { fill: var(--sim-label); opacity: 0.4; }
.mp-glu { fill: var(--sim-glucose); stroke: color-mix(in oklab, var(--sim-glucose) 60%, var(--sim-bg-deep));
  stroke-width: 2.5; }
.mp-link { stroke: color-mix(in oklab, var(--sim-glucose) 55%, var(--sim-bg-deep)); stroke-width: 3; }
.mp-water { fill: var(--sim-water); }
.mp-starch { width: 100%; max-width: 220px; height: auto; display: block; }
.mp-seed { width: 100%; max-width: 92px; height: auto; display: block; }
.mp-seed__body { fill: var(--sim-series-3); }
.mp-seed__cushion { fill: color-mix(in oklab, var(--sim-bg-deep) 55%, var(--sim-label)); opacity: 0.5; }
.mp-hilum { fill: color-mix(in oklab, var(--sim-series-3) 40%, var(--sim-label)); }
.mp-seed--sad .mp-seed__body, .mp-seed--unsure .mp-seed__body {
  fill: color-mix(in oklab, var(--sim-series-3) 55%, var(--sim-waste)); }
.mp-seed .mp-face { fill: color-mix(in oklab, var(--sim-bg-deep) 70%, var(--sim-waste)); }
.mp-seed .mp-face path { fill: none; stroke: color-mix(in oklab, var(--sim-bg-deep) 70%, var(--sim-waste));
  stroke-width: 2.4; stroke-linecap: round; }

/* beat 2: the two tallies, one live at a time */
.mp-bins { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); }
.mp-bin { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2);
  padding: var(--sim-space-3); border-radius: var(--sim-radius-lg);
  background: var(--sim-bg-surface); border: 3px solid color-mix(in oklab, var(--sim-bg-deep) 45%, transparent);
  opacity: 0.55; transition: opacity 0.35s ease, border-color 0.35s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); }
.mp-bin h3 { margin: 0; font-weight: 800; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.mp-tokens { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--sim-space-1); }
.mp-token { font-weight: 800; font-size: var(--sim-text-sm); color: var(--sim-bg-deep);
  background: var(--sim-accent); border-radius: var(--sim-radius-sm);
  padding: var(--sim-space-1) var(--sim-space-2); }
.mp-minirow { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; max-width: 200px; }
.mp-mini { width: 18px; height: 18px; border-radius: 50%; background: var(--sim-series-3);
  box-shadow: 0 2px 0 color-mix(in oklab, var(--sim-bg-deep) 45%, transparent); }
.mp-mini--w { border-radius: 46% 54% 62% 38% / 58% 42% 58% 42%;
  background: color-mix(in oklab, var(--sim-series-3) 45%, var(--sim-waste)); transform: scale(0.84); }
.mp-ratio { font-weight: 800; font-size: var(--sim-text-lg); color: var(--sim-bg-deep);
  background: var(--sim-good); border-radius: var(--sim-radius-pill);
  padding: var(--sim-space-1) var(--sim-space-3); }
.sim-ui[data-count="genotype"] .mp-bin--gen { opacity: 1; border-color: var(--sim-accent); transform: translateY(-4px); }
.sim-ui[data-count="phenotype"] .mp-bin--phe { opacity: 1; border-color: var(--sim-accent); transform: translateY(-4px); }
.mp-defs { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.mp-def { display: flex; align-items: center; gap: var(--sim-space-3); padding: var(--sim-space-2) var(--sim-space-3);
  border-radius: var(--sim-radius-md); background: var(--sim-surface-raised);
  opacity: 0; transform: translateX(-10px);
  transition: opacity 0.35s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
  transition-delay: calc(0.15s + var(--i, 0) * 0.18s); }
.sim-ui[data-step="2"] .mp-def { opacity: 1; transform: none; }
.mp-def b { font-weight: 800; font-size: var(--sim-text-md); color: var(--sim-accent);
  min-width: 108px; }
.mp-def span { font-weight: 700; font-size: var(--sim-text-sm); color: var(--sim-label); }

/* beat 3: the three words, then the pair */
.mp-sayrow { display: flex; align-items: center; gap: var(--sim-space-3); padding: var(--sim-space-3);
  border-radius: var(--sim-radius-pill); font-weight: 800; font-size: var(--sim-text-lg);
  color: var(--sim-bg-deep); background: var(--sim-accent);
  opacity: 0; transform: scale(0.8);
  transition: opacity 0.4s ease, transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
  transition-delay: calc(0.15s + var(--i, 0) * 0.22s); }
.sim-ui[data-step="3"] .mp-sayrow { opacity: 1; transform: none; }
.mp-sayrow b { background: color-mix(in oklab, var(--sim-bg-deep) 22%, transparent);
  border-radius: var(--sim-radius-pill); padding: 2px var(--sim-space-3); }
.mp-pair { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--sim-space-3); }
.mp-pill { font-weight: 800; font-size: var(--sim-text-md); color: var(--sim-bg-deep);
  border-radius: var(--sim-radius-pill); padding: var(--sim-space-2) var(--sim-space-4);
  background: var(--sim-label-muted);
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.3s ease; }
.mp-pill--work { background: var(--sim-good); }
.mp-pill--broken { background: var(--sim-bad); }
.mp-pill--lit { transform: translateY(-6px) scale(1.06);
  box-shadow: 0 0 0 4px var(--sim-accent); }

/* beat 4: the timeline and the four words it ends on */
.mp-track { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.mp-node { display: grid; place-items: center; padding: var(--sim-space-2) 0; }
.mp-node::after { content: ''; grid-area: 1 / 1; width: 100%; height: 6px; border-radius: 3px;
  background: color-mix(in oklab, var(--sim-label-muted) 45%, transparent); }
.mp-node:first-child::after { width: 50%; margin-left: 50%; }
.mp-node:last-child::after { width: 50%; }
.mp-dot { grid-area: 1 / 1; z-index: 1; width: 22px; height: 22px; border-radius: 50%;
  background: var(--sim-label-muted); transition: background 0.3s ease, transform 0.35s ease; }
.mp-node[data-on="1"] .mp-dot { background: var(--sim-accent); transform: scale(1.35); }
.mp-stops { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-2); }
.mp-stop { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-1);
  padding: var(--sim-space-2); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface);
  opacity: 0.5; transition: opacity 0.35s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); }
.mp-stop b { font-weight: 800; font-size: var(--sim-text-md); color: var(--sim-label-muted); }
.mp-stop span { font-weight: 700; font-size: var(--sim-text-sm); color: var(--sim-label-muted);
  text-align: center; }
.mp-stop[data-on="1"] { opacity: 1; transform: translateY(-4px); }
.mp-stop[data-on="1"] b { color: var(--sim-accent); }
.mp-stop[data-on="1"] span { color: var(--sim-label); }
.mp-recap { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--sim-space-2);
  margin: 0; padding: 0; list-style: none; }

.mp-fold .mp-protein { animation: mp-fold 0.7s ease both; }
.mp-wobble .mp-seed { animation: mp-wobble 0.85s ease both; animation-delay: calc(var(--mp-i, 0) * 0.16s); }
@keyframes mp-fold { from { transform: scale(0.84) rotate(-4deg); } to { transform: none; } }
@keyframes mp-wobble {
  0%, 100% { transform: none; } 30% { transform: scale(0.88, 1.08); } 62% { transform: scale(1.06, 0.9); } }
.mp-beat--seeds .mp-card { transition-delay: calc(var(--i, 0) * 0.1s); }

.sim-dom-root--portrait .mp-row--2, .sim-dom-root--portrait .mp-row--3,
.sim-dom-root--portrait .mp-bins, .sim-dom-root--portrait .mp-stops { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .mp-minirow { max-width: none; }
`;

export class MolecularPunnettSceneLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 540;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 860;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two spellings of one gene for a pea seed\'s starch-branching enzyme. R is the working spelling: ' +
    'its folded protein has a pocket, the enzyme cuts a stretch of glucose off a chain and reattaches it ' +
    'as a fork, and the branched starch packs away a seed that swells and dries round. The r spelling ' +
    'carries eight hundred extra letters at the end of the gene, so its message is read into a chain that ' +
    'stops early and is missing its tail: the enzyme does nothing, the starch shown here takes no forks ' +
    'and stays a straight rod, and the seed wrinkles. One working copy is enough, so Rr is round like RR. ' +
    'An allele is one spelling of a gene, the genotype is the spellings carried and the phenotype is what ' +
    'shows: the square counts one to two to one, and the seeds show three round to one wrinkled.';

  static CONTROLS = [
    { type: 'button', id: 'fold', label: 'Fold it again' },
    { type: 'button', id: 'dry', label: 'Dry them again' },
    { type: 'button', id: 'genotype', label: 'Count by: genotype', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'phenotype', label: 'Count by: phenotype', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'which', label: 'Which one works?' },
    { type: 'button', id: 'next', label: 'Next stop' },
  ];

  async setup() {
    await super.setup();
    this.mode = 'genotype';
    this._hist = 0;
    this._lit = null;
    this._seenVerdict = false;
    this.render({ css: CSS, rootClass: 'sd-wall', html: this._html() });
    this._paintCount();
    this._paintStop();
    this.onStep(this.stepIndex ?? 0);
  }

  _html() {
    return `<div class="mp">
      <div class="mp-beat mp-beat--spell">${this._spell()}</div>
      <div class="mp-beat mp-beat--seeds">${this._seeds()}</div>
      <div class="mp-beat mp-beat--words">${this._words()}</div>
      <div class="mp-beat mp-beat--say">${this._say()}</div>
      <div class="mp-beat mp-beat--book">${this._book()}</div>
    </div>`;
  }

  // -- beat 0: the two spellings, and the protein each one makes --------------------

  _spell() {
    const card = (kind) => `
      <div class="mp-card mp-card--${kind}" data-allele="${kind}">
        <div class="mp-card__head">
          <span class="mp-letter mp-letter--${kind}">${kind}</span>
          <span class="mp-tag ${kind === 'R' ? 'mp-tag--good' : 'mp-tag--mute'}">${kind === 'R' ? 'the working spelling' : 'the broken one'}</span>
        </div>
        ${geneTapeSvg(kind)}
        ${kind === 'r' ? '<span class="mp-tag mp-tag--mute">800 letters at the end</span>' : ''}
        ${proteinSvg(kind)}
        <p class="mp-say">${kind === 'R' ? 'the whole chain, with its pocket' : 'the same chain, stops early'}</p>
      </div>`;
    return `<div class="mp-head"><h2 class="mp-title">one gene, two spellings</h2>
        <span class="mp-tag">the branching-enzyme gene</span></div>
      <div class="mp-row mp-row--2">${card('R')}${card('r')}</div>`;
  }

  // -- beat 1: the three seeds and what each one's starch does -----------------------

  _seeds() {
    const card = (g) => {
      const frac = fraction(g);
      const ph = phenotypeOf(frac);
      return `<div class="mp-card" data-g="${g}">
        <div class="mp-card__head"><span class="mp-letter mp-letter--${g[0]}">${g}</span>
          <span class="mp-tag mp-tag--mute">${GENES[g].copies} working ${GENES[g].copies === 1 ? 'copy' : 'copies'}</span></div>
        ${starchSvg(frac, 190)}
        ${seedSvg(frac, 1, g)}
        <span class="mp-tag ${frac > 0.35 ? 'mp-tag--good' : 'mp-tag--bad'}">${frac > 0.35 ? 'branched starch' : 'straight starch'}</span>
        <span class="mp-tag ${ph.tone === 'good' ? 'mp-tag--good' : 'mp-tag--bad'}">${ph.text}</span>
      </div>`;
    };
    return `<div class="mp-head"><h2 class="mp-title">three seeds, one shape each</h2>
        <span class="mp-tag">the wrinkle is the branching shortfall</span></div>
      <div class="mp-row mp-row--3">${card('RR')}${card('rr')}${card('Rr')}</div>`;
  }

  // -- beat 2: the words, and the two ways of counting ---------------------------------

  _words() {
    const defs = [
      ['allele', 'one spelling of a gene'],
      ['genotype', 'the spellings carried'],
      ['phenotype', 'what shows'],
    ].map(([k, v], i) => `<div class="mp-def" style="--i:${i}"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('');
    const tokens = SQUARE_BOXES.map((g) => `<span class="mp-token">${esc(g)}</span>`).join('');
    const minis = Array.from({ length: F2_ROUND + F2_WRINKLED }, (_, i) =>
      `<span class="mp-mini${i < F2_ROUND ? '' : ' mp-mini--w'}"></span>`).join('');
    return `<div class="mp-head"><h2 class="mp-title">carried, or shown</h2>
        <span class="mp-tag">the square counts one way</span></div>
      <div class="mp-defs">${defs}</div>
      <div class="mp-bins">
        <div class="mp-bin mp-bin--gen"><h3>the square counts</h3>
          <div class="mp-tokens">${tokens}</div>
          <span class="mp-ratio">1 : 2 : 1</span></div>
        <div class="mp-bin mp-bin--phe"><h3>the seeds show</h3>
          <div class="mp-minirow">${minis}</div>
          <span class="mp-ratio">3 : 1</span></div>
      </div>`;
  }

  // -- beat 3: the three definitions, and the pair at the end ---------------------------

  _say() {
    const rows = [
      ['allele', 'one spelling'],
      ['genotype', 'spellings carried'],
      ['phenotype', 'what shows'],
    ].map(([k, v], i) => `<div class="mp-sayrow" style="--i:${i}"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('');
    return `<div class="mp-head"><h2 class="mp-title">round is the working one</h2></div>
      ${rows}
      <div class="mp-pair">
        <span class="mp-pill mp-pill--work" data-lit="work">round: a working enzyme</span>
        <span class="mp-pill mp-pill--broken" data-lit="broken">wrinkled: a broken one</span>
      </div>`;
  }

  // -- beat 4: the enzyme, then the gene, then the reading of it -------------------------

  _book() {
    const dots = STOPS.map((_, i) => `<div class="mp-node" data-i="${i}"><span class="mp-dot"></span></div>`).join('');
    const stops = STOPS.map((s, i) => `<div class="mp-stop" data-i="${i}">
        <b>${esc(s.book)}</b><span>${esc(s.say)}</span></div>`).join('');
    const tone = ['mp-tag--mute', 'mp-tag--good', 'mp-tag--bad', 'mp-tag--mute'];
    const recap = RECAP.map((r, i) => `<li><span class="mp-tag ${tone[i]}">${esc(r)}</span></li>`).join('');
    return `<div class="mp-head"><h2 class="mp-title">what Mendel was counting</h2></div>
      <div class="mp-track">${dots}</div>
      <div class="mp-stops">${stops}</div>
      <ul class="mp-recap">${recap}</ul>`;
  }

  // -- beats --------------------------------------------------------------------------------

  onStep(step) {
    if (!this.root) return;
    this.root.dataset.beat = String(step);
    if (step === S_SAY && !this._seenVerdict) {
      this._seenVerdict = true;
      this.startDwellTimer?.(1100, () => burst(this.root));   // the resolve, once the words land
    }
    this._paintCount();
    this._paintStop();
    this.refit?.();
  }

  _paintCount() {
    this.root?.setAttribute?.('data-count', this.mode === 'phenotype' ? 'phenotype' : 'genotype');
  }

  _paintStop() {
    const stops = this.root?.querySelectorAll?.('.mp-stop') ?? [];
    Array.from(stops).forEach?.((el, i) => el?.setAttribute?.('data-on', i === this._hist ? '1' : '0'));
    const dots = this.root?.querySelectorAll?.('.mp-node') ?? [];
    Array.from(dots).forEach?.((el, i) => el?.setAttribute?.('data-on', i === this._hist ? '1' : '0'));
  }

  // -- controls -----------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'fold') return this.stepIndex !== S_SPELL;
    if (id === 'dry') return this.stepIndex !== S_SEEDS;
    if (id === 'genotype' || id === 'phenotype') return this.stepIndex !== S_WORDS;
    if (id === 'which') return this.stepIndex !== S_SAY;
    return this.stepIndex !== S_BOOK;
  }

  onControlChange(id) {
    if (this.isControlHidden(id)) return;
    if (id === 'genotype' || id === 'phenotype') {
      this.mode = id;
      this._paintCount();
    } else if (id === 'which') {
      this._lit = this._lit === 'work' ? 'broken' : 'work';
      const pills = this.root?.querySelectorAll?.('.mp-pill') ?? [];
      Array.from(pills).forEach?.((el) => el?.classList?.toggle('mp-pill--lit', el.dataset.lit === this._lit));
    } else if (id === 'next') {
      this._hist = (this._hist + 1) % STOPS.length;
      this._paintStop();
    } else if (id === 'dry') {
      const cards = this.root?.querySelectorAll?.('.mp-beat--seeds .mp-card') ?? [];
      Array.from(cards).forEach?.((el, i) => {
        el?.style?.setProperty('--mp-i', String(i));
        el?.classList?.remove('mp-wobble');
        void el?.getBoundingClientRect?.();
        el?.classList?.add('mp-wobble');
      });
    } else if (id === 'fold') {
      const cards = this.root?.querySelectorAll?.('.mp-beat--spell .mp-card') ?? [];
      Array.from(cards).forEach?.((el) => {
        el?.classList?.remove('mp-fold');
        void el?.getBoundingClientRect?.();
        el?.classList?.add('mp-fold');
      });
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'genotype' || id === 'phenotype') return this.mode;
    return undefined;
  }
}
