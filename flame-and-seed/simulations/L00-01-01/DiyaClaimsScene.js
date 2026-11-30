/**
 * DiyaClaimsScene - blk-l00-01-01-s01 (story). The verandah in the power cut:
 * the brass diya on the shelf, rain in the doorway, Kabir beside the shelf.
 * The learner makes each of Kabir's four claims come true, one after another:
 *   glass over it  -> it dies          ("it breathes")
 *   add oil        -> it grows
 *   open the door  -> it leans, then stands up again ("it moves")
 *   a matchstick   -> the match catches ("it made a baby")
 * A chip tallies "Kabir's claims: N of 4". Each one is real; none of them
 * makes the flame alive, which is the slide's open question.
 *
 * The block shows its still image for beats 0-4 (mediaStep 0, simulationStep 5);
 * this scene takes over on beat 5, where Kabir lists his claims.
 * Beats (the slide's nine paragraphs, splitSteps() counts 9):
 *   0-4 rest       - the room at rest (behind the image).
 *   5   claims     - glass, oil and door are live.
 *   6   the match  - the matchstick is live too.
 *   7   a baby     - if the learner has not lit the match yet, Kabir does it.
 *   8   no answer  - free play; the tally stays.
 *
 * Canvas: a flickering flame, rain and drawn motion. Comes to rest (keepAwake)
 * between actions; the flicker and the rain are idle decoration and may freeze.
 */
import { CanvasSimulation } from 'simulations/base/CanvasSimulation.js';
import { clamp01, smooth } from 'simulations/base/SimMotion.js';
import {
  W, H, loadColors, alpha, mix, lighten, darken, rr, ellipse, pill, pillMark, popAt,
  drawWall, drawShelf, drawFlame, Burst, keepAwake, mulberry32,
} from '../shared/StoryKit.js';
import { drawKabir, repaintWhenCastLoads } from '../shared/CastKit.js';

const BEAT_STEP_MAP = [0, 0, 0, 0, 0, 1, 2, 3, 4].map((idx) => [{ idx, dwellMs: null }]);
const ST_REST = 0, ST_CLAIMS = 1, ST_MATCH = 2, ST_BABY = 3, ST_END = 4;

const SHELF_Y = 330;
const K = 1.4;                // shelf things drawn 1.4x: the diya is the hero
const DIYA = { x: 500, y: SHELF_Y };
const WICK = { x: 500, y: SHELF_Y - 22 * K };
const GLASS_HOME = { x: 336, y: SHELF_Y };
const BOTTLE_HOME = { x: 626, y: SHELF_Y };
const BOX = { x: 412, y: SHELF_Y };
const DOOR = { x0: 30, x1: 188, y0: 54, y1: 430 };
const KABIR_AT = { x: 236, y: 520, s: 1.25 };

// Action lengths (s). The claims run one at a time.
const DUR = { glass: 5.4, oil: 4.2, door: 3.4, match: 7 };
const CLAIMS = [
  { id: 'glass', chip: 'covered: it dies' },
  { id: 'oil', chip: 'oil: it grows' },
  { id: 'door', chip: 'wind: it moves' },
  { id: 'match', chip: 'match: a baby' },
];

export class DiyaClaimsScene extends CanvasSimulation {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;  // comes to rest between actions: see keepAwake in _tick
  static ARIA_LABEL =
    'Ajji\'s verandah in a power cut: a brass diya burning on the shelf, rain in the doorway, Kabir beside ' +
    'the shelf. You can make each of Kabir\'s claims come true: put a glass over the diya and the flame dies; ' +
    'add oil and it grows; open the door and the wind makes it lean, then it stands up again; touch a ' +
    'matchstick to it and the match catches, a second flame. A counter shows how many of his four claims you have seen.';

  static CONTROLS = [
    { type: 'button', id: 'glass', label: 'Put a glass over it' },
    { type: 'button', id: 'oil', label: 'Add oil' },
    { type: 'button', id: 'door', label: 'Open the door' },
    { type: 'button', id: 'match', label: 'Touch a match to it' },
  ];

  constructor(container, config) {
    super(container, config);
    this.allowResume = true;
    this.colors = null;
    this._stage = -1;
    this._age = 0;
    this._fade = 1;
    this._clock = 0;
    this._act = null;              // { id, age } while a claim plays
    this._done = new Set();
    this._lastDone = null;         // { id, age } for the chip pop and Kabir's grin
    this._oil = 0.55;              // oil level in the diya, 0..1
    this._burst = new Burst();
    this._rain = [];
    const rnd = mulberry32(17);
    for (let i = 0; i < 26; i++) this._rain.push({ x: rnd(), y: rnd(), v: 0.8 + rnd() * 0.5 });
    this._onPointerUp = this._handlePointerUp.bind(this);
  }

