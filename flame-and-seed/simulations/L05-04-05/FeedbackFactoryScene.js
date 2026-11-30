/**
 * FeedbackFactoryScene - blk-l05-04-05-s02 (observe). Ajji's five enzymes in a
 * row: run the factory, watch the product pile up or run short, then switch the
 * product's own brake on and tune how hard it leans.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens card - five enzymes in a row; the first has a second pocket; the
 *                 product is a ball; the rates are scaled.
 *   1 Off, low  - feedback off, the cell needs only a little: the crate fills
 *                 and the coins pile up.
 *   2 Off, big  - the need jumps above anything the open factory can make, so
 *                 the pile drains and the cell runs short.
 *   3 On        - the product docks in enzyme 1's notch, the fold bends, the
 *                 active site squeezes, and the line eases off.
 *   4 Tune      - a varying need and a strength dial: find the lean that holds
 *                 the level for the fewest coins.
 *
 * Canvas: balls crossing the bench, a bending fold, a crate filling and emptying
 * are all continuous motion; labels are chips and readings only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, darken, drawClockIcon } from '../shared/StoryKit.js';
import { Factory, CELL, LINE, ex, NEED_LABEL, NEED_SHORT, drawPanel, drawMark, drawEnzyme, ball, drawCoin } from './FeedbackKit.js';

const S_LENS = 0, S_OFF_LOW = 1, S_OFF_BIG = 2, S_ON = 3, S_TUNE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_OFF_LOW, dwellMs: null }],
  [{ idx: S_OFF_BIG, dwellMs: null }],
  [{ idx: S_ON, dwellMs: null }],
  [{ idx: S_TUNE, dwellMs: null }],
];

const COINS = { x: 16, y: LINE.cardsY, w: 168, h: LINE.cardH };
const LOG = { x: 196, y: LINE.cardsY, w: 300, h: LINE.cardH };
const MAXLOG = 4;
const HINT = ['run the factory', 'run it, and watch', 'watch enzyme 1', 'tune it, then run'];

export class FeedbackFactoryScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Five enzymes in a row on a bench, the first with a second pocket, and a wooden crate of gold balls for the ' +
    'product. With the feedback off and a small need the crate fills and the coins pile up. Raise the need above ' +
    'what the open factory can make and the cell runs short. Switch the feedback on and the product balls dock in ' +
    'the notch on the far side of enzyme 1, the fold bends, the active site squeezes shut and the line eases off. ' +
    'Then tune the strength: too weak and the product piles up, too strong and the level flickers to nothing, and ' +
    'in between the level holds through a varying need for the fewest coins.';

  static CONTROLS = [
    { type: 'select', id: 'need', label: 'The cell needs:', options: [
      { value: 'low', label: 'a little' },
      { value: 'high', label: 'a lot' },
      { value: 'vary', label: 'it varies' },
    ] },
    { type: 'button', id: 'off', label: 'Feedback: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Feedback: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'slider', id: 'strength', label: 'How hard the brake leans:', min: 0.1, max: 1, step: 0.05, value: 0.3 },
    { type: 'button', id: 'run', label: 'Run the factory' },
  ];

  constructor(container, config) {
    super(container, config);
    this._f = new Factory();
    this._log = [];
    this._verdict = null;
    this._shown = { level: 0, coins: 0, clock: 0, beads: 0, built: 0, t: -1 };
    this._popAge = -1;
    this._won = false;
  }

  lensRows(c) {
    const small = (fn) => (g, x, y) => {
      g.save(); g.translate(x, y); g.scale(0.32, 0.32); g.translate(-x, -y);
      fn(g, x, y); g.restore();
    };
    return [
      { icon: small((g, x, y) => drawEnzyme(g, c, x, y, 30, { col: c.s5, ph: 1 })),
        text: 'five enzymes in a row', sub: 'one pocket each' },
      { icon: small((g, x, y) => drawEnzyme(g, c, x, y, 30, { col: c.s5, ph: 1, fill: 1, bend: 0.9 })),
        text: 'enzyme 1 has a notch', sub: 'far side of its pocket' },
      { icon: (g, x, y) => ball(g, x, y, 13, c.warning),
        text: 'the product is a ball' },
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: 'all rates are scaled', sub: 'the notch fills a beat late' },
    ];
  }

  enter(stage) {
    this.mode = stage >= S_ON ? 'on' : 'off';
    this._f.feedback = stage >= S_ON;
    // straight assignment, not through onControlChange: the need control is hidden
    // on the first two beats, so _guard() would drop the call, and the player does
    // not re-read a select's getControlValue() on a beat change anyway. The stale
    // select is an engine defect; getControlValue('need') below is correct.
    this._f.need = stage >= S_ON ? 'vary' : stage === S_OFF_BIG ? 'high' : 'low';
    // the cell's store carries over, so the pile beat 1 built is the reserve
    // beat 2 has to live off
    this._f.fresh(stage === S_OFF_BIG ? this._f.store : null);
    this._log = [];
    this._verdict = null;
    this._shown = { level: 0, coins: 0, clock: 0, beads: 0, built: 0, t: -1 };
    this._popAge = -1;
  }

  isControlHidden(id) {
    const s = this.stage;
    if (s === S_LENS) return true;
    if (id === 'run') return false;
    if (id === 'need') return s < S_OFF_BIG;
    if (id === 'off' || id === 'on') return s < S_ON;
    if (id === 'strength') return s < S_TUNE;
    return false;
  }

  isControlDisabled() { return this._f.running; }

  getControlValue(id) {
    if (id === 'need') return this._f.need;
    if (id === 'strength') return this._f.strength;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'need' && NEED_LABEL[value]) { this._f.need = value; this._reset(); }
    else if (id === 'off' || id === 'on') { this.mode = id; this._f.feedback = id === 'on'; this._reset(); }
    else if (id === 'strength') { this._f.strength = value; this._reset(); }
    else if (id === 'run') this._f.run();
    this.requestUiUpdate?.();
  }

  _reset() {
    this._f.fresh();
    this._verdict = null;
    this._shown = { level: 0, coins: 0, clock: 0, beads: 0, built: 0, t: -1 };
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._f.running) return;
    const cr = LINE.crate;
    if (p.x > cr.x - 10 && p.x < cr.x + cr.w + 10 && p.y > cr.y - 10 && p.y < cr.y + cr.h + 20) {
      this._f.run();
      return;
    }
    if (this.stage >= S_ON && Math.hypot(p.x - ex(0), p.y - LINE.y) < LINE.r + 14) {
      this.mode = this._f.feedback ? 'off' : 'on';
      this._f.feedback = !this._f.feedback;
      this._reset();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this.stage === S_LENS) return;
    if (this._f.step(d) === 'end') this._onRunEnd();
    // hold the shown numbers: a readout that redraws every frame is unreadable,
    // and reads to the checks as a different label in the same place
    if (this._shown.t < 0 || this.clock - this._shown.t > 0.35) {
      this._shown.t = this.clock;
      this._shown.level = this._f.balls();
      this._shown.coins = this._f.coins;
      this._shown.clock = this._f.running ? this._f.t : CELL.RUN_S;
      this._shown.beads = this._f.beads();
      this._shown.built = Math.round(this._f.used / CELL.BALL);
    }
    if (this._popAge >= 0) this._popAge += d;
  }

  _onRunEnd() {
    const v = this._f.verdict();
    this._verdict = v;
    this._popAge = 0;
    this._log.unshift({
      coins: this._f.coins,
      need: NEED_SHORT[this._f.need],
      fb: this._f.feedback ? 'on' : 'off',
      ok: v.kind === 'held',
    });
    if (this._log.length > MAXLOG) this._log.length = MAXLOG;
    if (v.kind === 'held' && !this._won) {
      this._won = true;
      this.celebrate(LINE.crate.x + LINE.crate.w / 2, LINE.crate.y + 30, 30);
    }
  }

  busy() { return this._f.moving(); }

  draw(ctx, c, t) {
    const f = this._f, st = this.stage;
    f.draw(ctx, c, t);
    if (st === S_LENS) return;

    // top band: how the factory is set, and the clock
    pill(ctx, c, f.feedback ? 'feedback: on' : 'feedback: off', 16, 33,
      { bg: f.feedback ? c.good : c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, `the cell needs ${NEED_LABEL[f.need]}`, 214, 33, { bg: c.s3, size: 15, align: 'left' });
    pill(ctx, c, f.running ? `running ${this._shown.clock.toFixed(0)} s` : 'idle', 664, 33,
      { bg: f.running ? c.warning : c.labelMuted, size: 14, align: 'right' });
    // second band: the notch, the lean, and what the crate is holding
    pill(ctx, c, f.bend > 0.05 ? 'notch: product in' : 'notch: empty', 132, 68,
      { bg: f.bend > 0.05 ? c.warning : c.labelMuted, size: 14 });
    if (st >= S_TUNE) {
      const lean = f.strength <= 0.35 ? 'leans light' : f.strength <= 0.65 ? 'leans middle' : 'leans hard';
      pill(ctx, c, lean, 316, 68, { bg: c.labelMuted, size: 14 });
    }
    const cx0 = LINE.crate.x + LINE.crate.w / 2;
    pill(ctx, c, `product: ${this._shown.level} balls`, cx0, 68,
      { bg: this._shown.level === 0 ? c.bad : c.warning, size: 15 });
    const lv = this._shown.level;
    // The crate is a different quantity from the waste the verdict line prints:
    // `over` is what will not fit in the crate, `waste` is every ball made and
    // never used. Two read-outs both saying "N too many" gave one pile-up two
    // answers, so the crate says only that it is full and the verdict line
    // carries the count.
    const over = Math.max(0, lv - CELL.CAP);
    const word = over > 0 ? 'the crate is full'
      : lv > CELL.ZONE[1] ? 'level: high'
        : lv >= CELL.ZONE[0] ? 'level: steady' : lv === 0 ? 'level: empty' : 'level: low';
    pill(ctx, c, word, cx0, 120,
      { bg: over > 0 || lv > CELL.ZONE[1] ? c.warning : lv >= CELL.ZONE[0] ? c.good : c.bad, size: 14 });
    pill(ctx, c, `the cell built ${this._shown.built}`, 596, 404,
      { bg: darken(c.s3, 0.2), size: 14 });

    // the coins spent
    drawPanel(ctx, c, COINS.x, COINS.y, COINS.w, COINS.h, 'coins spent');
    const pop = this._popAge >= 0 && this._popAge < 0.4 ? 1 + 0.18 * (1 - this._popAge / 0.4) : 1;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, Math.round(36 * pop), true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this._shown.coins), COINS.x + 14, COINS.y + 58);
    for (let i = 0; i < Math.min(7, Math.ceil(this._shown.coins / 6)); i++) {
      drawCoin(ctx, c, COINS.x + 26 + i * 21, COINS.y + 98, 10, i * 6 >= this._shown.coins);
    }
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText('one coin a ball', COINS.x + 14, COINS.y + 126);

    // the run log
    drawPanel(ctx, c, LOG.x, LOG.y, LOG.w, LOG.h, 'your runs');
    this._log.forEach((r, i) => {
      const y = LOG.y + 46 + i * 26;
      const bg = r.ok ? c.good : r.need === 'lot' ? c.warning : c.bad;
      pill(ctx, c, `${r.coins} coins  ${r.need}  ${r.fb}`, LOG.x + 14, y, { bg, size: 14, align: 'left' });
      drawMark(ctx, c, LOG.x + LOG.w - 24, y, 9, r.ok);
    });
    if (!this._log.length) {
      pill(ctx, c, 'no runs yet', LOG.x + LOG.w / 2, LOG.y + 74, { bg: c.labelMuted, size: 14 });
    }

    // the one line that says how the last run went
    if (this._verdict) {
      const v = this._verdict;
      const b = (u) => Math.round(u / CELL.BALL);
      const text = v.kind === 'short' ? `ran short ${v.starved.toFixed(1)} s`
        : v.kind === 'waste' ? `waste: ${v.waste} too many`
          : v.kind === 'low' ? `level too low: ${Math.max(1, b(v.lo))}`
            : `held ${b(v.lo)} to ${b(v.hi)} balls`;
      const bg = v.kind === 'held' ? c.good : v.kind === 'waste' ? c.warning : c.bad;
      const q = popAt(this._popAge, 0);
      if (q) pill(ctx, c, text, 340, 500, { bg, size: 15, ...q });
    } else if (!f.running) {
      const q = popAt(this.age, 0.4);
      const o = q ?? { scale: 1 + 0.05 * Math.sin(t * 5), alpha: 0.95 };
      pill(ctx, c, HINT[st - 1] ?? HINT[3], 340, 500, { bg: c.accent, size: 15, ...o });
    }
  }
}
