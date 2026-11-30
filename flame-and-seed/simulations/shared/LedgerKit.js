/**
 * LedgerKit - Ajji's notebook, for the LedgerScene DOM scenes: three columns
 * (Flame, Live seed, Boiled seed), one line per Book, each written in full on its
 * own slide (the "Ledger line, written" blocks) and kept afterwards in a short
 * form. Colours are var(--sim-*) only. Not a scene: no class export.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS } from './StoryDom.js';

export const COLS = ['Flame', 'Live seed', 'Boiled seed'];

/** The notebook's lines, 0 (the Prologue) to 9 (the Epilogue). full: as written on the line slide. */
export const LINES = [
  { book: 'Prologue', short: ['eats, grows, moves...', 'all, eventually', 'none of these'], verdict: 'Kabir: the flame wins',
    full: ['eats, breathes, grows, moves, reproduces', 'all of these, eventually', 'none of these'],
    fullVerdict: 'Kabir: "Then the flame is alive and the boiled seed is dead. You lose."' },
  { book: 'Book I', short: ['C, H, O', 'C H O N P S, metals', 'same as live'], verdict: 'no difference between the seeds',
    full: ['C, H, O', 'C, H, O, N, P, S, a pinch of metals', 'the same as the live seed'], fullVerdict: 'no difference between the live seed and the boiled seed' },
  { book: 'Book II', short: ['shared pairs', 'pairs, H-bonds, ions', 'same as live'], verdict: 'no difference between the seeds',
    full: ['shared pairs, dispersion', 'shared pairs, polar bonds, hydrogen bonds, some ions', 'the same as the live seed'], fullVerdict: 'no difference between the live seed and the boiled seed' },
  { book: 'Book III', short: ['short circuit', 'has a load', 'no reaction'], verdict: 'mystery at its worst',
    full: ['fuel + oxygen gives CO2 + water; short circuit', 'fuel + oxygen gives CO2 + water; has a load, unseen', 'same fuel, same oxygen, and nothing you can measure comes out'],
    fullVerdict: 'the mystery is at its worst: same equation, same energy' },
  { book: 'Book IV', short: ['fats only', 'folded proteins, DNA', 'proteins unfolded'], verdict: 'a shape only',
    full: ['fats only, burning', 'fats, sugars, proteins folded, RNA, DNA', 'the same, with every protein unfolded'],
    fullVerdict: 'same molecules; a difference in shape only' },
  { book: 'Book V', short: ['one drop, all heat', 'steps; a third caught', 'nothing caught'], verdict: 'breaks "catches energy"',
    full: ['one drop, all heat, no wall, no load', 'a wall; thirty steps; a third caught as coins, spent on staying different', 'wall present; enzymes unfolded; nothing caught'],
    fullVerdict: 'the engine breaks "catches energy"' },
  { book: 'Book VI', short: ['no tape', 'a tape, read', 'tape unread'], verdict: 'breaks "reads it"',
    full: ['no tape', 'a tape, read by machines made of tape, building the machines', 'the same tape, unread; readers tangled'],
    fullVerdict: 'the book carries, and cannot read' },
  { book: 'Book VII', short: ['no sensing', 'senses, responds', 'receptors unfolded'], verdict: 'breaks "senses"',
    full: ['no sensing', 'senses with receptors it made; holds lines; copies the arrangement', 'receptors present and unfolded; nothing sensed'],
    fullVerdict: 'the flame breaks "senses"' },
  { book: 'Book VIII', short: ['copies nothing', 'copies, with errors', 'cannot copy'], verdict: 'no single line enough',
    full: ['copies nothing; has no kind', 'copies its tape with small errors; its kind changes by selection', 'carries the tape; cannot copy it'],
    fullVerdict: 'no single line is enough. Kabir is right' },
  { book: 'Epilogue', short: ['no loop', 'the loop, closed', 'the loop, broken'], verdict: 'the loop',
    full: ['no loop', 'the loop, closed', 'the loop, broken'],
    fullVerdict: 'It is the loop. Left open on purpose: the virus, the mule, the dormant seed, the machine' },
];

/**
 * The notebook page. upto: last line shown; cur: the line being written (full
 * text), with `reveal` columns shown (0..3, 4 = verdict too). o: { hot: line index
 * to highlight, loop: draw the loop across the Epilogue line }.
 */
export function notebookHtml(upto, cur = -1, reveal = 4, o = {}) {
  const head = `<div class="lk-row lk-row--head"><span class="lk-book"></span>${COLS.map((c, i) => `<span class="lk-cell lk-col${i}">${c}</span>`).join('')}</div>`;
  const rows = [];
  for (let i = o.from ?? 0; i <= upto; i++) {
    const L = LINES[i];
    const now = i === cur;
    const cells = (now ? L.full : L.short).map((t, k) => `<span class="lk-cell lk-col${k}${now && k >= reveal ? ' lk-cell--blank' : ''}${now && k === reveal - 1 ? ' lk-cell--pen' : ''}">${esc(t)}</span>`).join('');
    const verdict = now ? (reveal >= 4 ? `<span class="lk-verdict lk-verdict--now">${esc(L.fullVerdict)}</span>` : '')
      : `<span class="lk-verdict">${esc(L.verdict)}</span>`;
    rows.push(`<div class="lk-row${now ? ' lk-row--now' : ''}${o.hot === i ? ' lk-row--hot' : ''}${i === 9 && o.loop ? ' lk-row--loop' : ''}" data-line="${i}">
      <span class="lk-book">${esc(L.book)}</span>${cells}${verdict}</div>`);
  }
  return `<div class="lk-page">${head}${rows.join('')}</div>`;
}

