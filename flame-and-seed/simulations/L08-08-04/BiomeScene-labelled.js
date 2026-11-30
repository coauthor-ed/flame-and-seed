/**
 * BiomeScene-labelled - blk-l08-08-04-s03 (explain). The four places as four
 * labelled panels, filled in one at a time as the paragraphs run, then the
 * selection swap, then the sum.
 *
 * Beats (splitSteps() counts 7):
 *   0 What    - region + climate + a community fitted to it; four empty panels.
 *   1 Thar    - 158 mm, 42 C, sandy. Small spiny producers, deep roots, leaves
 *               shed in drought, litter that barely rots and lasts.
 *   2 Ghats   - 3 m in four months, warm, red soil. Producers in layers, leaves
 *               all year, a leaf gone in weeks.
 *   3 Himalaya- 1 220 mm half snow, below zero, thin soil. Low on a mat, growth
 *               stops in winter, litter piling up as peat.
 *   4 Sundar  - 2 060 mm, salt water twice a day, mud. Roots above the mud, the
 *               salt kept out, litter gone in months.
 *   5 Swap    - a Thar plant in the Ghats rots; a Ghats plant in the Thar dries.
 *   6 Sum     - the same loops everywhere; rain and temperature set how fast.
 *
 * DomSimulation: four labelled comparison panels with a climate strip and a
 * value on every line. Moves and pulses are CSS; there is no frame loop.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';
import { BIOMES, ROWS, readings } from './BiomeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
];
const STEP_SUM = 6;
const STEP_SWAP = 5;

/** The four value lines a panel carries, in the order the slide gives them. */
const FIELDS = [
  { label: 'producers', get: (b) => ROWS[0].opts[b.a[0]] },
  { label: 'the year', get: (b) => ROWS[1].opts[b.a[1]] },
  { label: 'a dead leaf', get: (b) => ROWS[2].opts[b.a[2]] },
  { label: 'the water', get: (b) => b.water },
];

/** A place's rain bars and its day-high line, from the same numbers the canvas uses. */
function stripSvg(b) {
  const base = 30;
  const peak = Math.max(...b.rain);
  let bars = '';
  b.rain.forEach((v, i) => {
    const bh = 3 + (v / peak) * (base - 4);
    bars += `<rect x="${2 + i * 11}" y="${(base - bh).toFixed(1)}" width="8" height="${bh.toFixed(1)}" rx="2"/>`;
  });
  const pts = b.tmax
    .map((T, i) => `${(4 + i * 10.8).toFixed(1)},${(base - ((T + 20) / 70) * (base - 4)).toFixed(1)}`)
    .join(' ');
  return `<svg class="bl-strip" viewBox="0 0 136 34" preserveAspectRatio="none" aria-hidden="true">`
    + `<g class="bl-strip__rain">${bars}</g>`
    + `<polyline class="bl-strip__t" points="${pts}"/></svg>`;
}

/** The loop every place runs, as four tags with a pulse travelling across them. */
const LOOP = ['dead leaf', 'decomposer', 'nutrient', 'root'];
const loopHtml = () => `<span class="bl-loop__n">the same loop:</span><span class="bl-loop__row">${
  LOOP.map((t, i) => `<span class="sim-tag bl-loop__s" style="--i:${i}">${t}`
    + `<i class="bl-loop__d" aria-hidden="true"></i></span>`).join('')}</span>`;

const panelHtml = (b, i) => `<section class="sim-card bl-card" data-key="${b.key}" data-lit="0" style="--i:${i}">
  <div class="bl-head"><h3 class="sim-title bl-name">${esc(b.name)}</h3>
    <span class="sim-tag bl-net">${esc(b.net)}</span></div>
  ${stripSvg(b)}
  <div class="bl-reads"><span class="sim-tag">${esc(readings(b)[0])}</span>`
    + `<span class="sim-tag">${esc(readings(b)[1])}</span>`
    + `<span class="sim-tag">${esc(readings(b)[2])}</span></div>
  <div class="sim-stack bl-rows">${FIELDS.map((f, j) => `<div class="sim-field bl-row" style="--i:${j}">
      <p class="sim-field__label">${esc(f.label)}</p>
      <p class="sim-field__value">${esc(f.get(b))}</p></div>`).join('')}</div>
  <div class="bl-loop">${loopHtml()}</div>
</section>`;

