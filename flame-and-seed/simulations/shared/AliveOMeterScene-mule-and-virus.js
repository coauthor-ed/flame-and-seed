/**
 * AliveOMeterScene (preset: mule-and-virus) - blk-l00-01-01-s05 (story). Kabir
 * claims the flame is alive; Ajji slides two cards to the middle: the mule, which
 * fails "reproduce", and the virus, which reproduces only inside a living thing
 * and otherwise does nothing. Two choices; nobody picks the first.
 *
 * Beats (six paragraphs, splitSteps() counts 6):
 *   0 Kabir    - "So the flame is alive": seven ticks.
 *   1 Two cards - the mule and the virus slide to the middle.
 *   2 Mule     - living, cannot have babies: fails "reproduces".
 *   3 Virus    - reproduces inside a cell; outside, a crystal.
 *   4 Choice   - the mule is not alive, or the list is not the answer.
 *   5 Nobody   - the first choice is struck out.
 *
 * DomSimulation: labelled checklist cards.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { STORY_DOM_CSS } from './StoryDom.js';
import { ALIVE_CSS, ART, signsHtml } from './AliveKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];

const CSS = `
.mv { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); }
.mv-msg { align-self: center; border-color: var(--sim-accent); font-size: var(--sim-text-md); }
.mv-cols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-3); align-items: start; }
/* On the first beat the mule and the virus hold their columns back with
   visibility: hidden, so the lone flame card sat in the first third of the frame with
   two thirds of it empty - lopsided, and not what the beat is about. It is centred
   while it is alone. On the next beat the other two slide in and the flame takes the
   left column, which is the move the caption ("Ajji slides two cards to the middle")
   describes anyway. Portrait is already fine: there the flame spans both columns. */
.mv[data-step="0"] .mv-card--flame { grid-column: 2; }
.mv-card { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2); padding: var(--sim-space-3); }
.mv-card h3 { margin: 0; font-size: var(--sim-text-lg); font-weight: 800; }
.mv-card .ak-art { max-width: 84px; }
.mv-body { width: 100%; }
.mv-card--hidden { visibility: hidden; }
.mv-card--in { animation: mv-slide 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.mv-card--dim { opacity: 0.45; }
.mv-note { font-size: var(--sim-text-sm); text-align: center; }
.mv-note:empty { display: none; }
.ak-sign--hot { outline: 3px solid var(--sim-warning); outline-offset: -3px; }
.mv-choices { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-3); }
.mv-choice { padding: var(--sim-space-3); text-align: center; font-weight: 800; font-size: var(--sim-text-lg); }
.mv-choice--struck { text-decoration: line-through; opacity: 0.45; }
.mv-choice--picked { border-color: var(--sim-good); box-shadow: 0 var(--sim-lift) 0 var(--sim-good); }
.mv-choices--hidden { display: none; }
.sim-dom-root--portrait .mv-cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.sim-dom-root--portrait .mv-card--flame { grid-column: 1 / -1; }
.sim-dom-root--portrait .mv[data-step="0"] .mv-card--mule, .sim-dom-root--portrait .mv[data-step="0"] .mv-card--virus { display: none; }
.sim-dom-root--portrait .mv:not([data-step="0"]) .mv-card--flame { display: none; }
.sim-dom-root--portrait .mv-choices { grid-template-columns: minmax(0, 1fr); }
@keyframes mv-slide { from { transform: translateY(-40px) scale(0.8); opacity: 0; } to { transform: none; opacity: 1; } }
`;

export class AliveOMeterSceneMuleAndVirus extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 560;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 610;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The flame passes all seven signs of life. A mule, a living animal, cannot have babies and fails reproduce. A ' +
    'virus reproduces by the million inside a living thing but outside one does not eat, breathe, grow or move. ' +
    'Either the mule is not alive, or the list is not the answer; nobody says the mule is not alive.';

  async setup() {
    await super.setup();
    const col = (id, title) => `<section class="sim-card mv-card mv-card--${id}">${ART[id]}<h3>${title}</h3>
      <div class="mv-body">${signsHtml(id, 7)}</div><span class="sim-tag mv-note"></span></section>`;
    this.render({
      css: STORY_DOM_CSS + ALIVE_CSS + CSS,
      rootClass: 'sd-wall',
      html: `<div class="mv" data-step="0">
        <span class="sim-tag mv-msg"></span>
        <div class="mv-cols">${col('flame', 'the flame')}${col('mule', 'the mule')}${col('virus', 'the virus')}</div>
        <div class="mv-choices">
          <div class="sim-card mv-choice mv-choice--a">the mule is not alive</div>
          <div class="sim-card mv-choice mv-choice--b">the list is not the answer</div>
        </div>
      </div>`,
    });
    this._el = this.root?.querySelector('.mv');
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    const el = this._el;
    if (!el) return;
    const q = (s) => el.querySelector(s);
    el.dataset.step = String(step);
    const mule = q('.mv-card--mule'), virus = q('.mv-card--virus'), flame = q('.mv-card--flame');
    if (!mule || !virus || !flame) return;
    mule.className = `sim-card mv-card mv-card--mule${step < 1 ? ' mv-card--hidden' : step === 1 ? ' mv-card--in' : ''}`;
    virus.className = `sim-card mv-card mv-card--virus${step < 1 ? ' mv-card--hidden' : step === 1 ? ' mv-card--in' : ''}`;
    flame.classList.toggle('mv-card--dim', step >= 2 && step <= 3);
    mule.classList.toggle('mv-card--dim', step === 3);
    virus.classList.toggle('mv-card--dim', step === 2);
    for (const li of el.querySelectorAll('.ak-sign')) li.classList.remove('ak-sign--hot');
    if (step === 2) mule.querySelectorAll('.ak-sign')[5]?.classList.add('ak-sign--hot');
    if (step === 3) for (const i of [0, 1, 2, 3, 5]) virus.querySelectorAll('.ak-sign')[i]?.classList.add('ak-sign--hot');
    const note = (card, t) => { const n = card.querySelector('.mv-note'); if (n) n.textContent = t; };
    note(flame, step === 0 ? '7 of 7' : '');
    note(mule, step === 2 ? 'alive, and cannot have babies' : '');
    note(virus, step === 3 ? 'copies only inside a living thing; outside, a crystal' : '');
    const ch = q('.mv-choices');
    if (ch) ch.classList.toggle('mv-choices--hidden', step < 4);
    q('.mv-choice--a')?.classList.toggle('mv-choice--struck', step >= 5);
    q('.mv-choice--b')?.classList.toggle('mv-choice--picked', step >= 5);
    const msg = q('.mv-msg');
    if (msg) msg.textContent = ['Kabir: "So the flame is alive."', 'Ajji slides two cards to the middle', 'the mule fails "reproduces"',
      'the virus: inside a cell it copies; outside, nothing', 'two choices', 'nobody says the mule is not alive'][step] ?? '';
    this.refit?.();
  }
}
