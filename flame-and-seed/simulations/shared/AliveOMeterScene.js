/**
 * AliveOMeterScene - blk-l00-01-01-s02 (black-box detective). Ajji's eight cards:
 * sort them alive or not alive, then build a rule from the signs ("it is alive if
 * it ... and ...") and the Lens tests the rule against all eight cards, against
 * where YOU put them. One card always breaks it.
 *
 * Beats (five blocks, splitSteps() counts 5):
 *   0 Lens    - nothing slowed or enlarged; cards are drawings; mule and virus drawn the same size.
 *   1 Cards   - eight cards laid face down on the table.
 *   2 The list - they turn over: flame, seed, salt, mule, dahi, virus, robot, cloud.
 *   3 Sort    - tap a card to send it to Alive, tap again for Not alive.
 *   4 Rule    - pick one or two signs; Test: each card marked where the rule agrees with you.
 *               Then Kabir takes his turn: he plays the one card that breaks the rule
 *               (AliveKit breakerFor: it depends on the rule AND the sort), and a tally
 *               counts the rules he broke and the signs tried. Rewrite and test again.
 *
 * DomSimulation: a row of labelled cards and a verdict per card is the DOM case
 * (docs/simulation-authoring.md section 3); the rule builder uses the control bar.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { STORY_DOM_CSS, CAST_DOM_CSS, lensCardHtml, burst, castImg } from './StoryDom.js';
import { ALIVE_CSS, ART, CARDS, EIGHT, SIGNS, cardHtml, TICK_SVG, CROSS_SVG, breakerFor } from './AliveKit.js';
import { esc } from 'simulations/base/SimUi.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_DEAL = 1, S_FLIP = 2, S_SORT = 3, S_RULE = 4;
const SIGN_OPTS = SIGNS.map((s) => ({ value: s, label: s }));

const CSS = `
.ao { position: relative; display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-3); min-height: 360px; }
.ao-msg { align-self: center; border-color: var(--sim-accent); }
.ao-zones { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-3); }
.ao-zone { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-2); min-height: 60px;
  border: var(--sim-border); border-style: dashed; border-radius: var(--sim-radius-md); }
.ao-zone h3 { margin: 0; font-size: var(--sim-text-md); font-weight: 800; }
.ao-zone--alive { border-color: var(--sim-good); }
.ao-zone--not { border-color: var(--sim-label-muted); }
.ao-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--sim-space-2); }
.ao-table .ao-row { grid-template-columns: repeat(8, minmax(0, 1fr)); }
.sim-dom-root--portrait .ao-table .ao-row { grid-template-columns: repeat(4, minmax(0, 1fr)); }
/* The Lens is a full-screen scrim in every other story scene. Here it lands on top of
   the eight name cards and cuts them in half - the overlap probe reads "salt crystal"
   x "THE LENS" in both themes - so in this scene it is a band under the row instead.
   The zones are empty on this beat (all eight cards are still in the table), so the
   band has clear air to sit in and the card names are all readable. */
.ao .sd-lens { position: static; inset: auto; display: block; padding: 0; background: none; }
.ao .sd-lens__card { width: 100%; box-shadow: none; }
.sim-dom-root--portrait .ao-zones { grid-template-columns: minmax(0, 1fr); }
.ao-back { visibility: hidden; }
.ao[data-step="1"] .ak-card .ak-art, .ao[data-step="1"] .ak-card .ak-name { visibility: hidden; }
.ao[data-step="1"] .ak-card { background: var(--sim-surface-raised); outline: 3px dashed var(--sim-label-muted); outline-offset: -10px;
  animation: ao-deal 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; animation-delay: calc(var(--i) * 0.08s); }
.ao[data-step="2"] .ak-card { animation: ao-flip 0.45s ease both; animation-delay: calc(var(--i) * 0.1s); }
.ao-res { display: grid; place-items: center; width: 28px; height: 28px; font-weight: 800; font-size: var(--sim-text-md); border-radius: 50%; color: var(--sim-bg-deep); }
.ao-res--ok { background: var(--sim-good); }
.ao-res--bad { background: var(--sim-bad); }
.ao-rule { align-self: center; font-weight: 800; font-size: var(--sim-text-lg); padding: var(--sim-space-2) var(--sim-space-4);
  border: var(--sim-border); border-color: var(--sim-accent); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); }
