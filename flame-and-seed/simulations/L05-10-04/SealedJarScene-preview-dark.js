/**
 * SealedJarScene (preset: preview-dark) - blk-l05-10-04-s05 (what-if). Kabir
 * wants the dark jar run to the end; Ajji has seen how it ends and is keeping
 * the answer. So the learner commits to a prediction first, then turns the dial
 * to see which of tomorrow's three worlds is queued. Every result stays behind
 * a padlock, because the slide holds it for tomorrow.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup - the dark jar, the question "how long does each last?", and two
 *              slots to answer before anything else will open. All controls shut.
 *   1 run   - the dial: this dark jar, the jar with no carbon dioxide, an Earth
 *              with no photosynthesis. Turning it lifts that world onto the
 *              bench. The result card stays padlocked.
 *   2 nails - the dial stays live; two short chips: three ways to break the
 *              loop, and the jar scaled up to the planet.
 *
 * Canvas: this is a board of worlds and a bet, not an experiment; the little
 * jar and the globe carry the character. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawCard, drawWall, mix, darken, alpha, rr } from '../shared/StoryKit.js';
import { drawLock, drawGlobe, drawPlant, drawSnail, chipRow } from './SealedJarKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The three worlds the dial previews, in the order the slide names them. */
const WORLDS = [
  { id: 'dark', title: 'the dark jar', k: 2 },
  { id: 'noco2', title: 'no carbon dioxide', k: 1 },
  { id: 'nophoto', title: 'no photosynthesis', k: 0 },
];
const DAYS = [5, 10, 15, 20, 25, 30];

// Three cards of tomorrow's worlds, then the bet and the locked answer below.
const CARDS = [
  { x: 20, y: 160, w: 205, h: 160 },
  { x: 235, y: 160, w: 205, h: 160 },
  { x: 450, y: 160, w: 205, h: 160 },
];
const ROW_Y = { snail: 394, plant: 434 };
const ROW_X = 108;
const BET = { x: 20, y: 344, w: 384, h: 138 };
const HELD = { x: 420, y: 344, w: 240, h: 138 };
const TABLE_Y = 486;
const PICK_S = 0.5;          // the dial's lift, in seconds

