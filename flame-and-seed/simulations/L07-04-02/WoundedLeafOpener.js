// hand-tuned (P-105-07): the two maize plants, the caterpillar, the smell puffs and the wasp are drawn here
/**
 * WoundedLeafOpener - lesson 07-04-02 opener (motif: alarm-puff). Two maize plants stand on the field's
 * bund. A caterpillar chews a leaf of the left one and the leaf sags. Pale puffs of smell drift across
 * the gap to the right plant, which turns darker with a gold rim. A small wasp flies in from far away
 * toward the caterpillar.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 554, PH = 280, P1 = 450, P2 = 890;
const LEAVES = [[0.22, 1, 120], [0.4, -1, 112], [0.58, 1, 100], [0.74, -1, 84]];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function leafPath(ctx, x, y, dir, L, sag) {
  const tx = x + dir * L, ty = y + L * (0.1 + 0.5 * sag);
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + dir * L * 0.5, y - L * (0.45 - 0.4 * sag), tx, ty);
  ctx.quadraticCurveTo(x + dir * L * 0.45, y - L * (0.2 - 0.4 * sag), x, y + 12);
  ctx.closePath();
}

function maize(ctx, tones, x, { sag = 0, alarm = 0 } = {}) {
  const A = ctx.globalAlpha;
  ctx.lineCap = 'round';
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(x, SY); ctx.lineTo(x, SY - PH); ctx.stroke();
  ctx.strokeStyle = tones.leaf; ctx.lineWidth = 8; ctx.stroke();
  LEAVES.forEach(([f, dir, L], i) => {
    leafPath(ctx, x, SY - PH * f, dir, L, i === 0 ? sag : 0);
    ctx.fillStyle = tones.leaf; ctx.fill();
    if (alarm > 0) { ctx.globalAlpha = A * alarm * 0.3; ctx.fillStyle = tones.dark; ctx.fill(); ctx.globalAlpha = A; }
    ctx.strokeStyle = alarm > 0.5 ? tones.gold : tones.dark; ctx.lineWidth = 3 + 2 * alarm; ctx.stroke();
  });
  // the tassel
  ctx.strokeStyle = tones.gold; ctx.lineWidth = 4;
  for (const a of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(x, SY - PH); ctx.lineTo(x + Math.sin(a) * 30, SY - PH - Math.cos(a) * 34); ctx.stroke(); }
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  const sag = sm(cl((t - 1.6) / 1.2)), alarm = sm(cl((t - 3.4) / 0.6));
  ctx.globalAlpha = A * seen;
  maize(ctx, tones, P1, { sag });
  maize(ctx, tones, P2, { alarm });
  if (alarm > 0) {
    ctx.globalAlpha = A * alarm * 0.22; ctx.fillStyle = tones.gold;
    ctx.beginPath(); ctx.ellipse(P2, SY - PH * 0.5, 150, PH * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  }
  // the caterpillar on the lowest leaf, chewing
  const ca = cl((t - 0.9) / 0.3);
  if (ca > 0) {
    const lx = P1 + 70, ly = SY - PH * 0.22 - 8 + sag * 30, bob = Math.sin(t * 14) * 3 * (t > 1.2 && t < 3.2 ? 1 : 0);
    ctx.globalAlpha = A * ca;
    for (let k = 0; k < 5; k++) {
      ctx.fillStyle = k === 4 ? tones.dark : tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(lx - 40 + k * 11, ly - (k === 4 ? bob : Math.abs(Math.sin(t * 6 + k)) * 3), k === 4 ? 7 : 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  // puffs of smell drift to the right plant
  for (let k = 0; k < 6; k++) {
    const u = cl((t - 2.0 - k * 0.22) / 1.4);
    if (u <= 0 || u >= 1) continue;
    const x = lerp(P1 + 60, P2 - 40, u), y = SY - PH * 0.42 - Math.sin(u * Math.PI * 2 + k) * 22 - k * 6;
    ctx.globalAlpha = A * Math.sin(Math.PI * u) * 0.7; ctx.fillStyle = tones.lite;
    ctx.beginPath(); ctx.arc(x, y, 12 + 10 * u, 0, Math.PI * 2); ctx.fill();
  }
  // the wasp flies in toward the caterpillar
  const w = sm(cl((t - 4.0) / 1.4));
  if (t > 4.0) {
    const x = lerp(1330, P1 + 60, w), y = lerp(180, SY - PH * 0.22 - 60, w) + Math.sin(t * 9) * 8 * (1 - w);
    const fl = Math.abs(Math.sin(t * 40));
    ctx.globalAlpha = A * 0.8; ctx.fillStyle = tones.lite;
    ctx.beginPath(); ctx.ellipse(x + 2, y - 12, 7, 13 * fl + 3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 10, y - 11, 6, 11 * fl + 3, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A; ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x + 4, y, 15, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(x - 13, y - 1, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class WoundedLeafOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two maize plants stand on the field bund. A caterpillar chews a leaf of '
    + 'the left one and the leaf sags. Pale puffs of smell drift across the gap to the right plant, which '
    + 'turns darker with a gold rim. A small wasp flies in from far away toward the caterpillar. Kabir '
    + 'points. The question appears: How did the neighbour plant know?';
  static OPEN = opener({
    backdrop: '../../media/L07-04-02/open-bg.jpg',
    question: 'How did the neighbour plant know?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 432, 1.2], [6.5, 680, 437, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([P2, SY - 150], { t0: 5.8, r: 190, tone: 'warm' }),
      ...cast('kabir-point', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
