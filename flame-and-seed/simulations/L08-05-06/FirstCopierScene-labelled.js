/**
 * FirstCopierScene-labelled - blk-l08-05-06-s03 (explain). The summary slide's
 * four paragraphs as four boards: the three things set side by side and the two
 * jobs only RNA can do; the hypothesis as the six things that had to happen, on
 * a pool of forty copiers that really re-sorts; the evidence for and the
 * evidence against, kept apart; and the three words the slide ends on.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Kinds  - DNA the tape, protein the machine, RNA the one that does a
 *              little of both, each marked for "carries a message" and
 *              "folds into a tool". Tap the one with a tick in both rows.
 *   1 World  - the hypothesis, six steps, and a pool of forty copiers: with
 *              copying errors off nothing varies, and with them on the quick,
 *              sure fold takes two-thirds of the pool.
 *   2 Proof  - the evidence for and the evidence against, in two columns, never
 *              mixed, with the honest tag that this is one of several ideas.
 *   3 Verdict- a hypothesis; supported, not proven, not the only idea.
 *
 * DomSimulation: three comparison cards, a stepped ladder, an evidence table
 * and a verdict row are cards and columns, so the moves are CSS transitions and
 * there is no frame loop (S5). One live control per beat: which kind does both,
 * the copy-errors dial, and a replay.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';
import {
  TICK_SVG, CROSS_SVG, KINDS, JOBS, STEPS, POOL_DECK, POOL_REST,
  EVIDENCE, ONE_OF_SEVERAL, VERDICTS,
} from './FirstCopierKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_KINDS = 0, S_WORLD = 1, S_PROOF = 2, S_VERDICT = 3;

const CSS = STORY_DOM_CSS + `
.fc { display: flex; flex-direction: column; gap: var(--sim-space-4); padding: var(--sim-space-4); }
.fc-beat { display: none; flex-direction: column; align-items: stretch; gap: var(--sim-space-3); }
.sim-ui[data-step="0"] .fc-beat--kinds,
.sim-ui[data-step="1"] .fc-beat--world,
.sim-ui[data-step="2"] .fc-beat--proof,
.sim-ui[data-step="3"] .fc-beat--verdict { display: flex; }
.fc-head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sim-space-3); }
.fc-title { margin: 0; font-weight: 800; font-size: var(--sim-text-xl); color: var(--sim-label); }
.fc-tag { font-weight: 800; font-size: var(--sim-text-sm); color: var(--sim-bg-deep);
  background: var(--sim-accent); border-radius: var(--sim-radius-pill);
  padding: var(--sim-space-1) var(--sim-space-3); }

/* beat 0: the three kinds, and the two jobs */
.fc-kinds { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-3); }
.fc-kind { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2);
  padding: var(--sim-space-3); border-radius: var(--sim-radius-lg);
  background: var(--sim-bg-surface); border: 3px solid transparent;
  box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-bg-deep) 55%, transparent);
  transition: border-color 0.35s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); }
.fc-kind svg { width: 44px; height: 62px; }
.fc-name { margin: 0; font-weight: 800; font-size: var(--sim-text-lg); color: var(--sim-label); }
.fc-jobs { display: flex; flex-direction: column; gap: var(--sim-space-1); width: 100%; }
.fc-job { display: flex; align-items: center; gap: var(--sim-space-2);
  font-weight: 700; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.fc-mark { display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%;
  flex: 0 0 24px; }
.fc-mark svg { width: 15px; height: 15px; }
.fc-mark--yes { background: color-mix(in oklab, var(--sim-good) 30%, var(--sim-bg-surface)); color: var(--sim-good); }
.fc-mark--no { background: color-mix(in oklab, var(--sim-bad) 26%, var(--sim-bg-surface)); color: var(--sim-bad); }
.fc-last { margin: 0; font-weight: 800; font-size: var(--sim-text-sm); text-align: center;
  color: var(--sim-label); background: var(--sim-surface-raised); border-radius: var(--sim-radius-pill);
  padding: var(--sim-space-1) var(--sim-space-2); }
.fc-kind--lit { border-color: var(--sim-good); transform: translateY(-5px); }
.fc-kind--lit .fc-last { background: var(--sim-good); color: var(--sim-bg-deep); }
.fc-ask { margin: 0; text-align: center; font-weight: 800; font-size: var(--sim-text-md);
  color: var(--sim-bg-deep); background: var(--sim-accent); align-self: center;
  border-radius: var(--sim-radius-pill); padding: var(--sim-space-2) var(--sim-space-4);
  transition: background 0.3s ease, color 0.3s ease; }
.fc-ask--done { background: var(--sim-good); }

/* beat 1: the hypothesis ladder and the live pool */
.fc-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-2); }
.fc-step { display: flex; align-items: center; gap: var(--sim-space-2); padding: var(--sim-space-2) var(--sim-space-3);
  border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label);
  font-weight: 800; font-size: var(--sim-text-sm); opacity: 0; transform: translateY(10px);
  transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
    background 0.3s ease, color 0.3s ease;
  transition-delay: calc(0.15s + var(--i, 0) * 0.16s); }
