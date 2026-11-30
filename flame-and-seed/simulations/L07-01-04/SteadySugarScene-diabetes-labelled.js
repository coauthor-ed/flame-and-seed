/**
 * SteadySugarScene-diabetes-labelled - blk-l07-01-04-s04 (explain). The two
 * kinds of diabetes, one picture per paragraph: the sugar line that will not
 * come down; the defenders eating the insulin cells, so nothing is made; the
 * pancreas shouting at deaf receptors, so nothing is heard; the same four places
 * damaged by ten years of it; and the two different fixes.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Two kinds- the one line, high in both, and the two ways it got there.
 *                Tap a way to light it.
 *   1 No cells  - the defenders destroy the insulin cells; no insulin is made;
 *                the line climbs, spills into urine and the water follows, and
 *                the body burns fat instead and wastes. An injection replaces
 *                the missing message, and the line answers.
 *   2 Deaf      - the pancreas makes more and more while the cells hear less
 *                and less; exercise and diet make them hear better, medicines
 *                help, and an injection helps least of all. Tap the hearing to
 *                turn it up and down.
 *   3 Same route- ten years of sugar too high, either way: vessels, eyes,
 *                kidneys and nerves, all four worn by the same excess.
 *   4 Two fixes - the sugar thermostat broken twice over, and the fix that
 *                belongs to each.
 *
 * Canvas: the day's line, the gland and the cell it is talking to, fat being
 * burned for fuel, and four organs closing up over ten years. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  NUM, LAY, ORGANS, SHOT_HOUR, DAMAGED_AT, DayRun, TenYears, healthyDay,
  drawBoard, drawPanel, drawChartFrame, drawLine, drawHead, drawMark,
  drawPancreas, drawMessage, drawCell, drawMeter, drawDip, drawGlass, drawVial,
  drawOrgan, damageBar, drawFlame, points, plotX, plotY,
  pill, popAt, font, alpha, mix, darken, lighten, ellipse, blob, rr, W, H,
} from './SteadySugarKit.js';

const S_KINDS = 0, S_NOCELLS = 1, S_DEAF = 2, S_ROUTE = 3, S_FIXES = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_KINDS, dwellMs: null }],
  [{ idx: S_NOCELLS, dwellMs: null }],
  [{ idx: S_DEAF, dwellMs: null }],
  [{ idx: S_ROUTE, dwellMs: null }],
  [{ idx: S_FIXES, dwellMs: null }],
];

/** The two kinds, as the slide names them. */
const KINDS = {
  nocells: { name: 'no insulin cells', short: 'no cells', col: 's1', who: 'childhood', fix: 'inject insulin', hear: 1 },
  deaf: { name: 'deaf receptors', short: 'deaf', col: 's5', who: 'adults, slowly', fix: 'a different fix', hear: NUM.DEAF_HEAR },
};
/** The tap targets on the two-kind beat, in design coordinates. */
const PICK = { nocells: { x: 24, y: 300, w: 310, h: 200 }, deaf: { x: 346, y: 300, w: 310, h: 200 } };
/** What the ten years do to the body, in the order the slide lists it. */
const ROUTE = ['vessels', 'eyes', 'kidneys', 'nerves'];

export class SteadySugarSceneDiabetesLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Diabetes is the sugar thermostat broken, and there are two main kinds. The blood glucose line is high in both, '
    + 'and it is high for different reasons. In the first, which often comes on in childhood or youth, the body\'s own '
    + 'defences destroy the cells that make insulin, so no insulin is made at all: the line climbs after every meal '
    + 'and spills into the urine, water follows it by osmosis and the body is thirsty, and unable to take glucose into '
    + 'its cells it burns fat instead and wastes. Insulin injections replace the missing message and life goes on, '
    + 'because the receptors themselves were fine. In the second, the commoner kind, insulin is made but the receptors '
    + 'and their relays answer weakly: the pancreas makes more and more while the cells hear less and less, so the '
    + 'insulin in the blood reads high. It comes on slowly in adults and is linked to weight, diet and inheritance. '
    + 'Exercise and diet make the cells hear better and medicines help, but injected insulin helps least, because the '
    + 'message is not what is missing. Uncontrolled, both kinds damage the body by the same route, years of sugar too '
    + 'high: the blood vessels, the eyes, the kidneys and the nerves all suffer. So removing the hormone and injecting '
    + 'it cures the symptom, while removing the receptor\'s hearing needs a different fix: the same sign, two diseases.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Show it again' }];

  constructor(container, config) {
    super(container, config);
    this._kind = 'nocells';
    this._highlight = 'nocells';
    this._hearing = 0;         // 0..1: how well the deaf cell hears, tapped on beat 2
    this._shot = 0;            // the injection replay
    this._years = new TenYears();
    this._fat = 0;             // how much fat has been burned, on beat 1
  }

  // -- the stage --------------------------------------------------------------------

  enter(stage) {
    this._fat = 0;
    this._shot = 0;
    // both day runs are pure functions of which kind this beat is about, so a
    // fresh beat starts with none cached: nothing from an earlier beat survives
    this._dayCache = null;
    this._fixCache = null;
    this._years = new TenYears();
    if (stage === S_KINDS) { this._kind = 'nocells'; this._highlight = 'nocells'; this._hearing = 0; }
    if (stage === S_NOCELLS) { this._kind = 'nocells'; this._highlight = 'nocells'; this._shot = 0.0001; }
    if (stage === S_DEAF) { this._kind = 'deaf'; this._highlight = 'deaf'; this._hearing = 0; }
    if (stage === S_ROUTE || stage === S_FIXES) {
      this._kind = 'nocells';
      this._highlight = 'nocells';
      this._years.play(9.8);
    }
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage !== S_NOCELLS; }
  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id) || id !== 'again') return;
    this._shot = 0.0001;
    this._fat = 0;
    this.requestUiUpdate?.();
  }

  // -- the frame --------------------------------------------------------------------

  update(d) {
    if (this.stage === S_NOCELLS && this._shot > 0 && this._shot < 1) {
      this._shot = Math.min(1, this._shot + d / 2.6);
      if (this._shot >= 1) this._shot = 0;
    }
    if (this.stage === S_NOCELLS && this._fat < 1) this._fat = Math.min(1, this._fat + d / 9);
    if (this._years.moving() && this._years.step(d) === 'end') this._shot = 0.0001;
  }

  busy() {
    // the fat burning down and the injection replay both change the picture,
    // so the loop stays awake until they finish
    if (this.stage === S_NOCELLS && (this._shot > 0 || this._fat < 1)) return true;
    return this._years.moving();
  }

  draw(ctx, c, t) {
    drawBoard(ctx, c);
    const stage = this.stage;
    this._head(ctx, c, t);
    this._line(ctx, c, t);
    if (stage === S_KINDS) { this._kinds(ctx, c, t); return; }
    if (stage === S_NOCELLS || stage === S_DEAF) { this._gland(ctx, c, t); this._about(ctx, c, t); }
    if (stage === S_ROUTE) this._route(ctx, c, t);
    if (stage === S_FIXES) this._fixes(ctx, c, t);
  }

  /** The strip along the top: which paragraph of the slide this is. */
  _head(ctx, c, t) {
    const names = ['two kinds', 'no insulin cells', 'deaf receptors', 'one route', 'two fixes'];
    pill(ctx, c, names[this.stage] ?? '', 20, LAY.head, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, this.stage === S_ROUTE ? 'ten years, 11 s' : 'the day, in 13 s', 660, LAY.head, {
      bg: c.labelMuted, size: 14, align: 'right',
    });
    void t;
  }

  /** The glucose line, the one thing both paragraphs are about. */
  _line(ctx, c, t) {
    drawPanel(ctx, c, LAY.chart, null, { col: c.s1 });
    const years = this.stage === S_ROUTE;
    drawChartFrame(ctx, c, {
      span: years ? 10 : 24,
      axis: 'blood glucose, mmol/L',
      ticks: years ? [0, 2, 4, 6, 8, 10] : [0, 6, 12, 18, 24],
    });
    if (!this._healthy) this._healthy = healthyDay();
    if (this.stage === S_FIXES) {
      for (const key of ['nocells', 'deaf']) {
        const p2 = points(this._fixRun(key), 24, 1);
        drawLine(ctx, c, p2, c[KINDS[key].col], { w: 4 });
        drawHead(ctx, c, p2[p2.length - 1][0], p2[p2.length - 1][1], c[KINDS[key].col]);
      }
      pill(ctx, c, 'both given the same injection', LAY.plate.x1 - 8, LAY.plate.y + 16, {
        bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
      });
      return;
    }
    if (years) {
      const k = this._years.years / 10;
      drawLine(ctx, c, this._yearPts(k), c.s5, { w: 4 });
      drawHead(ctx, c, plotX(this._years.years, 10), plotY(7.8 + Math.max(0, this._years.excess) * 1.7 * (k * (2 - k))), c.s5);
      pill(ctx, c, 'ten years of sugar too high', LAY.plate.x1 - 8, LAY.plate.y + 16, {
        bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
      });
    } else {
      drawLine(ctx, c, points(this._healthy, 24, 1), alpha(c.labelMuted, 0.5), { w: 2.5, dash: true });
      pill(ctx, c, 'the healthy day', LAY.plate.x1 - 8, LAY.plate.y + 16, {
        bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
      });
      const run = this._day();
      const upTo = this.stage === S_NOCELLS && this._shot > 0
        ? Math.max(0.02, Math.min(1, this._shot * 1.3))
        : 1;
      drawLine(ctx, c, points(run, 24, upTo), c[KINDS[this._kind].col], { w: 4 });
      const p = points(run, 24, upTo);
      if (p.length > 1) drawHead(ctx, c, p[p.length - 1][0], p[p.length - 1][1], c[KINDS[this._kind].col]);
      if (this.stage === S_NOCELLS && this._shot > 0 && this._shot < 1) this._shotMark(ctx, c, run);
    }
  }

  _yearPts(k) {
    const top = NUM.BAND[1] + Math.max(0, this._years.excess) * 1.7;
    const out = [];
    for (let i = 0; i <= 40; i++) {
      const u = (i / 40) * k;
      out.push([plotX(u * 10, 10), plotY(NUM.BAND[1] + (top - NUM.BAND[1]) * (u * (2 - u)))]);
    }
    return out;
  }

  _shotMark(ctx, c, run) {
    const x = plotX(SHOT_HOUR, 24);
    ctx.save();
    ctx.strokeStyle = c.s7;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x, LAY.plot.y);
    ctx.lineTo(x, LAY.plot.y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    pill(ctx, c, 'injection', x, LAY.plot.y - 8, { bg: c.s7, size: 14 });
  }

  /** The day's line for whichever kind this beat is about. */
  _day() {
    const key = `${this._kind}:${this.stage === S_NOCELLS && this._shot > 0}`;
    if (this._dayCache?.key !== key) {
      const r = new DayRun(this._kind);
      r.play(this.stage === S_NOCELLS && this._shot > 0 ? SHOT_HOUR : null);
      r.finish();
      this._dayCache = { key, run: r };
    }
    return this._dayCache.run;
  }

  // -- beat 0: the two kinds ---------------------------------------------------------

  _kinds(ctx, c, t) {
    for (const key of ['nocells', 'deaf']) {
      const b = PICK[key];
      const k = KINDS[key];
      const on = this._highlight === key;
      drawPanel(ctx, c, b, null, { alpha: on ? 1 : 0.5 });
      ctx.save();
      if (!on) ctx.globalAlpha = 0.62;
      const gx = b.x + 74, gy = b.y + 78;
      drawPancreas(ctx, c, gx, gy, 0.66, {
        gone: key === 'nocells', making: key === 'deaf' ? 0.9 : 0, t,
        label: null,
      });
      drawCell(ctx, c, b.x + b.w - 62, gy, 0.66, {
        t, hear: k.hear, taking: key === 'deaf' ? 0.1 : 0.85,
        mood: key === 'deaf' ? 'x' : 'ok',
      });
      ctx.restore();
      pill(ctx, c, k.name, b.x + b.w / 2, b.y + 24, { bg: c[k.col], size: 15 });
      pill(ctx, c, k.who, b.x + b.w / 2, b.y + 128, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, key === 'nocells' ? 'nothing is made' : 'nobody hears', b.x + b.w / 2, b.y + 156, {
        bg: key === 'nocells' ? c.bad : c.warning, size: 14,
      });
    }
    const q = popAt(this.age, 0.3);
    if (q) {
      pill(ctx, c, 'tap a card to light it', 150, H - 18, { bg: c.accent, size: 15, ...q });
      pill(ctx, c, 'one line, two causes', 520, H - 18, { bg: c.s5, size: 15, ...q });
    }
    void t;
  }

  // -- beats 1 and 2: the gland, the cell, and what this paragraph adds ---------------

  _gland(ctx, c, t) {
    const box = LAY.body;
    const k = KINDS[this._kind];
    const deafBeat = this.stage === S_DEAF;
    drawPanel(ctx, c, box, 'where it fails', { col: c[k.col] });
    const px = box.x + 70, py = box.y + 76;
    const cx = box.x + box.w - 60, cy = py;
    // the defenders, chewing on the insulin cells, on the first kind
    if (!deafBeat) {
      for (let i = 0; i < 3; i++) {
        const a = 0.6 + i * 1.9;
        const dx = px + Math.cos(a) * 44, dy = py + Math.sin(a) * 30;
        ctx.save();
        ctx.beginPath();
        ctx.arc(dx, dy + 2.5, 8, 0, Math.PI * 2);
        ctx.fillStyle = darken(c.s6, 0.35);
        ctx.fill();
        blob(ctx, dx, dy, 8, 7, 6, 0.14, i);
        ctx.fillStyle = c.s6;
        ctx.fill();
        for (const s of [-1, 1]) {
          ellipse(ctx, dx + s * 3.2, dy - 1, 1.7, 2);
          ctx.fillStyle = c.bgDeep;
          ctx.fill();
        }
        ctx.restore();
      }
    }
    const hear = deafBeat ? 0.04 + this._hearing * 0.96 : 1;
    const ins = deafBeat ? 40 + this._hearing * 50 : 0;
    // the shared body panel, with this paragraph's own words on it
    drawPancreas(ctx, c, px, py, 0.72, {
      gone: !deafBeat, making: deafBeat ? 0.5 + this._hearing * 0.5 : 0, t, label: null,
    });
    drawCell(ctx, c, cx, cy, 0.72, { t, hear, taking: hear > 0.3 ? 0.85 : 0.1, mood: hear > 0.3 ? 'ok' : 'x' });
    if (ins > 0) drawMessage(ctx, c, px + 32, cx - 28, cy, Math.min(1, ins / 60), hear, t);
    pill(ctx, c, deafBeat ? 'keeps making' : 'cells: none', px, py + 64, {
      bg: deafBeat ? c.warning : c.bad, size: 14,
    });
    pill(ctx, c, hear > 0.3 ? 'they hear' : 'deaf', cx, py + 64, {
      bg: hear > 0.3 ? c.good : c.bad, size: 14,
    });
    pill(ctx, c, deafBeat ? 'insulin: high' : 'insulin: zero', box.x + box.w / 2, box.y + box.h - 16, {
      bg: deafBeat ? c.warning : c.bad, size: 15,
    });
  }

  /** The right-hand card: the reading this paragraph is about, in the fewest chips. */
  _about(ctx, c, t) {
    const box = LAY.doc;
    const deafBeat = this.stage === S_DEAF;
    const run = this._day();
    const rd = run.read();
    drawPanel(ctx, c, box, deafBeat ? 'the gland shouts' : 'nothing is made', { col: deafBeat ? c.warning : c.bad });
    if (deafBeat) {
      const ins = Math.round(40 + this._hearing * 50);
      const hear = 0.04 + this._hearing * 0.96;
      const rows = [
        { label: 'insulin in blood', art: drawVial, arg: { level: Math.min(1, ins / 96) }, bg: c.warning, value: `${ins}` },
        { label: 'the cells hear', art: drawCell, arg: { hear: hear, taking: hear, mood: hear > 0.3 ? 'ok' : 'x' }, bg: hear > 0.3 ? c.good : c.bad, value: hear > 0.3 ? 'better' : 'less and less' },
        { label: 'glucose', art: drawMeter, arg: { high: true }, bg: c.bad, value: rd.top.toFixed(1) },
      ];
      rows.forEach((r, i) => {
        const y = box.y + 48 + i * 34;
        r.art(ctx, c, box.x + 24, y, 0.62, { t, ...r.arg });
        pill(ctx, c, r.label, box.x + 44, y, { bg: mix(c.labelMuted, c.bgSurface, 0.25), size: 14, align: 'left' });
        pill(ctx, c, r.value, box.x + box.w - 16, y, { bg: r.bg, size: 15, align: 'right' });
      });
      // the hearing dial, tapped: how much of the message gets through
      const y = box.y + 140;
      pill(ctx, c, 'tap: how well they hear', box.x + 16, y, { bg: c.accent, size: 14, align: 'left' });
      const bx = box.x + 20, bw = box.w - 40;
      rr(ctx, bx, y + 22, bw, 14, 7);
      ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.25);
      ctx.fill();
      rr(ctx, bx + 2, y + 24, Math.max(12, (bw - 4) * this._hearing), 10, 5);
      ctx.fillStyle = this._hearing > 0.5 ? c.good : c.warning;
      ctx.fill();
    } else {
      // the fat being burned instead, and the water following the sugar
      const fx = box.x + 52, fy = box.y + 68;
      ctx.beginPath();
      ctx.arc(fx, fy + 4, 26, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s2, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(fx, fy, 26 * (1 - 0.45 * this._fat), 0, Math.PI * 2);
      ctx.fillStyle = c.s2;
      ctx.fill();
      ellipse(ctx, fx - 9, fy - 10, 8, 4, -0.4);
      ctx.fillStyle = lighten(c.s2, 0.55);
      ctx.fill();
      if (this._fat > 0.1) drawFlame(ctx, c, fx, fy - 14, 0.5 + this._fat * 0.5, t);
      pill(ctx, c, 'fat burned', fx, box.y + 112, { bg: this._fat > 0.6 ? c.warning : mix(c.labelMuted, c.bgSurface, 0.25), size: 14 });
      // the urine: sugar in it, and the water that followed
      const ux = box.x + box.w - 96;
      drawDip(ctx, c, ux, box.y + 64, 1.1, { sugar: true });
      drawGlass(ctx, c, ux + 54, box.y + 72, 0.95, { level: 0.2 });
      pill(ctx, c, 'sugar, then water', ux - 8, box.y + 112, { bg: c.s2, size: 14 });
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, this._shot > 0 ? 'the line falls again' : 'thirsty all day',
        box.x + box.w / 2, box.y + box.h - 16, { bg: this._shot > 0 ? c.good : c.warning, size: 15, ...q });
    }
  }

  // -- beat 3: the same route ---------------------------------------------------------

  _route(ctx, c, t) {
    const box = LAY.body;
    drawPanel(ctx, c, box, 'four places, one cause', { col: c.bad });
    const k = this._years.years / 10;
    ORGANS.forEach((o, i) => {
      const x = box.x + 48 + i * 66;
      const d = this._years.damage[o.key] * k;
      drawOrgan(ctx, c, x, box.y + 70, 19, { kind: o.key, damage: d, col: o.col });
      // named whatever the damage reads: the card has to say which four places,
      // and ten years of this line never lifts any of them past the old 0.55 gate
      pill(ctx, c, o.name, x, box.y + 112, { bg: d > DAMAGED_AT ? c.bad : c.labelMuted, size: 14 });
    });
    // one route out of the line, drawn once and shared by all four
    const fromX = box.x + 48, fromY = box.y + 142;
    ctx.save();
    ctx.strokeStyle = alpha(c.bad, 0.7);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(fromX - 18, fromY - 4);
    ctx.lineTo(box.x + box.w - 20, fromY - 4);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    pill(ctx, c, 'sugar too high, year on year', box.x + box.w / 2, fromY + 20, { bg: c.bad, size: 15 });

    const dbox = LAY.doc;
    drawPanel(ctx, c, dbox, 'either kind, the same four', { col: c.bad });
    ORGANS.forEach((o, i) => {
      const y = dbox.y + 48 + i * 34;
      const d = this._years.damage[o.key] * k;
      pill(ctx, c, ROUTE[i], dbox.x + 16, y, { bg: mix(c.labelMuted, c.bgSurface, 0.25), size: 14, align: 'left' });
      damageBar(ctx, c, dbox.x + 108, y, 92, d, { text: d > DAMAGED_AT ? 'damaged' : d > 0.2 ? 'wearing' : 'intact' });
    });
    void t;
  }

  // -- beat 4: two fixes, one sign ----------------------------------------------------

  _fixes(ctx, c, t) {
    const box = LAY.body;
    drawPanel(ctx, c, box, 'the same sign, two diseases', { col: c.s5 });
    // the sign, once, in the middle
    const gx = box.x + box.w / 2, gy = box.y + 58;
    rr(ctx, gx - 92, gy - 30, 184, 60, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, gx - 92, gy - 34, 184, 60, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.s5;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawHead(ctx, c, gx - 58, gy - 4, c.bad, 9);
    pill(ctx, c, 'sugar stays high', gx + 22, gy - 4, { bg: c.bad, size: 15 });

    // what each fix actually does to the line, one row each
    for (const [i, key] of ['nocells', 'deaf'].entries()) {
      const k = KINDS[key];
      const done = key === 'nocells';
      const end = this._fixRun(key).read().end;
      pill(ctx, c, `${k.fix}: ${done ? 'down to' : 'still'} ${end.toFixed(1)}`,
        gx, gy + 80 + i * 34, { bg: done ? c.good : c.bad, size: 15 });
    }
    // the gland and the cell, one last time, small
    drawPancreas(ctx, c, box.x + 50, gy + 44, 0.4, { gone: false, making: 0.6, t, label: null });
    drawCell(ctx, c, box.x + box.w - 50, gy + 44, 0.4, { t, hear: 0.5, taking: 0.3, mood: 'strain' });

    const dbox = LAY.doc;
    drawPanel(ctx, c, dbox, 'what each one needs', { col: c.s2 });
    const rows = [
      ['no insulin cells', 'inject insulin', c.s1, 'the message is missing'],
      ['deaf receptors', 'cells that hear', c.s5, 'the receiver is missing'],
    ];
    rows.forEach(([who, fix, col], i) => {
      const y = dbox.y + 46 + i * 58;
      pill(ctx, c, who, dbox.x + 16, y, { bg: col, size: 14, align: 'left' });
      pill(ctx, c, fix, dbox.x + 16, y + 28, { bg: c.labelMuted, size: 14, align: 'left' });
    });
    const q = popAt(this.age, 0.35);
    if (q) pill(ctx, c, 'same sign, two diseases', dbox.x + dbox.w / 2, dbox.y + dbox.h - 16, { bg: c.s5, size: 15, ...q });
    void t;
  }

  /** A day with the injection already given, so the fix can be read off. */
  _fixRun(kind) {
    const key = `fix:${kind}`;
    if (this._fixCache?.key !== key) {
      const r = new DayRun(kind);
      r.play(SHOT_HOUR);
      r.finish();
      this._fixCache = { key, run: r };
    }
    return this._fixCache.run;
  }

  // -- tapping -----------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_KINDS) {
      for (const key of ['nocells', 'deaf']) {
        const b = PICK[key];
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          this._highlight = key;
          this._kind = key;
          this.requestUiUpdate?.();
          return;
        }
      }
      return;
    }
    if (this.stage === S_DEAF) {
      // the hearing dial: slide it left to right with the tap
      const y = LAY.doc.y + 162;
      if (p.y < y - 26 || p.y > y + 44) return;
      const bx = LAY.doc.x + 20, bw = LAY.doc.w - 40;
      const u = Math.max(0, Math.min(1, (p.x - bx) / bw));
      this._hearing = Math.round(u * 10) / 10;
      this._kind = 'deaf';
      this.requestUiUpdate?.();
    }
  }
}
