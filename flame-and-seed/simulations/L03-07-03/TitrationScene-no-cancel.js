/**
 * TitrationScene-no-cancel - blk-l03-07-03-s05 (what-if). Kabir's world where a
 * hydrogen ion and a hydroxide ion never meet. He has heartburn, Ajji gives him
 * baking soda, and the learner turns the dial: with the rule OFF the two ions
 * join into water, the indicator flips and his heartburn goes; with the rule ON
 * the base arrives, the acid stays, both are in the glass, neither is used, the
 * indicator never flips, and he is no better off - and the sim marks that
 * against what really happens.
 *
 * Beats (splitSteps() counts 3):
 *   0 setup - Kabir's glass of acid and his headache, and the question. All
 *             controls hidden: the learner commits to a prediction first.
 *   1 run   - the "no combine" dial. Turning it pours the base in and plays the
 *             result. A pulsing chip asks for the dial until it is used.
 *   2 nails - the result stays on screen and the takeaway chips pop in. The dial
 *             stays live, so the learner can play both worlds again.
 *
 * Canvas: a stream of powder into a glass, ions drifting and either joining or
 * passing each other by, Kabir's face reading the result. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, darken, rr, lighten, mix, ellipse, drawStink, outBack } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Pour, POUR_S, ACID_KEY, BASE_KEY, FLICK, indColour, indState,
  drawIon, drawWater, drawTumbler, cardText, rule,
} from './TitrationKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const STEP_SETUP = 0;

const L = {
  glass: { x: 268, base: 414, w: 160, h: 210, level: 0.62 },
  spoon: { x: 268, y: 150 },
  card: { x: 400, y: 56, w: 260, h: 264 },
  kabir: { x: 556, y: 420 },
  strip: 500,
};

export class TitrationSceneNoCancel extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only the pour moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if with a "no combine" dial. In the real world the baking soda\'s hydroxide ions meet the acid\'s ' +
    'hydrogen ions, join into water, the cabbage indicator flips from red to blue-green and Kabir\'s heartburn ' +
    'goes. In Kabir\'s no-cancel world the base arrives and nothing happens: the hydroxide ions drift straight ' +
    'past the hydrogen ions, both kinds stay in the glass, the indicator never flips, and the heartburn is ' +
    'exactly as bad, because no neutralisation happened at all. Neutralisation is a real reaction that removes ' +
    'both ions by making water, and without it there is no antacid and no titration.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'No combine: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'No combine: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._pour = new Pour();
    this._dialled = false;
    this._verdictAt = -1;
    this._cheered = false;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._pour.reset();
    this._verdictAt = -1;
    this._cheered = false;
    this._dialled = stage !== S_RUN;   // on the run beat the dial is what starts it
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden() { return this.stage === STEP_SETUP; }   // predict first

  isControlDisabled() { return this._pour.pouring; }

  onControlChange(id) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._pour.reset();
      this._pour.start();
      this._verdictAt = -1;
      this._cheered = false;
    } else if (id === 'again') {
      this._pour.reset();
      this._pour.start();
      this._verdictAt = -1;
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    const ev = this._pour.step(d);
    if (ev === 'done') {
      this._verdictAt = 0;
      if (this.mode === 'off' && !this._cheered) {
        this._cheered = true;
        this.celebrate(L.glass.x, 300, 26);
      }
      this.requestUiUpdate?.();
    }
    // capped, and covered by busy(), so the pop always finishes before the loop parks
    if (this._verdictAt >= 0) this._verdictAt = Math.min(1.2, this._verdictAt + d);
  }

  busy() { return this._pour.pouring || (this._verdictAt >= 0 && this._verdictAt < 1.2); }

  /**
   * Hydrogen ions left, hydroxide ions loose, water made - in this world.
   * Eight of each, so the eight spoonfuls land exactly on all the hydrogen
   * ions: one ion of each kind joins per spoonful and one water molecule
   * appears for it. At the end of a real-world pour the glass is empty of
   * both ions, which is what the card says and what the takeaway claims.
   */
  _ions() {
    const n = this._pour.used;
    const joins = this.mode !== 'on';
    return {
      h: joins ? 8 - n : 8,
      oh: joins ? 0 : n,
      made: joins ? n : 0,
      joins,
    };
  }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 400, 420);
    this._glass(ctx, c, t);
    if (this.stage === STEP_SETUP) { this._chips(ctx, c, t); return; }
    this._card(ctx, c, t);
    this._chips(ctx, c, t);
  }

  _glass(ctx, c, t) {
    const g = L.glass;
    const ions = this._ions();
    const n = this._pour.used;
    const excess = ions.joins ? -FLICK + (n / 8) * (FLICK + 0.4) : -FLICK - 1;
    // the liquid is a shade deeper than the pure indicator colour, so the ions
    // standing in it still read
    drawTumbler(ctx, c, g.x, g.base, {
      w: g.w, h: g.h, level: g.level, t, col: mix(indColour(c, excess, t), c.bgDeep, 0.2),
    });
    // the ions, magnified, inside the glass
    const top = g.base - g.h + 30 + (1 - g.level) * (g.h - 42);
    ctx.save();
    rr(ctx, g.x - g.w / 2 + 6, top - 4, g.w - 12, g.base - top - 2, 8);
    ctx.clip();
    const drift = (i, k) => Math.sin(t * (0.7 + (i % 4) * 0.2) + i * 1.9) * k;
    const colX = (j) => g.x - 60 + (j % 5) * 30;
    const rowY = (j) => top + 14 + Math.floor(j / 5) * 28;
    // band one: the acid's hydrogen ions, a magnified sample of eight
    for (let i = 0; i < ions.h; i++) {
      drawIon(ctx, c, colX(i) + drift(i, 2.4), rowY(i) + drift(i + 3, 1.8), 'h', 10);
    }
    // hydroxide that joins the hydrogen ions and is gone, and water that rises
    for (let i = 0; i < ions.made; i++) {
      const age = this._pour.t - (POUR_S * (i + 1)) / 8;
      const pop2 = outBack(Math.max(0, Math.min(1, age / 0.4)));
      const j = 10 + i;                                   // band two, eight slots
      drawWater(ctx, c, colX(j) + drift(i + 9, 1.6), rowY(j) + drift(i + 13, 1.3), 0.26 + 0.24 * pop2, t, 'happy');
    }
    // hydroxide that arrives and finds nothing to join
    for (let i = 0; i < ions.oh; i++) {
      const age = this._pour.t - (POUR_S * (i + 1)) / 8;
      const u = Math.max(0, Math.min(1, age / 0.9));
      const j = 10 + i;                                   // band two, eight slots
      const y = rowY(0) - 6 + (rowY(j) - (rowY(0) - 6)) * outBack(u);
      drawIon(ctx, c, colX(j) + drift(i + 21, 2), y + drift(i + 25, 1.2), 'o', 10);
    }
    ctx.restore();
    this._spoon(ctx, c, t);
  }

  _spoon(ctx, c, t) {
    const s = L.spoon;
    const pour = this._pour.pouring;
    const tip = pour ? 1 : 0.12;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(-0.25 + tip * 0.85);
    rr(ctx, -8, -6, 88, 12, 6);
    ctx.fillStyle = darken(c.wood, 0.35);
    ctx.fill();
    rr(ctx, -8, -9, 88, 12, 6);
    ctx.fillStyle = c.wood;
    ctx.fill();
    ellipse(ctx, 74, -4, 26, 15);
    ctx.fillStyle = darken(c.wood, 0.2);
    ctx.fill();
    ellipse(ctx, 74, -6, 26, 15);
    ctx.fillStyle = lighten(c.wood, 0.18);
    ctx.fill();
    // the baking soda in it
    for (let i = 0; i < 7; i++) {
      const a = (i * 2.4) % 1;
      ctx.beginPath();
      ctx.arc(60 + ((i * 31) % 40), -8 + ((i * 17) % 9), 3, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? c.label : c.glass;
      ctx.fill();
    }
    ctx.restore();
    // the powder going in
    if (pour) {
      for (let i = 0; i < 5; i++) {
        const u = ((t * 1.4 + i / 5) % 1);
        ctx.beginPath();
        ctx.arc(s.x + 86 + (i - 2) * 5, s.y + 26 + u * 84, 2.6, 0, Math.PI * 2);
        ctx.globalAlpha = 0.85 * (1 - u * 0.5);
        ctx.fillStyle = i % 2 ? c.glass : c.label;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    pill(ctx, c, 'baking soda', s.x, 104, { bg: c.s2, size: 15 });
  }

  _card(ctx, c, t) {
    const k = L.card;
    const ions = this._ions();
    const n = this._pour.used;
    const poured = n > 0;
    const excess = ions.joins ? -FLICK + (n / 8) * (FLICK + 0.4) : -FLICK - 1;
    const on = !ions.joins;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'in the glass', k.x + 14, k.y, { bg: c.accent, size: 14, align: 'left' });

    // each row is worded from the count actually drawn in the glass, so the
    // card and the picture never disagree about what is left
    const hGone = ions.h === 0;
    drawIon(ctx, c, k.x + 38, 106, 'h', 14);
    cardText(ctx, c, k.x + 62, 106, 'hydrogen ion', { size: 14 });
    cardText(ctx, c, k.x + k.w - 18, 106, hGone ? 'used up' : 'all left', {
      size: 14, align: 'right', col: hGone ? c.good : c.bad,
    });
    rule(ctx, c, k.x + 18, 128, k.x + k.w - 18);
    // 'none yet' before the first spoonful: no hydroxide has arrived to be
    // left over or used up
    const oGone = poured && ions.oh === 0;
    drawIon(ctx, c, k.x + 38, 156, 'o', 13);
    cardText(ctx, c, k.x + 62, 156, 'hydroxide ion', { size: 14 });
    cardText(ctx, c, k.x + k.w - 18, 156, !poured ? 'none yet' : oGone ? 'used up' : 'all left', {
      size: 14, align: 'right', col: !poured ? c.labelMuted : oGone ? c.good : c.bad,
    });
    rule(ctx, c, k.x + 18, 178, k.x + k.w - 18);

    cardText(ctx, c, k.x + 18, 198, 'the indicator', { size: 14, col: c.labelMuted });
    cardText(ctx, c, k.x + k.w - 18, 198, indState(excess), {
      size: 15, align: 'right', col: on ? c.bad : excess >= 0 ? c[BASE_KEY] : c[ACID_KEY],
    });
    const bx = k.x + 18, bw = k.w - 36, by = 212;
    rr(ctx, bx, by + 4, bw, 28, 8);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, bx, by, bw, 28, 8);
    ctx.fillStyle = indColour(c, excess, t);
    ctx.fill();

    if (this._verdictAt >= 0) {
      const q = popAt(this._verdictAt, 0);
      pill(ctx, c, on ? 'heartburn: not relieved' : 'heartburn: gone', k.x + k.w / 2, 266, {
        bg: on ? c.bad : c.good, size: 15, ...(q || {}),
      });
      if (on) {
        pill(ctx, c, 'really: they make water', k.x + k.w / 2, 300, { bg: c.good, size: 14, ...(popAt(this._verdictAt, 0.2) || {}) });
      }
    }
  }

  _chips(ctx, c, t) {
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const on = this.mode === 'on';
    const done = this._verdictAt >= 0;

    if (this.stage === STEP_SETUP) {
      pill(ctx, c, "Kabir's no-cancel world", 24, 40, { bg: c.s5, size: 15, align: 'left' });
      pill(ctx, c, 'no cure for heartburn', 24, 78, { bg: c.bad, size: 15, align: 'left' });
      drawStink(ctx, L.kabir.x, 330, t, c.bad, 0.9);
      pill(ctx, c, 'sour', 268, 446, { bg: c.s6, size: 15 });
      pill(ctx, c, 'he drinks it: ?', 340, L.strip, { bg: c.warning, size: 16, scale: pulse });
    } else {
      pill(ctx, c, "Kabir's no-cancel world", 24, 28, { bg: c.s5, size: 15, align: 'left' });
      pill(ctx, c, on ? 'no combine: ON' : 'combine: OFF', 656, 28, {
        bg: on ? c.s5 : c.labelMuted, size: 14, align: 'right',
      });
      if (this.stage === S_RUN && !this._dialled) {
        pill(ctx, c, 'turn the dial', 140, L.strip, { bg: c.accent, size: 15, align: 'left', scale: pulse });
      }
    }

    // Kabir, and whether his headache is gone
    const mood = done && !on ? 'proud' : 'oops';
    drawKabir(ctx, c, L.kabir.x, L.kabir.y, 0.55, mood, t);
    pill(ctx, c, 'Kabir', L.kabir.x, 350, { bg: c.s4, size: 14 });
    if (done) {
      pill(ctx, c, on ? 'still burning' : 'fine now', L.kabir.x, 452, {
        bg: on ? c.bad : c.good, size: 15, ...(popAt(this._verdictAt, 0.1) || {}),
      });
    } else {
      pill(ctx, c, 'heartburn', L.kabir.x, 452, { bg: c.bad, size: 15 });
    }

    if (this.stage === S_NAILS) {
      pill(ctx, c, 'neutralisation is real', 130, 490, { bg: c.good, size: 15, ...(popAt(this.age, 0.15) || {}) });
      pill(ctx, c, 'both ions removed', 340, 490, { bg: c.accent, size: 15, ...(popAt(this.age, 0.4) || {}) });
      pill(ctx, c, 'no antacid without it', 554, 490, { bg: c.s5, size: 15, ...(popAt(this.age, 0.65) || {}) });
    }
  }
}