.fc-step b { display: grid; place-items: center; width: 24px; height: 24px; flex: 0 0 24px;
  border-radius: 50%; background: var(--sim-surface-raised); color: var(--sim-label); }
.fc-step--on { background: var(--sim-accent); color: var(--sim-bg-deep); }
.fc-step--on b { background: var(--sim-bg-deep); color: var(--sim-accent); }
.sim-ui[data-step="1"] .fc-step { opacity: 1; transform: none; }

.fc-pool { display: grid; grid-template-columns: repeat(10, 28px); justify-content: center;
  gap: 6px; padding: var(--sim-space-3); border-radius: var(--sim-radius-lg);
  background: var(--sim-bg-surface); }
.fc-cell { display: block; width: 28px; height: 28px; color: var(--sim-series-2);
  filter: drop-shadow(0 2px 0 color-mix(in oklab, var(--sim-bg-deep) 45%, transparent));
  transition: color 0.5s ease; }
.fc-cell svg { display: block; width: 28px; height: 28px; }
.fc-cell[data-fold="quick"] { color: var(--sim-series-1); }
.fc-cell[data-fold="wild"] { color: var(--sim-series-6); }
.fc-cell[data-fold="plain"] { color: var(--sim-series-2); }
.fc-cell[data-fold="careful"] { color: var(--sim-series-3); }
.fc-cell[data-fold="slow"] { color: var(--sim-series-5); }
.sim-ui[data-step="1"][data-errors="1"] .fc-cell { animation: fc-sort 0.8s ease both;
  animation-delay: calc(var(--i, 0) * 0.014s); }
@keyframes fc-sort { from { transform: scale(0.35) rotate(-14deg); } to { transform: none; } }
.fc-read { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--sim-space-2); }
.fc-pill { font-weight: 800; font-size: var(--sim-text-sm); color: var(--sim-bg-deep);
  background: var(--sim-good); border-radius: var(--sim-radius-pill);
  padding: var(--sim-space-1) var(--sim-space-3); }
.fc-pill--mute { background: var(--sim-warning); }
.fc-pill[data-read="win"] { display: none; }
.sim-ui[data-step="1"][data-errors="1"] .fc-pill[data-read="pool"] { display: none; }
.sim-ui[data-step="1"][data-errors="1"] .fc-pill[data-read="win"] { display: inline-block; }

/* beat 2: the evidence, kept apart */
.fc-ev { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); }
.fc-col { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-3);
  border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface);
  border: 3px solid color-mix(in oklab, var(--sim-bg-deep) 40%, transparent); }
.fc-col--for { border-color: var(--sim-good); }
.fc-col--against { border-color: var(--sim-warning); }
.fc-col h3 { margin: 0; font-weight: 800; font-size: var(--sim-text-md); color: var(--sim-label); }
.fc-row { display: flex; align-items: center; gap: var(--sim-space-2); padding: var(--sim-space-2);
  border-radius: var(--sim-radius-md); background: var(--sim-surface-raised);
  font-weight: 700; font-size: var(--sim-text-sm); color: var(--sim-label);
  opacity: 0; transform: translateX(-8px);
  transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
  transition-delay: calc(0.2s + var(--i, 0) * 0.16s); }
.sim-ui[data-step="2"] .fc-row { opacity: 1; transform: none; }
.fc-foot { margin: 0; text-align: center; font-weight: 800; font-size: var(--sim-text-md);
  color: var(--sim-bg-deep); background: var(--sim-label-muted); border-radius: var(--sim-radius-pill);
  padding: var(--sim-space-2) var(--sim-space-4); align-self: center;
  opacity: 0; transition: opacity 0.4s ease 1.1s; }
.sim-ui[data-step="2"] .fc-foot { opacity: 1; }

/* beat 3: the three words the slide ends on */
.fc-verdicts { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--sim-space-3); }
.fc-verdict { display: flex; align-items: center; gap: var(--sim-space-2);
  padding: var(--sim-space-3) var(--sim-space-4); border-radius: var(--sim-radius-pill);
  font-weight: 800; font-size: var(--sim-text-lg); opacity: 0; transform: scale(0.7);
  transition: opacity 0.4s ease, transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
  transition-delay: calc(0.25s + var(--i, 0) * 0.28s); }
