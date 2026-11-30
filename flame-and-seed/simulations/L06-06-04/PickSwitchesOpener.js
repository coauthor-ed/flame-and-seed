// hand-tuned (P-105-06): the tape with its row of switches and the two lamps are drawn here
/**
 * PickSwitchesOpener - lesson 06-06-04 opener (motif: set-switches). One letter tape lies on the ledge
 * with eight small switches standing on it, and two lamps hang above: a warm one and a blue one. The
 * switches flip into one pattern and the warm lamp lights. Then they flip into a different pattern;
 * the warm lamp dims and the blue lamp lights. The tape itself never changes.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, tape } from '../shared/OpenerKit.js';

const SY = 598, TY = SY - 16, X0 = 420, CELL = 14, N = 8;
const SEQ = 'AUGCGAUCCGAUGCAUGGCUAACGGCUAGCAUCGAU';   // 36 boxes; a switch over every 4.5
const P1 = [1, 0, 1, 1, 0, 0, 1, 0], P2 = [0, 1, 0, 0, 1, 1, 0, 1];
const L1 = [540, 330], L2 = [800, 330];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const sx = (i) => X0 + (i + 0.5) * (SEQ.length * CELL / N);

function lamp(ctx, tones, A, [x, y], tone, lit) {
  ctx.globalAlpha = A; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y - 200); ctx.lineTo(x, y - 30); ctx.stroke();
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.smoke; ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.fill();
  if (lit > 0) {
    ctx.globalAlpha = A * lit * 0.3; ctx.fillStyle = tones[tone]; ctx.beginPath(); ctx.arc(x, y, 80, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * lit; ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, a = cl((t - 0.2) / 0.4);
  const lit1 = sm(cl((t - 1.9) / 0.4)) * (1 - sm(cl((t - 3.2) / 0.4)));
  const lit2 = sm(cl((t - 3.9) / 0.4));
  ctx.globalAlpha = A * a;
  lamp(ctx, tones, A * a, L1, 'warm', lit1);
  lamp(ctx, tones, A * a, L2, 'water', lit2);
  tape(ctx, tones, X0, TY, SEQ, { cell: CELL, h: 18, a });
  // the switches: a post and a lever that points up (on) or down (off)
  for (let i = 0; i < N; i++) {
    const f1 = sm(cl((t - 1.0 - i * 0.08) / 0.2)), f2 = sm(cl((t - 3.0 - i * 0.08) / 0.2));
    const v = (0.5 + (P1[i] - 0.5) * f1) * (1 - f2) + P2[i] * f2;   // 0 = down, 1 = up
    const x = sx(i), y = TY - 34;
    ctx.globalAlpha = A * a;
    ctx.fillStyle = tones.dark; ctx.fillRect(x - 12, y - 10, 24, 22);
    ctx.fillStyle = tones.lite; ctx.fillRect(x - 9, y - 7, 18, 16);
    const ang = (v - 0.5) * 1.6;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-ang);
    ctx.fillStyle = tones.dark; ctx.fillRect(-4, -30, 8, 30);
    ctx.fillStyle = v > 0.5 ? tones.gold : tones.glass; ctx.beginPath(); ctx.arc(0, -30, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = A;
} };

export class PickSwitchesOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. One letter tape lies on the ledge with eight small switches standing '
    + 'on it, and two lamps hang above, a warm one and a blue one. The switches flip into one pattern and '
    + 'the warm lamp lights. Then they flip into a different pattern: the warm lamp dims and the blue lamp '
    + 'lights. The tape itself never changes. Kabir cups his hands. The question appears: How can one tape '
    + 'make muscle and nerve?';
  static OPEN = opener({
    backdrop: '../../media/L04-01-02/open-bg.jpg',
    question: 'How can one tape make muscle and nerve?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 430, 1.2], [6.5, 680, 434, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([670, 420], { t0: 5.8, r: 210, tone: 'water' }),
      ...cast('kabir-hands-cupped', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
