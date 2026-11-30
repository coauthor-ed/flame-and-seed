/**
 * FatBuilderScene - blk-l04-03-02-s02 (observe). The fat builder: pick a fatty
 * acid off the shelf, snap its carboxyl onto one of glycerol's three hydroxyls,
 * and catch the water that falls out. Do it three times and read the numbers.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens card - skeletons as before; the escaping water is real; the seed's
 *                 catalyst is not drawn.
 *   1 The parts - glycerol on the bench and four acids to choose from.
 *   2 Snap     - one link at a time: the acid arrives, the two spare pieces
 *                 leave together, and the water is caught in the jar.
 *   3 Read it  - the finished triglyceride: count the oxygens, count the waters.
 *
 * Canvas: a chain unrolling, three pieces flying apart and a water arcing into a
 * jar are all continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, rr, alpha, mix, darken, lighten, leader, drawShelf } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  ACIDS, GLY_STEP, OR, CR, HR, JAR_SLOTS,
  FatBuild, fatGraph, glycerolGraph, acidGraph, placeGraph, drawGraph, drawBall, drawBond, drawWater,
  drawCatchJar, drawBench, drawBenchCard, meetPoint, arcPoint, formulaOf,
} from './FatKit.js';

const S_LENS = 0, S_PARTS = 1, S_SNAP = 2, S_READ = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PARTS, dwellMs: null }],
  [{ idx: S_SNAP, dwellMs: null }],
  [{ idx: S_READ, dwellMs: null }],
];

const SHELF_Y = 466;
const MOLE = { x: 130, y: 176 };       // the glycerol's middle carbon
const RECORD = { x: 206, y: 300, w: 450 };
const WATCH = { x: 606, y: 64, s: 0.30 };   // Kabir, on his own little wall shelf
const VIAL = { w: 120, h: 106, y: 428, x0: 100, gap: 152 };
const VIALS = ACIDS.map((a, i) => ({ a, x: VIAL.x0 + i * VIAL.gap }));

export class FatBuilderScene extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Build a fat on the bench. Take glycerol, which has three hydroxyls, and a fatty acid, which is a long ' +
    'hydrocarbon chain with a carboxyl on the end. Snap the carboxyl onto a hydroxyl and a water molecule leaves: ' +
    'the oxygen and hydrogen of the carboxyl go, with the hydrogen of the hydroxyl. Do it three times and you ' +
    'have a triglyceride, C51H98O6 for three sixteen-carbon acids, with six oxygens left and three water ' +
    'molecules caught.';

  static CONTROLS = [
    { type: 'select', id: 'acid', label: 'Fatty acid:', options: [
      { value: 'lauric', label: 'lauric, 12 C' },
      { value: 'palmitic', label: 'palmitic, 16 C' },
      { value: 'stearic', label: 'stearic, 18 C' },
      { value: 'oleic', label: 'oleic, 18 C, kinked' },
    ] },
    { type: 'button', id: 'snap', label: 'Snap the link' },
    { type: 'button', id: 'again', label: 'Build again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new FatBuild();
    this._landAge = -1;
    this._picked = 'palmitic';
    this._cheer = false;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 6, y, 8, 0, Math.PI * 2); g.fillStyle = darken(c.label, 0.1); g.fill();
        g.beginPath(); g.arc(x + 8, y, 8, 0, Math.PI * 2); g.fillStyle = mix(c.waste, c.labelMuted, 0.15); g.fill();
      }, text: 'skeletons: balls and sticks' },
      { icon: (g, x, y) => drawWater(g, c, x, y, 0.8, { letter: false }), text: 'the escaping water is real' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.strokeStyle = c.warning; g.lineWidth = 3; g.setLineDash([4, 4]); g.stroke();
      }, text: 'the seed catalyst: not drawn', sub: 'you meet it in Book V' },
    ];
  }

  enter(stage) {
    // The build is the lesson: it carries from the picking beat to the reading
    // beat, and is only thrown away if the learner goes back to the shelf.
    if (stage === S_PARTS) {
      this._app.reset(this._picked);
      this._landAge = -1;
      this._cheer = false;
    }
    // A learner who lands straight on the reading beat still has to find
    // something to count, so the last links are made for them. finishAll()
    // also cancels a link still being snapped, which would otherwise land on
    // top of this and push the fat past three.
    if (stage === S_READ && this._app.links < 3) {
      this._app.finishAll();
      this._landAge = 0;
      this._cheer = true;
    }
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_PARTS) return id !== 'acid';
    if (this.stage === S_SNAP) return id === 'again';
    return id !== 'again';
  }

  isControlDisabled(id) { return id === 'snap' && (this._app.busy || this._app.done); }

  getControlValue(id) { return id === 'acid' ? this._app.acid.id : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'acid') { this._picked = value; this._app.reset(value); this._landAge = -1; }
    else if (id === 'snap') this._app.snap();
    else if (id === 'again') { this._picked = this._app.acid.id; this._app.reset(this._picked); this._landAge = -1; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_PARTS) {
      const v = VIALS.find((b) => Math.abs(p.x - b.x) < VIAL.w / 2 + 8 && p.y > 300 && p.y < 470);
      if (v) { this._picked = v.a.id; this.onControlChange('acid', v.a.id); }
      return;
    }
    if (this.stage === S_SNAP && !this.isControlDisabled('snap')) this._app.snap();
  }

  update(d) {
    if (this._cheer) { this._cheer = false; this.celebrate(340, 190, 30); }
    if (this._landAge >= 0) this._landAge += d;
    const ended = this._app.step(d);
    if (ended === 'land') {
      this._landAge = 0;
      if (this._app.done) this.celebrate(340, 190, 30);
    }
  }

  busy() { return this._app.busy; }

  draw(ctx, c, t) {
    drawBench(ctx, c, SHELF_Y);
    this._drawWatcher(ctx, c, t);
    if (this.stage === S_PARTS) {
      this._drawParts(ctx, c, t);
    } else {
      this._drawBuild(ctx, c, t);
      this._drawRecord(ctx, c);
    }
    this._chips(ctx, c, t);
  }

  /** Kabir, tucked behind his own wall shelf, watching the bench. */
  _drawWatcher(ctx, c, t) {
    drawKabir(ctx, c, WATCH.x, WATCH.y, WATCH.s, this._mood(), t);
    drawShelf(ctx, c, WATCH.x - 58, WATCH.x + 62, WATCH.y);
  }

  _mood() {
    if (this._app.done) return 'proud';
    return this._app.busy ? 'think' : 'proud';
  }

  // -- beat 1: the parts on the bench -------------------------------------------
  _drawParts(ctx, c, t) {
    const g = glycerolGraph(340, 150);
    placeGraph(g, 0, 0, 0.86, 340, 150);
    drawGraph(ctx, c, g);
    pill(ctx, c, 'glycerol', 130, 150, { bg: c.labelMuted, size: 15 });
    leader(ctx, 176, 150, 298, 150, c.labelMuted, 0.7);
    pill(ctx, c, 'three hydroxyls', 566, 150, { bg: c.accent, size: 15 });
    leader(ctx, 492, 150, 382, 150, c.accent, 0.7);
    this._vialShelf(ctx, c);
    VIALS.forEach((b) => this._vial(ctx, c, b, t));
  }

  _vialShelf(ctx, c) {
    const y = 430;
    const wood = darken(c.wood, 0.32);
    rr(ctx, 24, y + 4, 632, 14, 7);
    ctx.fillStyle = darken(wood, 0.35);
    ctx.fill();
    rr(ctx, 24, y, 632, 14, 7);
    ctx.fillStyle = wood;
    ctx.fill();
    ctx.fillStyle = lighten(wood, 0.25);
    ctx.fillRect(32, y + 2, 616, 3);
  }

  _vial(ctx, c, b, t) {
    const on = b.a.id === this._app.acid.id;
    const x = b.x, w = VIAL.w, y0 = VIAL.y - VIAL.h;
    ctx.save();
    rr(ctx, x - w / 2, y0 + 5, w, VIAL.h, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, x - w / 2, y0, w, VIAL.h, 12);
    ctx.fillStyle = alpha(c.glass, on ? 0.24 : 0.12);
    ctx.fill();
    ctx.strokeStyle = alpha(c.glass, on ? 0.95 : 0.55);
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x - 19, y0 - 20, 38, 26, 8);
    ctx.fillStyle = alpha(c.glass, on ? 0.85 : 0.5);
    ctx.fill();
    if (on) {
      rr(ctx, x - w / 2 - 7, y0 - 7, w + 14, VIAL.h + 14, 16);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
    miniTail(ctx, c, b.a, x + 6, y0 + 44, on);
    pill(ctx, c, b.a.tag, x, y0 + 84, { bg: on ? c.good : c.labelMuted, size: 14 });
    pill(ctx, c, b.a.name, x, y0 - 34, { bg: on ? c.accent : c.labelMuted, size: 14 });
    if (on) tick(ctx, c, x + w / 2 - 6, y0 + 12, 12);
  }

  // -- beats 2 and 3: the fat on the bench ----------------------------------------
  _drawBuild(ctx, c, t) {
    const app = this._app;
    const u = app.busy ? app.p : 0;
    const slot = app.slot;
    const gy = MOLE.y + (slot - 1) * GLY_STEP;
    const g = fatGraph(MOLE.x, MOLE.y, { acid: app.acid, links: app.links, hide: u > 0.42 ? [slot] : [] });
    if (this.stage === S_READ) for (const a of g.atoms) if (a.el === 'O') a.o = { ring: c.accent };
    drawGraph(ctx, c, g);
    // The acid waiting its turn, ghosted on the free hydroxyl, and a socket.
    if (!app.done && !app.busy && this.stage === S_SNAP) {
      const ghost = acidGraph(MOLE.x + 82, gy, app.acid);
      ctx.save();
      ctx.globalAlpha *= 0.44;
      drawGraph(ctx, c, ghost);
      ctx.restore();
      const ox = g.atoms[g.sites[slot].o].x;
      ctx.save();
      ctx.globalAlpha *= 0.6 + 0.3 * Math.sin(t * 5);
      ctx.beginPath();
      ctx.arc(ox, gy, 27, 0, Math.PI * 2);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.restore();
      leader(ctx, ox + 28, gy, MOLE.x + 74, gy, c.accent, 0.55);
    }
    if (u > 0) this._drawRun(ctx, c, t, u, slot, gy, g.atoms[g.sites[slot].o]);
    drawCatchJar(ctx, c, app.waters, t, {
      label: this.stage === S_READ ? '3 waters caught' : 'what fell out',
      labelBg: this.stage === S_READ ? c.water : c.labelMuted,
      pop: this._landAge >= 0 && this._landAge < 0.45 ? popAt(this._landAge, 0) : null,
    });
  }

  /** One link, from the acid arriving to the water landing in the jar. */
  _drawRun(ctx, c, t, u, slot, gy, siteO) {
    const app = this._app;
    const ccx = MOLE.x + 82;
    // The polar end pops in at the slot; the chain unrolls out of it.
    const grow = Math.max(0, Math.min(1, (u - 0.1) / 0.32));
    const ig = acidGraph(ccx, gy, app.acid, { grow });
    const pop = outBackS(Math.min(1, u / 0.26));
    const hx = ig.atoms[ig.cc].x, hy = ig.atoms[ig.cc].y;
    for (const i of [ig.cc, ig.oc, ig.oh, ig.hh].filter((k) => k >= 0)) {
      const a = ig.atoms[i];
      if (u > 0.42) a.gone = true;
      else {
        a.x = hx + (a.x - hx) * pop;
        a.y = hy + (a.y - hy) * pop;
        a.r *= 0.5 + 0.5 * pop;
      }
    }
    drawGraph(ctx, c, ig);
    // The acid has arrived: the carboxyl carbon is bonded to the hydroxyl oxygen.
    if (u > 0.34) drawBond(ctx, c, siteO, { x: ccx, y: gy, r: CR }, 1);

    // Phase 2: the acid's O-H and the hydroxyl's H leave together.
    if (u > 0.42) {
      const e = Math.min(1, (u - 0.42) / 0.26);
      const s = e * e * (3 - 2 * e);
      const M = meetPoint(MOLE.x, gy);
      if (u <= 0.68) {
        const pieces = [
          { el: 'O', r: OR, from: { x: ccx + 30, y: gy + 30 }, to: M },
          { el: 'H', r: HR, from: { x: ccx + 54, y: gy + 50 }, to: { x: M.x - 15, y: M.y - 12 } },
          { el: 'H', r: HR, from: { x: MOLE.x + 68, y: gy + 22 }, to: { x: M.x + 15, y: M.y - 12 } },
        ];
        for (const p of pieces) {
          const q = arcPoint(p.from, p.to, s, 60);
          drawBall(ctx, c, p.el, q.x, q.y, p.r, { letter: p.el === 'O' });
        }
        drawWater(ctx, c, M.x, M.y, 0.62 + 0.3 * s, { face: true });
      } else {
        // Phase 3: the water flies to the jar.
        const f = Math.min(1, (u - 0.68) / 0.32);
        const dest = JAR_SLOTS[Math.min(2, app.waters)];
        const p = arcPoint(M, { x: dest[0], y: dest[1] }, f, 70);
        drawWater(ctx, c, p.x, p.y, 0.92, { face: true });
      }
    }
  }

  // -- the record ------------------------------------------------------------------
  _drawRecord(ctx, c) {
    const app = this._app;
    const rows = [
      { label: 'oxygens in the parts', text: String(app.oxyIn) },
      { label: 'waters caught', text: `${app.waters} / 3` },
      { label: 'oxygens in the fat', text: String(app.oxyFat) },
      { label: 'formula', text: formulaOf(app.acid, app.links), col: app.links ? c.good : c.labelMuted },
    ];
    drawBenchCard(ctx, c, RECORD.x, RECORD.y, RECORD.w, rows, 'the record');
    pill(ctx, c, `${app.links} of 3 links`, RECORD.x + RECORD.w - 12, RECORD.y + 16,
      { bg: app.done ? c.good : c.labelMuted, size: 14, align: 'right' });
  }

  _chips(ctx, c, t) {
    if (this.stage === S_LENS) return;
    if (this.stage === S_PARTS) {
      pill(ctx, c, 'pick a fatty acid', W / 2, 26,
        { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const app = this._app;
    pill(ctx, c, `fatty acid: ${app.acid.n} C`, 24, 26, { bg: c.labelMuted, size: 15, align: 'left' });
    if (this.stage === S_SNAP && !app.done && !app.busy) {
      pill(ctx, c, `snap it onto hydroxyl ${app.links + 1}`, W / 2, 26,
        { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (app.done) {
      const q = popAt(this._landAge, 0.15);
      if (q) pill(ctx, c, 'a triglyceride', W / 2, 26, { bg: c.good, size: 16, ...q });
    }
    if (this.stage === S_READ) {
      const d = popAt(this.age, 0.4);
      if (d) pill(ctx, c, `count them: ${app.oxyFat} oxygens`, 340, 286, { bg: c.accent, size: 15, ...d });
    }
  }
}

// -- small pieces of the bench ----------------------------------------------------

function outBackS(u) {
  const s = 1.70158, x = Math.max(0, Math.min(1, u)) - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
}

/** A tick, drawn as strokes, never as a glyph. */
function tick(ctx, c, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.good, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.good;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.44, y + r * 0.02);
  ctx.lineTo(x - r * 0.12, y + r * 0.36);
  ctx.lineTo(x + r * 0.46, y - r * 0.34);
  ctx.stroke();
  ctx.restore();
}

/** A little chain inside a bottle: a carboxyl end and a tail with the right count. */
function miniTail(ctx, c, acid, cx, cy, lit) {
  const n = acid.n;
  const w = 38;
  const px = (i) => cx - w + (2 * w * i) / (n - 1);
  const py = (i) => cy + (acid.kinked && (i === 8 || i === 9) ? -9 : 0);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(px(0), py(0));
  for (let i = 1; i < n; i++) ctx.lineTo(px(i), py(i));
  ctx.strokeStyle = darken(c.label, 0.2);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  for (let i = 1; i < n; i++) {
    ctx.save();
    ctx.strokeStyle = darken(c.labelMuted, 0.2);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px(i), py(i) - 6);
    ctx.lineTo(px(i), py(i) + 6);
    ctx.stroke();
    ctx.restore();
  }
  // the carboxyl end: the only polar spot on the whole bottle
  drawBall(ctx, c, 'C', px(0) - 12, py(0), 7, { letter: false });
  drawBall(ctx, c, 'O', px(0) - 12, py(0) - 15, 6.5, { letter: false });
  drawBall(ctx, c, 'O', px(0) - 12, py(0) + 15, 6.5, { letter: false });
  if (lit) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(px(0) - 12, py(0) - 15, 12, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.warning, 0.9);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
}
