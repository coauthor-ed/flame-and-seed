// hand-tuned (P-105-07): the row of tiles, the travelling lift and the resting tiles behind it are drawn here
/**
 * WaveOpener - lesson 07-02-02 opener (motif: domino-wave). On the stand's ledge a long row of small
 * tiles stands in a line. A spark touches the first tile; it lifts and turns green, then the next,
 * then the next, and a wave runs the whole row. Each tile moves only once, and rests grey for a moment
 * after.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip } from '../shared/OpenerKit.js';

const SY = 570, N = 16, X0 = 380, X1 = 960, STEP = (X1 - X0) / (N - 1), T0 = 1.0, GAP = 0.18;
const cl = (v) => Math.max(0, Math.min(1, v));

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  for (let i = 0; i < N; i++) {
    const ti = T0 + GAP * i;
    const lift = Math.sin(Math.PI * cl((t - ti) / 0.45));
    const rest = cl((t - ti - 0.4) / 0.1) * (1 - cl((t - ti - 1.6) / 0.6));
    const w = 22, h = 50 + 40 * lift, x = X0 + STEP * i;
    ctx.globalAlpha = A * seen * 0.3; ctx.fillStyle = tones.dark; ctx.fillRect(x - w / 2 + 3, SY - h + 3, w, h - 3);
    ctx.globalAlpha = A * seen; ctx.fillStyle = tones.lite; ctx.fillRect(x - w / 2, SY - h, w, h);
    if (lift > 0.01) { ctx.globalAlpha = A * lift; ctx.fillStyle = tones.leaf; ctx.fillRect(x - w / 2, SY - h, w, h); }
    if (rest > 0.01) { ctx.globalAlpha = A * rest * 0.75; ctx.fillStyle = tones.glass; ctx.fillRect(x - w / 2, SY - h, w, h); }
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5; ctx.strokeRect(x - w / 2, SY - h, w, h);
  }
  // the first touch
  const f = cl((t - 0.75) / 0.5);
  if (f > 0 && f < 1) {
    ctx.globalAlpha = A * (1 - f); ctx.strokeStyle = tones.gold; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(X0, SY - 30, 18 + 40 * f, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class WaveOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the ledge of the empty stand a long row of small tiles stands in '
    + 'a line. A spark touches the first tile. It lifts up and turns green, then the next, then the next, '
    + 'and a wave runs the whole length of the row. Every tile moves only once and rests grey for a '
    + 'moment after. Ajji points. The question appears: How does a wave run along a nerve?';
  static OPEN = opener({
    backdrop: '../../media/L07-02-02/open-bg.jpg',
    question: 'How does a wave run along a nerve?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 448, 1.2], [6.5, 672, 448, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...zip('spark', [X0, SY - 120], [X1, SY - 120], { t0: T0, dur: GAP * (N - 1), tone: 'gold', bend: 0 }),
      ...ring([670, SY - 50], { t0: 5.8, r: 320, tone: 'gold' }),
      ...cast('ajji-point-explain', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
