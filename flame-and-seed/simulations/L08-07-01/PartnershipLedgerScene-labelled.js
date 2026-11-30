/**
 * PartnershipLedgerScene-labelled - blk-l08-07-01-s03 (explain). The paragraph
 * by paragraph replay. First the nitrogen: the air is four-fifths a molecule
 * nothing can use, a bacteria's enzyme carries it over a hump no animal can
 * climb, and what comes out the other side is ammonia the plant can build
 * with. Then the ledger of the other four partnerships. Then the one line the
 * whole lesson is after.
 *
 * Beats (splitSteps counts 3):
 *   0 The air - 78% nitrogen as locked pairs, the hump, the enzyme paying
 *              about sixteen ATP to carry one over, ammonia out and into the
 *              root, and the soil bar a little richer than it started, with
 *              the card that says the bar is a drawing.
 *   1 Mutualism - the same account everywhere else: tree and fungus, a lichen,
 *              a cow and its stomach microbes, you and your gut microbes. Each
 *              with the two currencies, and each with both sides ticking.
 *   2 Nails    - the moong account large, and the three words that name it.
 *
 * DomSimulation: the mechanism is a flow of cards and bars and the mutualisms
 * are a board of cards, so every move is a CSS transition or a one-shot
 * keyframe. No frame loop; the scene comes to rest by itself.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';
import { PARTNERSHIPS, ART, PART_ART_CSS, tickMark } from './PartnershipKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

/** The four accounts the second paragraph names, in the order it names them.
 *  The first is the one the board opens on, so the select, the selected card
 *  and the enlarged panel all name the same account on entry. */
const LEDGER = ['tree', 'lichen', 'cow', 'human'];
const LEDGER_OPEN = LEDGER[0];

/** One locked nitrogen pair: two atoms and the three pairs that hold them. */
const N2_INNER = `<circle class="nl-atom" cx="15" cy="15" r="11"/>
  <circle class="nl-atom" cx="41" cy="15" r="11"/>
  <path class="nl-bond" d="M21 9 L35 9 M20 15 L36 15 M21 21 L35 21"/>`;
const N2 = `<svg class="nl-n2" viewBox="0 0 56 30" aria-hidden="true">${N2_INNER}</svg>`;

/** What comes over the hump: ammonia. ONE nitrogen, in the same colour as the
 *  nitrogen of the pair above, now carrying three hydrogens. So the atom the
 *  whole slide is about is visibly the same atom before and after. */
const NH3 = `<svg class="nl-nh3" viewBox="0 0 60 46" role="img"
    aria-label="one nitrogen atom bonded to three hydrogen atoms: ammonia">
  <path class="nl-bond" d="M31 21 L10 10 M31 21 L51 11 M31 21 L31 41"/>
  <circle class="nl-natom" cx="31" cy="21" r="10"/>
  <circle class="nl-hat" cx="10" cy="10" r="5.4"/><circle class="nl-hat" cx="51" cy="11" r="5.4"/>
  <circle class="nl-hat" cx="31" cy="41" r="5.4"/></svg>`;

/** The enzyme: a little claw that can lift a pair over the hump. */
const ENZYME_INNER = `<path class="nl-claw" d="M14 46 Q4 30 18 16 M46 46 Q56 30 42 16" fill="none"/>
  <circle class="nl-body" cx="30" cy="44" r="14"/>
  <ellipse class="nl-shine" cx="24" cy="39" rx="5" ry="2.8" transform="rotate(-30 24 39)"/>
  <circle class="nl-eye" cx="25" cy="43" r="2.7"/><circle class="nl-eye" cx="35" cy="43" r="2.7"/>
  <path class="nl-mouth" d="M26 50 q4 4 8 0"/>`;

/** The hump, with the enzyme and its cargo riding over it. One SVG, so the
 *  climb is a transform on the cargo and needs no positioned overlay. */
const FIXMAP = `<svg class="nl-fixmap" viewBox="0 0 300 130" aria-hidden="true" role="img"
    aria-label="a locked nitrogen pair and the enzyme carrying it over a high hump">
  <path class="nl-hill" d="M4 122 Q70 122 104 54 Q150 26 196 54 Q230 122 296 122 Z"/>
  <path class="nl-hilltop" d="M4 122 Q70 122 104 54 Q150 26 196 54 Q230 122 296 122"/>
  <g class="nl-cargog">
    <g transform="translate(-2,-24) scale(0.56)">${N2_INNER}</g>
    <g transform="translate(-30,0) scale(0.62)">${ENZYME_INNER}</g>
  </g>
</svg>`;

