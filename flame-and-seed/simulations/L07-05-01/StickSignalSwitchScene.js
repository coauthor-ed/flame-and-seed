/**
 * StickSignalSwitchScene - blk-l07-05-01-s03 (observe). Build a body out of the
 * moong's own cells, one dial at a time: stick, then signal, then different
 * switches. Each dial grows a different colony on the same soil, and the
 * readouts say what that colony can do.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens    - the honesty card: cells drawn far too big, drawn sizes are not
 *               to scale, each ability really took millions of years.
 *   1 Stick   - one cell on the soil. Turn stick on, run, read what it can do,
 *               then try a dry day. The clump stops at 1.0 mm and dies.
 *   2 Signal  - stick is on. Add signal, run, and watch the warning cross the
 *               clump when one edge dries. The size does not move.
 *   3 Switches- both on. Add different switches, run, and read the three jobs:
 *               coat at the surface, store inside, grip at the base. 12 mm.
 *   4 Order   - all three on. Turn dials off and on again in any order; each
 *               distinct world goes into the log.
 *
 * Canvas: cells packing into a clump, a warning wave crossing it, a caterpillar
 * biting the edge and a body regrowing its tip are all continuous motion.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, mix, darken, font, drawClockIcon, leader } from '../shared/StoryKit.js';
import {
  Colony, ABIL_LABEL, CAN, PANEL, COL_X, GROUND, BODY_H, MOONG, WAVE_S, CELL_MM,
  drawVerandah, drawMoong, drawScalePair, drawPanelCard, drawRow, drawAbilityCard,
  drawCaterpillar, mmText, countText, cellCount, powerKey, powerText, POWER_LABEL, LADDER_KEYS,
} from './StickSignalSwitchKit.js';

const S_LENS = 0, S_STICK = 1, S_SIGNAL = 2, S_SWITCH = 3, S_ORDER = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_STICK, dwellMs: null }],
  [{ idx: S_SIGNAL, dwellMs: null }],
  [{ idx: S_SWITCH, dwellMs: null }],
  [{ idx: S_ORDER, dwellMs: null }],
];
const CARDS = [
  { id: 'stick', x: 12 }, { id: 'signal', x: 150 }, { id: 'switches', x: 288 },
];
const CARD_Y = 76, CARD_W = 130, CARD_H = 66;
const PRESET = {
  [S_LENS]: { stick: false, signal: false, switches: false },
  [S_STICK]: { stick: false, signal: false, switches: false },
  [S_SIGNAL]: { stick: true, signal: false, switches: false },
  [S_SWITCH]: { stick: true, signal: true, switches: false },
  [S_ORDER]: { stick: true, signal: true, switches: true },
};

export class StickSignalSwitchScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A colony of the moong\'s cells on a soil bed, with three dials: stick, signal and different switches. ' +
    'Stick alone makes a clump that stops at 1.0 millimetre, its inner cells starved and every cell doing every ' +
    'job. Adding signal lets one drying edge warn the far side within two seconds but does not make the clump any ' +
    'bigger. Adding different switches grows a body of 12 millimetres: coat cells at the surface, store cells ' +
    'inside, grip cells at the base. Without a coat the colony dies at the first dry day and a caterpillar eats ' +
    'the edge; with one it survives the dry day and regrows what the caterpillar took.';

  static CONTROLS = [
    { type: 'select', id: 'stick', label: 'Stick:', options: [
      { value: 'off', label: 'off' }, { value: 'on', label: 'on' },
    ] },
    { type: 'select', id: 'signal', label: 'Signal:', options: [
      { value: 'off', label: 'off' }, { value: 'on', label: 'on' },
    ] },
    { type: 'select', id: 'switches', label: 'Switches:', options: [
      { value: 'off', label: 'off' }, { value: 'on', label: 'on' },
    ] },
    { type: 'button', id: 'run', label: 'Run' },
    { type: 'button', id: 'dry', label: 'Try a dry day' },
    { type: 'button', id: 'cat', label: 'Try a caterpillar' },
  ];

  constructor(container, config) {
    super(container, config);
    this._p = { stick: false, signal: false, switches: false };
    this._colony = new Colony();
    this._log = [];
    this._verdict = null;
    this._verdictAge = -1;
    this._burstAge = -1;
    this._celebrated = false;
    this._shown = { mm: `${CELL_MM} mm`, n: '1', shape: 'one cell' };
    this._refresh();
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 7, y, 9, 0, Math.PI * 2);
        g.fillStyle = c.mold; g.fill();
        g.beginPath(); g.arc(x + 9, y - 3, 1.8, 0, Math.PI * 2);
        g.fillStyle = c.label; g.fill();
        g.strokeStyle = c.labelMuted; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x - 7, y + 12); g.lineTo(x + 9, y - 14); g.stroke();
      }, text: 'cells drawn far too big', sub: `a real cell is ${CELL_MM} mm` },
      { icon: (g, x, y) => {
        g.strokeStyle = c.s2; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - 15, y + 7); g.lineTo(x + 15, y + 7); g.stroke();
        for (const dx of [-15, -5, 5, 15]) { g.beginPath(); g.moveTo(x + dx, y + 7); g.lineTo(x + dx, y + 1); g.stroke(); }
        g.beginPath(); g.arc(x - 11, y - 5, 4, 0, Math.PI * 2); g.fillStyle = c.mold; g.fill();
        g.fillStyle = c.s3; g.fillRect(x + 4, y - 14, 9, 18);
      }, text: 'drawn sizes are not to scale', sub: 'the chips give the real mm' },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'each ability took millions of years', sub: 'here they are dials' },
    ];
  }

  enter(stage) {
    this._p = { ...PRESET[stage] };
    this._colony.reset(this._p);
    // the record carries on into the last beat: the learner is asked to try the
    // three abilities in any order, so the log they built is what they judge it on
    if (stage === S_LENS || stage === S_STICK) { this._log = []; this._celebrated = false; }
    this._verdict = null;
    this._verdictAge = -1;
    this._burstAge = -1;
    this._refresh();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._colony.busy; }

  getControlValue(id) {
    if (id === 'stick' || id === 'signal' || id === 'switches') return this._p[id] ? 'on' : 'off';
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'stick' || id === 'signal' || id === 'switches') {
      this._p[id] = value === 'on';
      this._verdict = null;
      this._verdictAge = -1;
      this._colony.reset(this._p, true);
    } else if (id === 'run') {
      this._verdict = null;
      this._verdictAge = -1;
      this._colony.run();
    } else if (id === 'dry') {
      this._verdict = null;
      this._verdictAge = -1;
      this._colony.startTest('dry');
    } else if (id === 'cat') {
      this._verdict = null;
      this._verdictAge = -1;
      this._colony.startTest('cat');
    }
    this._refresh();
    this.requestUiUpdate?.();
  }

  // -- Pointer: tap a dial card -------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._colony.busy) return;
    for (const card of CARDS) {
      if (p.x >= card.x && p.x <= card.x + CARD_W && p.y >= CARD_Y - 8 && p.y <= CARD_Y + CARD_H + 8) {
        this._p[card.id] = !this._p[card.id];
        this._verdict = null;
        this._verdictAge = -1;
        this._colony.reset(this._p, true);
        this._refresh();
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Model ---------------------------------------------------------------------

  busy() { return this._colony.busy; }

  update(d) {
    const ev = this._colony.step(d);
    // the coat and the tip only count on a colony the cells are stuck in, so
    // every chip here asks the model, never the switches dial on its own
    const jobs = this._colony.jobs;
    if (ev === 'grown') this._logRun();
    else if (ev === 'dry:warn') {
      this._verdict = this._p.signal
        ? { text: `warned in ${WAVE_S} s`, bg: 'good' }
        : { text: 'no warning crossed', bg: 'bad' };
      this._verdictAge = 0;
    } else if (ev === 'dry:end') {
      this._verdict = jobs
        ? { text: 'survives the dry day', bg: 'good' }
        : { text: 'dies in the drought', bg: 'bad' };
      this._verdictAge = 0;
      if (jobs) { this._burstAge = 0; this.celebrate(COL_X, GROUND - BODY_H / 2, 24); }
    } else if (ev === 'cat:bite') {
      this._verdict = jobs
        ? { text: 'the coat holds it off', bg: 'good' }
        : { text: 'nibbled at the edge', bg: 'bad' };
      this._verdictAge = 0;
    } else if (ev === 'cat:end') {
      this._verdict = jobs
        ? { text: 'the tip regrew it', bg: 'good' }
        : { text: 'no new growth', bg: 'bad' };
      this._verdictAge = 0;
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._burstAge >= 0) this._burstAge += d;
    const keys = this._log.map((r) => r.key);
    if (!this._celebrated && LADDER_KEYS.every((k) => keys.includes(k))) {
      // the find, not the button press: all three worlds are in the log
      this._celebrated = true;
      this._burstAge = 0;
      this._verdict = { text: 'three worlds, one body', bg: 'good' };
      this._verdictAge = 0;
      this.celebrate(COL_X, 240, 30);
    }
  }

  _logRun() {
    const key = powerKey(this._p);
    const row = { key, label: POWER_LABEL[key], mm: mmText(this._p), col: this._colony.jobs ? 's3' : this._p.stick ? 's2' : 'labelMuted' };
    const at = this._log.findIndex((r) => r.key === key);
    if (at >= 0) this._log.splice(at, 1);
    this._log.push(row);
    if (this._log.length > 5) this._log.shift();
    this._refresh();
  }

  _refresh() {
    const p = this._p;
    this._shown.mm = mmText(p);
    this._shown.n = countText(cellCount(p, this._colony.split));
    this._shown.shape = !p.stick ? 'one cell' : p.switches ? 'a body' : 'a ball';
  }

  // -- Draw -------------------------------------------------------------------------

  draw(ctx, c, t) {
    const k = this._colony;
    drawVerandah(ctx, c, t, { sun: k.test?.kind === 'dry' ? 1 : k.dryK });
    if (this.stage === S_LENS) {
      drawMoong(ctx, c, MOONG.x, GROUND - 4, MOONG.s, t);
      return;
    }
    drawMoong(ctx, c, MOONG.x, GROUND - 4, MOONG.s, t);
    drawScalePair(ctx, c, t);
    k.draw(ctx, c, t);
    const cat = k.catAt();
    if (cat) drawCaterpillar(ctx, c, cat.x, cat.y, 1, t, { chew: cat.chew, blocked: cat.blocked });
    this._drawCards(ctx, c, t);
    this._drawPanel(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  _drawCards(ctx, c, t) {
    for (const card of CARDS) {
      drawAbilityCard(ctx, c, card.x, CARD_Y, CARD_W, CARD_H, card.id, this._p[card.id], t);
    }
  }

  _drawChips(ctx, c, t) {
    const k = this._colony;
    const q = popAt(this.age, 0.25);
    if (k.test) {
      const label = k.test.kind === 'dry' ? 'dry day' : 'a caterpillar';
      pill(ctx, c, label, 226, 28, { bg: c.warning, size: 15, ...(q || {}) });
    } else {
      pill(ctx, c, powerText(this._p), 226, 28, { bg: c.s5, size: 15, ...(q || {}) });
    }
    // the test that is running, or what to do next
    const bottom = [];
    if (this._verdict) {
      const p = popAt(Math.max(0, this._verdictAge), 0.1);
      bottom.push({ text: this._verdict.text, bg: c[this._verdict.bg] });
      if (p) bottom[0].pop = p;
    } else if (!k.busy) {
      const keys = this._log.map((r) => r.key);
      const want = { [S_STICK]: '100', [S_SIGNAL]: '110', [S_SWITCH]: '111' }[this.stage];
      const next = want && !keys.includes(want);
      if (next) {
        const msg = { [S_STICK]: 'turn on stick, then run', [S_SIGNAL]: 'add signal, then run', [S_SWITCH]: 'add switches, then run' }[this.stage];
        bottom.push({ text: msg, bg: c.accent, pulse: true });
      } else if (this.stage === S_ORDER && !this._celebrated) {
        bottom.push({ text: 'turn dials off and on: any order', bg: c.accent, pulse: true });
      } else if (this.stage >= S_STICK) {
        bottom.push({ text: 'try a dry day', bg: c.labelMuted });
      }
    }
    if (k.growing) bottom.unshift({ text: 'growing', bg: c.accent });
    let x = 340;
    for (const b of bottom) {
      const r = pill(ctx, c, b.text, x, 504, {
        bg: b.bg, size: 15, align: 'left',
        ...(b.pop || {}),
        ...(b.pulse ? { scale: 1 + 0.05 * Math.sin(t * 5) } : {}),
      });
      x += r.w + 8;
    }
  }

  _drawPanel(ctx, c, t) {
    const x = PANEL.x, w = PANEL.w;
    drawPanelCard(ctx, c, x, 56, w, 118, 'the colony now');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 30, true);
    ctx.fillStyle = this._colony.jobs ? c.good : this._p.stick ? c.s2 : c.labelMuted;
    ctx.fillText(this._shown.mm, x + w / 2, 98);
    drawRow(ctx, c, x + 14, 128, w - 28, 'cells', this._shown.n, c.label);
    drawRow(ctx, c, x + 14, 152, w - 28, 'shape', this._shown.shape, c.labelMuted, 14);

    drawPanelCard(ctx, c, x, 184, w, 116, 'what it can do');
    // a job needs a colony to hold it in place, so with stick off the switches
    // row reads "all of them" even when the dial is on: two free cells have no
    // surface, no inside and no base
    const rows = [
      ['stick', this._p.stick], ['signal', this._p.signal],
      ['switches', this._p.stick && this._p.switches],
    ];
    rows.forEach(([id, on], i) => {
      drawRow(ctx, c, x + 14, 216 + i * 26, w - 28, ABIL_LABEL[id],
        on ? CAN.yes[id] : CAN.no[id], on ? c.good : c.labelMuted, 14);
    });

    drawPanelCard(ctx, c, x, 310, w, 160, 'your runs');
    if (!this._log.length) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(c, 700, 15);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('nothing run yet', x + w / 2, 386);
    } else {
      this._log.forEach((row, i) => {
        const p = popAt(Math.max(0, this._burstAge), 0.05 * i);
        pill(ctx, c, row.label, x + 12, 344 + i * 27, { bg: mix(c.bgSurface, c[row.col], 0.4), size: 14, align: 'left', ...(p || {}) });
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.font = font(c, 800, 14);
        ctx.fillStyle = c[row.col];
        ctx.fillText(row.mm, x + w - 12, 344 + i * 27);
      });
    }
  }
}
