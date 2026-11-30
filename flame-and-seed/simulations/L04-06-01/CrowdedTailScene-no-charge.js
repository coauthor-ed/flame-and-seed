/**
 * CrowdedTailScene-no-charge - blk-l04-06-01-s06 (what-if). Kabir's world, in
 * which the phosphate group carries no charge at all. Turn the dial: the three
 * groups slide together without resistance, the Hill is flat, there is no
 * push-back, and letting the end one go gives out almost nothing. The chain is
 * still a chain, but it is a stick, not a coin. Every result is marked against
 * the real one.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir's flat Hill and his predict question; the dial is hidden so
 *             the learner commits before the world changes.
 *   1 run   - the dial. OFF: the real charged chain, pushed apart, 50 kJ/mol
 *             stored. ON: no charge, no push, nothing stored, nothing out.
 *   2 nails - the charge is the spring; the real measurement, marked. Dial live.
 *
 * Canvas: the groups huddle when the charge is off, the repulsion arrows go
 * away and the ladder of stored energy goes flat. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, pill, popAt, rr, alpha, mix, darken, drawWall, drawShelf,
  drawPhosphate, drawStand, drawBeaker, repulsion, gripLinks, drawPanel, chainChips, fmtKJ, fallArrow,
  TailRig, TAIL, LAY, kjY, stored, released, afterFall, O_R, O_D,
} from './CrowdedTailKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

export class CrowdedTailSceneNoCharge extends StoryScene {
  static CONTINUOUS = false;        // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    "A world in which the phosphate group carries no charge. With that dial on, the three groups join without any " +
    'resistance, the minus badge is gone from every group, the energy ladder is flat, there is no push-back at all, ' +
    'and letting the end group go gives out 0.3 kilojoules per mole instead of 30. The chain is a stick, not a ' +
    'coin. The charge is the spring: phosphate carries the energy because it is a crowd of negative charges, and ' +
    'that comes from being a non-metal oxide in water.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Phosphate carries no charge: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Phosphate carries no charge: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'go', label: 'Let the end group go' },
    { type: 'button', id: 'again', label: 'Build the chain again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new TailRig();
    this.mode = 'off';
    this._dialled = false;
    this._outKJ = -1;
    this._pop = -1;
    this._found = -1;
  }

  enter(stage) {
    const r = this._rig;
    r.reset();
    r.n = 3;
    r.target = 3;
    this._outKJ = -1;
    this._pop = -1;
    this._found = -1;
    // The setup beat already shows Kabir's world: the chain with no charge, a
    // flat Hill. The dial stays hidden until the learner has predicted.
    this.mode = 'on';
    this._dialled = false;
    this._rig.charged = false;
    if (stage === S_NAILS) this._rig.letGo();   // the nails beat replays the real fall
  }

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled(id) {
    if (this._rig.busy) return true;
    if (id === 'go') return this._rig.n < 3;
    if (id === 'again') return this._rig.n >= 3;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._rig.charged = id === 'off';
      this._rig.water = true;
      this._rig.n = 3;
      this._rig.target = 3;
      this._rig.landed = false;
      this._rig.phase = 'idle';
      this._outKJ = -1;
      this._pop = -1;
    } else if (id === 'go') {
      this._rig.letGo();
    } else if (id === 'again') {
      this._rig.target = 3;
      this._rig.push();
    }
    this.requestUiUpdate?.();
  }

  // -- Model -------------------------------------------------------------------------------------

  busy() { return this._rig.busy; }

  update(d) {
    const r = this._rig;
    r.step(d);
    if (r.justSettled) {
      r.justSettled = false;
      this._outKJ = released(3, r.water, r.charged);
      this._pop = 0;
      if (!r.log.some((e) => e.charged === r.charged)) r.log.push({ charged: r.charged, kj: this._outKJ });
      // The concept lands when both worlds have been measured.
      const real = r.log.find((e) => e.charged);
      const fake = r.log.find((e) => !e.charged);
      if (real && fake && this._found < 0) {
        this._found = 0;
        this.celebrate(W / 2 - 40, 300, 28);
      }
      this.requestUiUpdate?.();
    }
    if (this._pop >= 0 && this._pop < 0.6) this._pop += d;
    if (this._found >= 0 && this._found < 0.6) this._found += d;
  }

  // -- Paint -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, LAY.shelfY);
    const r = this._rig;
    const neutral = this.mode === 'on';
    drawStand(ctx, c, t);
    // The beaker keeps its water in Kabir's world. What the dial takes away is
    // the charge, not the water, so an empty beaker was claiming something the
    // what-if never said.
    drawBeaker(ctx, c, t, r.water, false);

    // the chain, huddling when there is no charge to push it apart
    const squeeze = neutral && r.n >= 2 ? -15 : 0;
    const cs = LAY.centres[r.n].map((x, i, a) => (a.length < 2 ? x : x + (i - (a.length - 1) / 2) * squeeze));
    for (let i = 0; i < cs.length; i++) {
      const strained = r.phase === 'push' ? r.strain : 0;
      drawPhosphate(ctx, c, cs[i], LAY.rodY, t, {
        charge: !neutral,
        strain: strained,
        mood: neutral ? 'happy' : (strained > 0.45 ? 'strain' : 'flat'),
      });
    }
    if (r.n > 1 && !neutral) {
      const k = Math.min(1, r.force() / 3.1) * 0.7;
      for (let i = 0; i < r.n - 1; i++) repulsion(ctx, c, cs[i], cs[i + 1], LAY.rodY, k, t);
    }
    // the group that let go, in the water
    if (r.phase === 'fall' || r.landed) {
      const x = r.phase === 'fall' ? r.fallX : LAY.land.x;
      // In Kabir's world the beaker is drawn empty, so the freed group rests on
      // the dry ledge below it, not floating inside a container the picture has
      // just said has no water.
      const rest = neutral ? LAY.land.yOff : LAY.land.yOn;
      const y = r.phase === 'fall' ? r.fallY : rest;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r.phase === 'fall' ? r.fallRot : 0);
      ctx.translate(-x, -y);
      drawPhosphate(ctx, c, x, y, t, { charge: !neutral, mood: 'happy' });
      ctx.restore();
      if (!neutral && r.phase !== 'fall') gripLinks(ctx, c, x, y, O_R + O_D - 4, t);
    }

    this._drawPanel(ctx, c, t);
    this._drawChips(ctx, c, t);
    if (this.stage === S_SETUP) {
      ctx.fillStyle = alpha(c.bgDeep, 0.55);
      ctx.fillRect(0, 0, W, H);
      drawKabir(ctx, c, 112, 404, 1.05, 'think', t);
      const p = popAt(this.age, 0.5);
      pill(ctx, c, "Kabir's rule: no charge at all", 340, 104, { bg: c.warning, size: 15, ...(p || {}) });
      const q = popAt(this.age, 1.1);
      pill(ctx, c, 'predict: still a stored fall?', 340, 146, { bg: c.accent, size: 15, ...(q || {}) });
    }
  }

  /** The energy column. Flat in Kabir's world, steep in the real one. */
  _drawPanel(ctx, c, t) {
    const r = this._rig;
    const neutral = this.mode === 'on';
    const p = drawPanel(ctx, c, neutral ? 'flat Hill' : 'energy', {
      titleBg: neutral ? c.warning : c.s3,
    });
    const ax = LAY.axis.x;
    const half = p.x + p.w - 14;
    const topY = kjY(neutral ? TAIL.NEUTRAL_U[3] : TAIL.U[3]);
    ctx.save();
    rr(ctx, ax + 4, topY - 16, p.x + p.w - 22 - (ax + 4), LAY.axis.zero - topY + 22, 9);
    ctx.fillStyle = mix(c.bgSurface, neutral ? c.warning : c.s3, 0.15);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(ax, LAY.axis.top - 16);
    ctx.lineTo(ax, LAY.axis.zero + 8);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (const kj of (neutral ? [0] : [0, TAIL.U[3]])) {
      const y = kjY(kj);
      if (kj !== 0) {
        ctx.beginPath();
        ctx.moveTo(ax - 4, y);
        ctx.lineTo(half, y);
        ctx.strokeStyle = alpha(c.stroke, 0.45);
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      pill(ctx, c, String(kj), ax - 14, y, { bg: kj === 0 ? c.labelMuted : c.s3, size: 14 });
    }
    const mY = kjY(stored(r.n, !neutral));
    rr(ctx, ax + 4, mY - 7, half - (ax + 4), 14, 7);
    ctx.fillStyle = r.n >= 2 && !neutral ? c.s3 : c.raised;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ax, mY, 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(neutral ? c.warning : c.s3, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ax, mY, 6, 0, Math.PI * 2);
    ctx.fillStyle = neutral ? c.warning : c.s3;
    ctx.fill();
    pill(ctx, c, `${fmtKJ(stored(r.n, !neutral))} kJ stored`, p.x + p.w / 2, p.y + p.h - 18, {
      bg: neutral ? c.warning : c.s3, size: 15,
    });

    if (this._outKJ >= 0) {
      // the same fall arrow as the other two scenes: from the height the full
      // chain sits at down to where the pieces end up, so its length is the kJ
      // printed beside it. Kabir's flat Hill gets the stub, which is the point.
      fallArrow(ctx, c, half - 26, neutral ? TAIL.NEUTRAL_U[3] : TAIL.U[3],
        neutral ? stored(2, false) : afterFall(r.water));
      const pop = popAt(this._pop, 0.1) || {};
      pill(ctx, c, `-${this._outKJ} kJ`, p.x + p.w - 12, p.y + 20, {
        bg: neutral ? c.warning : c.good, size: 15, align: 'right', ...pop,
      });
    }
  }

  /** Chips: the question, the dial prompt, the verdict and the two worlds. */
  _drawChips(ctx, c, t) {
    const r = this._rig;
    const neutral = this.mode === 'on';
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this.stage === S_SETUP) return;
    pill(ctx, c, neutral ? "Kabir's world" : 'the real phosphate', 240, 40, {
      bg: neutral ? c.warning : c.accent, size: 15,
    });
    if (this.stage === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 240, 128, { bg: c.accent, size: 15, ...pulse });
      } else if (r.n < 3) {
        pill(ctx, c, 'build the chain again', 240, 128, { bg: c.accent, size: 15, ...pulse });
      } else if (!r.landed) {
        pill(ctx, c, 'let the end group go', 240, 128, { bg: c.accent, size: 15, ...pulse });
      }
    }
    if (this._outKJ >= 0) {
      const pop = popAt(this._pop, 0) || {};
      const verdicts = neutral
        ? [{ text: 'a stick, not a coin', bg: c.warning, pop }, { text: 'the real one: 30 kJ', bg: c.bad, pop: popAt(this._pop, 0.25) }]
        : [{ text: 'a stored fall', bg: c.good, pop }];
      chainChips(ctx, c, verdicts, 250, 478, { size: 15, gap: 10 });
    }
    if (this.stage === S_NAILS) {
      const chips = [
        { text: 'the charge is the spring', bg: c.s1, at: 0.3, y: 78 },
        { text: 'crowded negatives', bg: c.s5, at: 0.7, y: 116 },
        { text: 'a non-metal oxide in water', bg: c.s2, at: 1.1, y: 154 },
      ];
      chips.forEach((o) => {
        const p = popAt(this.age, o.at);
        if (p) pill(ctx, c, o.text, 228, o.y, { bg: o.bg, size: 15, ...p });
      });
    }
  }
}
