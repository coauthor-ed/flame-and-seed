/**
 * MissingCardsRules - pure science rules, state presets, star scoring,
 * 3-tier Ajji hint state machine, and autopilot specs for "The Missing Cards"
 * (L01-05-06). Imports FlameKit, ShellLadderKit, and MendeleevKit directly
 * (no copied arrays). Node-runnable with the SimTheme stub hook; zero DOM,
 * zero hex, ASCII-only.
 */
import * as FlameKit from '../L01-03-01/FlameKit.js';
import * as ShellLadderKit from '../L01-03-04/ShellLadderKit.js';
import * as MendeleevKit from '../L01-05-01/MendeleevKit.js';

export const STORAGE_KEY = 'coauthor:flame-and-seed:missing-cards:v1';

// -- Kit Extensions (no copied arrays) ----------------------------------------

/**
 * Atomic numbers (Z) for every card in MendeleevKit.DECK_CARDS plus Ga (31).
 * MendeleevKit.DECK_CARDS has no Z field; we extend cleanly here.
 */
export const PROTON_MAP = {
  H: 1, Li: 3, Be: 4, B: 5, C: 6, N: 7, O: 8, F: 9,
  Na: 11, Mg: 12, Al: 13, Si: 14, P: 15, S: 16, Cl: 17,
  K: 19, Ca: 20, Cu: 29, Ga: 31, As: 33, Se: 34, Br: 35,
  Rb: 37, Sr: 38, Ag: 47, Te: 52, I: 53,
};

const SYM_BY_Z = Object.fromEntries(Object.entries(PROTON_MAP).map(([sym, z]) => [z, sym]));

export const EXTENDED_DECK = MendeleevKit.DECK_CARDS.map((card) => ({
  ...card,
  massNum: Number(card.mass),
  Z: PROTON_MAP[card.sym],
}));

const AL_GAP = MendeleevKit.gapById('al');

export const GALLIUM_DATA = {
  predMass: AL_GAP.pred,
  predDensity: 5.9,
  predOxide: 'X2O3',
  predMetal: true,
  mass: 69.72,
  density: 5.91,
  mpC: 29.76,
  oxide: 'X2O3',
  metal: true,
  yearPred: 1871,
  yearFound: AL_GAP.year,
  col: AL_GAP.col,
  row: AL_GAP.row,
  sym: AL_GAP.sym,
  name: 'gallium',
  ekaName: AL_GAP.name,
  massRange: [64, 74],
  bodyTempC: 37,
};

/**
 * ShellLadderKit.ELEMENTS extended cleanly with calcium (missing in kit).
 * 2.012 eV -> 616 nm (brick red), 2.934 eV -> 423 nm (violet) via EV_NM = 1240.
 */
export const LADDER_ELEMENTS = {
  ...ShellLadderKit.ELEMENTS,
  calcium: {
    key: 'calcium',
    name: 'calcium',
    sym: 'Ca',
    flame: 's8',
    flameText: FlameKit.colourWord('calcium'),
    rungs: [0, 2.012, 2.934],
    band: 0,
  },
};

export const FLAME_SAMPLES = ['sodium', 'potassium', 'calcium', 'copper'];

const TARGET_RUNG_IDX = {
  sodium: 1,
  potassium: 2,
  calcium: 1,
  copper: 2,
};

function deckCard(sym) {
  return EXTENDED_DECK.find((c) => c.sym === sym);
}

/** Exactly 9 missing cards in Ajji's wall table frame. Ge (3,3) is NOT included. */
export const MISSING_NINE = [
  { slot: 1, sym: 'H', act: 1, stampKind: 'split-pop' },
  { slot: 2, sym: 'O', act: 1, stampKind: 'split-relight' },
  { slot: 3, sym: 'Na', act: 2, stampKind: 'flame-yellow' },
  { slot: 4, sym: 'K', act: 2, stampKind: 'flame-lilac' },
  { slot: 5, sym: 'Ca', act: 2, stampKind: 'flame-brick-red' },
  { slot: 6, sym: 'Cu', act: 2, stampKind: 'flame-blue-green' },
  { slot: 7, sym: 'Te', act: 3, stampKind: 'dings-52' },
  { slot: 8, sym: 'I', act: 3, stampKind: 'dings-53' },
  { slot: 9, sym: 'Ga', act: 3, stampKind: 'table-melt' },
].map((entry) => {
  if (entry.sym === 'Ga') {
    return {
      ...entry,
      name: GALLIUM_DATA.name,
      col: GALLIUM_DATA.col,
      row: GALLIUM_DATA.row,
      mass: GALLIUM_DATA.mass,
      Z: PROTON_MAP.Ga,
    };
  }
  const d = deckCard(entry.sym);
  return {
    ...entry,
    name: d.name,
    col: d.col,
    row: d.row,
    mass: d.massNum,
    Z: d.Z,
  };
});

export const MISSING_BY_SYM = Object.fromEntries(MISSING_NINE.map((m) => [m.sym, m]));
export const MISSING_BY_ACT = {
  1: MISSING_NINE.filter((m) => m.act === 1).map((m) => m.sym),
  2: MISSING_NINE.filter((m) => m.act === 2).map((m) => m.sym),
  3: MISSING_NINE.filter((m) => m.act === 3).map((m) => m.sym),
};

// -- Act 1: Electrolysis & Water Rules ----------------------------------------

