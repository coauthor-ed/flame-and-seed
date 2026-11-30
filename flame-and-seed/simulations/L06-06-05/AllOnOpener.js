// hand-tuned (P-105-06): the string of lamps that all come on and the overloading meter are drawn here
/**
 * AllOnOpener - lesson 06-06-05 opener (motif: all-lights-on). At night a string of eight small lamps
 * hangs over the stair ledge, wired to a meter. The lamps come on one after another, faster and
 * faster, until every one is lit. The meter's red column climbs to the top and it glows; the lamps
 * flicker.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, thermo } from '../shared/OpenerKit.js';

const SY = 560, WY = 360, X0 = 400, X1 = 800, MX = 930;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const ON = [0.8, 1.6, 2.2, 2.6, 2.9, 3.1, 3.25, 3.4];      // faster and faster
const lx = (i) => X0 + i * (X1 - X0) / 7;
const ly = (i) => WY + 30 + Math.sin((i / 7) * Math.PI) * 30;

const film = { id: 'film', kind: 'draw', at: [0, 0], front: true, draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, a = cl((t - 0.2) / 0.4);
  const over = sm(cl((t - 4.0) / 0.4));
  // the wire: sags between the lamps and runs down to the meter
  ctx.globalAlpha = A * a; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(X0 - 40, WY);
  for (let i = 0; i < 8; i++) ctx.lineTo(lx(i), ly(i) - 22);
  ctx.lineTo(X1 + 40, WY); ctx.quadraticCurveTo(MX, WY, MX, SY - 210); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const x = lx(i), y = ly(i);
    const on = sm(cl((t - ON[i]) / 0.25));
    const fl = over > 0 ? 0.75 + 0.25 * Math.sin(t * 9 + i * 1.7) * over : 1;
    ctx.globalAlpha = A * a; ctx.fillStyle = tones.dark; ctx.fillRect(x - 6, y - 26, 12, 10);
    ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = tones.smoke; ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
    if (on > 0) {
      ctx.globalAlpha = A * on * 0.3 * fl; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(x, y, 48, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = A * on * fl; ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
    }
  }
  // the meter's warning glow
  if (over > 0) {
    ctx.globalAlpha = A * over * (0.35 + 0.15 * Math.sin(t * 6)); ctx.fillStyle = tones.flame;
    ctx.beginPath(); ctx.arc(MX, SY - 110, 110, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class AllOnOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. At night a string of eight small lamps hangs over the stair ledge, '
    + 'wired to a meter. The lamps come on one after another, faster and faster, until every lamp is lit. '
    + 'The red column in the meter climbs to the top and it glows red, and the lamps flicker. Kabir looks '
    + 'glum. The question appears: What goes wrong when every gene is on?';
  static OPEN = opener({
    backdrop: '../../media/L03-09-01/open-bg.jpg',
    question: 'What goes wrong when every gene is on?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 420, 1.2], [6.5, 680, 424, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.55]],
    layers: [
      film,
      ...thermo([MX, SY], { h: 200, level: [[0.8, 0.1], [3.4, 0.7], [4.0, 0.97]], tone: 'flame', mark: null, id: 'meter' }),
      ...ring([600, 400], { t0: 5.8, r: 240, tone: 'flame' }),
      ...cast('kabir-glum', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
