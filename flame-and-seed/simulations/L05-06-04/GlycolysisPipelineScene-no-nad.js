/**
 * GlycolysisPipelineScene (preset: no-nad) - blk-l05-06-04-s02 (observe) and
 * blk-l05-06-04-s03 (what-if). Glycolysis with nothing to empty its NAD+ into:
 * ten enzyme wheels in a row, a rack of buckets, and a till of ATP coins.
 *
 * Beats (splitSteps() counts 5 on s02, 3 on s03; two BEAT_MAPS):
 *   observe, s02
 *     0 The Lens  - the pipeline as before, plus a counter of empty and full
 *                    buckets. The emptying station is off-screen on purpose.
 *     1 Ten       - the learner sets the bucket count and feeds glucose in.
 *     2 The jam   - step six waits for an empty NAD+, the pile grows behind it
 *                    and the till drains. Tap the jammed wheel to name it.
 *     3 A hundred - the same jam, fifty glucoses later.
 *     4 Previews  - two cartoon panels: with air and with no air.
 *   what-if, s03
 *     0 Setup     - a fresh conveyor, ten empty buckets, the two predict chips.
 *                    Nothing has run yet: the answer is the learner's to give
 *                    before the dial appears. No controls on this beat.
 *     1 Run       - the dial: the emptying station OFF or ON.
 *     2 Nails     - the result held, with the two takeaway chips.
 *
 * Both maps open on the same stage, so the frame drawn in setup() is the frame
 * beat 0 draws on either slide.
 *
 * Canvas: a conveyor of sugar pieces, wheels that light as they turn, buckets
 * that fill and a pile that grows are all continuous motion. Labels are chips
 * only; the why is in the slide markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  rr, drawWall, drawShelf, drawCard, pill, popAt, font, mix, darken, drawLensCard,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Pipeline, LAY, PANEL_WHEEL_DX, PANEL_STATION_DX, PANEL_STEPS, STEP_NUM, FILL_WHEEL, TILL_START,
  drawRail, drawWheel, drawGlucose, drawTriose, drawPyruvate, drawPip, drawPipRack, drawCoin,
  drawTill, drawStation, pipGrid, rrPath,
} from './GlycolysisKit.js';

const S_LENS = 0, S_TEN = 1, S_JAM = 2, S_HUNDRED = 3, S_PANELS = 4;
const S_WF_RUN = 5, S_WF_NAILS = 6;

const MAP_OBSERVE = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TEN, dwellMs: null }],
  [{ idx: S_JAM, dwellMs: null }],
  [{ idx: S_HUNDRED, dwellMs: null }],
  [{ idx: S_PANELS, dwellMs: null }],
];

const MAP_WHATIF = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_WF_RUN, dwellMs: null }],
  [{ idx: S_WF_NAILS, dwellMs: null }],
];

/** What each bucket count costs the learner in screen time. */
const SETUP = {
  10: { feed: 20, stepS: 0.16, inS: 0.16, tillCap: 40 },
  100: { feed: 110, stepS: 0.05, inS: 0.05, tillCap: 140 },
};
const PREVIEW_CFG = { buckets: 6, feed: 10, stepS: 0.14, inS: 0.14, start: 0, tillCap: 40 };

/** The four rows of the numbers card, and where each one is written. */
const NUM_ROW_Y = [386, 424];
const NUM_ROWS = [
  { y: 0, label: 'glucose through', lx: 46, vx: 230, get: (f) => `${f.through}` },
  { y: 0, label: 'ATP earned', lx: 352, vx: 540, get: (f) => `${f.made} ATP` },
  { y: 1, label: 'jammed at', lx: 46, vx: 230, get: (f) => (f.jam >= 0 ? `step ${f.jamStep}` : 'no jam') },
  { y: 1, label: 'the till', lx: 352, vx: 540, get: (f) => `${f.start} \u2192 ${f.till}` },
];