const CSS = STORY_DOM_CSS + PART_ART_CSS + `
.nl { display: flex; flex-direction: column; gap: var(--sim-space-3); }
.nl-title { margin: 0; font-size: var(--sim-text-xl); font-weight: 800; line-height: 1.15; }
.nl-sub { margin: 0; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }

/* -- beat 0: the nitrogen ------------------------------------------------- */
.nl-air {
  display: grid; grid-template-columns: minmax(0, 1fr) 108px; gap: var(--sim-space-3);
  align-items: center; padding: var(--sim-space-3);
  border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); }
.nl-airbar { height: 26px; border-radius: var(--sim-radius-pill); overflow: hidden; display: flex;
  border: var(--sim-border); background: var(--sim-bg-deep); }
.nl-airbar i { display: block; height: 100%; }
.nl-airbar i:first-child { width: 80%; background: var(--sim-nucleus); }
.nl-airbar i:last-child { width: 22%; background: var(--sim-label-muted); opacity: 0.5; }
.nl-n2s { display: flex; gap: var(--sim-space-2); align-items: center; flex-wrap: wrap; }
.nl-n2 { width: 54px; height: 31px; }
.nl-atom { fill: var(--sim-nucleus); }
.nl-bond { stroke: var(--sim-bg-deep); stroke-width: 3.4; stroke-linecap: round; fill: none; }

.nl-fix {
  padding: var(--sim-space-3) var(--sim-space-3) var(--sim-space-2);
  border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); }
.nl-fixmap { width: 100%; height: auto; display: block; }
.nl-hill { fill: color-mix(in oklab, var(--sim-glucose) 26%, var(--sim-bg-deep)); }
.nl-hilltop { fill: none; stroke: var(--sim-glucose); stroke-width: 3; stroke-linejoin: round; }
.nl-claw { stroke: var(--sim-series-5); stroke-width: 7; stroke-linecap: round; }
.nl-body { fill: var(--sim-series-5); }
.nl-shine { fill: color-mix(in oklab, var(--sim-label) 50%, var(--sim-series-5)); }
.nl-eye { fill: var(--sim-waste); }
.nl-mouth { fill: none; stroke: var(--sim-waste); stroke-width: 2.4; stroke-linecap: round; }
.nl-cargog { transform-box: view-box; transform-origin: 0 0; }
.sim-ui[data-step="0"] .nl-cargog { animation: nl-climb 3.4s cubic-bezier(0.45, 0, 0.55, 1) both; }
@keyframes nl-climb {
  0%, 16% { transform: translate(12px, 64px); }
  48% { transform: translate(132px, -32px); }
  80%, 100% { transform: translate(252px, 64px); } }
.nl-cost { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; margin-top: var(--sim-space-2); }
.nl-atp { padding: 2px var(--sim-space-2); border-radius: var(--sim-radius-pill);
  background: var(--sim-series-2); color: var(--sim-bg-deep); font-size: var(--sim-text-sm); font-weight: 800; }
.nl-more { font-size: var(--sim-text-lg); font-weight: 800; color: var(--sim-label-muted); }
.nl-costnote { font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }

.nl-out { display: grid; grid-template-columns: minmax(0, 1fr) 26px minmax(0, 1fr);
  gap: var(--sim-space-2); align-items: center; }
.nl-card {
  display: flex; flex-direction: column; gap: var(--sim-space-2); min-width: 0;
  padding: var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); }
.nl-cardhead { font-size: var(--sim-text-lg); font-weight: 800; line-height: 1.15; }
.nl-trio { display: flex; gap: var(--sim-space-2); align-items: center; flex-wrap: wrap; }
.nl-nh3 { width: 60px; height: 46px; display: block; }
.nl-natom { fill: var(--sim-nucleus); }
.nl-hat { fill: var(--sim-label); }
.nl-txt { font-size: var(--sim-text-md); font-weight: 800; }
.sim-ui[data-step="0"] .nl-trio > * { animation: nl-rise 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  animation-delay: calc(0.4s + var(--i, 0) * 0.16s); }
@keyframes nl-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }

.nl-soil { display: flex; flex-direction: column; gap: 5px; padding: var(--sim-space-3);
  border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); }
.nl-track { display: flex; height: 22px; border-radius: var(--sim-radius-pill); background: var(--sim-bg-deep);
  box-shadow: inset 0 0 0 2px var(--sim-stroke); overflow: hidden; }
.nl-track > i { display: block; height: 100%; }
.nl-before { width: 30%; background: color-mix(in oklab, var(--sim-label-muted) 70%, var(--sim-bg-surface)); }
.nl-after { width: 0; background: var(--sim-nutrient);
  transition: width 1.6s cubic-bezier(0.22, 0.9, 0.3, 1) 0.5s; }
.sim-ui[data-step="0"] .nl-after { width: 42%; }
.nl-good { display: inline-flex; align-items: center; gap: 5px; padding: 3px var(--sim-space-3);
  border-radius: var(--sim-radius-pill); background: var(--sim-good); color: var(--sim-bg-deep);
  font-size: var(--sim-text-sm); font-weight: 800; }
.nl-soilrow { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-2); }
.nl-legend { display: flex; justify-content: space-between; gap: var(--sim-space-2);
  font-size: var(--sim-text-sm); color: var(--sim-label-muted); font-weight: 700; }
.nl-soilnote { display: flex; align-items: center; gap: var(--sim-space-2); }
.nl-num { font-family: var(--sim-font-display); font-size: var(--sim-text-xl); font-weight: 800; }
.sim-ui[data-step="0"] .nl-soil .nl-good { animation: nl-rise 0.45s ease 1.9s both; }

/* -- beat 1: the ledger of mutualisms -------------------------------------- */
.nl-def { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sim-space-2); }
.nl-boards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); }
.nl-bcard {
  display: grid; grid-template-columns: 88px minmax(0, 1fr); gap: 2px var(--sim-space-3);
  align-items: center; min-width: 0; text-align: left;
  appearance: none; font: inherit; cursor: pointer; width: 100%;
  padding: var(--sim-space-2) var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); color: var(--sim-label); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke);
  transition: transform 0.2s ease, border-color 0.2s ease; }
.nl-bcard:hover { transform: translateY(-2px); }
.nl-bcard--sel { border-color: var(--sim-accent); box-shadow: 0 var(--sim-lift) 0 var(--sim-accent); }
.nl-barts { display: flex; gap: 3px; grid-row: 1 / span 2; }
.nl-barts .pk-art { width: 41px; }
.nl-bbody { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.nl-bname { font-size: var(--sim-text-md); font-weight: 800; line-height: 1.15; }
.nl-bflow { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; font-size: var(--sim-text-sm); font-weight: 700; }
.nl-bflow span { color: var(--c); }
.nl-bgain { display: inline-flex; align-items: center; gap: 4px;
  font-size: var(--sim-text-sm); font-weight: 800; color: var(--sim-good); white-space: nowrap; }
.sim-ui[data-step="1"] .nl-bcard { animation: nl-rise 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  animation-delay: calc(var(--i) * 0.16s); }
.nl-wide { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: var(--sim-space-3);
  align-items: center; padding: var(--sim-space-3);
  border: 2px solid var(--sim-accent); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-accent); min-width: 0; }
.nl-wide .pk-art { width: 48px; }

/* -- beat 2: the nails ---------------------------------------------------- */
.nl-nail { display: grid; grid-template-columns: 128px minmax(0, 1fr); gap: var(--sim-space-3);
  align-items: center; padding: var(--sim-space-3);
  border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); }
.nl-nail .pk-art { width: 60px; }
.nl-nail .nl-barts { grid-row: auto; }
.nl-done { display: inline-flex; align-items: center; gap: 4px; padding: 3px var(--sim-space-3);
  border-radius: var(--sim-radius-pill); background: var(--sim-good); color: var(--sim-bg-deep);
  font-size: var(--sim-text-sm); font-weight: 800; }
.nl-nailbody { display: flex; flex-direction: column; gap: var(--sim-space-2); min-width: 0; }
.nl-flows { display: flex; align-items: center; gap: var(--sim-space-2); flex-wrap: wrap; }
.nl-flow { display: flex; align-items: center; gap: 5px; padding: 3px var(--sim-space-3);
  border-radius: var(--sim-radius-pill); background: var(--c); color: var(--sim-bg-deep);
  font-size: var(--sim-text-md); font-weight: 800; }
.nl-takes { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); }
.nl-take { padding: 4px var(--sim-space-3); border-radius: var(--sim-radius-pill);
  background: var(--sim-accent); color: var(--sim-bg-deep); font-size: var(--sim-text-md); font-weight: 800; }
.sim-ui[data-step="2"] .nl-take { animation: nl-rise 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  animation-delay: calc(0.25s + var(--i) * 0.2s); }
.sim-dom-root--portrait .nl-air { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .nl-out,
.sim-dom-root--portrait .nl-boards { grid-template-columns: minmax(0, 1fr); }
`;

