/**
 * TakeItApartScene-three-bins - blk-l01-01-03-s03 (explain). The seven shelf
 * samples are sorted into three bins, one paragraph at a time: mixture
 * (khichdi, air), compound (water, salt, sugar, then the burned wool),
 * element (the iron nail). Each sorted card carries the reason it went there,
 * the tool result where the bench had one; the last beat pins a takeaway on
 * each bin.
 *
 * Beats (splitSteps counts 8, one per paragraph of blk-l01-01-03-s03):
 *   0 Bins     - three empty bins pop in under the shelf of samples.
 *   1 Khichdi  - the khichdi jar drops into the mixture bin.
 *   2 Air      - the air balloon drops in beside it.
 *   3 Compound - water, salt and sugar drop into the compound bin.
 *   4 Element  - the nail drops into the element bin.
 *   5 Wool     - the burned wool joins the compound bin.
 *   6 Card     - the record card's three no-change marks, held.
 *   7 Rule     - un-mix it / break it / cannot break it; confetti.
 *
 * DomSimulation (extends DomSimulation): cards sorted into labelled bins are
 * the DOM row of the base-class table. Moves are CSS animations keyed on
 * classes set per beat; there is no frame loop. Tap a sample to find its bin;
 * "Sort again" replays the drops.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';

const S_BINS = 0, S_KHICHDI = 1, S_AIR = 2, S_COMPOUND = 3, S_ELEMENT = 4, S_WOOL = 5, S_CARD = 6, S_RULE = 7;
const BEAT_STEP_MAP = [S_BINS, S_KHICHDI, S_AIR, S_COMPOUND, S_ELEMENT, S_WOOL, S_CARD, S_RULE]
  .map((i) => [{ idx: i, dwellMs: null }]);

// at: the step a card lands in its bin. why: the reason it went there.
const CARDS = [
  { id: 'khichdi', name: 'khichdi', bin: 'mixture', at: S_KHICHDI, why: 'sieve: dal falls out' },
  { id: 'air', name: 'air', bin: 'mixture', at: S_AIR, why: 'several gases, not joined' },
  { id: 'water', name: 'water', bin: 'compound', at: S_COMPOUND, why: 'current: two new gases' },
  { id: 'salt', name: 'salt', bin: 'compound', at: S_COMPOUND, why: 'current: new gases' },
  { id: 'sugar', name: 'sugar', bin: 'compound', at: S_COMPOUND, why: 'heat: turns black' },
  { id: 'nail', name: 'iron nail', bin: 'element', at: S_ELEMENT, why: 'no tool splits it' },
  { id: 'wool', name: 'burned wool', bin: 'compound', at: S_WOOL, why: 'iron + oxygen' },
];
const BINS = [
  { id: 'mixture', name: 'mixture', take: 'un-mix it' },
  { id: 'compound', name: 'compound', take: 'break it' },
  { id: 'element', name: 'element', take: 'cannot break it' },
];

const ART = {
  khichdi: `<rect class="a-jar" x="14" y="16" width="32" height="38" rx="7"/>
    <rect class="a-lid" x="11" y="9" width="38" height="9" rx="4"/>
    <circle class="a-dal" cx="22" cy="44" r="3"/><circle class="a-dal" cx="34" cy="38" r="3"/><circle class="a-dal" cx="28" cy="48" r="3"/>
    <ellipse class="a-rice" cx="29" cy="30" rx="5" ry="2.4"/><ellipse class="a-rice" cx="21" cy="36" rx="5" ry="2.4" transform="rotate(30 21 36)"/>
    <ellipse class="a-rice" cx="37" cy="47" rx="5" ry="2.4" transform="rotate(-25 37 47)"/>`,
  air: `<path class="a-string" d="M30 44 Q35 50 30 58"/>
    <ellipse class="a-balloon" cx="30" cy="25" rx="16" ry="20"/>
    <ellipse class="a-shine" cx="24" cy="17" rx="4" ry="6" transform="rotate(30 24 17)"/>
    <path class="a-balloon" d="M27 44 L33 44 L30 48 Z"/>`,
  water: `<path class="a-glass" d="M14 10 L18 54 L42 54 L46 10 Z"/>
    <path class="a-water" d="M16.5 22 L19 51 L41 51 L43.5 22 Z"/>`,
  salt: `<path class="a-bowl a-bowl--salt" d="M3 30 Q30 66 57 30 Z"/>
    <rect class="a-salt" x="14" y="21" width="9" height="9" rx="2"/><rect class="a-salt" x="25" y="15" width="9" height="9" rx="2"/>
    <rect class="a-salt" x="35" y="21" width="9" height="9" rx="2"/><rect class="a-salt" x="24" y="25" width="9" height="9" rx="2"/>`,
  sugar: `<path class="a-bowl a-bowl--sugar" d="M3 30 Q30 66 57 30 Z"/>
    <rect class="a-sugar" x="12" y="16" width="13" height="13" rx="2.5"/><rect class="a-sugar" x="26" y="12" width="13" height="13" rx="2.5"/>
    <rect class="a-sugar" x="34" y="21" width="13" height="13" rx="2.5"/><rect class="a-sugar" x="21" y="22" width="13" height="13" rx="2.5"/>`,
  nail: `<g transform="rotate(-35 30 30)"><rect class="a-nail" x="2" y="20" width="8" height="20" rx="2.5"/>
    <path class="a-nail" d="M8 26 L48 26 L58 30 L48 34 L8 34 Z"/></g>`,
  wool: `<path class="a-wool-under" d="M12 40 Q20 20 30 38 T48 34 M14 30 Q28 46 36 26 T50 42 M18 44 Q30 18 44 30"/>
    <path class="a-wool" d="M12 40 Q20 20 30 38 T48 34 M14 30 Q28 46 36 26 T50 42 M18 44 Q30 18 44 30"/>`,
};
const art = (id) => `<svg class="tb-svg" viewBox="0 0 60 60" aria-hidden="true">${ART[id]}</svg>`;

const CSS = STORY_DOM_CSS + `
.tb { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); }
.tb-tray { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: var(--sim-space-2); }
.tb-card {
  align-items: center; gap: var(--sim-space-1); padding: var(--sim-space-2) var(--sim-space-1);
  font: inherit; color: inherit; cursor: pointer;
  transition: opacity 0.4s ease, transform 0.4s ease;
}
.tb-card.is-gone { opacity: 0.35; border-style: dashed; box-shadow: none; transform: scale(0.94); }
.tb-card.is-wait { animation: tb-shake 0.4s ease both; }
.tb-svg { width: 48px; height: 48px; display: block; }
.tb-name { font-size: var(--sim-text-sm); font-weight: 800; line-height: 1.15; text-align: center; }

.tb-bins { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-3); align-items: start; }
.tb-bin { gap: var(--sim-space-2); padding: var(--sim-space-2); border-color: var(--bin); box-shadow: 0 var(--sim-lift) 0 var(--bin);
  animation: tb-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both; animation-delay: calc(var(--i) * 0.15s); }
.tb-bin[data-bin="mixture"] { --bin: var(--sim-series-3); }
.tb-bin[data-bin="compound"] { --bin: var(--sim-series-4); }
.tb-bin[data-bin="element"] { --bin: var(--sim-series-1); }
.tb-bin.is-live { background: color-mix(in oklab, var(--bin) 14%, var(--sim-bg-surface)); }
.tb-head {
  margin: 0; align-self: center;
  padding: var(--sim-space-1) var(--sim-space-3);
  border-radius: var(--sim-radius-pill);
  background: var(--bin); color: var(--sim-bg-deep);
  font: 700 var(--sim-text-lg)/1.1 var(--sim-font-display);
}
.tb-slots {
  display: flex; flex-direction: column; gap: var(--sim-space-2);
  min-height: 64px; padding: var(--sim-space-2);
  border-radius: var(--sim-radius-sm);
  background: color-mix(in oklab, var(--bin) 22%, var(--sim-bg-deep));
}
.tb-slot { display: none; align-items: center; gap: var(--sim-space-2); min-width: 0;
  padding: var(--sim-space-1) var(--sim-space-2); border-radius: var(--sim-radius-sm); background: var(--sim-bg-surface); }
.tb-slot.is-in { display: flex; }
.tb-slot.is-new { animation: tb-drop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both; animation-delay: calc(var(--k) * 0.18s); }
.tb-slot.is-ping { animation: tb-ping 0.7s ease both; }
.tb-slot .tb-svg { width: 36px; height: 36px; flex: none; }
.tb-slot__text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.tb-slot__name { font-size: var(--sim-text-md); font-weight: 800; line-height: 1.1; }
.tb-why { font-size: var(--sim-text-sm); font-weight: 700; line-height: 1.2; color: var(--sim-label-muted); }
.tb-take { display: none; margin: 0; align-self: center; border-color: var(--bin); font-size: var(--sim-text-md); font-weight: 800; }
.sim-ui[data-step="7"] .tb-take { display: block; animation: tb-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both; animation-delay: calc(0.2s + var(--i) * 0.25s); }

.a-jar { fill: color-mix(in oklab, var(--sim-glass) 30%, var(--sim-bg-surface)); stroke: var(--sim-glass); stroke-width: 2.5; }
.a-lid { fill: var(--sim-series-6); }
.a-dal { fill: var(--sim-warning); }
.a-rice { fill: var(--sim-label-muted); }
.a-balloon { fill: var(--sim-series-1); }
.a-shine { fill: color-mix(in oklab, var(--sim-series-1) 45%, var(--sim-label)); opacity: 0.6; }
.a-string { fill: none; stroke: var(--sim-label-muted); stroke-width: 2; }
.a-glass { fill: color-mix(in oklab, var(--sim-glass) 18%, var(--sim-bg-surface)); stroke: var(--sim-glass); stroke-width: 2.5; stroke-linejoin: round; }
.a-water { fill: color-mix(in oklab, var(--sim-water) 60%, var(--sim-bg-surface)); }
.a-bowl--salt { fill: var(--sim-series-5); }
.a-bowl--sugar { fill: var(--sim-series-3); }
.a-salt { fill: var(--sim-glass); }
.a-sugar { fill: color-mix(in oklab, var(--sim-warning) 35%, var(--sim-glass)); }
.a-nail { fill: var(--sim-label-muted); }
.a-wool-under { fill: none; stroke: var(--sim-label-muted); stroke-width: 5; stroke-linecap: round; opacity: 0.35; }
.a-wool { fill: none; stroke: color-mix(in oklab, var(--sim-waste) 55%, var(--sim-stroke)); stroke-width: 2.5; stroke-linecap: round; }

.sim-dom-root--portrait .tb-tray { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.sim-dom-root--portrait .tb-bins { grid-template-columns: minmax(0, 1fr); }

@keyframes tb-pop { from { transform: scale(0.6); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes tb-drop { 0% { transform: translateY(-44px) scale(0.8); opacity: 0; } 60% { opacity: 1; } 100% { transform: none; opacity: 1; } }
@keyframes tb-ping { 0%, 100% { transform: none; } 30% { transform: scale(1.06); background: color-mix(in oklab, var(--bin) 40%, var(--sim-bg-surface)); } }
@keyframes tb-shake { 0%, 100% { transform: none; } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
`;

function trayHtml() {
  return CARDS.map((k) => `<button type="button" class="sim-card tb-card" data-id="${k.id}" aria-label="${esc(k.name)}">
    ${art(k.id)}<span class="tb-name">${esc(k.name)}</span></button>`).join('');
}

function binHtml(b, i) {
  const slots = CARDS.filter((k) => k.bin === b.id).map((k) => `<div class="tb-slot" data-id="${k.id}" data-at="${k.at}">
      ${art(k.id)}<span class="tb-slot__text"><span class="tb-slot__name">${esc(k.name)}</span><span class="tb-why">${esc(k.why)}</span></span>
    </div>`).join('');
  return `<section class="sim-card tb-bin" data-bin="${b.id}" style="--i:${i}" aria-label="${esc(b.name)} bin">
    <h3 class="tb-head">${esc(b.name)}</h3>
    <div class="tb-slots">${slots}</div>
    <p class="sim-tag tb-take">${esc(b.take)}</p>
  </section>`;
}

export class TakeItApartSceneThreeBins extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 470;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Three bins: mixture, compound, element. Khichdi and air go in the mixture bin (the sieve pulls out the dal; ' +
    'the air is several gases that are not joined to each other). Water, salt and sugar go in the compound bin, ' +
    'and later the burned steel wool, iron joined to oxygen. The iron nail goes in the element bin: no tool ' +
    'splits it. A mixture can be un-mixed, a compound must be broken, an element cannot be broken.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Sort again' }];

  async setup() {
    await super.setup();
    this.render({
      css: CSS,
      rootClass: 'sd-wall',
      html: `<div class="tb">
        <div class="tb-tray">${trayHtml()}</div>
        <div class="tb-bins">${BINS.map(binHtml).join('')}</div>
      </div>`,
    });
    this._onTap = (e) => {
      const btn = e.target?.closest?.('.tb-card');
      if (btn) this._find(btn.dataset.id);
    };
    this.root?.querySelector('.tb-tray')?.addEventListener('click', this._onTap);
    this.onStep(this.stepIndex ?? 0);
  }

  destroy() {
    this.root?.querySelector('.tb-tray')?.removeEventListener('click', this._onTap);
    super.destroy();
  }

  _all(sel) {
    return Array.from(this.root?.querySelectorAll?.(sel) ?? []);
  }

  onStep(step) {
    if (!this.root) return;
    this._place(step, false);
    if (step === S_RULE) burst(this.root);
    this.refit?.();
  }

  /** Cards at or before this beat sit in their bins; replay=true drops all of them again. */
  _place(step, replay) {
    const live = new Set(CARDS.filter((k) => k.at === step).map((k) => k.bin));
    let k = 0;
    for (const el of this._all('.tb-slot')) {
      const at = Number(el.dataset.at);
      const drop = replay ? at <= step : at === step;
      el.classList.remove('is-new', 'is-ping');
      el.classList.toggle('is-in', at <= step);
      if (drop) {
        void el.offsetWidth;                        // restart the drop animation
        el.style.setProperty('--k', String(k++));
        el.classList.add('is-new');
      }
    }
    for (const el of this._all('.tb-card')) {
      const card = CARDS.find((c) => c.id === el.dataset.id);
      el.classList.toggle('is-gone', !!card && card.at <= step);
    }
    for (const el of this._all('.tb-bin')) el.classList.toggle('is-live', live.has(el.dataset.bin) || (step === S_RULE));
  }

  /** Tap a sample: its bin card pings if sorted, else the tray card shakes (not yet). */
  _find(id) {
    const step = this.stepIndex ?? 0;
    const card = CARDS.find((c) => c.id === id);
    if (!card) return;
    const el = card.at <= step
      ? this.root?.querySelector(`.tb-slot[data-id="${id}"]`)
      : this.root?.querySelector(`.tb-card[data-id="${id}"]`);
    if (!el) return;
    const cls = card.at <= step ? 'is-ping' : 'is-wait';
    el.classList.remove('is-new', cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  isControlHidden() { return (this.stepIndex ?? 0) < 1; }

  onControlChange(id) {
    if (id !== 'again' || this.isControlHidden(id)) return;
    this._place(this.stepIndex ?? 0, true);
    this.requestUiUpdate?.();
  }
}