.ao-rule:empty { display: none; }
.ao-kabir { display: none; align-items: flex-end; gap: var(--sim-space-3); }
.ao[data-step="4"] .ao-kabir { display: flex; }
.ao-kabir .sd-cast { width: 72px; height: 72px; border-color: var(--sim-series-2); }
.ao-say { flex: 1 1 auto; min-width: 0; position: relative; display: flex; flex-direction: row; align-items: center; gap: var(--sim-space-3);
  padding: var(--sim-space-2) var(--sim-space-3); border-color: var(--sim-series-2);
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-series-2) 50%, var(--sim-bg-deep)); }
.ao-say::before { content: ''; position: absolute; inset: auto auto 14px -9px; width: 14px; height: 14px; transform: rotate(45deg);
  background: var(--sim-bg-surface); border-left: 2px solid var(--sim-series-2); border-bottom: 2px solid var(--sim-series-2); }
.ao-say__text { flex: 1 1 auto; min-width: 0; margin: 0; font-weight: 700; font-size: var(--sim-text-md); line-height: 1.3; }
.ao-say__who { display: block; font-weight: 800; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.ao-say .ak-art { width: 56px; flex: none; }
.ao-say--new { animation: sd-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.ao-score { display: flex; margin-top: var(--sim-space-1); gap: var(--sim-space-2); flex-wrap: wrap; justify-content: center; }
.ao-score:empty { display: none; }
.ao-score .sim-tag { border-color: var(--sim-series-2); }
.ao-score .ao-done { background: var(--sim-series-2); color: var(--sim-bg-deep); }
.ak-card.ao-kabir-card { outline: 4px solid var(--sim-series-2); outline-offset: 2px; }
.sim-dom-root--portrait .ao-kabir .sd-cast { width: 56px; height: 56px; }
.sim-dom-root--portrait .ao-say .ak-art { width: 48px; }
@keyframes ao-deal { from { transform: translateY(-40px) rotate(-8deg); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes ao-flip { 0% { transform: rotateY(90deg); } 100% { transform: rotateY(0); } }
`;

export class AliveOMeterScene extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 592;      // beat 4 worst state: the rule, Kabir's turn and a lopsided sort (sim-layout: 592)
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 770;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Eight cards: a candle flame, a moong seed, a salt crystal growing in brine, a mule, a bowl of dahi, a virus, a ' +
    'robot vacuum cleaner and a monsoon cloud. Sort them into alive and not alive by tapping, then build a rule from ' +
    'the signs of life; the Lens tests the rule against every card and marks where it disagrees with your sort.';

  static CONTROLS = [
    { type: 'select', id: 'sign1', label: 'Alive if it:', options: SIGN_OPTS },
    { type: 'select', id: 'sign2', label: 'and:', options: [{ value: 'none', label: '(nothing else)' }, ...SIGN_OPTS] },
    { type: 'button', id: 'test', label: 'Test my rule' },
  ];

  constructor(container, config) {
    super(container, config);
    this._where = Object.fromEntries(EIGHT.map((id) => [id, 'table']));
    this._sign1 = 'eats';
    this._sign2 = 'none';
    this._tested = null;
    this._kabir = null;          // Kabir's last play: { card, mood, line, fits }
    this._played = [];           // cards he has played, so he varies them
    this._rules = new Set();     // distinct rules he has broken
    this._tried = new Set();     // signs used in a tested rule
  }

  async setup() {
    await super.setup();
    this.render({
      css: STORY_DOM_CSS + CAST_DOM_CSS + ALIVE_CSS + CSS,
      rootClass: 'sd-wall',
      html: `<div class="ao" data-step="0">
        <span class="sim-tag ao-msg"></span>
        <div class="ao-rule"></div>
        <div class="ao-table"><div class="ao-row" data-zone="table"></div></div>
        <div class="ao-zones">
          <section class="ao-zone ao-zone--alive"><h3>Alive</h3><div class="ao-row" data-zone="alive"></div></section>
          <section class="ao-zone ao-zone--not"><h3>Not alive</h3><div class="ao-row" data-zone="not"></div></section>
        </div>
        <div class="ao-kabir">${castImg('kabir', 'default')}<div class="sim-card ao-say">
          <p class="ao-say__text"></p></div></div>
        <div class="ao-lens"></div>
      </div>`,
    });
    this._el = this.root?.querySelector('.ao');
    this.root?.addEventListener('click', (e) => {
      const card = e.target.closest?.('[data-card]');
      if (card) this._tap(card.dataset.card);
    });
    this.onStep(this.stepIndex ?? 0);
  }

  isControlHidden() {
    return this.stepIndex !== S_RULE;
  }

  getControlValue(id) {
    if (id === 'sign1') return this._sign1;
    if (id === 'sign2') return this._sign2;
    return undefined;
  }

  onControlChange(id, value) {
    if (this.isControlHidden(id)) return;
    if (id === 'sign1' && SIGNS.includes(value)) this._sign1 = value;
    else if (id === 'sign2') this._sign2 = value;
    else if (id === 'test') this._test();
    if (id !== 'test') { this._tested = null; this._kabir = null; }
    this._paint();
    this.requestUiUpdate?.();
  }

  onStep(step) {
    if (!this._el) return;
    this._el.dataset.step = String(step);
    const lens = this._el.querySelector('.ao-lens');
    if (lens) lens.innerHTML = step === S_LENS ? lensCardHtml([
      { icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="var(--sim-series-2)"/></svg>', text: 'nothing slowed or enlarged' },
      { icon: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="3" fill="var(--sim-series-1)"/></svg>', text: 'the cards are drawings' },
      { icon: '<svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="6" fill="var(--sim-series-8)"/><circle cx="18" cy="12" r="6" fill="var(--sim-series-4)"/></svg>', text: 'mule and virus drawn the same size', sub: 'a lie of at least ten million times' },
    ]) : '';
    if (step < S_SORT) for (const id of EIGHT) this._where[id] = 'table';
    this._tested = null;
    this._kabir = null;
    this._paint();
  }

  _tap(id) {
    if (this.stepIndex < S_SORT) return;
    const w = this._where[id];
    this._where[id] = w === 'alive' ? 'not' : 'alive';
    this._tested = null;
    this._kabir = null;
    this._paint();
  }

  /** Does the rule call this card alive? */
  _rule(id) {
    const s = CARDS[id].signs;
    const a = s[SIGNS.indexOf(this._sign1)];
    const b = this._sign2 === 'none' ? 1 : s[SIGNS.indexOf(this._sign2)];
    return !!(a && b);
  }

  _test() {
    const sorted = EIGHT.filter((id) => this._where[id] !== 'table');
    const res = {};
    for (const id of sorted) res[id] = this._rule(id) === (this._where[id] === 'alive');
    this._tested = res;
    // Kabir's turn: the card that breaks this rule, against this sort.
    this._kabir = breakerFor(this._sign1, this._sign2, this._where, this._played);
    if (this._kabir) {
      this._played.push(this._kabir.card);
      const two = this._sign2 !== 'none' && this._sign2 !== this._sign1;
      this._rules.add(two ? [this._sign1, this._sign2].sort().join('+') : this._sign1);
      const before = this._tried.size;
      this._tried.add(this._sign1);
      if (two) this._tried.add(this._sign2);
      if (before < SIGNS.length && this._tried.size === SIGNS.length) burst(this.root);
      this._kabirNew = true;
    }
  }

  _paint() {
    if (!this._el) return;
    const step = this.stepIndex ?? 0;
    const zones = { table: [], alive: [], not: [] };
    EIGHT.forEach((id, i) => zones[this._where[id]].push([id, i]));
    for (const [z, list] of Object.entries(zones)) {
      const row = this._el.querySelector(`[data-zone="${z}"]`);
      if (!row) continue;
      row.innerHTML = list.map(([id, i]) => {
        let cls = '';
        const t = this._tested?.[id];
        if (t === true) cls = 'ak-card--good';
        if (t === false) cls = 'ak-card--bad';
        if (this._kabir?.card === id) cls += ' ao-kabir-card';
        return cardHtml(id, { cls }).replace('class="sim-card', `style="--i:${i}" class="sim-card`);
      }).join('');
      for (const [id] of list) {
        const t = this._tested?.[id];
        const slot = row.querySelector(`[data-card="${id}"] .ak-slot`);
        if (slot && t != null) slot.innerHTML = `<span class="ao-res ao-res--${t ? 'ok' : 'bad'}" aria-label="${t ? 'the rule agrees' : 'the rule disagrees'}">${t ? TICK_SVG : CROSS_SVG}</span>`;
      }
    }
    const table = this._el.querySelector('.ao-table');
    if (table) table.style.display = zones.table.length ? '' : 'none';
    const zonesEl = this._el.querySelector('.ao-zones');
    if (zonesEl) zonesEl.style.display = step >= S_SORT ? '' : 'none';
    const rule = this._el.querySelector('.ao-rule');
    if (rule) rule.textContent = step === S_RULE ? `Alive if it ${this._sign1}${this._sign2 !== 'none' ? ` and ${this._sign2}` : ''}.` : '';
    this._paintKabir(zones.table.length);
    const msg = this._el.querySelector('.ao-msg');
    if (msg) {
      let text = '';
      if (step === S_DEAL) text = 'Ajji puts eight cards on the table';
      if (step === S_FLIP) text = 'eight cards';
      if (step === S_SORT) text = zones.table.length ? 'tap a card: Alive; tap again: Not alive' : 'all sorted. Now a rule';
      if (step === S_RULE) {
        if (!this._tested) text = zones.table.length ? 'sort every card first, then test' : 'pick signs, then Test my rule';
        else {
          const bad = Object.values(this._tested).filter((v) => !v).length;
          // Every sign is 0 for the dry seed, so a rule that fits means the seed went to Not alive.
          text = bad ? `your rule breaks on ${bad} card${bad > 1 ? 's' : ''}` : 'it fits. Is the seed really not alive?';
        }
      }
      if (step === S_RULE && this._kabir) text = '';   // Kabir's line says it
      msg.textContent = text;
      msg.style.display = text ? '' : 'none';
    }
    this.refit?.();
  }

  /** Kabir's corner on the rule beat: his face, his line, the card he plays, the tally. */
  _paintKabir(unsorted) {
    const box = this._el.querySelector('.ao-kabir');
    const say = this._el.querySelector('.ao-say');
    if (!box || !say) return;
    const k = this._kabir;
    const mood = k ? k.mood : 'default';
    const img = box.querySelector('.sd-cast');
    if (img && img.dataset.mood !== mood) img.outerHTML = castImg('kabir', mood, { cls: 'sd-cast--pop' });
    let line;
    if (k) line = k.line;
    else if (unsorted) line = 'Sort every card first. Then it is my turn.';
    else line = 'Test your rule. I will find a card that breaks it.';
    const n = this._rules.size;
    const all = this._tried.size === SIGNS.length;
    const score = n ? `<span class="ao-score" aria-live="polite"><span class="sim-tag">rules Kabir broke: ${n}</span>`
      + `<span class="sim-tag">signs tried: ${this._tried.size} of ${SIGNS.length}</span>`
      + (all ? '<span class="sim-tag ao-done">all seven tried. He broke every rule</span>' : '') + '</span>' : '';
    say.innerHTML = `<div class="ao-say__text"><span class="ao-say__who">Kabir</span>${esc(line)}${score}</div>${k ? ART[k.card] : ''}`;
    say.classList.toggle('ao-say--new', !!this._kabirNew);
    this._kabirNew = false;
  }
}
