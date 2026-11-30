/**
 * DockingBayScene-rigid-site - blk-l05-04-02-s05 (what-if). Kabir's rigid
 * enzyme: an active site that cannot close. Predict first, then turn the dial
 * and dock the same starch fragment in a pocket that bends and in one that does
 * not, and read the hump both times.
 *
 * Beats (splitSteps() counts 3, STEP setup / run / nails):
 *   0 Setup - Kabir's shelf of an enzyme beside the real one, the starch fragment
 *             waiting, and the question to commit to before the dial appears.
 *             Every control is hidden here.
 *   1 Run   - the dial. Bending pocket OFF: the lips close on the link, it is
 *             strained and cut, and the hump falls from 96 to 55. Rigid site ON:
 *             the fragment drops into a fixed round hole and rattles there, the
 *             link is never strained, and the hump stays at 96.
 *   2 Nails - the last result held on screen, its reading marked against what the
 *             real measurement gave, and the two names for the mechanism.
 *
 * Canvas: a fragment rattling in a fixed hole, jaws closing on a link and a
 * broken link drifting out are all continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, drawCard, pill, popAt, leader, font, mix, alpha, ellipse,
} from '../shared/StoryKit.js';
import {
  LAYOUT, HUMP, Bay, Hump, drawHumpCard, drawRigidSite, gainText, drawMark,
} from './DockingBayKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const CARD = { x: 436, y: 96, w: 232, h: 190 };
const CARD2 = { x: 436, y: 300, w: 232, h: 150 };
const BAY_BOX = { x: 150, y: 78, w: 200, h: 260 };
const NOTES = {
  off: ['the lips close', 'the link is strained', 'the link is cut'],
  on: ['no closing', 'no strain', 'nothing cut'],
};

export class DockingBaySceneRigidSite extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s rigid enzyme on one side, the real one on the other, with a starch fragment and a readout of the '
    + 'height of a reaction hump. Predict first. Turn the dial: with the real, bending active site the lips close '
    + 'on the fragment\'s link, strain it and cut it, and the hump falls from 96 to 55 kilojoules per mole. With '
    + 'the rigid site the fragment drops into a fixed round hole, rattles there, is never strained, and the hump '
    + 'stays at 96. A lock that cannot close on its key does no work.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Rigid active site: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Rigid active site: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'go', label: 'Dock the fragment' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._bay = new Bay({ prot: 'amylase' });
    this._hump = new Hump(HUMP.starch);
    this._res = null;
    this._resAt = 0;
  }

  enter(stage) {
    if (stage === S_SETUP) {
      this.mode = 'off';
      this._dialled = false;
    }
    if (stage === S_NAILS) { this.requestUiUpdate?.(); return; }   // hold the last result on screen
    this._bay.reset({ prot: 'amylase', mol: null });
    this._hump.reset(HUMP.starch);
    this._res = null;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._bay.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._bay.reset({ prot: 'amylase', mol: null });
      this._hump.reset(HUMP.starch);
      this._res = null;
    } else if (id === 'go') this._start();
    this.requestUiUpdate?.();
  }

  _start() {
    this._dialled = true;          // docking it counts as acting, dial or no dial
    this._res = null;
    this._hump.reset(HUMP.starch);
    this._bay.offer('starch', { rigid: this.mode === 'on' });
  }

  update(d) {
    const ended = this._bay.step(d);
    if (ended === 'strain') this._hump.k = 1;
    if (ended && this._bay.phase === 'done') {
      // a rigid site cannot grip anything, so nothing is cut in that world
      this._res = !this._bay.rigid && this._bay.result === 'cut' ? 'cut' : 'stuck';
      this._resAt = this.age;
    }
  }

  busy() { return this._bay.busy; }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (p.x > BAY_BOX.x && p.x < BAY_BOX.x + BAY_BOX.w
      && p.y > BAY_BOX.y && p.y < BAY_BOX.y + BAY_BOX.h) this._start();
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 664, LAYOUT.bench);
    const rigid = this.mode === 'on';
    ellipse(ctx, LAYOUT.bay.x, LAYOUT.bay.y, 168, 150);
    ctx.fillStyle = alpha(rigid ? c.s5 : c.s4, 0.08);
    ctx.fill();
    this._bay.draw(ctx, c, t, { from: { x: 470, y: LAYOUT.tray.mol } });

    // the readout, and the record of what each world did
    drawHumpCard(ctx, c, CARD, { hump: this._hump });
    drawCard(ctx, c, CARD2.x, CARD2.y, CARD2.w, CARD2.h);
    pill(ctx, c, 'what happened', CARD2.x + 10, CARD2.y, { bg: c.s5, size: 14, align: 'left' });
    // the notes stay hidden until a run has happened, so the dial is a real choice
    const notes = this._res ? NOTES[this.mode] : ['not run yet'];
    notes.forEach((text, i) => {
      const y = CARD2.y + 44 + i * 26;
      if (this._res) drawMark(ctx, c, CARD2.x + CARD2.w - 24, y, 9, !rigid);
      ctx.font = font(c, 700, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = this._res ? c.label : c.labelMuted;
      ctx.fillText(text, CARD2.x + 16, y);
    });

    pill(ctx, c, this.stage === S_SETUP ? 'the active site' : (rigid ? 'Kabir: a rigid site' : 'the real, bending site'), 20, 30, {
      bg: rigid ? c.s5 : c.s4, size: 15, align: 'left',
    });
    if (this.stage === S_SETUP) {
      drawKabir(ctx, c, 604, 96, 0.78, 'think', t);
      const p = popAt(this.age, 0.4);
      pill(ctx, c, 'predict: does it lower the hump?', 300, 62, { bg: c.warning, size: 15, ...(p ?? {}) });
      // the same fragment the run beat gets, and no hint of which way it goes
      pill(ctx, c, 'starch fragment', LAYOUT.bay.x, 348, { bg: c.warning, size: 14 });
      return;
    }
    pill(ctx, c, 'starch fragment', LAYOUT.bay.x, 348, { bg: c.warning, size: 14 });
    if (this._res) {
      const p = popAt(this.age - this._resAt, 0);
      const text = this._res === 'cut' ? `hump 96 \u2192 55` : 'hump stays 96';
      pill(ctx, c, text, 250, 62, { bg: this._res === 'cut' ? c.good : c.bad, size: 15, ...(p ?? {}) });
    }
    if (rigid && this._res) {
      pill(ctx, c, 'the enzyme is a shelf', 250, 96, { bg: c.bad, size: 15 });
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then dock it', LAYOUT.bay.x, 380, {
        bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5),
      });
      return;
    }
    if (this.stage === S_NAILS) {
      const p = popAt(this.age, 0.2);
      pill(ctx, c, 'the bending is the mechanism', 200, 440, { bg: c.s5, size: 15, ...(p ?? {}) });
      const q = popAt(this.age, 0.7);
      pill(ctx, c, 'no closing, no work', 200, 476, { bg: c.s5, size: 15, ...(q ?? {}) });
      leader(ctx, 200, 424, 300, 330, alpha(c.s5, 0.8), 1);
    }
    void gainText;
  }
}
