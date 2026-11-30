/**
 * BackwardsClipsScene-hill-panel - blk-l03-08-05-s05 (what-if). The free-energy
 * Hill with one dial: cut off the coupling and its supply of falls, and the
 * live seed slides down to where the boiled seed sits - not at once, over days.
 * Let the flame go instead and it is already sliding. Let the boiled seed go and
 * nothing happens, because it is at the floor.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the live seed held on the shelf, the falls paying, the dial hidden;
 *             the learner must predict where it slides before the scene unlocks.
 *   1 run   - the dial. Choose a sample and let it go; each one lands (or does
 *             not) where it should.
 *   2 nails - the result stays; living is a position above the floor, held there
 *             by coupling, and death is the Levelling catching up.
 *
 * Canvas: the Hill is a drawn landscape and the slide is continuous motion;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  HILL, hillX, hillY, hillU, drawHill, hillTag, drawAsh, drawSeedOn, drawSeedShade,
  drawHillFlame, drawCoupling, drawFalls, Levelling,
} from './BackwardsClipsKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const DAYS = 4;
const SEED_S = 2.6;          // a seed on a 632 px landscape has to be readable                 // the slide says days; 4 of them in about 5 s
const SAMPLES = { live: 'live seed', flame: 'flame', boiled: 'boiled seed' };
const SAMPLE_OPTS = ['live', 'flame', 'boiled'].map((k) => ({ value: k, label: SAMPLES[k] }));
const NOTE = {
  live: ['this is what dying looks like on the Hill', 'the differences flatten, the shapes loosen'],
  flame: ['the floor: ash and gas', 'it was already sliding'],
  boiled: ['nothing happens', 'it is already at the floor'],
};
const HELD_NOTE = ['the falls are still paying', 'it stays above the floor'];
const NAILS = ['living: above the floor', 'death: the Levelling catches up'];

export class BackwardsClipsSceneHillPanel extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;      // this slide has no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A free-energy Hill with a coupling dial. The live seed sits on the shelf above the valley floor, held there by ' +
    'falls that pay for lifts. Predict first, then turn the dial to cut the coupling: the live seed slides down over ' +
    'about four days until it reaches the valley floor where the boiled seed already sits. Choose the flame instead ' +
    'and it is already sliding, reaching the floor as ash and gas. Choose the boiled seed and nothing happens, ' +
    'because it is already at the floor. Living is a position above the floor held by coupling; death is the ' +
    'Levelling catching up.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Coupling: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Coupling: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'sample', label: 'Let go:', options: SAMPLE_OPTS },
    { type: 'button', id: 'go', label: 'Let it go' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._sel = 'live';
    this._lv = new Levelling();
    this._dialled = false;
    this._cutT = 0;
    this._day = 0;
    this._goAge = -1;
    this._arrivedAge = -1;
  }

  enter(stage) {
    if (stage === S_NAILS) { this._goAge = -1; return; }   // keep the result on screen
    this.mode = 'on';
    this._dialled = false;
    this._sel = 'live';
    this._cutT = 0;
    this._goAge = -1;
    this._arrivedAge = -1;
    this._lv.place(HILL.uShelf, 0.95);
    this._day = 0;
  }

  /** Put the chosen sample on the Hill and say whether it moves on its own. */
  _place(k) {
    this._sel = k;
    this._goAge = -1;
    this._arrivedAge = -1;
    this._day = 0;
    this._cutT = k === 'live' && this.mode === 'off' ? 1 : 0;
    if (k === 'live') this._lv.place(HILL.uShelf, 0.95);
    else if (k === 'flame') { this._lv.place(HILL.uMid, 0.42); this._lv.release(); }
    else this._lv.place(HILL.uFloor, 0.8);
  }

  // -- controls -----------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._lv.released && !this._lv.done; }

  getControlValue(id) { return id === 'sample' ? this._sel : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._goAge = -1;
      this._arrivedAge = -1;
      if (this._sel === 'live') {
        this._cutT = id === 'off' ? 0.001 : 0;
        if (id === 'off') this._lv.release();
        else { this._lv.place(HILL.uShelf, 0.95); this._day = 0; }
      } else {
        this._place(this._sel);
      }
    } else if (id === 'sample' && SAMPLES[value]) {
      this._place(value);
    } else if (id === 'go') {
      this._letGo();
    }
    this.requestUiUpdate?.();
  }

  /** 'Let it go'. The flame is already sliding; the boiled seed is already down. */
  _letGo() {
    this._goAge = 0;
    this._arrivedAge = -1;
    if (this._sel === 'flame') { this._lv.place(HILL.uMid, 0.42); this._lv.release(); this._day = 0; return; }
    if (this._sel === 'boiled') { this._lv.place(HILL.uFloor, 0.8); return; }
    if (this.mode !== 'off') return;                         // the coupling is still paying
    this._cutT = 0.001;
    this._lv.release();
  }

  // -- frame -------------------------------------------------------------------------

  update(d) {
    if (this._goAge >= 0) this._goAge += d;
    if (this._arrivedAge >= 0) this._arrivedAge += d;
    if (this._cutT > 0 && this._cutT < 1) {
      this._cutT += (1 - this._cutT) * Math.min(1, d * 4.5);
      if (this._cutT > 0.995) this._cutT = 1;
    }
    if (this._lv.step(d)) { this._arrivedAge = 0; this._day = DAYS; this._noteDay(); return; }
    const dd = this._lv.day(DAYS);
    if (dd !== this._day) { this._day = dd; this._noteDay(); }
  }

  _noteDay() { this.requestUiUpdate?.(); }

  _moving() {
    if (this._lv.released && !this._lv.done) return true;
    if (this._cutT > 0 && this._cutT < 1) return true;
    if (this._goAge >= 0 && this._goAge < 0.9 && this._sel !== 'live') return true;
    return false;
  }

  busy() { return this._moving(); }

  // -- draw ----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawHill(ctx, c, t);
    const st = this.stage;
    pill(ctx, c, 'the Hill', 20, 26, { bg: c.s5, size: 15, align: 'left' });
    if (st === S_SETUP) {
      pill(ctx, c, 'coupling: ON', 660, 26, { bg: c.good, size: 15, align: 'right' });
    } else if (this._sel === 'live') {
      pill(ctx, c, `day ${this._day}`, 660, 26, { bg: c.accent, size: 15, align: 'right' });
      pill(ctx, c, '4 days, shown in 5 s', 660, 62, { bg: c.labelMuted, size: 14, align: 'right' });
    } else {
      pill(ctx, c, this._sel === 'flame' ? 'in seconds' : 'already down', 660, 26, { bg: c.s5, size: 15, align: 'right' });
    }
    // on the dashed line it names, not parked at the top of the canvas
    hillTag(ctx, c, 'valley floor', HILL.uTag, -6, c.warning);

    this._drawSample(ctx, c, t);
    if (st !== S_RUN || !this._dialled) this._drawKabir(ctx, c, t, st);

    if (st === S_SETUP) {
      const p = popAt(this.age, 0.6);
      if (p) pill(ctx, c, 'predict: where does it slide?', 340, 112, { bg: c.warning, size: 15, ...p });
      return;
    }
    if (st === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 112, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    this._drawNotes(ctx, c, t);
  }

  _drawSample(ctx, c, t) {
    const lv = this._lv, x = lv.x, y = lv.y;
    if (this._sel === 'flame') {
      drawHillFlame(ctx, c, x, y - 4, t, 1 - lv.lev * 0.5);
      if (lv.lev > 0.02) drawAsh(ctx, c, x, y, t, lv.lev);
    } else if (this._sel === 'boiled') {
      drawSeedShade(ctx, c, x, y, SEED_S);
      drawSeedOn(ctx, c, x, y - 10, SEED_S, t, 'boiled', { lev: 1 });
    } else {
      drawSeedShade(ctx, c, x, y, SEED_S);
      drawSeedOn(ctx, c, x, y - 10, SEED_S, t, 'live', { lev: lv.lev });
      drawCoupling(ctx, c, x, y - 6, this._cutT, t);
      drawFalls(ctx, c, x, y - 10, t, this._cutT < 0.5, this._cutT);
    }
    if (this._sel === 'boiled') {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'nothing held up here', x, y - 72, { bg: c.warning, size: 14, ...q });
    }
  }

  _drawKabir(ctx, c, t, st) {
    drawKabir(ctx, c, 60, hillY(hillU(60)), 0.55, st === S_SETUP ? 'think' : 'oops', t);
  }

  /** The chips that name what just happened. Nothing changes its own text: each
   *  one appears on an event and then holds. The takeaway keeps the bottom two
   *  rows on the nails beat, so the outcome's second line sits under its headline
   *  instead of being drawn under the takeaway, or dropped for it. */
  _drawNotes(ctx, c, t) {
    const nails = this.stage === S_NAILS;
    const arrived = this._arrivedAge >= 0;
    if (arrived) {
      const rows = NOTE[this._sel] ?? NOTE.live;
      const p = popAt(this._arrivedAge, 0.1);
      if (p) pill(ctx, c, rows[0], 340, 150, { bg: this._sel === 'boiled' ? c.warning : c.bad, size: 15, ...p });
      const p2 = popAt(this._arrivedAge, 0.5);
      if (p2) pill(ctx, c, rows[1], 340, nails ? 200 : 500, { bg: c.s5, size: 14, ...p2 });
    } else if (this._goAge >= 0) {
      const held = this._sel === 'live' && this.mode !== 'off';
      const p = popAt(this._goAge, 0.1);
      if (p) {
        pill(ctx, c, held ? HELD_NOTE[0] : (NOTE[this._sel] ?? NOTE.live)[1], 340, nails ? 200 : 500,
          { bg: held ? c.good : c.s5, size: 14, ...p });
      }
    }
    if (nails) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, NAILS[0], 340, 468, { bg: c.good, size: 15, ...p });
      const p2 = popAt(this.age, 0.9);
      if (p2) pill(ctx, c, NAILS[1], 340, 500, { bg: c.s5, size: 14, ...p2 });
    }
  }
}
