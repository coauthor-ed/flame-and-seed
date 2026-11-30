// hand-tuned (P-105-04): the four notched cards and their clicks are drawn here, on the floor
/**
 * PairsOpener - lesson 04-07-02 opener (motif: fit-cards). Four cards stand in a row, each with a
 * shaped tab or notch on one side: a pointed tab, a pointed notch, a round tab, a round notch.
 * The first two slide together and click; then the other two.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, kv } from '../shared/OpenerKit.js';

const S = 540, W = 110, H = 150, D = 22, K = 24;
const C1 = 3.0, C2 = 4.8;
const CARDS = [
  { tone: 'water', right: 'tri-out', x: [[1.8, 300], [C1, 325, 'back']] },
  { tone: 'leaf', left: 'tri-in', x: [[1.8, 460], [C1, 435, 'back']] },
  { tone: 'warm', right: 'arc-out', x: [[3.6, 620], [C2, 645, 'back']] },
  { tone: 'flame', left: 'arc-in', x: [[3.6, 780], [C2, 755, 'back']] },
];
const cl = (v) => Math.max(0, Math.min(1, v));

function card(ctx, cx, y, { left, right }) {
  const x = cx - W / 2, m = y + H / 2, r = 12;
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + W - r, y); ctx.quadraticCurveTo(x + W, y, x + W, y + r);
  if (right === 'tri-out') { ctx.lineTo(x + W, m - K); ctx.lineTo(x + W + D, m); ctx.lineTo(x + W, m + K); }
  if (right === 'arc-out') { ctx.lineTo(x + W, m - K); ctx.arc(x + W, m, K, -Math.PI / 2, Math.PI / 2, false); }
  ctx.lineTo(x + W, y + H - r); ctx.quadraticCurveTo(x + W, y + H, x + W - r, y + H);
  ctx.lineTo(x + r, y + H); ctx.quadraticCurveTo(x, y + H, x, y + H - r);
  if (left === 'tri-in') { ctx.lineTo(x, m + K); ctx.lineTo(x + D, m); ctx.lineTo(x, m - K); }
  if (left === 'arc-in') { ctx.lineTo(x, m + K); ctx.arc(x, m, K, Math.PI / 2, -Math.PI / 2, true); }
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

const cards = { id: 'cards', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.lineJoin = 'round';
  CARDS.forEach((c, i) => {
    const a = cl((t - 0.5 - i * 0.2) / 0.3);
    if (a <= 0) return;
    const x = kv(c.x, t, c.x[0][1]);
    ctx.globalAlpha = A * a * 0.3; ctx.fillStyle = tones.dark;
    ctx.beginPath(); ctx.ellipse(x, S - 2, W * 0.55, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * a;
    card(ctx, x, S - H - (1 - a) * 30, c);
    ctx.fillStyle = tones[c.tone]; ctx.fill();
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.stroke();
    ctx.globalAlpha = A * a * 0.35; ctx.fillStyle = tones.lite;
    ctx.fillRect(x - W / 2 + 14, S - H + 14, 14, H - 50);
  });
  // a small flash where each pair clicks
  for (const [tc, x] of [[C1, 380], [C2, 700]]) {
    const f = cl(1 - Math.abs(t - tc - 0.15) / 0.25);
    if (f <= 0) continue;
    ctx.globalAlpha = A * f; ctx.strokeStyle = tones.gold; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      const an = (k / 6) * Math.PI * 2, r0 = 26 + (1 - f) * 20;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, S - H / 2 + Math.sin(an) * r0);
      ctx.lineTo(x + Math.cos(an) * (r0 + 16), S - H / 2 + Math.sin(an) * (r0 + 16)); ctx.stroke();
    }
  }
  ctx.globalAlpha = A;
} };

export class PairsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Four coloured cards stand in a row. Each has a shaped tab or notch on one '
    + 'side: a pointed tab, a pointed notch, a round tab and a round notch. The first two slide together and '
    + 'click. Then the other two click as well. Kabir peers at them. The question appears: Which of the four '
    + 'letters fit together?';
  static OPEN = opener({
    backdrop: '../../media/L04-07-02/open-bg.jpg',
    question: 'Which of the four letters fit together?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 440, 1.3], [6.5, 640, 446, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      cards,
      ...ring([380, S - H / 2], { t0: 3.3, r: 120, tone: 'gold' }),
      ...ring([700, S - H / 2], { t0: 5.1, r: 120, tone: 'gold' }),
      ...cast('kabir-peer', 'right', { t: 5.4, h: 0.43 }),
    ],
  });
}