/**
 * Conservation-of-atoms tally for Water Dive and Act 1 end card.
 * Always computes lost = 3*nWater - (3*unsplitWater + freeH + freeO + collectedH + collectedO).
 */
export function electrolysisTally({
  nWater,
  unsplitWater = 0,
  freeH = 0,
  freeO = 0,
  collectedH = 0,
  collectedO = 0,
}) {
  const totalAtomsIn = 3 * nWater;
  const totalAtomsNow = 3 * unsplitWater + freeH + freeO + collectedH + collectedO;
  const lost = totalAtomsIn - totalAtomsNow;
  const expectedH = 2 * nWater;
  const expectedO = nWater;
  const countRatio = collectedO > 0 ? collectedH / collectedO : 2;
  const massRatio = collectedH > 0 ? (collectedO * 16) / (collectedH * 1) : 8;
  const complete =
    unsplitWater === 0 &&
    freeH === 0 &&
    freeO === 0 &&
    collectedH === expectedH &&
    collectedO === expectedO &&
    lost === 0;
  return {
    nWater,
    unsplitWater,
    freeH,
    freeO,
    collectedH,
    collectedO,
    totalAtomsIn,
    totalAtomsNow,
    lost,
    expectedH,
    expectedO,
    countRatio,
    massRatio,
    complete,
  };
}

export function evalWaterMethod(method) {
  if (method === 'electrolysis' || method === 'current') {
    return { split: true, substance: 'H + O', newSubstance: true, failReason: null };
  }
  return { split: false, substance: 'H2O', newSubstance: false, failReason: 'sieve_boil' };
}

export function evalLiftTube() {
  return {
    mixture: true,
    popFizzles: true,
    failReason: 'lift_tube',
    message: 'Air got in. A mixture is not an element.',
  };
}

export function evalSplintTest(splintKind, tubeKind) {
  if (splintKind === 'burning' && tubeKind === 'big') {
    return { ok: true, gas: 'H', sym: 'H', result: 'POP', failReason: null };
  }
  if (splintKind === 'glowing' && tubeKind === 'small') {
    return { ok: true, gas: 'O', sym: 'O', result: 'relight', failReason: null };
  }
  return { ok: false, gas: null, sym: null, result: 'none', failReason: 'wrong_splint' };
}

// -- Act 2: Flame Tests & Shell Ladder Physics --------------------------------

export const SHELL_PHYSICS = {
  G: 18.0,
  GROUND_Y: 7.20,
  SPAN_KH: 5.60,
  MAX_EV: ShellLadderKit.LADDER_MAX_EV,
  BOOST_MARGIN: 0.35,
  VX_SHELL2: 1.8,
  VX_SHELL3: 2.6,
  TREAD_S2: { x0: 2.0, x1: 5.2, h: 0.28 },
  TREAD_S3: { x0: 5.4, x1: 8.4, h: 0.28 },
  PAD_GENTLE: { x0: 1.4, x1: 2.8, y: 7.05 },
  PAD_STRONG: { x0: 3.2, x1: 4.6, y: 7.05 },
  HALF_LEDGE: { x: 4.6, y: 5.8 },
  LOCK_GATE: { x0: 8.0, x1: 9.2, y0: 5.6, y1: 7.2 },
};

export function shellY(eV) {
  return +(SHELL_PHYSICS.GROUND_Y - (eV / SHELL_PHYSICS.MAX_EV) * SHELL_PHYSICS.SPAN_KH).toFixed(4);
}

export function boostVy(fromY, toY, margin = SHELL_PHYSICS.BOOST_MARGIN) {
  const dy = Math.max(0, fromY - toY);
  return +(-Math.sqrt(2 * SHELL_PHYSICS.G * (dy + margin))).toFixed(4);
}

export function shellSpec(elKey) {
  const el = LADDER_ELEMENTS[elKey] || LADDER_ELEMENTS.sodium;
  const targetRungIdx = TARGET_RUNG_IDX[el.key] ?? 1;
  const y1 = shellY(el.rungs[1]);
  const y2 = shellY(el.rungs[2]);
  const targetEv = el.rungs[targetRungIdx];
  const targetNm = ShellLadderKit.nmOf(targetEv);
  return {
    key: el.key,
    name: el.name,
    sym: el.sym,
    flame: el.flame,
    rungs: el.rungs,
    y1,
    y2,
    vY1: boostVy(SHELL_PHYSICS.GROUND_Y, y1),
    vY2: boostVy(SHELL_PHYSICS.GROUND_Y, y2),
    targetRungIdx,
    targetEv,
    targetNm,
    colourWord: FlameKit.colourWord(el.key),
  };
}

export function evalFlameTest({ element, loopClean, cobaltOn }) {
  const spec = shellSpec(element);
  const naSpec = shellSpec('sodium');
  if (!loopClean) {
    return {
      shownWord: naSpec.colourWord,
      shownNm: naSpec.targetNm,
      trueWord: spec.colourWord,
      trueNm: spec.targetNm,
      valid: false,
      failReason: 'dirty_loop',
    };
  }
  if (element === 'potassium' && !cobaltOn) {
    return {
      shownWord: naSpec.colourWord,
      shownNm: naSpec.targetNm,
      trueWord: spec.colourWord,
      trueNm: spec.targetNm,
      valid: false,
      failReason: 'yellow_hides_k',
    };
  }
  return {
    shownWord: spec.colourWord,
    shownNm: spec.targetNm,
    trueWord: spec.colourWord,
    trueNm: spec.targetNm,
    valid: true,
    failReason: null,
  };
}

