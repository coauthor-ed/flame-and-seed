// hand-tuned (P-105-05 part 2): the pot, the growing tree and the air puffs ride the pan (panAt)
/**
 * WillowOpener - lesson 05-09-01 opener (motif: tub-and-tree). A pot of soil with a tiny sapling sits
 * on the left pan of a balance, level with weights on the right. The sapling grows into a young
 * tree and the left pan sinks, but the gold mark at the soil's top never moves. Pale puffs of air
 * drift in to the leaves.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, weigh, panAt, kv } from '../shared/OpenerKit.js';

const SY = 600, BX = 720;
const cl = (v) => Math.max(0, Math.min(1, v));
const W = { w: 380, left: [[0.5, 3], [1.4, 3], [4.6, 7]], right: 3, full: 6 };
const grow = [[0.6, 0.18], [1.4, 0.2], [4.6, 1]];
const PW = 104, PH = 74;

const load = { id: 'load', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const [lx, ly] = panAt([BX, SY], W, -1, t), [rx, ry] = panAt([BX, SY], W, 1, t);
  // the weights on the right pan
  for (let i = 0; i < 2; i++) {
    const w = 70 - i * 20, y = ry - 26 * (i + 1);
    ctx.fillStyle = tones.glass; ctx.fillRect(rx - w / 2, y, w, 24);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.strokeRect(rx - w / 2, y, w, 24);
  }
  // the tree: trunk and a crown of leaf blobs, all scaled by g from the soil
  const g = kv(grow, t), top = ly - PH;
  ctx.save(); ctx.translate(lx, top + 6); ctx.scale(g, g);
  ctx.strokeStyle = tones.seed; ctx.lineCap = 'round';
  ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -110, 4, -190); ctx.stroke();
  ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, -120); ctx.quadraticCurveTo(30, -150, 58, -176); ctx.moveTo(-2, -100); ctx.quadraticCurveTo(-34, -130, -60, -150); ctx.stroke();
  ctx.fillStyle = tones.leaf;
  for (const [x, y, r] of [[4, -230, 56], [-52, -190, 42], [60, -200, 44], [-24, -262, 40], [36, -264, 38]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = A;
  // the pot of soil, and the gold mark at the soil's top: it never moves
  ctx.fillStyle = tones.warm;
  ctx.beginPath(); ctx.moveTo(lx - PW / 2, top); ctx.lineTo(lx + PW / 2, top); ctx.lineTo(lx + PW * 0.38, ly); ctx.lineTo(lx - PW * 0.38, ly); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = tones.seed; ctx.fillRect(lx - PW / 2 + 5, top + 2, PW - 10, 12);
  ctx.strokeStyle = tones.gold; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(lx - PW / 2 - 12, top + 4); ctx.lineTo(lx - PW / 2 + 6, top + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx + PW / 2 - 6, top + 4); ctx.lineTo(lx + PW / 2 + 12, top + 4); ctx.stroke();
  // puffs of air drift in from the right to the crown and fade into it
  for (let k = 0; k < 4; k++) {
    const v = cl((t - 3.6 - k * 0.45) / 1.6);
    if (v <= 0 || v >= 1) continue;
    const x = lx + 360 - 330 * v, y = top - 210 - 40 * Math.sin(k * 2) + 20 * v;
    ctx.globalAlpha = A * Math.sin(Math.PI * v) * 0.9; ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.gold; ctx.lineWidth = 2;
    for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(x + (j - 1) * 13, y - (j === 1 ? 6 : 0), 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  }
  ctx.globalAlpha = A;
} };

export class WillowOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A pot of soil with a tiny sapling sits on the left pan of a balance, '
    + 'level with weights on the right. The sapling grows into a young tree and the left pan sinks '
    + 'lower and lower, but the gold mark at the top of the soil never moves. Pale puffs of air drift '
    + 'in to the leaves. Kabir points. The question appears: Where does a tree\'s mass come from?';
  static OPEN = opener({
    backdrop: '../../media/L05-09-01/open-bg.jpg',
    question: 'Where does a tree\'s mass come from?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 430, 1.2], [6.5, 700, 434, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...weigh([BX, SY], { ...W, coins: false, tone: 'gold' }),
      load,
      ...ring([BX - 190, SY - 140], { t0: 5.8, r: 90, tone: 'gold' }),
      ...cast('kabir-point', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
