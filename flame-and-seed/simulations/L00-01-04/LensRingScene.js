/**
 * LensRingScene - blk-l00-01-04-s01. Ajji's brass lens, the first lens scene of
 * the course: the learner turns the ring and the view zooms down the ladder,
 * from the sprouting seed (1 cm) to the root tip with its fur of hairs (1 mm),
 * to hairs as thick as ropes, made of bricks (0.1 mm), and then the glass goes
 * dark (10 um): a lock says the words are still missing. A small ladder beside
 * the lens marks the rung in view, so the s02 ladder reads as a map of this.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 The lens   - heavy brass, a ring of tiny marks; the glass over the seed.
 *   1 Ajji       - "It was my grandmother's" (SAY); the ring still at rest.
 *   2 Hold it    - the view jumps to the root tip with its fur; the ring wakes.
 *   3 Turn       - drag the ring (or tap it, or use the arrow keys): root tip
 *                  fills the glass, hairs like ropes, ropes of bricks, dark.
 *   4 The words  - the lock: the lens only shows what you have the words for.
 *
 * Model: the ring angle sets a zoom level z from 0 to 3, one step per ten times
 * smaller (90 degrees of ring per rung). Each rung's picture grows 10x across its
 * step and hands over to the next; on release the ring settles on the nearest rung.
 *
 * DomSimulation: the pictures are LadderKit's rung art, and the ring is the
 * control, woven into the lens itself (no host control strip).
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { STORY_DOM_CSS } from '../shared/StoryDom.js';
import { RUNGS, artSvg, rungRow, LADDER_CSS } from './LadderKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const B_HOLD = 2, B_WORDS = 4;

// The four stops: the ladder rung in view, its picture, and the point the zoom
// dives toward (percent of the picture), so the next rung grows out of it.
const STOPS = [
  { rung: 3, art: 'seed', name: 'the sprouting seed', ox: 76, oy: 90 },
  { rung: 4, art: 'roottip', name: 'the root tip, with fur', ox: 26, oy: 30 },
  { rung: 5, art: 'hairs', name: 'hairs like ropes, made of bricks', ox: 50, oy: 50 },
  { rung: 6, art: 'locked', name: 'dark: no words yet', ox: 50, oy: 50 },
];
const ZMAX = STOPS.length - 1;

// Stop 2 drawn here rather than LadderKit's small rung icon: three root hairs
// as thick as ropes, each wall built of rows of brick-shaped cells.
function ropesSvg() {
  const rope = (y, h, rot) => {
    let cells = '';
    const rows = 2, ch = (h - 4) / rows;
    for (let r = 0; r < rows; r++) {
      for (let x = -14 + (r % 2) * 7; x < 116; x += 14) {
        cells += `<rect class="lr-cell" x="${x}" y="${(y - h / 2 + 2 + r * ch).toFixed(1)}" width="12.5" height="${(ch - 1.5).toFixed(1)}" rx="2.5"/>`;
      }
    }
    return `<g transform="rotate(${rot} 50 ${y})"><rect class="lr-rope" x="-14" y="${y - h / 2}" width="130" height="${h}" rx="${h / 2}"/>${cells}</g>`;
  };
  return `<svg class="lk-art" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="lr-clip"><rect x="-20" y="-20" width="140" height="140"/></clipPath>`
    + `<g clip-path="url(#lr-clip)">${rope(24, 20, 10)}${rope(55, 22, -7)}${rope(85, 18, 15)}</g></svg>`;
}
const DEG_PER_STOP = 90;

const MARKS = (() => {
  let s = '';
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    const long = k % 4 === 0;
    const r0 = long ? 41 : 43.5, r1 = 47;
    s += `<line x1="${(50 + Math.cos(a) * r0).toFixed(2)}" y1="${(50 + Math.sin(a) * r0).toFixed(2)}"`
      + ` x2="${(50 + Math.cos(a) * r1).toFixed(2)}" y2="${(50 + Math.sin(a) * r1).toFixed(2)}" class="${long ? 'lr-tick lr-tick--long' : 'lr-tick'}"/>`;
  }
  return s;
})();

const CSS = STORY_DOM_CSS + LADDER_CSS + `
.lr { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: var(--sim-space-4); align-items: center; }
.lr-lens { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2); }
.lr-ring {
  position: relative; width: 300px; aspect-ratio: 1; border-radius: 50%;
  touch-action: none; user-select: none; cursor: grab; outline: none;
  filter: drop-shadow(0 5px 0 color-mix(in oklab, var(--sim-wedge) 40%, var(--sim-bg-deep)));
}
.lr-ring:focus-visible { box-shadow: 0 0 0 4px var(--sim-accent); }
.lr-ring--drag { cursor: grabbing; }
.lr-ring--rest { cursor: default; }
.lr-marks { position: absolute; inset: 0; width: 100%; height: 100%; }
.lr-brass { fill: color-mix(in oklab, var(--sim-wedge) 75%, var(--sim-bg-deep)); }
.lr-brass-in { fill: none; stroke: color-mix(in oklab, var(--sim-wedge) 45%, var(--sim-bg-deep)); stroke-width: 1.4; }
.lr-tick { stroke: color-mix(in oklab, var(--sim-wedge) 30%, var(--sim-bg-deep)); stroke-width: 0.8; stroke-linecap: round; }
.lr-tick--long { stroke-width: 1.5; }
.lr-grip { fill: color-mix(in oklab, var(--sim-wedge) 50%, var(--sim-label)); stroke: color-mix(in oklab, var(--sim-wedge) 30%, var(--sim-bg-deep)); stroke-width: 1; }
.lr-glass {
  position: absolute; inset: 11%; border-radius: 50%; overflow: hidden;
  background: color-mix(in oklab, var(--sim-bg-surface) 70%, var(--sim-series-1));
  box-shadow: inset 0 0 0 3px color-mix(in oklab, var(--sim-wedge) 35%, var(--sim-bg-deep));
}
.lr-glass--dark { background: color-mix(in oklab, var(--sim-bg-deep) 85%, var(--sim-stroke)); }
.lr-layer { position: absolute; inset: 12%; will-change: transform, opacity; }
.lr-layer .lk-art { width: 100%; height: 100%; border-radius: 0; overflow: visible; }
.lr-rope { fill: color-mix(in oklab, var(--sim-warning) 30%, var(--sim-label-muted)); }
.lr-cell { fill: color-mix(in oklab, color-mix(in oklab, var(--sim-warning) 30%, var(--sim-label-muted)) 50%, var(--sim-bg-surface));
  stroke: color-mix(in oklab, var(--sim-warning) 25%, var(--sim-label-muted)); stroke-width: 1; }
.lr-glint { position: absolute; inset: 9% 46% 58% 13%; border-radius: 50%; pointer-events: none;
  border-top: 6px solid color-mix(in oklab, var(--sim-glass) 60%, transparent); transform: rotate(-30deg); }
.lr-hint { border-color: var(--sim-accent); display: inline-flex; align-items: center; gap: var(--sim-space-1); }
.lr-hint svg { width: 22px; height: 22px; fill: none; stroke: var(--sim-accent); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.lr-ring--rest + .lr-hint { visibility: hidden; }

.lr-side { display: flex; flex-direction: column; gap: var(--sim-space-3); min-width: 0; }
.lr .lk-row { grid-template-columns: 64px minmax(0, 1fr); }
.lr-row--here .lk-rung { box-shadow: 0 0 0 3px var(--sim-accent); border-radius: 4px; }
.lr .lk-slot { font-size: var(--sim-text-sm); font-weight: 800; padding: 0 var(--sim-space-1); background: var(--sim-bg-surface); border-radius: var(--sim-radius-sm); }
.lr .lk-row:not(.lr-row--here) .lk-slot { visibility: hidden; }
.lr-now { display: flex; flex-direction: column; gap: 2px; }
.lr-now__size { align-self: flex-start; border-color: var(--sim-accent); font-size: var(--sim-text-md); }
.lr-now__name { font-weight: 800; font-size: var(--sim-text-lg); line-height: 1.25; }
.lr-lock { display: flex; align-items: center; gap: var(--sim-space-2); opacity: 0; transform: translateY(8px);
  transition: opacity 0.35s ease, transform 0.35s ease; }
.lr-lock--on { opacity: 1; transform: none; }
.lr-lock .lk-art { width: 44px; height: 44px; flex: none; }
.lr-lock__text { margin: 0; font-weight: 800; font-size: var(--sim-text-md); }
.lr-lock__text span { display: block; font-weight: 700; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.sim-ui[data-step="4"] .lr-lock--on { animation: lr-nudge 0.6s ease 0.2s both; }
@keyframes lr-nudge { 0%, 100% { transform: none; } 40% { transform: scale(1.06); } }

.sim-dom-root--portrait .lr { grid-template-columns: minmax(0, 1fr); gap: var(--sim-space-3); }
.sim-dom-root--portrait .lr-ring { width: 260px; }
`;

export class LensRingScene extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 400;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 640;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL =
    'Ajji\'s brass lens over a sprouting moong seed. Turning the ring zooms the view down the powers-of-ten ' +
    'ladder: the seed at 1 centimetre, the root tip with its fur of hairs at 1 millimetre, hairs as thick as ' +
    'ropes and made of bricks at a tenth of a millimetre, then dark at 10 micrometres, where a lock says the ' +
    'words are still missing. A small ladder beside the lens marks the rung in view.';

  constructor(container, config) {
    super(container, config);
    this._z = 0;
    this._lrDrag = null;
    this._lrTween = 0;
  }

  async setup() {
    await super.setup();
    const ladder = STOPS.map((st, i) => rungRow(RUNGS[st.rung], st.rung, { slot: `<span>${i === ZMAX ? 'dark' : 'in view'}</span>` })).join('');
    this.render({
      css: CSS,
      rootClass: 'sd-wall',
      html: `<div class="lr">
        <div class="lr-lens">
          <div class="lr-ring lr-ring--rest" role="slider" tabindex="0" aria-label="The brass ring of the lens"
               aria-valuemin="0" aria-valuemax="${ZMAX}" aria-valuenow="0">
            <svg class="lr-marks" viewBox="0 0 100 100" aria-hidden="true">
              <circle class="lr-brass" cx="50" cy="50" r="49"/>
              <g class="lr-turn">${MARKS}<rect class="lr-grip" x="46" y="0.6" width="8" height="5" rx="2"/></g>
              <circle class="lr-brass-in" cx="50" cy="50" r="39.5"/>
            </svg>
            <div class="lr-glass">
              ${STOPS.map((st, i) => `<div class="lr-layer" data-i="${i}" style="transform-origin: ${st.ox}% ${st.oy}%">${st.art === 'hairs' ? ropesSvg() : artSvg(st.art)}</div>`).join('')}
              <span class="lr-glint"></span>
            </div>
          </div>
          <span class="sim-tag lr-hint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9 A8 8 0 0 1 19 9 M19 9 L19 4 M19 9 L14 9"/></svg>drag the ring to turn it</span>
        </div>
        <div class="lr-side">
          <div class="lk-ladder" aria-hidden="true">${ladder}</div>
          <div class="lr-now" aria-live="polite"><span class="sim-tag lr-now__size"></span><span class="lr-now__name"></span></div>
          <div class="lr-lock">${artSvg('locked')}<p class="lr-lock__text">Need the words<span>a later Book gives them</span></p></div>
        </div>
      </div>`,
    });
    this._ring = this.root.querySelector('.lr-ring');
    this._turn = this.root.querySelector('.lr-turn');
    this._glass = this.root.querySelector('.lr-glass');
    this._layers = [...this.root.querySelectorAll('.lr-layer')];
    if (!this._ring) return;   // a headless fake DOM has no parser
    this._ring.addEventListener('pointerdown', (e) => this._down(e));
    this._ring.addEventListener('pointermove', (e) => this._move(e));
    this._ring.addEventListener('pointerup', (e) => this._up(e, true));
    this._ring.addEventListener('pointercancel', (e) => this._up(e, false));
    this._ring.addEventListener('keydown', (e) => this._key(e));
    this._paint();
    this.onStep(this.stepIndex ?? 0);
  }

  destroy() {
    if (this._lrTween) cancelAnimationFrame(this._lrTween);
    this._lrTween = 0;
    super.destroy();
  }

  _live() {
    return (this.stepIndex ?? 0) >= B_HOLD;
  }

  onStep(step) {
    if (!this._ring) return;
    this._ring.classList.toggle('lr-ring--rest', step < B_HOLD);
    this._ring.setAttribute('aria-disabled', step < B_HOLD ? 'true' : 'false');
    if (step < B_HOLD) this._tweenTo(0);
    else if (step === B_HOLD) this._tweenTo(1);
    else if (this._z < 1) this._tweenTo(1);
    this._paint();
  }

  // -- The ring ------------------------------------------------------------------

  _angle(e) {
    const r = this._ring.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  }

  _down(e) {
    if (!this._live()) return;
    if (this._lrTween) { cancelAnimationFrame(this._lrTween); this._lrTween = 0; }
    this._lrDrag = { id: e.pointerId, a: this._angle(e), moved: 0 };
    try { this._ring.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    this._ring.classList.add('lr-ring--drag');
  }

  _move(e) {
    const d = this._lrDrag;
    if (!d || e.pointerId !== d.id) return;
    const a = this._angle(e);
    let da = a - d.a;
    if (da > 180) da -= 360;
    if (da < -180) da += 360;
    d.a = a;
    d.moved += Math.abs(da);
    this._z = Math.max(0, Math.min(ZMAX, this._z + da / DEG_PER_STOP));
    this._paint();
  }

  _up(e, real) {
    const d = this._lrDrag;
    if (!d || e.pointerId !== d.id) return;
    this._lrDrag = null;
    this._ring.classList.remove('lr-ring--drag');
    if (!real) return this._tweenTo(Math.round(this._z));
    // A tap (no real turn) steps one rung down, and from the dark back to the top.
    if (d.moved < 6) this._tweenTo(Math.round(this._z) >= ZMAX ? 0 : Math.round(this._z) + 1);
    else this._tweenTo(Math.round(this._z));
  }

  _key(e) {
    if (!this._live()) return;
    const k = e.key;
    const z = Math.round(this._z);
    if (k === 'ArrowRight' || k === 'ArrowDown') this._tweenTo(Math.min(ZMAX, z + 1));
    else if (k === 'ArrowLeft' || k === 'ArrowUp') this._tweenTo(Math.max(0, z - 1));
    else if (k === 'Home') this._tweenTo(0);
    else if (k === 'End') this._tweenTo(ZMAX);
    else return;
    e.preventDefault();
  }

  _tweenTo(target) {
    if (this._lrTween) { cancelAnimationFrame(this._lrTween); this._lrTween = 0; }
    const from = this._z;
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || Math.abs(target - from) < 0.001 || typeof requestAnimationFrame !== 'function') {
      this._z = target;
      this._paint();
      return;
    }
    const ms = 500 + 700 * Math.min(1, Math.abs(target - from));
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      const ease = 1 - Math.pow(1 - p, 3);
      this._z = from + (target - from) * ease;
      this._paint();
      this._lrTween = p < 1 ? requestAnimationFrame(tick) : 0;
    };
    this._lrTween = requestAnimationFrame(tick);
  }

  /** Is a ring tween still running? (drive-dom's "until idle") */
  busy() {
    return !!this._lrTween;
  }

  // -- The view --------------------------------------------------------------------

  _paint() {
    if (!this._ring || !this._glass) return;
    const z = this._z;
    if (this._turn) this._turn.setAttribute('transform', `rotate(${(z * DEG_PER_STOP).toFixed(2)} 50 50)`);
    const g = this._glass.clientWidth || 230;
    this._layers.forEach((el, i) => {
      const st = STOPS[i];
      const p = z - i;                                   // 0 = this rung fills the view
      let o = 0;
      if (p > -0.55 && p <= 0) o = (p + 0.55) / 0.55;   // grows in from small
      else if (p > 0 && p < 1) o = i === ZMAX ? 1 : p < 0.45 ? 1 : 1 - (p - 0.45) / 0.55;
      else if (p >= 1 && i === ZMAX) o = 1;
      const s = Math.pow(10, Math.min(p, 1));
      const k = Math.max(0, Math.min(1, p));             // slide the dive point to the centre
      const tx = k * (0.5 - st.ox / 100) * g * 0.76, ty = k * (0.5 - st.oy / 100) * g * 0.76;
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o > 0.001 ? '' : 'hidden';
      el.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s.toFixed(3)})`;
    });
    const near = Math.round(z);
    const st = STOPS[near];
    const r = RUNGS[st.rung];
    this._glass.classList.toggle('lr-glass--dark', z > ZMAX - 0.5);
    this._ring.setAttribute('aria-valuenow', String(near));
    this._ring.setAttribute('aria-valuetext', `${r.size}: ${st.name}`);
    const size = this.root.querySelector('.lr-now__size');
    const name = this.root.querySelector('.lr-now__name');
    if (size && size.textContent !== r.size) size.textContent = r.size;
    if (name && name.textContent !== st.name) name.textContent = st.name;
    for (const row of this.root.querySelectorAll('.lk-row')) {
      row.classList.toggle('lr-row--here', Number(row.dataset.rung) === st.rung);
    }
    this.root.querySelector('.lr-lock')?.classList.toggle('lr-lock--on', z > ZMAX - 0.5 || (this.stepIndex ?? 0) >= B_WORDS);
  }
}
