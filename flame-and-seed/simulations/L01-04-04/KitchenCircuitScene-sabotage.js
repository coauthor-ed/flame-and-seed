/**
 * KitchenCircuitScene-sabotage - blk-l01-04-04-s02 (observe). Take a working
 * salt-water circuit apart one part at a time, saying what the LED will do
 * before each pull; then build a sugar-water circuit and try every one of
 * Kabir's fixes, ending on the one that works.
 *
 * Beats (the slide's three paragraphs, splitSteps() counts 3):
 *   0 Lens    - the honesty card over the complete circuit: the parts are
 *               removable blocks, the water is cut open and magnified.
 *   1 Remove  - tap a part to pick it up, say what the LED will do, pull it
 *               out. Four results go into the strip; all four read dark.
 *   2 Fixes   - the same rig, now sugar water. Warm it, stir it, add more
 *               sugar: dark, dark, dark. Tap water instead: a faint glow, and
 *               a few ion dots appear (confetti - this is the find).
 *
 * Canvas: the part lifting off, ions streaming between the pencil leads and the
 * LED lighting are continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, ellipse, alpha, mix, outBack, drawWall } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  RIG, Circuit, drawBench, drawBattery, drawWires, drawPlug, drawPencil, drawBeaker, drawLed,
  drawMeter, drawJar, drawStream, drawResults, partHit, partRect,
} from './KitchenCircuitKit.js';

const S_LENS = 0, S_REMOVE = 1, S_FIXES = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_REMOVE, dwellMs: null }],
  [{ idx: S_FIXES, dwellMs: null }],
];

const PULL_S = 0.55;                                    // a part lifting off the rig
// The result strip runs on two lines: the measured reading on the first, the
// learner's grade on it on the second. RIG.rowY is [478, 504]; the chips are 27
// tall, so those two rows would overlap by a pixel and the two filled stadiums
// would run together. These are the same rows, opened out by a few pixels.
const STRIP_Y = [470, 503];
const LABEL = { battery: 'battery', wire: 'wire', water: 'water', solid: 'solid' };
const FIXES = [
  { id: 'warm', label: 'Warm it', name: 'warm' },
  { id: 'stir', label: 'Stir it', name: 'stirred' },
  { id: 'more', label: 'More sugar', name: 'more sugar' },
  { id: 'tap', label: 'Tap water', name: 'tap water' },
];

export class KitchenCircuitSceneSabotage extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A kitchen circuit you take apart. Start with salt water, pick up one part, say what the LED will do, and pull it ' +
    'out: the battery, the wire, the water and the salt each leave the LED dark, so every part is needed. Then the ' +
    'same rig with sugar water: warming it, stirring it and adding more sugar all leave the LED dark, but tap water ' +
    'makes it glow faintly, because tap water already carries a few dissolved minerals that are ions.';

  static CONTROLS = [
    { type: 'button', id: 'dark', label: 'LED: dark' },
    { type: 'button', id: 'faint', label: 'LED: faint' },
    { type: 'button', id: 'bright', label: 'LED: bright' },
    { type: 'button', id: 'pull', label: 'Pull it out' },
    { type: 'button', id: 'warm', label: 'Warm it' },
    { type: 'button', id: 'stir', label: 'Stir it' },
    { type: 'button', id: 'more', label: 'More sugar' },
    { type: 'button', id: 'tap', label: 'Tap water' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Circuit();
    this._rows = [];
    this._pulls = 0;
    this._fixes = 0;
    this._sel = null;
    this._guess = null;
    this._pull = -1;
    this._pullPart = null;
    this._doneAt = -1;
    this._foundAt = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        rr(g, x - 20, y - 10, 15, 20, 4); g.fillStyle = c.s2; g.fill();
        rr(g, x + 5, y - 10, 15, 20, 4); g.fillStyle = mix(c.bgSurface, c.s2, 0.4); g.fill();
      }, text: 'parts are removable blocks' },
      { icon: (g, x, y) => {
        rr(g, x - 15, y - 12, 30, 24, 7); g.fillStyle = alpha(c.water, 0.35); g.fill();
        g.strokeStyle = c.glass; g.lineWidth = 2; g.stroke();
        g.beginPath(); g.arc(x - 6, y + 2, 3.4, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill();
        g.beginPath(); g.arc(x + 6, y - 4, 3.4, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
      }, text: 'water cut open, 1000x', sub: 'a real glass is far too small to see' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 9, y, 8, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
        g.beginPath(); g.arc(x + 9, y, 8, 0, Math.PI * 2); g.fillStyle = mix(c.bgSurface, c.broth, 0.6); g.fill();
      }, text: 'ions: charged dots' },
    ];
  }

  enter(stage) {
    this._rows = [];
    this._pulls = 0;
    this._fixes = 0;
    this._sel = null;
    this._guess = null;
    this._pull = -1;
    this._pullPart = null;
    this._doneAt = -1;
    this._foundAt = -1;
    if (stage === S_FIXES) this._app.setup({ solute: 'sugar', water: 'distilled' });
    else this._app.setup({ solute: 'salt', water: 'distilled' });
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    const fix = FIXES.some((f) => f.id === id);
    return this.stage === S_REMOVE ? fix : !fix;
  }

  isControlDisabled(id) {
    if (this.stage === S_FIXES) return this._app.busy;
    return !this._sel || this._pull >= 0;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (this.stage === S_REMOVE) {
      if (id === 'pull') this._pullNow();
      else if (id === 'dark' || id === 'faint' || id === 'bright') this._guess = id;
    } else {
      this._runFix(id);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_REMOVE || this._pull >= 0) return;
    const part = partHit(p, RIG);
    if (!part) return;
    if (this._sel === part) this._pullNow();
    else { this._sel = part; this._guess = null; }
  }

  _pullNow() {
    if (!this._sel || this._pull >= 0) return;
    this._pullPart = this._sel;
    this._pull = 0;
    this._app.has[this._sel] = false;
    this._sel = null;
  }

  _runFix(id) {
    const a = this._app;
    if (a.busy) return;
    if (id === 'warm') a.heat = 1;
    else if (id === 'stir') a.stir = 1;
    else if (id === 'more') a.solidAmt = 1.4;
    else if (id === 'tap') a.water = 'tap';
    else return;
    a.start(id);
  }

  update(d) {
    const end = this._app.advance(d);
    if (end) this._logFix(end);
    if (this._pull >= 0) {
      this._pull = Math.min(1, this._pull + d / PULL_S);
      if (this._pull >= 1) { this._pull = -1; this._logPull(); }
    }
  }

  _logPull() {
    const part = this._pullPart;
    const read = this._app.read();
    const g = this._guess;
    // Two chips, on two lines: what the LED did, and what the learner said it would
    // do. Weld the grade onto the reading and a red cross in front of "wire: dark"
    // reads as a comment on the reading rather than on the guess.
    this._rows.push({ text: `${part === 'solid' ? this._app.solute : part}: ${read}`, tone: 'mute', row: 0 });
    if (g != null) {
      // "you: bright", not "you said bright": four graded chips have to fit on one
      // 680-wide line under four result chips, and the long form runs off the end.
      this._rows.push({
        text: `you: ${g}`, row: 1,
        tone: g === read ? 'good' : 'bad',
        mark: g === read ? 'good' : 'bad',
      });
    }
    this._pullPart = null;
    this._guess = null;
    this._pulls += 1;
    if (this._pulls >= 4 && this._doneAt < 0) {
      this._doneAt = this.clock;
      this.celebrate(RIG.led.x, RIG.led.yTop + 10, 22);
    }
    this.requestUiUpdate?.();
  }

  _logFix(name) {
    const read = this._app.read();
    const f = FIXES.find((x) => x.id === name);
    this._rows.push({ text: `${f ? f.name : name}: ${read}`, tone: read === 'dark' ? 'mute' : 'good', row: 0 });
    this._fixes += 1;
    if (name === 'tap' && this._foundAt < 0) {
      this._foundAt = this.clock;
      this.celebrate(RIG.led.x, RIG.led.yTop + 10, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._app.busy || this._pull >= 0; }

  /** Kabir watches the LED: thinking while it works, pleased when it lands. */
  _mood() {
    if (this.stage === S_LENS) return 'think';
    if (this.stage === S_REMOVE) return this._pulls >= 4 ? 'proud' : 'think';
    return this._foundAt >= 0 ? 'proud' : 'oops';
  }

  draw(ctx, c, t) {
    const a = this._app;
    const st = this.stage;
    const lift = (part) => (this._pullPart === part ? outBack(this._pull) : 0);
    const pouring = a.run === 'more' ? a.runU : 0;

    drawWall(ctx, c);
    // Kabir stands behind the wall shelf, so the shelf hides his collar.
    drawKabir(ctx, c, 46, 210, 0.58, this._mood(), t);
    drawBench(ctx, c, RIG);
    drawWires(ctx, c, RIG, a.has.wire);
    drawPlug(ctx, c, RIG, a.has.wire);
    drawBattery(ctx, c, RIG, { on: a.has.battery, lift: lift('battery') });
    if (st === S_FIXES) this._drawWarm(ctx, c, t, a);
    drawBeaker(ctx, c, RIG, {
      on: a.has.water, lift: lift('water'), lit: a.led,
      ions: a.has.water ? a.ionN() : 0,
      mols: a.has.water ? a.molN() : 0,
      sludge: a.solidAmt,
    }, t);
    // The leads stand in the water, so they are drawn over the glass.
    drawPencil(ctx, c, RIG, RIG.elec[0], a.led);
    drawPencil(ctx, c, RIG, RIG.elec[1], a.led);
    if (st === S_FIXES && a.stir) this._drawSpoon(ctx, c, a);
    drawJar(ctx, c, RIG, a.solute, { on: a.has.solid, lift: lift('solid') }, t);
    if (a.has.solid) drawStream(ctx, c, RIG, t, pouring);
    drawLed(ctx, c, RIG, a.led, t);
    drawMeter(ctx, c, RIG, a.led);

    if (st === S_LENS) return;                    // the card covers the rest

    this._drawTags(ctx, c, t, a);
    this._drawSel(ctx, c, t);
    this._drawChips(ctx, c, t, a);
    drawResults(ctx, c, this._rows, STRIP_Y[0], STRIP_Y[1]);
  }

  /** The little tags that name the four blocks. */
  _drawTags(ctx, c, t, a) {
    pill(ctx, c, 'battery', 146, 230, { bg: a.has.battery ? c.labelMuted : c.bad, size: 14 });
    pill(ctx, c, 'wire', 270, 218, { bg: a.has.wire ? c.labelMuted : c.bad, size: 14 });
    pill(ctx, c, 'water', RIG.beaker.x + RIG.beaker.w / 2, RIG.labelY,
      { bg: a.has.water ? c.labelMuted : c.bad, size: 14 });
    pill(ctx, c, a.solute, RIG.jar.x + RIG.jar.w / 2, RIG.labelY,
      { bg: a.has.solid ? c.labelMuted : c.bad, size: 14 });
  }

  /** The dashed ring on the part the learner has picked up. */
  _drawSel(ctx, c, t) {
    if (this.stage !== S_REMOVE || !this._sel) return;
    const r = partRect(RIG, this._sel);
    if (!r) return;
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -t * 14;
    rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 11);
    ctx.stroke();
    ctx.restore();
  }

  _drawChips(ctx, c, t, a) {
    const st = this.stage;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    pill(ctx, c, st === S_FIXES ? 'sugar water' : 'salt water', 16, 34,
      { bg: st === S_FIXES ? c.broth : c.s1, size: 15, align: 'left' });
    const read = a.read();
    pill(ctx, c, `LED: ${read}`, RIG.led.x, RIG.led.legY + 58,
      { bg: read === 'dark' ? c.labelMuted : read === 'faint' ? c.warning : c.good, size: 15 });

    if (st === S_REMOVE) {
      pill(ctx, c, `pulled ${this._pulls} of 4`, 664, 34, { bg: c.labelMuted, size: 14, align: 'right' });
      let text = 'tap a part to pull it out';
      let bg = c.accent;
      if (this._pulls >= 4) { text = 'every part: dark'; bg = c.good; }
      else if (this._sel && this._guess) { text = 'now pull it out'; bg = c.accent; }
      else if (this._sel) { text = 'say what will happen'; bg = c.warning; }
      pill(ctx, c, text, 350, RIG.hintY, { bg, size: 15, ...(bg === c.accent ? pulse : {}) });
      return;
    }

    // Beat 2: the fixes.
    pill(ctx, c, `tried ${this._fixes} of 4`, 664, 34, { bg: c.labelMuted, size: 14, align: 'right' });
    if (this._foundAt >= 0) {
      const q = popAt(this.clock - this._foundAt, 0.2);
      if (q) pill(ctx, c, 'only tap water glows', 350, RIG.hintY, { bg: c.good, size: 16, ...q });
      if (q) pill(ctx, c, 'a few ions', 500, 320, { bg: c.s1, size: 14, ...q });
      return;
    }
    pill(ctx, c, 'try a fix on the sugar water', 350, RIG.hintY, { bg: c.accent, size: 15, ...pulse });
  }

  /** The thermometer, once the sugar water has been warmed. */
  _drawWarm(ctx, c, t, a) {
    if (!a.heat) return;
    const x = 215, y0 = 268, y1 = 346;
    rr(ctx, x - 6, y0, 12, y1 - y0, 6);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.25);
    ctx.fill();
    rr(ctx, x - 3, y0 + 8, 6, y1 - y0 - 20, 3);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    const k = 0.82;
    rr(ctx, x - 3, y1 - 20 - (y1 - y0 - 30) * k, 6, (y1 - y0 - 30) * k, 3);
    ctx.fillStyle = c.s6;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y1 - 4, 10, 0, Math.PI * 2);
    ctx.fillStyle = c.s6;
    ctx.fill();
    pill(ctx, c, '60 C', x, y0 - 18, { bg: c.s6, size: 14 });
    for (let i = 0; i < 2; i++) {
      const ph = (t * 0.5 + i * 0.5) % 1;
      ctx.save();
      ctx.globalAlpha = 0.75 * Math.sin(ph * Math.PI);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 18 + i * 10, y0 + 6 - ph * 22);
      ctx.quadraticCurveTo(x + 24 + i * 10, y0 - ph * 22, x + 18 + i * 10, y0 - 6 - ph * 22);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** The spoon, turning while the sugar water is stirred. */
  _drawSpoon(ctx, c, a) {
    const cx = RIG.beaker.x + RIG.beaker.w / 2;
    const cy = RIG.beaker.y + 78;
    const spin = a.run === 'stir' ? a.runU * Math.PI * 6 : 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    ctx.scale(0.6, 1);
    rr(ctx, -4, -18, 8, 78, 4);
    ctx.fillStyle = mix(c.waste, c.labelMuted, 0.4);
    ctx.fill();
    ellipse(ctx, 0, -26, 15, 20, 0);
    ctx.fillStyle = mix(c.waste, c.labelMuted, 0.6);
    ctx.fill();
    ellipse(ctx, -4, -30, 8, 10, 0);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.3);
    ctx.fill();
    ctx.restore();
  }
}
