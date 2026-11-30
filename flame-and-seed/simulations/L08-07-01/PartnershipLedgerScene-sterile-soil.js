/**
 * PartnershipLedgerScene-sterile-soil - blk-l08-07-01-s05 (what-if). Kabir's
 * sterile-soil moong beside the same moong with the bacteria added, eight
 * weeks later. The dial is the one thing the slide says to turn: a nitrogen
 * sack for the row that has no rhizobia. Off, the two rows are as different as
 * the partnership makes them; on, the pale row catches up - and the tag under
 * it says what it cost, which is the point of the whole what this nails.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - both rows pale, the bacteria only just added to row 2, and the
 *             question the learner must commit to first. Every control hidden.
 *   1 run   - the "Nitrogen fertiliser" dial, and eight weeks. Off: 16 cm and
 *             2 pods against 42 cm and 16 pods. On: the pale row catches up to
 *             40 cm and 15 pods, and pays a sack of fertiliser for it.
 *   2 nails  - the same two rows, the dial still live, and what the partnership
 *             is worth per field.
 *
 * DomSimulation: two trays of seedlings that grow, colour and set pods, plus a
 * drawn dial. Every move is a CSS transition or a one-shot keyframe, so there
 * is no frame loop and the scene comes to rest by itself.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';
import { seedlingSvg, PART_ART_CSS, tickMark } from './PartnershipKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

/** Eight weeks, in the scene's own numbers. The sterile row never gets a
 *  rhizobium; the other two are the same plant with nitrogen from two places. */
const ROWS = {
  bare: { name: 'sterile soil', note: 'no rhizobia',
    off: { cm: 16, pods: 2, pale: true, tag: 'no nitrogen', tagBg: 'var(--sim-bad)', cost: 'nothing' },
    on: { cm: 40, pods: 15, pale: false, tag: 'fertiliser', tagBg: 'var(--sim-warning)', cost: 'a sack of fertiliser' } },
  fixed: { name: 'sterile soil + rhizobia', note: 'bacteria added',
    off: { cm: 42, pods: 16, pale: false, tag: 'from the air', tagBg: 'var(--sim-good)', cost: 'sugar to the bacteria' },
    on: { cm: 42, pods: 16, pale: false, tag: 'from the air', tagBg: 'var(--sim-good)', cost: 'sugar to the bacteria' } },
};

const DIAL = `<svg class="ss-dialart" viewBox="0 0 120 74" aria-hidden="true">
  <path class="ss-arc" d="M14 62 A46 46 0 0 1 106 62" fill="none"/>
  <g class="ss-needle"><path class="ss-needle-line" d="M60 60 L60 22" fill="none"/>
    <circle class="ss-pin" cx="60" cy="22" r="5"/></g>
  <circle class="ss-hub" cx="60" cy="62" r="7"/>
  <text class="ss-dial-lab" x="10" y="72">OFF</text>
  <text class="ss-dial-lab" x="110" y="72">ON</text>
</svg>`;