const flowChip = (text, col) => `<span class="nl-flow" style="--c:var(${col})">${esc(text)}</span>`;

export class PartnershipLedgerSceneLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 560;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 980;
  static FIT = true;
  static MIN_SCALE = 0.7;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The air is four-fifths nitrogen, in pairs so tightly bound that nothing a plant or an animal owns can break ' +
    'them. A bacterium\'s enzyme carries one pair over that hump, spending about sixteen ATP, and ammonia comes out ' +
    'the other side: one nitrogen, now carrying three hydrogens, for the plant to build with. The soil is left a ' +
    'little richer than it started, and that bar is a drawing, not a measurement. Then the ledger: a tree and ' +
    'its fungus, a lichen, a cow and its stomach microbes, and you and your gut microbes. In every one of them both ' +
    'sides gain.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run the enzyme again' },
    { type: 'select', id: 'which', label: 'Which one:', options: LEDGER.map((k) => ({
      value: k, label: PARTNERSHIPS.find((p) => p.key === k).short,
    })) },
  ];

  constructor(container, config) {
    super(container, config);
    this._which = LEDGER_OPEN;
    this._done = false;
  }

  async setup() {
    await super.setup();
    this.render({ css: CSS, rootClass: 'sd-wall nl-dom-root', html: '<div class="nl-slot"></div>' });
    this._el = this.root?.querySelector?.('.nl-slot') ?? null;
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    if (!this._el) return;
    this._el.innerHTML = step === 0 ? this._fixHtml() : step === 1 ? this._ledgerHtml() : this._nailsHtml();
    if (step === 1) this._wireBoards();
    if (step === 2 && !this._done) {
      this._done = true;
      this.startDwellTimer?.(450, () => burst(this.root, 30));   // the resolve moment
    }
    this.requestUiUpdate?.();
    this.refit?.();
  }

  // -- beat 0: the air, the hump, the enzyme, the soil ------------------------

  _fixHtml() {
    // Five chips standing for a stack, closed by an ellipsis and the real
    // figure. The slide says "a great deal of ATP" and the lesson's own
    // question says sixteen, so the picture must not invite counting five.
    const atp = [1, 2, 3, 4, 5].map(() => '<span class="nl-atp">ATP</span>').join('');
    return `<div class="nl">
      <div class="nl-air">
        <div class="nl-trio" style="--i:0">
          <div class="nl-n2s">${N2}${N2}${N2}</div>
          <span class="nl-txt">the air: 4/5 nitrogen</span>
        </div>
        <span class="sim-tag">nothing can use it</span>
      </div>
      <div class="nl-fix">
        ${FIXMAP}
        <div class="nl-cost"><span class="nl-txt" style="--i:1">a great deal of ATP</span>${atp}
          <span class="nl-more" aria-hidden="true">…</span>
          <span class="nl-costnote">16 ATP per nitrogen molecule</span></div>
      </div>
      <div class="nl-out">
        <div class="nl-card">
          <span class="nl-cardhead" style="--i:0">out of the enzyme</span>
          <span class="nl-trio" style="--i:2">${NH3}
            <span class="nl-txt">ammonia</span></span>
        </div>
        <span class="sim-arrow" aria-hidden="true" style="--i:3">\u2192</span>
        <div class="nl-card">
          <span class="nl-cardhead" style="--i:4">in the plant</span>
          <span class="nl-trio" style="--i:5"><span class="nl-txt">amino acids</span></span>
        </div>
      </div>
      <div class="nl-soil">
        <span class="nl-soilrow"><b class="nl-txt">nitrogen in the soil</b>
          <span class="nl-good">${tickMark()} richer</span></span>
        <span class="nl-track"><i class="nl-before"></i><i class="nl-after"></i></span>
        <span class="nl-legend"><span>before</span><span>after one crop of moong</span></span>
        <span class="nl-soilnote"><span class="sim-tag">a drawing, not a measurement</span></span>
      </div>
    </div>`;
  }

  // -- beat 1: the ledger of mutualisms ---------------------------------------

  /** The account the board is on, always one of the four the select offers.
   *  Cards, enlarged panel and the control all read this one value, so they
   *  cannot name different accounts. */
  get _openKey() { return LEDGER.includes(this._which) ? this._which : LEDGER_OPEN; }

  _ledgerHtml() {
    const key = this._openKey;
    const cards = LEDGER.map((k, i) => {
      const p = PARTNERSHIPS.find((q) => q.key === k);
      const sel = key === k;
      return `<button type="button" class="nl-bcard${sel ? ' nl-bcard--sel' : ''}" data-key="${k}"
        style="--i:${i}" aria-pressed="${sel}" aria-label="${esc(p.title)}">
        <span class="nl-barts">${ART[p.sides[0].art]}${ART[p.sides[1].art]}</span>
        <span class="nl-bbody">
          <span class="nl-bname">${esc(p.pair)}</span>
          <span class="nl-bflow"><span style="--c:var(${p.give.col})">${esc(p.give.flows)}</span>
            <span aria-hidden="true">\u2192</span><span style="--c:var(${p.get.col})">${esc(p.get.flows)}</span></span>
        </span>
        <span class="nl-bgain">${tickMark()} both</span></button>`;
    }).join('');
    const p = PARTNERSHIPS.find((q) => q.key === key);
    return `<div class="nl">
      <div class="nl-def"><h3 class="nl-title">Mutualism</h3>
        <span class="sim-tag sim-tag--accent">both sides gain</span></div>
      <div class="nl-boards">${cards}</div>
      <div class="nl-wide">
        <span class="nl-barts">${ART[p.sides[0].art]}${ART[p.sides[1].art]}</span>
        <span class="nl-bbody">
          <span class="nl-bname">${esc(p.pair)}</span>
          <span class="nl-flows">${flowChip(p.give.flows, p.give.col)}
            <span class="sim-arrow" aria-hidden="true">\u2192</span>
            <span class="nl-bgain">${tickMark()} both</span>
            <span class="sim-arrow" aria-hidden="true">\u2192</span>
            ${flowChip(p.get.flows, p.get.col)}</span>
        </span>
      </div>
    </div>`;
  }

  _wireBoards() {
    const cards = this._el?.querySelectorAll?.('.nl-bcard') ?? [];
    cards.forEach((el) => el.addEventListener?.('click', () => {
      this._which = el.getAttribute?.('data-key') ?? LEDGER_OPEN;
      this.onStep(this.stepIndex ?? 0);
      this.requestUiUpdate?.();
    }));
  }

  // -- beat 2: the nails -----------------------------------------------------

  _nailsHtml() {
    const p = PARTNERSHIPS[0];
    const takes = ['mutualism: both gain', 'sugar for nitrogen', 'most plants and animals are in a deal'];
    return `<div class="nl">
      <div class="nl-nail">
        <span class="nl-barts">${ART[p.sides[0].art]}${ART[p.sides[1].art]}</span>
        <span class="nl-nailbody">
          <span class="nl-bname">${esc(p.pair)}</span>
          <span class="nl-flows">${flowChip(p.give.flows, p.give.col)}
            <span class="sim-arrow" aria-hidden="true">\u2192</span>
            <span class="nl-bgain">${tickMark()} both</span>
            <span class="sim-arrow" aria-hidden="true">\u2192</span>
            ${flowChip(p.get.flows, p.get.col)}</span>
        </span>
      </div>
      <div class="nl-takes">${takes.map((t, i) => `<span class="nl-take" style="--i:${i}">${esc(t)}</span>`).join('')}</div>
      <div class="nl-takes">${PARTNERSHIPS.map((q) => `<span class="nl-done">${tickMark()} ${esc(q.short)}</span>`).join('')}</div>
    </div>`;
  }

  // -- controls --------------------------------------------------------------

  isControlHidden(id) {
    const step = this.stepIndex ?? 0;
    if (id === 'which') return step !== 1;
    return step !== 0;
  }

  onControlChange(id, value) {
    if (this.isControlHidden(id)) return;
    if (id === 'again') {
      if (this._el) this._el.innerHTML = this._fixHtml();   // fresh nodes replay the one-shot keyframes
      this.refit?.();
    } else if (id === 'which') {
      this._which = String(value ?? LEDGER_OPEN);
      this.onStep(this.stepIndex ?? 0);
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'which') return this._openKey;
    return undefined;
  }
}
