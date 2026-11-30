// hand-tuned (P-105-07): two cables, the crawling wave with its resting stretch, and the sleeved cable's hops
/**
 * HopCrawlOpener - lesson 07-02-03 opener (motif: hop-vs-crawl). On the school verandah two cables run
 * side by side. On the top cable a green wave creeps along slowly; the stretch just behind it rests grey,
 * and a spark that tries to run back into it dies there. The bottom cable is wrapped in sleeves; its
 * signal hops from gap to gap and reaches the end first.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip } from '../shared/OpenerKit.js';

const Y1 = 470, Y2 = 590, X0 = 400, X1 = 940;
const SLEEVES = [[408, 562], [578, 752], [768, 932]];
const GAPS = [570, 760];
const cl = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, u) => a + (b - a) * u;
const front = (t) => lerp(X0, X1, cl((t - 1.0) / 4.2));

function cable(ctx, tones, y) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X1, y); ctx.stroke();
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 10; ctx.stroke();
}

function flash(ctx, tones, x, y, t, t0, tone = 'gold') {
  const f = cl((t - t0) / 0.5);
  if (f <= 0 || f >= 1) return;
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * (1 - f); ctx.strokeStyle = tones[tone]; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, 14 + 34 * f, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = A;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  ctx.globalAlpha = A * seen;
  cable(ctx, tones, Y1); cable(ctx, tones, Y2);
  // the end posts
  ctx.fillStyle = tones.dark;
  for (const y of [Y1, Y2]) ctx.fillRect(X1 + 6, y - 30, 8, 60);
  // the sleeves of the bottom cable
  for (const [a, b] of SLEEVES) {
    ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(a, Y2 - 15, b - a, 30, 14); ctx.fill(); ctx.stroke();
  }
  // the top wave: a green stretch at the front, a grey resting stretch behind it
  if (t > 1.0 && t < 5.6) {
    const x = front(t), on = 1 - cl((t - 5.2) / 0.4);
    ctx.lineCap = 'round';
    ctx.globalAlpha = A * on * 0.85; ctx.strokeStyle = tones.glass; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(Math.max(X0, x - 190), Y1); ctx.lineTo(Math.max(X0, x - 40), Y1); ctx.stroke();
    ctx.globalAlpha = A * on; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(Math.max(X0, x - 40), Y1); ctx.lineTo(x, Y1); ctx.stroke();
  }
  // a spark tries to run back into the resting stretch and dies there
  const b = cl((t - 2.8) / 0.7);
  if (b > 0 && b < 1) {
    const bx = front(2.8) - 50 - 110 * b;
    ctx.globalAlpha = A * (1 - b); ctx.fillStyle = tones.gold;
    ctx.beginPath(); ctx.arc(bx, Y1, 10 * (1 - b * 0.6), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
  // the gaps glow as the hops land, and the ends flash on arrival
  GAPS.forEach((g, i) => flash(ctx, tones, g, Y2, t, 1.3 + i * 0.6));
  flash(ctx, tones, X1, Y2, t, 2.5);
  flash(ctx, tones, X1, Y1, t, 5.2, 'leaf');
} };

export class HopCrawlOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the school verandah two cables run side by side. On the top cable '
    + 'a green wave creeps along slowly. The stretch just behind it rests grey, and a spark that tries to '
    + 'run back into it dies there. The bottom cable is wrapped in sleeves, and its signal hops from gap '
    + 'to gap and reaches the end first. Kabir folds his arms. The question appears: Why does a wave '
    + 'only run one way?';
  static OPEN = opener({
    backdrop: '../../media/L03-01-03/open-bg.jpg',
    question: 'Why does a wave only run one way?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 448, 1.2], [6.5, 680, 448, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...zip('h1', [X0, Y2], [GAPS[0], Y2], { t0: 1.0, dur: 0.3, tone: 'gold', bend: -50 }),
      ...zip('h2', [GAPS[0], Y2], [GAPS[1], Y2], { t0: 1.6, dur: 0.3, tone: 'gold', bend: -50 }),
      ...zip('h3', [GAPS[1], Y2], [X1, Y2], { t0: 2.2, dur: 0.3, tone: 'gold', bend: -50 }),
      ...ring([670, 530], { t0: 5.8, r: 240, tone: 'gold' }),
      ...cast('kabir-arms-crossed', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
