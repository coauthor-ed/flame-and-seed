/**
 * TakeItApartScene - blk-l01-01-03-s02 (observe). Kabir's shelf of seven
 * samples against three tools: pick a sample, pick a tool, watch it run, and
 * the record card fills in (came apart / new stuff / no change).
 *
 * Beats (splitSteps counts 4):
 *   0 Lens   - tools at real size; bubbles under the wires far bigger than life.
 *   1 Boxes  - the seven samples pop onto the shelf, each a "?" black box.
 *   2 Tools  - sieve + magnet, evaporate, current pop in, one per bullet.
 *   3 Play   - tap a sample (or the select), then a tool; 21 runs fill the record;
 *              confetti when every sample has met every tool.
 *
 * Canvas: shaking sieve, falling grains, a magnet lifting a nail, a pan boiling
 * dry, bubbles collecting over the wires. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, font, rr, mix, darken, lighten, drawWall, drawShelf, drawCard, sparkle,
} from '../shared/StoryKit.js';
import {
  SAMPLES, SAMPLE_IDS, TOOLS, TOOL_IDS, DISSOLVED, Bench, drawSample, drawRig, drawToolIcon, drawRecord,
  kindColor, tickChip, RECORD,
} from './TakeApartKit.js';

const S_LENS = 0, S_BOXES = 1, S_TOOLS = 2, S_PLAY = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BOXES, dwellMs: null }],
  [{ idx: S_TOOLS, dwellMs: null }],
  [{ idx: S_PLAY, dwellMs: null }],
];

const SHELF_Y = 112;
const slotX = (i) => 56 + i * 95;
const BENCH_X = 200, COUNTER_Y = 440, TOOL_ROW_Y = 488;

export class TakeItApartScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Seven samples from the shelf (khichdi, air, water, salt, sugar, an iron nail, burned steel wool) and three ' +
    'tools: sieve and magnet, evaporation, electric current. The sieve pulls dal out of the khichdi; evaporation ' +
    'gives salt back from salt water and chars sugar black; current splits water, and salt water, into new gases. ' +
    'Nothing splits the nail or the burned wool.';

  static CONTROLS = [
    { type: 'select', id: 'sample', label: 'Sample:', options: SAMPLE_IDS.map((s) => ({ value: s, label: SAMPLES[s].name })) },
    { type: 'button', id: 'sieve', label: 'Sieve + magnet' },
    { type: 'button', id: 'heat', label: 'Evaporate' },
    { type: 'button', id: 'current', label: 'Current' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new Bench();
    this._doneAt = -1;
    this._allAt = -1;
    this._toolHits = [];
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => drawToolIcon(g, c, 'sieve', x + 6, y, 1.1), text: 'sieve, hot plate, wires: real size' },
      {
        icon: (g, x, y) => {
          for (const [dx, dy, r] of [[-6, 5, 7], [7, -4, 9], [-4, -9, 5]]) {
            g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
            g.fillStyle = mix(c.bgSurface, c.glass, 0.6); g.fill();
          }
        },
        text: 'bubbles: far bigger than life',
      },
    ];
  }

  enter(stage) {
    this._bench.clear();
    this._doneAt = -1;
    this._allAt = -1;
  }

  isControlHidden() { return this.stage !== S_PLAY; }
  isControlDisabled() { return this._bench.busy; }
  getControlValue(id) { return id === 'sample' ? this._bench.sample : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sample') this._bench.pick(value);
    else if (TOOLS[id]) this._startRun(id);
    this.requestUiUpdate?.();
  }

  _startRun(tool) {
    this._bench.picked = true;
    this._bench.run(tool);
    this._doneAt = -1;
  }

  pointerUp(p) {
    if (this.stage !== S_PLAY || this._bench.busy) return;
    if (p.y > 36 && p.y < 156) {
      const i = Math.round((p.x - 56) / 95);
      // A tap on the shelf has to reach the control bar too, or the Sample
      // select goes on naming the sample before this one while the bench has
      // already moved on.
      if (i >= 0 && i < SAMPLE_IDS.length && Math.abs(p.x - slotX(i)) < 46) {
        this._bench.pick(SAMPLE_IDS[i]);
        this.requestUiUpdate?.();
      }
      return;
    }
    const hit = this._toolHits.find((r) => p.x >= r.x0 && p.x <= r.x0 + r.w && Math.abs(p.y - TOOL_ROW_Y) < 24);
    if (hit) this._startRun(hit.id);
  }

  update(d) {
    if (this._bench.step(d)) {
      this._doneAt = this.clock;
      if (this._bench.allDone && this._allAt < 0) {
        this._allAt = this.clock;
        this.celebrate(RECORD.x + RECORD.w / 2, 300, 34);
      }
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._bench.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const b = this._bench;
    const st = this.stage;
    const age = st === S_LENS ? 9 : this.age;
    // Shelf of samples, each in its crate.
    drawShelf(ctx, c, 10, 670, SHELF_Y);
    SAMPLE_IDS.forEach((id, i) => {
      const x = slotX(i);
      const q = st === S_BOXES ? popAt(age, 0.15 + i * 0.12) : { scale: 1, alpha: 1 };
      if (!q) return;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      const sel = st === S_PLAY && b.picked && b.sample === id;
      rr(ctx, x - 42, 40 + 4, 84, 70, 10);
      ctx.fillStyle = darken(c.s5, 0.8);
      ctx.fill();
      rr(ctx, x - 42, 40, 84, 70, 10);
      ctx.fillStyle = darken(c.s5, 0.62);
      ctx.fill();
      if (sel) { ctx.strokeStyle = c.accent; ctx.lineWidth = 4; ctx.stroke(); }
      if (!sel || !b.tool) drawSample(ctx, c, id, x, SHELF_Y - 4, 0.95 * (q.scale ?? 1), t);
      ctx.restore();
      const done = b.doneFor(id);
      // The tick is drawn as a path (tickChip), not the U+2713 glyph: a font stack
      // without that code point renders an empty tofu box.
      if (st !== S_LENS) {
        if (done) tickChip(ctx, c, x + 32, 44, { size: 14 });
        else pill(ctx, c, '?', x + 32, 44, { bg: c.labelMuted, size: 14 });
      }
      pill(ctx, c, SAMPLES[id].name, x, SHELF_Y + 30, { bg: sel ? c.accent : c.labelMuted, size: 14, alpha: q.alpha });
    });
    // Bench and record.
    drawShelf(ctx, c, 12, 404, COUNTER_Y);
    drawRecord(ctx, c, b.record, { sample: st === S_PLAY && b.picked ? b.sample : null });
    if (st === S_LENS) return;
    if (st === S_BOXES) {
      this._drawBigBox(ctx, c, t);
      const q = popAt(age, 1.2);
      if (q) pill(ctx, c, '7 black boxes', BENCH_X, 200, { bg: c.warning, size: 15, ...q });
      const q2 = popAt(age, 1.6);
      if (q2) pill(ctx, c, '3 tools', 70, TOOL_ROW_Y - 40, { bg: c.s5, size: 15, ...q2 });
      this._drawToolRow(ctx, c, t);
      return;
    }
    if (st === S_TOOLS) {
      TOOL_IDS.forEach((k, i) => {
        const x = 30 + i * 124;
        const q = popAt(age, 0.3 + i * 0.5);
        if (!q) return;
        drawCard(ctx, c, x, 206, 112, 150, q.alpha);
        ctx.save();
        ctx.globalAlpha *= q.alpha;
        drawToolIcon(ctx, c, k, x + 56, 270, 2.2 * Math.min(1.1, q.scale));
        ctx.restore();
        const tag = ['un-mix', 'boil off', 'split'][i];
        pill(ctx, c, tag, x + 56, 336, { bg: [c.s3, c.flame, c.warning][i], size: 14, ...q });
      });
      this._drawToolRow(ctx, c, t);
      return;
    }
    // Play.
    if (b.tool) {
      drawRig(ctx, c, b.tool, b.sample, BENCH_X, COUNTER_Y, b.u, t);
      pill(ctx, c, `${SAMPLES[b.sample].name}${DISSOLVED[b.sample] && b.tool !== 'sieve' ? ' in water' : ''} \u00b7 ${TOOLS[b.tool].name}`,
        16, 176, { bg: c.labelMuted, size: 14, align: 'left' });
    } else {
      drawSample(ctx, c, b.sample, BENCH_X, COUNTER_Y - 2, 1.7, t);
    }
    if (b.last && this._doneAt >= 0) {
      const q = popAt(this.clock - this._doneAt, 0);
      if (q) {
        const r = pill(ctx, c, b.last.label, 16, 214, { bg: kindColor(c, b.last.kind), size: 16, align: 'left', ...q });
        if (b.last.kind !== 'none' && q.alpha >= 1) sparkle(ctx, r.x0 + r.w + 10, 204, 7, kindColor(c, b.last.kind));
      }
    }
    if (this._allAt >= 0) {
      const q = popAt(this.clock - this._allAt, 0.3);
      if (q) pill(ctx, c, 'all 21 tested!', RECORD.x + RECORD.w - 12, RECORD.y, { bg: c.good, size: 14, align: 'right', ...q });
    } else if (!b.busy) {
      const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
      if (!b.picked) pill(ctx, c, 'tap a sample', BENCH_X, 250, { bg: c.accent, size: 15, ...pulse });
      else if (!b.tool) pill(ctx, c, 'now a tool', BENCH_X, TOOL_ROW_Y - 44, { bg: c.accent, size: 15, ...pulse });
    }
    this._drawToolRow(ctx, c, t);
  }

  _drawBigBox(ctx, c, t) {
    const x = BENCH_X, y = COUNTER_Y, w = 150, h = 120;
    const wob = Math.sin(t * 3) * 0.04 * Math.max(0, 1 - this.age / 6);
    rr(ctx, x - w / 2, y - h + 5, w, h, 12);
    ctx.fillStyle = darken(c.s5, 0.8);
    ctx.fill();
    rr(ctx, x - w / 2, y - h, w, h, 12);
    ctx.fillStyle = darken(c.s5, 0.62);
    ctx.fill();
    ctx.save();
    ctx.translate(x - w / 2 - 4, y - h);
    ctx.rotate(-0.06 - wob);
    rr(ctx, 0, -14, w + 8, 20, 8);
    ctx.fillStyle = darken(c.s5, 0.45);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = lighten(c.glass, 0.85);
    ctx.font = font(c, 800, 64, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', x, y - h / 2 + 4);
  }

  _drawToolRow(ctx, c, t) {
    const b = this._bench;
    const live = this.stage === S_PLAY;
    let x = 18;
    this._toolHits = [];
    for (const k of TOOL_IDS) {
      const on = live && b.tool === k;
      const r = pill(ctx, c, TOOLS[k].name, x + 30, TOOL_ROW_Y, { bg: on ? c.accent : c.labelMuted, size: 14, align: 'left' });
      rr(ctx, x, TOOL_ROW_Y - 15, 30, 30, 15);
      ctx.fillStyle = darken(c.bgSurface, 0.2);
      ctx.fill();
      drawToolIcon(ctx, c, k, x + 15, TOOL_ROW_Y, 0.85);
      this._toolHits.push({ id: k, x0: x, w: r.w + 30 });
      x += r.w + 40;
    }
  }
}
