// hand-tuned (P-105-03): the two atoms, the rope and its cloth marker are drawn here
/**
 * RopeOpener - lesson 03-03-03 opener (motif: tug-slide). A small atom and a big atom hold one rope
 * (the bond's shared pair). The cloth in the middle slides almost all the way to the big one.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring } from '../shared/OpenerKit.js';

const S = 630, Y = 560, LX = 630, RX = 1010;
const tug = { id: 'tug', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const pull = kv([[1.2, 0], [1.6, 1]], t);            // both lean back and the rope goes taut
  const m = kv([[1.6, 0], [3.4, 0.8]], t);              // the cloth slides toward the big atom
  const jig = Math.sin(t * 9) * 3 * kv([[1.6, 0], [2.0, 1], [3.6, 1], [4.0, 0.2]], t);
  const lx = LX - 18 * pull, rx = RX + 10 * pull;
  const sag = 26 * (1 - pull) + 4;
  // shadows on the ground
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.25;
  ctx.beginPath(); ctx.ellipse(lx, S, 44, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(rx, S, 80, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  // the rope
  const ya = Y, yb = Y - 10;
  ctx.lineCap = 'round';
  for (const [tone, lw] of [['dark', 13], ['lite', 7]]) {
    ctx.strokeStyle = tones[tone]; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(lx + 30, ya); ctx.quadraticCurveTo((lx + rx) / 2, Y + sag, rx - 60, yb); ctx.stroke();
  }
  // the atoms: small (hydrogen-like, lite) and big (chlorine-like, leaf), leaning back
  const ball = (x, y, r, tone, lean) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(lean);
    ctx.fillStyle = tones[tone]; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  ball(lx, S - 40, 40, 'lite', -0.15 * pull);
  ball(rx, S - 72, 72, 'leaf', 0.1 * pull);
  // the cloth tied to the rope: starts at the middle, slides right
  const cx = (lx + rx) / 2 + m * (rx - 60 - (lx + rx) / 2) + jig;
  const u = (cx - lx - 30) / (rx - 60 - lx - 30);
  const cy = (1 - u) * (1 - u) * ya + 2 * u * (1 - u) * (Y + sag) + u * u * yb;
  ctx.fillStyle = tones.flame; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 16, cy); ctx.lineTo(cx + 16, cy); ctx.lineTo(cx + 10, cy + 64); ctx.lineTo(cx - 13, cy + 56); ctx.closePath(); ctx.fill(); ctx.stroke();
  // the start mark: a faint gold tick at the middle
  ctx.strokeStyle = tones.gold; ctx.lineWidth = 4; ctx.globalAlpha = A * kv([[1.4, 0], [1.8, 0.8]], t);
  ctx.beginPath(); ctx.moveTo((lx + rx) / 2, S - 4); ctx.lineTo((lx + rx) / 2, S - 30); ctx.stroke();
  ctx.globalAlpha = A;
} };

export class RopeOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a dusty ground at sunset a small pale atom and a big green atom hold '
    + 'one rope between them, with a red cloth tied at the middle. Both lean back and the rope '
    + 'goes tight. The cloth slides almost all the way to the big atom. Kabir watches with arms '
    + 'crossed. The question appears: Who really wins the tug of war?';
  static OPEN = opener({
    backdrop: '../../media/L03-03-03/open-bg.jpg',
    question: 'Who really wins the tug of war?',
    duration: 10,
    camera: [[0,672,384,1],[1,780,484,1.35],[6.5,780,484,1.35],[8,672,384,1]],
    night: [[0,0.2]],
    layers: [
      tug,
      ...ring([930, 585], { t0: 3.5, r: 80, tone: 'gold' }),
      ...cast('kabir-arms-crossed', 'left', { t: 4.5, h: 0.4 }),
    ],
  });
}
