/**
 * BondLedgerScene-labelled - blk-l03-04-03-s03 (explain). One bond, priced: it
 * costs to break and pays the same back to make. Then the whole methane ledger,
 * totalled and plotted, then water splitting the other way, and the rule the
 * slide bolds.
 *
 * Beats (the slide's seven paragraphs, splitSteps() counts 7):
 *   0 Every bond has a price - a C-H stick pulled apart, 413 charged for it.
 *   1 Making pays the same back - the same two atoms fall into the grip again.
 *   2 Methane burning      - pay 2648, earn 3450, net 802 out; the Hill drops and
 *                            the difference is the blue flame.
 *   3 Exothermic           - enthalpy down; burning, rusting, the seed.
 *   4 Endothermic          - water splitting, the battery, melting ice, the fizz.
 *   5 The rule             - breaking costs, making pays, heat out when the bonds
 *                            made are worth more than the bonds broken.
 *   6 The stable products - carbon dioxide and water sit far lower on the
 *                            Hill than the fuel and oxygen they came from.
 *
 * DomSimulation, not canvas: a ledger of labelled rows, two columns and a plotted
 * Hill is a board of boxes, arrows and text. The moves are CSS transitions keyed
 * on data-step, so there is no frame loop.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';
import { REACTIONS, reaction, sideRows, totals } from './BondLedgerKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
];
// beats 0 and 1 are the single bond; 2-6 are the whole ledger
const S_METHANE = 2, S_RULE = 5;

/** The one bond the first two beats work on, as two faces and a stick. */
function demoSvg() {
  return `<svg class="bl-demo-svg" viewBox="0 0 520 150" aria-hidden="true">
    <g class="bl-atom bl-atom--c">
      <circle class="bl-shade" cx="198" cy="72" r="36"/>
      <circle class="bl-c" cx="198" cy="72" r="33"/>
      <ellipse class="bl-shine" cx="187" cy="60" rx="10" ry="5.5" transform="rotate(-28 187 60)"/>
      <ellipse class="bl-eye" cx="188" cy="70" rx="8" ry="9"/>
      <circle class="bl-pupil" cx="190" cy="71" r="4.2"/>
      <ellipse class="bl-eye" cx="208" cy="70" rx="8" ry="9"/>
      <circle class="bl-pupil" cx="210" cy="71" r="4.2"/>
      <path class="bl-mouth bl-mouth--flat" d="M186 92 Q198 96 210 92"/>
      <path class="bl-mouth bl-mouth--smile" d="M184 89 Q198 103 212 89"/>
    </g>
    <rect class="bl-stick" x="236" y="66" width="48" height="12" rx="6"/>
    <g class="bl-atom bl-atom--h">
      <circle class="bl-shade" cx="326" cy="72" r="27"/>
      <circle class="bl-h" cx="326" cy="72" r="24"/>
      <ellipse class="bl-shine" cx="318" cy="63" rx="8" ry="4.5" transform="rotate(-28 318 63)"/>
      <ellipse class="bl-eye" cx="318" cy="71" rx="6.5" ry="7.5"/>
      <circle class="bl-pupil" cx="319" cy="72" r="3.4"/>
      <ellipse class="bl-eye" cx="334" cy="71" rx="6.5" ry="7.5"/>
      <circle class="bl-pupil" cx="335" cy="72" r="3.4"/>
      <path class="bl-mouth bl-mouth--flat" d="M317 88 Q326 91 335 88"/>
      <path class="bl-mouth bl-mouth--smile" d="M316 85 Q326 96 336 85"/>
    </g>
  </svg>`;
}

function hillSvg() {
  return `<svg class="bl-hill-svg" viewBox="0 0 620 142" aria-hidden="true">
    <path class="bl-hill bl-hill--up" d="M14 108 L212 108 C256 108 274 40 326 40 L606 40 L606 132 L14 132 Z"/>
    <path class="bl-hill bl-hill--down" d="M14 40 L212 40 C256 40 274 108 326 108 L606 108 L606 132 L14 132 Z"/>
    <path class="bl-rim bl-rim--up" d="M14 108 L212 108 C256 108 274 40 326 40 L606 40"/>
    <path class="bl-rim bl-rim--down" d="M14 40 L212 40 C256 40 274 108 326 108 L606 108"/>
    <line class="bl-drop" x1="270" y1="40" x2="270" y2="108"/>
  </svg>`;
}

