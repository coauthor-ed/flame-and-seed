// hand-tuned (P-105-08): a key that keeps changing to fit a lock that keeps changing; both creep forward and the gap never closes
/**
 * RedQueenOpener - lesson 08-07-03 opener (motif: key-lock-chase). On the platform a red key (the
 * parasite) slides into a green lock (the host): their three colour teeth match. The lock changes its
 * colours and pushes the key out. The key changes to match and slides back in. The lock changes again,
 * and again the key catches up. Each round both creep a step to the right.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 630, LY = SY - 90, PAT = [['flame', 'gold', 'water'], ['gold', 'water', 'leaf'], ['water', 'leaf', 'flame'], ['leaf', 'flame', 'gold']];
const LOCK = [1.6, 3.6, 5.6], KEY = [2.4, 4.4, 6.4];   // when each changes
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const stage = (times, t) => times.filter((x) => t >= x).length;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.4));
  const ls = stage(LOCK, t), ks = stage(KEY, t);
  const creep = LOCK.reduce((s, x) => s + 40 * sm(cl((t - x) / 0.6)), 0);
  const lx = 700 + creep;
  // how far the key is in: in once the patterns match, pushed out when the lock changes
  const inAt = ks === 0 ? 0.6 : KEY[ks - 1] + 0.1, outAt = ls === 0 ? 99 : LOCK[ls - 1];
  const depth = ls === ks ? sm(cl((t - inAt) / 0.5)) : 1 - sm(cl((t - outAt) / 0.3));
  const kx = lx - 260 + depth * 110;
  ctx.globalAlpha = A * seen;
  // the lock: shackle, body, a window of three colour slots
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(lx + 60, LY - 60, 40, Math.PI, 0); ctx.stroke();
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 14; ctx.stroke();
  ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(lx, LY - 60, 120, 140, 14); ctx.fill(); ctx.stroke();
  PAT[ls].forEach((tn, i) => { ctx.fillStyle = tones[tn]; ctx.fillRect(lx + 14 + i * 32, LY + 22, 26, 18); ctx.strokeRect(lx + 14 + i * 32, LY + 22, 26, 18); });
  // the key: bow, shaft, three colour teeth under the shaft
  ctx.fillStyle = tones.flame;
  ctx.beginPath(); ctx.arc(kx - 40, LY + 8, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.arc(kx - 40, LY + 8, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.flame; ctx.beginPath(); ctx.rect(kx - 12, LY, 140, 16); ctx.fill(); ctx.stroke();
  PAT[ks].forEach((tn, i) => { ctx.fillStyle = tones[tn]; ctx.fillRect(kx + 44 + i * 32, LY + 16, 26, 18); ctx.strokeRect(kx + 44 + i * 32, LY + 16, 26, 18); });
  // a gold flash each time the key fits
  for (let k = 0; k <= 3; k++) {
    const f = (k === 0 ? 1.1 : KEY[k - 1] + 0.6), u = cl((t - f) / 0.5);
    if (u > 0 && u < 1) { ctx.globalAlpha = A * (1 - u); ctx.strokeStyle = tones.gold; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(lx + 60, LY + 10, 90 + 40 * u, 0, Math.PI * 2); ctx.stroke(); }
  }
  ctx.globalAlpha = A;
} };

export class RedQueenOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the platform a red key, the parasite, slides into a green lock, the '
    + 'host: the key\'s three colour teeth match the lock\'s three slots. The lock changes its colours and '
    + 'the key is pushed out. The key changes to match and slides back in. Again and again the lock '
    + 'changes and the key catches up, and each round both creep a step to the right. Kabir watches. The '
    + 'question appears: Can the host ever pull ahead of its parasite?';
  static OPEN = opener({
    backdrop: '../../media/L03-03-03/open-bg.jpg',
    question: 'Can the host ever pull ahead of its parasite?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 448, 1.25], [6.5, 700, 448, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([700, LY], { t0: 7.0, r: 230, tone: 'flame' }),
      ...cast('kabir-stand-watch', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
