/**
 * PartnershipLedgerScene - blk-l08-07-01-s02 (observe). Ajji's ledger: one
 * account per partnership. The learner fills in what each side hands over and
 * what each side receives, then runs the two sides together and apart and
 * reads what each one grew.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens     - the Lens card: every partner card's close-up is drawn 10x and
 *                what is inside it 1000x, the growth bars are an index rather
 *                than a measurement, and eight weeks pass in seconds.
 *   1 Moong    - moong and rhizobia. Fill both columns, run apart and together.
 *   2 Tree     - tree and fungus, from VII.4 L03. Fill and run.
 *   3 Lichen   - a fungus and a green cell on bare rock. Fill and run.
 *   4 Stomachs - a cow and its stomach microbes; when that run lands, "then a
 *                human and gut microbes" takes the same board.
 *
 * DomSimulation: the account is a two-column book and the two runs are two
 * result cards, so every move is a CSS transition and there is no frame loop.
 * The plants are SVG characters, one per side, with the Lens's magnified detail
 * on the partner card. Labels are chips only.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, lensCardHtml, burst } from '../shared/StoryDom.js';
import {
  PARTNERSHIPS, byKey, sideCard, flowHtml, columnHtml, runsHtml,
  PART_ART_CSS, tickMark,
} from './PartnershipKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];

/** Five partnerships, five beats: the last beat runs the cow, then you. */
const STEP_KEY = { 1: 'moong', 2: 'tree', 3: 'lichen' };

const LENS_ROWS = [
  {
    icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="var(--sim-protein)"/>'
      + '<circle cx="8.5" cy="10" r="2" fill="var(--sim-bg-surface)"/><circle cx="15" cy="11" r="2.2" fill="var(--sim-bg-surface)"/>'
      + '<circle cx="11" cy="15" r="1.8" fill="var(--sim-bg-surface)"/></svg>',
    text: 'the close-up: 10x',
    sub: 'and what is inside it: 1000x',
  },
  {
    icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="var(--sim-glucose)"/>'
      + '<path d="M7 9h10M7 13h6M7 17h8" stroke="var(--sim-bg-deep)" stroke-width="2.4" stroke-linecap="round"/></svg>',
    text: 'the ledger is a drawing',
    sub: 'the growth bars are an index, not a measurement',
  },
  {
    icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="var(--sim-series-1)"/>'
      + '<path d="M12 7v5l4 2" stroke="var(--sim-bg-deep)" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
    text: 'eight weeks in four seconds',
  },
];