function columnHtml(rx, side) {
  const rows = sideRows(rx, side);
  const sum = rows.reduce((s, r) => s + r.total, 0);
  return `<section class="sim-card bl-col" data-side="${side}">
    <h3 class="bl-col-title">${side === 'break' ? 'pay to break' : 'earn from making'}</h3>
    <ul class="bl-rows">${rows.map((r, i) => `<li class="bl-row" style="--i:${i}">
        <span class="bl-k">${esc(r.key)}</span>
        <span class="bl-n">\u00d7 ${r.n}</span>
        <span class="bl-each">${r.each}</span>
        <span class="bl-p">${r.total}</span>
      </li>`).join('')}</ul>
    <p class="bl-total"><span class="bl-total-k">total</span><b>${sum}</b></p>
  </section>`;
}

const CSS = STORY_DOM_CSS + `
.bl { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); }
.bl-head { display: flex; align-items: center; gap: var(--sim-space-3); flex-wrap: wrap; }
.bl-rx { border-color: var(--sim-accent); }
.bl-eq { flex: 1 1 auto; font-weight: 800; font-family: var(--sim-font-display); }
.bl-hint { border-color: var(--sim-accent); animation: bl-bob 1.2s ease-in-out infinite; }
.sim-ui[data-step="0"] .bl-hint, .sim-ui[data-step="1"] .bl-hint,
.sim-ui[data-step="0"] .bl-rx, .sim-ui[data-step="1"] .bl-rx,
.sim-ui[data-step="0"] .bl-eq, .sim-ui[data-step="1"] .bl-eq { display: none; }

.bl-demo { display: none; }
.sim-ui[data-step="0"] .bl-demo, .sim-ui[data-step="1"] .bl-demo {
  display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: var(--sim-space-4); align-items: center; }
.sim-dom-root--portrait .bl-demo { grid-template-columns: minmax(0, 1fr); }
.bl-demo-svg { width: 100%; max-width: 520px; height: auto; }
.bl-shade { fill: color-mix(in oklab, var(--sim-bg-deep) 55%, var(--sim-waste)); }
.bl-c { fill: var(--sim-waste); }
.bl-h { fill: color-mix(in oklab, var(--sim-label-muted) 72%, var(--sim-bg-deep)); }
.bl-shine { fill: color-mix(in oklab, var(--sim-label) 45%, var(--sim-waste)); opacity: 0.55; }
.bl-eye { fill: var(--sim-bg-deep); }
.bl-pupil { fill: var(--sim-label); }
.bl-mouth { fill: none; stroke: var(--sim-bg-deep); stroke-width: 3; stroke-linecap: round; }
.bl-mouth--smile { display: none; }
.bl-stick { fill: var(--sim-label); transform-box: fill-box; transform-origin: left center;
  transition: transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.4s ease; }
.bl-atom { transition: transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1); }
.sim-ui[data-step="0"] .bl-atom--c { transform: translateX(-58px); }
.sim-ui[data-step="0"] .bl-atom--h { transform: translateX(58px); }
.sim-ui[data-step="0"] .bl-stick { transform: scaleX(0.04); opacity: 0; }
.sim-ui[data-step="0"] .bl-mouth--smile { display: none; }
.sim-ui[data-step="1"] .bl-mouth--flat { display: none; }
.sim-ui[data-step="1"] .bl-mouth--smile { display: block; }
.bl-price { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2);
  padding: var(--sim-space-3); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface);
  border: var(--sim-border); }
.bl-price-k { margin: 0; font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }
.bl-price-v { font-family: var(--sim-font-display); font-size: var(--sim-text-2xl); line-height: 1; }
.bl-price-u { margin: 0; font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }
.bl-cost, .bl-refund { display: none; font-size: var(--sim-text-md); font-weight: 800; text-align: center; }
.sim-ui[data-step="0"] .bl-cost { display: block; background: var(--sim-series-6); color: var(--sim-bg-deep); border-color: var(--sim-series-6); animation: bl-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) 0.35s both; }
.sim-ui[data-step="1"] .bl-refund { display: block; background: var(--sim-good); color: var(--sim-bg-deep); border-color: var(--sim-good); animation: bl-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) 0.35s both; }

.bl-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); }
.sim-dom-root--portrait .bl-grid { grid-template-columns: minmax(0, 1fr); }
.sim-ui[data-step="0"] .bl-grid, .sim-ui[data-step="1"] .bl-grid,
.sim-ui[data-step="0"] .bl-net, .sim-ui[data-step="1"] .bl-net,
.sim-ui[data-step="0"] .bl-hill, .sim-ui[data-step="1"] .bl-hill { display: none; }
.bl-col { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.bl-col-title { margin: 0; font-size: var(--sim-text-lg); font-weight: 800; }
.bl-col[data-side="break"] .bl-col-title { color: var(--sim-series-6); }
.bl-col[data-side="make"] .bl-col-title { color: var(--sim-good); }
.bl-rows { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: var(--sim-space-1); }
.bl-row { display: grid; grid-template-columns: 58px 42px minmax(0, 1fr) 70px; align-items: center; gap: var(--sim-space-2);
  padding: var(--sim-space-1) var(--sim-space-2); border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-surface); font-weight: 800; }
.bl-k { font-size: var(--sim-text-md); }
.bl-n { font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.bl-each { font-size: var(--sim-text-sm); color: var(--sim-label-muted); text-align: right; }
.bl-p { font-size: var(--sim-text-md); text-align: right; }
.bl-col[data-side="break"] .bl-p { color: var(--sim-series-6); }
.bl-col[data-side="make"] .bl-p { color: var(--sim-good); }
.bl-total { margin: 0; display: flex; align-items: baseline; justify-content: space-between;
  padding: var(--sim-space-1) var(--sim-space-2); border-radius: var(--sim-radius-sm);
  background: var(--sim-surface-raised); font-family: var(--sim-font-display); font-size: var(--sim-text-xl); }
.bl-total-k { font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }

.bl-net { display: flex; align-items: center; justify-content: center; gap: var(--sim-space-3); flex-wrap: wrap; }
.bl-net-k { font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }
.bl-net-v { font-family: var(--sim-font-display); font-size: var(--sim-text-2xl); font-weight: 800; }
.bl-net[data-dir="out"] .bl-net-v { color: var(--sim-series-2); }
.bl-net[data-dir="in"] .bl-net-v { color: var(--sim-series-1); }

.bl-hill { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.bl-hill-head { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-2); }
.bl-way { font-size: var(--sim-text-md); font-weight: 800; padding: var(--sim-space-1) var(--sim-space-3);
  border-radius: var(--sim-radius-pill); background: var(--sim-bg-surface); border: var(--sim-border); }
.bl-hill[data-dir="down"] .bl-way, .bl-hill[data-dir="up"] .bl-way { color: var(--sim-bg-deep); }
.bl-hill[data-dir="down"] .bl-way { background: var(--sim-series-3); border-color: var(--sim-series-3); }
.bl-hill[data-dir="up"] .bl-way { background: var(--sim-series-1); border-color: var(--sim-series-1); }
.bl-hill-svg { width: 100%; height: auto; display: block; }
.bl-hill--up, .bl-rim--up { display: none; }
.bl-hill[data-dir="up"] .bl-hill--up { display: block; }
.bl-hill[data-dir="up"] .bl-hill--down, .bl-hill[data-dir="up"] .bl-rim--down { display: none; }
.bl-hill[data-dir="up"] .bl-rim--up { display: block; }
.bl-hill[data-dir="up"] .bl-drop { display: none; }
.bl-hill { --hill: var(--sim-series-3); }
.bl-hill[data-dir="up"] { --hill: var(--sim-series-1); }
.bl-hill--down, .bl-hill--up { fill: color-mix(in oklab, var(--hill) 26%, var(--sim-bg-surface)); transition: opacity 0.4s ease; }
.bl-rim--down, .bl-rim--up { fill: none; stroke: var(--hill); stroke-width: 5; stroke-linecap: round; }
.bl-drop { stroke: var(--sim-label-muted); stroke-width: 3; stroke-dasharray: 5 6; }

.bl-heat { display: none; align-items: center; justify-content: center; gap: var(--sim-space-2); }
.bl-hill[data-dir="down"] .bl-heat--out, .bl-hill[data-dir="up"] .bl-heat--in { display: flex; }
.bl-heat-svg { width: 34px; height: 40px; }
.bl-flame-body { fill: var(--sim-series-1); }
.bl-flame-core { fill: color-mix(in oklab, var(--sim-label) 70%, var(--sim-series-1)); }
.bl-heat--in .bl-flame-body { fill: var(--sim-label); }
.bl-heat-tag { font-size: var(--sim-text-md); font-weight: 800; padding: var(--sim-space-1) var(--sim-space-3);
  border-radius: var(--sim-radius-pill); background: var(--sim-bg-surface); border: var(--sim-border); }

.bl-say { display: flex; min-height: 40px; align-items: center; }
.bl-sayrow { display: none; flex-wrap: wrap; gap: var(--sim-space-2); align-items: center; }
.bl-chip { font-size: var(--sim-text-md); font-weight: 800; padding: var(--sim-space-1) var(--sim-space-3);
  border-radius: var(--sim-radius-pill); border: var(--sim-border); background: var(--sim-bg-surface);
  animation: bl-pop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.bl-chip--good { background: var(--sim-good); color: var(--sim-bg-deep); border-color: var(--sim-good); }
.bl-chip--bad { background: var(--sim-series-6); color: var(--sim-bg-deep); border-color: var(--sim-series-6); }
.bl-chip--warn { background: var(--sim-warning); color: var(--sim-bg-deep); border-color: var(--sim-warning); }
.bl-chip--rule { background: var(--sim-accent); color: var(--sim-bg-deep); border-color: var(--sim-accent);
  font-size: var(--sim-text-lg); padding: var(--sim-space-2) var(--sim-space-3); }
.sim-ui[data-step="2"] .bl-s2, .sim-ui[data-step="3"] .bl-s3, .sim-ui[data-step="4"] .bl-s4,
.sim-ui[data-step="5"] .bl-s5, .sim-ui[data-step="6"] .bl-s6 { display: flex; }

@keyframes bl-pop { from { transform: scale(0.3); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes bl-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
`;

