/**
 * FirstLineScene - blk-l00-01-04-s05 (story, practice). Ajji opens the notebook
 * to its first ruled page. The learner writes the first line: they tick the
 * signs that go in the Flame column, from the seven of L00-01-01. Kabir then
 * attacks the line with the cards from L00-01-01 that break it:
 *   - the flame, always (it does every sign, so any line calls it alive);
 *   - the dry seed, if any sign is ticked (it does none of them, yet it grows);
 *   - the mule, if "reproduces" is ticked (it never has young, yet it lives).
 * The notebook then writes the line in ink, with the learner's picks and
 * Kabir's verdict. Practice only: s05-line and the graded questions keep the
 * canonical five-sign line.
 *
 * Beats (three paragraphs, splitSteps() counts 3):
 *   0 Page   - the first ruled page, three columns, the line still blank.
 *   1 Line   - tick the signs; "Kabir's turn" brings his cards. Re-ticking
 *              clears his cards, so the learner can try another line.
 *   2 Stays  - the line goes in ink with Kabir's verdict and is locked. With
 *              nothing ticked, the usual five-sign line is written instead.
 *
 * DomSimulation: a ruled page of text plus chips and cards, the DOM row of
 * docs/simulation-authoring.md section 3. Controls are woven into the page
 * (the sign chips sit under the Flame column), no host CONTROLS strip.
 * A separate folder scene, because shared/LedgerKit.js LedgerBookScene is
 * used by every Book's closing slide.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { esc } from 'simulations/base/SimUi.js';
import { STORY_DOM_CSS, castImg, CAST_DOM_CSS, burst } from '../shared/StoryDom.js';
import { LEDGER_CSS, LEDGER_PAGE_CSS, COLS } from '../shared/LedgerKit.js';
import { SIGNS, ART, ALIVE_CSS, TICK_SVG } from '../shared/AliveKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const USUAL = ['eats', 'breathes', 'grows', 'moves', 'reproduces'];

const ATTACKS = {
  flame: { name: 'the flame', label: 'flame', text: 'It does all of these. Your line calls it alive.' },
  dryseed: { name: 'the dry seed', label: 'dry seed', text: 'It does none of these, yet it sprouts. Your line calls it dead.' },
  mule: { name: 'the mule', label: 'mule', text: 'It never has young, yet it lives. Your line calls it not alive.' },
};

const AJJI = [
  'The first ruled page. Three columns: Flame, Live seed, Boiled seed.',
  'Tick what the flame does. That is your line for the Flame column.',
  'Your line stays in the notebook. A better line will cross it out later.',
];

/** Which cards break a Flame column made of these signs. */
function attacksFor(picks) {
  const out = ['flame'];
  if (picks.length) out.push('dryseed');
  if (picks.includes('reproduces')) out.push('mule');
  return out;
}

function listNames(ids) {
  const n = ids.map((id) => ATTACKS[id].name);
  if (n.length < 2) return n[0] ?? '';
  return `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
}

const CSS = `
.fl { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-3); }
.fl .sd-cast { width: 48px; height: 48px; }
.fl-talk { display: flex; align-items: center; gap: var(--sim-space-2); }
.fl-talk--kabir { flex-direction: row-reverse; text-align: right; }
.fl-say { margin: 0; padding: 6px 12px; border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); font-size: var(--sim-text-sm); font-weight: 700; line-height: 1.3; min-width: 0; }

.fl .lk-page { gap: 0; }
.fl-line .lk-cell { min-height: 1.3em; }
.fl-line .fl-flame:empty::before { content: 'tick below'; color: var(--sim-label-muted); font-style: italic; font-weight: 600; }
.fl[data-step="0"] .fl-flame:empty::before { content: ''; }
.fl[data-step="0"] .fl-line .lk-col1, .fl[data-step="0"] .fl-line .lk-col2 { visibility: hidden; }
.fl-line[data-ink="pencil"] .lk-cell { color: var(--sim-label-muted); font-style: italic; animation: none; }
.fl-line[data-ink="pencil"] .fl-flame { border-bottom: 2px dashed var(--sim-label-muted); }
.fl-line[data-ink="ink"] .lk-cell { color: var(--sim-label); font-style: normal; animation: lk-ink 0.45s ease both; }
.fl-line[data-ink="ink"] .lk-col2 { animation-delay: 0.16s; }
.fl-line[data-ink="ink"] .lk-col0 { animation-delay: 0s; }
.fl-line[data-ink="ink"] .lk-col1 { animation-delay: 0.08s; }
.fl-verdict:empty { display: none; }
.fl-line[data-ink="ink"] .fl-verdict { color: var(--sim-label); font-weight: 800; font-style: normal; animation: lk-ink 0.45s 0.24s ease both; }