export class GlycolysisPipelineSceneNoNad extends StoryScene {
  static CONTINUOUS = false;    // every run has an end; busy() covers it while it plays
  // The default map is the observe slide (s02, five beats); the what-if slide
  // (s03, three beats) comes in through BEAT_MAPS. Both open on S_LENS.
  static BEAT_STEP_MAP = MAP_OBSERVE;
  static BEAT_MAPS = { 5: MAP_OBSERVE, 3: MAP_WHATIF };
  static LENS_STAGE = -1;        // the Lens is drawn by hand, so the what-if map can leave it out
  static ARIA_LABEL =
    'Glycolysis with nothing to empty its NAD+ into. Ten enzyme wheels in a row: each glucose spends two ATP at ' +
    'steps one and three, splits into two three-carbon pieces at step four, fills two NAD+ into NADH at step six, ' +
    'and earns four ATP at steps seven and ten, so two net. With ten buckets, five glucoses get through, the sixth ' +
    'jams at step six waiting for an empty NAD+, the pieces pile up behind it, and the till drains from its high ' +
    'point of 30 back to 0 because every jammed glucose still costs two coins. With a hundred buckets the same jam ' +
    'happens fifty glucoses later, on the same step. Two preview panels: with air, something off-screen keeps ' +
    'emptying the buckets and the pipeline runs on; with no air it jams at step six within seconds.';

