/**
 * SlowFireRun - "The Slow Fire", Book V's flagship game (L05-10-07), as a platformer.
 * Spec: SlowFireRun.design.md (owner-agreed 2026-11-26). Slice: Level 1, Glycolysis.
 *
 * Kabir carries one glucose (the orb at his shoulder). His height in the cavern is the
 * sugar's energy: every drop spends height. A drop of 1 to 3 coin-heights onto a wheel pad
 * pops one coin (ATP); a bigger drop is a fireball (all heat); a smaller one is a thud. Heat
 * warms the cell, spawns heat imps and, past the bend line, droops the pads. Gates lift him
 * up again, paid in coins. Coins drop into the root door at the fork; the root grows a
 * notch per coin. Nothing on screen says right or wrong: the numbers show the result.
 *
 * Rules and level data: SlowFireLevels.js (pure, node-tested). Drawing: SlowFireRunKit.js.
 * Phases: intro (Lens honesty card) -> play (Ajji's line, then the run) -> ending (coins
 * into the root) -> end (stars + the glucose bar; Again).
 * Canvas: logical size per host box (FlagshipKit fitLogical), DPR-aware; the world is
 * drawn in Kabir heights (KH) through a camera.
 * Comes to rest: CONTINUOUS = false; busy() while playing and not paused (parks after 20 s
 * with no input once nothing moves), while cards spring in, and while the ending runs.
 * Test hooks: this.sfRun (spec section 8).
 */
import { StoryScene } from '../shared/StoryScene.js';
import { alpha, mix, darken, lighten, font, rr } from '../shared/StoryKit.js';
import {
  fitLogical, Keys, Button, Feel, Popups, loadImages, Puppet,
  seeded, Phases, reducedMotion, setReduced, chip,
} from '../shared/FlagshipKit.js';
import { drawKabirBody, kabirPose, blendPose } from '../shared/CastKit.js';
import { level, Ledger, RULES, PHYS, JUMP_V, CH_KH, RULES2, O2Supply, landO2 } from './SlowFireLevels.js';
import {
  AJJI_ART, drawCavern, drawMotes, drawLedge, drawStep, drawFloor, drawMembrane, drawPadWheel,
  drawDebris, drawGate, drawStore, drawCoin, drawOrb, drawSatchel, drawImp, drawFireball, drawForkDoors,
  drawWarmth, drawPurse, drawGlyph, drawPortrait, drawBubble, drawHonesty, drawEndCard,
  drawSign, drawRuler, drawEnergyBar, drawPredict, endCardHeight, WAYS,
  drawSplitLock, drawGlint, drawLensInset,
} from './SlowFireRunKit.js';
import {
  drawMitoInside, drawRibbon, drawBackStep, drawFold, drawPump, drawRing, drawDam, drawTurbine,
  drawHBall, drawElectron, drawCO2, drawO2, drawMoreIcon, drawEndCard2, endCard2Height, WAYS2,
  drawGauge, drawO2Row, drawJar, bypassCurve, drawBypass, drawLotusInset,
} from './SlowFireRunKitDeep.js';
import {
  drawFloodBack, drawFloodFront, drawRack, drawStep6, step6Jaws, drawVat, drawBottle, drawLensBeam,
  WAYS3, drawFloodIcon, endCard3Height, drawEndCard3,
  drawStoreSugars, drawSprintDoor, drawVatBubble, drawRipple, drawRootMeter, drawBatterInset, drawStickerToast, lactateCol,
  drawGoalCard, drawHeroGauge, drawJamLabel,
} from './SlowFireRunKitFlood.js';
import { StoryPlayer, drawStoryMenu } from './SlowFireStory.js';
import { STORY } from './SlowFireStoryData.js';
import { drawControlsCard } from '../shared/ControlsCard.js';
import { FinaleReplay, ghostSample, capGhost, validGhost, finaleFills, GHOST_HZ, GHOST_CAP } from './SlowFireFinale.js';

const S_L1 = 1;
const BEAT_STEP_MAP = [[{ idx: S_L1, dwellMs: null }]];
const HONESTY = [
  'Drawn not to scale. Numbers are rounded; the totals hold.',
  'In a real cell nobody steers: molecules bump at random.',
  'Coins are a picture of ATP coupling. Imps are a picture of heat (faster jiggling).',
  'Kabir stands for the sugar\u2019s energy: his height is what is left.',
];
const KEYMAP = {
  left: ['ArrowLeft', 'a', 'A'], right: ['ArrowRight', 'd', 'D'],
  jump: [' ', 'Spacebar', 'ArrowUp', 'w', 'W'], down: ['ArrowDown', 's', 'S'],
  pause: ['Escape', 'p', 'P'], restart: ['r', 'R'], go: ['Enter'],
  one: ['1'], two: ['2'], three: ['3'], next: ['n', 'N'], hint: ['h', 'H'],
};
const LINES = {
  ajjiBefore: 'Let us test your guess. The signpost shows all three ways.',
  ajjiAfter: 'Four in, two out. And the rest?',
  firstCoin: 'That drop was just the right size!',
  jump: 'Why not just drop down the hole? Quicker!',
  diya: 'Huh. Same as my diya.',
  stair: 'All those steps... and nothing?',
  coin: 'It wants a coin.',
  phos1: 'That ATP stuck a phosphate (P) on the sugar. Its energy went up a step.',
  phos2: 'A second P. Now the sugar is ready to split in two.',
  purse0: 'All my coins, before I earn one?',
};
const lv2O2 = (sc) => sc._srLv.n === 2 && !!sc._srO2;
const fmtN = (x) => (Math.round(x * 10) / 10).toString();
/** Side quest stickers (spec 5): id -> level, text. Kept across restarts and levels. */
const STICKERS = {
  lens1: { level: 1, text: 'The enzyme closes on the sugar like a hand.' },
  co2: { level: 2, text: '3 of 3 caught. This gas turned the limewater milky.' },
  lotus: { level: 2, text: 'Lotus flowers run a short chain. Less ATP, more warmth.' },
  batter3: { level: 3, text: 'Microbes in idli batter make CO2. It lifts the batter.' },
  sprint3: { level: 3, text: 'Short of oxygen, muscle makes lactate. NAD+ comes back.' },
};
/** Level 3 honesty card: the L1 rows plus the flood line (spec 10.4). */
const HONESTY3 = [...HONESTY, 'In a real flood a little air still gets in.'];
/** Level 1 Lens spot: the glint in the gate-1 cage (spec 5). */
const LENS_SPOT = { ledge: 'g1', x: 7.85, x1: 8.15, near: 1.5 };
const LESSON = {
  big: 'One big drop is too big for an ATP: all of it turned to heat.',
  tiny: 'Each tiny step was too small to make an ATP: all of it turned to heat.',
  all: 'Too big or too small, it all turns to heat. Only ATP-sized steps on enzymes catch energy.',
};
const AJJI_END = {
  big: 'All at once, all heat.',
  tiny: 'So many steps, and not one ATP.',
  right: 'You guessed right: steps the size of one ATP.',
  wrong: 'Your guess was {g}. The notebook shows why the cell takes medium steps.',
};
/** The signs in the cavern (world x, ledge id, lines, colour key, extra). */
const SIGNS = [
  { x: 4.3, on: 'store', lines: ['Height =', 'the sugar\u2019s energy'], col: 'accent' },
  { x: 8.8, on: 'g1', lines: ['First, invest 2 ATP:', 'each lift sticks a P', 'on the sugar'], col: 'warning' },
  { x: 13.0, on: 'split', lines: ['Splits only with 2 P on:', '6 carbons \u2192 3 + 3'], col: 's5' },
  { x: 15.9, on: 'split', lines: ['Tiny steps: press down on see-through floor', 'One big drop: walk into the hole', 'Medium steps: jump the gap'], icons: ['tiny', 'big', 'cell'], col: 'label', post: 1.25 },
  { x: 31.4, on: 'M3', lines: ['Enzyme:', 'catches 1 ATP'], col: 's1', post: 2.1 },
  { x: 45.6, on: 'fork', lines: ['Pyruvate: most energy', 'is still in it'], col: 'accent' },
];
/** Level 2, With oxygen (spec section 3): lines, signs, lesson. */
const LINES2 = {
  ajjiBefore: 'There is air down here.',
  vent: 'There is the gas that turned the limewater milky.',
  nadh: 'Each step of the ring fills a satchel with electrons.',
  hand: 'The satchels pass their electrons down the chain.',
  pump: 'Each drop pumps one H+ over the wall.',
  o2: 'Oxygen takes the electrons and becomes water.',
  backed: 'No oxygen left to take the electrons, so the pumps wait.',
  pile: 'In a real cell, many sugars keep the H+ pile high.',
  gap: 'Why not drop down the gap? Quicker!',
  diya: 'Huh. Same as my diya.',
};
const SIGNS2 = [
  { x: 3.9, on: 'entry', lines: ['Into the mitochondrion:', 'a carbon leaves as CO2'], col: 'glass' },
  { x: 11.3, on: 'R4', lines: ['Krebs cycle: carbons out,', 'satchels fill (NADH)'], col: 's5', post: 2.0 },
  { x: 14.2, on: 'C0', lines: ['NADH hands its electrons', 'down the chain'], col: 's5' },
  { x: 17.7, on: 'C1', lines: ['Each pump: one H+', 'over the membrane'], col: 's3', post: 1.9 },
  { x: 14.15, on: 'floor', lines: ['H+ pile up', 'behind the wall'], col: 's7', post: 2.4 },
  { x: 18.6, on: 'floor', lines: ['ATP synthase:', 'each H+ spins out ATP'], col: 's1', post: 1.9 },
  { x: 24.4, on: 'floor', lines: ['O2 takes the electrons', '\u2192 water'], col: 'water', post: 1.7 },
  { x: 39.55, on: 'C8', lines: ['O2 from the soil air'], col: 'water', post: 1.75 },
  { x: 37.35, on: 'C19', lines: ['Lotus bypass: fewer H+,', 'more heat (press down)'], col: 's4', post: 1.85 },
];
const AJJI_END2 = {
  right: 'You guessed many more. The chain made {n} more.',
  wrong: 'Your guess was {g}. The chain made {n} more.',
};
const O2_X = 26.6;
/** Level 3, No oxygen (spec section 3): the flood, the jam at step 6, the chute, the bottle, laps. */
const LINES3 = {
  ...LINES,
  ajjiBefore: 'The flood came. Hardly any air today.',
  starve: 'The root has no ATP left. It is starving!',
  sprintK: 'My legs do this when I sprint!',
  sprintA: 'Your muscle does this when it is short of oxygen.',
  batter: 'My idli batter rises with CO2 like that.',
  fill: 'Step 6 fills the satchels with electrons.',
  fork: 'Down the chute, or on to the next sugar?',
  ferm: 'Empty satchels again. The next sugar can pass step 6.',
  skip: 'The satchels are still full.',
  jamK: 'It is stuck! It wants an empty satchel.',
  jamA: 'Full satchels. Nothing takes the electrons, so step 6 stops.',
  // P-130: lap 1 at the fork, Ajji shows the safe way once (overridable wording)
  fork1: 'The mitochondrion is flooded: no air to empty the satchels. Tip them in the vat.',
};
/** P-130: the goal, stated once after the predict card (overridable wording). */
const GOAL3 = ['Keep the root growing.', 'Run sugars down and empty the satchels in the vat.'];
/** P-130: L1 tutorial lines that stay quiet in Level 3 (they buried the L3 chain). */
const QUIET3 = new Set(['phos1', 'phos2', 'purse0', 'jump', 'diya', 'stair', 'firstCoin']);
const SIGNS3 = [
  { x: 26.75, on: 'M2', lines: ['Step 6 needs', 'empty satchels (NAD+)'], col: 's5', post: 1.65 },
  { x: 50.55, on: 'lens', lines: ['Next sugar'], col: 'accent', post: 1.9 },
  { x: 44.25, on: 'fork', lines: ['Muscle way: lactate'], col: 's4', post: 1.15 },
  // P-130: the vat-side signs merged into one, beside the chute pipe (above it, it ran under the HUD)
  { x: 48.95, on: 'fork', lines: ['Fermentation:', 'satchels emptied,', 'CO2 + alcohol out,', '2 ATP per sugar'], col: 's4', post: 0.5 },
];
const AJJI_END3 = {
  right: 'You guessed a little per sugar. The chute keeps it going.',
  wrong: 'Your guess was {g}. The notebook shows each sugar.',
  jam: 'Stuck at step 6. The satchels were full.',
  broke: 'No ATP left to invest in the next sugar.',
};
const WITH_O2 = 30;
/** P-130: the pyruvate pile sits on the far floor (it crowded the sprint hatch at 44.5). */
const PYR_X = 48.65;
const JAM_END = 4.2;
/**
 * P-131: Ajji's escalating hints, per level (data; a level without a table has no hints and no
 * portrait button). Each trigger: 3 tiers (1 cryptic + funny, 2 clearer, 3 plain). touch: tier
 * lines that replace the keyboard wording on a touch device. The detectors live in _srHintStep
 * and are keyed by id, so Level 1 or 2 can reuse idle / bigdrop / gate with their own lines.
 * Overridable (P-131): gate T2, vatlinger T2/T3 and idle T3 rewritten to match the real game
 * (gates pay by themselves; Kabir already holds the next sugar at the store).
 */
const HINTS = {
  // P-131 (lead, owner request): Level 1. onekey dropped: the two gates sit in a row behind a shutting
  // cage, so Kabir can never reach the split lock with one P. lens: asked only, before the Lens spot.
  1: {
    idle: ['The seed is waiting, Kabir. Seeds are patient, but not that patient.',
      'Carry the sugar down the path to the right.',
      'Arrows run and Space jumps. Head right, ride the two lifts up, then go down the steps.'],
    bigdrop: ['Whoosh! Very hot, very fast, and not one coin. Like frying papad on full flame.',
      'A big drop gives only heat. Smaller steps catch the coins.',
      'Jump the gaps on the medium steps. That is where the ATP coins are.'],
    tinysteps: ['So many tiny steps, and not one coin. Like counting rice one grain at a time.',
      'Tiny steps make only warmth. Each step is too small to make one ATP.',
      'Jump the gaps on the medium steps.'],
    purseempty: ['Spend first, earn later. Even the vegetable seller buys his cart before he sells one tomato.',
      'The two gates spend 2 ATP to get the sugar ready. You earn them back further down.',
      'Keep going down. The pads ahead pay you back.'],
    gate: ['Nothing in this cell is free, Kabir. Not even sugar.',
      'Each gate takes 1 ATP coin. Stand on the lift to pay it.',
      'Stand on the lift; it takes a coin and raises the sugar.'],
    lens: ['Something shines in the first cage. My spectacles saw it. Did yours?',
      'Ride lift 1 up, then walk left into the glint in the cage.'],
    askOnly: ['lens'],
    touch: { idle: [null, null, 'Use the pads to run and jump. Head right, ride the two lifts up, then go down the steps.'] },
  },
  // Level 2. rushed = a pump landing while the O2 supply is out (backed up); noturn = 1-3 H+ waiting
  // behind the wall with the turbine still; gapskip = a drop through a gap past pumps; co2miss = a
  // catchable CO2 puff drifted off; lotus: asked only, before the warm slide is found.
  2: {
    idle: ['The chain is waiting for your electrons, Kabir. Electrons do not post themselves.',
      'Carry the satchels down the chain to the bottom.',
      'Run on and drop from pump to pump, all the way to the bottom.'],
    rushed: ['Slow down! Even the train waits at the signal.',
      'Oxygen reaches the bottom at its own speed. Rush, and the pumps wait and you get only heat.',
      'Wait a moment at each pump until it is ready, then drop.'],
    noturn: ['The wheel will not turn for a few drops. A water mill needs a full stream.',
      'The turbine turns when 4 or more H+ are piled behind the wall.',
      'Drop through more pumps to push more H+ over the wall.'],
    gapskip: ['Skipping pumps saves time, not energy.',
      'Each pump you skip pushes no H+, so you make fewer ATP.',
      'Land on every pump on the way down.'],
    co2miss: ['That puff is the gas from my limewater. Catch it before it floats away!',
      'CO2 leaves the cycle as puffs. Jump into them to catch them.',
      'Press Space (or jump) under a puff to catch it.'],
    lotus: ['Some flowers keep warm at night. Where would a warm slide be?',
      'Just past the second gap, stand on the pink down arrow and press Down.'],
    askOnly: ['lotus'],
    touch: { co2miss: [null, null, 'Tap the jump pad under a puff to catch it.'], lotus: [null, 'Just past the second gap, stand on the pink down arrow and tap the down pad.'] },
  },
  3: {
    idle: ['The sugars will not walk down on their own. Even my pickle jars need someone to carry them.',
      'Take a sugar down the path. The root is waiting for its ATP.',
      'Kabir holds the sugar. Run right, ride the two lifts up, then go down the steps.'],
    bigdrop: ['Whoosh! Very hot, very fast, and not one coin. Like frying papad on full flame.',
      'A big drop gives only heat. Smaller steps catch the coins.',
      'Jump the gaps on the medium steps. That is where the ATP coins are.'],
    fullup: ['You are carrying the full bags back to the market, Kabir. Who does that?',
      'Full satchels cannot pass step 6 again. Empty them first.',
      'Go down the chute at the fork. The vat empties the satchels.'],
    jam: ['Step 6 is like my pressure cooker with the lid stuck. Nothing goes in until something comes out.',
      'Step 6 needs empty satchels. Yours are still full from the last sugar.',
      'Next sugar: at the fork, take the chute to the vat before you come back.'],
    rootlow: ['The root is as hungry as my cat at six o\u2019clock. Hurry!',
      'With no air, each sugar gives only 2 ATP. The root needs them quickly.',
      'Run the next sugar straight down and take the chute. Do not stop on the way.'],
    stall: ['The root has stopped. Even a seed cannot grow on an empty stomach.',
      'The root ran out of ATP. Faster laps keep it growing.',
      'Press R to start again, and take the chute every lap without stopping.'],
    vatlinger: ['These bubbles are what make bread dough rise. Nice smell, but the root is still hungry.',
      'The satchels are empty now. Run the next sugar down.',
      'The new sugar is already with you. Run right and ride the two lifts up.'],
    gate: ['Nothing in this cell is free, Kabir. Not even sugar.',
      'Each gate takes 1 ATP coin. Stand on the lift to pay it.',
      'Stand on the lift; it takes a coin and raises the sugar.'],
    touch: { stall: [null, null, 'Tap the restart button, top right, to start again. Take the chute every lap without stopping.'] },
  },
};
/** P-131 timings (s): idle, vat linger, gate wait, turbine still; escalate when the trouble lasts this much longer; unasked gap. */
const HINT_T = { idle: 8, vatlinger: 6, gate: 5, noturn: 12, more: 20, gap: 15 };

/** The How-to-play card (before the first play; Controls in the pause menu): pictures + plain words. */
const CTL_KEYS = [
  { icons: [{ key: 'left' }, { key: 'right' }], text: 'Run (A and D work too)' },
  { icons: [{ key: 'Space' }, { word: 'or' }, { key: 'up' }], text: 'Jump. Hold it down to jump higher.' },
  { icons: [{ key: 'down' }], text: 'Go down: drop through a see-through floor, or step off the end of a ledge.', strong: true },
  { icons: [{ key: 'H' }, { word: 'or' }, { ajji: true }], text: 'Ask Ajji for a hint' },
  { icons: [{ key: 'P' }], text: 'Pause (Esc works too)' },
  { icons: [{ key: 'R' }], text: 'Start the level again' },
];
const CTL_TOUCH = [
  { icons: [{ pad: 'left' }, { pad: 'right' }], text: 'Run' },
  { icons: [{ pad: 'up', primary: true }], text: 'Jump. Hold it down to jump higher.' },
  { icons: [{ pad: 'down' }], text: 'Go down: drop through a see-through floor, or step off the end of a ledge.', strong: true },
  { icons: [{ ajji: true }], text: 'Tap Ajji for a hint' },
  { icons: [{ pad: 'pause' }], text: 'Pause' },
  { icons: [{ pad: 'restart' }], text: 'Start the level again' },
];
const CTL_FOOT = {
  keys: 'Or hold the mouse button where Kabir should go: above him to jump, below him to go down.',
  touch: 'Pause and Start again are at the top right.',
  both: 'Or hold the mouse button where Kabir should go: above him to jump, below him to go down.',
};
/** Later levels: one short card for what is new there (a list of rows per input kind). */
const CTL_NEW = {
  2: {
    keys: [{ icons: [{ key: 'Space' }], text: 'Jump into a CO2 puff to catch it.' },
      { icons: [{ key: 'down' }], text: 'See a pink down arrow? Stand on it and press Down.' }],
    touch: [{ icons: [{ pad: 'up', primary: true }], text: 'Jump into a CO2 puff to catch it.' },
      { icons: [{ pad: 'down' }], text: 'See a pink down arrow? Stand on it and tap the down button.' }],
  },
  3: {
    keys: [{ icons: [{ key: 'Space' }], text: 'In the vat, jump to catch the CO2 bubbles. Clicking a bubble works too.' },
      { icons: [{ key: 'down' }], text: 'At the fork, Down at the edge of the chute takes Kabir down to the vat.' }],
    touch: [{ icons: [{ pad: 'up', primary: true }], text: 'In the vat, jump to catch the CO2 bubbles. Tapping a bubble works too.' },
      { icons: [{ pad: 'down' }], text: 'At the fork, the down button at the edge of the chute takes Kabir down to the vat.' }],
  },
};

/** ?lvl=2 picks the level (the harness and play.mjs pass it). */
function levelFromQuery() {
  try { const n = Number(new URLSearchParams(globalThis.location?.search || '').get('lvl')); return n === 2 || n === 3 ? n : 1; } catch (_) { return 1; }
}

/**
 * Cross-level state kept while the tab lives (leave the slide and come back, or reload): the
 * engine hands getState() back only in narrated lessons and this course is not narrated, so the
 * scene keeps its last snapshot in sessionStorage (no IndexedDB change; gone when the tab
 * closes). Without sessionStorage nothing is kept.
 */
const SAVE_KEY = 'coauthor:flame-and-seed:slow-fire:v1';
function loadSaved() { try { const t = globalThis.sessionStorage?.getItem(SAVE_KEY); return t ? JSON.parse(t) : null; } catch (_) { return null; } }
function writeSaved(st) { try { globalThis.sessionStorage?.setItem(SAVE_KEY, JSON.stringify(st)); } catch (_) { /* full or blocked: play on */ } }
const LEVEL_NAMES = { 1: 'Level 1 \u00b7 Glycolysis', 2: 'Level 2 \u00b7 With oxygen', 3: 'Level 3 \u00b7 No oxygen' };

const VIEW_KH = { land: 5, port: 5.5, short: 4.5 };
const AMBIENT_MS = 20000;
const FALL_GASP_KH = RULES.padMax * CH_KH;
const SUB = 1 / 120;

