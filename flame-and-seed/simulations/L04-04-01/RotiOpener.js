// hand-tuned (P-105-04): the plate, the roti and its bite are drawn here
/**
 * RotiOpener - lesson 04-04-01 opener (motif: sweet-bite). A plain roti lies on a plate on the
 * kitchen counter. A bite is taken out of its edge, and gold sparkles rise from the bite.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, bubbles, hz } from '../shared/OpenerKit.js';

const S = 450, PX = 640, PY = S - 14, BITE = [[1.5, 70, -6], [1.8, 96, 10], [2.1, 60, 16]];
const plate = { id: 'plate', kind: 'draw', at: [PX, PY], draw(ctx, { t, tones }) {
  ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.25;
  ctx.beginPath(); ctx.ellipse(0, 12, 190, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= 0.25;
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.glass; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 0, 180, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -2, 130, 24, 0, 0, Math.PI * 2); ctx.stroke();
  // the roti, with a few toasted spots
  ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -8, 130, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.seed;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.ellipse((hz(i, 1) - 0.5) * 200, -8 + (hz(i, 2) - 0.5) * 30, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  // the bite: bites of plate colour taken from the near right edge
  ctx.fillStyle = tones.lite;
  for (const [t0, x, y] of BITE) {
    if (t < t0) continue;
    const g = Math.min(1, (t - t0) / 0.15);
    ctx.beginPath(); ctx.ellipse(x, y, 30 * g, 13 * g, 0, 0, Math.PI * 2); ctx.fill();
  }
} };

export class RotiOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A plain roti lies on a plate on the kitchen counter. A bite is taken out '
    + 'of its edge, and small gold sparkles rise out of the bite. Kabir rests his chin in his hands. The '
    + 'question appears: Why does plain roti turn sweet?';
  static OPEN = opener({
    backdrop: '../../media/L02-03-01/open-bg.jpg',
    question: 'Why does plain roti turn sweet?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 380, 1.4], [6.5, 660, 384, 1.4], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      plate,
      ...bubbles([PX + 75, PY - 2], { t0: 2.5, dur: 3.5, n: 18, r: 13, rise: 150, w: 80, tone: 'gold' }),
      ...ring([PX + 75, PY - 40], { t0: 5.2, r: 110, tone: 'gold' }),
      ...cast('kabir-chin-in-hands', 'left', { t: 4.5, h: 0.43 }),
    ],
  });
}
