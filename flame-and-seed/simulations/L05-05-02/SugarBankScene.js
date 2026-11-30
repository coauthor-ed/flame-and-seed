/**
 * SugarBankScene - blk-l05-05-02-s02 (observe). Ajji's bench for the sugar
 * bank: three enzyme tools, a liver cell with the granule growing in it, a
 * coin purse, and a blood-sugar tube that empties as the store fills. Try the
 * extender on nothing and watch it fail, use glycogenin to start the chain,
 * bank one long chain and count the free ends, then let the brancher fork it.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens   - beads and links a hundred million times life size; the coins
 *              shown; a few hundred beads here against tens of thousands in a
 *              real store.
 *   1 Tools  - the extender on nothing does nothing. Glycogenin makes the first
 *              four beads, for free.
 *   2 Extend - one bead, one coin, and the blood sugar falls as it goes in.
 *   3 Long   - keep one long chain. It has exactly one free end.
 *   4 Fork   - the brancher every ten beads. Every fork is another free end;
 *              deposit the whole lunch and read the ledger it closes on.
 *
 * Canvas: beads flying from the tool to the end, coins out of the purse, a
 * granule growing bead by bead and the blood level dropping are all continuous
 * motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, leader, sparkle } from '../shared/StoryKit.js';
import {
  L, TOOLS, TOOL_IDS, toolById, toolHit, toolRect, LUNCH_BEADS, STARTER_BEADS, BLOOD_HIGH,
  SugarBankRun, drawCellBackdrop, drawTree, drawPurse, drawReadouts, drawBlood,
  drawTimer, drawToolCard, drawDial,
} from './SugarBankKit.js';

const S_LENS = 0, S_TOOLS = 1, S_EXTEND = 2, S_LONG = 3, S_FORK = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TOOLS, dwellMs: null }],
  [{ idx: S_EXTEND, dwellMs: null }],
  [{ idx: S_LONG, dwellMs: null }],
  [{ idx: S_FORK, dwellMs: null }],
];
/** What the beat opens with already in the store, so a resumed lesson reads right. */
const BEAT_PREFILL = { [S_LENS]: 0, [S_TOOLS]: 0, [S_EXTEND]: STARTER_BEADS, [S_LONG]: 44, [S_FORK]: 44 };
const BEAT_TOOL = { [S_LENS]: 'extender', [S_TOOLS]: 'extender', [S_EXTEND]: 'extender', [S_LONG]: 'extender', [S_FORK]: 'brancher' };
/** Beads a chain has before its first fork reads as a real chain, not a stub. */
const FORK_FIND_BEADS = 20;

