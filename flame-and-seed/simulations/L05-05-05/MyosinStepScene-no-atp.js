/**
 * MyosinStepScene-no-atp - blk-l05-05-05-s02 (observe) and -s03 (what-if). Ajji's
 * two sabotages: run yesterday's sprint from a bank with no branches, then cut the
 * coins to a muscle. Read what the bank can pay and how long the sprint lasts; run
 * the same sprint from the branched bank and compare; then watch 120 myosin heads
 * step, cut the supply, and try to push the locked fibre.
 *
 * Beats (splitSteps() counts 4 on s02, 3 on s03, so BEAT_MAPS carries both):
 *   0 Lens   - the two panels, and what each one enlarges or leaves out.
 *   1 Flat   - the unbranched bank: one free end, 0.5 glucose/s. Run the sprint.
 *   2 Branch - the same 60 beads branched: 200 free ends, 100 glucose/s. Compare.
 *   3 Muscle - coins flowing and heads stepping; cut the supply; try to relax.
 *   what-if: setup (predict first), run (the sabotage dial), nails (the two marks)
 *
 * Canvas: beads stream out of the bank into a running Kabir, and a field of small
 * heads walks its tracks; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, rr, font, alpha, mix, darken, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import {
  SPRINT, PAYS_MORE, Sprint, Fibre, bead, endsLabel, drawBank, drawFly, drawRateBars,
  drawStoreBar, drawFibreField, drawForceCard, drawRunner, drawRunLog,
} from './RigorKit.js';

const S_LENS = 0, S_FLAT = 1, S_BRANCH = 2, S_MUSCLE = 3;
const S_WSETUP = 4, S_WRUN = 5, S_WNAILS = 6;

const MAP_WHATIF = [
  [{ idx: S_WSETUP, dwellMs: null }],
  [{ idx: S_WRUN, dwellMs: null }],
  [{ idx: S_WNAILS, dwellMs: null }],
];

const DIAL = ['off', 'nobranch', 'noatp'];
const DIAL_LABEL = { off: 'Sabotage: OFF', nobranch: 'No branches: ON', noatp: 'No ATP: ON' };

/** The full-canvas layout, and the two half panels the what-if uses. */
const BIG = { x: 16, y: 44, w: 648, h: 462 };
const LEFT = { x: 16, y: 78, w: 316, h: 424 };
const RIGHT = { x: 348, y: 78, w: 316, h: 424 };
/** The same 120 heads, laid out for the big panel and for the half panel. */
const FIBRE_BIG = { rows: 5, per: 24 };
const FIBRE_HALF = { rows: 6, per: 20 };

