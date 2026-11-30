/**
 * RearrangeScene-families - blk-l03-01-03-s03 (explain). The four families
 * that sort the six equations on the board, one paragraph at a time. Each
 * family card carries its two worked equations with every atom drawn as a
 * coloured dot, so the same atoms can be counted on both sides of the arrow.
 *
 * Beats (splitSteps counts 7):
 *   0 Four    - the four names; nothing under them yet.
 *   1 Join    - combination: magnesium and oxygen give magnesium oxide;
 *               hydrogen and oxygen give water.
 *   2 Split   - decomposition: heated chuna-stone gives chuna and carbon
 *               dioxide; a current through water gives hydrogen and oxygen.
 *               It needs a push: heat, light, current.
 *   3 Swap    - displacement: iron pushes copper out of copper sulphate; zinc
 *               pushes hydrogen out of acid. The one that pushes gives its
 *               electrons up.
 *   4 Burn    - combustion: methane, wax and the diya oil. The seed carries the
 *               same equation but a different process, so it is a pill of its
 *               own on the card, not one of the fuels.
 *   5 Overlap - an equation can sit in two families, and a fifth family is out
 *               there: all four lit at once. Confetti.
 *   6 Rule    - all four still lit, on the closing band: these four sort the
 *               board, and they are not all the families there are.
 *
 * DomSimulation (extends DomSimulation): four labelled cards, each holding a
 * family and its two equations, is the DOM row of the base-class table. Moves
 * are CSS transitions keyed on the step; there is no frame loop. The Spotlight
 * control and the four tabs re-light any family on any beat.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';
import { FAMILIES, EL_VAR, REACTIONS, atomsOf } from './RearrangeKit.js';

const BEAT_STEP_MAP = [0, 1, 2, 3, 4, 5, 6].map((i) => [{ idx: i, dwellMs: null }]);

const rx = (id) => REACTIONS.find((r) => r.id === id);
/** The two worked equations the slide gives for each family. */
const EXAMPLES = {
  join: [rx('mgo'), { react: [{ f: 'H2', n: 2 }, { f: 'O2', n: 1 }], prod: [{ f: 'H2O', n: 2 }] }],
  split: [rx('chuna'), rx('water')],
  swap: [rx('nail'), rx('zinc')],
  burn: [rx('methane'), { fuels: ['methane', 'wax', 'diya oil'] }],
};
const BAND = ['four families cover the board', 'family 1 of 4', 'family 2 of 4', 'family 3 of 4',
  'family 4 of 4', 'join \u00b7 split \u00b7 swap \u00b7 burn', 'these four, and not all of them'];

const side = (list) => list.map((it) => (it.n > 1 ? `${it.n} ${it.f}` : it.f)).join(' + ');

/** One row of atom dots for a side of an equation, in order. */
function dots(list) {
  let h = '';
  for (const it of list) {
    for (let i = 0; i < it.n; i++) {
      for (const s of atomsOf(it.f)) {
        h += `<span class="rf-a" style="--el: var(${EL_VAR[s] ?? '--sim-series-4'})">${esc(s)}</span>`;
      }
    }
  }
  return h;
}

/** The combustion card's second block is a shelf of fuels, not a second equation. */
function fuelsHtml(list) {
  return `<div class="rf-ex rf-fuels">${list.map((f) => `<span class="rf-fuel">${esc(f)}</span>`).join('')}</div>`;
}

function exHtml(r) {
  if (r.fuels) return fuelsHtml(r.fuels);
  const left = r.left ?? side(r.react);
  const right = r.right ?? side(r.prod);
  return `<div class="rf-ex">
    <p class="rf-eq">${esc(left)} <span class="rf-ar">\u2192</span> ${esc(right)}</p>
    <div class="rf-line">${dots(r.react)}</div>
    <div class="rf-line"><span class="rf-ar rf-ar--b">\u2192</span>${dots(r.prod)}</div>
  </div>`;
}

