// hand-tuned (P-105-06): the tap, its stuck handle, the stream, the bowl and the flood are drawn here
/**
 * TapStuckOpener - lesson 06-02-04 opener (motif: tap-runs). A tap on a pipe runs into a bowl on the
 * slab. The handle is turned to shut it, but it springs back and the water keeps running. The bowl
 * fills, spills over, and a puddle spreads across the slab.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, foam } from '../shared/OpenerKit.js';

const SY = 540, BX = 690, BW = 300, BD = 86;
const TX = BX, TY = 250;                                  // the spout's mouth
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

const back = { id: 'back', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // puddle: spreads across the slab after the spill
  const p = sm(cl((t - 3.4) / 2.4));
  if (p > 0) {
    ctx.globalAlpha = A * 0.7; ctx.fillStyle = tones.water;
    ctx.beginPath(); ctx.ellipse(BX, SY + 4, BW / 2 + 260 * p, 10 + 14 * p, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * 0.5; ctx.fillStyle = tones.lite;
    ctx.beginPath(); ctx.ellipse(BX - 120 * p, SY, 60 * p, 4 * p, 0, 0, Math.PI * 2); ctx.fill();
  }
  // the pipe and tap
  ctx.globalAlpha = A; ctx.lineCap = 'round';
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.moveTo(TX + 160, 60); ctx.lineTo(TX + 160, TY - 50); ctx.lineTo(TX + 10, TY - 50); ctx.lineTo(TX, TY - 12); ctx.stroke();
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 16; ctx.stroke();
  // the handle: turned to shut at 1.4 and 2.4, it springs back each time
  const twist = Math.sin(Math.PI * cl((t - 1.4) / 0.6)) + Math.sin(Math.PI * cl((t - 2.4) / 0.6));
  ctx.save(); ctx.translate(TX + 60, TY - 70); ctx.rotate(twist * 0.9);
  ctx.fillStyle = tones.dark; ctx.fillRect(-36, -9, 72, 18);
  ctx.fillStyle = tones.flame; ctx.fillRect(-33, -6, 66, 12);
  ctx.restore();
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(TX + 60, TY - 60, 8, 0, Math.PI * 2); ctx.fill();
  // the stream (never stops)
  const on = cl((t - 0.6) / 0.3);
  const level = sm(cl((t - 0.8) / 2.4));
  const top = SY - BD * (0.15 + 0.85 * level);
  ctx.globalAlpha = A * on; ctx.fillStyle = tones.water;
  ctx.fillRect(TX - 7, TY, 14, (top - TY) * on);
  ctx.globalAlpha = A * on * 0.6; ctx.fillStyle = tones.lite;
  for (let k = 0; k < 5; k++) { const y = TY + ((t * 220 + k * 60) % Math.max(1, top - TY)); ctx.fillRect(TX - 2, y, 4, 14); }
  ctx.globalAlpha = A;
} };

const bowl = { id: 'bowl', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const level = sm(cl((t - 0.8) / 2.4));
  const x0 = BX - BW / 2, x1 = BX + BW / 2, y0 = SY - BD;
  const shape = () => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + 20, SY, BX, SY); ctx.quadraticCurveTo(x1 - 20, SY, x1, y0); };
  ctx.globalAlpha = A * 0.3; ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.ellipse(BX, SY, BW / 2 - 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; shape(); ctx.closePath(); ctx.fillStyle = tones.glass; ctx.fill();
  // the water inside
  ctx.save(); shape(); ctx.closePath(); ctx.clip();
  ctx.fillStyle = tones.water; ctx.fillRect(x0, SY - BD * (0.1 + 0.9 * level), BW, BD + 10);
  ctx.restore();
  shape(); ctx.strokeStyle = tones.dark; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0 - 6, y0); ctx.lineTo(x1 + 6, y0); ctx.stroke();
  ctx.globalAlpha = A;
} };

export class TapStuckOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A tap on a pipe runs into a bowl on the slab. Its red handle is '
    + 'turned to shut it, twice, but each time it springs back and the water keeps running. The bowl '
    + 'fills, froths over the rim, and a puddle spreads across the slab. Kabir looks glum. The question '
    + 'appears: What happens when a message never wears out?';
  static OPEN = opener({
    backdrop: '../../media/L04-03-04/open-bg.jpg',
    question: 'What happens when a message never wears out?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 410, 1.25], [6.5, 700, 414, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      back,
      bowl,
      ...foam([BX, SY - BD], { t0: 3.0, grow: 1.5, w: BW - 20, up: 22, spill: 70 }),
      ...ring([BX, SY - 60], { t0: 5.8, r: 210, tone: 'water' }),
      ...cast('kabir-glum', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
