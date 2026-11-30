// hand-tuned (P-105-07): the trail that never fades, the eaten food, the new pile and the ants are drawn here
/**
 * NoFadeOpener - lesson 07-04-04 opener (motif: old-trail). On the grain store floor ants march along a
 * bright trail to a small pile of food. The pile is eaten away and is gone, but the trail stays just as
 * bright, and the ants keep walking out to the empty spot and back. A new pile of food lands further
 * along, and no ant goes to it.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, ant } from '../shared/OpenerKit.js';

const SY = 560, X0 = 580, X1 = 820, NX = 1050, N = 10;
const OLD = [[-20, 9], [0, 9], [20, 9], [-10, 26], [10, 26], [0, 43]];
const NEW = [[-36, 10], [-12, 10], [12, 10], [36, 10], [-24, 30], [0, 30], [24, 30], [-12, 50], [12, 50]];
const cl = (v) => Math.max(0, Math.min(1, v));

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  // the trail: bright, and it never fades
  ctx.globalAlpha = A * seen * (0.85 + 0.15 * Math.sin(t * 3)); ctx.strokeStyle = tones.warm; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X0, SY - 3); ctx.lineTo(X1, SY - 3); ctx.stroke();
  // the old food: eaten away bead by bead, then only a faint ring where it was
  OLD.forEach(([dx, dy], i) => {
    const gone = cl((t - 0.8 - (OLD.length - 1 - i) * 0.18) / 0.25);
    ball(ctx, tones, X1 + 18 + dx, SY - dy, 10, 'gold', seen * (1 - gone));
  });
  ctx.globalAlpha = A * 0.5 * cl((t - 1.8) / 0.4); ctx.strokeStyle = tones.warm; ctx.lineWidth = 3;
  ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.ellipse(X1 + 18, SY - 6, 40, 12, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  // the new pile lands further along at 2.2 s
  NEW.forEach(([dx, dy], i) => {
    const u = cl((t - 2.2 - i * 0.08) / 0.4);
    if (u > 0) ball(ctx, tones, NX + dx, SY - dy - (1 - u) * (1 - u) * 260, 11, 'gold', 1);
  });
  // the ants: out to the old spot and back, again and again
  for (let i = 0; i < N; i++) {
    const p = (t * 0.2 + i / N) % 1, out = p < 0.5, s = out ? p * 2 : 2 - p * 2;
    const x = X0 + (X1 + 26 - X0) * s;
    ant(ctx, tones, x, SY - 1 + (out ? 0 : 3), { dir: out ? 1 : -1, s: 1, step: t * 3 + i * 0.41, a: seen * cl(s * 8) });
  }
  ctx.globalAlpha = A;
} };

export class NoFadeOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the grain store floor ants march along a bright trail to a small '
    + 'pile of food. The pile is eaten away and is gone, but the trail stays just as bright, and the ants '
    + 'keep walking out to the empty spot and back. A new pile of food lands further along, and no ant '
    + 'goes to it. Kabir looks glum. The question appears: What if the ant trail never fades?';
  static OPEN = opener({
    backdrop: '../../media/L03-02-02/open-bg.jpg',
    question: 'What if the ant trail never fades?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 800, 448, 1.25], [6.5, 800, 448, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([920, SY - 30], { t0: 5.8, r: 220, tone: 'warm' }),
      ...cast('kabir-glum', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