const CSS = STORY_DOM_CSS + PART_ART_CSS + `
.ss { display: flex; flex-direction: column; gap: var(--sim-space-3); }
.ss-head { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-3); flex-wrap: wrap; }
.ss-title { margin: 0; font-size: var(--sim-text-xl); font-weight: 800; line-height: 1.15; }
.ss-q { display: inline-flex; align-items: center; padding: 4px var(--sim-space-3);
  border-radius: var(--sim-radius-pill); background: var(--sim-accent); color: var(--sim-bg-deep);
  font-size: var(--sim-text-md); font-weight: 800; animation: ss-pulse 1.4s ease-in-out 2; }
@keyframes ss-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }

/* the dial */
.ss-dialwrap { display: flex; align-items: center; gap: var(--sim-space-3); padding: var(--sim-space-2) var(--sim-space-4);
  border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); }
.ss-dialart { width: 132px; height: 82px; flex: none; }
.ss-arc { stroke: var(--sim-track); stroke-width: 8; stroke-linecap: round; }
.ss-needle { transform-box: fill-box; transform-origin: 50% 100%;
  transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1); }
.sim-ui[data-mode="on"] .ss-needle { transform: rotate(52deg); }
.sim-ui[data-mode="off"] .ss-needle { transform: rotate(-52deg); }
.ss-needle-line { stroke: var(--sim-series-8); stroke-width: 5; stroke-linecap: round; }
.ss-hub { fill: var(--sim-series-8); }
.ss-pin { fill: var(--sim-label); }
.ss-dial-lab { fill: var(--sim-label-muted); font: 800 var(--sim-text-sm) var(--sim-font); text-anchor: middle; }
.ss-dialword { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ss-dialname { font-size: var(--sim-text-lg); font-weight: 800; }
.ss-hint { display: inline-flex; align-items: center; padding: 3px var(--sim-space-3);
  border-radius: var(--sim-radius-pill); background: var(--sim-accent); color: var(--sim-bg-deep);
  font-size: var(--sim-text-sm); font-weight: 800; animation: ss-pulse 1.4s ease-in-out 2; }

/* the two rows */
.ss-rows { display: flex; flex-direction: column; gap: var(--sim-space-3); }
.ss-row {
  display: grid; grid-template-columns: minmax(0, 1fr) 132px; gap: var(--sim-space-2) var(--sim-space-3);
  align-items: center; padding: var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); min-width: 0; }
.ss-rowhead { display: flex; align-items: baseline; gap: var(--sim-space-2); flex-wrap: wrap; grid-column: 1; }
.ss-rowname { font-size: var(--sim-text-lg); font-weight: 800; line-height: 1.15; }
.ss-tray { grid-column: 1; display: flex; align-items: flex-end; gap: var(--sim-space-2);
  padding: var(--sim-space-2) var(--sim-space-3) 0; border-radius: var(--sim-radius-sm);
  background: linear-gradient(color-mix(in oklab, var(--sim-waste) 72%, var(--sim-glucose)) 0 100%) bottom / 100% 28% no-repeat;
  box-shadow: inset 0 -3px 0 color-mix(in oklab, var(--sim-waste) 70%, var(--sim-bg-deep)); }
.ss-tray .pk-seedling { width: 56px; transform: scale(0.5); transform-origin: bottom center;
  transition: transform 1.5s cubic-bezier(0.22, 0.9, 0.3, 1); }
.ss-tray .pk-seedling:nth-child(2) { transition-delay: 0.18s; }
.ss-tray .pk-seedling:nth-child(3) { transition-delay: 0.36s; }
.sim-ui[data-run="1"] .ss-tray .pk-seedling { transform: scale(1); }
.ss-readout { grid-column: 2; grid-row: 1 / span 2; display: flex; flex-direction: column; gap: 4px;
  align-items: flex-end; }
.ss-cm { font-family: var(--sim-font-display); font-size: var(--sim-text-2xl); font-weight: 800; line-height: 1;
  opacity: 0; transition: opacity 0.4s ease 1.1s; }
.sim-ui[data-run="1"] .ss-cm { opacity: 1; }
.ss-tag { display: inline-flex; align-items: center; padding: 3px var(--sim-space-2);
  border-radius: var(--sim-radius-pill); color: var(--sim-bg-deep);
  font-size: var(--sim-text-sm); font-weight: 800; }
.ss-pods { display: flex; gap: 3px; flex-wrap: wrap; justify-content: flex-end; max-width: 128px; }
.ss-pod { width: 9px; height: 13px; border-radius: 5px 5px 4px 4px; background: var(--sim-glucose);
  opacity: 0; transform: scale(0.4); transition: opacity 0.3s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
.sim-ui[data-run="1"] .ss-pod { opacity: 1; transform: scale(1); transition-delay: calc(0.9s + var(--i) * 0.05s); }
.sim-ui[data-run="1"] .ss-tag { animation: ss-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) 0.5s both; }
@keyframes ss-pop { from { opacity: 0; transform: scale(0.7); } to { opacity: 1; transform: scale(1); } }
.ss-cost { grid-column: 1 / span 2; display: flex; align-items: center; gap: 5px; flex-wrap: wrap;
  font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }
.ss-cost b { color: var(--sim-label); }
.sim-ui[data-step="0"] .ss-readout,
.sim-ui[data-step="0"] .ss-cost { visibility: hidden; }

/* the nails */
.ss-takes { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); }
.ss-take { padding: 4px var(--sim-space-3); border-radius: var(--sim-radius-pill);
  background: var(--sim-accent); color: var(--sim-bg-deep); font-size: var(--sim-text-md); font-weight: 800; }
.sim-ui[data-step="2"] .ss-take { animation: ss-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  animation-delay: calc(var(--i) * 0.18s); }
.sim-dom-root--portrait .ss-row { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .ss-readout { grid-column: 1; grid-row: auto; align-items: flex-start; }
.sim-dom-root--portrait .ss-pods { justify-content: flex-start; }
`;

