/**
 * AliveOMeterScene (preset: final, labelled) - blk-l09-01-03-s03 (explain,
 * Epilogue). The cards against the loop, with the words: seven settle cleanly,
 * four stay open (the virus borrows its loop, the mule's does not continue, the dry
 * seed's is paused, the machine is unbuilt), the seven signs are what a running
 * loop does, and the summary.
 *
 * Beats (eight blocks, splitSteps() counts 8):
 *   0 Settled  - flame, salt, dahi, cloud, robot, live seed, boiled seed.
 *   1 Open     - four cards the loop does not settle.
 *   2 Virus    - a tape in a coat; wall, fire and machines on loan.
 *   3 Mule     - every arrow but one; closed at the generation.
 *   4 Dry seed - every arrow paused; restartable, which the boiled seed is not.
 *   5 Machine  - if built, every arrow, and no carbon.
 *   6 Signs    - the seven signs are what a running loop does: downstream.
 *   7 Summary  - the loop settles seven kinds of card and leaves four open.
 *
 * DomSimulation: labelled cards and a detail panel.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS } from './StoryDom.js';
import { ALIVE_CSS, CARDS, LOOP, ART, SIGNS, cardHtml, arrowsHtml, verdictHtml } from './AliveKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
  [{ idx: 7, dwellMs: null }],
];
const SETTLED = ['flame', 'salt', 'dahi', 'cloud', 'robot', 'seed', 'boiled'];
const OPEN = ['virus', 'mule', 'dryseed', 'machine'];
const FOCUS = { 2: 'virus', 3: 'mule', 4: 'dryseed', 5: 'machine' };
const SAY = [
  'seven cards sort cleanly now',
  'four cards the loop does not settle',
  'the virus: three of its arrows on loan',
  'the mule: alive as an animal, closed at the generation',
  'the dry seed: the loop, stopped and restartable',
  'the unbuilt machine: every arrow, no carbon at all',
  'the seven signs: what a running loop does',
  'the loop settles seven; it leaves four open',
];

const CSS = `
.fl { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: var(--sim-space-3); padding: var(--sim-space-3); }
.sim-dom-root--portrait .fl { grid-template-columns: minmax(0, 1fr); }
.fl-msg { grid-column: 1 / -1; justify-self: center; border-color: var(--sim-accent); font-size: var(--sim-text-md); }
.fl-left { display: flex; flex-direction: column; gap: var(--sim-space-2); min-width: 0; }
.fl-left h3 { margin: 0; font-size: var(--sim-text-md); font-weight: 800; }
.fl-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--sim-space-2); }
.fl-open { display: none; }
.fl[data-step]:not([data-step="0"]) .fl-open { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.fl-open .ak-card { border-style: dashed; }
.fl-panel { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2); padding: var(--sim-space-3); }
.fl-panel .ak-art { max-width: 90px; }
.fl-panel h3 { margin: 0; font-size: var(--sim-text-lg); font-weight: 800; text-align: center; }
.fl-note { font-size: var(--sim-text-sm); text-align: center; }
.fl-loop { position: relative; width: 120px; height: 120px; display: grid; place-items: center; font-weight: 800; }
.fl-loop::before { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 8px solid var(--sim-good);
  border-right-color: transparent; animation: fl-spin 3s linear infinite; }
.fl-signs { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
.fl-signs .sim-tag { animation: ak-in 0.3s ease both; animation-delay: calc(var(--i) * 0.12s); }
.sim-dom-root--portrait .fl-panel .ak-art { display: none; }
.sim-dom-root--portrait .fl-grid .ak-art { max-width: 56px; }
@keyframes fl-spin { to { transform: rotate(360deg); } }
`;

export class AliveOMeterSceneFinalLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 610;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Against the loop, the flame, the salt crystal, the dahi, the cloud, the robot vacuum, the live seed and the boiled ' +
    'seed sort cleanly. Four stay open: the virus, whose wall, energy and machines are borrowed; the mule, whose line ' +
    'does not continue; the dry seed, whose loop is paused; and an unbuilt machine that would have every arrow and no ' +
    'carbon. The seven signs are what a running loop does.';

  async setup() {
    await super.setup();
    this.render({
      css: STORY_DOM_CSS + ALIVE_CSS + CSS,
      rootClass: 'sd-wall',
      html: `<div class="fl" data-step="0">
        <span class="sim-tag fl-msg"></span>
        <div class="fl-left">
          <h3>settled</h3><div class="fl-grid">${SETTLED.map((id) => cardHtml(id)).join('')}</div>
          <div class="fl-open"><h3>open</h3><div class="fl-grid">${OPEN.map((id) => cardHtml(id)).join('')}</div></div>
        </div>
        <section class="sim-card fl-panel"></section>
      </div>`,
    });
    this._el = this.root?.querySelector('.fl');
    for (const card of this.root?.querySelectorAll('[data-card]') ?? []) {
      const slot = card.querySelector('.ak-slot');
      if (slot) slot.innerHTML = verdictHtml(card.dataset.card, { badge: true });
    }
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    const el = this._el;
    if (!el) return;
    el.dataset.step = String(step);
    const msg = el.querySelector('.fl-msg');
    if (msg) msg.textContent = SAY[step] ?? '';
    const focus = FOCUS[step] ?? (step === 0 ? 'seed' : null);
    for (const c of el.querySelectorAll('[data-card]')) c.classList.toggle('ak-card--sel', c.dataset.card === focus);
    const panel = el.querySelector('.fl-panel');
    if (panel) {
      if (step === 6) {
        panel.innerHTML = `<div class="fl-loop">the loop</div><div class="fl-signs">${SIGNS.map((s, i) => `<span class="sim-tag" style="--i:${i}">${s}</span>`).join('')}</div>
          <span class="fl-note">true, and downstream: symptoms, not the cause</span>`;
      } else if (step === 7) {
        panel.innerHTML = `<h3>the loop</h3><span class="fl-note">settles: the flame, the salt crystal, the dahi, the cloud, the robot vacuum, the live seed, the boiled seed</span>
          <span class="fl-note">leaves open: a virus, a mule, a dry seed, a machine</span><span class="sim-tag ak-verdict ak-verdict--open">open, on purpose</span>`;
      } else {
        const id = focus ?? 'seed';
        panel.innerHTML = `${ART[id]}<h3>${esc(CARDS[id].short ?? CARDS[id].name.replace(/^an? /, ''))}</h3>
          ${arrowsHtml(id)}${verdictHtml(id)}<span class="fl-note">${esc(LOOP[id].note)}</span>`;
      }
    }
    this.refit?.();
  }
}
