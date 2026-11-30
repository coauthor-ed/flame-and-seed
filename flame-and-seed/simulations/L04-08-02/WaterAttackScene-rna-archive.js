/**
 * WaterAttackSceneRnaArchive - blk-l04-08-02-s06 (what-if). Kabir's RNA-archive
 * seed: a dry moong seed in a steel dabba, its master copy magnified above, and
 * a dry-season clock that runs 120 days in five seconds. Turn the dial and the
 * world changes: an RNA master copy comes apart even dry, and by winter the
 * seed in the dabba is dead. With DNA it waits the season out and sprouts.
 *
 * Beats (splitSteps() counts 3):
 *   0 setup  - the Lens card, then the seed, its master copy, and "predict: how
 *              long does it last?". Every control is hidden, so the learner
 *              must commit first. The Lens card is what says the two half-lives
 *              on this canvas are the model's own numbers.
 *   1 run    - the dial appears. Turning it starts the season; the tape above
 *              opens its gaps and the seed either sprouts or does not.
 *   2 nails  - the result stays, with the two half-lives side by side.
 *
 * Canvas: the season clock running, the master copy coming apart and the shoot
 * coming out of the seed are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, rr, ellipse, mix, lighten, darken, leader, sparkle, drawClockIcon } from '../shared/StoryKit.js';
import {
  LINKS, DRAWN, Tape, SEED_HALF_H, SEED_HALF_CHIP, SEASON_DAYS, SEASON_S, ATTACK_KEY, SAFE_KEY,
  seedBreaksPerThousand, dayStr, strandCol, drawTape, drawDabba, drawSeed, drawDeadEyes,
  rule, cardText,
} from './TapeKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The season runs to u = 1; u = 1 .. 1.25 is the rains, and the seed's one chance. */
const SPROUT_AT = 1.25;
const CUT_AT = 200;             // links cut per 1000 that counts as "in pieces"

const LAY = {
  master: { x: 20, y: 30, w: 640, h: 120 },
  tape: { x: 40, w: 566, dy: 88 },
  dabba: { x: 150, y: 330, r: 92 },
  season: { x: 254, y: 184, w: 406, h: 250 },
  shelfY: 442,
  stripY: 486,
};

