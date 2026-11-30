/**
 * PasteurYeastScene-no-switch - blk-l05-08-04-s06 (what-if). Kabir's yeast
 * that cannot switch: it ferments whether or not there is air. Turn the dial
 * and the open flask gulps its sugar, pours alcohol into the air and grows
 * poorly, and a cousin that can switch takes the flask. With the dial off,
 * the real yeast sips its sugar, grows well and the two strains tie.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 Setup   - the open flask, the two strains named, and the question the
 *               learner has to commit to first. Every control is hidden.
 *   1 Run     - the no-switch dial. Turning it runs the week: the sugar-use
 *               meter, the alcohol leaving the neck, and the share of the
 *               flask the two strains hold when the week ends.
 *   2 Nails   - the result stays up; two short chips land the point.
 *
 * Canvas: a week of one flask filling with the wrong yeast is motion; the
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, font, mix, darken, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAB, PER_GRAM_AIR, PER_GRAM_SEALED, CARD, RIVAL, RivalWeek, co2Mass,
  drawBench, drawFlask, drawOxygen, drawVapour, drawLightPool, drawWeekTrack, drawRecord, g1, g2, one,
} from './PasteurKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const FL = { cx: 224, base: 340, hw: 84, h: 214, nw: 22 };
const PANEL = { x: 366, w: 280, barY: 210, barH: 32 };
const HOST = "Kabir's yeast", GUEST = 'the cousin';

export class PasteurYeastSceneNoSwitch extends StoryScene {
  static CONTINUOUS = false;      // the week is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if in which the yeast cannot switch between the two pipelines. Commit to a prediction first, then ' +
    'turn the dial. With the real rule, the open flask sips its sugar, grows well, makes no alcohol and the two ' +
    'strains end in a dead heat. With Kabir rule on, the open flask gulps sugar at about nine grams for every ' +
    'gram of new yeast, pours alcohol out into the air, grows poorly, and the cousin that can switch ends up ' +
    'with ninety-one per cent of the flask.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'no-switch yeast: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'no-switch yeast: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run the week again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._w = new RivalWeek();
    this.mode = 'off';
    this._dialled = false;
    this._shownAt = -1;
  }

  enter(stage) {
    const w = new RivalWeek();
    if (stage === S_NAILS) { w.noSwitch = this.mode === 'on'; w.days = LAB.days; }
    this._w = w;
    if (stage === S_NAILS) { this._dialled = true; this._shownAt = 0; }
    else { this._dialled = false; this._shownAt = -1; }
    this.requestUiUpdate?.();
  }

  // -- controls ------------------------------------------------------------------

  isControlHidden(id) {
    const w = this._w;
    if (id === 'off' || id === 'on') return this.stage === S_SETUP;
    if (id === 'again') return this.stage === S_SETUP || w.running;
    return true;
  }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._shownAt = -1;
      this._w.start(id === 'on');
    } else if (id === 'again') {
      this._shownAt = -1;
      this._w.start(this.mode === 'on');
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (p.x > PANEL.x - 20 && p.x < PANEL.x + PANEL.w + 20 && p.y > 140 && p.y < 320) {
      if (this._w.running) return;
      this._w.start(this.mode === 'on');
      this._shownAt = -1;
    }
  }

  // -- frame ----------------------------------------------------------------------

  update(d) {
    const w = this._w;
    const was = w.running;
    w.step(d);
    if (was && !w.running) this._shownAt = this.age;
  }

  busy() { return this._w.busy; }

  // -- draw -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    drawLightPool(ctx, c, FL.cx, 342, 140, 30);
    drawLightPool(ctx, c, 506, 342, 150, 26);
    const w = this._w;
    const st = w.state;
    const g = drawFlask(ctx, c, t, {
      ...FL, air: true, share: 1 - w.share,
      juice: 1 - st.used / LAB.startSugar, grown: st.grown, alcohol: 0,
      co2: co2Mass(st.used, st.grown, st.alcohol),
      mood: w.noSwitch ? 'sad' : 'happy',
    });
    drawOxygen(ctx, c, g, t, 1);
    drawVapour(ctx, c, g, t, w.noSwitch ? Math.min(1, st.alcohol / LAB.sealed.alcohol) : 0);
    drawKabir(ctx, c, 74, 350, 0.5, this.stage === S_SETUP ? 'proud' : w.noSwitch ? 'oops' : 'think', t);
    this._top(ctx, c, t);
    this._panel(ctx, c, t);
    this._record(ctx, c, t);
    this._chips(ctx, c, t);
  }

  _top(ctx, c) {
    const name = {
      [S_SETUP]: "Kabir's rule", [S_RUN]: 'one open flask, one week', [S_NAILS]: 'what this nails',
    }[this.stage];
    pill(ctx, c, name, 18, 42, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'one week', 196, 76, { bg: c.labelMuted, size: 14, align: 'right' });
    drawWeekTrack(ctx, c, 288, 76, this._w.days);
  }

  /** The share of the flask the two strains hold, and the chips around it. */
  _panel(ctx, c, t) {
    const w = this._w;
    const st = this.stage;
    const host = st === S_SETUP ? RIVAL.tie : w.share;      // Kabir's share
    const done = this._shownAt >= 0;
    const pop = done ? popAt(this.age - this._shownAt, 0.12) : null;

    if (st === S_SETUP) {
      pill(ctx, c, 'predict first', 506, 146, { bg: c.accent, size: 15 });
    } else if (st === S_NAILS) {
      const p = popAt(this.age, 0.35);
      if (p) pill(ctx, c, 'the switch is worth a lot', 506, 146, { bg: c.good, size: 15, ...p });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then watch', 506, 146, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else if (w.running) {
      pill(ctx, c, `Kabir's rule: ${w.rule}`, 506, 146, { bg: w.noSwitch ? c.warning : c.good, size: 15 });
    } else {
      pill(ctx, c, `Kabir's rule: ${w.rule}`, 506, 146, { bg: w.noSwitch ? c.warning : c.good, size: 15 });
    }

    pill(ctx, c, HOST, 420, 182, { bg: c.s2, size: 14 });
    pill(ctx, c, GUEST, 600, 182, { bg: c.s3, size: 14 });

    // the bar: the cousin's share grows from half to nearly all
    const bx = PANEL.x, bw = PANEL.w, by = PANEL.barY, bh = PANEL.barH;
    rr(ctx, bx, by + 4, bw, bh, 9);
    ctx.fillStyle = darken(c.bgDeep, 0.25);
    ctx.fill();
    const hostK = Math.max(0.05, host);
    rr(ctx, bx, by, bw, bh, 9);
    ctx.fillStyle = darken(c.s3, 0.3);
    ctx.fill();
    rr(ctx, bx, by - 3, bw, bh, 9);
    ctx.fillStyle = c.s3;
    ctx.fill();
    const hw2 = bw * hostK;
    rr(ctx, bx + 2, by + 1, hw2, bh - 8, 8);
    ctx.fillStyle = darken(c.s2, 0.35);
    ctx.fill();
    rr(ctx, bx, by - 3, hw2, bh, 9);
    ctx.fillStyle = c.s2;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx + hw2, by - 8);
    ctx.lineTo(bx + hw2, by + bh + 4);
    ctx.strokeStyle = alpha(c.bgDeep, 0.45);
    ctx.lineWidth = 3;
    ctx.stroke();
    if (pop) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(c, 800, 16, true);
      ctx.fillStyle = c.bgDeep;
      ctx.fillText(`${Math.round(host * 100)}%`, bx + Math.max(hw2 / 2, 24), by + bh / 2 + 1);
      ctx.fillText(`${Math.round((1 - host) * 100)}%`, bx + hw2 + (bw - hw2) / 2, by + bh / 2 + 1);
    }

    if (st === S_SETUP) {
      pill(ctx, c, 'sugar use in the open flask?', 506, 278, { bg: c.warning, size: 15 });
      return;
    }
    if (st === S_NAILS) {
      const p = popAt(this.age, 0.9);
      if (p) pill(ctx, c, 'oxygen pulls the pipeline', 506, 278, { bg: c.accent, size: 15, ...p });
      return;
    }
    if (pop) {
      const guest = Math.round((1 - host) * 100);
      pill(ctx, c, guest > 60 ? `the cousin keeps the flask: ${guest}%` : 'a dead heat: half each',
        506, 278, { bg: guest > 60 ? c.bad : c.good, size: 15, ...pop });
      pill(ctx, c, guest > 60 ? 'the cousin grows 10 times faster' : 'both strains grow alike', 506, 320,
        { bg: guest > 60 ? c.warning : c.good, size: 15, ...popAt(this.age - this._shownAt, 0.35) });
    }
  }

  /** The week's record, filled in only once the week is done. */
  _record(ctx, c) {
    const w = this._w;
    const done = w.days >= LAB.days || this._shownAt >= 0;
    const off = { grown: LAB.air.grown, alcohol: 0, ratio: PER_GRAM_AIR, coins: LAB.coinsAir };
    const on = { grown: LAB.sealed.grown, alcohol: LAB.sealed.alcohol, ratio: PER_GRAM_SEALED, coins: LAB.coinsSealed };
    const row = (label, a, b) => ({ label, air: done ? a : null, sealed: done ? b : null });
    drawRecord(ctx, c, [
      row('sugar per gram', `${one(off.ratio)} g`, `${one(on.ratio)} g`),
      row('yeast grown', g2(off.grown), g2(on.grown)),
      row('alcohol made', g1(off.alcohol), g1(on.alcohol)),
      row('coins per glucose', `${off.coins}`, `${on.coins}`),
    ], { airName: 'the real rule', sealName: "Kabir's rule" });
  }

  /** The one chip that says what this beat wants. */
  _chips(ctx, c, t) {
    const w = this._w;
    if (this.stage === S_SETUP) return;
    const y = 84;
    if (w.running) {
      pill(ctx, c, 'the week is running', 340, y, { bg: c.accent, size: 15 });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (w.noSwitch) {
      pill(ctx, c, 'alcohol into the air', 340, y, { bg: c.warning, size: 15 });
    } else {
      pill(ctx, c, 'sips its sugar, grows well', 340, y, { bg: c.good, size: 15 });
    }
  }
}
