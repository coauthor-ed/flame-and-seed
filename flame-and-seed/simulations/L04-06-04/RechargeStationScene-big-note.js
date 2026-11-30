/**
 * RechargeStationScene (preset: big-note) - blk-l04-06-04-s02 (observe) and
 * blk-l04-06-04-s03 (what-if). The corner-shop till of L04-06-03, asked to pay
 * the same stream of tiny jobs in the wrong currency. The jobs get done either
 * way; what changes is how much of the money never reaches them, and what that
 * does to the temperature of the shop.
 *
 * Beats (the two slides split differently, so BEAT_MAPS keys on the count):
 *   s02, four beats:
 *     0 Lens card - one burn of glucose is ninety coins' worth, of which about
 *                   thirty come back to the seed as coins; heat is drawn as a
 *                   thermometer on the wall, which no real seed has; a minute
 *                   of the shop plays in 10 s.
 *     1 Coins     - the shop pays every job with one ATP coin and runs a minute
 *                   on its own. The card on the counter fills: 30 paid, 10
 *                   wasted, 25 C. The thermometer does not move.
 *     2 Notes     - the same jobs, paid with a whole glucose note each: 2.7k
 *                   paid, 2.67k wasted, 60 C, and the seed cooking on the counter.
 *     3 Watch     - both cards side by side, the thermometer at the top, and
 *                   the learner free to re-run either currency at another rate.
 *   s03, three STEP beats:
 *     4 setup - Kabir at the counter, the shop cool, the predict question, and
 *               every control hidden, so the guess is committed before the dial.
 *     5 run   - the currency dial. Pay in notes and the shop cooks itself; pay
 *               in coins and it stays cool. The jobs get done either way.
 *     6 nails - the result held, three takeaway chips, the dial still live.
 *
 * Canvas: coins flying out of the till, job tags marching, heat going up and a
 * thermometer climbing - all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  LAY, KABIR, RUN_S, RATES, TICKET, NOTE_COINS, NOTE_WASTE, ATP_WASTE, JOB, K_PER_UNIT,
  START_C, DENAT_C, rateById, tempCol, tempText, unitText, tubeY, seedMood,
  Shop, drawShopBack, drawTill, tillMouth, drawJobTag, drawPuff, drawShopSeed,
  drawWallThermo, drawBarRow, drawRunCard, drawPanel, drawNote, drawCoin,
  pill, popAt, leader, font, mix, rr, DEG, MIDDOT,
} from './RechargeKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_LENS = 0, S_COINS = 1, S_NOTES = 2, S_WATCH = 3;
const W_SETUP = 4, W_RUN = 5, W_NAILS = 6;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_COINS, dwellMs: null }],
  [{ idx: S_NOTES, dwellMs: null }],
  [{ idx: S_WATCH, dwellMs: null }],
];
const WHATIF_MAP = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

const NAILS = ['a coin fits its job', 'small change', 'spend a little at a time'];
const SHOW_IN = 0.9;              // seconds between refreshes of a live reading
const TAG_N = 4;                  // job tags waiting on the lane
const FLIGHT_S = 0.45;            // a coin's time in the air
const PUFF_S = 0.9;               // one puff of heat's whole life
const POP_S = 0.5;                // a finished job tag's life

export class RechargeStationSceneBigNote extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy() - only a run moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 4: BEAT_STEP_MAP, 3: WHATIF_MAP };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A corner shop pays a stream of tiny jobs from its till. Pay every job with one ATP coin and a minute of ' +
    'work costs 30 coins, wastes 10 of them to heat, and leaves the shop at 25 degrees. Pay the same jobs with ' +
    'a whole glucose note each, a note being worth ninety coins, and the same minute costs 2,700 coins, wastes ' +
    '2,670 of them, and the thermometer reaches 60 degrees, where the seed on the counter denatures. The jobs ' +
    'get done either way: a coin has to be about the size of the job it pays for.';

  static CONTROLS = [
    { type: 'button', id: 'coins', label: 'ATP coins', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'notes', label: 'glucose notes', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'rate', label: 'Job rate:', options: RATES.map((r) => ({ value: r.id, label: r.label })) },
    { type: 'button', id: 'run', label: 'Run the shop' },
  ];

  constructor(container, config) {
    super(container, config);
    this._shop = new Shop('coins', 'normal');
    this._rate = 'normal';
    this._cards = { coins: null, notes: null };
    this._tags = [];
    this._pops = [];
    this._flights = [];
    this._puffs = [];
    this._read = this._blank();
    this._showIn = 0;
    this._cookedAge = -1;
    this._coolAge = -1;
    this._warmAge = -1;
    this._dialled = false;
  }

  _blank() {
    return { work: 0, waste: 0, jobs: 0, temp: START_C, pct: 0, running: false };
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.save();
          g.translate(x, y);
          g.scale(0.19, 0.19);
          drawNote(g, c, 0, 0, 1, { face: false });
          g.restore();
        },
        text: `one burn of glucose: ${NOTE_COINS} coins`, sub: 'the note the till is handed',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 5, y - 16, 10, 24, 5);
          g.fillStyle = mix(c.bgSurface, c.label, 0.22);
          g.fill();
          g.beginPath();
          g.arc(x, y + 12, 7, 0, Math.PI * 2);
          g.fillStyle = c.flame;
          g.fill();
        },
        text: 'a thermometer on the wall', sub: 'no real seed carries one',
      },
      {
        icon: (g, x, y, t) => {
          g.beginPath();
          g.arc(x, y, 14, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
          g.strokeStyle = c.bgDeep;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(t * 6) * 9, y + Math.sin(t * 6) * 9);
          g.stroke();
        },
        text: `a minute of the shop in ${RUN_S} s`,
      },
    ];
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._flights = [];
    this._puffs = [];
    this._pops = [];
    this._dialled = false;
    this._showIn = 0;
    if (stage === S_LENS || stage === W_SETUP) {
      this._cookedAge = -1;
      this._coolAge = -1;
      this._warmAge = -1;
      this._cards = { coins: null, notes: null };
      this._shop.reset('coins', this._rate);
      this._read = this._blank();
      this._fillLane();
      this.requestUiUpdate?.();
      return;
    }
    if (stage === S_WATCH || stage === W_NAILS) {
      // Both cards have to be on the counter by this beat - the point of it is
      // the two readings side by side - so a beat mounted straight here plays out
      // the run it is missing rather than showing a blank card. The notes run is
      // the one this beat is about, so it is the one standing on the till.
      this._settle();
      this._cardFor('coins');
      this._cardFor('notes');
      this._shop.reset('notes', this._rate);
      this._read = this._shown();
      this._parkTill();
      this._fillLane();
      this.requestUiUpdate?.();
      return;
    }
    if (stage === S_COINS) { this._rate = 'normal'; this._cards.coins = null; this._begin('coins'); return; }
    if (stage === S_NOTES) {
      this._rate = 'normal';
      this._settle();                    // the coins minute, whatever is left of it
      this._cardFor('coins');            // ...and the same minute if there was none
      this._cards.notes = null;
      this._begin('notes');
      return;
    }
    if (stage === W_RUN) { this._settle(); this._begin(this._shop.done ? this._shop.currency : 'notes'); }
  }

  /**
   * The finished minute for one currency, running it to the end off screen if
   * the learner never watched it play. Every beat must be right the first time
   * it is seen, and a card showing a run that did not happen would be the one
   * thing on the counter that is not true.
   */
  _cardFor(currency) {
    if (this._cards[currency]) return this._cards[currency];
    // a scratch shop, so the run on the counter is never disturbed by filling in
    // a card the learner has not reached yet
    const scratch = new Shop(currency, this._rate);
    scratch.begin(currency, this._rate).settle();
    this._cards[currency] = scratch.record();
    return this._cards[currency];
  }

  /** The till's counter animation belongs to the run that was playing; at rest
   *  the wheel and the flap are still, whichever beat the learner arrived on. */
  _parkTill() {
    this._shop.spin = 0;
    this._shop.open = 0;
  }

  /** The readings to show when nothing is running: the last run of this currency. */
  _shown() {
    const card = this._cards[this._shop.currency];
    return card ? { ...card, running: false } : this._blank();
  }

  /** Finish and record a run that is still playing, so a beat never needs a
   *  run it did not get to watch. */
  _settle() {
    if (!this._shop.begun) return;              // no run was ever opened here
    if (this._shop.done) { if (!this._cards[this._shop.currency]) this._closeRun(); return; }
    this._shop.settle();
    this._closeRun();
  }

  /** Open a fresh minute of shop in the chosen currency. */
  _begin(currency) {
    this._shop.begin(currency, this._rate);
    this._cookedAge = -1;                 // the last run's verdict does not carry over
    this._coolAge = -1;
    this._warmAge = -1;
    this._cards[currency] = null;
    this._flights = [];
    this._puffs = [];
    this._pops = [];
    this._read = { ...this._blank(), running: true };
    this._showIn = 0;
    this._fillLane();
    this.requestUiUpdate?.();
  }

  /** Four fresh job tags on the lane, evenly spaced from the till end. */
  _fillLane() {
    this._tags = [];
    for (let i = 0; i < TAG_N; i++) {
      const x = LAY.lane.x0 + i * LAY.lane.gap;
      this._tags.push({ x, tx: x, y: LAY.lane.y, kind: (this._kind + i) % 3, tick: 0 });
    }
  }

  /**
   * The three job tags rotate as they are paid for. The rotation belongs to the
   * run, not to the scene, so it is read off the till rather than kept as a
   * counter that a run started on an earlier beat would have advanced.
   */
  get _kind() { return this._shop.jobs % 3; }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS || this.stage === W_SETUP) return true;
    if (this.stage === S_COINS || this.stage === S_NOTES) return id === 'run';
    return false;
  }

  isControlDisabled(id) { return id === 'run' && this._shop.running; }

  getControlValue(id) { return id === 'rate' ? this._rate : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'coins' || id === 'notes') {
      this._dialled = true;
      this._begin(id);
    } else if (id === 'rate') {
      this._rate = value;
      // a new rate makes both cards stale: the two sides must be the same rate
      this._cards = { coins: null, notes: null };
      this._begin(this._shop.currency);
    } else if (id === 'run') {
      this._dialled = true;
      this._begin(this._shop.currency);
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    const n = this._shop.step(d);
    for (let i = 0; i < n; i++) this._payOne();
    if (n > 0) {
      this._showIn -= d;
      if (this._showIn <= 0) {
        this._showIn = SHOW_IN;
        this._read = {
          work: this._shop.work, waste: this._shop.waste, jobs: this._shop.jobs,
          temp: this._shop.temp, pct: Math.round(this._shop.frac * 100), running: true,
        };
      }
    }
    if (this._shop.done) this._closeRun();

    for (const tag of this._tags) {
      tag.x += (tag.tx - tag.x) * Math.min(1, d * 7);
      if (tag.tick > 0) tag.tick = Math.max(0, tag.tick - d * 2.4);
    }
    for (const f of this._flights) f.age += d;
    for (const f of this._flights) {
      if (f.age >= FLIGHT_S) this._puffBurst(f.tx, f.ty, f.heat);
    }
    this._flights = this._flights.filter((f) => f.age < FLIGHT_S);
    for (const p of this._puffs) p.age += d;
    this._puffs = this._puffs.filter((p) => p.age < PUFF_S);
    for (const p of this._pops) p.age += d;
    this._pops = this._pops.filter((p) => p.age < POP_S);
    if (this._cookedAge >= 0 && this._cookedAge < 8) this._cookedAge += d;
    if (this._coolAge >= 0 && this._coolAge < 8) this._coolAge += d;
    if (this._warmAge >= 0 && this._warmAge < 8) this._warmAge += d;
  }

  /** One job paid for: the front tag goes, a coin flies, the till cranks. */
  _payOne() {
    const front = this._tags.shift();
    const ticket = this._shop.ticket;
    const mouth = tillMouth();
    if (front) {
      this._pops.push({ x: front.x, y: front.y, kind: front.kind, age: 0 });
    }
    for (const tag of this._tags) tag.tx -= LAY.lane.gap;
    const x = LAY.lane.x1;
    this._tags.push({ x, tx: x, y: LAY.lane.y, kind: this._kind % 3, tick: 0 });
    this._flights.push({
      x: mouth.x, y: mouth.y,
      tx: front ? front.x : x, ty: front ? front.y : LAY.lane.y,
      age: 0, notes: ticket.paid > 1, heat: ticket.waste,
    });
  }

  _puffBurst(x, y, waste) {
    const n = waste > 3 ? 4 : 1;
    for (let i = 0; i < n; i++) {
      this._puffs.push({ x: x + (i - (n - 1) / 2) * 10, y, age: -i * 0.13, big: waste > 3 });
    }
  }

  _closeRun() {
    if (this._cards[this._shop.currency]) return;
    const rec = this._shop.record();
    this._cards[this._shop.currency] = rec;
    this._read = { ...rec, running: false };
    if (rec.hit) {
      if (this._cookedAge < 0) {
        this._cookedAge = 0;
        this.celebrate(LAY.tube.x, LAY.tube.y0 + 20, 30);
      }
    } else if (this._shop.currency === 'coins') {
      // "stays cool" is a claim about paying in coins, so only a coins run earns it
      if (this._coolAge < 0) this._coolAge = 0;
    } else if (this._warmAge < 0) {
      // a note run that stops short of denaturing is still mostly heat, and says so
      this._warmAge = 0;
    }
    this.requestUiUpdate?.();
  }

  busy() {
    if (this._shop.running || this._flights.length || this._puffs.length || this._pops.length) return true;
    return this._tags.some((tag) => Math.abs(tag.x - tag.tx) > 0.4);
  }

  // -- Drawing ------------------------------------------------------------------

  draw(ctx, c, t) {
    const whatIf = this.beatCount === 3;
    const shop = this._shop;
    const temp = this._read.running ? this._read.temp : shop.temp;
    const mood = seedMood(temp);
    const hot = temp >= DENAT_C;

    drawShopBack(ctx, c, t);
    if (whatIf) drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, hot ? 'oops' : 'think', t);
    drawShopSeed(ctx, c, LAY.seed.x, LAY.counterY, LAY.seed.s, t, {
      mood, bob: shop.running ? Math.abs(Math.sin(t * 6)) * 3 : 0,
    });
    drawTill(ctx, c, LAY.till.x, LAY.counterY, LAY.till.w, LAY.till.h, {
      currency: shop.currency, open: shop.open, spin: shop.spin,
    });

    for (const tag of this._tags) drawJobTag(ctx, c, tag.x, tag.y, tag.kind, { hot, spin: tag.tick });
    for (const p of this._pops) {
      drawJobTag(ctx, c, p.x, p.y, p.kind, { hot: false, spin: 1 - p.age / POP_S, shrink: 1 - p.age / POP_S });
    }
    for (const f of this._flights) {
      const u = Math.min(1, f.age / FLIGHT_S);
      const e = u * u * (3 - 2 * u);
      const fx = f.x + (f.tx - f.x) * e;
      const fy = f.y + (f.ty - f.y) * e - Math.sin(u * Math.PI) * 26;
      if (f.notes) drawNote(ctx, c, fx, fy, 0.2);
      else drawCoin(ctx, c, fx, fy, 10, false);
    }
    for (const p of this._puffs) {
      if (p.age < 0) continue;
      drawPuff(ctx, c, p.x, p.y, p.age / PUFF_S, p.big ? c.flame : c.warning);
    }

    this._readouts(ctx, c, temp);
    this._top(ctx, c, t, whatIf);
    if (this.stage === W_SETUP) {
      const p = popAt(this.age, 0.4);
      if (p) pill(ctx, c, 'predict: the jobs still get done?', 240, 226, { bg: c.warning, size: 15, ...p });
    }
    if (this.stage === S_WATCH) this._watchChips(ctx, c);
    if (this.stage === W_NAILS) this._nails(ctx, c);
  }

  /** The two cards on the counter, and the two instruments on the wall. */
  _readouts(ctx, c, temp) {
    const read = this._read;
    const paid = Math.max(read.work + read.waste, JOB);
    for (const id of ['coins', 'notes']) {
      const card = this._cards[id];
      drawRunCard(ctx, c, id === 'coins' ? LAY.cardCoins : LAY.cardNotes, {
        title: TICKET[id].label,
        done: !!card,
        paid: card ? card.paid : 0,
        waste: card ? card.waste : 0,
        jobs: card ? card.jobs : 0,
        temp: card ? card.temp : START_C,
      });
    }
    const s = LAY.split;
    drawPanel(ctx, c, s.x, s.y, s.w, s.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('in the last minute', s.x + 14, s.y + 18);
    drawBarRow(ctx, c, s.x + 14, s.y + 48, s.w - 28, 'to the job', paid > 0 ? read.work / paid : 0, c.good, unitText(read.work));
    drawBarRow(ctx, c, s.x + 14, s.y + 90, s.w - 28, 'wasted as heat', paid > 0 ? read.waste / paid : 0, c.bad, unitText(read.waste));

    const th = LAY.therm;
    drawPanel(ctx, c, th.x, th.y, th.w, th.h);
    drawWallThermo(ctx, c, temp);
    pill(ctx, c, 'shop temp', th.x + th.w - 14, th.y + 18, { bg: c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, tempText(temp), th.x + th.w - 94, th.y + 62, { bg: tempCol(c, temp), size: 18, display: true });
    if (temp >= DENAT_C) {
      pill(ctx, c, `denature at ${DENAT_C} ${DEG}C`, th.x + th.w - 94, th.y + 96, { bg: c.bad, size: 14 });
      leader(ctx, th.x + th.w - 186, th.y + 96, LAY.tube.x + 12, tubeY(DENAT_C) + 4, c.bad, 0.7);
    } else {
      pill(ctx, c, `starts at ${START_C}`, th.x + th.w - 94, th.y + 96, { bg: c.labelMuted, size: 14 });
    }
  }

  /** The strip along the top: the ask, the state of the run, or the finding. */
  _top(ctx, c, t) {
    if (this.stage === S_LENS) return;
    if (this.beatCount == null) return;              // the engine's very first frame
    const rate = rateById(this._rate).chip;
    if (this.stage !== W_NAILS) pill(ctx, c, rate, 16, 26, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, TICKET[this._shop.currency].label, 664, 26, { bg: c.labelMuted, size: 15, align: 'right' });
    const ask = this._ask(c, t);
    if (ask) {
      pill(ctx, c, ask.text, 340, 26, { bg: ask.bg, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this._shop.running) {
      pill(ctx, c, `minute: ${this._read.pct}%`, 340, 26, { bg: c.s2, size: 15 });
      return;
    }
    if (this._cookedAge >= 0) {
      const p = popAt(this._cookedAge, 0.1);
      pill(ctx, c, 'the shop cooks itself', 340, 26, { bg: c.bad, size: 15, ...(p || {}) });
      return;
    }
    if (this._coolAge >= 0) {
      const p = popAt(this._coolAge, 0.1);
      pill(ctx, c, 'the shop stays cool', 340, 26, { bg: c.good, size: 15, ...(p || {}) });
      return;
    }
    if (this._warmAge >= 0) {
      const p = popAt(this._warmAge, 0.1);
      pill(ctx, c, 'no denaturing, but 89 parts in 90 went to heat', 340, 26, {
        bg: c.warning, size: 14, ...(p || {}),
      });
    }
  }

  /** What this beat wants the learner to do, or null when the shop is running. */
  _ask(c, t) {
    const st = this.stage;
    if (this._shop.running) return null;
    if (st === S_COINS && this._cards.coins) return this._coolAge >= 0 ? null : { text: 'now pay in notes', bg: c.accent };
    if (st === S_NOTES && this._cards.notes) {
      return (this._cookedAge >= 0 || this._warmAge >= 0) ? null : { text: 'watch the thermometer', bg: c.accent };
    }
    if (st === S_WATCH) return { text: 'try another job rate', bg: c.accent };
    if (st === W_RUN && !this._dialled) return { text: 'turn the dial, then run', bg: c.accent };
    if (st === W_NAILS) return { text: 'turn the dial, then run', bg: c.accent };
    return null;
  }

  /** The last observe beat: what the two cards say against each other. */
  _watchChips(ctx, c) {
    const coins = this._cards.coins, notes = this._cards.notes;
    if (!coins || !notes) return;
    const p = popAt(this.age, 0.3);
    if (p) {
      pill(ctx, c, `notes ${unitText(notes.waste)} wasted ${MIDDOT} coins ${unitText(coins.waste)}`,
        340, 196, { bg: c.warning, size: 15, ...p });
    }
  }

  /**
   * The three takeaway chips on the bare wall under the shelf, chained by
   * measured width and wrapped before they reach the thermometer card.
   */
  _nails(ctx, c) {
    let px = 22, y = 202;
    for (let i = 0; i < NAILS.length; i++) {
      const q = popAt(this.age, 0.25 + i * 0.3);
      if (!q) continue;
      const box = pill(ctx, c, NAILS[i], px, y, { bg: c.good, size: 15, align: 'left', ...q });
      px += box.w + 8;
      if (px + box.w > 386) { px = 22; y += 34; }
    }
  }
}
