/**
 * LeafColourScene-labelled - blk-l05-09-02-s03 (explain). Replays the observed
 * result one paragraph at a time: the three colours, then the chloroplast and
 * its stacks of flat discs, then the chlorophyll in the thylakoid membrane and
 * the rungs its electrons sit on, then that lift seen as a push up the Hill.
 * The one live control runs through all five: shine a single photon and watch
 * the beat's own paragraph happen.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Leftover - the leaf and the record of red, blue and green; the live
 *                control adds any other colour to the record as it lands.
 *   2 Stacks   - the cell, the chloroplast with its two membranes, the stacks
 *                of flat discs, and how many of them there are.
 *   3 Molecule - one thylakoid membrane, the chlorophylls standing in it, one
 *                pulled out: a flat ring, a magnesium, an oily tail, and the
 *                rungs beside it. A red or blue photon lifts an electron; a
 *                green one matches no rung, so it lifts nothing and goes back.
 *   4 Hill     - that lift drawn as a push up an energy Hill, the thing the
 *                next modules are about to do with the electron.
 *   5 Whole    - the whole claim in chips, and the same photon running again.
 *
 * Canvas: a photon crossing the picture and an electron climbing; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader, drawWall, drawShelf, drawCard, ellipse, mix, alpha, darken, lighten } from '../shared/StoryKit.js';
import {
  LAY, BANDS, bandOf, bandColOf, RUNGS, yOfEv, evOf, rungOf, fitsRung, absorbed,
  drawLeaf, drawPot, drawTorch, torchMouth, drawBeam, drawAbsPanel, drawCellRoom,
  drawNucleus, drawChloroplast, drawBilayer, drawChlorophyll, drawRungs, rungSpot,
  drawPushHill, LeafRig,
} from './LeafColourKit.js';
import { drawPhoton } from '../L01-03-04/ShellLadderKit.js';
import { arrow, drawMarble } from '../shared/HillKit.js';

const S_LEFTOVER = 0, S_STACKS = 1, S_MOLECULE = 2, S_HILL = 3, S_WHOLE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LEFTOVER, dwellMs: null }],
  [{ idx: S_STACKS, dwellMs: null }],
  [{ idx: S_MOLECULE, dwellMs: null }],
  [{ idx: S_HILL, dwellMs: null }],
  [{ idx: S_WHOLE, dwellMs: null }],
];
const V = LAY.view;
const P = LAY.panel;
/** The three colours the first paragraph names, then whatever else is shone. */
const FIRST_THREE = ['red', 'blue', 'green'];
const PUSHES = ['1 photon', '1 electron', '1 rung', 'the push'];
const WHOLE = ['red and blue in', 'green out', 'one electron up a rung'];

