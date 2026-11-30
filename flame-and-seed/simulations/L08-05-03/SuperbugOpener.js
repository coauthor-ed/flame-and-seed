// hand-tuned (P-105-08): a doubling heap of bacteria with two orange ones; medicine kills the green; the orange refill the heap
/**
 * SuperbugOpener - lesson 08-05-03 opener (motif: survivors). On the lab bench one bacterium doubles
 * into a heap of eight; two of them are orange. A red drop of medicine lands: the green ones go grey
 * and vanish. The two orange ones divide and divide until the heap is back, all orange. A second drop
 * lands and nothing happens.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 630, R = 30;
const SLOT = [[672, SY - R], [612, SY - R], [732, SY - R], [552, SY - R], [792, SY - R], [642, SY - 3 * R], [702, SY - 3 * R], [672, SY - 5 * R]];
const WARM = [3, 6];
const REGROW = { 2: [3, 4.4], 7: [6, 4.4], 0: [2, 5.2], 1: [3, 5.2], 4: [6, 5.2], 5: [7, 5.2] };   // slot: [from slot, time]
const born = (k) => (k === 0 ? 0.4 : 0.4 + 0.65 * (Math.floor(Math.log2(k)) + 1));
const parent = (k) => k - (1 << Math.floor(Math.log2(k)));
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function cell(ctx, tones, x, y, r, tone, a) {
  if (a <= 0.01) return;
  ctx.globalAlpha *= a;
  ctx.fillStyle = tones[tone]; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, r * 1.15, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.4, r * 0.3, r * 0.16, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha /= 0.5 * a;
}

function drop(ctx, tones, t0, t) {   // a red drop falls onto the heap and splashes
  const u = (t - t0 + 0.45) / 0.45;
  if (u < 0 || u > 2.4) return;
  if (u < 1) { ctx.fillStyle = tones.flame; ctx.beginPath(); ctx.arc(672, lerp(SY - 380, SY - 5 * R - 20, u * u), 14, 0, Math.PI * 2); ctx.fill(); return; }
  const s = (u - 1) / 1.4;
  ctx.globalAlpha *= 1 - s; ctx.strokeStyle = tones.flame; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(672, SY - 70, 60 + 140 * s, 40 + 70 * s, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha /= 1 - s;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  SLOT.forEach(([x, y], k) => {
    const warm = WARM.includes(k);
    // first life: born from the parent's spot by doubling
    const b = sm(cl((t - born(k)) / 0.45)), [px, py] = SLOT[k === 0 ? 0 : parent(k)];
    const dead = warm ? 0 : cl((t - 3.8) / 0.4), gone = warm ? 0 : cl((t - 4.2) / 0.3);
    ctx.globalAlpha = A;
    cell(ctx, tones, lerp(px, x, b), lerp(py, y, b), R * (0.6 + 0.4 * b), dead > 0.5 ? 'glass' : (warm ? 'warm' : 'leaf'), b * (1 - gone));
    // second life: an orange one grows back into the empty slot
    const g = REGROW[k];
    if (g) { const u = sm(cl((t - g[1]) / 0.5)), [fx, fy] = SLOT[g[0]]; ctx.globalAlpha = A; cell(ctx, tones, lerp(fx, x, u), lerp(fy, y, u), R * (0.6 + 0.4 * u), 'warm', u > 0 ? 1 : 0); }
  });
  ctx.globalAlpha = A; drop(ctx, tones, 3.4, t); drop(ctx, tones, 6.0, t);
  ctx.globalAlpha = A;
} };

export class SuperbugOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the lab bench one bacterium doubles into a heap of eight; two of '
    + 'them are orange. A red drop of medicine lands: the green ones go grey and vanish. The two orange '
    + 'ones divide again and again until the heap is back, all orange. A second drop lands and nothing '
    + 'happens. Kabir is startled. The question appears: Can you stop bacteria from becoming resistant?';
  static OPEN = opener({
    backdrop: '../../media/L08-05-03/open-bg.jpg',
    question: 'Can you stop bacteria from becoming resistant?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 460, 1.3], [6.5, 672, 460, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([672, SY - 80], { t0: 6.6, r: 200, tone: 'flame' }),
      ...cast('kabir-startled', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
