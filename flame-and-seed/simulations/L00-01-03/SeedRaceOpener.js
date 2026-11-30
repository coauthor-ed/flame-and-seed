// hand-tuned (P-105-00): two bowls of soaked moong; the right one still steams (boiled); white root tips poke out of the left bowl only
/**
 * SeedRaceOpener - lesson 00-01-03 opener (motif: two-bowls). On the windowsill two bowls of soaked
 * moong stand side by side. The right bowl still steams: those seeds were boiled. In the left bowl
 * tiny white root tips poke out and grow; the right bowl stays still.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, prop, steam } from '../shared/OpenerKit.js';

const SY = 556, BH = 110, LX = 560, RX = 784, TOP = SY - BH * 0.78;
// tips in the left bowl: [dx, start time, lean]
const TIPS = [[-34, 1.5, -1], [6, 2.1, 1], [38, 2.7, -0.6], [-8, 3.2, 0.8]];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.lineCap = 'round';
  for (const [dx, t0, lean] of TIPS) {
    const g = sm(cl((t - t0) / 2.0));
    if (g <= 0) continue;
    const x = LX + dx, y = TOP + 4, h = 40 * g;
    ctx.globalAlpha = A;
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 4, y - h * 0.6, x + lean * 12 * g, y - h); ctx.stroke();
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 5; ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class SeedRaceOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the windowsill two bowls of soaked seeds stand side by side. '
    + 'The right bowl still steams: those seeds were boiled. In the left bowl tiny white root tips poke '
    + 'out and grow. The right bowl stays still. Kabir rests his chin in his hands. The question '
    + 'appears: Why did boiling stop the seeds?';
  static OPEN = opener({
    backdrop: '../../media/L00-01-03/open-bg.jpg',
    question: 'Why did boiling stop the seeds?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 454, 1.3], [6.5, 672, 459, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...steam([RX, TOP], { t0: 0.3, t1: 2.2, n: 5, rise: 120, w: 110 }),
      ...prop('prop-moong-bowl', [LX, SY], { h: BH }),
      { ...prop('prop-moong-bowl', [RX, SY], { h: BH })[0], id: 'prop-moong-bowl-2' },
      film,
      ...ring([672, SY - 60], { t0: 5.8, r: 200, tone: 'leaf' }),
      ...cast('kabir-chin-in-hands', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
