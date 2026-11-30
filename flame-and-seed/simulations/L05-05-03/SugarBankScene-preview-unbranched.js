/**
 * SugarBankScene-preview-unbranched - blk-l05-05-03-s05 (what-if). Kabir wants
 * to run the sprint on his unbranched deposit. Ajji tells him to wait. The dial
 * is locked on the setup beat, so the learner has to say how long the sprint
 * lasts before anything moves; then the dial turns, one long chain pays out at
 * one end while a branched granule pays out at ten, and the sim refuses the
 * rest of the preview: "held for the next lesson".
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup - Kabir at the dial, the two deposits side by side, and the
 *              "predict first" question. No controls at all; the learner taps
 *              one of three answers to commit.
 *   1 run   - the dial. OFF is one long unbranched chain with one end; ON is
 *              the branched granule with ten. The same five seconds of
 *              withdrawal on whichever, and the payout and the ends on the
 *              readouts.
 *   2 nails - the result stays and the dial is still live; the rate difference
 *              is marked, and the rest of the preview is held.
 *
 * Canvas: the same two deposits emptying in real time, bead by bead, because
 * the whole point is how long the sprint lasts. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, rr, alpha, pill, popAt } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Bank, drawBank, drawBead, drawClipper, drawStoreBar, drawPanel, drawBench, drawPhosphate,
  N_BEADS, ARMS, GLUCOSE_START,
} from './SugarBankKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** How long the preview runs, whichever deposit the dial is on. */
export const PREVIEW_S = 5.0;
/**
 * The two deposits side by side, the same hundred beads and nearly the same
 * drawn bead in each, so the comparison is fair. The chain folds into rows
 * because one long chain is a line; the granule is round because a granule is.
 */
const L_PANEL = { x: 18, y: 52, w: 312, h: 304 };
const R_PANEL = { x: 350, y: 52, w: 312, h: 304 };
const CHAIN_BOX = { x: 40, y: 100, w: 268, h: 200 };
const TREE_BOX = { x: 374, y: 92, w: 264, h: 200 };
const BAR_L = { x: L_PANEL.x + 16, y: 310, w: L_PANEL.w - 32, h: 12 };
const BAR_R = { x: R_PANEL.x + 16, y: 310, w: R_PANEL.w - 32, h: 12 };
const PAID_Y = 336;
const KABIR = { x: 68, y: 158, s: 0.46 };
const BENCH_Y = 380;
const ASK_Y = 406;
const READ_Y = 440;
const PICK_Y = 472;
const SUB_Y = 506;

/** What the learner can say about a sprint on one long chain. */
const PICKS = [
  { key: 'same', text: 'as long as branched' },
  { key: 'less', text: 'much less' },
  { key: 'more', text: 'longer, even' },
];

/** The truth the scene measures, once the dial has turned. */
const KEY = 'less';

