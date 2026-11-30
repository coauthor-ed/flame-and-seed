/**
 * Photo51Scene-labelled - blk-l04-08-01-s03 (explain). The photograph with the
 * words laid on it: three candidate shapes and the three patterns they make; the
 * three readings a fibre diffractogram actually gives; the model Watson and
 * Crick built from Franklin's numbers; Rutherford's trick that it is; and the
 * double helix nobody ever saw.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Shapes - a ladder makes one streak, a coil makes a blur, a spiral makes an
 *               X. Photo 51 was an X, so the molecule was a spiral.
 *   1 Read   - the bar spacing, how far out to the sides the bars reach, and the bar
 *               that is missing. Two numbers and one absence.
 *   2 Model  - two chains of nucleotides wound into a double helix, built in
 *               1953 to the numbers the photograph gave.
 *   3 Book I - Rutherford's trick: fire at what you cannot see, read what
 *               bounces, infer the shape. Franklin did not stop at the shadow
 *               either: she had concluded a two-chain helix herself.
 *   4 Tape   - the double helix and its two numbers. The resolve moment.
 *
 * Canvas: the triptych cycles, the model builds and Rutherford's particles
 * bounce; labels are chips only. Every pattern comes from Photo51Kit.js, the
 * same code that built the observe scene.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, drawWall, drawCard, alpha } from '../shared/StoryKit.js';
import {
  photo51, photoField, drawFilmFrame, drawPattern, drawFibre, drawKabir, plateXY, BlackBox, mulberry32,
} from './Photo51Kit.js';

const S_SHAPES = 0, S_READ = 1, S_MODEL = 2, S_BOOK = 3, S_TAPE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_SHAPES, dwellMs: null }],
  [{ idx: S_READ, dwellMs: null }],
  [{ idx: S_MODEL, dwellMs: null }],
  [{ idx: S_BOOK, dwellMs: null }],
  [{ idx: S_TAPE, dwellMs: null }],
];

const CYCLE_S = 2.2;                 // how long each of the three shapes holds
const T_BOX = { x: 170, y: 100, w: 340, h: 190 };
const READ_FILM = { x: 150, y: 46, w: 380, h: 280 };
const BUILD_S = 1.7;
const PHOTO_FIELD = { kind: 'spiral', k: 2, widthNm: 2.0, rungs: 10 };

export class Photo51SceneLabelled extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Three candidate shapes and the patterns they make: a straight ladder scatters X-rays into one bright streak, ' +
    'a random coil into a blur, and a spiral into a cross, because the two arms of the cross are the two slopes of ' +
    'the spiral seen edge on. Photo 51 was a cross, so the molecule was a spiral. Off the photograph, the spacing of ' +
    'the bars says how tight the spiral is, about one turn every ten rungs; how far out to the sides they reach says ' +
    'the helix is 2 nanometres across; and one missing bar says there are two spirals and not one. The molecule ' +
    'is DNA: two chains of nucleotides wound into a double helix, which Watson and Crick built in 1953 to ' +
    'Franklin\'s numbers. It is Rutherford\'s trick: fire something at what you cannot see and infer ' +
    'the shape from what bounces. Franklin did not stop at the shadow: by 1953 she had concluded that the molecule ' +
    'was a two-chain helix, and her paper ran in the same issue as Watson and Crick\'s.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Scatter again' },
    { type: 'button', id: 'fire', label: 'Fire at the hidden shape' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pick = 0;                   // which of the three shapes is lit
    this._hold = 0;                   // seconds on the current shape
    this._reveal = 0;                 // drives every popAt on the beat
    this._build = 0;                  // 0..1, the model growing
    this._done = false;
    this._box = new BlackBox();
  }

  enter(stage) {
    this._hold = 0;
    this._reveal = 0;
    this._build = 0;
    this._done = false;
    this._box.reset();
    if (stage === S_SHAPES) this._pick = 0;
  }

  isControlHidden(id) { return id === 'fire' && this.stage !== S_BOOK; }
  isControlDisabled() { return this._box.on; }

  onControlChange(id) {
    if (this.isControlHidden(id) || this.isControlDisabled()) return;
    if (id === 'again') {
      // replay the beat: re-cycle the triptych, rebuild the model, refire nothing
      this._reveal = 0;
      this._hold = 0;
      this._build = 0;
      this._done = false;
      if (this.stage === S_SHAPES) this._pick = 0;
    } else if (id === 'fire') {
      this._box.fire(mulberry32(7));
    }
    this.requestUiUpdate?.();
  }

  // -- Model -----------------------------------------------------------------

  update(d) {
    // clamped: once every chip has popped, the timers stop, so the loop can park
    this._reveal = Math.min(3.4, this._reveal + d);
    this._hold = Math.min(CYCLE_S, this._hold + d);
    if (this.stage === S_SHAPES && this._hold > CYCLE_S && this._pick < 2) {
      this._pick += 1;
      this._hold = 0;
    }
    if (this.stage === S_MODEL || this.stage === S_TAPE) {
      this._build = Math.min(1, this._build + d / BUILD_S);
      if (this._build >= 1 && !this._done) {
        this._done = true;
        this.celebrate(this.stage === S_TAPE ? 158 : 150, 250, this.stage === S_TAPE ? 30 : 16);
      }
    }
    this._box.step(d);
  }

  /** Busy: the triptych is still cycling, the model still building, or Rutherford is firing. */
  busy() {
    if (this._box.on) return true;
    if (this.stage === S_SHAPES) return this._pick < 2 && this._hold > CYCLE_S;
    if (this.stage === S_MODEL || this.stage === S_TAPE) return this._build < 1;
    return false;
  }

  pointerUp(p) {
    if (this.stage !== S_SHAPES) return;
    for (let i = 0; i < 3; i++) {
      const b = triptychFilm(i);
      if (p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h) {
        this._pick = i;
        this._hold = CYCLE_S;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SHAPES) this._drawShapes(ctx, c, t);
    else if (this.stage === S_READ) this._drawRead(ctx, c, t);
    else if (this.stage === S_MODEL) this._drawModel(ctx, c, t);
    else if (this.stage === S_BOOK) this._drawBook(ctx, c, t);
    else this._drawTape(ctx, c, t);
  }

  /** Beat 0: three shapes, three patterns, and the photograph that chose one. */
  _drawShapes(ctx, c, t) {
    const names = ['straight ladder', 'random coil', 'spiral'];
    const says = ['one streak', 'a blur', 'an X'];
    const fields = [
      photoField({ kind: 'ladder', k: 2, widthNm: 2.0, rungs: 10 }),
      photoField({ kind: 'coil', k: 1, widthNm: 2.0, rungs: 10 }),
      photoField({ ...PHOTO_FIELD, k: 1 }),
    ];
    for (let i = 0; i < 3; i++) {
      const b = triptychFilm(i);
      const on = i === this._pick;
      drawFilmFrame(ctx, c, b.x, b.y, b.w, b.h, { seed: 11 + i, rim: on ? 1 : 0.35 });
      drawPattern(ctx, c, fields[i], b.x, b.y, b.w, b.h, { lit: on ? 1 : 0.4 });
      pill(ctx, c, names[i], b.x + b.w / 2, 42, { bg: on ? c.s5 : c.labelMuted, size: 15 });
      pill(ctx, c, says[i], b.x + b.w / 2, b.y + b.h + 20, {
        bg: on ? c.good : c.bgSurface, ink: on ? undefined : c.labelMuted, size: 15,
      });
    }
    const p = { x: 14, y: 316, w: 200, h: 140 };
    drawFilmFrame(ctx, c, p.x, p.y, p.w, p.h, { seed: 51 });
    drawPattern(ctx, c, photo51, p.x, p.y, p.w, p.h, {});
    pill(ctx, c, 'Photo 51', p.x + p.w / 2, p.y - 14, { bg: c.s5, size: 15 });
    pill(ctx, c, 'Photo 51 was an X', 400, 350, { bg: c.good, size: 18 });
    pill(ctx, c, 'so the molecule', 400, 384, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'was a spiral', 400, 416, { bg: c.accent, size: 15 });
    drawKabir(ctx, c, 610, 448, 0.8, this._pick === 2 ? 'proud' : 'think', t);
  }

  /** Beat 1: the three readings, each pointed at the thing it comes from. */
  _drawRead(ctx, c) {
    const b = READ_FILM;
    drawFilmFrame(ctx, c, b.x, b.y, b.w, b.h, { seed: 51 });
    drawPattern(ctx, c, photo51, b.x, b.y, b.w, b.h, {});
    pill(ctx, c, 'Photo 51', b.x + b.w / 2, 26, { bg: c.s5, size: 15 });
    // the three readings, chained by measured width so they never crowd, each
    // with a leader to the feature on the film it is read off
    const notes = [
      { at: 0.3, text: 'ten rungs a turn', col: c.s2, target: plateXY(b.x, b.y, b.w, b.h, -0.3, 0.7) },
      { at: 0.9, text: '2.0 nm across', col: c.s1, target: plateXY(b.x, b.y, b.w, b.h, 0.5, 1.0) },
      { at: 1.5, text: 'two spirals, not one', col: c.warning, target: plateXY(b.x, b.y, b.w, b.h, -0.12, 0.2) },
    ];
    let px = 40;
    for (const nt of notes) {
      const p = popAt(this._reveal, nt.at);
      if (!p) continue;
      const box = pill(ctx, c, nt.text, px, 372, { bg: nt.col, size: 15, align: 'left', ...p });
      leader(ctx, px + box.w / 2, box.y0 - 3, nt.target.x, nt.target.y, nt.col, 0.9);
      px += box.w + 10;
    }
  }

  /** Beat 2: the model, built to the photograph's numbers. */
  _drawModel(ctx, c, t) {
    const H = 300 * this._build;
    if (H > 8) {
      drawFibre(ctx, c, 'spiral', {
        x: 150, y0: 190 - H / 2, y1: 190 + H / 2, t, pxPerNm: 92, k: 2, widthNm: 2.0, rungs: 10,
      });
    }
    pill(ctx, c, 'the model, 1953', 150, 30, { bg: c.s5, size: 16 });
    pill(ctx, c, 'two chains of nucleotides', 150, 400, { bg: c.labelMuted, size: 15 });
    const b = { x: 428, y: 78, w: 216, h: 216 };
    drawFilmFrame(ctx, c, b.x, b.y, b.w, b.h, { seed: 51 });
    drawPattern(ctx, c, photo51, b.x, b.y, b.w, b.h, { lit: this._build });
    pill(ctx, c, 'what to build', b.x + b.w / 2, 62, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, '1952', 452, 336, { bg: c.s2, size: 15 });
    pill(ctx, c, 'the photograph', 452, 362, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, '1953', 600, 336, { bg: c.s1, size: 15 });
    pill(ctx, c, 'the model', 600, 362, { bg: c.labelMuted, size: 14 });
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(488, 336); ctx.lineTo(562, 336);
    ctx.stroke();
    ctx.restore();
    const p = popAt(this._reveal, 1.0);
    if (p) pill(ctx, c, 'a double helix', 150, 436, { bg: c.good, size: 15, ...p });
  }

  /** Beat 3: Rutherford's trick, from Book I. */
  _drawBook(ctx, c, t) {
    pill(ctx, c, "Rutherford's trick", 268, 30, { bg: c.s5, size: 16 });
    pill(ctx, c, 'fire at what you cannot see', 340, 76, { bg: c.labelMuted, size: 14 });
    this._box.draw(ctx, c, t, T_BOX.x, T_BOX.y, this._box.fired > 0);
    pill(ctx, c, 'particles in', 96, 244, { bg: c.labelMuted, size: 14 });
    if (!this._box.fired) {
      pill(ctx, c, 'press Fire', 340, 330, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this._box.on) {
      pill(ctx, c, 'watch what bounces', 340, 330, { bg: c.accent, size: 15 });
    }
    if (this._box.done) {
      const p = popAt(Math.max(0, this._box.t - 1.15), 0.02);
      if (p) {
        pill(ctx, c, 'most went through', 150, 330, { bg: c.labelMuted, size: 15, align: 'left', ...p });
        pill(ctx, c, `${this._box.back} bounced back`, 150, 364, { bg: c.bad, size: 15, align: 'left', ...p });
        // Book I is honest about the real figure on its own Lens card, so the
        // number the box prints here has to say it is drawn thin
        pill(ctx, c, 'beam thinned out: really 1 in 8,000', 150, 402, { bg: c.bgSurface, ink: c.labelMuted, size: 15, align: 'left', ...p });
        pill(ctx, c, 'a tiny dense core', 508, 330, { bg: c.s2, size: 15, ...p });
        pill(ctx, c, 'not a spread-out pudding', 508, 364, { bg: c.good, size: 15, ...p });
      }
    }
    const p3 = popAt(this._reveal, 1.2);
    if (p3) pill(ctx, c, 'infer the shape from what bounces', 340, 448, { bg: c.accent, size: 15, ...p3 });
  }

  /** Beat 4: the helix, its two numbers, and nobody ever saw it. */
  _drawTape(ctx, c, t) {
    const H = 340 * this._build;
    if (H > 8) {
      drawFibre(ctx, c, 'spiral', {
        x: 158, y0: 270 - H / 2, y1: 270 + H / 2, t, pxPerNm: 78, k: 2, widthNm: 2.0, rungs: 10,
      });
    }
    pill(ctx, c, 'DNA', 158, 44, { bg: c.good, size: 18 });
    drawCard(ctx, c, 356, 58, 306, 178);
    pill(ctx, c, 'the numbers', 509, 76, { bg: c.labelMuted, size: 14 });
    const p = popAt(this._reveal, 0.8);
    if (p) pill(ctx, c, '2.0 nm across', 509, 132, { bg: c.s1, size: 20, display: true, ...p });
    const p2 = popAt(this._reveal, 1.5);
    if (p2) pill(ctx, c, 'ten rungs a turn', 509, 182, { bg: c.s2, size: 20, display: true, ...p2 });
    const p3 = popAt(this._reveal, 2.2);
    if (p3) pill(ctx, c, 'two chains, one shadow', 509, 222, { bg: c.accent, size: 15, ...p3 });
    pill(ctx, c, 'nobody saw it', 509, 292, { bg: c.warning, size: 18 });
    pill(ctx, c, 'an X-ray shadow gave', 509, 334, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'its shape and its dimensions', 509, 366, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'two chains of nucleotides', 158, 452, { bg: c.labelMuted, size: 15 });
  }
}

/** Where the three small films sit on beat 0. */
function triptychFilm(i) {
  return { x: 14 + i * 226, y: 62, w: 200, h: 190 };
}
