/**
 * PartnershipLedgerScene-no-microbes - blk-l08-07-02-s05 (what-if). Kabir's
 * sterile-bubble person against a person with a gut full of lodgers: the dial
 * empties the gut, and the three things the lodgers were doing stop happening
 * at once - the vitamins that now have to be handed in, the food nobody can
 * cut, and an immune system that has never met anything harmless. Then the
 * first ordinary microbe arrives, and the body overreacts.
 *
 * This is the real experiment, not a fantasy world: mice raised germ-free are
 * real and they are sickly, so both dial positions are measured and neither is
 * marked against reality.
 *
 * Beats (splitSteps() counts 3, from the STEP sentinels):
 *   0 setup - the two people side by side, one sealed in a sterile bubble and
 *             one with a gut full of lodgers, and the question the learner has
 *             to commit to before the dial appears. Controls stay hidden.
 *   1 run   - the dial. Lodgers ON is the measured person: vitamins made for
 *             them, food cut up, an immune system taught what is harmless, and
 *             the last line of the card is the rivals crowded out. Lodgers OFF
 *             is the sterile person: the gut empties, the three shortfalls
 *             arrive one by one, and the first microbe gets a full alarm. The
 *             card keeps the same three lines either way, so the two worlds
 *             compare.
 *   2 nails - the result stays on screen, the dial stays live, and two chips
 *             land: a thousand species, and sterile is not clean, it is alone.
 *
 * Canvas: the lodgers drifting in the gut, the gut emptying, the first
 * microbe swimming in and the alarm going off are all motion, so this is a
 * canvas scene. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, lighten, darken, alpha, drawWall, drawShelf, outBack, mulberry32,
} from '../shared/StoryKit.js';
import { drawPartner, panelCard, chipOff, chipTint } from './PartnershipKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** The three shortfalls, in the order the dial brings them in. */
const SHORTFALLS = [
  { at: 0.55, line: 'vitamins K and B: by hand', col: 's2' },
  { at: 1.15, line: 'food: left whole', col: 's8' },
  { at: 1.75, line: 'immune: untutored', col: 's5' },
];
/** The same three lines, read the other way. */
const GAINS = [
  { at: 0.55, line: 'vitamins K and B: made for them', col: 's3' },
  { at: 1.15, line: 'food: cut up', col: 's3' },
  { at: 1.75, line: 'immune: taught what is harmless', col: 's3' },
];
const EXPOSE_AT = 2.4;         // the first ordinary microbe arrives
const EXPOSE_S = 2.2;          // and the alarm that answers it
const SEQ_S = EXPOSE_AT + EXPOSE_S;
const LODGERS = 15;

/** The figure, the cutaway tummy the lodgers live in, and the record card. */
const KID = { x: 200, y: 300, s: 2.0 };
const GUT = { x: KID.x, y: KID.y + 7, r: 19 };
const BUBBLE = { x: KID.x, y: 284, r: 100 };
const CARD = { x: 348, y: 96, w: 316, h: 252 };
const FLOOR = 452;
const TAPE = [{ x: 20, y: 120 }, { x: 20, y: 160 }];

