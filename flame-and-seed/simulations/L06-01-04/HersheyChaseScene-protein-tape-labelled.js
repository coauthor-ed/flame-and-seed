/**
 * HersheyChaseScene (preset: protein-tape-labelled) - blk-l06-01-04-s04
 * (explain). The scorecard the sabotage earns: three things a tape has to do,
 * DNA's column and protein's column side by side, then the three failures this
 * world actually produced, then the alphabet that was never the point, then the
 * verdict.
 *
 * Beats (splitSteps() counts 4):
 *   0 Three things - carry information / be copied exactly / survive. Both
 *                    molecules pass the first row and nothing else yet.
 *   1 The failures  - the whole card lands and the copying row is the one the
 *                    protein column fails; the three results the world produced
 *                    come in as chips under it.
 *   2 The alphabet  - twenty beads against four letters, with the chip that
 *                    says the job was never richness.
 *   3 The verdict   - the pin, and the two molecules' jobs named.
 *
 * DomSimulation, not canvas: a two-column scorecard with rows that fill in is
 * the comparison-row case of docs/simulation-authoring.md section 3, and CSS
 * transitions come to rest on their own. There is no frame loop.
 *
 * Two live controls, both toggles rather than replays, so the key moment can be
 * switched back and forth: "Copy the tape" opens the DNA row into two strands
 * each making a partner while the protein's chain goes slack with nothing to
 * copy, and "Dry it 10 years" drifts the protein's fold off behind its own beads
 * while the bead order and the DNA helix both hold still. The drying control
 * therefore shows the row it sits on passing, not failing: a dried protein is
 * stable, and only the copying is out of reach.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, lensCardHtml, burst } from '../shared/StoryDom.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];

// -- Art: five small inline drawings, no text in any of them -----------------------------

/** Two sine rails half a period apart, and the rungs that join them. */
function helixSvg(sep) {
  const n = 44;
  const at = (i) => {
    const f = i / n;
    return [6 + f * 108, 28 + Math.sin(f * Math.PI * 4) * sep];
  };
  const path = (sign) => {
    let d = '';
    for (let i = 0; i <= n; i++) {
      const [x, y0] = at(i);
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(y0 - sign * Math.sin((i / n) * Math.PI * 4) * sep).toFixed(1)}`;
    }
    return d;
  };
  let rungs = '';
  for (const f of [0.11, 0.28, 0.45, 0.62, 0.79, 0.94]) {
    const i = Math.round(f * n);
    const [x, y] = at(i);
    const off = Math.sin(f * Math.PI * 4) * sep;
    rungs += `<line class="tp-rung" x1="${x.toFixed(1)}" y1="${(y - off).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + off).toFixed(1)}"/>`;
  }
  return `<svg class="tp-art" viewBox="0 0 120 56" aria-hidden="true">
    <path class="tp-rail tp-rail--b" d="${path(1)}"/>
    <g class="tp-rungs">${rungs}</g>
    <path class="tp-rail tp-rail--a" d="${path(-1)}"/>
  </svg>`;
}

const dnaHelix = helixSvg(15);

// The DNA row opened: the two rails part and each grows its own partner.
const dnaCopy = `<svg class="tp-art" viewBox="0 0 120 56" aria-hidden="true">
  <path class="tp-rail tp-rail--a" d="M6 13 C26 -3 46 29 66 13 C86 -3 106 29 114 13"/>
  <path class="tp-rail tp-rail--b" d="M6 43 C26 59 46 27 66 43 C86 59 106 27 114 43"/>
  <g class="tp-new">
    <circle class="tp-newbead" cx="20" cy="30"/><circle class="tp-newbead" cx="44" cy="32"/>
    <circle class="tp-newbead" cx="68" cy="30"/><circle class="tp-newbead" cx="92" cy="32"/>
    <circle class="tp-newbead" cx="112" cy="30"/>
  </g>
  <g class="tp-new">
    <circle class="tp-newbead" cx="20" cy="26"/><circle class="tp-newbead" cx="44" cy="24"/>
    <circle class="tp-newbead" cx="68" cy="26"/><circle class="tp-newbead" cx="92" cy="24"/>
    <circle class="tp-newbead" cx="112" cy="26"/>
  </g>
</svg>`;

const bead = (cx, cy, k) => `<circle class="tp-bead tp-bead--${k}" cx="${cx}" cy="${cy}" r="8"/>`;

// The protein, as it really keeps its information: the beads in a run, the order
// itself. The fold is only the shape that run takes afterwards. The run undulates
// so that twenty beads stay countable in a cell this narrow.
const BEAD_KEYS = ['a', 'b', 'c'];
const N_BEADS = 20;
const orderAt = (i) => [7 + i * 5.6, 28 + Math.sin((i / (N_BEADS - 1)) * Math.PI * 3) * 13];
const orderLine = Array.from({ length: N_BEADS }, (_, i) => orderAt(i).map((n) => n.toFixed(1)).join(' '))
  .map((p, i) => (i ? `L${p}` : `M${p}`)).join(' ');
const protOrder = `<svg class="tp-art" viewBox="0 0 120 56" aria-hidden="true">
  <path class="tp-thread" d="${orderLine}"/>
  ${Array.from({ length: N_BEADS }, (_, i) => {
    const [x, y] = orderAt(i);
    return `<circle class="tp-dot tp-dot--${BEAD_KEYS[i % 3]}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.1"/>`;
  }).join('')}
</svg>`;

// The protein: folded with a pocket, then slack with no template.
const protFolded = `<svg class="tp-art" viewBox="0 0 120 56" aria-hidden="true">
  ${bead(34, 18, 'a')}${bead(26, 34, 'b')}${bead(40, 47, 'c')}${bead(62, 50, 'a')}
  ${bead(80, 40, 'b')}${bead(86, 22, 'c')}${bead(66, 30, 'a')}
</svg>`;

const protSlack = `<svg class="tp-art" viewBox="0 0 120 56" aria-hidden="true">
  <path class="tp-thread" d="M8 22 C30 44 52 12 74 38 C90 54 104 30 114 34"/>
  ${bead(20, 30, 'a')}${bead(44, 24, 'b')}${bead(66, 34, 'c')}${bead(88, 44, 'a')}${bead(106, 33, 'b')}
</svg>`;

const TANGLED_PATH = 'M14 16 C40 4 52 30 38 44 C24 56 52 56 70 46 C88 36 70 18 84 10 C98 2 106 20 100 34';

// The same drifted fold, as a ghost behind the beads: drying ten years moves the
// shape and leaves the order exactly where it was.
const foldGhost = `<svg class="tp-ghost" viewBox="0 0 120 56" aria-hidden="true">
  <path class="tp-thread tp-thread--tangled" d="${TANGLED_PATH}"/>
</svg>`;

// -- The scorecard ------------------------------------------------------------------------

// The scorecard. Protein passes two rows and fails one: its information really
// is in its bead order and a dried protein is stable. Only the copying is out of
// reach, because a chain of beads is not a template for another chain.
const ROWS = [
  { id: 'carry', need: 'carry information', on: 0,
    dna: { art: dnaHelix, out: '4 letters', ok: true },
    prot: { art: protOrder, out: '20 beads', ok: true } },
  { id: 'copy', need: 'be copied exactly', on: 1,
    dna: { art: dnaCopy, out: 'a template', ok: true },
    prot: { art: protSlack, out: 'no template', ok: false } },
  { id: 'last', need: 'survive', on: 1,
    dna: { art: dnaHelix, out: 'years dry', ok: true },
    prot: { art: protFolded, ghost: foldGhost, out: 'stable dry', ok: true } },
];

const FAILS = ['labels the wrong way', 'no transformation', 'seeds die'];

function tick(ok) {
  // the disc is the mark's own container: a bare dark stroke vanishes on the
  // dark surface, which is exactly the kind of contrast bug the headless check
  // is there to catch
  return `<svg class="tp-mark tp-mark--${ok ? 'yes' : 'no'}" viewBox="0 0 24 24" aria-hidden="true">
    <circle class="tp-markbg" cx="12" cy="12" r="11"/>
    <path d="${ok ? 'M6 12.5 L10.5 17 L18 7' : 'M7 7 L17 17 M17 7 L7 17'}"/>
  </svg>`;
}

function cell(row, side) {
  const s = row[side];
  const k = s.ok ? 'yes' : 'no';
  // a cell that carries a ghost stacks it under its own art, so the two move apart
  const art = s.ghost ? `<span class="tp-artwrap">${s.ghost}${s.art}</span>` : s.art;
  return `<div class="tp-cell tp-cell--${side}" data-row="${row.id}">
    ${art}
    <span class="sim-tag tp-out tp-out--${k}">${esc(s.out)}</span>
    <span class="tp-markwrap" data-s="${row.on}">${tick(s.ok)}<span class="tp-vh">${s.ok ? 'can' : 'cannot'}</span></span>
  </div>`;
}

const BEADS = ['a', 'b', 'c', 'a', 'b', 'c', 'a', 'b', 'c', 'a', 'b', 'c', 'a', 'b', 'c', 'a', 'b', 'c', 'a', 'b'];
const LETTERS = ['A', 'T', 'G', 'C', 'A', 'T', 'G', 'C', 'A', 'T', 'G', 'C'];

const CSS = STORY_DOM_CSS + `
.tp { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-4); }
.tp-grid { display: grid; grid-template-columns: 132px minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-2); }
.tp-corner, .tp-name {
  display: flex; align-items: center; justify-content: center;
  padding: var(--sim-space-2) var(--sim-space-1);
  border-radius: var(--sim-radius-sm);
  font: 800 var(--sim-text-lg)/1.1 var(--sim-font-display);
}
.tp-corner { color: var(--sim-label-muted); }
.tp-name { color: var(--sim-bg-deep); }
.tp-name--dna { background: var(--sim-series-7); }
.tp-name--prot { background: var(--sim-series-4); }

