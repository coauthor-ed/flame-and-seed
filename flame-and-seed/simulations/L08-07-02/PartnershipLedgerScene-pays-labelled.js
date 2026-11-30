/**
 * PartnershipLedgerScene-pays-labelled - blk-l08-07-02-s03 (explain). The
 * paragraph by paragraph naming of the three patterns, from yesterday's
 * mutualism to the two new ones, and then the beat where the lines blur: a
 * commensal becomes a parasite when its host is weak, and a parasite that
 * kills its host quickly does worse than one that keeps it alive. One slider,
 * the host, moves both.
 *
 * Beats (splitSteps() counts 6):
 *   0 Three   - the three columns stand empty: both gain, one gains, one pays.
 *   1 Mutual  - both gain is mutualism, from yesterday: the moong and its root
 *               bacteria, and the two arrows on their own card.
 *   2 One     - one gains and the other is unaffected: commensalism. The remora
 *               and the shark, skin bacteria and you, an orchid on a branch.
 *   3 Pays    - one gains and the other pays: parasitism. The koel's chick in
 *               the crow's nest, a tapeworm in a dog, mistletoe in a tree, the
 *               malaria parasite in you.
 *   4 Blur    - the live control. The host slider weakens the shark and the
 *               remora turns parasitic; it kills the dog and the tapeworm
 *               loses its way to the next host, so the parasite that keeps
 *               its host alive is the one that spreads.
 *   5 Nails   - the three patterns again, in one line each, and the sentence
 *               that decides between them: measured, not assumed.
 *
 * DomSimulation: three columns of labelled cards that fill as the paragraphs
 * run, and a slider that changes what two of the cards say. Every move is a
 * CSS transition, so there is no frame loop and the scene comes to rest by
 * itself.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, burst } from '../shared/StoryDom.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];

/** The three columns, in the order the lesson gives them. */
const COLUMNS = [
  { key: 'mutual', name: 'mutualism', word: 'both gain', col: 'var(--sim-series-3)', first: 1, cards: [
    { a: 'moong', b: 'root bacteria', da: 49, db: 70, note: 'from yesterday' },
  ] },
  { key: 'commensal', name: 'commensalism', word: 'one gains, one unchanged', col: 'var(--sim-series-1)', first: 2, cards: [
    { a: 'remora', b: 'shark', da: 68, db: 0, note: 'the shark grows the same either way' },
    { a: 'skin bacteria', b: 'you', da: 84, db: 0, note: 'they eat what your skin sheds' },
    { a: 'orchid', b: 'tree branch', da: 66, db: 0, note: 'light and rain, nothing from the tree' },
  ] },
  { key: 'parasite', name: 'parasitism', word: 'one gains, one pays', col: 'var(--sim-series-6)', first: 3, cards: [
    { a: "koel's chick", b: 'crow', da: 94, db: -72, note: 'raised at the crow\u2019s expense' },
    { a: 'tapeworm', b: 'dog', da: 94, db: -10, note: "a dog's food, from inside the gut" },
    { a: 'mistletoe', b: 'tree', da: 89, db: -16, note: 'roots into the tree\u2019s pipes' },
    { a: 'malaria parasite', b: 'you', da: 95, db: -18, note: 'eats the haemoglobin in your red cells, then bursts them' },
  ] },
];

/** The two cards the host slider moves, and what a weak or a dead host does. */
const BLUR = [
  { key: 'remora', a: 'remora', b: 'shark', strongA: 68, strongB: 0, weakB: -22, noteStrong: 'the shark grows the same either way', noteWeak: 'a weak shark pays for the ride' },
  { key: 'tapeworm', a: 'tapeworm', b: 'dog', strongA: 94, strongB: -10, weakA: 24, weakB: -100, noteStrong: 'a dog losing weight, still walking', noteWeak: 'a dead dog is a dead end' },
];
const WEAK_BELOW = 50;

const ARROW = (d) => (d > 0 ? `\u2191 ${d}` : d < 0 ? `\u2193 ${-d}` : '0');

