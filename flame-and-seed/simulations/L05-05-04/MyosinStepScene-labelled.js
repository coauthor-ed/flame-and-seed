/**
 * MyosinStepScene-labelled - blk-l05-05-04-s04 (explain). The same head and the
 * same track, one paragraph at a time: the parts named, then all five steps in
 * order; the coin's energy shown as strain going into the fold and coming out
 * as a pull; the split and the release set against each other; the whole cycle
 * at full speed; and the same walking trick in three other places.
 *
 * Beats (splitSteps() counts 6; the slide's five bullets are ONE beat):
 *   0 Parts   - the head, its neck and the track named, with a coin: "1 coin,
 *               1 step". Control: none; the legend is the reading.
 *   1 Cycle   - the five bullets. The learner steps through the cycle; each
 *               step's name pops in as a chip, and the pull fires the confetti.
 *   2 Strain  - the coin is spent on a shape change, and the shape change is
 *               coupled to the pull: the strain meter fills at the cock and
 *               empties at the pull. The cycle runs itself.
 *   3 Release - "notice what pulls". A dial picks the split or the release and
 *               the scene marks which one actually pulls.
 *   4 One coin- the bold summary, the whole cycle at full speed, one chip per
 *               step, and the landing: a coin moves a leg.
 *   5 Elsewhere - the same trick elsewhere: a vesicle on its track, two copied
 *               tapes pulled apart, a beating sperm tail.
 *
 * Canvas: the working stroke and the track sliding are continuous motion.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawCard, pill, popAt, leader, mix, ellipse, darken, lighten } from '../shared/StoryKit.js';
import {
  Myosin, STEPS, drawCellBack, drawRig, drawStepRow, hitStepRow, drawCoin,
  coinCol, headCol, ANCHOR, RAIL_Y, BEAD_R,
} from './MyosinKit.js';

const S_PARTS = 0, S_CYCLE = 1, S_STRAIN = 2, S_RELEASE = 3, S_ONECOIN = 4, S_ELSE = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_PARTS, dwellMs: null }],
  [{ idx: S_CYCLE, dwellMs: null }],
  [{ idx: S_STRAIN, dwellMs: null }],
  [{ idx: S_RELEASE, dwellMs: null }],
  [{ idx: S_ONECOIN, dwellMs: null }],
  [{ idx: S_ELSE, dwellMs: null }],
];

const CHIPS_Y = 372;
const ROW_Y = 404;
const TAKE_Y = 446;
const METER = { x: 112, y: 372, w: 300, h: 16 };
const HINT = { x: 520, y: 196 };
/** A cycle that plays itself, this long, then waits to be run again. */
const AUTO_COINS = 2;
const PANEL = { y: 358, w: 192, h: 142, xs: [24, 244, 464] };

export class MyosinStepSceneLabelled extends StoryScene {
  static CONTINUOUS = false;    // a cycle, a step or a settle: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One myosin head hanging from a filament above a track of actin beads. One cycle costs one coin and moves the ' +
    'head one step, about six nanometres along the track. The five steps: ATP fits the pocket and the bent head ' +
    'lets go of the track; the coin splits into ADP and phosphate, which the head keeps, and the head cocks into a ' +
    'strained shape like a drawn bow; the cocked head binds the track further along; the phosphate leaves, the ' +
    'strain relaxes and the head snaps forward, dragging the track with it in a pull of about four piconewtons; the ' +
    'ADP leaves and the head holds fast to the track until the next coin. The strain meter shows the fold filling ' +
    'with strain at the cock and emptying at the pull. Of the two candidate moments, the split does not pull - the ' +
    'head is off the track and nothing can be pulled - while the release of the phosphate does. The same walking trick ' +
    'carries a vesicle along a track, pulls two copied tapes apart and beats a sperm tail.';

