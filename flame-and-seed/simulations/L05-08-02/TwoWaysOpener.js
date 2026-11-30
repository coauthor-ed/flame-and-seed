// hand-tuned (P-105-05 part 2): four jars, two balloons that fill, two jars that turn cloudy
/**
 * TwoWaysOpener - lesson 05-08-02 opener (motif: four-samples). Four jars stand on the table, each
 * with a balloon over its mouth. In the first and third the liquid fizzes and the balloon fills
 * up. The second and fourth stay quiet: no gas, but they slowly turn cloudy with white clumps.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, vessel, bubbles, kv } from '../shared/OpenerKit.js';

const SY = 549, XS = [400, 550, 700, 850], JW = 104, JH = 120;
const TONE = ['gold', 'lite', 'warm', 'leaf'];
const GAS = [true, false, true, false];
const hz = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };

const tops = { id: 'tops', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  XS.forEach((x, i) => {
    const top = SY - JH;
    // the balloon: limp over the mouth; on a gas jar it fills and stands up
    const g = GAS[i] ? kv([[1.4 + i * 0.2, 0], [5.0 + i * 0.2, 1]], t) : 0;
    const rx = 18 + 22 * g, ry = 14 + 44 * g;
    ctx.save(); ctx.translate(x, top - 6);
    ctx.rotate(GAS[i] ? 0 : 0.6);
    ctx.fillStyle = tones.flame; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -ry * (GAS[i] ? 1 : 0.4), rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillRect(-14, -6, 28, 10); ctx.strokeRect(-14, -6, 28, 10);
    ctx.globalAlpha = A * 0.5; ctx.fillStyle = tones.lite;
    ctx.beginPath(); ctx.ellipse(-rx * 0.35, -ry * (GAS[i] ? 1.3 : 0.5), rx * 0.2, ry * 0.18, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); ctx.globalAlpha = A;
    // the quiet jars turn cloudy: white clumps gather and sink
    if (!GAS[i]) {
      const c = kv([[2.2, 0], [5.6, 1]], t);
      for (let k = 0; k < 9; k++) {
        const cx = x + (hz(i * 9 + k, 1) - 0.5) * (JW - 30), cy = SY - 14 - hz(i * 9 + k, 2) * 50 * (1 - 0.5 * c);
        ctx.globalAlpha = A * c * 0.9; ctx.fillStyle = tones.lite;
        ctx.beginPath(); ctx.arc(cx, cy, 4 + 5 * c * hz(k, 3), 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = A * c * 0.5; ctx.strokeStyle = tones.dark; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
  });
  ctx.globalAlpha = A;
} };

export class TwoWaysOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Four jars stand on the table, each with a red balloon over its '
    + 'mouth. In the first and third jars the liquid fizzes and the balloons fill up and stand. The '
    + 'second and fourth stay quiet: no gas, their balloons stay limp, but they slowly turn cloudy '
    + 'with white clumps. Kabir counts on his fingers. The question appears: Which two samples make the same thing?';
  static OPEN = opener({
    backdrop: '../../media/L02-02-04/open-bg.jpg',
    question: 'Which two samples make the same thing?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 430, 1.25], [6.5, 640, 434, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...XS.map((x, i) => vessel('jar' + i, [x, SY], { w: JW, h: JH, level: 0.62, tone: TONE[i] })[0]),
      ...bubbles([XS[0], SY - 10], { t0: 1.4, dur: 4.4, n: 14, r: 7, rise: 64, w: 64 }),
      ...bubbles([XS[2], SY - 10], { t0: 1.8, dur: 4.4, n: 14, r: 7, rise: 64, w: 64 }),
      tops,
      ...cast('kabir-count-fingers', 'right', { t: 4.8, h: 0.42 }),
    ],
  });
}