/** What the say-row shows on each beat: short labels, never the slide's sentences. */
const SAY = {
  2: [['m2a', 'products lower'], ['m2b', 'blue flame', 'warn']],
  3: [['e1', 'exothermic', 'good'], ['e2', 'enthalpy down', 'good'],
      ['e3', 'burning'], ['e4', 'rusting'], ['e5', 'the seed']],
  4: [['n1', 'endothermic', 'bad'], ['n2', 'enthalpy up', 'bad'], ['n3', 'the battery'],
      ['n4', 'melting ice'], ['n5', 'the fizz']],
  5: [['r1', 'breaking costs', 'rule'], ['r2', 'making pays', 'rule'], ['r3', 'heat out when making wins', 'rule']],
  6: [['s1', 'C=O 799', 'good'], ['s2', 'O-H 463'], ['s3', 'C=O: among the strongest']],
};
const BEAT_RX = { 2: 'methane', 3: 'methane', 4: 'water', 5: 'methane', 6: 'methane' };

export class BondLedgerSceneLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 560;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One bond, priced. A carbon-hydrogen bond costs 413 kilojoules per mole to break, and making it pays the same ' +
    '413 back. Methane burning: pay 2648, earn 3450, so the net is 802 out and the Hill falls - a reaction like that ' +
    'is exothermic. Water splitting: pay 1852, earn 1370, so the net is 482 in and the Hill rises - endothermic. ' +
    'Breaking bonds costs and making bonds pays, so a reaction gives out heat when the bonds it makes are worth more ' +
    'than the bonds it breaks.';

  static CONTROLS = [
    { type: 'select', id: 'rx', label: 'Reaction:', options: REACTIONS.map((r) => ({ value: r.id, label: r.name })) },
    { type: 'button', id: 'again', label: 'Replay the ledger' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rx = 'methane';
    this._cheered = false;
  }

  async setup() {
    await super.setup();
    this._paint();
  }

  isControlHidden() { return (this.stepIndex ?? 0) < S_METHANE; }
  getControlValue(id) { return id === 'rx' ? this._rx : undefined; }

  onControlChange(id, value) {
    if (this.isControlHidden(id)) return;
    if (id === 'rx' && reaction(value)) this._rx = value;
    else if (id === 'again') this._replay();
    this._paint();
    this.requestUiUpdate?.();
  }

  /**
   * Put the board back the way this beat should look and play its reveal again:
   * the beat's own reaction, its ledger, and the say-row chips popping back in
   * (the repaint gives them fresh nodes) with the burst again. The button used
   * to set _cheered and stop there, which did nothing once the beat had latched
   * it, and the ledger being a static table meant there was no run to repeat.
   */
  _replay() {
    const want = BEAT_RX[this.stepIndex ?? 0];
    if (want) this._rx = want;
    this._cheered = false;
    burst(this.root, 30);
  }

  onStep(step) {
    const want = BEAT_RX[step];
    if (want) this._rx = want;
    this._paint();
    if (step === S_RULE && !this._cheered) {
      this._cheered = true;
      burst(this.root, 30);
    }
  }

  /** Re-render the board; the fresh nodes restart every CSS animation. */
  _paint() {
    const step = this.stepIndex ?? 0;
    const rx = reaction(this._rx);
    const tot = totals(rx);
    const dir = tot.net >= 0 ? 'out' : 'in';
    const say = Object.entries(SAY).map(([s, list]) => `<div class="bl-sayrow bl-s${s}">${
      list.map(([k, text, kind]) => `<span class="bl-chip bl-${k}${kind ? ` bl-chip--${kind}` : ''}">${esc(text)}</span>`).join('')
    }</div>`).join('');
    this.render({
      css: CSS,
      rootClass: 'sd-wall',
      html: `<div class="bl">
        <div class="bl-head">
          <span class="sim-tag bl-rx">${esc(rx.name)}</span>
          <span class="sim-field bl-eq">${esc(rx.formula)}</span>
          <span class="sim-tag bl-hint">replay the ledger</span>
        </div>
        <div class="bl-demo">
          ${demoSvg()}
          <div class="bl-price">
            <p class="bl-price-k">one bond: C-H</p>
            <b class="bl-price-v">413</b>
            <p class="bl-price-u">kJ per mole</p>
            <span class="sim-tag bl-cost">costs to break</span>
            <span class="sim-tag bl-refund">pays back to make</span>
          </div>
        </div>
        <div class="bl-grid">${columnHtml(rx, 'break')}${columnHtml(rx, 'make')}</div>
        <div class="bl-net" data-dir="${dir}">
          <span class="bl-net-k">net</span>
          <b class="bl-net-v">${Math.abs(tot.net)} ${dir}</b>
          <span class="bl-net-k">kJ per mole</span>
        </div>
        <div class="bl-hill" data-dir="${tot.net >= 0 ? 'down' : 'up'}">
          <div class="bl-hill-head">
            <span class="sim-tag">reactants</span>
            <span class="bl-way">${tot.net >= 0 ? 'falls' : 'rises'}</span>
            <span class="sim-tag">products</span>
          </div>
          ${hillSvg()}
          <div class="bl-heat bl-heat--out">
            <svg class="bl-heat-svg" viewBox="0 0 34 40" aria-hidden="true"><path class="bl-flame-body" d="M17 2 C26 14 31 21 31 27 A14 14 0 0 1 3 27 C3 21 8 14 17 2 Z"/><path class="bl-flame-core" d="M17 17 C22 24 25 27 25 30 A8 8 0 0 1 9 30 C9 27 12 24 17 17 Z"/></svg>
            <span class="bl-heat-tag">heat and light</span>
          </div>
          <div class="bl-heat bl-heat--in">
            <svg class="bl-heat-svg" viewBox="0 0 34 40" aria-hidden="true"><path class="bl-flame-body" d="M6 12 h16 v14 h-16 z M22 16 h6 v6 h-6 z M10 2 h8 v8 h-8 z"/></svg>
            <span class="bl-heat-tag">the battery pays</span>
          </div>
        </div>
        <div class="bl-say">${say}</div>
      </div>`,
    });
    if (this.root) this.root.dataset.step = String(step);
    this.refit?.();
  }
}