export class SugarBankScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Ajji\'s sugar bank: three enzyme tools and a liver cell. The extender cannot start on nothing - with no ' +
    'chain end it does nothing. Glycogenin starts the chain, four beads, no coin. The extender then adds one ' +
    'bead for one coin and the blood sugar falls as the store fills. A single long chain of 300 beads has ' +
    'exactly one free end. The branching enzyme moves six beads off an end and reattaches them to the side, ' +
    'and every fork is one more free end. Bank the rest of the 300-bead lunch with the brancher forking every ' +
    'ten beads it can, and the same 300 beads end with 18 free ends instead of one. A store with many ends fills ' +
    'and empties far faster.';

  static CONTROLS = [
    { type: 'select', id: 'tool', label: 'Tool:', options: TOOL_IDS.map((id) => ({ value: id, label: toolById(id).role })) },
    { type: 'button', id: 'apply', label: 'Use the tool' },
    { type: 'button', id: 'deposit', label: 'Deposit the lunch' },
    { type: 'button', id: 'forks_off', label: 'Forks every 10: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'forks_on', label: 'Forks every 10: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new SugarBankRun({ autoBranch: false });
    this._tool = 'extender';
    this.mode = 'forks_off';
    this._dial = -1;
    this._shown = { beads: 0, ends: 0, coins: 0, blood: BLOOD_HIGH };
    this._readT = 0;
    this._foundAt = -99;
    this._bankedAt = -99;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.broth; g.fill();
          g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
        },
        text: 'beads and links: 100 million \u00d7 life size' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.warning; g.fill();
          g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.strokeStyle = c.bgDeep; g.lineWidth = 2; g.stroke();
        },
        text: 'every join spends a coin', sub: 'one coin per bead, two for a fork' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 5, y, 4, 0, Math.PI * 2); g.arc(x + 5, y, 4, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgDeep, c.good, 0.5); g.fill();
        },
        text: `a few hundred beads here`, sub: 'a real store holds tens of thousands' },
    ];
  }

  enter(stage) {
    this._tool = BEAT_TOOL[stage] || 'extender';
    this.mode = 'forks_off';
    this._dial = -1;
    this._run.reset({ autoBranch: false });
    this._run.prefill(BEAT_PREFILL[stage] || 0);
    this._foundAt = -99;
    this._bankedAt = -99;
    this._hold(true);
  }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'deposit') return st === S_TOOLS;
    if (id === 'forks_off' || id === 'forks_on') return st !== S_FORK;
    return false;
  }

  isControlDisabled(id) {
    if (this._run.busy) return true;
    // apply stays live on an empty cell: trying the extender on nothing is the
    // first thing the slide asks for, and that failure is what the beat is about
    if (id === 'deposit') return this._run.beads === 0;
    return false;
  }

  getControlValue(id) { return id === 'tool' ? this._tool : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'tool') this._tool = TOOL_IDS.includes(value) ? value : 'extender';
    else if (id === 'apply') this._apply();
    else if (id === 'deposit') this._deposit();
    else if (id === 'forks_off' || id === 'forks_on') {
      this.mode = id;
      this._run.autoBranch = id === 'forks_on';
    }
    this.requestUiUpdate?.();
  }

  _apply() {
    const got = this._run.apply(this._tool);
    this._noteFind();
    return got;
  }

  _deposit() {
    if (this._run.busy || this._run.beads === 0) return;
    this._run.deposit();
  }

  /** Tap a tool card to choose it, tap it again to use it. */
  pointerUp(p) {
    if (this.stage === S_LENS || this._run.busy) return;
    const hit = toolHit(p);
    if (!hit) return;
    if (hit === this._tool) this._apply();
    else { this._tool = hit; this.requestUiUpdate?.(); }
  }

  update(d) {
    const target = this.mode === 'forks_on' ? 1 : -1;
    this._dial += (target - this._dial) * Math.min(1, d * 9);
    if (Math.abs(target - this._dial) < 0.002) this._dial = target;
    this._run.step(d);
    this._noteFind();
    if (this._run.finished && this._bankedAt < 0) {
      this._bankedAt = this.clock;
      // the lunch really is banked either way, but a single long chain is the
      // shape the next slide calls the mistake, so it does not get a parade
      if (this._run.ends >= 2) this.celebrate(L.cell.x + L.cell.w / 2, L.cell.y + 90, 30);
      this.requestUiUpdate?.();
    }
    this._hold(false);
  }

  /** The confetti fires when a long chain finally gets its second end. */
  _noteFind() {
    const r = this._run;
    if (this._foundAt > -50 || r.ends < 2 || r.beads < FORK_FIND_BEADS) return;
    this._foundAt = this.clock;
    const tip = r.tree.tipPx(1);
    this.celebrate(tip ? tip.x : 320, tip ? tip.y : 240, 22);
    this.requestUiUpdate?.();
  }

  /** Readouts are held for half a second at a time: a counter, not a flicker. */
  _hold(force) {
    if (!force && this.clock - this._readT < 0.5) return;
    this._readT = this.clock;
    this._shown = { beads: this._run.beads, ends: this._run.ends, coins: this._run.coins, blood: this._run.blood };
  }

  busy() { return this._run.busy || this._dial !== (this.mode === 'forks_on' ? 1 : -1); }

  draw(ctx, c, t) {
    const run = this._run;
    drawCellBackdrop(ctx, c, t);
    for (let i = 0; i < TOOLS.length; i++) drawToolCard(ctx, c, t, TOOLS[i], i, TOOLS[i].id === this._tool);
    drawTree(ctx, c, t, run, { started: run.beads > 0 });
    drawPurse(ctx, c);
    drawReadouts(ctx, c, this._shown);
    drawBlood(ctx, c, t, run.blood, this._shown.blood);
    drawTimer(ctx, c, run.timerLeft, run.phase === 'work');
    if (this.stage === S_FORK) this._drawDial(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  /** The fork dial, mirroring the OFF/ON pair in the control bar. */
  _drawDial(ctx, c, t) {
    drawDial(ctx, c, 95, 404, 24, this._dial, this.mode === 'forks_on' ? c.good : c.stroke);
    pill(ctx, c, this.mode === 'forks_on' ? 'forks: ON' : 'forks: OFF', 95, 448, {
      bg: this.mode === 'forks_on' ? c.good : c.warning, size: 15,
    });
    pill(ctx, c, 'fork every 10', 95, 480, { bg: c.labelMuted, size: 14 });
  }

  _drawChips(ctx, c, t) {
    const st = this.stage;
    if (st === S_LENS) return;
    const run = this._run;
    const cx = st === S_FORK ? 440 : 340;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const y = L.chipY;

    if (run.finished) {
      // the shape decides the verdict: one end is the mistake this slide is about
      const branched = run.ends >= 2;
      const age = this.clock - this._bankedAt;
      const q = popAt(age, 0.1);
      if (q) pill(ctx, c, 'lunch banked', cx, y[0], { bg: c.good, size: 17, display: true, ...q });
      if (q && q.alpha >= 1 && branched) sparkle(ctx, cx - 78, y[0], 7, c.good);
      const q2 = popAt(age, 0.5);
      if (q2) {
        pill(ctx, c, `${run.ends} free end${run.ends === 1 ? '' : 's'}`, cx - 130, y[1], { bg: branched ? c.good : c.warning, size: 15, ...q2 });
        pill(ctx, c, `${run.coins} coins`, cx + 120, y[1], { bg: c.warning, size: 15, ...q2 });
      }
      const q3 = popAt(age, 0.9);
      if (!q3) return;
      if (branched) {
        pill(ctx, c, 'back in the band', cx, y[2], { bg: c.good, size: 15, ...q3 });
        return;
      }
      // the blood came down honestly, so that stays. The other chip points at
      // the brancher, which is the one tool that would have given a second end.
      const br = toolRect(TOOLS.findIndex((tl) => tl.id === 'brancher'));
      pill(ctx, c, 'back in the band', cx - 150, y[2], { bg: c.good, size: 15, ...q3 });
      leader(ctx, cx, y[2] - 16, br.x + br.w / 2, br.y + br.h + 4, c.warning);
      pill(ctx, c, 'branch it: more ends', cx + 100, y[2], { bg: c.warning, size: 15, ...q3 });
      return;
    }

    if (st === S_TOOLS) {
      if (run.fail > 0) {
        pill(ctx, c, 'no chain end: nothing joins', cx, y[0], { bg: c.bad, size: 16 });
        const q = popAt(this.age, 0.5);
        if (q) pill(ctx, c, 'the extender needs a chain end', cx, y[1], { bg: c.labelMuted, size: 14, ...q });
      } else if (run.beads === 0) {
        pill(ctx, c, 'try the extender on nothing', cx, y[0], { bg: c.accent, size: 16, scale: pulse });
        pill(ctx, c, 'tap a tool, then tap it again', cx, y[1], { bg: c.labelMuted, size: 14 });
      } else {
        const q = popAt(this.age, 0.3);
        if (q) pill(ctx, c, `glycogenin: ${STARTER_BEADS} beads, no coin`, cx, y[0], { bg: c.s3, size: 15, ...q });
        if (q && q.alpha >= 1) pill(ctx, c, 'tap the extender to add beads', cx, y[1], { bg: c.accent, size: 15, scale: pulse });
      }
      return;
    }

    if (run.phase === 'work') {
      pill(ctx, c, run.work === 'branch' ? 'cut, move, rejoin' : 'beads going in', cx, y[0], { bg: c.accent, size: 15 });
      return;
    }
    if (run.timerLeft <= 0) {
      pill(ctx, c, 'the hour is over', cx, y[0], { bg: c.warning, size: 16 });
      pill(ctx, c, `${run.beads} of ${LUNCH_BEADS} banked`, cx, y[1], { bg: c.broth, size: 15 });
      return;
    }

    if (st === S_LONG && run.forks === 0) {
      const tip = run.tree.tipPx(0);
      if (tip) leader(ctx, cx - 70, y[0] - 16, tip.x + 10, tip.y, c.good);
      pill(ctx, c, '1 free end', cx, y[0], { bg: c.good, size: 16, scale: pulse });
      pill(ctx, c, 'a chain has one place to add to', cx, y[1], { bg: c.labelMuted, size: 14 });
      return;
    }
    if (st === S_FORK) {
      if (this.mode !== 'forks_on' && run.forks === 0) {
        pill(ctx, c, 'turn the forks on', cx, y[0], { bg: c.accent, size: 16, scale: pulse });
        pill(ctx, c, 'or use the brancher by hand', cx, y[1], { bg: c.labelMuted, size: 14 });
      } else {
        pill(ctx, c, 'fork every 10 beads', cx, y[0], { bg: c.s7, size: 16 });
        pill(ctx, c, 'deposit the lunch, then read the ledger', cx, y[1], { bg: c.accent, size: 15, scale: pulse });
      }
      return;
    }
    if (st === S_EXTEND) {
      if (run.forks === 0) pill(ctx, c, 'one bead, one coin', cx, y[0], { bg: c.warning, size: 15 });
      pill(ctx, c, 'tap the extender, or deposit the lunch', cx, y[1], { bg: c.accent, size: 15, scale: pulse });
    }
  }
}
