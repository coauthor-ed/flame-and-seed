/**
 * LedgerScene (preset: final) - blk-l09-01-04-s02-line (story, Epilogue). The
 * whole notebook, nine lines, with the loop drawn across the last one in all three
 * columns. Kabir's attacks arrive as cards; tap one and the line that answers it
 * lights up, with the answer.
 *
 * Beats (one block, splitSteps() counts 1).
 *
 * DomSimulation: a ruled page and a row of attack cards (extends DomSimulation).
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS } from './StoryDom.js';
import { LEDGER_CSS, LEDGER_PAGE_CSS, notebookHtml } from './LedgerKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
];
// Four attacks and four edge cards, which is what the lesson establishes: s01 has
// "the four edge cards on top" and there are four attack questions. This was six
// cards, and two of them (the robot, the crystal) re-ran Kabir's Book VI and VII
// defeats instead of attacking the loop. The four edge cards are all answered from
// line 9, which is what s02's written line says: "Left open on purpose: the virus,
// the mule, the dormant seed, the machine."
const ATTACKS = [
  { id: 'flame', say: '"The flame eats, grows and breeds."', line: 5, answer: 'no load to work with, no tape, nothing copied, so it grows on its fuel and cannot breed' },
  { id: 'wholestuff', say: '"Your loop is made of the same stuff as the flame."', line: 3, answer: 'same atoms, same grips, same reaction, and the first difference is a load' },
  { id: 'list', say: '"The loop is just a longer list."', line: 9, answer: 'a list says what a thing does; the loop says what each part does for the others' },
  { id: 'boiled', say: '"The boiled seed has the same molecules."', line: 4, answer: 'the same molecules, every protein unfolded' },
  { id: 'virus', say: '"The virus copies itself."', line: 9, answer: 'the loop, on loan' },
  { id: 'mule', say: '"The mule cannot have babies."', line: 9, answer: 'a loop that does not continue' },
  { id: 'dryseed', say: '"A dry seed is still alive."', line: 9, answer: 'the loop, paused: dry, and restartable' },
  { id: 'machine', say: '"A machine that copies itself would be alive."', line: 9, answer: 'the loop, not yet built' },
];

const CSS = `
.lf { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-3); }
.lf-msg { align-self: center; border-color: var(--sim-accent); font-size: var(--sim-text-md); }
.lf-attacks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.sim-dom-root--portrait .lf-attacks { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.lf-attack { padding: 6px var(--sim-space-2); font: inherit; font-weight: 800; font-size: var(--sim-text-sm); color: inherit; cursor: pointer; text-align: left; }
.lf-attack--sel { border-color: var(--sim-warning); box-shadow: 0 var(--sim-lift) 0 var(--sim-warning); }
.lf-answer { align-self: center; background: var(--sim-good); color: var(--sim-bg-deep); border-color: var(--sim-good); font-weight: 800; }
.lf .lk-verdict { display: none; }

.lf-answer:empty { visibility: hidden; }
.lf-answer:empty::before { content: '-'; }
`;

export class LedgerSceneFinal extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 620;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 940;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The whole notebook, nine lines in three columns, with the loop drawn across the last: flame, no loop; live seed, ' +
    'the loop closed; boiled seed, the loop broken. Kabir\'s attacks arrive as cards, and each is answered from a ' +
    'line: the flame from Book V and the books after it, the boiled seed from Book IV, the rest from the earlier ' +
    'lines. The four edge cards on top, the virus, the mule, the dormant seed and the machine, are all answered ' +
    'from the loop line, which leaves them open.';

  constructor(container, config) {
    super(container, config);
    this._sel = null;
  }

  async setup() {
    await super.setup();
    this.render({
      css: STORY_DOM_CSS + LEDGER_CSS + LEDGER_PAGE_CSS + CSS,
      rootClass: 'sd-wall',
      html: `<div class="lf"><span class="sim-tag lf-msg">Kabir attacks: tap a card</span>
        <div class="lf-attacks">${ATTACKS.map((a) => `<button type="button" class="sim-card lf-attack" data-attack="${a.id}">${esc(a.say)}</button>`).join('')}</div>
        <span class="sim-tag lf-answer"></span><div class="lf-book"></div></div>`,
    });
    this._el = this.root?.querySelector('.lf');
    this.root?.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-attack]');
      if (b) { this._sel = b.dataset.attack; this._paint(); }
    });
    this._paint();
  }

  onStep() { this._paint(); }

  _paint() {
    const el = this._el;
    if (!el) return;
    const a = ATTACKS.find((x) => x.id === this._sel);
    const book = el.querySelector('.lf-book');
    if (book) book.innerHTML = notebookHtml(9, -1, 4, { loop: true, hot: a?.line });
    for (const b of el.querySelectorAll('[data-attack]')) b.classList.toggle('lf-attack--sel', b.dataset.attack === this._sel);
    const ans = el.querySelector('.lf-answer');
    if (ans) ans.textContent = a ? a.answer : '';
    this.refit?.();
  }
}
