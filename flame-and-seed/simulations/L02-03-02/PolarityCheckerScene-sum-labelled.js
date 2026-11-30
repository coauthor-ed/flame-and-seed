/**
 * PolarityCheckerScene (preset: sum-labelled) - blk-l02-03-02-s03 (explain).
 * The same bench, one paragraph at a time: carbon dioxide's arrows cancel,
 * water's do not, the rule that a net arrow means a polar molecule, the shape
 * that does the work, and finally the ghee, which cancels everywhere.
 *
 * Beats (splitSteps() counts 5):
 *   0 Carbon dioxide - straight; the arrows go out and come back; no ends.
 *   1 Water          - bent; the arrows lean together; one net arrow at the
 *                       oxygen, a negative corner and two positive ones.
 *   2 The rule       - water and ammonia are polar, carbon dioxide and methane
 *                       are not. Tap a card to put that molecule on the bench.
 *   3 The shape      - the same bonds, straight or bent: the dial bends carbon
 *                       dioxide to water's angle and the net arrow appears.
 *   4 The ghee       - a long chain of carbon and hydrogen; barely polar bonds
 *                       that cancel everywhere; no charged sides.
 *
 * Canvas: the arrows adding tip to tail, the dial bending the molecule and the
 * oil chains drifting are the model; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, rr, drawWall, drawCard } from '../shared/StoryKit.js';
import {
  BENCH, SPECS, drawBench, drawMolecule, drawThumb, drawOilChain, drawOilPan, labelThing,
  molecule, netOfMol, dipoles, chainAt, drawEnds,
} from './PolarityKit.js';

const S_CO2 = 0, S_WATER = 1, S_RULE = 2, S_SHAPE = 3, S_OIL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_CO2, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_SHAPE, dwellMs: null }],
  [{ idx: S_OIL, dwellMs: null }],
];

const SUM_S = 2.4;             // the sum, from the first arrow to the net
const GROW_S = 0.6, FLY_AT = 0.15, FLY_S = 0.8, NET_AT = 0.95;
const BEND_S = 0.9;            // the dial bending the molecule
const ANG_STRAIGHT = 180, ANG_BENT = 104;
const NOTE = { x: 436, y: 48, w: 224, h: 200 };
const RULE_IDS = ['water', 'ammonia', 'co2', 'methane'];
const RULE_CARD = { x: 436, y: 48, w: 224, h: 70, gap: 8 };
const OIL_BENCH = { x: 20, y: 48, w: 400, h: 452, cx: 120, cy: 214, shelf: 470 };

export class PolarityCheckerSceneSumLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One molecule at a time on Ajji\'s bench. Carbon dioxide is straight, so its two polar oxygen bonds pull in ' +
    'opposite directions, the arrows cancel to nothing, and the molecule has no negative end and no positive end. ' +
    'Water is bent, so both bonds lean at the oxygen: they add to one net arrow, the oxygen corner is slightly ' +
    'negative and the two hydrogens slightly positive. A molecule with a net arrow is polar: water and ammonia ' +
    'are, carbon dioxide and methane are not. Straighten or bend carbon dioxide and the net arrow comes and goes. ' +
    'Oil is long chains of carbon and hydrogen whose barely polar bonds cancel, so it has no charged sides.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Add the arrows again' },
    { type: 'button', id: 'off', label: 'Carbon dioxide: straight', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Carbon dioxide: bent to 104\u00b0', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._id = 'co2';
    this._sumT = 0;
    this._bendT = 0;
    this._dialled = false;
    this._won = false;
    this._m = molecule('co2', BENCH.cx, BENCH.cy, BENCH.target);
  }

  // -- Model -------------------------------------------------------------------

  /** The angle the dial has bent carbon dioxide to, in degrees. */
  _angle() { return ANG_STRAIGHT + (ANG_BENT - ANG_STRAIGHT) * Math.max(0, Math.min(1, this._bendT)); }

  _build() {
    if (this.stage === S_SHAPE) return molecule('bentco2', BENCH.cx, BENCH.cy, BENCH.target, { angle: this._angle() });
    if (this.stage === S_OIL) return molecule('co2', BENCH.cx, BENCH.cy, BENCH.target);
    return molecule(this._id, BENCH.cx, BENCH.cy, BENCH.target);
  }

  enter(stage) {
    // The verdict of one beat is that beat's: a beat entered fresh celebrates its
    // own moment, and does not inherit the confetti an earlier beat already fired.
    this._sumT = 0;
    this._bendT = 0;
    this._dialled = false;
    this._won = false;
    if (stage === S_WATER) this._id = 'water';
    else if (stage === S_RULE) this._id = 'water';
    else if (stage === S_OIL) this._id = 'oil';
    else this._id = 'co2';
    this._m = this._build();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'again') return this.stage === S_RULE || this.stage === S_SHAPE;
    return this.stage !== S_SHAPE;                 // the shape dial, only where it is used
  }
  isControlDisabled() { return this.busy(); }
  getControlValue(id) { return id === 'again' ? undefined : this.mode; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this._sumT = 0;
    else if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;        // update() eases the angle over to the dial's position
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer ---------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage !== S_RULE) return;
    for (let i = 0; i < RULE_IDS.length; i++) {
      const r = this._ruleRect(i);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        this._id = RULE_IDS[i];
        this._sumT = 0;
        this._m = this._build();
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  _ruleRect(i) { return { x: RULE_CARD.x, y: RULE_CARD.y + i * (RULE_CARD.h + RULE_CARD.gap), w: RULE_CARD.w, h: RULE_CARD.h }; }

  // -- Frame -------------------------------------------------------------------------

  update(d) {
    if (this.stage === S_SHAPE) {
      const to = this.mode === 'on' ? 1 : 0;
      if (this._bendT !== to) {
        this._bendT = to > this._bendT ? Math.min(to, this._bendT + d / BEND_S) : Math.max(to, this._bendT - d / BEND_S);
        this._m = this._build();
      }
      if (this._bendT >= 1 && this._dialled && !this._won) {
        this._won = true;
        const n = netOfMol(this._m);
        this.celebrate(BENCH.chain[0] + n.x, BENCH.chain[1] + n.y, 28);
      }
      return;
    }
    if (this._sumT < SUM_S) this._sumT = Math.min(SUM_S, this._sumT + d);
    if (this.stage === S_WATER && this._sumT >= NET_AT && !this._won) {
      this._won = true;
      const n = netOfMol(this._m);
      this.celebrate(BENCH.chain[0] + n.x, BENCH.chain[1] + n.y, 28);
    }
  }

  busy() {
    if (this.stage === S_SHAPE) return this._dialled && this._bendT !== (this.mode === 'on' ? 1 : 0);
    return this._sumT < SUM_S;
  }

  // -- Draw ----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_OIL) { this._drawOil(ctx, c); return; }
    drawBench(ctx, c, { title: this.stage === S_RULE ? SPECS[this._id].name : 'the bench', title2: 'the sum' });
    const m = this._m;
    const chain = chainAt(dipoles(m), BENCH.chain[0], BENCH.chain[1]);
    const live = this.stage === S_SHAPE;                 // the dial drives the sum live
    const out = drawMolecule(ctx, c, m, {
      arrows: 1,
      chain: live ? 1 : Math.max(0, Math.min(1, (this._sumT - FLY_AT) / FLY_S)),
      net: live ? 1 : Math.max(0, (this._sumT - NET_AT) / 0.6),
      origin: [chain.x, chain.y],
    });
    this._drawChainTag(ctx, c, out.net);
    if (this.stage === S_SHAPE || this._sumT > NET_AT + 0.35) this._drawLabels(ctx, c, m, out.net);
    if (this.stage === S_RULE) this._drawRule(ctx, c);
    else if (this.stage === S_SHAPE) this._drawShape(ctx, c, t);
    else this._drawNote(ctx, c);
  }

  /** What the sum left over, right under the chain. */
  _drawChainTag(ctx, c, net) {
    if (this.stage === S_SHAPE && !this._dialled) return;
    if (this.stage !== S_SHAPE && this._sumT < NET_AT) return;
    pill(ctx, c, net.cancels ? 'nothing left' : 'one net arrow', BENCH.chain[0], 292,
      { bg: net.cancels ? c.labelMuted : c.accent, size: 15 });
  }

  /** Chips that name the parts, with a leader to each. */
  _drawLabels(ctx, c, m, net) {
    const hub = m.atoms[0];
    if (this.stage === S_SHAPE) {
      pill(ctx, c, 'same bonds', 120, 448, { bg: c.s4, size: 15 });
      pill(ctx, c, this._angle() > 150 ? 'straight 180\u00b0' : `bent ${Math.round(this._angle())}\u00b0`, 120, 498,
        { bg: this._angle() > 150 ? c.labelMuted : c.accent, size: 15 });
      if (!net.cancels && this._dialled) drawEnds(ctx, c, m, net, { box: BENCH });
      return;
    }
    const a = popAt(this._sumT, NET_AT + 0.2);
    if (this.stage === S_CO2) {
      pill(ctx, c, 'straight', 120, 294, { bg: c.labelMuted, size: 15, ...(a ?? {}) });
      pill(ctx, c, 'polar bonds', 120, 330, { bg: c.warning, size: 15, ...(a ?? {}) });
      return;
    }
    // Water: the two ends, and the lone pairs that bent it.
    const ends = m.atoms.filter((at) => at.sym === 'H');
    if (ends.length === 2) {
      pill(ctx, c, 'bent 104.5\u00b0', 120, 332, { bg: c.accent, size: 15, ...(a ?? {}) });
      const lp = hub.lone?.[0] ?? 225;
      const rad = lp * Math.PI / 180;
      labelThing(ctx, c, '2 lone pairs', Math.max(74, hub.x - 58), hub.y - 52,
        hub.x + Math.cos(rad) * (hub.r + 12), hub.y + Math.sin(rad) * (hub.r + 12), c.s4);
    }
    if (!net.cancels) drawEnds(ctx, c, m, net, { box: BENCH });
  }

  /** The note card in the right column: the beat's short labels. */
  _drawNote(ctx, c) {
    const shape = this.stage === S_CO2
      ? { title: 'carbon dioxide', rows: [['polar bonds', c.warning], ['no negative end', c.labelMuted], ['no positive end', c.labelMuted]] }
      : { title: 'water', rows: [['net arrow', c.accent], ['oxygen: negative', c.s1], ['hydrogens: positive', c.s6]] };
    drawCard(ctx, c, NOTE.x, NOTE.y, NOTE.w, NOTE.h);
    pill(ctx, c, shape.title, NOTE.x + NOTE.w / 2, NOTE.y + 26, { bg: c.s4, size: 15 });
    shape.rows.forEach(([text, col], i) => {
      pill(ctx, c, text, NOTE.x + NOTE.w / 2, NOTE.y + 78 + i * 48, { bg: col, size: 15 });
    });
    const q = popAt(this._sumT, NET_AT);
    if (q && this.stage === S_CO2) pill(ctx, c, 'the molecule: not polar', NOTE.x + NOTE.w / 2, NOTE.y + NOTE.h + 34, { bg: c.labelMuted, size: 15, ...q });
    else if (q) pill(ctx, c, 'the molecule: polar', NOTE.x + NOTE.w / 2, NOTE.y + NOTE.h + 34, { bg: c.accent, size: 15, ...q });
  }

  /** Beat 2: four molecules with their verdicts, and the one on the bench. */
  _drawRule(ctx, c) {
    RULE_IDS.forEach((id, i) => {
      const r = this._ruleRect(i);
      const on = id === this._id;
      const pol = !netOfMol(molecule(id, r.x + 46, r.y + r.h / 2, { w: 64, h: 46 }, { minK: 0.1 })).cancels;
      rr(ctx, r.x, r.y + 4, r.w, r.h, 10);
      ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4);
      ctx.fill();
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fillStyle = on ? mix(c.bgSurface, c.accent, 0.22) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = on ? c.accent : mix(c.bgSurface, c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      drawThumb(ctx, c, id, r.x + 36, r.y + r.h / 2, { w: 56, h: 38 }, { dim: !on });
      pill(ctx, c, SPECS[id].tag, r.x + 74, r.y + 24, { bg: on ? c.accent : c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, pol ? 'polar' : 'not polar', r.x + 74, r.y + 50, { bg: pol ? c.accent : c.labelMuted, size: 14, align: 'left' });
    });
    pill(ctx, c, 'tap a card to build it', 220, 448, { bg: c.s4, size: 15 });
    pill(ctx, c, `on the bench: ${SPECS[this._id].tag}`, 220, 486, { bg: c.accent, size: 15 });
  }

  /** Beat 3: the dial, and what it does to the same two bonds. */
  _drawShape(ctx, c, t) {
    if (!this._dialled) {
      const p = popAt(this.age, 0.4);
      pill(ctx, c, 'turn the dial', NOTE.x + NOTE.w / 2, NOTE.y + 40, { bg: c.accent, size: 15, ...(p ?? { scale: 1 + 0.05 * Math.sin(t * 5) }) });
    }
    const cards = [
      { head: 'straight', val: this.mode === 'on' ? '' : 'nothing left', col: c.labelMuted, ok: this.mode !== 'on' },
      { head: 'bent to 104\u00b0', val: this.mode === 'on' ? 'one net arrow' : '', col: c.accent, ok: this.mode === 'on' },
    ];
    cards.forEach((k, i) => {
      const y = NOTE.y + 100 + i * 74;
      drawCard(ctx, c, NOTE.x, y, NOTE.w, 62, this.mode === (i === 0 ? 'off' : 'on') ? 1 : 0.5);
      pill(ctx, c, k.head, NOTE.x + 14, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
      if (k.val) pill(ctx, c, k.val, NOTE.x + 14, y + 48, { bg: k.col, size: 15, align: 'left' });
    });
  }

  /** Beat 4: the ghee. A long chain, four barely polar arrows, a pan. */
  _drawOil(ctx, c) {
    drawBench(ctx, c, { box: OIL_BENCH, title: 'a chain of C and H', title2: 'oil' });
    drawOilChain(ctx, c, 76, 200, 300, { arrows: Math.min(1, this._sumT / 1.1), net: this._sumT > 1.6 });
    if (this._sumT > 0.5) {
      pill(ctx, c, 'barely polar', 220, 118, { bg: mix(c.warning, c.bgDeep, 0.42), size: 14 });
    }
    const q = popAt(this._sumT, 1.6);
    if (q) pill(ctx, c, 'cancels everywhere', 220, 274, { bg: c.good, size: 15, ...q });
    drawOilPan(ctx, c, 220, 386, 280, this.clock);
    drawCard(ctx, c, NOTE.x, NOTE.y, NOTE.w, 200);
    pill(ctx, c, 'ghee, oil', NOTE.x + NOTE.w / 2, NOTE.y + 26, { bg: c.s4, size: 15 });
    [['long chains', c.warning], ['C and H only', c.labelMuted], ['no charged sides', c.good]].forEach(([text, col], i) => {
      pill(ctx, c, text, NOTE.x + NOTE.w / 2, NOTE.y + 78 + i * 48, { bg: col, size: 15 });
    });
  }
}