export class MyosinStepSceneNoAtp extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  // The observe map is written out in full: tools/beat-check reads this literal.
  static BEAT_STEP_MAP = [
    [{ idx: S_LENS, dwellMs: null }],
    [{ idx: S_FLAT, dwellMs: null }],
    [{ idx: S_BRANCH, dwellMs: null }],
    [{ idx: S_MUSCLE, dwellMs: null }],
  ];
  static BEAT_MAPS = { 4: MyosinStepSceneNoAtp.BEAT_STEP_MAP, 3: MAP_WHATIF };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Two sabotages. A sprint against a bank of 60 glucose beads: with one free end the bank can pay half a glucose ' +
    'a second and the sprint is over in under two seconds, four strides; branched, 200 free ends pay 100 a second ' +
    'and the same 5 second sprint finishes exactly as the bank empties, two hundred times faster. Then a muscle: ' +
    'with coins flowing the heads step and the force meter fills; cut the supply and the force falls to nothing, ' +
    'but every head stays bound to the track, so pushing the muscle does not move it. That is rigor.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run the sprint' },
    { type: 'button', id: 'cut', label: 'Cut the ATP' },
    { type: 'button', id: 'relax', label: 'Try to relax' },
    { type: 'button', id: 'off', label: DIAL_LABEL.off, inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'nobranch', label: DIAL_LABEL.nobranch, inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'noatp', label: DIAL_LABEL.noatp, inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._sprint = new Sprint(SPRINT.ENDS_FLAT);
    this._fib = this._newFibre(S_LENS);
    this._log = [];
    this._compared = false;
    this._locked = false;
    this._shown = '';
  }

  /** A field of 120 heads, arranged for whichever panel this beat will draw. */
  _newFibre(stage = this.stage) {
    const big = stage === S_LENS || stage === S_MUSCLE || stage === S_FLAT || stage === S_BRANCH;
    return new Fibre(big ? FIBRE_BIG.rows : FIBRE_HALF.rows, big ? FIBRE_BIG.per : FIBRE_HALF.per);
  }

  // -- The Lens -----------------------------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * Math.PI * 2;
            bead(g, c, x + Math.cos(a) * 12, y + Math.sin(a) * 12, c.broth, 4.5);
          }
        },
        text: 'the sugar bank',
        sub: '21 of the 200 ends drawn',
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.s5; g.lineWidth = 3;
          g.beginPath(); g.moveTo(x - 20, y + 7); g.lineTo(x + 20, y + 7); g.stroke();
          for (const s of [-1, 1]) {
            g.beginPath(); g.arc(x + s * 11, y - 3, 5, 0, Math.PI * 2);
            g.fillStyle = c.meat; g.fill();
          }
        },
        text: 'a thousand heads, drawn small',
        sub: '120 of them, and a force meter',
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.s5; g.lineWidth = 3;
          g.beginPath(); g.moveTo(x - 20, y + 7); g.lineTo(x + 20, y + 7); g.stroke();
          g.beginPath(); g.arc(x, y - 5, 7, 0, Math.PI * 2);
          g.fillStyle = c.bad; g.fill();
          g.strokeStyle = c.bad; g.lineWidth = 3;
          g.beginPath(); g.arc(x, y + 4, 5, Math.PI * 0.1, Math.PI * 0.9); g.stroke();
        },
        text: 'rigor drawn as heads locked',
        sub: 'the same in every fibre',
      },
    ];
  }

  // -- Beats ---------------------------------------------------------------------------------

  enter(stage) {
    // The field of 120 heads is laid out for whichever panel this beat draws, so
    // it is rebuilt for every stage from the stage being entered. Reading
    // this.stage instead picks up the previous beat's panel - and at mount time,
    // before the host has named the first beat, there is no stage at all, which
    // left the big beats drawing the half-panel field.
    this._fib = this._newFibre(stage);
    if (stage === S_FLAT) { this._sprint = new Sprint(SPRINT.ENDS_FLAT); }
    else if (stage === S_BRANCH) { this._sprint = new Sprint(SPRINT.ENDS_BRANCHED); }
    else if (stage === S_MUSCLE) { this._sprint = new Sprint(SPRINT.ENDS_BRANCHED); }
    else if (stage === S_WSETUP) {
      this.mode = 'off';
      this._dialled = false;
      this._sprint = new Sprint(SPRINT.ENDS_BRANCHED);
      this._compared = false;
      this._locked = false;
      this._shown = '';
    } else if (stage === S_WRUN) {
      this._compared = false;
      this._locked = false;
      this._sprint = new Sprint(this.mode === 'nobranch' ? SPRINT.ENDS_FLAT : SPRINT.ENDS_BRANCHED);
      if (this.mode === 'noatp') this._fib.cutSupply();
    } else if (stage === S_WNAILS) {
      // The beat states two claims, so it shows them whatever the dial was left on:
      // a bank with no door, and a muscle whose coins have been cut.
      this._sprint = new Sprint(SPRINT.ENDS_FLAT);
      this._fib.cutSupply();
      this._locked = false;
    }
  }

  // -- Controls ------------------------------------------------------------------------------

  _bankBeats() { return this.stage === S_FLAT || this.stage === S_BRANCH; }
  _isDialBeat() { return this.stage === S_WRUN || this.stage === S_WNAILS; }
  _liveFibre() { return this.stage === S_MUSCLE || (this._isDialBeat() && this.mode === 'noatp'); }

  isControlHidden(id) {
    if (this.stage === S_LENS || this.stage === S_WSETUP) return true;
    if (this._isDialBeat()) return !DIAL.includes(id);
    if (this.stage === S_MUSCLE) return id !== 'cut' && id !== 'relax';
    return id !== 'run';
  }

  isControlDisabled(id) {
    if (id === 'run') return this._sprint.busy;
    // The till empties by itself after a contraction; that is not the cut the slide
    // asked for, so the button stays live until the learner has actually used it.
    if (id === 'cut') return this._fib.cut;
    if (id === 'relax') return this._fib.push > 0.05;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') {
      this._sprint.run();
    } else if (id === 'cut') {
      this._fib.cutSupply();
    } else if (id === 'relax') {
      this._fib.relax();
      if (this._fib.pushKind === 'locked' && !this._locked) {
        this._locked = true;
        this.celebrate(BIG.x + 324, 240, 30);
      }
    } else if (DIAL.includes(id)) {
      this.mode = id;
      this._dialled = true;
      this._compared = false;
      this._locked = false;
      this._sprint = new Sprint(id === 'nobranch' ? SPRINT.ENDS_FLAT : SPRINT.ENDS_BRANCHED);
      this._fib = this._newFibre();
      if (id === 'noatp') { this._fib.cutSupply(); this.celebrate(RIGHT.x + 158, 250, 26); }
      else if (id === 'nobranch') this._sprint.run();
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------------------

  update(d) {
    if (this._bankBeats() || (this._isDialBeat() && this.stage !== S_WSETUP)) {
      this._sprint.step(d, this._chest());
      this._note();
    }
    if (this._liveFibre()) this._fib.step(d);
    // The two settled readings the force meter reports. Quantised, so the text holds.
    const q = this._fib.force > 0.85 ? 'full' : this._fib.force < 0.06 ? 'none' : 'mid';
    if (q !== this._shown) this._shown = q;
  }

  /** The running record: one line per bank, the moment its sprint lands. */
  _note() {
    const s = this._sprint;
    if (!s.done || this._log.some((r) => r.branched === s.branched)) return;
    this._log.push({
      branched: s.branched,
      text: s.branched ? 'branched' : 'no branches',
      n: `${s.capacity}/s \u00b7 ${s.sprintS.toFixed(1)} s`,
    });
    this.requestUiUpdate?.();
    if (this._log.length === 2 && !this._compared) {
      this._compared = true;
      this.celebrate(BIG.x + 324, 250, 30);
    }
  }

  busy() {
    if (this._sprint.busy) return true;
    if (this._liveFibre()) return this._fib.busy;
    return false;
  }

  /** Where a paid bead is heading: the runner's chest. */
  _chest() {
    const box = this._liveFibre() && !this._bankBeats() ? RIGHT : (this._bankBeats() ? BIG : LEFT);
    const p = this._runner(box);
    return { x: p.x, y: p.y - 34 * p.s };
  }

  _runner(box) {
    const trackY = box.y + box.h - 26;
    const postX = box.x + box.w - 12;
    const x0 = box.x + 44, x1 = postX - 34;
    const s = box === BIG ? 0.85 : 0.42;
    return { x: x0 + this._sprint.x * (x1 - x0), y: trackY, s, trackY, x0, x1, postX };
  }

  // -- Drawing --------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LENS) {
      // The two panels are waiting behind the card. Nothing is drawn inside them:
      // the Lens card sits over that space, and text under it would be unreadable.
      drawShelf(ctx, c, 10, 670, 440);
      drawCard(ctx, c, LEFT.x, 78, LEFT.w, 300);
      drawCard(ctx, c, RIGHT.x, 78, RIGHT.w, 300);
      pill(ctx, c, 'the bank', LEFT.x + LEFT.w / 2, 116, { bg: c.s4, size: 15 });
      pill(ctx, c, 'the muscle', RIGHT.x + RIGHT.w / 2, 116, { bg: c.s4, size: 15 });
      return;
    }
    if (this.stage >= S_WSETUP) {
      this._drawBank(ctx, c, t, LEFT);
      this._drawMuscle(ctx, c, t, RIGHT);
      pill(ctx, c, 'the bank', LEFT.x + LEFT.w / 2, 68, { bg: c.s4, size: 15 });
      pill(ctx, c, 'the muscle', RIGHT.x + RIGHT.w / 2, 68, { bg: c.s4, size: 15 });
      this._drawDialStrip(ctx, c, t);
      return;
    }
    if (this.stage === S_MUSCLE) {
      this._drawMuscle(ctx, c, t, BIG);
      pill(ctx, c, 'the muscle', 16, 28, { bg: c.s4, size: 15, align: 'left' });
      return;
    }
    this._drawBank(ctx, c, t, BIG);
    pill(ctx, c, this._sprint.branched ? 'the sugar bank' : 'no branches', 16, 28,
      { bg: c.s4, size: 15, align: 'left' });
  }

  /** The what-if's top strip: the prediction question, the dial prompt, the two marks. */
  _drawDialStrip(ctx, c, t) {
    if (this.stage === S_WSETUP) {
      const p = popAt(this.age, 0.4);
      pill(ctx, c, 'predict first', W / 2, 28, { bg: c.warning, size: 15, ...(p ?? {}) });
      pill(ctx, c, 'no branches: how much slower?', LEFT.x + LEFT.w / 2, 500, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'no ATP: limp, or locked?', RIGHT.x + RIGHT.w / 2, 500, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (this.stage === S_WNAILS) {
      // Each mark names what the panel beneath it is actually showing, so the two
      // cannot disagree if the dial is still on OFF.
      if (!this._sprint.branched) {
        const a = popAt(this.age, 0.2);
        pill(ctx, c, 'a bank with no ends pays slowly', LEFT.x + LEFT.w / 2, 28, { bg: c.warning, size: 15, ...(a ?? {}) });
      }
      if (!this._fib.flowing) {
        const b = popAt(this.age, 0.5);
        pill(ctx, c, 'a coin to let go', RIGHT.x + RIGHT.w / 2, 28, { bg: c.accent, size: 15, ...(b ?? {}) });
      }
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', W / 2, 28, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- Panel 1: the bank -----------------------------------------------------------------------

  _drawBank(ctx, c, t, box, dim = 1) {
    const s = this._sprint;
    const big = box === BIG;
    const cx = box.x + (big ? 190 : box.w / 2);
    const bankY = box.y + (big ? 196 : 148);
    const rad = big ? 110 : 80;
    const r = this._runner(box);
    if (dim < 1) { ctx.save(); ctx.globalAlpha *= dim; }

    drawBank(ctx, c, s, cx, bankY, rad, t);
    drawFly(ctx, c, s, cx, bankY, rad, t);

    // The track, with a post at the far end so a full sprint reads as a finish.
    ctx.strokeStyle = darken(c.wood, 0.3);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(r.x0, r.trackY + 2);
    ctx.lineTo(r.postX, r.trackY + 2);
    ctx.stroke();
    ctx.strokeStyle = alpha(c.labelMuted, 0.5);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 9]);
    ctx.beginPath();
    ctx.moveTo(r.x0, r.trackY + 2);
    ctx.lineTo(r.x1, r.trackY + 2);
    ctx.stroke();
    ctx.setLineDash([]);
    rr(ctx, r.postX - 5, r.trackY - 40, 10, 40, 5);
    ctx.fillStyle = darken(c.wood, 0.3);
    ctx.fill();
    rr(ctx, r.postX - 5, r.trackY - 42, 10, 40, 5);
    ctx.fillStyle = c.wood;
    ctx.fill();
    if (s.done && s.sprintS >= SPRINT.FULL_S - 0.2) {
      pill(ctx, c, 'finished', box.x + 480, box.y + 292, { bg: c.good, size: 15 });
    }

    const full = s.sprintS >= SPRINT.FULL_S - 0.2;
    const stride = s.speed > 0.02 ? this.clock * 9 * Math.max(0.15, s.speed) : 0;
    drawRunner(ctx, c, r.x, r.y, r.s, stride, s.done ? (full ? 'proud' : 'oops') : 'proud', t);

    pill(ctx, c, endsLabel(s.ends), cx, box.y + (big ? 14 : 16),
      { bg: s.branched ? c.s3 : c.s6, size: 15 });
    this._bankResult(ctx, c, cx, box.y + (big ? 48 : 50), big);

    if (big) {
      drawRateBars(ctx, c, box.x + 330, box.y + 20, 300, s);
      drawStoreBar(ctx, c, box.x + 330, box.y + 158, 300, s);
      drawRunLog(ctx, c, box.x + 330, box.y + 192, 300, 'your runs', this._log);
      if (!s.done && !s.running) {
        pill(ctx, c, s.branched ? 'run it on the branched bank' : 'run the sprint',
          box.x + 480, box.y + 328, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      if (this._log.length === 2) {
        const p = popAt(this.age, 0.25);
        pill(ctx, c, `branched pays ${PAYS_MORE}x more`, cx, box.y + 330, { bg: c.good, size: 15, ...(p ?? {}) });
      }
    } else {
      drawRateBars(ctx, c, box.x + 8, box.y + 240, box.w - 16, s);
    }
    if (dim < 1) ctx.restore();
  }

  /** The two numbers the slide asks for, popping in when the run lands. */
  _bankResult(ctx, c, x, y, big) {
    const s = this._sprint;
    if (!s.done) return;
    const full = s.sprintS >= SPRINT.FULL_S - 0.2;
    const p = popAt(this.age, 0.2);
    pill(ctx, c, full ? 'sprint: 5.0 s' : `sprint: ${s.sprintS.toFixed(1)} s \u00b7 ${s.strides} strides`,
      x, y, { bg: full ? c.good : c.warning, size: 15, ...(p ?? {}) });
    if (big) {
      pill(ctx, c, full ? 'bank landed empty' : `bank still holds ${s.store} of ${SPRINT.BEADS}`,
        x, y + 32, { bg: c.labelMuted, size: 14 });
    }
  }

  // -- Panel 2: the muscle -----------------------------------------------------------------------

  _drawMuscle(ctx, c, t, box, dim = 1, o = {}) {
    const f = this._fib;
    const big = box === BIG;
    if (dim < 1) { ctx.save(); ctx.globalAlpha *= dim; }

    const field = drawFibreField(ctx, c, box, f, o);
    const y0 = field.y0;

    if (big) {
      drawForceCard(ctx, c, box.x + 20, box.y + 24, 250, 92, f);
      this._stuckCard(ctx, c, box.x + 284, box.y + 24, 186, 92, f);
      pill(ctx, c, this._supplyWord(f), box.x + box.w - 20, box.y + 26,
        { bg: f.flowing ? c.s3 : c.bad, size: 15, align: 'right' });
    } else {
      drawForceCard(ctx, c, box.x + 8, box.y + 16, box.w - 16, 92, f);
      pill(ctx, c, this._supplyWord(f), box.x + box.w / 2, box.y + 130,
        { bg: f.flowing ? c.s3 : c.bad, size: 15 });
    }

    // The two settled readings, and what the push found out.
    const rx = box.x + (big ? 145 : box.w / 2);
    const ry = box.y + (big ? 140 : 160);
    if (this._liveFibre()) {
      if (this._shown === 'full' && f.force > 0.85) pill(ctx, c, 'force: full', rx, ry, { bg: c.good, size: 15 });
      if (f.cut && this._shown === 'none' && f.force < 0.06) pill(ctx, c, 'force: gone', rx, ry, { bg: c.bad, size: 15 });
    }
    if (!f.cut && !f.flowing && f.till <= 0) {
      pill(ctx, c, 'the till is empty', box.x + box.w - 24, box.y + (big ? 66 : 130),
        { bg: c.warning, size: 14, align: 'right' });
    }
    if (f.cut && f.stuck === f.heads.length) {
      const p = popAt(this.age, 0.2);
      pill(ctx, c, big ? 'every head is still holding on' : 'every head locked',
        box.x + box.w / 2, box.y + box.h - (big ? 20 : 6), { bg: c.bad, size: 15, ...(p ?? {}) });
    }
    if (f.pushKind === 'locked') pill(ctx, c, 'it will not move', rx, ry + 32, { bg: c.warning, size: 15 });
    else if (f.pushKind === 'slack') pill(ctx, c, 'it lets go', rx, ry + 32, { bg: c.good, size: 15 });

    if (this.stage === S_MUSCLE && this._liveFibre()) {
      if (f.flowing) {
        pill(ctx, c, 'cut the ATP', box.x + box.w / 2, box.y + 186, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (f.push < 0.05) {
        pill(ctx, c, 'try to relax it', box.x + box.w / 2, box.y + 186, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
    }
    if (dim < 1) ctx.restore();
  }

  /** What the coin line is doing: still flowing, cut on purpose, or spent. */
  _supplyWord(f) {
    if (f.flowing) return 'coins flowing';
    return f.cut ? 'supply cut' : 'coins ran out';
  }

  _stuckCard(ctx, c, x, y, w, h, f) {
    drawCard(ctx, c, x, y, w, h);
    const bx = x + 14, bw = w - 28;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText('holding on', bx, y + 16);
    rr(ctx, bx, y + 28, bw, 18, 9);
    ctx.fillStyle = c.raised;
    ctx.fill();
    const k = f.stuck / f.heads.length;
    if (k > 0.01) {
      rr(ctx, bx, y + 28, Math.max(12, bw * k), 18, 9);
      ctx.fillStyle = mix(c.warning, c.bad, k);
      ctx.fill();
    }
    // Twelve pips, so the count is not only a bar.
    for (let i = 0; i < 12; i++) {
      const on = f.stuck > (i * f.heads.length) / 12;
      ctx.beginPath();
      ctx.arc(bx + 5 + i * 13, y + 66, 4, 0, Math.PI * 2);
      ctx.fillStyle = on ? c.bad : c.raised;
      ctx.fill();
    }
  }
}
