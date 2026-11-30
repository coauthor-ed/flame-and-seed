/**
 * LeafColourScene - blk-l05-09-02-s02 (observe). Why is a leaf green? Shine the
 * six colours of the torch at it one at a time, read how much of each is
 * absorbed, plot the six numbers, then take the Lens inside: the cell, the
 * chloroplast, the thylakoid, and one chlorophyll with its fixed rungs.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - the Lens card over the plant on the bench: photons drawn with
 *               the colour they carry, the leaf measured as a real one would
 *               be, the chloroplast drawn 10 000 times big.
 *   1 Shine  - Kabir's torch on the left, the leaf on the bench; every colour
 *               that lands goes into the record card on the right, absorbed
 *               and thrown back. Six chips under the bench pick the colour;
 *               nothing happens until the learner shines one.
 *   2 Plot   - the plant small at the top, the six numbers plotted as bars
 *               against the spectrum they came from: two peaks, one dip.
 *   3 Inside - the Lens goes in: leaf, cell, chloroplast, thylakoid, one
 *               chlorophyll. At the molecule the colours are shone one at a
 *               time on the molecule alone, and the rungs say which lift an
 *               electron and which match no rung.
 *
 * Canvas: photons in flight, an electron hopping a rung, the zoom opening
 * through four walls; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader, drawWall, drawShelf, ellipse, mix, alpha, darken, lighten } from '../shared/StoryKit.js';
import {
  LAY, ZOOMS, BANDS, bandOf, bandColOf, RUNGS, yOfEv, evOf, rungOf, fitsRung,
  zoomHit, drawLeaf, drawPot, drawTorch, torchMouth, drawBeam, drawAbsPanel, drawAbsPlot, drawBandChips,
  bandChipW, drawCellRoom, drawNucleus, drawChloroplast, drawGranum, drawBilayer, drawChlorophyll,
  drawRungs, rungSpot, LeafRig,
} from './LeafColourKit.js';
import { drawPhoton } from '../L01-03-04/ShellLadderKit.js';
import { arrow } from '../shared/HillKit.js';

/** The times sign, written as a code so the file stays ASCII. */
const TIMES = String.fromCharCode(215);

const S_LENS = 0, S_SHINE = 1, S_PLOT = 2, S_INSIDE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SHINE, dwellMs: null }],
  [{ idx: S_PLOT, dwellMs: null }],
  [{ idx: S_INSIDE, dwellMs: null }],
];
/** The zoom ladder's chips down the right-hand panel, and the rows under them. */
const ZC = { x: LAY.panel.x + LAY.panel.w / 2, y0: 104, dy: 38 };
/** The plant as it is drawn small, above the plot. */
const LITTLE = { x: 168, y: 124, rx: 124, ry: 54 };
const PLOT_CHIPS = { x: 20, y: 192 };
const SHINE_CHIPS = { x: 20, y: 478 };

export class LeafColourScene extends StoryScene {
  static CONTINUOUS = false;      // every flight and hop is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A leaf under six colours of light. The leaf absorbs most of every colour: about 91 per cent of red, 92 of ' +
    'blue, and 75 of green, the least of the six. So the record has two peaks and a shallow dip, and green is ' +
    'the colour that comes back out the most. The Lens then goes ' +
    'inside: into a leaf cell, into a chloroplast with its two membranes and its stacks of flat thylakoid discs, ' +
    'into one thylakoid membrane, and out to a single chlorophyll. Shone on that molecule alone, red, blue and ' +
    'violet photons lift an electron up one of three fixed rungs, while green, yellow and orange match no gap ' +
    'between the rungs, lift no electron, and mostly pass the molecule by.';

