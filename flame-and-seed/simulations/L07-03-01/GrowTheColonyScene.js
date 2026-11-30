/**
 * GrowTheColonyScene - blk-l07-03-01-s02 (observe). Grow a colony of the squid's
 * bacteria in its pouch: start with ten cells and no flow, run, and watch the
 * signal haze thicken until the glow starts. Then a thousand cells, and the same
 * concentration at the glow. Then open the Lens on one cell and slide the haze
 * outside it from thin to thick until the switch throws.
 *
 * Beats (four blocks, splitSteps() counts 4):
 *   0 Lens      - the pouch at a hundred times; the haze is the concentration.
 *   1 Ten       - ten cells, no flow. Press Grow; watch the dots divide, the haze
 *                 thicken and the glow start. The reading is latched into the log.
 *   2 Thousand  - a thousand cells, no flow: the same concentration at the glow.
 *   3 One cell  - the Lens on one cell: factors bending one after another, and the
 *                 glow gene coming on together.
 *
 * Canvas: dividing cells, a thickening haze, molecules drifting into a cell and a
 * switch throwing. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, mix, darken, font, drawClockIcon } from '../shared/StoryKit.js';
import {
  Colony, CellCloud, CellInside, POUCH, PANEL, RATES, RATE_ARROWS, METER_MAX, THRESH_NM,
  cellCount, hoursStr, drawSeaBackdrop, drawMantle, drawPouch, drawDuct, drawReadoutCard,
  drawMeter, drawLogCard, drawTag, genesOn,
} from './GrowTheColonyKit.js';

const S_LENS = 0, S_TEN = 1, S_THOUSAND = 2, S_CELL = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TEN, dwellMs: null }],
  [{ idx: S_THOUSAND, dwellMs: null }],
  [{ idx: S_CELL, dwellMs: null }],
];
const TAPS = [0, 150, 300, 600];

export class GrowTheColonyScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A pouch of seawater in the squid\'s mantle, a hundred times life size, with the bacteria as dots and the leaked ' +
    'signal drawn as a haze whose density is its concentration. Started with ten cells and no flow, the colony grows, ' +
    'the haze thickens, and the glow starts at 150 nanomolar, a little after 28,000 cells, because the ' +
    'concentration is still catching up with a colony that is still dividing. ' +
    'Started with a thousand cells, the glow starts at the same 150 nanomolar, so the concentration is the headcount ' +
    'and not the number of cells. With the Lens on one cell, sliding the outside haze from thin to thick bends the ' +
    'transcription factors one after another and switches the glow genes on together at that same threshold. A flow ' +
    'through the pouch divides the concentration and delays the glow; a fast flow holds it below the threshold for ' +
    'ever, so the glow never starts.';

  static CONTROLS = [
    { type: 'select', id: 'start', label: 'Starting cells:', options: [
      { value: '10', label: 'ten' }, { value: '1000', label: 'a thousand' },
    ] },
    { type: 'select', id: 'flow', label: 'Water flow:', options: [
      { value: 'none', label: 'none' }, { value: 'slow', label: 'slow' }, { value: 'fast', label: 'fast' },
    ] },
    { type: 'button', id: 'run', label: 'Grow the colony' },
    { type: 'button', id: 'zin', label: 'Lens on one cell' },
    { type: 'button', id: 'zout', label: 'Pouch wide again' },
    { type: 'slider', id: 'haze', label: 'Haze outside:', min: 0, max: 600, step: 10, value: 0, suffix: ' nM' },
  ];

  constructor(container, config) {
    super(container, config);
    this._start = 10;
    this._rate = 'none';
    this._zoom = false;
    this._haze = 0;
    this._log = [];
    this._taps = 0;
    this._celebrated = false;
    this._burstAge = -1;
    this._switchAge = -1;
    this._t = 0;
    this._shown = { n: '10', nm: '0 nM', h: '0 h', bent: '0 of 4' };
    this._colony = new Colony({ start: 10, rate: 0, cloud: new CellCloud({}) });
    this._inside = new CellInside();
    this._refresh();
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.ellipse(x, y + 2, 17, 12, 0, 0, Math.PI * 2);
        g.fillStyle = darken(mix(c.s5, c.bgDeep, 0.3), 0.3); g.fill();
        g.beginPath(); g.ellipse(x, y, 17, 12, 0, 0, Math.PI * 2);
        g.fillStyle = mix(c.s5, c.bgDeep, 0.3); g.fill();
        g.beginPath(); g.ellipse(x, y, 12, 8, 0, 0, Math.PI * 2);
        g.fillStyle = alpha(c.s2, 0.5); g.fill();
      }, text: 'the pouch at 100 times', sub: 'each dot stands for many cells' },
      { icon: (g, x, y) => {
        for (let i = 0; i < 3; i += 1) {
          g.beginPath(); g.arc(x - 8 + i * 8, y, 9, 0, Math.PI * 2);
          g.fillStyle = alpha(c.s2, 0.18 + i * 0.28); g.fill();
        }
      }, text: 'the haze is the concentration', sub: 'colour is for seeing only' },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'hours pass in seconds', sub: 'the glow itself is real' },
    ];
  }

  enter(stage) {
    if (stage === S_LENS) { this._log = []; this._zoom = false; }
    // Every beat sets its own starting headcount and flow. Without this the
    // Lens-on-one-cell beat inherits whatever the previous beat left behind,
    // so the colony read-out depends on how the learner got there.
    this._start = stage === S_THOUSAND ? 1000 : 10;
    this._rate = 'none';
    if (stage === S_CELL) { this._zoom = true; this._haze = 0; this._taps = 0; }
    this._colony.setRate(RATES[this._rate]);
    this._colony.reset(this._start);
    this._celebrated = false;
    this._burstAge = -1;
    this._switchAge = -1;
    this._inside.reset();
    this._inside.set(this._zoom ? this._haze : this._colony.nm);
    this._t = 0;
    this._refresh();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this._zoom) return id === 'start' || id === 'flow' || id === 'run' || id === 'zin';
    if (id === 'zout' || id === 'haze') return true;
    if (id === 'zin') return this.stage < S_TEN;
    return false;
  }

  isControlDisabled() { return this._colony.running; }

  getControlValue(id) {
    if (id === 'start') return String(this._start);
    if (id === 'flow') return this._rate;
    if (id === 'haze') return String(this._haze);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'start' && (value === '10' || value === '1000')) {
      this._start = +value;
      this._colony.reset(this._start);
    } else if (id === 'flow' && RATES[value] != null) {
      this._rate = value;
      this._colony.setRate(RATES[value]);
      if (!this._colony.running) this._colony.nm = this._colony.target();
    } else if (id === 'run') {
      this._colony.run();
      this._celebrated = false;
      this._burstAge = -1;
    } else if (id === 'zin' && !this._zoom) {
      this._zoom = true;
      this._haze = 0;
      this._taps = 0;
      this._switchAge = -1;
      this._inside.reset();
    } else if (id === 'zout') {
      this._zoom = false;
    } else if (id === 'haze') {
      this._haze = Math.max(0, Math.min(METER_MAX, +value || 0));
    }
    this._inside.set(this._zoom ? this._haze : this._colony.nm);
    this._refresh();
    this.requestUiUpdate?.();
  }

  // -- Pointer ----------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (this._zoom) {
      if (Math.hypot(p.x - 250, p.y - 320) < 190) {
        this._taps += 1;
        this._haze = TAPS[this._taps % TAPS.length];
        this._inside.set(this._haze);
        this._refresh();
        this.requestUiUpdate?.();
      }
      return;
    }
    if (this.stage < S_TEN) return;
    const d = Math.hypot((p.x - POUCH.x) / POUCH.rx, (p.y - POUCH.y) / POUCH.ry);
    if (d < 1.05) {
      this._zoom = true;
      this._haze = 0;
      this._taps = 0;
      this._switchAge = -1;
      this._inside.reset();
      this._inside.set(0);
      this._refresh();
      this.requestUiUpdate?.();
    }
  }

  // -- Model -----------------------------------------------------------------

  busy() {
    return this._colony.running || this._inside.moving;
  }

  update(d) {
    const ev = this._colony.step(d);
    if (ev === 'cross') {
      this._logRun();
      if (!this._celebrated) {
        this._celebrated = true;
        this._burstAge = 0;
        this.celebrate(POUCH.x, POUCH.y - 10, 28);
      }
    } else if (ev === 'end' && !this._colony.crossed) this._logRun();
    this._inside.set(this._zoom ? this._haze : this._colony.nm);
    this._inside.step(d);
    if (this._zoom && this._inside.lit && this._switchAge < 0) {
      this._switchAge = 0;
      this.celebrate(250, 320, 26);
    }
    if (this._burstAge >= 0) this._burstAge += d;
    if (this._switchAge >= 0) this._switchAge += d;
    this._t += d;
    if (this._t > 1) { this._t = 0; this._refresh(); }
  }

  _refresh() {
    const k = this._colony;
    const nm = this._zoom ? this._haze : k.nm;
    this._shown.n = cellCount(k.N);
    this._shown.nm = `${Math.round(nm)} nM`;
    this._shown.h = hoursStr(k.t);
    this._shown.bent = `${this._inside.bent} of 4`;
  }

  _logRun() {
    const k = this._colony;
    if (!k.crossed) {
      this._log.push({ text: `${cellCount(this._start)} \u2192 ${cellCount(k.N)}`, tag: 'no glow', key: 'bad' });
    } else {
      this._log.push({
        text: `${cellCount(this._start)} \u2192 ${cellCount(k.crossN)}`,
        tag: `${Math.round(k.crossNm / 10) * 10} nM`,
        key: 'good',
        nm: k.crossNm,
      });
    }
    if (this._log.length > 3) this._log.shift();
    this.requestUiUpdate?.();
  }

  _logRows(c) {
    return this._log.map((r) => ({ text: r.text, tag: r.tag, col: c[r.key] ?? c.good }));
  }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawSeaBackdrop(ctx, c, t);
    if (this._zoom) this._drawCell(ctx, c, t);
    else this._drawPouch(ctx, c, t);
    if (this.stage === S_LENS) return;
    if (this._zoom) this._drawCellChips(ctx, c, t);
    else this._drawPouchChips(ctx, c, t);
  }

  _drawPouch(ctx, c, t) {
    drawMantle(ctx, c, { t });
    const k = this._colony;
    const inner = drawPouch(ctx, c, POUCH, { nm: k.nm, lit: k.lit, glowT: k.glowT, t });
    k.cloud.draw(ctx, c, inner, k.N, k.lit, k.t);
    const arrows = RATE_ARROWS[this._rate];
    if (arrows > 0) {
      drawDuct(ctx, c, 58, 292, 104, 292, arrows, t);
      drawDuct(ctx, c, 330, 292, 398, 292, arrows, t);
    }
    this._drawPanel(ctx, c, t);
  }

  _drawPouchChips(ctx, c, t) {
    const k = this._colony;
    pill(ctx, c, 'the squid\'s pouch', 16, 112, { bg: c.s5, size: 15, align: 'left' });
    const st = k.running ? `growing \u00b7 ${this._shown.h}` : (k.crossed ? null : 'press Grow the colony');
    if (st) {
      pill(ctx, c, st, 336, 100, {
        bg: k.running ? c.accent : c.labelMuted, size: 15,
        scale: k.running ? 1 : 1 + 0.05 * Math.sin(t * 5),
      });
    }
    if (k.lit) {
      const p = popAt(Math.max(0, this._burstAge), 0.15);
      pill(ctx, c, 'the glow is on', POUCH.x, 450, { bg: c.s7, size: 16, ...(p || {}) });
    } else {
      pill(ctx, c, 'the pouch is dark', POUCH.x, 450, { bg: c.labelMuted, size: 15 });
    }
    if (k.crossed) {
      const p = popAt(Math.max(0, this._burstAge), 0.5);
      const lit = this._log.filter((r) => r.nm != null);
      const same = lit.length > 1 && lit.every((r) => Math.abs(Math.round(r.nm / 10) - Math.round(lit[0].nm / 10)) === 0);
      const nm10 = Math.round(k.crossNm / 10) * 10;
      const txt = same ? `both runs: ${nm10} nM` : `${nm10} nM at the glow`;
      pill(ctx, c, txt, POUCH.x, 490, { bg: same ? c.good : c.warning, size: 15, ...(p || {}) });
    }
  }

  _drawPanel(ctx, c, t) {
    const k = this._colony;
    const x = PANEL.x, w = PANEL.w;
    drawReadoutCard(ctx, c, x, 46, w, 132, 'the pouch now', [
      { label: 'cells', value: this._shown.n },
      { label: 'signal', value: this._shown.nm, col: genesOn(k.nm) ? c.s2 : c.label },
    ]);
    rr(ctx, x, 194, w, 112, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, 194, w, 112, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, 190, w, 112, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.fillText('threshold', x + 14, 212);
    ctx.textAlign = 'right';
    ctx.fillStyle = genesOn(k.nm) ? c.good : c.labelMuted;
    ctx.fillText(`${THRESH_NM} nM`, x + w - 14, 212);
    const m = drawMeter(ctx, c, x + 14, 232, w - 28, k.nm);
    ctx.font = font(c, 700, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.fillText('0', x + 14, 276);
    ctx.textAlign = 'right';
    ctx.fillText(`${METER_MAX} nM`, x + w - 14, 276);
    drawLogCard(ctx, c, x, 314, w, 168, 'at the glow', this._logRows(c), { empty: 'grow a colony first' });
  }

  _drawCell(ctx, c, t) {
    const parts = this._inside.draw(ctx, c, { cx: 250, cy: 320, r: 148, t, showOutside: true });
    const a = this.age;
    drawTag(ctx, c, 'cell wall', 470, 208, parts.wall.x - 6, parts.wall.y - 52, c.s5, a, 0.2);
    drawTag(ctx, c, 'signal molecule', 470, 272, 356, 224, c.s2, a, 0.45);
    drawTag(ctx, c, 'transcription factor', 470, 350, parts.factors[1].x + 20, parts.factors[1].y + 18, c.s5, a, 0.7);
    drawTag(ctx, c, 'glow gene', 470, 424, parts.gene.x + parts.gene.w / 2, parts.gene.y, c.s7, a, 0.95);
  }

  _drawCellChips(ctx, c, t) {
    const a = this.age;
    const q = popAt(a, 0.3);
    pill(ctx, c, `outside: ${this._shown.nm}`, 250, 56, { bg: c.s2, size: 15, ...(q || {}) });
    if (this._taps === 0 && this._haze < 1) {
      pill(ctx, c, 'tap the cell: more or less signal', 250, 98, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this._haze < 1) {
      pill(ctx, c, 'nothing bent', 250, 486, { bg: c.labelMuted, size: 14 });
    } else if (!this._inside.lit) {
      pill(ctx, c, `thickening \u00b7 ${this._shown.bent} bent`, 250, 486, { bg: c.accent, size: 14 });
    } else {
      const p = popAt(Math.max(0, this._switchAge), 0.1);
      pill(ctx, c, `past ${THRESH_NM} nM: all four bent`, 250, 486, { bg: c.s7, size: 14, ...(p || {}) });
    }
  }
}