const CSS = STORY_DOM_CSS + `
.pg { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); min-height: 100%; box-sizing: border-box; }
.pg-cols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-3); flex: 1 1 auto; align-items: stretch; }
.sim-dom-root--portrait .pg-cols { grid-template-columns: minmax(0, 1fr); }
.pg-col {
  display: flex; flex-direction: column; gap: var(--sim-space-2);
  padding: var(--sim-space-3); min-width: 0;
  border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke);
}
.pg-name { margin: 0; font-weight: 800; font-size: var(--sim-text-lg); }
.pg-word { margin: 0; font-weight: 700; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.pg-card {
  display: flex; flex-direction: column; gap: var(--sim-space-1);
  padding: var(--sim-space-2) var(--sim-space-3);
  border: 2px solid var(--sim-border); border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-deep);
  opacity: 0; transform: translateY(10px);
  transition: opacity 0.4s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.sim-ui[data-step="1"] .pg-col:nth-child(1) .pg-card,
.sim-ui[data-step="2"] .pg-col:nth-child(-n+2) .pg-card,
.sim-ui[data-step="3"] .pg-card,
.sim-ui[data-step="4"] .pg-card,
.sim-ui[data-step="5"] .pg-card { opacity: 1; transform: none; }
.pg-pair { display: flex; align-items: center; flex-wrap: wrap; gap: var(--sim-space-1) var(--sim-space-2); font-weight: 800; font-size: var(--sim-text-sm); min-width: 0; }
.pg-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--c1); flex: 0 0 auto; }
.pg-dot--b { background: var(--c2); }
.pg-name-b { color: var(--sim-label-muted); }
.pg-deltas { display: flex; gap: var(--sim-space-2); }
.pg-d {
  padding: 2px var(--sim-space-2); border-radius: var(--sim-radius-pill);
  font-weight: 800; font-size: var(--sim-text-sm);
  background: var(--sim-track); color: var(--sim-label);
}
.pg-d--up { background: var(--sim-good); color: var(--sim-bg-deep); }
.pg-d--down { background: var(--sim-bad); color: var(--sim-bg-deep); }
.pg-note { margin: 0; font-weight: 700; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.pg-blur {
  display: flex; flex-direction: column; gap: var(--sim-space-2);
  padding: var(--sim-space-3);
  border: 3px solid var(--sim-accent); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: 0 var(--sim-lift) 0 var(--sim-accent);
  opacity: 0; transform: translateY(10px);
  transition: opacity 0.4s ease, transform 0.4s ease;
}
.sim-ui[data-step="4"] .pg-blur, .sim-ui[data-step="5"] .pg-blur { opacity: 1; transform: none; }
.pg-blurrow { display: flex; align-items: center; gap: var(--sim-space-3); flex-wrap: wrap; }
.pg-blurrow .pg-pair { font-size: var(--sim-text-md); }
.pg-take { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); justify-content: center; }
.pg-take span {
  padding: var(--sim-space-1) var(--sim-space-3); border-radius: var(--sim-radius-pill);
  font-weight: 800; font-size: var(--sim-text-md);
  background: var(--sim-accent); color: var(--sim-bg-deep);
  opacity: 0; transform: translateY(8px);
}
.sim-ui[data-step="5"] .pg-take span { animation: pg-rise 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; animation-delay: calc(0.2s + var(--i) * 0.18s); }
.pg-tag--bad { background: var(--sim-bad); color: var(--sim-bg-deep); }
.pg-tag--ok { background: var(--sim-good); color: var(--sim-bg-deep); }
.pg-foot { margin: 0; font-weight: 800; font-size: var(--sim-text-sm); color: var(--sim-label-muted); text-align: center; }
@keyframes pg-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
`;

