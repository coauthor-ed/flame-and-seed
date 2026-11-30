/**
 * WohlerFlaskScene-labelled - blk-l04-01-01-s04 (explain). The crystals matched,
 * so the name stuck and the idea fell. The board replays the comparison one
 * paragraph at a time: the same molecule twice, Wohler's letter, the hypothesis
 * with a cross through it, the three organic things in this room, the rule, and
 * the two questions that are left - one of which is still open.
 *
 * Beats (splitSteps() counts 6):
 *   0 Matched    - two crystals, two molecules, one carbon, one oxygen, two
 *                  nitrogens, four hydrogens. Press "Count the atoms" to tick
 *                  them off one at a time; the verdict is the same molecule.
 *   1 Letter     - Wohler's letter of 1828, and then decades of dyes and
 *                  medicines out of coal tar.
 *   2 Failed     - the vital-force hypothesis said this could not happen. It
 *                  was tested, and it failed.
 *   3 Organic    - the old name stuck: compounds built around carbon, whoever
 *                  made them. The diya oil, the torch, every seed molecule.
 *   4 Rule       - the molecules of life are ordinary chemistry.
 *   5 Open       - what has fallen and what has not: the molecules need no vital
 *                  force; whether life itself does is a different question.
 *
 * DomSimulation, not canvas: this beat is a board of paired cards, chips, a
 * timeline and two columns of marks. The moves are CSS transitions keyed on
 * data-step, so there is no frame loop. The live control replays the key moment.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';
import { LAB, ureaSvg } from './WohlerKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const S_PAIR = 0, S_LETTER = 1, S_FAILED = 2, S_ORGANIC = 3, S_RULE = 4, S_OPEN = 5;

/** The four things the paragraph counts, in the order the control ticks them off. */
const ATOMS = [
  { el: 'C', n: '1 carbon', col: 'var(--sim-waste)' },
  { el: 'O', n: '1 oxygen', col: 'var(--sim-series-6)' },
  { el: 'N', n: '2 nitrogens', col: 'var(--sim-series-1)' },
  { el: 'H', n: '4 hydrogens', col: 'var(--sim-label-muted)' },
];

/** The three organic things in this room, all built around carbon. */
const ORGANIC = [
  { id: 'diya', name: 'diya oil', note: 'from the seeds' },
  { id: 'torch', name: "Kabir's torch", note: 'from coal' },
  { id: 'seed', name: 'seed molecules', note: 'built by the seed' },
];

// -- Small svg marks -----------------------------------------------------------

