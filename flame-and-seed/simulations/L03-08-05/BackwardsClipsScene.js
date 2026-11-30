/**
 * BackwardsClipsScene - blk-l03-08-05-s02 (observe). Ajji's twelve short clips.
 * Play each one and mark it forwards or reversed; find the two you cannot tell;
 * then open the Hill panel and put the flame, the live seed and the boiled seed
 * where each one sits.
 *
 * Beats (four paragraphs, splitSteps() counts 4):
 *   0 Lens  - the clips are drawn, not filmed; some are played in reverse; the
 *             Hill at the end is the free-energy Hill from this module.
 *   1 Clips - play all twelve and mark each one; the give-away chip names the
 *             evidence for whatever you marked.
 *   2 Find  - two of them cannot be told. Find them, and say why.
 *   3 Hill   - the Hill panel opens: place the flame, the live seed and the
 *             boiled seed where each sits.
 *
 * Canvas: the clips are short films that play, and the Hill is a drawn landscape
 * with things sliding down it; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, alpha, mix, darken, rr, ellipse, pill, popAt, drawCard, drawWall,
} from '../shared/StoryKit.js';
import {
  CLIPS, clipP, drawClip, drawTick, drawCross, HILL, hillX, hillY,
  drawHill, hillTag, drawPad, drawSeedOn, drawHillFlame, PADS,
} from './BackwardsClipsKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_CLIPS = 1, S_FIND = 2, S_HILL = 3;

const PLAY_S = 2.4;          // one short clip, start to end
const ADV_S = 0.75;          // the pause on a verdict before the next clip loads
const FLY_S = 0.55;          // a placed thing flying to its spot on the Hill

const PANEL = { x: 20, y: 44, w: 640, h: 278 };
const CELL = { x: 36, y: 80, w: 240, h: 222 };
const EVID = { x: 296, y: 80, w: 352, h: 222 };
const BAR_Y = 312;           // the clip's playhead, under the two halves
const ROW_Y = 344;           // verdict left, give-away right
const TILE = { w: 98, h: 58, gap: 10, x0: 21, y0: 364, dy: 66 };
const HINT_Y = 506;
const TRAY = { w: 180, h: 74, y: 428, xs: [20, 250, 480] };
const ANSWERS = { fwd: 'forwards', rev: 'reversed', both: 'both ways' };
// After a thing is placed on the Hill, the chip that names why it sits there.
const PLACED_NOTE = { live: 'held above the floor', flame: 'already sliding', boiled: 'level with the floor' };

const tileBox = (i) => ({
  x: TILE.x0 + (i % 6) * (TILE.w + TILE.gap),
  y: TILE.y0 + Math.floor(i / 6) * TILE.dy,
  w: TILE.w,
  h: TILE.h,
});

const rightAnswer = (clip) => (clip.both ? 'both' : clip.rev ? 'rev' : 'fwd');

export class BackwardsClipsScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Twelve short clips, each played once. Mark every clip forwards or reversed; the chip under the clip names the ' +
    'evidence. Ten of them give themselves away. Two cannot be told either way, because a ball rolling on a smooth ' +
    'floor and a pendulum spreading out almost nothing look the same played backwards. Then open the Hill panel: the ' +
    'flame sits on the slope already sliding, the boiled seed is on the valley floor, and the live seed is up on the ' +
    'shelf above the floor.';

  static CONTROLS = [
    { type: 'button', id: 'fwd', label: 'Forwards' },
    { type: 'button', id: 'rev', label: 'Reversed' },
    { type: 'button', id: 'both', label: 'Both ways' },
    { type: 'button', id: 'replay', label: 'Play again' },
    { type: 'button', id: 'again', label: 'Clear the Hill' },
  ];

  constructor(container, config) {
    super(container, config);
    this._marks = new Array(CLIPS.length).fill(null);
    this._found = [];
    this._sel = 0;
    this._u = 1;
    this._playing = false;
    this._adv = 0;
    this._verdict = null;
    this._verdictAge = -1;
    this._token = null;
    this._placed = { live: null, flame: null, boiled: null };
    this._fly = { live: 1, flame: 1, boiled: 1 };
    this._wrongPad = null;
    this._wrongAge = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          rr(g, x - 19, y - 13, 38, 26, 5); g.fillStyle = c.bgSurface; g.fill();
          g.fillStyle = c.s2; g.fillRect(x - 19, y - 13, 38, 6);
          g.beginPath(); g.moveTo(x - 10, y - 3); g.lineTo(x - 2, y + 3); g.lineTo(x + 12, y - 6);
          g.strokeStyle = c.s1; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
        }, text: 'the clips are drawn, not filmed' },
      { icon: (g, x, y) => {
          g.beginPath(); g.moveTo(x - 13, y - 7); g.lineTo(x + 11, y - 7);
          g.moveTo(x + 11, y - 7); g.lineTo(x + 3, y - 13);
          g.moveTo(x + 11, y - 7); g.lineTo(x + 3, y - 1);
          g.moveTo(x - 13, y + 7); g.lineTo(x + 11, y + 7);
          g.moveTo(x + 11, y + 7); g.lineTo(x + 3, y + 1);
          g.moveTo(x + 11, y + 7); g.lineTo(x + 3, y + 13);
          g.strokeStyle = c.s6; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
        }, text: 'some are played in reverse' },
      { icon: (g, x, y) => {
          g.beginPath(); g.moveTo(x - 19, y + 6);
          g.quadraticCurveTo(x - 6, y - 16, x + 4, y + 4);
          g.quadraticCurveTo(x + 12, y + 15, x + 19, y - 2);
          g.strokeStyle = c.s3; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
        }, text: 'the Hill is the free-energy Hill', sub: 'the same Hill this module uses' },
    ];
  }

  // -- beats and model ------------------------------------------------------------------

  enter(stage) {
    if (stage === S_LENS) {
      this._marks = new Array(CLIPS.length).fill(null);
      this._found = [];
    }
    this._token = null;
    this._wrongPad = null;
    this._wrongAge = -1;
    if (stage === S_CLIPS || stage === S_FIND) this._load(0, true);
    if (stage === S_HILL) {
      // the clip transport belongs to the clip beats: leave it at rest, or a
      // fast walk arrives here mid-clip with _playing still true and _u part way
      this._sel = 0;
      this._u = 1;
      this._playing = false;
      this._adv = 0;
      this._verdict = null;
      this._verdictAge = -1;
      this._placed = { live: null, flame: null, boiled: null };
      this._fly = { live: 1, flame: 1, boiled: 1 };
    }
  }

  _load(i, play) {
    this._sel = i;
    this._u = play ? 0 : 1;
    this._playing = play;
    this._adv = 0;
    this._verdict = null;
    this._verdictAge = -1;
  }

  _nextUnmarked() {
    for (let i = 0; i < CLIPS.length; i++) if (this._marks[i] == null) return i;
    return -1;
  }

  _doneCount() { return this._marks.filter((m) => m != null).length; }

  // -- controls -------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_HILL) return id !== 'again';
    if (id === 'again') return true;
    if (id === 'replay') return false;
    return this.stage !== S_CLIPS;            // nothing to decide on the Find beat
  }

  isControlDisabled() {
    if (this.stage === S_HILL) return false;
    return this._playing;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      this._load(this._sel, true);
    } else if (this.stage === S_CLIPS && !this._playing) {
      this._mark(id);
    } else if (id === 'again' && this.stage === S_HILL) {
      this._placed = { live: null, flame: null, boiled: null };
      this._fly = { live: 1, flame: 1, boiled: 1 };
      this._token = null;
    }
    this.requestUiUpdate?.();
  }

  /** Record a decision on the clip on screen, and say what gave it away. */
  _mark(answer) {
    const i = this._sel;
    const clip = CLIPS[i];
    this._marks[i] = answer;
    this._playing = false;
    this._u = 1;
    const ok = answer === rightAnswer(clip);
    this._verdict = { ok, answer, right: rightAnswer(clip) };
    this._verdictAge = 0;
    this._adv = ADV_S;
    if (this._doneCount() === CLIPS.length) this.celebrate(W / 2, 150, 30);
  }

  // -- pointer --------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_HILL) { this._tapHill(p); return; }
    if (this.stage !== S_CLIPS && this.stage !== S_FIND) return;
    for (let i = 0; i < CLIPS.length; i++) {
      const b = tileBox(i);
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        this._tapTile(i);
        return;
      }
    }
  }

  _tapTile(i) {
    if (this.stage === S_CLIPS) { this._load(i, true); return; }
    if (this.stage !== S_FIND) return;
    this._load(i, true);
    if (CLIPS[i].both && !this._found.includes(i)) {
      this._found.push(i);
      this._verdict = { ok: true, both: true };
      this._verdictAge = 0;
      if (this._found.length === 2) this.celebrate(W / 2, 150, 30);
    } else if (!CLIPS[i].both) {
      this._verdict = { ok: false, plain: true };
      this._verdictAge = 0;
    }
  }

  _tapHill(p) {
    for (let i = 0; i < TRAY.xs.length; i++) {
      const b = { x: TRAY.xs[i], y: TRAY.y, w: TRAY.w, h: TRAY.h };
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        const k = PADS[i].key;
        if (this._placed[k] == null) { this._token = k; this._wrongPad = null; }
        return;
      }
    }
    if (!this._token) return;
    for (const pad of PADS) {
      const x = hillX(pad.u), y = hillY(pad.u);
      if (p.x >= x - 52 && p.x <= x + 52 && p.y >= y - 62 && p.y <= y + 26) {
        if (pad.key === this._token) {
          this._placed[pad.key] = pad.u;
          this._fly[pad.key] = 0;
          this._token = null;
          this._wrongPad = null;
          if (Object.values(this._placed).every((v) => v != null)) this.celebrate(W / 2, 150, 30);
        } else {
          this._wrongPad = pad.key;
          this._wrongAge = 0;
        }
        return;
      }
    }
  }

  // -- frame -----------------------------------------------------------------------------

  update(d) {
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._wrongAge >= 0) this._wrongAge += d;
    for (const k of ['live', 'flame', 'boiled']) {
      if (this._fly[k] < 1) {
        this._fly[k] += (1 - this._fly[k]) * Math.min(1, d * (1 / FLY_S) * 3.4);
        if (this._fly[k] > 0.995) this._fly[k] = 1;
      }
    }
    if (this.stage === S_HILL) return;
    if (this._playing) {
      this._u += d / PLAY_S;
      if (this._u >= 1) { this._u = 1; this._playing = false; }
    } else if (this._adv > 0) {
      this._adv -= d;
      if (this._adv <= 0) {
        this._adv = 0;
        const nx = this._nextUnmarked();
        if (nx >= 0) this._load(nx, true);
      }
    }
  }

  _moving() {
    if (['live', 'flame', 'boiled'].some((k) => this._fly[k] < 1)) return true;
    if (this.stage === S_HILL) return false;
    return this._playing || this._adv > 0;
  }

  busy() { return this._moving(); }

  // -- draw ------------------------------------------------------------------------------

  draw(ctx, c, t) {
    if (this.stage === S_HILL) { this._drawHill(ctx, c, t); return; }
    drawWall(ctx, c);
    const n = this._doneCount();
    pill(ctx, c, '12 clips', 20, 26, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `${n} / 12 marked`, 660, 26, { bg: n === 12 ? c.good : c.accent, size: 15, align: 'right' });

    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    const clip = CLIPS[this._sel];
    const p = clipP(clip, this._u);
    const floor = mix(c.bgSurface, c.s5, 0.13);
    rr(ctx, EVID.x, EVID.y, EVID.w, EVID.h, 11);
    ctx.fillStyle = floor;
    ctx.fill();
    // p, not this._u: a reversed clip is drawn from p = 1 back to p = 0, so the
    // shards leap back up rather than the glass falling. The bars below already
    // used p, and now the picture agrees with them.
    drawClip(ctx, c, clip.key, CELL, p, t, { floor });
    this._drawEvidence(ctx, c, clip, p);
    pill(ctx, c, clip.name, 50, 62, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, `${this._sel + 1} of 12`, 636, 62, { bg: c.s2, size: 14, align: 'right' });
    this._drawPlayBar(ctx, c);

    this._drawVerdict(ctx, c, clip, t);
    this._drawTiles(ctx, c, t);
    if (this.stage === S_CLIPS && n === 0) {
      pill(ctx, c, 'play a clip, then mark it', 340, HINT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this.stage === S_FIND && this._found.length < 2) {
      pill(ctx, c, 'play every clip', 300, HINT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      pill(ctx, c, `${this._found.length} / 2 found`, 660, HINT_Y, { bg: this._found.length === 2 ? c.good : c.accent, size: 14, align: 'right' });
    }
  }

  /**
   * The evidence, big: the clip's free energy falls and its ways spread as p
   * grows, so a reversed clip is the same two bars running the other way. For
   * the two clips you cannot tell, neither one moves at all - which is the tell.
   */
  _drawEvidence(ctx, c, clip, p) {
    const { x, y, w } = EVID;
    pill(ctx, c, 'free energy', x + 16, y + 24, { bg: c.s2, size: 14, align: 'left' });
    const bx = x + 18, bw = w - 36, by = y + 42, bh = 26;
    rr(ctx, bx, by, bw, bh, 9);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.32);
    ctx.fill();
    const f = clip.both ? 0.55 : 1 - p;
    rr(ctx, bx + 3, by + 3, Math.max(12, (bw - 6) * f), bh - 6, 7);
    ctx.fillStyle = c.s2;
    ctx.fill();
    pill(ctx, c, 'ways', x + 16, y + 96, { bg: c.s7, size: 14, align: 'left' });
    const cx = x + w / 2, cy = y + 154;
    const spread = clip.both ? 0.5 : 0.2 + 0.8 * p;
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 6; i++) {
        const dx = ((i + 0.5) / 6 - 0.5) * 286 * spread;
        ellipse(ctx, cx + dx, cy + (row ? 24 : -24), 9, 9);
        ctx.fillStyle = c.s7;
        ctx.fill();
      }
    }
  }

  /** The clip's own playhead, drawn as a stroke so it is not a moving panel. */
  _drawPlayBar(ctx, c) {
    const x0 = CELL.x, x1 = EVID.x + EVID.w, y = BAR_Y;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + (x1 - x0) * this._u, y);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  _drawVerdict(ctx, c, clip, t) {
    if (this.stage === S_FIND) {
      if (this._verdict?.both) {
        const q = popAt(this._verdictAge, 0);
        if (q) pill(ctx, c, 'both ways', 24, ROW_Y, { bg: c.warning, size: 15, align: 'left', ...q });
      } else if (this._verdict?.plain) {
        const q = popAt(this._verdictAge, 0);
        if (q) pill(ctx, c, 'this one tells you', 24, ROW_Y, { bg: c.labelMuted, size: 15, align: 'left', ...q });
      }
      const q2 = popAt(this._verdictAge, 0.2);
      if (q2 && (this._verdict?.both || this._verdict?.plain)) {
        pill(ctx, c, clip.why, 656, ROW_Y, { bg: c.s1, size: 15, align: 'right', ...q2 });
      }
      return;
    }
    if (!this._verdict) return;
    const q = popAt(this._verdictAge, 0);
    if (q) pill(ctx, c, this._verdict.ok ? 'right' : 'not that', 24, ROW_Y, { bg: this._verdict.ok ? c.good : c.bad, size: 15, align: 'left', ...q });
    const q2 = popAt(this._verdictAge, 0.2);
    if (q2) {
      const txt = this._verdict.ok ? clip.why : `${clip.why}  (${ANSWERS[this._verdict.right]})`;
      pill(ctx, c, txt, 656, ROW_Y, { bg: this._verdict.ok ? c.s1 : c.warning, size: 15, align: 'right', ...q2 });
    }
  }

  _drawTiles(ctx, c, t) {
    for (let i = 0; i < CLIPS.length; i++) {
      const b = tileBox(i);
      const clip = CLIPS[i];
      const on = this._sel === i;
      const mark = this._marks[i];
      const found = this._found.includes(i);
      let fill = on ? mix(c.bgSurface, c.accent, 0.3) : c.bgSurface;
      if (found) fill = mix(c.bgSurface, c.warning, 0.3);
      rr(ctx, b.x, b.y + 4, b.w, b.h, 10);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = on ? c.accent : alpha(c.stroke, 0.8);
      ctx.lineWidth = on ? 3 : 2;
      ctx.stroke();

      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      ctx.fillStyle = c.label;
      ctx.font = `800 26px ${c.fontDisplay}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), cx, cy - 8);
      if (mark && mark !== 'both') drawTick(ctx, cx, cy + 16, 8, mark === 'fwd' ? c.good : c.s6, 4);
      else if (mark === 'both') drawCross(ctx, cx, cy + 16, 7, c.warning, 4);
      if (found) {
        // a pulsing ring: a stroked circle, so it never pairs as a stale panel
        const s = 1 + 0.09 * Math.sin(t * 5);
        ctx.beginPath();
        ctx.arc(cx, cy, (b.w / 2 - 3) * s, 0, Math.PI * 2);
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }

  // -- the Hill panel ---------------------------------------------------------------------

  _drawHill(ctx, c, t) {
    drawHill(ctx, c, t);
    pill(ctx, c, 'the Hill', 20, 26, { bg: c.s5, size: 15, align: 'left' });
    const n = Object.values(this._placed).filter((v) => v != null).length;
    pill(ctx, c, `${n} / 3 placed`, 660, 26, { bg: n === 3 ? c.good : c.accent, size: 15, align: 'right' });
    hillTag(ctx, c, 'valley floor', HILL.uTag, -6, c.warning);

    for (const pad of PADS) {
      const x = hillX(pad.u), y = hillY(pad.u);
      const on = this._token === pad.key;
      const wrong = this._wrongPad === pad.key && this._wrongAge >= 0 && this._wrongAge < 0.8;
      drawPad(ctx, c, x, y, 104, 46, {
        tint: on ? c.accent : c.s5,
        line: on ? c.accent : wrong ? c.bad : alpha(c.labelMuted, 0.8),
      });
      if (on) {
        pill(ctx, c, 'put it here', x, y - 64, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      if (wrong) {
        ctx.save();
        ctx.globalAlpha = 1 - this._wrongAge / 0.8;
        drawCross(ctx, x, y - 22, 16, c.bad, 4);
        ctx.restore();
      }
    }

    for (let i = 0; i < PADS.length; i++) {
      const pad = PADS[i];
      const u = this._placed[pad.key];
      if (u == null) continue;
      const k = this._fly[pad.key];
      const from = { x: TRAY.xs[i] + 36, y: TRAY.y + 34 };
      const to = { x: hillX(pad.u), y: hillY(pad.u) - 16 };
      const x = from.x + (to.x - from.x) * k;
      const y = from.y + (to.y - from.y) * k - 26 * Math.sin(Math.PI * k);
      this._drawThing(ctx, c, pad.key, x, y, t, 0.8 + 0.2 * k);
    }
    this._drawTray(ctx, c, t);
    if (!this._token && n < 3) {
      pill(ctx, c, 'tap a thing, then a spot', 340, 108, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    const just = PADS.find((pd) => this._placed[pd.key] != null && this._fly[pd.key] < 1);
    if (just) {
      const q = popAt(1 - this._fly[just.key], 0);
      if (q) pill(ctx, c, PLACED_NOTE[just.key], 340, 150, { bg: c.good, size: 14, ...q });
    }
  }

  _drawThing(ctx, c, key, x, y, t, s) {
    if (key === 'flame') drawHillFlame(ctx, c, x, y, t, s);
    else drawSeedOn(ctx, c, x, y, 1.9 * s, t, key, { lev: 0 });
  }

  _drawTray(ctx, c, t) {
    for (let i = 0; i < PADS.length; i++) {
      const pad = PADS[i];
      const x = TRAY.xs[i];
      const done = this._placed[pad.key] != null;
      const on = this._token === pad.key;
      rr(ctx, x, TRAY.y + 4, TRAY.w, TRAY.h, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, x, TRAY.y, TRAY.w, TRAY.h, 11);
      ctx.fillStyle = done ? mix(c.bgSurface, c.bgDeep, 0.45) : on ? mix(c.bgSurface, c.accent, 0.28) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = on ? c.accent : done ? alpha(c.good, 0.9) : alpha(c.stroke, 0.8);
      ctx.lineWidth = on ? 3 : 2;
      ctx.stroke();
      if (done) {
        drawTick(ctx, x + TRAY.w - 20, TRAY.y + 20, 8, c.good, 4);
        pill(ctx, c, pad.label, x + 120, TRAY.y + 44, { bg: mix(c.good, c.bgSurface, 0.55), size: 14, ink: c.bgDeep });
        continue;
      }
      this._drawThing(ctx, c, pad.key, x + 36, TRAY.y + 34, t, on ? 0.9 : 0.8);
      pill(ctx, c, pad.label, x + 120, TRAY.y + 34, { bg: on ? c.accent : c.s5, size: 14 });
    }
  }
}
