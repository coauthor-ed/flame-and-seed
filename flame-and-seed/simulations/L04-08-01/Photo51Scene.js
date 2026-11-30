/**
 * Photo51Scene - blk-l04-08-01-s02 (observe). Ajji's X-ray bench. Choose the
 * shape of the fibre, shine the X-rays, and compare the pattern that comes out
 * with the real Photo 51 beside it. The match score adds up four readings off
 * the film: is it an X, how many rungs to a turn, how wide, and which bar is
 * missing.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - the X-rays are drawn as a beam you can see, the spots are crisper
 *               than a real fibre's smeared arcs, and the fibre is drawn about
 *               four million times life size.
 *   1 Ladder - a straight ladder. Shine it. It scatters into one streak.
 *   2 Spiral - a single spiral. Shine it. Now there is an X.
 *   3 Two    - a double spiral. Shine, then tune the width and the rungs a turn
 *               until the match score reaches 100.
 *   4 Three  - the triple spiral Pauling and Corey proposed in 1953. No setting
 *               of it brings the missing bar back.
 *
 * Canvas: the beam, the fibre and the film developing are continuous motion.
 * Labels are chips only. The pattern and the four readings live in
 * L04-08-01/Photo51Kit.js.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard } from '../shared/StoryKit.js';
import {
  shapeById, photoField, photo51, readMatch, READINGS, PHOTO,
  RUNG_MIN, RUNG_MAX, WIDTH_MIN, WIDTH_MAX,
  drawFilmFrame, drawPattern, drawTube, drawBeam, drawFibre, drawKabir,
} from './Photo51Kit.js';

const S_LENS = 0, S_LADDER = 1, S_SPIRAL = 2, S_TWO = 3, S_THREE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_LADDER, dwellMs: null }],
  [{ idx: S_SPIRAL, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
];
/** The shape each beat sets up before the learner takes the wheel. */
const BEAT_SHAPE = { [S_LADDER]: 'ladder', [S_SPIRAL]: 'single', [S_TWO]: 'double', [S_THREE]: 'triple' };

const SHELF_Y = 176;
const FILM_Y = 192, FILM_H = 230;
const FILM_L = { x: 14, w: 300 }, FILM_R = { x: 366, w: 300 };
const CAP_Y = 438;
const BAR = { x: 14, y: 460, w: 652, h: 50 };
const TUBE = { x: 78, y: 112 };
const FIBRE_X = 258, FIBRE_Y0 = 46, FIBRE_Y1 = 176;
const PX_NM = 22;                    // how big the fibre is drawn
const SHINE_S = 1.15, RESHINE_S = 0.5;

