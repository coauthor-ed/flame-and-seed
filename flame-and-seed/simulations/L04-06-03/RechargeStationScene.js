/**
 * RechargeStationScene - blk-l04-06-03-s02 (observe). Run the shop: a hundred
 * coins in the till, three jobs that spend one coin each, and a charger on the
 * wall that puts a third phosphate back on every coin it can reach. The learner
 * finds the rate that keeps the till up, and then the bigger rate sprint needs.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens     - the till and the charger are cartoons; the coin is real ATP.
 *   1 Charger off - normal jobs, the till empties, the first job fails at 12.5 s.
 *   2 Charger on  - find the rate that keeps a hundred coins up at normal jobs:
 *                   exactly 8 a second, the same as the jobs spend.
 *   3 Sprint      - the jobs double, so the charger's fall must double too: 16.
 *
 * Canvas: coins flying from the till to the bays and the machines working are
 * continuous motion; every label is a chip, a number or a part tag.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, rr, pill, popAt, font, mix, alpha, darken, lighten, drawWall, drawClockIcon, drawCoin,
} from '../shared/HillKit.js';
import {
  L, Shop, JOB_RATES, RATE_LABEL, TILL_LABEL, KJ_MAX, CHARGE_KJ, RUN_S,
  BAY_LABEL, BAY_COL, scaleNote, secs, whole, drawCounter, drawTillShelf, drawTill, drawCharger,
  drawCable, drawJobBot, drawFlyingCoin, drawPanel, drawTallPair, drawNumRow, drawRateRow,
} from './RechargeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_OFF = 1, S_ON = 2, S_SPRINT = 3;
const CHARGER_MAX = 20;
const TILL_KEYS = ['hundred', 'threeHundred'];

export class RechargeStationScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: every run is time-limited, see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A shop whose till holds a hundred ATP coins. Three jobs spend one coin each. With the charger off and normal ' +
    'jobs, eight a second, the till empties in 12.5 seconds and the first job fails. Turn the charger on and eight ' +
    'coins a second is exactly enough: the till stays full. Put the jobs on sprint, sixteen a second, and the charger ' +
    'must run at sixteen too, which is a fall of 976 kilojoules a second against the 488 the jobs need: a bigger fall, ' +
    'every time.';

  static CONTROLS = [
    { type: 'select', id: 'jobs', label: 'Job rate:', options: [
      { value: 'slow', label: 'slow' }, { value: 'normal', label: 'normal' }, { value: 'sprint', label: 'sprint' },
    ] },
    // The label already carries the unit ("coins a second", the same rate the
    // canvas chip reads as "charger: 8/s"), so the bare number takes suffix: ''
    // to suppress the player's default % - max is 20, not 100.
    { type: 'slider', id: 'charger', label: 'Charger (coins a second):', min: 0, max: CHARGER_MAX, step: 1, value: 0, suffix: '' },
    { type: 'select', id: 'till', label: 'Coins in the till:', options: TILL_KEYS.map((k) => ({ value: k, label: TILL_LABEL[k] })) },
    { type: 'button', id: 'run', label: 'Run the shop' },
    { type: 'button', id: 'fill', label: 'Fill the till' },
  ];

  constructor(container, config) {
    super(container, config);
    this._tillKey = 'hundred';
    this._shop = new Shop({ rate: 'normal', total: 100, runS: RUN_S });
    this._readT = 0;
    this._foundAge = -1;
    this._shown = this._live();
  }

  // -- the model -------------------------------------------------------------------

  _live() {
    const s = this._shop;
    return {
      charged: s.charged, spent: s.spent, done: s.done, failed: s.failed, t: s.t,
      inKJ: s.inKJ, outKJ: s.outKJ, over: s.overKJ, net: s.net,
    };
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'rates scaled to a shop', sub: 'a real pool cycles far faster' },
      { icon: (g, x, y) => drawCoin(g, c, x, y, 9, false), text: 'the coin is real ATP', sub: 'spent, it is ADP' },
      { icon: (g, x, y) => {
        const steel = mix(c.labelMuted, c.bgSurface, 0.12);
        rr(g, x - 16, y - 10, 32, 24, 6);
        g.fillStyle = darken(steel, 0.4); g.fill();
        rr(g, x - 15, y - 12, 30, 22, 6);
        g.fillStyle = steel; g.fill();
        g.beginPath(); g.arc(x, y - 1, 5, 0, Math.PI * 2);
        g.fillStyle = darken(steel, 0.45); g.fill();
      }, text: 'the charger runs on something', sub: 'not drawn: that comes later' },
    ];
  }

  enter(stage) {
    const s = this._shop;
    s.rate = stage === S_SPRINT ? 'sprint' : 'normal';
    s.total = TILL_KEYS.includes(this._tillKey) ? (this._tillKey === 'hundred' ? 100 : 300) : 100;
    s.chargerOn = true;
    s.runS = RUN_S;
    // Each beat opens on the state its own paragraph describes, so a learner who
    // just steps on sees a different shop each time: the charger off on s02's
    // first run, then on but far too low, then still too low against sprint.
    s.charger = stage === S_LENS || stage === S_OFF ? 0 : 2;
    s.reset();
    this._readT = 0;
    this._foundAge = -1;
    this._shown = this._live();
  }

  // -- controls -------------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled(id) { return this._shop.on && (id === 'run' || id === 'fill'); }

  getControlValue(id) {
    const s = this._shop;
    if (id === 'jobs') return s.rate;
    if (id === 'charger') return s.charger;
    if (id === 'till') return this._tillKey;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const s = this._shop;
    if (id === 'jobs' && JOB_RATES[value]) s.rate = value;
    else if (id === 'charger') s.charger = Math.max(0, Math.min(CHARGER_MAX, Number(value) || 0));
    else if (id === 'till' && TILL_KEYS.includes(value)) { this._tillKey = value; s.total = value === 'hundred' ? 100 : 300; s.reset(); }
    else if (id === 'run') s.run();
    else if (id === 'fill') s.reset();
    this._readT = 0;
    this._shown = this._live();
    this.requestUiUpdate?.();
  }

  // -- frame ----------------------------------------------------------------------

  update(d) {
    const s = this._shop;
    s.step(d);
    if (s.on) {
      this._readT += d;
      if (this._readT >= 1) { this._readT = 0; this._shown = this._live(); }
    }
    if (this._foundAge >= 0) this._foundAge += d;
    if (this._foundAge < 0 && s.on && s.exact && s.charged > s.total - 1.6) {
      this._foundAge = 0;
      this.celebrate(200, 250, 26);
    }
  }

  busy() { return this._shop.on; }

  // -- the frame -------------------------------------------------------------------

  draw(ctx, c, t) {
    const s = this._shop;
    const sh = s.on ? this._shown : this._live();
    const lens = this.stage === S_LENS;
    drawWall(ctx, c);
    drawCounter(ctx, c);

    // The Lens beat shows the shop floor and the card only: the till's dark
    // drawer well sits exactly under the card's own badge, and the card is
    // drawn through a transform, so a panel there would be mispaired with it.
    if (!lens) {
      drawTillShelf(ctx, c);
      drawTill(ctx, c, {
        box: L.till, total: s.total, charged: sh.charged,
        title: TILL_LABEL[this._tillKey], note: scaleNote(s.total),
      });
      drawCable(ctx, c, L.charger.x + 2, 150, L.till.x + L.till.w - 2, 150, darken(c.labelMuted, 0.2), 40);
      drawCharger(ctx, c, { box: L.charger, rate: s.charger, max: CHARGER_MAX, live: s.chargerOn });
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`charger: ${whole(s.charger)}/s`, L.charger.x + L.charger.w / 2, 216);
    }

    // the three jobs, fed by the coins in flight
    const live = !s.dry;
    if (!lens) {
      for (const f of s.flights) {
        const bx = L.bayX[f.b] + L.bayW / 2;
        drawFlyingCoin(ctx, c, L.till.x + L.till.w - 4, 150, bx, 300, f.u, false);
      }
    }
    for (let b = 0; b < L.bayX.length; b++) {
      const cx = L.bayX[b] + L.bayW / 2;
      drawJobBot(ctx, c, cx, L.counter, {
        u: live ? (s.bayWork[b] % 0.5) / 0.5 : -1, kind: b, dry: s.dry, t,
        col: c[BAY_COL[b]], s: 1.06,
      });
      if (!lens) pill(ctx, c, BAY_LABEL[b], cx, L.counter + 8, { bg: c[BAY_COL[b]], size: 14 });
    }
    if (lens) return;

    // the readout column
    drawPanel(ctx, c, 'the till', { x: L.led.x, y: L.led.y, w: L.led.w, h: L.led.h });
    drawTallPair(ctx, c, L.led.x + 16, L.led.y + 30, L.led.w - 32, {
      rows: [
        { label: 'charged', value: String(whole(sh.charged)), col: c.warning },
        { label: 'spent', value: String(whole(sh.spent)), col: lighten(c.warning, 0.35) },
      ],
      u: sh.charged / s.total, colA: c.warning, colB: mix(c.bgSurface, c.labelMuted, 0.5),
      note: `${TILL_LABEL[this._tillKey]} in the till`,
    });
    drawPanel(ctx, c, 'this run', { x: L.run.x, y: L.run.y, w: L.run.w, h: L.run.h });
    drawNumRow(ctx, c, L.run.x + 16, L.run.y + 34, L.run.w - 32, 'jobs done', String(whole(sh.done)), c.good);
    drawNumRow(ctx, c, L.run.x + 16, L.run.y + 62, L.run.w - 32, 'jobs failed', String(whole(sh.failed)), c.bad);
    drawNumRow(ctx, c, L.run.x + 16, L.run.y + 90, L.run.w - 32, 'shop clock', secs(sh.t), c.label, 18);
    drawPanel(ctx, c, 'falls a second', { x: L.falls.x, y: L.falls.y, w: L.falls.w, h: L.falls.h });
    drawRateRow(ctx, c, L.falls.x + 16, L.falls.y + 36, L.falls.w - 32, {
      label: 'the charger', value: sh.inKJ, cap: s.chargerOn ? CHARGE_KJ * s.charger : 0,
      max: KJ_MAX, col: c.s7, mark: sh.outKJ, markCol: c.warning,
    });
    drawRateRow(ctx, c, L.falls.x + 16, L.falls.y + 80, L.falls.w - 32, {
      label: 'the jobs', value: sh.outKJ, max: KJ_MAX, col: c.warning, mark: sh.inKJ, markCol: c.s7,
    });

    if (this.stage === S_LENS) return;

    // the top row: what the shop is set to, and whether it is running
    const state = s.on ? 'running' : s.bankruptAt != null ? 'shop dead' : s.t > 0 ? 'run ended' : 'not running';
    this._pill(ctx, c, `jobs: ${RATE_LABEL[s.rate]}`, 16, L.top, c.s5, 'left');
    this._pill(ctx, c, state, W - 16, L.top, s.on ? c.good : s.bankruptAt != null ? c.bad : c.labelMuted, 'right');

    // the verdict: the balance between what the charger brings and what the jobs take
    let vtext, vcol;
    if (s.net < 0) { vtext = `${Math.abs(sh.net).toFixed(1)}/s short`; vcol = c.bad; }
    else if (s.exact) { vtext = 'exactly enough'; vcol = c.good; }
    else { vtext = `${sh.net.toFixed(1)}/s oversized`; vcol = c.warning; }
    this._pill(ctx, c, vtext, 200, L.chipFront2, vcol);

    // what the run is doing, or what it will do
    let mtext, mcol;
    if (s.on) { mtext = s.dry ? 'every job fails now' : 'the shop is working'; mcol = s.dry ? c.bad : c.labelMuted; }
    else if (s.bankruptAt != null) { mtext = `till empty: ${secs(s.emptyAt ?? 0)}`; mcol = c.warning; }
    else if (s.t >= s.runS - 1e-6) { mtext = 'still going'; mcol = c.warning; }
    else { mtext = s.estEmptyS != null ? `till empty in ${secs(s.estEmptyS)}` : 'the till keeps up'; mcol = c.accent; }
    this._pill(ctx, c, mtext, 200, L.chipFront, mcol);

    if (!s.on && s.t === 0) {
      this._pill(ctx, c, 'run the shop', 200, L.chipHint, c.accent, 1 + 0.05 * Math.sin(t * 5));
    }
    if (this._foundAge >= 0) {
      const q = popAt(this._foundAge, 0);
      if (q) this._pill(ctx, c, `keeps up at ${whole(s.jobRate)}/s`, 532, L.chipRight, c.good, 'centre', q);
    }
  }

  /** A chip that never draws its text under a transform. */
  _pill(ctx, c, text, x, y, bg, align = 'centre', extra = {}) {
    return pill(ctx, c, text, x, y, { bg, size: 15, align, ...extra });
  }
}