  static CONTROLS = [
    { type: 'select', id: 'buckets', label: 'NAD+ buckets:', options: [
      { value: '10', label: 'ten' }, { value: '100', label: 'a hundred' },
    ] },
    { type: 'button', id: 'run', label: 'Feed glucose' },
    { type: 'button', id: 'which', label: 'Which step jams?' },
    { type: 'button', id: 'open', label: 'Open the previews' },
    { type: 'button', id: 'off', label: 'Emptying station: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Emptying station: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._buckets = 10;
    this._flow = new Pipeline({ ...SETUP[10], buckets: 10, start: TILL_START });
    this._panelAir = new Pipeline({ ...PREVIEW_CFG, recycle: true });
    this._panelNoAir = new Pipeline(PREVIEW_CFG);
    this._mode = 'off';
    this._dialled = false;
    this._foundJam = false;
    this._previewsOpen = false;
    this._verdictAt = -1;     // seconds since the jam chip popped
    this._numsAt = -1;        // seconds since the run ended and the numbers filled in
    this._jamAt = -1;         // seconds since the run first jammed
    this._panelChip = -1;     // seconds since the preview panels landed their result
  }

  /** True when the host is playing the what-if slide (s03, three beats). */
  get _whatif() { return this.beatCount === 3; }

  /**
   * The stage both maps open on: apparatus only. On the observe map the
   * hand-drawn Lens card owns the whole frame, so the wheels stand unnumbered.
   * It has to read the same on either slide, because the frame drawn in setup()
   * lands here too and the checker groups it with beat 0 of whichever slide is
   * playing.
   */
  get _plain() { return this.stage === S_LENS; }

  // -- The Lens honesty card ------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 3, 12, 0, Math.PI * 2); g.fillStyle = darken(c.raised, 0.35); g.fill();
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fillStyle = c.raised; g.fill();
          g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fillStyle = darken(c.raised, 0.5); g.fill();
        },
        text: 'ten wheels in a row',
        sub: 'in life they float and bump',
      },
      {
        icon: (g, x, y) => {
          drawPip(g, c, x - 9, y - 10, 18, false);
          drawPip(g, c, x + 1, y - 10, 18, true);
        },
        text: 'one pip, one NAD+',
        sub: 'ten of them, or a hundred',
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.warning; g.lineWidth = 3; g.setLineDash([4, 4]);
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.stroke();
          g.setLineDash([]);
        },
        text: 'emptying station: off-screen',
        sub: 'and the two previews are cartoons',
      },
    ];
  }

  // -- Beats ----------------------------------------------------------------------

  /**
   * The host mounts the scene with setup() before it says which map is playing,
   * and setup() enters S_LENS, so by the time onBeatChange names the what-if map
   * the opening frame has already been built for the observe map. On s03 that
   * same stage is beat 0 and the learner is being asked to predict, so re-enter
   * it: the prediction frame has to open on a fresh conveyor rather than keep
   * the observe map's finished jam.
   */
  onBeatChange(beatIndex, beatCount) {
    const wasWhatif = this._whatif;
    super.onBeatChange(beatIndex, beatCount);
    if (!wasWhatif && this._whatif && this.stage === S_LENS) this._enterStage(S_LENS);
  }

  enter(stage) {
    if (stage === S_PANELS) {
      // The preview beat does not draw the bench, but the bucket count and the
      // rack behind it are numbers the learner has already read, so they are put
      // back to the default here too: stepping to this beat must not leave a
      // hundred-bucket run behind for whoever steps back through the slide.
      this._buckets = 10;
      this._flow = this._makeFlow(10, false);
      this._panelAir.reset();
      this._panelNoAir.reset();
      this._previewsOpen = false;
      this._panelChip = -1;
      return;
    }
    if (stage === S_WF_RUN || stage === S_WF_NAILS) {
      this._flow = this._makeFlow(10, this._mode === 'on');
      this._dialled = false;
      // the nails beat opens on the result it holds; the run beat waits for the
      // dial, so the learner commits to a world before anything moves
      if (stage === S_WF_NAILS) this._flow.runToEnd();
      this._verdictAt = -1;
      this._numsAt = stage === S_WF_NAILS ? 0 : -1;
      this._jamAt = -1;
      return;
    }
    const total = stage === S_HUNDRED ? 100 : 10;
    this._buckets = total;
    this._flow = this._makeFlow(total, false);
    // The what-if map opens on its prediction frame, so it opens on a fresh
    // conveyor: nothing run, no jam, till at its start. Auto-running here would
    // paint the answer (step 6 crossed, the pile up, the till empty) on the very
    // frame the slide is asking the learner to predict.
    if (!this._whatif && (stage === S_LENS || stage === S_JAM)) this._flow.runToEnd();
    this._verdictAt = -1;
    this._numsAt = stage === S_JAM ? 0 : -1;
    this._jamAt = stage === S_JAM ? 0 : -1;
    if (stage === S_JAM) this._foundJam = false;
    this.requestUiUpdate?.();
  }

  _makeFlow(nadTotal, recycle) {
    const base = nadTotal === 100 ? SETUP[100] : SETUP[10];
    return new Pipeline({
      ...base, buckets: nadTotal, recycle, start: TILL_START,
      tillCap: recycle ? Math.max(base.tillCap, 100) : base.tillCap,
    });
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (this._whatif) return !(this.stage === S_WF_RUN && (id === 'off' || id === 'on'));
    if (id === 'buckets') return !(this.stage === S_TEN || this.stage === S_HUNDRED);
    if (id === 'run') return !(this.stage === S_TEN || this.stage === S_JAM || this.stage === S_HUNDRED);
    if (id === 'which') return this.stage !== S_JAM || this._foundJam;
    if (id === 'open') return this.stage !== S_PANELS || this._previewsOpen;
    return true;
  }

  isControlDisabled(id) {
    if (this.stage === S_PANELS) return this._panelAir.busy || this._panelNoAir.busy;
    return (id === 'run' || id === 'off' || id === 'on') && this._flow.busy;
  }

  getControlValue(id) {
    return id === 'buckets' ? String(this._buckets) : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'buckets') {
      const total = Number(value) === 100 ? 100 : 10;
      if (total === this._buckets) return;
      this._buckets = total;
      this._flow = this._makeFlow(total, false);
      this._clearReadouts();
    } else if (id === 'run') {
      this._flow = this._makeFlow(this._buckets, this._whatif && this._mode === 'on');
      this._flow.begin();
      this._clearReadouts();
    } else if (id === 'which') {
      this._nameJam();
    } else if (id === 'open') {
      this._previewsOpen = true;
      this._panelAir.begin();
      this._panelNoAir.begin();
    } else if (id === 'off' || id === 'on') {
      this._mode = id;
      this._dialled = true;
      this._flow = this._makeFlow(10, id === 'on');
      this._flow.begin();
      this._clearReadouts();
    }
    this.requestUiUpdate?.();
  }

  _clearReadouts() {
    this._numsAt = -1;
    this._jamAt = -1;
    if (this.stage === S_JAM) this._foundJam = false;
  }

  /** The learner has found the step that jams. One confetti burst, once. */
  _nameJam() {
    if (this._foundJam) return;
    this._foundJam = true;
    this._verdictAt = 0;
    this.celebrate(LAY.wheelX[FILL_WHEEL], LAY.railY - 40, 30);
    this.requestUiUpdate?.();
  }

  // -- Pointer --------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_PANELS) {
      for (const card of LAY.panels) {
        if (p.x >= card.x && p.x <= card.x + card.w && p.y >= card.y && p.y <= card.y + card.h) {
          if (!this._previewsOpen) this.onControlChange('open');
          return;
        }
      }
      return;
    }
    if (this.stage !== S_JAM) return;
    for (let i = 0; i < 10; i++) {
      if (Math.hypot(p.x - LAY.wheelX[i], p.y - LAY.railY) <= 28) {
        if (i === FILL_WHEEL) this._nameJam();
        return;
      }
    }
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    if (this.stage === S_PANELS) {
      if (this._previewsOpen) {
        this._panelAir.advance(d);
        this._panelNoAir.advance(d);
        if (!this._panelAir.busy && !this._panelNoAir.busy && this._panelChip < 0) this._panelChip = 0;
      }
    } else if (this._flow.busy) {
      this._flow.advance(d);
      if (this._flow.jam >= 0 && this._jamAt < 0) this._jamAt = 0;
      if (!this._flow.busy && this._numsAt < 0) this._numsAt = 0;
    }
    for (const k of ['_verdictAt', '_numsAt', '_jamAt', '_panelChip']) {
      if (this[k] >= 0 && this[k] < 3) this[k] += d;
    }
  }

  busy() {
    if (this._verdictAt >= 0 && this._verdictAt < 1.2) return true;
    if (this._numsAt >= 0 && this._numsAt < 3) return true;
    if (this._jamAt >= 0 && this._jamAt < 1.2) return true;
    if (this._panelChip >= 0 && this._panelChip < 1.2) return true;
    if (this.stage === S_PANELS) return this._previewsOpen && (this._panelAir.busy || this._panelNoAir.busy);
    return this._flow.busy;
  }


  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_PANELS) this._drawPreviews(ctx, c, t);
    else this._drawBench(ctx, c, t);
    drawShelf(ctx, c, 8, 672, LAY.shelfY);
    if (this._whatif) {
      if (this.stage === S_LENS) drawKabir(ctx, c, 150, 496, 0.62, 'think', t);
      this._drawWhatif(ctx, c, t);
    } else {
      this._drawObserve(ctx, c, t);
      if (this.stage === S_LENS) {
        drawLensCard(ctx, c, { age: this.age, t, dim: true, rows: this.lensRows(c) });
      }
    }
  }

  // -- Beat 1 to 3: the pipeline, the rack of buckets and the till --------------------

  _drawBench(ctx, c, t) {
    const f = this._flow;
    drawRail(ctx, c, LAY.railY, 24, LAY.railX1);
    // the off-screen emptying station, up and to the right of the rail
    drawStation(ctx, c, LAY.station.x, LAY.station.y, LAY.station.r, t);
    pill(ctx, c, '?', LAY.station.x, LAY.station.y, { bg: c.warning, size: 15 });
    pill(ctx, c, 'off-screen station', 664, 34, { bg: c.warning, size: 14, align: 'right' });
    // the pile of pieces waiting behind step six
    if (f.waiting > 0 || f.stuck.length) {
      const k = LAY.tray;
      rrPath(ctx, k.x, k.y + 4, k.w, k.h, 9);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, k.x, k.y, k.w, k.h, 9);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.55);
      ctx.fill();
      for (let i = 0; i < f.stuck.length; i++) {
        const bob = Math.sin(t * 6 + i * 1.3) * 1.2;
        drawTriose(ctx, c, k.x + 16 + i * 28, k.y + 16 + bob, 0.95, { blocked: true });
      }
      const extra = Math.min(f.waiting - f.stuck.length, 18);
      for (let i = 0; i < extra; i++) {
        ctx.beginPath();
        ctx.arc(k.x + 12 + (i % 9) * 15, k.y + 34, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = darken(c.bad, 0.25);
        ctx.fill();
      }
    }
    pill(ctx, c, 'glucose in', 30, 72, { bg: c.broth, size: 14, align: 'left' });
    // the conveyor. On the Lens beat the wheels stand unnumbered, so the card's
    // own badge never lands on a step plate
    for (let i = 0; i < 10; i++) {
      drawWheel(ctx, c, LAY.wheelX[i], LAY.railY, LAY.wheelR, this._plain ? null : STEP_NUM[i],
        this._wheelState(i), t);
    }
    for (const m of f.motes) {
      const u = Math.min(1, m.u);
      const x = LAY.wheelX[m.s] - (1 - u) * 42;
      const bob = Math.sin(t * 3 + m.ph) * 1.4;
      const y = LAY.railY + (m.c === 6 ? bob : (m.lane === 0 ? -13 : 13) + bob);
      if (m.c === 6) drawGlucose(ctx, c, x, y, 0.95);
      else drawTriose(ctx, c, x, y, 0.92);
    }
    // the hand-off stream, only while something off-screen empties the buckets
    if (f.recycle) {
      const ax = LAY.wheelX[FILL_WHEEL];
      const ay = LAY.railY - 18;
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.5 + i / 4) % 1;
        ctx.beginPath();
        ctx.arc(ax + (LAY.station.x - ax) * u, ay + (LAY.station.y - ay) * u, 5, 0, Math.PI * 2);
        ctx.fillStyle = c.s4;
        ctx.fill();
      }
    }
    // pyruvate riding off the end of the rail
    if (f.throughPieces > 0) {
      const n = Math.min(3, f.throughPieces);
      for (let i = 0; i < n; i++) drawPyruvate(ctx, c, LAY.outX[i], LAY.railY, 0.85, { alpha: 1 - i * 0.25 });
    }
    // the cards
    drawCard(ctx, c, LAY.rack.x, LAY.rack.y, LAY.rack.w, LAY.rack.h);
    drawCard(ctx, c, LAY.till.x, LAY.till.y, LAY.till.w, LAY.till.h);
    this._drawRack(ctx, c);
    drawTill(ctx, c, LAY.till, f.till, f.tillCap);
  }

  _drawRack(ctx, c) {
    const f = this._flow;
    const g = pipGrid(f.buckets);
    const gw = g.cols * g.pitch - (g.pitch - g.size);
    const gh = g.rows * g.pitch - (g.pitch - g.size);
    const gx = LAY.rack.x + (LAY.rack.w - gw) / 2;
    const gy = LAY.rack.y + 48;
    drawPipRack(ctx, c, gx, gy, f.buckets, f.full);
    // the one title that is safe under the Lens card: it sits left of the card
    pill(ctx, c, 'buckets', LAY.rack.x + 16, LAY.rack.y + 22, { bg: c.s1, size: 15, align: 'left' });
    // The Lens card owns this frame on the observe map, so the key and the
    // count stay off it. The what-if map opens on the same stage and has no
    // Lens card, and the learner is being asked to read the rack there, so on
    // that map both stay on.
    if (this._plain && !this._whatif) return;
    // the count the slide asks the learner to watch, in the same form the s04
    // board's header uses. The total is already on the NAD+ buckets pill above.
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`empty ${f.empty} / full ${f.full}`, LAY.rack.x + LAY.rack.w - 16, LAY.rack.y + 22);
    pill(ctx, c, 'the till', LAY.till.x + 16, LAY.till.y + 22, { bg: c.s5, size: 15, align: 'left' });
    const ly = gy + gh + 6;
    drawPip(ctx, c, LAY.rack.x + 22, ly, 14, false);
    drawPip(ctx, c, LAY.rack.x + 108, ly, 14, true);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('empty', LAY.rack.x + 42, ly + 8);
    ctx.fillText('full: NADH', LAY.rack.x + 128, ly + 8);
  }

  _wheelState(i) {
    const f = this._flow;
    if (i === FILL_WHEEL && this._foundJam) return 'tagged';
    if (i === FILL_WHEEL && (f.jam >= 0 || f.empty <= 0)) return 'blocked';
    for (const m of f.motes) if (m.s === i && m.u > 0.7) return 'busy';
    return 'idle';
  }

  /** The numbers card. Its four rows are each written once, as the run lands. */
  _drawNumbers(ctx, c, from) {
    const f = this._flow;
    drawCard(ctx, c, LAY.nums.x, LAY.nums.y, LAY.nums.w, LAY.nums.h);
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const row of NUM_ROWS) {
      const y = NUM_ROW_Y[row.y];
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(row.label, row.lx, y);
      const at = this._numsAt >= 0 ? this._numsAt - from - row.y * 0.18 : -1;
      const q = at >= 0 ? popAt(at, 0) : null;
      if (!q) continue;
      ctx.save();
      ctx.font = font(c, 800, Math.round(16 * (q.scale ?? 1)), true);
      ctx.fillStyle = c.label;
      ctx.fillText(row.get(f), row.vx, y);
      ctx.restore();
    }
  }

  // -- The observe slide (s02) --------------------------------------------------------

  _drawObserve(ctx, c, t) {
    const f = this._flow;
    const stage = this.stage;
    if (stage === S_PANELS) {
      // the preview beat owns the whole frame: only its own hint and verdict
      if (!this._previewsOpen) {
        pill(ctx, c, 'open the two previews', 340, LAY.hintY,
          { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (this._panelChip >= 0) {
        const q = popAt(this._panelChip, 0.2);
        pill(ctx, c, 'only the air panel keeps running', 340, LAY.resultY, { bg: c.good, size: 16, ...q });
      }
      return;
    }
    pill(ctx, c, `NAD+ buckets: ${f.buckets}`, 18, LAY.headY, { bg: c.s1, size: 15, align: 'left' });
    if (stage === S_HUNDRED) {
      pill(ctx, c, '3x faster on screen', 200, LAY.headY, { bg: c.warning, size: 14, align: 'left' });
    }
    if (this._plain) return;
    this._drawNumbers(ctx, c, 0.15);
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (stage === S_TEN && !f.busy && this._numsAt < 0) {
      pill(ctx, c, 'press Feed glucose', 340, LAY.hintY, { bg: c.accent, size: 15, scale: pulse });
    } else if (stage === S_JAM && !this._foundJam) {
      pill(ctx, c, 'tap the jammed wheel', 340, LAY.hintY, { bg: c.accent, size: 15, scale: pulse });
    } else if (stage === S_HUNDRED && this._numsAt < 0) {
      pill(ctx, c, 'feed a hundred glucoses', 340, LAY.hintY, { bg: c.accent, size: 15, scale: pulse });
    }
    if (stage === S_JAM && this._foundJam) {
      const q = this._verdictAt >= 0 ? popAt(this._verdictAt, 0) : null;
      if (q) {
        pill(ctx, c, 'step 6: no empty NAD+', 340, LAY.resultY, { bg: c.good, size: 16, ...q });
        pill(ctx, c, 'the pile waits here', 346, 69, { bg: c.warning, size: 14, align: 'left' });
      }
    }
    if (stage === S_HUNDRED && this._numsAt >= 0) {
      const q = popAt(this._numsAt, 0.5);
      if (q) pill(ctx, c, 'same jam, fifty glucoses later', 340, LAY.resultY, { bg: c.warning, size: 15, ...q });
    }
    if (stage === S_TEN && this._numsAt >= 0) {
      const q = popAt(this._numsAt, 0.5);
      if (q) pill(ctx, c, 'the till is losing coins', 340, LAY.resultY, { bg: c.bad, size: 15, ...q });
    }
  }

  // -- Beat 4: the two cartoon previews -----------------------------------------------

  _drawPreviews(ctx, c, t) {
    pill(ctx, c, 'the two previews', 18, LAY.headY, { bg: c.s5, size: 15, align: 'left' });
    LAY.panels.forEach((card, i) => {
      const air = i === 0;
      const pipe = air ? this._panelAir : this._panelNoAir;
      drawCard(ctx, c, card.x, card.y, card.w, card.h);
      this._drawPanel(ctx, c, t, card, pipe, air);
      if (!this._previewsOpen) {
        // the lid: drawn only while the panel is shut, never faded out, and the
        // title goes on top of it so the two panels stay tellable apart
        rr(ctx, card.x + 12, LAY.panel.lidY, card.w - 24, LAY.panel.lidH, 11);
        ctx.fillStyle = mix(c.bgDeep, c.raised, 0.6);
        ctx.fill();
        pill(ctx, c, '?', card.x + card.w / 2, 250, { bg: c.s5, size: 26 });
        pill(ctx, c, 'open this one', card.x + card.w / 2, 350,
          { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      pill(ctx, c, air ? 'with air' : 'no air', card.x + card.w / 2, LAY.panel.titleY,
        { bg: air ? c.good : c.warning, size: 16 });
    });
  }

  _drawPanel(ctx, c, t, card, pipe, air) {
    const p = LAY.panel;
    drawRail(ctx, c, p.railY, card.x + 14, card.x + 300);
    if (air) {
      drawStation(ctx, c, card.x + PANEL_STATION_DX, p.railY, 14, t);
      pill(ctx, c, '?', card.x + PANEL_STATION_DX, p.railY, { bg: c.warning, size: 14 });
    }
    for (let i = 0; i < PANEL_STEPS.length; i++) {
      const w = PANEL_STEPS[i];
      let state = 'idle';
      if (w === FILL_WHEEL && pipe.waiting > 0) state = 'blocked';
      for (const m of pipe.motes) if (m.s === w && m.u > 0.7) state = 'busy';
      drawWheel(ctx, c, card.x + PANEL_WHEEL_DX[i], p.railY, p.wheelR, STEP_NUM[w], state, t);
    }
    for (const m of pipe.motes) {
      const u = Math.min(1, m.u);
      const x = card.x + PANEL_WHEEL_DX[PANEL_STEPS.indexOf(m.s)] - (1 - u) * 36;
      const bob = Math.sin(t * 3 + m.ph) * 1.2;
      const y = p.railY + (m.c === 6 ? bob : (m.lane === 0 ? -11 : 11) + bob);
      if (m.c === 6) drawGlucose(ctx, c, x, y, 0.68);
      else drawTriose(ctx, c, x, y, 0.66);
    }
    // while the lid is down the panel shows nothing under it: a faded occluder
    // would still swallow everything drawn through the lane
    if (!this._previewsOpen) return;
    for (let i = 0; i < 6; i++) drawPip(ctx, c, card.x + 40 + i * 22, p.pipsY, 14, i < pipe.full);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('six buckets', card.x + 40, p.pipsY + 28);
    // one coin for every four ATP, so the two panels' totals read apart
    for (let i = 0; i < Math.min(4, Math.floor(pipe.made / 4)); i++) {
      drawCoin(ctx, c, card.x + 60 + i * 34, p.coinsY, 8);
    }
    ctx.textAlign = 'center';
    ctx.fillText('ATP coins earned', card.x + card.w / 2, p.coinsY + 24);
    if (!pipe.busy && this._panelChip >= 0) {
      const q = popAt(this._panelChip, 0.05);
      pill(ctx, c, air ? 'no jam: it runs on' : 'jams at step 6', card.x + card.w / 2, 402,
        { bg: air ? c.good : c.bad, size: 15, ...(q || {}) });
    }
  }

  // -- The what-if slide (s03): Kabir, the prediction, the dial, the nails ---------------

  _drawWhatif(ctx, c, t) {
    const stage = this.stage;
    const on = this._mode === 'on';
    pill(ctx, c, 'NAD+ buckets: 10', 18, LAY.headY, { bg: c.s1, size: 15, align: 'left' });
    if (stage === S_LENS) {
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'predict: which step jams?', 420, 396, { bg: c.warning, size: 16, ...q });
      const r = popAt(this.age, 1.1);
      if (r) pill(ctx, c, 'predict: any more ATP after?', 420, 442, { bg: c.warning, size: 16, ...r });
      return;
    }
    // the chips live in the hint and result lanes, clear of the numbers card
    this._drawNumbers(ctx, c, 0.3);
    if (stage === S_WF_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 340, LAY.hintY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (stage === S_WF_RUN) {
      pill(ctx, c, on ? 'the buckets empty off-screen' : 'nothing empties the buckets', 340, LAY.resultY,
        { bg: on ? c.good : c.warning, size: 15 });
      return;
    }
    pill(ctx, c, on ? 'with air, the power plant' : 'without air, the cell improvises', 340, LAY.hintY,
      { bg: c.s5, size: 15 });
    const q = this._numsAt >= 0 ? popAt(this._numsAt, 0.2) : null;
    if (q) pill(ctx, c, on ? 'no jam: 20 glucose through' : 'jams at step 6', 340, LAY.resultY,
      { bg: on ? c.good : c.bad, size: 16, ...q });
  }
}
