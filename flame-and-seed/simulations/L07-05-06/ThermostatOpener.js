// hand-tuned (P-105-07): the heater flame, the bending two-layer strip, the switch and the heat shimmer are drawn here
/**
 * ThermostatOpener - lesson 07-05-06 opener (motif: bimetal-bend). On the tiled shelf a small heater burns
 * beside a thin two-layer metal strip, wired to a switch. As the heat rises the strip bends, presses the
 * switch, and the heater flame drops low. As it cools the strip straightens, lets go of the switch, and
 * the flame comes back. A thermometer follows the heat up and down.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, thermo, kv } from '../shared/OpenerKit.js';

const SY = 562, HX = 520, SX = 720, SH = 170;
const BEND = [[1.0, 0], [3.0, 1], [3.4, 1], [5.2, 0.15], [5.6, 0.12], [8.5, 0.75]];
const FLAME = [[0.3, 0], [0.6, 1], [3.0, 1], [3.3, 0.22], [5.15, 0.22], [5.45, 1]];
const TEMP = [[0.8, 0.2], [3.0, 0.85], [3.6, 0.8], [5.2, 0.4], [5.8, 0.38], [8.5, 0.72]];
const cl = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, u) => a + (b - a) * u;
const tipOf = (b) => [SX + 72 * b, SY - 20 - SH + 16 * b];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  const b = kv(BEND, t), f = kv(FLAME, t), pressed = b > 0.93 ? 1 : 0;
  ctx.globalAlpha = A * seen;
  // the wire from the switch to the heater, along the shelf
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(SX + 110, SY - 186); ctx.lineTo(SX + 130, SY - 186); ctx.lineTo(SX + 130, SY - 4); ctx.lineTo(HX + 60, SY - 4); ctx.stroke();
  // the heater box
  ctx.fillStyle = tones.glass; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(HX - 56, SY - 48, 112, 48, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.dark; ctx.fillRect(HX - 30, SY - 52, 60, 6);
  // its flame: tall when on, a small blue-ish pilot when the switch is pressed
  const fl = 1 + 0.08 * Math.sin(t * 17) + 0.05 * Math.sin(t * 29);
  const fh = lerp(22, 92, f) * fl, fw = lerp(12, 30, f);
  ctx.fillStyle = f > 0.5 ? tones.flame : tones.water;
  ctx.beginPath(); ctx.moveTo(HX - fw, SY - 54); ctx.quadraticCurveTo(HX - fw, SY - 54 - fh * 0.6, HX, SY - 54 - fh); ctx.quadraticCurveTo(HX + fw, SY - 54 - fh * 0.6, HX + fw, SY - 54); ctx.closePath(); ctx.fill();
  ctx.fillStyle = tones.gold; ctx.globalAlpha = A * seen * f;
  ctx.beginPath(); ctx.moveTo(HX - fw * 0.5, SY - 54); ctx.quadraticCurveTo(HX - fw * 0.5, SY - 54 - fh * 0.35, HX, SY - 54 - fh * 0.55); ctx.quadraticCurveTo(HX + fw * 0.5, SY - 54 - fh * 0.35, HX + fw * 0.5, SY - 54); ctx.closePath(); ctx.fill();
  // heat shimmer drifting toward the strip
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const u = ((t * 0.7 + k / 3) % 1);
    ctx.globalAlpha = A * seen * f * 0.6 * Math.sin(Math.PI * u);
    const x0 = HX + 40 + u * 110, y0 = SY - 120 - u * 50 - k * 14;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let j = 1; j <= 6; j++) ctx.lineTo(x0 + j * 6, y0 + Math.sin(j * 1.4 + t * 6) * 5);
    ctx.stroke();
  }
  ctx.globalAlpha = A * seen;
  // the strip: two layers, bending to the right as it warms
  const [tx, ty] = tipOf(b);
  ctx.fillStyle = tones.dark; ctx.fillRect(SX - 18, SY - 22, 36, 22);
  for (const [dx, tone] of [[-4, 'lite'], [4, 'warm']]) {
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(SX + dx, SY - 20); ctx.quadraticCurveTo(SX + dx, SY - 20 - SH * 0.7, tx + dx, ty); ctx.stroke();
    ctx.strokeStyle = tones[tone]; ctx.lineWidth = 6; ctx.stroke();
  }
  // the switch: its button lights while the strip presses it
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(SX + 82, SY - 204, 30, 36, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = pressed ? tones.gold : tones.glass;
  ctx.beginPath(); ctx.roundRect(SX + 78 - (pressed ? 0 : 6), SY - 196, 10, 20, 3); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = A;
} };

export class ThermostatOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the tiled shelf a small heater burns beside a thin two-layer metal '
    + 'strip, wired to a switch. As the heat rises the strip bends, presses the switch, and the heater '
    + 'flame drops low. As it cools the strip straightens, lets go of the switch, and the flame comes back. '
    + 'A thermometer follows the heat up and down. Kabir watches. The question appears: Is a geyser '
    + 'thermostat alive by our Ledger?';
  static OPEN = opener({
    backdrop: '../../media/L07-05-06/open-bg.jpg',
    question: 'Is a geyser thermostat alive by our Ledger?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 440, 1.2], [6.5, 690, 444, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...thermo([900, SY], { h: 200, level: TEMP, tone: 'flame', mark: 0.85, id: 'thermo' }),
      ...ring([SX, SY - 120], { t0: 5.8, r: 200, tone: 'flame' }),
      ...cast('kabir-peer', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
