/**
 * SugarBankScene-manager - blk-l05-05-03-s02 (observe). The sugar bank from
 * yesterday, with the two tools that empty it: run a day, and watch what many
 * free ends do for the withdrawal.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens    - the granule from yesterday, the day in minutes, and the band.
 *   1 Breakfast- the meal puts 3.4 into the blood; deposit until it is back in
 *                the band, a coin for every bead.
 *   2 Cricket  - the match pulls the reading down. Withdraw with the end-clipper
 *                and watch the rate; watch it die when every branch has been
 *                clipped back to its fork.
 *   3 The fork - use the fork-clearer and watch the ends come back.
 *   4 The day - run three meals and a match, keeping the band.
 *
 * Canvas: the granule is emptied bead by bead, a few thousand at a time in the
 * model and ninety-odd on screen, so the ends running out has to be watched to
 * be believed. Labels are chips only - the enzymes' names are on the next
 * slide, so the tools here are the end-clipper and the fork-clearer.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawClockIcon, mix, pill, popAt, leader } from '../shared/StoryKit.js';
import {
  Bank, drawBank, drawBead, drawClipper, drawClearer, drawSynthase, drawBand, drawCoinBar,
  drawStoreBar, drawMeter, drawPanel, drawBench, drawDayStrip, drawPhosphate,
  DAY, DAY_X, DAY_Y, DAY_S, BAND_LO, BAND_HI, GLUCOSE_START, MEAL_PEAK, DEPOSIT_TO, MATCH_PULL,
  MATCH_S, MATCH_NEED, RISE_S,
} from './SugarBankKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_BREAKFAST = 1, S_CRICKET = 2, S_FORK = 3, S_DAY = 4;

const TREE = { x: 18, y: 52, w: 380, h: 320 };
const BANK_BOX = { x: 44, y: 88, w: 328, h: 244 };
const METER_P = { x: 414, y: 52, w: 250, h: 196 };
const METER_B = { x: 426, y: 76, w: 226, h: 80 };
const BAND_B = { x: 456, y: 216, w: 166, h: 16 };
const NUM_P = { x: 414, y: 260, w: 250, h: 112 };
const NUM_ROWS = [286, 308, 330, 352];
const COIN_B = { x: TREE.x + 16, y: 352, w: TREE.w - 32, h: 10 };
const STORE_B = { x: TREE.x + 16, y: 330, w: TREE.w - 32, h: 12 };
const BENCH_Y = 380;
const CHIP_A = 464;
const CHIP_B = 498;
/** The paid-out beads land on the meter's screen: blood, then the reading. */
const SINK = { x: 436, y: 118 };
/** Tapping the meter is tapping the blood: a meal goes in there. */
const METER_TAP = { x: 539, y: 118, r: 74 };

/** The clock each beat sits at, so "time of day" is a place and not a number. */
const BEAT_CLOCK = { 1: '08:00', 2: '17:00', 3: '17:10', 4: '08:00' };

