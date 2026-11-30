/**
 * GlycolysisPipelineScene (preset: no-nad-labelled) - blk-l05-06-04-s04
 * (explain). Glycolysis fills its NAD+ buckets and cannot empty them, so the
 * board shows the same eight buckets three times: filled by the pipeline and
 * left full, handed over to the staircase when there is air, and handed onto
 * pyruvate itself when there is not.
 *
 * Beats (splitSteps() counts 4, one per paragraph):
 *   0 Fills  - the ten wheels with step six called out, and the buckets filling
 *              one by one until they are all full and the pipeline stops.
 *   1 Air    - the power plant: the staircase takes the electrons off NADH and
 *              the buckets come back empty, and that is where most of the
 *              thirty coins are made.
 *   2 No air - no staircase to empty into, so the electrons land on pyruvate
 *              itself, just to get the buckets back: dahi, idli batter, a
 *              sprinting calf muscle.
 *   3 Nails  - the two-column takeaway: with air the power plant, without air
 *              the cell improvises.
 *
 * DomSimulation, not canvas: this beat is a board of labelled panels, a strip
 * of bucket pips that fill and empty, and a takeaway. The moves are CSS
 * transitions keyed on data-step and data-full, so there is no frame loop. The
 * one live control replays the key moment on whichever beat is showing.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';
import { wheelStripSvg, beanSvg, staircaseSvg, pyruvateSvg, bucketSvg } from './GlycolysisKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_FILLS = 0, S_AIR = 1, S_NOAIR = 2, S_NAILS = 3;

/** How many buckets the strip carries, and how long each tick takes. */
const PIPS = 8;
const FILL_MS = 300;
const DRAIN_MS = 300;

/** What each beat's run does once the strip is full. */
const AFTER = {
  0: { drain: false, note: 'all full: step 6 waits' },
  1: { drain: true, note: 'handed to the staircase' },
  2: { drain: true, note: 'onto pyruvate itself' },
  3: { drain: true, note: 'something else must empty them' },
};

const CSS = STORY_DOM_CSS + `
.gn { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); }
.gn-head { display: flex; align-items: center; gap: var(--sim-space-3); flex-wrap: wrap; }
.gn-title { font-weight: 800; font-size: var(--sim-text-lg); }
.gn-count { font-weight: 800; font-size: var(--sim-text-md); }

.gn-pips { display: flex; gap: var(--sim-space-2); align-items: flex-end; flex-wrap: wrap; }
.gn-pip { width: 30px; height: 34px; border-radius: 6px 6px 9px 9px;
  background: color-mix(in oklab, var(--sim-stroke) 45%, var(--sim-bg-surface));
  border-top: 5px solid color-mix(in oklab, var(--sim-stroke) 75%, var(--sim-bg-deep));
  transition: background 0.25s ease, border-color 0.25s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
.gn[data-full="1"] .gn-pip:nth-child(-n+1),
.gn[data-full="2"] .gn-pip:nth-child(-n+2),
.gn[data-full="3"] .gn-pip:nth-child(-n+3),
.gn[data-full="4"] .gn-pip:nth-child(-n+4),
.gn[data-full="5"] .gn-pip:nth-child(-n+5),
.gn[data-full="6"] .gn-pip:nth-child(-n+6),
.gn[data-full="7"] .gn-pip:nth-child(-n+7),
.gn[data-full="8"] .gn-pip:nth-child(-n+8) {
  background: var(--sim-series-4); border-top-color: color-mix(in oklab, var(--sim-label) 45%, var(--sim-series-4));
  transform: translateY(-4px); }
.gn-pips--drain .gn-pip { transition-duration: 0.5s; }

.gn-panels { display: flex; flex-direction: column; gap: var(--sim-space-3); }
.gn-panel { display: none; }
.sim-ui[data-step="0"] .gn-panel--fills,
.sim-ui[data-step="1"] .gn-panel--air,
.sim-ui[data-step="2"] .gn-panel--noair,
.sim-ui[data-step="3"] .gn-panel--nails { display: flex; flex-direction: column; gap: var(--sim-space-3); }

.gn-strip { width: 100%; height: auto; display: block; }
.gn-flow { display: flex; align-items: center; justify-content: center; gap: var(--sim-space-4); flex-wrap: wrap; }
.gn-flow__item { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-1); }
.gn-flow__art { width: 100%; height: auto; display: block; }
.gn-flow__art--bean { width: 108px; }
.gn-flow__art--stair { width: 210px; }
.gn-flow__art--pyruvate { width: 190px; }
.gn-flow__arrow { font-family: var(--sim-font-display); font-size: var(--sim-text-2xl); font-weight: 800; color: var(--sim-label-muted); }
.gn-cap { font-weight: 700; font-size: var(--sim-text-sm); color: var(--sim-label-muted); text-align: center; }
.gn-key { width: 24px; height: 24px; flex: 0 0 auto; }

.gn-chips { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); }
.gn-chip { display: none; font-size: var(--sim-text-md); font-weight: 800;
  padding: var(--sim-space-1) var(--sim-space-3); border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-surface); border: var(--sim-border); }
.gn-chip--on { display: inline-block; animation: gn-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.gn-chip--good { background: var(--sim-good); color: var(--sim-bg-deep); border-color: var(--sim-good); }
.gn-chip--bad { background: var(--sim-bad); color: var(--sim-bg-deep); border-color: var(--sim-bad); }
.gn-chip--warn { background: var(--sim-warning); color: var(--sim-bg-deep); border-color: var(--sim-warning); }
.gn-chip--key { background: var(--sim-accent); color: var(--sim-bg-deep); border-color: var(--sim-accent);
  font-size: var(--sim-text-lg); padding: var(--sim-space-2) var(--sim-space-3); }

.gn-hint { border-color: var(--sim-accent); animation: gn-bob 1.2s ease-in-out infinite; }
.sim-ui[data-ran="1"] .gn-hint { display: none; }
.gn-note { display: none; }
.sim-ui[data-note="1"] .gn-note { display: inline-block; animation: gn-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.sim-ui[data-note="bad"] .gn-note { background: var(--sim-bad); color: var(--sim-bg-deep); border-color: var(--sim-bad); }
.sim-ui[data-note="good"] .gn-note { background: var(--sim-good); color: var(--sim-bg-deep); border-color: var(--sim-good); }

.sim-dom-root--portrait .gn-flow__arrow { transform: rotate(90deg); }
.gn-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); }
.sim-dom-root--portrait .gn-cols { grid-template-columns: minmax(0, 1fr); }
.gn-col { display: flex; flex-direction: column; gap: var(--sim-space-2); align-items: flex-start; }
.gn-col[data-kind="air"] { border-color: var(--sim-good); }
.gn-col[data-kind="noair"] { border-color: var(--sim-warning); }
.gn-col h3 { margin: 0; font-size: var(--sim-text-lg); font-weight: 800; }
.gn-col[data-kind="air"] h3 { color: var(--sim-good); }
.gn-col[data-kind="noair"] h3 { color: var(--sim-warning); }
.gn-col p { margin: 0; font-weight: 700; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }

.gn-rule { font-size: var(--sim-text-lg); font-weight: 800; line-height: 1.35; }
.gn-things { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); }

@keyframes gn-pop { from { transform: scale(0.3); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes gn-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
`;

export class GlycolysisPipelineSceneNoNadLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 560;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 940;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Glycolysis fills its NAD+ buckets and cannot empty them, so the pipeline needs them emptied as fast as it fills ' +
    'them or it stops at the filling step, which is step six. Eight buckets fill one after another and, with nothing ' +
    'to empty them, the pipeline stops there. In a cell with oxygen the power plant empties them: NADH hands its ' +
    'electrons to the staircase, which hands them down to oxygen, and empty NAD+ comes back. That is where most of ' +
    'the thirty coins are made. In a cell without oxygen there is no staircase to empty into, so the cell dumps the ' +
    'electrons onto pyruvate itself just to get its buckets back, which is what dahi, idli batter and a sprinting ' +
    'calf muscle have in common. Glycolysis fills buckets and cannot empty them: with air the power plant empties ' +
    'them, and without air the cell improvises.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Fill the buckets again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._full = 0;        // how many pips are lit
    this._draining = false;
    this._ran = false;     // the learner has pressed the control at least once
    this._note = '';       // the note this beat's run ends on
    this._cheered = false;
  }

  async setup() {
    await super.setup();
    this._paint();
    this.onStep(this.stepIndex ?? 0);
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden() { return false; }

  onControlChange(id) {
    if (this.isControlHidden(id)) return;
    if (id === 'run') this._cycle();
    this._paint();
    this.requestUiUpdate?.();
  }

  /** Fill the strip one pip at a time, then empty it again if this beat empties it. */
  _cycle() {
    this._full = 0;
    this._draining = false;
    this._note = '';
    this._ran = true;
    this._cheered = false;
    this._step(0);
  }

  _step(n) {
    const beat = this.stepIndex ?? 0;
    const plan = AFTER[beat] ?? AFTER[0];
    if (n <= PIPS) {
      this._full = n;
      if (n > 0) this.startDwellTimer(FILL_MS, () => this._step(n + 1));
      else if (plan.drain) this.startDwellTimer(DRAIN_MS, () => this._step(PIPS + 1));
      return;
    }
    if (plan.drain) {
      if (this._full > 0) {
        this._full -= 1;
        this._draining = true;
        this.startDwellTimer(DRAIN_MS, () => this._step(n));
        return;
      }
      this._draining = false;
    }
    this._note = plan.note;
    this._paint();
    if (beat === S_NAILS && !this._cheered) {
      this._cheered = true;
      burst(this.root, 30);
    }
  }

  onStep(step) {
    // a fresh beat always replays its own moment, so the strip is never left
    // showing another beat's state
    this._full = 0;
    this._draining = false;
    this._note = '';
    this._paint();
    this._cycle();
    this.refit?.();
  }

  // -- Board ---------------------------------------------------------------------

  _paint() {
    const step = this.stepIndex ?? 0;
    const full = this._full;
    this.render({
      css: CSS,
      rootClass: 'sd-wall',
      html: `<div class="gn">
        <div class="gn-head">
          <span class="gn-title">NAD+ buckets</span>
          <span class="gn-count">empty ${PIPS - full} / full ${full}</span>
          <span class="sim-tag gn-chip gn-chip--on gn-chip--key gn-hint">fill the buckets</span>
          <span class="gn-chip gn-chip--on gn-note" data-kind="note">${esc(this._note)}</span>
        </div>
        <div class="gn-pips${this._draining ? ' gn-pips--drain' : ''}">
          ${Array.from({ length: PIPS }, () => '<span class="gn-pip"></span>').join('')}
        </div>
        <div class="gn-panels">
          <div class="gn-panel gn-panel--fills">
            <div class="gn-chips">
              ${chip('fills', 'fills them')}
              ${chip('plain', 'cannot empty them')}
              ${chip('bad', 'step 6 waits')}
            </div>
            <section class="sim-card">${wheelStripSvg(5)}</section>
            <div class="gn-chips">${chip('plain', 'one pip is one NAD+')}</div>
          </div>
          <div class="gn-panel gn-panel--air">
            <div class="gn-chips">
              ${chip('good', 'NADH hands the electrons over')}
              ${chip('good', 'NAD+ comes back empty')}
              ${chip('warn', 'most of the 30 coins')}
            </div>
            <section class="sim-card">
              <div class="gn-flow">
                <div class="gn-flow__item">
                  <span class="gn-flow__art gn-flow__art--bean">${beanSvg()}</span>
                  <span class="gn-cap">the power plant</span>
                </div>
                <span class="gn-flow__arrow">&#8594;</span>
                <div class="gn-flow__item">
                  <span class="gn-flow__art gn-flow__art--stair">${staircaseSvg()}</span>
                  <span class="gn-cap">the staircase, down to oxygen</span>
                </div>
              </div>
            </section>
          </div>
          <div class="gn-panel gn-panel--noair">
            <div class="gn-chips">
              ${chip('warn', 'no staircase')}
              ${chip('warn', 'onto pyruvate itself')}
            </div>
            <section class="sim-card">
              <div class="gn-flow">
                <div class="gn-flow__item">
                  <span class="gn-flow__art gn-flow__art--pyruvate">${pyruvateSvg()}</span>
                  <span class="gn-cap">NADH hands them onto pyruvate</span>
                </div>
              </div>
            </section>
            <div class="gn-things">
              ${chip('plain', 'dahi')}
              ${chip('plain', 'idli batter')}
              ${chip('plain', 'a sprinting calf muscle')}
            </div>
          </div>
          <div class="gn-panel gn-panel--nails">
            <p class="gn-rule">Glycolysis fills buckets and cannot empty them.</p>
            <div class="gn-cols">
              <section class="sim-card gn-col" data-kind="air">
                <h3>with air</h3>
                <p>the power plant empties them, down the staircase to oxygen</p>
                <div class="gn-chips">${chip('good', 'most of the 30 coins')}</div>
              </section>
              <section class="sim-card gn-col" data-kind="noair">
                <h3>without air</h3>
                <p>no staircase, so the cell dumps them onto pyruvate</p>
                <div class="gn-chips">${chip('warn', 'the cell improvises')}</div>
              </section>
            </div>
          </div>
        </div>
        <div class="gn-chips">
          ${bucketKey('empty NAD+')}
          ${bucketKey('full: NADH', true)}
        </div>
      </div>`,
    });
    if (this.root) {
      this.root.dataset.step = String(step);
      this.root.dataset.full = String(full);
      this.root.dataset.ran = this._ran ? '1' : '0';
      this.root.dataset.note = this._note
        ? (this._note.indexOf('step 6') >= 0 ? 'bad' : 'good')
        : '0';
      this.root.dataset.col = ['fills', 'air', 'noair', 'nails'][step] ?? 'fills';
    }
    this.refit?.();
  }
}

/** A board chip. kind: 'plain' | 'good' | 'bad' | 'warn'. */
function chip(kind, text) {
  const extra = kind === 'plain' ? '' : ` gn-chip--${kind}`;
  return `<span class="gn-chip gn-chip--on${extra}">${esc(text)}</span>`;
}

/** The key under the strip: what an empty bucket and a full one look like. */
function bucketKey(text, full) {
  return `<span class="gn-chip gn-chip--on" style="display:inline-flex;align-items:center;gap:var(--sim-space-2)">`
    + `<span class="gn-flow__art gn-key">${bucketSvg(full)}</span>${esc(text)}</span>`;
}
