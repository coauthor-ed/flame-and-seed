/**
 * AliveOMeterScene (preset: final) - blk-l09-01-03-s02 (detective, Epilogue). The
 * Prologue's eight cards redrawn with what is inside each, sorted against the loop
 * instead of a checklist. Tap a card to read its six arrows, filled or empty; the
 * sim gives a verdict where the loop is clear and "open" where it is not. Then the
 * four edge cards: a virus, a mule, a dry seed, an unbuilt machine.
 *
 * Beats (four blocks, splitSteps() counts 4):
 *   0 Lens   - the cards redrawn; each card's arrows; a verdict or none.
 *   1 Eight  - sort the eight against the loop; read each one's arrows.
 *   2 Edge   - four edge cards join.
 *   3 Read   - their arrows; what the sim says: open.
 *
 * DomSimulation: labelled cards and a detail panel.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, lensCardHtml } from './StoryDom.js';
import { ALIVE_CSS, CARDS, EIGHT, LOOP, ART, cardHtml, arrowsHtml, verdictHtml } from './AliveKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const EDGE = ['virus', 'mule', 'dryseed', 'machine'];

const CSS = `
.fa { position: relative; display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: var(--sim-space-3); padding: var(--sim-space-3); min-height: 380px; }
.sim-dom-root--portrait .fa { grid-template-columns: minmax(0, 1fr); }
.fa-left { display: flex; flex-direction: column; gap: var(--sim-space-2); min-width: 0; }
.fa-left h3 { margin: 0; font-size: var(--sim-text-md); font-weight: 800; }
.fa-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--sim-space-2); }
.fa-edge { display: none; }
.fa[data-step="2"] .fa-edge, .fa[data-step="3"] .fa-edge { display: flex; flex-direction: column; gap: var(--sim-space-2); animation: ak-in 0.4s ease both; }
.fa-edge .ak-card { border-style: dashed; }
.fa-panel { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2); padding: var(--sim-space-3); }
.fa-panel .ak-art { max-width: 90px; }
.fa-panel h3 { margin: 0; font-size: var(--sim-text-lg); font-weight: 800; text-align: center; }
.fa-note { font-size: var(--sim-text-sm); text-align: center; }
.sim-dom-root--portrait .fa-panel .ak-art { display: none; }
.sim-dom-root--portrait .fa-grid .ak-art { max-width: 56px; }
.ak-card .ak-slot .sim-tag { font-size: var(--sim-text-sm); padding: 0 var(--sim-space-2); }
`;

export class AliveOMeterSceneFinal extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 610;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The eight Prologue cards sorted against the loop of six arrows: a wall, energy caught in steps, a tape, machines ' +
    'built from the tape, copying, and a kind that changes. The live seed and the dahi have every arrow and are alive; ' +
    'the flame, the salt crystal, the robot vacuum and the cloud have none. The virus, the mule, a dry seed and an ' +
    'unbuilt copying machine are left open.';

  constructor(container, config) {
    super(container, config);
    this._sel = 'flame';
  }

  async setup() {
    await super.setup();
    this.render({
      css: STORY_DOM_CSS + ALIVE_CSS + CSS,
      rootClass: 'sd-wall',
      html: `<div class="fa" data-step="0">
        <div class="fa-left">
          <h3>the six that settle, against the loop</h3>
          <div class="fa-grid">${EIGHT.filter((id) => !EDGE.includes(id)).map((id) => cardHtml(id)).join('')}</div>
          <div class="fa-edge"><h3>four edge cards</h3><div class="fa-grid">${EDGE.map((id) => cardHtml(id)).join('')}</div></div>
        </div>
        <section class="sim-card fa-panel"></section>
        <div class="fa-lens"></div>
      </div>`,
    });
    this._el = this.root?.querySelector('.fa');
    this.root?.addEventListener('click', (e) => {
      const card = e.target.closest?.('[data-card]');
      if (card && LOOP[card.dataset.card]) { this._sel = card.dataset.card; this._paint(); }
    });
    for (const card of this.root?.querySelectorAll('[data-card]') ?? []) {
      const slot = card.querySelector('.ak-slot');
      if (slot) slot.innerHTML = verdictHtml(card.dataset.card, { badge: true });
    }
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    if (!this._el) return;
    this._el.dataset.step = String(step);
    if (step <= 1) this._sel = 'flame';
    if (step === 2) this._sel = 'dryseed';
    if (step === 3) this._sel = 'machine';
    const lens = this._el.querySelector('.fa-lens');
    if (lens) lens.innerHTML = step === 0 ? lensCardHtml([
      { icon: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="3" fill="var(--sim-series-1)"/></svg>', text: 'the cards, redrawn with what is inside' },
      { icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="var(--sim-good)"/></svg>', text: 'each card\'s arrows of the loop', sub: 'filled or empty' },
      { icon: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="8" rx="4" fill="var(--sim-warning)"/></svg>', text: 'a verdict where the loop is clear', sub: 'and none where it is not' },
    ]) : '';
    this._paint();
  }

  _paint() {
    const el = this._el;
    if (!el) return;
    for (const c of el.querySelectorAll('[data-card]')) c.classList.toggle('ak-card--sel', c.dataset.card === this._sel);
    const panel = el.querySelector('.fa-panel');
    if (panel) {
      const L = LOOP[this._sel];
      panel.innerHTML = `${ART[this._sel]}<h3>${esc(CARDS[this._sel].short ?? CARDS[this._sel].name.replace(/^an? /, ''))}</h3>
        ${arrowsHtml(this._sel)}${verdictHtml(this._sel)}<span class="fa-note">${esc(L.note)}</span>`;
    }
    this.refit?.();
  }
}