  async setup() {
    await super.setup();
    this.colors = loadColors(this.container);
    this._canvas.addEventListener('pointerup', this._onPointerUp);
    repaintWhenCastLoads(this);
    this._enterStage(ST_REST);
    this._drawInitialFrame(this._ctx);
  }

  destroy() {
    if (this._canvas) this._canvas.removeEventListener('pointerup', this._onPointerUp);
    super.destroy();
  }

  // -- Beats and controls ---------------------------------------------------

  onBeatChange(beatIndex) {
    const b = Math.max(0, Math.min(BEAT_STEP_MAP.length - 1, beatIndex | 0));
    const stage = BEAT_STEP_MAP[b][0].idx;
    if (stage !== this._stage) this._enterStage(stage);
    this.requestUiUpdate?.();
  }

  _enterStage(stage) {
    this._stage = stage;
    this._age = 0;
    this._fade = stage === ST_REST ? 1 : Math.min(this._fade, 1);
    if (stage === ST_BABY && !this._done.has('match') && !this._act) this._start('match');
    if (stage === ST_END && !this._done.has('match') && !this._act) this._done.add('match');   // Kabir lit it on beat 7
    this.animateFor();
    this.requestUiUpdate?.();
  }

  _open(id) {
    if (this._stage < ST_CLAIMS) return false;
    if (id === 'match') return this._stage >= ST_MATCH;
    return true;
  }

  isControlHidden(id) {
    return !this._open(id);
  }

  isControlDisabled() {
    return !!this._act;
  }

  onControlChange(id) {
    if (this.isControlHidden(id) || this.isControlDisabled(id)) return;
    this._start(id);
    this.requestUiUpdate?.();
  }

  _handlePointerUp(e) {
    this.animateFor();
    if (this._act) return;
    const r = this._canvas.getBoundingClientRect();
    if (!r.width) return;
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    const near = (p, rx, ry) => Math.abs(x - p.x) < rx && y > p.y - ry && y < p.y + 16;
    let id = null;
    if (near(GLASS_HOME, 56, 140)) id = 'glass';
    else if (near(BOTTLE_HOME, 34, 130)) id = 'oil';
    else if (near(BOX, 32, 44)) id = 'match';
    else if (x > DOOR.x0 && x < DOOR.x1 && y > DOOR.y0 && y < DOOR.y1) id = 'door';
    if (id && this._open(id)) {
      this._start(id);
      this.requestUiUpdate?.();
    }
  }

  _start(id) {
    this._act = { id, age: 0 };
    this.animateFor();
  }

