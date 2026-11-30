/**
 * IceLatticeScene - blk-l02-04-04-s02 (observe). One jar of water, seen from a
 * little above. Count the molecules in the marked box at 20 degrees, cool the jar
 * until they lock into a cage, count again, then turn the frozen box and find the
 * holes in the cage.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - molecules are drawn bent; bonds are dotted pulls, not lines; time
 *               is slowed a trillionfold here and speeded up about half a million
 *               times in the pond.
 *   1 Liquid - 20 degrees, 47 molecules jostling inside the marked box. Drag the
 *               temperature, tap a molecule to see its bent shape and four sites.
 *   2 Cool   - cool it to zero: the tumbling stops, the bonds lock, four molecules
 *               are pushed out past the mark. 47 becomes 43.
 *   3 Lattice- turn the frozen box; the cage has holes in it. Tap one.
 *
 * Canvas: a crowd of molecules tumbling, then locking; the bonds blinking on and
 * off. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, drawShelf, font, mix, alpha, darken, rr, keepAwake } from '../shared/StoryKit.js';
import { drawReadout } from '../shared/CrowdKit.js';
import {
  JAR, WaterJar, drawVessel, drawVesselRim, drawJarContents, drawMolCloseup,
  N_LIQ, N_ICE, T_MELT, hbCol,
} from './IceKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_LIQUID = 1, S_COOL = 2, S_LATTICE = 3;

const CARD_X = 466, CARD_W = 198;
const PHASE = {
  liquid: { text: '20 \u00b0C', col: (c) => c.accent },
  cooling: { text: 'cooling', col: (c) => c.warning },
  freezing: { text: '0 \u00b0C: locking', col: (c) => c.accent },
  melting: { text: 'letting go', col: (c) => c.warning },
  warming: { text: 'warming', col: (c) => c.warning },
  ice: { text: '0 \u00b0C', col: (c) => c.accent },
};

export class IceLatticeScene extends StoryScene {
  static CONTINUOUS = true;    // a jiggling crowd of molecules: the motion IS the model
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;     // dragging on the jar turns the frozen box
  static ARIA_LABEL =
    'A jar of water seen from above, with a dashed circle marking a fixed volume. At 20 degrees 47 water molecules ' +
    'tumble inside the circle, joined and parted by dotted hydrogen bonds. Cool the jar to zero: the molecules stop ' +
    'tumbling and lock into an open cage of four bonds each, four of them pushed out past the marked circle, so the ' +
    'same box now holds 43. Turn the frozen jar and the cage has open holes in it.';

  static CONTROLS = [
    { type: 'slider', id: 'temp', label: 'Temperature:', min: 0, max: 20, step: 1, value: 20, suffix: ' \u00b0C' },
    { type: 'button', id: 'cool', label: 'Cool it to zero' },
    { type: 'button', id: 'melt', label: 'Warm it back' },
    { type: 'slider', id: 'turn', label: 'Turn the box:', min: 0, max: 30, step: 5, value: 0, suffix: '\u00b0' },
  ];

  constructor(container, config) {
    super(container, config);
    this._jar = new WaterJar(11);
    this._picked = false;
    this._cooled = false;
    this._turned = false;
    this._foundAt = -1;
    this._winAt = -1;
    this._dragFrom = null;
    this._dragSpin = 0;
    this._dragMoved = false;
    this._shownTemp = null;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.save(); g.translate(x, y); g.scale(0.85, 0.85);
        g.strokeStyle = mix(c.bgDeep, c.label, 0.5); g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, 0); g.lineTo(-9, -12); g.moveTo(0, 0); g.lineTo(9, -12); g.stroke();
        g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill();
        g.beginPath(); g.arc(-9, -12, 3.4, 0, Math.PI * 2); g.fillStyle = c.glass; g.fill();
        g.beginPath(); g.arc(9, -12, 3.4, 0, Math.PI * 2); g.fillStyle = c.glass; g.fill();
        g.restore();
      }, text: 'molecules are drawn bent', sub: 'real water is bent too, at 104 degrees' },
      { icon: (g, x, y) => {
        g.strokeStyle = hbCol(c); g.lineWidth = 2.5; g.setLineDash([3, 5]); g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - 17, y + 6); g.lineTo(x + 17, y - 6); g.stroke();
        g.setLineDash([]);
        g.beginPath(); g.arc(x - 17, y + 6, 2.6, 0, Math.PI * 2); g.fillStyle = hbCol(c); g.fill();
        g.beginPath(); g.arc(x + 17, y - 6, 2.6, 0, Math.PI * 2); g.fill();
      }, text: 'bonds drawn as dotted lines', sub: 'a bond is a pull, not a string' },
      { icon: (g, x, y) => {
        rr(g, x - 18, y - 11, 36, 22, 8);
        g.fillStyle = mix(c.bgDeep, c.accent, 0.28);
        g.fill();
      }, text: 'cage drawn wider than life', sub: 'the real gap grows by 3%' },
    ];
  }

  enter(stage) {
    this._picked = false;
    this._foundAt = -1;
    this._winAt = -1;
    this._cooled = false;
    this._turned = false;
    this._shownTemp = null;
    this._jar.reset(11);
    // A lesson resumed on the last beat lands on a frozen jar, not an empty one.
    if (stage === S_LATTICE) this._jar.freezeNow();
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'turn') return this.stage !== S_LATTICE;
    if (id === 'cool') return this.stage < S_COOL || this._jar.frozen;
    if (id === 'melt') return this.stage < S_COOL || !this._jar.frozen;
    return false;
  }

  isControlDisabled() { return this._jar.mode === 'cooling' || this._jar.mode === 'freezing'; }

  getControlValue(id) {
    if (id === 'temp') return Math.round(this._jar.tempC);
    if (id === 'turn') return Math.round((this._jar.spinGoal * 180) / Math.PI);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'temp') {
      // The temperature dial is a second way to the same place: drag it to zero
      // and the jar freezes, drag it up and the cage lets go.
      const v = +value;
      if (this._jar.freeze >= 1 && v > T_MELT) { this._jar.melt(); this.requestUiUpdate?.(); return; }
      this._jar.tempC = v;
      if (v <= T_MELT && this._jar.mode === 'liquid') {
        this._jar.mode = 'freezing';
        this._jar.phaseT = 0;
        this._cooled = true;
      }
    } else if (id === 'cool') {
      this._jar.cool();
      this._cooled = true;
    } else if (id === 'melt') {
      this._jar.melt();
    } else if (id === 'turn') {
      this._jar.setSpin((+value * Math.PI) / 180);
      this._turned = true;
    }
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (this.stage !== S_LATTICE || !this._jar.frozen) return;
    const q = this._jar.toLocal(p);
    if (Math.hypot(q.x, q.y) > JAR.r) return;
    this._dragFrom = this._jar.spinGoal;
    this._dragSpin = Math.atan2(q.y, q.x);
    this._dragMoved = false;
  }

  pointerMove(p) {
    if (this.stage !== S_LATTICE || !this._jar.frozen || this._dragFrom === null) return false;
    const q = this._jar.toLocal(p);
    if (Math.hypot(q.x, q.y) < 24) return false;
    const want = this._dragFrom + (Math.atan2(q.y, q.x) - this._dragSpin);
    if (Math.abs(want - this._jar.spinGoal) > 0.02) this._dragMoved = true;
    this._jar.setSpin(want);
    this._turned = true;
    return true;
  }

  pointerUp(p) {
    const wasDrag = this._dragMoved;
    this._dragFrom = null;
    this._dragMoved = false;
    if (this.stage === S_LENS) return;
    if (wasDrag) { this.requestUiUpdate?.(); return; }
    if (this.stage === S_COOL && !this._jar.frozen) {
      const q = this._jar.toLocal(p);
      if (Math.hypot(q.x, q.y) < JAR.r) { this._jar.cool(); this._cooled = true; this.requestUiUpdate?.(); }
      return;
    }
    if (this.stage === S_LATTICE && this._jar.frozen) {
      const hit = this._jar.tap(p);
      if (hit?.kind === 'hole') {
        this._foundAt = 0;
        if (hit.all && this._winAt < 0) { this._winAt = 0; this.celebrate(JAR.cx, JAR.cy - 40, 30); }
        this.requestUiUpdate?.();
      }
      if (hit?.kind === 'mol') this._picked = false;
    } else if (this.stage === S_LIQUID) {
      const hit = this._jar.tap(p);
      if (hit?.kind === 'mol') this._picked = true;
    }
  }

  update(d) {
    this._jar.step(d);
    if (this._foundAt >= 0 && this._foundAt < 4) this._foundAt += d;
    if (this._winAt >= 0 && this._winAt < 4) this._winAt += d;
    // A scripted cool moves the jar without the learner touching the dial, so the
    // bar is told to re-read it as it falls: otherwise the slider still reads 20
    // while the canvas shows a frozen jar.
    const shown = Math.round(this._jar.tempC);
    if (shown !== this._shownTemp) {
      this._shownTemp = shown;
      this.requestUiUpdate?.();
    }
    keepAwake(this, this._jar.busy);
  }

  busy() { return this._jar.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 24, 656, 444);
    const j = this._jar;
    const frozen = j.freeze >= 1;

    drawVessel(ctx, c, { ice: frozen, fill: frozen ? mix(c.bgDeep, c.glass, 0.6) : mix(c.bgSurface, c.water, 0.34) });
    drawJarContents(ctx, c, j, t, {
      mark: this.stage >= S_LIQUID, holes: this.stage === S_LATTICE, excess: this.stage >= S_COOL,
    });
    drawVesselRim(ctx, c);
    if (this.stage >= S_LIQUID) {
      const q = popAt(this.age, 0.15);
      pill(ctx, c, 'the marked box', JAR.cx, JAR.cy - JAR.mark - 16, { bg: c.accent, size: 14, ...(q ?? {}) });
    }
    if (this.stage === S_LENS) return;

    // Right column: what the box holds now.
    const ph = PHASE[j.mode] ?? PHASE.liquid;
    pill(ctx, c, ph.text, 30, 40, { bg: ph.col(c), size: 15, align: 'left' });
    drawReadout(ctx, c, CARD_X, 92, CARD_W, [
      { label: 'state', text: j.mode === 'freezing' ? 'locking' : frozen ? 'ice' : 'liquid', col: frozen || j.mode === 'freezing' ? c.accent : c.label },
      { label: 'molecules in', text: String(frozen ? N_ICE : N_LIQ), col: frozen ? c.warning : c.label },
    ], 'in the marked box');
    // A temperature strip: a moving bar, never a number that changes mid-beat.
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('0 to 20 degrees', CARD_X + 4, 202);
    rr(ctx, CARD_X + 4, 212, CARD_W - 8, 16, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    const k = Math.max(0, j.tempC) / 20;
    if (k > 0.01) {
      rr(ctx, CARD_X + 4, 210, (CARD_W - 8) * k, 16, 8);
      ctx.fillStyle = ph.col(c);
      ctx.fill();
    }
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(CARD_X + 4 + ((CARD_W - 8) * i) / 4, 212);
      ctx.lineTo(CARD_X + 4 + ((CARD_W - 8) * i) / 4, 228);
      ctx.strokeStyle = alpha(c.bgDeep, 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // The bonds as pips, not a number that changes every frame.
    const pips = 20;
    let on = 0;
    for (let i = 0; i < pips; i++) if (frozen || j.bonds[i % j.bonds.length]) on++;
    const cardY = 244, cardH = 92;
    rr(ctx, CARD_X, cardY + 4, CARD_W, cardH, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, CARD_X, cardY, CARD_W, cardH, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('hydrogen bonds', CARD_X + 12, cardY + 20);
    for (let i = 0; i < pips; i++) {
      const col = i % 4, row = (i / 4) | 0;
      const px = CARD_X + 20 + col * 46, py = cardY + 46 + row * 20;
      const lit = i < on;
      ctx.strokeStyle = lit ? hbCol(c) : alpha(c.stroke, 0.9);
      ctx.lineWidth = 3;
      ctx.setLineDash(lit ? [4, 3] : [1, 5]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - 9, py);
      ctx.lineTo(px + 9, py);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (frozen && this.stage === S_LATTICE) {
      pill(ctx, c, `${N_LIQ - N_ICE} pushed out`, CARD_X + CARD_W / 2, 372, { bg: c.bad, size: 15 });
      pill(ctx, c, `${N_ICE} in the box`, CARD_X + CARD_W / 2, 400, { bg: c.accent, size: 15 });
    }

    if (this.stage === S_LIQUID && this._picked) {
      const bx = CARD_X, by = 354;
      rr(ctx, bx, by + 4, CARD_W, 152, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, bx, by, CARD_W, 152, 11);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      drawMolCloseup(ctx, c, bx + CARD_W / 2, by + 52, 1.8, 0.35, { face: true });
      pill(ctx, c, 'bent, 104 degrees', bx + CARD_W / 2, by + 102, { bg: c.s6, size: 14 });
      pill(ctx, c, '4 bond sites', bx + CARD_W / 2, by + 130, { bg: hbCol(c), size: 14 });
    }

    // The beat's own callouts.
    if (this.stage === S_LIQUID && !this._picked) {
      pill(ctx, c, 'tap a molecule', W / 2 - 90, 482, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      pill(ctx, c, 'jostling at 20 degrees', W / 2 + 130, 482, { bg: c.labelMuted, size: 14 });
    } else if (this.stage === S_COOL) {
      if (!this._cooled) {
        pill(ctx, c, 'cool it to zero', W / 2, 482, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (j.mode === 'cooling') {
        pill(ctx, c, 'bonds holding on longer', W / 2, 482, { bg: c.warning, size: 15 });
      } else if (j.mode === 'freezing') {
        pill(ctx, c, 'locking into the cage', W / 2, 482, { bg: c.warning, size: 15 });
      } else {
        pill(ctx, c, `${N_ICE}, not ${N_LIQ}`, W / 2 - 74, 482, { bg: c.warning, size: 15 });
        pill(ctx, c, `${N_LIQ - N_ICE} pushed out`, W / 2 + 104, 482, { bg: c.bad, size: 15 });
      }
    } else if (this.stage === S_LATTICE) {
      const n = j.found.size;
      const bob = 1 + 0.05 * Math.sin(t * 5);
      const win = this._winAt >= 0 ? popAt(this._winAt, 0) : null;
      const items = n < 1
        ? [
          ['drag to turn the box', c.accent, bob],
          ['tap a hole', c.warning, bob],
          ['four bonds each', hbCol(c), 1],
        ]
        : n < 3
          ? [[`holes: ${n}`, c.good, 1], ['find 3', c.labelMuted, 1], ['the cage is open', c.good, 1]]
          : [
            ['holes: 3', c.good, 1],
            ['the cage is open', c.good, win?.scale ?? 1],
            ['empty space, not air', c.accent, 1],
          ];
      let total = 0;
      const widths = items.map(([label, , scale]) => (label.length * 15 * 0.55 + 24) * scale);
      total = widths.reduce((a, b) => a + b + 8, -8);
      let px = (W - total) / 2;
      items.forEach(([label, bg, scale], i) => {
        const w = pill(ctx, c, label, px, 470, { bg, size: 15, align: 'left', scale }).w;
        px += w + 8;
      });

    }
  }
}