  static CONTROLS = [
    { type: 'button', id: 'next', label: 'Next step' },
    { type: 'select', id: 'which', label: 'The pull happens:', options: [
      { value: 'split', label: 'when it splits' }, { value: 'release', label: 'when the phosphate leaves' },
    ] },
    { type: 'button', id: 'again', label: 'One coin, full speed' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new Myosin();
    this._step = 0;
    this._which = 'split';
    this._pullAge = -1;
    this._runFrom = 0;
    this._rowBoxes = [];
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    const m = this._m;
    m.reset();
    m.rate = 1;
    this._pullAge = -1;
    this._runFrom = 0;
    // The step row's hit boxes are built by draw() on the step-through beat and
    // used by pointerUp there. Leaving them behind means a beat reached by
    // stepping forward still holds the row the learner tapped two beats ago.
    this._rowBoxes = [];
    if (stage === S_PARTS) {
      this._step = 0;
      m.at(4, 0.6);
    } else if (stage === S_CYCLE) {
      this._step = 0;
      m.at(0, 0.75);
    } else if (stage === S_STRAIN) {
      this._play(0.85);
    } else if (stage === S_RELEASE) {
      m.at(this._which === 'split' ? 1 : 3, 0.7);
    } else if (stage === S_ONECOIN) {
      this._step = 0;
      m.at(0, 0.2);
    } else if (stage === S_ELSE) {
      this._play(0.9);
    }
    this.requestUiUpdate?.();
  }

  _play(rate) {
    const m = this._m;
    m.rate = rate;
    m.supply = true;
    m.run();
    this._runFrom = m.coins;
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'next') return this.stage !== S_CYCLE;
    if (id === 'which') return this.stage !== S_RELEASE;
    if (id === 'again') return this.stage !== S_ONECOIN;
    return true;
  }

  isControlDisabled(id) { return id === 'again' && this._m.busy; }

  getControlValue(id) { return id === 'which' ? this._which : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const m = this._m;
    if (id === 'next') {
      this._step = (this._step + 1) % STEPS.length;
      m.at(this._step, 0.75);
    } else if (id === 'which') {
      this._which = value;
      m.at(value === 'split' ? 1 : 3, 0.7);
    } else if (id === 'again') {
      this._step = 0;
      this._play(1.35);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_CYCLE) {
      const i = hitStepRow(this._rowBoxes, p);
      if (i >= 0) { this._step = i; this._m.at(i, 0.75); this.requestUiUpdate?.(); }
    }
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    const m = this._m;
    if (m.busy) {
      m.advance(d);
      m.advanceFly(d);
      if (m.event === 'pull' && this._pullAge < 0) {
        this._pullAge = 0;
        if (this.stage === S_CYCLE || this.stage === S_ONECOIN) this.celebrate(ANCHOR.x + 40, 230, 28);
      }
      if ((this.stage === S_STRAIN || this.stage === S_ELSE || this.stage === S_ONECOIN)
        && m.event === 'hold' && m.coins - this._runFrom >= AUTO_COINS) {
        m.frozen = true;
        this.requestUiUpdate?.();
      }
    }
    if (this._pullAge >= 0 && this._pullAge < 1.6) this._pullAge += d;
  }

