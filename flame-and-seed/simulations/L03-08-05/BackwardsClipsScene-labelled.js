/**
 * BackwardsClipsScene-labelled - blk-l03-08-05-s03 (explain). Replays the lesson
 * one paragraph at a time: the three clips you would never see, the two you
 * cannot tell, and then the Levelling itself - a ball left alone, the boiled
 * seed already on the floor, the flame sliding fast, and the live seed held
 * above the valley by falls that pay for it.
 *
 * Beats (the slide's seven paragraphs, splitSteps() counts 7):
 *   0 Reversed  - glass, candle and ink running the wrong way: free energy up,
 *                 ways down, heat back out of the room.
 *   1 Both      - a ball on a smooth floor and a pendulum: almost nothing spreads
 *                 out, so they look the same either way.
 *   2 Levelling - a ball left alone slides down to the valley floor and stays.
 *   3 Boiled    - the boiled seed is on the floor: every molecule still there,
 *                 its food still in it, nothing held up. Boiling denatures the
 *                 protein; it does not burn the seed's sugars.
 *   4 Flame     - the flame is the same slide, very fast, at a thousand degrees.
 *   5 Live      - the live seed sits above the valley and stays: the same food
 *                 and air as the boiled one, plus shapes folded and a machine
 *                 still spending itself to keep them folded.
 *   6 All       - all three on one Hill. 'Let it go' cuts the live seed's coupling
 *                 and it slides down to where the other two already sit.
 *
 * Canvas: the three clips play, and the Levelling is a drawn landscape with
 * things sliding down it; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { mix, pill, popAt, drawCard, font } from '../shared/StoryKit.js';
import { drawMarble } from '../shared/HillKit.js';
import {
  CLIP_BY_KEY, clipP, drawClip, HILL, hillX, hillY, drawHill, hillTag, drawAsh, drawSeedOn,
  drawSeedShade, drawHillFlame, drawCoupling, drawFalls, Levelling,
} from './BackwardsClipsKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
];
const S_REV = 0, S_BOTH = 1, S_LEVEL = 2, S_BOILLED = 3, S_FLAME = 4, S_LIVE = 5, S_ALL = 6;

const OSCA = 8;
const SEED_S = 2.6;          // a seed on a 632 px landscape has to be readable                 // the opening clips oscillate this long, then hold
const SAMPLES = { ball: 'a ball', flame: 'flame', live: 'live seed', boiled: 'boiled seed' };
const SAMPLE_OPTS = ['ball', 'flame', 'live', 'boiled'].map((k) => ({ value: k, label: SAMPLES[k] }));
const DEFAULT_SAMPLE = { [S_LEVEL]: 'ball', [S_BOILLED]: 'boiled', [S_FLAME]: 'flame', [S_LIVE]: 'live' };

// What each Hill beat shows, as short chips. The why stays in the slide.
const HILL_LABELS = {
  [S_LEVEL]: ['heat evens out', 'ink evens out', 'differences flatten', 'fuel burns', 'structure loosens'],
  [S_BOILLED]: ['every molecule still there', 'its food still in it', 'nothing held up'],
  [S_FLAME]: ['a very fast slide', 'already sliding', '1000 \u00b0C'],
  [S_LIVE]: ['shapes folded', 'the machine, still spending', 'falls pay for lifts'],
  [S_ALL]: ['levels: down to the floor', 'living: above the floor', 'the boiled seed arrived'],
};
const RESULT = {
  [S_LEVEL]: ['down, and it stays', 'the Levelling'],
  [S_BOILLED]: ['nothing happens', 'it is already level'],
  [S_FLAME]: ['the floor: ash and gas'],
  [S_LIVE]: ['nothing happens', 'the falls are holding it'],
  [S_ALL]: ['it arrived, like the boiled one'],
};

/** Width a chip of this text will take, without drawing it. */
function chipW(ctx, c, text, size = 14) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width + 24;
  ctx.restore();
  return w;
}