export class WaterAttackSceneRnaArchive extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only the season moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_SETUP;  // the two half-lives are this scene's own numbers
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A dry moong seed in a steel dabba, with its master copy magnified above it and a dry-season clock that ' +
    'runs one hundred and twenty days in about five seconds. Predict first how long the instructions last. ' +
    'Then turn the dial. With the master copy made of RNA, even dry the extra hydroxyls cut the backbone: ' +
    'by the end of the season six hundred links in a thousand are cut, the master copy is in pieces, and the ' +
    'seed in the dabba never sprouts. With the master copy made of DNA, not one link in a thousand is cut, ' +
    'the tape is whole, and the seed puts out a root and a shoot. The tape that lasts has to be DNA: a link ' +
    'in RNA gives out in ninety days, a link in DNA in ninety-two thousand years, and those two half-lives ' +
    'are numbers this scene chose for itself.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Master copy is RNA: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Master copy is RNA: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._tape = new Tape('dna');
    this.mode = 'off';
    this._dialled = false;
    this._seasonU = -1;        // -1 not started, 0..1 the season, 1..1.25 the rains
    this._sprouted = false;
    this._cheered = false;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    if (stage === S_SETUP) { this._seasonU = -1; this._dialled = false; }
    if (stage === S_RUN) { this._seasonU = -1; this._dialled = false; }
    if (stage === S_NAILS && this._seasonU < 0) { this._seasonU = SPROUT_AT; this._dialled = true; }
    this._cheered = false;
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }   // the prediction comes first
  isControlDisabled() { return this.busy(); }
  getControlValue() { return undefined; }

  // -- Lens: the two half-lives on this canvas are the model's, not a table's ------

  lensRows(c) {
    return [
      {
        icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: "half-lives are the scene's own",
        sub: 'model numbers, not measurements',
      },
      {
        icon: (g, x, y) => {
          for (const s of [-1, 1]) {
            rr(g, x + s * 9 - 4, y - 11, 8, 22, 3);
            g.fillStyle = s < 0 ? c.s4 : c.s7;
            g.fill();
          }
          g.fillStyle = c.warning;
          g.fillRect(x - 1.5, y - 13, 3, 5);
          g.fillRect(x - 1.5, y + 8, 3, 5);
        },
        text: `1 gap on the tape = ${LINKS / DRAWN} cuts`,
        sub: 'the tape draws 40 of the 1000 links',
      },
      {
        icon: (g, x, y) => {
          ellipse(g, x, y + 1, 11, 8, -0.35);
          g.fillStyle = c.s6;
          g.fill();
          ellipse(g, x - 3, y - 1, 5, 3, -0.5);
          g.fillStyle = lighten(c.s6, 0.45);
          g.fill();
        },
        text: 'a dry seed, 25 °C, 120 days',
        sub: 'the clock above runs that season',
      },
    ];
  }

  onControlChange(id) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') this._setMode(id);
    this.requestUiUpdate?.();
  }

  _setMode(id) {
    this.mode = id;
    this._dialled = true;
    this._tape.kind = id === 'on' ? 'rna' : 'dna';
    this._tape.reset();
    this._seasonU = 0;
    this._sprouted = false;
  }

  // -- Pointer: a tap on the seed is a tap on the dial --------------------------------

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    const d = LAY.dabba;
    if (Math.hypot((p.x - d.x) / 1.35, (p.y - d.y) / 1.2) > d.r) return;
    this._setMode(this.mode === 'on' ? 'off' : 'on');
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    if (this._seasonU < 0 || this._seasonU >= SPROUT_AT) return;
    const before = this._seasonU;
    this._seasonU = Math.min(SPROUT_AT, this._seasonU + d / SEASON_S);
    this._tape.elapsed = this._days() * 24;
    if (before < 1 && this._seasonU >= 1 && this._survives()) {
      this._sprouted = true;
      if (!this._cheered) {
        this._cheered = true;
        this.celebrate(LAY.dabba.x, LAY.dabba.y - 40, 28);
      }
    }
  }

  busy() { return this._seasonU >= 0 && this._seasonU < SPROUT_AT; }

  _seasonU_() { return this._seasonU < 0 ? 0 : this._seasonU; }

  /** Days into the dry season, 0 to SEASON_DAYS. */
  _days() { return SEASON_DAYS * Math.min(1, Math.max(0, this._seasonU_())); }

  /** How far the shoot has come out, 0 to 1. */
  _sprout() { return Math.max(0, Math.min(1, (this._seasonU_() - 1) / 0.25)); }

  _cuts() { return this._tape.cutsFor(SEED_HALF_H[this._tape.kind]); }

  _count() { return seedBreaksPerThousand(this._tape.kind, this._days() * 24); }

  _survives() { return this._count() < CUT_AT; }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._master(ctx, c);
    this._dabbaScene(ctx, c, t);
    this._season(ctx, c);
    drawShelf(ctx, c, 8, 672, LAY.shelfY);
    this._strip(ctx, c, t);
  }

  /** The magnified master copy, which is the whole point of the scene. */
  _master(ctx, c) {
    const k = LAY.master;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    const col = strandCol(c, this._tape.kind);
    const n = this._count();
    let px = k.x + 14;
    px += pill(ctx, c, "the seed's master copy", px, k.y + 22, { bg: col, size: 15, align: 'left' }).w + 10;
    px += pill(ctx, c, 'dry, 25 \u00b0C', px, k.y + 22, {
      bg: c.labelMuted, size: 14, align: 'left', ink: c.bgDeep,
    }).w + 10;
    pill(ctx, c, n >= CUT_AT ? 'in pieces' : n > 0 ? 'a few cuts' : 'one piece', px, k.y + 22, {
      bg: n >= CUT_AT ? c[ATTACK_KEY] : n > 0 ? c.warning : c[SAFE_KEY], size: 15, align: 'left',
    });
    pill(ctx, c, n === 1 ? '1 link cut' : `${n} links cut`, k.x + k.w - 14, k.y + 22, {
      bg: n >= CUT_AT ? c[ATTACK_KEY] : n > 0 ? c.warning : c[SAFE_KEY], size: 15, align: 'right',
    });
    drawTape(ctx, c, {
      x: LAY.tape.x, y: k.y + LAY.tape.dy, w: LAY.tape.w, col, cuts: this._cuts(), beadH: 15,
    });
  }

  /** The dabba, the seeds in it, and the leader up to the magnified copy. */
  _dabbaScene(ctx, c, t) {
    const d = LAY.dabba;
    drawDabba(ctx, c, d.x, d.y, d.r);
    const spots = [[-48, -20, 0.4], [34, -34, -0.9], [56, 26, 2.1], [-40, 42, 1.2], [-2, -4, 0.15]];
    const sprout = this._sprout();
    const alive = this._survives();
    spots.forEach(([dx, dy, ang], i) => {
      // Only the hero seed puts out a shoot: one seed has to make the point,
      // and five sprouts in a bowl is a mess of leaves.
      const hero = i === 4;
      const s = (hero ? 1.9 : 1.35) * (1 + (hero ? sprout * 0.22 : 0));
      const x = d.x + dx * 1.05, y = d.y + dy * 1.1;
      // A seed whose master copy fell apart is a dead seed: the pale, spoiled
      // coat the course already uses for a seed that will never sprout.
      drawSeed(ctx, c, x, y, s, t, {
        ang,
        boiled: !alive,
        shoot: alive && hero ? sprout : 0,
        root: alive && hero ? sprout * 0.3 : 0,
        glow: alive && hero && sprout > 0.1,
      });
      if (hero) {
        // A face, so the seed reads as the thing being argued about.
        const fr = 13 * s;
        if (alive && sprout > 0.05) {
          for (const g of [-1, 1]) {
            ellipse(ctx, x + g * fr * 0.4, y - fr * 0.2, 2.6, 3.2);
            ctx.fillStyle = darken(c.bgDeep, 0.1);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(x, y + fr * 0.34, fr * 0.28, 0.12 * Math.PI, 0.88 * Math.PI);
          ctx.strokeStyle = darken(c.bgDeep, 0.1);
          ctx.lineWidth = 2.5;
          ctx.lineCap = 'round';
          ctx.stroke();
        } else if (!alive && this._seasonU_() > 0.35) {
          drawDeadEyes(ctx, c, x, y, fr);
        }
      }
    });
    if (alive && sprout > 0.02) {
      for (let i = 0; i < 3; i++) {
        sparkle(ctx, d.x + (i - 1) * 52, d.y - 78 - sprout * 12, 7, c.good);
      }
    }
    leader(ctx, 140, LAY.master.y + LAY.master.h + 2, 148, d.y - d.r - 2, c.s5, 0.75);
  }

  /** The dry season: the clock, its track, and the two things that follow from it. */
  _season(ctx, c) {
    const k = LAY.season;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'the dry season', k.x + 14, k.y + 22, { bg: c.accent, size: 15, align: 'left' });
    const u = this._seasonU_();
    pill(ctx, c, this._seasonU < 0 ? 'not run' : dayStr(this._days() * 24), k.x + k.w / 2, k.y + 68, {
      bg: c.warning, size: 22, display: true,
    });
    // The track, with the three season marks the slide's "by winter" needs.
    const tx = k.x + 14, tw = k.w - 28, ty = k.y + 94, th = 16;
    rr(ctx, tx, ty, tw, th, 8);
    ctx.fillStyle = darken(c.bgDeep, 0.15);
    ctx.fill();
    rr(ctx, tx, ty, Math.max(8, tw * Math.min(1, u)), th, 8);
    ctx.fillStyle = u >= 1 ? mix(c.warning, c.s6, 0.5) : c.warning;
    ctx.fill();
    rr(ctx, tx, ty, Math.max(8, tw * Math.min(1, u)), 5, 3);
    ctx.fillStyle = lighten(c.warning, 0.4);
    ctx.fill();
    cardText(ctx, c, tx, ty + 32, 'summer', { size: 14, col: c.labelMuted });
    cardText(ctx, c, tx + tw / 2, ty + 32, 'the dry season', { size: 14, align: 'center', col: c.labelMuted });
    cardText(ctx, c, tx + tw, ty + 32, 'winter', { size: 14, align: 'right', col: c.labelMuted });
    rule(ctx, c, k.x + 14, k.x + k.w - 14, ty + 52);

    if (u <= 0) {
      cardText(ctx, c, k.x + k.w / 2, ty + 88, 'nothing has happened yet', { size: 15, align: 'center', col: c.labelMuted });
      return;
    }
    const alive = this._survives();
    const n = this._count();
    pill(ctx, c, alive ? 'master copy: whole' : 'master copy: in pieces', k.x + k.w / 2, ty + 76, {
      bg: alive ? c[SAFE_KEY] : c[ATTACK_KEY], size: 15, ...(popAt(this._seasonU_(), 0.25) || {}),
    });
    pill(ctx, c, alive ? 'the seed: sprouts' : 'the seed: never sprouts', k.x + k.w / 2, ty + 108, {
      bg: alive ? c[SAFE_KEY] : c[ATTACK_KEY], size: 15, ...(popAt(this._seasonU_, 1.0) || {}),
    });
    cardText(ctx, c, k.x + k.w / 2, ty + 140, `this scene's half-life: ${SEED_HALF_CHIP[this._tape.kind]}`, {
      size: 14, align: 'center', col: c.labelMuted,
    });
  }

  /** The one line under the bench: the question, the nudge, or the verdict. */
  _strip(ctx, c, t) {
    const y = LAY.stripY;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: how long does it last?', 340, y, { bg: c.warning, size: 16 });
      return;
    }
    if (this.stage === S_NAILS) {
      pill(ctx, c, `RNA: ${SEED_HALF_CHIP.rna}`, 200, y, { bg: c[ATTACK_KEY], size: 15 });
      pill(ctx, c, 'the archive', 350, y, { bg: c.warning, size: 15 });
      pill(ctx, c, `DNA: ${SEED_HALF_CHIP.dna}`, 520, y, { bg: c[SAFE_KEY], size: 15 });
      return;
    }
    if (!this._dialled || this._seasonU < 0) {
      pill(ctx, c, 'turn the dial', 340, y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this._survives()) {
      const q = popAt(this._seasonU_, 1.0);
      pill(ctx, c, 'a seed can wait years', 340, y, { bg: c[SAFE_KEY], size: 16, ...(q || {}) });
    } else {
      const q = popAt(this._seasonU_, 0.5);
      pill(ctx, c, 'every real seed: DNA', 340, y, { bg: c[ATTACK_KEY], size: 16, ...(q || {}) });
    }
  }
}