export class PartnershipLedgerScenePaysLabelled extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 520;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The three patterns, side by side. Mutualism, from yesterday: the moong and its root bacteria both gain. ' +
    'Commensalism: the remora gains and the shark grows the same with or without it, the skin bacteria gain on ' +
    'what your skin sheds, and an orchid on a branch takes light and rain and nothing from the tree. Parasitism: ' +
    'the koel\u2019s chick is raised at the crow\u2019s expense, a tapeworm takes a dog\u2019s food from inside its gut, ' +
    'mistletoe roots into a tree\u2019s pipes, and the malaria parasite eats the haemoglobin in your red cells ' +
    'and bursts them. Then a slider for the host: weaken the shark and the remora turns from a passenger into a ' +
    'parasite, and kill the dog and the tapeworm loses its way to the next host, because a parasite that keeps ' +
    'its host alive is the one that spreads.';

  static CONTROLS = [
    { type: 'slider', id: 'host', label: 'The host:', min: 0, max: 100, step: 5, value: 100 },
  ];

  constructor(container, config) {
    super(container, config);
    this._host = 100;
  }

  async setup() {
    await super.setup();
    this.render({ css: CSS, rootClass: 'sd-wall', html: this._html() });
    this._el = this.root?.querySelector('.pg') ?? null;
    this.onStep(this.stepIndex ?? 0);
  }

  onStep(step) {
    if (step === 5 && !this._done) {
      this._done = true;
      burst(this.root);
    }
    this._paint();
    this.refit?.();
  }

  isControlHidden(id) {
    return id === 'host' ? (this.stepIndex ?? 0) < 4 : true;
  }

  getControlValue(id) { return id === 'host' ? this._host : undefined; }

  onControlChange(id, value) {
    if (id !== 'host' || this.isControlHidden(id)) return;
    const v = Number(value);
    this._host = Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 100;
    this._paint();
    this.requestUiUpdate?.();
  }

  /** The two blur rows, redrawn from the host slider every time it moves. */
  _paint() {
    if (!this._el) return;
    const weak = this._host < WEAK_BELOW;
    for (const row of BLUR) {
      const el = this._el.querySelector?.(`[data-blur="${row.key}"]`);
      if (!el) continue;
      const a = weak && row.weakA != null ? row.weakA : row.strongA;
      const b = weak && row.weakB != null ? row.weakB : row.strongB;
      const da = el.querySelector?.('[data-d="a"]');
      const db = el.querySelector?.('[data-d="b"]');
      if (da) { da.textContent = ARROW(a); da.className = `pg-d ${a > 0 ? 'pg-d--up' : a < 0 ? 'pg-d--down' : ''}`; }
      if (db) { db.textContent = ARROW(b); db.className = `pg-d ${b > 0 ? 'pg-d--up' : b < 0 ? 'pg-d--down' : ''}`; }
      const note = el.querySelector?.('[data-note]');
      if (note) note.textContent = weak ? row.noteWeak : row.noteStrong;
      // the label on each blur row says which pattern it is in right now
      const where = el.querySelector?.('[data-where]');
      if (where) {
        const flipped = weak;   // the surprising state is the one worth a red tag
        where.textContent = row.key === 'remora' ? (weak ? 'parasitism' : 'commensalism') : (weak ? 'no way on' : 'parasitism');
        where.className = `sim-tag ${flipped ? 'pg-tag--bad' : 'pg-tag--ok'}`;
      }
      el.setAttribute?.('data-weak', weak ? '1' : '0');
    }
  }

  _html() {
    const col = (c) => `
      <div class="pg-col" data-col="${c.key}" style="--c1:${c.col}">
        <h3 class="pg-name">${esc(c.name)}</h3>
        <p class="pg-word">${esc(c.word)}</p>
        ${c.cards.map((k) => `
          <div class="pg-card">
            <div class="pg-pair"><span class="pg-dot" style="--c1:${c.col}"></span>${esc(k.a)}<span class="pg-name-b">+</span><span class="pg-dot pg-dot--b" style="--c2:${c.col}"></span>${esc(k.b)}</div>
            <div class="pg-deltas">
              <span class="pg-d ${k.da > 0 ? 'pg-d--up' : k.da < 0 ? 'pg-d--down' : ''}">${esc(ARROW(k.da))}</span>
              <span class="pg-d ${k.db > 0 ? 'pg-d--up' : k.db < 0 ? 'pg-d--down' : ''}">${esc(ARROW(k.db))}</span>
            </div>
            <p class="pg-note">${esc(k.note)}</p>
          </div>`).join('')}
      </div>`;
    const blur = (r) => `
      <div class="pg-blurrow" data-blur="${r.key}">
        <span class="pg-pair"><span class="pg-dot" style="--c1:var(--sim-series-1)"></span>${esc(r.a)}<span class="pg-name-b">+</span><span class="pg-dot pg-dot--b" style="--c2:var(--sim-series-6)"></span>${esc(r.b)}</span>
        <span class="pg-d" data-d="a">${esc(ARROW(r.strongA))}</span>
        <span class="pg-d" data-d="b">${esc(ARROW(r.strongB))}</span>
        <span class="pg-note" data-note>${esc(r.noteStrong)}</span>
        <span class="sim-tag" data-where></span>
      </div>`;
    return `<div class="pg">
      <div class="pg-cols">${COLUMNS.map(col).join('')}</div>
      <div class="pg-blur" role="group" aria-label="what a weak or a dead host does">
        <div class="pg-blurrow"><span class="sim-tag sim-tag--accent">the host:</span><span class="pg-note">strong \u2192 weak, alive \u2192 dead</span></div>
        ${BLUR.map(blur).join('')}
      </div>
      <p class="pg-foot">each pair measured with and without the other</p>
      <div class="pg-take" aria-hidden="true">
        <span style="--i:0">one gains, one unchanged</span>
        <span style="--i:1">one gains, one pays</span>
        <span style="--i:2">both gain</span>
        <span style="--i:3">measured, not assumed</span>
      </div>
    </div>`;
  }
}
