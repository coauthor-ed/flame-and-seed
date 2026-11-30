// hand-tuned (P-105-05 part 2): the turning ring, the three drops and the piece that leaves are drawn here
/**
 * CarbonCountOpener - lesson 05-10-02 opener (motif: count-beads). A ring of five orange beads turns
 * slowly over the kitchen table. Three green beads drop in, one at a time, and the ring grows to
 * eight. Then a piece of three beads, one green and two orange, breaks off and leaves to the right;
 * the ring is five again, now with two green beads in it.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod } from '../shared/OpenerKit.js';

const SY = 595, CX = 660, CY = SY - 150, R0 = 62;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const DROPS = [1.2, 3.0, 4.8], FALL = 0.55, JOIN = 0.45, LEAVE = 5.8;
// the beads in ring order: five warm, then each green one is inserted after a warm one
const ORDER = [['w0', 'warm'], ['g0', 'leaf'], ['w1', 'warm'], ['g1', 'leaf'], ['w2', 'warm'], ['w3', 'warm'], ['g2', 'leaf'], ['w4', 'warm']];
const AT = { g0: 0, g1: 1, g2: 2 };
const OUT = ['w2', 'w3', 'g2'];                          // the three that leave together

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const spin = t * 0.25 + DROPS.reduce((a, d) => a + sm(cl((t - d - FALL) / 0.8)) * Math.PI / 2, 0);
  const lv = sm(cl((t - LEAVE) / 1.0));
  // weights: a joining bead grows its slot in; leaving beads give theirs back
  const w = ORDER.map(([id]) => {
    let k = id[0] === 'g' ? sm(cl((t - DROPS[AT[id]] - FALL) / JOIN)) : 1;
    if (OUT.includes(id)) k *= 1 - lv;
    return k;
  });
  const total = w.reduce((a, b) => a + b, 0), R = R0 * Math.sqrt(total / 5);
  let acc = 0;
  const pos = ORDER.map((_, i) => {
    const a = spin + (acc + w[i] / 2) / total * Math.PI * 2; acc += w[i];
    return [CX + R * Math.cos(a), CY + R * Math.sin(a)];
  });
  // the leaving piece: its three beads slide off to the right as a short chain
  const piece = OUT.map((id, k) => [CX + 220 + k * 30, SY - 16]);
  const P = ORDER.map(([id], i) => {
    if (OUT.includes(id) && lv > 0) {
      const [px, py] = piece[OUT.indexOf(id)];
      return [pos[i][0] + (px - pos[i][0]) * lv, pos[i][1] + (py - pos[i][1]) * lv - Math.sin(Math.PI * lv) * 60];
    }
    return pos[i];
  });
  // shadow, sticks around the ring, the piece's sticks, beads
  ctx.globalAlpha = A * 0.25; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(CX, SY - 4, R + 20, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = A;
  const live = ORDER.map((_, i) => w[i] > 0.05 || (OUT.includes(ORDER[i][0]) && lv > 0));
  const ringIdx = ORDER.map((_, i) => i).filter((i) => w[i] > 0.05);
  ringIdx.forEach((i, k) => { const j = ringIdx[(k + 1) % ringIdx.length]; rod(ctx, tones, P[i][0], P[i][1], P[j][0], P[j][1], 5, 'lite'); });
  if (lv > 0.6) for (let k = 0; k < 2; k++) rod(ctx, tones, piece[k][0], piece[k][1], piece[k + 1][0], piece[k + 1][1], 5, 'lite', cl((lv - 0.6) / 0.4));
  ORDER.forEach(([id, tone], i) => { if (live[i] && (id[0] !== 'g' || w[i] > 0.05 || lv > 0)) ball(ctx, tones, P[i][0], P[i][1], 13, tone); });
  // the green drops: fall from above to the ring
  DROPS.forEach((d, k) => {
    const u = cl((t - d) / FALL);
    if (t < d - 0.3 || t > d + FALL + 0.05) return;
    const id = 'g' + k, i = ORDER.findIndex(([x]) => x === id);
    const tx = pos[i][0], ty = pos[i][1];
    ball(ctx, tones, tx, ty - 260 * (1 - u * u), 13, 'leaf', cl((t - d + 0.3) / 0.3));
  });
  ctx.globalAlpha = A;
} };

export class CarbonCountOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A ring of five orange beads turns slowly over the kitchen table. '
    + 'Three green beads drop in one at a time, and the ring grows to eight. Then a piece of three '
    + 'beads, one green and two orange, breaks off and slides away to the right. The ring is five '
    + 'again, now with two green beads in it. Kabir counts on his fingers. The question appears: '
    + 'Count every carbon: where does each one go?';
  static OPEN = opener({
    backdrop: '../../media/L01-01-03/open-bg.jpg',
    question: 'Count every carbon: where does each one go?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 440, 1.25], [6.5, 700, 444, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([CX + 250, SY - 20], { t0: 7.0, r: 80, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'left', { t: 4.6, h: 0.42 }),
    ],
  });
}
