/**
 * AliveOMeterScene (preset: seven-signs) - blk-l00-01-01-s04 (explain). The
 * textbook's seven signs as a checklist, with the flame and the dry moong seed
 * put through it side by side: the flame passes every line, the seed none, and
 * yet the seed is the living one.
 *
 * Beats (five blocks, splitSteps() counts 5):
 *   0 The list  - eat, breathe, grow, move, respond, reproduce, die.
 *   1 Flame     - the flame through the list: every line ticked.
 *   2 Seed      - the dry seed through the list: not one; next week it is a plant.
 *   3 Rule      - a checklist of behaviours cannot tell a flame from a seed.
 *   4 Not wrong - things most living things do; not what living things are.
 *
 * DomSimulation: two labelled checklist cards.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { STORY_DOM_CSS } from './StoryDom.js';
import { ALIVE_CSS, SIGNS, ART, signsHtml } from './AliveKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const FLAME_WHY = ['takes in oil', 'uses air', 'gets bigger', 'dances', 'flinches from wind', 'lights other flames', 'goes out'];

const CSS = `
.ss { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); }
.ss-msg { align-self: center; border-color: var(--sim-accent); font-size: var(--sim-text-md); }
.ss-msg:empty { display: none; }
.ss-cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-3); align-items: start; }
.sim-dom-root--portrait .ss-cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.sim-dom-root--portrait .ss-card--list { display: none; }
.sim-dom-root--portrait .ss-why { display: none; }
.ss-card { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2); padding: var(--sim-space-3); }
.ss-card h3 { margin: 0; font-size: var(--sim-text-lg); font-weight: 800; }
.ss-card .ak-art { max-width: 90px; }
.ss-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; width: 100%; }
.ss-list li { padding: 4px var(--sim-space-2); border-radius: var(--sim-radius-sm); background: var(--sim-surface-raised);
  font-weight: 800; font-size: var(--sim-text-md); animation: ak-in 0.3s ease both; animation-delay: calc(var(--i) * 0.1s); }
.ss-why { display: block; font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }
.ss-card--off { opacity: 0.35; }
.ss-card--flame .ak-sign--shown { position: relative; }
.ss-body { width: 100%; }
.ss-verdict { font-weight: 800; }
.ss-verdict:empty { display: none; }
.ss-plant { font-size: var(--sim-text-sm); }
.ss-plant:empty { display: none; }
`;

export class AliveOMeterSceneSevenSigns extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 610;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 600;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The seven signs of life: eat, breathe, grow, move, respond, reproduce, die. A candle flame passes every one: it ' +
    'takes in oil, uses air, grows, moves, flinches from wind, lights other flames and goes out. A dry moong seed ' +
    'passes none, yet it is alive. A checklist of behaviours cannot tell a flame from a seed.';

  async setup() {
    await super.setup();
    this.render({
      css: STORY_DOM_CSS + ALIVE_CSS + CSS,
      rootClass: 'sd-wall',
      html: `<div class="ss" data-step="0">
        <span class="sim-tag ss-msg"></span>
        <div class="ss-cols">
          <section class="sim-card ss-card ss-card--list"><h3>Living things:</h3>
            <ul class="ss-list">${SIGNS.map((s, i) => `<li style="--i:${i}">${s}</li>`).join('')}</ul></section>
          <section class="sim-card ss-card ss-card--flame">${ART.flame}<h3>the flame</h3><div class="ss-body"></div>
            <span class="sim-tag ss-verdict"></span></section>
          <section class="sim-card ss-card ss-card--seed">${ART.seed}<h3>the dry seed</h3><div class="ss-body"></div>
            <span class="sim-tag ss-verdict"></span><span class="sim-tag ss-plant"></span></section>
        </div>
      </div>`,
    });
    this._el = this.root?.querySelector('.ss');
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    const el = this._el;
    if (!el) return;
    el.dataset.step = String(step);
    const flame = el.querySelector('.ss-card--flame'), seed = el.querySelector('.ss-card--seed');
    if (!flame || !seed) return;
    flame.classList.toggle('ss-card--off', step < 1);
    seed.classList.toggle('ss-card--off', step < 2);
    const fb = flame.querySelector('.ss-body'), sb = seed.querySelector('.ss-body');
    // Rebuild a card's rows only when what it shows changes, so beats 2-4 do not
    // replay the flame's row-by-row entrance.
    const fill = (box, html) => { if (box && box.dataset.html !== html) { box.dataset.html = html; box.innerHTML = html; } };
    fill(fb, step >= 1 ? signsHtml('flame', 7).replace(/<span>(\w+)<\/span>/g, (m, w) => `<span>${w}<span class="ss-why">${FLAME_WHY[['eats', 'breathes', 'grows', 'moves', 'responds', 'reproduces', 'dies'].indexOf(w)] ?? ''}</span></span>`) : '');
    fill(sb, step >= 2 ? signsHtml('seed', 7) : '');
    const fv = flame.querySelector('.ss-verdict'), sv = seed.querySelector('.ss-verdict'), sp = seed.querySelector('.ss-plant');
    if (fv) fv.textContent = step >= 1 ? '7 of 7' : '';
    if (sv) sv.textContent = step >= 2 ? '0 of 7' : '';
    if (sp) sp.textContent = step >= 2 ? 'next week: a plant' : '';
    const msg = el.querySelector('.ss-msg');
    if (msg) msg.textContent = ['your textbook\'s list', 'the flame passes every line', 'the seed passes none, yet it is alive',
      'a checklist cannot tell a flame from a seed', 'what most living things do, not what they are'][step] ?? '';
    this.refit?.();
  }
}
