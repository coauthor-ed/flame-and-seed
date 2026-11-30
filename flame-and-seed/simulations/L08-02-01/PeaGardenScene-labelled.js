/**
 * PeaGardenScene-labelled - blk-l08-02-01-s03 (explain). The words Mendel
 * needed, put on the counts the previous scene produced: a trait, a pure line,
 * a hybrid, three to one, and the question he then asked.
 *
 * Beats (splitSteps() counts 6):
 *   0 Trait    - the seven traits he chose, each in exactly two versions, and
 *                none of them blending.
 *   1 Pure     - tall parents giving only tall children, generation after
 *                generation: a line that breeds true.
 *   2 Hybrid   - a pure tall crossed with a pure short gives children who are
 *                all tall. Not medium, not a mix. A child of two pure lines.
 *   3 Count    - cross the hybrids: the hidden version returns in one child in
 *                four. The same three to one for seeds and for flowers, and
 *                only with large numbers. The learner re-counts at ten and at
 *                a thousand.
 *   4 Question - he had the counts; now the physicist's part: what hidden rule
 *                would give three to one, every time?
 *   5 Nails    - the four rules, in his words.
 *
 * DomSimulation: a board of labelled panels, each revealed on its own beat.
 * Every move is a CSS transition or a keyframe, so there is no frame loop and
 * the scene comes to rest by itself.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';
import { peaSvg, seedSvg, flowerSvg, podSvg, sampleGen, SEED_BASE, ratioText, T_HEIGHT } from './PeaGardenKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];

/** The seven traits, each drawn as its two versions. */
const CABINET = [
  { name: 'height', a: peaSvg({ h: 2 }), b: peaSvg({ h: 0 }) },
  { name: 'seed shape', a: seedSvg({}), b: seedSvg({ wrinkled: true }) },
  { name: 'seed colour', a: seedSvg({}), b: seedSvg({ green: true }) },
  { name: 'flower colour', a: flowerSvg({}), b: flowerSvg({ white: true }) },
  { name: 'pod shape', a: podSvg({}), b: podSvg({ thin: true }) },
  { name: 'pod colour', a: podSvg({}), b: podSvg({ yellow: true }) },
  { name: 'flower position', a: peaSvg({ pos: 0 }), b: peaSvg({ pos: 1 }) },
];