const CSS = STORY_DOM_CSS + PART_ART_CSS + `
.sim-ui { padding: var(--sim-space-3); }
.pl { display: flex; flex-direction: column; gap: 10px; }
.pl-head { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-3); flex-wrap: wrap; }
.pl-title { margin: 0; font-size: var(--sim-text-xl); font-weight: 800; line-height: 1.15; }
.pl-steps { display: flex; flex-wrap: wrap; gap: 5px; min-width: 0; }
.pl-step {
  padding: 2px var(--sim-space-2); border-radius: var(--sim-radius-pill);
  border: var(--sim-border); background: var(--sim-bg-surface);
  font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted);
  white-space: nowrap; }
.pl-step--done { background: var(--sim-good); border-color: var(--sim-good); color: var(--sim-bg-deep); }
.pl-step--now { border-color: var(--sim-accent); background: var(--sim-bg-deep); color: var(--sim-label); font-weight: 800; }

/* the two parties, then the exchange between them */
.pl-case { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); }
.pk-side {
  display: flex; align-items: center; gap: var(--sim-space-2); min-width: 0;
  padding: var(--sim-space-2) var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-surface-raised); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); }
.pk-side--1 { background: var(--sim-bg-surface); }
.pk-side__art { flex: none; width: 88px; }
.pk-side__body { display: flex; flex-direction: column; gap: var(--sim-space-2); min-width: 0; }
.pk-side__name { font-size: var(--sim-text-lg); font-weight: 800; line-height: 1.15; }
.pk-zoomsay { font-size: var(--sim-text-sm); }

.pk-flows { display: grid; grid-template-columns: minmax(0, 1fr) 26px minmax(0, 1fr); align-items: center; }
.pk-flow { display: flex; align-items: center; gap: var(--sim-space-1); min-width: 0; }
.pk-flow--out { justify-content: flex-end; }
.pk-flow--back .pk-flow__a { transform: scaleX(-1); }
.pk-flow__n { font-size: var(--sim-text-md); font-weight: 800; color: var(--c); overflow-wrap: anywhere; }
.pk-flow--back .pk-flow__n { text-align: left; }
.pk-flow__a { flex: none; font-size: var(--sim-text-xl); font-weight: 800; color: var(--c); line-height: 1; }
.pk-flow__mid { justify-self: center; width: 3px; height: 26px; border-radius: 2px; background: var(--sim-stroke); }
.sim-ui[data-ran="1"] .pk-flow__a { animation: pl-push 1.1s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.sim-ui[data-ran="1"] .pk-flow--back .pk-flow__a { animation-name: pl-push-back; }
@keyframes pl-push { from { transform: translateX(-16px); opacity: 0.2; } to { transform: none; opacity: 1; } }
@keyframes pl-push-back { from { transform: scaleX(-1) translateX(16px); opacity: 0.2; } to { transform: scaleX(-1); opacity: 1; } }

/* the book: what each side gives, what each side gets */
.pl-book { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); }
.pl-col {
  display: flex; flex-direction: column; gap: var(--sim-space-2); min-width: 0;
  padding: var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); }
.pk-colwho { font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }
.pk-colval {
  display: grid; place-items: center; min-height: 38px; padding: var(--sim-space-1) var(--sim-space-2);
  border-radius: var(--sim-radius-sm); background: var(--sim-bg-deep);
  font-size: var(--sim-text-lg); font-weight: 800; text-align: center; overflow-wrap: anywhere; }
.pk-colval--set { background: color-mix(in oklab, var(--sim-good) 30%, var(--sim-bg-surface)); }
.pk-q { width: 26px; height: 26px; border-radius: 50%; border: 2px solid var(--sim-accent);
  color: var(--sim-accent); display: grid; place-items: center; font-size: var(--sim-text-md); font-weight: 800; }
.pk-opts { display: flex; flex-direction: column; gap: 5px; }
.pk-opt {
  appearance: none; font: inherit; font-size: var(--sim-text-sm); font-weight: 700;
  text-align: left; cursor: pointer; width: 100%;
  padding: 4px var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-deep); color: var(--sim-label);
  transition: transform 0.18s ease, background 0.2s ease, border-color 0.2s ease; }
.pk-opt:hover { transform: translateY(-1px); }
.pk-opt:disabled { cursor: default; opacity: 0.85; }
.pk-opt--right { background: var(--sim-good); border-color: var(--sim-good); color: var(--sim-bg-deep); }
.pk-opt--wrong { border-color: var(--sim-bad); color: var(--sim-bad); animation: pl-nope 0.45s ease both; }
@keyframes pl-nope {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); } 55% { transform: translateX(5px); } 80% { transform: translateX(-3px); } }

/* the two runs */
.pl-runs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); }
.pl-run {
  display: flex; flex-direction: column; gap: var(--sim-space-2); min-width: 0;
  padding: var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); }
.pk-runhead { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sim-space-2); flex-wrap: wrap; }
.pk-runhead b { font-size: var(--sim-text-lg); font-weight: 800; }
.pk-runhead span { font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.pk-bar { display: grid; grid-template-columns: minmax(0, 108px) minmax(0, 1fr) 40px; align-items: center; gap: var(--sim-space-2); }
.pk-bar__n { font-size: var(--sim-text-sm); font-weight: 700; overflow-wrap: anywhere; }
.pk-track { height: 20px; border-radius: var(--sim-radius-pill); background: var(--sim-bg-deep);
  box-shadow: inset 0 0 0 2px var(--sim-stroke); overflow: hidden; }
.pk-fill { display: block; height: 100%; width: 0; border-radius: var(--sim-radius-pill);
  background: var(--c); transition: width 1.2s cubic-bezier(0.22, 0.9, 0.3, 1); }
.sim-ui[data-ran="1"] .pk-fill { width: var(--w); }
.pk-bar__v { font-family: var(--sim-font-display); font-size: var(--sim-text-lg); font-weight: 800;
  text-align: right; opacity: 0; transition: opacity 0.4s ease 0.9s; }
.sim-ui[data-ran="1"] .pk-bar__v { opacity: 1; }

/* the line under the board */
.pl-foot { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sim-space-2); min-height: 34px; }
.pl-verdict { padding: 4px var(--sim-space-3); border-radius: var(--sim-radius-pill);
  background: var(--sim-good); color: var(--sim-bg-deep); font-size: var(--sim-text-md); font-weight: 800; }
.pl-hint { padding: 4px var(--sim-space-3); border-radius: var(--sim-radius-pill);
  background: var(--sim-accent); color: var(--sim-bg-deep); font-size: var(--sim-text-md); font-weight: 800;
  animation: pl-pulse 1.3s ease-in-out 2; }
@keyframes pl-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }

.sim-ui:not([data-step="0"]) .sd-lens { display: none; }
.sim-ui[data-step="0"] .pl-slot { opacity: 0.4; }
.sim-dom-root--portrait .pl-case,
.sim-dom-root--portrait .pl-book,
.sim-dom-root--portrait .pl-runs { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .pk-bar { grid-template-columns: minmax(0, 96px) minmax(0, 1fr) 36px; }
`;