function visibleWordForNm(nm) {
  if (nm < ShellLadderKit.NM_LO) return 'UV';
  if (nm > ShellLadderKit.NM_HI) return 'IR';
  if (nm < 445) return 'violet';
  if (nm < 495) return 'blue';
  if (nm < 545) return 'blue-green';
  if (nm < 583) return 'yellow-green';
  if (nm < 602) return 'yellow';
  return 'red';
}

export function evalShellDrop(element, fromRungIdx, toRungIdx = 0) {
  const spec = shellSpec(element);
  const rungs = spec.rungs;
  if (
    !Number.isInteger(fromRungIdx) ||
    !Number.isInteger(toRungIdx) ||
    fromRungIdx <= 0 ||
    fromRungIdx >= rungs.length ||
    toRungIdx < 0 ||
    fromRungIdx <= toRungIdx
  ) {
    return {
      dE: 0,
      nm: null,
      photon: null,
      inStrip: false,
      colourWord: null,
      matchesTarget: false,
      failReason: 'half_ledge',
    };
  }
  const dE = +(rungs[fromRungIdx] - rungs[toRungIdx]).toFixed(4);
  const nm = ShellLadderKit.nmOf(dE);
  const visible = ShellLadderKit.inStrip(nm);
  const matchesTarget = visible && Math.abs(nm - spec.targetNm) <= 2;
  const colourWord = matchesTarget ? spec.colourWord : visibleWordForNm(nm);
  const failReason = matchesTarget ? null : !visible ? 'off_strip' : 'wrong_colour';
  return {
    dE,
    nm,
    photon: { dE, nm, visible, colourWord },
    inStrip: visible,
    colourWord,
    matchesTarget,
    failReason,
  };
}

// -- Act 3: Proton Sort, Isotope Check & Gallium Prediction -------------------

export function evalTeISort(order) {
  const pair = [deckCard('Te'), deckCard('I')];
  const byMassOrder = [...pair].sort((a, b) => a.massNum - b.massNum).map((c) => c.sym);
  const byProtonOrder = [...pair].sort((a, b) => a.Z - b.Z).map((c) => c.sym);
  const familiesAlign = Array.isArray(order) && order[0] === 'Te' && order[1] === 'I';
  const clashNote = familiesAlign
    ? null
    : 'Mass put iodine under oxygen and tellurium under chlorine. Sort by protons, not by weight.';
  return {
    order: Array.isArray(order) ? [...order] : [],
    byMassOrder,
    byProtonOrder,
    familiesAlign,
    clashNote,
  };
}

export function evalIsotope(Z, N1, N2) {
  const el = SYM_BY_Z[Z] || '?';
  const mass1 = Z + N1;
  const mass2 = Z + N2;
  return {
    sameElement: true,
    el,
    Z,
    mass1,
    mass2,
    diffMass: mass1 !== mass2,
  };
}

export function evalGalliumDials({ mass, metal, oxide }) {
  const m = Number(mass);
  const massOk = Number.isFinite(m) && m >= GALLIUM_DATA.massRange[0] && m <= GALLIUM_DATA.massRange[1];
  const metalOk = metal === true || metal === 'metal';
  const oxideOk = oxide === GALLIUM_DATA.predOxide;
  const ok = massOk && metalOk && oxideOk;
  const errs = [];
  if (!massOk) errs.push('mass near 68 (between 64 and 74)');
  if (!metalOk) errs.push('kind: metal (like Al and In)');
  if (!oxideOk) errs.push('oxide: X2O3 (like Al2O3)');
  const feedback = ok
    ? 'Prediction locked! Now test Ajji\'s real sample.'
    : 'Check neighbours: ' + errs.join('; ') + '.';
  return { ok, massOk, metalOk, oxideOk, feedback };
}

// -- Presets, Scoring, Compare Lines, Try Differently -------------------------

export const PRESETS = {
  1: {
    act: 1,
    preStamped: [],
    nWater: 6,
    kabirX: 2.0,
    inventory: [],
    flags: {
      torchTaken: false,
      pencilsTaken: false,
      sodaTaken: false,
      splintsTaken: false,
      triedSieve: false,
      triedBoil: false,
      leadsIn: false,
      batteryIn: false,
      sodaIn: false,
      diveDone: false,
      hStamped: false,
      oStamped: false,
    },
    testsUsed: 0,
    mistakes: [],
  },
  2: {
    act: 2,
    preStamped: ['H', 'O'],
    samples: [...FLAME_SAMPLES],
    kabirX: 1.8,
    inventory: [],
    flags: {
      loopTaken: false,
      glassTaken: false,
      copperTaken: false,
      loopClean: false,
      cobaltOn: false,
      naStamped: false,
      kStamped: false,
      caStamped: false,
      cuStamped: false,
    },
    testsUsed: 0,
    mistakes: [],
  },
  3: {
    act: 3,
    preStamped: ['H', 'O', 'Na', 'K', 'Ca', 'Cu'],
    kabirX: 2.2,
    inventory: [],
    flags: {
      teTaken: false,
      iTaken: false,
      massTried: false,
      teCounted: false,
      iCounted: false,
      teStamped: false,
      iStamped: false,
      dialsDone: false,
      gaStamped: false,
      isotopeSeen: false,
    },
    testsUsed: 0,
    mistakes: [],
  },
};