export const LEDGER_CSS = `
.lk-page {
  display: flex; flex-direction: column;
  padding: var(--sim-space-3);
  border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-bg-surface) 60%, var(--sim-bg-deep));
}
.lk-row {
  display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
  column-gap: var(--sim-space-2); align-items: baseline;
  padding: 4px 0; border-bottom: 2px solid color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface));
  font-size: var(--sim-text-sm); font-weight: 700;
}
.lk-row--head { font-family: var(--sim-font-display); font-size: var(--sim-text-md); font-weight: 700; border-bottom-width: 3px; }
.lk-row--head .lk-col0 { color: var(--sim-flame); }
.lk-row--head .lk-col1 { color: var(--sim-good); }
.lk-row--head .lk-col2 { color: var(--sim-label-muted); }
.lk-book { font-weight: 800; color: var(--sim-label-muted); }
/* overflow-wrap: a portrait column is ~91px and the row being written is set at
   --sim-text-md, so a long word ("arrangement", "dispersion") runs out of its
   box. hyphens: auto breaks those where the dictionary knows a point; the
   wrap is the fallback for a word it does not. */
.lk-cell { min-width: 0; line-height: 1.25; overflow-wrap: break-word; hyphens: auto; }
.lk-verdict { grid-column: 2 / -1; font-size: var(--sim-text-sm); color: var(--sim-label-muted); font-style: italic; }
.lk-row--now { background: color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface)); border-radius: var(--sim-radius-sm);
  padding: var(--sim-space-2) 4px; font-size: var(--sim-text-md); }
.lk-row--now .lk-cell { animation: lk-ink 0.6s ease both; }
.lk-cell--blank { visibility: hidden; }
.lk-cell--pen { position: relative; }
.lk-cell--pen::after { content: ''; display: inline-block; width: 18px; height: 18px; margin-left: 4px; vertical-align: -3px;
  border-radius: 3px 50% 50% 50%; background: var(--sim-series-5); animation: lk-pen 0.8s ease-in-out infinite alternate; }
.lk-verdict--now { color: var(--sim-label); font-weight: 800; font-style: normal; animation: lk-ink 0.6s ease both; }
.lk-row--hot { outline: 3px solid var(--sim-warning); outline-offset: 1px; border-radius: var(--sim-radius-sm); }
.lk-row--loop { position: relative; }
.lk-row--loop::before { content: ''; position: absolute; inset: -3px 0 -3px 19%; border: 4px solid var(--sim-good); border-radius: 999px; pointer-events: none; }
@keyframes lk-ink { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes lk-pen { from { transform: translate(0, 0) rotate(-10deg); } to { transform: translate(6px, -2px) rotate(8deg); } }
`;


/** Page-frame CSS: the portrait row layout (3 columns, the book name on its
 *  own line). LedgerBookScene folds this in; the two standalone notebook scenes
 *  (LedgerScene-final, LedgerScene-note) build their own frame and must add it
 *  themselves or their portrait rows keep the 4-column grid and clip. */
export const LEDGER_PAGE_CSS = `
.lb { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); }
.lb-msg { align-self: center; border-color: var(--sim-accent); font-size: var(--sim-text-md); }
.lb-msg:empty { display: none; }
.sim-dom-root--portrait .lk-row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); }
.sim-dom-root--portrait .lk-book { grid-column: 1 / -1; }
`;

/**
 * A Book's closing slide: the notebook with every earlier line in short form and
 * this Book's line being written, one column per beat. A subclass sets
 * static LINE, BEAT_STEP_MAP, REVEALS (columns shown per step, 4 = with verdict)
 * and SAYS (a chip per step).
 */
export class LedgerBookScene extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 520;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static LINE = 1;
  static REVEALS = [1, 2, 4];
  static SAYS = [];

  async setup() {
    await super.setup();
    this.render({ css: STORY_DOM_CSS + LEDGER_CSS + LEDGER_PAGE_CSS, rootClass: 'sd-wall', html: '<div class="lb"><span class="sim-tag lb-msg"></span><div class="lb-book"></div></div>' });
    this._el = this.root?.querySelector('.lb');
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    const el = this._el;
    if (!el) return;
    const K = this.constructor;
    const book = el.querySelector('.lb-book');
    if (book) book.innerHTML = notebookHtml(K.LINE, K.LINE, K.REVEALS[step] ?? 4);
    const msg = el.querySelector('.lb-msg');
    if (msg) msg.textContent = K.SAYS[step] ?? '';
    this.refit?.();
  }
}
