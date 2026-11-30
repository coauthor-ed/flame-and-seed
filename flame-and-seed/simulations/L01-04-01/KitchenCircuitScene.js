/**
 * KitchenCircuitScene - blk-l01-04-01-s02 (observe). Ajji's six glasses on the
 * wall shelf and the kitchen circuit tester on the counter: dip the two bare
 * wires into a glass, watch the LED, and write down which glasses light it and
 * how brightly. Then add more solid, then try to find a rule that predicts all
 * six.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the LED is drawn brighter than life; the wires and glass are
 *               real size; nothing inside the water is shown.
 *   1 Test    - pick a glass (tap it, or the select) and dip. Each glass gets a
 *               recorded dot and a six-pip brightness bar. Confetti at 6 of 6.
 *   2 More    - salt water and sugar water only: a spoon at a time, and the bar
 *               climbs for one and stays flat for the other.
 *   3 Rule    - three candidate rules; each glass is stamped with a tick or a
 *               cross. Confetti when a rule gets all six.
 *
 * Canvas: the wires lowering into the liquid, the LED coming up to its reading,
 * the pips filling. Labels are chips only.
 *
 * The top row answers a tap: the chosen glass stands forward on a halo with a
 * ring on the plank, its tag chip turns, and a ring leaves the glass it was
 * tapped on and fades. The unchosen glasses are drawn at a different scale from
 * the chosen one, so "which glass is selected" is carried by size as well as by
 * colour.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard, font, mix, alpha } from '../shared/StoryKit.js';
import {
  ORDER, LIQ, SPOON_MAX, SEGS, RULES, truthLit, ruleScore, segsFor, drawRig, drawBar, drawGlass, mark,
  recorded, Dip,
} from './CircuitKit.js';

const S_LENS = 0, S_TEST = 1, S_MORE = 2, S_RULE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TEST, dwellMs: null }],
  [{ idx: S_MORE, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
];

const SHELF_Y = 100, SLOT_W = 110, SLOT_X0 = 15;
const COUNTER_Y = 486, RIG_X = 196;
const CARD = { x: 436, y: 248, w: 236, h: 218 };
const slotX = (i) => SLOT_X0 + SLOT_W * i + SLOT_W / 2;

/**
 * The brightness key on the test beat, and every row of it is a real result:
 * the pips are the ones that glass actually lights. So the scale is continuous
 * - nothing a learner can measure lands on a bar the key does not name - and the
 * fourth row, three of six, is salt water with no salt added, which is the
 * reading the results slide calls "bright". The top row is the same glass at
 * three spoons.
 */
const KEY_ROWS = [
  ['nothing', 0],
  ['faint glow', segsFor(truthLit('tap', 0), SEGS)],
  ['a glow', segsFor(truthLit('nimbu', 0), SEGS)],
  ['bright', segsFor(truthLit('salt', 0), SEGS)],
  ['brightest', SEGS],
];

