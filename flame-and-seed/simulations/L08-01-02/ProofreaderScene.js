/**
 * ProofreaderScene - blk-l08-01-02-s02 (observe). Be the check the copier cannot
 * be: copy a stretch of the unzipped template, feel each wrong pair as a bulge
 * or a pinch, turn the copier's speed up until the bulges start getting past,
 * copy a thousand letters, and walk the repair patrol along the finished helix.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - the unzipped helix from VIII.1 L01, the copier as a hand-shaped
 *              enzyme, letters drifting in by diffusion, speed a hundred times
 *              slower, and the wrong pairs on screen magnified.
 *   1 Copy   - the learner's own "Copy a stretch". Each letter drifts in from
 *              the pool, pairs with the template and joins the growing strand.
 *              The scripted wrong pair bulges, the copier feels it, backs up
 *              one letter, clips the wrong letter out with its second pocket and
 *              adds again. The record card counts the stretch.
 *   2 Faster - the speed dial appears: four speeds, the same twelve letters and
 *              the same wrong pairs, only the dial different. At flat out the
 *              window for feeling is too short and the bulge gets past.
 *   3 Crew   - "Copy a thousand letters" runs a thousand letters past in about
 *              nine seconds, the two rails zip back up into the finished helix,
 *              and "Send the patrol" walks a repair enzyme along it: it stops at
 *              each survivor, cuts the wrong letter out, reads the old strand
 *              and refills the right one.
 *
 * Canvas: the strand slides left under a copier locked to its active site, the
 * letters drift in and fly out, the rails zip and the patrol walks. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawShelf, drawCard, pill, popAt, font,
  alpha, mix, sparkle, rr,
} from '../shared/StoryKit.js';
import {
  LAY, SPEEDS, RUN_LETTERS, SLIP_EVERY,
  Copier, Patrol, drawRails, drawPairs, drawDuplex, drawCopier, drawGrip, drawSupply, drawFlight,
  drawPatrol, drawBaseToken, drawEmptyToken, mark, slotX, chainChips, rail, railCol,
  slipAt, tmplAt, partnerOf, wrongLetter,
  uOf, oneIn, count, genomeLeft, genomeAfterCrew, leftRate, afterCrewRate,
  caughtLabel, catchRate,
} from './ProofreaderKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_COPY = 1, S_FAST = 2, S_CREW = 3;

const SPEED_OPTIONS = SPEEDS.map((s) => ({ value: s.key, label: s.label }));
const PRE = 11;                      // letters already copied when a stretch opens, so the
                                      // strand reads as one in progress, not an empty rail pair
const CREW_SPOTS = [4, 9];            // the two survivors the patrol finds, magnified
const ZIP_S = 0.9;
const REFILL_S = 0.35;
const VERDICT_S = 2.4;
const OUGH_S = 0.5;
// Only the slow end of the dial is a rate the slide gives. Every other setting is
// this scene's own interpolation between the ends, so the readouts that print a
// speed-dependent rate carry the note next to the number.
const DIAL_NOTE = "the rest of the dial is the sim's own";

export class ProofreaderScene extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A DNA template strand unzipped into two rails, with a hand-shaped copier enzyme walking along it and adding ' +
    'the pairing letter one at a time, each new letter drifting in from a pool. Watch a stretch: a wrong letter ' +
    'makes the pair bulge, the copier feels it, backs up one letter, clips the wrong one out with a second ' +
    'pocket and adds the right one again. Turn the speed up and the bulge starts getting past, so more mistakes ' +
    'survive. Copy a thousand letters with no misses, then send the repair patrol along the finished helix: it ' +
    'stops at each survivor, cuts out the wrong letter and refills it, taking the rate from one in ten million ' +
    'to one in a billion, which over three billion letters is three mistakes per copy.';

  static CONTROLS = [
    { type: 'button', id: 'copy', label: 'Copy a stretch' },
    { type: 'select', id: 'speed', label: 'Copy speed:', options: SPEED_OPTIONS },
    { type: 'button', id: 'thousand', label: 'Copy a thousand' },
    { type: 'button', id: 'patrol', label: 'Send the patrol' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new Copier();
    this._crew = new Patrol();
    this._speed = 'slow';
    this._marks = [];          // one entry per scripted wrong pair, in order
    this._endAge = -1;         // seconds since the run finished
    this._zipT = -1;
    this._survivors = new Set();
    this._fixed = new Set();
    this._cutFly = [];
    this._refillSlot = -1;
    this._refillT = -1;
    this._jaw = 0;
    this._verdictAge = -1;
    this._thou = false;
    this._crewOn = false;
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    this._marks = [];
    this._endAge = -1;
    this._verdictAge = -1;
    this._cutFly = [];
    this._refillSlot = -1;
    this._refillT = -1;
    this._zipT = -1;
    this._jaw = 0;
    if (stage === S_LENS) return;
    if (stage === S_CREW) { this._resetHelix(); return; }
    this._rig.reset({ total: PRE + RUN_LETTERS, speed: this._speed, pre: PRE });
  }

  /** Beat 3's own state: a thousand letters waiting to be copied. */
  _resetHelix() {
    this._thou = false;
    this._crewOn = false;
    this._survivors = new Set();
    this._fixed = new Set();
    this._crew.reset(CREW_SPOTS);
    this._rig.reset({ total: PRE + 1000, speed: this._speed, compress: true, pre: PRE });
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_COPY) return id !== 'copy';
    if (this.stage === S_FAST) return id === 'thousand' || id === 'patrol';
    return id === 'copy';
  }

  isControlDisabled(id) {
    if (this._rig.busy) return true;
    if (id === 'patrol') return !this._thou || this._zipT >= 0 || this._crewOn;
    return false;
  }

  getControlValue(id) { return id === 'speed' ? this._speed : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'speed') {
      this._speed = value;
      this._restart();
      if (this.stage === S_CREW) this._resetHelix();
    } else if (id === 'copy') {
      this._restart();
    } else if (id === 'thousand') {
      this._rig.reset({ total: PRE + 1000, speed: this._speed, compress: true, pre: PRE });
      this._rig.start();
    } else if (id === 'patrol') {
      this._crewOn = true;
      this._crew.start();
    }
    this.requestUiUpdate?.();
  }

  /** Put the stretch back to its first column and start it running. */
  _restart() {
    this._marks = [];
    this._endAge = -1;
    this._rig.reset({ total: PRE + RUN_LETTERS, speed: this._speed, pre: PRE });
    this._rig.start();
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    const ev = this._rig.step(d);
    if (ev === 'ouch' || ev === 'miss') this._marks.push(ev === 'ouch');
    if (ev === 'done') {
      this._endAge = 0;
      if (this.stage === S_CREW) { this._thou = true; this._openHelix(); }
      this.requestUiUpdate?.();
    }
    if (this._endAge >= 0) { this._endAge += d; if (this._endAge > 3) this._endAge = 3; }

    if (this._zipT >= 0) {
      this._zipT += d;
      if (this._zipT >= ZIP_S) { this._zipT = -1; this.requestUiUpdate?.(); }
    }
    const cev = this._crew.step(d);
    if (cev === 'cut') this._onCut();
    if (cev === 'done' && this._verdictAge < 0) this._onVerdict();
    if (this._refillT >= 0) { this._refillT += d; if (this._refillT > REFILL_S) this._refillT = -1; }
    for (const f of this._cutFly) { f.x += f.vx * d; f.y += f.vy * d; f.life += d; }
    this._cutFly = this._cutFly.filter((f) => f.life < 1.1);
    const jawWant = (this._crew.at >= 0 || (this._crew.cutAge >= 0 && this._crew.cutAge < 0.4)) ? 1 : 0;
    if (Math.abs(jawWant - this._jaw) < 0.01) this._jaw = jawWant;
    else this._jaw += (jawWant - this._jaw) * Math.min(1, d * 9);
    if (this._verdictAge >= 0) { this._verdictAge += d; if (this._verdictAge > VERDICT_S) this._verdictAge = VERDICT_S; }
  }

  /** A thousand copied and nothing slipped past: zip the rails up and show the genome's haul. */
  _openHelix() {
    this._survivors = new Set(CREW_SPOTS);
    this._fixed = new Set();
    this._crew.reset(CREW_SPOTS);
    this._zipT = 0;
  }

  _onCut() {
    const s = this._crew.fixed[this._crew.fixed.length - 1];
    this._fixed.add(s);
    this._cutFly.push({
      x: slotX(s), y: LAY.zBot, vx: 62, vy: 118, life: 0,
      letter: wrongLetter(s, partnerOf(tmplAt(s))),
    });
    this._refillSlot = s;
    this._refillT = 0;
    this.requestUiUpdate?.();
  }

  _onVerdict() {
    this._verdictAge = 0;
    this.celebrate(W / 2, 236, 30);
    this.requestUiUpdate?.();
  }

  busy() {
    if (this._rig.busy || this._crew.busy) return true;
    if (this._zipT >= 0) return true;
    if (this._refillT >= 0) return true;
    if (this._verdictAge >= 0 && this._verdictAge < VERDICT_S) return true;
    if (this._endAge >= 0 && this._endAge < 0.6) return true;
    return false;
  }

  // -- The Lens card ---------------------------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 17, y - 12); g.lineTo(x - 11, y + 12);
          g.moveTo(x + 17, y - 12); g.lineTo(x + 11, y + 12);
          g.strokeStyle = alpha(c.s1, 0.9); g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
          for (const k of [0, 1, 2]) {
            g.beginPath();
            g.moveTo(x - 13 + k * 2, y - 7 + k * 7); g.lineTo(x + 13 - k * 2, y - 7 + k * 7);
            g.strokeStyle = alpha(c.warning, 0.85); g.lineWidth = 2.5; g.stroke();
          }
        },
        text: 'the unzipped helix, opened for copying',
        sub: 'two rails, not a twisted rope',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 3, 11, 0, Math.PI * 2);
          g.fillStyle = mix(c.s5, c.bgDeep, 0.35); g.fill();
          g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2);
          g.fillStyle = c.s5; g.fill();
          g.beginPath();
          g.moveTo(x - 9, y + 5); g.lineTo(x - 7, y + 17); g.lineTo(x - 2, y + 5);
          g.closePath(); g.fillStyle = c.s5; g.fill();
        },
        text: 'the copier is hand-shaped',
        sub: 'close to its real shape',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y); g.lineTo(x + 9, y - 5);
          g.stroke();
        },
        text: 'speed: 100\u00d7 slower',
        sub: `wrong pairs drawn 1 in ${SLIP_EVERY}`,
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y + 5, 12, Math.PI, 0);
          g.strokeStyle = c.s1; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
          g.beginPath();
          g.moveTo(x, y + 5); g.lineTo(x + 7, y - 3);
          g.strokeStyle = alpha(c.s1, 0.9); g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
          g.beginPath(); g.arc(x, y + 5, 2.5, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
        },
        text: 'the rate on the dial',
        sub: 'real at one setting only',
      },
    ];
  }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LENS) { this._drawLensBackdrop(ctx, c, t); return; }
    if (this.stage === S_CREW) { this._drawCrew(ctx, c, t); return; }
    this._drawCopy(ctx, c, t);
  }

  // The Lens card fills the middle of the frame, so the backdrop picture lives
  // under it: two short rails with their letters, clear of the card's foot.
  _drawLensBackdrop(ctx, c, t) {
    drawShelf(ctx, c, 40, 640, 500);
    const rc = railCol(c);
    rail(ctx, c, 150, 530, 396, rc);
    rail(ctx, c, 150, 530, 444, rc);
    const letters = 'ATGCCGTA';
    for (let i = 0; i < letters.length; i++) {
      const x = 172 + i * 46;
      drawBaseToken(ctx, c, letters[i], x, 396, 16, t, {});
      drawBaseToken(ctx, c, partnerOf(letters[i]), x, 444, 16, t, {});
      ctx.beginPath();
      ctx.setLineDash([4, 5]);
      ctx.moveTo(x, 412); ctx.lineTo(x, 428);
      ctx.strokeStyle = alpha(c.warning, 0.8); ctx.lineWidth = 3; ctx.stroke();
      ctx.setLineDash([]);
    }
    const q = popAt(this.age, 0.2);
    pill(ctx, c, 'the helix, unzipped', 340, 478, { bg: c.s5, size: 15, ...(q || { scale: 0.7 }) });
  }

  // -- Beats 1 and 2: the copying rig ------------------------------------------------------------

  _drawCopy(ctx, c, t) {
    pill(ctx, c, 'the copier', 16, LAY.yHead, { bg: c.s5, size: 15, align: 'left' });
    const lbl = this._rig.phaseLabel();
    let col = c.accent;
    if (lbl === 'straight' || lbl === 'stretch done') col = c.good;
    if (lbl === 'bulge' || lbl === 'pinch' || lbl === 'clips it out' || lbl === 'backs up one') col = c.warning;
    pill(ctx, c, lbl, 664, LAY.yHead, { bg: col, size: 15, align: 'right' });

    drawRails(ctx, c, {});
    drawSupply(ctx, c, t, { flyingLetter: this._rig.flight?.letter ?? null });
    pill(ctx, c, 'free letters', 300, LAY.poolY, { bg: c.bgSurface, ink: c.label, size: 14, align: 'left' });
    if (this.stage === S_FAST) {
      pill(ctx, c, `wrong pairs drawn 1 in ${SLIP_EVERY}`, 400, LAY.yTop - 40, { bg: c.labelMuted, size: 14 });
    }
    const pose = this._rig.pose();
    const cx = drawCopier(ctx, c, this._rig.frontX, {
      t, grip: pose.grip, clip: pose.clip, mood: this._rig.faceMood(), work: this._rig.work,
    });
    drawPairs(ctx, c, this._rig, t, {});
    if (this._rig.flight) {
      drawFlight(ctx, c, t, {
        letter: this._rig.flight.letter, u: this._rig.flight.u,
        x0: this._rig.flight.x0, y0: this._rig.flight.y0,
        x1: this._rig.frontX, y1: LAY.yBot,
      });
    }
    drawGrip(ctx, c, cx);
    this._aftermath(ctx, c, t);
    this._recordCard(ctx, c);
    this._rateCard(ctx, c);
    this._copyFoot(ctx, c, t);
  }

  /** The clipped letter flying out, and the ring that pings when a bulge is felt. */
  _aftermath(ctx, c, t) {
    for (const f of this._rig.fly) {
      ctx.save();
      ctx.globalAlpha *= Math.max(0, 1 - f.life / 1.1);
      drawBaseToken(ctx, c, f.letter, f.x, f.y, 15, t, {});
      ctx.restore();
    }
    if (this._rig.lockFlash >= 0 && this._rig.lockFlash < 0.45) {
      const u = 1 - this._rig.lockFlash / 0.45;
      sparkle(ctx, this._rig.frontX, (LAY.yTop + LAY.yBot) / 2, 9 + 16 * u, c.good);
    }
    if (this._rig.shake >= 0 && this._rig.shake < OUGH_S) {
      const u = this._rig.shake / OUGH_S;
      ctx.save();
      ctx.globalAlpha *= 1 - u;
      ctx.beginPath();
      ctx.arc(this._rig.frontX, LAY.yBot, LAY.r + 6 + 16 * u, 0, Math.PI * 2);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }

  /** The stretch's record: one pip per letter, one mark per scripted wrong pair. */
  _recordCard(ctx, c) {
    const { x, y, w } = LAY.cardA;
    drawCard(ctx, c, x, y, w, LAY.cardA.h);
    pill(ctx, c, 'your stretch', x + 16, y + 24, { bg: c.labelMuted, size: 14, align: 'left' });
    const n = RUN_LETTERS;
    for (let i = 0; i < n; i++) {
      const px = x + 22 + i * ((w - 44) / (n - 1));
      const py = y + 58;
      const lit = this._rig.k > PRE + i;
      ctx.beginPath();
      ctx.arc(px, py + 2, 7, 0, Math.PI * 2);
      ctx.fillStyle = lit ? mix(c.s1, c.bgDeep, 0.45) : mix(c.bgSurface, c.labelMuted, 0.35);
      ctx.fill();
      if (lit) {
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fillStyle = c.s1;
        ctx.fill();
      }
    }
    const slips = [];
    for (let i = PRE; i < PRE + n; i++) if (slipAt(i)) slips.push(i);
    slips.forEach((_, k) => {
      const px = x + 46 + k * 92;
      const py = y + 94;
      const seen = this._marks[k];
      if (seen === undefined) { drawEmptyToken(ctx, c, px, py, 12, c.labelMuted); return; }
      mark(ctx, c, px, py, seen, 12);
    });
  }

  /** The rate, projected onto one human copy: what survives, and then what the patrol leaves. */
  _rateCard(ctx, c) {
    const { x, y, w, h } = LAY.cardB;
    const u = uOf(this._speed);
    const done = this._verdictAge >= 0;
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, '3 billion letters', x + 16, y + 24, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.save();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(done ? count(genomeAfterCrew(u)) : count(genomeLeft(u)), x + w / 2, y + 60);
    ctx.restore();
    pill(ctx, c, done ? 'left after the patrol' : 'slip past checking', x + w / 2, y + 96, {
      bg: done ? c.good : c.warning, size: 15,
    });
  }

  _copyFoot(ctx, c, t) {
    const u = uOf(this._speed);
    if (this._rig.phase === 'done') {
      const q = popAt(this._endAge, 0);
      const missed = this._marks.filter((m) => !m).length;
      const n = this._marks.length;
      const txt = this.stage === S_FAST
        ? (missed === 0 ? 'no bulge got past' : `${missed} bulge${missed === 1 ? '' : 's'} got past`)
        : (n === 1 ? 'the wrong pair, caught' : `${n} wrong pairs, all caught`);
      pill(ctx, c, txt, W / 2, LAY.yFoot, {
        bg: missed === 0 ? c.good : c.bad, size: 16, ...(q || { scale: 0.7 }),
      });
      return;
    }
    if (this._rig.started) {
      chainChips(ctx, c, [
        { text: caughtLabel(u), bg: c.warning },
        { text: oneIn(leftRate(u)), bg: c.s1 },
        { text: DIAL_NOTE, bg: c.labelMuted, size: 13 },
      ], W / 2, LAY.yFoot);
      return;
    }
    pill(ctx, c, this.stage === S_FAST ? 'turn the dial, then copy' : 'press Copy a stretch',
      W / 2, LAY.yFoot, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
  }

  // -- Beat 3: a thousand letters, then the patrol -------------------------------------------------

  _drawCrew(ctx, c, t) {
    const u = uOf(this._speed);
    pill(ctx, c, this._thou ? 'the finished helix' : 'a thousand letters', 16, LAY.yHead,
      { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, this._thou ? this._rig.phaseLabel() : 'not copied yet', 664, LAY.yHead,
      { bg: c.accent, size: 15, align: 'right' });

    if (!this._thou) {
      drawRails(ctx, c, {});
      drawSupply(ctx, c, t, {});
      drawCopier(ctx, c, this._rig.frontX, { t, mood: this._rig.started ? 'work' : 'wait', work: this._rig.work });
      drawPairs(ctx, c, this._rig, t, {});
      this._thousandCard(ctx, c);
      this._rateCard(ctx, c);
      pill(ctx, c, this._rig.started ? 'copying' : 'press Copy a thousand', W / 2, LAY.yFoot, {
        bg: c.accent, size: 16, scale: this._rig.started ? 1 : 1 + 0.04 * Math.sin(t * 5),
      });
      return;
    }

    if (this._zipT >= 0) {
      const z = 1 - Math.pow(1 - Math.min(1, this._zipT / ZIP_S), 3);
      drawRails(ctx, c, { zipped: z });
      drawPairs(ctx, c, this._rig, t, { zipped: z });
    } else {
      drawDuplex(ctx, c, t, {
        left: this._survivors, fixed: this._fixed,
        cutting: this._refillT >= 0 ? this._refillSlot : -1,
      });
    }
    for (const f of this._cutFly) {
      ctx.save();
      ctx.globalAlpha *= Math.max(0, 1 - f.life / 1.1);
      drawBaseToken(ctx, c, f.letter, f.x, f.y, 15, t, {});
      ctx.restore();
    }
    if (this._crew.started && !this._crew.done) {
      drawPatrol(ctx, c, slotX(this._crew.slot), { t, open: this._jaw, walking: 1 });
    }
    for (const s of this._fixed) {
      if (this._refillT >= 0 && s === this._refillSlot) continue;
      mark(ctx, c, slotX(s), LAY.zBot + 42, true, 10);
    }
    this._thousandCard(ctx, c);
    this._rateCard(ctx, c);
    this._crewFoot(ctx, c, t);
  }

  /** The thousand: a bar of ten blocks while it copies, and the result once it is done. */
  _thousandCard(ctx, c) {
    const { x, y, w, h } = LAY.cardA;
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, 'one thousand', x + 16, y + 24, { bg: c.labelMuted, size: 14, align: 'left' });
    const k = this._rig.k;
    const bw = (w - 44) / 10;
    for (let i = 0; i < 10; i++) {
      const lit = k >= (i + 1) * 100;
      rr(ctx, x + 22 + i * bw, y + 50, bw - 4, 16, 5);
      ctx.fillStyle = lit ? c.s1 : mix(c.bgSurface, c.labelMuted, 0.3);
      ctx.fill();
    }
    if (!this._thou) {
      pill(ctx, c, `${Math.min(100, Math.floor(k / 10))}%`, x + w / 2, y + 92, { bg: c.labelMuted, size: 15 });
      return;
    }
    const q = popAt(this._endAge, 0.1);
    pill(ctx, c, '1,000 copied', x + w / 2, y + 92, { bg: c.s1, size: 15, ...(q || { scale: 0.7 }) });
  }

  _crewFoot(ctx, c, t) {
    const u = uOf(this._speed);
    if (this._verdictAge >= 0) {
      const q = popAt(this._verdictAge, 0);
      chainChips(ctx, c, [
        { text: oneIn(afterCrewRate(u)), bg: c.good, size: 16, pop: q || { scale: 0.7 } },
        { text: `${count(genomeAfterCrew(u))} per copy`, bg: c.s1, pop: q || { scale: 0.7 } },
        { text: DIAL_NOTE, bg: c.labelMuted, size: 13, pop: q || { scale: 0.7 } },
      ], W / 2, LAY.yFoot);
      return;
    }
    if (this._zipT >= 0) {
      pill(ctx, c, 'the rails zip back up', W / 2, LAY.yFoot, { bg: c.s5, size: 15 });
      return;
    }
    if (!this._crew.started) {
      chainChips(ctx, c, [
        { text: `2 shown of ${count(genomeLeft(u))}`, bg: c.bad },
        { text: 'send the patrol', bg: c.accent, size: 16 },
        { text: DIAL_NOTE, bg: c.labelMuted, size: 13 },
      ], W / 2, LAY.yFoot);
      return;
    }
    pill(ctx, c, 'the patrol is feeling along', W / 2, LAY.yFoot, { bg: c.s7, size: 15 });
  }
}