export class Photo51Scene extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A fibre of DNA stood in an X-ray beam, with the pattern it casts shown beside the real photograph, ' +
    'Photo 51. A straight ladder scatters the rays into one bright streak and scores 20 out of 100. A random ' +
    'coil smears into a blur and scores nothing. Any single, double or triple spiral scatters into a cross, ' +
    'because the two arms of the cross are the two slopes of the spiral seen edge on. A single spiral scores ' +
    '80 and a triple spiral scores 79, because Photo 51 is missing a bar and only the double spiral makes that ' +
    'same bar go missing. Set the width to 2 nanometres and the rungs to ten a turn and the double spiral ' +
    'scores 100.';

  static CONTROLS = [
    { type: 'select', id: 'shape', label: 'Fibre:', options: [
      { value: 'ladder', label: 'straight ladder' },
      { value: 'coil', label: 'random coil' },
      { value: 'single', label: 'single spiral' },
      { value: 'double', label: 'double spiral' },
      { value: 'triple', label: 'triple spiral' },
    ] },
    { type: 'button', id: 'shine', label: 'Shine the X-rays' },
    { type: 'slider', id: 'rungs', label: 'Rungs a turn:', min: RUNG_MIN, max: RUNG_MAX, step: 1, value: PHOTO.rungs, suffix: '' },
    { type: 'slider', id: 'width', label: 'Width:', min: WIDTH_MIN, max: WIDTH_MAX, step: 0.1, value: PHOTO.widthNm, suffix: ' nm' },
  ];

  constructor(container, config) {
    super(container, config);
    this._shape = 'double';
    this._rungs = PHOTO.rungs;
    this._widthNm = PHOTO.widthNm;
    this._lit = 0;
    this._need = true;
    this._exposing = false;
    this._shining = SHINE_S;
    this._score = null;
    this._found = false;
    this._verdictAge = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.moveTo(x - 20, y); g.lineTo(x + 16, y - 5); g.lineTo(x + 16, y + 5); g.closePath();
        g.fillStyle = c.warning; g.fill();
      }, text: 'X-rays drawn as a beam', sub: 'really you cannot see them' },
      { icon: (g, x, y) => {
        const r = 12; g.beginPath(); g.roundRect ? g.roundRect(x - r, y - r, 2 * r, 2 * r, 6) : g.rect(x - r, y - r, 2 * r, 2 * r);
        g.fillStyle = c.waste; g.fill();
        g.beginPath(); g.arc(x - 5, y - 3, 2.6, 0, Math.PI * 2); g.arc(x + 4, y + 4, 2.2, 0, Math.PI * 2);
        g.fillStyle = c.label; g.fill();
      }, text: 'spots, not smeared arcs', sub: 'a real fibre diffracts softer' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 9, y, 5, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
        g.beginPath(); g.arc(x + 9, y, 5, 0, Math.PI * 2); g.fillStyle = c.s4; g.fill();
        g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.strokeStyle = c.label; g.lineWidth = 2; g.stroke();
      }, text: 'the fibre is 2 nm wide', sub: 'drawn 4 million times life size' },
    ];
  }

  enter(stage) {
    if (BEAT_SHAPE[stage]) this._shape = BEAT_SHAPE[stage];
    this._arm();
    // The beat picks the shape the Fibre select must show. Without this the bar
    // keeps the value it first read, and the learner reads "straight ladder"
    // while a triple spiral is on the plate.
    this.requestUiUpdate?.();
  }

  // -- Controls --------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    // the slide only hands over the width and the rungs on the double-spiral beat
    if ((id === 'rungs' || id === 'width') && this.stage < S_TWO) return true;
    return false;
  }
  isControlDisabled() { return this._exposing; }
  getControlValue(id) {
    if (id === 'shape') return this._shape;
    if (id === 'rungs') return this._rungs;
    if (id === 'width') return Math.round(this._widthNm * 10) / 10;
    return undefined;
  }

  onControlChange(id, value) {
    if (this.isControlHidden(id) || this._exposing) return;
    if (id === 'shape') { this._shape = value; this._expose(SHINE_S); }
    else if (id === 'rungs') { this._rungs = Math.round(value); this._reshine(); }
    else if (id === 'width') { this._widthNm = value; this._reshine(); }
    else if (id === 'shine') this._expose(SHINE_S);
    this.requestUiUpdate?.();
  }

  /** Film back to dark: a new shape needs a new exposure. */
  _arm() {
    this._lit = 0;
    this._need = true;
    this._exposing = false;
    this._score = null;
    this._verdictAge = -1;
  }
  _expose(seconds) {
    this._need = false;
    this._exposing = true;
    this._lit = 0;
    this._shining = seconds;
    this._score = null;
    this._verdictAge = -1;
  }
  /** Once the film is lit, moving a dial develops it again, but quickly. */
  _reshine() { if (!this._need) this._expose(RESHINE_S); }

  _field() {
    const s = shapeById(this._shape);
    return photoField({ kind: s.kind, k: s.k, widthNm: this._widthNm, rungs: this._rungs });
  }

  // -- Model -----------------------------------------------------------------

  update(d) {
    if (this._verdictAge >= 0) this._verdictAge = Math.min(3, this._verdictAge + d);
    if (this._need || this._lit >= 1) return;
    this._lit = Math.min(1, this._lit + d / this._shining);
    if (this._lit < 1) return;
    this._score = readMatch(this._field());
    this._exposing = false;
    this._verdictAge = 0;
    if (this._score.match === 100 && this._shape === 'double' && !this._found) {
      this._found = true;
      this.celebrate(FILM_L.x + FILM_L.w / 2, 300, 30);
    }
    this.requestUiUpdate?.();
  }

  /** Busy: the film is developing. */
  busy() { return !this._need && this._lit < 1; }

  pointerUp(p) {
    if (this.stage === S_LENS || this._exposing) return;
    const inFilm = p.x > FILM_L.x && p.x < FILM_L.x + FILM_L.w && p.y > FILM_Y && p.y < FILM_Y + FILM_H;
    if (inFilm) { this._expose(SHINE_S); this.requestUiUpdate?.(); }
  }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawBench(ctx, c, t);
    drawShelf(ctx, c, 10, 670, SHELF_Y);
    const s = shapeById(this._shape);
    const mine = this._need ? null : this._field();
    this._drawFilm(ctx, c, t, FILM_L, mine, this._lit);
    this._drawFilm(ctx, c, t, FILM_R, photo51, 1);
    pill(ctx, c, 'your fibre', FILM_L.x + FILM_L.w / 2, CAP_Y, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'Photo 51', FILM_R.x + FILM_R.w / 2, CAP_Y, { bg: c.s5, size: 15 });
    this._drawBar(ctx, c, t);
    if (this.stage === S_LENS) return;
    pill(ctx, c, s.label, 16, 30, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `${this._widthNm.toFixed(1)} nm wide`, 470, 30, { bg: c.s1, size: 14 });
    pill(ctx, c, `${this._rungs} rungs a turn`, 600, 30, { bg: c.s2, size: 14 });
  }

  _drawBench(ctx, c, t) {
    const on = !this._need;
    const s = shapeById(this._shape);
    drawTube(ctx, c, TUBE.x, TUBE.y, 1, t, on);
    drawBeam(ctx, c, TUBE.x + 30, FIBRE_X - 34, TUBE.y, 26, t, on);
    drawFibre(ctx, c, s.kind, {
      x: FIBRE_X, y0: FIBRE_Y0, y1: FIBRE_Y1, t, pxPerNm: PX_NM,
      k: s.k, widthNm: this._widthNm, rungs: this._rungs,
    });
    if (this._exposing) pill(ctx, c, 'developing', 150, 152, { bg: c.accent, size: 14 });
    drawKabir(ctx, c, 604, 174, 0.8, this._mood(), t);
  }

  _mood() {
    if (!this._score) return 'think';
    if (this._score.match === 100) return 'proud';
    return this._score.match < 40 ? 'oops' : 'think';
  }

  _drawFilm(ctx, c, t, box, f, lit) {
    drawFilmFrame(ctx, c, box.x, FILM_Y, box.w, FILM_H, { seed: box === FILM_R ? 51 : 3 });
    if (f) drawPattern(ctx, c, f, box.x, FILM_Y, box.w, FILM_H, { lit, grow: Math.min(1, lit * 1.3) });
    if (lit <= 0) {
      const pulse = 1 + 0.05 * Math.sin(t * 5);
      pill(ctx, c, this._need ? 'shine the fibre' : 'developing', box.x + box.w / 2, FILM_Y + FILM_H / 2,
        { bg: c.accent, size: 15, scale: this._need ? pulse : 1 });
    }
  }

  _drawBar(ctx, c, t) {
    drawCard(ctx, c, BAR.x, BAR.y, BAR.w, BAR.h);
    if (!this._score) {
      const pulse = 1 + 0.04 * Math.sin(t * 5);
      pill(ctx, c, this._need ? 'shine, then compare' : 'reading the film', BAR.x + 16, BAR.y + BAR.h / 2,
        { bg: c.accent, size: 15, align: 'left', scale: pulse });
      return;
    }
    const m = this._score.match;
    const fits = m === 100;
    pill(ctx, c, `match ${m}`, BAR.x + 16, BAR.y + BAR.h / 2, {
      bg: fits ? c.good : m >= 60 ? c.s2 : c.warning, size: 20, display: true, align: 'left',
    });
    let px = BAR.x + 158;
    for (const rd of READINGS) {
      const ok = this._score.parts[rd.id] > 0.5;
      px += pill(ctx, c, ok ? rd.good : rd.label, px, BAR.y + BAR.h / 2, {
        bg: ok ? c.good : c.bgSurface, ink: ok ? undefined : c.labelMuted, size: 14, align: 'left',
      }).w + 8;
    }
    if (fits) {
      const p = popAt(this._verdictAge, 0.15);
      if (p) pill(ctx, c, 'it fits', BAR.x + BAR.w - 14, BAR.y + BAR.h / 2, { bg: c.good, size: 15, align: 'right', ...p });
    }
  }
}
