/**
 * FollowTheElectronsScene-no-carrier - blk-l05-06-02-s05 (what-if). Kabir's
 * cell with the carriers taken out. With no NAD+ in the cell the electrons have
 * nowhere to go, so the strip cannot happen and the carbon simply keeps them;
 * the sim then runs the alternative, where the carbon hands its pair straight to
 * oxygen, a drop of about seven coins in one go, and the one wheel there is
 * catches a single coin while the cell cooks.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the buckets are gone and the wheel is still; predict first.
 *   1 run   - the learner turns the dial. ON (no NAD+): the strip jams, then
 *             the one big drop, one wheel, six coins of heat, 66 degrees.
 *             OFF: the pair comes down in five small falls, three coins land,
 *             four go as heat spread thin, and the cell stays at 37. Every
 *             result is a reading, not a sentence.
 *   2 nails - one big fall against many small ones, and the dial stays live so
 *             the two worlds can be compared.
 *
 * Canvas: the pair arcing to the wheel, the wheel turning, the coins landing
 * and the heat rising are the whole point, so this is a drawn cell. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, alpha, mix, darken, W, drawShelf, rr } from '../shared/StoryKit.js';
import {
  G, L, drawRoom, drawCarbon, drawScore, drawBucket, drawHill, hillTrack,
  drawElectron, drawWheel, drawTemp, NoCarrier, TEMP, chipRow, hintPill, HILL_X,
} from './ElectronKit.js';
import { drawKabir } from '../shared/CastKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const DIAL = { x: 588, y: 112, r: 36 };
const WHEEL = { x: 492, y: 366, r: 34 };
const THERM = { x: 110, y: 380 };
const COINS = 7;                  // the slide's drop of about seven coins
const STAND = { x: 396, y: 132 };

export class FollowTheElectronsSceneNoCarrier extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A cell with the electron carriers taken out. With no NAD+ in the cell the electrons have nowhere to go: ' +
    'stripping cannot happen, the carbon keeps its electrons and the pipeline never starts. The alternative then ' +
    'runs, where the carbon hands its pair straight to oxygen: one fall of about seven coins, one wheel that ' +
    "catches a single coin, and the other six coins' worth of heat takes the cell from 37 to 66 degrees, which " +
    'cooks it. With carriers in the cell the same pair comes down in five small falls, the wheel turns five ' +
    'times, three coins land, the other four go as heat spread thin, and the cell stays at 37 degrees. A carrier ' +
    'is what turns one big fall into a series of small ones.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'No NAD+ in the cell: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'No NAD+ in the cell: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run it' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';                    // the host highlights the live dial button
    this._w = new NoCarrier();
    this._w.setWorld(true);              // ON = no NAD+ in the cell
    this._needle = 0;
    this._dialled = false;
    this._verdictAge = -1;
    this._seen = { off: false, on: false };
  }

  enter(stage) {
    this._needle = this.mode === 'on' ? 1 : 0;
    this._verdictAge = -1;
    this._dialled = stage !== S_SETUP;
    this._w.setWorld(this.mode === 'on');
    if (stage === S_RUN || stage === S_NAILS) this._w.jumpToSettled();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._w.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._w.setWorld(id === 'on');
      this._w.run();                     // turning the dial runs that world
      this._verdictAge = -1;
    } else if (id === 'run') {
      this._w.run();
      this._verdictAge = -1;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP || this._w.busy) return;
    if (Math.hypot(p.x - DIAL.x, p.y - DIAL.y) > DIAL.r + 20) return;
    const id = this.mode === 'on' ? 'off' : 'on';
    this.mode = id;
    this._dialled = true;
    this._w.setWorld(id === 'on');
    this._w.run();
    this._verdictAge = -1;
    this.requestUiUpdate?.();
  }

  busy() { return this._w.busy; }

  update(d) {
    const target = this.mode === 'on' ? 1 : 0;
    this._needle += (target - this._needle) * (1 - Math.exp(-d * 9));
    const ended = this._w.step(d);
    if (ended === 'cool' || ended === 'drop') { this._verdictAge = 0; this.requestUiUpdate?.(); }
    if (this._verdictAge >= 0 && this._verdictAge < 1.2) this._verdictAge += d;
    if (this._w.settled) this._seen[this.mode] = true;
    if (ended === 'drop' && this.mode === 'on') this.celebrate(WHEEL.x, WHEEL.y - 30, 20);
  }

  draw(ctx, c, t) {
    drawRoom(ctx, c, t);
    const w = this._w, st = this.stage;
    if (st === S_NAILS) { this._nails(ctx, c, t); return; }
    this._drawDial(ctx, c, t);
    drawHill(ctx, c, {
      t,
      big: !w.carriers && w.dropU > 0,
      nadhThing: false,
      skip: ['water'],
      stair: false,
      tag: false,
    });
    // -- the one carbon that would be stripped, on its own stand
    drawShelf(ctx, c, 22, 200, 160);
    pill(ctx, c, 'glucose', 56, 184, { bg: c.s2, size: 14 });
    drawCarbon(ctx, c, 110, 112, 26, t, { col: mix(c.waste, c.labelMuted, 0.25), mood: 'flat' });
    drawScore(ctx, c, 110, 46, 0, { bg: c.labelMuted });
    pill(ctx, c, 'C2', 160, 46, { bg: c.labelMuted, size: 14 });
    leader(ctx, 110, 64, 110, 84, alpha(c.accent, 0.75));
    // -- the carriers, or the stand they are not on
    if (w.carriers) {
      drawBucket(ctx, c, STAND.x, STAND.y, 0.95, t, { n: 2, label: false, charge: false, bob: true, mood: 'happy' });
      pill(ctx, c, 'the carriers are here', STAND.x, STAND.y + 56, { bg: c.s4, size: 15 });
    } else {
      drawBucket(ctx, c, STAND.x, STAND.y, 0.95, t, { n: 0, ghost: true, label: false, charge: false });
      pill(ctx, c, 'no carriers here', STAND.x, STAND.y + 56, { bg: c.bad, size: 15 });
    }
    // -- the one wheel on the fall, and the pair that reaches it
    drawWheel(ctx, c, WHEEL.x, WHEEL.y, WHEEL.r, w.spin, { coins: w.caught });
    this._drawDrop(ctx, c, t);
    // -- the cell's own heat, once the buckets are gone it matters
    if (st !== S_SETUP) {
      drawTemp(ctx, c, THERM.x, THERM.y, w.temp);
      pill(ctx, c, 'the cell', THERM.x, 452, { bg: c.labelMuted, size: 14 });
    }
    this._outcome(ctx, c, t);
  }

  /** The pair, and the seven coins: one big fall, or five small ones. */
  _drawDrop(ctx, c, t) {
    const w = this._w;
    if (w.carriers) {
      // with carriers the wheel simply turns, once per small fall
      for (let i = 0; i < w.caught; i++) {
        const a = w.spin - (i * Math.PI * 2) / 5;
        drawElectron(ctx, c, WHEEL.x + Math.cos(a) * 18, WHEEL.y + Math.sin(a) * 18, 5.5, t, { mark: false });
      }
      return;
    }
    // no carrier: the pair leaves the carbon in one arc, straight for the wheel
    const from = { x: HILL_X.carbon, y: hillTrack().y(HILL_X.carbon) - 14 };
    const u = Math.max(0, Math.min(1, w.dropU));
    for (let i = 0; i < 2; i++) {
      const e = u < 1 ? 0.5 - 0.5 * Math.cos(Math.PI * u) : 1;
      drawElectron(ctx, c, from.x + (WHEEL.x - 20 - from.x) * e + (i - 0.5) * 12,
        from.y + (WHEEL.y - 16 - from.y) * e - Math.sin(u * Math.PI) * 46, 7, t);
    }
    // the six that never land: heat, rising off the wheel
    const burnt = Math.round(w.wasted);
    for (let i = 0; i < burnt; i++) {
      const a = -Math.PI / 2 + (i / 6 - 0.5) * 2.1;
      const d = 18 + (i % 3) * 9;
      const rise = ((t * 0.7 + i * 0.13) % 1);
      ctx.save();
      ctx.globalAlpha = (1 - rise) * 0.9;
      ctx.beginPath();
      ctx.arc(WHEEL.x + Math.cos(a) * d, WHEEL.y - 24 + Math.sin(a) * d - rise * 44, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = c.flame;
      ctx.fill();
      ctx.restore();
    }
  }

  /** The reading row, and the one chip that names what the run did. */
  _outcome(ctx, c, t) {
    const w = this._w;
    if (this.stage !== S_SETUP) chipRow(ctx, c, 30, 212, [
      { text: this.mode === 'on' ? 'no NAD+ in the cell' : 'NAD+ in the cell', bg: this.mode === 'on' ? c.bad : c.good },
      { text: `coins caught: ${w.caught}`, bg: c.warning },
      { text: `heat: ${Math.round(w.wasted)} coins`, bg: w.wasted > 0.5 ? c.flame : c.labelMuted },
    ], { size: 14 });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'the buckets are gone', 430, 258, { bg: c.bad, size: 15, align: 'right' });
      hintPill(ctx, c, 'predict: a carbon stripped with nothing to take the pair?', W / 2, L.hintY, t);
      drawKabir(ctx, c, 236, 366, 0.66, 'proud', t);
      pill(ctx, c, 'Kabir takes the carriers away', 236, 388, { bg: c.s2, size: 15 });
      return;
    }
    if (w.busy && w.phase === 1) {
      const k = 0.5 + 0.5 * Math.sin(t * 6);
      pill(ctx, c, 'nowhere to go: the carbon keeps them', 430, 258, { bg: c.bad, size: 15, align: 'right', scale: 1 + 0.04 * k });
      return;
    }
    const done = w.settled || w.phase === 3;
    if (!done) {
      hintPill(ctx, c, this._dialled ? 'watch it' : 'turn the dial', W / 2, L.hintY, t);
      return;
    }
    const p = popAt(this._verdictAge >= 0 ? this._verdictAge : 1, 0);
    if (this.mode === 'on') {
      pill(ctx, c, `one drop: ${COINS} coins, one wheel`, 430, 258, { bg: c.bad, size: 16, align: 'right', ...(p || {}) });
      pill(ctx, c, `${Math.round(w.wasted)} coins of heat: ${Math.round(w.temp)} ${G.degree}C`, 430, 296, { bg: c.flame, size: 15, align: 'right', ...(p || {}) });
      pill(ctx, c, w.temp > 60 ? 'the cell cooks' : 'the cell just gets on with it', W / 2, 506, { bg: w.temp > 60 ? c.bad : c.labelMuted, size: 15, ...(p || {}) });
    } else {
      pill(ctx, c, `five small falls: ${w.caught} coins, ${Math.round(w.wasted)} heat`, 430, 258, { bg: c.good, size: 16, align: 'right', ...(p || {}) });
      pill(ctx, c, `the cell stays at ${Math.round(w.temp)} ${G.degree}C`, 430, 296, { bg: c.good, size: 15, align: 'right', ...(p || {}) });
    }
  }

  /** The what-if dial, drawn: a ring, a needle, and OFF and ON. */
  _drawDial(ctx, c, t) {
    const locked = this.stage === S_SETUP;
    const ring = locked ? c.labelMuted : this.mode === 'on' ? c.bad : c.good;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y + 5, DIAL.r + 12, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.r + 12, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = ring;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.r - 8, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.raised, c.labelMuted, 0.25);
    ctx.fill();
    const a = -Math.PI / 2 + this._needle * 0.9;
    ctx.strokeStyle = ring;
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(DIAL.x + Math.cos(a) * 6, DIAL.y + Math.sin(a) * 6);
    ctx.lineTo(DIAL.x + Math.cos(a) * (DIAL.r - 16), DIAL.y + Math.sin(a) * (DIAL.r - 16));
    ctx.stroke();
    pill(ctx, c, 'NAD+ in the cell', DIAL.x, 34, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'OFF', DIAL.x - 34, 196, { bg: this.mode === 'off' ? c.good : c.labelMuted, size: 14 });
    pill(ctx, c, 'ON', DIAL.x + 32, 196, { bg: this.mode === 'on' ? c.bad : c.labelMuted, size: 14 });
    if (locked) pill(ctx, c, 'predict first', DIAL.x, 240, { bg: c.warning, size: 15 });
    else if (!this._w.busy && !this._w.settled) {
      pill(ctx, c, 'turn the dial', DIAL.x, 240, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- beat 2: one big fall against many small ones --------------------------------------

  _nails(ctx, c, t) {
    this._drawDial(ctx, c, t);
    drawShelf(ctx, c, 18, 662, 448);
    const cards = [
      { x: 30, head: 'no carrier', big: 'one big fall', rows: [['coins', '1'], ['heat', '6 coins'], ['cell', `${TEMP.hot} ${G.degree}C`]], col: c.bad, mark: 'no' },
      { x: 358, head: 'with a carrier', big: 'many small falls', rows: [['coins', '3'], ['heat', '4 coins'], ['cell', `${TEMP.start} ${G.degree}C`]], col: c.good, mark: 'yes' },
    ];
    const live = this.mode === 'on' ? 0 : 1;
    cards.forEach((k, i) => {
      const p = popAt(this.age, 0.3 + i * 0.4);
      if (!p) return;
      const w = 292, h = 176, y = 176;
      rr(ctx, k.x, y + 5, w, h, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, k.x, y, w, h, 11);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = k.col;
      ctx.lineWidth = i === live ? 4 : 3;
      ctx.stroke();
      if (i === live) {
        pill(ctx, c, 'this world', k.x + w - 34, y + 20, { bg: k.col, size: 14 });
      }
      pill(ctx, c, k.head, k.x + w / 2, y - 20, { bg: k.col, size: 15, ...p });
      pill(ctx, c, k.big, k.x + w / 2, y + 34, { bg: c.labelMuted, size: 16, ...p });
      k.rows.forEach((r, j) => {
        pill(ctx, c, r[0], k.x + 24, y + 76 + j * 32, { bg: c.labelMuted, size: 14, align: 'left', ...p });
        pill(ctx, c, r[1], k.x + w - 24, y + 76 + j * 32, {
          bg: j === 2 ? (i ? c.good : c.bad) : c.warning, size: 15, align: 'right', ...p,
        });
      });
    });
    const q = popAt(this.age, 1.6);
    if (q) pill(ctx, c, 'a carrier is what turns one big fall into a series of small ones', W / 2, 396, { bg: c.accent, size: 15, ...q });
    const r2 = popAt(this.age, 2.4);
    if (r2) pill(ctx, c, 'a bucket down the stairs, not a bucket off the roof', W / 2, 480, { bg: c.warning, size: 15, ...r2 });
    const both = this._seen.off && this._seen.on;
    if (both && this._nailed < 0) { this._nailed = 0; this.celebrate(W / 2, 300, 30); }
  }
}
