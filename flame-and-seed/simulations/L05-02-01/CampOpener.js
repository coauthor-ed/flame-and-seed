// hand-tuned (P-105-05): the cell bubble and the three dots are drawn here
/**
 * CampOpener - lesson 05-02-01 opener (motif: bubble-test). A cell bubble rests on the camp table.
 * Three dots drift at its wall: a pale one and a warm one bounce off, the gold one slips through
 * and stays inside.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, kv } from '../shared/OpenerKit.js';

const SY = 600, CX = 590, R = 140, CY = SY - R * 0.95;
const cl = (v) => Math.max(0, Math.min(1, v));
// [tone, start y, x keys]: the wall's left edge is at about CX - R
const DOTS = [
  ['lite', -70, [[1.0, -330], [2.6, -R - 14], [3.6, -290]]],
  ['gold', 0, [[1.2, -330], [3.0, -R], [4.2, -30]]],
  ['warm', 75, [[1.4, -330], [2.8, -R + 10 - 14], [3.8, -300]]],
];

const scene = { id: 'cell', kind: 'draw', at: [CX, CY], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, g = cl((t - 0.2) / 0.6);
  ctx.globalAlpha = A * 0.25 * g; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(0, SY - CY - 3, R * 0.85, 10, 0, 0, Math.PI * 2); ctx.fill();
  // the wall flexes a little where a dot knocks on it
  const knock = Math.max(...[2.6, 2.8].map((k) => Math.exp(-((t - k) ** 2) * 30)));
  ctx.globalAlpha = A * 0.28 * g; ctx.fillStyle = tones.water;
  ctx.beginPath(); ctx.ellipse(knock * 6, 0, R - knock * 6, R * 0.95, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * g; ctx.strokeStyle = tones.water; ctx.lineWidth = 9; ctx.stroke();
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 3; ctx.globalAlpha = A * 0.5 * g; ctx.stroke();
  for (const [tone, y, xs] of DOTS) {
    const x = kv(xs, t), wob = tone === 'gold' ? 0 : Math.sin(t * 2 + y) * 6;
    ctx.globalAlpha = A * cl((t - xs[0][0] + 0.6) / 0.5);
    ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.4;
    ctx.beginPath(); ctx.arc(x, y + wob + 2, 17, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha /= 0.4; ctx.fillStyle = tones[tone];
    ctx.beginPath(); ctx.arc(x, y + wob, 14, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class CampOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A round cell bubble rests on the camp table. Three dots drift '
    + 'toward its wall. A pale dot and a warm dot knock on the wall and bounce back. The gold dot '
    + 'slips through the wall and stays inside. Ajji points. The question appears: Which things '
    + 'can cross the wall of a cell?';
  static OPEN = opener({
    backdrop: '../../media/L05-02-01/open-bg.jpg',
    question: 'Which things can cross the wall of a cell?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 560, 440, 1.25], [6.5, 560, 444, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      scene,
      ...ring([CX - R, CY], { t0: 5.6, r: 70, tone: 'gold' }),
      ...cast('ajji-point-explain', 'right', { t: 4.6, h: 0.43 }),
    ],
  });
}