.sim-ui[data-step="3"] .fc-verdict { opacity: 1; transform: none; }
.fc-verdict--yes { background: var(--sim-good); color: var(--sim-bg-deep); }
.fc-verdict--warn { background: var(--sim-warning); color: var(--sim-bg-deep); }
.fc-verdict--mute { background: var(--sim-label-muted); color: var(--sim-bg-deep); }
.fc-verdict .fc-mark { background: color-mix(in oklab, var(--sim-bg-deep) 18%, transparent); color: var(--sim-bg-deep); }
.fc-lead { margin: 0; text-align: center; font-weight: 800; font-size: var(--sim-text-md);
  color: var(--sim-bg-deep); background: var(--sim-accent); align-self: center;
  border-radius: var(--sim-radius-pill); padding: var(--sim-space-2) var(--sim-space-4);
  opacity: 0; transition: opacity 0.4s ease; }
.sim-ui[data-step="3"] .fc-lead { opacity: 1; transition-delay: 0.1s; }

.sim-dom-root--portrait .fc-kinds,
.sim-dom-root--portrait .fc-steps,
.sim-dom-root--portrait .fc-ev { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .fc-pool { grid-template-columns: repeat(8, 28px); }
`;

/** The little copier in the pool strip: a fold, a pocket, two eyes. */
const COP_GLYPH = '<svg viewBox="0 0 28 28" aria-hidden="true">'
  + '<path d="M7 25 L7 14 A 7 7 0 0 1 21 14 L21 25" fill="none" stroke="currentColor" '
  + 'stroke-width="4" stroke-linecap="round"/>'
  + '<circle cx="14" cy="7" r="2.8" fill="currentColor"/>'
  + '<circle cx="10.5" cy="18" r="1.9" fill="var(--sim-bg-deep)"/>'
  + '<circle cx="17.5" cy="18" r="1.9" fill="var(--sim-bg-deep)"/></svg>';

const VERDICT_TONE = { supported: 'yes', 'not proven': 'warn', 'not the only idea': 'mute' };

export class FirstCopierSceneLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 470;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 820;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'DNA is a tape that carries a message but folds into no tool. Protein folds into a tool but is not copied. ' +
    'RNA does a little of both, and the ribosome at the centre of every cell is RNA to this day. The RNA world ' +
    'is the hypothesis that RNA strands in warm water folded into shapes that could copy RNA strands, including ' +
    'themselves; copying with errors gave variation, and copiers that copied faster or more accurately became ' +
    'commoner, with no wall around them. With copying errors off a pool of copiers never varies; with them on, ' +
    'the quick, accurate fold takes about two-thirds of it. The evidence for it is the ribosome\'s RNA heart, the ' +
    'RNA tools in every cell, ATP being an RNA nucleotide, and laboratory strands that copy other strands. ' +
    'Against it: nobody has made a full self-copier, and making the first nucleotides without help is hard. It is ' +
    'a hypothesis: supported, not proven, and not the only idea.';

  static CONTROLS = [
    { type: 'button', id: 'both', label: 'Which one does both?' },
    { type: 'button', id: 'errOff', label: 'Copying errors: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'errOn', label: 'Copying errors: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Play it again' },
  ];

  async setup() {
    await super.setup();
    this.mode = 'errOff';
    this._lit = false;
    this._seenVerdict = false;
    this.render({ css: CSS, rootClass: 'sd-wall', html: this._html() });
    this._paintPool(false);
    this.onStep(this.stepIndex ?? 0);
  }

  _html() {
    return `<div class="fc">
      ${this._kinds()}
      ${this._world()}
      ${this._proof()}
      ${this._verdict()}
    </div>`;
  }

  // -- beat 0: DNA, protein and RNA, and the two jobs -------------------------------------

  _kinds() {
    const cards = KINDS.map((k) => `
      <div class="fc-kind fc-kind--${k.id}" data-kind="${k.id}">
        ${k.glyph}
        <p class="fc-name">${esc(k.name)}</p>
        <div class="fc-jobs">
          ${JOBS.map((j) => `<div class="fc-job">
            <span class="fc-mark fc-mark--${k.jobs[j.id] ? 'yes' : 'no'}">${k.jobs[j.id] ? TICK_SVG : CROSS_SVG}</span>
            <span>${esc(j.name)}</span>
          </div>`).join('')}
        </div>
        <p class="fc-last">${esc(k.last)}</p>
      </div>`).join('');
    return `<section class="fc-beat fc-beat--kinds">
      <div class="fc-head"><h2 class="fc-title">tape, machine, or both?</h2>
        <span class="fc-tag">the ribosome is RNA</span></div>
      <div class="fc-kinds">${cards}</div>
      <p class="fc-ask" data-ask="both">which one has both ticks?</p>
    </section>`;
  }

  // -- beat 1: the hypothesis, on a pool that really re-sorts ----------------------------

  _world() {
    const steps = STEPS.map((s, i) =>
      `<div class="fc-step" style="--i:${i}"><b>${i + 1}</b><span>${esc(s)}</span></div>`).join('');
    const cells = POOL_DECK.map((id, i) =>
      `<span class="fc-cell" data-fold="${id}" style="--i:${i}">${COP_GLYPH}</span>`).join('');
    return `<section class="fc-beat fc-beat--world">
      <div class="fc-head"><h2 class="fc-title">the RNA world</h2>
        <span class="fc-tag">no wall around them</span></div>
      <div class="fc-steps">${steps}</div>
      <div class="fc-pool">${cells}</div>
      <div class="fc-read">
        <span class="fc-pill fc-pill--mute" data-read="pool">one fold, nothing to select</span>
        <span class="fc-pill" data-read="win">quick, sure: two-thirds of the pool</span>
      </div>
    </section>`;
  }

  // -- beat 2: the evidence, in two columns and never mixed -------------------------------

  _proof() {
    let n = 0;
    const cols = EVIDENCE.map((col) => `
      <div class="fc-col fc-col--${col.side}">
        <h3>${esc(col.title)}</h3>
        ${col.rows.map((r) => `<div class="fc-row" style="--i:${n++}">
          <span class="fc-mark fc-mark--${col.side === 'for' ? 'yes' : 'no'}">${col.side === 'for' ? TICK_SVG : CROSS_SVG}</span>
          <span>${esc(r)}</span></div>`).join('')}
      </div>`).join('');
    return `<section class="fc-beat fc-beat--proof">
      <div class="fc-head"><h2 class="fc-title">what holds it up</h2></div>
      <div class="fc-ev">${cols}</div>
      <p class="fc-foot">${esc(ONE_OF_SEVERAL)}</p>
    </section>`;
  }

  // -- beat 3: the three words the slide ends on ------------------------------------------

  _verdict() {
    const chips = VERDICTS.map((v, i) => `
      <div class="fc-verdict fc-verdict--${VERDICT_TONE[v.text]}" style="--i:${i}">
        <span class="fc-mark">${v.mark === 'yes' ? TICK_SVG : CROSS_SVG}</span>
        <span>${esc(v.text)}</span>
      </div>`).join('');
    return `<section class="fc-beat fc-beat--verdict">
      <div class="fc-head"><h2 class="fc-title">the RNA world</h2></div>
      <p class="fc-lead">a hypothesis</p>
      <div class="fc-verdicts">${chips}</div>
    </section>`;
  }

  // -- Beats ------------------------------------------------------------------------------

  onStep(step) {
    if (!this.root) return;
    if (step === S_VERDICT && !this._seenVerdict) {
      this._seenVerdict = true;
      this.startDwellTimer?.(900, () => burst(this.root));   // the resolve, once the chips have landed
    }
    this._paintPool(this.mode === 'errOn');
    this.refit?.();
  }

  /**
   * The strip: forty members, dealt either all-founder or on the settled mix.
   * `replay` takes the deal attribute off and puts it straight back, so a second
   * press on the mode the pool is already in is visibly a deal again instead of
   * re-setting attributes nothing has changed.
   */
  _paintPool(errors, replay = false) {
    if (!this.root) return;
    const cells = this.root.querySelectorAll?.('.fc-cell') ?? [];
    const deck = errors ? POOL_DECK : POOL_REST;
    const list = Array.from(cells);
    list.forEach?.((el, i) => el?.setAttribute?.('data-fold', deck[i] ?? 'plain'));
    if (replay) {
      this.root.removeAttribute?.('data-errors');
      void this.root.offsetWidth;          // let the browser re-arm the transition
    }
    this.root.setAttribute?.('data-errors', errors ? '1' : '0');
  }

  _lightUp(on) {
    const rna = this.root?.querySelector?.('.fc-kind--rna');
    rna?.classList?.toggle('fc-kind--lit', on);
    this.root?.querySelector?.('[data-ask]')?.classList?.toggle('fc-ask--done', on);
  }

  // -- Controls ---------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'both') return this.stepIndex !== S_KINDS;
    if (id === 'errOff' || id === 'errOn') return this.stepIndex !== S_WORLD;
    // the replay re-deals the pool strip, so it is offered only on the two beats
    // that have a pool strip at all
    if (id === 'again') return this.stepIndex !== S_WORLD && this.stepIndex !== S_VERDICT;
    return false;
  }

  onControlChange(id) {
    if (this.isControlHidden(id)) return;
    if (id === 'both') { this._lit = !this._lit; this._lightUp(this._lit); }
    else if (id === 'errOff' || id === 'errOn') {
      this.mode = id;
      this._paintPool(id === 'errOn');
    } else if (id === 'again') {
      this._paintPool(this.mode === 'errOn', true);
      if (this.stepIndex === S_VERDICT) burst(this.root);
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'errOff' || id === 'errOn') return this.mode;
    return undefined;
  }
}