function markSvg(kind) {
  if (kind === 'tick') {
    return `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="18" r="13" fill="var(--sim-good)"/>`
      + `<path d="M9 18 L14 23 L23 12" fill="none" stroke="var(--sim-bg-deep)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  if (kind === 'query') {
    return `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="18" r="13" fill="var(--sim-warning)"/>`
      + `<path d="M11 13 a5 5 0 1 1 7 5 v2" fill="none" stroke="var(--sim-bg-deep)" stroke-width="4" stroke-linecap="round"/>`
      + `<circle cx="18" cy="25" r="2.4" fill="var(--sim-bg-deep)"/></svg>`;
  }
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="18" r="13" fill="var(--sim-bad)"/>`
    + `<path d="M10 12 L22 24 M22 12 L10 24" fill="none" stroke="var(--sim-bg-deep)" stroke-width="4" stroke-linecap="round"/></svg>`;
}

function crystalSvg() {
  const f = 'color-mix(in oklab, var(--sim-glass) 40%, var(--sim-bg-surface))';
  const e = 'var(--sim-label-muted)';
  const n = (rot, w, h) => `<rect x="${(60 - w / 2).toFixed(1)}" y="${(48 - h).toFixed(1)}" width="${w}" height="${h}" rx="4"`
    + ` fill="${f}" stroke="${e}" stroke-width="2.5" transform="rotate(${rot} 60 48)"/>`;
  return `<svg viewBox="0 0 120 64" aria-hidden="true">`
    + n(-20, 15, 26) + n(0, 17, 34) + n(20, 14, 22)
    + `<path d="M26 50 Q60 44 94 50 L88 58 Q60 63 32 58 Z" fill="color-mix(in oklab, var(--sim-glass) 55%, var(--sim-bg-surface))"`
    + ` stroke="var(--sim-bg-surface)" stroke-width="2"/>`
    + `</svg>`;
}

function letterSvg() {
  return `<svg viewBox="0 0 72 56" aria-hidden="true">
    <rect x="4" y="8" width="64" height="42" rx="6" fill="var(--sim-surface-raised)" stroke="var(--sim-accent)" stroke-width="3"/>
    <path d="M8 13 L36 33 L64 13" fill="none" stroke="var(--sim-accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M8 45 L27 31 M64 45 L45 31" fill="none" stroke="var(--sim-label-muted)" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
}

function diyaSvg() {
  return `<svg viewBox="0 0 72 56" aria-hidden="true">
    <ellipse cx="36" cy="46" rx="26" ry="8" fill="var(--sim-waste)"/>
    <ellipse cx="36" cy="43" rx="26" ry="8" fill="var(--sim-series-2)"/>
    <path d="M36 8 C44 20 48 26 48 31 A12 12 0 0 1 24 31 C24 26 28 20 36 8 Z" fill="var(--sim-series-8)"/>
    <path d="M36 22 C40 29 42 31 42 34 A6 6 0 0 1 30 34 C30 31 32 29 36 22 Z" fill="var(--sim-series-2)"/>
  </svg>`;
}

function torchSvg() {
  return `<svg viewBox="0 0 72 56" aria-hidden="true">
    <rect x="20" y="26" width="32" height="22" rx="6" fill="var(--sim-series-5)"/>
    <rect x="24" y="30" width="10" height="6" rx="3" fill="var(--sim-label-muted)"/>
    <rect x="30" y="12" width="12" height="16" rx="4" fill="var(--sim-series-7)"/>
    <path d="M36 4 C41 10 43 13 43 16 A7 7 0 0 1 29 16 C29 13 31 10 36 4 Z" fill="var(--sim-series-8)"/>
  </svg>`;
}

function seedSvg() {
  return `<svg viewBox="0 0 72 56" aria-hidden="true">
    <ellipse cx="36" cy="34" rx="13" ry="17" transform="rotate(-18 36 34)" fill="var(--sim-waste)"/>
    <ellipse cx="33" cy="31" rx="5" ry="8" transform="rotate(-18 33 31)" fill="var(--sim-label-muted)"/>
    <path d="M48 40 C56 34 60 26 60 18" fill="none" stroke="var(--sim-series-3)" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="58" cy="16" rx="9" ry="5" transform="rotate(-30 58 16)" fill="var(--sim-series-3)"/>
  </svg>`;
}

const ORGANIC_ART = { diya: diyaSvg, torch: torchSvg, seed: seedSvg };

// -- Styles --------------------------------------------------------------------

const CSS = STORY_DOM_CSS + `
.wl { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); }
.wl-head { display: flex; align-items: center; gap: var(--sim-space-3); flex-wrap: wrap; }
.wl-eq { flex: 1 1 auto; font-weight: 800; font-family: var(--sim-font-display); }
.wl-hint { border-color: var(--sim-accent); animation: wl-bob 1.2s ease-in-out infinite; }
.sim-ui:not([data-step="0"]) .wl-hint { display: none; }

.wl-pair { display: grid; grid-template-columns: minmax(0, 1fr) 44px minmax(0, 1fr); gap: var(--sim-space-2); align-items: center; }
.sim-dom-root--portrait .wl-pair { grid-template-columns: minmax(0, 1fr); }
.wl-eqsign { font-family: var(--sim-font-display); font-size: var(--sim-text-2xl); text-align: center; color: var(--sim-good); }
.wl-side { display: flex; flex-direction: column; gap: var(--sim-space-2); align-items: center; }
.wl-crystals { width: 100%; height: auto; display: block; }
.wl-urea { width: 100%; max-width: 260px; height: auto; display: block; }
.wl-bonds line { stroke: var(--sim-label-muted); stroke-width: 5; stroke-linecap: round; }
.wl-shade { fill: color-mix(in oklab, var(--sim-bg-deep) 55%, var(--sim-waste)); }
.wl-body { fill: var(--sim-waste); }
.wl-shine { fill: color-mix(in oklab, var(--sim-label) 45%, var(--sim-waste)); opacity: 0.6; }
.wl-at--o .wl-body { fill: var(--sim-series-6); }
.wl-at--o .wl-shade { fill: color-mix(in oklab, var(--sim-bg-deep) 45%, var(--sim-series-6)); }
.wl-at--n .wl-body { fill: var(--sim-series-1); }
.wl-at--n .wl-shade { fill: color-mix(in oklab, var(--sim-bg-deep) 45%, var(--sim-series-1)); }
.wl-at--h .wl-body { fill: var(--sim-label-muted); }
.wl-at--h .wl-shade { fill: color-mix(in oklab, var(--sim-bg-deep) 40%, var(--sim-label-muted)); }
.wl-at circle { transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); transform-box: fill-box; transform-origin: center; }
.wl-at--on circle { transform: scale(1.22); }
.wl-at--on .wl-shade { filter: none; }
.wl-at--on { animation: wl-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.wl-caption { font-weight: 800; font-size: var(--sim-text-md); text-align: center; }
.wl-under { font-weight: 700; font-size: var(--sim-text-sm); color: var(--sim-label-muted); text-align: center; }
.wl-mark { width: 26px; height: 26px; }

.wl-counts { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); justify-content: center; }
.wl-chips { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); align-items: center; }
.wl-chip { display: none; font-size: var(--sim-text-md); font-weight: 800; padding: var(--sim-space-1) var(--sim-space-3);
  border-radius: var(--sim-radius-pill); background: var(--sim-bg-surface); border: var(--sim-border); }
