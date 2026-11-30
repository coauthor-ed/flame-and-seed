/**
 * TapeEditorScene-labelled - blk-l06-04-03-s03 (explain). The four kinds of
 * mutation as four worked cards: the letters before and after, the chain before
 * and after, and what the change did to the protein.
 *
 * Beats (the slide's seven paragraphs, splitSteps() counts 7):
 *   0 Kinds   - a changed letter of the DNA is a mutation, watched here on the
 *               tape; four kinds appear.
 *   1-4 What  - one card per beat (silent, missense, nonsense, frameshift): that
 *               card is ringed and its tag comes out; earlier tags stay.
 *   5 Nails   - silent changes nothing, missense swaps one bead, nonsense stops
 *               the chain, a frameshift scrambles everything after it.
 *   6 Spares  - they happen, and only one in four of them is silent.
 *
 * DomSimulation: a 2x2 board of labelled comparison cards with crisp text, which
 * is the DOM row of docs/simulation-authoring.md section 3. The cards arrive
 * with CSS transitions; there is no frame loop.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { KIND_CARDS, tapeSvg, chainSvg } from './TapeEditorKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
];

/** The bold line, one chip per kind, in the same four colours as the cards. */
const NAILS = [
  { id: 'silent', text: 'silent: nothing' },
  { id: 'missense', text: 'missense: one bead' },
  { id: 'nonsense', text: 'nonsense: it stops' },
  { id: 'frameshift', text: 'frameshift: all after' },
];

function card(k, i) {
  return `<article class="sim-card tl-card" data-kind="${k.id}" style="--i:${i}" aria-label="${esc(k.id)}">
    <h3 class="tl-name">${esc(k.id)}</h3>
    <div class="tl-art">
      ${tapeSvg(k.tape[0], k.tape[1])}
      ${chainSvg(k.beads[0], k.beads[1])}
    </div>
    <p class="tl-tag">${esc(k.tag)}</p>
    <p class="tl-sub">${esc(k.sub)}</p>
  </article>`;
}

