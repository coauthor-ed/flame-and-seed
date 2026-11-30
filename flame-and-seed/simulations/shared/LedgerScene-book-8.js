/**
 * LedgerScene (preset: book-8) - attached to two slides:
 *   blk-l08-08-06-s02 (6 beats): the notebook as written through the course, with
 *     the Prologue's cards (and the boiled seed) to lay against each line: pass or
 *     fail per line per card.
 *   blk-l08-08-06-s03-line (1 beat): Book VIII's line, written.
 * The host passes the slide's beat count; a 1-beat slide shows the written line.
 *
 * Beats, 6-beat slide:
 *   0 Lens    - the notebook as written; cards laid against lines; pass or fail.
 *   1 Read    - read the eight lines.
 *   2 Flame   - lay the flame against each line; count the fails.
 *   3 Boiled  - the boiled seed.
 *   4 Others  - the mule, the virus, the salt crystal, the robot vacuum.
 *   5 Find    - a card that passes every line; a line only the live seed passes.
 *
 * DomSimulation: a ruled page and a row of cards (extends DomSimulation).
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, lensCardHtml, burst } from './StoryDom.js';
import { LEDGER_CSS, LINES, notebookHtml } from './LedgerKit.js';
import { ALIVE_CSS, cardHtml, TICK_SVG, CROSS_SVG } from './AliveKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
// blk-l08-08-06-s03-line is a single-beat slide: the whole line, written at once.
const BEAT_STEP_MAP_LINE = [
  [{ idx: 0, dwellMs: null }],
];
const S_LENS = 0, S_READ = 1, S_FLAME = 2, S_BOILED = 3, S_OTHERS = 4, S_FIND = 5;
const DECK = ['flame', 'seed', 'salt', 'mule', 'dahi', 'virus', 'robot', 'cloud', 'boiled'];
/** Does the card pass Book N's line (1..8)? The line's question, asked of the card. */
const PASS = {
  flame: [0, 0, 0, 0, 0, 0, 0, 0], seed: [1, 1, 1, 1, 1, 1, 1, 1], salt: [0, 0, 0, 0, 0, 0, 0, 0],
  mule: [1, 1, 1, 1, 1, 1, 1, 0], dahi: [1, 1, 1, 1, 1, 1, 1, 1], virus: [1, 1, 0, 1, 0, 0, 0, 1],
  robot: [0, 0, 0, 0, 0, 0, 0, 0], cloud: [0, 0, 0, 0, 0, 0, 0, 0], boiled: [1, 1, 0, 0, 0, 0, 0, 0],
};
// 'reads its own tape?' and not 'a tape, read?': AliveKit's LOOP.virus is 'a tape in a
// coat; the rest on loan from a cell', so the virus DOES carry a tape. The old wording
// made its cross on that line read as "has no tape", which is the opposite of what
// the kit says. The cross means it cannot read or copy that tape on its own.
const ASK = ['C H O N P S?', 'the right grips?', 'a load on the burn?', 'proteins folded?', 'energy caught in steps?', 'reads its own tape?', 'senses with its own sensors?', 'copies, with errors?'];

const CSS = `
.l8 { position: relative; display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-3); min-height: 360px; }
.l8-msg { align-self: center; border-color: var(--sim-accent); font-size: var(--sim-text-md); }
.l8-msg:empty { display: none; }
.l8-deck { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 6px; }
.sim-dom-root--portrait .l8-deck { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.l8-deck .ak-card { padding: 4px; }
.l8-deck .ak-art { max-width: 52px; }
.l8-deck .ak-name { min-height: 2.3em; }
.l8-table { display: flex; flex-direction: column; gap: 3px; }
.l8-line { display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 2fr) 34px; align-items: center; gap: var(--sim-space-2);
  padding: 3px var(--sim-space-2); border-radius: var(--sim-radius-sm); background: var(--sim-bg-surface);
  font-size: var(--sim-text-sm); font-weight: 700; }
.l8-line b { font-weight: 800; }
.l8-mark { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; color: var(--sim-bg-deep); }
.l8-mark--pass { background: var(--sim-good); }
.l8-mark--fail { background: var(--sim-bad); }
.l8-mark--none { background: var(--sim-surface-raised); }
.l8-count { align-self: center; font-weight: 800; }
.l8-count:empty { display: none; }
`;

