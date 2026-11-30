/**
 * DamTurbineScene - blk-l05-07-04-s02 (observe). The inner wall of the
 * mitochondrion drawn flat as a dam: run the chain with the turbine's channel
 * shut and watch the gap fill and the chain jam, open the channel and watch
 * the ions come back through the turbine and turn it, cut the oxygen and
 * watch the chain, the dam and the turbine stop in that order, then keep a
 * till of coins filling on a limited oxygen supply.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens  - the Lens card; the whole mitochondrion beside the flat slice.
 *   1 Fill  - the chain pumps with the channel shut: the gap crowds, the volts
 *             rise, and the chain jams when the dam is full.
 *   2 Flow  - open the channel: the ions come back, the turbine turns, coins
 *             are read off.
 *   3 Cut   - cut the oxygen: the chain stops, then the dam drains, then the
 *             turbine stops.
 *   4 Till  - a limited oxygen supply, compressed into one minute: the till
 *             fills, and stops when the oxygen runs out.
 *
 * Canvas: ions piling up, a rotor turning, doors parting and coins flying are
 * continuous motion; the labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, leader, mix, lighten, rr } from '../shared/StoryKit.js';
import {
  DamRig, drawReadRow, drawLocator, drawTick, clamp,
  HEAD_Y, WALL_Y, O2, TURB, TILL, BUCKET_XY,
  NADH_OPTIONS, O2_OPTIONS,
} from './DamKit.js';

const S_LENS = 0, S_FILL = 1, S_FLOW = 2, S_CUT = 3, S_TILL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_FILL, dwellMs: null }],
  [{ idx: S_FLOW, dwellMs: null }],
  [{ idx: S_CUT, dwellMs: null }],
  [{ idx: S_TILL, dwellMs: null }],
];

export class DamTurbineScene extends StoryScene {
  static CONTINUOUS = false;      // every run and every ease is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A mitochondrion\'s inner wall drawn flat as a dam, with the gap above it and the matrix below. Run the ' +
    'chain with the turbine\'s channel shut: hydrogen ions pile up in the gap, the volts across the wall rise, ' +
    'and when the dam is full the chain stops. Open the channel and the ions flow back through ATP synthase, the ' +
    'turbine turns and ATP is made at about two a second. Cut the oxygen and the chain stops first, ' +
    'then the dam drains, then the turbine stops. On a limited oxygen supply the till of coins keeps filling until ' +
    'the oxygen runs out.';

  static CONTROLS = [
    { type: 'select', id: 'nadh', label: 'NADH buckets:', options: NADH_OPTIONS },
    { type: 'select', id: 'oxygen', label: 'Oxygen:', options: O2_OPTIONS },
    { type: 'button', id: 'open', label: 'Open the channel' },
    { type: 'button', id: 'close', label: 'Close the channel' },
    { type: 'button', id: 'run', label: 'Run the chain' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new DamRig();
    this._jam = -1;        // when the full dam first jammed the chain
    this._firstCoin = -1;  // when the turbine first made a coin
    this._cutAt = -1;
    this._damStop = -1;
    this._turbStop = -1;
    this._spentAt = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.rect(x - 18, y - 12, 36, 24);
          g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.rect(x - 18, y - 2, 36, 5);
          g.fillStyle = c.s4; g.fill();
        },
        text: 'the wall drawn flat as a dam', sub: 'a hundred million times life size',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2);
          g.fillStyle = c.s4; g.fill();
          g.beginPath(); g.arc(x - 4, y - 3, 3, 0, Math.PI * 2);
          g.fillStyle = lighten(c.s4, 0.5); g.fill();
        },
        text: 'the turbine really spins', sub: 'a hundred turns a second, slowed here',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.rect(x - 15, y - 10, 30, 20);
          g.fillStyle = mix(c.bgDeep, c.s3, 0.32); g.fill();
        },
        text: 'a simple voltmeter', sub: 'an old one, not a modern meter',
      },
    ];
  }

  enter(stage) {
    const r = new DamRig();
    if (stage === S_LENS) { r.setNadh('plenty'); r.setOxygen('plenty'); }
    if (stage === S_FILL) { r.setNadh('plenty'); r.setOxygen('plenty'); }
    if (stage === S_FLOW) {
      r.setNadh('plenty');
      r.setOxygen('plenty');
      r.fillTo(36);
      r.water = 3; r.waterA = 3;
    }
    if (stage === S_CUT) {
      r.setNadh('plenty');
      r.setOxygen('plenty');
      r.fillTo(19);
      r.setOpen(true);
      r.water = 3; r.waterA = 3;
      r.run();
    }
    if (stage === S_TILL) {
      r.setNadh('plenty');
      r.setOxygen('limited');
      r.fillTo(19);
      r.setOpen(true);
      r.water = 3; r.waterA = 3;
    }
    this._rig = r;
    this._jam = -1;
    this._firstCoin = -1;
    this._cutAt = -1;
    this._damStop = -1;
    this._turbStop = -1;
    this._spentAt = -1;
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    const s = this.stage;
    if (s === S_LENS) return true;
    if (id === 'oxygen') return s === S_FILL;
    if (id === 'open' || id === 'close') return s < S_FLOW;
    if (id === 'run') return s === S_CUT;
    return id !== 'nadh';
  }
  isControlDisabled() { return false; }
  getControlValue(id) {
    if (id === 'nadh') return this._rig.nadh;
    if (id === 'oxygen') return this._rig.oxygen;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const r = this._rig;
    if (id === 'nadh') r.setNadh(value);
    else if (id === 'oxygen') this._cutOxygen(value);
    else if (id === 'open') r.setOpen(true);
    else if (id === 'close') r.setOpen(false);
    else if (id === 'run') r.run();
    this.requestUiUpdate?.();
  }

  _cutOxygen(value) {
    this._rig.setOxygen(value);
    if (value === 'cut' && this._cutAt < 0) this._cutAt = this.age;
  }

  pointerUp(p) {
    const s = this.stage;
    if (s === S_LENS) return;
    const r = this._rig;
    if (Math.hypot(p.x - O2.x, p.y - O2.y) < O2.r + 10) {
      this._cutOxygen(r.oxygen === 'cut' ? 'plenty' : 'cut');
      this.requestUiUpdate?.();
      return;
    }
    if (Math.abs(p.x - TURB.x) < 44 && p.y > WALL_Y - 16 && p.y < TURB.pressY + 16) {
      if (s >= S_FLOW) { r.setOpen(!r.open); this.requestUiUpdate?.(); }
      return;
    }
    if (Math.abs(p.x - BUCKET_XY.x) < 34 && Math.abs(p.y - BUCKET_XY.y) < 30) {
      if (s !== S_CUT) { r.run(); this.requestUiUpdate?.(); }
    }
  }

  update(d) {
    const r = this._rig;
    r.step(d);
    const s = this.stage;
    if (s === S_FILL && r.blocked && this._jam < 0) {
      this._jam = this.age;
      this.celebrate(240, WALL_Y - 30, 24);
    }
    if (s === S_FLOW && r.coins >= 1 && this._firstCoin < 0) {
      this._firstCoin = this.age;
      this.celebrate(TILL.x + 48, TILL.y - 24, 24);
    }
    if (s === S_CUT && this._cutAt >= 0) {
      if (this._damStop < 0 && r.gapF <= 2) this._damStop = this.age;
      if (this._damStop >= 0 && r.spin < 0.02 && this._turbStop < 0) {
        this._turbStop = this.age;
        this.celebrate(TURB.x, TURB.headY - 20, 26);
      }
    }
    if (s === S_TILL && this._spentAt < 0 && (r.spent || r.oxygen === 'cut')) {
      this._spentAt = this.age;                       // the oxygen ran out: the till stops
      this.celebrate(TILL.x + 48, TILL.y - 24, 26);
    }
  }

  busy() { return this._rig.busy; }

  // -- draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rig;
    const s = this.stage;
    r.draw(ctx, c, t, { outer: true, meter: s !== S_LENS, showBucket: s !== S_LENS });
    if (s === S_LENS) {
      drawLocator(ctx, c, 62, 186, 0.26, t);
      pill(ctx, c, 'the same cell, sliced flat', 340, HEAD_Y, { bg: c.labelMuted, size: 14 });
      return;
    }
    this._names(ctx, c, t);
    this._readRow(ctx, c, r);
    this._header(ctx, c, t);
    if (s === S_TILL) this._minute(ctx, c, r);
  }

  /** The part tags, each in the free margin beside the thing it names. */
  _names(ctx, c, t) {
    const s = this.stage;
    if (s === S_FILL || s === S_FLOW) {
      pill(ctx, c, 'the gap', 78, 120, { bg: c.s1, size: 14 });
      pill(ctx, c, 'the matrix', 78, 306, { bg: c.warning, size: 14 });
    }
    if (s === S_FILL) {
      const b = pill(ctx, c, 'the chain', 250, 298, { bg: c.s5, size: 14 });
      leader(ctx, 250, b.y0, 230, 256, c.labelMuted, 0.85);
    }
    if (s === S_FLOW) {
      const b = pill(ctx, c, 'the turbine', 476, 352, { bg: c.s4, size: 14 });
      leader(ctx, b.x0 + 14, b.y0, TURB.x - 22, TURB.pressY + 4, c.labelMuted, 0.85);
    }
    if (s === S_CUT && this._rig.oxygen !== 'cut') {
      pill(ctx, c, 'tap the oxygen', 656, HEAD_Y, { bg: c.s7, size: 14, align: 'right' });
    }
  }

  _readRow(ctx, c, r) {
    const v = r.shown || { ions: r.ions, volts: r.volts, turns: r.spin, atp: r.atp, coins: r.coins };
    drawReadRow(ctx, c, [
      { label: 'ions in the gap', value: v.ions, col: v.full ? c.warning : c.s1 },
      { label: 'volts across', value: `${v.volts.toFixed(2)} V`, col: c.s3 },
      { label: 'turns a second', value: v.turns.toFixed(1), col: c.s4 },
      { label: 'ATP a second', value: v.atp.toFixed(1), col: c.s2 },
    ]);
  }

  /** The one line at the top: what to do, or what just happened. */
  _header(ctx, c, t) {
    const r = this._rig;
    const s = this.stage;
    if (s === S_CUT && this._cutAt >= 0) {
      this._cascade(ctx, c);
      return;
    }
    if (s === S_TILL && this._spentAt >= 0) {
      const a = this.age - this._spentAt;
      pill(ctx, c, 'oxygen spent', 300, HEAD_Y, { bg: c.warning, size: 15, ...(popAt(a, 0) || {}) });
      pill(ctx, c, `the till: ${r.coins}`, 470, HEAD_Y, { bg: c.s2, size: 15, ...(popAt(a, 0.2) || {}) });
      return;
    }
    let text, bg, pulse = false, q = null;
    if (s === S_FILL) {
      if (r.blocked) { text = 'the dam is full'; bg = c.warning; q = popAt(this.age - this._jam, 0); }
      else if (r.spent) { text = 'the chain stops'; bg = c.bad; }
      else if (!r.running) { text = 'run the chain'; bg = c.accent; pulse = true; }
      else { text = 'ions pile up in the gap'; bg = c.s1; }
    } else if (s === S_FLOW) {
      if (!r.open) { text = 'open the channel'; bg = c.accent; pulse = true; }
      else if (r.busy) { text = 'ions flow back'; bg = c.s1; }
      else if (!r.running) { text = 'run the chain'; bg = c.accent; pulse = true; }
      else { text = 'the dam holds about half full'; bg = c.good; }
    } else if (s === S_CUT) {
      text = 'cut the oxygen'; bg = c.accent; pulse = true;
    } else {
      if (!r.running) { text = 'run it for a minute'; bg = c.accent; pulse = true; }
      else { text = 'the till is filling'; bg = c.s2; }
    }
    pill(ctx, c, text, 340, HEAD_Y, {
      bg, size: 15, ...(q || {}), scale: pulse ? 1 + 0.05 * Math.sin(t * 5) : undefined,
    });
  }

  /** Beat 3's three ticks, in the order the slide names them. */
  _cascade(ctx, c) {
    const r = this._rig;
    const at = this._cutAt;
    const rows = [
      { text: 'chain: stopped', col: c.warning, done: at >= 0, when: 0 },
      { text: 'dam: drained', col: c.s1, done: this._damStop >= 0, when: this._damStop },
      { text: 'turbine: stopped', col: c.s4, done: this._turbStop >= 0, when: this._turbStop },
    ];
    const widths = rows.map((row) => row.text.length * 15 * 0.62 + 24 + (row.done ? 24 : 0));
    const total = widths.reduce((a, b) => a + b, 0);
    let x = 340 - total / 2;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const q = row.done && row.when >= 0 ? popAt(row.when - at, 0) : null;
      const b = pill(ctx, c, row.text, x, HEAD_Y, {
        bg: row.done ? row.col : mix(c.bgSurface, c.labelMuted, 0.35), size: 15, align: 'left', ...(q || {}),
      });
      if (row.done) drawTick(ctx, c, b.x0 + b.w + 10, HEAD_Y, c.good);
      x = b.x0 + b.w + 24;
    }
  }

  /** Beat 4: one minute of a limited oxygen supply, in seven seconds. */
  _minute(ctx, c, r) {
    const x0 = 30, y0 = 352, w = 112, h = 10;
    const u = r.oxygen === 'limited' ? 1 - r.o2 / 7 : 1;
    rr(ctx, x0, y0, w, h, 5);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.35);
    ctx.fill();
    const fill = Math.max(0.001, w * clamp(u, 0, 1));
    rr(ctx, x0, y0, fill, h, 5);
    ctx.fillStyle = r.spent ? c.warning : c.accent;
    ctx.fill();
    pill(ctx, c, '1 minute in 7 s', 86, y0 - 16, { bg: c.accent, size: 14 });
  }
}
