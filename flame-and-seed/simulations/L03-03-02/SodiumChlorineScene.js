/**
 * SodiumChlorineScene - blk-l03-03-02-s02 (observe). Burn the same soft lump of
 * sodium in four jars, and watch through the cut-away where the one outer
 * electron goes each time: to oxygen, to chlorine, to chlorine after the oxygen
 * is pulled out mid-burn, and nowhere at all.
 *
 * Beats (the slide's five blocks, splitSteps() counts 5):
 *   0 Lens    - flames 100x slower; the cut-away is 10^8 and the electrons are
 *               blue dots; chlorine really is pale green and oxygen is colourless.
 *   1 Oxygen  - drop the sodium in oxygen: yellow flame, white smoke, white
 *               oxide, and one electron leaving the sodium for the oxygen.
 *   2 Chlorine- the same lump in chlorine: the same flame, salt this time.
 *   3 Swap    - start in oxygen, then pull the oxygen and pipe in chlorine
 *               halfway: the burning does not stop, the product changes.
 *   4 Nothing - burn in an empty jar: the lump only melts. No taker, no flame.
 *
 * The learner drives every beat: tap the jar (or press Drop the sodium) to drop
 * the lump, tap it again mid-burn to swap the gas. The cut-away can be switched
 * off to see the flame with no magnification at all. Each finished burn drops a
 * tag into the record under the bench; four tags is the resolve.
 *
 * Canvas: the flame, the drifting gas molecules, the electron crossing between
 * two atoms and the smoke are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, leader, electron, drawClockIcon,
  GASES, EXPERIMENTS, Burn, runTag, gasChip, sodiumJar, drawLabWall, drawJarScene,
  drawThroughGlass, drawCutawayFrame, drawCutaway, drawRecord,
} from './SodiumKit.js';

const S_LENS = 0, S_OXYGEN = 1, S_CHLORINE = 2, S_SWAP = 3, S_VACUUM = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_OXYGEN, dwellMs: null }],
  [{ idx: S_CHLORINE, dwellMs: null }],
  [{ idx: S_SWAP, dwellMs: null }],
  [{ idx: S_VACUUM, dwellMs: null }],
];
/** The question each beat's paragraph asks, as a short chip. */
const BEAT_ASK = {
  [S_OXYGEN]: 'watch the electron go',
  [S_CHLORINE]: 'watch the electron go',
  [S_SWAP]: 'does the burning stop?',
  [S_VACUUM]: 'what happens?',
};
/** The gas each beat starts in: the four experiments of the slide, in order. */
const BEAT_GAS = { [S_OXYGEN]: 'oxygen', [S_CHLORINE]: 'chlorine', [S_SWAP]: 'oxygen', [S_VACUUM]: 'none' };

const L = {
  SHELF: 386,
  JAR: sodiumJar(146, 386, 200, 260),
  DISC: { cx: 500, cy: 200, r: 92 },
  GLASS: { x0: 392, y0: 96, w: 216, h: 240 },   // the same patch of wall, with no cut-away
  REC: { x: 16, y: 404, w: 648, h: 110 },
};