export const PAR_TESTS = {
  1: { par3: 5, par2: 7 },
  2: { par3: 6, par2: 9 },
  3: { par3: 5, par2: 8 },
};

export const TRY_DIFFERENTLY = {
  1: {
    lift_tube: 'Keep both tube mouths under water so room air cannot mix in.',
    extra_o: 'Do not chase extra oxygen: water always splits 2 H to 1 O.',
    wrong_splint: 'Burning splint pops hydrogen (big tube); glowing splint relights in oxygen (small tube).',
    sieve_boil: 'Skip the sieve and pot next time: only electric current splits a compound.',
    clean: 'Clean split! Every atom went straight from water into the two tubes.',
  },
  2: {
    dirty_loop: 'Clean the wire loop in vinegar and flame before dipping any sample.',
    yellow_hides_k: 'Place the blue glass in front of the stove before testing low-sodium salt.',
    half_ledge: 'Use the heat pads to land on a glowing shell before dropping.',
    wrong_colour: 'Check the colour strip and drop from the shell that matches the scrap.',
    clean: 'Sharp lab work! Four true flame colours, zero salt mix-ups.',
  },
  3: {
    mass_sort: 'Count protons first: mass swaps tellurium and iodine into the wrong families.',
    dials_off: 'Check the neighbours above (Al), left (Zn), past the next gap (As), and below (In) before locking the dials.',
    clean: 'Sorted by protons and matched Mendeleev\'s empty square!',
  },
};

const MISTAKE_PRIORITY = {
  1: ['lift_tube', 'extra_o', 'wrong_splint', 'sieve_boil'],
  2: ['dirty_loop', 'yellow_hides_k', 'half_ledge', 'wrong_colour'],
  3: ['mass_sort', 'dials_off'],
};

export function tryDifferentlyFor(act, mistakes = []) {
  const table = TRY_DIFFERENTLY[act] || TRY_DIFFERENTLY[1];
  const pri = MISTAKE_PRIORITY[act] || [];
  const set = new Set(Array.isArray(mistakes) ? mistakes : []);
  for (const key of pri) {
    if (set.has(key) && table[key]) return table[key];
  }
  return table.clean;
}

export function compareLineFor(act, summary = {}) {
  if (act === 1) {
    const N = summary.nWater ?? summary.N ?? 6;
    const t = electrolysisTally({
      nWater: N,
      unsplitWater: summary.unsplitWater ?? 0,
      freeH: summary.freeH ?? 0,
      freeO: summary.freeO ?? 0,
      collectedH: summary.collectedH ?? summary.H ?? 2 * N,
      collectedO: summary.collectedO ?? summary.O ?? N,
    });
    return (
      'Water in: ' + t.nWater + ' molecules. Hydrogen out: ' + t.collectedH +
      ' atoms. Oxygen out: ' + t.collectedO + '. Lost: ' + t.lost +
      '. Count ' + t.countRatio + ':1, mass 1:' + t.massRatio + '.'
    );
  }
  if (act === 2) {
    const parts = FLAME_SAMPLES.map((k) => {
      const s = shellSpec(k);
      // K's flame looks lilac (a red line plus a violet one); the drop modelled here is the violet line.
      const word = s.sym === 'K' ? 'violet line' : s.colourWord;
      return s.sym + ' ' + word + ' (' + s.targetNm + ' nm)';
    });
    return 'Same flame, 4 samples, 4 colours: ' + parts.join(', ') + '. The colour came from the atom, not the fire.';
  }
  const te = deckCard('Te');
  const iod = deckCard('I');
  const d = summary.userDials || {};
  const uMass = d.mass ?? summary.uMass ?? GALLIUM_DATA.predMass;
  const uMetal = d.metal === false || d.metal === 'non-metal'
    ? 'non-metal'
    : (summary.uMetal || 'metal');
  const uOxide = d.oxide ?? summary.uOxide ?? GALLIUM_DATA.predOxide;
  return (
    'Protons beat mass: Te (' + te.Z + ' p+, ' + te.mass + ') before I (' +
    iod.Z + ' p+, ' + iod.mass + '). Predicted ' + GALLIUM_DATA.yearPred +
    ': mass about ' + GALLIUM_DATA.predMass + ', density about ' + GALLIUM_DATA.predDensity +
    '. Measured ' + GALLIUM_DATA.yearFound + ' (Ga): ' + GALLIUM_DATA.mass + ', ' +
    GALLIUM_DATA.density + ', melts ' + GALLIUM_DATA.mpC + ' C. Your dials: mass ' +
    uMass + ', ' + uMetal + ', ' + uOxide + '.'
  );
}

export function scoreAct(act, { stampedAll, testsUsed, summary = {} }) {
  const par = PAR_TESTS[act] || { par3: 5, par2: 8 };
  const used = Number.isFinite(testsUsed) ? testsUsed : 0;
  let stars = 0;
  if (stampedAll) {
    if (used <= par.par3) stars = 3;
    else if (used <= par.par2) stars = 2;
    else stars = 1;
  }
  return {
    stars,
    testsUsed: used,
    compareLine: compareLineFor(act, summary),
  };
}

