/**
 * HammerScene-no-octet - blk-l02-01-01-s06 (what-if). Kabir's rule: any outer
 * count is equally low. Turn it on and the Hill loses its low place, so
 * sodium keeps its one outer electron, chlorine keeps its seven, no ions form,
 * no checkerboard forms, and the pickle jar is left holding sand-coloured
 * nothing. The same rule takes away the copper oxide, the rust and the water.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir's rule on the plate, the world's salt in Ajji's jar, and
 *             the question to commit to before the dial unlocks. Controls hidden.
 *   1 run   - the OFF/ON dial. ON: the arrow dies, no ion forms, the jar's
 *             crystals fade to sand, and the three things the octet makes go
 *             grey with a cross.
 *   2 nails - the Hill itself: with the octet a low place to fall into,
 *             without one a level plain. The lower-energy arrangement is what
 *             makes a giver and a taker.
 *
 * Canvas: a lever flipping, a charge dying mid-air, crystals fading to sand
 * and a Hill losing its dip are continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, mix, darken, lighten, ellipse, drawShelf } from '../shared/StoryKit.js';
import { drawHillBackdrop, arrow } from '../shared/HillKit.js';
import { atomCol } from '../shared/TugKit.js';
import {
  drawOctet, drawHill, drawHillBall, drawSandJar, drawThingTile, crossMark, easeOut,
} from './HammerKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const PLATE = { x: 84, y: 74, w: 512, h: 78 };
const BAND = { x: 84, y: 396, w: 512, h: 112 };
const HILL = { x: 150, y: 212, w: 380, h: 140 };
const JAR = { x: 100, y: 314 };
const NA = { x: 300, y: 240 }, CL = { x: 520, y: 240 };
const R0 = 18, DR = 26, E = 5;
const TILES = [
  { kind: 'oxide', name: 'copper oxide', gone: 'no copper oxide' },
  { kind: 'rust', name: 'rust', gone: 'no rust' },
  { kind: 'water', name: 'water', gone: 'no water' },
];

export class HammerSceneNoOctet extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's rule says any outer electron count is equally low. Our world: sodium's one outer electron goes to " +
    'chlorine, which has seven, so both reach eight, ions form, a checkerboard forms, and the pickle jar is full of ' +
    'salt. That same low place is what joins oxygen to hydrogen and what lets copper and iron take their oxygen, so ' +
    'the world has water, copper oxide and rust. Turn Kabir\'s rule on and nothing moves: sodium keeps its ' +
    'electron, chlorine keeps its seven, there are no ions and so no salt crystal, and the jar holds sand-coloured ' +
    'nothing. The Hill loses its low place, so there is nothing to fall into.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Any count equally low: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Any count equally low: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._oct = 1;
    this._dialled = false;
    this._cheerWait = 0;
  }

  enter(stage) {
    this.mode = 'off';
    this._oct = 1;
    this._dialled = false;
    this._cheerWait = 0;
    if (stage === S_NAILS) this._cheerIn(0.5);
  }

  isControlHidden() { return this.stage === S_SETUP; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      if (id === 'on' && this.stage === S_NAILS) this._cheerIn(0.4);
    }
    this.requestUiUpdate?.();
  }

  // A burst of confetti on the nails beat. The wait is counted down from the
  // beat's own age rather than from a wall-clock deadline, so a learner who sat
  // on the setup beat, or who mounted straight onto nails, gets the burst the
  // same half second after their own beat change.
  _cheerIn(after) {
    this._cheerWait = after;
  }

  update(d) {
    const tgt = this.mode === 'on' ? 0 : 1;
    if (this._oct !== tgt) {
      const step = d * 1.1;
      this._oct += Math.sign(tgt - this._oct) * Math.min(step, Math.abs(tgt - this._oct));
    }
    if (this._cheerWait > 0 && (this._cheerWait -= d) <= 0) {
      this._cheerWait = 0;
      this.celebrate(HILL.x + HILL.w / 2, 230, 28);
    }
  }

  busy() { return this._cheerWait > 0 || (this.mode === 'on' ? 0 : 1) !== this._oct; }

  get lent() { return this._oct > 0.85; }
  get flying() { return this._oct > 0.15 && !this.lent; }
  get rule() { return 1 - this._oct; }

  draw(ctx, c, t) {
    drawHillBackdrop(ctx, c, t);
    this._plate(ctx, c);
    if (this.stage === S_NAILS) this._nails(ctx, c);
    else this._world(ctx, c, t);
    this._band(ctx, c);
  }

  _card(ctx, c, box) {
    rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, box.x, box.y, box.w, box.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // -- Kabir's rule, as a plate with a lever -------------------------------------------------

  _plate(ctx, c) {
    const on = this.mode === 'on';
    this._card(ctx, c, PLATE);
    pill(ctx, c, "Kabir's rule", PLATE.x + 14, PLATE.y + 22, { bg: c.s4, size: 15, align: 'left' });
    pill(ctx, c, 'any count is equally low', PLATE.x + 148, PLATE.y + 22, {
      bg: c.labelMuted, size: 15, align: 'left',
    });
    // the second line answers the beat
    let txt = null, bg = c.accent;
    if (this.stage === S_SETUP) txt = 'predict: does sodium give its electron?';
    else if (this.rule > 0.5) { txt = 'nothing moved: no ions at all'; bg = c.bad; }
    else if (this._dialled) { txt = 'our world: the octet is a low place'; bg = c.good; }
    const q = popAt(this.age, 0.3);
    if (txt && q) pill(ctx, c, txt, PLATE.x + 14, PLATE.y + 56, { bg, size: 15, align: 'left', ...q });
    // the drawn lever
    const tx = PLATE.x + PLATE.w - 96, ty = PLATE.y + 16;
    rr(ctx, tx, ty, 66, 18, 9);
    ctx.fillStyle = mix(c.raised, c.labelMuted, 0.3);
    ctx.fill();
    const kx = tx + 9 + 48 * (1 - this._oct);
    ctx.beginPath();
    ctx.arc(kx, ty + 9, 12, 0, Math.PI * 2);
    ctx.fillStyle = darken(on ? c.s4 : c.accent, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(kx, ty + 7, 12, 0, Math.PI * 2);
    ctx.fillStyle = on ? c.s4 : c.accent;
    ctx.fill();
    ellipse(ctx, kx - 4, ty + 3, 4, 2.4, -0.5);
    ctx.fillStyle = lighten(on ? c.s4 : c.accent, 0.5);
    ctx.fill();
    pill(ctx, c, on ? 'rule ON' : 'rule OFF', tx + 33, ty + 36, { bg: on ? c.s4 : c.accent, size: 13 });
  }

  // -- the world, with and without the octet --------------------------------------------------

  _world(ctx, c, t) {
    drawShelf(ctx, c, 40, 620, 300);
    drawSandJar(ctx, c, JAR.x, JAR.y, this._oct);
    pill(ctx, c, this.rule > 0.5 ? 'sand-coloured nothing' : 'the pickle jar: salt', JAR.x, JAR.y + 30, {
      bg: this.rule > 0.5 ? c.labelMuted : c.glass, size: 14,
    });
    this._pair(ctx, c, t);
  }

  /** The two atoms and the hop between them: alive, dying, or dead. */
  _pair(ctx, c, t) {
    const a = NA.x + R0 + 2 * DR, b = CL.x - R0 - 2 * DR;
    const y = NA.y;
    if (this.rule > 0.5) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = alpha(c.labelMuted, 0.7);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(a, y);
      ctx.lineTo(b, y);
      ctx.stroke();
      ctx.restore();
      crossMark(ctx, c, (a + b) / 2, y, 11, c.bad);
    } else {
      arrow(ctx, a, y, b, y, c.warning, 4);
      if (this.lent) {
        ctx.beginPath();
        ctx.arc(b - 12, y, 6, 0, Math.PI * 2);
        ctx.fillStyle = c.warning;
        ctx.fill();
      }
    }
    if (this.flying) {
      const x = a + (b - a) * (1 - easeOut(this._oct));
      ctx.beginPath();
      ctx.arc(x, y - 22 * Math.sin(Math.PI * (1 - this._oct)), 6, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
    }
    drawOctet(ctx, c, 'Na', NA.x, NA.y, {
      shells: this.lent ? [2, 8] : [2, 8, 1], r0: R0, dr: DR, e: E, t,
      ring: this.lent ? 1 : 0, lone: !this.lent, eight: false, label: 'sodium',
    });
    drawOctet(ctx, c, 'Cl', CL.x, CL.y, {
      shells: this.lent ? [2, 8, 8] : [2, 8, 7], r0: R0, dr: DR, e: E, t,
      phase: this.lent ? 0 : 0.9, ring: this.lent ? 1 : 0, eight: false, label: 'chlorine',
    });
  }

  // -- the nails: the Hill itself ----------------------------------------------------------------

  _nails(ctx, c) {
    const on = this.mode === 'on';
    const k = easeOut(Math.min(1, this.age / 0.8));
    const dip = 116 * this._oct * k;
    const y = drawHill(ctx, c, HILL, dip, { col: on ? c.labelMuted : c.s3, plain: dip > 14 });
    if (k > 0.75) {
      const bx = HILL.x + HILL.w / 2;
      const col1 = on ? mix(atomCol(c, 'Na'), c.labelMuted, 0.6) : atomCol(c, 'Na');
      const col2 = on ? mix(atomCol(c, 'Cl'), c.labelMuted, 0.6) : atomCol(c, 'Cl');
      drawHillBall(ctx, c, bx - 44, y(bx - 44) - 21, 21, col1, on ? null : 'sodium');
      drawHillBall(ctx, c, bx + 44, y(bx + 44) - 22, 22, col2, on ? null : 'chlorine');
    }
    pill(ctx, c, on ? 'a level plain: nothing to fall into' : 'eight: a very low place',
      HILL.x + HILL.w / 2, HILL.y + HILL.h + 18, { bg: on ? c.bad : c.s3, size: 16 });
  }

  // -- the band under: the three things the octet makes, or the takeaway ---------------------------

  _band(ctx, c) {
    this._card(ctx, c, BAND);
    if (this.stage !== S_NAILS) {
      TILES.forEach((tl, i) => {
        const x = 190 + i * 150;
        const gone = this.rule > 0.5;
        drawThingTile(ctx, c, tl.kind, x, BAND.y + 44, this.rule);
        if (gone) crossMark(ctx, c, x + 38, BAND.y + 22, 10, c.bad);
        const q = popAt(this.age, 0.15 + i * 0.2);
        if (!q) return;
        pill(ctx, c, gone ? tl.gone : tl.name, x, BAND.y + 92, {
          bg: gone ? c.labelMuted : tl.kind === 'water' ? c.water : c.s8, size: 14, ...q,
        });
      });
      return;
    }
    const on = this.mode === 'on';
    const rows = [
      [['lower energy makes a giver and a taker', c.good]],
      [[on ? 'no low place: nothing to fall into' : 'a full outer shell of eight', on ? c.bad : c.s3]],
    ];
    rows.forEach((chips, i) => {
      const q = popAt(this.age, 0.2 + i * 0.3);
      if (!q) return;
      let px = BAND.x + 16;
      for (const [txt, col] of chips) {
        px += pill(ctx, c, txt, px, BAND.y + 34 + i * 46, { bg: col, size: 15, align: 'left', ...q }).w + 8;
      }
    });
  }
}