export class SealedJarScenePreviewDark extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives this preset no Lens card
  static DRAGGABLE = true;      // the bet is made with a finger
  static ARIA_LABEL =
    'A board of three worlds to come. Kabir wants the dark jar run to the end, but the answer is being kept for ' +
    'tomorrow, so the first thing to do is say how long the snail would last and how long the plant would last, ' +
    'by tapping a number of days for each. Then a dial of three buttons previews which world is queued: the dark ' +
    'jar, a jar with no carbon dioxide, or a planet with no photosynthesis. Every result on the board is padlocked, ' +
    'because the slide holds the answers for tomorrow.';

  static CONTROLS = WORLDS.map((w) => ({
    type: 'button', id: w.id, label: w.title[0].toUpperCase() + w.title.slice(1),
    inactiveBg: 'var(--bg-surface)',
  }));

  constructor(container, config) {
    super(container, config);
    this.mode = 'dark';           // the host highlights the button whose id this is
    this._dialled = false;
    this._pickK = 1;
    this._guess = { snail: null, plant: null };
    this._foundAge = -1;
    this._hit = [];                // tap targets, measured as the chips are drawn
  }

  enter(stage) {
    if (stage === S_SETUP) {
      this._guess = { snail: null, plant: null };
      this._foundAge = -1;
      this._dialled = false;
      this.mode = 'dark';
    }
    this._pickK = 1;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._pickK < 1; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (WORLDS.some((w) => w.id === id)) {
      this.mode = id;
      this._dialled = true;
      this._pickK = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- the frame ---------------------------------------------------------------------

  update(d) {
    if (this._pickK < 1) {
      this._pickK = Math.min(1, this._pickK + d / PICK_S);
      if (this._pickK >= 1) this.requestUiUpdate?.();
    }
    if (this._foundAge >= 0) this._foundAge += d;
  }

  busy() { return this._pickK < 1 || this._foundAge >= 0 && this._foundAge < 1.6; }

  // -- the bet ------------------------------------------------------------------------

  _setGuess(who, v) {
    if (this.stage !== S_SETUP || this._guess[who] === v) return;
    this._guess[who] = v;
    if (this._guess.snail != null && this._guess.plant != null && this._foundAge < 0) {
      this._foundAge = 0;                          // committing is the find, not a button press
      this.celebrate(210, 480, 24);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    for (const h of this._hit) {
      if (p.x < h.x0 || p.x > h.x0 + h.w || p.y < h.y0 || p.y > h.y0 + h.h) continue;
      if (h.who) this._setGuess(h.who, h.v);
      else if (h.world) {
        if (this.isControlHidden()) continue;
        this.mode = h.world;
        this._dialled = true;
        this._pickK = 0;
        this.requestUiUpdate?.();
      }
      return;
    }
  }

  // -- drawing -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    // The bench the board is propped on.
    ctx.fillStyle = darken(c.bgDeep, 0.2);
    ctx.fillRect(0, TABLE_Y, 680, 520 - TABLE_Y);
    rr(ctx, 0, TABLE_Y, 680, 7, 3.5);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.3);
    ctx.fill();
    ctx.beginPath();
    for (const sx2 of [150, 380, 560]) { ctx.moveTo(sx2, TABLE_Y + 12); ctx.lineTo(sx2, 520); }
    ctx.strokeStyle = alpha(c.stroke, 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();
    this._hit = [];
    pill(ctx, c, "tomorrow's three", 20, 34, { bg: c.labelMuted, size: 14, align: 'left' });
    drawKabir(ctx, c, 596, 152, 0.52, this.stage === S_SETUP ? 'think' : 'proud', t);

    for (let i = 0; i < CARDS.length; i++) this._world(ctx, c, t, WORLDS[i], CARDS[i]);
    this._bet(ctx, c);
    this._held(ctx, c, t);
    this._chips(ctx, c, t);
  }

  /** One of tomorrow's worlds, as a card: the jar icon, or the globe. */
  _world(ctx, c, t, w, card) {
    const on = this.mode === w.id;
    const locked = !this._dialled && w.id !== 'dark';
    const lift = on ? 10 * this._pickK : 0;
    const a = locked ? 0.55 : 1;
    ctx.save();
    ctx.globalAlpha *= a;
    drawCard(ctx, c, card.x, card.y - lift, card.w, card.h);
    if (on) {
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      rr(ctx, card.x, card.y - lift, card.w, card.h, 11);
      ctx.stroke();
    }
    const cx = card.x + card.w / 2, cy = card.y - lift + 72;
    if (w.id === 'nophoto') {
      drawGlobe(ctx, c, cx, cy, 34, t, { living: on ? 0 : 0.15 });
      if (locked) drawLock(ctx, c, card.x + card.w - 26, card.y - lift + 26, 0.8);
    } else {
      this._miniJar(ctx, c, t, cx, cy, w.id === 'dark' ? 0 : 1);
      if (locked) drawLock(ctx, c, card.x + card.w - 26, card.y - lift + 26, 0.8);
    }
    pill(ctx, c, w.title, cx, card.y - lift + card.h - 20, { bg: on ? c.accent : c.labelMuted, size: 14 });
    ctx.restore();
    if (!this.isControlHidden()) this._hit.push({ world: w.id, x0: card.x, y0: card.y - lift, w: card.w, h: card.h });
  }

  /** A little bell jar: soil, plant, snail, a lamp, and the gases as dots. */
  _miniJar(ctx, c, t, cx, cy, dead) {
    const w = 96, h = 84, y1 = cy + 40, y0 = y1 - h, r = w / 2;
    // the lamp
    ctx.beginPath();
    ctx.moveTo(cx, y0 - 26);
    ctx.lineTo(cx, y0 - 16);
    ctx.strokeStyle = darken(c.stroke, 0.2);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 15, y0 - 10);
    ctx.lineTo(cx + 15, y0 - 10);
    ctx.lineTo(cx + 7, y0 - 20);
    ctx.lineTo(cx - 7, y0 - 20);
    ctx.closePath();
    ctx.fillStyle = mix(c.stroke, c.bgSurface, 0.5);
    ctx.fill();
    // the glass
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, y1);
    ctx.lineTo(cx - w / 2, y0 + r * 0.7);
    ctx.quadraticCurveTo(cx, y0 - 12, cx + w / 2, y0 + r * 0.7);
    ctx.lineTo(cx + w / 2, y1);
    ctx.closePath();
    ctx.fillStyle = alpha(c.glass, 0.1);
    ctx.fill();
    // the soil and what is in it
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, y1);
    ctx.lineTo(cx - w / 2, y0 + r * 0.7);
    ctx.quadraticCurveTo(cx, y0 - 12, cx + w / 2, y0 + r * 0.7);
    ctx.lineTo(cx + w / 2, y1);
    ctx.closePath();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(cx - 6, y1);
    ctx.lineTo(cx - 6, y1 - 15);
    ctx.quadraticCurveTo(cx + 26, y1 - 12, cx + w / 2, y1 - 17);
    ctx.lineTo(cx + w / 2, y1);
    ctx.closePath();
    ctx.fillStyle = mix(c.waste, c.bgDeep, 0.5);
    ctx.fill();
    drawPlant(ctx, c, { leaf: c.mold, soil: mix(c.waste, c.bgDeep, 0.5) },
      cx + 16, y1 - 16, true, dead ? 0.8 : 0.05, t, { s: 0.42 });
    drawSnail(ctx, c, { shell: c.s8, foot: mix(c.wood, c.labelMuted, 0.45) },
      cx - 22, y1 - 12, true, 0, t, { s: 0.38 });
    // the gases as dots, and a cross over them when there are none to come
    for (let i = 0; i < 7; i++) {
      const a2 = (i / 7) * Math.PI * 2 + t * 0.5;
      const dx = cx + Math.cos(a2) * 22, dy = cy - 4 + Math.sin(a2) * 16;
      const gone = dead === 1;
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fillStyle = gone ? mix(c.bgSurface, c.stroke, 0.5) : c.s6;
      ctx.fill();
    }
    if (dead === 1) {
      ctx.beginPath();
      ctx.moveTo(cx - 30, cy - 22);
      ctx.lineTo(cx + 30, cy + 14);
      ctx.moveTo(cx + 30, cy - 22);
      ctx.lineTo(cx - 30, cy + 14);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
    // the rim
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, y1);
    ctx.lineTo(cx - w / 2, y0 + r * 0.7);
    ctx.quadraticCurveTo(cx, y0 - 12, cx + w / 2, y0 + r * 0.7);
    ctx.lineTo(cx + w / 2, y1);
    ctx.closePath();
    ctx.strokeStyle = alpha(c.glass, 0.85);
    ctx.lineWidth = 3;
    ctx.stroke();
    rr(ctx, cx - w / 2 - 4, y1 - 4, w + 8, 8, 4);
    ctx.fillStyle = alpha(c.glass, 0.9);
    ctx.fill();
  }

  /** Two rows of day numbers: the learner's call, on how long each lasts. */
  _bet(ctx, c) {
    drawCard(ctx, c, BET.x, BET.y, BET.w, BET.h);
    pill(ctx, c, 'predict first', BET.x + 10, BET.y + 17, { bg: c.warning, size: 14, align: 'left' });
    pill(ctx, c, 'days', BET.x + BET.w - 12, BET.y + 17, { bg: c.bgSurface, size: 14, align: 'right', ink: c.labelMuted });
    for (const who of ['snail', 'plant']) {
      const y = ROW_Y[who];
      pill(ctx, c, who, BET.x + 12, y, { bg: who === 'snail' ? c.s8 : c.mold, size: 14, align: 'left' });
      let px = ROW_X;
      for (const v of DAYS) {
        const on = this._guess[who] === v;
        const r = pill(ctx, c, String(v), px, y, {
          bg: on ? c.accent : mix(c.bgSurface, c.stroke, 0.5), size: 14, align: 'left', ink: on ? undefined : c.labelMuted,
        });
        if (this.stage === S_SETUP) this._hit.push({ who, v, x0: r.x0, y0: r.y0, w: r.w, h: r.h });
        px += r.w + 8;
      }
    }
  }

  /** The answer Ajji has, which stays shut. */
  _held(ctx, c, t) {
    drawCard(ctx, c, HELD.x, HELD.y, HELD.w, HELD.h);
    pill(ctx, c, 'the result', HELD.x + 10, HELD.y + 17, { bg: c.accent, size: 14, align: 'left' });
    drawLock(ctx, c, HELD.x + HELD.w / 2, HELD.y + 60, 1.5);
    pill(ctx, c, 'held for tomorrow', HELD.x + HELD.w / 2, HELD.y + 100, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, '?', HELD.x + HELD.w / 2, HELD.y + 126, { bg: mix(c.bgSurface, c.stroke, 0.5), size: 20, ink: c.labelMuted });
  }

  _chips(ctx, c, t) {
    if (this.stage === S_SETUP) {
      const done = this._guess.snail != null && this._guess.plant != null;
      if (!done) {
        pill(ctx, c, 'how long does each last?', 340, 502, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else {
        const q = popAt(this._foundAge, 0);
        if (q) pill(ctx, c, 'your call is in', 340, 502, { bg: c.good, size: 15, ...q });
      }
      return;
    }
    const q = popAt(this.age, 0.3);
    if (this.stage === S_NAILS) {
      drawGlobe(ctx, c, 638, 500, 13, t, { living: 1 });
      if (q) {
        chipRow(ctx, c, [
          { text: 'tomorrow: three ways', bg: c.warning },
          { text: 'the jar scales to the planet', bg: c.accent },
        ], 20, 502, { ...q, gap: 8 });
      }
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 502, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
