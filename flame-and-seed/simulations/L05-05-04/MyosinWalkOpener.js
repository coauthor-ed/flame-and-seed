// hand-tuned (P-105-05): the track, the two-footed walker and its load are drawn here
/**
 * MyosinWalkOpener - lesson 05-05-04 opener (motif: walk-steps). A track of round bumps lies on the
 * courtyard bench. A warm two-footed lump carrying a green load stands on it. Each time a gold
 * coin drops onto it, it takes a step: back foot over front foot, one bump along.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip, ball } from '../shared/OpenerKit.js';

const SY = 588, X0 = 400, DX = 64, N = 9, BY = SY - 22, STEPS = [1.0, 2.4, 3.8];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

const scene = { id: 'walk', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the track: a bar with bumps
  ctx.fillStyle = tones.glass; ctx.fillRect(X0 - 30, SY - 14, (N - 1) * DX + 60, 14);
  for (let i = 0; i < N; i++) ball(ctx, tones, X0 + i * DX, BY, 13, 'lite');
  // feet: A starts on bump 1, B on bump 2; each step the back foot swings over to one ahead
  let fa = 1, fb = 2, lift = 0, mover = null;
  STEPS.forEach((s, k) => {
    const u = sm(cl((t - s - 0.25) / 0.6));
    if (u <= 0) return;
    const from = k % 2 === 0 ? fa : fb;
    const to = Math.max(fa, fb) + 1;
    const x = from + (to - from) * u;
    if (k % 2 === 0) fa = x; else fb = x;
    if (u < 1) { lift = Math.sin(u * Math.PI); mover = k % 2 === 0 ? 'a' : 'b'; }
  });
  const ax = X0 + fa * DX, bx = X0 + fb * DX, hipX = (ax + bx) / 2, hipY = BY - 92;
  const footY = (w) => BY - 18 - (mover === w ? lift * 44 : 0);
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 12; ctx.lineCap = 'round';
  for (const [x, w] of [[ax, 'a'], [bx, 'b']]) {
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.quadraticCurveTo((hipX + x) / 2 - 12, (hipY + footY(w)) / 2, x, footY(w)); ctx.stroke();
    ctx.fillStyle = tones.warm; ctx.beginPath(); ctx.ellipse(x, footY(w), 16, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  ball(ctx, tones, hipX, hipY, 26, 'warm');
  // the load on a short stalk, dragged along
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(hipX, hipY - 20); ctx.lineTo(hipX - 30, hipY - 70); ctx.stroke();
  ball(ctx, tones, hipX - 34, hipY - 82, 22, 'leaf');
  ctx.globalAlpha = A;
} };

const hipAt = (k) => X0 + (1.5 + k) * DX;   // where the hip stands when coin k lands

export class MyosinWalkOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A track of round bumps lies on the courtyard bench. A warm lump '
    + 'with two feet stands on it, carrying a green load. A gold coin drops onto it and it takes a '
    + 'step: its back foot swings over the front one to the next bump. Two more coins, two more '
    + 'steps along the track. Ajji points. The question appears: How can one protein walk along another?';
  static OPEN = opener({
    backdrop: '../../media/L03-01-04/open-bg.jpg',
    question: 'How can one protein walk along another?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 420, 1.3], [6.5, 640, 424, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      scene,
      ...STEPS.map((s, k) => zip('coin' + k, [hipAt(k), SY - 330], [hipAt(k), SY - 140], { t0: s - 0.3, dur: 0.3, tone: 'gold', bend: 0 })).flat(),
      ...ring([hipAt(3), SY - 120], { t0: 5.6, r: 120, tone: 'warm' }),
      ...cast('ajji-point-explain', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