  static CONTROLS = [
    { type: 'select', id: 'colour', label: 'Light:', options: [
      { value: 'violet', label: 'violet' }, { value: 'blue', label: 'blue' }, { value: 'green', label: 'green' },
      { value: 'yellow', label: 'yellow' }, { value: 'orange', label: 'orange' }, { value: 'red', label: 'red' },
    ] },
    { type: 'button', id: 'shine', label: 'Shine it' },
    { type: 'button', id: 'deeper', label: 'Look closer' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new LeafRig();
    this._picked = 'red';
    this._fullAge = -1;
    this._foundAge = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 17, y);
          for (let i = 1; i <= 12; i++) g.lineTo(x - 17 + (i * 34) / 12, y + Math.sin(i * 0.9) * 6);
          g.strokeStyle = c.s1;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.stroke();
        },
        text: 'photons wear the colour they carry',
        sub: 'a real photon has no colour',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 17, y + 8);
          g.lineTo(x - 3, y - 8);
          g.lineTo(x + 17, y - 8);
          g.lineTo(x + 17, y + 8);
          g.closePath();
          g.fillStyle = c.mold;
          g.fill();
          g.beginPath();
          g.moveTo(x - 17, y + 8);
          g.lineTo(x - 3, y - 8);
          g.lineTo(x - 5, y - 8);
          g.lineTo(x - 19, y + 8);
          g.closePath();
          g.fillStyle = c.glass;
          g.fill();
        },
        text: 'the leaf is measured as a real one',
        sub: 'absorbed and thrown back',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.ellipse(x, y - 10 + i * 9, 16, 5, 0, 0, Math.PI * 2);
            g.fillStyle = i % 2 ? c.mold : mix(c.mold, c.bgDeep, 0.3);
            g.fill();
          }
        },
        text: 'the chloroplast is 10 000 times big',
        sub: 'with its stacks',
      },
    ];
  }

  enter(stage) {
    const r = this._rig;
    r.phase = 'idle';
    r.t = 0;
    r.k = 0;
    r.key = null;
    r.landAge = -1;
    r.kind = stage === S_INSIDE ? 'mol' : 'leaf';
    r.zoom = stage === S_INSIDE ? 1 : 0;
    this._fullAge = -1;
    this._foundAge = -1;
    // arriving at the plot with the record already full still gets the marks
    if (stage === S_PLOT && r.allSix) this._fullAge = 0;
    this.requestUiUpdate?.();
  }

  // -- controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    return id === 'deeper' && this.stage !== S_INSIDE;
  }
  isControlDisabled() { return this._rig.busy; }
  getControlValue(id) { return id === 'colour' ? this._picked : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'colour') this._picked = value;
    else if (id === 'shine') this._shine(this._picked);
    else if (id === 'deeper') this._zoom(this._rig.zoom + 1);
    this.requestUiUpdate?.();
  }

  _shine(key) {
    if (this._rig.shine(key)) this._picked = key;
  }

  _zoom(n) {
    const r = this._rig;
    r.zoom = Math.max(0, Math.min(ZOOMS.length - 1, n));
    r.kind = r.zoom >= 3 ? 'mol' : 'leaf';
  }

  // -- taps ---------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._rig.busy) return;
    if (this.stage === S_INSIDE) {
      for (let i = 0; i < ZOOMS.length; i++) {
        if (zoomHit(p, ZC.x, ZC.y0 + i * ZC.dy)) { this._zoom(i); this.requestUiUpdate?.(); return; }
      }
    }
    const at = this.stage === S_PLOT ? PLOT_CHIPS : SHINE_CHIPS;
    let x = at.x;
    for (const b of BANDS) {
      const w = bandChipW(b.name);
      if (p.x > x && p.x < x + w && p.y > at.y - 18 && p.y < at.y + 18) { this._shine(b.key); return; }
      x += w + 8;
    }
  }

  // -- frame --------------------------------------------------------------------

  update(d) {
    if (this._fullAge >= 0) this._fullAge += d;
    if (this._foundAge >= 0) this._foundAge += d;
    const ev = this._rig.step(d);
    if (ev === 'done') return;
    if (ev !== 'land') return;
    const r = this._rig;
    if (r.allSix && this._fullAge < 0) {
      this._fullAge = 0;
      const at = this.stage === S_PLOT ? { x: 340, y: 330 } : { x: LAY.leaf.x, y: LAY.leaf.y - 50 };
      this.celebrate(at.x, at.y, 18);
    }
    if (this.stage === S_INSIDE && r.zoom >= 3 && !r.up && this._foundAge < 0) {
      this._foundAge = 0;
      this.celebrate(220, 250, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() {
    const r = this._rig;
    if (r.busy) return true;
    if (this._fullAge >= 0 && this._fullAge < 1.4) return true;
    if (this._foundAge >= 0 && this._foundAge < 1.4) return true;
    return false;
  }

  // -- draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_PLOT) this._plot(ctx, c, t);
    else if (this.stage === S_INSIDE) this._inside(ctx, c, t);
    else this._plant(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._chips(ctx, c, t);
  }

  /** The plant on the bench, the torch's beam, and the record on the right. */
  _plant(ctx, c, t) {
    const r = this._rig;
    const from = torchMouth(LAY.torch, LAY.torch.s, LAY.torch.rot);
    drawShelf(ctx, c, 0, W, LAY.bench);
    drawPot(ctx, c, { stem: 34 });
    drawLeaf(ctx, c, { ...LAY.leaf, k: 1, t, face: true });
    drawBeam(ctx, c, from.x, from.y, LAY.hit.x, LAY.hit.y, bandColOf(c, this._picked), { k: 0.9 });
    drawTorch(ctx, c, LAY.torch);
    if (r.key) this._flight(ctx, c, t, r, from, LAY.hit);
    if (this.stage === S_SHINE) {
      const rows = r.rows();
      drawAbsPanel(ctx, c, LAY.panel, rows, {
        title: 'your record', done: rows.filter((x) => x.abs != null).length,
      });
    }
  }

  /** The plot beat: the plant small at the top, the six numbers as bars. */
  _plot(ctx, c, t) {
    const r = this._rig;
    drawLeaf(ctx, c, { ...LITTLE, k: 1, t, face: true });
    const hit = { x: LITTLE.x - 52, y: LITTLE.y - 30 };
    drawBeam(ctx, c, 30, 60, hit.x, hit.y, bandColOf(c, this._picked), { w0: 8, w1: 34, k: 0.85 });
    drawTorch(ctx, c, { torch: { x: 30, y: 52 }, s: 1.1, rot: 0.75 });
    if (r.key) this._flight(ctx, c, t, r, { x: 56, y: 74 }, hit);
    const rows = r.rows();
    drawAbsPlot(ctx, c, LAY.plot, rows, {
      done: rows.filter((x) => x.abs != null).length,
      title: 'the leaf, colour by colour',
    });
    if (r.allSix) {
      const p1 = popAt(this._fullAge, 0.5);
      if (p1) pill(ctx, c, 'in: red and blue', 486, 108, { bg: c.good, size: 15, ...p1 });
      const p2 = popAt(this._fullAge, 0.9);
      if (p2) pill(ctx, c, 'most back out: green', 486, 152, { bg: c.mold, size: 15, ...p2 });
    }
    // a caret over each of the two peaks and over the dip, with a key for them
    if (r.allSix && this._fullAge >= 0) {
      const box = LAY.plot;
      const base = box.y + box.h - 40, top = box.y + 62;
      [['blue', c.warning], ['red', c.warning], ['green', c.good]].forEach((m, i) => {
        const p = popAt(this._fullAge, 0.2 + i * 0.25);
        if (!p) return;
        const idx = BANDS.findIndex((b) => b.key === m[0]);
        const x = box.x + 40 + (box.w - 64) / 6 * (idx + 0.5);
        const by = base - (base - top) * r.rec[m[0]] / 100 - 32;
        ctx.save();
        ctx.globalAlpha *= p.alpha;
        ctx.beginPath();
        ctx.moveTo(x - 9, by + 7);
        ctx.lineTo(x + 9, by + 7);
        ctx.lineTo(x, by - 3);
        ctx.closePath();
        ctx.fillStyle = m[1];
        ctx.fill();
        ctx.restore();
      });
      const key = popAt(this._fullAge, 0.9);
      if (key) {
        pill(ctx, c, 'peak', 512, PLOT_CHIPS.y + 4, { bg: c.warning, size: 14, ...key });
        pill(ctx, c, 'dip', 648, PLOT_CHIPS.y + 4, { bg: c.good, size: 14, align: 'right', ...key });
      }
    }
  }

  /** A photon going out and either stopping in the leaf or leaving it. */
  _flight(ctx, c, t, r, from, hit) {
    const col = bandColOf(c, r.key);
    if (r.phase === 'fly') {
      drawPhoton(ctx, c, from.x, from.y, hit.x, hit.y, col, r.k, t);
      return;
    }
    if (r.phase !== 'act') return;
    // a whole leaf keeps most of every colour, so every photon lands in it; the
    // share it sends back leaves as a fainter photon (green the brightest)
    const g = 1 - Math.min(1, r.landAge / 0.45);
    ctx.beginPath();
    ctx.arc(hit.x, hit.y, 15 + 12 * g, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.32 * g);
    ctx.fill();
    ellipse(ctx, hit.x, hit.y, 13, 9, -0.4);
    ctx.fillStyle = alpha(lighten(col, 0.4), 0.95 * g);
    ctx.fill();
    const back = 100 - (r.rec[r.key] ?? 100);
    if (back > 0) {
      ctx.save();
      ctx.globalAlpha *= Math.min(1, back / 30);
      drawPhoton(ctx, c, hit.x, hit.y, hit.x + 190, hit.y - 130, col, Math.min(1, r.landAge / 0.5), t);
      ctx.restore();
    }
  }

  /** The "go inside" beat: the zoom, the rungs, and what each colour did. */
  _inside(ctx, c, t) {
    const r = this._rig;
    const v = LAY.view;
    const z = r.zoom;
    if (z === 0) {
      drawLeaf(ctx, c, { x: v.x + v.w / 2, y: v.y + v.h / 2, rx: 168, ry: 96, k: 1, t, face: true });
    } else if (z === 1) {
      drawCellRoom(ctx, c, { x: v.x + 8, y: v.y + 6, w: v.w - 16, h: v.h - 12 }, { t, tag: 'a leaf cell' });
      drawNucleus(ctx, c, v.x + 78, v.y + 82, 42, t);
      drawChloroplast(ctx, c, v.x + v.w / 2 - 10, v.y + v.h / 2 - 22, 112, 80, { t });
      drawChloroplast(ctx, c, v.x + v.w - 56, v.y + v.h - 44, 46, 32, { t });
      pill(ctx, c, 'the cell wall', v.x + v.w - 22, v.y + v.h - 28, { bg: c.s1, size: 14, align: 'right' });
    } else if (z === 2) {
      drawCellRoom(ctx, c, { x: v.x + 8, y: v.y + 6, w: v.w - 16, h: v.h - 12 }, { t, tag: 'a leaf cell' });
      drawChloroplast(ctx, c, v.x + v.w / 2, v.y + v.h / 2 + 2, 154, 108, { t });
      pill(ctx, c, '2 membranes', v.x + v.w - 22, v.y + 28, { bg: c.s3, size: 14, align: 'right' });
      pill(ctx, c, 'stacks of discs', v.x + v.w - 22, v.y + v.h - 28, { bg: c.mold, size: 14, align: 'right' });
    } else if (z === 3) {
      drawCellRoom(ctx, c, { x: v.x + 8, y: v.y + 6, w: v.w - 16, h: v.h - 12 }, { t, tag: 'one thylakoid' });
      const cx = v.x + v.w / 2, cy = v.y + v.h / 2 + 10;
      for (let i = 3; i >= 0; i--) {
        ellipse(ctx, cx, cy + i * 12 + 4, 152 - i * 5, 44 - i * 3);
        ctx.fillStyle = darken(c.s3, 0.45);
        ctx.fill();
        ellipse(ctx, cx, cy + i * 12, 152 - i * 5, 44 - i * 3);
        ctx.fillStyle = i % 2 ? mix(c.s3, c.bgSurface, 0.34) : c.s3;
        ctx.fill();
        ellipse(ctx, cx, cy + i * 12, 152 - i * 5, 44 - i * 3);
        ctx.strokeStyle = alpha(lighten(c.s3, 0.45), 0.7);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      drawBilayer(ctx, c, cx - 140, cx + 140, cy - 14, {});
      drawChlorophyll(ctx, c, cx - 52, cy - 92, 0.6, { t });
      drawChlorophyll(ctx, c, cx + 8, cy - 92, 0.6, { t });
      drawChlorophyll(ctx, c, cx + 68, cy - 92, 0.6, { t });
      pill(ctx, c, 'membrane', v.x + v.w - 22, v.y + 28, { bg: c.s1, size: 14, align: 'right' });
    } else {
      const box = { x0: v.x + 152, x1: v.x + 268, y0: v.y + 300, top: v.y + 78 };
      drawRungs(ctx, c, box, { nm: r.phase === 'act' ? bandOf(r.key).nm : null });
      const mx = v.x + 92, my = v.y + 132;
      drawChlorophyll(ctx, c, mx, my, 1.05, { t, lifted: r.phase === 'act' && r.up });
      pill(ctx, c, 'one molecule', mx, v.y + v.h - 28, { bg: c.mold, size: 15 });
      if (r.zoom === ZOOMS.length - 1) {
        pill(ctx, c, 'Mg', v.x + 236, v.y + 44, { bg: c.s1, size: 14 });
        leader(ctx, v.x + 214, v.y + 44, mx + 8, my - 2, c.labelMuted, 0.8);
        pill(ctx, c, 'oily tail', v.x + 226, v.y + 300, { bg: c.s2, size: 14 });
        leader(ctx, v.x + 176, v.y + 300, mx + 8, my + 68, c.labelMuted, 0.8);
      }
      if (r.key) this._molecule(ctx, c, t, r, box, mx, my);
    }
    if (z > 0) {
      pill(ctx, c, 'zoom ' + TIMES + ZOOMS[z].mag, v.x + 22, v.y + v.h - 28, { bg: c.labelMuted, size: 14, align: 'left' });
    }
  }

  /** The photon on to the molecule, its arrow, and the electron on the rung. */
  _molecule(ctx, c, t, r, box, mx, my) {
    const nm = bandOf(r.key).nm;
    const col = bandColOf(c, r.key);
    if (r.phase === 'fly') {
      drawPhoton(ctx, c, LAY.view.x + 4, LAY.view.y + 44, mx - 24, my - 8, col, r.k, t);
      return;
    }
    if (r.phase !== 'act') return;
    const i = rungOf(nm);
    const spot = i >= 0 ? rungSpot(box, i) : { x: box.x0 + 31, y: yOfEv(box, evOf(nm)) };
    ctx.save();
    ctx.globalAlpha *= Math.min(1, r.landAge / 0.25);
    arrow(ctx, spot.x, box.y0 - 4, spot.x, spot.y, col, 4);
    ctx.restore();
    if (i < 0) return;
    const ex = spot.x, ey = spot.y;
    ctx.beginPath();
    ctx.arc(ex, ey + 4, 12, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s7, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex, ey, 12, 0, Math.PI * 2);
    ctx.fillStyle = c.s7;
    ctx.fill();
    ellipse(ctx, ex - 4, ey - 3, 3.4, 2.2, -0.4);
    ctx.fillStyle = lighten(c.s7, 0.7);
    ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(ex + s * 4, ey + 1, 2, 0, Math.PI * 2);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
  }

  /** The chips: what the world is doing, what to do next, the level ladder. */
  _chips(ctx, c, t) {
    const r = this._rig;
    const st = this.stage;
    if (st === S_INSIDE) {
      ZOOMS.forEach((z, i) => {
        pill(ctx, c, z.name, ZC.x, ZC.y0 + i * ZC.dy, {
          bg: i === r.zoom ? c.accent : c.labelMuted, size: 14,
        });
      });
      let y = ZC.y0 + ZOOMS.length * ZC.dy + 12;
      const done = BANDS.filter((b) => r.rec[b.key] != null);
      for (const b of done.slice(0, 4)) {
        pill(ctx, c, `${b.name}: ${fitsRung(b.nm) ? 'up a rung' : 'no gap'}`, LAY.panel.x + 14, y, {
          bg: fitsRung(b.nm) ? c.good : c.bad, size: 14, align: 'left',
        });
        y += 30;
      }
      if (r.zoom >= 3 && done.length >= 3 && this._foundAge >= 0) {
        const p = popAt(this._foundAge, 0.1);
        if (p) pill(ctx, c, 'green fits no gap', LAY.panel.x + LAY.panel.w / 2, y + 12, { bg: c.good, size: 15, ...p });
      }
    } else {
      drawBandChips(ctx, c, st === S_PLOT ? PLOT_CHIPS.x : SHINE_CHIPS.x,
        st === S_PLOT ? PLOT_CHIPS.y : SHINE_CHIPS.y, { selected: this._picked });
    }
    const state = this._state(c);
    pill(ctx, c, state.text, 20, LAY.stateY, { bg: state.col, size: 15, align: 'left' });
    const hint = this._hint(c);
    if (hint) {
      pill(ctx, c, hint.text, W - 24, LAY.stateY, {
        bg: hint.col, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  _state(c) {
    const r = this._rig;
    if (this.stage === S_INSIDE) {
      if (r.zoom < 3) return { text: 'the Lens goes in', col: c.accent };
      if (r.phase === 'act' && r.key) {
        return r.up
          ? { text: `${bandOf(r.key).name}: 1 electron up`, col: c.good }
          : { text: `${bandOf(r.key).name}: no gap`, col: c.bad };
      }
      return { text: 'one molecule alone', col: c.accent };
    }
    if (r.phase === 'act' && r.key) {
      return { text: `${bandOf(r.key).name}: ${r.rec[r.key]}% in`, col: bandColOf(c, r.key) };
    }
    if (r.phase === 'fly' && r.key) return { text: `${bandOf(r.key).name} on its way`, col: bandColOf(c, r.key) };
    if (r.allSix) return { text: this.stage === S_PLOT ? 'two peaks, one dip' : 'six of six', col: c.good };
    const left = BANDS.filter((b) => r.rec[b.key] == null).length;
    return { text: `${left} to go`, col: c.warning };
  }

  _hint(c) {
    const r = this._rig;
    if (r.busy) return null;
    if (this.stage === S_INSIDE) {
      return r.zoom < ZOOMS.length - 1
        ? { text: 'look closer', col: c.accent }
        : { text: 'shine all six on it', col: c.accent };
    }
    return r.allSix ? null : { text: 'shine a colour', col: c.accent };
  }
}
