// hand-tuned (P-105-08): sunlight in, heat out; carbon dioxide molecules double and catch more of the heat; the thermometer climbs
/**
 * AncientSunOpener - lesson 08-08-05 opener (motif: co2-rises). On the rooftop at dusk a few carbon
 * dioxide molecules float in the air. Wavy red heat rises from the ground: some escapes up past them,
 * some is caught and bounced back down. Then the molecules double, more heat is caught, and the
 * thermometer beside them climbs.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, thermo, hz } from '../shared/OpenerKit.js';

const SY = 545, AIR = SY - 280;
const MOL = Array.from({ length: 10 }, (_, i) => [440 + (i % 5) * 100 + hz(i, 1) * 30 + (i >= 5 ? 50 : 0), AIR + (i >= 5 ? 50 : 0) + hz(i, 2) * 30]);
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function mol(ctx, tones, x, y, a) {
  if (a <= 0.01) return;
  ctx.globalAlpha *= a;
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  for (const [dx, tn, r] of [[-22, 'flame', 10], [22, 'flame', 10], [0, 'smoke', 13]]) { ctx.fillStyle = tones[tn]; ctx.beginPath(); ctx.arc(x + dx, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.globalAlpha /= a;
}
function wave(ctx, tones, x, y0, y1, ph, a) {   // a wavy heat ray from y0 to y1
  if (a <= 0.01) return;
  ctx.globalAlpha *= a; ctx.strokeStyle = tones.flame; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let k = 0; k <= 20; k++) { const y = y0 + (y1 - y0) * k / 20; const xx = x + Math.sin(k * 1.2 + ph) * 8; if (k) ctx.lineTo(xx, y); else ctx.moveTo(xx, y); }
  ctx.stroke(); ctx.globalAlpha /= a;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, dbl = sm(cl((t - 2.5) / 0.8));
  MOL.forEach(([x, y], i) => { ctx.globalAlpha = A; mol(ctx, tones, x, y, i < 5 ? sm(cl((t - 0.4) / 0.5)) : dbl); });
  // eight heat rays: each climbs, and is either caught (bounces down) or escapes; doubling catches more
  for (let r = 0; r < 8; r++) {
    const x = 450 + r * 70, ph = ((t * 0.7 + hz(r, 4)) % 1);
    const caught = t > 2.8 ? r % 4 !== 3 : r % 3 === 0;
    const head = SY - 10 - ph * (caught ? 2 : 1) * (SY - 10 - (caught ? AIR + 20 : 60));
    ctx.globalAlpha = A;
    if (!caught) wave(ctx, tones, x, SY - 10, Math.max(60, head), t * 6 + r, cl((t - 0.8) / 0.4) * (1 - ph));
    else {
      const up = Math.max(AIR + 20, head);
      wave(ctx, tones, x, SY - 10, up, t * 6 + r, cl((t - 0.8) / 0.4) * 0.9);
      if (ph > 0.5) wave(ctx, tones, x + 26, AIR + 20, AIR + 20 + (ph - 0.5) * 2 * (SY - 30 - AIR), t * 6 + r, cl((t - 0.8) / 0.4) * 0.9);
    }
  }
  ctx.globalAlpha = A;
} };

export class AncientSunOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the rooftop at dusk a few carbon dioxide molecules float in the '
    + 'air. Wavy red heat rises from the ground: some escapes up past them, some is caught and sent back '
    + 'down. Then the molecules double, more of the heat is caught and sent back, and the thermometer '
    + 'beside them climbs. Kabir looks glum. The question appears: What happens when the carbon dioxide '
    + 'doubles?';
  static OPEN = opener({
    backdrop: '../../media/L04-01-03/open-bg.jpg',
    question: 'What happens when the carbon dioxide doubles?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 384, 1.15], [6.5, 700, 384, 1.15], [8, 672, 384, 1]],
    night: [[0, 0.55]],
    layers: [
      film,
      ...thermo([1000, SY], { h: 240, level: [[0.8, 0.3], [2.8, 0.35], [4.4, 0.85]], tone: 'flame', id: 'thermo' }),
      ...ring([1000, SY - 160], { t0: 6.0, r: 150, tone: 'flame' }),
      ...cast('kabir-glum', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