export class SugarBankSceneManager extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static CONTINUOUS = false;   // comes to rest: see busy()
  static ARIA_LABEL =
    'A branched glycogen granule of a hundred glucose beads beside a blood-sugar meter and a safe band drawn from 4 to 8 ' +
    'millimoles per litre. Breakfast puts blood sugar up and the synthase deposits beads into the granule, a coin for ' +
    'each. In the match the end-clipper takes a bead off every free end, so ten ends pay out about fifteen beads a ' +
    'second and nearer thirty once the coins are spent, and fewer still as the arms are clipped back, stopping dead ' +
    'four beads short of every fork. The ' +
    'fork-clearer moves the last three beads of a stub onto a neighbouring chain and frees the fourth, and the free ' +
    'ends come back. Running the whole day keeps the band only if the store was at least six parts in ten at ' +
    'breakfast: a third full ends the match below four, seven parts in ten holds it.';

  static CONTROLS = [
    { type: 'button', id: 'meal', label: 'Breakfast' },
    { type: 'button', id: 'deposit', label: 'Deposit' },
    { type: 'button', id: 'withdraw', label: 'Withdraw' },
    { type: 'button', id: 'clear', label: 'Clear forks' },
    { type: 'select', id: 'bank', label: 'At breakfast:', options: [
      { value: '0.35', label: 'a third full' }, { value: '0.5', label: 'half full' },
      { value: '0.7', label: 'seven parts in ten' },
    ] },
    { type: 'button', id: 'day', label: 'Run the day' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bank = new Bank(BANK_BOX, { r: 4.6, fill: 0.35, coins: 5 });
    this._bank0 = 0.35;        // how full the store is when the day starts
    this._flag = { meal: false, deposit: false, withdraw: false, clear: false };
    this._cleared = 0;
    this._riseT = -1;
    this._dayT = -1;
    this._dayEv = 0;
    this._daySub = 0;
    this._dayFail = null;
    this._rows = [];
    this._verdict = null;
    this._burstAge = -1;
    this._found = { fork: false, ends: false };
    this._pay = [];          // beads the clipper has paid out, flying to the blood
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'the day runs in minutes', sub: 'a meal is about four seconds' },
      { icon: (g, x, y) => {
        g.beginPath(); g.moveTo(x - 17, y + 7); g.lineTo(x - 17, y - 1);
        g.lineTo(x + 17, y - 1); g.lineTo(x + 17, y + 7);
        g.strokeStyle = c.good; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
        g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x, y - 2);
        g.strokeStyle = c.good; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
      }, text: `the band is ${BAND_LO} to ${BAND_HI}`, sub: 'mmol/L, the doctors\' units' },
      { icon: (g, x, y) => {
        drawClipper(g, c, x - 9, y, 0.5, 0, { fits: true });
        drawClearer(g, c, x + 12, y + 1, 0.5, 0, {});
      }, text: 'two new tools', sub: 'yesterday\'s granule, with these two' },
    ];
  }

  // -- Stage ------------------------------------------------------------------

  enter(stage) {
    const f = this._flag;
    f.meal = false; f.deposit = false; f.withdraw = false; f.clear = false;
    this._riseT = -1;
    this._dayT = -1;
    this._dayEv = 0;
    this._daySub = 0;
    this._dayFrom = 0;
    this._dayMin = 99;
    this._dayRows = [];
    this._dayFail = null;
    this._verdict = null;
    this._burstAge = -1;
    this._found = { fork: false, ends: false };
    this._cleared = 0;
    this._pay.length = 0;
    const b = this._bank;
    if (stage === S_BREAKFAST) {
      b.setFill(0.7); b.glucose = GLUCOSE_START; b.coins = 5;
      this._rows = [['granule', `${b.total}`], ['free ends', `${b.freeEnds}`], ['rate', `${Math.round(b.rate)}/s`]];
      return;
    }
    if (stage === S_CRICKET) {
      b.setFill(1); b.glucose = 6.4; b.coins = 8;
      this._rows = [['match starts', '6.4'], ['granule', `${b.total}`], ['free ends', `${b.freeEnds}`]];
      return;
    }
    if (stage === S_FORK) {
      // every arm clipped back to four beads: nothing left for the end-clipper
      b.setFill(0.5); b.glucose = 4.1; b.coins = 1;
      this._rows = [['the match', '4.1'], ['at the forks', `${b.stalls}`], ['ends to clear', `${b.stalls}`]];
      return;
    }
    // the day starts from the store the learner chose, not from a fixed one, so
    // running it twice with a fuller bank is the discovery this beat is for
    b.setFill(this._bank0); b.glucose = GLUCOSE_START; b.coins = 9;
    this._rows = [['at breakfast', '5.0'], ['the match', `${DAY[2].at}`], ['match needs', `${Math.round(MATCH_NEED * 100)}%`], ['the day', `${DAY.length} events`]];
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'meal' || id === 'deposit') return this.stage !== S_BREAKFAST;
    if (id === 'withdraw') return this.stage < S_CRICKET;
    if (id === 'clear') return this.stage !== S_FORK;
    if (id === 'bank' || id === 'day') return this.stage !== S_DAY;
    return true;
  }

  getControlValue(id) { return id === 'bank' ? String(this._bank0) : undefined; }

  isControlDisabled(id) {
    if (id === 'meal') return this._flag.meal;
    if (id === 'deposit') return this._flag.deposit || !this._flag.meal;
    if (id === 'withdraw') return this._flag.withdraw;
    if (id === 'clear') return this._flag.clear;
    if (id === 'bank') return this._dayT >= 0;
    if (id === 'day') return this._dayT >= 0;
    return false;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const f = this._flag;
    if (id === 'meal') f.meal = true;
    else if (id === 'deposit') f.deposit = true;
    else if (id === 'withdraw') f.withdraw = true;
    else if (id === 'clear') f.clear = true;
    else if (id === 'bank') { this._bank0 = +value; this._bank.setFill(this._bank0); this._refreshRows(); }
    else if (id === 'day') this._startDay();
    this.requestUiUpdate?.();
  }

  /** A tap on the meter is a meal going in; a tap on the granule is the tool. */
  pointerUp(p) {
    if (this.stage === S_LENS || this.busy()) return;
    const dx = p.x - METER_TAP.x, dy = p.y - METER_TAP.y;
    if (dx * dx + dy * dy <= METER_TAP.r * METER_TAP.r) {
      if (this.stage === S_BREAKFAST && !this._flag.meal) this._flag.meal = true;
      return;
    }
    if (p.x < TREE.x || p.x > TREE.x + TREE.w || p.y < TREE.y || p.y > TREE.y + TREE.h) return;
    if (this.stage === S_BREAKFAST) this._flag.deposit = true;
    else if (this.stage === S_CRICKET) this._flag.withdraw = true;
    else if (this.stage === S_FORK) this._flag.clear = true;
  }

  // -- Frame -------------------------------------------------------------------

  /** The day starts: fresh rows, the reading from where it was, no verdict yet. */
  _startDay() {
    this._dayT = 0;
    this._dayEv = 0;
    this._daySub = 0;
    this._dayFrom = 0;
    this._dayRows = [];
    this._dayMin = 99;
    this._dayFail = null;
    this._verdict = null;
    this._burstAge = -1;
  }

  update(d) {
    const b = this._bank;
    const f = this._flag;
    const before = b.total;
    const beforeLive = b.liveEnds;

    if (this._dayT >= 0) {
      this._runDay(d);
    } else if (this.stage === S_BREAKFAST) {
      if (f.meal) this._meal(d);
      else if (f.deposit) {
        this._drive(d, { deposit: true }, () => b.glucose <= DEPOSIT_TO, () => {
          f.deposit = false;
          this._win('back in the band', true);
        });
      }
    } else if (this.stage === S_CRICKET) {
      if (f.withdraw) {
        this._drive(d, { withdraw: true }, () => b.done || b.stuck, () => {
          f.withdraw = false;
          this._win('stopped at the fork', false);
          this._rows = [
            ['after the match', b.glucose.toFixed(1), b.glucose >= BAND_LO],
            ['at the forks', `${b.stalls}`],
            ['ends left', `${b.liveEnds}`],
          ];
        });
        b.glucose = Math.max(1.8, b.glucose - MATCH_PULL * d);
      }
    } else if (this.stage === S_FORK) {
      if (f.clear) {
        this._drive(d, { withdraw: true, clear: true }, () => b.done || b.stuck, () => {
          f.clear = false;
          this._win(b.glucose >= BAND_LO ? 'the ends came back' : 'the core is all that is left', true);
          this._rows = [
            ['after clearing', b.glucose.toFixed(1), b.glucose >= BAND_LO],
            ['forks cleared', `${this._cleared}`],
            ['ends back', `${b.liveEnds}`],
          ];
        });
      }
    }
    if (this.stage !== S_DAY) this._payBeadCount(before);

    for (const p of this._pay) p.u += d / 0.42;
    this._pay = this._pay.filter((p) => p.u < 1);
    if (this._burstAge >= 0) this._burstAge += d;
    // The two findings the lesson is built on, each marked where it happens.
    if (!this._found.fork && this.stage === S_CRICKET && beforeLive > 0 && b.liveEnds === 0) {
      this._found.fork = true;
      this._verdict = { at: this.clock, text: 'stopped at the fork', bad: true };
    }
    if (!this._found.ends && this.stage === S_FORK && beforeLive === 0 && b.liveEnds > 0) {
      this._found.ends = true;
      this._burstAge = 0;
      this.celebrate(TREE.x + TREE.w / 2, 200, 26);
    }
  }

  /** A meal arriving: glucose through the gut, nothing to do with the store. */
  _meal(d) {
    this._riseT = (this._riseT < 0 ? 0 : this._riseT) + d;
    const u = Math.min(1, this._riseT / RISE_S);
    this._bank.glucose = GLUCOSE_START + (MEAL_PEAK - GLUCOSE_START) * u;
    if (u >= 1) { this._flag.meal = false; this.requestUiUpdate?.(); }
  }

  /** Run one tool until `stop()` says the beat is done. */
  _drive(d, o, stop, onDone) {
    const before = this._bank.total;
    const ev = this._bank.advance(d, { ...o, sink: SINK });
    if (ev.includes('clear')) this._cleared++;
    this._payBeadCount(before);
    if (stop()) { onDone(); this.requestUiUpdate?.(); }
  }

  /** A clipped bead leaves the granule already tagged, and flies to the blood. */
  _payBeadCount(before) {
    const n = before - this._bank.total;
    if (n <= 0) return;
    const tip = this._liveTip();
    for (let k = 0; k < Math.min(3, n) && this._pay.length < 2; k++) this._pay.push({ x: tip.x, y: tip.y, u: -k * 0.2 });
  }

  /** A clipped bead leaves the granule already tagged, and flies to the blood. */
  _liveTip() {
    const b = this._bank;
    let best = null;
    for (const a of b.arms_) {
      if (a.len <= b.limit) continue;
      const p = a.pts[a.len];
      if (!best || p.y < best.y) best = p;
    }
    return best ?? b.core[0] ?? { x: BANK_BOX.x + BANK_BOX.w / 2, y: BANK_BOX.y + BANK_BOX.h / 2 };
  }

  /** A stalled stub, for the fork-clearer to stand on. */
  _stallTip() {
    const b = this._bank;
    for (const a of b.arms_) if (a.len > 0 && a.len <= b.limit) return a.pts[a.len];
    return null;
  }

  _win(text, big) {
    this._verdict = { at: this.clock, text, bad: false };
    this._burstAge = 0;
    if (big) this.celebrate(TREE.x + TREE.w / 2, 190, 24);
  }

  /**
   * The whole day: three meals and a match, and whatever store the learner
   * chose at breakfast. The enzymes run on their own, the way they do in a
   * body, so the only lever is the store - and the match is where the store is
   * either big enough or not.
   *
   * Two numbers make the beat work, and both live in the kit. The match draws
   * MATCH_PULL x MATCH_S off the blood whether or not the granule answers, and
   * the granule answers with the beads its arms have left above the four-bead
   * stall, so the size of the store is what decides whether the match ends
   * above the band's floor or under it. The match always runs its full length:
   * the pull is the match, not the enzyme, so an empty granule does not make
   * the match any shorter. Two meals bank a little on the way, so the dial's
   * store reaches the match larger than the learner set it - which is why the
   * mark on the store bar is a floor and not the match's share of the granule.
   */
  _runDay(d) {
    const b = this._bank;
    this._dayT += d;
    if (this._daySub === 0) this._dayFrom = b.glucose;
    this._daySub += d;
    const ev = DAY[this._dayEv];
    if (!ev) { this._endDay(); return; }
    if (this._dayEv === 2) {
      this._drive(d, { withdraw: true }, () => this._daySub >= MATCH_S, () => this._mark());
      b.glucose = Math.max(1.8, b.glucose - MATCH_PULL * d);
      this._dayMin = Math.min(this._dayMin, b.glucose);
      return;
    }
    // a meal: the glucose arrives through the gut first, and only then does the
    // synthase walk it back down into the granule
    const u = Math.min(1, this._daySub / RISE_S);
    if (u < 1) b.glucose = this._dayFrom + (ev.peak - this._dayFrom) * u;
    else this._drive(d, { deposit: true }, () => b.glucose <= DEPOSIT_TO || b.total >= b.full, () => this._mark());
  }

  _mark() {
    const b = this._bank;
    const ev = DAY[this._dayEv];
    const inb = b.glucose >= BAND_LO && b.glucose <= BAND_HI;
    this._dayRows.push([ev.label, b.glucose.toFixed(1), inb]);
    // the first boundary to break the band is the one the verdict has to name:
    // the match can break the low edge, a meal can only break the high one, and
    // it breaks it because the store was too full to take the glucose
    if (!inb && !this._dayFail) this._dayFail = ev.key;
    this._dayEv++;
    this._daySub = 0;
    this._dayFrom = 0;
    this.requestUiUpdate?.();
  }

  _endDay() {
    // the band counts at the four boundaries and through the match; the peak a
    // meal pushes to is the deposit's job, not a failure
    const held = this._dayRows.every((r) => r[2]) && this._dayMin >= BAND_LO;
    this._dayT = -1;
    this._dayEv = 0;
    this._daySub = 0;
    this._rows = this._dayRows.slice(0, 4);
    this._verdict = {
      at: this.clock,
      text: held ? 'in the band all day' : this._dayFailReason(),
      bad: !held,
    };
    this._burstAge = 0;
    this.celebrate(W / 2, 250, held ? 34 : 18);
    this.requestUiUpdate?.();
  }

  /** Name what actually broke the band, not a fixed culprit. */
  _dayFailReason() {
    if (this._dayFail && this._dayFail !== 'match') return 'no room in the store';
    return `the match took it to ${this._dayMin.toFixed(1)}`;
  }

  /** The numbers panel for a beat that is not the day. */
  _refreshRows() {
    if (this.stage !== S_DAY) return;
    const b = this._bank;
    this._rows = [
      ['at breakfast', GLUCOSE_START.toFixed(1)],
      ['granule', `${b.total}`],
      ['free ends', `${b.freeEnds}`],
      ['match needs', `${Math.round(MATCH_NEED * 100)}%`],
    ];
  }

  busy() {
    if (this._dayT >= 0) return true;
    if (this._burstAge >= 0 && this._burstAge < 1.2) return true;
    if (this._pay.length) return true;
    if (this.stage === S_BREAKFAST) return this._flag.meal || this._flag.deposit;
    if (this.stage === S_CRICKET) return this._flag.withdraw;
    if (this.stage === S_FORK) return this._flag.clear;
    return false;
  }

  // -- Draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, BENCH_Y);
    this._clockChip(ctx, c, t);
    this._tree(ctx, c, t);
    this._meter(ctx, c, t);
    this._rowsPanel(ctx, c);
    this._day(ctx, c, t);
    this._chips(ctx, c, t);
  }

  _clockChip(ctx, c, t) {
    const at = this._dayT >= 0 ? DAY[Math.min(3, this._dayEv)].at : (BEAT_CLOCK[this.stage] ?? '08:00');
    drawClockIcon(ctx, c, 34, 30, t);
    pill(ctx, c, at, 68, 30, { bg: c.labelMuted, size: 15, align: 'left' });
  }

  /** The granule, the tools standing on the ends they work, and the payout. */
  _tree(ctx, c, t) {
    const b = this._bank;
    drawPanel(ctx, c, TREE.x, TREE.y, TREE.w, TREE.h, 'the sugar bank');
    drawStoreBar(ctx, c, { box: STORE_B, frac: b.frac, need: this.stage === S_DAY ? MATCH_NEED : null });
    drawCoinBar(ctx, c, { box: COIN_B, frac: b.coins / b.coinsMax });
    if (this.stage === S_DAY) {
      pill(ctx, c, 'the match needs the store here', TREE.x + TREE.w / 2, TREE.y + 28, { bg: c.warning, size: 15 });
    }
    drawBank(ctx, c, b, t);
    this._payBeads(ctx, c);
    this._tools(ctx, c, t);
    if (this.stage === S_BREAKFAST && this._flag.deposit) {
      const a = b.arms_.find((x) => x.len > 0);
      if (a) drawSynthase(ctx, c, a.pts[a.len].x, a.pts[a.len].y - 26, 0.8, t, { working: true });
    }
  }

  /** Beads the clipper has paid out, each one already carrying a phosphate. */
  _payBeads(ctx, c) {
    for (const p of this._pay) {
      const u = Math.max(0, p.u);
      const x = p.x + (SINK.x - p.x) * u;
      const y = p.y + (SINK.y - p.y) * u - Math.sin(u * Math.PI) * 26;
      const r = this._bank.r * 0.82 * (p.u < 0 ? 1 : 1 + 0.3 * (1 - u));
      drawBead(ctx, c, x, y, r, { rot: 0, detail: false });
      drawPhosphate(ctx, c, x, y, r);
    }
  }

  /** A point just beyond the end an enzyme is working, along the arm. */
  _beyond(arm, out = 36) {
    const n = arm.len;
    const tip = arm.pts[n];
    const prev = arm.pts[Math.max(0, n - 1)];
    const dx = tip.x - prev.x, dy = tip.y - prev.y;
    const L = Math.hypot(dx, dy) || 1;
    return { x: tip.x + (dx / L) * out, y: tip.y + (dy / L) * out, tx: tip.x, ty: tip.y };
  }

  /** One enzyme on the end it is working, so the tool and its job are together. */
  _tools(ctx, c, t) {
    const b = this._bank;
    if (this.stage === S_LENS) return;
    const clipping = this._flag.withdraw || (this.stage === S_DAY && this._dayT >= 0 && this._dayEv === 2);
    const live = b.arms_.filter((a) => a.len > b.limit);
    const stalled = b.arms_.filter((a) => a.len > 0 && a.len <= b.limit);
    if (clipping && live.length) {
      // the topmost working end, so the enzyme and its chip stay in the panel
      const arm = live.reduce((m, a) => (a.pts[a.len].y < m.pts[m.len].y ? a : m), live[0]);
      const q = this._beyond(arm, 40);
      drawClipper(ctx, c, q.x, q.y, 1, t, { working: true, fits: true });
      if (this.stage === S_CRICKET) this._toolChip(ctx, c, 'end-clipper', c.s4, q);
    } else if (this.stage === S_CRICKET && stalled.length) {
      const arm = stalled.reduce((m, a) => (a.pts[a.len].y < m.pts[m.len].y ? a : m), stalled[0]);
      const q = this._beyond(arm, 40);
      drawClipper(ctx, c, q.x, q.y, 1, t, { working: false, fits: false });
      this._toolChip(ctx, c, 'no reach', c.bad, q);
    }
    if ((this._flag.clear || (this.stage === S_DAY && this._dayT >= 0 && stalled.length)) && stalled.length) {
      const arm = stalled.reduce((m, a) => (a.pts[a.len].y > m.pts[m.len].y ? a : m), stalled[0]);
      const q = this._beyond(arm, 42);
      drawClearer(ctx, c, q.x, q.y, 1, t, { working: this._flag.clear });
      if (this.stage === S_FORK) this._toolChip(ctx, c, 'fork-clearer', c.s3, q);
    }
  }

  /** A tool's name, set to one side and tied to the enzyme with a leader. */
  _toolChip(ctx, c, text, bg, q) {
    const p = popAt(this.age, 0);
    const side = q.x > BANK_BOX.x + BANK_BOX.w / 2 ? -1 : 1;
    const lx = q.x + side * 76;
    const w = pill(ctx, c, text, lx, q.y, { bg, size: 14, ...(p || {}) }).w;
    leader(ctx, lx - side * (w / 2 + 4), q.y, q.tx, q.ty, bg, 0.8);
  }

  /** The meter, and the slide's own band drawn under it as a strip. */
  _meter(ctx, c, t) {
    const b = this._bank;
    const inb = b.glucose >= BAND_LO && b.glucose <= BAND_HI;
    drawPanel(ctx, c, METER_P.x, METER_P.y, METER_P.w, METER_P.h, 'blood sugar');
    const pop = this._burstAge >= 0 && this._burstAge < 0.4 ? this._burstAge / 0.4 : 0;
    drawMeter(ctx, c, { box: METER_B, value: b.glucose.toFixed(1), delta: b.glucose - GLUCOSE_START, rise: b.glucose > BAND_HI, pop });
    const w = pill(ctx, c, inb ? 'in the band' : b.glucose > BAND_HI ? 'above the band' : 'below the band',
      METER_P.x + METER_P.w / 2, 170, { bg: inb ? c.good : c.bad, size: 15 });
    pill(ctx, c, 'the band', METER_P.x + 16, 192, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._cleared > 0 && this._flag) {
      pill(ctx, c, 'free glucose', METER_P.x + METER_P.w / 2, 240, { bg: c.s6, size: 14 });
    }
    drawBand(ctx, c, { box: BAND_B, value: b.glucose, inBand: inb });
    return w;
  }

  /** A running record: the numbers the slide says to keep an eye on. */
  _rowsPanel(ctx, c) {
    drawPanel(ctx, c, NUM_P.x, NUM_P.y, NUM_P.w, NUM_P.h, 'your record');
    this._rows.slice(-NUM_ROWS.length).forEach((row, i) => {
      const [label, value, ok] = row;
      const y = NUM_ROWS[i];
      const p = popAt(this.age, 0.1 + i * 0.08);
      pill(ctx, c, label, NUM_P.x + 14, y, { bg: c.labelMuted, size: 14, align: 'left', ...(p || {}) });
      pill(ctx, c, value, NUM_P.x + NUM_P.w - 14, y, {
        bg: ok === true ? c.good : ok === false ? c.bad : c.accent, size: 15, align: 'right',
      });
    });
  }

  _day(ctx, c, t) {
    const u = this._dayT >= 0 ? Math.min(1, this._dayT / DAY_S) : 0;
    const active = this._dayT >= 0 ? this._dayEv : (this.stage >= 2 ? 2 : this.stage === 1 ? 0 : -1);
    drawDayStrip(ctx, c, t, { u, active });
    DAY.forEach((ev, i) => {
      const past = i < active;
      pill(ctx, c, ev.label, DAY_X[i], DAY_Y + 24, {
        bg: i === active ? c.accent : c.labelMuted,
        size: 14,
      });
    });
  }

  /** The hint, the verdict and the four readouts the slide names. */
  _chips(ctx, c, t) {
    const b = this._bank;
    if (this.stage !== S_LENS && this._verdict) {
      const q = popAt(this.clock - this._verdict.at, 0);
      if (q) {
        pill(ctx, c, this._verdict.text, W / 2, CHIP_A, {
          bg: this._verdict.bad ? c.bad : c.good, size: 16, ...q,
        });
      }
    } else if (this.stage !== S_LENS) {
      const hint = this._hint(c);
      if (hint) pill(ctx, c, hint, W / 2, CHIP_A, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    // stored, ends, rate, coins - the readouts s02 names
    const stored = b.total;
    const ends = b.liveEnds;
    const rate = Math.round(b.rate);
    const coins = Math.round(b.coins);
    let x = 20;
    for (const [txt, bg] of [
      [`stored: ${stored}`, c.broth],
      [`ends: ${ends}`, ends > 0 ? c.accent : c.bad],
      [`rate: ${rate}/s`, rate > 0 ? c.s3 : c.bad],
      [`coins: ${coins}`, coins > b.coinsMax * 0.6 ? c.warning : c.labelMuted],
    ]) {
      x += pill(ctx, c, txt, x, CHIP_B, { bg, size: 15, align: 'left' }).w + 10;
    }
    if (b.stalls > 0 && this.stage >= S_CRICKET) {
      pill(ctx, c, `${b.stalls} at the fork${b.stalls === 1 ? '' : 's'}`, 660, CHIP_B, { bg: c.warning, size: 14, align: 'right' });
    }
  }

  _hint(c) {
    const f = this._flag;
    if (this.stage === S_BREAKFAST) {
      if (!f.meal) return 'tap the meter: breakfast';
      if (!f.deposit) return 'now deposit into the bank';
      return null;
    }
    if (this.stage === S_CRICKET) return f.withdraw ? null : 'withdraw for the match';
    if (this.stage === S_FORK) return f.clear ? null : 'clear a fork to get an end back';
    if (this.stage === S_DAY) return this._dayT >= 0 ? null : 'the match is coming: run the day';
    return null;
  }
}
