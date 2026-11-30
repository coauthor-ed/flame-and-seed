/**
 * GlycolysisPipelineScene - blk-l05-06-03-s02 (observe). The ten-step pipeline in
 * the cell's open room. Feed one glucose and watch it get tagged at steps one and
 * three, split in two at step four, then fill two buckets and earn four coins on
 * the way out. Then run a hundred and read the totals. Then empty the till and
 * watch the run stop at step one.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens    - ten wheels in a row, each with a pocket; coins and buckets counted;
 *               the real steps float in the open room and find each other.
 *   1 One     - feed one glucose. It stops after step one, after step three and
 *               after step four so each can be looked at; "keep going" releases it.
 *   2 Earn    - the two pieces run steps five to ten: two buckets filled, four
 *               coins earned, two pieces of pyruvate out.
 *   3 Hundred - a hundred glucoses run through; the four readouts tick up and the
 *               net lands on +200 coins.
 *   4 Empty   - the till is empty. The glucose reaches wheel one and stops there.
 *
 * Canvas: sugars sliding between wheels, coins and buckets flying to and from the
 * till, and a hundred sugars streaming down the rail. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, leader, mix, darken, lighten, rr } from '../shared/StoryKit.js';
import { drawCoin } from '../shared/HillKit.js';
import {
  Pipeline, STEPS, HOLD_AT, ROOM, TILL, RACK, RECORD, LOG_Y, STATE_Y, LOG_X,
  RAIL_Y, LANE_Y, POCKET_D, TILL_REST, SPEND, wheelX,
  drawRoom, drawTrack, drawSugar, drawPiece, drawTill, drawRack, drawRecord,
  drawBucket, popScale, flightU, drawFlight, tagK, wheelStates, wheelSpin,
} from './GlycolysisKit.js';

const S_LENS = 0, S_ONE = 1, S_EARN = 2, S_HUNDRED = 3, S_EMPTY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_EARN, dwellMs: null }],
  [{ idx: S_HUNDRED, dwellMs: null }],
  [{ idx: S_EMPTY, dwellMs: null }],
];

const TILL_IN = { x: TILL.x + 30, y: TILL.y + 56 };       // where a coin leaves the till
const RACK_IN = { x: RACK.x + 30, y: RACK.y + 56 };       // where a bucket leaves the rack
const SUGAR_R = 15;

export class GlycolysisPipelineScene extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'The ten-step glycolysis pipeline drawn as ten enzyme wheels in a row inside the cell\'s open water, with a ' +
    'till of ATP coins and a rack of NAD+ buckets below. Feed one glucose: a coin is spent at step one to tag it, ' +
    'a second coin at step three, and at step four the six-carbon sugar splits into two three-carbon pieces. Those ' +
    'two pieces fill two buckets at step six and hand two tags each to ADP at steps seven and ten, so four coins ' +
    'are earned against two spent, and two pieces of pyruvate leave. A hundred glucoses spend 200 coins, earn 400, ' +
    'fill 200 buckets and net 200. With the till empty, the glucose stops at step one, where the first coin is ' +
    'needed.';

  static CONTROLS = [
    {
      type: 'select', id: 'supply', label: 'Glucose:', options: [
        { value: 'one', label: 'one glucose' }, { value: 'hundred', label: 'a hundred' },
      ],
    },
    {
      type: 'select', id: 'till', label: 'Till:', options: [
        { value: 'full', label: 'coins in it' }, { value: 'empty', label: 'empty' },
      ],
    },
    { type: 'button', id: 'run', label: 'Feed a glucose' },
    { type: 'button', id: 'go', label: 'Keep going' },
  ];

  constructor(container, config) {
    super(container, config);
    this._supply = 'one';
    this._empty = false;
    this._pipe = new Pipeline();
    this._log = [];
    this._verdictAge = -1;
    this._won = false;
  }

  // -- The Lens -------------------------------------------------------------------

  lensRows(c) {
    const wheel = (g, x, y) => {
      g.beginPath();
      g.arc(x, y, 12, 0.5, Math.PI * 2 - 0.5);
      g.lineWidth = 4;
      g.strokeStyle = c.s5;
      g.stroke();
      g.beginPath();
      g.arc(x, y, 4, 0, Math.PI * 2);
      g.fillStyle = lighten(c.s5, 0.3);
      g.fill();
    };
    return [
      { icon: wheel, text: 'ten wheels in a row, each with a pocket' },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x - 5, y + 1, 10, 0, Math.PI * 2);
          g.fillStyle = darken(c.warning, 0.35);
          g.fill();
          g.beginPath();
          g.arc(x - 5, y, 10, 0, Math.PI * 2);
          g.fillStyle = c.warning;
          g.fill();
          g.beginPath();
          g.moveTo(x + 3, y - 9);
          g.lineTo(x + 13, y - 2);
          g.lineTo(x + 3, y + 5);
          g.closePath();
          g.fillStyle = c.glass;
          g.fill();
        },
        text: 'coins and buckets counted', sub: 'a real till holds thousands',
      },
      {
        icon: (g, x, y, t) => {
          g.beginPath();
          g.arc(x - 7 + Math.sin(t) * 2, y - 3, 6, 0, Math.PI * 2);
          g.fillStyle = c.broth;
          g.fill();
          g.beginPath();
          g.arc(x + 7 - Math.sin(t) * 2, y + 4, 5, 0, Math.PI * 2);
          g.fillStyle = c.s1;
          g.fill();
        },
        text: 'the steps float and bump', sub: 'the row is only a way to read them',
      },
    ];
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    this._log = [];
    this._verdictAge = -1;
    this._won = false;
    this._supply = stage === S_HUNDRED ? 'hundred' : 'one';
    if (stage === S_EMPTY) this._empty = true;
    this._load(stage);
    if (stage === S_EARN || stage === S_HUNDRED) this._pipe.go();
    this.requestUiUpdate?.();
  }

  /** Build the pipeline this beat wants. Beats two and three play on their own. */
  _load(stage) {
    if (stage === S_EARN) {
      // The window starts at step five, but the card is titled "one glucose in",
      // so the two coins the first steps spent stay on the record: the money is
      // not spent twice, and the till opens that much lighter.
      const spent = this._empty ? 0 : SPEND;
      this._pipe.reset({
        supply: 1, from: 5, state: { split: true, tags: 1 },
        till: this._tillValue() - spent, spent,
      });
    } else if (this._supply === 'hundred') {
      this._pipe.reset({ supply: 100, till: this._empty ? 0 : undefined });
    } else {
      this._pipe.reset({
        supply: 1,
        holdAt: stage === S_ONE ? HOLD_AT : [],
        till: this._tillValue(),
      });
    }
  }

  _tillValue() { return this._empty ? 0 : TILL_REST; }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'go') return this._pipe.phase !== 'held';
    if (id === 'supply') return this.stage !== S_ONE && this.stage !== S_HUNDRED;
    // The hundred run opens its till at 260, which this two-state dial cannot
    // name, so it is scoped away there - the header chip reads the real start.
    if (id === 'till') return this.stage === S_HUNDRED;
    if (id === 'run') return this.stage === S_EARN;
    return false;
  }
  isControlDisabled(id) {
    if (id === 'go') return false;                 // only on screen while a step is held
    return this._pipe.busy || this._pipe.phase === 'held';
  }
  getControlValue(id) {
    if (id === 'supply') return this._supply;
    if (id === 'till') return this._empty ? 'empty' : 'full';
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'go') {
      this._pipe.resume();
    } else if (id === 'run') {
      this._load(this.stage);
      this._pipe.go();
    } else if (id === 'supply') {
      this._supply = value;
      this._load(this.stage);
    } else if (id === 'till') {
      this._empty = value === 'empty';
      this._load(this.stage);
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: the track itself takes the glucose --------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this.stage === S_EARN) return;
    if (p.x < ROOM.x || p.x > ROOM.x + ROOM.w || p.y < ROOM.y || p.y > ROOM.y + ROOM.h) return;
    if (this._pipe.phase === 'held') this._pipe.resume();
    else { this._load(this.stage); this._pipe.go(); }
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    if (this._verdictAge >= 0) this._verdictAge += d;
    const was = this._pipe.phase;
    this._pipe.step(d);
    const now = this._pipe.phase;
    if (now === 'held' && was !== 'held') this.requestUiUpdate?.();
    if (now !== was && (now === 'done' || now === 'stall' || now === 'jam')) this._land(now);
  }

  _land(phase) {
    const k = this._pipe;
    this._verdictAge = 0;
    if (phase === 'stall') this._log.unshift('till empty: nothing out');
    else if (k.supply > 1) this._log.unshift(`hundred: +${k.net} coins`);
    else this._log.unshift(`one glucose: +${k.net} coins`);
    this._log.length = Math.min(3, this._log.length);
    if (phase === 'done' && k.net > 0 && !this._won) {
      this._won = true;
      this.celebrate(RECORD.x + RECORD.w / 2, RECORD.y + 60, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._pipe.busy; }

  // -- Draw -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawRoom(ctx, c, ROOM, { t });
    pill(ctx, c, 'cytosol: the open water', ROOM.x + 18, 78, { bg: c.s1, size: 14, align: 'left' });
    const k = this._pipe;
    this._stepChip(ctx, c, t);
    drawTrack(ctx, c, { states: wheelStates(k), spin: wheelSpin(k, t) });
    if (k.supply > 1) this._stream(ctx, c, k, t);
    else this._hero(ctx, c, k, t);
    this._flights(ctx, c, k);
    if (this.stage === S_LENS) return;
    drawShelf(ctx, c, 12, 668, 308);
    this._top(ctx, c);
    drawTill(ctx, c, TILL, { count: k.till, shown: k.shown.till, t: k.t, spendAt: k.at.spend1 });
    drawRack(ctx, c, RACK, {
      empty: k.empty, full: k.full, shown: k.shown.full, t: k.t, fillAt: k.at.fill,
    });
    drawRecord(ctx, c, RECORD, { shown: k.shown, title: k.supply > 1 ? 'a hundred in' : 'one glucose in' });
    this._logChips(ctx, c);
    this._stateChip(ctx, c, t);
  }

  _top(ctx, c) {
    const many = this._pipe.supply > 1;
    pill(ctx, c, many ? 'in: a hundred glucoses' : 'in: one glucose', 18, 28,
      { bg: c.s5, size: 15, align: 'left' });
    // What the till opens with, not what it holds: the tray below is the live
    // count, and a second live number here would only disagree with it.
    pill(ctx, c, this._empty ? 'till starts: empty' : `till starts: ${this._pipe.startTill} coins`, 662, 28,
      { bg: this._empty ? c.bad : c.warning, size: 15, align: 'right' });
  }

  /** The one line that says where the watch is: which wheel, doing what. */
  _stepChip(ctx, c, t) {
    const k = this._pipe;
    if (k.supply > 1) {
      pill(ctx, c, `${k.shown.fed ?? 0} of 100 in`, 400, 78, { bg: c.accent, size: 15 });
      const w = 300 * Math.max(0, Math.min(1, (k.shown.fed ?? 0) / 100));
      rr(ctx, 190, 98, 300, 8, 4);
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
      ctx.fill();
      rr(ctx, 190, 98, Math.max(8, w), 8, 4);
      ctx.fillStyle = c.accent;
      ctx.fill();
      return;
    }
    const n = k.phase === 'held' ? Math.max(1, k.stepN - 1) : k.phase === 'idle' ? 1 : k.live;
    const stuck = k.phase === 'stall' || k.phase === 'jam';
    const say = k.phase === 'done' ? 'all ten steps done'
      : k.phase === 'held' ? `held at step ${n} \u00b7 ${STEPS[n - 1]}`
        : `step ${n} of 10 \u00b7 ${STEPS[n - 1]}`;
    const col = stuck ? c.bad : k.phase === 'held' ? c.warning : k.phase === 'done' ? c.good : c.accent;
    const beat = k.phase === 'run' ? 1 + 0.03 * Math.sin(t * 6) : 1;
    pill(ctx, c, say, 400, 78, { bg: col, size: 15, scale: beat });
  }

  /** The watched sugar: in the pocket of the wheel that is working. */
  _hero(ctx, c, k, t) {
    const n = k.phase === 'idle' ? 1 : k.phase === 'held' ? Math.max(1, k.stepN - 1) : k.live;
    const u = k.phase === 'run' ? k.u : 1;
    const x = wheelX(n - 1) + POCKET_D - (1 - u) * 34;
    const y = RAIL_Y;
    const pop = this._pops(k);
    if (k.mol.split) {
      drawPiece(ctx, c, x, y - 17, 12, { col: c.s1, tags: k.mol.tags, pop, up: k.mol.done });
      drawPiece(ctx, c, x, y + 17, 12, { col: c.s4, tags: k.mol.tags, pop, up: k.mol.done });
    } else {
      drawSugar(ctx, c, x, y, SUGAR_R, { tags: k.mol.tags ?? 0, pop });
    }
    if (k.mol.done && k.at.out != null && t - k.at.out < 0.9) {
      pill(ctx, c, 'pyruvate out', x, y - 64, { bg: c.s4, size: 14, ...(popScale(t - k.at.out) ?? {}) });
    }
    if (k.phase === 'stall' || k.phase === 'jam') {
      const short = k.phase === 'stall' ? 'no coin to spend' : 'no empty bucket';
      pill(ctx, c, short, 170, LANE_Y, { bg: c.bad, size: 14, ...(popScale(Math.max(0, this._verdictAge)) ?? {}) });
      leader(ctx, 170, LANE_Y - 14, x + 8, y - 24, c.bad, 0.8);
    }
    if (k.phase === 'held') {
      pill(ctx, c, 'waiting for you', x, LANE_Y, { bg: c.warning, size: 14 });
      leader(ctx, x, LANE_Y - 14, x, y + 26, c.warning, 0.7);
    }
    k.waiting.forEach((q, i) => {
      drawPiece(ctx, c, x - 44 - i * 24, LANE_Y, 11, {
        col: i % 2 ? c.s4 : c.s1, tags: 1, pop: [tagK(t, q.at, 0.3), 1],
      });
    });
  }

  /** How far each tag has popped in, from the event clocks. */
  _pops(k) {
    if (k.mol.split) return [1, tagK(k.t, k.at.fill)];
    return [tagK(k.t, k.at.spend0), tagK(k.t, k.at.spend1)];
  }

  /** A hundred glucoses streaming down the rail. */
  _stream(ctx, c, k, t) {
    for (let i = 0; i < 10; i++) {
      const u = ((t * 1.15 + i / 10) % 1) * 9;
      const x = wheelX(Math.min(9, Math.floor(u))) + POCKET_D;
      const wob = 0.5 + 0.5 * Math.sin(t * 3 + i);
      if (u < 4) {
        drawSugar(ctx, c, x, RAIL_Y, 11, { tags: u > 3 ? 2 : u > 1 ? 1 : 0, pop: [1, 1] });
      } else {
        drawPiece(ctx, c, x, RAIL_Y - 12 - wob * 2, 10, { col: c.s1, tags: u > 7 ? 1 : 2, pop: [1, 1] });
        drawPiece(ctx, c, x, RAIL_Y + 12 + wob * 2, 10, { col: c.s4, tags: u > 7 ? 1 : 2, pop: [1, 1] });
      }
    }
  }

  /** Coins and buckets on their way between the till, the rack and the wheel. */
  _flights(ctx, c, k) {
    const kx = wheelX(k.live - 1) + POCKET_D;
    const ky = RAIL_Y;
    for (const at of [k.at.spend0, k.at.spend1]) {
      const u = flightU(k.t, at);
      if (u >= 0 && u < 1) {
        drawFlight(ctx, (x, y) => drawCoin(ctx, c, x, y, 8, true), TILL_IN.x, TILL_IN.y, kx, ky, u);
      }
    }
    const fill = flightU(k.t, k.at.fill);
    if (fill >= 0 && fill < 1) {
      drawFlight(ctx, (x, y) => drawBucket(ctx, c, x, y, 16, false), RACK_IN.x, RACK_IN.y, kx, ky, fill);
    }
    for (const at of [k.at.earn1, k.at.earn2]) {
      const u = flightU(k.t, at);
      if (u >= 0 && u < 1) {
        for (let i = 0; i < 2; i++) {
          const off = (i - 0.5) * 16;
          drawFlight(ctx, (x, y) => drawCoin(ctx, c, x, y, 8, false),
            kx - 22 + off, ky + 26, TILL_IN.x + 40 + off, TILL_IN.y, u);
        }
      }
    }
  }

  _logChips(ctx, c) {
    let x = 18;
    for (const line of this._log) {
      const w = pill(ctx, c, line, x, LOG_Y, { bg: c.labelMuted, size: 14, align: 'left' }).w;
      if (x + w > 400) break;
      x += w + 8;
    }
  }

  _stateChip(ctx, c, t) {
    const k = this._pipe;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (k.busy) { pill(ctx, c, 'running', LOG_X, STATE_Y, { bg: c.accent, size: 15 }); return; }
    if (k.phase === 'held') {
      pill(ctx, c, 'keep going', LOG_X, STATE_Y, { bg: c.accent, size: 15, scale: pulse });
      pill(ctx, c, 'tap the track', 18, STATE_Y, { bg: c.labelMuted, size: 14, align: 'left' });
      return;
    }
    if (k.phase === 'done') {
      const q = this._verdictAge >= 0 ? popScale(this._verdictAge) : null;
      pill(ctx, c, k.supply > 1 ? 'a hundred through' : k.mol.done ? 'pyruvate out' : 'steps done', LOG_X, STATE_Y,
        { bg: k.net > 0 ? c.good : c.labelMuted, size: 15, ...(q ?? {}) });
      return;
    }
    if (k.phase === 'stall') {
      const q = this._verdictAge >= 0 ? popScale(this._verdictAge) : null;
      pill(ctx, c, 'it stops here', LOG_X, STATE_Y, { bg: c.bad, size: 15, ...(q ?? {}) });
      pill(ctx, c, 'stopped at step 1', 18, STATE_Y, { bg: c.labelMuted, size: 14, align: 'left' });
      return;
    }
    if (k.phase === 'jam') {
      pill(ctx, c, k.why, LOG_X, STATE_Y, { bg: c.bad, size: 15 });
      return;
    }
    const say = this.stage === S_EMPTY ? 'run it: till empty'
      : this.stage === S_HUNDRED ? 'run a hundred' : 'feed a glucose';
    pill(ctx, c, say, LOG_X, STATE_Y, { bg: c.accent, size: 15, scale: pulse });
    pill(ctx, c, 'tap the track', 18, STATE_Y, { bg: c.labelMuted, size: 14, align: 'left' });
  }
}
