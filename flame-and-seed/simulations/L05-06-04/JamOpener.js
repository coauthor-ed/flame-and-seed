// hand-tuned (P-105-05 part 2): the jars ride a line under the real tap; the overflow is drawn here
/**
 * JamOpener - lesson 05-06-04 opener (motif: buckets-full). The kitchen tap runs into a jar on the
 * counter. When it is full the line of jars moves on and the next empty jar takes its place. After
 * the third there is no empty jar left: the tap keeps running, the last jar overflows and a puddle
 * spreads on the counter.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, pour } from '../shared/OpenerKit.js';

const SY = 590, TAP = [670, 284], GAP = 170, JW = 112, JH = 122;
const cl = (v) => Math.max(0, Math.min(1, v));
// the line moves on one place at each of these times
const MOVES = [[2.0, 0], [2.5, GAP], [3.6, GAP], [4.1, 2 * GAP]];
const FILL = [[0.6, 2.0], [2.5, 3.6], [4.1, 5.2]];         // each jar fills under the tap
const jar = (i) => ({ ...vessel('jar' + i, [TAP[0] - i * GAP, SY], {
  w: JW, h: JH, tone: 'water', level: [[FILL[i][0] + 0.1, 0], [FILL[i][1], 0.97]],
})[0], x: MOVES });

const spill = { id: 'spill', kind: 'draw', at: [TAP[0], SY], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, u = cl((t - 5.2) / 2.2);
  if (u <= 0) return;
  ctx.fillStyle = tones.water;
  // the water runs over both rims and down the sides
  ctx.globalAlpha = A * 0.85;
  for (const s of [-1, 1]) {
    const x = s * (JW / 2 + 4), d = Math.min(1, u * 3) * JH;
    ctx.fillRect(x - 4, -JH, 8, d);
  }
  // the puddle on the counter grows both ways
  ctx.globalAlpha = A * 0.7;
  ctx.beginPath(); ctx.ellipse(0, 2, JW / 2 + 20 + 190 * u, 7 + 3 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
} };

export class JamOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. The kitchen tap runs into a glass jar on the counter. When it is '
    + 'full, the line of jars moves along and the next empty jar takes its place. After the third '
    + 'jar there is no empty one left. The tap keeps running, the last jar overflows and a puddle '
    + 'spreads across the counter. Kabir shrugs. The question appears: What happens when every bucket is full?';
  static OPEN = opener({
    backdrop: '../../media/L03-08-04/open-bg.jpg',
    question: 'What happens when every bucket is full?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 740, 440, 1.25], [6.5, 740, 444, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      jar(0), jar(1), jar(2),
      ...pour('tap', TAP, [TAP[0], SY - JH], { on: [[0.5, 2.0], [2.4, 3.6], [4.0, 7.4]], tone: 'water', liquid: true }),
      spill,
      ...ring([TAP[0], SY - 60], { t0: 5.8, r: 120, tone: 'water' }),
      ...cast('kabir-shrug', 'left', { t: 4.6, h: 0.42 }),
    ],
  });
}