/** A row: its name, its three seedlings, and what it reached in eight weeks. */
function rowHtml(key, cells) {
  const pods = Array.from({ length: cells.pods }, (_, i) => `<i class="ss-pod" style="--i:${i}"></i>`).join('');
  return `<div class="ss-row" data-row="${key}">
    <span class="ss-rowhead"><b class="ss-rowname">${esc(ROWS[key].name)}</b>
      <span class="sim-tag">${esc(ROWS[key].note)}</span></span>
    <span class="ss-tray">${seedlingSvg({ pale: cells.pale })}${seedlingSvg({ pale: cells.pale })}${seedlingSvg({ pale: cells.pale })}</span>
    <span class="ss-readout">
      <span class="ss-cm">${cells.cm} cm</span>
      <span class="ss-tag" style="background:${cells.tagBg}">${esc(cells.tag)}</span>
      <span class="ss-pods" role="img" aria-label="${cells.pods} pods">${pods}</span>
    </span>
    <span class="ss-cost">${tickMark()} it paid: <b>${esc(cells.cost)}</b></span>
  </div>`;
}

export class PartnershipLedgerSceneSterileSoil extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 560;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static MIN_SCALE = 0.7;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two rows of moong in sterile soil, eight weeks. Without rhizobia the row is small, yellow and short of '
    + 'nitrogen, with two pods; with rhizobia it is dark green, 42 centimetres tall and heavy with 16 pods. Add a '
    + 'nitrogen sack to the first row and it catches up, which is what the partnership was worth.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Nitrogen fertiliser: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Nitrogen fertiliser: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run the eight weeks again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._last = 'off';
  }

  /** Nothing has happened on the setup beat, so BOTH rows are still pale: the
   *  second row's bacteria have been added but have not reached the plant yet.
   *  That is the whole question the slide makes the learner commit to. */
  get _cells() {
    const on = this.mode === 'on';
    const c = { bare: on ? ROWS.bare.on : ROWS.bare.off, fixed: ROWS.fixed.off };
    if ((this.stepIndex ?? 0) === 0) c.fixed = { ...ROWS.fixed.off, pale: true, pods: 0 };
    return c;
  }

  async setup() {
    await super.setup();
    this.render({ css: CSS, rootClass: 'sd-wall ss-dom-root', html: '<div class="ss-slot"></div>' });
    this._el = this.root?.querySelector?.('.ss-slot') ?? null;
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    if (!this._el) return;
    const c = this._cells;
    const head = step === 0
      ? `<span class="ss-q">predict: the two rows after eight weeks?</span>`
      : `<span class="sim-tag sim-tag--accent">eight weeks</span>`;
    const dial = step === 0 ? '' : `<div class="ss-dialwrap">${DIAL}
      <span class="ss-dialword">
        <span class="ss-dialname">Nitrogen for row 1</span>
        ${this._dialled
          ? `<span class="sim-tag">${this.mode === 'on' ? 'a sack of fertiliser' : 'nothing added'}</span>`
          : '<span class="ss-hint">turn the dial</span>'}
      </span></div>`;
    const takes = step === 2
      ? `<div class="ss-takes">
          <span class="ss-take" style="--i:0">about a sack of fertiliser per field</span>
          <span class="ss-take" style="--i:1">not a curiosity</span>
          <span class="ss-take" style="--i:2">how a legume lives</span></div>`
      : '';
    this._el.innerHTML = `<div class="ss">
      <div class="ss-head"><h3 class="ss-title">Kabir's two rows</h3>${head}</div>
      ${dial}
      <div class="ss-rows">${rowHtml('bare', c.bare)}${rowHtml('fixed', c.fixed)}</div>
      ${takes}
    </div>`;
    this.root?.setAttribute?.('data-mode', this.mode);
    // the nails beat keeps the result on screen, even if the learner walked
    // straight to it without turning the dial on the run beat
    if (step === 2 && this.root?.getAttribute?.('data-run') !== '1') this.root?.setAttribute?.('data-run', '1');
    this.requestUiUpdate?.();
    this.refit?.();
  }

  // -- controls --------------------------------------------------------------

  isControlHidden() { return (this.stepIndex ?? 0) === 0; }

  onControlChange(id) {
    if (this.isControlHidden(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this.onStep(this.stepIndex ?? 0);
    } else if (id === 'again') {
      this._dialled = true;
      this.onStep(this.stepIndex ?? 0);
    } else return;
    this._grow();
    this.requestUiUpdate?.();
  }

  /** Eight weeks: empty trays first, then the plants arrive, then the burst. */
  _grow() {
    this.root?.setAttribute?.('data-run', '0');
    this._last = this.mode;
    this.startDwellTimer?.(220, () => {
      this.root?.setAttribute?.('data-run', '1');
      this.startDwellTimer?.(2000, () => {
        if (this._last === 'on' && this.mode === 'on') burst(this.root, 30);
      });
    });
  }
}
