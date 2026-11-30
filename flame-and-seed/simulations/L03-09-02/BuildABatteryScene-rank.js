/**
 * BuildABatteryScene (preset: rank) - blk-l03-09-02-s02 (observe). Ajji's
 * voltmeter, six metal strips in a beaker, and the ladder the learner builds:
 * put one number on each metal until all fifteen readings are the gaps between
 * them.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens card  - the meter reads true values in this liquid; the ladder is a
 *                   drawing; the strips and beaker are real size.
 *   1 Read three - the slide's three pairs, one at a time: the learner presses
 *                   Read volts and the meter counts up. Nothing happens until
 *                   they do.
 *   2 The gap    - the same three readings held, magnesium and zinc placed on
 *                   the ladder, and the 1.6 V gap between them bracketed.
 *   3 Build it   - read the other twelve, drag the last three metals onto the
 *                   ladder, then check the ladder against all fifteen readings.
 *
 * Canvas: a meter counting up, a metal chip lifted out of the tray, a bracket
 * that draws itself and then fifteen of them in turn - motion the lesson is
 * about, so canvas. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, mix, alpha, lighten, rr, ellipse, drawWall, drawShelf, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  METALS, METAL_OPTIONS, NAMED_THREE, PAIRS, PAIR_BY_KEY, pairKey, pairName, metalById, metalCol,
  gap, fmtVolts, fmtHeight, ladderY, snapHeight, drawLadderFrame, drawRungMark, drawGapMark,
  drawMark, drawFace, drawBeaker, drawStrip, drawVoltmeter, drawProgressStrip, wire, drawProbe,
  metalColour,
} from './BatteryKit.js';

const S_LENS = 0, S_READ = 1, S_DIFF = 2, S_BUILD = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_READ, dwellMs: null }],
  [{ idx: S_DIFF, dwellMs: null }],
  [{ idx: S_BUILD, dwellMs: null }],
];

// The bench on the left, the ladder on the right.
const RIG = {
  beakerX: 164, beakerBase: 258, beakerH: 146, beakerW: 204,
  stripL: 118, stripR: 210, stripTop: 86, stripBot: 248,
  nameY: 288, meterY: 300, meterW: 186, meterH: 80,
  cellsX: 20, cellsY: 50,
  kabirX: 104, kabirY: 506,
};
const LAD = {
  x0: 370, x1: 662, yTop: 68, yPerV: 93, labelX: 362,
  swatchX: 386, nameX: 460, valX: 646, bracketX: 566,
};
const TRAY = { y: 478, w: 96, h: 52, xs: [392, 504, 616] };

const READ_S = 0.85;      // one measured pair
const REST_S = 0.22;      // one pair in the read-the-rest cascade
const CHECK_S = 0.36;     // one pair in the check cascade
const TRAY_METALS = ['iron', 'lead', 'silver'];
const PLACED_AT_START = { magnesium: 2.7, zinc: 1.1, copper: 0.0 };

export class BuildABatterySceneRank extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only a run or the check moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;     // the learner drags a metal up the ladder
  static ARIA_LABEL =
    'A beaker with two metal strips in it and a grey voltmeter across them. Zinc against copper reads 1.1 ' +
    'volts, magnesium against copper 2.7, and magnesium against zinc 1.6, which is the difference of the ' +
    'first two. Build a ladder where magnesium sits at 2.7, zinc at 1.1, iron at 0.8, lead at 0.5, copper at ' +
    '0 and silver at minus 0.5; every one of the fifteen pair readings is then the gap between two rungs.';

  static CONTROLS = [
    { type: 'select', id: 'left', label: 'Left strip:', options: METAL_OPTIONS },
    { type: 'select', id: 'right', label: 'Right strip:', options: METAL_OPTIONS },
    { type: 'button', id: 'read', label: 'Read volts' },
    { type: 'button', id: 'rest', label: 'Read the rest' },
    { type: 'button', id: 'check', label: 'Check all fifteen' },
  ];

  constructor(container, config) {
    super(container, config);
    this._left = 'zinc';
    this._right = 'copper';
    this._named = 0;
    this._read = {};
    this._meter = '\u2014';
    this._run = null;
    this._placed = {};
    this._drag = null;
    this._check = null;
    this._fails = [];
    this._verdictAge = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 18, y - 11, 36, 22, 6);
          g.fillStyle = mix(c.bgDeep, c.good, 0.3);
          g.fill();
        },
        text: 'the meter reads true values', sub: 'in this liquid, for these six metals',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 4, y - 14); g.lineTo(x + 2, y - 14); g.lineTo(x + 2, y + 14); g.lineTo(x - 4, y + 14);
          g.closePath();
          g.fillStyle = c.accent;
          g.fill();
          g.beginPath();
          for (const dy of [-8, 0, 8]) { g.moveTo(x + 2, y + dy); g.lineTo(x + 14, y + dy); }
          g.strokeStyle = c.accent; g.lineWidth = 2.5; g.stroke();
        },
        text: 'the ladder is a drawing', sub: 'no ladder is inside the metals',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 12, y - 13, 7, 26, 3);
          g.fillStyle = c.s1; g.fill();
          rr(g, x + 5, y - 13, 7, 26, 3);
          g.fillStyle = c.s8; g.fill();
        },
        text: 'strips and beaker: real size',
      },
    ];
  }

  // -- Beats -------------------------------------------------------------------
  enter(stage) {
    this._run = null;
    this._check = null;
    this._drag = null;
    this._fails = [];
    this._verdictAge = -1;
    this._meter = '\u2014';
    this._read = {};
    this._placed = {};
    if (stage === S_LENS) {
      this._left = 'zinc';
      this._right = 'copper';
      this._named = 0;
    } else if (stage === S_READ) {
      this._named = 0;
      [this._left, this._right] = NAMED_THREE[0];
    } else if (stage === S_DIFF || stage === S_BUILD) {
      // the three pairs the slide names, already measured, and three metals placed
      for (const [a, b] of NAMED_THREE) this._read[pairKey(a, b)] = gap(a, b);
      this._placed = { ...PLACED_AT_START };
      [this._left, this._right] = NAMED_THREE[2];
      this._meter = fmtVolts(gap(this._left, this._right));
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------
  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_READ) return id !== 'read';
    if (this.stage === S_DIFF) return id === 'check';
    return false;
  }

  isControlDisabled(id) {
    if (this._run || this._check) return true;
    if (id === 'check') return Object.keys(this._placed).length < METALS.length;
    if (id === 'read' && this._read[pairKey(this._left, this._right)] != null) return true;
    return false;
  }

  getControlValue(id) {
    if (id === 'left') return this._left;
    if (id === 'right') return this._right;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'left') this._left = value;
    else if (id === 'right') this._right = value;
    else if (id === 'read') this._startRun([pairKey(this._left, this._right)], READ_S);
    else if (id === 'rest') {
      const rest = PAIRS.map(([a, b]) => pairKey(a, b)).filter((k) => this._read[k] == null);
      if (rest.length) this._startRun(rest, REST_S);
    } else if (id === 'check') this._startCheck();
    this.requestUiUpdate?.();
  }

  _startRun(keys, per) {
    this._run = { keys, i: 0, t: 0, per };
  }

  _startCheck() {
    this._check = { i: 0, t: 0 };
    this._fails = [];
    this._verdictAge = -1;
  }

  // -- Pointer: drag a metal up the ladder ---------------------------------------
  _trayHit(p) {
    for (let i = 0; i < TRAY_METALS.length; i++) {
      if (Math.abs(p.x - TRAY.xs[i]) < TRAY.w / 2 && Math.abs(p.y - TRAY.y) < TRAY.h / 2) return TRAY_METALS[i];
    }
    return null;
  }

  pointerDown(p) {
    if (this.stage !== S_BUILD) return;
    const id = this._trayHit(p);
    if (id) {
      this._drag = { id, x: p.x, y: p.y, h: snapHeight(TRAY.y, LAD.yTop, LAD.yPerV) };
      this.requestUiUpdate?.();
    }
  }

  pointerMove(p) {
    if (!this._drag) return false;
    this._drag.x = Math.max(46, Math.min(634, p.x));
    this._drag.y = Math.max(96, Math.min(500, p.y));
    this._drag.h = snapHeight(this._drag.y, LAD.yTop, LAD.yPerV);
    return false;
  }

  pointerUp(p) {
    if (!this._drag) return;
    this._placed[this._drag.id] = this._drag.h;
    this._drag = null;
    this.requestUiUpdate?.();
  }

  // -- Frame --------------------------------------------------------------------
  update(d) {
    if (this._run) {
      const r = this._run;
      r.t += d;
      if (r.t >= r.per) {
        r.t = 0;
        const [a, b] = PAIR_BY_KEY[r.keys[r.i]];
        this._read[r.keys[r.i]] = gap(a, b);
        this._meter = fmtVolts(this._read[r.keys[r.i]]);
        r.i++;
        if (r.i >= r.keys.length) {
          this._run = null;
          if (this.stage === S_READ && this._named < NAMED_THREE.length - 1) {
            this._named++;
            [this._left, this._right] = NAMED_THREE[this._named];
          }
          this.requestUiUpdate?.();
        }
      }
    }
    if (this._check) {
      const k = this._check;
      k.t += d;
      if (k.t >= CHECK_S) {
        k.t = 0;
        this._judge(PAIRS[k.i]);
        k.i++;
        if (k.i >= PAIRS.length) {
          this._check = null;
          this._verdictAge = 0;
          if (!this._fails.length) this.celebrate(LAD.nameX + 40, 250);
          this.requestUiUpdate?.();
        }
      }
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  /** One pair of the check: does the gap the learner built match the reading? */
  _judge([a, b]) {
    const ya = this._placed[a], yb = this._placed[b];
    if (ya == null || yb == null) return;
    if (Math.abs(gap(a, b) - Math.abs(ya - yb)) >= 0.05) this._fails.push([a, b]);
  }

  busy() { return !!(this._run || this._check); }

  /** The pair the ladder is being judged on right now. */
  _pairNow() {
    if (this._check) return PAIRS[this._check.i];
    if (this._verdictAge >= 0 && this._verdictAge < 2.4 && this._fails.length) return this._fails[0];
    return null;
  }

  // -- Drawing ------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._bench(ctx, c, t);
    this._ladder(ctx, c, t);
    this._topStrip(ctx, c, t);
    if (this.stage === S_BUILD) this._tray(ctx, c);
    drawKabir(ctx, c, RIG.kabirX, RIG.kabirY, 0.78, this._mood(), t);
  }

  _mood() {
    if (this._check) return 'think';
    if (this._verdictAge >= 0) return this._fails.length ? 'think' : 'proud';
    if (this.stage === S_DIFF) return 'oops';
    return 'think';
  }

  /** The beaker, the two strips, the probes and the meter, on the left. */
  _bench(ctx, c, t) {
    const l = this._left, r = this._right;
    // the two leads run behind the glass, so the beaker still reads as one vessel
    for (const [sx, ex] of [[RIG.beakerX - 46, RIG.stripL], [RIG.beakerX + 46, RIG.stripR]]) {
      const out = ex < RIG.beakerX ? 48 : 280;
      wire(ctx, c, [[sx, RIG.meterY], [out, RIG.meterY], [out, 78], [ex, 78]], c.labelMuted, 3);
    }
    drawShelf(ctx, c, 40, 288, RIG.beakerBase);
    const box = drawBeaker(ctx, c, {
      x: RIG.beakerX, y: RIG.beakerBase, w: RIG.beakerW, h: RIG.beakerH, tint: c.water,
    });
    drawStrip(ctx, c, RIG.stripL, RIG.stripTop, RIG.stripBot, l, { wet: box.liqTop });
    drawStrip(ctx, c, RIG.stripR, RIG.stripTop, RIG.stripBot, r, { wet: box.liqTop });
    drawProbe(ctx, c, RIG.stripL, 84, metalCol(c, l));
    drawProbe(ctx, c, RIG.stripR, 84, metalCol(c, r));
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(metalById(l).name, RIG.stripL, RIG.nameY);
    ctx.fillText(metalById(r).name, RIG.stripR, RIG.nameY);
    const sweep = this._run ? Math.min(1, this._run.t / this._run.per) : 0;
    drawVoltmeter(ctx, c, RIG.beakerX, RIG.meterY, this._meter, {
      w: RIG.meterW, h: RIG.meterH, sweep, pulse: this.stage === S_READ && this._meter === '\u2014' ? t : 0,
    });
    const done = new Set();
    for (let i = 0; i < PAIRS.length; i++) {
      if (this._read[pairKey(PAIRS[i][0], PAIRS[i][1])] != null) done.add(i);
    }
    drawProgressStrip(ctx, c, { x: RIG.cellsX, y: RIG.cellsY, done });
  }

  /** The ladder, the metals on it, and the gap this beat is about. */
  _ladder(ctx, c, t) {
    drawLadderFrame(ctx, c, {
      x0: LAD.x0, x1: LAD.x1, yTop: LAD.yTop, yPerV: LAD.yPerV, labelX: LAD.labelX,
    });
    const now = this._pairNow();
    for (const m of METALS) {
      const h = this._placed[m.id];
      if (h == null) continue;
      drawRungMark(ctx, c, {
        y: ladderY(h, LAD.yTop, LAD.yPerV), id: m.id, swatchX: LAD.swatchX,
        nameX: LAD.nameX, valX: LAD.valX, hi: !!now && (now[0] === m.id || now[1] === m.id), h,
      });
    }
    if (this.stage === S_DIFF) {
      drawGapMark(ctx, c, {
        x: LAD.bracketX,
        yA: ladderY(PLACED_AT_START.magnesium, LAD.yTop, LAD.yPerV),
        yB: ladderY(PLACED_AT_START.zinc, LAD.yTop, LAD.yPerV),
        yPerV: LAD.yPerV, showPill: true,
      });
    }
    if (this._drag) {
      const y = ladderY(this._drag.h, LAD.yTop, LAD.yPerV);
      ctx.beginPath();
      ctx.moveTo(LAD.x0, y);
      ctx.lineTo(LAD.x1, y);
      ctx.strokeStyle = alpha(c.accent, 0.8);
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      this._trayChip(ctx, c, this._drag.id, this._drag.x, this._drag.y, fmtHeight(this._drag.h));
    }
    if (now && this._placed[now[0]] != null && this._placed[now[1]] != null) {
      const ya = this._placed[now[0]], yb = this._placed[now[1]];
      drawGapMark(ctx, c, {
        x: LAD.bracketX, yA: ladderY(ya, LAD.yTop, LAD.yPerV), yB: ladderY(yb, LAD.yTop, LAD.yPerV),
        yPerV: LAD.yPerV, ok: Math.abs(gap(now[0], now[1]) - Math.abs(ya - yb)) < 0.05,
      });
    }
  }

  _tray(ctx, c) {
    for (let i = 0; i < TRAY_METALS.length; i++) {
      const id = TRAY_METALS[i];
      if (this._placed[id] == null) this._trayChip(ctx, c, id, TRAY.xs[i], TRAY.y, null);
    }
  }

  _trayChip(ctx, c, id, x, y, value) {
    const m = metalById(id);
    const col = metalColour(c, m);
    const w = TRAY.w, h = TRAY.h;
    // The name sits on the plain card, never on the colour, so it reads in both
    // themes; the metal's colour is the medallion above it.
    drawCard(ctx, c, x - w / 2, y - h / 2, w, h);
    rr(ctx, x - w / 2 + 4, y - h / 2 + 4, w - 8, 26, 8);
    ctx.fillStyle = mix(c.bgSurface, col, 0.24);
    ctx.fill();
    ellipse(ctx, x, y - 11, 13, 13);
    ctx.fillStyle = lighten(col, 0.2);
    ctx.fill();
    drawFace(ctx, c, x, y - 11, 11, col, m.face, 0);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 13);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.name, x, y + 14);
    if (value) pill(ctx, c, `${value} V`, x + w / 2 + 30, y - h / 2 - 6, { bg: c.accent, size: 14 });
  }

  /** The header: how far the record is, what the check is judging, what to do. */
  _topStrip(ctx, c, t) {
    if (this.stage === S_LENS) return;
    const n = Object.keys(this._read).length;
    pill(ctx, c, this.stage === S_READ ? `read ${Math.min(3, n)} of 3` : `read ${n} of 15`, 16, 22, {
      bg: this.stage === S_READ ? c.accent : c.labelMuted, size: 15, align: 'left',
    });
    const right = this._rightChip(c);
    if (right) pill(ctx, c, right.text, 664, 22, { bg: right.bg, size: 15, align: 'right', ...(right.pop || {}) });
    if (this._check) {
      const [a, b] = PAIRS[this._check.i];
      const ya = this._placed[a], yb = this._placed[b];
      const ok = ya != null && yb != null && Math.abs(gap(a, b) - Math.abs(ya - yb)) < 0.05;
      drawMark(ctx, c, 190, 22, ok, 10);
      pill(ctx, c, `${pairName(a, b)}  ${fmtVolts(gap(a, b))} V`, 380, 22, {
        bg: c.bgSurface, ink: c.label, size: 15,
      });
      return;
    }
    const mid = this._midChip(c, t);
    if (mid) pill(ctx, c, mid.text, 344, 22, { bg: mid.bg, size: 15, ...(mid.pop || {}) });
    if (this.stage === S_LENS || this.stage === S_READ) {
      pill(ctx, c, 'one number per metal', 516, 486, { bg: c.labelMuted, size: 15 });
    }
  }
  _rightChip(c) {
    if (this._verdictAge >= 0) {
      const q = popAt(this._verdictAge, 0.1);
      if (!this._fails.length) return { text: '15 of 15: every gap fits', bg: c.good, pop: q };
      return { text: `${15 - this._fails.length} of 15 fit`, bg: c.warning, pop: q };
    }
    if (this.stage === S_BUILD) {
      const left = METALS.length - Object.keys(this._placed).length;
      if (left > 0) return { text: `${left} left on the tray`, bg: c.accent };
    }
    return null;
  }

  _midChip(c, t) {
    if (this._run) return { text: 'measuring', bg: c.s2 };
    if (this._verdictAge >= 0) {
      const q = popAt(this._verdictAge, 0.1);
      if (!this._fails.length) return { text: 'volts are the gaps', bg: c.good, pop: q };
      const [a, b] = this._fails[0];
      const off = Math.abs(Math.abs(this._placed[a] - this._placed[b]) - gap(a, b));
      return { text: `${pairName(a, b)}: off by ${fmtVolts(off)} V`, bg: c.warning, pop: q };
    }
    const pulse = { scale: 1 + 0.04 * Math.sin(t * 5) };
    if (this.stage === S_READ) {
      return Object.keys(this._read).length >= 3
        ? { text: 'the third is the difference', bg: c.good }
        : { text: `now: ${pairName(this._left, this._right)}`, bg: c.accent, pop: pulse };
    }
    if (this.stage === S_DIFF) return { text: 'volts = the gap', bg: c.accent };
    if (Object.keys(this._read).length < 15) return { text: 'read the other twelve', bg: c.accent, pop: pulse };
    if (Object.keys(this._placed).length < 6) return { text: 'drag a metal up the ladder', bg: c.accent, pop: pulse };
    return { text: 'now check all fifteen', bg: c.accent, pop: pulse };
  }
}