.wl-chip--on { display: inline-block; animation: wl-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.wl-chip--good { background: var(--sim-good); color: var(--sim-bg-deep); border-color: var(--sim-good); }
.wl-chip--bad { background: var(--sim-bad); color: var(--sim-bg-deep); border-color: var(--sim-bad); }
.wl-chip--warn { background: var(--sim-warning); color: var(--sim-bg-deep); border-color: var(--sim-warning); }
.wl-chip--rule { background: var(--sim-accent); color: var(--sim-bg-deep); border-color: var(--sim-accent);
  font-size: var(--sim-text-lg); padding: var(--sim-space-2) var(--sim-space-3); }

.wl-blocks { display: none; }
.sim-ui:not([data-step="0"]) .wl-blocks { display: flex; flex-direction: column; }
.wl-b1, .wl-b2, .wl-b3, .wl-b4, .wl-b5 { display: none; flex-direction: column; gap: var(--sim-space-3); }
.sim-ui[data-step="1"] .wl-b1, .sim-ui[data-step="2"] .wl-b2, .sim-ui[data-step="3"] .wl-b3,
.sim-ui[data-step="4"] .wl-b4, .sim-ui[data-step="5"] .wl-b5 { display: flex; }
.sim-ui:not([data-step="0"]) .wl-pair, .sim-ui:not([data-step="0"]) .wl-counts { display: none; }
.sim-ui[data-counted="0"] .wl-hint, .sim-ui[data-counted="1"] .wl-hint,
.sim-ui[data-counted="2"] .wl-hint, .sim-ui[data-counted="3"] .wl-hint,
.sim-ui[data-counted="4"] .wl-hint { display: none; }
.wl-hero { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2); text-align: center; }
.wl-hero b { font-size: var(--sim-text-lg); font-weight: 800; }
.wl-hero .wl-big { font-family: var(--sim-font-display); font-size: var(--sim-text-2xl); font-weight: 800; color: var(--sim-good); }
.wl-hero svg { width: 40px; height: 40px; }

.wl-letter { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: var(--sim-space-3); align-items: center; }
.wl-letter svg { width: 72px; height: auto; }
.wl-line { display: flex; flex-direction: column; gap: var(--sim-space-1); }
.wl-line b { font-size: var(--sim-text-lg); }
.wl-line span { font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }

.wl-time { display: flex; align-items: center; gap: var(--sim-space-2); flex-wrap: wrap; }
.wl-when { font-size: var(--sim-text-md); font-weight: 800; padding: var(--sim-space-1) var(--sim-space-3);
  border-radius: var(--sim-radius-pill); background: var(--sim-surface-raised); border: var(--sim-border); }
.wl-arrow { font-size: var(--sim-text-md); font-weight: 800; color: var(--sim-label-muted); }

.wl-fall { display: flex; align-items: center; gap: var(--sim-space-3); }
.wl-fall svg { width: 46px; height: 46px; flex: 0 0 auto; }
.wl-claim { font-size: var(--sim-text-lg); font-weight: 800; }

.wl-trio { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-3); }
.sim-dom-root--portrait .wl-trio { grid-template-columns: minmax(0, 1fr); }
.wl-thing { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-1); }
.wl-thing svg { width: 76px; height: auto; }
.wl-thing[data-id="tested"] svg, .wl-thing[data-id="failed"] svg { width: 40px; }
.wl-thing b { font-size: var(--sim-text-md); }
.wl-thing span { font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }

.wl-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); }
.sim-dom-root--portrait .wl-cols { grid-template-columns: minmax(0, 1fr); }
.wl-col { display: flex; flex-direction: column; gap: var(--sim-space-2); }
.wl-col h3 { margin: 0; font-size: var(--sim-text-lg); font-weight: 800; }
.wl-col[data-kind="fell"] h3 { color: var(--sim-series-6); }
.wl-col[data-kind="open"] h3 { color: var(--sim-series-2); }
.wl-colrow { display: flex; align-items: center; gap: var(--sim-space-2); }
.wl-colrow svg { width: 26px; height: 26px; flex: 0 0 auto; }
.wl-colrow span { font-size: var(--sim-text-md); font-weight: 700; }

.wl-say { display: flex; min-height: 40px; align-items: center; flex-wrap: wrap; gap: var(--sim-space-2); }
.wl-sayrow { display: none; flex-wrap: wrap; gap: var(--sim-space-2); }
.sim-ui[data-step="0"] .wl-s0, .sim-ui[data-step="1"] .wl-s1, .sim-ui[data-step="2"] .wl-s2,
.sim-ui[data-step="3"] .wl-s3, .sim-ui[data-step="4"] .wl-s4, .sim-ui[data-step="5"] .wl-s5 { display: flex; }

