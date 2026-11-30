// hand-tuned (P-105-04): the rice, its bead chain with flipping links, and the energy jar are drawn here
/**
 * RiceOpener - lesson 04-04-04 opener (motif: energy-drain). A plate of hot steaming rice; above it
 * a chain of ring-beads, each link bent up. A flip runs along the chain and every link turns down;
 * the steam stops and the gold jar beside the plate drains.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, steam, ball, rod, kv, hz } from '../shared/OpenerKit.js';

const S = 549, PX = 520, CY = S - 200, N = 7, FLIP = 2.6, PER = 0.12;
const flip = (i, t) => kv([[FLIP + i * PER, 1], [FLIP + i * PER + 0.25, -1]], t);
const rice = { id: 'rice', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  // the plate and a mound of grains
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.glass; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(PX, S - 10, 150, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(PX, S - 22, 105, 46, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.globalAlpha *= 0.5;
  for (let i = 0; i < 26; i++) {
    const x = PX + (hz(i, 1) - 0.5) * 170, y = S - 26 - hz(i, 2) * 34 * (1 - Math.abs(x - PX) / 110);
    ctx.beginPath(); ctx.ellipse(x, y, 7, 3, hz(i, 3) * 3, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha /= 0.5;
  // the chain: ring-beads joined by bent links that flip from up to down
  const x0 = PX - ((N - 1) * 56) / 2;
  for (let i = 0; i + 1 < N; i++) {
    const xa = x0 + i * 56, xb = xa + 56, f = flip(i, t);
    const mx = (xa + xb) / 2, my = CY - 18 * f;
    rod(ctx, tones, xa, CY, mx, my, 6, f > 0 ? 'lite' : 'leaf');
    rod(ctx, tones, mx, my, xb, CY, 6, f > 0 ? 'lite' : 'leaf');
  }
  for (let i = 0; i < N; i++) ball(ctx, tones, x0 + i * 56, CY, 17, 'gold');
} };

export class RiceOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A plate of hot rice steams on a table, with a full gold jar beside it. '
    + 'Above the rice hangs a chain of gold beads whose links all bend upward. A flip runs along the '
    + 'chain and every link turns to bend downward. The steam stops and the gold jar drains almost empty. '
    + 'Ajji watches. The question appears: What happens if we flip every link in rice?';
  static OPEN = opener({
    backdrop: '../../media/L02-02-04/open-bg.jpg',
    question: 'What happens if we flip every link in rice?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 420, 1.25], [6.5, 660, 426, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      rice,
      ...steam([PX, S - 60], { t0: 0.6, t1: FLIP + 0.6, n: 5, rise: 90, w: 140, a: 0.45 }),
      ...vessel('energy', [870, S], { w: 100, h: 180, level: [[1, 0.85], [3.4, 0.85], [5.0, 0.1]], tone: 'gold' }),
      ...ring([PX, CY], { t0: FLIP + 0.2, r: 200, tone: 'leaf' }),
      ...cast('ajji-stand-watch', 'left', { t: 4.5, h: 0.43 }),
    ],
  });
}