const CSS = `
.tl-wrap { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); }
.tl-hint { border-color: var(--sim-accent); }
.sim-ui[data-look="solo"] .tl-hint { visibility: hidden; }
.tl-top { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-3); flex-wrap: wrap; }
.tl-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); }
.sim-dom-root--portrait .tl-cards { grid-template-columns: minmax(0, 1fr); }

.tl-card {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  grid-template-areas: 'name name' 'art art' 'tag sub';
  align-content: start; gap: var(--sim-space-1) var(--sim-space-3);
  padding: var(--sim-space-2) var(--sim-space-3);
  border-left: 6px solid var(--k);
  animation: tl-in 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  animation-delay: calc(var(--i) * 0.16s);
}
.tl-card[data-kind="silent"] { --k: var(--sim-good); }
.tl-card[data-kind="missense"] { --k: var(--sim-series-4); }
.tl-card[data-kind="nonsense"] { --k: var(--sim-bad); }
.tl-card[data-kind="frameshift"] { --k: var(--sim-warning); }
.tl-name {
  grid-area: name; margin: 0 0 var(--sim-space-1);
  font-size: var(--sim-text-lg); font-weight: 800; letter-spacing: 0.02em; color: var(--k);
}
.tl-art { grid-area: art; display: grid; gap: 2px; justify-items: start; }
.tl-tag {
  grid-area: tag; align-self: end; margin: 0;
  padding: var(--sim-space-1) var(--sim-space-2);
  border-radius: var(--sim-radius-pill); background: var(--k); color: var(--sim-bg-deep);
  font-size: var(--sim-text-sm); font-weight: 800; text-align: center;
}
.tl-sub { grid-area: sub; margin: 0; font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }
.sim-ui[data-step="0"] .tl-tag,
.sim-ui[data-step="0"] .tl-sub { visibility: hidden; }
.sim-ui[data-step="1"] .tl-card:not([data-kind="silent"]) :is(.tl-tag, .tl-sub),
.sim-ui[data-step="2"] .tl-card:is([data-kind="nonsense"], [data-kind="frameshift"]) :is(.tl-tag, .tl-sub),
.sim-ui[data-step="3"] .tl-card[data-kind="frameshift"] :is(.tl-tag, .tl-sub) { visibility: hidden; }
.sim-ui:is([data-step="1"], [data-step="2"], [data-step="3"], [data-step="4"]) .tl-card { filter: opacity(0.5); transition: filter 0.3s ease; }
.sim-ui[data-step="1"] .tl-card[data-kind="silent"],
.sim-ui[data-step="2"] .tl-card[data-kind="missense"],
.sim-ui[data-step="3"] .tl-card[data-kind="nonsense"],
.sim-ui[data-step="4"] .tl-card[data-kind="frameshift"] { filter: none; box-shadow: 0 0 0 4px var(--k); }
.sim-ui[data-step="1"] .tl-card[data-kind="silent"] :is(.tl-tag, .tl-sub),
.sim-ui[data-step="2"] .tl-card[data-kind="missense"] :is(.tl-tag, .tl-sub),
.sim-ui[data-step="3"] .tl-card[data-kind="nonsense"] :is(.tl-tag, .tl-sub),
.sim-ui[data-step="4"] .tl-card[data-kind="frameshift"] :is(.tl-tag, .tl-sub) { animation: tl-rise 0.4s ease both; animation-delay: 0.2s; }
.sim-ui[data-replay="1"] .tl-tag, .sim-ui[data-replay="1"] .tl-sub { animation-name: tl-rise-2; }
.sim-ui[data-replay="2"] .tl-tag, .sim-ui[data-replay="2"] .tl-sub { animation-name: tl-rise-3; }

.te-tape, .te-chain { max-width: 100%; height: auto; display: block; }
.te-letter { fill: var(--sim-bg-deep); font: 800 14px var(--sim-font-display); text-anchor: middle; dominant-baseline: middle; }
.te-arrow { fill: none; stroke: var(--sim-label-muted); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.te-bead--dim { opacity: 0.55; }
.te-row-label { fill: var(--sim-label-muted); font: 700 14px var(--sim-font); }
.te-eye { fill: var(--sim-bg-deep); }
.te-aa { fill: var(--sim-bg-deep); font: 800 14px var(--sim-font-display); text-anchor: middle; dominant-baseline: middle; }
.te-stop { fill: var(--sim-bad); }

.tl-sum, .tl-foot { display: none; flex-wrap: wrap; gap: var(--sim-space-2); }
.tl-chip {
  padding: var(--sim-space-1) var(--sim-space-3); border-radius: var(--sim-radius-pill);
  font-size: var(--sim-text-md); font-weight: 800; color: var(--sim-bg-deep); background: var(--k);
  animation: tl-rise 0.4s ease both; animation-delay: calc(var(--i) * 0.12s);
}
.tl-chip[data-kind="silent"] { --k: var(--sim-good); }
.tl-chip[data-kind="missense"] { --k: var(--sim-series-4); }
.tl-chip[data-kind="nonsense"] { --k: var(--sim-bad); }
.tl-chip[data-kind="frameshift"] { --k: var(--sim-warning); }
.tl-foot .tl-chip { background: var(--sim-surface-raised); color: var(--sim-label); }
.tl-foot .tl-chip[data-kind="spares"] { background: var(--sim-good); color: var(--sim-bg-deep); }
.sim-ui[data-step="5"] .tl-sum { display: flex; }
.sim-ui[data-step="6"] .tl-sum, .sim-ui[data-step="6"] .tl-foot { display: flex; }

/* one at a time: each card takes the stage in turn, then the row rests */
.sim-ui[data-look="solo"] .tl-card { animation: tl-spot 1.15s ease both; animation-delay: calc(var(--i) * 1.15s); }
.sim-ui[data-look="solo"][data-replay="1"] .tl-card { animation-name: tl-spot-2; }
.sim-ui[data-look="solo"][data-replay="2"] .tl-card { animation-name: tl-spot-3; }

@keyframes tl-in { from { transform: translateY(14px) scale(0.96); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes tl-rise { from { transform: translateY(8px); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes tl-rise-2 { from { transform: translateY(8px); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes tl-rise-3 { from { transform: translateY(8px); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes tl-spot {
  0% { transform: scale(1); box-shadow: 0 0 0 0 var(--k); }
  12% { transform: scale(1.045); box-shadow: 0 0 0 4px var(--k); }
  80% { transform: scale(1.045); box-shadow: 0 0 0 4px var(--k); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 var(--k); }
}
@keyframes tl-spot-2 {
  0% { transform: scale(1); box-shadow: 0 0 0 0 var(--k); }
  12% { transform: scale(1.045); box-shadow: 0 0 0 4px var(--k); }
  80% { transform: scale(1.045); box-shadow: 0 0 0 4px var(--k); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 var(--k); }
}
@keyframes tl-spot-3 {
  0% { transform: scale(1); box-shadow: 0 0 0 0 var(--k); }
  12% { transform: scale(1.045); box-shadow: 0 0 0 4px var(--k); }
  80% { transform: scale(1.045); box-shadow: 0 0 0 4px var(--k); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 var(--k); }
}
`;

