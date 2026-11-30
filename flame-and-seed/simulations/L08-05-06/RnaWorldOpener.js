// hand-tuned (P-105-08): a short bead strand, loose beads pairing onto it, the copy peeling away, both strands starting again
/**
 * RnaWorldOpener - lesson 08-05-06 opener (motif: self-copy). On the dark rock shelf by a steaming pool
 * floats a short strand of four orange beads. Loose pale beads drift in and stick beside them one by
 * one, joining up into a second strand. The new strand peels away and floats beside the first; then
 * loose beads start gathering on both.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod, hz } from '../shared/OpenerKit.js';

const SY = 560, Y = SY - 150, X = [470, 526, 582, 638], SHIFT = 260;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.5)), peel = sm(cl((t - 3.4) / 0.9));
  // the old strand
  for (let i = 0; i < 3; i++) rod(ctx, tones, X[i], Y, X[i + 1], Y, 7, 'lite', seen);
  X.forEach((x) => ball(ctx, tones, x, Y, 18, 'warm', seen));
  // the copy: each bead drifts in from the pool (upper right), sticks under its partner, links up, then peels away
  const P = X.map((x, i) => {
    const u = sm(cl((t - 1.4 - i * 0.4) / 0.7));
    const sx = 980 + hz(i, 4) * 140, sy = SY - 330 + hz(i, 5) * 90;
    return [lerp(sx, x, u) + peel * SHIFT, lerp(sy, Y + 52, u) - peel * 52, u];
  });
  const linked = cl((t - 3.0) / 0.3);
  for (let i = 0; i < 3; i++) if (linked > 0) rod(ctx, tones, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], 7, 'lite', linked);
  P.forEach(([x, y, u]) => ball(ctx, tones, x, y, 18, 'water', u > 0 ? cl(u * 3) : 0));
  // round two: loose beads gather on both strands
  for (let s = 0; s < 2; s++) for (let i = 0; i < 2; i++) {
    const u = sm(cl((t - 4.6 - i * 0.4 - s * 0.2) / 0.7));
    if (u <= 0) continue;
    const x = X[i] + s * SHIFT, sx = 1000 + hz(i + s * 5, 7) * 120, sy = SY - 320 + hz(i + s * 5, 8) * 80;
    ball(ctx, tones, lerp(sx, x, u), lerp(sy, Y + 52, u), 18, s ? 'warm' : 'water', cl(u * 3) * 0.9);
  }
  ctx.globalAlpha = A;
} };

export class RnaWorldOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Over the dark rock shelf by a steaming pool floats a short strand of '
    + 'four orange beads. Loose blue beads drift in from the pool and stick beside them one by one, then '
    + 'join up into a second strand. The new strand peels away and floats beside the first. Then loose '
    + 'beads start gathering on both strands. Kabir kneels to look. The question appears: What is the '
    + 'smallest thing that can copy itself?';
  static OPEN = opener({
    backdrop: '../../media/L08-05-06/open-bg.jpg',
    question: 'What is the smallest thing that can copy itself?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 400, 1.2], [6.5, 700, 400, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([680, Y + 20], { t0: 5.8, r: 240, tone: 'warm' }),
      ...cast('kabir-kneel-look', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