.tp-need { display: flex; align-items: center; }
.tp-needtag { width: 100%; justify-content: center; text-align: center; }

.tp-cell {
  position: relative;
  display: flex; align-items: center; gap: var(--sim-space-2);
  padding: var(--sim-space-2) 42px var(--sim-space-2) var(--sim-space-2);
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 60%, transparent);
  min-height: 84px;
}
.tp-cell--dna { border-color: color-mix(in oklab, var(--sim-series-7) 55%, transparent); }
.tp-cell--prot { border-color: color-mix(in oklab, var(--sim-series-4) 55%, transparent); }
.tp-artwrap { position: relative; display: flex; flex: none; }
.tp-art { width: 98px; height: 46px; flex: none; position: relative; }
.tp-ghost { position: absolute; left: 0; top: 0; width: 98px; height: 46px; opacity: 0; pointer-events: none; }
.tp-rail { fill: none; stroke: var(--sim-label-muted); stroke-width: 5; stroke-linecap: round; }
.tp-rail--a { stroke: var(--sim-series-7); }
.tp-rung { stroke: color-mix(in oklab, var(--sim-label-muted) 70%, transparent); stroke-width: 3; stroke-linecap: round; }
.tp-newbead { fill: color-mix(in oklab, var(--sim-series-7) 45%, var(--sim-bg-surface)); }
.tp-thread { fill: none; stroke: color-mix(in oklab, var(--sim-series-4) 50%, transparent); stroke-width: 3; stroke-linecap: round; }
.tp-thread--tangled { stroke: color-mix(in oklab, var(--sim-series-6) 55%, transparent); }
.tp-bead { stroke: var(--sim-bg-deep); stroke-width: 2; }
.tp-bead--a { fill: var(--sim-series-2); }
.tp-bead--b { fill: var(--sim-series-1); }
.tp-bead--c { fill: var(--sim-series-5); }
/* the twenty-bead run: one chain, undulating so every bead can be told apart */
.tp-dot { stroke: var(--sim-bg-deep); stroke-width: 1.2; }
.tp-dot--a { fill: var(--sim-series-2); }
.tp-dot--b { fill: var(--sim-series-1); }
.tp-dot--c { fill: var(--sim-series-5); }

