/**
 * LedgerScene (preset: note) - attached to 35 story slides across Books II-VIII
 * (Ajji writes in the notebook), with two to seven beats each. A scene cannot know
 * which slide mounted it, so this one claims no text: it is the notebook's page
 * with its three columns, and Ajji's pen writing a fresh line, moving to the next
 * column on each beat. The words are on the slide.
 *
 * Beat-agnostic by design: the scene carries no BEAT_STEP_MAP (onBeatChange moves
 * the pen one column per beat, so any count works), and BEAT_MAPS below says so
 * for the counts its 35 attaching slides actually use - one step per beat, every
 * step the same. DomSimulation (extends DomSimulation): a ruled page, CSS-drawn ink.
 */
// sim-lint-ignore abs-position: the pen sits on the line it is writing
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { STORY_DOM_CSS } from './StoryDom.js';
import { LEDGER_CSS, LEDGER_PAGE_CSS, COLS } from './LedgerKit.js';

const SCRIBBLE = 'M4 22 q8 -16 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0';

/** One step per beat, all steps alike: the pen moves a column per beat, so the
 *  step list has the same shape whatever the slide's beat count is. */
const steps = (n) => Array.from({ length: n }, () => [{ idx: 0, dwellMs: null }]);

const CSS = `
.ln { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); }
.ln-msg { align-self: center; border-color: var(--sim-accent); font-size: var(--sim-text-md); }
.ln-line { height: 34px; }
.ln-ink { width: 100%; height: 30px; display: block; }
.ln-ink path { fill: none; stroke: var(--sim-label-muted); stroke-width: 3; stroke-linecap: round; opacity: 0.5; }
.ln-now .ln-ink path { stroke: var(--sim-accent); opacity: 1; stroke-dasharray: 200; animation: ln-write 2.4s ease-in-out infinite; }
.ln-cell { position: relative; }
.ln-now .ln-cell--pen::after { content: ''; position: absolute; right: 0; top: -6px; width: 22px; height: 22px;
  border-radius: 3px 50% 50% 50%; background: var(--sim-series-5); animation: lk-pen 0.8s ease-in-out infinite alternate; }
@keyframes ln-write { 0% { stroke-dashoffset: 200; } 60%, 100% { stroke-dashoffset: 0; } }
`;

export class LedgerSceneNote extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 270;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 290;
  static FIT = true;
  static BEAT_MAPS = {
    1: steps(1), 2: steps(2), 3: steps(3), 4: steps(4),
    5: steps(5), 6: steps(6), 7: steps(7), 8: steps(8),
  };
  static ARIA_LABEL =
    'Ajji\'s notebook, open at the page with its three columns: Flame, Live seed, Boiled seed. Her pen writes a new ' +
    'line, one column at a time; what she writes is on the slide.';

  constructor(container, config) {
    super(container, config);
    this._col = 0;
  }

  async setup() {
    await super.setup();
    const ink = '<svg class="ln-ink" viewBox="0 0 120 30" preserveAspectRatio="none" aria-hidden="true"><path d="' + SCRIBBLE + '"/></svg>';
    const row = (now) => `<div class="lk-row ln-line${now ? ' ln-now' : ''}"><span class="lk-book"></span>${COLS.map((c, i) => `<span class="lk-cell ln-cell lk-col${i}" data-col="${i}">${ink}</span>`).join('')}</div>`;
    this.render({
      css: STORY_DOM_CSS + LEDGER_CSS + LEDGER_PAGE_CSS + CSS,
      rootClass: 'sd-wall',
      html: `<div class="ln"><span class="sim-tag ln-msg">Ajji writes in the notebook</span>
        <div class="lk-page"><div class="lk-row lk-row--head"><span class="lk-book"></span>${COLS.map((c, i) => `<span class="lk-cell lk-col${i}">${c}</span>`).join('')}</div>
        ${row(false)}${row(false)}${row(true)}</div></div>`,
    });
    this._paint();
  }

  onBeatChange(beatIndex) {
    this._col = Math.max(0, beatIndex | 0) % 3;
    this._paint();
    this.requestUiUpdate?.();
  }

  _paint() {
    if (this.root) this.root.dataset.col = String(this._col);
    const now = this.root?.querySelector('.ln-now');
    if (!now) return;
    for (const cell of now.querySelectorAll('[data-col]')) {
      const k = Number(cell.dataset.col);
      cell.classList.toggle('ln-cell--pen', k === this._col);
      cell.style.visibility = k <= this._col ? 'visible' : 'hidden';
    }
    this.refit?.();
  }
}