const CSS = `
.bl { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); }
.bl-def { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--sim-space-2); }
.bl-def .sim-tag { font-size: var(--sim-text-md); padding: var(--sim-space-2) var(--sim-space-3); }
.bl-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-3); align-items: stretch; }
.sim-dom-root--portrait .bl-grid { grid-template-columns: minmax(0, 1fr); }
.bl-card { gap: var(--sim-space-2); }
.bl-card[data-lit="0"] { border-color: var(--sim-stroke); border-style: dashed; box-shadow: none; }
.bl-card[data-lit="0"] .bl-name { color: var(--sim-label-muted); }
.bl-card[data-lit="0"] .bl-rows, .bl-card[data-lit="0"] .bl-loop, .bl-card[data-lit="0"] .bl-reads { display: none; }
.bl-card[data-lit="1"] { border-color: var(--sim-series-3); box-shadow: 0 var(--sim-lift) 0 var(--sim-series-3); }
.bl-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sim-space-2); }
.bl-name { font-size: var(--sim-text-lg); }
.bl-net { border-color: var(--sim-series-3); }
.bl-strip { display: block; width: 100%; height: 42px; }
.bl-strip__rain rect { fill: var(--sim-series-1); }
.bl-strip__t { fill: none; stroke: var(--sim-flame); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.bl-reads { display: flex; flex-wrap: wrap; gap: var(--sim-space-1); }
.bl-rows { gap: var(--sim-space-1); }
.bl-row { font-size: var(--sim-text-sm); }
.bl-card[data-lit="1"] .bl-row { animation: bl-rise 0.4s ease both; animation-delay: calc(0.15s + var(--i) * 0.13s); }
.bl-card[data-lit="1"] .bl-reads .sim-tag { animation: bl-rise 0.4s ease both; }
.bl-card[data-lit="1"] .bl-reads .sim-tag:nth-child(2) { animation-delay: 0.08s; }
.bl-card[data-lit="1"] .bl-reads .sim-tag:nth-child(3) { animation-delay: 0.16s; }
.bl-card[data-focus="0"] .bl-loop { display: none; }
.bl-card[data-focus="1"] { border-color: var(--sim-accent); box-shadow: 0 var(--sim-lift) 0 var(--sim-accent); }
.bl-loop { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sim-space-1); min-height: 56px;
  padding-top: var(--sim-space-1); border-top: 2px solid var(--sim-stroke); }
.bl-loop__n { font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }
.bl-loop__row { display: flex; flex-wrap: wrap; gap: var(--sim-space-1); }
.bl-loop__s { display: inline-flex; align-items: center; gap: var(--sim-space-1); }
.bl-loop__d { width: 8px; height: 8px; border-radius: 50%; background: var(--sim-accent);
  animation: bl-dot 2.4s linear both; animation-delay: calc(0.2s + var(--i) * 0.5s); }
.bl-swap { display: grid; grid-template-columns: minmax(0, 1fr) 34px minmax(0, 1fr); gap: var(--sim-space-2);
  align-items: center; }
.bl-swap__row { display: flex; flex-direction: column; gap: var(--sim-space-1); }
.bl-swap__row .sim-field { font-size: var(--sim-text-sm); flex-direction: column; align-items: flex-start; gap: 2px; }
.bl-swap__row .sim-field__value { text-align: left; }
.sim-dom-root--portrait .bl-swap { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .bl-swap__a { transform: none; }
.bl-swap__a { display: grid; place-items: center; }
.bl-swap__a svg { width: 30px; height: 30px; }
.bl-note { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--sim-space-2); }
.bl-note .sim-tag { font-size: var(--sim-text-md); padding: var(--sim-space-2) var(--sim-space-3);
  animation: bl-rise 0.4s ease both; animation-delay: calc(var(--i) * 0.12s); }
.bl-only-5, .bl-only-6 { display: none; }
.sim-ui[data-step="5"] .bl-only-5, .sim-ui[data-step="6"] .bl-only-5 { display: grid; }
.sim-ui[data-step="6"] .bl-only-6 { display: flex; }
@keyframes bl-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
`;

const SWAP_SVG = '<svg viewBox="0 0 30 30" aria-hidden="true">'
  + '<path d="M4 9 H22 M22 9 l-5 -5 M22 9 l-5 5" fill="none" stroke="var(--sim-warning)" stroke-width="3"'
  + ' stroke-linecap="round" stroke-linejoin="round"/>'
  + '<path d="M26 21 H8 M8 21 l5 -5 M8 21 l5 5" fill="none" stroke="var(--sim-series-7)" stroke-width="3"'
  + ' stroke-linecap="round" stroke-linejoin="round"/></svg>';

const NOTES = ['the same loops everywhere', 'rain and temperature set how fast', 'selection fitted each place',
  'a climate plus its fitted community'];

