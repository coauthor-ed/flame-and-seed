/**
 * Photo51SceneTriple - blk-l04-08-01-s05 (what-if). Kabir's triple helix, which
 * was a serious proposal in 1953 and a real possibility for a while. The real
 * photograph never moves. Turn the dial and the fibre in front of the beam
 * becomes a three-chain one: the cross is still there, because it is still a
 * spiral, but the bars land in the wrong places and the bar the photograph is
 * missing comes back. The match score falls.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the real double helix, fitting Photo 51 at 100, and Kabir's
 *             three-chain model beside it. Controls hidden: predict first.
 *   1 run   - the dial. Each position's match score, the three things that change
 *             and the one thing that does not.
 *   2 nails - the photograph counted the chains, not just the shape. Two, not
 *             three.
 *
 * Canvas: the dial swaps the fibre and re-develops the film; labels are chips
 * only. The patterns come from Photo51Kit.js, the same code the observe scene
 * uses, so the comparison is real.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard, alpha } from '../shared/StoryKit.js';
import {
  photo51, photoField, readMatch, PHOTO, TRIPLE53,
  drawFilmFrame, drawPattern, drawTube, drawBeam, drawFibre, drawKabir,
} from './Photo51Kit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
/** The two worlds the dial chooses between. */
const WORLDS = {
  off: { ...PHOTO, kind: 'spiral', name: 'two chains', nm: '2.0 nm', rungs: 10 },
  on: { ...TRIPLE53, kind: 'spiral', name: 'three chains', nm: '2.6 nm', rungs: 15 },
};

const SHELF_Y = 176;
const FILM_Y = 192, FILM_H = 230;
const FILM_L = { x: 14, w: 300 }, FILM_R = { x: 366, w: 300 };
const CAP_Y = 438;
const BAR = { x: 14, y: 460, w: 652, h: 50 };
const TUBE = { x: 78, y: 112 };
const FIBRE_X = 258, FIBRE_Y0 = 46, FIBRE_Y1 = 176;
const PX_NM = 22;
const EXPOSE_S = 1.0;