const CSS = STORY_DOM_CSS + `
.rf { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); }
.rf-tabs { display: flex; gap: var(--sim-space-2); justify-content: center; flex-wrap: wrap; }
.rf-tab { --tab: var(--sim-series-4); cursor: pointer; font: inherit; color: inherit;
  padding: var(--sim-space-1) var(--sim-space-3); border: 3px solid var(--tab);
  border-radius: var(--sim-radius-pill); background: var(--sim-bg-surface);
  box-shadow: 0 var(--sim-lift) 0 var(--tab);
  font: 800 var(--sim-text-md)/1.1 var(--sim-font-display);
  transition: transform 0.2s ease, background 0.2s ease; }
.rf-tab[data-fam="join"] { --tab: var(--sim-series-3); }
.rf-tab[data-fam="split"] { --tab: var(--sim-series-1); }
.rf-tab[data-fam="swap"] { --tab: var(--sim-series-4); }
.rf-tab[data-fam="burn"] { --tab: var(--sim-series-8); }
.rf-tab.is-on { background: var(--tab); color: var(--sim-bg-deep); transform: translateY(3px); box-shadow: none; }
.rf-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); align-items: start; }
.rf-card { --fam: var(--sim-series-4); display: flex; flex-direction: column; gap: var(--sim-space-2);
  padding: var(--sim-space-3); border: 3px solid var(--sim-stroke); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke);
  transition: background 0.35s ease, border-color 0.35s ease; }
.rf-card[data-fam="join"] { --fam: var(--sim-series-3); }
.rf-card[data-fam="split"] { --fam: var(--sim-series-1); }
.rf-card[data-fam="swap"] { --fam: var(--sim-series-4); }
.rf-card[data-fam="burn"] { --fam: var(--sim-series-8); }
.rf-card.is-live { border-color: var(--fam); box-shadow: 0 var(--sim-lift) 0 var(--fam);
  background: color-mix(in oklab, var(--fam) 9%, var(--sim-bg-surface)); }
.rf-head { margin: 0; align-self: flex-start; padding: var(--sim-space-1) var(--sim-space-3);
  border-radius: var(--sim-radius-pill); background: var(--fam); color: var(--sim-bg-deep);
  font: 800 var(--sim-text-lg)/1.1 var(--sim-font-display); }
.rf-name { margin: 0; font: 700 var(--sim-text-md)/1.1 var(--sim-font); color: var(--sim-label-muted); }
.rf-ex { display: none; flex-direction: column; gap: var(--sim-space-1);
  padding: var(--sim-space-2); border-radius: var(--sim-radius-sm);
  background: color-mix(in oklab, var(--sim-bg-deep) 55%, var(--sim-bg-surface)); }
.rf-card.is-live .rf-ex { display: flex; }
.rf-card.is-live .rf-ex { animation: rf-rise 0.4s ease both; animation-delay: calc(var(--k, 0) * 0.12s); }
.rf-card.is-live .rf-ex + .rf-ex { animation-delay: calc(0.14s + var(--k, 0) * 0.12s); }
.rf-eq { margin: 0; font: 800 var(--sim-text-md)/1.25 var(--sim-font-display); }
.rf-ar { color: var(--sim-label-muted); }
.rf-ar--b { margin-right: 2px; }
.rf-line { display: flex; flex-wrap: wrap; gap: 3px; align-items: center; min-height: 26px; }
.rf-a { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%;
  background: var(--el); color: var(--sim-bg-deep); font: 800 var(--sim-text-sm)/1 var(--sim-font-display); }
.rf-take { margin: 0; font: 800 var(--sim-text-md)/1.25 var(--sim-font); }
.rf-fuels { flex-direction: row; flex-wrap: wrap; gap: var(--sim-space-1); align-items: center; }
.rf-fuel { padding: 2px var(--sim-space-2); border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-surface); border: 2px solid var(--fam);
  font: 800 var(--sim-text-sm)/1.35 var(--sim-font); }
.rf-push { margin: 0; align-self: flex-start; padding: 2px var(--sim-space-2);
  border-radius: var(--sim-radius-pill); background: var(--sim-warning); color: var(--sim-bg-deep);
  font: 800 var(--sim-text-sm)/1.35 var(--sim-font); }
.rf-spacer { flex: 1 1 auto; }
.rf-band { margin: 0; align-self: center; padding: var(--sim-space-1) var(--sim-space-4);
  border-radius: var(--sim-radius-pill); background: var(--sim-accent); color: var(--sim-bg-deep);
  font: 800 var(--sim-text-lg)/1.25 var(--sim-font-display); }
.sim-dom-root--portrait .rf-grid { grid-template-columns: minmax(0, 1fr); }
/* The shared confetti flies its bits right off the board; this board is taller than
   it is wide, so the burst is scaled to 0.6 and every piece stays inside the frame. */
.rf .sd-burst__bit { animation-name: rf-fly; }
@keyframes rf-rise { from { transform: translateY(8px); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes rf-fly {
  from { transform: translate(0, 0) rotate(0); opacity: 1; }
  70% { opacity: 1; }
  to { transform: translate(calc(var(--dx) * 0.6), calc(var(--dy) * 0.6)) rotate(var(--r)); opacity: 0; }
}
`;

