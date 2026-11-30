// hand-tuned (P-105-05 part 2): the toy engine, the leaf, its steps, the beads and both wheels are drawn here
/**
 * LedgerDuelOpener - lesson 05-10-06 opener (motif: two-engines). On the workshop counter a toy steam
 * engine sits over a flame: its boiler steams and its flywheel spins. Beside it a big leaf stands
 * in the light: a ray lifts a gold bead to the top, the bead steps down three steps, and at the
 * bottom it turns a small wheel; then the next. Both turn a fall into work.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, heat, steam, ball, kv } from '../shared/OpenerKit.js';

const SY = 376, EX = 450, LX = 860;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const fly = [[1.0, 0], [2.0, 1.5], [9.6, 40]];
const STEPS = [[LX - 36, SY - 180], [LX - 10, SY - 148], [LX + 16, SY - 116], [LX + 44, SY - 84]];
const CYCLE = 1.6, C0 = 2.2;                        // a bead's round on the leaf: lift, three steps, wheel
const lw = (t) => { let a = 0; for (let k = 0; k < 6; k++) a += sm(cl((t - C0 - k * CYCLE - 1.2) / 0.4)) * Math.PI / 2; return a; };

const engine = { id: 'engine', kind: 'draw', at: [EX, SY], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // legs and boiler
  ctx.fillStyle = tones.glass; ctx.fillRect(-60, -60, 8, 60); ctx.fillRect(52, -60, 8, 60);
  ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -100, 80, 44, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillRect(-12, -170, 24, 34); ctx.strokeRect(-12, -170, 24, 34);
  // the flywheel to the right, linked to a piston that slides
  const a = kv(fly, t), wx = 130, wy = -100, wr = 48;
  const cx = wx + Math.cos(a) * 26, cy = wy + Math.sin(a) * 26;
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(70, -100); ctx.lineTo(cx, cy); ctx.stroke();
  ctx.fillStyle = tones.glass; ctx.fillRect(wx - 5, wy, 10, -wy);
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.lineWidth = 4;
  for (let k = 0; k < 4; k++) { const b = a + k * Math.PI / 2; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(b) * wr, wy + Math.sin(b) * wr); ctx.stroke(); }
  ctx.globalAlpha = A;
} };

const leaf = { id: 'leaf', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the leaf plate on a stem
  ctx.fillStyle = tones.glass; ctx.fillRect(LX - 4, SY - 60, 8, 60);
  ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(LX, SY - 60); ctx.bezierCurveTo(LX - 130, SY - 110, LX - 90, SY - 230, LX, SY - 250);
  ctx.bezierCurveTo(LX + 90, SY - 230, LX + 130, SY - 110, LX, SY - 60); ctx.fill(); ctx.stroke();
  // three steps across the leaf
  ctx.fillStyle = tones.lite;
  STEPS.slice(0, 3).forEach(([x, y]) => { ctx.fillRect(x - 18, y, 36, 7); });
  // the small wheel at the bottom
  const wx = LX + 60, wy = SY - 70, a = lw(t);
  ctx.strokeStyle = tones.water; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(wx, wy, 20, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 4; k++) { const b = a + k * Math.PI / 2; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(b) * 20, wy + Math.sin(b) * 20); ctx.stroke(); }
  // beads: a ray lifts one to the top step, it steps down and runs into the wheel
  for (let k = 0; k < 5; k++) {
    const s = (t - C0 - k * CYCLE) / CYCLE;
    if (s < 0 || s > 1) continue;
    let x, y;
    if (s < 0.25) {
      const u = sm(s / 0.25); x = LX + 30 + (STEPS[0][0] - LX - 30) * u; y = SY - 70 + (STEPS[0][1] - SY + 70) * u;
      ctx.globalAlpha = A * (1 - s / 0.25); ctx.strokeStyle = tones.gold; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(LX - 200, SY - 280); ctx.lineTo(x, y - 10); ctx.stroke(); ctx.globalAlpha = A;
    } else {
      const u = (s - 0.25) / 0.75 * 3, i = Math.min(2, Math.floor(u)), f = Math.min(1, u - i);
      const [x0, y0] = STEPS[i], [x1, y1] = STEPS[i + 1];
      x = x0 + (x1 - x0) * f; y = y0 + (y1 - y0) * f * f - Math.sin(Math.PI * f) * 10;
    }
    ball(ctx, tones, x, y - 9, 9, 'gold');
  }
  ctx.globalAlpha = A;
} };

export class LedgerDuelOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the workshop counter a toy steam engine sits over a flame: its '
    + 'boiler steams and its flywheel spins. Beside it a big leaf stands in the light. A ray lifts a '
    + 'gold bead to the top of the leaf, the bead steps down three steps, and at the bottom it turns '
    + 'a small wheel; then the next bead does the same. Ajji points. The question appears: Is a steam '
    + 'engine alive by our Ledger?';
  static OPEN = opener({
    backdrop: '../../media/L02-01-04/open-bg.jpg',
    question: 'Is a steam engine alive by our Ledger?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 340, 1.2], [6.5, 660, 344, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...heat([EX, SY], { w: 110, n: 6, h: 44, t0: 0.5, light: 120 }),
      engine,
      ...steam([EX, SY - 174], { t0: 1.0, t1: 9.6, n: 4, rise: 100, w: 30 }),
      leaf,
      ...ring([LX, SY - 140], { t0: 6.0, r: 140, tone: 'warm' }),
      ...cast('ajji-point-explain', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
