/**
 * MyosinStepScene-preview-no-atp - blk-l05-05-04-s06 (what-if, previewed only).
 * Ajji's sabotage, previewed: the ATP supply is turned to zero and the walking
 * head is asked where it stops. The learner predicts the step and whether it is
 * holding on, then turns the dial and marks the answer against what the head
 * really does.
 *
 * Beats (splitSteps() counts 3, the slide's STEP ids):
 *   0 setup  - the head walks on a full supply, Kabir at the tap, and the two
 *              questions pulse: predict which step it stops at, and whether it
 *              is holding the track. Every control is hidden.
 *   1 run    - the dial appears. On, the head walks; off, the coins stop. It
 *              finishes the coin in its pocket and locks fast to the track. The
 *              learner marks the step and the grip; both right fires confetti.
 *   2 nails  - the result stays up, the dial stays live, and two takeaway chips
 *              pop: no coins, no let go; held for tomorrow.
 *
 * Canvas: the working stroke and the track sliding are continuous motion.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { rr, pill, popAt, mix, darken, font, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Myosin, drawCellBack, drawRig, drawStepRow, hitStepRow, drawCoin, coinCol,
  ANCHOR, RAIL_Y,
} from './MyosinKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const SLOT_Y = 372;
const ROW_Y = 404;
const PLATE_Y = 464;
/** The step the head waits at once the coins run out, and the grip it keeps. */
const WAIT_STEP = 0;
const WAIT_GRIP = 'holding';
const DIAL = { x: 566, y: 116, r: 34 };
const KABIR = { x: 74, y: 292, s: 0.55 };
/** A walk is this many coins long, then it waits for the dial again. */
const WALK_COINS = 2;
const PLATES = [
  { id: 'holding', x: 70, w: 250, text: 'holding the track' },
  { id: 'free', x: 360, w: 250, text: 'off the track' },
];