export class Photo51SceneTriple extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s triple helix, a serious proposal in 1953, against the real photograph. With two chains the fibre ' +
    'scores a full 100 out of 100 against Photo 51. Turn the dial to three chains and the cross is still there, ' +
    'because it is still a spiral, but three chains will not fit inside 2 nanometres, so the fibre is wider and ' +
    'the bars land in the wrong places; the bar the photograph is missing comes back, and the score falls to 35. ' +
    'The photograph did more than say spiral: it counted the chains. Two, not three.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Triple helix: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Triple helix: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._lit = 1;
    this._exposing = false;
    this._foundTwo = false;
    this._verdictAge = -1;
    this._nailsAge = 0;
    this._match = readMatch(photoField({ ...WORLDS.off }));
  }

  enter(stage) {
    // the nails beat keeps the dial where the learner left it, and keeps the
    // result they earned, so arriving here does not throw the finding away
    if (stage === S_NAILS) {
      this._lit = 1;
      this._exposing = false;
      this._verdictAge = -1;
      this._nailsAge = 0;
      if (!this._dialled) { this.mode = 'off'; this._match = readMatch(photoField({ ...WORLDS.off })); }
      return;
    }
    this.mode = 'off';
    this._dialled = false;
    this._foundTwo = false;
    this._lit = 0;
    this._exposing = true;
    this._verdictAge = -1;
    this._nailsAge = 0;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._exposing; }

  onControlChange(id) {
    if (this.isControlHidden(id) || this._exposing) return;
    if (id === 'off' || id === 'on') {
      const back = this.mode === 'on';
      this.mode = id;
      this._dialled = true;
      this._lit = 0;
      this._exposing = true;
      this._verdictAge = -1;
      if (id === 'off' && back && this.stage === S_NAILS && !this._foundTwo) {
        this._foundTwo = true;
        this._verdictAge = 0;
        this.celebrate(FILM_L.x + FILM_L.w / 2, 300, 28);
      }
    }
    this.requestUiUpdate?.();
  }

  _world() { return WORLDS[this.mode]; }
  _field() {
    const wd = this._world();
    return photoField({ kind: wd.kind, k: wd.k, widthNm: wd.widthNm, rungs: wd.rungs });
  }

  // -- Model -----------------------------------------------------------------

  update(d) {
    // clamped, so the pop-in timers stop and the loop can park
    if (this._verdictAge >= 0) this._verdictAge = Math.min(3, this._verdictAge + d);
    this._nailsAge = Math.min(3, this._nailsAge + d);
    if (this._lit >= 1) return;
    this._lit = Math.min(1, this._lit + d / EXPOSE_S);
    if (this._lit >= 1) {
      this._exposing = false;
      this._match = readMatch(this._field());
      this.requestUiUpdate?.();
    }
  }

  /** Busy: the film is developing. */
  busy() { return this._lit < 1; }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawBench(ctx, c, t);
    drawShelf(ctx, c, 10, 670, SHELF_Y);
    const wd = this._world();
    this._drawFilm(ctx, c, FILM_L, this._field(), this._lit);
    this._drawFilm(ctx, c, FILM_R, photo51, 1);
    pill(ctx, c, 'your fibre', FILM_L.x + FILM_L.w / 2, CAP_Y, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'Photo 51', FILM_R.x + FILM_R.w / 2, CAP_Y, { bg: c.s5, size: 15 });
    this._drawBar(ctx, c, t);
    pill(ctx, c, wd.name, 16, 30, { bg: this.mode === 'on' ? c.warning : c.good, size: 15, align: 'left' });
    pill(ctx, c, `${wd.nm} wide`, 470, 30, { bg: c.s1, size: 14 });
    pill(ctx, c, `${wd.rungs} rungs a turn`, 600, 30, { bg: c.s2, size: 14 });
  }

  _drawBench(ctx, c, t) {
    const wd = this._world();
    drawTube(ctx, c, TUBE.x, TUBE.y, 1, t, true);
    drawBeam(ctx, c, TUBE.x + 30, FIBRE_X - 34, TUBE.y, 26, t, true);
    drawFibre(ctx, c, wd.kind, {
      x: FIBRE_X, y0: FIBRE_Y0, y1: FIBRE_Y1, t, pxPerNm: PX_NM,
      k: wd.k, widthNm: wd.widthNm, rungs: wd.rungs,
    });
    if (this._exposing) pill(ctx, c, 'developing', 150, 152, { bg: c.accent, size: 14 });
    drawKabir(ctx, c, 604, 174, 0.8, this._mood(), t);
  }

  _mood() {
    if (this.stage === S_SETUP) return 'oops';
    if (this.mode === 'on') return 'think';
    return this._foundTwo ? 'proud' : 'think';
  }

  _drawFilm(ctx, c, box, f, lit) {
    drawFilmFrame(ctx, c, box.x, FILM_Y, box.w, FILM_H, { seed: box === FILM_R ? 51 : 3 });
    if (f) drawPattern(ctx, c, f, box.x, FILM_Y, box.w, FILM_H, { lit, grow: Math.min(1, lit * 1.3) });
    if (lit <= 0) pill(ctx, c, 'developing', box.x + box.w / 2, FILM_Y + FILM_H / 2, { bg: c.accent, size: 15 });
  }

  _drawBar(ctx, c, t) {
    drawCard(ctx, c, BAR.x, BAR.y, BAR.w, BAR.h);
    const on = this.mode === 'on';
    const dy = BAR.y + BAR.h / 2;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: what would a third chain do?', 420, dy,
        { bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    // the match score leads the row, then the dial, then the three notes, each
    // group chained by measured width so nothing can crowd
    const m = this._match;
    pill(ctx, c, `match ${m.match}`, BAR.x + 16, dy, {
      bg: m.match === 100 ? c.good : m.match >= 60 ? c.s2 : c.warning, size: 20, display: true, align: 'left',
    });
    // the dial itself, drawn as well as offered in the control bar. this.mode is
    // what the host highlights, so the two always agree.
    let dx = BAR.x + 142;
    for (const [id, lab, col] of [['off', 'OFF', c.good], ['on', 'ON', c.warning]]) {
      const sel = this.mode === id;
      dx += pill(ctx, c, lab, dx, dy, {
        bg: sel ? col : c.bgSurface, ink: sel ? undefined : c.labelMuted, size: 14, align: 'left',
      }).w + 6;
    }
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 420, dy, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this._lit < 1) { pill(ctx, c, 'reading the film', 420, dy, { bg: c.accent, size: 15 }); return; }
    // the three things that change, and the one that does not
    const notes = on
      ? [['X still there', c.good], ['bars moved', c.warning], ['bar is back', c.bad]]
      : [['X still there', c.good], ['bars back', c.good], ['bar gone', c.good]];
    let px = dx + 8;
    for (const [txt, col] of notes) {
      px += pill(ctx, c, txt, px, dy, { bg: col, size: 14, align: 'left' }).w + 8;
    }
    if (this.stage === S_NAILS) {
      const p = popAt(this._nailsAge, 0.4);
      if (p) pill(ctx, c, 'it counted the chains', 430, 58, { bg: c.good, size: 15, ...p });
      const p2 = popAt(this._nailsAge, 1.3);
      if (p2) pill(ctx, c, 'two, not three', 430, 92, { bg: c.good, size: 15, ...p2 });
    }
  }
}