@keyframes wl-pop { from { transform: scale(0.3); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes wl-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
`;

/** The chips under each beat: short labels, never the slide's sentences. */
const SAY = {
  0: [['s0a', 'count the atoms']],
  1: [['s1a', 'made without life', 'good'], ['s1b', 'dyes from coal tar']],
  2: [],
  3: [],
  4: [],
  5: [],
};

export class WohlerFlaskSceneLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 560;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The crystals matched. The urea made from a mineral and the urea from urine have the same shape and the ' +
    'same melting point of 133 degrees, and they are the same molecule: one carbon, one oxygen, two nitrogens and ' +
    'four hydrogens. Wohler wrote to his teacher in 1828, and within decades chemists were making dyes and ' +
    'medicines out of coal tar. The vital-force hypothesis said that was impossible; it was tested and it failed. The ' +
    'name organic stuck, and it now only means compounds built around carbon, whoever made them: the diya oil, the ' +
    "plastic of Kabir's torch, every molecule in the seed. The molecules of life are ordinary chemistry, so a flask " +
    'can make them and no special force is needed. What has fallen is the vital force for molecules. Whether life ' +
    'itself needs one is a different question, and it stays open.';

  static CONTROLS = [
    { type: 'button', id: 'atoms', label: 'Count the atoms' },
    { type: 'button', id: 'again', label: 'Show it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._count = -1;         // -1 not started, then 0..4 as the atoms are ticked off
    this._cheered = false;
  }

  async setup() {
    await super.setup();
    this._paint();
    this.onStep(this.stepIndex ?? 0);
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'atoms') return (this.stepIndex ?? 0) !== S_PAIR || this._count >= 0;
    return this._count < 0;
  }

  onControlChange(id) {
    if (this.isControlHidden(id)) return;
    if (id === 'atoms') this._startCount();
    else if (id === 'again') { this._count = -1; this._cheered = false; }
    this._paint();
    this.requestUiUpdate?.();
  }

  /** One atom every 0.75 s; the last tick is the resolve moment. */
  _startCount() {
    this._count = 0;
    this._cheered = false;
    this._step();
  }

  _step() {
    if (this._count < 0) return;
    if (this._count >= ATOMS.length) return;
    this._count += 1;
    this._paint();
    this.requestUiUpdate?.();
    if (this._count >= ATOMS.length) {
      if (!this._cheered) {
        this._cheered = true;
        burst(this.root, 30);
      }
      return;
    }
    this.startDwellTimer(750, () => this._step());
  }

  onStep(step) {
    this._paint();
    this.refit?.();
  }

  // -- Board ---------------------------------------------------------------------

  _paint() {
    const step = this.stepIndex ?? 0;
    const counted = this._count;
    const urea = ureaSvg()
      .replace(/class="wl-at wl-at--([a-z])"/g, (_m, el) => {
        const i = ATOMS.findIndex((a) => a.el === el.toUpperCase());
        const on = i >= 0 && i < counted ? ' wl-at--on' : '';
        return `class="wl-at wl-at--${el}${on}"`;
      });
    const s0 = counted >= ATOMS.length
      ? [['s0a', 'same shape'], ['s0b', `melts at ${LAB.MP} \u00b0C`], ['s0c', 'nothing to tell them apart', 'good']]
      : SAY[0];
    const rows = { 0: s0 };
    const say = Object.entries(SAY).map(([s, list]) => `<div class="wl-sayrow wl-s${s}">${
      (rows[s] ?? list).map(([k, text, kind]) => `<span class="wl-chip wl-${k} wl-chip--on${kind ? ` wl-chip--${kind}` : ''}">${esc(text)}</span>`).join('')
    }</div>`).join('');
    const anyRow = Object.values(rows).some((r) => r && r.length);
    this.render({
      css: CSS,
      rootClass: 'sd-wall',
      html: `<div class="wl">
        <div class="wl-head">
          <span class="sim-tag">urea</span>
          <span class="sim-field wl-eq">CH4N2O</span>
          <span class="sim-tag wl-hint">count the atoms</span>
        </div>
        <div class="wl-pair">
          <section class="sim-card wl-side" data-side="mineral">
            ${crystalSvg()}
            ${urea}
            <b class="wl-caption">from the mineral</b>
            <span class="wl-under">melts at ${LAB.MP} &deg;C</span>
          </section>
          <div class="wl-eqsign">=</div>
          <section class="sim-card wl-side" data-side="urine">
            ${crystalSvg()}
            ${urea}
            <b class="wl-caption">from urine</b>
            <span class="wl-under">melts at ${LAB.MP} &deg;C</span>
          </section>
        </div>
        <div class="wl-counts">${ATOMS.map((a, i) => (i < counted
          ? `<span class="wl-chip wl-chip--on" data-i="${i}" style="background:${a.col};color:var(--sim-bg-deep);border-color:${a.col}">${esc(a.n)}</span>`
          : '')).join('')}</div>
        <div class="wl-blocks">
          <div class="wl-b1">
            <section class="sim-card wl-letter">
              ${letterSvg()}
              <div class="wl-line">
                <b>Wohler to his teacher</b>
                <span>Gottingen, 1828</span>
                <div class="wl-chips">
                  <span class="wl-chip wl-chip--on">nothing alive in it</span>
                  <span class="wl-chip wl-chip--on wl-chip--good">first of its kind</span>
                </div>
              </div>
            </section>
            <div class="wl-time">
              <span class="wl-when">1828</span><span class="wl-arrow">&#8594;</span>
              <span class="wl-when">within decades</span><span class="wl-arrow">&#8594;</span>
              <span class="wl-when">from coal tar</span>
            </div>
          </div>
          <div class="wl-b2">
            <section class="sim-card wl-fall">
              ${markSvg('cross')}
              <div class="wl-line">
                <b>the vital-force hypothesis</b>
                <span>it said this was impossible</span>
              </div>
            </section>
            <div class="wl-trio">
              <section class="sim-card wl-thing" data-id="tested">
                ${markSvg('tick')}<b>it was tested</b><span>in a flask</span>
              </section>
              <section class="sim-card wl-thing" data-id="failed">
                ${markSvg('cross')}<b>it failed</b><span>the flask made urea</span>
              </section>
            </div>
          </div>
          <div class="wl-b3">
            <div class="wl-trio">${ORGANIC.map((o) => `<section class="sim-card wl-thing" data-id="${o.id}">
                ${ORGANIC_ART[o.id]()}<b>${esc(o.name)}</b><span>${esc(o.note)}</span>
              </section>`).join('')}</div>
            <div class="wl-chips" style="justify-content:center">
              <span class="wl-chip wl-chip--on wl-chip--rule">organic = built around carbon</span>
              <span class="wl-chip wl-chip--on">whoever made it</span>
            </div>
          </div>
          <div class="wl-b4">
            <section class="sim-card wl-hero">
              <b>molecules of life</b>
              <span class="wl-big">ordinary chemistry</span>
              <div class="wl-chips">
                <span class="wl-chip wl-chip--on">a flask can make them</span>
                <span class="wl-chip wl-chip--on wl-chip--good">no special force</span>
                <span class="wl-mark">${markSvg('tick')}</span>
              </div>
            </section>
          </div>
          <div class="wl-b5">
            <div class="wl-cols">
              <section class="sim-card wl-col" data-kind="fell">
                <h3>has fallen</h3>
                <div class="wl-colrow">${markSvg('cross')}<span>a vital force for the molecules</span></div>
              </section>
              <section class="sim-card wl-col" data-kind="open">
                <h3>still open</h3>
                <div class="wl-colrow">${markSvg('query')}<span>whether life itself needs one</span></div>
              </section>
            </div>
          </div>
        </div>
        ${anyRow ? `<div class="wl-say">${say}</div>` : ''}
      </div>`,
    });
    if (this.root) {
      this.root.dataset.step = String(step);
      this.root.dataset.counted = String(counted);
    }
    this.refit?.();
  }
}