export function defaultSave() {
  return {
    v: 1,
    unlocked: 1,
    seen: [],
    guesses: { pre: null, 1: null, 2: null, 3: null },
    stamped: [],
    best: { 1: null, 2: null, 3: null },
    massSortedSnapshot: null,
    userDials: null,
    isotopeSeen: false,
    level: 1,
  };
}

// -- Ajji's 14-Trigger 3-Tier Hint Engine (P-131) -----------------------------

export const HINTS = [
  {
    id: 'a1_sieve_boil',
    mode: 'room',
    act: 1,
    t1: 'My tea sieve stops leaves, not water molecules.',
    t2: 'Sieve and boiling cannot break a compound apart. You need electric current.',
    t3: 'Pick up the pencils, sharpen them, and take the battery from the torch.',
  },
  {
    id: 'a1_need_leads',
    mode: 'room',
    act: 1,
    t1: 'Blunt pencils write nothing and carry no current.',
    t2: 'The wood covers the graphite inside. Sharpen both pencils first.',
    t3: 'Tap the pencils and use them on the sharpener in your tray.',
  },
  {
    id: 'a1_need_soda',
    mode: 'room',
    act: 1,
    t1: 'Plain water is like curry without salt -- too flat to work.',
    t2: 'Plain water carries almost no current. Add an electrolyte from the shelf.',
    t3: 'Pick up the baking soda on the shelf and use it on the water bowl.',
  },
  {
    id: 'a1_dive_wrong_tube',
    mode: 'dive',
    act: 1,
    t1: 'Do not mix the idli batter and the chutney in one jar.',
    t2: 'H and O each have their own tube. Small H goes to the - side, big O to the + side.',
    t3: 'Carry small H atoms to the - tube on the left and big O atoms to the + tube on the right.',
  },
  {
    id: 'a1_need_splint',
    mode: 'room',
    act: 1,
    t1: 'Two full tubes, and still no stamp on the cards.',
    t2: 'Test each gas with Ajji\'s splints to prove hydrogen and oxygen.',
    t3: 'Use the burning splint on the bigger tube, and the glowing splint on the smaller tube.',
  },
  {
    id: 'a2_dirty_loop',
    mode: 'room',
    act: 2,
    t1: 'If you cook with an unwashed ladle, everything tastes of yesterday\'s dal.',
    t2: 'Salt from Kabir\'s fingers makes the loop flash yellow every time.',
    t3: 'Dip the wire loop in the vinegar bowl, then hold it in the flame until it is clean.',
  },
  {
    id: 'a2_yellow_hides_k',
    mode: 'room',
    act: 2,
    t1: 'Loud sodium is shouting over quiet potassium.',
    t2: 'Yellow light hides potassium\'s soft lilac. Block the yellow light.',
    t3: 'Pick up the blue glass bangle and place it on the stove, then test low-sodium salt.',
  },
  {
    id: 'a2_dive_half',
    mode: 'dive',
    act: 2,
    t1: 'You cannot rest a vessel halfway between two shelves.',
    t2: 'Electrons stand only on fixed shells. Land on a glowing ledge before dropping.',
    t3: 'Use a heat pad on the bottom shell to jump onto a glowing shell, then step off.',
  },
  {
    id: 'a2_dive_wrong_drop',
    mode: 'dive',
    act: 2,
    t1: 'Wrong shelf, wrong spice box.',
    t2: 'A different drop height makes a different colour. Check the colour strip on top.',
    t3: 'Use the other heat pad to reach the other shell and drop back to the bottom.',
  },
  {
    id: 'a3_mass_clash',
    mode: 'room',
    act: 3,
    t1: 'Weight alone will put a coconut in the lemon basket.',
    t2: 'Mass swapped tellurium and iodine into the wrong families. Count their protons.',
    t3: 'Tap the Lens cradles for tellurium and iodine to dive in and count glowing proton pads.',
  },
  {
    id: 'a3_dive_neutrons',
    mode: 'dive',
    act: 3,
    t1: 'Silent guests add weight to the bench, not a new name.',
    t2: 'Grey pads are neutrons -- they add mass only. Bounce the glowing red \'+\' pads.',
    t3: 'Jump onto the glowing red proton pads so each one dings until all protons are counted.',
  },
  {
    id: 'a3_dials_off',
    mode: 'room',
    act: 3,
    t1: 'Look at the elder sister above and the neighbours beside the empty seat.',
    t2: 'Al (27) above is a metal with Al2O3; Zn (65) sits left, As (75) past the next gap, In (115) below.',
    t3: 'Set mass near 68 (64 to 74), choose Metal, and pick X2O3.',
  },
  {
    id: 'a3_need_box',
    mode: 'room',
    act: 3,
    t1: 'A prediction on paper is still only a guess until you test it.',
    t2: 'Ajji unlocked her lab box. Test the real sample inside.',
    t3: 'Walk to Ajji\'s brass lab box on the right and tap it to test eka-aluminium.',
  },
  {
    id: 'idle',
    mode: 'room',
    act: 0,
    t1: 'The mouse already did its work. Now it is our turn.',
    t2: 'Check the glowing items in the room or the objective line on top.',
    t3: 'Walk to a highlighted object and tap it (or press E).',
    // Inside a dive the room advice is wrong: each dive has its own tiers.
    dive: {
      1: {
        t1: 'A water molecule will not come apart just sitting in the bowl.',
        t2: 'Current splits water only in the zones near the pencil tips. Then each atom goes to its own tube.',
        t3: 'Carry a water molecule into a current zone. Then take H atoms to the - tube and O atoms to the + tube.',
      },
      2: {
        t1: 'An electron needs a push of heat to climb, like a ball needs a kick.',
        t2: 'A heat pad lifts the electron to a higher shell. When it drops back down, it gives out a colour.',
        t3: 'Use a heat pad to land on a glowing shell ledge, then step off and drop to the bottom shell.',
      },
      3: {
        t1: 'Every guest who rings the bell gets counted. The quiet ones do not.',
        t2: 'Only the glowing red + pads are protons. Grey pads are neutrons; they add mass only.',
        t3: 'Jump on each glowing red + pad until it dings. The number of protons is the atomic number.',
      },
    },
  },
];

