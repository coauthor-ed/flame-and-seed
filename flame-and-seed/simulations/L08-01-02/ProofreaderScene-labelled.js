/**
 * ProofreaderScene-labelled - blk-l08-01-02-s03 (explain). The five paragraphs of
 * the summary, one beat each, on the same rig the observe scene uses: the
 * copier adding a letter, the wrong pair bulging and being clipped, the patrol
 * cutting a survivor out of the finished helix, the three rates stacked up, and
 * the arithmetic on three billion letters.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Parts  - one letter added, with the part names on it: the template, the
 *              new strand, the polymerase, and the join that condensation makes.
 *   1 Proof  - the magnified wrong pair, beat by beat: it bulges, the enzyme
 *              feels it, backs up one letter, clips it out with its second
 *              pocket and adds again. Ninety-nine in a hundred caught.
 *   2 Patrol - a second enzyme walks the finished helix, feels for a bulge the
 *              copier left, reads the old strand to know which letter was wrong,
 *              cuts it out and refills it. A tick where it worked.
 *   3 Rates  - the three numbers stacked: the copier's own mistake, what is left
 *              after proofreading, and what is left after the patrol.
 *   4 Count  - three billion letters, and the slips that survive them: three.
 *
 * Canvas: the letters drift, the pair bulges, the jaw opens and the patrol
 * walks; the part names and the numbers are chips and cards only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawCard, pill, popAt, font, alpha, mix, lighten, darken,
  leader, rr, ellipse, sparkle,
} from '../shared/StoryKit.js';
import {
  LAY, SLIP_EVERY,
  Copier, Patrol, drawRails, drawPairs, drawDuplex, drawCopier, drawGrip, drawSupply, drawFlight,
  drawPatrol, drawBaseToken, drawEmptyToken, mark, slotX, chainChips,
  tmplAt, partnerOf, wrongLetter,
  oneIn, slipRate, leftRate, afterCrewRate, caughtLabel,
} from './ProofreaderKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_PARTS = 0, S_PROOF = 1, S_PATROL = 2, S_RATES = 3, S_COUNT = 4;

const PRE = 11;                    // letters already copied when a beat opens
const PATROL_SLOTS = [4, 9];
const ZIP_S = 0.8;
const REFILL_S = 0.35;
const COUNT_S = 2.6;

export class ProofreaderSceneLabelled extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'DNA polymerase adds the letter that pairs with the template, one at a time. When it picks wrong the pair ' +
    'bulges, the enzyme feels it with its own shape, backs up one letter, clips the wrong nucleotide out with a ' +
    'second pocket it carries and adds again: proofreading, ninety-nine slips in a hundred caught, taking the rate ' +
    'from one in a hundred thousand to one in ten million. A second check then patrols the finished helix, feels ' +
    'for the bulges the copier missed, reads the old strand to know which of the two letters was wrong, cuts out ' +
    'the stretch and refills it, taking the rate to about one in a billion. Over three billion letters that is a ' +
    'few copying mistakes per copy of a human genome.';

  static CONTROLS = [
    { type: 'button', id: 'more', label: 'Add one more letter' },
    { type: 'button', id: 'slip', label: 'Show the bulge' },
    { type: 'button', id: 'patrol', label: 'Send the patrol' },
    { type: 'button', id: 'ladder', label: 'Run the three again' },
    { type: 'button', id: 'count', label: 'Count the slips' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new Copier();
    this._crew = new Patrol();
    this._doneAge = -1;
    this._made = 0;
    this._survivors = new Set();
    this._fixed = new Set();
    this._cutFly = [];
    this._refillSlot = -1;
    this._refillT = -1;
    this._jaw = 0;
    this._zipT = -1;
    this._ladderT = -1;
    this._countT = -1;
    this._verdictAge = -1;
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    this._doneAge = -1;
    this._cutFly = [];
    this._refillSlot = -1;
    this._refillT = -1;
    this._zipT = -1;
    this._jaw = 0;
    this._verdictAge = -1;
    // every beat starts from the same baseline, so a jump straight to a beat
    // lands where a walk there one beat at a time would
    this._made = 0;
    this._rig.reset({ total: PRE + 1, speed: 'slow', pre: PRE });
    this._survivors = new Set(PATROL_SLOTS);
    this._fixed = new Set();
    this._crew.reset(PATROL_SLOTS);
    if (stage === S_PARTS) {
      this._made = 0;
      this._rig.reset({ total: PRE + 1, speed: 'slow', pre: PRE });
    } else if (stage === S_PROOF) {
      // a stretch long enough to walk into the magnified wrong pair at column 3
      this._rig.reset({ total: PRE + 5, speed: 'slow', pre: PRE });
    } else if (stage === S_PATROL) {
      this._survivors = new Set(PATROL_SLOTS);
      this._fixed = new Set();
      this._crew.reset(PATROL_SLOTS);
      this._rig.reset({ total: PRE + 4, speed: 'slow', pre: PRE });
      this._rig.start();
    } else if (stage === S_RATES) {
      this._ladderT = 0;
    } else {
      this._countT = 0;
    }
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_PARTS) return id !== 'more';
    if (this.stage === S_PROOF) return id !== 'slip';
    if (this.stage === S_PATROL) return id !== 'patrol';
    if (this.stage === S_RATES) return id !== 'ladder';
    return id !== 'count';
  }

  isControlDisabled() { return this._rig.busy || this._crew.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'more') {
      if (this._rig.phase === 'done') { this._made += 1; this._arm(); }
    } else if (id === 'slip') {
      this._rig.reset({ total: PRE + 5, speed: 'slow', pre: PRE });
      this._rig.start();
    } else if (id === 'patrol') {
      this._crew.start();
    } else if (id === 'ladder') {
      this._ladderT = 0;
    } else if (id === 'count') {
      this._countT = 0;
    }
    this.requestUiUpdate?.();
  }

  /** Beat 0 runs one letter at a time, waiting for the learner between each. */
  _arm() {
    this._rig.reset({ total: PRE + this._made + 1, speed: 'slow', pre: PRE });
    this._rig.start();
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    if (this.stage === S_PATROL) {
      if (this._zipT >= 0) {
        this._zipT += d;
        if (this._zipT >= ZIP_S) this._zipT = -1;
      }
      const cev = this._crew.step(d);
      if (cev === 'cut') this._onCut();
      if (cev === 'done' && this._verdictAge < 0) {
        this._verdictAge = 0;
        this.celebrate(W / 2, 220, 28);
      }
    } else {
      const ev = this._rig.step(d);
      if (ev === 'done' && this._doneAge < 0) this._doneAge = 0;
    }
    if (this._doneAge >= 0) { this._doneAge += d; if (this._doneAge > 2) this._doneAge = 2; }
    if (this._refillT >= 0) { this._refillT += d; if (this._refillT > REFILL_S) this._refillT = -1; }
    for (const f of this._cutFly) { f.x += f.vx * d; f.y += f.vy * d; f.life += d; }
    this._cutFly = this._cutFly.filter((f) => f.life < 1.1);
    const jawWant = (this._crew.at >= 0 || (this._crew.cutAge >= 0 && this._crew.cutAge < 0.4)) ? 1 : 0;
    if (Math.abs(jawWant - this._jaw) < 0.01) this._jaw = jawWant;
    else this._jaw += (jawWant - this._jaw) * Math.min(1, d * 9);
    const cap = (v, max) => { if (v >= 0) { v += d; if (v > max) v = max; } return v; };
    this._verdictAge = cap(this._verdictAge, 2.4);
    this._ladderT = cap(this._ladderT, COUNT_S);
    this._countT = cap(this._countT, COUNT_S);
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
  }

  busy() {
    if (this._rig.busy || this._crew.busy) return true;
    if (this._zipT >= 0 || this._refillT >= 0) return true;
    if (this._verdictAge >= 0 && this._verdictAge < 2.4) return true;
    if (this._ladderT >= 0 && this._ladderT < COUNT_S) return true;
    if (this._countT >= 0 && this._countT < COUNT_S) return true;
    if (this._doneAge >= 0 && this._doneAge < 0.6) return true;
    return false;
  }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_RATES) { this._drawRates(ctx, c); return; }
    if (this.stage === S_COUNT) { this._drawCount(ctx, c); return; }
    this._drawStrand(ctx, c, t);
  }

  /** Beats 0 to 2: the same strand, with the beat's own labels on it. */
  _drawStrand(ctx, c, t) {
    const crew = this.stage === S_PATROL;
    pill(ctx, c, crew ? 'the finished helix' : 'the copier', 16, LAY.yHead,
      { bg: c.s5, size: 15, align: 'left' });
    let lbl = this._rig.phaseLabel();
    let col = c.accent;
    if (lbl === 'straight' || lbl === 'stretch done') col = c.good;
    if (lbl === 'bulge' || lbl === 'pinch' || lbl === 'clips it out' || lbl === 'backs up one') col = c.warning;
    if (crew) { lbl = this._crew.started ? 'patrolling' : 'the patrol waits'; col = c.s7; }
    pill(ctx, c, lbl, 664, LAY.yHead, { bg: col, size: 15, align: 'right' });

    if (crew && this._zipT < 0) {
      drawDuplex(ctx, c, t, {
        left: this._survivors, fixed: this._fixed,
        cutting: this._refillT >= 0 ? this._refillSlot : -1,
      });
      if (this._crew.started && !this._crew.done) {
        const px = slotX(this._crew.slot);
        drawPatrol(ctx, c, px, { t, open: this._jaw, walking: 1 });
      }
      for (const f of this._cutFly) {
        ctx.save();
        ctx.globalAlpha *= Math.max(0, 1 - f.life / 1.1);
        drawBaseToken(ctx, c, f.letter, f.x, f.y, 15, t, {});
        ctx.restore();
      }
      for (const s of this._fixed) {
        if (this._refillT >= 0 && s === this._refillSlot) continue;
        mark(ctx, c, slotX(s), LAY.zBot + 42, true, 10);
      }
    } else {
      const z = crew && this._zipT >= 0 ? 1 - Math.pow(1 - Math.min(1, this._zipT / ZIP_S), 3) : 0;
      drawRails(ctx, c, { zipped: z });
      if (!crew) {
        drawSupply(ctx, c, t, { flyingLetter: this._rig.flight?.letter ?? null });
        const pose = this._rig.pose();
        const cx = drawCopier(ctx, c, this._rig.frontX, {
          t, grip: pose.grip, clip: pose.clip, mood: this._rig.faceMood(), work: this._rig.work,
        });
        drawPairs(ctx, c, this._rig, t, { zipped: z });
        if (this._rig.flight) {
          drawFlight(ctx, c, t, {
            letter: this._rig.flight.letter, u: this._rig.flight.u,
            x0: this._rig.flight.x0, y0: this._rig.flight.y0,
            x1: this._rig.frontX, y1: LAY.yBot,
          });
        }
        drawGrip(ctx, c, cx);
      } else {
        drawPairs(ctx, c, this._rig, t, { zipped: z });
      }
      if (!crew) {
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
      }
    }
    if (this.stage === S_PARTS) this._parts(ctx, c);
    if (this.stage === S_PROOF) { this._proof(ctx, c); this._proofCard(ctx, c); }
    if (crew) { this._patrolLabels(ctx, c, t); this._uCard(ctx, c); }
    this._foot(ctx, c, t);
  }

  // -- Beat 0: the part names -------------------------------------------------------------------

  // The part names, placed where nothing else on this beat is drawn: the free
  // letters own the top left, the copier owns the top right, so the chips sit
  // between them and below the lower rail, each with a leader to its part.
  _parts(ctx, c) {
    const a = popAt(this.age, 0.3) || { alpha: 0.0001 };
    const mid = (LAY.yTop + LAY.yBot) / 2;
    const r1 = pill(ctx, c, 'the template', 396, LAY.poolY, { bg: c.s1, size: 15, ...a });
    leader(ctx, r1.x0 + r1.w - 6, LAY.poolY + 8, 470, LAY.yTop - LAY.r - 6, c.s1, 0.8);
    const r2 = pill(ctx, c, 'the new strand', 396, LAY.yBot + 84, { bg: c.s4, size: 15, ...a });
    leader(ctx, r2.x0 + r2.w - 6, LAY.yBot + 76, 470, LAY.yBot + LAY.r + 6, c.s4, 0.8);
    const r3 = pill(ctx, c, 'DNA polymerase', 664, LAY.yBot + 84, { bg: c.s5, size: 15, align: 'right', ...a });
    leader(ctx, r3.x0 + 40, LAY.yBot + 70, this._rig.frontX + 30, LAY.yPalm + 26, c.s5, 0.8);
    pill(ctx, c, 'free letters', 104, 140, { bg: c.bgSurface, ink: c.label, size: 14, align: 'left', ...a });
    const r4 = popAt(this.age, 1.1);
    if (r4) {
      const x = this._rig.frontX;
      sparkle(ctx, x, mid, 13, c.good);
      const r = pill(ctx, c, 'condensation', 300, mid, { bg: c.good, size: 14, ...r4 });
      leader(ctx, r.x0 + r.w - 4, mid, x - LAY.r - 6, mid, c.good, 0.8);
    }
  }

  // -- Beat 1: proofreading ---------------------------------------------------------------------

  _proof(ctx, c) {
    if (this._rig.phase === 'done') {
      const q = popAt(this._doneAge, 0);
      chainChips(ctx, c, [
        { text: 'one wrong pair', bg: c.warning },
        { text: 'clipped out', bg: c.good, pop: q || { scale: 0.7 } },
      ], W / 2, LAY.yFoot);
      return;
    }
    // the four steps of the clip, each with its own chip
    const p = this._rig.phase;
    const steps = [
      { on: () => p === 'feel' && this._rig.colErr, text: 'the pair bulges', bg: c.warning },
      { on: () => p === 'back', text: 'it backs up one', bg: c.warning },
      { on: () => p === 'clip', text: 'clips it out', bg: c.accent },
      { on: () => this._rig.round === 1 && (p === 'arrive' || p === 'lock' || p === 'feel'), text: 'adds again', bg: c.good },
    ];
    for (let i = 0; i < steps.length; i++) {
      if (!steps[i].on()) continue;
      const q = popAt(this._rig.phaseT, 0);
      pill(ctx, c, steps[i].text, W / 2, LAY.yFoot, { bg: steps[i].bg, size: 16, ...(q || { scale: 0.9 }) });
      break;
    }
    if (p === 'feel' && !this._rig.colErr) {
      pill(ctx, c, 'a straight pair', W / 2, LAY.yFoot, { bg: c.good, size: 16 });
    }
    if (p === 'arrive' && this._rig.round === 0) {
      pill(ctx, c, `wrong pairs drawn 1 in ${SLIP_EVERY}`, W / 2, LAY.yFoot, { bg: c.labelMuted, size: 15 });
    }
  }

  /**
   * The paragraph's own arithmetic, under the strand: what proofreading does to
   * the copier's mistake rate. Both figures pop in once the wrong pair is
   * clipped, so the card is empty until the learner has watched the clip.
   */
  _proofCard(ctx, c) {
    const x = 24, y = 320, w = 632, h = 124;
    drawCard(ctx, c, x, y, w, h);
    const done = this._rig.phase === 'done' && this._doneAge >= 0;
    const q1 = done ? popAt(this._doneAge, 0) : null;
    const q2 = done ? popAt(this._doneAge, 0.45) : null;
    const rows = [
      { x: 208, num: oneIn(slipRate(0)), tag: 'no checking', col: c.warning, pop: q1 },
      { x: 480, num: oneIn(leftRate(0)), tag: 'with checking', col: c.accent, pop: q2 },
    ];
    for (const r of rows) {
      if (!r.pop) {
        drawEmptyToken(ctx, c, r.x, y + 52, 30, c.labelMuted);
        continue;
      }
      ctx.save();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 22, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.num, r.x, y + 52);
      ctx.restore();
      pill(ctx, c, r.tag, r.x, y + 94, { bg: r.col, size: 15, ...r.pop });
    }
  }

  // -- Beat 2: the patrol -----------------------------------------------------------------------

  _patrolLabels(ctx, c, t) {
    if (this._crew.done) {
      const q = popAt(this._verdictAge, 0);
      chainChips(ctx, c, [
        { text: 'reads the old strand', bg: c.s7, pop: q || { scale: 0.7 } },
        { text: 'cuts and refills', bg: c.good, pop: q || { scale: 0.7 } },
      ], W / 2, LAY.yFoot);
      return;
    }
    if (!this._crew.started) {
      pill(ctx, c, 'press Send the patrol', W / 2, LAY.yFoot, {
        bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5),
      });
      return;
    }
    const at = this._crew.atSlot;
    const txt = at >= 0 ? 'a bulge it missed' : 'feeling along';
    pill(ctx, c, txt, W / 2, LAY.yFoot, { bg: at >= 0 ? c.bad : c.s7, size: 15 });
  }

  /**
   * Why the patrol can tell which of the two letters was wrong: the old strand is
   * marked, and a damaged C reads as a U, which never occurs in DNA. Drawn as a
   * part tag rather than said, so the paragraph keeps the explanation.
   */
  _uCard(ctx, c) {
    const x = 24, y = 320, w = 632, h = 124;
    drawCard(ctx, c, x, y, w, h);
    const cy = y + h / 2;
    drawBaseToken(ctx, c, 'C', 130, cy, 24, this.clock, {});
    // the damaged copy of it, read as a U
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.7);
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(162, cy); ctx.lineTo(250, cy);
    ctx.stroke();
    ctx.restore();
    drawUToken(ctx, c, 282, cy, 24);
    mark(ctx, c, 282, cy - 40, false, 12);
    pill(ctx, c, 'a damaged C', 196, cy - 40, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'any U in DNA: an error', 470, cy, { bg: c.bad, size: 15 });
    pill(ctx, c, 'the old strand is marked', 470, cy + 40, { bg: c.bgSurface, ink: c.label, size: 14 });
  }

  // -- Beat 3: the three rates ------------------------------------------------------------------

  _drawRates(ctx, c) {
    pill(ctx, c, 'what one copy leaves', 16, LAY.yHead, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, '3 billion letters', 664, LAY.yHead, { bg: c.labelMuted, size: 15, align: 'right' });
    const rows = [
      { key: 'slip', text: 'the copier picks wrong', rate: slipRate(0), col: c.warning, note: 'nothing checking it' },
      { key: 'check', text: 'proofreading', rate: leftRate(0), col: c.accent, note: caughtLabel(0) },
      { key: 'crew', text: 'the patrol', rate: afterCrewRate(0), col: c.good, note: '99 in 100 of the rest' },
    ];
    const x = 40, w = 600, top = 92, hgt = 108, gap = 16;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const y = top + i * (hgt + gap);
      const lit = this._ladderT >= i * 0.5;
      const q = lit ? popAt(this._ladderT, i * 0.5) : null;
      drawCard(ctx, c, x, y, w, hgt, lit ? 1 : 0.35);
      pill(ctx, c, r.text, x + 20, y + 26, { bg: r.col, size: 15, align: 'left', ...(q || { scale: 0.8 }) });
      if (lit) {
        ctx.save();
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 30, true);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(oneIn(r.rate), x + 20, y + 68);
        ctx.restore();
        pill(ctx, c, r.note, x + w - 20, y + 68, { bg: r.col, size: 14, align: 'right', ...(q || { scale: 0.8 }) });
      }
      if (i < rows.length - 1) {
        ctx.save();
        ctx.strokeStyle = alpha(c.labelMuted, 0.5);
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y + hgt);
        ctx.lineTo(x + w / 2, y + hgt + gap);
        ctx.stroke();
        ctx.restore();
      }
    }
    const q = popAt(this._ladderT, 1.6);
    if (q) pill(ctx, c, 'a hundredfold, twice', W / 2, 494, { bg: c.good, size: 16, ...q });
  }

  // -- Beat 4: the arithmetic -------------------------------------------------------------------

  _drawCount(ctx, c) {
    pill(ctx, c, '3 billion letters', 16, LAY.yHead, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'one in a billion', 664, LAY.yHead, { bg: c.good, size: 15, align: 'right' });

    // thirty blocks, each a hundred million of the three billion letters, and three
    // of them carrying a slip that proofreading and the patrol both let through
    const x0 = 44, bw = 17, gap = 3, y = 164, bh = 32;
    drawCard(ctx, c, 24, 120, 632, 136);
    const marks = [6, 16, 25];
    for (let i = 0; i < 30; i++) {
      const x = x0 + i * (bw + gap);
      rr(ctx, x, y, bw, bh, 4);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.45);
      ctx.fill();
    }
    for (let i = 0; i < 3; i++) {
      if (this._countT < 0.5 + i * 0.6) continue;
      const q = popAt(this._countT, 0.5 + i * 0.6);
      const x = x0 + marks[i] * (bw + gap) + bw / 2;
      rr(ctx, x - bw / 2, y, bw, bh, 4);
      ctx.fillStyle = mix(c.bgSurface, c.bad, 0.35);
      ctx.fill();
      mark(ctx, c, x, y - 24, false, 11 * (q ? q.scale : 1));
    }
    pill(ctx, c, 'each block: 100 million letters', 340, 228, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'one slip in a billion', 340, 286, { bg: c.warning, size: 15 });

    const q = popAt(this._countT, 2.2);
    drawCard(ctx, c, 24, 336, 632, 132);
    ctx.save();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 44, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('3', 200, 396);
    ctx.restore();
    pill(ctx, c, 'slips survive', 200, 438, { bg: c.s5, size: 15 });
    if (q) pill(ctx, c, 'copying errors', 490, 396, { bg: c.good, size: 22, ...q });
    pill(ctx, c, 'the raw material', 490, 438, { bg: c.s5, size: 15 });
  }

  // -- The one line that says what is happening ---------------------------------------------------

  _foot(ctx, c, t) {
    if (this.stage === S_PARTS) {
      if (this._rig.phase === 'done') {
        const q = popAt(this._doneAge, 0);
        pill(ctx, c, `${this._made} letter${this._made === 1 ? '' : 's'} added`, W / 2, LAY.yFoot,
          { bg: c.good, size: 16, ...(q || { scale: 0.7 }) });
        return;
      }
      if (this._rig.started) {
        pill(ctx, c, 'pairs, then joins the strand', W / 2, LAY.yFoot, { bg: c.accent, size: 15 });
        return;
      }
      pill(ctx, c, 'press Add one more letter', W / 2, LAY.yFoot,
        { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
    }
  }
}

/**
 * A U token, in T's own colour because U replaces T in this story. Drawn here
 * rather than through drawBaseToken, which only knows the four bases.
 */
function drawUToken(ctx, c, x, y, r) {
  const col = c.s2;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  const pw = Math.max(24, r * 2.2);
  rr(ctx, x - pw / 2, y - pw / 2, pw, pw, pw / 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.fillStyle = darken(col, 0.72);
  ctx.font = font(c, 800, Math.max(14, Math.round(r * 0.95)), true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('U', x, y + 1);
  ctx.restore();
}
