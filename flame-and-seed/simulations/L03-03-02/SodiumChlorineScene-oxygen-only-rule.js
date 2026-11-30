/**
 * SodiumChlorineScene-oxygen-only-rule - blk-l03-03-02-s05 (what-if). Kabir's
 * old rule is "oxidation means adding oxygen". Turn it ON and it puts a name on
 * the oxygen jar and a question mark on the chlorine jar, even though the same
 * electron leaves the same sodium in both. The rule cannot be made consistent,
 * and that is the point: one event with two names is a bad definition, so
 * "losing electrons" replaces it.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - Kabir and his rule on the card; both jars ready; the learner
 *              commits to a prediction first, so the dial stays hidden. Tap one
 *              of the two answers to predict what the old rule says about the
 *              chlorine jar.
 *   1 run   - the dial. Both jars keep burning and keep showing the same
 *              transfer; only the name changes. A pulsing chip asks for the dial.
 *   2 nails - the marks on the prediction stay up and the take-away pops. The
 *              dial stays live, so the learner can check both worlds again.
 *
 * Canvas: two jars burning, the electron crossing in each magnified view and
 * Kabir on the card; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  pill, drawWall, drawCard, GASES, gasChip, drawPair, drawJarScene, drawMark, Burn,
} from './SodiumKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const KEYS = ['oxygen', 'chlorine'];
/** The prediction the setup beat asks for. Under the old rule there is no name. */
const PICKS = [
  { key: 'yes', label: 'oxidation', right: false },
  { key: 'no', label: 'no name for it', right: true },
];
/** What the rule on show calls each jar. */
const NAMED = {
  off: { oxygen: 'oxygen: oxidised', chlorine: 'chlorine: oxidised' },
  on: { oxygen: 'oxygen: oxidation', chlorine: 'chlorine: no name' },
};
const L = {
  RULE: { x: 96, y: 20, w: 568, h: 78 },
  COLS: { xs: [176, 504], cy: 208, gasY: 128, nameY: 300, jarY: 470, jarW: 168, jarH: 140, panel: { y: 110, h: 214 } },
  PICK_Y: 496,
  PICK_X: [230, 450],
};

