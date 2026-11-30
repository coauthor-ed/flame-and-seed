/**
 * RutherfordBoxScene-results - blk-l01-03-02-s04 (explain). The result of the
 * black box, one paragraph per beat: the pudding sends every particle through
 * with a wobble, the nuclear model throws one in eight thousand straight back,
 * Rutherford's cannon ball comes back and hits the man who fired it, the atom
 * is a tiny nucleus in mostly nothing, and the electrons sit low on the Hill
 * beside it.
 *
 * Beats (splitSteps counts 6):
 *   0 Pudding - a small stream runs through the soft ball: small wobbles, no
 *               bounce, every mark on the ring is forward.
 *   1 Nuclear - the same stream at the hard core: most go straight through, the
 *               aimed one is thrown back and lands in the back zone.
 *   2 Cannon  - a cannon ball at a sheet of gold paper comes back and bonks
 *               the gunner (confetti).
 *   3 Anatomy - the atom drawn big: nucleus, protons, electrons far out, and
 *               the empty space between, each part tagged.
 *   4 Empty   - the whole atom as a ruler, with the nucleus under a lens: one
 *               part in 20 000.
 *   5 Hill    - I.2 again: the negative electrons roll down the Hill into the
 *               dip beside the positive nucleus and stop there.
 *
 * Canvas: a scattering stream, an arcing cannon ball, a moving atom and rolling
 * marbles. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, ellipse, mix, darken, lighten, alpha, sparkle, leader, mulberry32,
  drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { drawHillBackdrop, Track, drawMarble, drawCharge, arrow } from '../shared/HillKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  AIM, MODEL_NAME, Beam, drawBox, drawGun, drawTarget, drawRing, drawPlay, drawRecord,
  drawBeamCone, drawElectron, electronPos, drawAtomAura,
} from './RutherfordKit.js';

const S_PUDDING = 0, S_NUCLEAR = 1, S_CANNON = 2, S_ANATOMY = 3, S_EMPTY = 4, S_HILL = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_PUDDING, dwellMs: null }],
  [{ idx: S_NUCLEAR, dwellMs: null }],
  [{ idx: S_CANNON, dwellMs: null }],
  [{ idx: S_ANATOMY, dwellMs: null }],
  [{ idx: S_EMPTY, dwellMs: null }],
  [{ idx: S_HILL, dwellMs: null }],
];

const BALL_S = 3.4;
const HILL_S = 1.5;                                 // how long the electrons take to roll into the dip
const ZOOM_S = 1.6;                                 // beat 3's atom flying in to beat 4's picture
const FLIP_S = 1.7;                                 // the picture turning over into the Hill
const FOIL_X = 470, FOIL_Y = 300, KABIR_X = 70, CANNON_X = 190;
const HILL_X0 = 60, HILL_X1 = 620, HILL_YS = [220, 330, 436, 452, 436, 330, 220];
const AN = { x: 350, y: 242, R: 148 };              // the anatomy beat's atom
const EM = { x: 340, y: 320, w: 566, h: 108 };      // the empty beat's whole atom
const LOUPE = { x: 340, y: 150, r: 58 };

export class RutherfordBoxSceneResults extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What the black box showed. At the plum-pudding model every particle passes through with a small wobble and ' +
    'none comes back. At the nuclear model most pass straight through untouched and about one in eight thousand is ' +
    'thrown straight back. Rutherford said it was like firing a cannon ball at a sheet of paper and having it come ' +
    'back and hit you. The atom is mostly empty space: a tiny dense positive nucleus carrying protons at its centre, ' +
    'with the light negative electrons far outside. On the Hill, the electrons roll down beside the ' +
    'positive nucleus and stop there.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._beam = new Beam(0);
    this._ballU = -1;
    this._bonked = false;
    this._track = new Track(HILL_X0, HILL_X1, HILL_YS);
    this._electrons = [];
  }

  enter(stage) {
    this._beam.reset();
    // The cannon belongs to its own beat: a ball still in flight or already
    // bonked must not follow the learner into the tag beats.
    this._ballU = -1;
    this._bonked = false;
    this._electrons = [];
    if (stage === S_PUDDING) { this._beam.setConc(0); this._beam.fireStream(16, { aimedSlot: 4 }); }
    if (stage === S_NUCLEAR) { this._beam.setConc(1); this._beam.fireStream(16, { aimedSlot: 4 }); }
    if (stage === S_CANNON) this._ballU = 0;
  }

  isControlHidden() { return false; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._again();
    this.requestUiUpdate?.();
  }

  _again() {
    const st = this.stage;
    if (st === S_PUDDING || st === S_NUCLEAR) {
      this._beam.setConc(st === S_PUDDING ? 0 : 1);
      this._beam.fireStream(16, { aimedSlot: 4 });
    } else if (st === S_CANNON) {
      this._bonked = false;
      this._ballU = 0;
    } else if (st === S_HILL) {
      this._electrons = [];          // the roll starts again once the flip is done
    } else {
      this._replayAt = this.clock;    // the tag beats replay their pops
    }
  }

  pointerUp(p) { this._again(); }

  _dropElectrons() {
    // Four electrons released on the slopes; each rolls down to its own spot
    // beside the nucleus and stops there. A damped roll, so every run ends.
    const homes = [270, 296, 384, 410];
    const starts = [186, 214, 466, 494];
    this._electrons = homes.map((x, i) => ({ u: 0, x0: starts[i], x1: x, x: starts[i], spin: 0, wait: i * 0.12 }));
  }

  /** 0..1 through the zoom into beat 4, and through the flip into beat 5. */
  _move() { return Math.min(1, this.age / (this.stage === S_HILL ? FLIP_S : ZOOM_S)); }

  update(d) {
    if (this.stage === S_PUDDING || this.stage === S_NUCLEAR) this._beam.step(d);
    if (this._ballU >= 0 && this._ballU < BALL_S) {
      this._ballU = Math.min(BALL_S, this._ballU + d);
      if (this._ballU >= 2.45 && !this._bonked) {
        this._bonked = true;
        this.celebrate(KABIR_X + 4, 344, 30);
      }
    }
    // The electrons are released only once the Hill is standing.
    if (this.stage === S_HILL && this._electrons.length === 0 && this._move() > 0.82) this._dropElectrons();
    for (const e of this._electrons) {
      if (e.u >= 1) continue;
      if (e.wait > 0) { e.wait -= d; continue; }
      e.u = Math.min(1, e.u + d / HILL_S);
      const k = 1 - Math.exp(-5.5 * e.u) * Math.cos(8.5 * e.u);
      const px = e.x;
      e.x = e.x0 + (e.x1 - e.x0) * k;
      e.spin += (e.x - px) / 14;
    }
  }

  busy() {
    if (this._beam.busy) return true;
    if (this._ballU >= 0 && this._ballU < BALL_S) return true;
    if (this.stage === S_EMPTY || this.stage === S_HILL) {
      if (this._move() < 1) return true;
    }
    return this._electrons.some((e) => e.u < 1);
  }

  draw(ctx, c, t) {
    const st = this.stage;
    if (st === S_HILL) this._drawFlip(ctx, c, t);
    else drawWall(ctx, c);
    if (st === S_PUDDING || st === S_NUCLEAR) this._drawStream(ctx, c, t);
    if (st === S_CANNON) this._drawCannon(ctx, c, t);
    if (st === S_ANATOMY) this._drawAnatomy(ctx, c, t);
    if (st === S_EMPTY) this._drawZoom(ctx, c, t);
  }

  // -- Beats 0 and 1: the two streams -------------------------------------------------

  _drawStream(ctx, c, t) {
    const st = this.stage;
    const conc = st === S_PUDDING ? 0 : 1;
    const tally = this._beam.tally;
    drawBox(ctx, c, t);
    drawBeamCone(ctx, c, this._beam.busy ? 1 : 0.3);
    drawRing(ctx, c, tally.bins);
    drawTarget(ctx, c, AIM.x, AIM.y, AIM.R, conc, t, { glow: this._beam.busy ? 1 : 0.8 });
    drawPlay(ctx, c, this._beam);
    drawGun(ctx, c, t, this._beam.busy ? 0.5 : 0, this._beam.busy ? 0.5 : 0);
    drawRecord(ctx, c, [{ name: MODEL_NAME[st === S_PUDDING ? 'pudding' : 'nuclear'], fired: 16, back: this._beam.play?.parts[4]?.tr?.back ? 1 : 0, pips: 0 }], { title: 'the ring says' });
    pill(ctx, c, MODEL_NAME[st === S_PUDDING ? 'pudding' : 'nuclear'], 16, 30, { bg: conc ? c.s2 : c.s4, size: 15, align: 'left' });
    pill(ctx, c, 'one gold atom', AIM.x, AIM.y + AIM.R + 44, { bg: c.labelMuted, size: 14 });
    const back = this._beam.play?.parts[4]?.tr?.back;
    const q = this._beam.busy ? null : { scale: 1, alpha: 1 };
    if (this._beam.busy) {
      pill(ctx, c, 'firing', 250, 474, { bg: c.accent, size: 15 });
      return;
    }
    if (st === S_PUDDING) {
      if (q) pill(ctx, c, 'nothing comes back', 250, 474, { bg: c.labelMuted, size: 16, ...q });
    } else if (back) {
      if (q) pill(ctx, c, '1 of these 16 came back', 250, 474, { bg: c.warning, size: 16, ...q });
    } else {
      if (q) pill(ctx, c, 'firing', 250, 474, { bg: c.accent, size: 15, ...q });
    }
  }

  // -- Beat 2: the cannon ball ---------------------------------------------------------

  _ballPos(u) {
    // Out of the muzzle, into the gold sheet, back along an arc to the gunner,
    // then down onto the bench.
    if (u < 0.3) return { x: 320, y: 286, spin: 0 };
    if (u < 1.1) {
      const k = (u - 0.3) / 0.8;
      return { x: 320 + 150 * k, y: 286 + 14 * k, spin: k * 7 };
    }
    if (u < 2.4) {
      const k = (u - 1.1) / 1.3;
      return { x: 470 - 396 * k, y: 300 - 78 * Math.sin(k * Math.PI) + 130 * k * k, spin: 7 + k * 9 };
    }
    const rest = Math.min(1, (u - 2.4) / 0.5);
    return { x: 74 + 14 * rest, y: 352 - 8 * rest * rest, spin: 16 };
  }

  _drawCannon(ctx, c, t) {
    const u = this._ballU < 0 ? BALL_S : this._ballU;
    // Kabir goes down first: the bench and the cannon are drawn over his neck.
    this._drawKid(ctx, c, KABIR_X, 440, 0.7, this._bonked ? 'oops' : 'proud', t);
    drawShelf(ctx, c, 20, 660, 430);
    // The sheet of gold paper on its posts.
    for (const px of [FOIL_X - 31, FOIL_X + 31]) {
      rr(ctx, px - 5, FOIL_Y - 120, 10, 250, 5);
      ctx.fillStyle = darken(c.waste, 0.2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(FOIL_X - 27, FOIL_Y - 96);
    ctx.quadraticCurveTo(FOIL_X, FOIL_Y - 104, FOIL_X + 27, FOIL_Y - 96);
    ctx.lineTo(FOIL_X + 27, FOIL_Y + 106);
    ctx.quadraticCurveTo(FOIL_X, FOIL_Y + 114, FOIL_X - 27, FOIL_Y + 106);
    ctx.closePath();
    ctx.fillStyle = c.s2;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(FOIL_X - 16, FOIL_Y - 90);
    ctx.quadraticCurveTo(FOIL_X - 5, FOIL_Y - 98, FOIL_X + 5, FOIL_Y - 90);
    ctx.lineTo(FOIL_X + 5, FOIL_Y + 98);
    ctx.lineTo(FOIL_X - 16, FOIL_Y + 102);
    ctx.closePath();
    ctx.fillStyle = lighten(c.s2, 0.4);
    ctx.fill();
    // A few leaf seams, so it reads as a sheet and not a slab.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(FOIL_X - 27, FOIL_Y - 96);
    ctx.quadraticCurveTo(FOIL_X, FOIL_Y - 104, FOIL_X + 27, FOIL_Y - 96);
    ctx.lineTo(FOIL_X + 27, FOIL_Y + 106);
    ctx.quadraticCurveTo(FOIL_X, FOIL_Y + 114, FOIL_X - 27, FOIL_Y + 106);
    ctx.closePath();
    ctx.clip();
    for (const dy of [-56, -16, 24, 64]) {
      ctx.beginPath();
      ctx.moveTo(FOIL_X - 27, FOIL_Y + dy);
      ctx.quadraticCurveTo(FOIL_X, FOIL_Y + dy + 5, FOIL_X + 27, FOIL_Y + dy);
      ctx.strokeStyle = alpha(darken(c.s2, 0.25), 0.55);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
    pill(ctx, c, 'a sheet of gold paper', FOIL_X, 476, { bg: c.labelMuted, size: 14 });
    // The cannon.
    this._drawBigCannon(ctx, c, u);
    // The ball.
    const p = this._ballPos(u);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.spin);
    ctx.beginPath();
    ctx.arc(2, 3, 20, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s5, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.waste, 0.85);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.strokeStyle = darken(c.waste, 0.3);
    ctx.lineWidth = 3;
    ctx.stroke();
    ellipse(ctx, -6, -7, 7, 4.5, -0.6);
    ctx.fillStyle = lighten(c.waste, 0.5);
    ctx.fill();
    ctx.restore();
    if (u > 1.15 && u < 1.5) {
      for (let i = 0; i < 7; i++) {
        const a = -1.2 + i * 0.36;
        ctx.beginPath();
        ctx.arc(FOIL_X + Math.cos(a) * (20 + i * 3), FOIL_Y + Math.sin(a) * (20 + i * 3), 3 - i * 0.2, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.warning, 0.9 - i * 0.1);
        ctx.fill();
      }
    }
    if (this._bonked) {
      for (let i = 0; i < 5; i++) {
        const a = t * 2 + (i / 5) * Math.PI * 2;
        sparkle(ctx, KABIR_X + 4 + Math.cos(a) * 52, 336 + Math.sin(a) * 28, 7, c.warning);
      }
      const q = popAt(this._ballU, 2.45);   // the ball's own clock: it pops as it lands
      if (q) pill(ctx, c, 'and hit you', KABIR_X + 96, 232, { bg: c.bad, size: 15, ...q });
    } else {
      pill(ctx, c, 'a cannon ball at a sheet of paper', 340, 36, { bg: c.warning, size: 15 });
    }
  }

  _drawBigCannon(ctx, c, u) {
    const charge = u < 0.35 ? 1 : 0.2;
    const br = mix(c.wood, c.s2, 0.55);
    // Wheels.
    for (const wx of [CANNON_X - 34, CANNON_X + 30]) {
      ctx.beginPath();
      ctx.arc(wx, 402, 26, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.waste, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(wx, 400, 26, 0, Math.PI * 2);
      ctx.fillStyle = c.waste;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(wx, 400, 9, 0, Math.PI * 2);
      ctx.fillStyle = br;
      ctx.fill();
    }
    rr(ctx, CANNON_X - 74, 350, 150, 44, 12);
    ctx.fillStyle = darken(br, 0.4);
    ctx.fill();
    rr(ctx, CANNON_X - 74, 346, 150, 44, 12);
    ctx.fillStyle = br;
    ctx.fill();
    ctx.save();
    ctx.translate(CANNON_X - 40, 312);
    ctx.rotate(-0.34);
    rr(ctx, 0, 5, 190, 40, 14);
    ctx.fillStyle = darken(br, 0.45);
    ctx.fill();
    rr(ctx, 0, 0, 190, 40, 14);
    ctx.fillStyle = lighten(br, 0.12);
    ctx.fill();
    rr(ctx, 12, 8, 150, 9, 5);
    ctx.fillStyle = alpha(lighten(br, 0.6), 0.7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(182, 20, 13, 0, Math.PI * 2);
    ctx.fillStyle = darken(br, 0.6);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(182, 20, 8 * charge + 3, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.9);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Kabir, the shared head and nothing else. He is always drawn BEFORE the bench
   * or the cannon, with his neck bottom below their top edge, so whatever is in
   * front hides the join: a drawn body under the head read as a mug he was
   * standing in, and a head floating on a counter read as a head on a plate.
   */
  _drawKid(ctx, c, x, neckY, k, mood, t) {
    drawKabir(ctx, c, x, neckY, k, mood, t);
  }

  // -- Beat 3: the anatomy of the atom ---------------------------------------------------

  _drawAnatomy(ctx, c, t) {
    // The room stays put and the camera moves, so the zoom into the next beat
    // only ever transforms the atom itself.
    this._drawKid(ctx, c, 88, 452, 0.74, 'think', t);
    drawShelf(ctx, c, 20, 660, 430);
    this._drawAnatomyAtom(ctx, c, t);
    if (this.age < ZOOM_S) return;                 // the tags wait for the zoom to land
    this._drawAnatomyTags(ctx, c, t, this.age - ZOOM_S);
    pill(ctx, c, 'one gold atom, drawn big', AN.x, 474, { bg: c.labelMuted, size: 15 });
  }

  /** The atom of beat 3, on its own, so a transform can carry it into beat 4. */
  _drawAnatomyAtom(ctx, c, t) {
    const { x, y, R } = AN;
    ellipse(ctx, x, 434, 128, 15);
    ctx.fillStyle = alpha(c.s4, 0.12);
    ctx.fill();
    ellipse(ctx, x, 434, 84, 10);
    ctx.fillStyle = alpha(c.s4, 0.1);
    ctx.fill();
    drawAtomAura(ctx, c, x, y, R * 1.16, c.s4);
    drawTarget(ctx, c, x, y, R, 1, t, { glow: 1, protons: true, coreR: 21, speckle: 150 });
    for (let i = 0; i < 10; i++) {
      const a = t * 0.25 + i * 0.9;
      const rad = R * (0.75 + 0.5 * ((i * 3) % 5) / 4);
      sparkle(ctx, x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.8, 3.5, alpha(c.label, 0.35));
    }
  }

  _drawAnatomyTags(ctx, c, t, age) {
    const { x, y, R } = AN;
    // The electrons tag follows whichever visible electron is top-right, so the
    // leader never crosses the protons one.
    let ex = 0, ey = 0, best = -1e9;
    for (let i = 0; i < 3; i++) {
      const [px, py] = electronPos(x, y, R, 1, t, i);
      const score = px - py;
      if (score > best) { best = score; ex = px; ey = py; }
    }
    const tags = [
      { at: 0.3, x: 104, y: 120, tx: x - 112, ty: y - 84, text: 'empty space', bg: c.s5 },
      { at: 0.8, x: 598, y: 120, tx: ex, ty: ey, text: 'electrons', bg: c.s1 },
      { at: 1.3, x: 600, y: 352, tx: x + 26, ty: y + 10, text: 'protons +', bg: c.s4 },
      { at: 1.8, x, y: 412, tx: x, ty: y + 30, text: 'nucleus', bg: c.s4 },
    ];
    for (const g of tags) {
      const q = popAt(this._replayAt >= 0 ? this.clock - this._replayAt : age, g.at);
      if (!q) continue;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      leader(ctx, g.x, g.y + 18, g.tx, g.ty, alpha(c.labelMuted, 0.85));
      ctx.restore();
      pill(ctx, c, g.text, g.x, g.y, { bg: g.bg, size: 15, ...q });
    }
  }

  // -- Beat 4: how much of it is nothing --------------------------------------------------

  // -- Beat 4: the same atom, flown into close up ---------------------------------------

  _drawZoom(ctx, c, t) {
    const u = this._move();
    drawShelf(ctx, c, 20, 660, 430);
    // Beat 3's atom, coming at the camera...
    if (u < 0.9) {
      const sc = 1 + 1.6 * u;
      const a = u < 0.5 ? 1 : Math.max(0, 1 - (u - 0.5) / 0.35);
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.translate(AN.x, AN.y);
      ctx.scale(sc, sc);
      ctx.translate(-AN.x, -AN.y);
      this._drawAnatomyAtom(ctx, c, t);
      ctx.restore();
    }
    // ...and beat 4's picture settling down into place.
    if (u > 0.58) {
      const k = (u - 0.58) / 0.42;
      const sc = 0.72 + 0.28 * k;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, k * 1.5);
      ctx.translate(EM.x, EM.y);
      ctx.scale(sc, sc);
      ctx.translate(-EM.x, -EM.y);
      this._drawEmptyBody(ctx, c, t);
      ctx.restore();
    }
    if (u < 1) return;
    this._drawEmptyTags(ctx, c, t, this.age - ZOOM_S);
  }

  /** The whole atom as one soft body, with the lens hanging over its centre. */
  _drawEmptyBody(ctx, c, t) {
    const { x: cx, y: cy, w, h } = EM;
    const x0 = cx - w / 2, y0 = cy - h / 2;
    ellipse(ctx, cx, cy + 6, w / 2, h / 2 + 5);
    ctx.fillStyle = darken(mix(c.bgSurface, c.s1, 0.18), 0.3);
    ctx.fill();
    ellipse(ctx, cx, cy, w / 2, h / 2);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.2);
    ctx.fill();
    ctx.save();
    ellipse(ctx, cx, cy, w / 2, h / 2);
    ctx.clip();
    const rnd = mulberry32(23);
    for (let i = 0; i < 130; i++) {
      const px = x0 + rnd() * w, py = y0 + rnd() * h;
      ctx.beginPath();
      ctx.arc(px, py, 1.4 + 2.6 * rnd(), 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, c.s1, 0.2 + 0.4 * rnd());
      ctx.fill();
    }
    ctx.restore();
    // The electrons, out near the ends, the way the caption says they are.
    for (const [f, dy, face] of [[0.09, -18, false], [0.2, 20, true], [0.3, -26, false], [0.78, 22, false], [0.88, -20, true]]) {
      const ex = x0 + w * f, ey = cy + dy;
      ctx.beginPath();
      ctx.arc(ex, ey, 17, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s1, 0.16);
      ctx.fill();
      drawElectron(ctx, c, ex, ey, 7.5, face);
    }
    // The nucleus, at the scale it really is: a speck with a halo to find it by.
    const k = 0.5 + 0.5 * Math.sin(t * 2.4);
    ctx.beginPath();
    ctx.arc(cx, cy, 7 + 4 * k, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s4, 0.22);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = c.s4;
    ctx.fill();
    // The lens over it.
    const { x: lx, y: ly, r: lr } = LOUPE;
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.75);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx - lr, ly + lr * 0.72);
    ctx.lineTo(cx - 9, cy - 9);
    ctx.moveTo(lx + lr, ly + lr * 0.72);
    ctx.lineTo(cx + 9, cy + 9);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(lx + lr * 0.72, ly + lr * 0.72);
    ctx.rotate(0.7);
    rr(ctx, -6, -8, 56, 16, 8);
    ctx.fillStyle = darken(mix(c.wood, c.s2, 0.5), 0.35);
    ctx.fill();
    rr(ctx, -6, -11, 56, 16, 8);
    ctx.fillStyle = mix(c.wood, c.s2, 0.5);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3);
    ctx.fill();
    drawTarget(ctx, c, lx, ly, lr * 0.6, 1, t, { glow: 1, protons: true, cloud: false, coreR: 16 });
    ctx.beginPath();
    ctx.arc(lx, ly, lr + 4, 0, Math.PI * 2);
    ctx.strokeStyle = darken(mix(c.wood, c.s2, 0.5), 0.45);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.strokeStyle = mix(c.wood, c.s2, 0.55);
    ctx.lineWidth = 4;
    ctx.stroke();
    ellipse(ctx, lx - 20, ly - 26, 17, 9, -0.7);
    ctx.fillStyle = alpha(c.glass, 0.4);
    ctx.fill();
  }

  _drawEmptyTags(ctx, c, t, age) {
    const { x: cx, y: cy, w } = EM;
    const x0 = cx - w / 2;
    const a = this._replayAt >= 0 ? this.clock - this._replayAt : age;
    const q1 = popAt(a, 0.3);
    if (q1) {
      leader(ctx, 150, 258, x0 + 34, cy - 32, alpha(c.labelMuted, 0.8));
      pill(ctx, c, 'the whole atom', 150, 240, { bg: c.s5, size: 15, ...q1 });
    }
    const q2 = popAt(a, 1.0);
    if (q2) pill(ctx, c, '1 part in 20 000', LOUPE.x, LOUPE.y - LOUPE.r - 32, { bg: c.s4, size: 15, ...q2 });
    const q3 = popAt(a, 1.6);
    if (q3) {
      leader(ctx, 556, 258, x0 + w * 0.88, cy - 20, alpha(c.labelMuted, 0.8));
      pill(ctx, c, 'electrons: far outside', 556, 240, { bg: c.s1, size: 15, ...q3 });
    }
    const q4 = popAt(a, 2.1);
    if (q4) {
      leader(ctx, cx, 386, cx - 96, cy + 16, alpha(c.labelMuted, 0.8));
      pill(ctx, c, 'all the rest: empty space', cx, 404, { bg: c.labelMuted, size: 15, ...q4 });
    }
  }

  // -- Beat 5: the same picture turned over into the Hill ---------------------------------

  _drawFlip(ctx, c, t) {
    const u = this._move();
    // The Hill's sky is always there; only the ground turns over.
    drawHillBackdrop(ctx, c, t);
    if (u < 0.5) {
      // Beat 4's picture, rotating about its own centre, flattening to a line.
      const f = Math.max(0.03, Math.cos(Math.PI * u));
      ctx.save();
      ctx.translate(0, EM.y);
      ctx.scale(1, f);
      ctx.translate(0, -EM.y);
      this._drawEmptyBody(ctx, c, t);
      ctx.restore();
    } else {
      // ...and the Hill comes up out of the line it left behind.
      const k = (u - 0.5) / 0.5;
      const f = Math.max(0.03, Math.abs(Math.cos(Math.PI * u)));
      ctx.save();
      ctx.globalAlpha *= Math.min(1, k * 2.2);
      ctx.translate(0, 300 + (1 - f) * 200);
      ctx.scale(1, f);
      ctx.translate(0, -300);
      this._drawHillBody(ctx, c, t);
      ctx.restore();
    }
    if (u < 1) return;
    this._drawHillTags(ctx, c, t, this.age - FLIP_S);
  }

  _drawHillBody(ctx, c, t) {
    const tr = this._track;
    const nx = (HILL_X0 + HILL_X1) / 2, ny = tr.y(nx);
    tr.draw(ctx, c, { col: c.s3 });
    // The warm pool in the dip: the place the electrons are trying to get to.
    const hill = mix(c.bgSurface, c.s3, 0.28);
    for (const [rx, ry, k] of [[124, 26, 0.1], [92, 19, 0.16], [62, 13, 0.24], [36, 8, 0.32]]) {
      ellipse(ctx, nx, ny - 8, rx, ry);
      ctx.fillStyle = mix(hill, c.s2, k);
      ctx.fill();
    }
    // The nucleus: a positive charge sitting at the bottom of the dip.
    drawCharge(ctx, c, nx, ny - 28, 28, 1, { ring: alpha(c.s6, 0.5) });
    for (const e of this._electrons) {
      const ey = tr.y(e.x) - 14;
      if (e.u >= 1) {
        ctx.beginPath();
        ctx.arc(e.x, ey, 23, 0, Math.PI * 2);
        ctx.fillStyle = mix(hill, c.s1, 0.34);
        ctx.fill();
      }
      drawMarble(ctx, c, e.x, ey, 14, c.s1, { spin: e.spin, face: e.u >= 1 });
    }
  }

  _drawHillTags(ctx, c, t, age) {
    const tr = this._track;
    const nx = (HILL_X0 + HILL_X1) / 2, ny = tr.y(nx);
    pill(ctx, c, 'nucleus +', nx, ny - 80, { bg: c.s4, size: 15 });
    arrow(ctx, 128, 192, 128, 238, alpha(c.labelMuted, 0.75), 5);
    pill(ctx, c, 'downhill', 128, 172, { bg: c.labelMuted, size: 14 });
    if (this._electrons.some((e) => e.u < 1)) {
      pill(ctx, c, 'rolling down', 400, 34, { bg: c.accent, size: 15 });
    } else {
      const q = popAt(age, 0.5);
      if (q) pill(ctx, c, 'low, beside the nucleus', 400, 34, { bg: c.good, size: 16, ...q });
    }
    pill(ctx, c, 'the Hill, for charges', 16, 34, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'electrons \u2212', 664, 34, { bg: c.s1, size: 15, align: 'right' });
  }
}