.fl-pick { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.fl[data-step="0"] .fl-pick { visibility: hidden; }
.fl[data-step="2"] .fl-pick { display: none; }
.fl-pick__lead { font-size: var(--sim-text-sm); font-weight: 800; color: var(--sim-flame); margin-right: 2px; }
.fl-sign { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; min-height: 34px;
  font: inherit; font-size: var(--sim-text-sm); font-weight: 800; color: var(--sim-label); cursor: pointer;
  border: 2px solid var(--sim-label-muted); border-radius: 999px; background: var(--sim-bg-surface);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-label-muted) 55%, var(--sim-bg-deep)); }
.fl-sign .ak-glyph { display: none; }
.fl-sign[aria-pressed="true"] { border-color: var(--sim-flame); background: color-mix(in oklab, var(--sim-flame) 18%, var(--sim-bg-surface));
  box-shadow: 0 3px 0 var(--sim-flame); }
.fl-sign[aria-pressed="true"] .ak-glyph { display: inline-block; color: var(--sim-flame); }
.fl-sign:disabled { cursor: default; opacity: 0.55; }
.fl-sign[aria-pressed="true"]:disabled { opacity: 1; }
.fl-go { flex: none; margin-right: auto; padding: 6px 14px; min-height: 38px; font: inherit; font-size: var(--sim-text-sm); font-weight: 800;
  color: var(--sim-bg-surface); background: var(--sim-accent); border: none; border-radius: 999px; cursor: pointer;
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 60%, var(--sim-bg-deep)); }
.fl-go:disabled { background: var(--sim-label-muted); cursor: default; box-shadow: none; }
.fl-go[hidden] { display: none; }

.fl-cards { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-2); min-height: 0; }
.fl-cards:empty { display: none; }
.fl-hit { display: flex; align-items: center; gap: var(--sim-space-2); padding: 6px; min-width: 0;
  border: 3px solid var(--sim-bad); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface);
  box-shadow: 0 var(--sim-lift) 0 var(--sim-bad); animation: fl-slam 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.fl-hit:nth-child(2) { animation-delay: 0.35s; }