export class LedgerSceneBook8 extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 560;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 690;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 1: BEAT_STEP_MAP_LINE, 6: BEAT_STEP_MAP };
  static ARIA_LABEL =
    'The notebook\'s eight lines, one per Book, and nine cards to lay against them: the flame, the moong seed, the salt ' +
    'crystal, the mule, the dahi, the virus, the robot vacuum, the cloud and the boiled seed. Each line passes or ' +
    'fails each card. The flame fails every line; the boiled seed passes only the first two; the live seed and the ' +
    'dahi pass all eight.';

  constructor(container, config) {
    super(container, config);
    this._card = null;
    this._lineOnly = false;
    this._won = false;
  }

  async setup() {
    await super.setup();
    this.render({
      css: STORY_DOM_CSS + LEDGER_CSS + ALIVE_CSS + CSS,
      rootClass: 'sd-wall',
      html: `<div class="l8"><span class="sim-tag l8-msg"></span><div class="l8-deck">${DECK.map((id) => cardHtml(id)).join('')}</div>
        <span class="sim-tag l8-count"></span><div class="l8-table"></div><div class="l8-lens"></div></div>`,
    });
    this._el = this.root?.querySelector('.l8');
    this.root?.addEventListener('click', (e) => {
      const card = e.target.closest?.('[data-card]');
      if (card && !this._lineOnly && (this.stepIndex ?? 0) >= S_FLAME) { this._card = card.dataset.card; this._paint(); }
    });
    this.onStep(this.stepIndex ?? 0);
  }

  onBeatChange(beatIndex, beatCount) {
    this._lineOnly = beatCount === 1;
    this._stepBeat(beatIndex);
    this.animateFor?.();
    this.requestUiUpdate?.();
  }

  onStep(step) {
    if (step === S_FLAME) this._card = 'flame';
    if (step === S_BOILED) this._card = 'boiled';
    if (step === S_OTHERS) this._card = 'mule';
    if (step <= S_READ) this._card = null;
    this._paint();
  }

  _paint() {
    const el = this._el;
    if (!el) return;
    const step = this.stepIndex ?? 0;
    const deck = el.querySelector('.l8-deck'), table = el.querySelector('.l8-table'), msg = el.querySelector('.l8-msg'), count = el.querySelector('.l8-count');
    const lens = el.querySelector('.l8-lens');
    if (lens) lens.innerHTML = step === S_LENS && !this._lineOnly ? lensCardHtml([
      { icon: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2" fill="var(--sim-series-2)"/></svg>', text: 'the notebook as written through the course' },
      { icon: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="16" rx="3" fill="var(--sim-series-1)"/></svg>', text: 'lay a card against a line' },
      { icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="var(--sim-good)"/></svg>', text: 'the readout: pass or fail', sub: 'per line, per card' },
    ]) : '';
    if (this._lineOnly) {
      if (deck) deck.style.display = 'none';
      if (count) count.textContent = '';
      if (msg) msg.textContent = 'Book VIII\'s line, written';
      if (table) table.innerHTML = notebookHtml(8, 8, 4, { from: 5 });
      this.refit?.();
      return;
    }
    if (deck) {
      deck.style.display = step >= S_FLAME ? '' : 'none';
      for (const c of deck.querySelectorAll('[data-card]')) c.classList.toggle('ak-card--sel', c.dataset.card === this._card);
    }
    const id = this._card;
    if (table) {
      table.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
        const p = id ? PASS[id][n - 1] : null;
        const mark = p == null ? '<span class="l8-mark l8-mark--none"></span>'
          : `<span class="l8-mark l8-mark--${p ? 'pass' : 'fail'}" role="img" aria-label="${p ? 'passes' : 'fails'}">${p ? TICK_SVG : CROSS_SVG}</span>`;
        return `<div class="l8-line"><b>${esc(LINES[n].book)}</b><span>${esc(ASK[n - 1])} <i>${esc(LINES[n].short[1])}</i></span>${mark}</div>`;
      }).join('');
    }
    const fails = id ? PASS[id].filter((v) => !v).length : 0;
    if (count) count.textContent = id ? `${id === 'seed' ? 'moong seed' : id}: fails ${fails} of 8` : '';
    const says = { [S_READ]: 'read the eight lines', [S_FLAME]: 'the flame against each line', [S_BOILED]: 'the boiled seed against each line',
      [S_OTHERS]: 'lay the mule, the virus, the salt, the robot', [S_FIND]: 'find a card that passes every line' };
    if (msg) msg.textContent = says[step] ?? '';
    if (step === S_FIND && id && fails === 0 && !this._won) { this._won = true; burst(this.root); }
    if (step === S_FIND && this._won && msg) msg.textContent = 'every line: the live seed, and the dahi too';
    this.refit?.();
  }
}