export class MyosinStepScenePreviewNoAtp extends StoryScene {
  static CONTINUOUS = false;    // a walk, a lock or a settle: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The ATP supply is the dial. With coins coming, the myosin head walks along the actin track, one step of about ' +
    'six nanometres for every coin. Cut the supply to zero and the head finishes the coin already in its pocket, ' +
    'then waits at step one, where the next coin would fit - and it is still holding the track, locked fast, ' +
    'because letting go is exactly what a coin does. Both predictions right is followed by a green tick; the two ' +
    'takeaways are that without coins there is no letting go, and that a muscle in that state is held for tomorrow.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'ATP to zero: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'ATP to zero: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new Myosin();
    this.mode = 'off';
    this._dialled = false;
    this._mark = -1;
    this._grip = '';
    this._lockAge = -1;
    this._foundAge = -1;
    this._runFrom = 0;
    this._rowBoxes = [];
    this._plated = null;
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    const m = this._m;
    m.reset();
    this._lockAge = -1;
    this._runFrom = 0;
    if (stage === S_SETUP) {
      this.mode = 'on';
      this._dialled = false;
      this._mark = -1;
      this._grip = '';
      this._walk();
    } else if (stage === S_RUN) {
      this._walk();
    } else if (stage === S_NAILS) {
      this.mode = 'off';
      m.reset();
      m.supply = false;
      m.lock();
      this._lockAge = 0;
    }
    this.requestUiUpdate?.();
  }

  _walk() {
    const m = this._m;
    m.rate = 1;
    m.supply = this.mode === 'on';
    if (m.supply) {
      m.run();
      this._runFrom = m.coins;
    } else {
      m.lock();
      this._lockAge = 0;
    }
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'off' && id !== 'on') return;
    this.mode = id;
    this._dialled = true;
    this._lockAge = -1;
    this._walk();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (p.y >= PLATE_Y - 24 && p.y <= PLATE_Y + 24) {
      for (const pl of PLATES) {
        if (p.x >= pl.x && p.x <= pl.x + pl.w) { this._grip = pl.id; this._judge(); return; }
      }
    }
    const i = hitStepRow(this._rowBoxes, p);
    if (i >= 0) { this._mark = i; this._judge(); }
  }

  /** Both predictions in: the ticks, and the confetti. */
  _judge() {
    if (this._mark === WAIT_STEP && this._grip === WAIT_GRIP && this._foundAge < 0) {
      this._foundAge = 0;
      this.celebrate(ANCHOR.x + 40, 220, 30);
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    const m = this._m;
    if (m.busy) {
      m.advance(d);
      m.advanceFly(d);
      if (m.wait && this._lockAge < 0) {
        this._lockAge = 0;
        this.requestUiUpdate?.();
      } else if (m.event === 'hold' && m.coins - this._runFrom >= WALK_COINS) {
        m.frozen = true;
        this.requestUiUpdate?.();
      }
    } else if (this._lockAge >= 0 && this._lockAge < 1.4) {
      this._lockAge += d;
    }
    if (this._foundAge >= 0 && this._foundAge < 1.6) this._foundAge += d;
  }

  busy() {
    return this._m.busy
      || (this._lockAge >= 0 && this._lockAge < 1.4)
      || (this._foundAge >= 0 && this._foundAge < 1.6);
  }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawCellBack(ctx, c, t);
    drawRig(ctx, c, this._m, { t, drag: true, flow: this._m.railMoving });
    this._kabir(ctx, c, t);
    this._tap(ctx, c);
    if (this.stage === S_SETUP) { this._setup(ctx, c, t); return; }
    this._dial(ctx, c, t);
    this._marks(ctx, c, t);
  }

  _setup(ctx, c, t) {
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    pill(ctx, c, 'predict: which step?', 300, 412, { bg: c.warning, size: 16, scale: pulse });
    pill(ctx, c, 'predict: holding, or free?', 300, 456, { bg: c.warning, size: 16, scale: pulse });
  }

  _kabir(ctx, c, t) {
    const locked = this._m.wait;
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, locked ? 'proud' : 'think', t);
    pill(ctx, c, 'Kabir', 24, 186, { bg: c.flame, size: 15, align: 'left' });
  }

  /** The ATP supply, top left: what the dial is about. */
  _tap(ctx, c) {
    const on = this._m.supply;
    drawCoin(ctx, c, 44, 30, 11, 3, on ? {} : { alpha: 0.45 });
    if (!on) {
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(32, 18); ctx.lineTo(56, 42);
      ctx.moveTo(56, 18); ctx.lineTo(32, 42);
      ctx.stroke();
    }
    pill(ctx, c, on ? 'coins in' : 'supply cut', 68, 30,
      { bg: on ? coinCol(c) : c.bad, size: 15, align: 'left' });
  }

  /** The dial itself, drawn on the rig: a needle that swings with the mode. */
  _dial(ctx, c, t) {
    const live = this.mode === 'on';
    ctx.beginPath(); ctx.arc(DIAL.x, DIAL.y + 4, DIAL.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    ctx.beginPath(); ctx.arc(DIAL.x, DIAL.y, DIAL.r, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = alpha(live ? c.good : c.bad, 0.85);
    ctx.lineWidth = 3; ctx.stroke();
    // the supply arc, filling when the coins are coming
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.r - 11, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * (live ? 1 : 0));
    ctx.strokeStyle = live ? c.good : c.bad;
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.stroke();
    // the needle
    const a = live ? Math.PI * 0.75 + Math.PI * 1.5 : Math.PI * 0.75;
    ctx.beginPath();
    ctx.moveTo(DIAL.x, DIAL.y);
    ctx.lineTo(DIAL.x + Math.cos(a) * (DIAL.r - 16), DIAL.y + Math.sin(a) * (DIAL.r - 16));
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath(); ctx.arc(DIAL.x, DIAL.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.label; ctx.fill();
    pill(ctx, c, live ? 'coins coming' : 'no coins', DIAL.x, DIAL.y + DIAL.r + 20,
      { bg: live ? c.good : c.bad, size: 15 });
  }

  /** The learner marks the step and the grip, and the scene marks both. */
  _marks(ctx, c, t) {
    const m = this._m;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const done = this._mark >= 0 && this._grip !== '';
    let slot = 'mark where it stops';
    let slotBg = c.accent;
    if (done) {
      const ok = this._mark === WAIT_STEP && this._grip === WAIT_GRIP;
      // The verdict names the step it is waiting at, so the mark the learner
      // made is tied to the moment on the rig rather than left to recall.
      slot = ok ? 'both right: waiting at step 1' : 'not both - look again';
      slotBg = ok ? c.good : c.warning;
    } else if (this._m.wait) {
      slot = 'now mark where it stops';
    }
    const s = popAt(this._foundAge >= 0 ? this._foundAge : 99, 0);
    pill(ctx, c, slot, 340, SLOT_Y, { bg: slotBg, size: 15, ...(s || {}) });
    this._rowBoxes = drawStepRow(ctx, c, ROW_Y, {
      mark: this._mark,
      markOk: this._mark === WAIT_STEP,
    });
    for (const pl of PLATES) {
      const chosen = this._grip === pl.id;
      const right = chosen && pl.id === WAIT_GRIP;
      const bg = right ? c.good : chosen ? c.bad : mix(c.bgSurface, c.raised, 0.7);
      const ink = right ? c.bgDeep : chosen ? c.bgDeep : c.label;
      rr(ctx, pl.x, PLATE_Y - 20, pl.w, 40, 11);
      ctx.fillStyle = darken(bg, 0.3); ctx.fill();
      rr(ctx, pl.x, PLATE_Y - 23, pl.w, 40, 11);
      ctx.fillStyle = bg; ctx.fill();
      ctx.strokeStyle = chosen ? c.label : alpha(c.stroke, 0.7);
      ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = ink;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pl.text, pl.x + pl.w / 2, PLATE_Y - 2);
    }
    if (this.stage === S_NAILS) {
      const q = this._foundAge >= 0 ? popAt(this._foundAge, 0) : null;
      pill(ctx, c, 'no coins, no let go', 180, 506, { bg: c.s2, size: 15, ...(q || {}) });
      pill(ctx, c, 'held for tomorrow', 500, 506, { bg: c.bad, size: 15, ...(q || {}) });
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', DIAL.x, DIAL.y + DIAL.r + 46,
          { bg: c.accent, size: 15, scale: pulse });
      }
    }
  }
}