const CSS = STORY_DOM_CSS + `
.pg { display: flex; flex-direction: column; gap: var(--sim-space-3); padding-bottom: var(--sim-space-2); }
.pg-head { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.pg-title { margin: 0; font-weight: 800; font-size: var(--sim-text-lg); }
.pg-cab { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: var(--sim-space-1); }
.sim-dom-root--portrait .pg-cab { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.pg-t {
  display: flex; flex-direction: column; align-items: center; gap: 2px;
  padding: var(--sim-space-1) 2px; min-width: 0;
  border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-surface);
}
.pg-t__pair { display: flex; align-items: flex-end; gap: 2px; width: 100%; }
.pg-t__pair > * { flex: 1 1 0; min-width: 0; }
.pg-t__name {
  font-size: var(--sim-text-sm); font-weight: 800; line-height: 1.1; text-align: center;
  color: var(--sim-label-muted);
}
.pg-art { display: block; width: 100%; height: auto; }
.pg-stem { fill: none; stroke: var(--sim-chloro); stroke-width: 4.5; stroke-linecap: round; }
.pg-curl { fill: none; stroke: var(--sim-chloro); stroke-width: 3.5; stroke-linecap: round; }
.pg-leaf { fill: color-mix(in oklab, var(--sim-chloro) 85%, var(--sim-bg-surface)); }
.pg-flower { fill: var(--sim-protein); }
.pg-flower--white { fill: color-mix(in oklab, var(--sim-label) 82%, var(--sim-bg-surface)); }
.pg-eye { fill: var(--sim-glucose); }
.pg-pod { fill: none; stroke-width: 5; stroke-linecap: round; }
.pg-pod--green { stroke: color-mix(in oklab, var(--sim-chloro) 52%, var(--sim-bg-deep)); }
.pg-pod--yellow { stroke: color-mix(in oklab, var(--sim-glucose) 62%, var(--sim-waste)); }
.pg-pod--thin { stroke-width: 4; }
.pg-seed { fill: var(--sim-glucose); }
.pg-seed--green { fill: color-mix(in oklab, var(--sim-chloro) 58%, var(--sim-bg-deep)); }
.pg-shine { fill: color-mix(in oklab, var(--sim-glucose) 45%, var(--sim-label)); opacity: 0.7; }
.pg-seed-art, .pg-flower-art, .pg-pod-art { max-height: 42px; }

.pg-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-3); }
.sim-dom-root--portrait .pg-row { grid-template-columns: minmax(0, 1fr); }
.pg-card {
  display: flex; flex-direction: column; gap: var(--sim-space-2);
  padding: var(--sim-space-3); min-width: 0;
  border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  transition: border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease;
}
.pg-card--off { opacity: 0.4; }
.pg-card--on { border-color: var(--sim-accent); box-shadow: 0 var(--sim-lift) 0 var(--sim-accent); transform: translateY(-2px); }
.pg-h { margin: 0; font-weight: 800; font-size: var(--sim-text-md); }
.pg-line { display: flex; align-items: flex-end; justify-content: center; gap: 2px; min-height: 80px; }
.pg-line > * { flex: 0 0 auto; width: 32px; }
.pg-line .pg-big { width: 38px; }
.pg-arrow { font-weight: 800; font-size: var(--sim-text-md); color: var(--sim-label-muted); align-self: center; }
.pg-kids { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 2px; }
.pg-kids > * { min-width: 0; }
.pg-dotgrid { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 3px; justify-content: center; }
.sim-dom-root--portrait .pg-dotgrid { grid-template-columns: repeat(20, minmax(0, 1fr)); }
.pg-dot { aspect-ratio: 1; max-width: 18px; border-radius: 50%; background: var(--sim-chloro); }
.pg-dot--short { background: var(--sim-series-2); }
.pg-bar { display: flex; height: 20px; border-radius: var(--sim-radius-pill); overflow: hidden; background: var(--sim-track); }
.pg-bar span { display: block; }
.pg-bar span:first-child { background: var(--sim-chloro); }
.pg-bar span:last-child { background: var(--sim-series-2); }
.pg-takes { display: flex; flex-direction: column; gap: 4px; visibility: hidden; }
.pg-card--on .pg-takes { visibility: visible; animation: pg-rise 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.pg-takes span { font-size: var(--sim-text-sm); font-weight: 800; }
.pg-takes .pg-neg { color: var(--sim-bad); }
.pg-takes .pg-pos { color: var(--sim-good); }
.pg-only { display: none; }
.pg-root[data-count="10"] .pg-count10 { display: block; }
.pg-root[data-count="1000"] .pg-count10 { display: none; }
.pg-root[data-count="1000"] .pg-count1000 { display: block; }
/* The count is the count beat's own answer, so it waits for it: before step 3
   the ten plants and the chips must not read "1 to 1" at full contrast while
   the learner is still on the trait cabinet. From step 3 on it stays up: the
   Question beat is exactly what the count is the evidence for. */
.pg-root:not([data-step="3"]):not([data-step="4"]):not([data-step="5"]) .pg-count10,
.pg-root:not([data-step="3"]):not([data-step="4"]):not([data-step="5"]) .pg-count1000,
.pg-root:not([data-step="3"]):not([data-step="4"]):not([data-step="5"]) .pg-countbits { display: none; }
.pg-countbits { display: flex; flex-direction: column; gap: var(--sim-space-1); align-items: flex-start; }
.pg-countbits .sim-tag { font-size: var(--sim-text-sm); }

.pg-ask {
  display: flex; align-items: center; gap: var(--sim-space-3);
  padding: var(--sim-space-3); border: 2px solid var(--sim-warning);
  border-radius: var(--sim-radius-md); background: var(--sim-bg-surface);
}
.pg-ask .sim-tag { white-space: nowrap; }
.pg-ask__q { margin: 0; font-weight: 800; font-size: var(--sim-text-md); line-height: 1.3; }
.pg-rules { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); justify-content: center; }
.pg-rules span {
  padding: var(--sim-space-1) var(--sim-space-3); border-radius: var(--sim-radius-pill);
  background: var(--sim-accent); color: var(--sim-bg-deep);
  font-weight: 800; font-size: var(--sim-text-md);
  opacity: 0; transform: translateY(8px);
}
.pg-root[data-step="4"] .pg-ask, .pg-root[data-step="5"] .pg-ask { display: flex; }
.pg-root:not([data-step="4"]):not([data-step="5"]) .pg-ask { display: none; }
.pg-root[data-step="5"] .pg-rules span { animation: pg-rise 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; animation-delay: calc(0.2s + var(--i) * 0.16s); }
.pg-root:not([data-step="5"]) .pg-rules span { opacity: 0; }
.pg-root[data-step="0"] .pg-cab { opacity: 1; }
.pg-root:not([data-step="0"]) .pg-cab { opacity: 0.45; }
.pg-root[data-count="1000"] .pg-dot { animation: pg-pop 0.3s ease both; animation-delay: calc(var(--i) * 0.006s); }
@keyframes pg-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes pg-pop { from { transform: scale(0.2); } to { transform: scale(1); } }
`;

