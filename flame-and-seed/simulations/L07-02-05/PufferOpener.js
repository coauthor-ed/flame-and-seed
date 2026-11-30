// hand-tuned (P-105-07): the nerve cable with its gate and plug, and the copper wire below, are drawn here
/**
 * PufferOpener - lesson 07-02-05 opener (motif: plug-gate). In front of the restaurant counter a long
 * nerve cable runs with a gate in its middle. A small red plug drops into the gate. A green wave runs
 * along the cable, reaches the plug and stops dead, twice. Below, a copper wire carries a spark all
 * the way to its end.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip, ball } from '../shared/OpenerKit.js';

const YC = 450, YW = 560, X0 = 400, X1 = 940, GX = 700;
const RUNS = [1.0, 3.2];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  ctx.globalAlpha = A * seen; ctx.lineCap = 'round';
  // the nerve cable
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(X0, YC); ctx.lineTo(X1, YC); ctx.stroke();
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 12; ctx.stroke();
  // the copper wire
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(X0, YW); ctx.lineTo(X1, YW); ctx.stroke();
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 5; ctx.stroke();
  // the green wave on the cable, stopped dead at the plug
  for (const r of RUNS) {
    const u = cl((t - r) / 1.3), x = lerp(X0, GX - 30, u);
    const die = cl((t - r - 1.3) / 0.5);
    if (t < r || die >= 1) continue;
    ctx.globalAlpha = A * (1 - die); ctx.strokeStyle = tones.leaf; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(Math.max(X0, x - 60), YC); ctx.lineTo(x, YC); ctx.stroke();
    if (die > 0) {
      ctx.strokeStyle = tones.flame; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(GX - 30, YC, 16 + 26 * die, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.globalAlpha = A * seen;
  // the gate: two posts
  ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.roundRect(GX - 13, YC + s * 14 - (s < 0 ? 34 : 0), 26, 34, 6); ctx.fill(); ctx.stroke(); }
  // the plug drops in at 0.6 s
  const p = sm(cl((t - 0.5) / 0.5));
  ball(ctx, tones, GX, lerp(YC - 230, YC, p), 20, 'flame', cl((t - 0.4) / 0.2));
  // the ends of the wire flash when the spark arrives
  for (const s of [1.7, 3.9]) {
    const f = cl((t - s) / 0.5);
    if (f <= 0 || f >= 1) continue;
    ctx.globalAlpha = A * (1 - f); ctx.strokeStyle = tones.gold; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(X1, YW, 14 + 34 * f, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class PufferOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. In front of the counter a long nerve cable runs with a gate in its '
    + 'middle. A small red plug drops into the gate. A green wave runs along the cable, reaches the plug '
    + 'and stops dead, and the same happens again. Below it a copper wire carries a spark all the way. '
    + 'Ajji folds her arms. The question appears: What happens when a toxin plugs the sodium gates?';
  static OPEN = opener({
    backdrop: '../../media/L07-02-05/open-bg.jpg',
    question: 'What happens when a toxin plugs the sodium gates?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 440, 1.2], [6.5, 680, 444, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      film,
      ...zip('w1', [X0, YW], [X1, YW], { t0: 1.2, dur: 0.5, tone: 'gold', bend: 0 }),
      ...zip('w2', [X0, YW], [X1, YW], { t0: 3.4, dur: 0.5, tone: 'gold', bend: 0 }),
      ...ring([GX, YC], { t0: 5.8, r: 150, tone: 'flame' }),
      ...cast('ajji-arms-folded', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