export class SodiumChlorineScene extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A soft lump of sodium in a glass jar, with a magnified cut-away beside it. In oxygen it melts, burns with a ' +
    'yellow flame and leaves a white oxide crust while one blue electron leaves each sodium atom for the oxygen. ' +
    'In chlorine the same thing happens and the crust is salt. Swap the oxygen for chlorine halfway through and the ' +
    'burning carries on, so chlorine is not the stop. In an empty jar there is nothing to take the electron, so the ' +
    'lump only melts: no flame, no smoke, no crust.';

  static CONTROLS = [
    { type: 'select', id: 'gas', label: 'Gas in the jar:', options: [
      { value: 'oxygen', label: 'oxygen' },
      { value: 'chlorine', label: 'chlorine' },
      { value: 'none', label: 'none (a vacuum)' },
    ] },
    { type: 'button', id: 'drop', label: 'Drop the sodium' },
    { type: 'button', id: 'swap', label: 'Pull the oxygen, pipe in chlorine' },
    { type: 'button', id: 'cut', label: 'Cut-away', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._burn = new Burn(7);
    this._results = {};
    this._cut = true;
    this._resAge = -1;
    this._allAge = -1;
    this.mode = 'cut';
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'flames: 100\u00d7 slower than life' },
      { icon: (g, x, y) => electron(g, c, x, y, 6, { glow: true }),
        text: 'electrons as blue dots', sub: 'not dots, and not a path' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 9, y, 8, 0, Math.PI * 2);
          g.fillStyle = c.mold; g.fill();
          g.beginPath(); g.arc(x + 9, y, 8, 0, Math.PI * 2);
          g.strokeStyle = c.labelMuted; g.lineWidth = 2.5; g.stroke();
        },
        text: 'chlorine pale green, oxygen colourless' },
    ];
  }

  // -- Model -------------------------------------------------------------------------

  enter(stage) {
    this._burn.reset(BEAT_GAS[stage] ?? 'oxygen');
    this._resAge = -1;
  }

  get _done() { return Object.keys(this._results).length; }
  /**
   * The mid-burn gas change belongs to the swap beat alone. It used to be true for
   * the whole burn, so a tap during a plain chlorine burn called swapTo('chlorine'),
   * set swapped, and filed the run in the "oxygen -> chlorine" record slot.
   */
  get _canSwap() { return this.stage === S_SWAP && this._burn.phase === 'burn' && !this._burn.swapped; }

  update(d) {
    const e = this._burn.step(d);
    if (e === 'ignite') this.requestUiUpdate?.();
    if (e === 'done') this._record();
    if (this._resAge >= 0) this._resAge += d;
    if (this._allAge >= 0) this._allAge += d;
  }

  _record() {
    this._results[this._burn.key] = runTag(this._burn);
    this._resAge = 0;
    this.celebrate(L.JAR.x0 + 100, L.JAR.y1 - 90, 14);
    if (this._done === EXPERIMENTS.length && this._allAge < 0) {
      this._allAge = 0;
      this.celebrate(340, 300, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._burn.busy; }

  // -- Controls ----------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'gas') return this.stage === S_SWAP;     // this beat is oxygen, then chlorine
    if (id === 'swap') return !this._canSwap;
    return false;
  }

  // The whole burn is busy, and "busy" used to grey out the swap button for
  // exactly the window in which it is the only labelled way to swap the gas.
  isControlDisabled(id) { return this._burn.busy && id !== 'cut' && !(id === 'swap' && this._canSwap); }

  getControlValue(id) { return id === 'gas' ? this._burn.gas : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'gas') { this._burn.reset(value); this._resAge = -1; }
    else if (id === 'drop') this._burn.drop();
    else if (id === 'swap') this._burn.swapTo('chlorine');
    else if (id === 'cut') { this._cut = !this._cut; this.mode = this._cut ? 'cut' : null; }
    this.requestUiUpdate?.();
  }

  // -- Pointer -----------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const b = L.JAR;
    if (p.x < b.x0 - 10 || p.x > b.x1 + 10 || p.y < b.y0 - 10 || p.y > b.y1 + 10) return;
    if (this._canSwap) this._burn.swapTo('chlorine');
    else this._burn.drop();
    this.requestUiUpdate?.();
  }

  // -- Frame -------------------------------------------------------------------------

  draw(ctx, c, t) {
    const burn = this._burn, g = GASES[burn.gas];
    drawLabWall(ctx, c, L.SHELF);
    drawJarScene(ctx, c, L.JAR, burn.gas, burn, t);
    if (this._cut) this._drawCutaway(ctx, c, t, burn, g);
    else drawThroughGlass(ctx, c, L.GLASS, burn.gas, burn, t);
    pill(ctx, c, `in ${g.label}`, 16, 30, { bg: gasChip(c, burn.gas), size: 15, align: 'left' });
    if (this.stage !== S_LENS) {
      const q = popAt(this.age, 0.25);
      if (q) pill(ctx, c, BEAT_ASK[this.stage], 16, 64, { bg: c.warning, size: 15, align: 'left', ...q });
    }
    this._drawTopRight(ctx, c, t, burn);
    drawRecord(ctx, c, L.REC, this._results, t);
    if (this._allAge >= 0) {
      const q = popAt(this._allAge, 0.1);
      if (q) pill(ctx, c, 'all four jars tried', 340, 30, { bg: c.good, size: 15, ...q });
    }
  }

  _drawCutaway(ctx, c, t, burn, g) {
    leader(ctx, 388, 190, 182, 340, c.accent, 0.7);
    drawCutawayFrame(ctx, c, L.DISC.cx, L.DISC.cy, L.DISC.r);
    drawCutaway(ctx, c, L.DISC.cx, L.DISC.cy, L.DISC.r, { gas: burn.gas, x: burn.x, t });
    pill(ctx, c, '100,000,000 \u00d7', L.DISC.cx, 76, { bg: c.accent, size: 14 });
    const live = burn.x > 0.25;
    pill(ctx, c, g.sym ? 'sodium: loses 1' : 'sodium: keeps 1', 470, 322,
      { bg: live ? c.s6 : c.labelMuted, size: 14 });
    pill(ctx, c, g.sym ? `${g.label}: takes ${g.per}` : 'nothing to take from', 470, 354,
      { bg: live ? c.s1 : c.labelMuted, size: 14 });
  }

  /** The hint while the lump is still in the hand, then the result the burn gave. */
  _drawTopRight(ctx, c, t, burn) {
    if (this._resAge >= 0) {
      const q = popAt(this._resAge, 0.05);
      if (q) pill(ctx, c, runTag(burn), 664, 30, { bg: c.good, size: 15, align: 'right', ...q });
      return;
    }
    let word = null;
    if (burn.phase === 'idle') word = this.stage === S_SWAP ? 'drop it, then swap the gas' : 'tap the jar to drop the sodium';
    else if (this._canSwap) word = 'tap the jar: pipe in chlorine';
    if (!word) return;
    pill(ctx, c, word, 340, 30, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