  _finish(id) {
    const first = !this._done.has(id);
    this._done.add(id);
    this._lastDone = { id, age: 0 };
    this._act = null;
    if (first && this._done.size === CLAIMS.length) {
      const c = this.colors;
      this._burst.fire(560, 70, [c.s1, c.s2, c.s3, c.s4, c.s5], 30);
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------

  _tick(ctx, dt) {
    if (!this.colors) return;
    const d = Math.max(0, Math.min(dt, 0.05));   // the first frame can report a negative dt
    this._clock += d;
    this._age += d;
    this._fade = Math.min(1, this._fade + d / 0.35);
    if (this._act) {
      this._act.age += d;
      if (this._act.id === 'oil') this._oil = Math.min(0.92, this._oil + d * smooth(0.6, 0.7, this._act.age) * (1 - smooth(1.6, 1.7, this._act.age)) * 0.36);
      if (this._act.age >= DUR[this._act.id]) this._finish(this._act.id);
    }
    if (this._lastDone) this._lastDone.age += d;
    if (this._act) this._oil = Math.max(0.3, this._oil - d * 0.004);   // it eats the oil
    this._burst.update(d);
    const grin = this._lastDone && this._lastDone.age < 2.2;
    keepAwake(this, !!this._act || grin);
    this._draw(ctx);
  }

  _drawInitialFrame(ctx) {
    if (this.colors) this._draw(ctx);
  }

  /** The flame's state for this frame: { s: size, lean: radians, on: 0..1 }. */
  _flame() {
    const a = this._act ? this._act.age : 0;
    const id = this._act?.id;
    let s = 1, lean = 0, on = 1;
    if (id === 'glass') {
      on = 1 - smooth(0.8, 2.6, a) + smooth(4.5, 5.0, a);
      s = 0.4 + 0.6 * on;
    } else if (id === 'oil') {
      s = 1 + 0.55 * (smooth(0.8, 1.8, a) - smooth(2.8, 4.0, a));
    } else if (id === 'door') {
      lean = -0.75 * (smooth(0.55, 0.95, a) - smooth(1.4, 2.4, a)) + 0.08 * Math.sin(a * 14) * (smooth(0.5, 0.8, a) - smooth(1.8, 2.4, a));
    }
    return { s, lean, on };
  }

  // -- Drawing --------------------------------------------------------------

  _draw(ctx) {
    const c = this.colors;
    const t = this._clock;
    ctx.clearRect(0, 0, W, H);
    drawWall(ctx, c);
    const fl = this._flame();

    // The flame's light on the wall: literal light, so a soft gradient.
    const glowR = 230 * (0.6 + 0.4 * fl.s) * (0.25 + 0.75 * fl.on);
    const g = ctx.createRadialGradient(WICK.x, WICK.y - 20, 8, WICK.x, WICK.y - 20, glowR);
    g.addColorStop(0, alpha(c.flame, 0.34 * fl.on));
    g.addColorStop(1, alpha(c.flame, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    this._drawDoor(ctx);
    drawShelf(ctx, c, 272, 664, SHELF_Y);
    this._drawDiya(ctx, fl);
    this._drawGlass(ctx);
    this._drawBottle(ctx);
    this._drawMatch(ctx, fl);
    this._drawKabirHead(ctx);
    this._drawTally(ctx);
    this._burst.draw(ctx);

    if (this._fade < 1) {
      ctx.fillStyle = alpha(c.bgDeep, 1 - this._fade);
      ctx.fillRect(0, 0, W, H);
    }
  }

  _drawDoor(ctx) {
    const c = this.colors;
    const { x0, x1, y0, y1 } = DOOR;
    const a = this._act?.id === 'door' ? this._act.age : 0;
    const open = this._act?.id === 'door' ? smooth(0, 0.5, a) - smooth(2.6, 3.1, a) : 0;
    // Frame and the night outside.
    rr(ctx, x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 10, 8);
    ctx.fillStyle = darken(c.wood, 0.45);
    ctx.fill();
    ctx.fillStyle = mix(c.s5, c.bgDeep, 0.72);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();
    ctx.strokeStyle = alpha(lighten(c.glass, 0.4), 0.55);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const p of this._rain) {
      const py = (p.y + this._clock * p.v * 1.6) % 1;   // drawn from the clock: no state to freeze
      const rx = x0 + p.x * (x1 - x0 + 40) - 20, ry = y0 + py * (y1 - y0 + 40) - 20;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 22);
    }
    ctx.stroke();
    ctx.restore();
    // The door leaf, hinged on the left; open narrows it towards the hinge.
    const w = (x1 - x0) * (1 - 0.78 * open);
    rr(ctx, x0, y0, w, y1 - y0, 4);
    ctx.fillStyle = darken(c.wood, 0.2);
    ctx.fill();
    ctx.strokeStyle = darken(c.wood, 0.45);
    ctx.lineWidth = 3;
    rr(ctx, x0 + w * 0.14, y0 + 22, w * 0.72, (y1 - y0) * 0.38, 4);
    ctx.stroke();
    rr(ctx, x0 + w * 0.14, y0 + 40 + (y1 - y0) * 0.4, w * 0.72, (y1 - y0) * 0.4, 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0 + w * 0.86, (y0 + y1) / 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
    // Wind: gust lines from the doorway to the flame.
    if (open > 0.2) {
      const k = smooth(0.4, 0.7, a) * (1 - smooth(1.6, 2.2, a));
      ctx.save();
      ctx.globalAlpha = k;
      ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.8);
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const u = ((a * 0.9 + i * 0.33) % 1);
        const sx = x1 + 10 + u * 230, sy = 150 + i * 44 + Math.sin(u * 6 + i) * 8;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + 30, sy - 10, sx + 60, sy);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawDiya(ctx, fl) {
    const c = this.colors;
    const t = this._clock;
    const brass = mix(c.s2, c.wood, 0.35);
    const { x, y } = DIYA;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(K, K);
    ctx.translate(-x, -y);
    const wick = { x, y: y - 22 };
    // Foot, then the bowl with its spout, then the oil.
    rr(ctx, x - 18, y - 10, 36, 10, 4);
    ctx.fillStyle = darken(brass, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 46, y - 30);
    ctx.quadraticCurveTo(x - 40, y - 6, x, y - 8);
    ctx.quadraticCurveTo(x + 40, y - 6, x + 46, y - 30);
    ctx.closePath();
    ctx.fillStyle = brass;
    ctx.fill();
    ellipse(ctx, x, y - 30, 46, 9);
    ctx.fillStyle = darken(brass, 0.35);
    ctx.fill();
    const lvl = 7 * this._oil;
    ellipse(ctx, x, y - 30, 40 * (0.6 + 0.4 * this._oil), lvl);
    ctx.fillStyle = mix(c.s2, c.broth, 0.5);
    ctx.fill();
    ctx.fillStyle = lighten(brass, 0.4);
    ctx.fillRect(x - 32, y - 24, 16, 3);
    // Wick.
    ctx.strokeStyle = darken(c.wood, 0.5);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wick.x, wick.y - 2);
    ctx.lineTo(wick.x - 1, wick.y + 8);
    ctx.stroke();
    if (fl.on > 0.02) {
      ctx.save();
      ctx.translate(wick.x, wick.y);
      ctx.rotate(fl.lean);
      ctx.globalAlpha *= Math.min(1, fl.on * 1.4);
      drawFlame(ctx, c, 0, 0, 1.25 * fl.s * (0.5 + 0.5 * fl.on), t);
      ctx.restore();
    } else if (this._act?.id === 'glass') {
      // Smoke curl inside the glass.
      const a = this._act.age;
      const k = smooth(2.5, 2.8, a) * (1 - smooth(3.6, 4.2, a));
      ctx.strokeStyle = alpha(c.labelMuted, 0.7 * k);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wick.x, wick.y);
      for (let i = 1; i <= 8; i++) ctx.lineTo(wick.x + Math.sin(i * 0.9 + t * 3) * 6, wick.y - i * 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawGlass(ctx) {
    const c = this.colors;
    const a = this._act?.id === 'glass' ? this._act.age : -1;
    const over = a < 0 ? 0 : smooth(0, 0.7, a) * (1 - smooth(3.6, 4.2, a));
    const lift = a < 0 ? 0 : Math.sin(Math.PI * clamp01(a / 0.7)) * 40 + Math.sin(Math.PI * clamp01((a - 3.6) / 0.6)) * 40;
    const x = GLASS_HOME.x + (DIYA.x - GLASS_HOME.x) * over;
    const yb = GLASS_HOME.y - lift - 4 * over;      // rim rests on the diya's lip
    const w = 76 * K, h = 98 * K;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yb);
    ctx.lineTo(x - w / 2 + 6, yb - h);
    ctx.lineTo(x + w / 2 - 6, yb - h);
    ctx.lineTo(x + w / 2, yb);
    ctx.closePath();
    ctx.fillStyle = alpha(lighten(c.glass, 0.3), 0.22);
    ctx.fill();
    ctx.strokeStyle = alpha(lighten(c.glass, 0.3), 0.85);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = alpha(lighten(c.glass, 0.7), 0.6);
    ctx.fillRect(x - w / 2 + 12, yb - h + 10, 5, h * 0.6);
    ctx.restore();
    // Ajji relights it.
    if (a > 4.2 && a < 5.2) {
      const k = 1 - Math.abs(a - 4.7) / 0.5;
      pill(ctx, c, 'Ajji lights it again', DIYA.x, SHELF_Y - 150, { bg: c.labelMuted, size: 14, alpha: Math.min(1, k * 2) });
    }
  }

  _drawBottle(ctx) {
    const c = this.colors;
    const a = this._act?.id === 'oil' ? this._act.age : -1;
    const go = a < 0 ? 0 : smooth(0, 0.5, a) * (1 - smooth(2.0, 2.6, a));
    const tip = a < 0 ? 0 : smooth(0.3, 0.6, a) * (1 - smooth(1.7, 2.1, a));
    const x = BOTTLE_HOME.x + (DIYA.x + 64 - BOTTLE_HOME.x) * go;
    const y = BOTTLE_HOME.y - 120 * go;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(K, K);
    ctx.rotate(-1.9 * tip);
    rr(ctx, -15, -64, 30, 64, 8);
    ctx.fillStyle = alpha(lighten(c.glass, 0.3), 0.5);
    ctx.fill();
    rr(ctx, -12, -40, 24, 37, 6);
    ctx.fillStyle = mix(c.s2, c.broth, 0.5);
    ctx.fill();
    rr(ctx, -6, -80, 12, 18, 4);
    ctx.fillStyle = alpha(lighten(c.glass, 0.3), 0.7);
    ctx.fill();
    rr(ctx, -7, -86, 14, 7, 3);
    ctx.fillStyle = c.s6;
    ctx.fill();
    ctx.restore();
    if (tip > 0.8) {
      ctx.strokeStyle = mix(c.s2, c.broth, 0.5);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(DIYA.x + 6, SHELF_Y - 150);
      ctx.quadraticCurveTo(DIYA.x - 2, SHELF_Y - 100, DIYA.x + 8, SHELF_Y - 44);
      ctx.stroke();
    }
  }

  _drawMatch(ctx, fl) {
    const c = this.colors;
    const t = this._clock;
    // The matchbox.
    rr(ctx, BOX.x - 28, BOX.y - 20, 56, 20, 4);
    ctx.fillStyle = c.s4;
    ctx.fill();
    ctx.fillStyle = darken(c.s4, 0.35);
    ctx.fillRect(BOX.x - 28, BOX.y - 8, 56, 4);
    const a = this._act?.id === 'match' ? this._act.age : -1;
    if (a < 0) return;
    // The stick travels to the flame, catches, then is held up beside it: the "baby".
    const reach = smooth(0, 0.8, a) * (1 - smooth(1.4, 2.0, a));
    const away = smooth(1.4, 2.0, a);
    const hx = BOX.x + (WICK.x - 14 - BOX.x) * reach + (590 - BOX.x) * away * (1 - reach);
    const hy = BOX.y - 16 + (WICK.y - 10 - (BOX.y - 16)) * reach + (SHELF_Y - 170 - (BOX.y - 16)) * away * (1 - reach);
    const fade = 1 - smooth(6.2, 7, a);
    ctx.save();
    ctx.globalAlpha *= fade;
    ctx.translate(hx, hy);
    ctx.rotate(-0.5 + 0.5 * away);
    ctx.scale(K, K);
    ctx.fillStyle = mix(c.wood, c.waste, 0.3);
    ctx.fillRect(-3, 0, 6, 70);
    ellipse(ctx, 0, -2, 5, 7);
    ctx.fillStyle = a > 1.0 ? darken(c.s6, 0.5) : c.s6;
    ctx.fill();
    const lit = smooth(0.9, 1.3, a);
    if (lit > 0) drawFlame(ctx, c, 0, -2, 0.85 * lit, t + 1.7);
    ctx.restore();
    const p = popAt(a, 2.1);
    if (p && a < 6.4) pill(ctx, c, 'a second flame', 486, SHELF_Y - 172, { bg: c.warning, size: 15, ...p });
  }

  _drawKabirHead(ctx) {
    const c = this.colors;
    const grin = this._lastDone && this._lastDone.age < 2.2;
    let mood = null;
    if (this._act) mood = 'think';
    else if (grin || this._stage >= ST_BABY) mood = 'proud';
    else if (this._stage === ST_MATCH) mood = 'think';
    drawKabir(ctx, c, KABIR_AT.x, KABIR_AT.y, KABIR_AT.s, mood, this._clock);
  }

  _drawTally(ctx) {
    const c = this.colors;
    if (this._stage < ST_CLAIMS) return;
    const n = this._done.size;
    pill(ctx, c, `Kabir's claims: ${n} of 4`, 664, 30, { bg: n === 4 ? c.good : c.s1, size: 17, align: 'right' });
    CLAIMS.forEach((cl, i) => {
      const x = 664 - (i % 2 === 0 ? 166 : 0);
      const y = 72 + Math.floor(i / 2) * 36;
      const done = this._done.has(cl.id);
      const fresh = this._lastDone && this._lastDone.id === cl.id ? popAt(this._lastDone.age, 0) : null;
      if (done) pillMark(ctx, c, cl.chip, x, y, { ok: true, bg: c.good, size: 13, align: 'right', ...(fresh || {}) });
      else pill(ctx, c, cl.chip, x, y, { bg: alpha(c.labelMuted, 0.5), size: 13, align: 'right' });
    });
    if (!this._act && n < 4) {
      const pulse = 1 + 0.05 * Math.sin(this._clock * 5);
      const left = CLAIMS.filter((cl) => !this._done.has(cl.id) && this._open(cl.id));
      const text = left.length
        ? (left[0].id === 'match' ? 'tap the matchbox' : 'tap the glass, the oil or the door')
        : 'the match comes next';
      pill(ctx, c, text, 482, 476, { bg: c.accent, size: 16, scale: pulse });
    }
  }
}