export class KitchenCircuitScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Six glasses on a shelf and a kitchen circuit tester: a torch battery, two bare wires a finger apart and a ' +
    'small LED. Distilled water and mustard oil leave the LED dark. Tap water gives the faintest glow, nimbu pani ' +
    'a glow, and salt water a bright light that grows with every extra spoon of salt. Sugar water stays dark however ' +
    'much sugar you add. On the last beat, three candidate rules are stamped on the six glasses: only ' +
    '"a current needs charge that can move" gets all six right.';

  static CONTROLS = [
    { type: 'select', id: 'liquid', label: 'Glass:', options: ORDER.map((id) => ({ value: id, label: LIQ[id].name })) },
    { type: 'button', id: 'dip', label: 'Dip the wires' },
    { type: 'button', id: 'spoon', label: 'Add a spoon' },
    { type: 'select', id: 'rule', label: 'Your rule:', options: RULES.map((r) => ({ value: r.id, label: r.short })) },
  ];

  constructor(container, config) {
    super(container, config);
    this._dip = new Dip();
    this._liquid = 'distilled';
    this._rule = null;
    this._rec = {};
    this._spoons = { salt: 0, sugar: 0 };
    this._allAt = -1;
    this._foundAt = -1;
    this._wonAt = -1;
    this._tappedAt = -1;   // when the shelf glass was last picked, for the tap ring
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2);
          g.fillStyle = c.warning; g.fill();
          g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgSurface, c.warning, 0.35); g.fill();
        },
        text: 'the LED is drawn brighter than life', sub: 'so you can compare the glasses',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 12, y + 10); g.lineTo(x - 10, y - 10);
          g.lineTo(x + 10, y - 10); g.lineTo(x + 12, y + 10); g.closePath();
          g.fillStyle = mix(c.bgSurface, c.glass, 0.5); g.fill();
        },
        text: 'the wires and glass: real size',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2);
          g.strokeStyle = c.stroke; g.lineWidth = 2.5; g.stroke();
          g.fillStyle = c.labelMuted;
          g.font = font(c, 800, 15);
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('?', x, y + 1);
        },
        text: 'inside the water: nothing shown', sub: 'you have not got the words yet',
      },
    ];
  }

  enter(stage) {
    if (stage === S_LENS) {
      this._rec = {};
      this._spoons = { salt: 0, sugar: 0 };
      this._rule = null;
      this._allAt = -1;
      this._foundAt = -1;
      this._wonAt = -1;
      this._tappedAt = -1;
    }
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'spoon') return this.stage !== S_MORE;
    if (id === 'rule') return this.stage !== S_RULE;
    return this.stage === S_RULE;
  }

  isControlDisabled(id) {
    if (this._dip.moving) return true;
    if (id === 'spoon') {
      const l = LIQ[this._liquid];
      return !l.solid || (this._spoons[this._liquid] ?? 0) >= SPOON_MAX;
    }
    return false;
  }

  getControlValue(id) {
    if (id === 'liquid') return this._liquid;
    if (id === 'rule') return this._rule ?? undefined;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'liquid') { this._liquid = value; this._tappedAt = this.clock; }
    else if (id === 'dip') this._test();
    else if (id === 'spoon') this._spoon();
    else if (id === 'rule') this._pickRule(value);
    this.requestUiUpdate?.();
  }

  _test() {
    const id = this._liquid;
    const sp = this._spoons[id] ?? 0;
    if (this._dip.begin(id, sp, truthLit(id, sp))) this._rec[id] = { lit: truthLit(id, sp), spoons: sp, at: -1 };
  }

  _spoon() {
    const id = this._liquid;
    if (!LIQ[id].solid) return;
    this._spoons[id] = Math.min(SPOON_MAX, (this._spoons[id] ?? 0) + 1);
  }

  _pickRule(id) {
    this._rule = id;
    const rule = RULES.find((r) => r.id === id);
    if (rule && ruleScore(rule) === ORDER.length && this._wonAt < 0) {
      this._wonAt = this.clock;
      this.celebrate(340, 300, 32);
    }
  }

  _litFor(id) {
    if (this._dip.moving && this._dip.id === id) return this._dip.lit;
    return this._rec[id]?.lit ?? 0;
  }

  _spoonsFor(id) {
    if (this._dip.moving && this._dip.id === id) return this._dip.spoons;
    return this._rec[id]?.spoons ?? this._spoons[id] ?? 0;
  }

  _testedCount() { return ORDER.filter((id) => this._rec[id]).length; }

  update(d) {
    if (!this._dip.step(d)) return;
    this._rec[this._dip.id].at = this.clock;
    const both = this._spoons.salt >= SPOON_MAX && this._spoons.sugar >= SPOON_MAX;
    const maxed = this._rec.salt?.spoons === SPOON_MAX && this._rec.sugar?.spoons === SPOON_MAX;
    if (this._foundAt < 0 && both && maxed) {
      this._foundAt = this.clock;
      this.celebrate(RIG_X, 320, 30);
    }
    if (this._allAt < 0 && this._testedCount() === ORDER.length) {
      this._allAt = this.clock;
      this.celebrate(340, 200, 22);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._dip.moving; }

  pointerUp(p) {
    if (this.stage === S_LENS || this._dip.moving) return;
    if (p.y > 24 && p.y < 168) {
      const i = Math.floor((p.x - SLOT_X0) / SLOT_W);
      if (i >= 0 && i < ORDER.length && p.x >= SLOT_X0 + i * SLOT_W) {
        this._liquid = ORDER[i];
        this._tappedAt = this.clock;   // the ring, so the tap is felt as well as seen
        this.requestUiUpdate?.();
        return;
      }
    }
    if (this.stage === S_MORE && p.x > CARD.x && p.x < CARD.x + CARD.w && p.y > CARD.y + 60 && p.y < CARD.y + CARD.h) {
      this.onControlChange('spoon');
      return;
    }
    if (p.y > 250 && this.stage !== S_RULE) this.onControlChange('dip');
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawShelf(ctx, c, t);
    drawShelf(ctx, c, 8, 672, COUNTER_Y);
    const liq = LIQ[this._liquid];
    const lit = this._litFor(this._liquid);
    drawRig(ctx, c, {
      x: RIG_X, y: COUNTER_Y, lit, col: c[liq.key], level: liq.level,
      char: liq.char, wets: liq.wets, dip: this._dip.depth,
      solid: liq.solid, spoons: this._spoonsFor(this._liquid), t,
    });
    const banner = this._banner(t, c);
    if (banner) {
      pill(ctx, c, banner.text, 340, 210, { bg: banner.bg, size: 15, ...banner.pop });
    } else {
      // The result, right over the LED it belongs to.
      const rec = this._rec[this._liquid];
      const tag = this._dip.moving ? 'testing' : rec ? liq.result : 'not yet';
      pill(ctx, c, tag, 348, 212, { bg: rec ? c.warning : c.labelMuted, size: 15 });
      if (this.stage !== S_LENS && !this._dip.moving) {
        const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
        // Above the result chip, which gets wide ("faintest glow"), and clear
        // of the wire rail that runs across the bench at y = 254.
        if (this.stage === S_RULE && !this._rule) pill(ctx, c, 'pick a rule', 170, 180, { bg: c.accent, size: 15, ...pulse });
        else if (this.stage !== S_RULE) {
          const ask = this.stage === S_MORE ? 'a spoon, then dip again' : 'tap a glass, then dip';
          pill(ctx, c, ask, 170, 180, { bg: c.accent, size: 15, ...pulse });
        }
      }
    }
    this._drawStatus(ctx, c);
    if (this.stage !== S_LENS) this._drawPanel(ctx, c, t);
  }

  _drawShelf(ctx, c, t) {
    drawShelf(ctx, c, 8, 672, SHELF_Y);
    ORDER.forEach((id, i) => {
      const x = slotX(i);
      const lit = this._litFor(id);
      const picked = id === this._liquid;
      const q = this.stage === S_LENS ? 9 : this.age;
      const pop = popAt(q, 0.15 + i * 0.12);
      if (!pop) return;
      ctx.save();
      ctx.globalAlpha *= pop.alpha;
      // The chosen glass stands forward: a halo behind it, and it is drawn
      // larger than the rest. The two states use different scales so the
      // legibility check can tell them apart, and the unchosen shrink, so
      // nothing grows up into the chips along the top.
      if (picked && this.stage !== S_LENS) {
        ctx.beginPath();
        ctx.ellipse(x, SHELF_Y - 28, 34, 40, 0, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.accent, 0.1);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x, SHELF_Y - 28, 26, 32, 0, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.accent, 0.12);
        ctx.fill();
      }
      const k = picked ? 1.12 : 0.94;
      const lq = LIQ[id];
      drawGlass(ctx, c, x, SHELF_Y, {
        w: 38 * k, h: 60 * k, col: c[lq.key], level: lq.level, char: lq.char, wets: lq.wets,
        lit, t,
      });
      if (picked && this.stage !== S_LENS) {
        // the ring on the plank in front of the chosen glass
        ctx.beginPath();
        ctx.ellipse(x, SHELF_Y + 6, 26, 8, 0, 0, Math.PI * 2);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (this.stage === S_RULE) {
        if (this._rule) {
          const rule = RULES.find((r) => r.id === this._rule);
          mark(ctx, c, x - 33, 70, !!rule.says(id) === truthLit(id, 0) > 0.02, 11);
        }
      } else if (this._rec[id]) recorded(ctx, c, x - 33, 70, 11);
      else pill(ctx, c, '?', x - 33, 70, { bg: c.labelMuted, size: 14 });
      if (this.stage !== S_LENS) {
        pill(ctx, c, LIQ[id].tag, x, 132, { bg: picked ? c.accent : c.labelMuted, size: 14 });
      }
      ctx.restore();
      // The tap ring: it leaves the glass it was tapped on and fades out.
      if (picked && this._tappedAt >= 0 && this.stage !== S_LENS) {
        const u = (this.clock - this._tappedAt) / 0.55;
        if (u >= 0 && u < 1) {
          ctx.beginPath();
          ctx.ellipse(x, SHELF_Y - 28, 20 + u * 30, (20 + u * 30) * 0.9, 0, 0, Math.PI * 2);
          ctx.strokeStyle = alpha(c.accent, 0.65 * (1 - u));
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
      if (this.stage !== S_LENS) drawBar(ctx, c, x - 49, 156, SEGS, segsFor(lit, SEGS), { sw: 13 });
    });
  }

  /** The one wide chip across the middle, when there is a result to shout about. */
  _banner(t, c) {
    if (this.stage === S_LENS) return null;
    if (this._allAt >= 0) {
      const q = popAt(this.clock - this._allAt, 0.2);
      if (q) return { text: 'all six recorded', bg: c.good, pop: q };
    }
    if (this.stage === S_MORE && this._foundAt >= 0) {
      const q = popAt(this.clock - this._foundAt, 0.2);
      if (q) return { text: 'more salt: brighter \u00b7 more sugar: dark', bg: c.good, pop: q };
    }
    return null;
  }

  _drawStatus(ctx, c) {
    const n = this._testedCount();
    pill(ctx, c, `${n} of 6 tested`, 14, 30, { bg: n === 6 ? c.good : c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, LIQ[this._liquid].name, 672 - 14, 30, { bg: c[LIQ[this._liquid].key], size: 15, align: 'right' });
  }

  _drawPanel(ctx, c, t) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    const cx = CARD.x + CARD.w / 2;
    if (this.stage === S_TEST) {
      pill(ctx, c, 'how bright?', cx, CARD.y + 26, { bg: c.warning, size: 15 });
      KEY_ROWS.forEach(([name, n], i) => {
        const y = CARD.y + 70 + i * 31;
        pill(ctx, c, name, CARD.x + 12, y, { bg: c.labelMuted, size: 14, align: 'left' });
        drawBar(ctx, c, 568, y, SEGS, n, { sw: 11, gap: 3 });
      });
      return;
    }
    if (this.stage === S_MORE) {
      pill(ctx, c, 'more of the solid', cx, CARD.y + 26, { bg: c.warning, size: 15 });
      ['salt', 'sugar'].forEach((id, i) => {
        const y = CARD.y + 70 + i * 68;
        const sp = this._spoons[id] ?? 0;
        const lit = truthLit(id, sp);
        pill(ctx, c, LIQ[id].name, CARD.x + 12, y, { bg: c[LIQ[id].key], size: 14, align: 'left' });
        drawBar(ctx, c, CARD.x + 130, y, SEGS, segsFor(lit, SEGS), { sw: 12, gap: 3 });
        pill(ctx, c, `${sp} spoon${sp === 1 ? '' : 's'}`, cx, y + 32, { bg: sp ? c.warning : c.labelMuted, size: 14 });
      });
      return;
    }
    // S_RULE
    pill(ctx, c, 'your rule', cx, CARD.y + 26, { bg: c.warning, size: 15 });
    const rule = RULES.find((r) => r.id === this._rule);
    if (!rule) {
      pill(ctx, c, 'which rule?', cx, CARD.y + 96, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(rule.lines[0], CARD.x + 14, CARD.y + 70);
    ctx.fillText(rule.lines[1], CARD.x + 14, CARD.y + 96);
    const n = ruleScore(rule);
    pill(ctx, c, `predicts ${n} of 6`, cx, CARD.y + 138, { bg: n === 6 ? c.good : c.warning, size: 15 });
    if (n === 6) {
      const q = popAt(this.clock - this._wonAt, 0.2);
      if (q) pill(ctx, c, 'all six right', cx, CARD.y + 178, { bg: c.good, size: 15, ...q });
    } else {
      pill(ctx, c, 'try another', cx, CARD.y + 178, { bg: c.labelMuted, size: 14 });
    }
  }
}
