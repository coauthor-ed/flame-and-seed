// hand-tuned (P-105-08): grass, a grasshopper, a frog, a snake; a gold spark follows the arrows and shrinks at each step, shedding heat
/**
 * WebsOpener - lesson 08-08-02 opener (motif: energy-fades). By the pond: grass, a grasshopper, a frog,
 * a snake, in a row along the wall. Arrows draw from each to the next. A big gold spark starts in the grass
 * and follows the arrows; at each step it shrinks, and red heat dots drift off into the air.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, hz } from '../shared/OpenerKit.js';

const SY = 610, ST = [[400, SY - 30], [580, SY - 12], [760, SY - 26], [950, SY - 22]];
const ARRIVE = [1.6, 2.6, 3.6, 4.6], SIZE = [34, 20, 12, 7];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function critter(ctx, tones, k, x, y) {
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  if (k === 0) { ctx.strokeStyle = tones.leaf; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * 10, y + 30); ctx.quadraticCurveTo(x + i * 12, y, x + i * 16 + 6, y - 30 + Math.abs(i) * 6); ctx.stroke(); } return; }
  if (k === 1) { ctx.fillStyle = tones.leaf; ctx.beginPath(); ctx.ellipse(x, y, 36, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 10, y + 6); ctx.lineTo(x - 26, y - 18); ctx.lineTo(x - 36, y + 16); ctx.stroke(); ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(x + 26, y - 3, 3, 0, Math.PI * 2); ctx.fill(); return; }
  if (k === 2) { ctx.fillStyle = tones.leaf; ctx.beginPath(); ctx.ellipse(x, y, 40, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); for (const s of [-1, 1]) { ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.arc(x + s * 16, y - 24, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(x + s * 16, y - 24, 4, 0, Math.PI * 2); ctx.fill(); } return; }
  ctx.lineCap = 'round'; ctx.strokeStyle = tones.dark; ctx.lineWidth = 20;
  const path = () => { ctx.beginPath(); ctx.moveTo(x - 70, y + 16); ctx.bezierCurveTo(x - 30, y - 30, x + 10, y + 40, x + 50, y - 4); ctx.stroke(); };
  path(); ctx.strokeStyle = tones.warm; ctx.lineWidth = 14; path();
  ctx.fillStyle = tones.warm; ctx.beginPath(); ctx.ellipse(x + 56, y - 8, 16, 11, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ST.forEach(([x, y], k) => { ctx.globalAlpha = A * sm(cl((t - 0.3 - k * 0.15) / 0.4)); critter(ctx, tones, k, x, y); });
  // arrows
  for (let k = 0; k < 3; k++) {
    const g = sm(cl((t - 0.9 - k * 0.2) / 0.5)), [ax] = ST[k], [bx] = ST[k + 1];
    if (g <= 0) continue;
    const sx = ax + 44, sy = SY - 90, ex = lerp(sx, bx - 50, g), ey = SY - 90;
    ctx.globalAlpha = A; ctx.strokeStyle = tones.lite; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    const an = 0;
    ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.moveTo(ex + Math.cos(an) * 10, ey + Math.sin(an) * 10); ctx.lineTo(ex + Math.cos(an + 2.5) * 18, ey + Math.sin(an + 2.5) * 18); ctx.lineTo(ex + Math.cos(an - 2.5) * 18, ey + Math.sin(an - 2.5) * 18); ctx.fill();
  }
  // the spark
  let k = 0; while (k < 3 && t > ARRIVE[k]) k++;
  const u = k === 0 ? 0 : sm(cl((t - ARRIVE[k - 1]) / 0.8));
  const from = ST[Math.max(0, k - 1)], to = ST[k], r = lerp(SIZE[Math.max(0, k - 1)], SIZE[k], u);
  const x = k === 0 ? ST[0][0] : lerp(from[0], to[0], u), y = SY - 150 - Math.sin(Math.PI * u) * 40;
  const a = cl((t - 1.0) / 0.4);
  ctx.globalAlpha = A * a * 0.35; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * a; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  // heat dots shed at each step
  for (let s = 0; s < 3; s++) for (let i = 0; i < 6; i++) {
    const v = cl((t - ARRIVE[s] - i * 0.05) / 1.4);
    if (v <= 0 || v >= 1) continue;
    const sx = ST[s + 1][0], sy = SY - 110;
    ctx.globalAlpha = A * (1 - v); ctx.fillStyle = tones.flame;
    ctx.beginPath(); ctx.arc(sx - 40 + hz(i + s * 7, 2) * 80, sy - 60 - v * 130 - hz(i, 3) * 20, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class WebsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. By the pond stand grass, a grasshopper, a frog and a snake, in a row '
    + 'along the wall, and arrows draw from each one to the next. A big gold spark starts in the grass and '
    + 'follows the arrows; at each step it shrinks, and red heat dots drift off into the air. By the snake '
    + 'it is a tiny spark. Ajji leans in. The question appears: Where does the energy go along the arrows?';
  static OPEN = opener({
    backdrop: '../../media/L08-08-02/open-bg.jpg',
    question: 'Where does the energy go along the arrows?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 430, 1.2], [6.5, 660, 430, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([ST[3][0], SY - 100], { t0: 6.0, r: 130, tone: 'gold' }),
      ...cast('ajji-lean-in', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