const HINT_BY_ID = Object.fromEntries(HINTS.map((h) => [h.id, h]));

export const HINT_CHECKS = {
  idle: (s) => (s.idleSec ?? 0) >= 10,
  a1_sieve_boil: (s) => {
    const f = s.flags || {};
    return s.act === 1 && !!(f.triedSieve || f.triedBoil) && !f.leadsIn && !f.batteryIn;
  },
  a1_need_leads: (s) => {
    const f = s.flags || {};
    const tm = s.timers || {};
    return s.act === 1 && !!f.hasRawPencils && (tm.rawPencilsSec ?? 0) >= 12;
  },
  a1_need_soda: (s) => {
    const f = s.flags || {};
    const tm = s.timers || {};
    return s.act === 1 && !!f.batteryIn && !!f.leadsIn && !f.sodaIn && (tm.needSodaSec ?? 0) >= 10;
  },
  a1_dive_wrong_tube: (s) => {
    const c = s.counters || {};
    return s.act === 1 && s.mode === 'dive' && (c.wrongTubeDrops ?? 0) >= 2;
  },
  a1_need_splint: (s) => {
    const f = s.flags || {};
    const tm = s.timers || {};
    return s.act === 1 && !!f.diveDone && (!f.hStamped || !f.oStamped) && (tm.needSplintSec ?? 0) >= 12;
  },
  a2_dirty_loop: (s) => {
    const f = s.flags || {};
    const c = s.counters || {};
    return s.act === 2 && !f.loopClean && (c.dirtyLoopFails ?? 0) >= 1;
  },
  a2_yellow_hides_k: (s) => {
    const f = s.flags || {};
    const c = s.counters || {};
    return s.act === 2 && !f.cobaltOn && (c.kWithoutCobaltFails ?? 0) >= 1;
  },
  a2_dive_half: (s) => {
    const c = s.counters || {};
    return s.act === 2 && s.mode === 'dive' && (c.halfJumpFails ?? 0) >= 1;
  },
  a2_dive_wrong_drop: (s) => {
    const c = s.counters || {};
    return s.act === 2 && s.mode === 'dive' && (c.wrongShellDrops ?? 0) >= 1;
  },
  a3_mass_clash: (s) => {
    const f = s.flags || {};
    return s.act === 3 && !!f.massTried && (!f.teCounted || !f.iCounted);
  },
  a3_dive_neutrons: (s) => {
    const c = s.counters || {};
    return s.act === 3 && s.mode === 'dive' && (c.silentNeutronBounces ?? 0) >= 3;
  },
  a3_dials_off: (s) => {
    const f = s.flags || {};
    const c = s.counters || {};
    return s.act === 3 && (c.dialMisses ?? 0) >= 1 && !f.dialsDone;
  },
  a3_need_box: (s) => {
    const f = s.flags || {};
    const tm = s.timers || {};
    return s.act === 3 && !!f.dialsDone && !f.gaStamped && (tm.needBoxSec ?? 0) >= 10;
  },
};

export const HINT_COOLDOWN_S = 15;
export const HINT_ESCALATE_S = 20;

/**
 * Pure P-131 hint state machine.
 * Never returns a hint while modalOpen is true. Unasked cooldown: 15 s.
 * Escalates T1 -> T2 -> T3 on repeat of same trigger, >= 20 s unresolved, or manual ask.
 */
export function nextHint(hintState, hintMem, nowSec, asked = false) {
  if (!hintState || hintState.modalOpen) return null;
  const mem = hintMem || {};
  const lastAt = mem.lastAt ?? -Infinity;

  // Find highest-priority matching trigger (act-specific first, idle last).
  let matchedId = null;
  const mode = hintState.mode === 'dive' ? 'dive' : 'room';
  for (const h of HINTS) {
    if (h.act !== 0 && h.act !== hintState.act) continue;
    // Room hints never fire inside a dive and dive hints never in the room.
    if (h.mode && h.mode !== mode && !(h.id === 'idle' && h.dive?.[hintState.act])) continue;
    const check = HINT_CHECKS[h.id];
    if (check && check(hintState)) {
      matchedId = h.id;
      break;
    }
  }

  if (!asked) {
    if (!matchedId) return null;
    if (nowSec - lastAt < HINT_COOLDOWN_S) return null;
  } else if (!matchedId) {
    matchedId = 'idle';
  }

  const prevTiers = mem.tiers || {};
  const prevShownAt = mem.shownAt || {};
  let tier = 1;
  if (prevShownAt[matchedId] != null) {
    const elapsed = nowSec - prevShownAt[matchedId];
    const prevT = prevTiers[matchedId] || 1;
    if (asked || mem.lastId === matchedId || elapsed >= HINT_ESCALATE_S) {
      tier = Math.min(3, prevT + 1);
    } else {
      tier = prevT;
    }
  }

  mem.lastAt = nowSec;
  mem.lastId = matchedId;
  mem.lastTier = tier;
  mem.tiers = { ...prevTiers, [matchedId]: tier };
  mem.shownAt = { ...prevShownAt, [matchedId]: nowSec };

  let entry = HINT_BY_ID[matchedId];
  if (matchedId === 'idle' && mode === 'dive' && entry.dive?.[hintState.act]) entry = entry.dive[hintState.act];
  return {
    id: matchedId,
    tier,
    text: entry['t' + tier],
    speaker: 'Ajji',
    mood: tier === 1 ? 'default' : tier === 2 ? 'think' : 'explain',
  };
}

