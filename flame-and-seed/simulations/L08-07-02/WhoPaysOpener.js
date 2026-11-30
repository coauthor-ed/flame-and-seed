// hand-tuned (P-105-08): three pairs on the bench: gifts both ways (both grow), one way (host shrinks), none (a rider)
/**
 * WhoPaysOpener - lesson 08-07-02 opener (motif: sort-pairs). On the stone bench three pairs, a big
 * round one and a small one each. In the first pair gold beads pass both ways and both grow. In the
 * second, beads pass only from the big one to the small one: the big one shrinks and greys. In the
 * third, nothing passes: the small one hops on the big one's back and rides along.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 698, P = [[490, 'leaf', 'warm'], [720, 'water', 'flame'], [950, 'lite', 'gold']], GAP = 90;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function body(ctx, tones, x, r, tone, grey = 0) {
  ctx.fillStyle = tones[tone]; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(x, SY - r, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (grey > 0) { ctx.save(); ctx.globalAlpha *= grey * 0.7; ctx.fillStyle = tones.glass; ctx.fill(); ctx.restore(); }
  ctx.fillStyle = tones.dark; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.3, SY - r * 1.15, Math.max(2, r * 0.08), 0, Math.PI * 2); ctx.fill(); }
}
function pass(ctx, tones, a, b, t0, t) {   // a gold bead hopping from a to b over 0.6 s
  const u = (t - t0) / 0.6;
  if (u < 0 || u > 1) return;
  ball(ctx, tones, lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(Math.PI * u) * 60, 10, 'gold', 1);
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.3) / 0.4));
  ctx.save(); ctx.translate(720, SY); ctx.scale(1.35, 1.35); ctx.translate(-720, -SY);
  ctx.globalAlpha = A * seen;
  // pair 1: both ways, both grow
  const g1 = sm(cl((t - 1.4) / 1.0));
  const [x1] = P[0];
  body(ctx, tones, x1 - GAP / 2, lerp(42, 50, g1), 'leaf'); body(ctx, tones, x1 + GAP / 2, lerp(24, 30, g1), 'warm');
  for (const k of [0, 1]) { pass(ctx, tones, [x1 - GAP / 2, SY - 60], [x1 + GAP / 2, SY - 40], 1.0 + k * 0.6, t); pass(ctx, tones, [x1 + GAP / 2, SY - 40], [x1 - GAP / 2, SY - 60], 1.3 + k * 0.6, t); }
  // pair 2: one way, the host pays
  const g2 = sm(cl((t - 2.3) / 1.6));
  const [x2] = P[1];
  body(ctx, tones, x2 - GAP / 2, lerp(42, 32, g2), 'water', g2); body(ctx, tones, x2 + GAP / 2, lerp(20, 30, g2), 'flame');
  for (const k of [0, 1, 2]) pass(ctx, tones, [x2 - GAP / 2, SY - 60], [x2 + GAP / 2, SY - 36], 2.2 + k * 0.5, t);
  // pair 3: nothing passes; the small one rides
  const hop = sm(cl((t - 3.6) / 0.6)), [x3] = P[2];
  body(ctx, tones, x3 - GAP / 2, 42, 'lite');
  ctx.save(); ctx.translate(lerp(0, -GAP, hop), lerp(0, -84, hop) - Math.sin(Math.PI * hop) * 50); body(ctx, tones, x3 + GAP / 2, 20, 'gold'); ctx.restore();
  ctx.restore(); ctx.globalAlpha = A;
} };

export class WhoPaysOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the stone bench stand three pairs, each a big round creature and '
    + 'a small one. In the first pair gold beads pass both ways and both grow. In the second, beads pass '
    + 'only from the big one to the small one: the big one shrinks and greys while the small one grows. '
    + 'In the third nothing passes: the small one hops onto the big one\'s back and rides. Kabir stands '
    + 'with hands on hips. The question appears: Who pays and who gains in each pair?';
  static OPEN = opener({
    backdrop: '../../media/L08-07-02/open-bg.jpg',
    question: 'Who pays and who gains in each pair?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 448, 1.25], [6.5, 720, 448, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([720, SY - 60], { t0: 5.8, r: 300, tone: 'gold' }),
      ...cast('kabir-hands-hips', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
