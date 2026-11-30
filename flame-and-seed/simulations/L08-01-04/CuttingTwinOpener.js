// hand-tuned (P-105-08): the spotted parent plant, the twig snipped into the glass, its roots and its new spotted leaves
/**
 * CuttingTwinOpener - lesson 08-01-04 opener (motif: cutting-roots). A potted plant with gold-spotted
 * leaves stands on the window ledge. A twig is snipped off and set in a glass of water. White roots
 * grow down into the water and branch, and new leaves open on the twig with the very same gold spots.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, prop } from '../shared/OpenerKit.js';

const SY = 660, PX = 520, GX = 820, BASE = [GX, SY - 112];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const ROOTS = [[-0.62, 84, 2.0], [-0.3, 92, 2.2], [0, 96, 2.0], [0.3, 90, 2.3], [0.6, 80, 2.1]];

function leaf(ctx, tones, x, y, ang, len, g = 1) {   // a green leaf with two gold spots: the family mark
  if (g <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(g, g);
  ctx.fillStyle = tones.leaf; ctx.beginPath(); ctx.ellipse(len / 2, 0, len / 2, len * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.globalAlpha *= 0.5; ctx.stroke(); ctx.globalAlpha /= 0.5;
  ctx.fillStyle = tones.gold;
  for (const f of [0.38, 0.66]) { ctx.beginPath(); ctx.arc(len * f, 0, len * 0.075, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function twig(ctx, tones, x, y, ang, t) {   // stem from (x, y) up, angle ang off upright; new leaves after 3.8 s
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.strokeStyle = tones.leaf; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -190); ctx.stroke();
  leaf(ctx, tones, 0, -186, -2.2, 64); leaf(ctx, tones, 0, -186, -0.9, 64);
  const g1 = sm(cl((t - 3.8) / 0.7)), g2 = sm(cl((t - 4.3) / 0.7));
  leaf(ctx, tones, 0, -150, -2.7, 56, g1); leaf(ctx, tones, 0, -150, -0.45, 56, g1);
  leaf(ctx, tones, 0, -125, -2.9, 48, g2); leaf(ctx, tones, 0, -125, -0.25, 48, g2);
  ctx.restore();
}

const parent = { id: 'parent', kind: 'draw', at: [PX, SY], draw(ctx, { t, tones }) {
  ctx.strokeStyle = tones.leaf; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -80); ctx.quadraticCurveTo(-10, -200, 4, -330); ctx.stroke();
  const L = [[-120, -2.6, 74], [-120, -0.5, 74], [-180, -2.4, 82], [-180, -0.7, 82], [-240, -2.7, 72], [-250, -0.4, 72], [-310, -2.1, 64], [-315, -1.0, 64]];
  for (const [y, a, len] of L) leaf(ctx, tones, 0, y, a, len);
  // the snip: a gold flash where the twig came off
  const f = cl((t - 0.75) / 0.15) * (1 - cl((t - 1.05) / 0.3));
  if (f > 0) { ctx.globalAlpha *= f; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(10, -215, 16, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= f; }
  // the pot
  ctx.fillStyle = tones.warm;
  ctx.beginPath(); ctx.moveTo(-70, -86); ctx.lineTo(70, -86); ctx.lineTo(52, 0); ctx.lineTo(-52, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.25; ctx.fillRect(-76, -92, 152, 18); ctx.globalAlpha /= 0.25;
  ctx.fillStyle = tones.warm; ctx.fillRect(-76, -96, 152, 14);
} };

const cutting = { id: 'cutting', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  // the roots first, so the stem sits over them
  ctx.strokeStyle = tones.lite; ctx.lineCap = 'round';
  ROOTS.forEach(([a, L, t0], k) => {
    const g = sm(cl((t - t0) / 1.8)), br = sm(cl((t - 3.0 - k * 0.1) / 0.8));
    if (g <= 0) return;
    const ex = BASE[0] + Math.sin(a) * L * g, ey = BASE[1] + Math.cos(a) * L * g;
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(BASE[0], BASE[1]); ctx.lineTo(ex, ey); ctx.stroke();
    if (br > 0) {
      const mx = BASE[0] + Math.sin(a) * L * 0.55, my = BASE[1] + Math.cos(a) * L * 0.55, s = a >= 0 ? 1 : -1;
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + s * 18 * br, my + 14 * br); ctx.stroke();
    }
  });
  // the twig: part of the parent, snipped at 0.8 s, carried over and set in the glass by 1.8 s
  const u = sm(cl((t - 0.9) / 0.9));
  const x = lerp(PX + 10, BASE[0], u), y = lerp(SY - 215, BASE[1], u) - Math.sin(Math.PI * u) * 90;
  twig(ctx, tones, x, y, lerp(0.55, 0.05, u), t);
} };

export class CuttingTwinOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the window ledge a potted plant has green leaves with two gold '
    + 'spots each. A twig is snipped off and set in a glass of water. White roots grow down into the '
    + 'water and branch, and new leaves open on the twig with the very same gold spots. Kabir kneels to '
    + 'look. The question appears: Is a cutting a twin of its parent?';
  static OPEN = opener({
    backdrop: '../../media/L08-01-04/open-bg.jpg',
    question: 'Is a cutting a twin of its parent?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 470, 1.3], [6.5, 672, 470, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      parent,
      cutting,
      ...prop('prop-glass-water', [GX, SY + 4], { h: 200 }),
      ...ring([GX, SY - 150], { t0: 5.8, r: 190, tone: 'leaf' }),
      ...cast('kabir-kneel-look', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