export class SlowFireRun extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static WIDTH = 960;
  static HEIGHT = 540;
  static PORTRAIT_WIDTH = 440;
  static PORTRAIT_HEIGHT = 820;
  static CONTINUOUS = false;
  static DRAGGABLE = true;
  static CONTROLS = [];
  static ARIA_LABEL =
    'The Slow Fire, level 1, glycolysis. A platformer: Kabir carries one sugar, and his height in the cavern is ' +
    'its energy. A drop of one to three coin-heights onto a teal wheel pad pops one coin; a bigger drop is a fireball ' +
    'that turns it all to heat; a small one is just a thud. Heat warms the cell and brings heat imps. Two gates lift ' +
    'Kabir up for a coin each. At the fork the coins grow the root. First Ajji asks which way catches the most ' +
    'ATP: one big drop, many tiny steps or a few medium steps; a notebook compares the ways you try. While Kabir ' +
    'falls, a ruler shows whether the drop is too small, one ATP, or too big; an energy bar shows the sugar\u2019s ' +
    'energy turning into ATP or heat. Arrow keys or A and D run, Space or Up jumps ' +
    '(hold for height), Down plus jump drops through a membrane, R restarts, P pauses.';

  constructor(container, config) {
    super(container, config);
    this._srF = { W: 960, H: 540, mode: 'land', k: 1 };
    this._srForce = null;
    this._srCss = 1;
    this._srSeed = 7;
    this._srR = seeded(this._srSeed);
    this._srLvN = levelFromQuery();
    this._srGuessBy = {};
    this._srSayQ = [];
    this._srHudBot = 120; this._srHeroBot = 92; this._srHero = null;   // P-130: L3 HUD block bottoms (drawn each frame)
    this._srKeys = new Keys(KEYMAP);
    this._srFeel = new Feel();
    this._srParts = new WorldParts(() => this._srR.next());
    this._srPops = new Popups();
    this._srAjji = new Puppet();
    this._srAjjiImg = () => null;
    this._srCard = 'lens';         // which card is open: lens | predict
    this._srGuess = null;          // the player's guess: big | tiny | cell
    this._srSel = null;            // highlighted option on the predict card
    this._srPredBoxes = null;
    this._srNotebook = {};         // way -> best run { caught, heat, net, left }
    this._srBtn = {
      left: new Button('left', '', { col: 'raised' }), right: new Button('right', '', { col: 'raised' }),
      jump: new Button('jump', '', { col: 'accent' }), down: new Button('down', '', { col: 'raised' }),
      pause: new Button('pause', '', { col: 'raised' }), restart: new Button('restart', '', { col: 'raised' }),
    };
    this._srPid = new Map();       // pointerId -> button id
    this._srTouchSeen = false;
    this._srCoarseForce = null;    // test hook override of the (pointer: coarse) media query
    this._srMqC = null; this._srMqAC = null;
    this._srCtlSeen = {};          // ctl1 | ctl2 | ctl3 -> the How-to-play card was read (kept in the save)
    this._srNoCtl = false;         // harness folds: skip the How-to-play card
    this._srPtr = null;            // { x, y, id } while the mouse steers
    this._srVirt = { held: new Set(), edges: new Set() };
    this._srPrevJump = false;
    this._srPrevBtnJump = false;
    this._srPhase = new Phases('intro');
    this._srPaused = false;
    this._srCardOpen = true;
    this._srCardAge = 0;
    this._srCardBox = null;
    this._srEndBoxes = null;
    this._srSpeed = 1;
    this._srAuto = null;
    this._srReduced = false;
    this._srLastInput = 0;
    this._srIntroSeen = false;
    // story + levels (P-126): cross-level state survives level switches and restarts
    this._srStory = new StoryPlayer(() => this.refreshTheme());
    this._srUnlocked = { 1: true, [this._srLvN]: true };
    this._srSeen = new Set();
    this._srSkipIn = {};             // level -> its in-cutscene was skipped (or never played)
    this._srStickers = {};           // sticker id -> true (kept across restarts and levels)
    this._srBest = {};               // l1 | l2 | l3 -> best run numbers
    this._srMenu = { focus: null, boxes: null, back: false, help: null };
    this._srT = 0;
    this._srSound = (name) => { try { this.onSound?.(name); } catch (_) { /* sound hooks are optional */ } };
    this.onSound = null;
    const R = seeded(3);
    this._srMotes = Array.from({ length: 46 }, () => ({ x: R.next(), y: R.next(), r: R.range(1.5, 3.6), v: R.range(0.4, 1.4), ph: R.range(0, 6), k: R.next() }));
    this._srResetLevel();
    this.sfRun = null;
    this._srInstallHooks();
  }

  /** The guess on the predict card is kept per level. */
  get _srGuess() { return this._srGuessBy ? this._srGuessBy[this._srLvN] ?? null : null; }
  set _srGuess(v) { if (!this._srGuessBy) this._srGuessBy = {}; this._srGuessBy[this._srLvN] = v; }
  _srWays() { return this._srLvN === 2 ? WAYS2 : this._srLvN === 3 ? WAYS3 : WAYS; }
  _srLines() { return this._srLvN === 2 ? LINES2 : this._srLvN === 3 ? LINES3 : LINES; }

  // -- Lifecycle --------------------------------------------------------------------------

  async setup() {
    await super.setup();
    const cv = this.canvas;
    this._srKeys.attach(cv, () => this.colors?.accent || 'currentColor', (name, down) => this._srOnKey(name, down));
    this._srVis = () => { if (document.hidden && this._srPhase.is('play')) this._srSetPaused(true); };
    document.addEventListener('visibilitychange', this._srVis);
    if (typeof ResizeObserver !== 'undefined' && this.container) {
      this._srRO = new ResizeObserver(() => { if (this._srRefit()) this.refreshTheme(); });
      this._srRO.observe(this.container);
    }
    this._srMql = globalThis.matchMedia?.('(orientation: portrait)');
    this._srOrient = () => { if (this.config) this.config.isPortrait = !!this._srMql?.matches; if (this._srRefit()) this.refreshTheme(); };
    this._srMql?.addEventListener?.('change', this._srOrient);
    try { this._srMqC = globalThis.matchMedia?.('(pointer: coarse)') || null; this._srMqAC = globalThis.matchMedia?.('(any-pointer: coarse)') || null; } catch (_) { this._srMqC = this._srMqAC = null; }
    this._srLayout();
    this._srAjjiImg = loadImages(AJJI_ART, () => this.refreshTheme());
    this._srAjji.setPose('offer');
    this._srAjji.slideIn();
    this._srReduced = reducedMotion();
    this._srFeel.reduced = this._srReduced;
    this._srLastInput = performance.now();
    const saved = loadSaved();
    if (saved) this.setState(saved);
    this.animateFor(3000);
  }

  destroy() {
    this._srSave();
    this._srKeys.detach();
    if (this._srVis) document.removeEventListener('visibilitychange', this._srVis);
    this._srRO?.disconnect();
    this._srMql?.removeEventListener?.('change', this._srOrient);
    super.destroy();
  }

  // -- Input kind: keys, touch or both ---------------------------------------------------------

  /** The primary pointer is a finger (phone, tablet). */
  _srCoarse() { return this._srCoarseForce != null ? this._srCoarseForce : !!(this._srMqC && this._srMqC.matches); }
  /** Keyboard words and key caps (a desktop or laptop, before any touch). */
  _srKeysUI() { return !this._srTouchSeen && this._srF.mode !== 'port' && !this._srCoarse(); }
  /** Touch words and pads: a touch was seen, a phone held upright, or a finger is the main pointer. */
  _srTouchUI() { return this._srTouchSeen || this._srF.mode === 'port' || this._srCoarse(); }
  /** For the How-to-play card: 'keys' | 'touch' | 'both' (a touch laptop: a fine main pointer plus a touch screen). */
  _srInputKind() {
    if (!this._srKeysUI()) return 'touch';
    const anyCoarse = this._srCoarseForce == null && !!(this._srMqAC && this._srMqAC.matches);
    return anyCoarse ? 'both' : 'keys';
  }

  /** Re-pick the logical size; true when it changed. */
  _srRefit() {
    if (!this.canvas) return false;
    const f = fitLogical(this, { force: this._srForce, footer: 90 });
    const r = this.canvas.getBoundingClientRect?.();
    const css = r && r.width ? r.width / f.W : f.k / (globalThis.devicePixelRatio || 1);
    const old = this._srF;
    const changed = !old || old.W !== f.W || old.H !== f.H || old.mode !== f.mode || Math.abs(css - this._srCss) > 0.01;
    this._srF = f;
    this._srCss = Math.max(0.3, css);
    this._srLayout();
    return changed;
  }

  /** HUD, world rectangle and button places for the current size and mode. */
  _srLayout() {
    const { W, H, mode } = this._srF;
    const cssPx = (px) => px / this._srCss;           // CSS px -> logical px
    const touch = this._srTouchUI();
    const strip = mode === 'port' && touch ? cssPx(120) : 0;
    const hud = { y: mode === 'short' ? 26 : 32, pad: 14 };
    const worldTop = 0, worldBot = H - strip;
    const B = this._srBtn;
    const rS = cssPx(24);
    B.pause.place(W - hud.pad - rS, hud.y, rS);
    B.restart.place(W - hud.pad - rS * 3 - 10, hud.y, rS);
    const rL = cssPx(32), rJ = cssPx(44), rD = cssPx(26);
    if (mode === 'port') {
      const sy = H - strip / 2 + (touch ? cssPx(10) : 0);
      B.left.place(hud.pad + rL, sy, rL);
      B.right.place(hud.pad + rL * 3 + 12, sy, rL);
      B.down.place(hud.pad + rL * 2 + 6, sy - rL - rD - 4, rD);
      B.jump.place(W - hud.pad - rJ, sy - 4, rJ);
    } else {
      const by = H - hud.pad - rJ;
      B.left.place(hud.pad + rL + 6, H - hud.pad - rL - 6, rL);
      B.right.place(hud.pad + rL * 3 + 18, H - hud.pad - rL - 6, rL);
      B.down.place(hud.pad + rL * 2 + 12, H - hud.pad - rL * 2 - rD - 16, rD);
      B.jump.place(W - hud.pad - rJ - 6, by, rJ);
    }
    for (const id of ['left', 'right', 'jump', 'down']) B[id].visible = touch;
    this._srL = { W, H, mode, top: worldTop, bot: worldBot, strip, hud, viewKH: VIEW_KH[mode] || 5 };
  }

  enter(stage) {
    this._srRefit();
    if (stage === S_L1) {
      this._srResetLevel(); this._srPhase = new Phases('intro'); this._srCardOpen = true; this._srCardAge = 0;
      this._srCard = this._srLvN === 2 ? 'predict' : 'lens';      // L1 and L3 open on the honesty card
      // the cold open: this level's in-cutscene, first reach only (also for a ?lvl=2/3 start; owner
      // 2026-11-27: L3 opened straight into play and only the out-cutscene showed)
      const inId = { 1: 'l1-in', 2: 'l2-in', 3: 'l3-in' }[this._srLvN];
      if (inId && !this._srSeen.has(inId)) this._srPlayStory(inId, { first: true });
    }
  }

  // -- The How-to-play card ------------------------------------------------------------------

  /** Due: the full card until it has been read once (any level), then each later level's new rows once. */
  _srCtlDue() {
    const n = this._srLvN;
    return !this._srCtlSeen.ctl1 || (!!CTL_NEW[n] && !this._srCtlSeen['ctl' + n]);
  }

  /** The card's rows: full = every control (the first card, or the menu's Controls); else only this level's new ones. */
  _srCtlCard(full) {
    const kind = this._srInputKind(), n = this._srLvN, nw = CTL_NEW[n];
    const want = kind === 'both' ? ['keys', 'touch'] : [kind];
    const head = { keys: 'KEYBOARD', touch: 'TOUCH' };
    const sections = want.map((k) => {
      const rows = full ? [...(k === 'keys' ? CTL_KEYS : CTL_TOUCH)] : [];
      if (nw) for (const r of nw[k]) rows.push({ ...r, tag: full ? 'NEW' : null, strong: !full });
      return { head: kind === 'both' ? head[k] : null, rows };
    });
    const tap = kind !== 'keys';
    return {
      title: full ? 'How to play' : 'New in Level ' + n,
      sections, foot: full ? CTL_FOOT[kind] : null,
      go: this._srPaused ? (tap ? 'Tap to go back' : 'Space or click to go back') : tap ? (kind === 'both' ? 'Tap, click or Space to play' : 'Tap to play') : 'Space or click to play',
    };
  }

  /** Draw the controls card (before play, or over the pause menu). */
  _srDrawCtl(ctx, c, age, full) {
    const o = this._srCtlCard(full);
    return drawControlsCard(ctx, c, this._srL, age, { tagRoom: true,
      ...o, css: this._srCss, t: this.clock,
      pad: (g, cc, b, name, po) => this._srPaintPad(g, cc, b, name, po),
      ajji: (g, x, y, r) => {
        const img = this._srAjjiImg('offer');
        drawPortrait(g, c, x, y, r, (gg) => { if (img) this._srAjji.draw(gg, img, x + r * 0.14, y + r * 1.22, r * 2.3, { bob: 0, slideDx: 0 }); }, { rim: c.s4, bg: mix(c.bgSurface, c.s4, 0.18) });
      },
    });
  }

  /** A control's picture as it looks in play: the glass pads, or the HUD's pause / restart chips. */
  _srPaintPad(ctx, c, b, name, o = {}) {
    if (name === 'pause' || name === 'restart') {
      const btn = new Button(name, '', { col: 'raised' });
      btn.place(b.x, b.y, b.r);
      btn.draw(ctx, c, { icon: (g, gx, gy, r) => drawGlyph(g, c, name, gx, gy, r * 0.62, c.label) });
      return;
    }
    drawPadButton(ctx, c, b, name, o);
  }

  /** Open the due card in place of play (a level reached with its guess already made). */
  _srCtlOpen() {
    if (this._srNoCtl || !this._srCtlDue()) return false;
    this._srCardOpen = true; this._srCard = 'controls'; this._srCardAge = 0;
    this._srPhase.set('intro');
    return true;
  }

  // -- Story, levels, saving (P-126) ----------------------------------------------------------

  /** Play a cutscene over everything. o.first: first reach (marks seen); o.then: after it. */
  _srPlayStory(id, o = {}) {
    if (!STORY[id]) { o.then?.({ skipped: true, id }); return; }
    const lvl = STORY[id].level;
    const fills = {};
    if (id === 'l1-out') { const nb = this._srNotebook.cell; fills.n = nb ? nb.net : null; }
    if (id === 'l3-out') fills.n = this._srLvN === 3 && this._srMeter && this._srMeter.given ? this._srMeter.given : (this._srBest.l3 && this._srBest.l3.root != null ? this._srBest.l3.root : null);
    // L2 out: the whole sugar's ATP from this run (Level 1's net carried in + Level 2 caught)
    if (id === 'l2-out' && this._srBest.l2) { const p = this._srPrior(); fills.n = p.net + this._srBest.l2.caught; }
    if (id === 'fin-out') Object.assign(fills, finaleFills(this._srBest, this._srGhost));
    let custom = null;
    if (id === 'fin-in') {
      // P-129: the split ghost replay (built from the saved ghost when the cutscene starts)
      const fin = new FinaleReplay(this._srGhost);
      this._srFin = fin;
      custom = (ctx, c, R, age, freeze, t) => fin.draw(ctx, c, R, Math.max(0, age - 0.8), t, { light: isLight(c), reduced: this._srReduced, freeze });
    }
    this._srStory.start(id, {
      fills, reduced: this._srReduced, custom,
      onDone: (r) => {
        this._srSeen.add(id);
        if (STORY[id].side === 'in' && o.first) this._srSkipIn[lvl] = !!r.skipped;
        this._srSave();
        this._srCardAge = 0;
        if (this._srEnd && this._srEnd.card) this._srEnd.cardAge = Math.max(this._srEnd.cardAge, 1.3);
        o.then?.(r);
        this.animateFor(2500);
      },
    });
    this._srSound('card');
    this.animateFor(4000);
  }

  /** Switch to level n: per-level state resets; guesses, stickers, unlocks, records stay. */
  _srLoadLevel(n) {
    if (!this._srUnlocked[n] || !LEVEL_NAMES[n]) return false;
    this._srLvN = n;
    this._srPaused = false;
    this._srIntroSeen = !!this._srGuess;
    this._srResetLevel();
    this._srCardOpen = !this._srIntroSeen;
    this._srCard = this._srCardOpen ? (n === 2 ? 'predict' : 'lens') : null;   // L3: honesty + the flood line
    this._srCardAge = 0;
    this._srSel = null;
    this._srPhase.set(this._srCardOpen ? 'intro' : 'play');
    if (!this._srCardOpen) this._srCtlOpen();
    const inId = { 1: 'l1-in', 2: 'l2-in', 3: 'l3-in' }[n];
    if (!this._srSeen.has(inId)) this._srPlayStory(inId, { first: true });
    this._srSave();
    this.animateFor(2500);
    return true;
  }

  /** The end card's "Level N" chip: the out-cutscene (first time), the next in-cutscene, the level. */
  _srNextLevel() {
    const n = this._srLvN + 1;
    if (!this._srUnlocked[n] || (!LEVEL_NAMES[n] && n !== 4)) return;
    if (n === 4) { this._srPlayFinale(); return; }
    const outId = { 1: 'l1-out', 2: 'l2-out', 3: 'l3-out' }[this._srLvN];
    const go = () => this._srLoadLevel(n);
    if (outId && !this._srSeen.has(outId)) this._srPlayStory(outId, { first: true, then: go });
    else go();
  }

  /** Once per run, when the end card opens: records and unlocks (spec 7). */
  _srOnEnd() {
    const n = this._srLvN, book = this._srBook;
    if (n !== 3) this._srGhostKeep();   // P-129: with the run's final numbers (L3 keeps per lap)
    if (n === 1) {
      this._srBest.l1 = JSON.parse(JSON.stringify(this._srNotebook));
      if (WAYS.every((w) => this._srNotebook[w.k])) this._srUnlocked[2] = true;
    } else if (n === 2) {
      const old = this._srBest.l2;
      if (!old || book.caught > old.caught) this._srBest.l2 = { caught: book.caught, heat: +book.heat.toFixed(2) };
      this._srUnlocked[3] = true;
    } else if (n === 3) {
      const laps = this._srLaps || [];
      const done = laps.filter((l) => l.how === 'ferm' || l.how === 'sprint').length >= (this._srLv.laps || 3);
      const net = laps.reduce((a, l) => a + (l.net || 0), 0);
      const old = this._srBest.l3;
      const sugars = laps.filter((l) => l.how !== 'broke').length;
      if (!old || net > old.net) this._srBest.l3 = { net, laps: laps.length, sugars, root: this._srMeter ? this._srMeter.given : null };
      if (done) this._srUnlocked[4] = true;
    }
    this._srSave();
  }

  /** Scene-local save (SimulationBase contract): one plain JSON object. */
  getState() {
    return {
      v: 1,
      unlocked: Object.keys(this._srUnlocked).filter((k) => this._srUnlocked[k]).map(Number),
      seen: [...this._srSeen],
      guesses: { ...this._srGuessBy },
      stickers: Object.keys(this._srStickers).filter((k) => this._srStickers[k]),
      best: JSON.parse(JSON.stringify(this._srBest)),
      ghost: this._srGhost ? capGhost(this._srGhost) : null,
      skipIn: { ...this._srSkipIn },
      ctl: { ...this._srCtlSeen },
      level: this._srLvN,
    };
  }

  setState(s) {
    if (!s || s.v !== 1) return;
    for (const n of s.unlocked || []) this._srUnlocked[n] = true;
    for (const id of s.seen || []) this._srSeen.add(id);
    Object.assign(this._srGuessBy, s.guesses || {});
    for (const id of s.stickers || []) this._srStickers[id] = true;
    this._srBest = { ...this._srBest, ...(s.best || {}) };
    if (this._srBest.l1) this._srNotebook = { ...JSON.parse(JSON.stringify(this._srBest.l1)), ...this._srNotebook };
    Object.assign(this._srSkipIn, s.skipIn || {});
    Object.assign(this._srCtlSeen, s.ctl || {});
    if (s.ghost) { const g = validGhost(s.ghost); if (g) this._srGhost = { ...(this._srGhost || {}), ...g }; }
    // a cold open already seen does not play again
    if (this._srStory.active && this._srSeen.has(this._srStory.id) && !this._srStory.replay) { this._srStory.cut = null; this._srCardAge = 0; }
    // back on the level the learner left, at its card or in play
    if (s.level && s.level !== this._srLvN && this._srUnlocked[s.level]) this._srLoadLevel(s.level);
    else if (this._srGuess && this._srPhase.is('intro')) { this._srIntroSeen = true; this._srCardOpen = false; this._srCard = null; this._srPhase.set('play'); this._srCtlOpen(); }
    this.animateFor(1500);
  }

  // -- Level 1 side quest: the Lens spot (spec 5) --------------------------------------------

  /** Walking left into the glint in the gate-1 cage opens the inset (once per run). */
  _srSpotCheck() {
    if (this._srLvN !== 1 || this._srSpotDone || !this._srPhase.is('play') || this._srAuto?.test) return;
    const k = this._srKab;
    if (k.ground !== LENS_SPOT.ledge || k.face > 0 || k.x > LENS_SPOT.x1 || this._srGates.gate1.st !== 'up') return;
    this._srSpotDone = true;
    this._srSpot = { age: 0, first: !this._srStickers.lens1 };
    this._srStickers.lens1 = true;
    k.vx = 0;
    this._srSound('card');
    this._srSave();
    this.animateFor(6000);
  }

  _srSpotClose() {
    const kind = this._srSpot && this._srSpot.kind;
    this._srSpot = null;
    const k = this._srKab;
    if (kind === 'lotus') { this._srTag('Warm lotus: less ATP, more warmth', 's4', { x: k.x, y: k.y }, 1.0); this.animateFor(2500); return; }
    if (kind === 'batter') { this._srTag('Ajji\u2019s batter', 'warning', { x: k.x, y: k.y }, 1.0); this._srSayOnce('batter', 3.2, 'ajji', 'happy', 0.3); this.animateFor(2500); return; }
    this._srTag('Lens spot: the enzyme closes on the sugar', 'warning', { x: k.x, y: k.y }, 1.0);
    this.animateFor(2500);
  }

  /** The glint (world) while near, and the lit P keyholes on the split cradle. */
  _srDrawL1Bits(ctx, c, v, amb) {
    const lv = this._srLv, k = this._srKab;
    if (lv.split) {
      const sp = lv.byId[lv.split.ledge];
      drawSplitLock(ctx, c, v, lv.split.x - 0.55, sp.top * CH_KH, amb, { lit: this._srLock.lit, open: this._srSplit.on, reduced: this._srReduced });
    }
    if (this._srLvN === 1 && !this._srSpotDone) {
      const g = lv.byId[LENS_SPOT.ledge];
      const near = Math.abs(k.x - LENS_SPOT.x) < LENS_SPOT.near && Math.abs(k.y - g.top * CH_KH) < 1.2;
      if (near || this._srStickers.lens1) {
        const tw = this._srReduced ? 0.8 : 0.55 + 0.45 * Math.abs(Math.sin(amb * 3));
        drawGlint(ctx, c, v.X(LENS_SPOT.x - 0.1), v.Y(g.top * CH_KH + 0.75), v.S * 0.16, near ? tw : 0.35, amb);
      }
    }
  }

  /** A pause-menu row: a level, a story replay, or play on. */
  _srMenuPick(b) {
    if (b.kind === 'resume') { this._srSetPaused(false); return; }
    if (b.kind === 'controls') { this._srMenu.help = { age: 0 }; this._srSound('card'); this.animateFor(1500); return; }
    if (b.kind === 'level') {
      if (b.locked) { this._srSound('locked'); return; }
      if (b.n === 4) { this._srPlayFinale({ menu: true }); return; }
      this._srLoadLevel(b.n);
      return;
    }
    if (b.kind === 'story') {
      // replay, then back to the menu
      this._srStory.replay = true;
      this._srPlayStory(b.id, { then: () => { this._srStory.replay = false; this._srPaused = true; this._srPhase.paused = true; } });
    }
  }

  /** The end card's next-level chip shows once the next level is open (and before the finale). */
  _srNextChip() {
    const n = this._srLvN + 1;
    return this._srPhase.is('end') && this._srEnd && this._srEnd.card && this._srEnd.cardAge > 1.2 && (!!LEVEL_NAMES[n] || n === 4) && !!this._srUnlocked[n];
  }

  _srSave() { try { writeSaved(this.getState()); } catch (_) { /* never block play */ } }

  // -- Finale (P-129) ----------------------------------------------------------------------------

  /** Kabir's position every 1/5 s of world time while playing (spec 7: 5 Hz, not per frame). */
  _srGhostTick(wd) {
    const g = this._srGh;
    if (!g || this._srCardOpen || this._srSpot) return;
    g.t += wd;
    const book = this._srBook;
    while (g.t >= g.next) {
      g.next += 1 / GHOST_HZ;
      if (g.s.length >= GHOST_CAP) break;
      g.s.push(ghostSample(this._srKab, this._srLvN === 2 ? book.caught : book.net, book.T > RULES.bend));
    }
  }

  /** At the end of a run (L1, L2) or a fermenting lap (L3): keep it when it beats the kept one. */
  _srGhostKeep() {
    const g = this._srGh, book = this._srBook, n = this._srLvN;
    if (!g || g.s.length < 2) return;
    const G = this._srGhost || (this._srGhost = { v: 1 });
    const s = g.s.slice();
    const fin = n === 2 ? book.caught : book.net;
    s[s.length - 1] = [...s[s.length - 1].slice(0, 3), fin];   // the bar ends on the card's number
    const tr = { hz: GHOST_HZ, s };
    if (n === 1) { if (!G.l1 || book.net > G.l1.net) G.l1 = { ...tr, net: book.net }; }
    else if (n === 2) { if (!G.l2 || book.caught > G.l2.caught) G.l2 = { ...tr, caught: book.caught }; }
    else if (n === 3) { if (!G.l3 || book.net > G.l3.net) G.l3 = { ...tr, net: book.net, w: +(g.w ?? this._srWater).toFixed(2) }; }
    this._srGhost = capGhost(G);
  }

  /** The finale: L3-out (if unseen), the split replay, the Ledger; then back where it was asked. */
  _srPlayFinale(o = {}) {
    if (!this._srUnlocked[4]) return;
    const back = () => {
      this._srSave();
      if (o.menu) { this._srPaused = true; this._srPhase.paused = true; }
      this.animateFor(2500);
    };
    const out = () => this._srPlayStory('fin-out', { first: !this._srSeen.has('fin-out'), then: back });
    const fin = () => this._srPlayStory('fin-in', { first: !this._srSeen.has('fin-in'), then: out });
    if (!this._srSeen.has('l3-out')) this._srPlayStory('l3-out', { first: true, then: fin });
    else fin();
  }

  // -- Level state -------------------------------------------------------------------------

  _srResetLevel() {
    const lv = level(this._srLvN);
    this._srLv = lv;
    this._srBook = new Ledger(lv.start.height, lv.start.coins);
    const st = lv.byId[lv.start.ledge];
    this._srKab = {
      x: lv.start.x, y: st.top * CH_KH, vx: 0, vy: 0, face: 1, ground: st.id, coyote: 0, buffer: 0, cut: true,
      dropTop: null, landT: 1, airFrom: null, safe: 0, exprHold: 0, expr: 'neutral', runPh: 0, skid: 0, layer: null,
    };
    this._srR.reseed(this._srSeed);
    this._srGates = Object.fromEntries(lv.gates.map((g) => [g.id, { st: 'idle', t: 0, k: 0, warned: false }]));
    for (const g of lv.gates) lv.byId[g.lift].top = g.from;
    this._srCrumb = {};
    this._srPadFx = {};
    for (const l of lv.ledges) if (l.pad) this._srPadFx[l.id] = { ang: 0, spin: 0, droop: 0, used: false };
    this._srSats = lv.satchels.map((s) => ({ ...s, picked: false, ang: 0 }));
    this._srImps = [];
    this._srFlights = [];       // coins flying (pad -> purse, purse -> gate, purse -> root)
    this._srLoose = [];         // coins knocked loose by imps
    this._srDebris = [];
    this._srFlashes = [];       // fireball flashes { x, y, age }
    this._srHeatAt = { x: lv.start.x, y: st.top * CH_KH };
    this._srVisited = new Set([st.id]);
    this._srRoute = [st.id];
    this._srSplit = { on: false, age: 0 };
    this._srLock = { lit: [null, null] };     // the split lock: age since each P dropped in
    this._srSpot = null;                      // the Lens spot inset { age } while open
    this._srSpotDone = false;
    this._srPurse0 = null;                    // age of the purse-empty moment
    this._srStickerTip = null;
    this._srSay = null;
    this._srSaid = new Set();
    this._srEnd = null;
    this._srWayNow = null;
    this._srTags = [];          // landing results floating over the ledge { x, y, text, col, age, n }
    this._srRulerHold = null;   // the ruler stays a moment after a landing
    this._srPulse = { left: 0, caught: 0, heat: 0 };
    this._srPursePop = 0;
    this._srShownPurse = lv.start.coins;
    this._srCam = { x: lv.start.x + 1.5, y: st.top * CH_KH + 1, la: 1.5 };
    this._srOrb = { x: lv.start.x - 0.3, y: st.top * CH_KH + 1.05, vx: 0, vy: 0 };
    this._srParts.clear();
    this._srPops.list = [];
    this._srT = 0;
    // Level 2: carbons on the sugar, NADH satchels, the electrons, the H+ dam, the ring
    this._srEv = new Set();
    this._srCarb = lv.carbons || 3;
    this._srNad = { n: lv.nadh0 || 0, full: lv.nadh0 || 0 };
    this._srElec = false;
    this._srDam = { balls: [], spun: 0, ang: 0, spin: 0 };
    this._srRingA = { ang: -Math.PI / 2, to: -Math.PI / 2 };
    this._srPuffs = [];
    // Level 2 challenges (P-127): the O2 supply, the bypass slide, CO2 caught, the turbine's pace
    this._srO2 = lv.n === 2 ? new O2Supply() : null;
    this._srSlide = null;
    this._srCO2 = { n: 0, pop: 0 };
    this._srBacked = 0;
    this._srSpinGap = 0;
    this._srLotusFound = false;
    this._srBpCurve = null;
    this._srJarAt = null;
    this._srSayQ = [];
    // Level 3: laps, the satchels (none | empty NAD+ | full NADH), the jam, bottles, the root
    this._srLap = 1;
    this._srLaps = [];
    this._srSat3 = 'none';
    this._srLapFx = null;
    this._srJam = null;
    this._srS6 = { fill: 0 };
    this._srBottles = [0, 0, 0];
    this._srPyr = 0;
    this._srRoot3 = { notches: 0, grow: 0 };
    this._srOrbTo = null;
    this._srOrbHide = false;
    this._srVeil = 0;
    // Level 3 (P-128): the root meter, the flood line, wading, vat CO2, the sprint door, stickers
    this._srMeter = { v: lv.root ? lv.root.start : 0, stall: 0, starved: false, pulse: 0, given: 0, run: 0 };
    this._srWater = lv.water || 0;
    this._srWaterFrom = this._srWater;
    this._srWaterK = 1;
    this._srBubbles = [];
    this._srCaught3 = 0;
    this._srBatterDone = false;
    this._srBottleKind = ['', '', ''];
    this._srHatch = 0;
    this._srToast = null;
    this._srEndSeen = false;
    this._srGh = { t: 0, next: 0, s: [] };        // P-129: this run's ghost (5 Hz)
    // P-131: Ajji's hints. Tiers reset on restart; the jam tier (a jam ends the run) is kept per level.
    const keep = this._srHintKeep;
    if (!keep || keep.lvl !== this._srLvN) this._srHintKeep = { lvl: this._srLvN, jam: 0, jamNext: false };
    this._srHint = { tier: {}, last: -1e9, at: {}, on: {}, still: 0, lapStill: 0, lapAfterVat: false, gateT: 0, log: [], logN: 0, fullLap: 0, lowArmed: true, badge: 0, want: {}, leftT: 0, fireAt: null, evAt: {}, thuds: 0, thudNext: 3, purse0: false, routeN: 1, noturnT: 0 };
    this._srPhase = new Phases(this._srIntroSeen ? 'play' : 'intro');
  }

  /** Level 3: the next glucose from the store. The cell keeps its warmth, coins and satchels. */
  _srNewLap() {
    const lv = this._srLv, old = this._srBook;
    const book = new Ledger(lv.start.height, old.purse);
    book.T = old.T; book.peak = old.T;
    this._srBook = book;
    this._srLap++;
    const st = lv.byId[lv.start.ledge];
    Object.assign(this._srKab, { x: lv.start.x, y: st.top * CH_KH, vx: 0, vy: 0, face: 1, ground: st.id, coyote: 0, buffer: 0, cut: true, dropTop: null, landT: 1, airFrom: null, safe: 0, layer: null });
    this._srGates = Object.fromEntries(lv.gates.map((g) => [g.id, { st: 'idle', t: 0, k: 0, warned: false }]));
    for (const g of lv.gates) lv.byId[g.lift].top = g.from;
    this._srCrumb = {};
    for (const id in this._srPadFx) this._srPadFx[id] = { ang: 0, spin: 0, droop: 0, used: false };
    this._srImps = []; this._srLoose = []; this._srDebris = []; this._srFlashes = []; this._srTags = [];
    this._srRulerHold = null;
    this._srHeatAt = { x: lv.start.x, y: st.top * CH_KH };
    this._srVisited = new Set([st.id]);
    this._srRoute = [st.id];
    this._srSplit = { on: false, age: 0 };
    this._srLock = { lit: [null, null] };
    this._srSpotDone = false;
    this._srS6 = { fill: 0 };
    this._srCam = { x: lv.start.x + 1.5, y: st.top * CH_KH + 1, la: 1.5 };
    this._srOrb = { x: lv.start.x - 0.3, y: st.top * CH_KH + 1.05, vx: 0, vy: 0 };
    this._srOrbTo = null; this._srOrbHide = false;
    // the flood rises a little each lap (spec 3 L3), over 2 s
    this._srWaterFrom = this._srWater; this._srWaterK = 0;
    this._srCaught3 = 0; this._srBubbles = []; this._srHatch = 0;
    this._srGh = { t: 0, next: 0, s: [], w: this._srWater };   // P-129: each lap is its own ghost
    const prev = this._srLaps[this._srLaps.length - 1];
    if (this._srHint) { this._srHint.lapAfterVat = !!prev && (prev.how === 'ferm' || prev.how === 'sprint'); this._srHint.still = 0; }
    this._srTag('Sugar ' + this._srLap + ' of ' + lv.laps + ': the next glucose', 'accent', { x: lv.start.x + 1.2, y: st.top * CH_KH }, 0.4);
  }

  _srRestart() {
    this._srResetLevel();
    this._srPaused = false;
    this._srCardOpen = false;
    this._srPhase.set('play');
    this._srSound('restart');
    this.animateFor(2000);
  }

  // -- Phases -------------------------------------------------------------------------------

  _srFold() {
    if (!this._srCardOpen) return;
    if (this._srCard === 'predict') return;          // a guess is needed: _srPick
    if (this._srCard === 'controls' && this._srCardAge < 0.5 && !this._srNoCtl) return;   // not on the same press that opened it
    if (this._srCard === 'lens' && this._srPhase.is('intro') && !this._srGuess) {
      this._srCard = 'predict'; this._srCardAge = 0; this._srSel = null;
      this._srAjji.setPose('think'); this._srAjji.hop();
      this._srSound('card');
      this.animateFor(2000);
      return;
    }
    this._srCloseCard();
  }

  /** The guess on the predict card (index into WAYS), then the run starts. */
  _srPick(i) {
    const ways = this._srWays();
    if (!this._srCardOpen || this._srCard !== 'predict' || !ways[i]) return;
    this._srGuess = ways[i].k;
    this._srSel = i;
    // P-130: Level 3 states its goal once, after the guess
    if (this._srLvN === 3 && this._srPhase.is('intro')) {
      this._srCard = 'goal'; this._srCardAge = 0;
      this._srSound('card');
      this.animateFor(2500);
      return;
    }
    this._srCloseCard();
  }

  _srCloseCard() {
    // the How-to-play card comes last, just before play (once; the harness folds skip it)
    if (this._srCard !== 'controls' && this._srPhase.is('intro') && !this._srNoCtl && this._srCtlDue()) {
      this._srCard = 'controls'; this._srCardAge = 0;
      this._srSound('card');
      this.animateFor(2500);
      return;
    }
    if (this._srCard === 'controls' && !this._srNoCtl) {
      this._srCtlSeen.ctl1 = true; this._srCtlSeen['ctl' + this._srLvN] = true;
      this._srSave();
    }
    this._srCardOpen = false;
    this._srCard = null;
    if (this._srPhase.is('intro')) {
      this._srPhase.set('play');
      if (!this._srIntroSeen && this._srSkipIn[this._srLvN] !== false) this._srSayNow(this._srLines().ajjiBefore, 3.6, 'ajji', 'offer');
      this._srIntroSeen = true;
    } else this._srSetPaused(false);
    this._srSound('card');
    this.animateFor(2000);
  }

  _srSetPaused(v) {
    if (v && !this._srPhase.is('play')) return;
    if (!v) this._srMenu.focus = null;
    this._srMenu.help = null;
    this._srPaused = !!v;
    this._srPhase.paused = !!v;
    this.animateFor(1500);
  }

  _srSayNow(text, secs, who = 'kabir', face = null) {
    this._srSay = { text, who, face, at: this._srT, until: this._srT + secs };
    if (who === 'ajji' && face) { this._srAjji.setPose(face); this._srAjji.hop(); }
  }

  _srSayOnce(key, secs, who, face, delay = 0) {
    if (this._srSaid.has(key)) return;
    if (this._srLvN === 3 && QUIET3.has(key)) return;
    this._srSaid.add(key);
    if (delay > 0) { this._srSayLater = { key, secs, who, face, at: this._srT + delay }; return; }
    this._srSayNow(this._srLines()[key], secs, who, face);
  }

  /** Queue a line (Level 2 events): it waits for the current line to end. */
  _srQueue(key, text, secs, who = 'ajji', face = 'offer') {
    if (this._srSaid.has(key)) return;
    this._srSaid.add(key);
    this._srSayQ.push({ text, secs, who, face });
  }

  // -- Input ------------------------------------------------------------------------------

  _srTouch() { this._srLastInput = performance.now(); this.animateFor(2000); }

  _srOnKey(name, down) {
    this._srTouch();
    if (!down) return;
    if (this._srStory.active) {
      if (name === 'pause') this._srStory.skip();
      else if (name === 'jump' || name === 'go' || name === 'right' || name === 'next') this._srStory.next();
      this.animateFor(2000);
      return;
    }
    if (this._srAuto && !this._srAuto.test) this._srAuto = null;
    if (this._srSpot) { if (this._srSpot.age > 0.8 && (name === 'jump' || name === 'go' || name === 'pause' || name === 'right' || name === 'left')) this._srSpotClose(); return; }
    if (this._srPaused) {
      // the Controls card over the menu: any key goes back to the menu
      if (this._srMenu.help) { if (this._srMenu.help.age > 0.3) this._srMenu.help = null; this.animateFor(1200); return; }
      const items = this._srMenu.boxes || [];
      const pick = (b) => this._srMenuPick(b);
      if ((name === 'left' || name === 'right' || name === 'down') && items.length) {
        const d = name === 'left' ? -1 : 1;
        const f = this._srMenu.focus;
        this._srMenu.focus = f == null ? (d > 0 ? 0 : items.length - 1) : (f + d + items.length) % items.length;
        this.animateFor(800);
        return;
      }
      if (name === 'go' && this._srMenu.focus != null && items[this._srMenu.focus]) { pick(items[this._srMenu.focus]); return; }
      if (name === 'jump' || name === 'go' || name === 'pause') { this._srSetPaused(false); return; }
      if (name === 'restart') { this._srRestart(); return; }
      return;
    }
    if (this._srCardOpen) {
      if (this._srCard === 'predict') {
        const n = { one: 0, two: 1, three: 2 }[name];
        if (n != null) { this._srPick(n); return; }
        if (name === 'left' || name === 'right') {
          const d = name === 'left' ? -1 : 1;
          this._srSel = this._srSel == null ? (d > 0 ? 0 : 2) : (this._srSel + d + 3) % 3;
          this.animateFor(800);
        } else if (name === 'jump' || name === 'go') {
          if (this._srSel == null) { this._srSel = 0; this.animateFor(800); } else this._srPick(this._srSel);
        }
        return;
      }
      if (name === 'jump' || name === 'go') this._srFold();
      return;
    }
    if (this._srPhase.is('end')) {
      if (name === 'next' && this._srNextChip()) { this._srNextLevel(); return; }
      if ((name === 'jump' || name === 'go' || name === 'restart') && this._srEnd && this._srEnd.age > 1.2) this._srRestart();
      return;
    }
    if (name === 'restart') { this._srRestart(); return; }
    if (name === 'hint') { this._srHintAsk(); return; }
    if (name === 'pause') { if (this._srPhase.is('play')) this._srSetPaused(!this._srPaused); return; }
    if (this._srPaused && (name === 'jump' || name === 'go')) this._srSetPaused(false);
  }

  _pointer(kind, e) {
    if (!this._canvas || !this.colors) return;
    this._srTouch();
    const r = this._canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const L = this._srL;
    const p = { x: ((e.clientX - r.left) / r.width) * L.W, y: ((e.clientY - r.top) / r.height) * L.H };
    const id = e.pointerId ?? 0;
    const touch = e.pointerType === 'touch' || e.pointerType === 'pen';
    if (kind === 'down') {
      try { this._canvas.setPointerCapture?.(id); } catch (_) { /* synthetic */ }
      try { this._canvas.focus?.({ preventScroll: true }); } catch (_) { /* old browsers */ }
      if (this._srAuto && !this._srAuto.test) this._srAuto = null;
      if (touch && !this._srTouchSeen) { this._srTouchSeen = true; this._srLayout(); }
      this._srDown(p, id, touch);
    } else if (kind === 'move') {
      if (this._srPtr && this._srPtr.id === id) { this._srPtr.x = p.x; this._srPtr.y = p.y; }
      const b = this._srPid.get(id);
      if (b === 'left' || b === 'right') {
        // slide a thumb between left and right
        const B = this._srBtn;
        const nb = B.left.hit(p) ? 'left' : B.right.hit(p) ? 'right' : b;
        if (nb !== b) { B[b].pressed = false; B[nb].pressed = true; this._srPid.set(id, nb); }
      }
    } else {
      if (this._srPtr && this._srPtr.id === id) this._srPtr = null;
      const b = this._srPid.get(id);
      if (b) { this._srBtn[b].pressed = false; this._srPid.delete(id); }
    }
  }

  _srDown(p, id, touch) {
    const B = this._srBtn;
    if (this._srStory.active) {
      if (this._srStory.hit(p) === 'skip') this._srStory.skip(); else this._srStory.next();
      return;
    }
    if (this._srSpot) { if (this._srSpot.age > 0.8) this._srSpotClose(); return; }
    if (this._srPaused) {
      if (this._srMenu.help) { if (this._srMenu.help.age > 0.3) this._srMenu.help = null; this.animateFor(1200); return; }
      const b = (this._srMenu.boxes || []).find((q) => inBox(p, q));
      if (b) this._srMenuPick(b);
      else if (!this._srMenu.panel || !inBox(p, this._srMenu.panel)) this._srSetPaused(false);
      return;
    }
    if (this._srCardOpen) {
      if (this._srCard === 'predict') {
        const i = (this._srPredBoxes || []).findIndex((b) => inBox(p, b));
        if (i >= 0) this._srPick(i);
        return;
      }
      this._srFold();
      return;
    }
    if (this._srPhase.is('end')) {
      const eb = this._srEndBoxes;
      if (this._srNextBox && this._srNextChip() && inBox(p, this._srNextBox)) { this._srNextLevel(); return; }
      const sb = eb && (eb.stickers || []).find((q) => Math.hypot(p.x - q.x, p.y - q.y) < q.r + 10);
      if (sb) { if (sb.found) { this._srStickerTip = { id: sb.id, x: sb.x, y: sb.y, age: 0 }; this.animateFor(4200); } return; }
      if (this._srEnd && this._srEnd.age > 1.2 && eb && (inBox(p, eb.again) || B.restart.hit(p))) this._srRestart();
      return;
    }
    // Level 3: a tap on a vat CO2 bubble catches it (Ajji's batter)
    if (this._srBubbles && this._srBubbles.length && this._srView) {
      const v = this._srView;
      const q = this._srBubbles.find((b) => !b.gone && b.caught == null && b.age >= b.delay && Math.hypot(v.X(b.x) - p.x, v.Y(b.y) - p.y) < v.S * 0.3 + 14);
      if (q) { this._srCatch(q); return; }
    }
    // P-131: a tap or click on Ajji's HUD portrait asks for a hint
    const hb = this._srHintBtn;
    if (hb && Math.hypot(p.x - hb.x, p.y - hb.y) <= hb.hit) { this._srHintAsk(); return; }
    if (B.pause.hit(p) && this._srPhase.is('play')) { B.pause.pressed = true; this._srPid.set(id, 'pause'); this._srSetPaused(true); return; }
    if (B.restart.hit(p)) { B.restart.pressed = true; this._srPid.set(id, 'restart'); this._srRestart(); return; }
    for (const b of ['jump', 'down', 'left', 'right']) {
      if (B[b].visible && B[b].hit(p)) { B[b].pressed = true; this._srPid.set(id, b); return; }
    }
    if (!touch && p.y > 60) this._srPtr = { x: p.x, y: p.y, id };
  }

  /** This frame's input: keys, touch buttons, mouse steering, or the autopilot's virtual keys. */
  _srInput() {
    const K = this._srKeys, B = this._srBtn, V = this._srVirt;
    const held = (n) => K.held(n) || V.held.has(n) || (B[n] && B[n].pressed);
    let ax = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
    let jump = held('jump');
    let down = held('down');
    let edge = K.took('jump') || V.edges.delete('jump');
    if (B.jump.pressed && !this._srPrevBtnJump) edge = true;
    this._srPrevBtnJump = B.jump.pressed;
    const P = this._srPtr, k = this._srKab;
    if (P && !ax) {
      const v = this._srView;
      if (v) {
        const wx = (P.x - v.X(0)) / v.S;
        if (Math.abs(wx - k.x) > 0.25) ax = wx > k.x ? 1 : -1;
        const headY = v.Y(k.y + 1.0), feetY = v.Y(k.y);
        if (P.y < headY) { jump = true; if (k.ground) edge = true; }
        if (P.y > feetY + v.S * 0.3) { down = true; const g = k.ground && this._srLv.byId[k.ground]; if (g && g.membrane && Math.abs(wx - k.x) < 0.6) { ax = 0; edge = true; } }
      }
    }
    return { ax, jump, down, edge };
  }

  // -- Update -------------------------------------------------------------------------------

  update(d) {
    const dReal = d;
    if (this._srStory.active) { this._srStory.update(d); this._srFeel.update(d); return; }
    if (this._srPhase.is('end') && !this._srEndSeen && this._srEnd && this._srEnd.card) { this._srEndSeen = true; this._srOnEnd(); }
    // Level 1's out-cutscene: first time the lesson line shows (all three ways), once it has been read
    if (this._srLvN === 1 && this._srEndSeen && this._srUnlocked[2] && !this._srSeen.has('l1-out') && !this._srAuto?.test
      && this._srEnd.cardAge > 5) this._srPlayStory('l1-out', { first: true });
    // Level 3's out-cutscene: first time the three sugars are through, once the card has been read
    if (this._srLvN === 3 && this._srEndSeen && this._srUnlocked[4] && !this._srSeen.has('l3-out') && !this._srAuto?.test
      && this._srEnd && this._srEnd.cardAge > 5 && (this._srWayNow === 'ferm')) this._srPlayStory('l3-out', { first: true });
    // Level 2's out-cutscene: after the first end card has been read; then the Level 3 chip
    if (this._srLvN === 2 && this._srEndSeen && !this._srSeen.has('l2-out') && !this._srAuto?.test
      && this._srEnd.cardAge > 5) this._srPlayStory('l2-out', { first: true });
    if (this._srCardOpen) this._srCardAge += d;
    this._srFeel.update(d);
    if (this._srPaused) { if (this._srMenu.help) this._srMenu.help.age += d; return; }
    if (this._srCardOpen && this._srAuto) this._srAutoStep(d);
    if (this._srCardOpen) { this._srAjji.update(d, this._srReduced); return; }
    if (this._srStickerTip) { this._srStickerTip.age += d; if (this._srStickerTip.age > 4) this._srStickerTip = null; }
    if (this._srToast) { this._srToast.age += d; if (this._srToast.age > 4.2) this._srToast = null; }
    if (this._srSpot) { this._srSpot.age += d; if (this._srAuto && !this._srAuto.test && this._srSpot.age > (this._srSpot.kind === 'batter' ? 4.2 : 3.2)) this._srSpotClose(); return; }
    const wd = this._srFeel.scale(d) * this._srSpeed;
    this._srPhase.update(wd);
    this._srT += wd;
    if (this._srAuto && !this._srAuto.justFolded) this._srAutoStep(wd);
    if (this._srAuto) this._srAuto.justFolded = false;
    if (this._srPhase.is('play', 'ending')) {
      let left = wd;
      while (left > 1e-6) { const s = Math.min(SUB, left); this._srStep(s); left -= s; }
    }
    if (this._srPhase.is('play')) this._srGhostTick(wd);
    if (this._srPhase.is('play')) this._srHintStep(wd);
    this._srFx(wd, dReal);
    if (this._srPhase.is('ending', 'end')) this._srEndStep(wd);
    this._srCamera(dReal);
  }

  /** One physics substep. */
  _srStep(dt) {
    const lv = this._srLv, k = this._srKab, book = this._srBook, P = PHYS;
    const ending = this._srPhase.is('ending');
    const frozen = ending || (lv.n === 3 && (this._srLapFx || this._srJam));
    if (this._srSlide) { this._srSlideStep(dt); return; }
    const I = frozen ? { ax: 0, jump: false, down: false, edge: false } : this._srInput();
    const bp = lv.bypass;
    if (bp && !frozen && I.down && k.ground === bp.from && k.x > bp.x0 && k.x < bp.x1) { this._srSlideStart(); return; }
    if (ending && lv.n === 2) { const E = this._srEnd; if (E && E.o2 >= 0.7 && k.ground && Math.abs(k.x - lv.doors.end) > 0.25) I.ax = Math.sign(lv.doors.end - k.x); }
    else if (ending && k.x < lv.doors.end + 0.2 && k.ground) I.ax = 1;
    // Down at a ledge's end, over a gap, steps off it (the hole): walk to the edge
    if (!frozen && I.down && !I.ax && k.ground) {
      const g = lv.byId[k.ground];
      if (g && !g.membrane && g.kind !== 'lift') {
        const dir = this._srEdgeOff(g, k.x);
        if (dir) { I.ax = dir; if (I.edge) I.edge = false; }
      }
    }
    if (I.edge) k.buffer = P.buffer;
    k.buffer = Math.max(0, k.buffer - dt);
    k.coyote = Math.max(0, k.coyote - dt);
    k.safe = Math.max(0, k.safe - dt);
    k.landT = Math.min(1, k.landT + dt / 0.16);
    const on = k.ground ? lv.byId[k.ground] : null;
    // run
    const target = I.ax * P.run * (ending ? (lv.n === 2 ? 0.9 : 0.45) : 1) * this._srWadeK();
    let a = I.ax && (Math.sign(target) === Math.sign(k.vx) || Math.abs(k.vx) < 0.05) ? P.accel : P.decel;
    if (!on) a *= P.air;
    k.skid = on && I.ax && Math.sign(I.ax) !== Math.sign(k.vx) && Math.abs(k.vx) > 1.2 ? 0.15 : Math.max(0, k.skid - dt);
    k.vx = approach(k.vx, target, a * dt);
    if (I.ax) k.face = I.ax;
    this._srAx = frozen ? 0 : I.ax;   // P-131: the run input (the hints read it: on the flooded floor the current can cancel vx)
    // jump / drop-through
    // Down on a see-through membrane drops through it (alone, or with jump, in any order)
    const thru = on && on.membrane && I.down && k.x > on.x0 + 0.12 && k.x < on.x1 - 0.12;
    // Level 3: Down on the sprint hatch in the fork floor drops into the muscle pit (spec 5)
    if (lv.sprint && on && on.id === lv.fork && I.down && !frozen && k.x > lv.sprint.x0 && k.x < lv.sprint.x1) {
      k.dropTop = on.top; this._srLeave(on); k.vy = -0.6; k.buffer = 0; this._srHatch = 1; this._srSound('drop');
    }
    if (thru) { if (on.toBack) k.layer = 'back'; k.dropTop = on.top; this._srLeave(on); k.vy = -0.6; k.buffer = 0; this._srSound('drop'); }
    else if (k.buffer > 0 && (on || k.coyote > 0)) {
      if (on && on.membrane && I.down) {
        k.buffer = 0;                 // down + jump at the membrane's rim: neither
      } else if (!(on && on.kind === 'lift' && this._srGates && this._srLiftBusy(on.id))) {
        if (on) this._srLeave(on);
        k.vy = JUMP_V; k.cut = false; k.buffer = 0; k.coyote = 0;
        this._srSound('jump');
      }
    }
    if (!k.ground) {
      if (!I.jump && k.vy > 0 && !k.cut) { k.vy *= 0.5; k.cut = true; }
      k.vy = Math.max(-P.maxFall, k.vy - P.g * dt);
    }
    // x, with the cytoplasm current on the floor, and walls
    const cur = k.ground === lv.current.ledge ? lv.current.v : 0;
    let nx = k.x + (k.vx + cur) * dt;
    nx = this._srWalls(k.x, nx, k.y);
    if (nx === k.x && Math.abs(k.vx) > 0) k.vx = 0;
    k.x = nx;
    // y
    if (k.ground) {
      const g = this._srSupport(k.x, lv.byId[k.ground].top);
      if (g) { if (g.id !== k.ground) this._srEnterLedge(g); k.ground = g.id; k.y = g.top * CH_KH; }
      else { this._srLeave(lv.byId[k.ground]); k.coyote = P.coyote; k.vy = 0; }
    } else {
      const ny = k.y + k.vy * dt;
      if (k.vy <= 0) {
        const hit = this._srLandable(k.x, k.y, ny);
        if (hit) { k.y = hit.top * CH_KH; this._srLand(hit); } else k.y = ny;
      } else k.y = ny;
      if (k.dropTop != null && k.y < k.dropTop * CH_KH - 0.35) k.dropTop = null;
    }
    if (lv.vent && k.ground === 'entry' && k.x > lv.vent.x && !this._srEv.has('vent')) this._srEvent('vent');
    this._srGateStep(dt);
    this._srCrumbleStep(dt);
    book.step(dt);
    this._srImpStep(dt);
    this._srLooseStep(dt);
    this._srSatStep();
    // the fork: the root door takes the coins
    if (!ending && this._srPhase.is('play') && k.ground === lv.fork && lv.n !== 3) this._srStartEnding();
    if (lv.n === 3 && this._srPhase.is('play')) this._srFloodStep(dt);
    // hints and Kabir's thoughts
    if (this._srPhase.is('play')) this._srThoughts();
  }

  /** -1 / +1 toward a ledge end within 0.9 KH that has a gap beyond it, else 0. */
  _srEdgeOff(g, x) {
    const lv = this._srLv;
    const open = (ex, d) => !lv.ledges.some((l) => l !== g && Math.abs(l.top - g.top) < 0.03 && !this._srCrumb[l.id]?.gone
      && (d > 0 ? Math.abs(l.x0 - ex) < 0.3 : Math.abs(l.x1 - ex) < 0.3));
    const dl = x - g.x0, dr = g.x1 - x;
    // Level 2 zigzag: the way on is the flight's direction (A, C run right; B, D run left)
    if (g.flight) { const d = g.flight === 'B' || g.flight === 'D' ? -1 : 1; if (open(d > 0 ? g.x1 : g.x0, d)) return d; }
    if (dr <= 0.9 && dr <= dl && open(g.x1, 1)) return 1;
    if (dl <= 0.9 && open(g.x0, -1)) return -1;
    if (dr <= 0.9 && open(g.x1, 1)) return 1;
    return 0;
  }

  _srLiftBusy(id) {
    const g = this._srLv.gates.find((q) => q.lift === id);
    const s = g && this._srGates[g.id];
    return !!s && (s.st === 'pay' || s.st === 'rise');
  }

  /** The ledge at the same top under x (stood on), preferring one that contains x. */
  _srSupport(x, top) {
    const lv = this._srLv, E = this._srBook.height;
    let best = null;
    for (const l of lv.ledges) {
      if (this._srCrumb[l.id]?.gone || !this._srLayerOk(l)) continue;
      if (Math.abs(l.top - top) > 0.03 || l.top > E + 0.01) continue;
      if (x >= l.x0 && x <= l.x1) return l;
      if (x >= l.x0 - PHYS.foot && x <= l.x1 + PHYS.foot) best = best || l;
    }
    return best;
  }

  /** The highest ledge crossed between feet y0 -> y1 (falling) under x, if landable. */
  _srLandable(x, y0, y1) {
    const lv = this._srLv, E = this._srBook.height, k = this._srKab;
    let best = null;
    for (const l of lv.ledges) {
      if (this._srCrumb[l.id]?.gone || !this._srLayerOk(l)) continue;
      if (l.top > E + 0.01) continue;
      if (k.dropTop != null && Math.abs(l.top - k.dropTop) < 0.01) continue;
      const ty = l.top * CH_KH;
      if (ty > y0 + 1e-6 || ty < y1 - 1e-6) continue;
      if (x < l.x0 - PHYS.foot || x > l.x1 + PHYS.foot) continue;
      if (!best || l.top > best.top) best = l;
    }
    return best;
  }

  _srWalls(x0, x1, y) {
    const lv = this._srLv, hw = PHYS.halfW;
    const feet = y / CH_KH, head = (y + 1) / CH_KH;
    let nx = x1;
    const back = this._srKab.layer === 'back';
    for (const w of lv.walls) {
      if ((w.layer === 'main' && back) || (w.layer === 'back' && !back)) continue;
      if (w.of && this._srCrumb[w.of]?.gone) continue;     // a crumbled step takes its face with it
      if (w.gate) { const s = this._srGates[w.gate]; if (!s || s.st === 'idle' || s.st === 'wait') continue; }
      if (w.jam && this._srSat3 !== 'full') continue;        // step 6 stops the sugar only when the satchels are full
      if (!(feet < w.h1 - 0.01 && head > w.h0)) continue;
      if (x0 + hw <= w.x + 1e-6 && nx + hw > w.x) nx = w.x - hw;
      else if (x0 - hw >= w.x - 1e-6 && nx - hw < w.x) nx = w.x + hw;
    }
    return nx;
  }

  /** Ledges on the back stair are only there for Kabir while he is on it, and the reverse. */
  _srLayerOk(l) {
    const back = this._srKab.layer === 'back';
    if (!l.layer || l.layer === 'main') return !back;
    if (l.layer === 'both') return true;
    return back;
  }

  _srLeave(l) {
    const k = this._srKab;
    k.ground = null;
    k.airFrom = this._srBook.height * CH_KH;
    void l;
  }

  _srEnterLedge(l) {
    if (l.layer !== 'back') this._srKab.layer = null;
    this._srVisited.add(l.id);
    if (this._srRoute[this._srRoute.length - 1] !== l.id && l.top === this._srLv.byId[this._srRoute[this._srRoute.length - 1]]?.top) this._srRoute.push(l.id);
    if (l.group === 'split') this._srOnSplit();
    if (l.id === 'lens' && this._srLv.n === 3) this._srLapEnd('skip');
  }

  _srOnSplit() {
    if (this._srSplit.on) return;
    this._srSplit = { on: true, age: 0 };
    const o = this._srOrb;
    const c = this.colors;
    if (c) this._srParts.emit('sparkle', o.x, o.y, 10, { cols: [c.accent, c.label], world: true });
    this._srSound('split');
  }

  /** Landing on ledge l: the drop rule decides coins and heat. */
  _srLand(l) {
    const k = this._srKab, book = this._srBook, c = this.colors;
    const fall = (k.airFrom ?? k.y) - k.y;
    k.vy = 0; k.ground = l.id; k.cut = true; k.landT = 0;
    k.airFrom = null;
    if (l.layer !== 'back') k.layer = null;
    this._srVisited.add(l.id);
    if (this._srRoute[this._srRoute.length - 1] !== l.id) this._srRoute.push(l.id);
    if (l.ring || /^R\d$/.test(l.id)) this._srRingA.to += Math.PI / 2;
    if (l.event && l.event !== 'vent' && l.event !== 'o2') this._srEvent(l.event, l);
    if (l.group === 'split') this._srOnSplit();
    const T = book.T;
    const E0 = book.height;
    const r = lv2O2(this) ? landO2(book, l, this._srO2, T) : book.land(l, T);
    const backed = r.kind === 'backed';
    if (backed) r.kind = 'thud';
    if (r.kind !== 'none') this._srLandNote(l, r, E0, k);
    if (backed) this._srBackedUp(l, k);
    if (this._srLv.n === 3 && l.id === 'vat') this._srLapEnd('ferm');
    if (this._srLv.n === 3 && l.id === 'mvat') this._srLapEnd('sprint');
    if (this._srLv.n === 3 && l.id === 'lens') this._srLapEnd('skip');
    const fx = this._srPadFx[l.id];
    const at = { x: k.x, y: k.y };
    if (r.kind === 'none') { if (fall > 0.3) this._srDust(at, 4); return; }
    this._srHeatAt = at;
    if (r.kind === 'thud') { this._srDust(at, 5 + Math.round(r.d * 4)); this._srSound('thud'); this._srHeatSparks(at, r.heat); }
    else if (r.kind === 'coin') {
      fx.spin = 16; fx.used = true;
      if (l.chain) this._srPump(l); else this._srCoinPop(at);
      k.exprHold = 0.6; k.expr = 'delighted';
      this._srHeatSparks(at, r.heat);
      this._srSound('coin');
    } else if (r.kind === 'droop') {
      if (fx) fx.droopTo = 1;
      this._srHeatSparks(at, r.heat);
      this._srSound('droop');
    } else if (r.kind === 'fireball') {
      this._srFlashes.push({ x: at.x, y: at.y, age: 0, n: r.heat });
      this._srFeel.kick(10);
      this._srFeel.stop(60);
      if (c) this._srParts.emit('spark', at.x, at.y + 0.1, 10, { cols: [c.flame, lighten(c.flame, 0.5)], speed: 7, dir: Math.PI / 2, spread: Math.PI * 1.1, life: 0.6, size: 0.06, world: true });
      k.exprHold = 1.4; k.expr = 'worried';
      this._srSound('fireball');
    }
  }

  /** What one landing taught: the ruler lingers, a tag names the result, the bar pulses. */
  _srLandNote(l, r, E0, k) {
    this._srRulerHold = { x: k.x, face: k.face, yE: E0 * CH_KH, y: l.top * CH_KH, age: 0 };
    let text, col;
    if (r.kind === 'coin' && l.chain) { text = '+1 H+ pumped over the membrane'; col = 's7'; }
    else if (r.kind === 'coin') { text = '+1 ATP: the enzyme made ADP into ATP'; col = 'warning'; }
    else if (r.kind === 'fireball') { text = 'Too big: all heat!'; col = 'flame'; }
    else if (r.kind === 'droop') { text = 'Too hot: the enzyme bent'; col = 'flame'; }
    else if (l.id === 'mvat') { text = 'NAD+ back. No CO2.'; col = 's4'; }
    else if (l.kind === 'vat') { text = 'Fermentation: no enzyme pad, no ATP'; col = 'raised'; }
    else if (r.d < 1) { text = 'Too small: just warmth'; col = 'raised'; }
    else { text = 'No enzyme here: just warmth'; col = 'raised'; }
    const last = this._srTags[this._srTags.length - 1];
    if (l.kind === 'vat' && this._srLv.n === 3) { /* P-130: the merged fermentation sign says it */ }
    else if (last && last.text === text && last.age < 1.2) { last.n++; last.x = k.x; last.y = k.y; last.age = Math.min(last.age, 0.3); }
    else this._srTags.push({ x: k.x, y: k.y, text, col, age: 0, n: 1 });
    if (this._srTags.length > 4) this._srTags.shift();
    if (r.coins) this._srPulse.caught = 1;
    if (r.heat > 0) this._srPulse.heat = 1;
    this._srPulse.left = 1;
    if (r.kind === 'coin' && this._srLv.n === 1) this._srSayOnce('firstCoin', 2.6, 'kabir', null, 0.5);
    if (r.kind === 'coin' && l.chain) this._srQueue('pump', LINES2.pump, 3.0);
    // a stale thought would hide the result: the landing speaks first
    if (this._srSay && this._srSay.who === 'kabir' && this._srSay.text === LINES.jump) this._srSay = null;
  }

  /** A tag above the landing tags (Level 2 events). */
  _srTag(text, col, at, dy = 1.25) {
    this._srTags.push({ x: at.x, y: at.y + dy, text, col, age: 0, n: 1 });
    if (this._srTags.length > 4) this._srTags.shift();
  }

  /** Level 2 events: CO2 out, NADH filled, electrons handed on (each once per run). */
  _srEvent(kind, l) {
    const key = l ? kind + ':' + l.id : kind;
    if (this._srEv.has(key)) return;
    this._srEv.add(key);
    const k = this._srKab, o = this._srOrb;
    const at = { x: k.x, y: k.y };
    const fill = (n) => { this._srNad.n += n; this._srNad.full += n; this._srPulse.left = 1; };
    const puff = () => { if (this._srLv.n === 2) { this._srCO2Puff(o ? o.x : k.x, o ? o.y : k.y + 1.0); return; } for (let i = 0; i < 2; i++) this._srPuffs.push({ x: (o ? o.x : k.x) + (i ? 0.35 : -0.35), y: (o ? o.y : k.y + 1.2), age: -i * 0.15, vx: (i ? 0.3 : -0.3) }); this._srSound('puff'); };
    if (kind === 'vent') {
      puff(); this._srCarb--; fill(2);
      this._srTag('A carbon leaves as CO2: 3 \u2192 2', 'glass', at, 0);
      this._srQueue('vent', LINES2.vent, 3.2);
    } else if (kind === 'nadh') {
      fill(2);
      this._srTag('+2 NADH: NAD+ picked up electrons', 's5', at);
      this._srQueue('nadh', LINES2.nadh, 3.2);
    } else if (kind === 'co2') {
      const a = this._srCarb;
      puff(); this._srCarb = Math.max(0, a - 1); fill(2);
      this._srTag('CO2 out: carbons ' + a + ' \u2192 ' + this._srCarb + ', +2 NADH', 'glass', at);
    } else if (kind === 'hand') {
      this._srNad.full = 0; this._srElec = true;
      this._srTag('NADH hands its electrons to the chain', 's5', at);
      this._srQueue('hand', LINES2.hand, 3.2);
      this._srSound('hand');
    }
    this.animateFor?.(2000);
  }

  /** Level 2: a pump landing while the O2 supply is out pays heat (spec 3 L2). */
  _srBackedUp(l, k) {
    this._srBacked++;
    const fx = this._srPadFx[l.id];
    if (fx) fx.backedT = 1.6;
    this._srTag('Backed up: no O2 to take the electrons', 'flame', { x: k.x, y: k.y }, 1.9);
    this._srQueue('backed', LINES2.backed, 3.4, 'ajji', 'explain');
    this._srHintEvent('rushed');   // P-131
    this._srSound('droop');
  }

  /** Level 2: one catchable CO2 puff (spec 5, Catch the CO2): rises, then drifts the way Kabir runs. */
  _srCO2Puff(x, y) {
    const k = this._srKab;
    // it hangs just over Kabir's head: a jump reaches it, walking under does not
    const f = k.face || 1;
    void x; void y;
    this._srPuffs.push({ x: k.x + 0.3 * f, y: k.y + 0.7, y0: k.y + 0.7, age: 0, vx: 0.15 * f, catch: true, armed: false });
    this._srSound('puff');
  }

  /** Puffs: catch on touch (a jump), fly to the HUD jar; 3 of 3 stamps the sticker. */
  _srPuffStep(wd) {
    const k = this._srKab, C = this._srCO2;
    C.pop = Math.max(0, C.pop - wd * 3);
    for (const p of this._srPuffs) {
      p.age += wd;
      if (p.got != null) { p.got += wd; continue; }
      if (!p.catch) { if (p.age > 0) { p.y += wd * 1.1; p.x += p.vx * wd; } continue; }
      if (p.age < 0.9) { const u = p.age / 0.9; p.y = p.y0 + 0.75 * (1 - (1 - u) * (1 - u)); }
      else { p.armed = true; p.x += p.vx * wd; p.y += Math.sin(p.age * 2.2) * wd * 0.12; }
      if (p.armed && this._srPhase.is('play') && Math.abs(p.x - k.x) < 0.25 + 0.22 && p.y > k.y - 0.22 && p.y < k.y + 1.05 + 0.22) {
        p.got = 0; C.n++; C.pop = 1;
        this._srTag('CO2 caught ' + C.n + '/' + (this._srLv.co2 || 3), 'glass', { x: p.x, y: p.y - 0.4 }, 0.6);
        this._srSound('coin');
        if (C.n >= (this._srLv.co2 || 3) && !this._srStickers.co2) { this._srStickers.co2 = true; this._srToast = { id: 'co2', age: 0 }; this._srSave(); }
      }
    }
    this._srPuffs = this._srPuffs.filter((p) => (p.got != null ? p.got < 0.8 : p.catch ? p.age < 9 : p.age < 2.2));
  }

  /** Level 2: Down on C19's mouth takes the Warm lotus slide (alternative oxidase) to C21. */
  _srSlideStart() {
    const lv = this._srLv, k = this._srKab, bp = lv.bypass;
    const from = lv.byId[bp.from], to = lv.byId[bp.to];
    this._srLeave(from);
    k.ground = null; k.vx = 0; k.vy = 0; k.airFrom = null;
    this._srSlide = { u: 0, curve: bypassCurve(bp, from.top * CH_KH, to.top * CH_KH), to, heat: 0, d: from.top - to.top };
    this._srSound('drop');
    this.animateFor(4000);
  }

  _srSlideStep(dt) {
    const S = this._srSlide, k = this._srKab, book = this._srBook;
    S.u = Math.min(1, S.u + dt / 1.25);
    const e = S.u * S.u * (3 - 2 * S.u) * 0.35 + S.u * 0.65;
    const p = S.curve(e), q = S.curve(Math.min(1, e + 0.02));
    k.x = p.x; k.y = p.y; k.face = q.x >= p.x ? 1 : -1;
    const c = this.colors;
    if (c && !this._srReduced && Math.random() < 0.5) this._srParts.emit('spark', k.x, k.y + 0.1, 1, { cols: [c.flame, c.warning], speed: 2, dir: Math.PI / 2, spread: 1.4, life: 0.5, size: 0.05, world: true });
    if (S.u < 1) return;
    this._srSlide = null;
    const E0 = book.height;
    const r = book.slide(S.to.top);
    this._srHeatAt = { x: k.x, y: k.y };
    this._srHeatSparks({ x: k.x, y: k.y }, r.heat);
    this._srTag('Lotus bypass: ' + fmtN(r.heat) + ' heat, 2 pumps skipped', 'flame', { x: k.x, y: k.y }, 1.3);
    void E0;
    k.airFrom = null; k.y = S.to.top * CH_KH;
    this._srLand(S.to);
    this._srLotusFound = true;
    if (!this._srAuto?.test) {
      this._srSpot = { age: 0, kind: 'lotus', first: !this._srStickers.lotus };
      this._srStickers.lotus = true;
      this._srSave();
    }
  }

  /** A chain pump paid: an H+ ball pops up and flies over to the dam. */
  _srPump(l) {
    const D = this._srDam;
    const px = l.x0 + Math.min(1.1, (l.x1 - l.x0) * 0.4);
    D.balls.push({ st: 'pop', x: px, y: l.top * CH_KH + 0.1, y0: l.top * CH_KH + 0.1, age: 0, slot: D.balls.length });
    this._srSound('pump');
  }

  _srDust(at, n) {
    const c = this.colors;
    if (!c) return;
    this._srParts.emit('splash', at.x, at.y, n, { cols: [mix(c.raised, c.label, 0.4), mix(c.wood, c.raised, 0.5)], speed: 3, spread: 2.6, life: 0.45, size: 0.05, world: true });
  }

  _srHeatSparks(at, heat) {
    const c = this.colors;
    if (!c || heat <= 0) return;
    this._srParts.emit('spark', at.x, at.y + 0.05, Math.min(18, 2 + Math.round(heat * 3)), { cols: [c.flame, lighten(c.flame, 0.4)], speed: 4.5, spread: 2.2, life: 0.45, size: 0.045, world: true });
  }

  _srCoinPop(at) {
    this._srFlights.push({ kind: 'toPurse', x: at.x, y: at.y + 0.3, age: 0, dur: 1.0 });
  }

  _srGateStep(dt) {
    const lv = this._srLv, k = this._srKab, book = this._srBook;
    for (const g of lv.gates) {
      const s = this._srGates[g.id];
      const lift = lv.byId[g.lift];
      const onLift = k.ground === lift.id;
      s.t += dt;
      if (s.st === 'idle' && onLift && Math.abs(k.vx) < 3.3) { s.st = 'wait'; s.t = 0; }
      else if (s.st === 'wait') {
        if (!onLift) { s.st = 'idle'; continue; }
        if (s.t > 0.2) {
          if (book.spend(g.to - g.from)) {
            s.st = 'pay'; s.t = 0;
            this._srFlights.push({ kind: 'toGate', gate: g.id, age: 0, dur: 0.5, x: g.slotX, y: g.to * CH_KH + 1.6 });
            this._srPulse.left = 1;
            this._srSound('pay');
            if (g.id === 'gate2' && lv.n === 1 && book.purse === 0) {
              this._srPurse0 = 0;
              if (!this._srSaid.has('purse0')) this._srSayOnce('purse0', 2.6, 'kabir');
            }
          } else if (!s.warned) { s.warned = true; this._srSayNow(LINES.coin, 2.4, 'kabir'); }
        }
      } else if (s.st === 'pay' && s.t > 0.5) { s.st = 'rise'; s.t = 0; this._srSound('lift'); }
      else if (s.st === 'rise') {
        s.k = Math.min(1, s.t / 0.9);
        const e = s.k < 0.5 ? 2 * s.k * s.k : 1 - Math.pow(-2 * s.k + 2, 2) / 2;
        lift.top = g.from + (g.to - g.from) * e;
        if (onLift) { k.y = lift.top * CH_KH; k.vy = 0; }
        if (s.k >= 1) {
          s.st = 'up'; lift.top = g.to; this._srFeel.kick(2);
          const late = g.id === 'gate2' && this._srPurse0 != null && this._srPurse0 < 2.4 ? 2.4 - this._srPurse0 : 0;
          this._srSayOnce(g.id === 'gate1' ? 'phos1' : 'phos2', 3.4, 'ajji', 'offer', late);
          if (lv.split) { this._srLock.lit[g.id === 'gate1' ? 0 : 1] = 0; this._srSound('satchel'); }
        }
      }
    }
  }

  _srCrumbleStep(dt) {
    const lv = this._srLv, k = this._srKab, hot = this._srBook.T > RULES.bend;
    for (const l of lv.ledges) {
      if (!l.crumble) continue;
      const s = this._srCrumb[l.id] || (this._srCrumb[l.id] = { t: 0, on: false, gone: false });
      if (s.gone) continue;
      if (!s.on && k.ground === l.id) s.on = true;
      if (!s.on) continue;
      s.t += dt * (hot ? RULES.crumble / RULES.crumbleHot : 1);
      if (s.t >= RULES.crumble) {
        s.gone = true;
        const n = Math.max(3, Math.round((l.x1 - l.x0) / 0.35));
        for (let i = 0; i < n; i++) this._srDebris.push({ x: l.x0 + ((i + 0.5) / n) * (l.x1 - l.x0), y: l.top * CH_KH - 0.1, vx: this._srR.range(-0.6, 0.6), vy: this._srR.range(0, 1.2), r: 0.13 + this._srR.next() * 0.08, a: 1, rot: 0, vr: this._srR.range(-4, 4) });
        if (k.ground === l.id) { this._srLeave(l); k.vy = 0; k.coyote = 0; }
        this._srSound('crumble');
      }
    }
  }

  _srImpStep(dt) {
    const k = this._srKab, book = this._srBook, R = this._srR;
    const want = book.imps;
    const live = this._srImps.filter((m) => !m.dying);
    // after a big drop, the imps wait for the heat to rise, then come out of it
    const burst = this._srFlashes.find((f) => f.age < 0.45);
    for (let i = burst ? want : live.length; i < want; i++) {
      const at = this._srHeatAt;
      const up = this._srFlashes.length ? R.range(1.2, 2.2) : R.range(0.2, 1.0);
      this._srImps.push({ x: at.x + R.range(-0.8, 0.8), y: at.y + up, vx: R.range(-1, 1), vy: R.range(0.5, 2), ph: R.range(0, 6), k: 0, dying: false, bump: 0 });
    }
    if (live.length > want) for (let i = 0; i < live.length - want; i++) live[i].dying = true;
    const tx = k.x, ty = k.y + 0.55;
    for (const m of this._srImps) {
      m.k = m.dying ? Math.max(0, m.k - dt * 1.5) : Math.min(1, m.k + dt * 3);
      m.bump = Math.max(0, m.bump - dt);
      const dx = tx - m.x, dy = ty - m.y, dd = Math.hypot(dx, dy) || 1;
      const sp = m.bump > 0 ? 0 : RULES.impSpeed;
      const wob = Math.sin(this._srT * 3 + m.ph) * 0.6;
      m.vx += ((dx / dd) * sp - m.vx) * Math.min(1, dt * 3) + wob * dt;
      m.vy += ((dy / dd) * sp - m.vy) * Math.min(1, dt * 3) + Math.cos(this._srT * 2.3 + m.ph) * 0.5 * dt;
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (!m.dying && m.k > 0.6 && dd < 0.5 && k.safe <= 0 && this._srPhase.is('play')) {
        k.safe = RULES.safeAfterHit;
        m.bump = 0.6; m.vx = -(dx / dd) * 3; m.vy = 1.5;
        k.exprHold = 1; k.expr = 'worried';
        this._srFeel.kick(4);
        if ((this._srLv.n === 1 || this._srShownPurse > 0) && book.knock()) {
          this._srLoose.push({ x: k.x, y: k.y + 0.8, vx: -k.face * 2.2 + R.range(-0.5, 0.5), vy: 4, age: 0, ground: false });
          this._srSound('knock');
        }
      }
    }
    // separation so the imps do not stack
    const L = this._srImps;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy);
      if (dd > 0 && dd < 0.5) { const p = (0.5 - dd) * 0.5; a.x -= (dx / dd) * p; a.y -= (dy / dd) * p; b.x += (dx / dd) * p; b.y += (dy / dd) * p; }
    }
    this._srImps = L.filter((m) => !(m.dying && m.k <= 0));
  }

  _srLooseStep(dt) {
    const k = this._srKab, book = this._srBook, c = this.colors;
    for (const q of this._srLoose) {
      q.age += dt;
      q.vy -= PHYS.g * 0.7 * dt;
      const ny = q.y + q.vy * dt;
      q.x += q.vx * dt;
      if (q.vy < 0) {
        const hit = this._srLandableAny(q.x, q.y, ny);
        if (hit) { q.y = hit.top * CH_KH; q.vy = Math.abs(q.vy) * 0.45; q.vx *= 0.7; } else q.y = ny;
      } else q.y = ny;
      if (Math.hypot(q.x - k.x, q.y - (k.y + 0.5)) < 0.55 && q.age > 0.25) { q.done = 'grab'; book.regrab(); this._srSound('regrab'); }
      else if (q.age >= RULES.knockBounce) {
        q.done = 'pop'; book.lose(); this._srHeatAt = { x: q.x, y: q.y };
        if (c) this._srParts.emit('spark', q.x, q.y, 10, { cols: [c.flame, c.warning], speed: 4, life: 0.5, size: 0.05, world: true });
        this._srSound('lose');
      }
    }
    this._srLoose = this._srLoose.filter((q) => !q.done);
  }

  _srLandableAny(x, y0, y1) {
    for (const l of this._srLv.ledges) {
      if (this._srCrumb[l.id]?.gone) continue;
      const ty = l.top * CH_KH;
      if (ty <= y0 + 1e-6 && ty >= y1 - 1e-6 && x >= l.x0 && x <= l.x1) return l;
    }
    return null;
  }

  _srSatStep() {
    const k = this._srKab;
    for (const s of this._srSats) {
      if (s.picked) continue;
      const l = this._srLv.byId[s.ledge];
      if (Math.abs(k.x - s.x) < 0.45 && Math.abs(k.y - l.top * CH_KH) < 0.8) { s.picked = true; s.pickT = this._srT; this._srSound('satchel'); }
    }
    if (this._srLv.n === 3 && this._srSat3 === 'none' && this._srSats.every((s) => s.picked)) {
      this._srSat3 = 'empty';
      this._srTag('2 empty satchels: NAD+', 's5', { x: k.x, y: k.y });
    }
  }

  // -- Level 3: step 6, the jam, the chute, the laps ---------------------------------------

  _srFloodStep(dt) {
    const lv = this._srLv, k = this._srKab, s6 = lv.step6;
    this._srMeterStep(dt);
    this._srBubbleStep(dt);
    if (this._srWaterK < 1) {
      this._srWaterK = Math.min(1, this._srWaterK + dt / 2);
      const to = lv.water + lv.waterRise * (this._srLap - 1), u = this._srWaterK;
      this._srWater = this._srWaterFrom + (to - this._srWaterFrom) * u * u * (3 - 2 * u);
    }
    this._srHatch = Math.max(0, this._srHatch - dt / 0.9);
    // Kabir's sprint door: his thought once, from the second sugar on (lap 1 shows the chute safe)
    if (this._srLap > 1 && k.ground === lv.fork && Math.abs(k.x - lv.sprint.x) < 1.3 && !this._srLapFx && !this._srJam) this._srSayOnce('sprintK', 3.4, 'kabir');
    this._srS6.fill = Math.max(0, this._srS6.fill - dt / 1.2);
    this._srRoot3.grow = Math.max(0, this._srRoot3.grow - dt * 2.5);
    // step 6: the orb passes the enzyme and NAD+ picks up electrons (empty -> full)
    if (!this._srJam && k.ground === s6.ledge) {
      if (this._srSat3 === 'empty' && k.x > s6.x + 0.35) {
        this._srSat3 = 'full';
        this._srS6.fill = 1;
        this._srTag('+2 NADH: step 6 filled the satchels', 's5', { x: k.x, y: k.y });
        this._srSayOnce('fill', 3.0, 'ajji', 'offer', 0.6);
        this._srPulse.left = 1;
        this._srSound('satchel');
      } else if (this._srSat3 === 'full' && k.x < s6.x && k.x > s6.x - PHYS.halfW - 0.12) {
        // the jam: full satchels (NADH), nowhere to put the electrons; the orb stops in the enzyme
        this._srJam = { age: 0 };
        const j = step6Jaws(s6.x, lv.byId[s6.ledge].top * CH_KH);
        this._srOrbTo = j;
        // P-130: one label at the jaws (drawn by _srDrawFlood) instead of a tag + Kabir's thought
        if (this._srSay && this._srSay.who === 'kabir') this._srSay = null;
        k.vx = 0; k.exprHold = 2; k.expr = 'worried';
        if (this._srHintKeep) this._srHintKeep.jamNext = true;   // P-131: the jam hint opens the next run
        this._srSound('droop');
      }
    }
    if (this._srJam) {
      const J = this._srJam;
      J.age += dt;
      if (J.age > 1.2 && !J.said) { J.said = true; this._srSayNow(LINES3.jamA, 4, 'ajji', 'think'); }
      if (J.age > JAM_END && !J.done) { J.done = true; this._srRecordLap('jam'); this._srEnd3(); }
    }
    // Kabir's thought at the fork (never steers: both ways named)
    if (this._srLap === 1 && k.ground === lv.fork && this._srSat3 === 'full' && !this._srLapFx) this._srSayOnce('fork1', 4.8, 'ajji', 'explain');
    else if (this._srLap > 1 && k.ground === lv.fork && k.x > 45.6 && !this._srLapFx) this._srSayOnce('fork', 3.4, 'kabir');
    if (this._srLapFx) this._srLapStep(dt);
    else if (this._srVeil > 0) this._srVeil = Math.max(0, this._srVeil - dt / 0.45);
  }

  /** Level 3: the run speed under the flood line (wading, spec 3 L3); 1 elsewhere. */
  _srWadeK() {
    const lv = this._srLv, k = this._srKab;
    if (lv.n !== 3 || !k.ground || !lv.wade) return 1;
    return lv.byId[k.ground].top < this._srWater - 0.01 ? lv.wade : 1;
  }

  /** The root meter drains while the level runs; at 0 the root stalls (no death; the run goes on). */
  _srMeterStep(dt) {
    const M = this._srMeter, lv = this._srLv;
    if (!M || !lv.root) return;
    M.run += dt;
    M.pulse = Math.max(0, M.pulse - dt * 1.5);
    M.v -= lv.drain * dt;
    if (M.v <= 0) {
      M.v = 0; M.stall += dt;
      if (!M.starved) { M.starved = true; if (!this._srJam) this._srSayNow(LINES3.starve, 3.0, 'kabir'); }
    } else if (M.v > 0.5) M.starved = false;
  }

  /** The ethanol vat lets out 3 CO2 bubbles (ethanol fermentation also releases CO2). */
  _srVatCO2() {
    const lv = this._srLv, vat = lv.byId.vat, R = this._srR;
    this._srCaught3 = 0;
    this._srBubbles = [0, 1, 2].map((i) => ({
      x: vat.x0 + 0.5 + (vat.x1 - vat.x0 - 1) * (0.15 + 0.35 * i + 0.1 * R.next()), y: vat.top * CH_KH + 0.35,
      delay: 0.55 + i * 0.55, age: 0, caught: null, gone: false, ph: R.next() * 6,
    }));
  }

  /** Bubbles rise to the water line and pop ("CO2 out"); Space/Up or a tap near one catches it. */
  _srBubbleStep(dt) {
    const B = this._srBubbles;
    if (!B.length) return;
    const k = this._srKab, top = this._srWater * CH_KH;
    for (const q of B) {
      if (q.gone) continue;
      q.age += dt;
      if (q.caught != null) { q.caught += dt / 0.45; if (q.caught >= 1) q.gone = true; continue; }
      if (q.age < q.delay) continue;
      q.y += dt * 0.62;
      q.x += Math.sin(q.age * 3 + q.ph) * dt * 0.12;
      if (q.y >= top) q.gone = true;
    }
    // a catch: the jump key / button (Kabir reaches up from the vat) takes the lowest bubble in reach
    const edge = this._srKeys.took('jump') || this._srVirt.edges.delete('jump') || (this._srBtn.jump.pressed && !this._srBubEdge);
    this._srBubEdge = this._srBtn.jump.pressed;
    if (edge) {
      const hit = B.filter((q) => !q.gone && q.caught == null && q.age >= q.delay && Math.abs(q.x - k.x) < 1.6 && q.y - k.y < 3.2)
        .sort((a, b) => a.y - b.y)[0];
      if (hit) this._srCatch(hit);
    }
    if (B.every((q) => q.gone)) this._srBubbles = [];
  }

  _srCatch(q) {
    q.caught = 0;
    this._srCaught3++;
    this._srSound('coin');
    this._srTag('CO2 caught ' + this._srCaught3 + '/3', 'warning', { x: q.x, y: q.y - 0.6 }, 0.2);
    if (this._srCaught3 >= 3 && !this._srBatterDone) {
      // Ajji's batter (spec 5): the Lens window opens; the first find stamps the sticker
      this._srBatterDone = true;
      this._srSpot = { age: 0, kind: 'batter', first: !this._srStickers.batter3 };
      this._srStickers.batter3 = true;
      this._srSave();
      this.animateFor(6000);
    }
  }

  /** Kabir's sprint door: the first drop stamps the sticker (kept across restarts and levels). */
  _srSprintFound() {
    this._srSayOnce('sprintA', 3.4, 'ajji', 'explain', 1.2);
    if (this._srStickers.sprint3) return;
    this._srStickers.sprint3 = true;
    this._srToast = { id: 'sprint3', age: 0 };
    this._srSave();
  }

  /** A lap ends: 'ferm' (down the chute into the vat) or 'skip' (on to the next-sugar beam). */
  _srLapEnd(how) {
    if (this._srLapFx || this._srJam || !this._srPhase.is('play')) return;
    const lv = this._srLv, k = this._srKab;
    this._srLapFx = { how, age: 0, root: false, next: 0, give: 0 };
    if (this._srSay && this._srSay.who === 'kabir') this._srSay = null;
    if (how === 'ferm' || how === 'sprint') {
      this._srGhostKeep();
      const had = this._srSat3 === 'full';
      if (had) {
        this._srSat3 = 'empty';
        const c = this.colors;
        if (c) this._srParts.emit('sparkle', k.x, k.y + 1.1, 14, { cols: [c.s5, lighten(c.s5, 0.4)], world: true });
        this._srTag('NADH \u2192 NAD+: the satchels are empty again', 's5', { x: k.x, y: k.y }, 2.1);
        this._srSayOnce('ferm', 3.4, 'ajji', 'happy', 1.4);
      } else this._srTag('The satchels were already empty', 's5', { x: k.x, y: k.y }, 2.1);
      const bx = how === 'sprint' ? lv.mbottle : lv.bottles[Math.min(lv.bottles.length - 1, this._srLap - 1)];
      this._srOrbTo = { x: bx, y: lv.byId[how === 'sprint' ? 'mvat' : 'vat'].top * CH_KH + 0.45 };
      if (how === 'ferm') this._srVatCO2();
      else this._srSprintFound();
    } else {
      this._srTag('Pyruvate left here; the satchels stay full', 'accent', { x: k.x, y: k.y }, 0.6);
      this._srOrbTo = { x: PYR_X + (this._srPyr % 4) * 0.36, y: 78 * CH_KH + 0.18 };
      if (this._srSat3 === 'full') { this._srSayOnce('skip', 3.0, 'ajji', 'think', 1.0); this._srHintEvent('fullup'); }
    }
    this._srSound('fork');
  }

  _srLapStep(dt) {
    const F = this._srLapFx, lv = this._srLv, book = this._srBook;
    F.age += dt;
    // the orb arrives: into the bottle (lit, full) or onto the pyruvate pile
    if (!this._srOrbHide && F.age > 0.75) {
      this._srOrbHide = true;
      if (F.how === 'ferm' || F.how === 'sprint') {
        F.bottle = Math.min(2, this._srLap - 1);
        const lac = F.how === 'sprint';
        this._srBottleKind[F.bottle] = lac ? 'lactate' : 'ethanol';
        this._srTag(Math.round(book.height) + (lac ? ' stays in the lactate' : ' stays in the ethanol'), 's4', { x: lac ? lv.mbottle : lv.bottles[F.bottle], y: lv.byId.vat.top * CH_KH }, 1.6);
        this._srPulse.left = 1;
      }
      else this._srPyr++;
    }
    if (F.bottle != null) this._srBottles[F.bottle] = Math.min(1, this._srBottles[F.bottle] + dt / 0.8);
    // the root takes the coins above the 2 kept for the next sugar's lifts
    if (!F.root && F.age > 1.6) { F.root = true; F.give = Math.max(0, book.purse - lv.keep); F.next = F.age; }
    if (F.root && F.give > 0 && F.age >= F.next) {
      F.give--; F.next = F.age + 0.32; book.purse--;
      this._srFlights.push({ kind: 'toRoot', age: 0, dur: 0.55 });
    }
    const flying = this._srFlights.some((f) => f.kind === 'toRoot');
    if (F.root && F.give === 0 && !flying && F.age >= F.next + 0.6 && !this._srBubbles.some((q) => !q.gone)) {
      if (!F.rec) { F.rec = true; this._srRecordLap(F.how); }
      const last = this._srLap >= lv.laps || book.purse < lv.keep;
      if (last) { this._srLapFx = null; this._srEnd3(book.purse < lv.keep && this._srLap < lv.laps ? 'broke' : null); return; }
      this._srVeil = Math.min(1, this._srVeil + dt / 0.4);
      if (this._srVeil >= 1) { this._srLapFx = null; this._srNewLap(); }
    }
  }

  _srRecordLap(how) {
    const b = this._srBook, ferm = how === 'ferm' || how === 'sprint';
    this._srLaps.push({ how, caught: b.caught, spent: b.spent, heat: +b.heat.toFixed(2), net: b.net, product: ferm ? b.height : 0, left: ferm ? 0 : b.height, balanced: b.check() });
  }

  /** Level 3 is over: after 3 sugars, the jam, or no ATP left for the next sugar's lifts. */
  _srEnd3(why = null) {
    const lv = this._srLv, laps = this._srLaps;
    if (why === 'broke') laps.push({ how: 'broke', caught: 0, spent: 0, heat: 0, net: 0, product: 0, left: 90, balanced: true });
    const net = laps.reduce((a, q) => a + q.net, 0);
    const done = laps.filter((q) => q.how === 'ferm' || q.how === 'sprint' || q.how === 'skip').length;
    const jam = laps.some((q) => q.how === 'jam');
    const stars = done >= lv.laps ? 1 + (net >= lv.stars[1] ? 1 : 0) + (net >= lv.stars[2] ? 1 : 0) : 0;
    const way = jam ? 'jam' : done >= lv.laps ? 'ferm' : why || 'short';
    if (!this._srNb3) this._srNb3 = {};
    if (way === 'jam' || way === 'ferm') this._srNb3[way] = { net, laps: laps.length };
    this._srWayNow = way;
    this._srEnd = { age: 0, coinsLeft: 0, notches: this._srRoot3.notches, grow: 0, next: 0, card: true, cardAge: 0, stars, o2: 0, spinAt: null };
    this._srPhase.set('end');
    if (stars >= 3) this.celebrate?.(this._srF.W * 0.5, this._srF.H * 0.3, 20);
    const line = this._srEndLine();
    if (line && this._srL.mode !== 'short') this._srSayNow(line.text, 1e9, 'ajji', line.face);
    else this._srSay = null;
    this._srSound('end');
  }

  _srThoughts() {
    const lv = this._srLv, k = this._srKab;
    const later = this._srSayLater;
    if (later && this._srT >= later.at) { this._srSayLater = null; this._srSayNow(this._srLines()[later.key], later.secs, later.who, later.face); }
    const free = !this._srSay || this._srT > this._srSay.until;
    if (free && this._srSayQ.length) { const q = this._srSayQ.shift(); this._srSayNow(q.text, q.secs, q.who, q.face); }
    if (lv.n === 2) {
      const g = k.ground ? lv.byId[k.ground] : null;
      const hole = g && lv.holes.find((h) => Math.abs(h.top - g.top) < 0.01 && k.x < h.x0 + 0.1 && h.x0 - k.x < 2.2);
      if (hole && free && !this._srSayQ.length) this._srSayOnce('gap', 3.2, 'kabir');
      const last = this._srBook.log[this._srBook.log.length - 1];
      if (last && last.kind === 'fireball') this._srSayOnce('diya', 3.2, 'kabir', null, 0.9);
      return;
    }
    const g = k.ground ? lv.byId[k.ground] : null;
    if (lv.n === 3 && this._srLap > 1) return;
    if (g && g.group === 'split' && k.x > lv.hint.hole - 3.2 && (!this._srSay || this._srT > this._srSay.until)) this._srSayOnce('jump', 3.4, 'kabir');
    const last = this._srBook.log[this._srBook.log.length - 1];
    if (last && last.ledge === 'floorW' && last.kind === 'fireball' && this._srRoute.includes('splitN') && !this._srRoute.includes('splitR')) this._srSayOnce('diya', 3.4, 'kabir', null, 0.8);
    if (last && last.ledge === 'floorW' && this._srRoute.includes('st22')) this._srSayOnce('stair', 3.6, 'kabir', null, 0.4);
  }

  // -- P-131: Ajji's hints ------------------------------------------------------------------

  _srHintTable() { return HINTS[this._srLvN] || null; }

  /** Hints may show: playing, no card, inset, cutscene or pause. */
  _srHintOpen() {
    return !!this._srHintTable() && !!this._srHint && this._srPhase.is('play') && !this._srCardOpen && !this._srPaused && !this._srSpot && !this._srStory.active;
  }

  _srHintTier(id) { return id === 'jam' ? this._srHintKeep.jam : this._srHint.tier[id] || 0; }

  /** Show the next tier of one trigger in Ajji's bubble (asked: always; unasked: the step checks the gap). */
  _srHintGive(id, asked) {
    const tbl = this._srHintTable(), H = this._srHint;
    if (!tbl || !tbl[id]) return false;
    const n = Math.min(tbl[id].length, this._srHintTier(id) + 1);
    if (id === 'jam') this._srHintKeep.jam = n; else H.tier[id] = n;
    const alt = !this._srKeysUI() && tbl.touch && tbl.touch[id] && tbl.touch[id][n - 1];
    const text = alt || tbl[id][n - 1];
    const secs = Math.max(4, Math.min(9, 2.2 + text.split(' ').length * 0.32));
    this._srSayLater = null;
    this._srSayNow(text, secs, 'ajji', ['happy', 'explain', 'offer'][n - 1]);
    H.last = this._srT; H.at[id] = this._srT; delete H.want[id];
    H.shown = { id, n, asked: !!asked, t: +this._srT.toFixed(2) };
    (H.log = H.log || []).push(H.shown);
    this.animateFor(2500);
    return true;
  }

  /** An event trouble (bigdrop, fullup, jam, ...): the next tier, as soon as the bubble and the gap allow. */
  _srHintEvent(id) {
    const H = this._srHint, tbl = this._srHintTable();
    if (!H || !tbl || !tbl[id]) return;
    if (id === 'fullup') { if (H.fullLap === this._srLap) return; H.fullLap = this._srLap; }
    H.want[id] = this._srT;
    H.evAt[id] = this._srT;
  }

  /** The Lens spot (L1) or the warm lotus (L2) is still to find: an ask can point at it. */
  _srHintSecret(id) {
    if (id === 'lens') return !this._srStickers.lens1 && !this._srSpotDone;
    if (id === 'lotus') return !this._srStickers.lotus && !this._srLotusFound;
    return false;
  }

  /** The Ask: the trigger that fits the moment best, else the "what now" for where Kabir is. */
  _srHintPick() {
    const tbl = this._srHintTable(), H = this._srHint, k = this._srKab, lv = this._srLv, on = H.on, T = this._srT;
    const g = k.ground ? lv.byId[k.ground] : null;
    const has = (id) => !!tbl[id];
    const recent = (id, s = 10) => has(id) && H.evAt[id] != null && T - H.evAt[id] < s;
    const order = [
      ['jam', () => !!this._srJam], ['stall', () => !!on.stall], ['rushed', () => recent('rushed')],
      ['fullup', () => this._srSat3 === 'full' && (H.leftT > 0 || (g && (g.id === lv.fork || g.group === 'forkR' || g.id === 'floorW')))],
      ['lens', () => this._srHintSecret('lens') && this._srHintTier('lens') < 2 && g && g.id === LENS_SPOT.ledge],
      ['gate', () => !!on.gate || H.gateT > 0], ['bigdrop', () => recent('bigdrop', 8)], ['tinysteps', () => recent('tinysteps') || (g && g.kind === 'step')],
      ['purseempty', () => recent('purseempty') || (lv.n === 1 && this._srBook.purse === 0 && this._srGates.gate2 && this._srGates.gate2.st === 'up')],
      ['gapskip', () => recent('gapskip')], ['co2miss', () => recent('co2miss')], ['noturn', () => !!on.noturn], ['rootlow', () => !!on.rootlow],
      ['vatlinger', () => H.lapAfterVat],
      ['lens', () => this._srHintSecret('lens') && this._srHintTier('lens') < 2 && this._srHintTier('idle') >= 3],
      ['lotus', () => this._srHintSecret('lotus') && this._srHintTier('lotus') < 2 && ((g && /^C1[6-9]/.test(g.id)) || this._srHintTier('idle') >= 3)],
      ['fullup', () => this._srSat3 === 'full'],
    ];
    for (const [id, ok] of order) if (has(id) && ok()) return id;
    return 'idle';
  }

  _srHintAsk() {
    if (!this._srHintOpen()) return false;
    this._srSound('card');
    return this._srHintGive(this._srHintPick(), true);
  }

  /** Watch for trouble each frame of play; at most one unasked hint per HINT_T.gap seconds. */
  _srHintStep(dt) {
    const tbl = this._srHintTable(), H = this._srHint;
    if (!tbl || !H) return;
    if (!H.want) H.want = {};
    const lv = this._srLv, k = this._srKab, M = this._srMeter, T = this._srT, book = this._srBook;
    const frozen = !!this._srLapFx || !!this._srJam;
    const lifting = Object.values(this._srGates || {}).some((s) => s.st === 'wait' || s.st === 'pay' || s.st === 'rise');
    const moving = !k.ground || Math.abs(k.vx) > 0.05 || lifting;
    if (moving || frozen) { H.still = 0; if (moving && !frozen) H.lapAfterVat = false; } else H.still += dt;
    H.badge += dt;
    // the gate: Kabir waits beside the next gate's lift without stepping on, or stands on it with no coin
    let gateNear = false, gateBroke = false;
    for (const gt of lv.gates || []) {
      const s = this._srGates[gt.id], lift = lv.byId[gt.lift];
      if (!s || s.st === 'up') continue;
      if (k.ground === lift.id && s.warned) gateBroke = true;
      const g = k.ground ? lv.byId[k.ground] : null;
      if (g && g.kind !== 'lift' && Math.abs(g.x1 - lift.x0) < 0.05 && Math.abs(g.top - gt.from) < 0.01 && lift.x0 - k.x < 2.5) gateNear = true;
      break;
    }
    H.gateT = gateNear && !frozen ? H.gateT + dt : 0;
    // full satchels heading back left along the floor (away from the chute)
    const g = k.ground ? lv.byId[k.ground] : null;
    const back = this._srSat3 === 'full' && !frozen && g && (g.id === 'floorW' || g.id === lv.fork) && this._srAx < 0;
    H.leftT = back ? (H.leftT || 0) + dt : 0;
    if (H.leftT > 1.0) this._srHintEvent('fullup');
    // a big drop: a fireball landing (all heat, no coin) since the last frame
    if (H.logRef !== book) { H.logRef = book; H.logN = book.log.length; }
    if (book.log.length > H.logN) {
      const fresh = book.log.slice(H.logN);
      if (fresh.some((e) => e.kind === 'fireball')) { H.fireAt = T; this._srHintEvent('bigdrop'); }
      // tiny steps: thuds on the stair (too small for a coin); 3, then every 8 more
      H.thuds += fresh.filter((e) => e.kind === 'thud' && /^st\d/.test(e.ledge || '')).length;
      if (H.thuds >= H.thudNext) { H.thudNext += 8; this._srHintEvent('tinysteps'); }
      H.logN = book.log.length;
    }
    // Level 1: the purse is empty after gate 2 (both coins invested)
    if (this._srPurse0 != null && !H.purse0) { H.purse0 = true; this._srHintEvent('purseempty'); }
    // Level 2: a drop through a gap, past the pumps beyond it
    const R = this._srRoute;
    if (R.length > H.routeN) {
      for (let j = Math.max(1, H.routeN); j < R.length; j++) if (lv.edges.some((ed) => ed.how === 'hole' && ed.from === R[j - 1] && ed.to === R[j]) && lv.n === 2) this._srHintEvent('gapskip');
      H.routeN = R.length;
    } else if (R.length < H.routeN) H.routeN = R.length;
    // Level 2: a catchable CO2 puff about to drift off uncaught
    for (const q of this._srPuffs || []) if (q.catch && q.got == null && q.age > 8.6 && !q.missed) { q.missed = true; this._srHintEvent('co2miss'); }
    // Level 2: 1 to 3 H+ wait behind the wall and the turbine stays still
    const pileN = lv.n === 2 && this._srDam ? this._srDam.balls.filter((b) => b.st === 'pile' || b.st === 'sink').length : 0;
    H.noturnT = pileN > 0 && pileN < RULES2.turbine && !frozen ? H.noturnT + dt : 0;
    // the jam of the last run opens this one (a jam ends the run before a hint can follow it)
    if (this._srHintKeep.jamNext && T > 1.0 && !this._srJam) { this._srHintKeep.jamNext = false; H.want.jam = T; }
    // lasting troubles: the first time -> want; still there HINT_T.more s after the last hint -> want the next tier
    const low = M && lv.root ? M.v : null;
    if (low != null && low > 1.5) H.lowArmed = true;
    const now = {
      stall: low != null && low <= 0,
      rootlow: low != null && low > 0 && low <= 1,
      gate: H.gateT >= HINT_T.gate || gateBroke,
      noturn: H.noturnT >= HINT_T.noturn,
      vatlinger: H.lapAfterVat && H.still >= HINT_T.vatlinger && !frozen,
      idle: H.still >= HINT_T.idle && !frozen && !H.lapAfterVat && !gateNear,
    };
    for (const id of Object.keys(now)) {
      if (!now[id]) { H.on[id] = null; if (H.want[id] != null) delete H.want[id]; continue; }
      if (H.on[id] == null) {
        H.on[id] = T;
        if (id !== 'rootlow' || H.lowArmed) H.want[id] = T;
        if (id === 'rootlow') H.lowArmed = false;
      } else if (this._srHintTier(id) > 0 && tbl[id] && this._srHintTier(id) < tbl[id].length && H.at[id] != null && T - Math.max(H.at[id], H.on[id]) >= HINT_T.more) H.want[id] = T;
    }
    // event wants wait out the gap, then expire after 20 s; fullup also ends once the satchels are empty
    for (const id of ['bigdrop', 'fullup', 'jam', 'tinysteps', 'purseempty', 'rushed', 'gapskip', 'co2miss']) if (H.want[id] != null && T - H.want[id] > 20) delete H.want[id];
    if (H.want.fullup != null && this._srSat3 !== 'full') delete H.want.fullup;
    if (!this._srHintOpen()) return;
    const free = (!this._srSay || T > this._srSay.until) && !this._srSayLater && !this._srSayQ.length;
    if (!free || T - H.last < HINT_T.gap) return;
    const id = ['jam', 'stall', 'rushed', 'fullup', 'gate', 'bigdrop', 'tinysteps', 'purseempty', 'gapskip', 'co2miss', 'noturn', 'rootlow', 'vatlinger', 'idle']
      .find((q) => H.want[q] != null && tbl[q]);
    if (id) this._srHintGive(id, false);
  }

  /** Keep the loop awake while a lasting trouble can still climb a tier (the escalation needs the clock). */
  _srHintBusy() {
    const H = this._srHint;
    if (!H || !this._srHintTable() || !this._srPhase.is('play') || this._srPaused) return false;
    const tbl = this._srHintTable();
    if (H.want && Object.keys(H.want).some((id) => tbl[id])) return true;
    return Object.keys(H.on).some((id) => H.on[id] != null && tbl[id] && this._srHintTier(id) < tbl[id].length);
  }

  /** Ajji's portrait in the HUD, with a "?" badge: the ask button (L3). Returns its right edge. */
  _srDrawHintBtn(ctx, c, x, y, r) {
    const L = this._srL;
    const img = this._srAjjiImg('offer') || this._srAjjiImg(this._srAjji.pose || 'offer');
    drawPortrait(ctx, c, x, y, r, (g) => { if (img) this._srAjji.draw(g, img, x + r * 0.14, y + r * 1.22, r * 2.3, { bob: 0, slideDx: 0 }); }, { rim: c.s4, bg: mix(c.bgSurface, c.s4, 0.18) });
    // the badge: a small "?" disc at the lower right; a soft hop every 4 s (none when reduced)
    const br = Math.max(9, r * 0.5);
    const H = this._srHint, ph = H ? H.badge % 4 : 9;
    const hop = this._srReduced || ph > 0.6 ? 0 : Math.sin((ph / 0.6) * Math.PI) * r * 0.22;
    const bx = x + r * 0.78, by = y + r * 0.62 - hop;
    ctx.save();
    ctx.beginPath(); ctx.arc(bx, by + 2, br, 0, Math.PI * 2); ctx.fillStyle = alpha(darken(c.accent, 0.45), 0.6); ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fillStyle = c.accent; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = c.bgSurface; ctx.stroke();
    ctx.fillStyle = c.bgDeep; ctx.font = font(c, 900, Math.round(br * 1.45), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', bx, by + 1);
    ctx.restore();
    const cssPx = (px) => px / this._srCss;
    this._srHintBtn = { x, y, r, hit: Math.max(r + 6, cssPx(23)) };
    void L;
    return x + r + br * 0.6;
  }

  /** Which of the three ways this run was. */
  _srWay() {
    const R = this._srRoute, book = this._srBook;
    if (this._srLv.n === 2) return R.includes('st0') ? 'tiny' : book.log.some((e) => e.kind === 'fireball') ? 'big' : 'cell';
    if (R.includes('st22') || R.includes('st0')) return 'tiny';
    if (R.includes('M1') && book.gross > 0) return 'cell';
    if (R.includes('M1') && !book.log.some((e) => e.kind === 'fireball')) return 'cell';
    return 'big';
  }

  _srStartEnding() {
    const lv = this._srLv;
    const book = this._srBook;
    const way = this._srWay();
    const rec = { caught: book.caught, heat: +book.heat.toFixed(2), net: book.net, left: book.height };
    const old = this._srNotebook[way];
    if (!old || rec.net > old.net) this._srNotebook[way] = rec;
    this._srWayNow = way;
    this._srPhase.set('ending');
    this._srEnd = { age: 0, coinsLeft: this._srBook.purse, notches: 0, grow: 0, next: 0.6, card: false, stars: 0, o2: 0, spinAt: null };
    if (lv.n === 2) {
      this._srTag('O2 takes the electrons \u2192 water', 'water', { x: O2_X, y: 0 }, 0.75);
      this._srQueue('o2', LINES2.o2, 3.4);
    }
    void lv;
    this._srSound('fork');
  }

  _srEndStep(d) {
    const E = this._srEnd, book = this._srBook;
    if (!E) return;
    E.age += d;
    E.grow = Math.max(0, E.grow - d * 2.5);
    if (this._srPhase.is('ending') && this._srLv.n === 2) {
      const k = this._srKab, lv = this._srLv, D = this._srDam;
      E.o2 = Math.min(1, E.o2 + d / 1.6);
      const there = Math.abs(k.x - lv.doors.end) < 0.4 && Math.abs(k.vx) < 0.6;
      if (there && E.spinAt == null) {
        E.spinAt = E.age;
        const n = D.balls.filter((b) => b.st === 'pile' || b.st === 'sink').length;
        if (n) { this._srTag('Leftover H+ spin out: in a real cell, many sugars keep the pile high', 's7', { x: lv.dam.wall + 0.6, y: 0 }, 1.6); this._srQueue('pile', LINES2.pile, 3.4, 'ajji', 'explain'); }
      }
      if (E.spinAt != null && E.age >= E.spinAt) {
        const next = D.balls.filter((b) => b.st === 'pile' || b.st === 'sink').sort((a, b) => b.slot - a.slot)[0];
        if (next) { next.st = 'spin'; next.age = 0; next.sx = next.x; next.sy = next.y; E.spinAt = E.age + 0.13; }
      }
      const busy = D.balls.some((b) => b.st !== 'done') || this._srFlights.length > 0;
      if (there && !busy && E.age > 2.5) {
        if (E.doneAt == null) E.doneAt = E.age;
        if (E.age > E.doneAt + 0.7) {
          const caught = book.caught, th = lv.stars;
          E.stars = 1 + (caught >= th[1] ? 1 : 0) + (caught >= th[2] ? 1 : 0);
          E.card = true; E.cardAge = 0;
          this._srPhase.set('end');
          if (E.stars >= 3) this.celebrate?.(this._srF.W * 0.5, this._srF.H * 0.3, 20);
          const line = this._srEndLine();
          if (line && this._srL.mode !== 'short') this._srSayNow(line.text, 1e9, 'ajji', line.face);
          else this._srSay = null;
          this._srSound('end');
        }
      }
    } else if (this._srPhase.is('ending')) {
      const k = this._srKab;
      if (E.coinsLeft > 0 && E.age >= E.next && Math.abs(k.vx) < 0.4) {
        E.coinsLeft--; E.next = E.age + 0.34;
        this._srFlights.push({ kind: 'toRoot', age: 0, dur: 0.55 });
      }
      const flying = this._srFlights.some((f) => f.kind === 'toRoot');
      if (E.coinsLeft === 0 && !flying && E.age > E.next + 0.7) {
        const net = book.net;
        E.stars = 1 + (net >= 1 ? 1 : 0) + (net >= 2 ? 1 : 0);
        E.card = true; E.cardAge = 0;
        this._srPhase.set('end');
        if (net >= 2) this.celebrate?.(this._srF.W * 0.5, this._srF.H * 0.3, 20);
        const line = this._srEndLine();
        if (line && this._srL.mode !== 'short') this._srSayNow(line.text, 1e9, 'ajji', line.face);
        else this._srSay = null;
        this._srSound('end');
      }
    } else if (E.card) E.cardAge += d;
  }

  /** Ajji's closing line and the card's lesson for this run. */
  _srEndLine() {
    if (this._srLv.n === 3) {
      const way = this._srWayNow;
      if (way === 'jam') return { text: AJJI_END3.jam, face: 'surprised' };
      if (way === 'broke') return { text: AJJI_END3.broke, face: 'surprised' };
      if (this._srGuess === 'little') return { text: AJJI_END3.right, face: 'happy' };
      const g = WAYS3.find((w) => w.k === this._srGuess);
      if (!g) return { text: AJJI_END3.wrong.replace('Your guess was {g}. ', ''), face: 'think' };
      return { text: AJJI_END3.wrong.replace('{g}', g.label.toLowerCase()), face: 'think' };
    }
    if (this._srLv.n === 2) {
      const n = String(this._srBook.caught);
      if (this._srGuess === 'many') return { text: AJJI_END2.right.replace('{n}', n), face: 'happy' };
      const g = WAYS2.find((w) => w.k === this._srGuess);
      // P-127 C: no stored guess (a demo or a skipped card): drop the 'Your guess was' clause
      if (!g) return { text: AJJI_END2.wrong.replace('Your guess was {g}. ', '').replace('{n}', n), face: 'think' };
      return { text: AJJI_END2.wrong.replace('{g}', g.label.toLowerCase()).replace('{n}', n), face: 'think' };
    }
    const way = this._srWayNow, all = WAYS.every((w) => this._srNotebook[w.k]);
    if (all && this._srGuess) {
      if (this._srGuess === 'cell') return { text: AJJI_END.right, face: 'happy' };
      const g = WAYS.find((w) => w.k === this._srGuess);
      return { text: AJJI_END.wrong.replace('{g}', g.label.toLowerCase()), face: 'think' };
    }
    if (way === 'cell') return { text: LINES.ajjiAfter, face: 'think' };
    return { text: AJJI_END[way], face: 'surprised' };
  }

  /** Level 1's numbers carried into Level 2: the learner's best medium-steps run, else the main path. */
  _srPrior() {
    const p = this._srLv.prior || { caught: 0, heat: 0, spent: 0 };
    const rec = this._srNb1 || null;
    return rec ? { caught: rec.caught, heat: rec.heat, spent: p.spent, net: rec.net } : { ...p, net: p.caught - p.spent };
  }

  _srLesson() {
    const way = this._srWayNow, book = this._srBook;
    if (this._srLv.n === 3) {
      const nb = this._srNb3 || {};
      if (nb.jam && nb.ferm) return 'Without oxygen, the chute hands NAD+ back, so glycolysis can run again: 2 ATP per sugar. Most of the energy stays in the ethanol.';
      // P-130: each 'try again' leads with what to do differently
      if (way === 'jam') return 'Try again: take the chute every lap. Skipped, the satchels stayed full, so step 6 stopped and the 2 ATP put in were lost.';
      if (way === 'broke') return 'Try again: jump the gap and take the medium steps. That sugar paid back less than it took, so no ATP was left to invest.';
      if (way === 'ferm' && this._srMeter && this._srMeter.stall > 0.5) return 'Try again, faster: the root stalled. Without air each sugar gives only 2 ATP, so the cell must burn sugars fast.';
      if (way === 'ferm') return 'Now try skipping the chute once and watch step 6. The vat hands NAD+ back: 2 ATP per sugar, most energy stays in the ethanol.';
      return 'Carry three sugars through.';
    }
    if (this._srLv.n === 2) {
      const p = this._srPrior();
      return 'With oxygen at the bottom, the drops go all the way down: ' + p.net + ' + ' + book.caught + ' = ' + (p.net + book.caught) + ' ATP from one sugar.';
    }
    const all = WAYS.every((w) => this._srNotebook[w.k]);
    if (all) return LESSON.all;
    const more = ' Try the other ways.';
    if (way === 'cell') return 'Drops the size of one ATP, on enzymes: ' + book.gross + ' caught, ' + book.spent + ' paid in, net ' + (book.net > 0 ? '+' : '') + book.net + '.' + more;
    return LESSON[way] + more;
  }

  /** Particles, pads, popups, flights, flashes, orb, faces (world time wd; real time dr). */
  _srFx(wd, dr) {
    const k = this._srKab;
    this._srParts.update(wd);
    this._srPops.update(wd);
    for (const g of this._srTags) g.age += wd;
    this._srTags = this._srTags.filter((g) => g.age < 1.6);
    if (this._srRulerHold) { this._srRulerHold.age += wd; if (this._srRulerHold.age > 1.1) this._srRulerHold = null; }
    for (const key in this._srPulse) this._srPulse[key] = Math.max(0, this._srPulse[key] - dr * 2.5);
    this._srPursePop = Math.max(0, this._srPursePop - dr * 3);
    for (const id in this._srPadFx) {
      const f = this._srPadFx[id];
      f.ang += f.spin * wd; f.spin *= Math.exp(-wd * 1.6);
      const dt = f.droopTo || (this._srBook.T > RULES.bend ? 0.6 : 0);
      f.droop += (dt - f.droop) * Math.min(1, wd * 4);
    }
    for (const f of this._srFlashes) f.age += wd / 1.6;
    this._srFlashes = this._srFlashes.filter((f) => f.age < 1);
    for (const q of this._srDebris) { q.vy -= PHYS.g * 0.6 * wd; q.x += q.vx * wd; q.y += q.vy * wd; q.rot += q.vr * wd; q.a -= wd * 0.7; }
    this._srDebris = this._srDebris.filter((q) => q.a > 0);
    for (const f of this._srFlights) {
      f.age += wd / f.dur;
      if (f.age >= 1 && !f.done) {
        f.done = true;
        if (f.kind === 'toPurse') { this._srPursePop = 1; }
        const RT = this._srLv.n === 3 ? this._srRoot3 : this._srEnd;
        if (f.kind === 'toRoot' && RT) {
          RT.notches++; RT.grow = 1; this._srSound('root');
          if (this._srLv.n === 3 && this._srMeter) { const M = this._srMeter; M.v = Math.min(this._srLv.root.cap, M.v + 1); M.given++; M.pulse = 1; }
        }
      }
    }
    this._srFlights = this._srFlights.filter((f) => !f.done);
    if (this._srSplit.on) this._srSplit.age += wd;
    for (let i = 0; i < 2; i++) if (this._srLock.lit[i] != null) this._srLock.lit[i] += wd;
    if (this._srPurse0 != null) this._srPurse0 += wd;
    this._srSpotCheck();
    this._srFxDeep(wd);
    for (const s of this._srSats) if (s.picked) s.ang += wd * 2.4;
    // the orb floats at Kabir's shoulder on a soft spring
    const o = this._srOrb;
    const to = this._srOrbTo;
    const tx = to ? to.x : k.x - k.face * 0.42, ty = to ? to.y : k.y + 1.08 + Math.sin(this._srT * 2.1) * 0.05;
    const kk = 60, damp = 11;
    o.vx += ((tx - o.x) * kk - o.vx * damp) * wd;
    o.vy += ((ty - o.y) * kk - o.vy * damp) * wd;
    o.x += o.vx * wd; o.y += o.vy * wd;
    if (Math.hypot(tx - o.x, ty - o.y) > 3 && !to) { o.x = tx; o.y = ty; o.vx = 0; o.vy = 0; }
    // the face (spec section 4)
    k.exprHold = Math.max(0, k.exprHold - wd);
    if (k.exprHold <= 0) {
      const fallen = (k.airFrom ?? k.y) - k.y;
      if (this._srPhase.is('end')) k.expr = this._srEnd && this._srEnd.stars >= 3 ? 'cheer' : this._srBook.net < 0 ? 'worried' : 'neutral';
      else if (!k.ground && fallen > FALL_GASP_KH) k.expr = 'gasp';
      else if (this._srBook.T > RULES.bend) k.expr = 'worried';
      else if (!k.ground || Math.abs(k.vx) > 0.3) k.expr = 'determined';
      else k.expr = 'neutral';
    }
    // purse shown = purse minus coins still flying in
    const inFlight = this._srFlights.filter((f) => f.kind === 'toPurse').length;
    const toRoot = this._srEnd ? this._srEnd.coinsLeft + this._srFlights.filter((f) => f.kind === 'toRoot').length : null;
    const pending = this._srDam ? this._srDam.balls.filter((b) => b.st !== 'done').length : 0;
    this._srShownPurse = this._srLv.n === 2 ? this._srBook.purse - inFlight - pending : this._srLv.n === 3 ? this._srBook.purse - inFlight : this._srEnd ? toRoot : this._srBook.purse - inFlight;
    this._srAjji.update(dr, this._srReduced);
  }

  /** Level 2 motion: the ring turns, CO2 rises, H+ balls fly to the dam and sink, the turbine spins. */
  _srFxDeep(wd) {
    const RA = this._srRingA;
    RA.ang += (RA.to - RA.ang) * Math.min(1, wd * 3);
    this._srPuffStep(wd);
    const lv = this._srLv, D = this._srDam, dam = lv.dam;
    if (!dam) return;
    if (this._srO2 && this._srPhase.is('play')) this._srO2.step(wd);
    for (const id in this._srPadFx) { const f = this._srPadFx[id]; if (f.backedT) f.backedT = Math.max(0, f.backedT - wd); }
    // the pile restacks as balls leave; while it is at the threshold the turbine spins the oldest
    const wait = D.balls.filter((b) => b.st === 'sink' || b.st === 'pile').sort((a, b) => a.slot - b.slot);
    wait.forEach((b, i) => { b.ps = i; });
    this._srSpinGap = Math.max(0, this._srSpinGap - wd);
    const pile = wait.filter((b) => b.st === 'pile');
    if (this._srPhase.is('play') && pile.length >= RULES2.turbine && this._srSpinGap <= 0) {
      const b = pile[0]; b.st = 'spin'; b.age = 0; b.sx = b.x; b.sy = b.y; this._srSpinGap = 0.45;
    }
    D.spin = Math.max(0, D.spin - wd * 1.5);
    D.ang += wd * (0.4 + D.spin * 14);
    for (const b of D.balls) {
      b.age += wd;
      const ps = b.ps ?? b.slot, sx = dam.x0 + 0.24 + (ps % 7) * 0.38, sy = 0.2 + Math.floor(ps / 7) * 0.34;
      if (b.st === 'pop') {
        const u = Math.min(1, b.age / 0.45);
        b.y = b.y0 + 0.95 * (1 - (1 - u) * (1 - u));
        if (u >= 1) { b.st = 'fly'; b.age = 0; b.fx = b.x; b.fy = b.y; b.tx = dam.x0 + 0.5 + ((b.slot * 0.37) % 1.9); b.ty = Math.min(b.y, 69 * CH_KH); }
      } else if (b.st === 'fly') {
        const u = Math.min(1, b.age / 0.9), e = u * u * (3 - 2 * u);
        b.x = b.fx + (b.tx - b.fx) * e; b.y = b.fy + (b.ty - b.fy) * e + Math.sin(u * Math.PI) * 0.9;
        if (u >= 1) { b.st = 'sink'; b.age = 0; }
      } else if (b.st === 'sink') {
        b.y = Math.max(sy, b.y - wd * 6);
        b.x += (sx - b.x) * Math.min(1, wd * 2.5);
        if (b.y <= sy + 1e-3 && Math.abs(b.x - sx) < 0.03) { b.st = 'pile'; b.x = sx; }
      } else if (b.st === 'pile') {
        b.x += (sx - b.x) * Math.min(1, wd * 6); b.y += (sy - b.y) * Math.min(1, wd * 6);
      } else if (b.st === 'spin') {
        const u = Math.min(1, b.age / 0.32);
        b.x = b.sx + (dam.wall - b.sx) * u; b.y = b.sy + (dam.turbineY - b.sy) * u;
        if (u >= 1) {
          b.st = 'done'; D.spun++; D.spin = 1;
          this._srFlights.push({ kind: 'toPurse', x: dam.wall + 0.75, y: dam.turbineY - 0.2, age: 0, dur: 1.0 });
          this._srSound('turbine');
        }
      }
    }
  }

  _srCamera(dr) {
    const L = this._srL, k = this._srKab, lv = this._srLv;
    if (!L) return;
    const V = L.viewKH;
    const Wkh = L.W / ((L.bot - L.top) / V);
    const cam = this._srCam;
    cam.la += ((k.face * Math.min(1.5, Wkh * 0.18)) - cam.la) * Math.min(1, dr * 2.2);
    let tx = k.x + cam.la;
    let ty = k.y - V * 0.08 + 0.5;
    const falling = !k.ground && k.vy < -4;
    tx = Math.max(lv.bounds.x0 + Wkh / 2, Math.min(lv.bounds.x1 - Wkh / 2, tx));
    const floorY = (lv.camFloor ?? lv.byId[lv.fork].top) * CH_KH;
    ty = Math.max(floorY - 0.7 + V / 2, ty);
    const kx = this._srReduced ? 3 : 4.5;
    cam.x += (tx - cam.x) * Math.min(1, dr * kx);
    cam.y += (ty - cam.y) * Math.min(1, dr * (falling ? 9 : 4));
    // keep Kabir on screen in a hurry
    const half = V / 2;
    if (k.y < cam.y - half + 0.6) cam.y = k.y + half - 0.6;
    if (k.y + 1.2 > cam.y + half) cam.y = k.y + 1.2 - half;
  }

  busy() {
    if (this._srStory.active || this._srSpot) return true;
    if (this._srPaused) return (this._srMenu.focus != null && performance.now() - this._srLastInput < 1500) || (!!this._srMenu.help && this._srMenu.help.age < 1.5);
    const idle = performance.now() - this._srLastInput > AMBIENT_MS;
    const k = this._srKab;
    const moving = !k.ground || Math.abs(k.vx) > 0.05 || this._srImps.length > 0 || this._srLoose.length > 0 || this._srFlights.length > 0
      || this._srParts.count > 0 || this._srFeel.busy() || Object.values(this._srGates).some((s) => s.st === 'wait' || s.st === 'pay' || s.st === 'rise')
      || this._srBook.T > RULES.T0 + 0.01 || this._srDebris.length > 0 || this._srFlashes.length > 0
      || this._srTags.length > 0 || !!this._srRulerHold || this._srPuffs.length > 0 || !!this._srLapFx || (!!this._srJam && !this._srJam.done) || this._srVeil > 0
      || this._srDam.balls.some((b) => b.st !== 'pile' && b.st !== 'done') || Math.abs(this._srRingA.to - this._srRingA.ang) > 0.01 || this._srDam.spin > 0;
    return (this._srPhase.is('play') && (!idle || moving)) || this._srPhase.is('ending') || !!this._srAuto
      || (this._srCardOpen && this._srCardAge < 2) || (this._srEnd && this._srEnd.card && this._srEnd.cardAge < 3)
      || this._srAjji.busy() || this._burst.parts.length > 0 || this._srHintBusy();
  }

  // -- Draw ------------------------------------------------------------------------------------

  _draw(ctx) {
    const c = this.colors, L = this._srL;
    if (!c || !L) return;
    const t = this.clock;
    ctx.setTransform(this._srF.k, 0, 0, this._srF.k, 0, 0);
    ctx.clearRect(0, 0, L.W, L.H);
    if (this._srStory.active) {
      this._srStory.draw(ctx, c, { W: L.W, H: L.H, mode: L.mode, css: this._srCss, keys: this._srKeysUI() }, t);
      if (this._fade < 1) { ctx.fillStyle = alpha(c.bgDeep, 1 - this._fade); ctx.fillRect(0, 0, L.W, L.H); }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      return;
    }
    ctx.save();
    this._srFeel.apply(ctx);
    this.draw(ctx, c, t);
    ctx.restore();
    if (this._srVeil > 0) { ctx.fillStyle = alpha(c.bgDeep, this._srVeil); ctx.fillRect(0, 0, L.W, L.H); }
    this._srDrawHud(ctx, c, t);
    if (this._srToast && STICKERS[this._srToast.id]) { const a = this._srToast.age; drawStickerToast(ctx, c, L, STICKERS[this._srToast.id].text, Math.min(a / 0.3, (4.2 - a) / 0.5), { y: this._srLv.n === 3 ? this._srHudBot + 10 : L.hud.y + 84 }); }
    this._burst.draw(ctx);
    if (this._srCardOpen && this._srCard === 'predict') {
      const paint = (g, x, y, r) => {
        const img = this._srAjjiImg(this._srAjji.pose || 'think') || this._srAjjiImg('offer');
        drawPortrait(g, c, x, y, r, (gg) => { if (img) this._srAjji.draw(gg, img, x, y + r * 1.15, r * 2.3, { bob: 1, slideDx: 0 }); }, { rim: c.s4, bg: mix(c.bgSurface, c.s4, 0.18) });
      };
      const r = drawPredict(ctx, c, L, this._srCardAge, this._srSel, paint, this._srLvN === 3
        ? { keys: this._srKeysUI(), question: 'Ajji asks: no oxygen today. What happens to the ATP?', ways: WAYS3, icon: drawFloodIcon, foot: 'Pick one. Then carry three sugars through.' }
        : this._srLvN === 2
        ? { keys: this._srKeysUI(), question: 'Ajji asks: with oxygen at the bottom, how much more ATP?', ways: WAYS2, icon: drawMoreIcon, foot: 'Pick one. Then carry the sugar down.' }
        : { keys: this._srKeysUI() });
      this._srPredBoxes = r.opts;
    } else if (this._srCardOpen && this._srCard === 'controls') {
      this._srCardBox = this._srDrawCtl(ctx, c, this._srCardAge, !this._srCtlSeen.ctl1);
    } else if (this._srCardOpen && this._srCard === 'goal') {
      this._srCardBox = drawGoalCard(ctx, c, L, this._srCardAge, { lines: GOAL3, t, go: this._srTouchUI() ? 'Tap to start' : 'Space or click to start' });
    } else if (this._srCardOpen) {
      this._srCardBox = drawHonesty(ctx, c, L, this._srCardAge, this._srLvN === 3 ? HONESTY3 : HONESTY, { go: this._srTouchUI() ? 'Tap to play' : 'Space or click to play' });
    } else if (this._srSpot && this._srSpot.kind === 'lotus') {
      drawLotusInset(ctx, c, L, this._srSpot.age, { reduced: this._srReduced, sticker: this._srSpot.first ? STICKERS.lotus.text : null, keys: this._srKeysUI(), mode: L.mode });
    } else if (this._srSpot && this._srSpot.kind === 'batter') {
      drawBatterInset(ctx, c, L, this._srSpot.age, { reduced: this._srReduced, sticker: this._srSpot.first ? STICKERS.batter3.text : null, keys: this._srKeysUI(), mode: L.mode });
    } else if (this._srSpot) {
      drawLensInset(ctx, c, L, this._srSpot.age, { reduced: this._srReduced, sticker: this._srSpot.first ? STICKERS.lens1.text : null, keys: this._srKeysUI(), mode: L.mode });
    } else if (this._srPaused) {
      const unl = { ...this._srUnlocked };
      this._srMenu.boxes = drawStoryMenu(ctx, c, { W: L.W, H: L.H, mode: L.mode, css: this._srCss }, {
        unlocked: unl, seen: this._srSeen, level: this._srLvN, focus: this._srMenu.focus, keys: this._srKeysUI(),
      });
      const bx = this._srMenu.boxes;
      if (bx.length) { const x0 = Math.min(...bx.map((b) => b.x)) - 24, y0 = Math.min(...bx.map((b) => b.y)) - 110; this._srMenu.panel = { x: x0, y: y0, w: L.W - 2 * x0, h: Math.max(...bx.map((b) => b.y + b.h)) - y0 + 30 }; }
      this._srDrawMenuCtl(ctx, c);
      if (this._srMenu.help) this._srMenu.helpBox = this._srDrawCtl(ctx, c, this._srMenu.help.age, true);
    }
    if (this._fade < 1) {
      ctx.fillStyle = alpha(c.bgDeep, 1 - this._fade);
      ctx.fillRect(0, 0, L.W, L.H);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  _srMakeView() {
    const L = this._srL, cam = this._srCam;
    const H = L.bot - L.top;
    const S = H / L.viewKH;
    const cx = L.W / 2, cy = L.top + H / 2;
    const v = { S, W: L.W, H: L.H, top: L.top, bot: L.bot, X: (x) => cx + (x - cam.x) * S, Y: (y) => cy - (y - cam.y) * S };
    this._srView = v;
    return v;
  }

  draw(ctx, c, t) {
    const L = this._srL, lv = this._srLv, k = this._srKab, book = this._srBook;
    const v = this._srMakeView();
    const light = isLight(c);
    const amb = this._srReduced ? t * 0.4 : t;
    const heatK = Math.max(0, Math.min(1, (book.T - RULES.T0) / (RULES.bend + 2 - RULES.T0)));
    ctx.save();
    ctx.beginPath(); ctx.rect(0, L.top, L.W, L.bot - L.top); ctx.clip();
    if (lv.look === 'mito') this._srDrawMito(ctx, c, v, amb, light, heatK);
    else {
    drawCavern(ctx, c, v, this._srCam, amb, { light, heat: heatK * 0.8, bounds: lv.bounds });
    drawMotes(ctx, c, v, this._srCam, amb, this._srMotes.slice(0, 26), { light });
    if (lv.n === 3) drawFloodBack(ctx, c, v, amb, { line: this._srWater, light });
    // the level
    const E = book.height;
    drawStore(ctx, c, v, 1.55, lv.byId.store.top * CH_KH, amb);
    for (const l of lv.ledges) {
      if (this._srCrumb[l.id]?.gone) continue;
      const spent = this._srVisited.has(l.id) && l.top > E + 0.01 && l.kind !== 'lift';
      if (l.kind === 'floor') { drawFloor(ctx, c, v, l, amb, { light, current: l.id === lv.current.ledge ? lv.current.v : 0 }); continue; }
      if (l.kind === 'lift' || l.kind === 'vat') continue;
      if (l.membrane) { drawMembrane(ctx, c, v, l, amb, { light, hint: lv.n !== 3 && this._srPhase.is('play') && Math.abs(k.x - (l.x0 + l.x1) / 2) < 2.2 && k.ground && lv.byId[k.ground].group === 'split' }); continue; }
      const cr = this._srCrumb[l.id];
      const ck = l.crumble ? (cr && cr.on ? Math.min(1, cr.t / RULES.crumble) : 0) : null;
      const shake = cr && cr.on && !this._srReduced ? Math.sin(t * 60) * 2.5 * ck : 0;
      if (l.kind === 'step') drawStep(ctx, c, v, l, { light, spent });
      else drawLedge(ctx, c, v, l, { light, spent, crumble: ck, shake });
      if (l.pad) { const f = this._srPadFx[l.id]; drawPadWheel(ctx, c, v, l, f.ang, { droop: f.droop, used: f.used, clamp: Math.min(1, f.spin / 16), x: l.x0 + Math.min(1.1, (l.x1 - l.x0) * 0.4) }); }
    }
    // the hole: a bobbing down arrow while Kabir is on the split ledge nearby
    if (lv.n !== 3 && this._srPhase.is('play') && k.ground && lv.byId[k.ground].group === 'split' && Math.abs(k.x - (lv.hole.x0 + lv.hole.x1) / 2) < 3) {
      const bob = this._srReduced ? 0 : Math.sin(amb * 4) * 4;
      drawGlyph(ctx, c, 'down', v.X((lv.hole.x0 + lv.hole.x1) / 2), v.Y(lv.hole.top * CH_KH + 0.55) + bob, v.S * 0.2, alpha(c.flame, 0.95));
    }
    // the tiny stair goes left: a bobbing left arrow while Kabir is on its first steps
    if (lv.n !== 3 && this._srPhase.is('play') && k.ground && /^st[0-2]$/.test(k.ground)) {
      const bob = this._srReduced ? 0 : Math.sin(amb * 4) * 4;
      const s1 = lv.byId.st1;
      drawGlyph(ctx, c, 'left', v.X(s1.x0 + 0.2) - bob, v.Y(s1.top * CH_KH + 0.7), v.S * 0.2, alpha(c.glass, 0.95));
    }
    const forkPad = lv.byId.fork;
    if (forkPad && this._srPadFx.fork) drawPadWheel(ctx, c, v, forkPad, this._srPadFx.fork.ang, { droop: this._srPadFx.fork.droop, used: this._srPadFx.fork.used, clamp: Math.min(1, this._srPadFx.fork.spin / 16), x: 45.4 });
    for (const g of lv.gates) {
      const s = this._srGates[g.id];
      const lift = lv.byId[g.lift];
      const fl = this._srFlights.find((f) => f.kind === 'toGate' && f.gate === g.id);
      drawGate(ctx, c, v, lift, { k: s.st === 'up' ? 1 : s.k, paid: s.st !== 'idle' && s.st !== 'wait', fromTop: g.from, toTop: g.to, coinIn: fl ? fl.age : null, coinFrom: fl ? this._srPurseAt || { x: 40, y: 30 } : null });
    }
    this._srDrawL1Bits(ctx, c, v, amb);
    const RT = lv.n === 3 ? this._srRoot3 : this._srEnd;
    drawForkDoors(ctx, c, v, { t: amb, light, flood: lv.n === 3, minY: lv.n === 3 ? this._srHudBot + 14 : null, chuteLabel: lv.n !== 3, notches: RT ? RT.notches : 0, grow: RT ? RT.grow : 0 });
    if (lv.n === 3) this._srDrawFlood(ctx, c, v, amb, light);
    // signs: what each part of the cavern is
    for (const sg of lv.n === 3 ? SIGNS3 : SIGNS) {
      const sx = v.X(sg.x);
      if (sx < -200 || sx > v.W + 200) continue;
      if (sg.on === 'M2' && lv.n === 3 && (this._srJam || this._srWayNow === 'jam')) continue;   // Ajji says it then
      const l = lv.byId[sg.on];
      drawSign(ctx, c, sx, v.Y(l.top * CH_KH), sg.lines, { S: v.S, col: c[sg.col] || c.accent, icons: sg.icons, h: v.S * (sg.post || 1.55), x0: 8, x1: L.W - 70, yMin: lv.n === 3 ? this._srHudBot + 6 : L.hud.y + 26 });
    }
    }
    drawDebris(ctx, c, this._srDebris.map((q) => ({ x: v.X(q.x), y: v.Y(q.y), r: q.r * v.S, a: q.a, rot: q.rot })), { light });
    // satchels waiting on their ledge
    for (const s of this._srSats) if (!s.picked) {
      const l = lv.byId[s.ledge];
      drawSatchel(ctx, c, v.X(s.x), v.Y(l.top * CH_KH + 0.3 + Math.sin(amb * 2.5 + s.x) * 0.05), v.S * 0.13, amb, { ph: s.x });
    }
    // loose coins
    for (const q of this._srLoose) {
      const blink = q.age > RULES.knockBounce - 0.5 && Math.floor(q.age * 10) % 2 === 0;
      if (!blink) drawCoin(ctx, c, v.X(q.x), v.Y(q.y + 0.12), v.S * 0.12, { spin: q.age * 2 });
    }
    for (const f of this._srFlashes) drawFireball(ctx, c, v.X(f.x), v.Y(f.y), v.S, f.age, { n: f.n, reduced: this._srReduced });
    // the drop ruler: while he falls below the sugar's energy level, and a moment after
    this._srDrawRuler(ctx, c, v);
    // Kabir, his orb and satchels
    this._srDrawKabir(ctx, c, v, amb);
    if (lv.look === 'mito') this._srDrawMitoFront(ctx, c, v, amb);
    if (lv.n === 3) {
      drawFloodFront(ctx, c, v, amb, { line: this._srWater, light, reduced: this._srReduced, x0: lv.bounds.x0, x1: lv.bounds.x1, floor: 78 });
      if (this._srWadeK() < 1) drawRipple(ctx, c, v.X(k.x), v.Y(this._srWater * CH_KH), v.S * 0.32, amb, { reduced: this._srReduced });
      // the vat CO2 bubbles (in front of the water body, so they read)
      const reach = this._srLapFx && this._srLapFx.how === 'ferm';
      for (const q of this._srBubbles) if (!q.gone && q.age >= q.delay) {
        drawVatBubble(ctx, c, v.X(q.x), v.Y(q.y), v.S * 0.16, { caught: q.caught, hint: reach && q.caught == null && Math.abs(q.x - k.x) < 1.6 && q.y - k.y < 3.2 });
      }
    }
    // imps
    for (const m of this._srImps) drawImp(ctx, c, v.X(m.x), v.Y(m.y), v.S * 0.2, amb, { k: m.k, ph: m.ph, face: m.x < k.x ? 1 : -1 });
    // particles (world coordinates)
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.restore();
    this._srDrawParticles(ctx, v);
    // pad coins popping (world part of a flight)
    for (const f of this._srFlights) if (f.kind === 'toPurse' && f.age < 0.35) {
      const u = f.age / 0.35;
      drawCoin(ctx, c, v.X(f.x + 0.15 * u), v.Y(f.y + 1.1 * Math.sin(u * Math.PI * 0.8)), v.S * 0.15, { spin: u * 2 });
    }
    // heat haze over the bend
    if (book.T > RULES.bend) {
      ctx.fillStyle = alpha(c.flame, 0.1 + 0.04 * Math.sin(amb * 5));
      ctx.fillRect(0, L.top, L.W, L.bot - L.top);
    }
    this._srPops.draw(ctx, c);
    // landing results
    // P-130: tags never stack on each other: a later one moves up (or down at the HUD) to a free row
    const placed = [], tsz = L.mode === 'port' ? 14 : 15, th = tsz + 14;
    const sayA = this._srSay && this._srSay.who === 'ajji' && this._srT <= this._srSay.until && this._srSayBot;
    const yTop = lv.n === 3 ? Math.max(this._srHudBot, sayA || 0) + th / 2 + 6 : L.hud.y + 40;
    for (const g of this._srTags) {
      const a = Math.min(1, g.age * 6) * Math.min(1, (1.6 - g.age) * 3);
      const rise = this._srReduced ? 0 : g.age * 0.35;
      const txt = g.n > 1 ? g.text + '  x' + g.n : g.text;
      const bg = c[g.col] || c.raised;
      ctx.save(); ctx.font = font(c, 800, tsz, true); const tw = ctx.measureText(txt).width + 26; ctx.restore();
      const tx = Math.max(tw / 2 + 8, Math.min(L.W - tw / 2 - 8, v.X(g.x)));
      let ty = Math.max(yTop, v.Y(g.y + 1.5 + rise));
      const hit = (y) => placed.some((q) => Math.abs(q.y - y) < th + 3 && Math.abs(q.x - tx) < (q.w + tw) / 2 + 4);
      for (let n = 0; n < 4 && hit(ty); n++) ty = ty - (th + 4) < yTop ? ty + th + 4 : ty - (th + 4);
      placed.push({ x: tx, y: ty, w: tw });
      chip(ctx, c, txt, tx, ty, { bg, ink: g.col === 'raised' ? c.label : c.bgDeep, size: tsz, alpha: a });
    }
    // P-130: the jam, said once, just under the step-6 ledge (clear of Ajji's line and Kabir)
    if (this._srJam && lv.n === 3) {
      const m6 = lv.byId[lv.step6.ledge];
      drawJamLabel(ctx, c, Math.max(150, Math.min(v.W - 150, v.X(lv.step6.x))), Math.min(L.bot - 30, v.Y(m6.top * CH_KH) + v.S * 0.55), v.S, Math.min(1, this._srJam.age / 0.25));
    }
    ctx.restore();
    // the end: coins into the root, the card
    if (this._srEnd && this._srEnd.card) this._srDrawEndCard(ctx, c, t, v);
  }

  /** Level 3 props: the rack, step 6, the chute and vat with its bottles, pyruvate left, the beam, arrows. */
  _srDrawFlood(ctx, c, v, t, light) {
    const lv = this._srLv, k = this._srKab;
    const split = lv.byId.split, m6 = lv.byId[lv.step6.ledge];
    drawRack(ctx, c, v, 12.42, split.top * CH_KH, { label: this._srSats.some((s) => !s.picked) });
    const jamK = this._srJam ? Math.min(1, this._srJam.age / 0.3) : 0;
    drawStep6(ctx, c, v, lv.step6.x, m6.top * CH_KH, t, { fill: this._srS6.fill, jam: jamK });
    drawVat(ctx, c, v, lv.byId.vat, lv.chute, { light });
    drawSprintDoor(ctx, c, v, { x0: lv.sprint.x0, x1: lv.sprint.x1, top: lv.byId[lv.fork].top }, lv.byId.mvat, t, { light, open: this._srHatch });
    const vy = v.Y(lv.byId.vat.top * CH_KH);
    lv.bottles.forEach((bx, i) => {
      const f = this._srBottles[i];
      if (this._srBottleKind[i] === 'lactate') { drawBottle(ctx, c, v.X(lv.mbottle), vy, v.S * 0.62, f, t, { col: lactateCol(c), label: f >= 1 && v.S > 60 ? 'lactate' : null }); return; }
      drawBottle(ctx, c, v.X(bx), vy, v.S * 0.62, f, t, { label: f >= 1 && v.S > 60 ? String(76) : null });
    });
    // the sugar store: the sugars still waiting (one leaves per lap)
    const st = lv.byId[lv.start.ledge];
    drawStoreSugars(ctx, c, v, 1.75, st.top * CH_KH, Math.max(0, lv.laps - this._srLap), t);
    for (let i = 0; i < this._srPyr; i++) drawOrb(ctx, c, v.X(PYR_X + (i % 4) * 0.36), v.Y(78 * CH_KH + 0.18), v.S * 0.12, t, { glow: 0.35, split: true, splitK: 1, phos: 0 });
    drawLensBeam(ctx, c, v, 50.55, 78 * CH_KH, t, { light, sugar: this._srLap < lv.laps });
    // route entrances near the fork: the chute (down) and the next-sugar beam (right)
    const play = this._srPhase.is('play') && !this._srLapFx && !this._srJam;
    const g = play && k.ground ? lv.byId[k.ground] : null;
    if (g && (g.id === 'fork' || g.group === 'forkR') && Math.abs(k.x - 47.85) < 3.2) {
      const bob = this._srReduced ? 0 : Math.sin(t * 4) * 4;
      drawGlyph(ctx, c, 'down', v.X(47.85), v.Y(78 * CH_KH + 0.55) + bob, v.S * 0.2, alpha(c.s4, 0.95));
      if (this._srLap > 1) drawGlyph(ctx, c, 'right', v.X(49.7) + bob, v.Y(78 * CH_KH + 0.55), v.S * 0.2, alpha(c.accent, 0.95));
    }
    // P-130: lap 1 only, a ghost arrow from Kabir to the chute while the satchels are full
    if (play && this._srLap === 1 && this._srSat3 === 'full' && g && g.id === lv.fork && k.x < 47.4) {
      const a = this._srReduced ? 0.7 : 0.45 + 0.3 * Math.sin(t * 3.2);
      const x0 = v.X(k.x + 0.35), y0 = v.Y(k.y + 1.35), x1 = v.X(47.85), y1 = v.Y(78 * CH_KH + 0.35);
      const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - v.S * 0.7;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.setLineDash([v.S * 0.08, v.S * 0.07]); ctx.lineDashOffset = this._srReduced ? 0 : -t * 30;
      ctx.lineCap = 'round'; ctx.strokeStyle = c.s4; ctx.lineWidth = Math.max(3, v.S * 0.045);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1 - v.S * 0.12); ctx.stroke();
      ctx.setLineDash([]);
      drawGlyph(ctx, c, 'down', x1, y1, v.S * 0.17, c.s4);
      ctx.restore();
    }

    // the sprint hatch (down), from the second sugar on, while near it
    if (g && g.id === 'fork' && this._srLap > 1 && Math.abs(k.x - lv.sprint.x) < 1.6) {
      const bob = this._srReduced ? 0 : Math.sin(t * 4) * 4;
      drawGlyph(ctx, c, 'down', v.X(lv.sprint.x), v.Y(78 * CH_KH + 0.95) + bob, v.S * 0.2, alpha(lactateCol(c), 0.95));
    }
  }

  /** Level 2: inside a mitochondrion. Ring, dam, folds, ribbons, pumps, turbine, oxygen, arrows, signs. */
  _srDrawMito(ctx, c, v, t, light, heatK) {
    const lv = this._srLv, k = this._srKab, book = this._srBook, L = this._srL;
    drawMitoInside(ctx, c, v, this._srCam, t, { light, heat: heatK * 0.8 });
    drawRing(ctx, c, v, lv.ring, this._srRingA.ang, { light });
    drawDam(ctx, c, v, lv.dam, { yTop: lv.byId.C0.top - 0.4, light });
    for (const w of lv.folds) drawFold(ctx, c, v, w, { side: w.id === 'foldL' ? -1 : 1, cap: lv.bounds.h1, floor: -1 });
    if (lv.bypass) { const bp = lv.bypass; this._srBpCurve = this._srBpCurve || bypassCurve(bp, lv.byId[bp.from].top * CH_KH, lv.byId[bp.to].top * CH_KH); drawBypass(ctx, c, v, this._srBpCurve, { light, glow: this._srSlide ? Math.sin(Math.PI * this._srSlide.u) : 0, used: this._srLotusFound, t }); }
    const E = book.height, back = k.layer === 'back';
    const play = this._srPhase.is('play');
    for (const l of lv.ledges) {
      if (this._srCrumb[l.id]?.gone) continue;
      if (l.layer === 'back') { drawBackStep(ctx, c, v, l, { light, on: back }); continue; }
      if (l.membrane) { drawMembrane(ctx, c, v, l, t, { light, hint: play && k.ground && lv.byId[k.ground].group === l.group && Math.abs(k.x - (l.x0 + l.x1) / 2) < 2.2 }); continue; }
      const spent = this._srVisited.has(l.id) && l.top > E + 0.01;
      const cr = this._srCrumb[l.id];
      const ck = l.crumble ? (cr && cr.on ? Math.min(1, cr.t / RULES.crumble) : 0) : null;
      const shake = cr && cr.on && !this._srReduced ? Math.sin(t * 60) * 2.5 * ck : 0;
      drawRibbon(ctx, c, v, l, { light, spent, crumble: ck, shake, thick: l.kind === 'floor' ? 0.45 : 0.3 });
      if (l.pad) {
        const f = this._srPadFx[l.id];
        const o = { droop: f.droop, used: f.used, clamp: Math.min(1, f.spin / 16), x: l.x0 + Math.min(1.1, (l.x1 - l.x0) * 0.4), backed: l.chain && (f.backedT > 0 || (this._srO2 && this._srO2.backed)) };
        if (l.chain) drawPump(ctx, c, v, l, o); else drawPadWheel(ctx, c, v, l, f.ang, o);
      }
    }
    drawTurbine(ctx, c, v, lv.dam.wall, lv.dam.turbineY, this._srDam.ang, { glow: this._srDam.spin });
    if (lv.n === 2) drawGauge(ctx, c, v.X(lv.dam.wall + 1.15), v.Y(2.55), Math.max(16, v.S * 0.26), this._srDam.balls.filter((b) => b.st === 'pile' || b.st === 'sink').length, { thr: RULES2.turbine });
    drawO2(ctx, c, v.X(O2_X), v.Y(0), v.S * 0.24, t, this._srEnd ? this._srEnd.o2 : 0);
    // route entrances: bobbing arrows (the gaps, the membrane, the back stair)
    const bob = this._srReduced ? 0 : Math.sin(t * 4) * 4;
    const g = play && k.ground ? lv.byId[k.ground] : null;
    if (g) {
      for (const h of lv.holes) if (Math.abs(h.top - g.top) < 0.01 && Math.abs(k.x - (h.x0 + h.x1) / 2) < 3) {
        drawGlyph(ctx, c, 'down', v.X((h.x0 + h.x1) / 2), v.Y(h.top * CH_KH + 0.55) + bob, v.S * 0.2, alpha(c.flame, 0.95));
      }
      const m = lv.ledges.find((q) => q.membrane && q.group === g.group);
      if (m && Math.abs(k.x - (m.x0 + m.x1) / 2) < 3) drawGlyph(ctx, c, 'down', v.X((m.x0 + m.x1) / 2), v.Y(m.top * CH_KH + 0.6) + bob, v.S * 0.2, alpha(c.glass, 0.95));
      if (lv.bypass && g.id === lv.bypass.from && Math.abs(k.x - lv.bypass.mouth) < 2.5) drawGlyph(ctx, c, 'down', v.X(lv.bypass.mouth), v.Y(g.top * CH_KH + 0.75) + bob, v.S * 0.2, alpha(c.s4, 0.95));
      if (back && /^st[0-2]$/.test(g.id)) { const s1 = lv.byId.st1; drawGlyph(ctx, c, 'left', v.X(s1.x0 + 0.2) - bob, v.Y(s1.top * CH_KH + 0.7), v.S * 0.2, alpha(c.glass, 0.95)); }
    }
    for (const sg of SIGNS2) {
      const sx = v.X(sg.x);
      if (sx < -200 || sx > v.W + 200) continue;
      if (sg.on === 'M2' && lv.n === 3 && (this._srJam || this._srWayNow === 'jam')) continue;   // Ajji says it then
      const l = lv.byId[sg.on];
      drawSign(ctx, c, sx, v.Y(l.top * CH_KH), sg.lines, { S: v.S, col: c[sg.col] || c.accent, h: v.S * (sg.post || 1.55), x0: 8, x1: L.W - 70, yMin: L.hud.y + 26 });
    }
  }

  /** Level 2, in front of Kabir: H+ balls in flight and in the pile, CO2 puffs rising. */
  _srDrawMitoFront(ctx, c, v, t) {
    const D = this._srDam, r = Math.max(6, v.S * 0.13);
    for (const b of D.balls) if (b.st !== 'done') drawHBall(ctx, c, v.X(b.x), v.Y(b.y), r);
    const jar = this._srJarAt;
    for (const p of this._srPuffs) {
      if (p.age <= 0) continue;
      const R0 = Math.max(11, v.S * 0.17);
      if (p.got != null && jar) { const u = Math.min(1, p.got / 0.7), e = u * u * (3 - 2 * u); drawCO2(ctx, c, v.X(p.x) + (jar.x - v.X(p.x)) * e, v.Y(p.y) + (jar.y - v.Y(p.y)) * e - Math.sin(u * Math.PI) * 30, R0 * (1 - 0.5 * e), 1); continue; }
      if (p.catch) {
        const a = Math.min(1, (9 - p.age) / 1.2);
        if (p.armed && !this._srReduced) { ctx.beginPath(); ctx.arc(v.X(p.x), v.Y(p.y), R0 * (1.45 + 0.12 * Math.sin(t * 5)), 0, Math.PI * 2); ctx.strokeStyle = alpha(c.glass, 0.5 * a); ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]); }
        drawCO2(ctx, c, v.X(p.x), v.Y(p.y), R0 * 1.15, a);
      } else drawCO2(ctx, c, v.X(p.x), v.Y(p.y), R0, Math.min(1, (2.2 - p.age) / 0.6));
    }
  }

  _srDrawRuler(ctx, c, v) {
    const k = this._srKab, book = this._srBook;
    const ch = CH_KH * v.S;
    const yE = book.height * CH_KH;
    let x, yTop, yNow, a, face;
    if (!k.ground && k.y < yE - 0.04 && this._srPhase.is('play')) {
      x = k.x; face = k.face; yTop = yE; yNow = k.y; a = Math.min(1, (yE - k.y) / 0.15);
    } else if (this._srRulerHold) {
      const h = this._srRulerHold;
      x = h.x; face = h.face; yTop = h.yE; yNow = h.y; a = Math.min(1, (1.1 - h.age) * 3);
    } else return;
    if (yTop - yNow < 0.03) return;
    const rx = v.X(x - face * 0.55);
    drawRuler(ctx, c, rx, v.Y(yTop), v.Y(yNow), ch, { side: -face, a });
  }

  _srDrawParticles(ctx, v) {
    // Particles hold world positions (KH, y up); draw them through the view.
    const P = this._srParts;
    for (const q of P.p) {
      const u = q.life / q.max;
      const a = 1 - u * u;
      if (a <= 0.01) continue;
      ctx.globalAlpha = a;
      const x = v.X(q.x), y = v.Y(q.y), s = Math.max(1.5, q.size * v.S);
      if (q.kind === 'spark') {
        ctx.strokeStyle = q.col; ctx.lineWidth = s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - q.vx * 0.03 * v.S, y + q.vy * 0.03 * v.S); ctx.stroke();
      } else if (q.kind === 'sparkle') {
        ctx.fillStyle = q.col;
        ctx.beginPath(); ctx.arc(x, y, s * (1 - u * 0.5) * 1.2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = q.col;
        ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  _srDrawKabir(ctx, c, v, t) {
    const k = this._srKab, book = this._srBook, lv = this._srLv;
    const px = v.X(k.x), py = v.Y(k.y), h = v.S;
    // pose
    let pose;
    const sp = Math.min(1.2, Math.abs(k.vx) / PHYS.run);
    k.runPh += Math.abs(k.vx) * 0.016;
    if (this._srPhase.is('end')) pose = kabirPose(this._srEnd && this._srEnd.stars >= 3 ? 'cheer' : 'stand', t);
    else if (!k.ground) pose = kabirPose(k.vy > 0 ? 'jump' : 'fall', t);
    else if (k.skid > 0) pose = kabirPose('skid', t);
    else if (sp > 0.08) pose = blendPose(kabirPose('stand', t), kabirPose('run', k.runPh / 1.6, { speed: sp }), Math.min(1, sp * 2));
    else pose = kabirPose(book.T > RULES.bend ? 'hot' : 'stand', t);
    if (k.landT < 1 && k.ground) pose = blendPose(kabirPose('land', t), pose, k.landT);
    // ground shadow
    if (k.ground) {
      ctx.fillStyle = alpha(c.bgDeep, 0.28);
      ctx.beginPath(); ctx.ellipse(px, py + 2, h * 0.28, h * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    }
    const blink = k.safe > 0 && Math.floor(k.safe * 12) % 2 === 0;
    const o = this._srOrb;
    const orbFront = k.face < 0;
    const drawO = () => {
      const ox = v.X(o.x), oy = v.Y(o.y);
      if (lv.n === 3 && this._srOrbHide) { this._srDrawSats3(ctx, c, v.X(k.x - k.face * 0.42), v.Y(k.y + 1.08), h, t); return; }
      if (lv.n === 2) {
        const nS = Math.min(5, Math.ceil(this._srNad.n / 2)), full = this._srNad.full > 0;
        if (this._srElec) drawElectron(ctx, c, ox, oy, h * 0.12, t, { k: book.height / 78 });
        else drawOrb(ctx, c, ox, oy, h * 0.15, t, { glow: 0.25 + 0.75 * this._srCarb / 3, split: false, splitK: 0, phos: 0 });
        for (let i = 0; i < nS; i++) {
          const a = t * 1.3 + (i / nS) * Math.PI * 2;
          drawSatchel(ctx, c, ox + Math.cos(a) * h * 0.34, oy + Math.sin(a) * h * 0.16, h * 0.075, t, { ph: i, full, empty: !full });
        }
        return;
      }
      const glow = 0.3 + 0.7 * Math.max(0, Math.min(1, (book.height - 78) / 14));
      const split = this._srSplit.on;
      const phos = lv.gates.filter((g) => this._srGates[g.id].st === 'up').length;
      drawOrb(ctx, c, ox, oy, h * 0.15, t, { glow, split, splitK: split ? Math.min(1, this._srSplit.age / 0.5) : 0, phos });
      // while a lift rises, its phosphate flies from the gate's sign onto the sugar
      for (const g of lv.gates) {
        const s = this._srGates[g.id];
        if (s.st !== 'rise') continue;
        const u = Math.min(1, s.k / 0.8);
        const lift = lv.byId[g.lift];
        const fx = v.X((lift.x0 + lift.x1) / 2), fy = v.Y((g.to + 1) * CH_KH) - v.S * 1.57;
        const bx = fx + (ox - fx) * u, by = fy + (oy - fy) * u - Math.sin(u * Math.PI) * h * 0.4;
        if (u < 1) {
          const br = h * 0.075;
          drawCoin(ctx, c, bx, by, br, { flat: true });
          ctx.fillStyle = c.bgDeep; ctx.font = font(c, 800, Math.max(10, Math.round(br * 1.3)), true);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('P', bx, by + 1);
        }
      }
      if (lv.n === 3) { this._srDrawSats3(ctx, c, this._srOrbTo ? v.X(k.x - k.face * 0.42) : ox, this._srOrbTo ? v.Y(k.y + 1.08) : oy, h, t); return; }
      const picked = this._srSats.filter((s) => s.picked);
      picked.forEach((s, i) => {
        const a = s.ang + i * Math.PI;
        drawSatchel(ctx, c, ox + Math.cos(a) * h * 0.34, oy + Math.sin(a) * h * 0.16, h * 0.08, t, { ph: i });
      });
    };
    if (!orbFront) drawO();
    if (!blink) {
      const ok = drawKabirBody(ctx, c, px, py, h, pose, { face: k.face, expr: k.expr, t });
      if (!ok) {
        // art still decoding: a placeholder silhouette so the frame is never empty
        rr(ctx, px - h * 0.14, py - h, h * 0.28, h, h * 0.12);
        ctx.fillStyle = alpha(c.label, 0.3); ctx.fill();
      }
    }
    if (orbFront) drawO();
    // falling telegraph: past the fireball line the orb trails sparks
    const fallen = (k.airFrom ?? k.y) - k.y;
    if (!k.ground && fallen > FALL_GASP_KH && !this._srReduced && Math.floor(t * 30) % 2 === 0) {
      this._srParts.emit('spark', o.x, o.y, 1, { cols: [c.flame], speed: 1, life: 0.3, size: 0.04, world: true });
    }
    void lv;
  }

  /** Level 3: the satchels orbit at Kabir's shoulder, empty (NAD+) or glowing full (NADH). */
  _srDrawSats3(ctx, c, ox, oy, h, t) {
    if (this._srSat3 === 'none') return;
    const full = this._srSat3 === 'full';
    const picked = this._srSats.filter((s) => s.picked);
    picked.forEach((s, i) => {
      const a = s.ang + i * Math.PI;
      drawSatchel(ctx, c, ox + Math.cos(a) * h * 0.34, oy + Math.sin(a) * h * 0.16, h * 0.085, t, { ph: i, full, empty: !full });
    });
  }

  _srDrawHud(ctx, c, t) {
    const L = this._srL, B = this._srBtn, book = this._srBook;
    const port = L.mode === 'port';
    const hy = L.hud.y;
    const fs = L.mode === 'short' ? 15 : 17;
    let x = L.hud.pad;
    if (!port) {
      const b = chip(ctx, c, this._srLv.n === 2 ? 'Level 2 \u00b7 With oxygen' : this._srLv.n === 3 ? 'Level 3 \u00b7 No oxygen' : 'Level 1 \u00b7 Glycolysis', x, hy, { bg: this._srLv.n === 3 ? c.water : c.accent, size: fs, align: 'left' });
      x += b.w + 10;
    }
    const p0 = this._srPurse0 != null && this._srPurse0 < 0.9 ? 1 - this._srPurse0 / 0.9 : 0;
    const pb = drawPurse(ctx, c, x, hy, Math.max(0, this._srShownPurse), { size: fs + 1, pop: this._srPursePop, empty: p0, reduced: this._srReduced, dashEmpty: this._srLvN === 1 });
    this._srPurseAt = { x: pb.x, y: pb.y };
    // P-131: Ajji's portrait with a "?" badge beside the purse: tap, click or H asks her for a hint
    this._srHintBtn = null;
    let hintR = 0;
    if (this._srHintTable() && this._srPhase.is('play') && !this._srCardOpen) {
      const r = port || L.mode === 'short' ? 18 : 22;
      hintR = this._srDrawHintBtn(ctx, c, x + pb.w + 12 + r, hy, r);
    }
    if (this._srLv.n === 2) {
      // the pumped H+ waiting behind the wall, and the satchels' state
      const nH = this._srDam.balls.filter((q) => q.st !== 'done').length;
      let cx = Math.max(x + pb.w + 10, hintR + 10);
      const hb = chip(ctx, c, 'H+ ' + nH, cx, hy, { bg: c.s7, size: fs - 1, align: 'left' });
      cx += hb.w + 8;
      this._srHudR2 = port ? cx - 8 : null;
      // the turbine gauge (the dam is offscreen during the chain)
      // phones: the gauge and the jar go on the second row (the first is full)
      const nPile = this._srDam.balls.filter((b) => b.st === 'pile' || b.st === 'sink').length;
      const ry = hy + (L.mode === 'short' ? 30 : 36);
      let gx = cx, gy = hy;
      const O = this._srO2, showO2 = O && this._srVisited.has('C1') && !this._srPhase.is('end');
      if (port) {
        gx = L.hud.pad; gy = ry + 4;
        if (showO2) {
          ctx.save(); ctx.font = font(c, 800, fs - 4, true); const lw = ctx.measureText(O.backed ? 'O2 backed up' : 'O2').width; ctx.restore();
          gx += lw + 6 + O.max * 5 * 3.4 + 12;
        }
      }
      drawGauge(ctx, c, gx + 14, gy + 7, 14, nPile, { thr: RULES2.turbine, label: false });
      gx += 36;
      this._srJarAt = { x: gx + 9, y: gy };
      drawJar(ctx, c, gx + 9, gy, 24, this._srCO2.n, this._srLv.co2 || 3, { pop: this._srCO2.pop });
      if (!port) { cx = gx + 26; chip(ctx, c, 'NADH ' + this._srNad.n + (this._srNad.full > 0 ? '' : ' (empty)'), cx, hy, { bg: c.s5, size: fs - 1, align: 'left' }); }
      // the O2 supply: a second row (from the first pump on)
      if (showO2) {
        const s = L.mode === 'short' ? 4 : 5;
        ctx.save(); ctx.font = font(c, 800, fs - 4, true); ctx.fillStyle = O.backed ? c.flame : c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        const lab = O.backed ? 'O2 backed up' : 'O2'; ctx.fillText(lab, L.hud.pad, ry); const lw = ctx.measureText(lab).width; ctx.restore();
        drawO2Row(ctx, c, L.hud.pad + lw + 6, ry, s, O.n, O.max, { backed: O.backed });
      }
    }
    let hudR = x + pb.w;
    if (this._srLv.n === 2 && this._srHudR2) hudR = this._srHudR2;
    if (hintR) hudR = Math.max(hudR, hintR + (port ? 14 : 4));
    this._srHero = null;
    if (this._srLv.n === 3) {
      // P-130: the hero gauge, top centre (root need + the two satchels), and the objective under it.
      // The sugar count lives in the objective; the satchels' state lives in the gauge.
      const M = this._srMeter, short = L.mode === 'short';
      const size = port || short ? 14 : 17;
      const cy = hy + (short ? 36 : 46);
      const hh = Math.round(size * 1.3) + 16;
      this._srHeroBot = cy + hh / 2;
      const osz = port || short ? 13 : 15, oh = osz + 14;
      this._srHudBot = this._srHeroBot + 6 + oh;
      if (M && this._srLv.root && !this._srPhase.is('end')) {
        this._srHero = drawHeroGauge(ctx, c, L.W / 2, cy, {
          v: M.v, cap: this._srLv.root.cap, stall: M.v <= 0, pulse: M.pulse, sat: this._srSat3, jam: this._srJam ? Math.min(1, this._srJam.age / 0.3) : 0,
          t, size, compact: port, reduced: this._srReduced,
        });
        const S = this._srSay, ajjiOn = S && S.who === 'ajji' && this._srT <= S.until && !this._srCardOpen;
        const ob = this._srObjective();
        if (ob && !ajjiOn && !this._srCardOpen) {
          const bg = ob.col === 'raised' ? c.raised : c[ob.col] || c.raised;
          chip(ctx, c, ob.text, L.W / 2, this._srHeroBot + 6 + oh / 2, { bg, ink: ob.col === 'raised' ? c.label : c.bgDeep, size: osz, display: false });
        }
      }
    }
    // warmth bar (+ bend mark), then restart and pause
    const ww = port ? Math.max(60, Math.min(150, L.W - hudR - B.restart.r * 4 - 44)) : 160;
    const wx = B.restart.x - B.restart.r - 16 - ww;
    drawWarmth(ctx, c, wx, hy - 9, ww, book.T, { h: 16, size: 12 });
    const glyph = (name) => (g, gx, gy, r) => drawGlyph(g, c, name, gx, gy, r * 0.62, c.label);
    B.restart.draw(ctx, c, { icon: glyph('restart') });
    B.pause.draw(ctx, c, { icon: glyph('pause') });
    // coin flights (screen space)
    const v = this._srView;
    for (const f of this._srFlights) {
      if (f.kind === 'toPurse' && f.age >= 0.35 && v) {
        const u = (f.age - 0.35) / 0.65, e = u * u * (3 - 2 * u);
        const sx = v.X(f.x + 0.15), sy = v.Y(f.y + 1.1 * Math.sin(Math.PI * 0.8));
        drawCoin(ctx, c, sx + (pb.x - sx) * e, sy + (pb.y - sy) * e - Math.sin(u * Math.PI) * 30, (v.S * 0.15) * (1 - 0.4 * e), { spin: u * 3 });
      } else if (f.kind === 'toRoot' && v) {
        const u = Math.min(1, f.age), e = u * u;
        const rx = v.X(49.6), ry = v.Y(78 * CH_KH);
        drawCoin(ctx, c, pb.x + (rx - pb.x) * u, pb.y + (ry - pb.y) * e - Math.sin(u * Math.PI) * 40, v.S * 0.13, { spin: u * 4 });
      }
    }
    // the live energy bar (right edge, under restart/pause)
    if (!this._srCardOpen && !this._srPhase.is('end')) {
      const lv = this._srLv, floor = lv.byId[lv.fork].top;
      const lift = lv.gates.reduce((a, g) => a + (g.to - g.from), 0);
      const scale = lv.start.height + lift - (lv.n === 3 ? 0 : floor);
      const bw = port ? 18 : 22, size = port ? 11 : 12;
      const bx = L.W - L.hud.pad - 13 - bw;
      const by = lv.n === 3 && port && this._srHero ? this._srHudBot + size + 14 : hy + B.pause.r + size + 30;
      const lim = this._srTouchUI() && !port ? B.jump.y - B.jump.r - 12 : L.bot - 12;
      const bh = Math.max(70, Math.min(port ? 170 : 210, lim - by - size * 3 - 30));
      const p2 = lv.n === 2 ? this._srPrior() : null;
      const ferm = lv.n === 3 && this._srOrbHide && this._srLapFx && this._srLapFx.how === 'ferm';
      if (lv.n === 3) drawEnergyBar(ctx, c, { x: bx, y: by, w: bw, h: bh }, {
        left: ferm ? 0 : Math.max(0, book.height), product: ferm ? book.height : 0, caught: book.caught, heat: book.heat, scale, below: 0, pulse: this._srPulse,
      }, { size });
      else drawEnergyBar(ctx, c, { x: bx, y: by, w: bw, h: bh }, p2 ? {
        left: Math.max(0, book.height), caught: p2.caught + book.caught, heat: p2.heat + book.heat, scale: (lv.prior.start || 90) + p2.spent, below: 0, pulse: this._srPulse,
      } : {
        left: Math.max(0, book.height - floor), caught: book.caught, heat: book.heat, scale, below: floor, pulse: this._srPulse,
      }, { size });
    }
    // Ajji or Kabir lines, top centre
    this._srDrawSay(ctx, c, t);
    // first-play hint
    if (this._srPhase.is('play') && !this._srCardOpen && !this._srSpot && this._srT < 7 && this._srT > 3.2 && this._srKeysUI()) {
      const a = Math.min(1, (this._srT - 3.2) * 2) * Math.min(1, 7 - this._srT);
      chip(ctx, c, 'Arrows run \u00b7 Space jumps' + (this._srHintTable() ? ' \u00b7 H: ask Ajji' : ''), L.W / 2, L.bot - 30, { bg: c.raised, ink: c.label, size: 15, alpha: a, display: false });
    }
    // touch controls
    const playing = this._srPhase.is('play') && !this._srCardOpen;
    // owner 2026-11-27: only while playing (never over a card, the end card or a cutscene), and glass
    // pads that let the world show through instead of solid chips
    const padOn = this._srPadOn();
    for (const id of ['left', 'right', 'jump', 'down']) B[id].visible = padOn;
    if (port && L.strip > 0) {
      const lt = isLight(c);
      ctx.fillStyle = mix(c.bgSurface, c.bgDeep, lt ? 0.5 : 0.3);
      ctx.fillRect(0, L.bot, L.W, L.strip);
      const g = ctx.createLinearGradient(0, L.bot, 0, L.bot + 18);
      g.addColorStop(0, alpha(lt ? c.label : c.bgDeep, 0.22)); g.addColorStop(1, alpha(lt ? c.label : c.bgDeep, 0));
      ctx.fillStyle = g; ctx.fillRect(0, L.bot, L.W, 18);
    }
    if (padOn) {
      drawPadButton(ctx, c, B.left, 'left');
      drawPadButton(ctx, c, B.right, 'right');
      drawPadButton(ctx, c, B.down, 'down');
      drawPadButton(ctx, c, B.jump, 'up', { primary: true });
    }
  }

  /** Pads show only in live play (no card, inset, cutscene or pause), on phones, coarse pointers or after a touch. */
  _srPadOn() {
    return this._srTouchUI() && this._srPhase.is('play') && !this._srCardOpen && !this._srSpot && !this._srStory.active && !this._srPaused;
  }

  /** The pause menu's Controls chip, left of Play on (the menu itself is drawn by drawStoryMenu). */
  _srDrawMenuCtl(ctx, c) {
    const items = this._srMenu.boxes || [], L = this._srL;
    const res = items.find((b) => b.kind === 'resume');
    if (!res) return;
    const w = Math.min(L.W - 24, L.mode === 'port' ? 420 : 560), x = (L.W - w) / 2;
    const yc = res.y + res.h / 2;
    const b = chip(ctx, c, 'Controls', x + 20, yc, { bg: c.s1, size: 16, align: 'left' });
    const box = { kind: 'controls', x: b.x, y: b.y, w: b.w, h: b.h };
    if (this._srMenu.focus === items.length && !this._srMenu.help) {
      ctx.save(); rr(ctx, box.x - 4, box.y - 4, box.w + 8, box.h + 8, (box.h + 8) / 2); ctx.strokeStyle = c.warning; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    }
    items.push(box);
  }

  /** P-130: the Level 3 objective under the hero gauge: what to do now, in one short line. */
  _srObjective() {
    const lv = this._srLv, k = this._srKab, F = this._srLapFx;
    if (lv.n !== 3 || !this._srPhase.is('play')) return null;
    if (this._srJam) return { text: 'Next time: empty the satchels in the vat', col: 'flame' };
    if (F) return F.how === 'skip' ? { text: 'Skipped the vat: the satchels stay full', col: 's5' } : { text: 'Satchels empty again: 2 ATP to the root', col: 'good' };
    const g = k.ground ? lv.byId[k.ground] : null;
    if (this._srSat3 === 'full') {
      const atFork = g && (g.id === lv.fork || g.group === 'forkR');
      return { text: atFork ? 'Empty the satchels: take the chute (down)' : 'Satchels full: empty them in the vat', col: 's5' };
    }
    if (g && g.group === 'split' && this._srSat3 !== 'none') return { text: 'Jump the gap: medium steps make ATP', col: 'raised' };
    return { text: 'Sugar ' + this._srLap + ' of ' + lv.laps + ': run it down past step 6', col: 'raised' };
  }

  _srDrawSay(ctx, c, t) {
    const S = this._srSay, L = this._srL;
    if (!S || this._srT > S.until || this._srCardOpen) return;
    const age = this._srT - S.at;
    const sc = this._srReduced ? 1 : Math.min(1, 0.6 + age * 3);
    const port = L.mode === 'port';
    const hero = this._srLv.n === 3 && this._srHero;
    let y = hero ? this._srHeroBot + 8 + (port ? 30 : L.mode === 'short' ? 26 : 34) : L.hud.y + (port ? 58 : L.mode === 'short' ? 44 : 64);
    const size = L.mode === 'short' ? 14 : 16;
    if (S.who === 'ajji') {
      const r = port ? 30 : L.mode === 'short' ? 26 : 34;
      // P-131: on phones the bubble keeps clear of the energy bar at the right edge
      const eL = L.W - L.hud.pad - 13 - 18 - 8;
      const maxW = Math.min(port ? eL - 10 - r * 2 - 16 : 360, L.W - r * 2 - 40);
      ctx.save();
      ctx.font = font(c, 700, size, true);
      const tw = Math.min(maxW, ctx.measureText(S.text).width + 28);
      ctx.restore();
      const total = r * 2 + 16 + tw;
      const x0 = port ? Math.max(10, Math.min((L.W - total) / 2, eL - total)) : (L.W - total) / 2;
      // P-131: a long (hint) line wraps to 3-4 rows; its top stays under the root gauge and the satchels
      {
        ctx.save(); ctx.font = font(c, 700, size, true);
        let rows = 1, cur = '';
        for (const w of S.text.split(' ')) { const tl = cur ? cur + ' ' + w : w; if (ctx.measureText(tl).width > maxW - 28 && cur) { rows++; cur = w; } else cur = tl; }
        ctx.restore();
        const floorY = hero ? this._srHeroBot + 8 : L.hud.y + (port ? 28 : 24) + (this._srLv.n === 2 && port ? 40 : 0);
        y = Math.max(y, floorY + (rows * (size + 4) + 16) / 2, floorY + r);
      }
      const img = this._srAjjiImg(this._srAjji.pose || 'offer') || this._srAjjiImg('offer');
      drawPortrait(ctx, c, x0 + r, y, r, (g) => { if (img) this._srAjji.draw(g, img, x0 + r, y + r * 1.15, r * 2.3, { bob: 1, slideDx: -30 }); }, { rim: c.s4, bg: mix(c.bgSurface, c.s4, 0.18) });
      const bb = drawBubble(ctx, c, x0 + r * 2 + 14, y, S.text, { side: 'left', maxW, size, scale: sc, glass: 0.78 });
      this._srSayBot = Math.max(y + r + 6, bb && bb.h ? y + bb.h / 2 + 6 : 0);
      this._srSayBox = bb ? { x: bb.x, y: bb.y, w: bb.w, h: bb.h, py: y - r } : null;
    } else {
      // Kabir's thought: over his head (clamped to the screen), the dots trail down to him
      const maxW = Math.min(300, L.W - 40);
      const v = this._srView, k = this._srKab;
      ctx.save(); ctx.font = font(c, 700, size, true);
      const bw = Math.min(maxW, ctx.measureText(S.text).width + 28);
      ctx.restore();
      const lines = bw >= maxW ? 2 : 1;
      const bh = lines * (size + 4) + 16;
      const ax = Math.max(bw / 2 + 10, Math.min(L.W - bw / 2 - 10, v ? v.X(k.x) : L.W / 2));
      const ay = Math.max((hero ? this._srHudBot + 8 : L.hud.y + 30) + bh, Math.min(L.bot - 20, v ? v.Y(k.y + 1.25) - 24 : y + bh));
      drawBubble(ctx, c, ax, ay - bh / 2, S.text, { side: 'center', maxW, size, think: true, scale: sc, glass: 0.78 });
    }
  }

  _srDrawEndCard(ctx, c, t, v) {
    const L = this._srL, E = this._srEnd, book = this._srBook, k = this._srKab;
    const port = L.mode === 'port';
    const w = Math.min(port ? L.W - 24 : 520, L.W - 24);
    const h = Math.min(this._srLv.n === 2 ? endCard2Height(L.mode) : this._srLv.n === 3 ? endCard3Height(L.mode) : endCardHeight(L.mode, w), L.H - 20);
    const kx = v.X(k.x), ky = v.Y(k.y);
    let x, y;
    if (port) { x = (L.W - w) / 2; y = ky > (L.top + L.bot) / 2 ? L.top + 74 + (this._srSay ? 64 : 0) : L.bot - h - 14; }
    else { x = kx > L.W / 2 ? Math.max(12, Math.min(L.W * 0.08, kx - w - 40)) : L.W - w - 24; y = Math.max(L.hud.y + (this._srSay ? 96 : 30), (L.H - h) / 2 + 20); y = Math.min(y, L.H - h - 10); }
    if (this._srLv.n === 3) {
      const laps = this._srLaps, run = laps.filter((l) => l.how !== 'broke'), sum = (q) => run.reduce((a, l) => a + (l[q] || 0), 0);
      const lv = this._srLv, given = this._srMeter ? this._srMeter.given : this._srRoot3.notches, nS = run.length;
      const pasteur = lv.drain && nS ? nS + (nS === 1 ? ' sugar lasted ' : ' sugars lasted ') + Math.round(given / lv.drain) + ' s. With air, 1 sugar lasts ' + Math.round(WITH_O2 / lv.drain) + ' s.' : null;
      this._srEndBoxes = drawEndCard3(ctx, c, { x, y, w, h }, {
        stars: E.stars, laps, notches: this._srRoot3.notches, withO2: WITH_O2, perSugar: 2, lesson: this._srLesson(), pasteur,
        total: { caught: sum('caught'), heat: sum('heat'), product: sum('product'), lactate: run.filter((l) => l.how === 'sprint').reduce((a, l) => a + (l.product || 0), 0), left: sum('left'), spent: sum('spent'), net: sum('net') },
        stickers: Object.keys(STICKERS).filter((id) => STICKERS[id].level === 3).map((id) => ({ id, found: !!this._srStickers[id] })),
      }, E.cardAge, t, { mode: L.mode, againDx: this._srAgainDx(ctx, c) });
      this._srDrawNextChip(ctx, c);
      const tip3 = this._srStickerTip;
      if (tip3 && STICKERS[tip3.id]) drawBubble(ctx, c, tip3.x, tip3.y - 14, STICKERS[tip3.id].text, { maxW: Math.min(260, L.W - 40), size: 14, below: true });
      return;
    }
    if (this._srLv.n === 2) {
      const p = this._srPrior();
      const caught = p.caught + book.caught, heat = p.heat + book.heat;
      this._srEndBoxes = drawEndCard2(ctx, c, { x, y, w, h }, {
        stars: E.stars, caught, heat, left: book.height, start: this._srLv.prior.start || 90, spent: p.spent, net: caught - p.spent,
        l1: { caught: p.caught, heat: p.heat, net: p.caught - p.spent }, l2: { caught: book.caught, heat: book.heat }, lesson: this._srLesson(),
        stickers: Object.keys(STICKERS).filter((id) => STICKERS[id].level === 2).map((id) => ({ id, found: !!this._srStickers[id] })),
      }, E.cardAge, t, { mode: L.mode, againDx: this._srAgainDx(ctx, c) });
      this._srDrawNextChip(ctx, c);
      return;
    }
    this._srEndBoxes = drawEndCard(ctx, c, { x, y, w, h }, {
      stars: E.stars, caught: book.caught, heat: book.heat, left: book.height, start: book.start, spent: book.spent, net: book.net,
      way: this._srWayNow, book: this._srNotebook, guess: this._srGuess, lesson: this._srLesson(),
      stickers: Object.keys(STICKERS).filter((id) => STICKERS[id].level === 1).map((id) => ({ id, found: !!this._srStickers[id] })),
    }, E.cardAge, t, { mode: L.mode, againDx: this._srAgainDx(ctx, c) });
    this._srDrawNextChip(ctx, c);
    const tip = this._srStickerTip;
    if (tip && STICKERS[tip.id]) drawBubble(ctx, c, tip.x, tip.y - 14, STICKERS[tip.id].text, { maxW: Math.min(260, L.W - 40), size: 14, below: true });
  }

  _srNextLabel() { const L = this._srL, n = this._srLvN + 1; void L; return (n === 4 ? 'Finale' : 'Level ' + n) + (this._srKeysUI() ? ' (N)' : ''); }
  /** How far Again moves left so Again + the next-level chip sit centred together. */
  _srAgainDx(ctx, c) {
    if (!this._srNextChip()) return 0;
    const size = this._srL.mode === 'short' ? 15 : 17;
    ctx.save(); ctx.font = font(c, 800, size, true);
    const aw = ctx.measureText('Again').width + 26, nw = ctx.measureText(this._srNextLabel()).width + 26;
    ctx.restore();
    return -(aw + 12 + nw) / 2 + aw / 2;
  }

  /** "Level N" beside Again, once the next level is open (spec 7: the one Next chip). */
  _srDrawNextChip(ctx, c) {
    this._srNextBox = null;
    const a = this._srEndBoxes && this._srEndBoxes.again;
    if (!a || !this._srNextChip()) return;
    const L = this._srL;
    const u = Math.min(1, (this._srEnd.cardAge - 1.2) / 0.3);
    const size = L.mode === 'short' ? 15 : 17;
    this._srNextBox = chip(ctx, c, this._srNextLabel(), a.x + a.w + 12, a.y + a.h / 2, { bg: c.accent, size, align: 'left', alpha: u, scale: this._srReduced ? 1 : 0.8 + 0.2 * u });
  }

  // -- Autopilot (clips, tests) ---------------------------------------------------------------

  /** Drive one graph edge with the virtual keys; true when Kabir stands on `to`. */
  _srDrive(e, A) {
    const k = this._srKab, lv = this._srLv, V = this._srVirt;
    const a = lv.byId[e.from];
    V.held.clear();
    if (k.ground === e.to) return true;
    A.t += 0;
    if (e.how === 'gate') {
      const g = lv.gates.find((q) => q.id === e.gate);
      const lift = lv.byId[g.lift];
      const s = this._srGates[g.id];
      if (k.ground === lift.id && s.st !== 'up') { if (k.x < (lift.x0 + lift.x1) / 2 - 0.1) V.held.add('right'); return false; }
      V.held.add('right');
      return false;
    }
    if (e.how === 'walkR' || e.how === 'hole') { if (k.ground || k.coyote > 0 || true) V.held.add('right'); return false; }
    if (e.how === 'walkL') { V.held.add('left'); return false; }
    if (e.how === 'jumpR') {
      if (k.ground === a.id) {
        V.held.add('right');
        if (k.x >= a.x1 - 0.32 && !A.jumped) { V.edges.add('jump'); V.held.add('jump'); A.jumped = true; A.jt = 0; }
        else if (A.jumped) V.held.add('jump');
      } else if (!k.ground) { V.held.add('right'); A.jt = (A.jt || 0) + 1 / 60; if (A.jt < 0.4) V.held.add('jump'); }
      return false;
    }
    if (e.how === 'membrane') {
      const m = lv.ledges.find((l) => l.membrane && l.group === a.group) || a;
      const cx = (m.x0 + m.x1) / 2;
      if (k.ground && Math.abs(k.x - cx) > 0.12) { V.held.add(k.x < cx ? 'right' : 'left'); return false; }
      if (k.ground && Math.abs(k.vx) > 0.3) return false;
      if (k.ground) { V.held.add('down'); V.edges.add('jump'); }
      return false;
    }
    if (e.how === 'slide') {
      const cx = lv.bypass.mouth;
      if (k.ground && Math.abs(k.x - cx) > 0.15) { V.held.add(k.x < cx ? 'right' : 'left'); return false; }
      if (k.ground && Math.abs(k.vx) > 0.3) return false;
      if (k.ground) V.held.add('down');
      return false;
    }
    if (e.how === 'sprint') {
      const cx = lv.sprint.x;
      if (k.ground && Math.abs(k.x - cx) > 0.15) { V.held.add(k.x < cx ? 'right' : 'left'); return false; }
      if (k.ground && Math.abs(k.vx) > 0.3) return false;
      if (k.ground) V.held.add('down');
      return false;
    }
    if (e.how === 'fall') return false;
    return false;
  }

  _srAutoStep(d) {
    const A = this._srAuto;
    const s = A.script[A.i];
    if (!s) { this._srAutoFail = A.fail || null; this._srAuto = null; this._srVirt.held.clear(); this._srSpeed = 1; return; }
    A.t += d;
    const next = () => { A.i++; A.t = 0; A.jumped = false; A.jt = 0; A.edge = null; this._srVirt.held.clear(); };
    switch (s.do) {
      case 'fold': this._srFoldAll(s.guess); A.justFolded = true; next(); break;
      case 'lens': this._srFold(); next(); break;
      case 'pick': this._srNoCtl = true; this._srPick(this._srWays().findIndex((w) => w.k === s.guess)); this._srNoCtl = false; A.justFolded = true; next(); break;
      case 'sel': this._srSel = this._srWays().findIndex((w) => w.k === s.guess); next(); break;
      case 'wait': if (A.t >= s.s) next(); break;
      case 'speed': this._srSpeed = s.k; next(); break;
      case 'restart': this._srRestart(); next(); break;
      case 'to': {
        const k = this._srKab;
        if (this._srPhase.is('end')) { next(); break; }
        if (this._srCardOpen && this._srCard === 'goal') { if (A.t > 2.2) { this._srNoCtl = true; this._srFold(); this._srNoCtl = false; A.t = 0; } break; }
        if (this._srCardOpen && this._srCard === 'controls') { this._srNoCtl = true; this._srFold(); this._srNoCtl = false; break; }
        if (!A.edge) {
          const from = k.ground || this._srRoute[this._srRoute.length - 1];
          A.edge = this._srLv.edges.find((q) => q.from === from && q.to === s.id) || null;
          if (!A.edge) { A.fail = (A.fail || []).concat(from + '>' + s.id); next(); break; }
        }
        if (this._srDrive(A.edge, A) || A.t > (s.max || 12)) { if (A.t > (s.max || 12)) A.fail = (A.fail || []).concat('timeout ' + s.id); next(); }
        break;
      }
      case 'waitLap': if ((this._srLap >= s.n && !this._srLapFx && this._srVeil <= 0) || this._srPhase.is('end') || A.t > 15) next(); break;
      case 'cool': if (this._srBook.T <= (s.to || 37.6) || A.t > 8) next(); break;
      // Level 2: jump for the nearest armed CO2 puff (walk under it first)
      case 'catch': {
        const k = this._srKab, V = this._srVirt;
        const p = this._srPuffs.filter((q) => q.catch && q.got == null).sort((a, b) => Math.abs(a.x - k.x) - Math.abs(b.x - k.x))[0];
        V.held.clear();
        if (!p && s.at != null && k.x < s.at && A.t < (s.max || 6)) { V.held.add('right'); break; }
        if (!p || A.t > (s.max || 6)) { if (p) A.fail = (A.fail || []).concat('catch'); next(); break; }
        if (!p.armed) break;
        if (Math.abs(p.x - k.x) > 0.12) { V.held.add(p.x > k.x ? 'right' : 'left'); break; }
        if (k.ground) { V.edges.add('jump'); V.held.add('jump'); }
        else V.held.add('jump');
        break;
      }
      case 'waitEnd': if (this._srPhase.is('end') && this._srEnd.cardAge >= (s.s || 1.5)) next(); break;
      default: next();
    }
  }

  /** Close every card (tests, autopilot): the Lens, then the predict card with a guess. */
  _srFoldAll(guess = 'big') {
    this._srNoCtl = true;
    for (let i = 0; i < 4 && this._srCardOpen; i++) {
      if (this._srCard === 'predict') this._srPick(Math.max(0, this._srWays().findIndex((w) => w.k === guess)));
      else this._srFold();
    }
    this._srNoCtl = false;
  }

  _srDemo(name) {
    const lv = this._srLv;
    const to = (ids) => ids.slice(1).map((id) => ({ do: 'to', id }));
    // Level 2: a patient run cools on each step (no imps, all 28); the clip guesses, then plays it
    const calm = (ids) => ids.slice(1).flatMap((id) => [{ do: 'to', id }, { do: 'cool' }]);
    const lap = (n) => ({ do: 'waitLap', n });
    const scripts = lv.n === 3 ? {
      main: [{ do: 'fold', guess: 'little' }, ...to(lv.routes.main), lap(2), ...to(lv.routes.main), lap(3), ...to(lv.routes.main), { do: 'waitEnd' }],
      skip: [{ do: 'fold', guess: 'little' }, ...to(lv.routes.skip), lap(2), ...to(lv.routes.main), { do: 'waitEnd' }],
      shortcut: [{ do: 'fold', guess: 'little' }, ...to(lv.routes.shortcut), { do: 'waitEnd' }],
      // perf: from M8 on, the busiest stretch (step 6 behind, the chute, the bottle, the root, the veil)
      tail: [{ do: 'fold', guess: 'little' }, ...to(lv.routes.main.slice(lv.routes.main.indexOf('M8'))), lap(2), ...to(lv.routes.main), { do: 'waitEnd' }],
      // P-128 C story clip: the cards after L3-in, then chute lap, sprint-door lap, chute lap
      story: [
        { do: 'wait', s: 1.2 }, { do: 'lens' }, { do: 'wait', s: 1.2 }, { do: 'sel', guess: 'little' }, { do: 'wait', s: 0.7 },
        { do: 'pick', guess: 'little' }, { do: 'wait', s: 1.0 }, { do: 'speed', k: 1.8 },
        ...to(lv.routes.main), lap(2), ...to(lv.routes.sprint), lap(3), ...to(lv.routes.main), { do: 'speed', k: 1 }, { do: 'waitEnd', s: 2.4 },
      ],
      clip: [
        { do: 'wait', s: 1.2 }, { do: 'lens' }, { do: 'wait', s: 1.2 }, { do: 'sel', guess: 'little' }, { do: 'wait', s: 0.7 },
        { do: 'pick', guess: 'little' }, { do: 'wait', s: 1.0 }, { do: 'speed', k: 1.6 },
        ...to(lv.routes.skip), lap(2), { do: 'speed', k: 1 }, ...to(lv.routes.main.slice(0, lv.routes.main.indexOf('M7') + 1)), { do: 'waitEnd', s: 2.0 },
        { do: 'restart' }, { do: 'speed', k: 2.2 }, { do: 'wait', s: 0.2 },
        ...to(lv.routes.main), lap(2), ...to(lv.routes.main), lap(3), { do: 'speed', k: 1.5 }, ...to(lv.routes.main), { do: 'speed', k: 1 }, { do: 'waitEnd', s: 2.4 },
      ],
    } : lv.n === 2 ? {
      main: [{ do: 'fold', guess: 'many' }, ...calm(lv.routes.main), { do: 'waitEnd' }],
      fast: [{ do: 'fold', guess: 'many' }, ...to(lv.routes.main), { do: 'waitEnd' }],
      // P-127: patient + all 3 CO2 caught; the Warm lotus bypass
      patient: [{ do: 'fold', guess: 'many' }, { do: 'catch', at: 3.3 }, ...calm(lv.routes.main).flatMap((q) => (q.do === 'to' && (q.id === 'R3' || q.id === 'R4') ? [q, { do: 'catch' }] : [q])), { do: 'waitEnd' }],
      lotus: [{ do: 'fold', guess: 'many' }, ...calm(lv.routes.lotus), { do: 'waitEnd' }],
      // P-127 C story clip: the cards after L2-in, then a patient run that catches all 3 CO2
      story: [
        { do: 'wait', s: 1.2 }, { do: 'sel', guess: 'many' }, { do: 'wait', s: 0.8 }, { do: 'pick', guess: 'many' }, { do: 'wait', s: 1.0 }, { do: 'speed', k: 1.5 },
        { do: 'catch', at: 3.3 }, ...calm(lv.routes.main).flatMap((q) => (q.do === 'to' && (q.id === 'R3' || q.id === 'R4') ? [q, { do: 'catch' }] : [q])),
        { do: 'speed', k: 1 }, { do: 'waitEnd', s: 2.4 },
      ],
      gapA: [{ do: 'fold', guess: 'many' }, ...to(lv.routes.gapA), { do: 'waitEnd' }],
      gapC: [{ do: 'fold', guess: 'many' }, ...to(lv.routes.gapC), { do: 'waitEnd' }],
      stair: [{ do: 'fold', guess: 'many' }, ...to(lv.routes.stair), { do: 'waitEnd' }],
      clip: [
        { do: 'wait', s: 1.2 }, { do: 'lens' }, { do: 'wait', s: 1.2 }, { do: 'sel', guess: 'many' }, { do: 'wait', s: 0.7 },
        { do: 'pick', guess: 'many' }, { do: 'wait', s: 1.0 }, { do: 'speed', k: 1.5 },
        ...calm(lv.routes.main), { do: 'speed', k: 1 }, { do: 'waitEnd', s: 2.4 },
      ],
    } : {
      shortcut: [{ do: 'fold' }, ...to(lv.routes.shortcut), { do: 'waitEnd' }],
      stair: [{ do: 'fold' }, ...to(lv.routes.stair), { do: 'waitEnd' }],
      main: [{ do: 'fold' }, ...to(lv.routes.main), { do: 'waitEnd' }],
      clip: [
        { do: 'wait', s: 1.2 }, { do: 'lens' }, { do: 'wait', s: 1.2 }, { do: 'sel', guess: 'big' }, { do: 'wait', s: 0.7 },
        { do: 'pick', guess: 'big' }, { do: 'wait', s: 1.0 }, { do: 'speed', k: 1.7 },
        ...to(lv.routes.shortcut.slice(0, 4)), { do: 'speed', k: 1 }, ...to(lv.routes.shortcut.slice(3, 5)), { do: 'wait', s: 1.5 },
        { do: 'restart' }, { do: 'speed', k: 2 }, { do: 'wait', s: 0.2 },
        ...to(lv.routes.main), { do: 'speed', k: 1.4 }, { do: 'waitEnd', s: 2.2 },
      ],
    };
    this._srAuto = { script: scripts[name] || scripts.clip, i: 0, t: 0, test: false };
    this.animateFor(90000);
  }

  // -- Test hooks ---------------------------------------------------------------------------

  _srInstallHooks() {
    const scene = this;
    const tick = (n) => {
      for (let i = 0; i < n; i++) {
        const d = 1 / 60;
        scene._clock += d; scene._age += d; scene._fade = 1;
        scene._burst.update(d);
        scene.update(d);
      }
    };
    const runAuto = (script, maxMs = 60000) => {
      scene._srAuto = { script, i: 0, t: 0, test: true };
      let n = 0;
      while (scene._srAuto && n < maxMs / (1000 / 60)) { tick(1); n++; }
      const fail = scene._srAuto?.fail || null;
      scene._srAuto = null;
      scene._srVirt.held.clear();
      if (scene._ctx) scene._draw(scene._ctx);
      return { ...api.state(), fail };
    };
    const api = {
      get seed() { return scene._srSeed; },
      setSeed(n) { scene._srSeed = n | 0; scene._srR.reseed(n | 0); return scene._srSeed; },
      level(n = 1) {
        scene._srStory.cut = null; scene._srUnlocked[n] = true;
        scene._srLvN = n; scene._srIntroSeen = true; scene._srCardOpen = false; scene._srCard = null; scene._srPaused = false;
        scene._srResetLevel(); scene._srPhase.set('play');
        if (scene._ctx) scene._draw(scene._ctx);
        return api.state();
      },
      state() {
        const b = scene._srBook.state(), k = scene._srKab;
        return {
          ...b, imps: scene._srImps.filter((m) => !m.dying).length, modelImps: b.imps, route: [...scene._srRoute],
          phase: scene._srPhase.name, paused: scene._srPaused, card: scene._srCardOpen, x: +k.x.toFixed(2), y: +(k.y / CH_KH).toFixed(2),
          ground: k.ground, expr: k.expr, stars: scene._srEnd ? scene._srEnd.stars : 0, layout: scene._srL?.mode, W: scene._srL?.W, H: scene._srL?.H,
          seed: scene._srSeed, split: scene._srSplit.on, satchels: scene._srSats.filter((s) => s.picked).length,
          cardKind: scene._srCardOpen ? scene._srCard : null, guess: scene._srGuess, way: scene._srWayNow || null, ways: Object.keys(scene._srNotebook),
          lap: scene._srLap, sat3: scene._srSat3, jam: !!scene._srJam, laps: JSON.parse(JSON.stringify(scene._srLaps || [])), root: scene._srRoot3 ? scene._srRoot3.notches : 0, bottles: [...(scene._srBottles || [])], pyr: scene._srPyr,
          meter: scene._srMeter ? { v: +scene._srMeter.v.toFixed(2), stall: +scene._srMeter.stall.toFixed(1), given: scene._srMeter.given, run: +scene._srMeter.run.toFixed(1) } : null,
          water: +(scene._srWater || 0).toFixed(2), wade: scene._srWadeK ? scene._srWadeK() : 1, bubbles: (scene._srBubbles || []).filter((q) => !q.gone).length, caught3: scene._srCaught3 || 0,
          stickers: Object.keys(scene._srStickers).filter((q) => scene._srStickers[q]), spotKind: scene._srSpot ? scene._srSpot.kind || 'lens' : null, bottleKind: [...(scene._srBottleKind || [])],
          lvl: scene._srLvN, layer: scene._srKab.layer, carbons: scene._srCarb, nadh: scene._srNad ? scene._srNad.n : 0, hPending: scene._srDam ? scene._srDam.balls.filter((q) => q.st !== 'done').length : 0, spun: scene._srDam ? scene._srDam.spun : 0, shown: scene._srShownPurse, o2: scene._srO2 ? { n: +scene._srO2.n.toFixed(2), backed: scene._srO2.backed, backups: scene._srO2.backups } : null, backedLand: scene._srBacked || 0, co2: scene._srCO2 ? scene._srCO2.n : 0, lotus: !!scene._srLotusFound, autoFail: scene._srAuto ? scene._srAuto.fail || null : scene._srAutoFail || null,
        };
      },
      step(ms) { tick(Math.round(ms / (1000 / 60))); if (scene._ctx) scene._draw(scene._ctx); return api.state(); },
      hold(key, ms) { scene._srVirt.held.add(key); if (key === 'jump') scene._srVirt.edges.add('jump'); tick(Math.round(ms / (1000 / 60))); scene._srVirt.held.delete(key); if (scene._ctx) scene._draw(scene._ctx); return api.state(); },
      dropTo(id) { return runAuto([{ do: 'to', id }], 15000); },
      route(ids) { const from = scene._srKab.ground; const list = ids[0] === from ? ids.slice(1) : ids; return runAuto(list.map((id) => ({ do: 'to', id })), 120000); },
      setReduced(b) { setReduced(b); scene._srReduced = reducedMotion(); scene._srFeel.reduced = scene._srReduced; return scene._srReduced; },
      // extras for the harness
      fold(guess) { scene._srFoldAll(guess); },
      foldOne() { scene._srNoCtl = true; scene._srFold(); scene._srNoCtl = false; if (scene._ctx) scene._draw(scene._ctx); return scene._srCard; },
      pick(i) { scene._srNoCtl = true; scene._srPick(i); scene._srNoCtl = false; },
      notebook() { return JSON.parse(JSON.stringify(scene._srNotebook)); },
      demo(name) { scene._srDemo(name); },
      layout(m) { scene._srForce = m || null; scene._srRefit(); if (scene._ctx) scene._draw(scene._ctx); return scene._srL.mode; },
      // touch(false) = the keyboard words even on a touch screen; touch(true) = as after a first touch
      touch(v = true) { scene._srTouchSeen = !!v; scene._srCoarseForce = v ? null : false; scene._srLayout(); if (scene._ctx) scene._draw(scene._ctx); },
      /** Force the (pointer: coarse) answer: true = a phone or tablet, false = a mouse, null = the real one. */
      coarse(v = true) { scene._srCoarseForce = v == null ? null : !!v; scene._srLayout(); if (scene._ctx) scene._draw(scene._ctx); return scene._srInputKind(); },
      /** The controls state: what a learner is being told right now. */
      teach() { return { input: scene._srInputKind(), keys: scene._srKeysUI(), touchUI: scene._srTouchUI(), card: scene._srCardOpen ? scene._srCard : null, help: !!scene._srMenu.help, padOn: scene._srPadOn(), seen: { ...scene._srCtlSeen } }; },
      /** Forget the How-to-play cards so they show again. */
      unteach() { scene._srCtlSeen = {}; return api.teach(); },
      /** Open the due How-to-play card now (as when a level starts). */
      ctlCard() { scene._srStory.cut = null; scene._srCtlOpen(); tick(60); if (scene._ctx) scene._draw(scene._ctx); return api.teach(); },
      /** Open the pause menu's Controls card (true) or close it. */
      help(v = true) { if (v) { if (!scene._srPaused) scene._srSetPaused(true); scene._srMenu.help = { age: 0 }; } else scene._srMenu.help = null; tick(60); if (scene._ctx) scene._draw(scene._ctx); return api.teach(); },
      pause(v) { scene._srSetPaused(!!v); if (scene._ctx) scene._draw(scene._ctx); },
      toEnd(ms = 6000) { let n = 0; while (!scene._srPhase.is('end') && n < 1200) { tick(1); n++; } tick(Math.round(ms / (1000 / 60))); if (scene._ctx) scene._draw(scene._ctx); return api.state(); },
      routes() { return JSON.parse(JSON.stringify(scene._srLv.routes)); },
      // P-131: Ajji's hints (read-only; tests drive asks by real keys and taps)
      hints() {
        const H = scene._srHint, S = scene._srSay, b = scene._srHintBtn;
        if (!H) return null;
        return {
          tier: { ...H.tier, jam: scene._srHintKeep ? scene._srHintKeep.jam : 0 }, log: (H.log || []).map((q) => ({ ...q })),
          want: Object.keys(H.want || {}), on: Object.keys(H.on).filter((id) => H.on[id] != null), t: +scene._srT.toFixed(2),
          say: S && scene._srT <= S.until ? { who: S.who, text: S.text } : null, btn: b ? { x: b.x, y: b.y, r: b.r, hit: b.hit, css: scene._srCss } : null,
          heroBot: scene._srHeroBot, sayBot: scene._srSayBot, sayBox: scene._srSayBox || null, hero: scene._srHero ? { ...scene._srHero } : null,
        };
      },
      // story + levels (P-126)
      story(id) { scene._srPlayStory(id, { first: !scene._srSeen.has(id) }); tick(1); if (scene._ctx) scene._draw(scene._ctx); return api.storyState(); },
      storyState() { const S = scene._srStory; return { active: S.active, id: S.active ? S.id : null, panel: S.active ? S.i : null, n: S.active ? S.cut.panels.length : 0, pAge: +S.pAge.toFixed(2), seen: [...scene._srSeen], skipIn: { ...scene._srSkipIn }, cardKind: scene._srCardOpen ? scene._srCard : null, lvl: scene._srLvN, phase: scene._srPhase.name, paused: scene._srPaused, unlocked: { ...scene._srUnlocked } }; },
      storyAt(i, ms = 1500) { const S = scene._srStory; while (S.active && S.i < i) S.next(); S.pAge = 0; for (let k = 0; k <= S.i; k++) S.ages[k] = 3; S.ages[S.i] = 0; tick(Math.round(ms / (1000 / 60))); if (scene._ctx) scene._draw(scene._ctx); return api.storyState(); },
      unlock(n) { scene._srUnlocked[n] = true; return { ...scene._srUnlocked }; },
      loadLevel(n) { const ok = scene._srLoadLevel(n); tick(1); if (scene._ctx) scene._draw(scene._ctx); return { ok, ...api.storyState() }; },
      nextLevel() { scene._srNextLevel(); tick(1); return api.storyState(); },
      nextChip() { return !!scene._srNextChip(); },
      // P-129: the finale and the ghost record
      finale() { scene._srPlayFinale(); tick(1); if (scene._ctx) scene._draw(scene._ctx); return api.storyState(); },
      ghost() { const g = scene._srGhost; const n = (q) => (q ? { n: q.s.length, hz: q.hz, net: q.net, caught: q.caught, w: q.w } : null); return { rec: scene._srGh ? scene._srGh.s.length : 0, l1: n(g && g.l1), l2: n(g && g.l2), l3: n(g && g.l3) }; },
      replay() { const f = scene._srFin; return f ? { f: +f.f.toFixed(2), tl: +f.tl.toFixed(1), tr: +f.tr.toFixed(1), left: f.left.length, right: f.right.length } : null; },
      getState() { return scene.getState(); },
      setState(st) { scene.setState(st); tick(1); if (scene._ctx) scene._draw(scene._ctx); return api.storyState(); },
      lock() { return scene._srLock.lit.map((q) => q != null); },
      spot() { return { open: !!scene._srSpot, done: scene._srSpotDone, sticker: !!scene._srStickers.lens1 }; },
      closeSpot() { if (scene._srSpot) { scene._srSpot.age = 1; scene._srSpotClose(); } return api.spot(); },
      stickerBoxes() { return ((scene._srEndBoxes && scene._srEndBoxes.stickers) || []).map((b) => ({ ...b })); },
      menuBoxes() { return (scene._srMenu.boxes || []).map((b) => ({ kind: b.kind, n: b.n, id: b.id, locked: b.locked, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) })); },
    };
    this.sfRun = api;
  }
}

/** Particles in world units (KH, y up), seeded; drawn through the camera by the scene. */
class WorldParts {
  constructor(rnd) { this.p = []; this.rnd = rnd; }
  emit(kind, x, y, n = 8, o = {}) {
    const R = this.rnd;
    const cols = o.cols || [o.col];
    for (let i = 0; i < n && this.p.length < 220; i++) {
      const a = (o.dir ?? Math.PI / 2) + (R() - 0.5) * (o.spread ?? (kind === 'sparkle' ? Math.PI * 2 : 2.2));
      const sp = (o.speed || 3) * (0.5 + R() * 0.7);
      this.p.push({
        kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: kind === 'sparkle' ? 0 : -PHYS.g * 0.8,
        life: 0, max: (o.life || 0.5) * (0.6 + R() * 0.8), size: (o.size || 0.05) * (0.7 + R() * 0.6), col: cols[i % cols.length],
      });
    }
  }
  update(dt) {
    for (const q of this.p) {
      q.life += dt; q.vy += q.g * dt;
      if (q.kind === 'sparkle') { q.vx *= Math.exp(-dt * 4); q.vy *= Math.exp(-dt * 4); }
      q.x += q.vx * dt; q.y += q.vy * dt;
    }
    if (this.p.length) this.p = this.p.filter((q) => q.life < q.max);
  }
  get count() { return this.p.length; }
  clear() { this.p = []; }
}

function approach(v, target, step) { return v < target ? Math.min(target, v + step) : Math.max(target, v - step); }
function inBox(p, b) { return !!b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }
/** Light theme: the deep background is the lighter colour. */
/**
 * A glass touch pad (owner 2026-11-27): translucent disc, soft rim, light glyph, so the world reads
 * through it. Pressed: fuller fill and a small press-in. Uses the Button's place, r and pressed only.
 */
function drawPadButton(ctx, c, b, glyphName, o = {}) {
  if (!b.visible) return;
  const lt = isLight(c);
  // dark theme: smoked glass, light glyph; light theme: frosted glass, dark glyph
  const glass = lt ? c.bgSurface : c.bgDeep, ink = lt ? c.label : c.label, rim = lt ? c.label : c.label;
  const r = b.r * (b.pressed ? 0.94 : 1);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = o.primary ? alpha(c.accent, b.pressed ? 0.8 : (lt ? 0.66 : 0.45)) : alpha(glass, b.pressed ? 0.75 : (lt ? 0.55 : 0.32));
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.strokeStyle = o.primary ? alpha(lt ? darken(c.accent, 0.2) : lighten(c.accent, 0.35), 0.8) : alpha(rim, b.pressed ? 0.6 : (lt ? 0.22 : 0.45));
  ctx.stroke();
  // a thin top sheen, like a lens
  ctx.beginPath(); ctx.arc(0, 0, r * 0.8, Math.PI * 1.15, Math.PI * 1.85);
  ctx.lineWidth = Math.max(1.5, r * 0.05); ctx.lineCap = 'round';
  ctx.strokeStyle = alpha(lt ? c.bgSurface : c.label, lt ? 0.7 : 0.28); ctx.stroke();
  const gcol = o.primary ? (lt ? c.bgSurface : c.label) : ink;
  drawGlyph(ctx, c, glyphName, 0, 0, r * 0.5, alpha(gcol, lt && !o.primary ? 0.78 : 0.92));
  ctx.restore();
}

function isLight(c) {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(mix(c.bgDeep, c.bgDeep, 0));
  if (!m) return false;
  return (+m[1] + +m[2] + +m[3]) / 3 > 140;
}