export class RearrangeSceneFamilies extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 660;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 1340;
  static MIN_SCALE = 0.7;     // a tall board: do not shrink it past readable
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Four families of reaction. Combination: two or more things join into one - magnesium and oxygen give ' +
    'magnesium oxide, hydrogen and oxygen give water. Decomposition: one thing splits into two or more - heated ' +
    'chuna-stone gives calcium oxide and carbon dioxide, a current through water gives hydrogen and oxygen, and a ' +
    'decomposition needs a push of heat, light or electricity. Displacement: one element pushes another out of a ' +
    'compound and takes its place - iron pushes copper out of copper sulphate, zinc pushes hydrogen out of acid, ' +
    'and the one that pushes gives its electrons up. Combustion: a fuel joins oxygen fast, with heat and light - ' +
    'methane, wax and the diya oil. The seed gives the same carbon dioxide and water, but slowly, and the ' +
    'energy is banked instead of burned off: same equation, different process. One equation can sit in more ' +
    'than one family, and a fifth family, two compounds swapping partners, is still out there.';

  static CONTROLS = [
    {
      type: 'select',
      id: 'fam',
      label: 'Spotlight:',
      options: [{ value: 'beat', label: 'the beat' }, ...FAMILIES.map((f) => ({ value: f.id, label: f.name }))],
    },
    { type: 'button', id: 'again', label: 'Run the examples again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._spot = null;
  }

  async setup() {
    await super.setup();
    this.render({
      css: CSS,
      rootClass: 'sd-wall',
      html: `<div class="rf">
        <div class="rf-tabs">${FAMILIES.map((f) => `<button type="button" class="rf-tab" data-fam="${f.id}">${esc(f.word)}</button>`).join('')}</div>
        <div class="rf-grid">${FAMILIES.map((f, i) => `<section class="sim-card rf-card" data-fam="${f.id}" style="--k:${i}" aria-label="${esc(f.name)}">
            <h3 class="rf-head">${esc(f.word)}</h3>
            <p class="rf-name">${esc(f.name)}</p>
            ${EXAMPLES[f.id].map(exHtml).join('')}
            <p class="rf-take rf-spacer">${esc(f.take)}</p>
            ${f.push ? `<p class="rf-push">${esc(f.push)}</p>` : ''}
          </section>`).join('')}</div>
        <p class="rf-band">${esc(BAND[0])}</p>
      </div>`,
    });
    this._onTap = (e) => {
      const tab = e.target?.closest?.('.rf-tab');
      if (tab) this._spotlight(tab.dataset.fam);
    };
    this.root?.querySelector('.rf-tabs')?.addEventListener('click', this._onTap);
    this.onStep(this.stepIndex ?? 0);
  }

  destroy() {
    this.root?.querySelector('.rf-tabs')?.removeEventListener('click', this._onTap);
    super.destroy();
  }

  _all(sel) { return Array.from(this.root?.querySelectorAll?.(sel) ?? []); }

  /** Which family this beat lights: the spotlight if the learner set one. */
  _live(step) {
    if (this._spot) return this._spot;
    if (step >= 1 && step <= 4) return FAMILIES[step - 1].id;
    if (step >= 5) return 'all';
    return null;
  }

  _spotlight(id) {
    this._spot = this._spot === id ? null : id;
    this.onStep(this.stepIndex ?? 0);
    this.requestUiUpdate?.();
  }

  onStep(step) {
    if (!this.root) return;
    const live = this._live(step);
    const all = live === 'all';
    for (const el of this._all('.rf-card')) el.classList.toggle('is-live', all || el.dataset.fam === live);
    for (const el of this._all('.rf-tab')) el.classList.toggle('is-on', !all && el.dataset.fam === live);
    const band = this.root?.querySelector?.('.rf-band');
    if (band) {
      const i = live && !all ? FAMILIES.findIndex((f) => f.id === live) + 1 : step;
      band.textContent = BAND[i] ?? BAND[0];
    }
    if (step === 5) burst(this.root);
    this.refit?.();
  }

  isControlHidden() { return (this.stepIndex ?? 0) < 1; }
  getControlValue(id) { return id === 'fam' ? (this._spot ?? 'beat') : undefined; }

  onControlChange(id, value) {
    if (this.isControlHidden(id)) return;
    if (id === 'fam') { this._spotlight(value === 'beat' ? null : value); return; }
    if (id !== 'again') return;
    for (const el of this._all('.rf-card')) { el.classList.remove('is-live'); void el.offsetWidth; }
    this.onStep(this.stepIndex ?? 0);
  }
}