export class PartnershipLedgerSceneNoMicrobes extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two people side by side: one sealed in a sterile bubble since birth, and one with a gut full of ordinary ' +
    'lodgers. Turn the dial to empty the gut and the sterile person needs extra vitamins K and B handed in, ' +
    'digests less of some foods, and has an immune system that never learned what is harmless, so the first ' +
    'ordinary microbe it meets gets a full alarm. Mice raised this way are real, need extra vitamins and keep weak defences, which is ' +
    'the point: most of the lodgers were paying rent.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Gut lodgers: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Gut lodgers: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._dialled = false;
    this._seen = { on: true, off: false };
    this._won = false;
    this._seqAge = -1;
    this._exposeAge = -1;
    this._alarmAge = -1;
    this.dots = this._newDots();
  }

  _newDots() {
    const rnd = mulberry32(21);
    return Array.from({ length: LODGERS }, (_, i) => ({
      a: (i / LODGERS) * Math.PI * 2,
      r: 3 + rnd() * (GUT.r - 6),
      t: rnd() * 6,
      s: 0.7 + rnd() * 0.5,
    }));
  }

  // -- Beats ---------------------------------------------------------------------------------

  enter(stage) {
    if (stage === S_SETUP) {
      this.mode = 'on';
      this._exposeAge = -1;
      this._alarmAge = -1;
    }
    // the measured person plays its own three lines as soon as the beat opens,
    // so the learner has something to compare against before turning the dial;
    // a finished sequence is left alone, so the nails beat keeps its result
    if (stage !== S_SETUP && this._seqAge < SEQ_S) this._seqAge = 0;
    this.requestUiUpdate?.();
  }

  _sterile() { return this.stage !== S_SETUP && this.mode === 'off'; }

  // -- Controls -----------------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._seen[id] = true;
      this._seqAge = 0;
      this._exposeAge = -1;
      this._alarmAge = -1;
      // the celebration is for having seen both worlds, not for turning a dial
      if (this._seen.on && this._seen.off && !this._won) {
        this._won = true;
        this.celebrate(KID.x, 170, 30);
      }
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP || this.busy()) return;
    if (p.x > KID.x - 120 && p.x < KID.x + 120 && p.y > 150 && p.y < FLOOR) {
      this.onControlChange(this.mode === 'on' ? 'off' : 'on');
    }
  }

  // -- Frame ----------------------------------------------------------------------------------

  update(d) {
    if (this._seqAge >= 0 && this._seqAge < SEQ_S) {
      this._seqAge += d;
      if (this._seqAge >= EXPOSE_AT && this._exposeAge < 0) this._exposeAge = 0;
    }
    if (this._exposeAge >= 0 && this._exposeAge < EXPOSE_S) this._exposeAge += d;
    if (this._exposeAge >= EXPOSE_S && this._alarmAge < 0) this._alarmAge = 0;
    if (this._alarmAge >= 0) this._alarmAge += d;
  }

  busy() { return this._seqAge >= 0 && this._seqAge < SEQ_S; }

  // -- Draw -----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, 666, FLOOR);
    if (this.stage === S_SETUP) { this._drawSetup(ctx, c, t); return; }
    this._drawRun(ctx, c, t);
  }

  // -- Beat 0: the two people, and the question -------------------------------------------------

  _drawSetup(ctx, c, t) {
    pill(ctx, c, 'two people, the same age', 20, 34, { bg: c.s5, size: 15, align: 'left' });
    drawPartner(ctx, c, 'kid', 150, 340, 1.9, t, { mood: 'happy', t, gut: true, shirt: c.s5 });
    this._drawBubble(ctx, c, 150, 320);
    this._drawGutDots(ctx, c, 150, 348, t, 0);
    pill(ctx, c, 'no lodgers at all', 150, 236, { bg: c.s6, size: 15 });

    drawPartner(ctx, c, 'kid', 470, 340, 1.9, t, { mood: 'happy', t, gut: true, shirt: c.s1 });
    this._drawGutDots(ctx, c, 470, 348, t, 1);
    pill(ctx, c, 'a gut full of lodgers', 470, 236, { bg: c.s3, size: 15 });

    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'better off with no lodgers?', 340, 70, { bg: c.warning, size: 17, ...q });
    pill(ctx, c, 'predict first', 340, 104, { bg: chipOff(c), size: 14 });
  }

  /** The glass dome of the sterile bubble, drawn over the person inside it. */
  _drawBubble(ctx, c, x, y, r = 100) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.glass, 0.12);
    ctx.fill();
    ctx.strokeStyle = alpha(c.glass, 0.85);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.28, r * 0.3, Math.PI * 1.05, Math.PI * 1.5);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.85);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  /** The lodgers, drifting in the cutaway tummy. `keep` is 0..1. */
  _drawGutDots(ctx, c, kx, ky, t, keep) {
    for (const d of this.dots) {
      const a = d.a + t * 0.35 * d.s + d.t;
      const x = kx + Math.cos(a) * d.r;
      const y = ky + Math.sin(a) * d.r * 0.85;
      const col = c.s3;
      ctx.save();
      ctx.globalAlpha = keep;
      ctx.beginPath();
      ctx.arc(x, y + 2, 6.5 * d.s, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 6.5 * d.s, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 2, y - 2.4, 2 * d.s, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.6);
      ctx.fill();
      ctx.restore();
    }
  }

  // -- Beats 1 and 2: the dial -----------------------------------------------------------------

  _drawRun(ctx, c, t) {
    const sterile = this._sterile();
    const seq = Math.max(this._seqAge, 0);
    const keep = sterile ? Math.max(0, 1 - seq / 0.9) : 1;   // the gut empties
    const alarmed = sterile && this._alarmAge >= 0;
    const mood = alarmed ? 'shock' : sterile && seq > 0.9 ? 'worried' : 'happy';

    pill(ctx, c, sterile ? 'the sterile person' : 'the measured person', 20, 34, {
      bg: sterile ? c.s6 : c.s3, size: 15, align: 'left',
    });
    pill(ctx, c, sterile ? 'gut: empty' : 'gut: full', TAPE[0].x, TAPE[0].y, {
      bg: sterile ? c.s6 : c.s3, size: 15, align: 'left',
    });
    pill(ctx, c, alarmed ? 'immune: alarmed' : sterile ? 'immune: untrained' : 'immune: in tune', TAPE[1].x, TAPE[1].y, {
      bg: sterile ? c.bad : c.good, size: 15, align: 'left',
    });

    if (sterile) this._drawBubble(ctx, c, BUBBLE.x, BUBBLE.y, BUBBLE.r);
    drawPartner(ctx, c, 'kid', KID.x, KID.y, KID.s, t, {
      mood, t, gut: true, shirt: sterile ? c.s6 : c.s1, reach: sterile && this._exposeAge >= 0,
    });
    this._drawGutDots(ctx, c, GUT.x, GUT.y, t, keep);
    if (keep < 1) pill(ctx, c, 'nothing in there', GUT.x, 398, { bg: chipTint(c, c.s6), size: 14 });

    this._drawExposure(ctx, c, t);
    this._drawCard(ctx, c, sterile, seq);
    this._drawNails(ctx, c, t);

    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial, or tap the person', 340, 500, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The first ordinary microbe, and the alarm it gets. */
  _drawExposure(ctx, c, t) {
    if (this._exposeAge < 0 || !this._sterile()) return;
    const u = Math.min(1, this._exposeAge / 0.9);
    const x = W + 40 - (W + 40 - (KID.x + 60)) * outBack(u);
    drawPartner(ctx, c, 'parasite', x, 236, 0.8, t, { mood: 'happy', t });
    if (this._exposeAge < 0.9) pill(ctx, c, 'an ordinary microbe', 556, 200, { bg: c.s5, size: 14 });
    if (this._alarmAge < 0) return;
    const a = Math.min(1, this._alarmAge / 1.3);
    ctx.save();
    ctx.beginPath();
    ctx.arc(KID.x, 280, 60 + a * 130, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.bad, (1 - a) * 0.9);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(KID.x, 280, 74 + a * 160, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.warning, (1 - a) * 0.7);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    const q = popAt(this._alarmAge, 0.1);
    if (q) pill(ctx, c, 'an alarm at everything', KID.x, 430, { bg: c.bad, size: 16, ...q });
  }

  /** The record card: the same three lines, read either way. */
  _drawCard(ctx, c, sterile, seq) {
    panelCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h,
      sterile ? 'with no lodgers' : 'with the lodgers', sterile ? c.s6 : c.s3);
    const list = sterile ? SHORTFALLS : GAINS;
    for (let i = 0; i < list.length; i++) {
      const q = popAt(seq, list[i].at);
      if (!q) continue;
      pill(ctx, c, list[i].line, CARD.x + CARD.w / 2, CARD.y + 80 + i * 48, { bg: c[list[i].col], size: 15, ...q });
    }
    if (sterile && this._alarmAge >= 0) {
      const q = popAt(this._alarmAge, 0.5);
      if (q) pill(ctx, c, 'the first one: overreaction', CARD.x + CARD.w / 2, CARD.y + 228, { bg: c.bad, size: 15, ...q });
    } else if (!sterile) {
      pill(ctx, c, 'invaders: crowded out', CARD.x + CARD.w / 2, CARD.y + 228, { bg: chipOff(c), size: 15 });
    }
  }

  /** Beat 2: the chips that land, over the result that stays. */
  _drawNails(ctx, c, t) {
    if (this.stage !== S_NAILS) return;
    const q1 = popAt(this.age, 0.2);
    if (q1) pill(ctx, c, 'one body, thousands of species', KID.x, 76, { bg: c.s5, size: 16, ...q1 });
    const q2 = popAt(this.age, 0.9);
    if (!q2) return;
    pill(ctx, c, 'sterile is not clean', CARD.x + CARD.w / 2, CARD.y + CARD.h + 30, { bg: c.warning, size: 16, ...q2 });
    pill(ctx, c, 'it is alone', CARD.x + CARD.w / 2, CARD.y + CARD.h + 64, {
      bg: c.warning, size: 16, scale: 1 + 0.04 * Math.sin(t * 4),
    });
  }
}