// -- Global Teaching Cards & Act Metadata -------------------------------------

export const HONESTY_ROWS = [
  'Atoms are far too small to see; dives show their rules as platforms and pads.',
  'Shell ledges are a simple Bohr picture; real atoms have more ledges, and yellow sodium is one strong drop.',
  'Electrolysis fills gas tubes 2 to 1; equal volume means equal count is a later step.',
  'Safety: Ajji handles the gas stove, burning splints, and gallium. Do any flame or lab activity only with an adult.',
];

export const PRE_PREDICT = {
  id: 'pre',
  title: 'Before we begin',
  question: 'Kabir says he can rewrite the nine cards from memory. What does a card need to be true?',
  options: [
    { id: 'memory', label: 'Writing fast from memory' },
    { id: 'test', label: 'A real test that proves the claim' },
    { id: 'word', label: 'Ajji saying it is okay' },
  ],
};

export const ACT_META = {
  1: {
    act: 1,
    title: 'Act 1: The Kitchen Bowl',
    subtitle: 'Water is not one thing',
    predict: {
      question: 'We send electric current through water with a pinch of baking soda. What comes out in the two tubes?',
      options: [
        { id: 'steam', label: 'Just water steam' },
        { id: 'equal', label: 'Two gases, equal amounts' },
        { id: 'two-to-one', label: 'Two gases, twice as much in one tube' },
      ],
    },
    goalPanels: [
      { kind: 'a1-sieve', caption: 'Sieve / boil: still water' },
      { kind: 'a1-split', caption: 'Current splits water' },
      { kind: 'a1-dive', caption: '2 H for every 1 O' },
      { kind: 'a1-splint', caption: 'TESTED: H and O' },
    ],
  },
  2: {
    act: 2,
    title: 'Act 2: The Flame',
    subtitle: 'Each atom has its own colour',
    predict: {
      question: 'Four different samples go into the exact same blue stove flame. Why do four different colours appear?',
      options: [
        { id: 'hotter', label: 'The stove burns hotter for some' },
        { id: 'atom', label: 'Something inside each kind of atom' },
        { id: 'powder', label: 'The colour of the dry sample' },
      ],
    },
    goalPanels: [
      { kind: 'a2-clean', caption: 'Dip the wire loop in a sample' },
      { kind: 'a2-stove', caption: 'See true flame colour' },
      { kind: 'a2-dive', caption: 'Drop size = colour' },
      { kind: 'a2-cards', caption: 'TESTED: Na, K, Ca, Cu' },
    ],
  },
  3: {
    act: 3,
    title: 'Act 3: The Loft',
    subtitle: 'Proton count, not weight',
    predict: {
      question: 'Tellurium (mass 127.6) is heavier than iodine (mass 126.9), yet tellurium behaves like oxygen and iodine like chlorine. What decides an element\'s place?',
      options: [
        { id: 'mass', label: 'Atomic mass, lightest first' },
        { id: 'protons', label: 'Number of protons' },
        { id: 'neutrons', label: 'Number of neutrons' },
      ],
    },
    goalPanels: [
      { kind: 'a3-clash', caption: 'Mass sort clashes' },
      { kind: 'a3-dive', caption: 'Protons = element; neutrons = isotope' },
      { kind: 'a3-swap', caption: 'TESTED: Te, I' },
      { kind: 'a3-ga', caption: 'TESTED: Ga' },
    ],
  },
};

// -- Seeded PRNG (mulberry32, deterministic) ----------------------------------

export function seeded(seed = 1) {
  let a = seed | 0;
  function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => lo + Math.floor((hi - lo + 1) * next()),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    reseed: (s) => { a = s | 0; },
  };
}

// -- Autopilot Route Specs & Pure Route Simulator (Section 8 Row 19) ----------