export class BiomeSceneLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 604;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 980;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A biome is a region with its own climate and the community of living things fitted to it. The Thar: almost no ' +
    'water, so small spiny producers with deep roots, leaves shed in drought, short webs, and litter that dries and ' +
    'lasts. The Western Ghats: rain and warmth, so producers in layers thirty metres tall, leaves kept all year, ' +
    'webs of enormous variety, and a leaf gone in weeks; the nutrients are in the living things, not the thin red ' +
    'soil. The Himalaya: cold, so small producers, short summers, animals with fat and fur, and dead matter piling up ' +
    'as peat. The Sundarbans: salt water twice a day, so producers that keep the salt out on roots that breathe ' +
    'above the mud, and a web running from mangrove litter through crabs and fish to a tiger that swims. Move a ' +
    'Thar plant to the Ghats and it rots; move a Ghats plant to the Thar and it dries.';

  static CONTROLS = [
    { type: 'select', id: 'card', label: 'Panel:',
      options: BIOMES.map((b, i) => ({ value: String(i), label: b.name })) },
    { type: 'button', id: 'loop', label: 'Run the loop again' },
  ];

  async setup() {
    await super.setup();
    this.render({
      css: STORY_DOM_CSS + CSS,
      rootClass: 'sd-wall',
      html: `<div class="bl" data-step="0">
        <div class="bl-def"><span class="sim-tag">a large region</span>
          <span class="sim-tag">its own climate</span>
          <span class="sim-tag">a community fitted to it</span></div>
        <div class="bl-grid">${BIOMES.map(panelHtml).join('')}</div>
        <div class="bl-only-5 bl-swap">
          <div class="bl-swap__row">
            <div class="sim-field"><p class="sim-field__label">Ghats rain</p>
              <p class="sim-field__value">3 m in four months</p></div>
            <div class="sim-field"><p class="sim-field__label">Thar heat</p>
              <p class="sim-field__value">42 \u00b0C in May</p></div>
          </div>
          <span class="bl-swap__a">${SWAP_SVG}</span>
          <div class="bl-swap__row">
            <div class="sim-field"><p class="sim-field__label">a Thar plant moved there</p>
              <p class="sim-field__value">rots at the root</p></div>
            <div class="sim-field"><p class="sim-field__label">a Ghats plant moved there</p>
              <p class="sim-field__value">dries out</p></div>
          </div>
        </div>
        <div class="bl-only-6 bl-note">${NOTES.map((n, i) => `<span class="sim-tag" style="--i:${i}">${esc(n)}</span>`).join('')}</div>
      </div>`,
    });
    this._el = this.root?.querySelector('.bl');
    this._focus = 0;
    this._lit = 0;
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    const el = this._el;
    if (!el) return;
    el.dataset.step = String(step);
    this._focus = step >= 1 && step <= 4 ? step - 1 : 0;
    // once a place has been named it stays named: beats 5 and 6 keep all four lit
    this._lit = step === 0 ? 0 : Math.min(4, step);
    this._applyPanels();
    if (step === STEP_SUM) burst(this.root);
    if (this._lit > 0) this._replayLoop(this._focus);
    this.refit?.();
  }

  /** Write the lit and focus state onto the panels; the select can move focus too. */
  _applyPanels() {
    const cards = this._el?.querySelectorAll('.bl-card');
    if (!cards) return;
    cards.forEach((card, i) => {
      card.dataset.lit = i < this._lit ? '1' : '0';
      card.dataset.focus = this._focus === i ? '1' : '0';
    });
  }

  /** Restart the pulse on one panel's loop: fresh nodes, so the CSS runs again. */
  _replayLoop(i) {
    const card = this._el?.querySelectorAll('.bl-card')?.[i];
    const loop = card?.querySelector('.bl-loop');
    if (loop) loop.innerHTML = loopHtml();
  }

  isControlHidden() { return (this.stepIndex ?? 0) < 1; }
  // a panel that has not been named yet has no loop to run
  isControlDisabled(id) { return id === 'loop' && this._focus >= this._lit; }

  getControlValue(id) { return id === 'card' ? String(this._focus) : undefined; }

  onControlChange(id, value) {
    if (this.isControlHidden(id)) return;
    if (id === 'card') {
      this._focus = Math.max(0, Math.min(3, Number(value) | 0));
      this._applyPanels();
      this._replayLoop(this._focus);
    } else if (id === 'loop') {
      this._replayLoop(this._focus);
    }
    this.requestUiUpdate?.();
    this.refit?.();
  }
}
