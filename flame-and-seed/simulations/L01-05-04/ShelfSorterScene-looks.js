/**
 * ShelfSorterScene-looks - blk-l01-05-04-s05 (what-if). Kabir's rule: if it is
 * shiny, it is a metal. Five samples go under one lamp and one stamp. The rule
 * stamps METAL on everything that glints - and two of the five are not metals,
 * so the stamp breaks twice.
 *
 * Beats (three STEP paragraphs, splitSteps() counts 3):
 *   0 setup - the five samples, Kabir's rule on the bench, and the question:
 *             which sample breaks it? The learner taps a sample to commit.
 *             All controls are hidden until they have.
 *   1 run   - the rule dial. On: the lamp sweeps, the stamp comes down, copper
 *             takes the stamp cleanly, iodine and silicon take it and then
 *             break, sulphur and argon are passed over. Two of the five break the rule.
 *   2 nails  - the result stays up; two short takeaway chips pop in.
 *
 * Canvas: a lamp beam travelling, a stamp head coming down, a sample crumbling
 * under a stamp it should never have taken. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, drawWall, drawCard, drawSample, drawBits, drawMark, drawSunbeam,
  drawStampRig, shineWord, LOOK, LOOK_SAMPLES, RuleScan, SAMPLES } from './ShelfSorterKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

export class ShelfSorterSceneLooks extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = true;         // the learner taps a sample to commit a pick
  static ARIA_LABEL =
    'Kabir\'s rule: if it is shiny, it is a metal. Five samples go under the lamp and a stamp reads their shine. ' +
    'Copper, iodine and silicon all shine, so the rule calls all three metals. Copper is one. Iodine crumbles and ' +
    'conducts nothing, and silicon shatters, so the stamp breaks on those two. Sulphur is dull and argon is a gas, ' +
    'so both are passed over, and the rule is right about them. Of the five under the lamp, two break Kabir\'s ' +
    'rule. Boron, over on the staircase, would break it a third time: it shines and it is not a metal.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's rule: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's rule: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Stamp them again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._scan = new RuleScan();
    this.mode = 'off';
    this._dialled = false;
    this._wonAt = -1;
    this._acted = false;
  }

  /**
   * A beat change must not wipe what the learner has already committed: they
   * pick on the setup beat, then turn the page to run the dial, then turn the
   * page again to read the result. Nothing is reset once they have acted; a
   * fresh mount starts with _acted false, so every beat still stands alone.
   */
  enter(stage) {
    if (this._acted) return;
    this._scan.reset();
    this.mode = 'off';
    this._dialled = false;
    this._wonAt = -1;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._scan.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._acted = true;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      if (id === 'on') { this._scan.start(); this._wonAt = -1; }
      else { this._scan.going = false; this._scan.bits = []; }
    } else if (id === 'again') { this._scan.start(); this._wonAt = -1; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    const k = LOOK.xs.findIndex((x) => Math.abs(p.x - x) < 44 && Math.abs(p.y - LOOK.y) < 56);
    if (k < 0) return;
    this._acted = true;
    if (this.stage === S_SETUP) this._scan.pick = k;
    else if (this._scan.going) this._scan.jump(k);
    this.requestUiUpdate?.();
  }

  update(d) {
    this._scan.step(d, this.colors);
    if (this.stage >= S_RUN && this._scan.over && this._scan.broken === 2 && this._wonAt < 0) {
      this._wonAt = this.clock;
      this.celebrate(350, 150, 30);
    }
  }

  busy() { return this._scan.busy; }

  draw(ctx, c, t) {
    const s = this._scan;
    drawWall(ctx, c);

    // the lamp beam, then the stamp arm, then the five samples
    if (s.going) {
      const k = LOOK.xs[s.at];
      const b = Math.max(0.1, s.shine * (1 - s.press * 0.55));
      drawSunbeam(ctx, c, k - 26, k + 26, k - 14, k + 14, LOOK.armY - 4, LOOK.y - 44, b);
      drawSunbeam(ctx, c, k - 12, k + 12, k - 7, k + 7, LOOK.armY - 4, LOOK.y - 50, b * 1.7);
    }
    // when the scan is over the carriage parks in the gap between two samples
    const rigX = s.going ? LOOK.xs[s.at] : 155;
    drawStampRig(ctx, c, rigX, s.going ? s.shine : 0, s.going ? s.press : 0);

    for (let k = 0; k < LOOK_SAMPLES.length; k++) {
      const smp = SAMPLES[LOOK_SAMPLES[k]];
      const x = LOOK.xs[k];
      const judged = s.stamp[k] != null;
      const broken = s.flag[k] === 'broken';
      drawSample(ctx, c, smp, x, LOOK.y, LOOK.r, t, {
        shine: judged ? (smp.shine ? 1 : 0) : (s.going && s.at === k ? s.shine : 0),
        broke: broken && s.going ? Math.max(0, Math.min(1, (s.u - 0.7) / 0.2)) : (broken ? 1 : 0),
        mood: broken ? 'ouch' : judged ? 'happy' : 'calm',
      });
      if (s.pick === k) {
        ctx.beginPath();
        ctx.arc(x, LOOK.y, LOOK.r + 12, 0, Math.PI * 2);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (judged) drawMark(ctx, c, x + LOOK.r - 4, LOOK.y - LOOK.r - 2, !broken);
      pill(ctx, c, smp.name, x, LOOK.nameY, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, shineWord(smp, 'shiny', 'dull'), x, LOOK.tagY, { bg: smp.shine ? c.warning : c.labelMuted, size: 13 });
    }
    drawBits(ctx, s.bits);

    // the record: one cell per sample, straight under it
    for (let k = 0; k < LOOK_SAMPLES.length; k++) {
      const b = { x: LOOK.cell.x0 + k * LOOK.cell.pitch, y: LOOK.cell.y, w: LOOK.cell.w, h: LOOK.cell.h };
      const broken = s.flag[k] === 'broken';
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      const cx = b.x + b.w / 2;
      if (s.stamp[k] == null) {
        ctx.save();
        ctx.setLineDash([5, 5]);
        rr(ctx, cx - 42, b.y + 22, 84, 30, 9);
        ctx.strokeStyle = c.stroke;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
        pill(ctx, c, 'not yet', cx, b.y + 37, { bg: c.labelMuted, size: 13 });
      } else {
        pill(ctx, c, s.stamp[k] === 'metal' ? 'metal' : 'not', cx, b.y + 37,
          { bg: broken ? c.warning : s.stamp[k] === 'metal' ? c.good : c.labelMuted, size: 14 });
        if (broken) drawMark(ctx, c, cx, b.y + 82, false);
        else drawMark(ctx, c, cx, b.y + 82, true);
      }
    }

    // the rule, and the learner's committed pick
    drawCard(ctx, c, LOOK.bandL.x, LOOK.bandL.y, LOOK.bandL.w, LOOK.bandL.h);
    pill(ctx, c, "Kabir's rule", LOOK.bandL.x + LOOK.bandL.w / 2, LOOK.bandL.y + 26, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'shiny = metal', LOOK.bandL.x + LOOK.bandL.w / 2, LOOK.bandL.y + 68,
      { bg: c.accent, size: 19, display: true });

    drawCard(ctx, c, LOOK.bandR.x, LOOK.bandR.y, LOOK.bandR.w, LOOK.bandR.h);
    const rcx = LOOK.bandR.x + LOOK.bandR.w / 2;
    if (this.stage === S_SETUP) {
      pill(ctx, c, s.pick == null ? 'no pick yet' : `picked: ${SAMPLES[LOOK_SAMPLES[s.pick]].name}`,
        rcx, LOOK.bandR.y + 26, { bg: s.pick == null ? c.labelMuted : c.accent, size: 15 });
      pill(ctx, c, 'tap a sample to pick', rcx, LOOK.bandR.y + 68, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const right = s.pick != null && s.flag[s.pick] === 'broken';
      pill(ctx, c, s.pick == null ? 'no pick' : `picked: ${SAMPLES[LOOK_SAMPLES[s.pick]].name}`,
        rcx, LOOK.bandR.y + 26, { bg: c.labelMuted, size: 15 });
      if (s.over) {
        pill(ctx, c, s.pick == null ? 'the rule broke twice' : right ? 'right: it breaks the rule' : 'that one holds',
          rcx, LOOK.bandR.y + 68, { bg: s.pick == null ? c.accent : right ? c.good : c.bad, size: 14 });
      } else {
        pill(ctx, c, "the sim does not take 'a bit'", rcx, LOOK.bandR.y + 68, { bg: c.warning, size: 14 });
      }
    }

    // header: the beat's one chip, and where the dial is standing
    pill(ctx, c, "Kabir's rule", 14, 28, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, `rule: ${this.mode}`, 664, 28,
      { bg: this.mode === 'on' ? c.accent : c.labelMuted, size: 15, align: 'right' });
    this.drawCentre(ctx, c, t);

    if (s.going && s.at === 1 && s.u > 0.72) {
      const q = popAt(this.age, 0.1);
      if (q) pill(ctx, c, 'only a bit shiny', LOOK.xs[1], 300, { bg: c.bad, size: 14, ...q });
    }
  }

  /** The one chip at the top that says what the scene wants next. */
  drawCentre(ctx, c, t) {
    const s = this._scan;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: which breaks the rule?', 340, 28, { bg: c.accent, size: 15 });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 28, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this.stage === S_NAILS) {
      let x = 191;
      for (const txt of ['a metal bends', 'a metal conducts']) {
        x += pill(ctx, c, txt, x, 28, { bg: c.accent, size: 15, align: 'left' }).w + 8;
      }
      return;
    }
    if (s.going) {
      pill(ctx, c, 'watch the stamp', 340, 28, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (s.broken === 2) {
      pill(ctx, c, 'two break the rule', 340, 28, { bg: c.bad, size: 15, ...(popAt(this.clock - this._wonAt, 0) ?? {}) });
      return;
    }
    pill(ctx, c, 'turn the dial', 340, 28, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