.tp-out { font-size: var(--sim-text-sm); font-weight: 800; line-height: 1.1; white-space: nowrap; }
.tp-out--yes { background: var(--sim-good); color: var(--sim-bg-deep); }
.tp-out--no { background: var(--sim-bad); color: var(--sim-bg-deep); }
.tp-markwrap {
  position: absolute; display: none; align-items: center;
  top: var(--sim-space-1); right: var(--sim-space-1);
}
.sim-ui[data-step="0"] .tp-markwrap[data-s="0"],
.sim-ui[data-step="1"] .tp-markwrap[data-s="1"],
.sim-ui[data-step="2"] .tp-markwrap[data-s="1"],
.sim-ui[data-step="3"] .tp-markwrap[data-s="1"] { display: flex; animation: tp-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.tp-mark { width: 24px; height: 24px; flex: none; }
.tp-markbg { fill: var(--sim-good); }
.tp-mark--no .tp-markbg { fill: var(--sim-bad); }
.tp-mark path { fill: none; stroke: var(--sim-bg-deep); stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round; }
.tp-vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

.tp-fails { display: none; gap: var(--sim-space-2); justify-content: center; flex-wrap: wrap; }
.sim-ui[data-step="1"] .tp-fails, .sim-ui[data-step="2"] .tp-fails, .sim-ui[data-step="3"] .tp-fails { display: flex; }
.tp-fail { background: var(--sim-bad); color: var(--sim-bg-deep); font-weight: 800; animation: tp-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.tp-fails .tp-fail:nth-child(2) { animation-delay: 0.12s; }
.tp-fails .tp-fail:nth-child(3) { animation-delay: 0.24s; }

.tp-alpha { display: none; gap: var(--sim-space-3); align-items: stretch; }
.sim-ui[data-step="2"] .tp-alpha, .sim-ui[data-step="3"] .tp-alpha { display: flex; }
.tp-alpha-side {
  flex: 1 1 0; display: flex; flex-direction: column; gap: var(--sim-space-1);
  padding: var(--sim-space-2); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); border: 2px solid var(--sim-stroke);
}
.tp-alpha-title { font-weight: 800; font-size: var(--sim-text-md); }
.tp-tokens { display: flex; flex-wrap: wrap; gap: 3px; }
.tp-token {
  width: 17px; height: 17px; border-radius: 50%;
  border: 2px solid var(--sim-bg-deep);
}
.tp-token--a { background: var(--sim-series-2); }
.tp-token--b { background: var(--sim-series-1); }
.tp-token--c { background: var(--sim-series-5); }
.tp-token--A { background: var(--sim-series-7); }
.tp-token--T { background: var(--sim-series-2); }
.tp-token--G { background: var(--sim-series-3); }
.tp-token--C { background: var(--sim-series-6); }
.tp-token--more { background: var(--sim-bg-surface); color: var(--sim-label-muted); border-color: var(--sim-stroke);
  display: grid; place-items: center; font-size: var(--sim-text-sm); font-weight: 800; }

.tp-verdict { display: none; flex-direction: column; align-items: center; gap: var(--sim-space-2); }
.sim-ui[data-step="3"] .tp-verdict { display: flex; }
.tp-pin {
  transform: rotate(-2.5deg);
  padding: var(--sim-space-2) var(--sim-space-4);
  border: 3px solid var(--sim-series-7);
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-surface);
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-series-7) 45%, var(--sim-bg-deep));
  font: 800 var(--sim-text-xl)/1.1 var(--sim-font-display);
  color: var(--sim-label);
  animation: tp-pin 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.tp-jobs { display: flex; gap: var(--sim-space-2); flex-wrap: wrap; justify-content: center; }
