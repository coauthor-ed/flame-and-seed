/**
 * MembraneBudgetScene-preview-block - blk-l05-03-03-s05 (what-if). Kabir wants
 * to block the spitting. Ajji says that one has a long tail, all the way into
 * Book VII - so this is the preview: with the exit blocked, the wall still goes
 * in, nothing comes back out, the cell shrinks and the cell's own products pile
 * up against a wall they can never get through. The third thing that fails is
 * held for tomorrow.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup - the cell running with both legs turning, and the question:
 *             predict the size, and the things it was going to send out.
 *             Every control is hidden, so the prediction comes first.
 *   1 run   - the dial. Exocytosis blocked OFF: the two legs match and the size
 *             holds. ON: nothing fuses with the wall, the bubbles pile up
 *             against it, the delivered count stays at zero and the cell
 *             shrinks.
 *   2 nails - the result stays on screen, with the takeaways as chips. The dial
 *             stays live, and the third failure is marked as tomorrow's.
 *
 * Canvas: a running cell whose radius changes, a pile growing at a wall and a
 * padlock over the fusion step are motion, so the scene needs a frame loop.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix } from '../shared/StoryKit.js';
import { drawCellFace } from '../L05-03-01/MacrophageKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Budget, LAY_OBS, VES_R, STUCK_MAX, drawBody, drawCell, drawAcidBag, drawFloor, drawBubble, drawBuds,
  drawOuts, drawWhatCard, drawLock, pileSlot, fitK, fitPt, inCol,
} from './MembraneKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const L = LAY_OBS;
const KABIR = { x: 64, y: 506, s: 1.0 };
const RUN_S = 16;                    // every run here is watched for a fixed time and then ends
const CHIP_BAG = (c) => c.warning;
const CHIP_IN = (c) => c.s2;
const CHIP_OUT = (c) => c.s1;

export class MembraneBudgetScenePreviewBlock extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s blocked world, shown as a preview. The question comes first: what happens to the cell\'s size, and ' +
    'to the things it was going to send out? Turn the dial. With exocytosis not blocked, bubbles go in and come ' +
    'out at the same rate, the size holds and products are delivered outside. With exocytosis blocked, the ' +
    'outgoing bubbles cannot fuse with the wall: they pile up against it, the count delivered outside stays at ' +
    'zero, and the cell shrinks because its wall keeps going in and never comes back. A third thing also fails, ' +
    'and that one is held for tomorrow.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Exocytosis blocked: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Exocytosis blocked: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new Budget({ layout: L });
    this._dialled = false;
    this._verdictAge = -1;
    this._overAge = -1;
    this._runT = 0;
    this._shouted = false;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._verdictAge = -1;
    this._overAge = -1;
    this._runT = 0;
    this._shouted = false;
    if (stage === S_SETUP) {
      this.mode = '';
      this._m.reset({ rIn: 4, rOut: 4, nIn: 8, nOut: 8, waiting: 2, delivered: 8 });
      return;
    }
    if (stage === S_RUN) {
      this.mode = this._dialled && this._m.blocked ? 'on' : 'off';
      this._start();
      return;
    }
    // The nails beat shows the result, not the run: it has to read correctly
    // when it is reached without the dial ever being turned, and the world it
    // shows is the one the dial is on.
    const blocked = this._m.blocked;
    this.mode = blocked ? 'on' : 'off';
    if (blocked) {
      this._m.reset({ rIn: 6, rOut: 6, blocked: true, nIn: 32, nOut: 0, waiting: 12, stuck: 12, delivered: 0 });
      // the pile against the wall is the picture of this beat, so it is there
      // to be seen even though the run itself is over
      for (let i = 0; i < STUCK_MAX; i++) this._m.outs.push({ t: 0, stuck: true, slot: i });
    } else {
      this._m.reset({ rIn: 6, rOut: 6, nIn: 12, nOut: 12, waiting: 4, delivered: 12 });
    }
    this._verdictAge = 0;
  }

  /** A fresh run with the current dial, watched for a fixed time. */
  _start() {
    this._m.reset({ rIn: 6, rOut: 6, blocked: this.mode === 'on', running: true });
    this._runT = RUN_S;
    this._verdictAge = -1;
    this._overAge = -1;
    this._shouted = false;
  }

  // -- Controls -----------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  // never disabled: the run beat has a run already going, and the dial is the
  // one thing the learner must be able to do while it does
  isControlDisabled() { return false; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._start();
    } else if (id === 'run') this._start();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    const a = L.fuse;
    const r = this._m.rPx;
    const fx = L.cell.x + Math.cos(a) * r, fy = L.cell.y + Math.sin(a) * r;
    if (Math.hypot(p.x - fx, p.y - fy) < 70) {
      this.mode = this._m.blocked ? 'off' : 'on';
      this._dialled = true;
      this._start();
      this.requestUiUpdate?.();
    }
  }

  // -- Frame --------------------------------------------------------------------

  update(d) {
    for (const e of this._m.step(d)) {
      if (e === 'out-of-wall') {
        this._overAge = 0;
        if (!this._shouted) {
          this._shouted = true;
          const k = L.cardA;
          this.celebrate(k.x + k.w / 2, k.y + 90, 28);
        }
        this.requestUiUpdate?.();
      }
    }
    // a run here is always watched for a fixed time and then ends, so the scene
    // comes to rest whichever way the dial is set
    if (this._runT > 0) {
      this._runT = Math.max(0, this._runT - d);
      if (this._runT === 0) this._m.running = false;
    }
    if (this._verdictAge >= 0 && this._verdictAge < 1.8) this._verdictAge += d;
    if (this._overAge >= 0 && this._overAge < 1.8) this._overAge += d;
  }

  busy() { return this._m.busy || this._runT > 0; }

  // -- Drawing ------------------------------------------------------------------

  draw(ctx, c, t) {
    const m = this._m;
    const k = fitK(L, m.rPx);
    drawBody(ctx, c);
    drawCell(ctx, c, L, { t, r: m.rPx });
    const bag = fitPt(L, k, L.bag);
    drawAcidBag(ctx, c, bag, t, {});
    drawFloor(ctx, c, fitPt(L, k, L.floor), t, {});
    for (let i = 0; i < Math.min(m.waiting, L.pile.max); i++) {
      const p = pileSlot(L, i, k);
      drawBubble(ctx, c, p.x, p.y, VES_R, inCol(c));
    }
    drawCellFace(ctx, c, fitPt(L, k, L.face).x, fitPt(L, k, L.face).y, L.face.s, m.mood, t);
    drawBuds(ctx, c, L, m, t);
    drawOuts(ctx, c, L, m, t);
    this._lock(ctx, c, t);
    drawWhatCard(ctx, c, L.cardA, {
      sizePct: m.sizePct, delivered: m.delivered, waiting: m.waiting, stuck: m.stuck,
    });
    this._chips(ctx, c, t);
  }

  /** The block, drawn where the fusion happens: a padlock over the exit. */
  _lock(ctx, c, t) {
    const a = L.fuse;
    const r = this._m.rPx;
    const fx = L.cell.x + Math.cos(a) * r, fy = L.cell.y + Math.sin(a) * r;
    if (this._m.blocked) {
      drawLock(ctx, c, fx, fy - 6, 1.15, c.warning);
      pill(ctx, c, 'nothing fuses here', fx, fy - 78, { bg: c.bad, size: 14 });
    } else {
      drawLock(ctx, c, fx, fy - 6, 1.15, mix(c.bgSurface, c.labelMuted, 0.5));
      if (this.stage !== S_SETUP) pill(ctx, c, 'fuses with the wall', fx, fy - 78, { bg: CHIP_OUT(c), size: 14 });
    }
  }

  _chips(ctx, c, t) {
    const m = this._m;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this.stage === S_SETUP) {
      const bag = fitPt(L, fitK(L, m.rPx), L.bag);
      pill(ctx, c, 'the acid bag', bag.x, bag.y - bag.r - 22, { bg: CHIP_BAG(c), size: 14 });
      pill(ctx, c, 'predict: the size?', 300, 88, { bg: c.warning, size: 18, ...(popAt(this.age, 0.4) || {}) });
      pill(ctx, c, 'and what it was going to send out', 300, 126, {
        bg: c.warning, size: 15, ...(popAt(this.age, 0.8) || {}),
      });
      pill(ctx, c, 'turn the dial: OFF first', 336, L.chipY, { bg: c.accent, size: 15, scale: pulse });
      drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, 'think', t);
      return;
    }
    if (this.stage === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 336, L.chipY, { bg: c.accent, size: 15, scale: pulse });
      } else if (m.blocked) {
        pill(ctx, c, 'wall in, no wall out', 336, L.chipY, { bg: c.bad, size: 15, ...(popAt(this.age, 0.3) || {}) });
      }
    }
    if (this.stage === S_NAILS && m.blocked) {
      // two by two under the cell, so no chip sits on the thing it names
      const lines = [
        ['the wall keeps going in', CHIP_IN(c), 0.15, 222, 464],
        ['nothing comes out', c.bad, 0.45, 452, 464],
        ['the cell shrinks', c.warning, 0.75, 222, 500],
        ['one more: tomorrow', c.accent, 1.05, 452, 500],
      ];
      for (const [txt, col, at, x, y] of lines) {
        const p = popAt(this._verdictAge, at);
        if (p) pill(ctx, c, txt, x, y, { bg: col, size: 15, ...p });
      }
    }
    if (this.stage === S_NAILS && (!m.blocked || this._verdictAge < 0)) {
      pill(ctx, c, m.blocked ? 'turn the dial: OFF to compare' : 'turn the dial to block it', 336, L.chipY,
        { bg: c.accent, size: 15, scale: pulse });
    }
    if (m.over) {
      // on the nails beat the two rows of takeaways own the bottom of the frame
      const p = popAt(this._overAge, 0.1);
      const y = this.stage === S_NAILS ? 130 : L.chipY;
      if (p) pill(ctx, c, 'not much wall left', 336, y, { bg: c.bad, size: 16, ...p });
    }
    if (this.stage !== S_SETUP) {
      drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, m.blocked ? 'proud' : 'think', t);
    }
  }
}