export const AUTOPILOT_SPECS = {
  1: {
    main: ['pickup_pencils', 'sharpen_pencils', 'pickup_torch', 'pickup_soda', 'build_splitter', 'water_dive_6', 'pickup_splints', 'splint_burn_big', 'splint_glow_small'],
    tempt: ['try_sieve', 'try_boil', 'pickup_pencils', 'sharpen_pencils', 'pickup_torch', 'pickup_soda', 'build_splitter', 'try_lift_tube', 'water_dive_6', 'pickup_splints', 'splint_burn_big', 'splint_glow_small'],
    fail: ['pickup_pencils', 'sharpen_pencils', 'pickup_torch', 'pickup_soda', 'build_splitter', 'try_lift_tube'],
  },
  2: {
    main: ['pickup_loop', 'clean_loop', 'test_sodium', 'clean_loop', 'pickup_glass', 'clip_glass', 'test_potassium', 'clean_loop', 'test_calcium', 'pickup_copper', 'test_copper'],
    tempt: ['pickup_loop', 'dirty_test_sodium', 'clean_loop', 'test_sodium', 'clean_loop', 'test_potassium_no_glass', 'pickup_glass', 'clip_glass', 'test_potassium', 'clean_loop', 'test_calcium', 'pickup_copper', 'test_copper'],
    fail: ['pickup_loop', 'dirty_test_sodium'],
  },
  3: {
    main: ['pickup_te_i', 'dive_te', 'dive_i', 'place_proton_order', 'set_dials_valid', 'open_ajji_box'],
    tempt: ['pickup_te_i', 'place_mass_order', 'dive_te', 'dive_i', 'place_proton_order', 'set_dials_bad', 'set_dials_valid', 'open_ajji_box'],
    fail: ['pickup_te_i', 'place_mass_order'],
  },
};

/**
 * Pure Node-runnable simulator of AUTOPILOT_SPECS[act][routeName].
 * Used by test-rules.mjs (Section 8 row 19) to verify main/tempt/fail outcomes.
 */
export function simulateRoute(act, routeName) {
  const steps = AUTOPILOT_SPECS[act]?.[routeName];
  if (!steps) return null;
  let testsUsed = 0;
  const mistakes = [];
  const stamped = new Set();
  const causes = [];
  let summary = {};

  if (act === 1) {
    const N = PRESETS[1].nWater;
    for (const st of steps) {
      if (st === 'try_sieve' || st === 'try_boil') {
        const r = evalWaterMethod(st === 'try_sieve' ? 'sieve' : 'boil');
        testsUsed += 1;
        mistakes.push(r.failReason);
        causes.push(r.failReason);
      } else if (st === 'try_lift_tube') {
        const r = evalLiftTube();
        testsUsed += 1;
        mistakes.push(r.failReason);
        causes.push(r.failReason);
      } else if (st === 'water_dive_6') {
        const t = electrolysisTally({ nWater: N, collectedH: 2 * N, collectedO: N });
        if (t.complete) testsUsed += 1;
        summary = t;
      } else if (st === 'splint_burn_big') {
        const r = evalSplintTest('burning', 'big');
        testsUsed += 1;
        if (r.ok) stamped.add(r.sym);
      } else if (st === 'splint_glow_small') {
        const r = evalSplintTest('glowing', 'small');
        testsUsed += 1;
        if (r.ok) stamped.add(r.sym);
      }
    }
  } else if (act === 2) {
    let loopClean = false;
    let cobaltOn = false;
    for (const st of steps) {
      if (st === 'clean_loop') loopClean = true;
      else if (st === 'clip_glass') cobaltOn = true;
      else if (st === 'dirty_test_sodium') {
        const r = evalFlameTest({ element: 'sodium', loopClean: false, cobaltOn });
        testsUsed += 1;
        mistakes.push(r.failReason);
        causes.push(r.failReason);
      } else if (st === 'test_potassium_no_glass') {
        const r = evalFlameTest({ element: 'potassium', loopClean, cobaltOn: false });
        testsUsed += 1;
        mistakes.push(r.failReason);
        causes.push(r.failReason);
      } else if (st.startsWith('test_')) {
        const el = st.slice(5);
        const clean = el === 'copper' ? true : loopClean;
        const f = evalFlameTest({ element: el, loopClean: clean, cobaltOn });
        testsUsed += 1;
        if (f.valid) {
          const spec = shellSpec(el);
          const drop = evalShellDrop(el, spec.targetRungIdx, 0);
          if (drop.matchesTarget) stamped.add(spec.sym);
          if (el !== 'copper') loopClean = false;
        }
      }
    }
  } else if (act === 3) {
    let dials = null;
    for (const st of steps) {
      if (st === 'place_mass_order') {
        const r = evalTeISort(['I', 'Te']);
        testsUsed += 1;
        if (!r.familiesAlign) {
          mistakes.push('mass_sort');
          causes.push('mass_sort');
        }
      } else if (st === 'place_proton_order') {
        const r = evalTeISort(['Te', 'I']);
        testsUsed += 1;
        if (r.familiesAlign) {
          stamped.add('Te');
          stamped.add('I');
        }
      } else if (st === 'set_dials_bad') {
        const r = evalGalliumDials({ mass: 56, metal: false, oxide: 'XO' });
        testsUsed += 1;
        if (!r.ok) {
          mistakes.push('dials_off');
          causes.push('dials_off');
        }
      } else if (st === 'set_dials_valid') {
        dials = { mass: 68, metal: true, oxide: 'X2O3' };
        const r = evalGalliumDials(dials);
        testsUsed += 1;
        if (r.ok) summary.userDials = dials;
      } else if (st === 'open_ajji_box' && dials) {
        testsUsed += 1;
        stamped.add('Ga');
      }
    }
  }

  const req = MISSING_BY_ACT[act] || [];
  const stampedAll = req.every((sym) => stamped.has(sym));
  const scored = scoreAct(act, { stampedAll, testsUsed, summary });
  return {
    act,
    routeName,
    stampedAll,
    stamped: [...stamped],
    testsUsed,
    stars: scored.stars,
    compareLine: scored.compareLine,
    mistakes,
    causes,
    tryDifferently: tryDifferentlyFor(act, mistakes),
  };
}