export class BackwardsClipsSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;      // this slide has no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Three clips running backwards: a shattered glass leaping back onto the table, a candle un-burning with the smoke ' +
    'sucking back into the wick, and ink gathering into a drop. Free energy rises, ways fall, heat comes back out of ' +
    'the room. Then two clips that cannot be told: a ball rolling on a smooth floor and a pendulum, because almost ' +
    'nothing spreads out in them. Then the Levelling on a free-energy Hill: a ball left alone slides to the valley ' +
    'floor and stays, the boiled seed is already there, the flame is the same slide at a thousand degrees and very ' +
    'fast, and the live seed sits above the valley, held there by falls paying for lifts. The last beat puts all ' +
    'three on one Hill; letting the live seed go cuts its coupling and it slides down to join them.';

  static CONTROLS = [
    { type: 'select', id: 'sample', label: 'On the Hill:', options: SAMPLE_OPTS },
    { type: 'button', id: 'go', label: 'Let it go' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lv = new Levelling();
    this._lvLive = new Levelling();
    this._sample = 'ball';
    this._wait = 0;
    this._oscT = 0;
    this._goAge = -1;
    this._doneAge = -1;
    this._cutT = 0;
  }

  enter(stage) {
    this._goAge = -1;
    this._doneAge = -1;
    this._cutT = 0;
    this._wait = 0;
    this._oscT = 0;
    this._lvLive.place(HILL.uShelf, 0.9);
    // the beat re-places the sample, so the menu has to re-read: without this the
    // "On the Hill:" select keeps whatever it last showed ("a ball") on all four
    // beats while the canvas has already moved on
    this.requestUiUpdate?.();
    if (stage <= S_BOTH) return;
    if (stage === S_ALL) {
      this._sample = 'live';
      this._lv.place(HILL.uShelf, 0.9);
      return;
    }
    this._place(DEFAULT_SAMPLE[stage] ?? 'ball');
  }

  /** Put the chosen sample on the Hill; only the ball moves by itself. */
  _place(kind) {
    this._sample = kind;
    this._goAge = -1;
    this._doneAge = -1;
    this._cutT = 0;
    this._wait = 0;
    if (kind === 'ball') { this._lv.place(HILL.uShelf, 0.8); if (this.stage === S_LEVEL) this._wait = 0.7; }
    else if (kind === 'flame') this._lv.place(HILL.uMid, 0.42);
    else if (kind === 'live') this._lv.place(HILL.uShelf, 0.9);
    else this._lv.place(HILL.uFloor, 0.8);
  }

  // -- controls ---------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage <= S_BOTH) return true;
    // the summary beat keeps the one press the payoff needs: let the live seed go
    if (this.stage === S_ALL) return id !== 'go';
    return false;
  }

  isControlDisabled() {
    const lv = this._activeLv();
    return lv.released && !lv.done;
  }

  getControlValue(id) { return id === 'sample' ? this._sample : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sample' && SAMPLES[value]) this._place(value);
    else if (id === 'go') this._letGo();
    this.requestUiUpdate?.();
  }

  /** 'Let it go' releases the thing - unless the coupling is holding it, which is
   *  the whole point of the live seed, or it is already on the floor. */
  _letGo() {
    this._goAge = 0;
    if (this.stage === S_ALL) {
      if (this._cutT < 1 && !this._lvLive.done) { this._cutT = 0.001; this._lvLive.release(); }
      return;
    }
    if (this._lv.done || this._sample === 'live') return;
    this._lv.release();
  }

  /** The thing this beat is about: on the summary beat, the live seed of the three. */
  _activeLv() { return this.stage === S_ALL ? this._lvLive : this._lv; }

  // -- frame -----------------------------------------------------------------------------

  update(d) {
    if (this._goAge >= 0) this._goAge += d;
    if (this._doneAge >= 0) this._doneAge += d;
    if (this.stage <= S_BOTH) { this._oscT = Math.min(OSCA, this._oscT + d); return; }
    if (this._cutT > 0 && this._cutT < 1) {
      this._cutT += (1 - this._cutT) * Math.min(1, d * 5);
      if (this._cutT > 0.995) this._cutT = 1;
    }
    if (this._wait > 0) {
      this._wait -= d;
      if (this._wait <= 0) { this._wait = 0; this._lv.release(); }
    }
    if (this._lv.step(d)) this._arrived(false);
    if (this._lvLive.step(d)) this._arrived(true);
  }

  _arrived(final) {
    this._doneAge = 0;
    if (final) this.celebrate(hillX(HILL.uFloor), hillY(HILL.uFloor) - 80, 28);
  }

  _moving() {
    if (this.stage <= S_BOTH) return this._oscT < OSCA;
    if (this._lv.released && !this._lv.done) return true;
    if (this._lvLive.released && !this._lvLive.done) return true;
    if (this._cutT > 0 && this._cutT < 1) return true;
    if (this._wait > 0) return true;
    if (this._goAge >= 0 && this._goAge < 0.9 && this._held()) return true;
    return false;
  }

  /** The coupling is holding it, or it is already level: nothing can move. */
  _held() { return this.stage === S_ALL ? false : this._lv.done || this._sample === 'live'; }

  busy() { return this._moving(); }

  // -- draw ------------------------------------------------------------------------------

  draw(ctx, c, t) {
    if (this.stage <= S_BOTH) { this._drawClips(ctx, c, t); return; }
    drawHill(ctx, c, t);
    pill(ctx, c, 'the Levelling', 20, 26, { bg: c.s5, size: 15, align: 'left' });
    // on the dashed line it names, not parked at the top of the canvas
    hillTag(ctx, c, 'valley floor', HILL.uTag, -6, c.warning);
    this._chipRows(ctx, c, HILL_LABELS[this.stage] ?? [], 70);
    if (this.stage === S_ALL) this._drawAll(ctx, c, t);
    else this._drawOne(ctx, c, t);
    this._drawResult(ctx, c, t);
  }

  _drawClips(ctx, c, t) {
    // The reversed beat runs one way and then holds: played out and back it would
    // be doing the forwards thing again, under a caption that says reversed. The
    // two clips you cannot tell do swing both ways, which is the point of them.
    const u = this.stage === S_REV
      ? Math.min(1, this._oscT / (OSCA * 0.72))
      : 0.5 - 0.5 * Math.cos(this._oscT * 0.85);
    if (this.stage === S_REV) {
      pill(ctx, c, 'reversed', 20, 26, { bg: c.bad, size: 15, align: 'left' });
      pill(ctx, c, 'never seen', 660, 26, { bg: c.s6, size: 15, align: 'right' });
      ['glass', 'candle', 'ink'].forEach((k, i) => this._cell(ctx, c, [14, 235, 456][i], 210, k, u, t, 456, 14));
      let x = 24;
      for (const s of ['free energy \u2191', 'ways \u2193', 'heat from the room \u2191']) {
        pill(ctx, c, s, x, 496, { bg: c.s1, size: 14, align: 'left' });
        x += chipW(ctx, c, s, 14) + 8;
      }
    } else {
      pill(ctx, c, 'cannot tell', 20, 26, { bg: c.warning, size: 15, align: 'left' });
      pill(ctx, c, 'nothing spreads out', 660, 26, { bg: c.s1, size: 15, align: 'right' });
      ['roll', 'pendulum'].forEach((k, i) => this._cell(ctx, c, [32, 348][i], 300, k, u, t, 456, 15, true));
    }
  }

  /** One phone-shaped clip panel: its name on the panel, the give-away chip under it.
   *  The panel is drawn at clipP(clip, u), so the three on the reversed beat start
   *  shattered and reassemble; the two you cannot tell are the same either way. */
  _cell(ctx, c, x, w, key, u, t, chipY, chipSize, useNote = false) {
    const clip = CLIP_BY_KEY[key];
    drawCard(ctx, c, x, 48, w, 380);
    drawClip(ctx, c, key, { x: x + 10, y: 58, w: w - 20, h: 340 }, clipP(clip, u), t, { floor: mix(c.bgSurface, c.s5, 0.13) });
    pill(ctx, c, clip.name, x + w / 2, 414, { bg: c.s1, size: 14 });
    pill(ctx, c, useNote && clip.note ? clip.note : clip.why, x + w / 2, chipY, { bg: c.s2, size: chipSize });
  }

  /** The label chips of a beat, chained by measured width and wrapped to a new row. */
  _chipRows(ctx, c, list, y0) {
    // from x = 300, clear of the supply of falls above the seed on the shelf
    const x0 = 300;
    let x = x0, y = y0;
    for (const s of list) {
      const w = chipW(ctx, c, s, 14);
      if (x > x0 && x + w > 652) { x = x0; y += 32; }
      pill(ctx, c, s, x, y, { bg: c.s3, size: 14, align: 'left' });
      x += w + 8;
    }
  }

  _drawOne(ctx, c, t) {
    const lv = this._lv, x = lv.x, y = lv.y;
    if (this._sample === 'flame') {
      drawHillFlame(ctx, c, x, y - 4, t, 1 - lv.lev * 0.5);
      if (lv.lev > 0.02) drawAsh(ctx, c, x, y, t, lv.lev);
    } else if (this._sample === 'ball') {
      drawMarble(ctx, c, x, y - 17, 17, c.s5, {});
    } else {
      drawSeedShade(ctx, c, x, y, SEED_S);
      drawSeedOn(ctx, c, x, y - 10, SEED_S, t, this._sample, { lev: lv.lev });
      if (this._sample === 'live') {
        // _cutT is the real state, not the press: on this beat nothing cuts the
        // coupling, so 'let it go' leaves the falls paying and the seed where it is.
        drawCoupling(ctx, c, x, y - 6, this._cutT, t);
        drawFalls(ctx, c, x, y - 10, t, this._cutT < 0.5, this._cutT);
      }
    }
  }

  _drawAll(ctx, c, t) {
    const cut = this._cutT;
    drawHillFlame(ctx, c, hillX(HILL.uMid), hillY(HILL.uMid) - 4, t, 0.9);
    drawAsh(ctx, c, hillX(HILL.uMid), hillY(HILL.uMid), t, 0.4);
    drawSeedShade(ctx, c, hillX(HILL.uFloor), hillY(HILL.uFloor), SEED_S);
    drawSeedOn(ctx, c, hillX(HILL.uFloor), hillY(HILL.uFloor) - 10, SEED_S, t, 'boiled', { lev: 1 });
    const lv = this._lvLive, x = lv.x, y = lv.y;
    drawSeedShade(ctx, c, x, y, SEED_S);
    drawSeedOn(ctx, c, x, y - 10, SEED_S, t, 'live', { lev: lv.lev });
    drawCoupling(ctx, c, x, y - 6, cut, t);
    drawFalls(ctx, c, x, y - 10, t, cut < 0.5, cut);
  }

  /** Until the learner acts, a pulsing chip asks; afterwards a short verdict chip.
   *  On the live-seed beat the press is the answer - nothing happens, because the
   *  falls are holding it - so the ask stays up until they press, then it reports. */
  _drawResult(ctx, c, t) {
    const held = this._held();
    const lv = this._activeLv();
    if (!lv.released && !lv.done && !(this._goAge >= 0 && held)) {
      pill(ctx, c, 'let it go', 340, 468, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    // the summary beat's chip waits for the live seed to actually arrive
    const age = this.stage === S_ALL
      ? this._doneAge
      : this._goAge >= 0 ? this._goAge : this._doneAge >= 0 ? this._doneAge : held ? this.age : -1;
    if (age < 0) return;
    const rows = RESULT[this.stage] ?? [];
    const p = popAt(age, 0.15);
    if (p) pill(ctx, c, rows[0] ?? 'the Levelling', 340, 468, { bg: c.good, size: 15, ...p });
    const p2 = popAt(age, 0.5);
    if (p2 && rows[1]) pill(ctx, c, rows[1], 340, 500, { bg: c.s5, size: 14, ...p2 });
  }
}
