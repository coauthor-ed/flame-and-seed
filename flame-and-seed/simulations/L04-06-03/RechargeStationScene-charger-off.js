/**
 * RechargeStationScene-charger-off - blk-l04-06-03-s05 (what-if). Kabir's
 * world, where the charger has a switch and it is off: the shop runs a few
 * seconds at the normal rate, then every job fails at once and the till is
 * bankrupt. He tries a larger till and buys twelve seconds instead of four. The
 * seed, previewed beside it, stops short of sprouting; the real charger never
 * stops, which is the finding.
 *
 * Beats (the slide's three STEP ids, splitSteps() counts 3):
 *   0 setup  - Kabir at the switch, the till with 32 coins, and the question:
 *              "predict: how long does the till last?" No controls at all, so
 *              the learner has to commit before the dial appears.
 *   1 run    - the switch dial (OFF is Kabir's world, ON is a real seed). Left
 *              at OFF the till empties in 4.0 s and the jobs stop dead. Switch
 *              to the bigger till and it empties in 12.0 s: three times the
 *              coins buys three times the time and nothing more.
 *   2 nails  - the results stay on screen, the dial stays live, and the
 *              takeaways pop: recharged constantly, the flame's load, Book V.
 *
 * Canvas: the switch rocks, coins drain out of the till and the machines stop
 * with x-eyes; every label is a chip, a number or a part tag.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, font, mix, drawWall,
} from '../shared/HillKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  L, Shop, JOB_RATES, RATE_LABEL, TILL_LABEL, KABIR_RUN_S, SMALL_TILL, BIG_TILL,
  BAY_LABEL, BAY_COL, scaleNote, emptySeconds, secs, whole,
  drawCounter, drawTillShelf, drawTill, drawSwitch, drawJobBot, drawFlyingCoin,
  drawPanel, drawTallPair, drawNumRow, drawMoong,
} from './RechargeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const TILLS = [['k32', SMALL_TILL], ['k96', BIG_TILL]];

export class RechargeStationSceneChargerOff extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: the run is time-limited, see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s world, where the charger has a switch and it is off. A till of 32 coins at the normal rate of eight ' +
    'jobs a second empties in exactly 4 seconds, and then every job fails at once: no lifting, no building, no ' +
    'pumping, and the shop never restarts. His larger till of 96 coins lasts exactly 12 seconds: three times the ' +
    'coins buys three times the time and nothing more. A real seed keeps recharging, so its till never empties and ' +
    'the seed grows.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Charger switch: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Charger switch: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'till', label: "Kabir's till:", options: TILLS.map(([k]) => ({ value: k, label: TILL_LABEL[k] })) },
    { type: 'button', id: 'run', label: 'Run the shop' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';            // the host highlights the button whose id is this.mode
    this._tillKey = 'k32';
    this._dialled = false;
    this._results = [];            // { coins, at } for every till the learner has watched die
    this._shop = new Shop({ rate: 'normal', total: SMALL_TILL, runS: KABIR_RUN_S, chargerOn: false });
    this._readT = 0;
    this._foundAge = -1;
    this._shown = this._read();
  }

  _read() {
    const s = this._shop;
    return { charged: s.charged, done: s.done, failed: s.failed, t: s.t };
  }

  // A stage change re-sets the shop to what this beat shows, but it keeps the
  // run tally: the learner has to be able to read both results on the nails.
  enter(stage) {
    const s = this._shop;
    if (stage === S_SETUP) { this.mode = 'off'; this._dialled = false; this._results = []; }
    s.rate = 'normal';
    s.total = this._tillKey === 'k32' ? SMALL_TILL : BIG_TILL;
    s.runS = KABIR_RUN_S;
    s.charger = JOB_RATES.normal;
    s.chargerOn = this.mode === 'on';
    s.reset();
    this._readT = 0;
    this._shown = this._read();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return this._shop.on && id === 'run'; }

  getControlValue(id) {
    if (id === 'till') return this._tillKey;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const s = this._shop;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      s.chargerOn = id === 'on';
      s.reset();
    } else if (id === 'till' && value !== this._tillKey) {
      this._tillKey = value;
      s.total = value === 'k32' ? SMALL_TILL : BIG_TILL;
      s.reset();
    } else if (id === 'run') {
      s.run();
    }
    this._readT = 0;
    this._shown = this._read();
    this.requestUiUpdate?.();
  }

  update(d) {
    const s = this._shop;
    s.step(d);
    if (s.on) {
      this._readT += d;
      if (this._readT >= 1) { this._readT = 0; this._shown = this._read(); }
    }
    if (this._foundAge >= 0) this._foundAge += d;
    // The finding is not a longer life but the same life again: celebrate when
    // the learner has watched the big till die too.
    if (this._foundAge < 0 && s.finished && s.emptyAt != null
        && !this._results.some((r) => r.coins === s.total)) {
      this._results.push({ coins: s.total, at: s.emptyAt });
      if (this._results.length === 2) {
        this._foundAge = 0;
        this.celebrate(200, 250, 26);
      }
    }
  }

  busy() { return this._shop.on; }

  draw(ctx, c, t) {
    const s = this._shop;
    const sh = s.on ? this._shown : this._read();
    drawWall(ctx, c);
    drawTillShelf(ctx, c);
    drawCounter(ctx, c);
    drawTill(ctx, c, {
      box: L.till, total: s.total, charged: sh.charged,
      title: TILL_LABEL[this._tillKey], note: scaleNote(s.total),
    });
    drawSwitch(ctx, c, { box: L.charger, on: s.chargerOn });
    pill(ctx, c, s.chargerOn ? 'never stops' : 'switched off', L.charger.x + L.charger.w / 2, 216,
      { bg: s.chargerOn ? c.good : c.bad, size: 14 });

    // the three jobs, and the coins that stop arriving
    const live = !s.dry;
    for (const f of s.flights) {
      const bx = L.bayX[f.b] + L.bayW / 2;
      drawFlyingCoin(ctx, c, L.till.x + L.till.w - 4, 150, bx, 300, f.u, false);
    }
    for (let b = 0; b < L.bayX.length; b++) {
      const cx = L.bayX[b] + L.bayW / 2;
      drawJobBot(ctx, c, cx, L.counter, {
        u: live ? (s.bayWork[b] % 0.5) / 0.5 : -1, kind: b, dry: s.dry, t,
        col: c[BAY_COL[b]], s: 1.06,
      });
      pill(ctx, c, BAY_LABEL[b], cx, L.counter + 8, { bg: c[BAY_COL[b]], size: 14 });
    }

    // the readout column: the clock, the runs, and the seed previewed
    drawPanel(ctx, c, 'how long the till lasts', { x: 400, y: 56, w: 264, h: 120 });
    drawTallPair(ctx, c, 416, 90, 232, {
      rows: [
        {
          label: 'empty at',
          value: this.stage === S_SETUP ? '?' : secs(emptySeconds(s.total, s.rate)),
          col: this.stage === S_SETUP ? c.labelMuted : c.warning,
        },
        { label: 'rate', value: RATE_LABEL[s.rate], col: c.s1 },
      ],
      u: sh.charged / s.total, colA: c.warning, colB: mix(c.bgSurface, c.labelMuted, 0.5),
      note: s.chargerOn ? 'a real seed: never empty' : 'nothing charges it back',
    });
    drawPanel(ctx, c, 'your runs', { x: 400, y: 188, w: 264, h: 100 });
    this._drawResults(ctx, c);
    // the panel has headroom for a sprout: a seed that grows must not reach the
    // panel's own title chip
    drawPanel(ctx, c, 'the seed, previewed', { x: 400, y: 300, w: 264, h: 170 });
    this._drawSeeds(ctx, c, t);

    if (this.stage === S_SETUP) {
      // the question is the whole beat, so it is the top chip; Kabir stands at
      // the counter because he is the one who asked it
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'predict: how long does it last?', 200, L.top, { bg: c.warning, size: 15, ...q });
      pill(ctx, c, 'the charger is off', W - 16, L.top, { bg: c.bad, size: 15, align: 'right' });
      drawKabir(ctx, c, 196, 470, 0.82, 'proud', t);
      pill(ctx, c, 'kabir', 196, 502, { bg: c.flame, size: 14 });
      return;
    }
    pill(ctx, c, `jobs: ${RATE_LABEL[s.rate]}`, 16, L.top, { bg: c.s5, size: 15, align: 'left' });
    this._drawStatus(ctx, c, t);
  }

  /** The runs the learner has watched through, one row each. */
  _drawResults(ctx, c) {
    const s = this._shop;
    const rows = this._results;
    if (!rows.length) {
      drawNumRow(ctx, c, 416, 224, 232, 'jobs done', '0', c.labelMuted);
      drawNumRow(ctx, c, 416, 250, 232, 'jobs failed', '0', c.labelMuted);
      drawNumRow(ctx, c, 416, 274, 232, 'nothing run yet', '', c.labelMuted, 16);
      return;
    }
    rows.forEach((r, i) => {
      const yy = 224 + i * 26;
      const isNow = r.coins === s.total;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${r.coins} coins`, 416, yy);
      ctx.fillStyle = isNow ? c.warning : c.label;
      ctx.font = font(c, 800, 18, true);
      ctx.textAlign = 'right';
      ctx.fillText(secs(r.at), 648, yy);
    });
    if (rows.length === 1) {
      pill(ctx, c, 'try the bigger till', 532, 274, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(this.clock * 5) });
    } else {
      pill(ctx, c, '3x the coins, 3x the time', 532, 274, { bg: c.warning, size: 14 });
    }
  }

  /** The seed, previewed: it sprouts while the charger runs, and while the
   *  switch is off it just sits, the way the boiled seed sits. */
  _drawSeeds(ctx, c, t) {
    const live = this._shop.chargerOn;
    drawMoong(ctx, c, 476, 408, 2.6, t, { shoot: live ? 1 : 0, root: live ? 0.85 : 0 });
    drawMoong(ctx, c, 588, 408, 2.6, t, { boiled: true, swell: 0.9 });
    pill(ctx, c, live ? 'sprouting' : 'no sprout', 470, 450, { bg: live ? c.good : c.bad, size: 14 });
    pill(ctx, c, 'boiled', 590, 450, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, live ? 'a real seed: it grows' : 'no sprout, no growth', 532, 492,
      { bg: live ? c.good : c.labelMuted, size: 14 });
  }

  _drawStatus(ctx, c, t) {
    const s = this._shop;
    const state = s.on ? 'running' : s.bankruptAt != null ? 'shop dead' : s.t > 0 ? 'run ended' : 'not running';
    pill(ctx, c, state, W - 16, L.top, { bg: s.on ? c.good : s.bankruptAt != null ? c.bad : c.labelMuted, size: 15, align: 'right' });
    let mtext, mcol;
    if (s.on) {
      if (s.dry) { mtext = 'every job fails'; mcol = c.bad; }
      else if (s.chargerOn) { mtext = 'the charger keeps up'; mcol = c.good; }
      else { mtext = 'the shop is working'; mcol = c.labelMuted; }
    } else if (s.bankruptAt != null) { mtext = `till empty: ${secs(s.emptyAt ?? 0)}`; mcol = c.warning; }
    else if (s.t >= s.runS - 1e-6) { mtext = s.chargerOn ? 'never empty' : 'still going'; mcol = s.chargerOn ? c.good : c.warning; }
    else { mtext = s.chargerOn ? 'the till never empties' : 'nothing charges it back'; mcol = s.chargerOn ? c.good : c.accent; }
    if (this.stage === S_RUN && !s.on && s.t === 0) {
      pill(ctx, c, this._dialled ? 'run the shop' : 'turn the dial, then run', 200, L.chipFront2,
        c.accent, 1 + 0.05 * Math.sin(t * 5));
    }
    if (this.stage === S_NAILS) {
      // four chips down the counter front: the verdict, then the three takeaways
      pill(ctx, c, mtext, 200, 386, mcol);
      const q1 = popAt(this.age, 0.3);
      if (q1) pill(ctx, c, 'recharged constantly', 200, 424, c.good, 'centre', q1);
      const q2 = popAt(this.age, 1.1);
      if (q2) pill(ctx, c, 'the flame pays with heat', 200, 462, c.s6, 'centre', q2);
      const q3 = popAt(this.age, 1.9);
      if (q3) pill(ctx, c, 'the fuel comes later', 200, 500, c.labelMuted, 'centre', q3);
      return;
    }
    pill(ctx, c, mtext, 200, L.chipFront, mcol);
  }
}
