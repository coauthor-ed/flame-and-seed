// hand-tuned (P-105-05): the stand and the bubbles that stop are drawn here
/**
 * DialLabOpener - lesson 05-04-03 opener (motif: thermo-curve). A jar of enzyme mix warms on a
 * stand over a diya, a thermometer standing in it. As it warms, the bubbles come faster and
 * faster; then they stop at once, while the thermometer keeps climbing.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, flame, thermo, vessel, hz } from '../shared/OpenerKit.js';

const SY = 650, JX = 640, STAND = 90, JY = SY - STAND, STOP = 3.6;
const cl = (v) => Math.max(0, Math.min(1, v));

const stand = { id: 'stand', kind: 'draw', at: [JX, SY], draw(ctx, { tones }) {
  const A = ctx.globalAlpha;
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-95, 0); ctx.lineTo(-80, -STAND); ctx.moveTo(95, 0); ctx.lineTo(80, -STAND); ctx.stroke();
  ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-100, -STAND); ctx.lineTo(100, -STAND); ctx.stroke();
  ctx.globalAlpha = A;
} };

// bubbles: born ever faster until STOP, then none; each climbs 110 px in 0.9 s
const fizz = { id: 'fizz', kind: 'draw', at: [JX + 15, JY - 12], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const births = [];
  for (let s = 0.9; s < STOP; s += 0.5 - 0.38 * cl((s - 0.9) / 2.4)) births.push(s);
  births.forEach((s, i) => {
    const u = (t - s) / 0.9;
    if (u < 0 || u > 1) return;
    const x = (hz(i, 1) - 0.5) * 80 + Math.sin(u * 8 + i) * 5, y = -u * 105;
    ctx.globalAlpha = A * (1 - u * 0.6); ctx.strokeStyle = tones.lite; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 5 + 4 * hz(i, 2), 0, Math.PI * 2); ctx.stroke();
  });
  ctx.globalAlpha = A;
} };

export class DialLabOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A jar of enzyme mix warms on a stand over a small flame, with a '
    + 'thermometer standing in it. As it warms, bubbles come faster and faster. Then, all at once, '
    + 'the bubbles stop, while the thermometer keeps climbing. Kabir is startled. The question '
    + 'appears: Does warmer always mean a faster enzyme?';
  static OPEN = opener({
    backdrop: '../../media/L03-09-02/open-bg.jpg',
    question: 'Does warmer always mean a faster enzyme?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 430, 1.3], [6.5, 660, 434, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...flame([JX, SY], { t0: 0.3, h: 70 }),
      stand,
      ...vessel('jar', [JX, JY], { w: 170, h: 160, level: 0.7, tone: 'water' }),
      fizz,
      ...thermo([JX - 50, JY - 14], { h: 250, level: [[0.6, 0.15], [STOP, 0.6], [5.2, 0.92]], tone: 'flame', mark: 0.6 }),
      ...ring([JX, JY - 80], { t0: 5.6, r: 130, tone: 'flame' }),
      ...cast('kabir-startled', 'right', { t: 4.2, h: 0.43 }),
    ],
  });
}