export class SodiumChlorineSceneOxygenOnlyRule extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s old rule: oxidation means adding oxygen. Two jars of sodium burn side by side, and in both the same ' +
    'electron leaves the sodium and lands on the gas atom, so both are oxidised. Switch the old rule on and it names ' +
    'the oxygen jar "oxidation" and leaves the chlorine jar with no name at all, even though the two events are ' +
    'identical. A definition that gives one event two names is the wrong definition: losing electrons covers both ' +
    'jars with a single word.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Kabir\'s rule: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s rule: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._burns = { oxygen: new Burn(7), chlorine: new Burn(7) };
    this._pick = null;
    this._dialled = false;
    this._broke = false;
  }

  // -- Model ----------------------------------------------------------------------------

  enter(stage) {
    // The dial position is the learner's, and it stays where they left it: only a
    // fresh mount (the constructor) starts on the old rule switched off.
    for (const k of KEYS) this._burns[k].reset(k);
    if (stage !== S_SETUP) this._light();
  }

  /** Both lumps at once: the two jars are always showing the same thing. */
  _light() {
    for (const k of KEYS) this._burns[k].drop();
  }

  update(d) {
    for (const k of KEYS) this._burns[k].step(d);
  }

  busy() { return this.stage !== S_SETUP && KEYS.some((k) => this._burns[k].busy); }

  isControlHidden() { return this.stage === S_SETUP; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      this.mode = id;
      this._dialled = true;
      this._light();
      // The moment the rule breaks: the same event, and the rule has no word for it.
      if (id === 'on' && !this._broke) { this._broke = true; this.celebrate(340, 200, 26); }
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_SETUP) return;
    PICKS.forEach((q, i) => {
      if (Math.abs(p.y - L.PICK_Y) > 22) return;
      if (Math.abs(p.x - L.PICK_X[i]) > 110) return;
      if (this._pick === q.key) this._pick = null; else this._pick = q.key;
      this.requestUiUpdate?.();
    });
  }

  // -- Frame ----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawRule(ctx, c, t);
    KEYS.forEach((k, i) => this._drawColumn(ctx, c, t, k, i));
    this._drawPicks(ctx, c, t);
  }

  /** Kabir's rule on a card pinned to the wall, and the one chip that says where we are. */
  _drawRule(ctx, c, t) {
    const r = L.RULE;
    drawCard(ctx, c, r.x, r.y, r.w, r.h);
    drawKabir(ctx, c, 56, 90, 0.7, this._dialled ? 'proud' : 'think', t);
    pill(ctx, c, "Kabir's rule", 112, r.y + 22, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'oxidation = adding oxygen', 112, r.y + 52, { bg: c.warning, size: 15, align: 'left' });
    const say = this._say();
    pill(ctx, c, say.text, 500, r.y + r.h / 2, { bg: say.bg, size: 14 });
  }

  /** The one status chip: the prediction, then the dial, then the old rule's verdict. */
  _say() {
    const c = this.colors;
    if (this.stage === S_SETUP) {
      return this._pick
        ? { text: 'locked in', bg: c.good }
        : { text: 'predict: sodium in chlorine?', bg: c.accent };
    }
    if (!this._dialled) return { text: 'turn the dial', bg: c.accent };
    if (this.stage === S_NAILS) {
      return this.mode === 'on'
        ? { text: 'two names, one event', bg: c.bad }
        : { text: 'losing electrons: one word', bg: c.good };
    }
    return this.mode === 'on'
      ? { text: 'the rule cannot name it', bg: c.bad }
      : { text: 'one word for both jars', bg: c.good };
  }

  /** One column: the magnified transfer, the name the rule gives it, and the jar. */
  _drawColumn(ctx, c, t, key, i) {
    const g = GASES[key], burn = this._burns[key], x = L.COLS.xs[i];
    const live = this.stage !== S_SETUP || !!this._pick;
    const p = L.COLS.panel;
    drawCard(ctx, c, x - 152, p.y, 304, p.h);
    pill(ctx, c, `in ${g.label}`, x, L.COLS.gasY, { bg: gasChip(c, key), size: 15 });
    drawPair(ctx, c, x, L.COLS.cy, 180, t, live ? burn.x : -1, {
      a: 'Na', b: g.sym, r0: 17, dr: 13, nucleus: 12, sym: true, charges: false, happy: true,
    });
    const on = this.mode === 'on' && this.stage !== S_SETUP;
    // Before the learner has locked a pick, both columns read the same. The old
    // setup label was "chlorine: ?", and the "?" is the answer to the prediction
    // the beat asks for, so it gave the game away before the dial was ever turned.
    const name = this.stage === S_SETUP && !this._pick
      ? `${g.label}: ?`
      : NAMED[this.mode][key];
    pill(ctx, c, name, x, L.COLS.nameY, {
      bg: on && key === 'chlorine' ? c.bad : live && burn.x > 0.8 ? c.good : c.labelMuted, size: 14,
    });
    const box = { x0: x - L.COLS.jarW / 2, x1: x + L.COLS.jarW / 2, y0: L.COLS.jarY - L.COLS.jarH, y1: L.COLS.jarY };
    drawJarScene(ctx, c, box, key, live ? burn : null, t, { rise: 58 });
  }

  /** The prediction, and later the tick or the cross on it. */
  _drawPicks(ctx, c, t) {
    PICKS.forEach((q, i) => {
      const on = this._pick === q.key;
      const b = pill(ctx, c, q.label, L.PICK_X[i], L.PICK_Y, {
        bg: !on ? c.labelMuted : q.right ? c.good : c.bad, size: 15,
        scale: this.stage === S_SETUP && !this._pick ? 1 + 0.04 * Math.sin(t * 5) : 1,
      });
      if (on && this.stage !== S_SETUP) drawMark(ctx, c, b.x0 + b.w + 20, L.PICK_Y, q.right);
    });
  }
}
