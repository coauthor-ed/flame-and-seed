/**
 * TradeNetworkScene - blk-l07-04-03-s02 (observe). A soil cross-section with
 * one seedling, its roots and a fungal net under them. The learner builds the
 * deal: connect the fungus, set the sugar the tree hands over, set what comes
 * back, run a season, and read the four readouts. Then a second tree joins the
 * same net, a carbon atom in the first tree's leaves is marked, and the season
 * is run again to see how much of the mark arrives.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens    - the honesty card: 100 times, 1000 times, a season in 9 s, and
 *               what the readouts claim.
 *   1 No deal - the fungus on the root and the tree paying it nothing: run a
 *               season and watch the thread shrink and the phosphorus fall.
 *   2 Fair    - a fair trade, run beside a tree with no fungus in the same poor
 *               soil: the two growth bars are the comparison.
 *   3 The net - a second tree on the same fungal net, a marked carbon in tree
 *               A's leaves, and the tally of what reached tree B.
 *
 * Canvas: a season that plays out, thread growing and shrinking, sugar and
 * minerals crossing the walls, a mark travelling the net. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, H, pill, popAt, leader, mix, darken, font, drawClockIcon, rr, alpha } from '../shared/StoryKit.js';
import {
  GROUND, SEASON_DAYS, RUN_S, H0, P_NEED, P_SCALE, NET_MAX, SUGAR_OPTS, BACK_OPTS,
  Season, shareOf, backOf, treeMood, drawGround, drawTree, drawRoots, drawWrap,
  makeNet, drawThread, drawInterface, drawWindow, drawReadout, drawSeasonTrack,
  drawLoad, rootCol, hyphaCol, canopyTop, pointOn, threadPoints,
} from './MycoKit.js';

const S_LENS = 0, S_BREAK = 1, S_FAIR = 2, S_WEB = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BREAK, dwellMs: null }],
  [{ idx: S_FAIR, dwellMs: null }],
  [{ idx: S_WEB, dwellMs: null }],
];

const L = {
  ax: 176, bx: 352,                    // the two trunks
  win: { x: 532, y: 250, r: 100 },     // the Lens's round window on the root
  soilBot: 386,
  track: { x: 104, y: 356, w: 552 },
  card: { y: 392, h: 120, w: 160, xs: [12, 178, 344, 510] },
  growScale: 25,                       // cm of growth for a full bar
  netScale: 50,                        // cm of thread for a full bar
};
const card = (i) => ({ x: L.card.xs[i], y: L.card.y, w: L.card.w, h: L.card.h });

export class TradeNetworkScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - the season is the only thing that moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A soil cross-section with one seedling, its roots and a fungal net under them. The fungus is already on the ' +
    'root; set the tree to hand over no sugar: over a season the fungal thread shrinks to nothing and the tree\'s ' +
    'leaf phosphorus falls from 0.9 to 0.36, so it grows no better than a tree with no fungus in the same poor ' +
    'soil. Set a fair trade, a fifth of the tree\'s sugar: the thread grows to 30.5 centimetres, the phosphorus ' +
    'climbs to 1.75 and the tree adds 19.4 centimetres against 5.3 for the tree alone. Add a second tree to the ' +
    'same net and it gains only a trace, 6.5 centimetres against tree A\'s 18.7, a result the readout marks ' +
    'disputed rather than settled. Mark a carbon in the first tree\'s leaves and run again: 0.03 per cent of the ' +
    'mark reaches the second tree, the sim\'s own figure rather than a measurement.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Fungus: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Fungus: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'sugar', label: 'Sugar handed over:', options: SUGAR_OPTS.map((o) => ({ value: o.value, label: o.label })) },
    { type: 'select', id: 'back', label: 'Minerals back:', options: BACK_OPTS.map((o) => ({ value: o.value, label: o.label })) },
    { type: 'button', id: 'web', label: 'Add a second tree' },
    { type: 'button', id: 'tag', label: 'Mark a carbon in tree A' },
    { type: 'button', id: 'run', label: 'Run a season' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._sugar = 'fifth';
    this._back = 'all';
    this._two = false;
    this._linked = false;
    this._label = false;
    this._sea = new Season();
    this._go = false;
    this._dots = [];
    this._day = 0;
    this._after = 0;
    this._cheer = -1;
    this._markU = 0;        // 0..1: the marked carbon's place on the link
    this._settled = false;  // the run has finished and been marked
    this._net = makeNet(2404, { x0: 78, x1: 292, y0: 236, y1: 320, n: 10, la: L.ax, ly: 300, lb: L.bx, by: 290 });
  }

  // -- The Lens ----------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          g.beginPath(); g.moveTo(x - 15, y + 9); g.lineTo(x + 2, y - 8);
          g.lineWidth = 2.5; g.strokeStyle = rootCol(c); g.lineCap = 'round'; g.stroke();
          g.beginPath(); g.moveTo(x - 6, y + 11); g.lineTo(x + 9, y - 5);
          g.strokeStyle = hyphaCol(c); g.stroke();
        }, text: 'roots and threads: 100\u00d7' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 8, y, 6, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x + 8, y, 6, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x + 1, y);
          g.lineWidth = 2.5; g.strokeStyle = c.labelMuted; g.stroke();
        }, text: 'the exchange: 1000\u00d7' },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: `${SEASON_DAYS} days in ${RUN_S} s` },
      { icon: (g, x, y) => {
          rr(g, x - 17, y - 10, 15, 20, 5); g.fillStyle = c.good; g.fill();
          rr(g, x + 2, y - 10, 15, 20, 5); g.fillStyle = c.warning; g.fill();
        }, text: 'readouts mark what is known' },
    ];
  }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    this._two = stage === S_FAIR || stage === S_WEB;
    this._linked = false;
    this._label = false;
    this.mode = 'on';
    this._sugar = stage === S_FAIR ? 'none' : 'fifth';
    this._back = 'all';
    this._go = false;
    this._dots = [];
    this._day = 0;
    this._after = 0;
    this._markU = 0;
    this._cheer = -1;
    this._settled = false;
    this._arm();
  }

  /** Build the season for the current dials, unrun. */
  _arm() {
    this._sea = new Season({
      on: this.mode === 'on',
      share: shareOf(this._sugar),
      back: backOf(this._back),
      linked: this._linked,
      label: this._label,
      two: this._two,
    });
    this._dots = [];
    this._day = 0;
    this._markU = 0;
    this._settled = false;
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'web' || id === 'tag') return this.stage !== S_WEB;
    return false;
  }
  isControlDisabled() { return this._moving(); }
  getControlValue(id) {
    if (id === 'sugar') return this._sugar;
    if (id === 'back') return this._back;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') { this.mode = id; this._arm(); }
    else if (id === 'sugar' && SUGAR_OPTS.some((o) => o.value === value)) { this._sugar = value; this._arm(); }
    else if (id === 'back' && BACK_OPTS.some((o) => o.value === value)) { this._back = value; this._arm(); }
    else if (id === 'web') { this._two = true; this._linked = true; this._arm(); }
    else if (id === 'tag') { this._label = true; this._arm(); }
    else if (id === 'run') {
      this._sea.reset(this._sea);
      this._go = true;
      this._day = 0;
      this._markU = 0;
      this._dots = [];
      this._settled = false;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_WEB || this._moving()) return;
    if (Math.hypot(p.x - L.bx, p.y - GROUND - 60) < 46) { this._two = true; this._linked = true; this._arm(); }
    else if (Math.hypot(p.x - L.ax, p.y - GROUND - 60) < 46) { this._label = true; this._arm(); }
  }

  // -- The frame ---------------------------------------------------------------

  _moving() { return this._go && (!this._sea.done || this._dots.length > 0 || this._after > 0); }

  update(d) {
    if (this._go && !this._sea.done) {
      this._sea.step(d);
      const day = Math.floor(this._sea.days);
      if (day !== this._day) { this._day = day; this.requestUiUpdate?.(); }
      this._feed(d);
    }
    if (this._go && this._sea.done && !this._settled) {
      this._settled = true;
      this._after = 1.1;
      this._cheerNow();
    }
    if (this._after > 0) this._after -= d;
    for (const p of this._dots) p.u += d * p.sp;
    this._dots = this._dots.filter((p) => p.u < 1);
    if (this._go && this._sea.done) this._markU = Math.min(1, this._markU + d * 0.55);
  }

  /** Keep sugar and minerals moving along the roots and the threads. */
  _feed(d) {
    const sea = this._sea;
    const rate = sea.fed ? 0.9 + sea.share * 26 : 0;
    this._dots.push({
      u: 0, sp: 0.5 + (this._dots.length % 5) * 0.08, kind: 'sugar', down: true,
    });
    if (rate > 0) {
      if (this._dots.length < 26 && Math.random() < rate * d * 3) {
        this._dots.push({ u: 1, sp: 0.45 + (this._dots.length % 7) * 0.07, kind: 'p', down: false });
      }
    } else this._dots = this._dots.filter((p) => p.kind !== 'p');
    while (this._dots.length > 26) this._dots.shift();
  }

  /** The confetti, once, and only for a run that actually found something. */
  _cheerNow() {
    const sea = this._sea;
    let key = -1, at = null;
    if (this.stage === S_FAIR && sea.growthA > 2 * Math.max(0.1, sea.growthB)) {
      key = 1; at = [L.ax, GROUND - 120];
    } else if (this.stage === S_WEB && sea.labelPct > 0) {
      key = 2; at = [L.bx, GROUND - 120];
    }
    if (key > 0 && this._cheer !== key) {
      this._cheer = key;
      this.celebrate(at[0], at[1], 30);
    }
  }

  busy() { return this._moving(); }

  // -- Drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawGround(ctx, c, t, { groundY: GROUND, bottom: L.soilBot });
    this._bench(ctx, c, t);
    this._track(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._console(ctx, c, t);
    this._window(ctx, c, t);
    this._banner(ctx, c, t);
  }

  /** The two trees, their roots, and the net under them. */
  _bench(ctx, c, t) {
    const sea = this._sea;
    const on = this.mode === 'on';
    const grow = 0.12 + 0.88 * (sea.net / NET_MAX);
    // the threads first, so the roots and the wrap sit on top of them
    for (const th of this._net) {
      if (!on || !th) continue;
      const mid = th.a[0] > 210 && th.a[0] < 320;
      if (mid && !this._linked) continue;
      drawThread(ctx, c, th, { grow, dim: mid ? 0.6 : 0.9 });
    }
    if (on) this._markDot(ctx, c, t, grow);
    this._tree(ctx, c, t, L.ax, sea.a, 1, true);
    if (this._two) this._tree(ctx, c, t, L.bx, sea.b, 2, false);
    this._startLine(ctx, c);
  }

  /** Where the season started, so a season's growth can be measured by eye. */
  _startLine(ctx, c) {
    if (this.stage === S_LENS) return;
    const y = canopyTop(GROUND, H0);
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(L.bx + 60, y);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'season start', 82, y, { bg: c.labelMuted, size: 14 });
  }

  /** The marked carbon: in tree A's leaves, then on the net, then in tree B. */
  _markDot(ctx, c, t, grow) {
    if (!this._label) return;
    const link = threadPoints(this._net[this._net.length - 1], 16);
    const u = Math.max(0, Math.min(1, this._markU)) * grow;
    const [mx, my] = pointOn(link, u);
    const [ax, ay] = link[0];
    const [bx, by] = link[link.length - 1];
    const from = pointOn(link, 0);
    const to = pointOn(link, grow);
    if (this._markU < 0.02) {
      // still in tree A's leaves
      drawLoad(ctx, c, 'label', ax - 6, ay - 26 + Math.sin(t * 2.4) * 2, 6.5);
      return;
    }
    drawLoad(ctx, c, 'label', mx, my, 6.5);
    if (this._markU >= 0.999) {
      const q = popAt(this.age, 0.3);
      drawLoad(ctx, c, 'label', bx + 4, by - 22, 5.5);
      pill(ctx, c, 'arrived', bx, GROUND - 40, { bg: c.good, size: 14, ...(q || {}) });
      leader(ctx, bx, GROUND - 28, bx + 4, by - 32, c.good, 0.7);
    }
  }

  _tree(ctx, c, t, x, tr, n, isA) {
    const sea = this._sea;
    const fed = this.mode === 'on' && (isA || this._linked);
    drawRoots(ctx, c, x, GROUND, { depth: 148 });
    if (fed && sea.net > 0.4) {
      for (const [u, side] of [[0.22, -1], [0.5, 1], [0.74, -1]]) {
        drawWrap(ctx, c, x + side * 5, GROUND + 148 * u, { r: 14, dim: 0.4 + 0.6 * (sea.net / NET_MAX) });
      }
    }
    const info = drawTree(ctx, c, x, GROUND, tr.h, { p: tr.p, t, seed: n * 3.1 });
    if (isA && this._label && this._markU < 0.02) {
      ctx.beginPath();
      ctx.arc(x + 4, info.cy - 8, 15 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = c.good;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (!fed) return info;
    // the sugar going down into the net, and the minerals coming back up
    for (const p of this._dots) {
      if (p.u < 0.06 || p.u > 0.94) continue;
      const side = p.u < 0.5 ? 1 : -1;
      const k = p.u < 0.5 ? p.u * 2 : (1 - p.u) * 2;
      const y = GROUND + 150 * k;
      const xx = x + Math.sin(k * 2.4) * 7 * k * side + side * 4;
      drawLoad(ctx, c, p.kind, xx, y, 3.4, { alpha: 0.35 + 0.65 * Math.sin(k * Math.PI) });
    }
    return info;
  }

  /** The season's progress, and what it has cost the learner so far. */
  _track(ctx, c, t) {
    const sea = this._sea;
    const days = sea.days;
    drawSeasonTrack(ctx, c, L.track.x, L.track.y, L.track.w, days, { col: this._go ? c.s4 : c.labelMuted });
    pill(ctx, c, this._go ? `day ${this._day}` : 'not run', 48, L.track.y + 4, {
      bg: this._go ? c.s4 : c.labelMuted, size: 14,
    });
  }

  /** The Lens's window: the two walls, and the trade between them. */
  _window(ctx, c, t) {
    const win = L.win;
    const sea = this._sea;
    if (this.stage === S_WEB) {
      this._tally(ctx, c, t);
      return;
    }
    const on = this.mode === 'on' && this._go;
    drawWindow(ctx, c, win.x, win.y, win.r);
    ctx.save();
    ctx.beginPath();
    ctx.arc(win.x, win.y, win.r - 2, 0, Math.PI * 2);
    ctx.clip();
    drawInterface(ctx, c, win.x, win.y, win.r * 0.86, {
      t, flow: on && sea.fed ? 1 : 0,
      heldA: on && sea.fed ? 'sugar' : null,
      heldB: on && sea.fed ? 'p' : null,
    });
    ctx.restore();
    pill(ctx, c, '1000\u00d7', win.x, win.y - win.r - 20, { bg: c.s1, size: 14 });
    pill(ctx, c, 'sugar out', win.x, win.y - win.r * 0.84, { bg: c.s2, size: 14 });
    pill(ctx, c, 'minerals in', win.x, win.y + win.r * 0.84, { bg: c.s1, size: 14 });
    leader(ctx, win.x - win.r - 8, win.y + win.r * 0.55, L.ax + 34, GROUND + 92, c.accent, 0.6);
  }

  /** Beat 3's panel: how much of the mark arrived in the second tree. */
  _tally(ctx, c, t) {
    const sea = this._sea;
    const box = { x: 424, y: 158, w: 216, h: 186 };
    rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, box.x, box.y, box.w, box.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'mark in tree A', box.x + box.w / 2, box.y + 18, { bg: c.good, size: 14 });
    const n = this._linked ? (this._label ? 5 : 0) : 0;
    for (let i = 0; i < 5; i++) {
      const arrived = i < n && this._go && this._sea.done;
      drawLoad(ctx, c, 'label', box.x + 40 + i * 34, box.y + 56, 8, { alpha: arrived ? 1 : 0.18 });
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this._label ? 'reached tree B, this sim' : 'not marked yet', box.x + box.w / 2, box.y + 92);
    if (this._label && this._go && this._sea.done) {
      const q = popAt(this.age, 0.2);
      pill(ctx, c, `${sea.labelPct.toFixed(2)} %`, box.x + box.w / 2, box.y + 126, {
        bg: c.good, size: 24, display: true, ...(q || {}),
      });
    } else if (this._label) {
      pill(ctx, c, 'running...', box.x + box.w / 2, box.y + 126, { bg: c.labelMuted, size: 20, display: true });
    } else {
      pill(ctx, c, 'mark a carbon', box.x + box.w / 2, box.y + 126, { bg: c.accent, size: 20, display: true });
    }
    const q2 = popAt(this.age, 0.5);
    pill(ctx, c, 'disputed', box.x + box.w / 2, box.y + 162, { bg: c.warning, size: 15, ...(q2 || {}) });
  }

  /** The four readouts, and the hint that asks for the run. */
  _console(ctx, c, t) {
    const sea = this._sea;
    ctx.fillStyle = mix(c.bgDeep, c.raised, 0.5);
    ctx.fillRect(0, L.soilBot, W, H - L.soilBot);
    ctx.beginPath();
    ctx.moveTo(0, L.soilBot + 1.5);
    ctx.lineTo(W, L.soilBot + 1.5);
    ctx.lineWidth = 3;
    ctx.strokeStyle = mix(c.raised, c.label, 0.18);
    ctx.stroke();
    const done = sea.done;
    const growth = (g) => `${g >= 0 ? '+' : ''}${g.toFixed(1)} cm`;
    const cards = [
      { title: 'tree A growth', frac: sea.growthA / L.growScale, value: done ? growth(sea.growthA) : '-', col: c.s3 },
      { title: 'fungus thread', frac: sea.net / L.netScale, value: done ? `${sea.net.toFixed(1)} cm` : '-', col: c.s2 },
      { title: 'leaf phosphorus', frac: sea.a.p / P_SCALE, value: done ? sea.a.p.toFixed(2) : '-', col: sea.a.p >= P_NEED ? c.good : c.warning },
      {
        title: this._linked ? 'tree B: in the net' : this._two ? 'tree B: alone' : 'tree B',
        frac: this._two ? sea.growthB / L.growScale : 0,
        value: this._two ? (done ? growth(sea.growthB) : '-') : 'none yet',
        small: !this._two,
        col: c.s5,
        // the trade at one root is settled; a second tree on the net is the
        // disputed half, so that card never wears the green badge
        tag: this._linked ? (done ? 'disputed' : 'a season')
          : this._two ? (done ? 'well shown' : 'a season') : 'one tree only',
        tagCol: done ? (this._linked ? c.warning : c.good) : c.labelMuted,
      },
    ];
    cards.forEach((o, i) => drawReadout(ctx, c, card(i), {
      tag: done ? 'well shown' : 'a season',
      tagCol: done ? c.good : c.labelMuted,
      ...o,
    }));
  }

  /** The hint, and then the verdict, in the sky above the trees. */
  _banner(ctx, c, t) {
    if (this.stage === S_LENS) return;
    if (!this._go) {
      const msg = this.stage === S_BREAK ? 'set sugar to none, then run'
        : this.stage === S_FAIR ? 'set a fair trade, then run'
        : !this._linked ? 'add a second tree to the net'
        : !this._label ? 'mark a carbon in tree A' : 'run a season';
      pill(ctx, c, msg, W / 2, 38, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      return;
    }
    if (this.stage === S_WEB) {
      const q = popAt(this.age, 0.2);
      pill(ctx, c, 'disputed: small, inconsistent', W / 2, 38, { bg: c.warning, size: 15, ...(q || {}) });
      return;
    }
    const v = this._sea.done ? this._verdict(this._sea) : null;
    if (v) pill(ctx, c, v.text, W / 2, 38, { bg: v.bg, size: 16, ...(popAt(this.age, 0.2) || {}) });
  }

  _verdict(sea) {
    if (this.mode !== 'on') return { text: 'no fungus on the root', bg: this.colors.warning };
    if (this.stage === S_BREAK) {
      return sea.net < 1 ? { text: 'the fungus starved: nothing back', bg: this.colors.bad }
        : { text: 'the thread is still there', bg: this.colors.warning };
    }
    if (this.stage === S_FAIR) {
      // the caption names the ratio the two readouts beneath it actually show,
      // rather than rounding every run above 2x up to "three times"
      const r = sea.growthB > 0.01 ? sea.growthA / sea.growthB : 0;
      return r > 1.2 ? { text: `tree A: ${r.toFixed(1)} times tree B`, bg: this.colors.good }
        : { text: 'no better than tree B', bg: this.colors.warning };
    }
    return null;
  }
}
