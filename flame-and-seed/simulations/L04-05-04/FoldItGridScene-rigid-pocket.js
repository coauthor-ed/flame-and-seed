/**
 * FoldItGridScene-rigid-pocket - blk-l04-05-04-s06 (what-if). Kabir's world where a
 * pocket never bends. Two pockets side by side, the same molecule offered to both,
 * and a dial that makes the real fold rigid too.
 *
 * Beats (splitSteps() counts 3, STEP setup / run / nails):
 *   0 Setup  - Kabir's rigid pocket and the real, slightly flexible one, the two
 *              molecules waiting, and the question to commit to before the dial
 *              appears. Every control is hidden here.
 *   1 Run   - the dial. Offered the molecule that fits exactly, both pockets take
 *              it: the rigid one grips hard, the real one closes a little on it.
 *              Offered the slightly small one, the rigid pocket cannot close
 *              around it and loses it, while the real pocket bends and holds it.
 *              The dial makes the real fold rigid too, and it loses that one as
 *              well: rigidity costs range, not grip.
 *   2 Nails  - the same two results on screen, and the name of the model.
 *
 * Canvas: two jaws that close by different amounts, molecules offered, held or
 * rattling their way out, a real dial on the bench, Kabir in the margin; labels
 * are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, drawWall, drawCard, darken, font, rr, alpha,
  Flight, Script, drawJaw, drawMolecule, drawMark, drawKabir, drawTray,
} from './FoldItKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const PANEL_L = { x: 24, y: 100, w: 300, h: 292 };
const PANEL_R = { x: 356, y: 100, w: 300, h: 292 };
const JAW_L = { x: 174, y: 244 };
const JAW_R = { x: 506, y: 244 };
const START_Y = 152;
const TRAY_R = 30;
const FLOOR = 322;
const VERDICT_Y = 360;
const R_BIG = 18;
const R_SMALL = 12;

export class FoldItGridSceneRigidPocket extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two pockets side by side. On the left Kabir\'s rigid pocket, which never bends; on the right the real, slightly '
    + 'flexible one. The dial turns the real pocket rigid as well. Offered the molecule that fits exactly, the rigid '
    + 'pocket takes it and grips it hard, while the real pocket closes a little on it and holds. Offered a molecule '
    + 'slightly too small, it rattles in the rigid pocket and is lost, while the real pocket bends its lips a little '
    + 'and holds that too.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Rigid pocket: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Rigid pocket: ON', inactiveBg: 'var(--bg-surface)' },
    {
      type: 'select', id: 'shape', label: 'Offer:',
      options: [
        { value: 'fit', label: 'the one that fits' },
        { value: 'small', label: 'slightly too small' },
      ],
    },
    { type: 'button', id: 'go', label: 'Offer it' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._found = false;
    this._shape = 'fit';
    this._bend = [0, 0];
    this._shiver = [0, 0];   // counts down while a too-small molecule rattles its way out
    this._res = [null, null];
    this._fl = new Flight({ floor: FLOOR });
    this._fr = new Flight({ floor: FLOOR });
    this._fl.onArrive = () => this._land(0);
    this._fr.onArrive = () => this._land(1);
    this._script = new Script([]);
  }

  // -- the model ---------------------------------------------------------------

  /**
   * What each pocket does with the offered molecule: [left, right].
   * A rigid, already-complementary pocket is a good fit and grips hard; what it
   * cannot do is close around a molecule that is merely close. So the only
   * difference between the two pockets is which molecules they can take, and
   * the dial shows what the real fold loses when it is made rigid.
   */
  _outcome(shape, world) {
    if (shape === 'fit') return world ? ['holds, tight', 'holds, tight'] : ['holds, tight', 'holds, bent'];
    return world ? ['no fit', 'no fit'] : ['no fit', 'holds, bent'];
  }

  _piece(i) { return i ? this._fr : this._fl; }
  _jaw(i) { return i ? JAW_R : JAW_L; }
  _rigid(i) { return i === 0 || this.mode === 'on'; }
  _fits(i) { const r = this._res[i]; return !!r && r.startsWith('holds'); }

  _land(i) {
    const f = this._piece(i);
    if (this._fits(i)) { f.land('seat'); return; }
    if (this._rigid(i)) {
      // it went in, and there is nothing to close around it: it shakes loose
      f.rattle();
      this._shiver[i] = 1;
      return;
    }
    f.land('fall');
  }

  _offerBoth() {
    this._shiver = [0, 0];
    for (let i = 0; i < 2; i++) {
      const jw = this._jaw(i);
      this._piece(i).begin(jw.x, START_Y, jw.x, jw.y);
    }
  }

  _offer() {
    this._res = this._outcome(this._shape, this.mode === 'on');
    this._offerBoth();
    this._dialled = true;
    if (this._shape === 'small' && this.mode === 'off' && !this._found) {
      // the finding: a slightly wrong-sized molecule does fit, if the fit can bend
      this._found = true;
      this.celebrate(JAW_R.x, JAW_R.y);
    }
    this.requestUiUpdate?.();
  }

  enter(stage) {
    this.mode = 'off';               // every beat opens in the real world
    this._dialled = false;
    this._found = false;
    this._shape = 'fit';
    this._bend = [0, 0];
    this._shiver = [0, 0];
    this._res = [null, null];
    this._fl.put(JAW_L.x, START_Y, 'rest');
    this._fr.put(JAW_R.x, START_Y, 'rest');
    const acts = stage === S_RUN
      ? [{ at: 1.1, do: () => this._offer() }]
      : stage === S_NAILS
        ? [
          { at: 0.4, do: () => this._offer() },
          { at: 4.4, do: () => { this._shape = 'small'; this._res = this._outcome('small', this.mode === 'on'); this._offerBoth(); } },
        ]
        : [];
    this._script = new Script(acts, this.age);
  }

  // -- controls ----------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  // only a molecule on its way to a pocket blocks the next offer; one still
  // tumbling to the floor does not
  isControlDisabled(id) { return id === 'go' && (this._fl.st === 'fly' || this._fr.st === 'fly'); }

  getControlValue(id) { return id === 'shape' ? this._shape : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._shape = 'fit';
      this._dialled = true;
      this._res = this._outcome('fit', this.mode === 'on');
      this._offerBoth();
    } else if (id === 'shape') {
      this._shape = value;
      this._res = [null, null];      // the last result was about the other molecule
    } else if (id === 'go') {
      this._offer();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    for (let i = 0; i < 2; i++) {
      const jw = this._jaw(i);
      if (Math.hypot(p.x - jw.x, p.y - jw.y) < 58) { this._offer(); return; }
    }
  }

  // -- the tick ------------------------------------------------------------------

  update(d) {
    this._script.step(this.age);
    this._fl.step(d);
    this._fr.step(d);
    for (let i = 0; i < 2; i++) {
      const seated = this._piece(i).st === 'seat';
      const bend = seated && !this._rigid(i) ? 1 : 0;
      this._bend[i] = ease(this._bend[i], bend, d, 4);
      if (this._shiver[i] > 0) {
        this._shiver[i] -= d;
        if (this._shiver[i] <= 0) { this._shiver[i] = 0; this._piece(i).eject(110, -120); }
      }
    }
  }

  busy() { return this._fl.moving() || this._fr.moving() || !this._script.done; }

  // -- the frame --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'predict: does a slightly wrong size fit?', W / 2, 40,
        { bg: c.warning, size: 15, ...p });
    } else {
      this._dial(ctx, c);
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 108, 60,
          { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
    }
    this._panel(ctx, c, t, 0, PANEL_L);
    this._panel(ctx, c, t, 1, PANEL_R);
    this._bottom(ctx, c, t);
  }

  _panel(ctx, c, t, i, box) {
    const f = this._piece(i);
    const jw = this._jaw(i);
    const rigid = this._rigid(i);
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    const label = i === 0 ? "Kabir's pocket" : this.mode === 'on' ? 'the real fold, made rigid' : 'the real fold';
    pill(ctx, c, label, box.x + box.w / 2, box.y, { bg: i === 0 ? c.s6 : c.accent, size: 14 });
    drawTray(ctx, c, jw.x, START_Y + 8, TRAY_R, {
      mol: false, col: this._shape === 'small' ? c.s5 : c.broth,
    });
    ellipseFloor(ctx, c, box.x + box.w / 2, FLOOR);
    drawJaw(ctx, c, jw.x, jw.y, {
      bend: this._bend[i], rigid, col: i === 0 ? c.s5 : c.s4,
      slot: this._shape === 'small' ? R_SMALL : R_BIG,
    });
    // the tremor of a rattling piece comes from Flight.at(), via rattleK
    const [mx, my] = f.at(t);
    drawMolecule(ctx, c, mx, my, this._shape === 'small' ? R_SMALL : R_BIG, {
      col: this._shape === 'small' ? c.s5 : c.broth,
      mood: this._shiver[i] > 0 ? 'oh' : f.st === 'seat' ? 'happy' : f.st === 'rest' ? 'flat' : 'oh',
    });
    const res = this._res[i];
    if (!res) return;
    const ok = res.startsWith('holds');
    void ok;
    drawMark(ctx, c, box.x + 54, VERDICT_Y, 11, ok);
    pill(ctx, c, res, box.x + 152, VERDICT_Y, { bg: ok ? c.good : c.bad, size: 15 });
  }

  /** The dial, drawn on the bench as well as sitting in the control bar. */
  _dial(ctx, c) {
    const y = 48, h = 30, w = 92, gap = 8;
    const x0 = W / 2 - w - gap / 2;
    const x1 = W / 2 + gap / 2;
    const on = this.mode === 'on';
    const lit = on ? c.s6 : c.accent;
    for (const [x, txt, isLit] of [[x0, 'bends', !on], [x1, 'rigid', on]]) {
      const fill = isLit ? lit : c.raised;
      rr(ctx, x, y + 3, w, h, 9);
      ctx.fillStyle = darken(fill, 0.3);
      ctx.fill();
      rr(ctx, x, y, w, h, 9);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isLit ? c.bgDeep : c.label;
      ctx.fillText(txt, x + w / 2, y + h / 2 + 1);
    }
    // the pointer under the lit half
    const px = (on ? x1 : x0) + w / 2;
    ctx.beginPath();
    ctx.moveTo(px - 9, y + h + 3);
    ctx.lineTo(px + 9, y + h + 3);
    ctx.lineTo(px, y + h + 13);
    ctx.closePath();
    ctx.fillStyle = darken(lit, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px - 9, y + h + 1);
    ctx.lineTo(px + 9, y + h + 1);
    ctx.lineTo(px, y + h + 11);
    ctx.closePath();
    ctx.fillStyle = lit;
    ctx.fill();
    // the caption names the state the lit half stands for, so it never
    // contradicts the dial it sits above
    pill(ctx, c, on ? 'the pocket is rigid and never bends' : 'the pocket bends a little to grip',
      W / 2, 28, { bg: c.labelMuted, size: 14 });
  }

  _bottom(ctx, c, t) {
    const mood = this.stage === S_SETUP ? 'proud' : this.stage === S_RUN ? 'think' : 'oops';
    drawKabir(ctx, c, 78, 498, 0.8, mood, t);
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'Lock and key', 330, 424, { bg: c.s6, size: 14 });
      pill(ctx, c, 'a fit can bend', 330, 462, { bg: c.accent, size: 14 });
      return;
    }
    if (this.stage === S_RUN) {
      // the nudge toward the finding: the second shape is the one that teaches
      if (this._dialled && this._shape === 'fit') {
        pill(ctx, c, 'now the smaller one', 430, 448,
          { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      return;
    }
    const p = popAt(this.age, 5.2);
    if (p) pill(ctx, c, 'a fit can bend the piece', 440, 424, { bg: c.accent, size: 15, ...p });
    pill(ctx, c, 'Lock and Shape, not lock and key', 440, 468, { bg: c.broth, size: 15 });
  }
}

/** The pool at the foot of a panel, where a turned-away molecule lands. */
function ellipseFloor(ctx, c, cx, y) {
  ctx.beginPath();
  ctx.ellipse(cx, y, 70, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.glass, 0.16);
  ctx.fill();
}

/** Exponential approach that snaps, so the jaws stop exactly on their mark. */
function ease(v, target, d, rate) {
  if (Math.abs(target - v) < 0.01) return target;
  const nv = v + (target - v) * Math.min(1, d * rate);
  return Math.abs(target - nv) < 0.01 ? target : nv;
}
