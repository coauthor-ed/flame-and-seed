/**
 * DamTurbineScene-labelled - blk-l05-07-04-s03 (explain, "the turbine"). Replay
 * the dam one paragraph at a time: the gap crowded and charged against a matrix
 * that is not, the gradient as a battery, the wall that stops the ions, the
 * channel and rotor that press coins, ATP synthase named.
 *
 * The slide was split in two (owner, 2026-11-26). This file runs stages 0-4;
 * DamTurbineScene-dam.js (blk-l05-07-04-s03-dam, "why a dam") subclasses it and
 * runs stages 5-9 with its own BEAT_STEP_MAP: the second wall that makes it a
 * dam, the count per glucose, the one thing to keep, and the cascade when the
 * channel is shut and the oxygen is cut.
 *
 * Stages (this slide's five paragraphs map to 0-4, the -dam slide's to 5-9):
 *   0 Gradient  - the gap crowded, the matrix bare, the two charges named.
 *   1 Battery   - the same, named a proton gradient: a battery, charged by
 *                 falling electrons.
 *   2 Wall      - channel shut, nothing flows: downhill twice over, but the
 *                 only way through is the one protein.
 *   3 Rotor     - the channel opens; the ions turn the rotor and the head
 *                 presses ADP and phosphate.
 *   4 Synthase  - ATP synthase named: four ions, one coin, a hundred turns a second.
 *   5 Two sides - the outer wall lights up: the chain fills one side, the
 *                 turbine drains it into the other.
 *   6 Count     - ten NADH buckets and two other carriers (12) in, about twenty-six coins.
 *   7 Total     - the same tally with the four before: about thirty in all.
 *   8 Keep      - the two things to keep, and the fall through the gradient.
 *   9 Cascade   - shut the channel and the dam fills and jams the chain; cut the
 *                 oxygen and the chain, the dam and the turbine stop in turn.
 *
 * Canvas: the same apparatus as the observe scene, with ions streaming, a rotor
 * turning and coins flying; the labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, leader } from '../shared/StoryKit.js';
import {
  DamRig, drawReadRow, drawBucket, drawCoin, drawIon, drawTick,
  HEAD_Y, GAP_BOT, WALL_Y, MAT_Y, TURB, IONS_PER_COIN,
} from './DamKit.js';
import { drawFad } from '../L05-07-02/KrebsKit.js';

const S_GRADIENT = 0, S_BATTERY = 1, S_WALL = 2, S_FLOW = 3, S_SYNTH = 4,
  S_TWOSIDES = 5, S_COUNT = 6, S_TOTAL = 7, S_TAKE = 8, S_CASCADE = 9;
const BEAT_STEP_MAP = [
  [{ idx: S_GRADIENT, dwellMs: null }],
  [{ idx: S_BATTERY, dwellMs: null }],
  [{ idx: S_WALL, dwellMs: null }],
  [{ idx: S_FLOW, dwellMs: null }],
  [{ idx: S_SYNTH, dwellMs: null }],
];
const FOOT_Y = 504;          // the row of takeaway chips under the read-outs
const CASC_SHUT = 1.6;       // the cascade's timings, in seconds
const CASC_CUT = 6.2;

export class DamTurbineSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // every run and the cascade are bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The chain has filled the gap between the two walls with hydrogen ions while the matrix has none, so the gap ' +
    'is positive and the matrix negative: a proton gradient, which is a battery. The ions can only get back ' +
    'through a protein that spans the wall with a channel and a rotor; as they pass they turn the rotor, and the ' +
    'turning bends the head, which presses ADP and phosphate together into ATP, about four ions to a coin once the ' +
    'transport cost is counted. The protein is ATP synthase, and it spins about a hundred times a second.';

  static CONTROLS = [
    { type: 'button', id: 'go', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new DamRig();
    this._keep = -1;      // when the takeaway chips had all popped in
    this._cas = -1;       // the cascade's clock, -1 when it is not playing
    this._marks = [];     // the four ticks of the last beat
  }

  enter(stage) {
    const r = new DamRig();
    r.setNadh('plenty');
    r.setOxygen('plenty');
    this._keep = -1;
    this._cas = -1;
    this._marks = [];
    if (stage === S_GRADIENT || stage === S_BATTERY) {
      r.fillTo(28);
      r.water = 3; r.waterA = 3;
    } else if (stage === S_WALL) {
      r.fillTo(24);                      // channel shut and nothing running: the wall holds them
      r.water = 3; r.waterA = 3;
    } else if (stage === S_TWOSIDES) {
      r.fillTo(21);
      r.water = 0;                       // this paragraph says nothing about water
      r.setOpen(true);
      r.run();
    } else {
      r.fillTo(stage === S_FLOW || stage === S_SYNTH ? 24 : 21);
      r.setOpen(true);
      r.water = 3; r.waterA = 3;
      r.run();
    }
    this._rig = r;
    if (stage === S_CASCADE) this._startCascade();
  }

  isControlHidden(id) { return id === 'go' ? this.stage < S_FLOW : true; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'go') return;
    if (this.stage === S_CASCADE) { this._startCascade(); return; }
    const r = this._rig;
    r.setNadh('plenty');
    r.setOxygen('plenty');
    r.setOpen(this.stage !== S_GRADIENT);
    r.fillTo(this.stage === S_GRADIENT ? 0 : 22);
    r.coins = 0;
    r.water = this.stage === S_TWOSIDES ? 0 : 2;
    r.waterA = this.stage === S_TWOSIDES ? 0 : 2;
    r.run();
    this.requestUiUpdate?.();
  }

  _startCascade() {
    const r = this._rig;
    r.setNadh('plenty');
    r.setOxygen('plenty');
    r.setOpen(true);
    r.fillTo(18);
    r.coins = 0;
    r.water = 3; r.waterA = 3;
    r.run();
    this._cas = 0;
    this._shut = false;
    this._marks = [];
  }

  update(d) {
    const r = this._rig;
    r.step(d);
    if (this.stage === S_TAKE && this._keep < 0 && this.age > 1) {
      this._keep = this.age;
      this.celebrate(TURB.x, TURB.headY - 20, 30);
    }
    if (this._cas >= 0) this._cascade(d);
  }

  /** The last beat: shut the channel, then take the oxygen away. */
  _cascade(d) {
    const r = this._rig;
    this._cas += d;
    const t = this._cas;
    const has = (text) => this._marks.some((m) => m.text === text);
    if (t >= CASC_SHUT && !this._shut) {
      this._shut = true;
      r.setOpen(false);
      this._marks.push({ text: 'dam fills', col: 's1', at: t });
    }
    if (r.blocked && !has('chain stops')) {
      this._marks.push({ text: 'chain stops', col: 'warning', at: t });
    }
    if (t >= CASC_CUT && r.oxygen !== 'cut') {
      r.setOxygen('cut');
      r.setOpen(true);
      this._marks.push({ text: 'dam drains', col: 's1', at: t });
    }
    if (r.oxygen === 'cut' && r.spin < 0.02 && !has('turbine stops')) {
      this._marks.push({ text: 'turbine stops', col: 's4', at: t });
      this.celebrate(TURB.x, TURB.headY - 20, 28);
      this._cas = -1;
    }
  }

  busy() { return this._rig.busy || this._cas >= 0; }

  // -- draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rig;
    const s = this.stage;
    r.draw(ctx, c, t, { outer: s === S_TWOSIDES, meter: true });
    if (s === S_COUNT || s === S_TOTAL) this._tally(ctx, c, s === S_TOTAL);
    else this._readRow(ctx, c, r);
    this._header(ctx, c, t);
    this._names(ctx, c, t);
    if (s === S_FLOW) pill(ctx, c, 'ADP + phosphate', 255, 334, { bg: c.accent, size: 14 });
    if (s === S_SYNTH) this._ionsForOne(ctx, c);
  }

  _readRow(ctx, c, r) {
    const v = r.shown || { ions: r.ions, volts: r.volts, turns: r.spin, atp: r.atp, full: r.blockedNow };
    drawReadRow(ctx, c, [
      { label: 'ions in the gap', value: v.ions, col: v.full ? c.warning : c.s1 },
      { label: 'volts across', value: `${v.volts.toFixed(2)} V`, col: c.s3 },
      { label: 'turns a second', value: v.turns.toFixed(1), col: c.s4 },
      { label: 'ATP a second', value: v.atp.toFixed(1), col: c.s2 },
    ]);
  }

  /** The count per glucose, exactly as the slide gives it; the total joins on its own beat. */
  _tally(ctx, c, total) {
    const rows = [
      { label: 'carriers in', value: '10 + 2', col: c.s5 },
      { label: 'turbine coins', value: 'about 26', col: c.s2 },
    ];
    if (total) rows.push({ label: 'with the four before', value: 'about 30', col: c.good });
    drawReadRow(ctx, c, rows);
    // ten NADH buckets, then the two other carriers drawn as the course's FAD pouch
    for (let i = 0; i < 10; i++) drawBucket(ctx, c, 48 + i * 22, 300, 1, {});
    for (let i = 0; i < 2; i++) drawFad(ctx, c, 272 + i * 32, 304, 1, { s: 1 });
    pill(ctx, c, '10 NADH', 147, 338, { bg: c.s5, size: 14 });
    pill(ctx, c, '2 others', 288, 338, { bg: c.s4, size: 14 });
  }

  _header(ctx, c, t) {
    const r = this._rig;
    const s = this.stage;
    if (s === S_CASCADE) { this._cascadeChips(ctx, c, t); return; }
    let text, bg;
    if (s === S_GRADIENT) { text = r.busy ? 'the chain fills the gap' : 'the gap is crowded'; bg = c.s1; }
    else if (s === S_BATTERY) { text = 'a proton gradient'; bg = c.s1; }
    else if (s === S_WALL) { text = 'downhill, but the wall stops them'; bg = c.s1; }
    else if (s === S_FLOW) { text = 'ions turn the rotor'; bg = c.s4; }
    else if (s === S_SYNTH) { text = 'ATP synthase'; bg = c.s4; }
    else if (s === S_TWOSIDES) { text = 'a dam needs two sides'; bg = c.s7; }
    else if (s === S_COUNT || s === S_TOTAL) { text = 'per glucose'; bg = c.labelMuted; }
    else { text = 'the fall goes through a gradient'; bg = c.good; }
    pill(ctx, c, text, 340, HEAD_Y, { bg, size: 15 });
    if (s === S_BATTERY) {
      this._chain(ctx, c, [{ text: 'a battery', col: c.s7 }, { text: 'charged by falling electrons', col: c.labelMuted }], 0.5);
    }
    if (s === S_WALL) {
      this._chain(ctx, c, [{ text: 'from crowded to empty', col: c.s1 }, { text: 'from + to -', col: c.s3 }], 0.3);
    }
    if (s === S_TAKE) {
      const a = this._keep < 0 ? 0 : this.age - this._keep;
      const p1 = this._keep < 0 ? null : popAt(a, 0);
      const p2 = this._keep < 0 ? null : popAt(a, 0.25);
      if (p1) pill(ctx, c, 'a dam of hydrogen ions', 236, FOOT_Y, { bg: c.s1, size: 14, ...p1 });
      if (p2) pill(ctx, c, 'a turbine that presses coins', 474, FOOT_Y, { bg: c.s4, size: 14, ...p2 });
    }
  }

  /** A row of chips chained by measured width, so nothing collides. */
  _chain(ctx, c, items, delay) {
    const widths = items.map((m) => m.text.length * 14 * 0.62 + 24);
    let x = 340 - (widths.reduce((a, b) => a + b, 0) + 8 * (items.length - 1)) / 2;
    items.forEach((m, i) => {
      const q = popAt(this.age, delay + i * 0.25);
      x += pill(ctx, c, m.text, x, FOOT_Y, { bg: m.col, size: 14, align: 'left', ...(q || {}) }).w + 8;
    });
  }

  _names(ctx, c, t) {
    const s = this.stage;
    if (s === S_GRADIENT || s === S_BATTERY) {
      const q1 = popAt(this.age, 0.3), q2 = popAt(this.age, 0.6);
      if (q1) pill(ctx, c, 'the gap: +', 78, 120, { bg: c.s1, size: 14, ...q1 });
      if (q2) pill(ctx, c, 'the matrix: -', 78, 306, { bg: c.glass, size: 14, ...q2 });
    }
    if (s === S_WALL) {
      const b = pill(ctx, c, 'the only way through', 570, 168, { bg: c.s1, size: 14 });
      leader(ctx, b.x0 + b.w / 2, b.y0 + 4, TURB.x, WALL_Y - 12, c.labelMuted, 0.85);
    }
    if (s === S_FLOW) {
      const b = pill(ctx, c, 'the channel', 570, 168, { bg: c.s1, size: 14 });
      leader(ctx, b.x0 + b.w / 2, b.y0 + 4, TURB.x, WALL_Y - 12, c.labelMuted, 0.85);
    }
    if (s === S_TWOSIDES) {
      const a = pill(ctx, c, 'it fills', 86, 104, { bg: c.s5, size: 14 });
      leader(ctx, a.x0 + a.w / 2, a.y0 + a.h, 210, GAP_BOT - 26, c.labelMuted, 0.85);
      const b = pill(ctx, c, 'it drains', 86, 344, { bg: c.s4, size: 14 });
      leader(ctx, b.x0 + b.w, 344, TURB.x - 28, MAT_Y + 66, c.labelMuted, 0.85);
    }
    if (s === S_TAKE) {
      const b = pill(ctx, c, 'between the walls', 112, 306, { bg: c.s7, size: 14 });
      leader(ctx, 150, b.y0, 214, GAP_BOT - 10, c.labelMuted, 0.85);
    }
  }

  /** The rotor's own count, and four ions against one coin. */
  _ionsForOne(ctx, c) {
    for (let i = 0; i < IONS_PER_COIN; i++) drawIon(ctx, c, 52 + i * 22, 302, 7);
    drawCoin(ctx, c, 142, 302, 11);
    pill(ctx, c, '4 ions, 1 coin', 97, 334, { bg: c.s1, size: 14 });
    pill(ctx, c, 'really 100 turns a second', 340, FOOT_Y, { bg: c.labelMuted, size: 14 });
  }

  /** The last beat's four ticks, in the order the slide names them. */
  _cascadeChips(ctx, c, t) {
    if (!this._marks.length) {
      pill(ctx, c, 'shut the channel, then cut the oxygen', 340, HEAD_Y,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const widths = this._marks.map((m) => m.text.length * 14 * 0.62 + 24 + 24);
    const total = widths.reduce((a, b) => a + b, 0);
    let x = 340 - total / 2;
    for (const m of this._marks) {
      const q = popAt(this.age - m.at, 0);
      const b = pill(ctx, c, m.text, x, HEAD_Y, { bg: c[m.col], size: 14, align: 'left', ...(q || {}) });
      drawTick(ctx, c, b.x0 + b.w + 10, HEAD_Y, c.good);
      x = b.x0 + b.w + 24;
    }
    if (this._marks.length === 4) {
      pill(ctx, c, 'everything upstream waits on oxygen', 340, FOOT_Y,
        { bg: c.warning, size: 14, ...(popAt(this.age, 0.2) || {}) });
    }
  }
}