export class PartnershipLedgerScene extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 640;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 1180;
  static FIT = true;
  static MIN_SCALE = 0.7;   // a tall board: do not shrink it past readable
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Ajji\'s ledger, one account per partnership. Fill in what each side gives and what each side gets, then run ' +
    'the two sides together and apart. Together both grow more than they can alone: moong and rhizobia, a tree and ' +
    'its fungus, a lichen on bare rock, a cow and its stomach microbes, and you and your gut microbes. Every ' +
    'partnership is one where both sides gain.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run the season' },
    { type: 'button', id: 'cow', label: 'Run the cow' },
    { type: 'button', id: 'human', label: 'Run you' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cases = {};
    this._lastCase = 'cow';
  }

  // -- which account this beat is showing -------------------------------------

  _keyForStep(step) {
    if (step === 0) return 'moong';
    return STEP_KEY[step] ?? (this._lastCase === 'human' ? 'human' : 'cow');
  }

  _caseFor(key) {
    if (!this._cases[key]) this._cases[key] = { give: null, get: null, ran: false };
    return this._cases[key];
  }

  // -- the board ---------------------------------------------------------------

  _boardHtml(step, p, rec) {
    const upto = p.key === 'human' ? 4 : Math.max(0, step - 1);
    const steps = PARTNERSHIPS.map((q, i) => {
      const cls = i < upto ? 'pl-step--done' : i === upto ? 'pl-step--now' : '';
      return `<span class="pl-step ${cls}">${i < upto ? tickMark() : ''}${esc(q.short)}</span>`;
    }).join('');
    const foot = rec.ran
      ? `<span class="pl-verdict">${tickMark()} both gain</span><span class="sim-tag">${esc(p.verdict)}</span>`
      : rec.give && rec.get
        ? `<span class="pl-hint">run it, then read the bars</span>`
        : `<span class="pl-hint">what does each side give, and get?</span>`;
    return `<div class="pl">
      <div class="pl-head">
        <h3 class="pl-title">The ledger</h3>
        <div class="pl-steps" role="img" aria-label="five partnerships: ${esc(PARTNERSHIPS.map((q) => q.short).join(', '))}">${steps}</div>
      </div>
      <div class="pl-case">${sideCard(p, 0, false)}${sideCard(p, 1, true)}</div>
      ${flowHtml(p)}
      <div class="pl-book">${columnHtml(p, 'give')}${columnHtml(p, 'get')}</div>
      ${runsHtml(p)}
      <div class="pl-foot">${foot}</div>
    </div>`;
  }

  async setup() {
    await super.setup();
    this.render({
      css: CSS,
      rootClass: 'sd-wall pl-dom-root',
      html: `<div class="pl-slot"></div><div class="lens-slot">${lensCardHtml(LENS_ROWS)}</div>`,
    });
    this._el = this.root?.querySelector?.('.pl-slot') ?? null;
    this._lens = this.root?.querySelector?.('.lens-slot') ?? null;
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    if (!this._el) return;
    const key = this._keyForStep(step);
    const p = byKey(key);
    const rec = this._caseFor(key);
    this._el.innerHTML = this._boardHtml(step, p, rec);
    this._wire(p);
    if (this._lens?.style) this._lens.style.display = step === 0 ? '' : 'none';
    this.root?.setAttribute?.('data-case', key);
    this.root?.setAttribute?.('data-ran', rec.ran ? '1' : '0');
    this.requestUiUpdate?.();
    this.refit?.();
  }

  _wire(p) {
    const btns = this._el?.querySelectorAll?.('.pk-opt') ?? [];
    btns.forEach((el) => {
      el.addEventListener?.('click', () => {
        this._pick(p, el.getAttribute?.('data-col'), el.getAttribute?.('data-opt'), el);
      });
    });
  }

  // -- filling the ledger -----------------------------------------------------

  _pick(p, col, opt, el) {
    const key = this._keyForStep(this.stepIndex ?? 0);
    if (key !== p.key) return;
    const rec = this._caseFor(key);
    if (rec.ran) return;
    const q = col === 'give' ? p.give : p.get;
    if (!q) return;
    if (opt !== q.answer) {
      el?.classList?.add?.('pk-opt--wrong');
      return;
    }
    rec[col] = opt;
    this._paintCol(p, col, rec);
    this.requestUiUpdate?.();
  }

  _paintCol(p, col, rec) {
    const val = this._el?.querySelector?.(`.pk-colval[data-val="${col}"]`);
    if (val) {
      val.innerHTML = rec[col] ? esc(rec[col]) : '<span class="pk-q" aria-hidden="true">?</span>';
      val.classList?.toggle?.('pk-colval--set', !!rec[col]);
    }
    const btns = this._el?.querySelectorAll?.(`.pk-opt[data-col="${col}"]`) ?? [];
    btns.forEach((b) => {
      b.classList?.toggle?.('pk-opt--right', !!rec[col] && b.getAttribute?.('data-opt') === rec[col]);
      if (rec[col]) b.classList?.remove?.('pk-opt--wrong');
    });
    if (rec.ran) return;
    const foot = this._el?.querySelector?.('.pl-foot');
    if (foot) {
      foot.innerHTML = rec.give && rec.get
        ? '<span class="pl-hint">run it, then read the bars</span>'
        : '<span class="pl-hint">what does each side give, and get?</span>';
    }
  }

  // -- running ----------------------------------------------------------------

  isControlHidden(id) {
    const step = this.stepIndex ?? 0;
    if (step === 0) return true;
    const key = this._keyForStep(step);
    if (id === 'run') return key === 'cow' || key === 'human';
    if (id === 'cow') return key !== 'cow';
    if (id === 'human') return key !== 'human';
    return false;
  }

  isControlDisabled() {
    const key = this._keyForStep(this.stepIndex ?? 0);
    const p = byKey(key);
    const rec = this._caseFor(key);
    return rec.ran || rec.give !== p.give.answer || rec.get !== p.get.answer;
  }

  onControlChange(id) {
    if (this.isControlHidden(id) || this.isControlDisabled(id)) return;
    const key = id === 'cow' ? 'cow' : id === 'human' ? 'human' : this._keyForStep(this.stepIndex ?? 0);
    const p = byKey(key);
    const rec = this._caseFor(key);
    if (rec.give !== p.give.answer || rec.get !== p.get.answer) return;
    rec.ran = true;
    this.root?.setAttribute?.('data-ran', '0');
    this.startDwellTimer?.(280, () => {
      this.root?.setAttribute?.('data-ran', '1');
      const foot = this._el?.querySelector?.('.pl-foot');
      if (foot) {
        foot.innerHTML = `<span class="pl-verdict">${tickMark()} both gain</span>`
          + `<span class="sim-tag">${esc(p.verdict)}</span>`;
      }
      this.startDwellTimer?.(1500, () => {
        burst(this.root, key === 'human' ? 30 : 20);
        if (key === 'cow') { this._lastCase = 'human'; this.onStep(this.stepIndex ?? 0); }
      });
    });
    this.requestUiUpdate?.();
  }
}