export class TapeEditorSceneLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 430;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Four kinds of change to the letters on the tape, each one a model of a mutation to the DNA. Silent: GCU to GCC, ' +
    'a change of the third letter, names the same bead and the chain is unchanged, and most third-letter changes are ' +
    'like this. Missense: GCU to CAU swaps one bead, alanine for histidine, and what that does to the protein depends ' +
    'on where that bead sits in the fold. Nonsense: UAC to UAA makes a stop codon, so the chain ends early. ' +
    'Frameshift: GCUUAC to CUUACG after one letter is deleted, and every bead after the change is wrong because the ' +
    'ribosome still reads in threes. Of all single-letter changes, only about one in four is silent; the code spares ' +
    'cover those and no more.';

  static CONTROLS = [{ type: 'button', id: 'solo', label: 'One at a time' }];

  constructor(container, config) {
    super(container, config);
    this.mode = 'all';
    this._replay = 0;
  }

  async setup() {
    await super.setup();
    this.render({
      css: CSS,
      rootClass: 'sd-wall',
      html: `<div class="tl-wrap">
        <div class="tl-top">
          <span class="sim-tag">a changed letter of the DNA</span>
          <span class="sim-tag tl-hint">one at a time</span>
        </div>
        <div class="tl-cards">${KIND_CARDS.map(card).join('')}</div>
        <div class="tl-sum">${NAILS.map((n, i) => `<span class="tl-chip" data-kind="${n.id}" style="--i:${i}">${esc(n.text)}</span>`).join('')}</div>
        <div class="tl-foot">
          <span class="tl-chip" style="--i:0">they happen</span>
          <span class="tl-chip" data-kind="spares" style="--i:1">one in four is silent</span>
        </div>
      </div>`,
    });
    this._top = this.root?.querySelector('.tl-top');
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    if (!this._top) return;
    // the 'one at a time' prompt only earns its place once the tags are out
    this._top.dataset.stage = String(step);
    this.refit?.();
  }

  getControlValue(id) { return id === 'solo' ? this.mode : undefined; }

  onControlChange(id) {
    if (id !== 'solo') return;
    this.mode = this.mode === 'solo' ? 'all' : 'solo';
    this._replay = (this._replay + 1) % 3;
    if (this.root) {
      this.root.dataset.look = this.mode;
      this.root.dataset.replay = String(this._replay);
    }
    this.requestUiUpdate?.();
  }
}
