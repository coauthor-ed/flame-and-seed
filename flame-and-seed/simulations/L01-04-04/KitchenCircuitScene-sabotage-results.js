/**
 * KitchenCircuitScene-sabotage-results - blk-l01-04-04-s03 (explain). The result
 * of taking the circuit apart, one paragraph per beat: all four parts are
 * needed, the sugar was never in the circuit, none of Kabir's fixes work, tap
 * water is the one that does, the difference is charged against uncharged, and
 * the gap (why) is left open for Book II.
 *
 * Beats (splitSteps counts 6):
 *   0 Removals - the battery, the wire, the water and the salt each come out
 *                in turn; the LED goes dark four times and the strip fills.
 *   1 Sugar    - the same glass, now sugar water: take the sugar out and
 *                nothing changes, because it was never doing anything.
 *   2 Fixes    - three glasses side by side: warmed, stirred, more sugar. All
 *                three LEDs dark.
 *   3 Tap      - tap water instead: a faint glow, and a few ion dots.
 *   4 Split    - the two waters magnified side by side: charged dots streaming
 *                against whole blobs wandering (confetti - the resolve).
 *   5 Grip     - water, salt and sugar as three cards: water is the medium the
 *                other two come apart in, salt comes apart, sugar does not, and
 *                the reason is a question mark, not an answer.
 *
 * Canvas: the parts lifting off, the ions streaming and the two magnified
 * waters are continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, ellipse, blob, leader, alpha, mix, darken, lighten, outBack, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  RIG, Circuit, phase, drawBench, drawBattery, drawWires, drawPlug, drawPencil, drawBeaker, drawLed,
  drawMeter, drawJar, drawStream, drawResults, drawTrial,
} from './KitchenCircuitKit.js';

const S_REMOVALS = 0, S_SUGAR = 1, S_FIXES = 2, S_TAP = 3, S_SPLIT = 4, S_GRIP = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_REMOVALS, dwellMs: null }],
  [{ idx: S_SUGAR, dwellMs: null }],
  [{ idx: S_FIXES, dwellMs: null }],
  [{ idx: S_TAP, dwellMs: null }],
  [{ idx: S_SPLIT, dwellMs: null }],
  [{ idx: S_GRIP, dwellMs: null }],
];

const TRIAL_S = 1.0;                                     // one removal, out and back
const REMOVALS = [
  { part: 'battery', name: 'battery' },
  { part: 'wire', name: 'wire' },
  { part: 'water', name: 'water' },
  { part: 'solid', name: 'salt' },
];
const GLASS = { x: 62, y: 214, w: 252, h: 182 };        // beat 4's two magnified waters
const GLASS2 = { x: 366, y: 214, w: 252, h: 182 };
const CARDS = [
  // Water is the medium the other two come apart in, not a third source of charge:
  // its glass is drawn empty and its card is neutral, which is what Circuit.ionFrac()
  // says as well (distilled water carries no dissolved minerals).
  { name: 'water', x: 32, mark: 'the medium, not the source', tone: 'mute' },
  { name: 'salt', x: 242, mark: 'comes apart', tone: 'good' },
  { name: 'sugar', x: 452, mark: 'stays whole', tone: 'bad' },
];

export class KitchenCircuitSceneSabotageResults extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What taking the circuit apart showed. Remove the battery, the wire, the water or the salt from a working ' +
    'salt-water circuit and the LED goes dark every single time, so all four parts are needed. Take the sugar out ' +
    'of a sugar-water circuit and nothing changes, because it was never doing anything: warming it, stirring it and ' +
    'adding more sugar all leave the LED dark. Tap water is the one thing that works, and only faintly, because tap ' +
    'water already carries a few dissolved minerals. Magnified side by side, salt water is full of charged dots that ' +
    'stream between the leads while sugar water is full of whole uncharged blobs that wander, so the difference is ' +
    'in how each one is held together - and that is still an open question.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Run it again' }];

  constructor(container, config) {
    super(container, config);
    this._app = new Circuit();
    this._rows = [];
    this._runAge = 0;
    this._logged = {};
    this._flags = {};
    this._lift = null;
    this._splitBurst = false;
  }

  enter(stage) {
    this._app.setup({ solute: stage >= S_SUGAR ? 'sugar' : 'salt', water: 'distilled' });
    this._again(stage);
  }

  _again(stage = this.stage) {
    this._rows = [];
    this._runAge = 0;
    this._logged = {};
    this._flags = {};
    this._lift = null;
    this._splitBurst = false;
    if (stage === S_REMOVALS || stage === S_SUGAR) this._app.setup({ solute: stage === S_SUGAR ? 'sugar' : 'salt' });
    else if (stage === S_TAP) this._app.setup({ solute: 'sugar' });
    else if (stage === S_SPLIT) this._app.setup({ solute: 'salt' });
    this.requestUiUpdate?.();
  }

  isControlHidden() { return false; }
  isControlDisabled() { return false; }
  onControlChange(id) { if (this._guard(id)) this._again(); }

  pointerUp() { this._again(); }

  _row(text, tone = 'mute', mark = '') {
    this._rows.push({ text, tone, mark });
    this.requestUiUpdate?.();
  }

  // -- The scripted beats ------------------------------------------------------------

  _stepRemovals(k) {
    const total = REMOVALS.length * TRIAL_S;
    if (k > total + 0.05) {
      this._lift = null;
      for (const r of REMOVALS) this._app.has[r.part] = true;
      return;
    }
    const i = Math.min(REMOVALS.length - 1, Math.floor(k / TRIAL_S));
    const u = k / TRIAL_S - i;
    const cur = REMOVALS[i];
    this._app.has[cur.part] = u >= 0.72;
    this._lift = { part: cur.part, u: u < 0.3 ? outBack(u / 0.3) : u > 0.72 ? Math.max(0, 1 - (u - 0.72) / 0.28) : 1 };
    if (u > 0.34 && !this._logged[i]) {
      this._logged[i] = 1;
      this._row(`${cur.name}: ${this._app.read()}`);
    }
  }

  _stepSugar(k) {
    const out = k > 0.3;
    this._app.has.solid = !out;
    this._lift = { part: 'solid', u: Math.min(1, k / 0.3) };
    if (k > 0.5 && !this._logged.s) {
      this._logged.s = 1;
      this._row('sugar out: still dark');
    }
  }

  _stepTap(k) {
    if (k > 0.7) this._app.water = 'tap';
  }

  update(d) {
    // _runAge counts from the moment this beat's run started, not from the
    // mount, so a learner who sat through the beats before this one sees the
    // same beat run at the same speed as one who walked straight to it.
    this._runAge += d;
    const k = this._runAge;
    if (this.stage === S_REMOVALS) this._stepRemovals(k);
    else if (this.stage === S_SUGAR) this._stepSugar(k);
    else if (this.stage === S_TAP) this._stepTap(k);
    this._app.advance(d);
    if (this.stage === S_SPLIT && k > 1.1 && !this._splitBurst) {
      this._splitBurst = true;
      this.celebrate(340, 250, 30);
    }
  }

  busy() {
    const k = this._runAge;
    if (this.stage === S_REMOVALS) return k < REMOVALS.length * TRIAL_S + 0.5;
    if (this.stage === S_SUGAR) return k < 2.2;
    if (this.stage === S_TAP) return k < 3.2;
    if (this.stage === S_FIXES) return k < 2.4;
    if (this.stage === S_SPLIT) return k < 2.0;
    if (this.stage === S_GRIP) return k < 2.6;
    return false;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    if (st === S_FIXES) { this._drawFixes(ctx, c, t); return; }
    else if (st === S_SPLIT) this._drawSplit(ctx, c, t);
    else if (st === S_GRIP) this._drawGrip(ctx, c, t);
    else {
      this._drawRig(ctx, c, t);
      if (st === S_REMOVALS) this._drawRemovalChips(ctx, c, t);
      if (st === S_SUGAR) this._drawSugarChips(ctx, c, t);
      if (st === S_TAP) this._drawTapChips(ctx, c, t);
    }
    drawResults(ctx, c, this._rows, RIG.rowY[0]);
  }

  /** Beats 0, 1 and 3: the one kitchen circuit, drawn over and over. */
  _drawRig(ctx, c, t) {
    const a = this._app;
    const lift = (part) => (this._lift && this._lift.part === part ? this._lift.u : 0);
    drawKabir(ctx, c, 46, 210, 0.58, this.stage === S_TAP ? 'proud' : 'think', t);
    drawBench(ctx, c, RIG);
    drawWires(ctx, c, RIG, a.has.wire);
    drawPlug(ctx, c, RIG, a.has.wire);
    drawBattery(ctx, c, RIG, { on: a.has.battery, lift: lift('battery') });
    drawBeaker(ctx, c, RIG, {
      on: a.has.water, lift: lift('water'), lit: a.led,
      ions: a.ionN(), mols: a.molN(), sludge: a.solidAmt,
    }, t);
    drawPencil(ctx, c, RIG, RIG.elec[0], a.led);
    drawPencil(ctx, c, RIG, RIG.elec[1], a.led);
    drawJar(ctx, c, RIG, a.solute, { on: a.has.solid, lift: lift('solid') }, t);
    if (a.has.solid) drawStream(ctx, c, RIG, t, 0);
    drawLed(ctx, c, RIG, a.led, t);
    drawMeter(ctx, c, RIG, a.led);
    pill(ctx, c, 'battery', 146, 230, { bg: a.has.battery ? c.labelMuted : c.bad, size: 14 });
    pill(ctx, c, 'wire', 270, 218, { bg: a.has.wire ? c.labelMuted : c.bad, size: 14 });
    pill(ctx, c, 'water', RIG.beaker.x + RIG.beaker.w / 2, RIG.labelY, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, a.solute, RIG.jar.x + RIG.jar.w / 2, RIG.labelY, { bg: c.labelMuted, size: 14 });
  }

  _drawRemovalChips(ctx, c, t) {
    pill(ctx, c, 'salt water', 16, 34, { bg: c.s1, size: 15, align: 'left' });
    const done = this._rows.length >= 4;
    const q = popAt(done ? this._runAge - REMOVALS.length * TRIAL_S : 99, 0.1);
    if (done) {
      if (q) pill(ctx, c, 'every part: dark', 350, RIG.hintY, { bg: c.good, size: 16, ...q });
    } else {
      pill(ctx, c, 'one part out at a time', 350, RIG.hintY, { bg: c.accent, size: 15 });
    }
  }

  _readChip(ctx, c, y) {
    const read = this._app.read();
    pill(ctx, c, `LED: ${read}`, RIG.led.x, y,
      { bg: read === 'dark' ? c.labelMuted : read === 'faint' ? c.warning : c.good, size: 15 });
  }

  _drawSugarChips(ctx, c, t) {
    const k = this._runAge;
    this._readChip(ctx, c, RIG.led.legY + 58);
    pill(ctx, c, 'sugar water', 16, 34, { bg: c.broth, size: 15, align: 'left' });
    const q = popAt(k, 0.6);
    if (q) pill(ctx, c, 'no change', 350, RIG.hintY, { bg: c.labelMuted, size: 16, ...q });
  }

  _drawTapChips(ctx, c, t) {
    const k = this._runAge;
    this._readChip(ctx, c, RIG.led.legY + 58);
    pill(ctx, c, 'sugar water + tap', 16, 34, { bg: c.broth, size: 15, align: 'left' });
    const q = popAt(k, 1.1);
    if (q) pill(ctx, c, 'a few ions', 500, 320, { bg: c.s6, size: 14, ...q });
    if (q) {
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      leader(ctx, 500, 320, 424, 330, alpha(c.labelMuted, 0.8));
      ctx.restore();
    }
    const q2 = popAt(k, 1.5);
    if (q2) pill(ctx, c, 'faint, from the water', 350, RIG.hintY, { bg: c.warning, size: 16, ...q2 });
  }

  // -- Beat 2: the three fixes, side by side ---------------------------------------

  _drawFixes(ctx, c, t) {
    const k = this._runAge;
    drawKabir(ctx, c, 46, 210, 0.58, 'oops', t);
    drawShelf(ctx, c, 20, 660, RIG.benchY);
    const trials = [
      { x: 92, kind: 'heat', label: 'warmed', read: 'warmed 60 C: dark' },
      { x: 272, kind: 'mols', label: 'stirred', read: 'stirred: dark' },
      { x: 452, kind: 'sludge', label: 'more sugar', read: 'more sugar: dark' },
    ];
    pill(ctx, c, 'sugar water', 16, 34, { bg: c.broth, size: 15, align: 'left' });
    pill(ctx, c, 'three fixes, one dark LED each', 350, RIG.hintY, { bg: c.accent, size: 15 });
    trials.forEach((tr, i) => {
      const q = popAt(k, 0.15 + i * 0.35);
      const cx = tr.x + 68;
      if (q) {
        const s = 0.86 + 0.14 * q.scale;
        ctx.save();
        ctx.globalAlpha *= q.alpha;
        ctx.translate(cx, 372);
        ctx.scale(s, s);
        ctx.translate(-cx, -372);
        drawTrial(ctx, c, tr.x, 250, 136, 146, { kind: tr.kind, lit: 0 }, t);
        ctx.restore();
        pill(ctx, c, 'dark', cx + 38, 220, { bg: mix(c.bgSurface, c.labelMuted, 0.45), size: 14, ...q });
        pill(ctx, c, tr.read, cx, 424, { bg: c.labelMuted, size: 14, ...q });
      }
    });
  }

  // -- Beat 4: the two waters, magnified -------------------------------------------

  _drawSplit(ctx, c, t) {
    const k = this._runAge;
    const u = Math.min(1, k / 0.9);
    drawShelf(ctx, c, 20, 660, RIG.benchY);
    pill(ctx, c, 'two waters, magnified', 16, 34, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'only one of the two', 350, RIG.hintY, { bg: c.warning, size: 16 });
    this._bigGlass(ctx, c, GLASS, t, true, u);
    this._bigGlass(ctx, c, GLASS2, t, false, u);
    const q = popAt(k, 0.9), q2 = popAt(k, 1.3);
    if (q) pill(ctx, c, 'salt water', GLASS.x + GLASS.w / 2, 424, { bg: c.s1, size: 15, ...q });
    if (q2) pill(ctx, c, 'sugar water', GLASS2.x + GLASS2.w / 2, 424, { bg: c.broth, size: 15, ...q2 });
    if (q) pill(ctx, c, 'charged dots', GLASS.x + GLASS.w / 2, 180, { bg: c.good, size: 16, ...q });
    if (q2) pill(ctx, c, 'whole, no charge', GLASS2.x + GLASS2.w / 2, 180, { bg: c.labelMuted, size: 16, ...q2 });
  }

  /** A magnified water: big glass, two leads, and what is actually in it. */
  _bigGlass(ctx, c, g, t, salt, u) {
    const cx = g.x + g.w / 2;
    const surf = g.y + 34;
    const s = 0.82 + 0.18 * outBack(u);
    ctx.save();
    ctx.globalAlpha *= Math.min(1, u * 2);
    ctx.translate(cx, g.y + g.h);
    ctx.scale(s, s);
    ctx.translate(-cx, -(g.y + g.h));
    rr(ctx, g.x + 3, g.y + 6, g.w, g.h, 13);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    rr(ctx, g.x, g.y, g.w, g.h, 13);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.14);
    ctx.fill();
    ctx.save();
    rr(ctx, g.x + 6, g.y + 6, g.w - 12, g.h - 12, 10);
    ctx.clip();
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.3);
    ctx.fillRect(g.x, surf, g.w, g.h);
    ctx.beginPath();
    ctx.ellipse(cx, surf, (g.w - 12) / 2, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.5);
    ctx.fill();
    // The leads, standing in the middle of the magnified water.
    for (const ex of [cx - 46, cx + 46]) {
      rr(ctx, ex - 5, g.y + 12, 10, g.h - 30, 4);
      ctx.fillStyle = mix(c.wood, c.s8, 0.28);
      ctx.fill();
      rr(ctx, ex - 5, surf, 10, g.h - 30 - surf + g.y, 4);
      ctx.fillStyle = mix(mix(c.wood, c.s8, 0.28), c.water, 0.42);
      ctx.fill();
    }
    if (salt) {
      for (let i = 0; i < 22; i++) {
        const p = phase(i);
        const sign = i % 2 ? -1 : 1;
        const uu = ((p.u + (sign > 0 ? -1 : 1) * t * 0.07 * p.sp) % 1 + 1) % 1;
        this._ion(ctx, c, g.x + 22 + uu * (g.w - 44), surf + 22 + p.v * (g.h - 76), 8, sign);
      }
    } else {
      for (let i = 0; i < 10; i++) {
        const p = phase(i + 20);
        const mx = g.x + 26 + p.u * (g.w - 52) + Math.sin(t * 0.5 * p.sp + p.ph) * 20;
        const my = surf + 26 + p.v * (g.h - 84) + Math.cos(t * 0.42 * p.sp + p.ph * 1.7) * 10;
        this._mol(ctx, c, mx, my, 11, t, p.ph);
      }
    }
    ctx.restore();
    rr(ctx, g.x, g.y, g.w, g.h, 13);
    ctx.strokeStyle = c.glass;
    ctx.lineWidth = 3;
    ctx.stroke();
    ellipse(ctx, g.x + 18, g.y + 54, 5, 22, 0);
    ctx.fillStyle = alpha(c.glass, 0.5);
    ctx.fill();
    ctx.restore();
  }

  _ion(ctx, c, x, y, r, sign) {
    const col = sign > 0 ? c.s6 : c.s1;
    ctx.beginPath();
    ctx.arc(x, y + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - r * 0.32, y - r * 0.34, r * 0.3, r * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (sign > 0) {
      ctx.moveTo(x - r * 0.34, y); ctx.lineTo(x + r * 0.34, y);
      ctx.moveTo(x, y - r * 0.34); ctx.lineTo(x, y + r * 0.34);
    } else ctx.moveTo(x - r * 0.34, y); ctx.lineTo(x + r * 0.34, y);
    ctx.stroke();
  }

  _mol(ctx, c, x, y, r, t, ph) {
    const col = mix(c.bgSurface, c.broth, 0.82);
    blob(ctx, x, y + 2, r, r * 0.86, 6, 0.1, ph + t * 0.6);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    blob(ctx, x, y, r, r * 0.86, 6, 0.1, ph + t * 0.6);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.16, -0.5);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
  }

  // -- Beat 5: the open question -----------------------------------------------------

  _drawGrip(ctx, c, t) {
    const k = this._runAge;
    drawKabir(ctx, c, 46, 478, 0.6, 'think', t);
    drawShelf(ctx, c, 20, 660, 470);
    pill(ctx, c, 'water, salt, sugar', 16, 34, { bg: c.labelMuted, size: 15, align: 'left' });
    CARDS.forEach((card, i) => {
      const q = popAt(k, 0.2 + i * 0.4);
      if (!q) return;
      const x = card.x, y = 150, w = 196, h = 220;
      rr(ctx, x + 2, y + 5, w, h, 12);
      ctx.fillStyle = darken(c.bgSurface, 0.35);
      ctx.fill();
      rr(ctx, x, y, w, h, 12);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      // A little glass of that one, and what it does in water. Water's glass is
      // left empty: nothing is dissolved in it, and that is the point of its card.
      const kind = card.name === 'sugar' ? 'mols' : card.name === 'water' ? 'clear' : 'ions';
      drawTrial(ctx, c, x + 53, y + 26, 90, 76, { kind, lit: 0, noLed: 1 }, t);
      pill(ctx, c, card.name, x + w / 2, y + 128, { bg: card.name === 'sugar' ? c.broth : c.s1, size: 16 });
      const wq = popAt(k, 0.6 + i * 0.4);
      if (wq) {
        pill(ctx, c, card.mark, x + w / 2, y + 176,
          { bg: card.tone === 'good' ? c.good : card.tone === 'mute' ? c.labelMuted : c.bad, size: 14, ...wq });
      }
    });
    const q = popAt(k, 1.6), q2 = popAt(k, 2.0);
    if (q) pill(ctx, c, 'the grip between atoms', 340, 62, { bg: c.accent, size: 16, ...q });
    if (q2) {
      const x = 528;
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, 62, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, '?', x, 62, { bg: c.warning, size: 22, ...q2 });
    }
  }
}