export class LeafColourSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // every flight and hop is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Why leaves are green. A leaf absorbs about nine parts in ten of red and of blue light and about three in ' +
    'four of green, so more green comes back out than any other colour: green is the leftover. The absorbing is done inside the ' +
    'chloroplast, which has two membranes like a mitochondrion and, inside them, stacks of flat closed discs called ' +
    'thylakoids, so a lot of membrane fits in a small room. Set in that membrane is chlorophyll, a flat ring ' +
    'with a magnesium ion at its centre and a long oily tail that anchors it. Its electrons sit on fixed rungs: a ' +
    'red or blue photon lifts one electron up a whole rung, while a green photon matches no rung, so one '
    + 'chlorophyll seldom catches it; that lift is a push up an energy hill.';

  static CONTROLS = [
    { type: 'select', id: 'colour', label: 'Photon:', options: [
      { value: 'red', label: 'red' }, { value: 'blue', label: 'blue' }, { value: 'green', label: 'green' },
      { value: 'yellow', label: 'yellow' }, { value: 'orange', label: 'orange' }, { value: 'violet', label: 'violet' },
    ] },
    { type: 'button', id: 'go', label: 'Shine one photon' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new LeafRig();
    this._picked = 'red';
    this._k = 0;            // how far up the Hill the marble has been pushed
    this._foundAge = -1;
    this._doneAge = -1;
  }

  enter(stage) {
    const r = this._rig;
    r.phase = 'idle';
    r.t = 0;
    r.k = 0;
    r.key = null;
    r.landAge = -1;
    r.kind = stage === S_MOLECULE ? 'mol' : 'leaf';
    this._k = 0;
    this._foundAge = -1;
    this._doneAge = -1;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return false; }
  isControlDisabled() { return this._rig.busy; }
  getControlValue(id) { return id === 'colour' ? this._picked : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'colour') this._picked = value;
    else if (id === 'go') this._shine(this._picked);
    this.requestUiUpdate?.();
  }

  _shine(key) {
    if (this._rig.shine(key)) this._picked = key;
  }

  pointerUp(p) {
    if (this._rig.busy || this.stage === S_STACKS) return;
    const r = this._rig;
    // a tap on the leaf, or on any colour chip in the panel, shines that colour
    if (p.x > V.x && p.x < V.x + V.w && p.y > V.y + 40 && p.y < V.y + V.h - 40 && this.stage !== S_MOLECULE) {
      this._shine(this._picked);
      return;
    }
    const n = Object.keys(r.rec).length || 3;
    const h = 58 + n * 48;
    if (p.x > P.x && p.x < P.x + P.w && p.y > P.y + 40 && p.y < P.y + h && this.stage === S_LEFTOVER) {
      const rows = this._rows();
      const i = Math.floor((p.y - P.y - 40) / 48);
      if (i >= 0 && i < rows.length) this._shine(rows[i].key);
    }
  }

  update(d) {
    if (this._foundAge >= 0) this._foundAge += d;
    if (this._doneAge >= 0) this._doneAge += d;
    const ev = this._rig.step(d);
    if (ev !== 'land') return;
    const r = this._rig;
    if (this.stage === S_HILL && r.up) {
      this._k = Math.min(1, this._k + 1 / 3);
    }
    if (this.stage === S_MOLECULE && r.up && ['red', 'blue', 'green'].every((k) => r.rec[k] != null) && this._foundAge < 0) {
      this._foundAge = 0;
      this.celebrate(280, 250, 30);
    }
    if (this.stage === S_WHOLE && this._doneAge < 0 && Object.keys(r.rec).length >= 3) {
      this._doneAge = 0;
      this.celebrate(V.x + V.w / 2, V.y + 200, 26);
    }
    this.requestUiUpdate?.();
  }

  busy() {
    if (this._rig.busy) return true;
    if (this._foundAge >= 0 && this._foundAge < 1.4) return true;
    if (this._doneAge >= 0 && this._doneAge < 1.4) return true;
    return false;
  }

  /** The record rows for the first beat: the three named, then any more. */
  _rows() {
    const keys = [...FIRST_THREE.filter((k) => this._rig.rec[k] == null)];
    for (const b of BANDS) if (this._rig.rec[b.key] != null) keys.push(b.key);
    const out = [];
    for (const k of keys) {
      const b = bandOf(k);
      out.push({ ...b, abs: this._rig.rec[k] ?? absorbed('leaf', b.nm), back: 100 - absorbed('leaf', b.nm) });
    }
    return out;
  }

  // -- draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    if (st === S_LEFTOVER) this._leftover(ctx, c, t);
    else if (st === S_STACKS) this._stacks(ctx, c, t);
    else if (st === S_MOLECULE) this._moleculeBeat(ctx, c, t);
    else if (st === S_HILL) this._hill(ctx, c, t);
    else this._whole(ctx, c, t);
    pill(ctx, c, this._state(c).text, 20, LAY.stateY, { bg: this._state(c).col, size: 15, align: 'left' });
    if (!this._rig.busy) {
      pill(ctx, c, 'shine one photon', W - 24, LAY.stateY, {
        bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  /** Beat 0: the plant, and the record of the three colours the slide names. */
  _leftover(ctx, c, t) {
    const r = this._rig;
    const from = torchMouth(LAY.torch, LAY.torch.s, LAY.torch.rot);
    drawShelf(ctx, c, 0, W, LAY.bench);
    drawPot(ctx, c, { stem: 34 });
    drawLeaf(ctx, c, { ...LAY.leaf, k: 1, t, face: true });
    drawBeam(ctx, c, from.x, from.y, LAY.hit.x, LAY.hit.y, bandColOf(c, this._picked), { k: 0.9 });
    drawTorch(ctx, c, LAY.torch);
    this._photon(ctx, c, t, from, LAY.hit);
    const rows = this._rows();
    drawAbsPanel(ctx, c, { x: P.x, y: P.y, w: P.w, h: 58 + rows.length * 48 }, rows, {
      title: 'absorbed', done: null,
    });
    const p = popAt(this.age, 0.5);
    if (p) pill(ctx, c, 'the leftover is the green', P.x + P.w / 2, P.y + 78 + rows.length * 48, { bg: c.mold, size: 15, ...p });
  }

  /** Beat 1: the cell, the chloroplast, and how many stacks are in it. */
  _stacks(ctx, c, t) {
    const r = this._rig;
    drawCellRoom(ctx, c, { x: V.x + 8, y: V.y + 6, w: V.w - 16, h: V.h - 12 }, { t, tag: 'a leaf cell' });
    drawNucleus(ctx, c, V.x + 78, V.y + 82, 42, t);
    drawChloroplast(ctx, c, V.x + V.w / 2 - 6, V.y + V.h / 2 - 14, 118, 84, { t, glow: r.phase === 'act' ? 1 : 0 });
    drawChloroplast(ctx, c, V.x + V.w - 64, V.y + V.h - 68, 42, 30, { t });
    leader(ctx, V.x + 372, V.y + 74, V.x + V.w / 2 + 96, V.y + 122, c.labelMuted, 0.8);
    pill(ctx, c, '2 membranes', V.x + V.w - 22, V.y + 74, { bg: c.s3, size: 14, align: 'right' });
    leader(ctx, V.x + 176, V.y + 148, V.x + V.w / 2 - 42, V.y + 150, c.labelMuted, 0.8);
    pill(ctx, c, 'a thylakoid', V.x + 22, V.y + 148, { bg: c.mold, size: 14, align: 'left' });
    pill(ctx, c, 'stacks of discs', V.x + V.w - 22, V.y + V.h - 20, { bg: c.mold, size: 14, align: 'right' });
    this._panelList(ctx, c, [
      { text: 'a closed bubble', col: c.s7 },
      { text: 'stacked in piles', col: c.mold },
    ], [
      ['stacks', '30'], ['discs', '240'],
    ]);
  }

  /** Beat 2: the membrane, the molecule, and the rungs beside it. */
  _moleculeBeat(ctx, c, t) {
    const r = this._rig;
    // the thylakoid disc and its membrane, along the bottom of the view
    const dx0 = 140, dy0 = 380;
    for (let i = 1; i >= 0; i--) {
      ellipse(ctx, dx0, dy0 + i * 11 + 4, 104, 30);
      ctx.fillStyle = darken(c.s3, 0.45);
      ctx.fill();
      ellipse(ctx, dx0, dy0 + i * 11, 104, 30);
      ctx.fillStyle = i % 2 ? mix(c.s3, c.bgSurface, 0.34) : c.s3;
      ctx.fill();
      ellipse(ctx, dx0, dy0 + i * 11, 104, 30);
      ctx.strokeStyle = alpha(lighten(c.s3, 0.45), 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawBilayer(ctx, c, dx0 - 96, dx0 + 96, dy0 - 8, {});
    drawChlorophyll(ctx, c, dx0 - 62, dy0 - 40, 0.36, { t });
    drawChlorophyll(ctx, c, dx0 + 62, dy0 - 40, 0.36, { t });
    pill(ctx, c, 'in the membrane', V.x + V.w - 22, V.y + V.h - 28, { bg: c.s1, size: 14, align: 'right' });
    // the molecule pulled out, with its three parts named
    const mx = V.x + 100, my = V.y + 136;
    drawChlorophyll(ctx, c, mx, my, 0.95, { t, lifted: r.phase === 'act' && r.up });
    pill(ctx, c, 'flat ring', V.x + 16, V.y + 30, { bg: c.mold, size: 14, align: 'left' });
    leader(ctx, V.x + 84, V.y + 30, mx - 32, my - 20, c.labelMuted, 0.8);
    pill(ctx, c, 'Mg', V.x + 196, V.y + 66, { bg: c.s1, size: 14 });
    leader(ctx, V.x + 172, V.y + 66, mx + 8, my - 4, c.labelMuted, 0.8);
    pill(ctx, c, 'oily tail', V.x + 190, V.y + 220, { bg: c.s2, size: 14 });
    leader(ctx, V.x + 146, V.y + 220, mx + 12, my + 58, c.labelMuted, 0.8);
    // and the rungs it lifts electrons up
    const box = { x0: V.x + 246, x1: V.x + 344, y0: V.y + 292, top: V.y + 74 };
    drawRungs(ctx, c, box, { nm: r.phase === 'act' ? bandOf(r.key).nm : null });
    this._moleculePhoton(ctx, c, t, box, mx, my);
  }

  /** Beat 3: the lift as a push up the Hill. */
  _hill(ctx, c, t) {
    const r = this._rig;
    const hill = { x0: V.x + 44, x1: V.x + V.w - 44, y0: V.y + V.h - 70, top: V.y + 74 };
    const m = drawPushHill(ctx, c, hill, { k: this._k });
    if (r.phase === 'act' && r.key) {
      const col = bandColOf(c, r.key);
      if (r.up) {
        const k = Math.min(1, r.landAge / 0.4);
        ctx.beginPath();
        ctx.arc(m.x, m.y - 14, 16 + 16 * (1 - k), 0, Math.PI * 2);
        ctx.fillStyle = alpha(col, 0.3 * (1 - k));
        ctx.fill();
      } else {
        drawPhoton(ctx, c, V.x + 20, V.y + 40, m.x - 20, m.y - 20, col, Math.min(1, r.landAge / 0.5), t);
      }
    }
    pill(ctx, c, 'the Hill', V.x + V.w / 2, V.y + V.h - 24, { bg: c.s2, size: 15 });
    pill(ctx, c, 'not heat', V.x + V.w - 22, V.y + 28, { bg: c.bad, size: 15, align: 'right' });
    this._panelChips(ctx, c, PUSHES.map((txt, i) => ({
      text: txt, col: [c.s1, c.s2, c.s3, c.good][i], on: true,
    })));
  }

  /** Beat 4: the whole claim, and the same photon running again. */
  _whole(ctx, c, t) {
    const r = this._rig;
    const from = torchMouth(LAY.torch, LAY.torch.s, LAY.torch.rot);
    drawShelf(ctx, c, 0, W, LAY.bench);
    drawPot(ctx, c, { stem: 34 });
    drawLeaf(ctx, c, { ...LAY.leaf, k: 1, t, face: true });
    const inCol = bandColOf(c, 'blue');
    const outCol = bandColOf(c, 'green');
    drawBeam(ctx, c, from.x, from.y, LAY.hit.x, LAY.hit.y, inCol, { k: 0.9 });
    drawTorch(ctx, c, LAY.torch);
    if (r.phase === 'fly' && r.key) {
      drawPhoton(ctx, c, from.x, from.y, LAY.hit.x, LAY.hit.y, bandColOf(c, r.key), r.k, t);
    }
    // red and blue in, green out, all the time on this beat
    if (r.phase === 'idle') {
      for (const k of [0.35, 0.65]) {
        const u = (t * 0.35 + k) % 1;
        drawPhoton(ctx, c, from.x, from.y, LAY.hit.x, LAY.hit.y, inCol, u, t);
      }
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.3 + i / 3) % 1;
        drawPhoton(ctx, c, LAY.hit.x + 10, LAY.hit.y - 6, LAY.hit.x + 210, LAY.hit.y - 150, outCol, u, t);
      }
    }
    // the one electron, on the top rung, in a card of its own
    drawCard(ctx, c, V.x + 6, V.y + 236, 150, 96);
    const box = { x0: V.x + 32, x1: V.x + 100, y0: V.y + 316, top: V.y + 254 };
    drawRungs(ctx, c, box, { hideLabels: true, nm: r.phase === 'act' ? bandOf(r.key).nm : null });
    const spot = rungSpot(box, 2);
    drawMarble(ctx, c, spot.x, spot.y, 11, c.s7, { face: true });
    pill(ctx, c, '1 electron', V.x + 34, 418, { bg: c.good, size: 14 });
    pill(ctx, c, 'up a rung', V.x + 140, 418, { bg: c.mold, size: 14 });
    this._panelChips(ctx, c, WHOLE.map((txt, i) => ({ text: txt, col: [c.s1, c.mold, c.good][i], on: true })));
    if (this._doneAge >= 0) {
      const p = popAt(this._doneAge, 0.1);
      if (p) pill(ctx, c, 'the push that runs a plant uphill', P.x + P.w / 2, P.y + 300, { bg: c.good, size: 15, ...p });
    }
  }

  // -- the shared marks --------------------------------------------------------

  /** A photon crossing to (hit) and either stopping in the leaf or leaving it. */
  _photon(ctx, c, t, from, hit) {
    const r = this._rig;
    if (!r.key) return;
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
    ctx.arc(hit.x, hit.y, 14 + 12 * g, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.32 * g);
    ctx.fill();
    ellipse(ctx, hit.x, hit.y, 12, 8, -0.4);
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

  /** The photon onto the molecule: its arrow, and the electron on the rung. */
  _moleculePhoton(ctx, c, t, box, mx, my) {
    const r = this._rig;
    if (!r.key) return;
    const col = bandColOf(c, r.key);
    if (r.phase === 'fly') {
      drawPhoton(ctx, c, V.x + 4, V.y + 46, mx - 22, my - 8, col, r.k, t);
      return;
    }
    if (r.phase !== 'act') return;
    const nm = bandOf(r.key).nm;
    const i = rungOf(nm);
    const spot = i >= 0 ? rungSpot(box, i) : { x: box.x0 + 17, y: yOfEv(box, evOf(nm)) };
    ctx.save();
    ctx.globalAlpha *= Math.min(1, r.landAge / 0.25);
    arrow(ctx, spot.x, box.y0 - 4, spot.x, spot.y, col, 4);
    ctx.restore();
    if (i < 0) return;
    drawMarble(ctx, c, spot.x, spot.y, 12, c.s7, { face: true });
  }

  /** A short list of chips in the panel, dimmed until their moment. */
  _panelChips(ctx, c, rows) {
    let y = P.y + 40;
    for (const r of rows) {
      pill(ctx, c, r.text, P.x + P.w / 2, y, { bg: r.on ? r.col : c.labelMuted, size: 15 });
      y += 44;
    }
  }

  /** The panel for the stacks beat: two chips, then two counted rows. */
  _panelList(ctx, c, chips, rows) {
    let y = P.y + 40;
    for (const ch of chips) {
      pill(ctx, c, ch.text, P.x + P.w / 2, y, { bg: ch.col, size: 15 });
      y += 44;
    }
    y += 12;
    for (const [label, value] of rows) {
      pill(ctx, c, label, P.x + 16, y, { bg: c.s1, size: 14, align: 'left' });
      pill(ctx, c, value, P.x + P.w - 16, y, { bg: c.good, size: 14, align: 'right' });
      y += 40;
    }
    const p = popAt(this.age, 0.6);
    if (p) pill(ctx, c, 'a lot of surface', P.x + P.w / 2, y + 14, { bg: c.accent, size: 15, ...p });
  }

  _state(c) {
    const r = this._rig;
    if (r.phase === 'act' && r.key) {
      const b = bandOf(r.key);
      const verb = r.up ? 'lifts one electron' : 'fits no gap';
      return { text: `${b.name}: ${verb}`, col: r.up ? c.good : c.bad };
    }
    if (r.phase === 'fly' && r.key) return { text: `${bandOf(r.key).name} on its way`, col: bandColOf(c, r.key) };
    if (this.stage === S_HILL) return { text: 'the push up the Hill', col: c.accent };
    if (this.stage === S_WHOLE) return { text: 'red and blue in, green out', col: c.good };
    if (this.stage === S_STACKS) return { text: 'inside the cell', col: c.accent };
    if (this.stage === S_MOLECULE) return { text: 'one molecule, its rungs', col: c.accent };
    return { text: 'the leaf\'s record', col: c.accent };
  }
}