  busy() { return this._m.busy || (this._pullAge >= 0 && this._pullAge < 1.6); }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawCellBack(ctx, c, t);
    drawRig(ctx, c, this._m, { t, drag: true, flow: this._m.railMoving });
    if (this.stage === S_RELEASE) this._mark(ctx, c);
    this._chips(ctx, c, t);
    if (this.stage === S_PARTS) this._legend(ctx, c);
    if (this.stage === S_STRAIN) this._meter(ctx, c);
    if (this.stage === S_ELSE) this._elsewhere(ctx, c, t);
    else if (this.stage === S_CYCLE || this.stage === S_ONECOIN) {
      this._rowBoxes = drawStepRow(ctx, c, ROW_Y, { i: this._step });
    }
  }

  /** The chips that name this beat. */
  _chips(ctx, c, t) {
    const st = this.stage;
    const m = this._m;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (st === S_PARTS) {
      const p = m.pose();
      // the three parts, stacked so the leaders fan out and never cross
      pill(ctx, c, 'its neck', 24, 198, { bg: c.s5, size: 15, align: 'left' });
      leader(ctx, 108, 198, 282, 178, c.s5, 0.6);
      pill(ctx, c, 'the head', 24, 238, { bg: c.s4, size: 15, align: 'left' });
      leader(ctx, 108, 238, p.headX - 34, p.headY, c.s4, 0.6);
      pill(ctx, c, 'the track', 24, 278, { bg: c.s7, size: 15, align: 'left' });
      leader(ctx, 100, 278, 150, RAIL_Y - 22, c.s7, 0.6);
      pill(ctx, c, '1 coin, 1 step', 512, 100, { bg: c.s2, size: 16 });
    }
    if (st === S_CYCLE) {
      const s = STEPS[this._step];
      const sp = pill(ctx, c, s.full, 480, 40, { bg: c.accent, size: 15 });
      leader(ctx, sp.x0, 40, m.pose().headX + 26, m.pose().headY - 28, c.accent, 0.5);
      let x = 24;
      const chain = (txt, bg) => { x += pill(ctx, c, txt, x, CHIPS_Y, { bg, size: 15, align: 'left' }).w + 10; };
      chain(s.shape === 'cocked' ? 'shape: cocked' : `shape: ${s.shape}`, s.shape === 'cocked' ? c.warning : c.labelMuted);
      chain(m.gripPose ? 'holding the track' : 'off the track', m.gripPose ? c.good : c.labelMuted);
      chain(pocketLabel(m.pocket), c.s2);
      pill(ctx, c, `step ${this._step + 1} of 5`, 512, TAKE_Y, { bg: c.accent, size: 15 });
    }
    if (st === S_STRAIN) {
      pill(ctx, c, 'the coin buys a shape change', 340, TAKE_Y, { bg: c.accent, size: 16 });
      if (!m.busy) pill(ctx, c, 'run it again', HINT.x, HINT.y, { bg: c.accent, size: 15, scale: pulse });
    }
    if (st === S_RELEASE) {
      const split = this._which === 'split';
      pill(ctx, c, split ? 'the split: no pull here' : 'the release: the pull is here',
        340, 396, { bg: split ? c.bad : c.good, size: 16 });
      pill(ctx, c, split ? 'the head is off the track' : 'the head snaps forward', 340, 440,
        { bg: c.labelMuted, size: 15 });
    }
    if (st === S_ONECOIN) {
      const q = this._pullAge >= 0 ? popAt(this._pullAge, 0) : null;
      if (q) pill(ctx, c, 'a coin moves a leg', 340, TAKE_Y, { bg: c.good, size: 17, ...q });
      if (!m.busy) pill(ctx, c, 'one coin, full speed', HINT.x, HINT.y, { bg: c.accent, size: 15, scale: pulse });
    }
    if (st === S_ELSE) {
      pill(ctx, c, 'the same walking trick', 500, 40, { bg: c.accent, size: 16 });
    }
  }

  /**
   * Beat 3: a mark on the rig for the moment the learner picked. Splitting
   * leaves a gap between the head and the track; the release drags the track.
   */
  _mark(ctx, c) {
    const m = this._m;
    const p = m.pose();
    const grip = m.beadUnder(p.tipX);
    if (this._which === 'split') {
      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.tipX, p.tipY + 6);
      ctx.lineTo(p.tipX, RAIL_Y - BEAD_R - 4);
      ctx.stroke();
      ctx.setLineDash([]);
      const y = (p.tipY + RAIL_Y) / 2;
      ctx.beginPath();
      ctx.moveTo(p.tipX - 8, y - 8); ctx.lineTo(p.tipX + 8, y + 8);
      ctx.moveTo(p.tipX + 8, y - 8); ctx.lineTo(p.tipX - 8, y + 8);
      ctx.strokeStyle = c.bad; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = 0.9;
      for (let k = 0; k < 3; k++) {
        const x = grip.x - 32 - k * 14;
        ctx.beginPath();
        ctx.moveTo(x, RAIL_Y - 14 + k * 6); ctx.lineTo(x - 17, RAIL_Y - 14 + k * 6);
        ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** Beat 0: a big coin and the rule it buys. */
  _legend(ctx, c) {
    drawCard(ctx, c, 24, 372, 632, 112);
    drawCoin(ctx, c, 74, 420, 26, 3);
    pill(ctx, c, 'ATP', 74, 460, { bg: coinCol(c), size: 15 });
    let x = 130;
    x += pill(ctx, c, 'bends the head', x, 408, { bg: c.s4, size: 15, align: 'left' }).w + 10;
    x += pill(ctx, c, 'one step along', x, 408, { bg: c.s7, size: 15, align: 'left' }).w + 10;
    pill(ctx, c, '4 pN at the pull', 620, 408, { bg: c.good, size: 15, align: 'right' });
    pill(ctx, c, 'one coin, one step, 6 nm', 340, 452, { bg: c.labelMuted, size: 15 });
  }

  /** Beat 2: the strain meter - it fills at the cock and empties at the pull. */
  _meter(ctx, c) {
    const s = this._m.strainPose ?? 0;
    pill(ctx, c, 'strain', 24, METER.y + 8, { bg: c.labelMuted, size: 14, align: 'left' });
    const w = METER.w;
    drawCard(ctx, c, METER.x - 4, METER.y - 4, w + 8, METER.h + 8, 0.6);
    const k = Math.max(0, Math.min(1, s));
    if (k > 0.02) {
      ctx.beginPath();
      ctx.roundRect(METER.x, METER.y, Math.max(METER.h, w * k), METER.h, METER.h / 2);
      ctx.fillStyle = k > 0.85 ? c.good : c.warning;
      ctx.fill();
    }
    pill(ctx, c, 'stored in the fold', 656, METER.y + 8, { bg: c.warning, size: 14, align: 'right' });
  }

  /**
   * Beat 5: the same trick in three other places - a vesicle on a track, two
   * copied tapes pulled apart, a beating sperm tail.
   */
  _elsewhere(ctx, c, t) {
    for (let i = 0; i < 3; i++) {
      const x = PANEL.xs[i];
      drawCard(ctx, c, x, PANEL.y, PANEL.w, PANEL.h);
      if (i === 0) this._vesicle(ctx, c, x, t);
      else if (i === 1) this._tapes(ctx, c, x, t);
      else this._tail(ctx, c, x, t);
    }
    const names = ['a vesicle', 'copied tapes', 'a sperm tail'];
    for (let i = 0; i < 3; i++) {
      pill(ctx, c, names[i], PANEL.xs[i] + PANEL.w / 2, PANEL.y + PANEL.h - 20, { bg: c.s5, size: 15 });
    }
  }

  _miniRail(ctx, c, x, y, w, col) {
    for (let k = 0; k < 5; k++) {
      const bx = x + 18 + k * ((w - 36) / 4);
      ctx.beginPath(); ctx.arc(bx, y + 2.5, 11, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.35); ctx.fill();
      ctx.beginPath(); ctx.arc(bx, y, 11, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill();
    }
  }

  _miniHead(ctx, c, x, y, s = 1) {
    const col = headCol(c);
    ctx.beginPath(); ctx.ellipse(x, y + 2, 14 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.32); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y - 1, 13 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, x - 4, y - 4, 4, 2.6, -0.5);
    ctx.fillStyle = lighten(col, 0.5); ctx.fill();
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * 4.5, y - 1, 2, 2.2);
      ctx.fillStyle = darken(col, 0.78); ctx.fill();
    }
  }

  _vesicle(ctx, c, x, t) {
    const y = PANEL.y + 54;
    this._miniRail(ctx, c, x, y + 38, PANEL.w, c.s7);
    this._miniHead(ctx, c, x + 58, y + 4);
    const vx = x + 122 + 4 * Math.sin(t * 1.6);
    ctx.beginPath(); ctx.arc(vx, y + 4 + 3, 19, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s1, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(vx, y + 4, 19, 0, Math.PI * 2);
    ctx.fillStyle = c.s1; ctx.fill();
    for (let k = 0; k < 4; k++) {
      const a = k * 1.6 + 0.6;
      ctx.beginPath(); ctx.arc(vx + Math.cos(a) * 9, y + 4 + Math.sin(a) * 7, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.s1, 0.45); ctx.fill();
    }
  }

  _tapes(ctx, c, x, t) {
    const y = PANEL.y + 42;
    const TH = 12;                    // the tape's thickness
    const gap = 6 + 7 * (0.5 + 0.5 * Math.sin(t * 1.4));
    for (const s of [-1, 1]) {
      const ty = y + 34 + s * gap;
      ctx.beginPath(); ctx.roundRect(x + 22, ty - 6, PANEL.w - 44, TH, 6);
      ctx.fillStyle = darken(c.s3, 0.3); ctx.fill();
      ctx.beginPath(); ctx.roundRect(x + 22, ty - 8, PANEL.w - 44, TH, 6);
      ctx.fillStyle = c.s3; ctx.fill();
      ctx.fillStyle = mix(c.s3, c.bgDeep, 0.4);
      for (let k = 0; k < 4; k++) ctx.fillRect(x + 34 + k * 32, ty - 4, 18, 4);
    }
    this._miniHead(ctx, c, x + PANEL.w / 2, y + 34, 0.9);
  }

  _tail(ctx, c, x, t) {
    const y = PANEL.y + 60;
    ctx.beginPath(); ctx.ellipse(x + 46, y, 21, 14, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s4, 0.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 46, y - 2, 20, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.s4; ctx.fill();
    ellipse(ctx, x + 40, y - 7, 7, 4, -0.5);
    ctx.fillStyle = lighten(c.s4, 0.5); ctx.fill();
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + 50, y - 3, 3.4, 3.6);
      ctx.fillStyle = darken(c.s4, 0.75); ctx.fill();
    }
    ctx.strokeStyle = c.s5;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 0; k <= 16; k++) {
      const u = k / 16;
      const px = x + 64 + u * (PANEL.w - 84);
      const py = y - 2 + Math.sin(u * 7 - t * 6) * 9 * u;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    this._miniHead(ctx, c, x + 96, y - 26, 0.75);
  }
}

function pocketLabel(p) {
  if (p === 'ATP') return 'pocket: ATP';
  if (p === 'ADP+Pi') return 'pocket: ADP + phosphate';
  if (p === 'ADP') return 'pocket: ADP';
  return 'pocket: empty';
}