export class PeaGardenSceneLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 480;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 1040;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The seven traits Mendel chose, each in exactly two versions. A line of tall plants that gives only tall '
    + 'children, generation after generation, is a pure line. Crossing a pure tall with a pure short gives children '
    + 'who are all tall, never medium: that child of two different pure lines is a hybrid. Crossing two hybrids '
    + 'with each other brings the short version back in about one grandchild in four, three tall to one short. '
    + 'Round seeds against wrinkled, yellow against green and purple against white came out near three to one too, '
    + 'and so did all seven of his traits. Ten plants '
    + 'give any ratio at all; a thousand give about three to one every time. Then the '
    + 'question: what hidden rule would give three to one, again and again?';

  static CONTROLS = [
    { type: 'select', id: 'count', label: 'Plants per cross:', options: [
      { value: '10', label: '10' }, { value: '1000', label: '1000' },
    ] },
    { type: 'button', id: 'again', label: 'Cross the hybrids again' },
  ];

  async setup() {
    await super.setup();
    this._n = 10;
    this._draws = 0;
    this._done = false;
    this.render({ css: CSS, rootClass: 'sd-wall pg-root pg-dom-root', html: this._html() });
    this._el = this.root?.querySelector('.pg') ?? null;
    this._paint();
    this.onStep(this.stepIndex ?? 0);
  }

  // -- the count, redrawn by the learner -------------------------------------

  /** Ten plants give any ratio at all; a thousand give three to one. */
  _generation() {
    const seed = SEED_BASE + T_HEIGHT * 977 + this._n * 13 + 3 + this._draws * 101;
    return sampleGen('f2', this._n, seed, false);
  }

  _paint() {
    if (!this._el) return;
    const g = this._generation();
    const grid = this._el.querySelector?.('.pg-dotgrid');
    if (grid) {
      const shown = Math.min(g.n, 100);
      grid.innerHTML = g.list.slice(0, shown).map((v, i) => `<span class="pg-dot${v ? ' pg-dot--short' : ''}" style="--i:${i}"></span>`).join('');
    }
    const kids = this._el.querySelector?.('.pg-kids');
    if (kids) {
      kids.innerHTML = g.list.slice(0, 10).map((v) => peaSvg({ h: v ? 0 : 2 })).join('');
    }
    const bits = this._el.querySelector?.('.pg-countbits');
    if (bits) {
      const wa = Math.round(100 * (g.a / g.n));
      bits.innerHTML = `<div class="pg-bar" role="img" aria-label="${g.a} ${esc('tall')}, ${g.b} short"><span style="width:${wa}%"></span><span style="width:${100 - wa}%"></span></div>`
        + `<span class="sim-tag" style="background:${this._n < 100 ? 'var(--sim-warning)' : 'var(--sim-good)'};color:var(--sim-bg-deep)">${esc(ratioText(T_HEIGHT, g))}</span>`
        + `<span class="sim-tag">${g.a} tall \u00b7 ${g.b} short</span>`;
    }
    this.root?.setAttribute?.('data-count', this._n >= 100 ? '1000' : '10');
  }

  // -- beats and controls -----------------------------------------------------

  onStep(step) {
    if (!this._el) return;
    const cards = this._el.querySelectorAll?.('.pg-card') ?? [];
    for (const card of cards) {
      const key = card.getAttribute?.('data-k');
      const on = String(step) === card.getAttribute?.('data-beat');
      card.classList?.toggle?.('pg-card--on', on);
      // Any card not reached yet reads as waiting, on beat 0 as much as later:
      // a card at full opacity on the opening beat spoils the reveal it holds.
      card.classList?.toggle?.('pg-card--off', !on);
    }
    if (step === 5 && !this._done) {
      this._done = true;
      burst(this.root);
    }
    this.refit?.();
  }

  isControlHidden() { return (this.stepIndex ?? 0) < 3; }

  onControlChange(id, value) {
    if (this.isControlHidden(id)) return;
    if (id === 'count') {
      this._n = Number(value) >= 100 ? 1000 : 10;
      this._draws = 0;
    } else if (id === 'again') {
      this._draws++;
    }
    this._paint();
    this.requestUiUpdate?.();
    this.refit?.();
  }

  getControlValue(id) { return id === 'count' ? String(this._n) : undefined; }

  // -- markup -----------------------------------------------------------------

  _html() {
    const cabinet = CABINET.map((t) => `<div class="pg-t">
      <div class="pg-t__pair">${t.a}${t.b}</div>
      <span class="pg-t__name">${esc(t.name)}</span>
    </div>`).join('');

    const pure = `<div class="pg-card" data-k="pure" data-beat="1">
      <h3 class="pg-h">a pure line</h3>
      <div class="pg-line">
        ${peaSvg({ h: 2 }).replace('class="pg-art', 'class="pg-art pg-big')}
        <span class="pg-arrow">\u2192</span>
        ${peaSvg({ h: 2 })}${peaSvg({ h: 2 })}${peaSvg({ h: 2 })}
      </div>
      <div class="pg-takes">
        <span class="pg-pos">only tall children</span>
        <span>generation after generation</span>
      </div>
    </div>`;

    const hybrid = `<div class="pg-card" data-k="hybrid" data-beat="2">
      <h3 class="pg-h">a hybrid</h3>
      <div class="pg-line">
        ${peaSvg({ h: 2 }).replace('class="pg-art', 'class="pg-art pg-big')}
        <span class="pg-arrow">+</span>
        ${peaSvg({ h: 0 }).replace('class="pg-art', 'class="pg-art pg-big')}
        <span class="pg-arrow">\u2192</span>
        ${peaSvg({ h: 2 })}
      </div>
      <div class="pg-takes">
        <span class="pg-neg">not medium</span>
        <span class="pg-neg">not a mix</span>
        <span class="pg-pos">all tall</span>
      </div>
    </div>`;

    const dots = Array.from({ length: 100 }, (_, i) => `<span class="pg-dot" style="--i:${i}"></span>`).join('');
    const count = `<div class="pg-card" data-k="count" data-beat="3">
      <h3 class="pg-h">cross the hybrids</h3>
      <div class="pg-count10 pg-only">
        <div class="pg-kids" role="img" aria-label="ten grandchildren, the short ones shorter">${Array.from({ length: 10 }, () => peaSvg({ h: 2 })).join('')}</div>
      </div>
      <div class="pg-count1000 pg-only"><div class="pg-dotgrid" role="img" aria-label="the count at a thousand plants">${dots}</div></div>
      <div class="pg-countbits pg-only"></div>
      <div class="pg-takes">
        <span class="pg-pos">1 short in every 4</span>
        <span>seed shape: three to one</span>
        <span>flower colour: three to one</span>
        <span>seed colour: three to one</span>
      </div>
    </div>`;

    const ask = `<div class="pg-ask">
      <span class="sim-tag" style="background:var(--sim-warning);color:var(--sim-bg-deep)">3 to 1</span>
      <p class="pg-ask__q">What hidden rule would give exactly three to one, every time?</p>
    </div>`;

    const rules = `<div class="pg-rules" aria-hidden="true">
      <span style="--i:0">a trait comes in versions</span>
      <span style="--i:1">a pure line breeds true</span>
      <span style="--i:2">hybrids all show one version</span>
      <span style="--i:3">the hidden one returns in 1 of 4</span>
    </div>`;

    return `<div class="pg">
      <div class="pg-head">
        <h3 class="pg-title">seven traits, two versions each</h3>
        <div class="pg-cab">${cabinet}</div>
      </div>
      <div class="pg-row">${pure}${hybrid}${count}</div>
      ${ask}
      ${rules}
    </div>`;
  }
}