.tp-job { font-weight: 800; animation: tp-pop 0.4s ease 0.3s both; }
.tp-job--dna { background: var(--sim-series-7); color: var(--sim-bg-deep); }
.tp-job--prot { background: var(--sim-series-4); color: var(--sim-bg-deep); }

/* The two live toggles. Each is a state change, so a CSS transition runs every
   time it is flipped - no replay hack and nothing animates on first load. */
.sim-ui[data-copy="1"] .tp-cell--dna[data-row="copy"] .tp-art { animation: tp-split 1s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.sim-ui[data-copy="1"] .tp-cell--prot[data-row="copy"] .tp-art { animation: tp-slack 1s ease both; }
.sim-ui[data-dry="1"] .tp-cell--prot[data-row="last"] .tp-art { animation: tp-hold 1.4s ease both; }
.sim-ui[data-dry="1"] .tp-cell--dna[data-row="last"] .tp-art { animation: tp-hold 1.4s ease both; }
.sim-ui[data-dry="1"] .tp-cell--prot[data-row="last"] .tp-ghost { animation: tp-drift 1.4s ease both; }

@keyframes tp-pop { from { transform: scale(0.4); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes tp-pin { from { transform: rotate(-9deg) scale(0.7); opacity: 0; } to { transform: rotate(-2.5deg); opacity: 1; } }
@keyframes tp-split { from { transform: scaleY(0.35); } to { transform: none; } }
@keyframes tp-slack { from { transform: translateY(-8px) rotate(-5deg); } to { transform: none; } }
/* ten years dry moves the fold off its own beads and leaves the order alone */
@keyframes tp-drift { 0% { opacity: 0; transform: none; } 100% { opacity: 0.55; transform: translate(7px, 4px) rotate(5deg); } }
@keyframes tp-hold { 0%, 100% { transform: none; } 50% { transform: scale(1.03); } }

.sim-dom-root--portrait .tp-grid { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .tp-corner { display: none; }
.sim-dom-root--portrait .tp-alpha { flex-direction: column; }
.sim-dom-root--portrait .tp-cell { min-height: 72px; padding-right: 38px; }
`;

export class HersheyChaseSceneProteinTapeLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 470;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 940;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A scorecard with three things a tape must do and two columns. Carry information: DNA passes with four '
    + 'letters, protein passes with a run of twenty beads in order. Be copied exactly: DNA passes, because each strand is a '
    + 'template for the other; protein fails, because one chain of beads is not a template for another. '
    + 'Survive: both pass, DNA lasting years dry and a dried protein stable, because the fold is the machine '
    + 'and not the recipe. Under the protein column come the three results of the protein world: the labels '
    + 'go the wrong way, no transformation happens, and the seeds die. Then the alphabet: twenty beads '
    + 'against four letters, with the note that the job was never to be rich. Then the verdict: a tape must '
    + 'be copyable, the instructions are DNA and the machines are protein. Two controls: copy the tape opens '
    + 'the DNA row into two strands each making a partner while the protein chain goes slack, and dry it for '
    + 'ten years drifts the protein fold off behind its beads while the bead order and the DNA helix both '
    + 'hold still.';

  static CONTROLS = [
    { type: 'button', id: 'copy', label: 'Copy the tape' },
    { type: 'button', id: 'dry', label: 'Dry it 10 years' },
  ];

  constructor(container, config) {
    super(container, config);
    this._copy = false;
    this._dry = false;
    this._busted = false;
  }

  async setup() {
    await super.setup();
    this.render({
      css: CSS,
      rootClass: 'sd-wall',
      html: `<div class="tp">
        <div class="tp-grid">
          <div class="tp-corner">a tape must</div>
          <div class="tp-name tp-name--dna">DNA</div>
          <div class="tp-name tp-name--prot">protein</div>
          ${ROWS.map((r) => `
            <div class="tp-need"><span class="sim-tag tp-needtag">${esc(r.need)}</span></div>
            ${cell(r, 'dna')}
            ${cell(r, 'prot')}`).join('')}
        </div>
        <div class="tp-fails">${FAILS.map((f) => `<span class="sim-tag tp-fail">${esc(f)}</span>`).join('')}</div>
        <div class="tp-alpha">
          <div class="tp-alpha-side">
            <span class="tp-alpha-title">20 beads, 3 tints</span>
            <span class="tp-tokens">${BEADS.map((k) => `<span class="tp-token tp-token--${k}"></span>`).join('')}</span>
          </div>
          <div class="tp-alpha-side">
            <span class="tp-alpha-title">4 letters, 4 tints</span>
            <span class="tp-tokens">${LETTERS.map((k) => `<span class="tp-token tp-token--${k}"></span>`).join('')}</span>
          </div>
        </div>
        <div class="tp-verdict">
          <div class="tp-pin">copyable</div>
          <div class="tp-jobs">
            <span class="sim-tag tp-job tp-job--dna">instructions: DNA</span>
            <span class="sim-tag tp-job tp-job--prot">machines: protein</span>
          </div>
        </div>
      </div>`,
    });
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    if (!this.root) return;
    if (step === 3 && !this._busted) { this._busted = true; burst(this.root); }
    this.refit?.();
  }

  onControlChange(id) {
    if (id === 'copy') this._copy = !this._copy;
    else if (id === 'dry') this._dry = !this._dry;
    else return;
    this.mode = this._copy ? 'copy' : (this._dry ? 'dry' : '');
    if (this.root) {
      this.root.dataset.copy = this._copy ? '1' : '0';
      this.root.dataset.dry = this._dry ? '1' : '0';
    }
    this.refit?.();
    this.requestUiUpdate?.();
  }
}
