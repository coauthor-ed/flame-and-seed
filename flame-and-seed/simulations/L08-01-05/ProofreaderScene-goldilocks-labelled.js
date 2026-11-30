/**
 * ProofreaderScene-goldilocks-labelled - blk-l08-01-05-s04 (explain). The
 * three rates side by side: a copier that never errs, a copier that errs too
 * much, and the narrow band in between. Each column is a tape being copied and
 * the field it copies into.
 *
 * Beats (splitSteps counts 5):
 *   0 Copying is the only source of new spellings. A tape is copied, and the
 *     slips land: most change nothing, a few break a condition, a very few
 *     turn out to suit a world that has not arrived yet.
 *   1 Zero errors - no new spellings, ever. The field is one colour, a clone
 *     field, and it empties at the first shift.
 *   2 Too many - nearly every copy is wrong about something the world is
 *     reading, so the whole field wears down at once and goes.
 *   3 In between - most copies clean, a few with one slip, and enough colours
 *     in the field that somebody always suits the world that turns up.
 *   4 Nails - the three verdicts, and the band between the two that fail.
 *
 * DomSimulation: three comparison columns with tapes and a field of dots each;
 * every move is a CSS transition or a keyframe, so there is no frame loop and
 * the scene comes to rest by itself.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';

const COLUMNS = [
  {
    key: 'zero',
    head: 'zero errors',
    tag: 'no slips at all',
    broken: 0,
    slips: 0,
    field: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    rate: 'no slips, ever',
    verdict: 'a clone field',
    note: 'gone at the first shift',
    verdictBg: 'var(--sim-bad)',
  },
  {
    key: 'many',
    head: 'too many',
    tag: 'too many wrong',
    broken: 1,
    slips: 5,
    field: [0, 2, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 0, 0],
    rate: 'one slip in 1,000',
    verdict: 'the whole field wears down',
    note: 'gone before any shift',
    verdictBg: 'var(--sim-bad)',
  },
  {
    key: 'band',
    head: 'in between',
    tag: 'a few get through',
    broken: 0,
    slips: 3,
    field: [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1],
    rate: 'one slip in 1,000,000',
    verdict: 'just right',
    note: 'somebody always suits it',
    verdictBg: 'var(--sim-good)',
  },
];

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];

const CSS = STORY_DOM_CSS + `
.gz { display: flex; flex-direction: column; gap: var(--sim-space-3); }
.gz-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-3); }
.gz-dom-root--portrait .gz-row { grid-template-columns: minmax(0, 1fr); }
.gz-col {
  display: flex; flex-direction: column; gap: var(--sim-space-2);
  padding: var(--sim-space-3);
  border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke);
  min-width: 0;
}
.sim-ui[data-col="0"] .gz-col:nth-child(1),
.sim-ui[data-col="1"] .gz-col:nth-child(2),
.sim-ui[data-col="2"] .gz-col:nth-child(3) { border-color: var(--sim-accent); }
.gz-head { display: flex; flex-direction: column; align-items: flex-start; gap: var(--sim-space-1); min-width: 0; }
.gz-head .sim-tag { font-size: var(--sim-text-sm); }
.gz-title { margin: 0; font-weight: 800; font-size: var(--sim-text-lg); }
.gz-tape { display: flex; gap: 2px; }
.gz-l {
  flex: 1 1 0; height: 20px; border-radius: 3px;
  background: var(--sim-series-1);
  transition: background 0.3s ease, transform 0.3s ease;
}
.gz-l.gz-slip { background: var(--sim-series-4); }
.gz-l.gz-broken { background: var(--sim-bad); transform: translateY(-3px); }
.gz-l.gz-slip, .gz-l.gz-broken { animation: gz-pop 0.34s cubic-bezier(0.34, 1.56, 0.64, 1) both; animation-delay: calc(0.25s + var(--i) * 0.07s); }
.gz-field { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 3px; }
.gz-o {
  height: 12px; border-radius: 50%;
  background: var(--sim-series-3);
  transition: background 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}
.gz-o.gz-dim { background: var(--sim-series-6); transform: scale(0.82); }
.gz-o.gz-out { background: var(--sim-stroke); opacity: 0.6; transform: scale(0.55); }
.gz-o.gz-wait { opacity: 0.25; transform: scale(0.5); }
.gz-rate { margin: 0; font-weight: 800; font-size: var(--sim-text-sm); color: var(--sim-accent); }
.gz-verdict { display: flex; flex-direction: column; gap: var(--sim-space-1); visibility: hidden; }
.sim-ui[data-step="1"] .gz-col:nth-child(1) .gz-verdict,
.sim-ui[data-step="2"] .gz-col:nth-child(-n+2) .gz-verdict,
.sim-ui[data-step="3"] .gz-col:nth-child(-n+3) .gz-verdict,
.sim-ui[data-step="4"] .gz-verdict { visibility: visible; animation: gz-rise 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.gz-note { margin: 0; font-weight: 700; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.gz-band {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-1);
}
.gz-z {
  padding: var(--sim-space-2); border-radius: var(--sim-radius-sm);
  text-align: center; font-weight: 800; font-size: var(--sim-text-sm);
  opacity: 0.28; transition: opacity 0.35s ease;
}
.sim-ui[data-step="1"] .gz-z--cold,
.sim-ui[data-step="2"] .gz-z--hot,
.sim-ui[data-step="3"] .gz-z--just,
.sim-ui[data-step="4"] .gz-z { opacity: 1; }
.gz-z--cold { background: color-mix(in oklab, var(--sim-series-1) 22%, var(--sim-bg-surface)); }
.gz-z--just { background: color-mix(in oklab, var(--sim-good) 30%, var(--sim-bg-surface)); }
.gz-z--hot { background: color-mix(in oklab, var(--sim-bad) 22%, var(--sim-bg-surface)); }
.gz-take { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); justify-content: center; }
.gz-take span {
  padding: var(--sim-space-1) var(--sim-space-3); border-radius: var(--sim-radius-pill);
  font-weight: 800; font-size: var(--sim-text-md);
  background: var(--sim-accent); color: var(--sim-bg-deep);
  opacity: 0; transform: translateY(8px);
}
.sim-ui[data-step="4"] .gz-take span { animation: gz-rise 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; animation-delay: calc(0.2s + var(--i) * 0.18s); }
@keyframes gz-pop { from { transform: scale(0.4); opacity: 0; } to { transform: translateY(-3px); opacity: 1; } }
@keyframes gz-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
`;

export class ProofreaderSceneGoldilocksLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 430;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Three copying rates side by side. With no errors at all the field is one identical colour and empties at ' +
    'the first change in the world. With too many errors nearly every copy is wrong about something the world is ' +
    'reading, and the whole field wears down at once. In between, most copies are clean, a few carry one slip, and ' +
    'there is always somebody whose tape suits the world when it turns over.';

  static CONTROLS = [
    { type: 'select', id: 'show', label: 'Show:', options: [
      { value: 'all', label: 'all three' },
      { value: 'zero', label: 'zero errors' },
      { value: 'many', label: 'too many' },
      { value: 'band', label: 'in between' },
    ] },
    { type: 'button', id: 'again', label: 'Copy the tapes again' },
  ];

  async setup() {
    await super.setup();
    this.render({ css: CSS, rootClass: 'sd-wall gz-dom-root', html: this._html() });
    this._el = this.root?.querySelector('.gz') ?? null;
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    if (!this._el) return;
    const cols = this._el.querySelectorAll?.('.gz-col') ?? [];
    for (const col of cols) {
      const key = col.getAttribute?.('data-key');
      const shown = this.mode === 'all' || this.mode === key;
      col.style.opacity = shown ? '1' : '0.4';
    }
    if (step === 4 && !this._done) {
      this._done = true;
      burst(this.root);
    }
    this.refit?.();
  }

  isControlHidden() {
    return (this.stepIndex ?? 0) < 1;
  }

  onControlChange(id, value) {
    if (this.isControlHidden(id)) return;
    if (id === 'show') {
      this.mode = String(value ?? 'all');
      this.onStep(this.stepIndex ?? 0);
    } else if (id === 'again') {
      this._done = false;
      this._el?.setAttribute?.('data-step', String((this.stepIndex ?? 0) - 0.001));
      const cards = this._el?.querySelectorAll?.('.gz-l') ?? [];
      cards.forEach((el, i) => { el.style.animation = 'none'; el.style.animationDelay = '0s'; void i; });
      // restart the keyframes by nudging the step through a private value
      this.root?.setAttribute?.('data-step', '0.5');
      this.root?.setAttribute?.('data-step', String(this.stepIndex ?? 0));
      this.onStep(this.stepIndex ?? 0);
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'show') return this.mode ?? 'all';
    return undefined;
  }

  _html() {
    const tape = (broken, slips) => Array.from({ length: 12 }, (_, i) => {
      const b = i < broken ? ' gz-broken' : '';
      const sl = i >= broken && i < broken + slips ? ' gz-slip' : '';
      return `<span class="gz-l${sl}${b}" style="--i:${i}"></span>`;
    }).join('');
    const dots = (col) => col.field.map((v, i) => {
      const cls = v === 0 ? ' gz-out' : v === 2 ? ' gz-dim' : '';
      return `<span class="gz-o${cls}" style="--i:${i}"></span>`;
    }).join('');
    const cols = COLUMNS.map((c) => `
      <div class="gz-col" data-key="${c.key}">
        <div class="gz-head">
          <h3 class="gz-title">${esc(c.head)}</h3>
          <span class="sim-tag">${esc(c.tag)}</span>
        </div>
        <div class="gz-tape" role="img" aria-label="${esc(c.head)}: a tape of twelve letters, ${c.broken} of them broken, ${c.slips} swapped">${tape(c.broken, c.slips)}</div>
        <div class="gz-field" role="img" aria-label="the field this tape copies into">${dots(c)}</div>
        <p class="gz-rate">${esc(c.rate)}</p>
        <div class="gz-verdict">
          <span class="sim-tag sim-tag--accent" style="background:${c.verdictBg};color:var(--sim-bg-deep)">${esc(c.verdict)}</span>
          <p class="gz-note">${esc(c.note)}</p>
        </div>
      </div>`).join('');
    return `<div class="gz">
      <div class="gz-row">${cols}</div>
      <div class="gz-band" role="img" aria-label="the band: too few errors on the left, the rate that works in the middle, too many on the right">
        <div class="gz-z gz-z--cold">too few</div>
        <div class="gz-z gz-z--just">just right</div>
        <div class="gz-z gz-z--hot">too many</div>
      </div>
      <div class="gz-take" aria-hidden="true">
        <span style="--i:0">imperfect copying is required</span>
        <span style="--i:1">every difference starts as a slip</span>
      </div>
    </div>`;
  }
}