export class SugarBankScenePreviewUnbranched extends StoryScene {
  static CONTINUOUS = false;        // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two glycogen deposits of a hundred beads each, emptying side by side. The branched one has ten free ends and ten ' +
    'end-clippers working at once, so in five seconds it pays out fifty beads and then stalls at its forks, with ' +
    'forty beads still stranded four beads short of every one. The unbranched one is a single long chain with one ' +
    'free end and no fork anywhere, so one clipper pays out about three beads a second and never has to stop: over ' +
    'the same five seconds it pays out fourteen, about a third as many. So a sprint on an unbranched deposit lasts a ' +
    'small fraction of one on a branched one. The rest of the preview is held for the next lesson, because the ' +
    'course only gets this far.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Branched deposit: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Branched deposit: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Preview again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._tree = new Bank(TREE_BOX, { r: 4.4, fill: 1, coins: 0 });
    this._chain = new Bank(CHAIN_BOX, { arms: 1, armLen: N_BEADS - 1, coreLen: 1, r: 4.2, fill: 1, coins: 0 });
    this._on = false;
    this._pick = null;
    this._pickedAt = 0;
    this._seen = false;
    this._pay = [];
    this._t = -1;
    this._ran = false;
    this._paid = { tree: 0, chain: 0 };
    this._holdAge = -1;
  }

  // -- Stage -------------------------------------------------------------------

  enter(stage) {
    this._on = stage !== S_SETUP;
    this.mode = this._on ? 'on' : 'off';
    this._pay.length = 0;
    this._t = -1;
    this._paid = { tree: 0, chain: 0 };
    this._holdAge = stage === S_NAILS ? 0 : -1;   // _pick and _seen are the learner's, and survive a beat change
    this._tree.setFill(1);
    this._chain.setFill(1);
    this._tree.coins = 0;
    this._chain.coins = 0;
    this._tree.glucose = GLUCOSE_START;
    this._chain.glucose = GLUCOSE_START;
    // the nails beat opens on the finished result, not on a fresh run
    if (stage === S_NAILS) this._settle();
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'off' || id === 'on') return this.stage === S_SETUP;
    if (id === 'again') return this.stage === S_SETUP;
    return true;
  }
  isControlDisabled(id) { return id === 'again' ? this._t >= 0 : false; }

  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    // turning the dial IS the run: the preview plays on whichever deposit the
    // learner has just chosen
    if (id === 'off' || id === 'on') { this.mode = id; this._on = id === 'on'; this._start(); }
    else if (id === 'again') this._start();
    this.requestUiUpdate?.();
  }

  _start() {
    this._t = 0;
    this._ran = false;
    this._paid = { tree: 0, chain: 0 };
    this._pay.length = 0;
    this._tree.setFill(1);
    this._chain.setFill(1);
    this._tree.coins = 0;
    this._chain.coins = 0;
    this.requestUiUpdate?.();
  }

  /**
   * Run the whole preview with no animation and leave the result on screen, so
   * the nails beat is the outcome rather than a replay. Both deposits are run
   * either way - the dial picks which one Kabir sprints on, not which one
   * happens, so the comparison on the panel is always the same measurement.
   */
  _settle() {
    const dt = 1 / 60;
    for (let i = 0; i < Math.round(PREVIEW_S / dt); i++) {
      this._tree.advance(dt, { withdraw: true, sink: { x: 352, y: 196 } });
      this._chain.advance(dt, { withdraw: true, sink: { x: 352, y: 196 } });
    }
    this._paid = { tree: N_BEADS - this._tree.total, chain: N_BEADS - this._chain.total };
    this._t = -1;
    this._ran = true;
    this._pay.length = 0;
    if (!this._seen && this._pick === KEY && this._on) {
      this._seen = true;
      this.celebrate(TREE_BOX.x + TREE_BOX.w / 2, 190, 28);
    }
  }

  /** A tap commits a prediction; a tap on the granule turns the dial. */
  pointerUp(p) {
    if (this.stage === S_SETUP) {
      const hit = this._pickAt(p);
      if (hit) { this._pick = hit; this._pickedAt = this.clock; this.requestUiUpdate?.(); }
      return;
    }
    if (this._t >= 0) return;
    if (this.stage === S_NAILS) return;
    if (p.x >= TREE_BOX.x - 20 && p.x <= TREE_BOX.x + TREE_BOX.w + 20
      && p.y >= TREE_BOX.y - 20 && p.y <= TREE_BOX.y + TREE_BOX.h + 20) {
      this._on = !this._on;
      this.mode = this._on ? 'on' : 'off';
    }
  }

  _pickAt(p) {
    if (Math.abs(p.y - PICK_Y) > 20) return null;
    let x = this._pickRowX();
    for (const pick of PICKS) {
      const w = 24 + pick.text.length * 15 * 0.55;
      if (p.x >= x - 8 && p.x <= x + w + 8) return pick.key;
      x += w + 12;
    }
    return null;
  }

  _pickRowX() { return 20 + (640 - this._pickRowW()) / 2; }
  _pickRowW() {
    const w = PICKS.reduce((n, p) => n + 24 + p.text.length * 15 * 0.55 + 6, 0);
    return w + 20;   // the marks, once the result is on screen
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    // the paid-out beads keep flying after the run is over, so this part has to
    // run every frame: leave it inside the guard and busy() never goes false
    for (const p of this._pay) p.u += d / 0.4;
    this._pay = this._pay.filter((p) => p.u < 1);
    if (this._holdAge >= 0) this._holdAge += d;
    if (this._t < 0) return;
    this._t += d;
    const t0 = this._tree.total, c0 = this._chain.total;
    this._tree.advance(d, { withdraw: true, sink: { x: 352, y: 196 } });
    this._chain.advance(d, { withdraw: true, sink: { x: 352, y: 196 } });
    this._paid.tree = N_BEADS - this._tree.total;
    this._paid.chain = N_BEADS - this._chain.total;
    // the clipper's output, from whichever deposit the dial is on
    const live = this._on ? this._tree : this._chain;
    const n = (this._on ? t0 - this._tree.total : c0 - this._chain.total);
    if (n > 0 && live.liveEnds > 0) {
      let tip = null;
      for (const a of live.arms_) if (a.len > live.limit) { tip = a.pts[a.len]; break; }
      for (let k = 0; k < Math.min(2, n) && this._pay.length < 2; k++) this._pay.push({ x: tip.x, y: tip.y, u: -k * 0.2 });
    }
    // the finding: the learner said "much less" and then turned the dial
    if (!this._seen && this._pick === KEY && this._on && this._t > 0.6) {
      this._seen = true;
      this.celebrate(TREE_BOX.x + TREE_BOX.w / 2, 190, 28);
    }
    if (this._t >= PREVIEW_S) { this._t = -1; this._ran = true; this.requestUiUpdate?.(); }
  }

  busy() { return this._t >= 0 || this._pay.length > 0; }

  // -- Draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, BENCH_Y);
    this._deposits(ctx, c, t);
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, this._mood(t), t);
    this._readouts(ctx, c, t);
    this._question(ctx, c, t);
  }

  _mood(t) {
    if (this.stage === S_SETUP) return 'think';
    if (this._seen) return 'proud';
    if (this._t >= 0) return 'think';
    return this._on ? 'oops' : 'think';
  }

  /** Both deposits, the live one ringed, and what each has paid out. */
  _deposits(ctx, c, t) {
    drawPanel(ctx, c, L_PANEL.x, L_PANEL.y, L_PANEL.w, L_PANEL.h, 'one long chain, one end');
    drawBank(ctx, c, this._chain, t, { faces: false });
    drawStoreBar(ctx, c, { box: BAR_L, frac: this._chain.frac });
    pill(ctx, c, `paid ${this._paid.chain} of ${N_BEADS}`, L_PANEL.x + L_PANEL.w / 2, PAID_Y, { bg: c.accent, size: 15 });

    drawPanel(ctx, c, R_PANEL.x, R_PANEL.y, R_PANEL.w, R_PANEL.h, 'branched, ten ends');
    drawBank(ctx, c, this._tree, t);
    drawStoreBar(ctx, c, { box: BAR_R, frac: this._tree.frac });
    pill(ctx, c, `paid ${this._paid.tree} of ${N_BEADS}`, R_PANEL.x + R_PANEL.w / 2, PAID_Y, { bg: c.broth, size: 15 });

    // the dial's position is on the apparatus: a dashed ring round the live one
    const live = this._on ? R_PANEL : L_PANEL;
    ctx.save();
    ctx.setLineDash([6, 6]);
    rr(ctx, live.x - 6, live.y - 8, live.w + 12, live.h + 16, 13);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'Kabir sprints on this', live.x + live.w / 2, live.y - 24, { bg: c.accent, size: 15 });

    // the end-clipper, working on whichever deposit the dial is on
    const bank = this._on ? this._tree : this._chain;
    const arm = bank.arms_.find((a) => a.len > bank.limit);
    if (arm && this._t >= 0) {
      const tip = arm.pts[arm.len];
      const prev = arm.pts[Math.max(0, arm.len - 1)];
      const L = Math.hypot(tip.x - prev.x, tip.y - prev.y) || 1;
      drawClipper(ctx, c, tip.x + ((tip.x - prev.x) / L) * 34, tip.y + ((tip.y - prev.y) / L) * 34, 0.9, t, {
        working: true, fits: true,
      });
    }
    // what the clipper has paid out, already tagged
    for (const p of this._pay) {
      const u = Math.max(0, p.u);
      const x = p.x + (352 - p.x) * u;
      const y = p.y + (196 - p.y) * u - Math.sin(u * Math.PI) * 24;
      const r = bank.r * 0.8 * (p.u < 0 ? 1 : 1 + 0.25 * (1 - u));
      drawBead(ctx, c, x, y, r, { rot: 0, detail: false });
      drawPhosphate(ctx, c, x, y, r);
    }
  }

  /** Ends, the multiple, and the preview's own clock. */
  _readouts(ctx, c, t) {
    let x = 20;
    const rows = [
      // the whole lesson in six words: one chain has one end, a granule has ten
      [`free ends: 1 vs ${ARMS}`, c.s4],
    ];
    if (this._t >= 0) {
      // a dot strip, not a live number: text that changes every frame reads as
      // two different labels in the same place
      for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.arc(x + i * 15, READ_Y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = (i + 0.5) / 10 <= this._t / PREVIEW_S ? c.accent : alpha(c.labelMuted, 0.35);
        ctx.fill();
      }
      x += 10 * 15 + 12;
    }
    for (const [txt, bg] of rows) x += pill(ctx, c, txt, x, READ_Y, { bg, size: 15, align: 'left' }).w + 10;
    pill(ctx, c, this._seen ? 'you said much less' : '100 beads each, drawn to fit', 660, READ_Y, {
      bg: this._seen ? c.good : c.labelMuted, size: this._seen ? 15 : 14, align: 'right',
    });
  }

  /** The predict-first question on setup; the result and the held note after. */
  _question(ctx, c, t) {
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict first: how long does the sprint last?', W / 2, ASK_Y, { bg: c.warning, size: 16 });
      this._pickRow(ctx, c, false, t);
      pill(ctx, c, 'the dial is locked until you say', W / 2, SUB_Y, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (this._t >= 0 || !this._ran) {
      pill(ctx, c, this._t >= 0
        ? (this._on ? 'the branched one, five seconds' : 'one chain, five seconds')
        : 'turn the dial: a sprint on this', W / 2, ASK_Y, {
        bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5),
      });
      this._pickRow(ctx, c, false, t);
      pill(ctx, c, 'five seconds of withdrawal, either way', W / 2, SUB_Y, { bg: c.labelMuted, size: 15 });
      return;
    }
    pill(ctx, c, this._on ? `branched: ${this._paid.tree} beads out in ${PREVIEW_S.toFixed(0)} s` : `one chain: ${this._paid.chain} beads out in ${PREVIEW_S.toFixed(0)} s`,
      W / 2, ASK_Y, { bg: this._on ? c.good : c.warning, size: 16 });
    this._pickRow(ctx, c, this._seen, t);
    const q = popAt(this._holdAge, 0.1);
    if (q) pill(ctx, c, 'the rest: held for the next lesson', W / 2, SUB_Y, { bg: c.s5, size: 15, ...q });
  }

  _pickRow(ctx, c, marked, t) {
    let x = this._pickRowX();
    const slot = (p) => 24 + p.text.length * 15 * 0.55 + (marked ? 26 : 0);
    for (const pick of PICKS) {
      const w = 24 + pick.text.length * 15 * 0.55;
      const mine = this._pick === pick.key;
      const p = mine ? popAt(this.clock - this._pickedAt, 0) : null;
      pill(ctx, c, pick.text, x, PICK_Y, {
        bg: mine ? (marked ? (pick.key === KEY ? c.good : c.bad) : c.accent) : c.labelMuted,
        size: 15, align: 'left', ...(p || {}),
      });
      if (marked) this._mark(ctx, c, x + w + 13, PICK_Y, pick.key === KEY);
      x += slot(pick) + 6;
    }
  }

  /** A tick on the answer the scene measured, a cross on the others. */
  _mark(ctx, c, x, y, ok) {
    ctx.beginPath();
    ctx.arc(x, y, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = ok ? c.good : c.bad;
    ctx.fill();
    ctx.beginPath();
    if (ok) {
      ctx.moveTo(x - 4, y + 0.5);
      ctx.lineTo(x - 1, y + 3.5);
      ctx.lineTo(x + 4.5, y - 3.5);
    } else {
      ctx.moveTo(x - 3.2, y - 3.2); ctx.lineTo(x + 3.2, y + 3.2);
      ctx.moveTo(x + 3.2, y - 3.2); ctx.lineTo(x - 3.2, y + 3.2);
    }
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}