.fl-hit:nth-child(3) { animation-delay: 0.7s; }
.fl-hit .ak-art { width: 54px; flex: none; }
.fl-hit p { margin: 0; font-size: var(--sim-text-sm); font-weight: 700; line-height: 1.25; min-width: 0; }
.fl-hit p b { display: block; font-size: var(--sim-text-sm); color: var(--sim-bad); }
.sim-dom-root--portrait .fl-cards { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .fl-talk--kabir { flex-wrap: wrap; }
.sim-dom-root--portrait .fl-go { margin-right: 0; width: 100%; }
@keyframes fl-slam { from { transform: translateY(-18px) rotate(-4deg) scale(1.15); opacity: 0; } to { transform: none; opacity: 1; } }
`;

export class FirstLineScene extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 520;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 900;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The first ruled page of the notebook, with three columns: Flame, Live seed, Boiled seed. You tick the signs ' +
    'that go in the Flame column, from eats, breathes, grows, moves, responds, reproduces and dies. Kabir then ' +
    'shows the cards that break your line: the flame always, the dry seed if you ticked any sign, the mule if you ' +
    'ticked reproduces. The notebook writes your line in ink with his verdict, and the line stays.';

  constructor(container, config) {
    super(container, config);
    this._picks = [];
    this._attacked = false;
    this._usual = false;
  }

  async setup() {
    await super.setup();
    const head = `<div class="lk-row lk-row--head"><span class="lk-book"></span>${COLS.map((c, i) => `<span class="lk-cell lk-col${i}">${c}</span>`).join('')}</div>`;
    this.render({
      css: STORY_DOM_CSS + LEDGER_CSS + LEDGER_PAGE_CSS + ALIVE_CSS + CAST_DOM_CSS + CSS,
      rootClass: 'sd-wall',
      html: `<div class="fl" data-step="0">
        <div class="fl-talk"><span class="fl-face fl-face--ajji"></span>
          <p class="fl-say" aria-live="polite" aria-label="Ajji says"><span class="fl-ajji"></span></p></div>
        <div class="lk-page">${head}
          <div class="lk-row lk-row--now fl-line" data-ink="pencil">
            <span class="lk-book">Prologue</span>
            <span class="lk-cell lk-col0 fl-flame"></span>
            <span class="lk-cell lk-col1">all of these, eventually</span>
            <span class="lk-cell lk-col2">none of these</span>
            <span class="lk-verdict fl-verdict"></span>
          </div>
        </div>
        <div class="fl-pick" role="group" aria-label="Signs for the Flame column">
          <span class="fl-pick__lead">Flame:</span>
          ${SIGNS.map((s) => `<button type="button" class="fl-sign" data-sign="${s}" aria-pressed="false">${TICK_SVG}${esc(s)}</button>`).join('')}
        </div>
        <div class="fl-talk fl-talk--kabir"><span class="fl-face fl-face--kabir"></span>
          <p class="fl-say" aria-live="polite" aria-label="Kabir says"><span class="fl-kabir"></span></p>
          <button type="button" class="fl-go">Kabir's turn</button></div>
        <div class="fl-cards"></div>
      </div>`,
    });
    this._el = this.root?.querySelector('.fl');
    this.root?.querySelector('.fl-face--ajji')?.insertAdjacentHTML('beforeend', castImg('ajji', 'explain'));
    this.root?.addEventListener('click', (e) => this._onClick(e));
    this.onStep(this.stepIndex ?? 0);
  }

  _onClick(e) {
    const step = this.stepIndex ?? 0;
    if (step !== 1) return;
    const sign = e.target.closest?.('.fl-sign');
    if (sign) {
      const s = sign.dataset.sign;
      this._picks = this._picks.includes(s) ? this._picks.filter((x) => x !== s) : SIGNS.filter((x) => x === s || this._picks.includes(x));
      this._attacked = false;
      this._usual = false;
      this._paint(true);
      return;
    }
    if (e.target.closest?.('.fl-go') && this._picks.length) {
      this._attacked = true;
      this._paint(true);
    }
  }

  onStep(step) {
    if (!this._el) return;
    if (step === 2 && !this._picks.length) {
      this._picks = USUAL.slice();
      this._usual = true;
    }
    if (step === 2) this._attacked = true;
    this._paint(false);
  }

  _paint(fromClick) {
    const el = this._el;
    if (!el) return;
    const step = this.stepIndex ?? 0;
    el.dataset.step = String(step);
    const picks = this._picks;
    const atk = this._attacked ? attacksFor(picks) : [];

    el.querySelector('.fl-ajji').textContent = step === 2 && this._usual
      ? 'Nothing ticked, so here is the usual first line. It stays in the notebook.'
      : AJJI[step];

    el.querySelectorAll('.fl-sign').forEach((b) => {
      b.setAttribute('aria-pressed', picks.includes(b.dataset.sign) ? 'true' : 'false');
      b.disabled = step !== 1;
    });
    const go = el.querySelector('.fl-go');
    go.hidden = step !== 1;
    go.disabled = !picks.length || this._attacked;
    go.textContent = !picks.length ? 'tick a sign first' : this._attacked ? 'Kabir has had his turn' : "Kabir's turn";

    const line = el.querySelector('.fl-line');
    const ink = step === 2 ? 'ink' : 'pencil';
    if (line.dataset.ink !== ink) line.dataset.ink = ink;
    el.querySelector('.fl-flame').textContent = picks.join(', ');
    el.querySelector('.fl-verdict').textContent = step === 2
      ? `Kabir: "${listNames(atk).replace(/^t/, 'T')} ${atk.length > 1 ? 'break' : 'breaks'} it. You lose this round."`
      : '';

    let mood = 'think';
    let say = step === 0 ? 'A notebook? Write anything you like. I will break it.'
      : picks.length ? 'Is that your line? Press for my turn.' : 'Write your line first. Then it is my turn.';
    if (atk.length) {
      mood = 'proud';
      say = `${atk.length} ${atk.length > 1 ? 'cards break' : 'card breaks'} your line.`;
    }
    const face = el.querySelector('.fl-face--kabir');
    if (face.dataset.mood !== mood) {
      face.dataset.mood = mood;
      face.innerHTML = castImg('kabir', mood, { cls: 'sd-cast--pop' });
    }
    el.querySelector('.fl-kabir').textContent = say;

    const cards = el.querySelector('.fl-cards');
    const key = atk.join(',');
    if (cards.dataset.key !== key) {
      cards.dataset.key = key;
      cards.innerHTML = atk.map((id) => `<div class="fl-hit" data-card="${id}">${ART[id]}
        <p><b>${esc(ATTACKS[id].label)}</b>${esc(ATTACKS[id].text)}</p></div>`).join('');
      if (fromClick && atk.length) burst(cards, 14);
    }
    this.refit?.();
  }
}
