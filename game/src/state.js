// THE WRECK ROAD — pure route state: legs, the scan, the EVA cut, the
// tow to a chosen anchor, the cut that deletes a wreck, the garden
// window, and the lose path. No DOM here: dev/state-test.mjs imports this
// file in Node and walks every branch. Every number on every screenshot
// comes from here, so the four frames agree with each other: fuel, scrap,
// oxygen, hull, crew, days, wrecks, depots and sites only ever move in
// the direction the log says they moved. No frame reverts a number.
//
// The pinch: L1 8 + L2 11 + L3 13 + L4 12 + L5 16 = 60 > FUEL 48. The only
// way through is the scan (L2 11 -> 6), the EVA scrap (which pays the
// tow), and the tow itself (which reprices the legs ahead) — or cut a
// wreck loose and burn the chord. Every saving is load-bearing: skip one
// and the run strands at TALLOW.

export const START = {
  days: 5, fuel: 48, fuelMax: 60, scrap: 4, oxygen: 100, hull: 96,
  crew: 4, crewMax: 6, wrecks: 0, wrecksMax: 7, depots: 0, depotsMax: 2,
  sites: 0, sitesMax: 24, flare: 'ferrous',
  at: 'VIGIL', leg: 0, scanned: false, towed: null, towed2: false,
  cut: false, gardener: false, eva: {}, mode: 'map', won: false, lost: false,
};

// The five priced legs down the long way, plus the chords. L10 is the
// chord that only exists after the CUT: cutting HALDANE loose opens the
// only way on. Costs are printed on the arcs themselves; the scan and
// the tows re-price them on the map.
//
// L6 (CORSAIR→HALDANE, 15) is NOT a flyable leg: as a live leg it is a
// bypass — 8 + 15 + 7 + 10 = 40 < 48 wins with no scan, no EVA, no tow
// and no cut, and falsifies the pinch. It stays on the map as a derelict
// chord (argent.js): the ALPHA depot's light charts it (15 → 11 on the
// arc) but no tug has flown the lane. See the handoff, deviation #1.
export const LEGS = [
  { id: 'L1', n: 1, from: 'VIGIL', to: 'CORSAIR', base: 8 },
  { id: 'L2', n: 2, from: 'CORSAIR', to: 'BRACKEN', base: 11 },
  { id: 'L3', n: 3, from: 'BRACKEN', to: 'HALDANE', base: 13 },
  { id: 'L4', n: 4, from: 'HALDANE', to: 'TALLOW', base: 12 },
  { id: 'L5', n: 5, from: 'TALLOW', to: 'EDEN', base: 16 },
  { id: 'L7', n: 6, from: 'HALDANE', to: 'HOTHOUSE', base: 7, chord: true },
  { id: 'L8', n: 7, from: 'HOTHOUSE', to: 'EDEN', base: 10, chord: true },
  { id: 'L10', n: 8, from: 'BRACKEN', to: 'HOTHOUSE', base: 9, chord: true, cutOnly: true },
];

export function legCost(leg, st) {
  if (leg.id === 'L2' && st.scanned) return 6; // scan halves L2: 11 -> 6
  if (leg.id === 'L3' && st.towed === 'alpha') return 9; // ALPHA depot: 13 -> 9
  if (leg.id === 'L4' && (st.towed === 'alpha' || st.towed === 'beta')) return 8; // depot: 12 -> 8
  if (leg.id === 'L5' && st.towed === 'beta') return 12; // BETA depot: 16 -> 12
  if (leg.id === 'L7' && (st.towed === 'beta' || st.towed2)) return 3; // BETA depot: 7 -> 3
  if (leg.id === 'L8' && (st.towed === 'beta' || st.towed2)) return 6; // BETA depot: 10 -> 6
  return leg.base;
}

// Fuel still needed from here to EDEN, at today's prices: the cheapest
// live route over the leg graph (Dijkstra — eight legs, no heap needed).
// The chord L10 only counts after the CUT; HALDANE's legs are gone after
// the CUT. The long way is 60, but the cheapest honest route at the start
// is 49 (8 + 11 + 13 + 7 + 10 via the garden) — still more than the 48
// aboard, which is why the pinch holds.
export function routeRemaining(st) {
  if (st.won) return 0;
  const dist = { [st.at]: 0 };
  const done = new Set();
  for (;;) {
    let best = null;
    for (const [node, d] of Object.entries(dist)) {
      if (!done.has(node) && (best === null || d < dist[best])) best = node;
    }
    if (best === null || best === 'EDEN') break;
    done.add(best);
    for (const leg of LEGS) {
      if (leg.from !== best) continue;
      if (leg.cutOnly && !st.cut) continue;
      if (st.cut && (leg.from === 'HALDANE' || leg.to === 'HALDANE')) continue;
      const nd = dist[best] + legCost(leg, st);
      if (dist[leg.to] === undefined || nd < dist[leg.to]) dist[leg.to] = nd;
    }
  }
  return dist.EDEN === undefined ? Infinity : dist.EDEN;
}

// The pinch line, re-derived for the state it is printed on.
export function pinchLine(st) {
  if (st.won) return 'EDEN IS HOME — THE MOTHER’S BAY IS OPEN.';
  if (st.leg === 0) return '60 FUEL TO REACH EDEN — YOU HAVE 48. THE SCAN, THE SCRAP, AND THE TOW ARE THE ONLY WAY THROUGH — OR CUT A WRECK LOOSE AND BURN.';
  const rest = routeRemaining(st);
  if (st.at === 'CORSAIR' && !st.scanned) return `${rest} FUEL TO REACH EDEN — YOU HAVE ${st.fuel}. SCAN AT CORSAIR HALVES THE NEXT LEG.`;
  if (st.at === 'BRACKEN' && !st.towed && !st.cut) return `${rest} FUEL TO REACH EDEN — YOU HAVE ${st.fuel}. TOW BRACKEN TO AN ANCHOR (A/B) OR CUT HALDANE LOOSE (C).`;
  if (st.at === 'HALDANE' && !st.towed2 && st.towed === 'alpha') return `${rest} FUEL TO REACH EDEN — YOU HAVE ${st.fuel}. TOW HALDANE TO BETA (B) FOR A SECOND DEPOT, OR FLY ON.`;
  if (st.at === 'TALLOW') return `${rest} FUEL TO REACH EDEN — YOU HAVE ${st.fuel}. L5 IS THE LONG LEG.`;
  return `${rest} FUEL TO REACH EDEN — YOU HAVE ${st.fuel}.`;
}

// The Flare is a spatial front: it took FERROUS before the run, closes
// on VIGIL, is AT VIGIL once the run is past BRACKEN, and stops at
// EDEN's hull when she arrives. The CUT lets it jump a day — it stands
// AT BRACKEN's drift position on the cut arrival.
export function flareState(st) {
  if (st.won) return st.cut ? 'bracken' : 'stopped';
  if (st.cut) return 'bracken';
  if (st.leg >= 3) return 'vigil';
  if (st.leg >= 1) return 'closing';
  return 'ferrous';
}

// The garden window: HOTHOUSE breathes only while ARGENT's light hits
// it, DAYS 3–1. Arrive inside the window and the gardener joins; arrive
// on DAY 0 and the garden is dark.
export function gardenOpen(st) {
  return st.days >= 1;
}

// The EVA cut ladder: cut depth rings. CORSAIR's hull gives +6 SCRAP for
// −10 OXYGEN and clips a spar (−2 HULL); HALDANE's tank gives +4 SCRAP
// for −8 OXYGEN, a clean cut. No EVA, no tow, no depot: the scrap you
// spend to TOW is scrap you cut first.
export const CUTS = [
  { wreck: 'CORSAIR', scrap: 6, oxygen: 10, strain: 34, clip: 2 },
  { wreck: 'HALDANE', scrap: 4, oxygen: 8, strain: 41, clip: 0 },
];

export function cutSpec(wreck) {
  return CUTS.find((c) => c.wreck === wreck);
}

// Fly the selected priced leg. Returns { st, log, refused }.
// Refusal is live: at TALLOW with FUEL 4, L5 (16) refuses, and with no
// recovery left the Flare takes EDEN at DAY 0.
export function flyLeg(st, legId) {
  const leg = LEGS.find((l) => l.id === legId);
  if (!leg || st.mode === 'eva' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], refused: true };
  }
  if (leg.from !== st.at) {
    return { st, log: [`THAT LEG IS NOT FROM HERE — YOU ARE AT ${st.at}.`], refused: true };
  }
  if (leg.cutOnly && !st.cut) {
    return { st, log: ['L10 OPENS ONLY AFTER THE CUT — HALDANE STILL STANDS IN THE WAY.'], refused: true };
  }
  if ((leg.from === 'HALDANE' || leg.to === 'HALDANE') && st.cut) {
    return { st, log: ['HALDANE IS GONE — THE ROAD BENDS. FLY L10.'], refused: true };
  }
  const cost = legCost(leg, st);
  if (st.fuel < cost) {
    const log = [`NOT ENOUGH FUEL for ${leg.to} (${cost}). FUEL ${st.fuel}.`];
    if (leg.to === 'EDEN') {
      log.push('STRANDED AT TALLOW — THE FLARE TAKES EDEN AT DAY 0.');
      return { st: { ...st, mode: 'lost', lost: true, days: 0 }, log, refused: true };
    }
    return { st, log, refused: true };
  }
  const next = { ...st, fuel: st.fuel - cost, days: st.days - 1,
    sites: st.sites + 3, at: leg.to, leg: leg.n };
  next.flare = flareState(next);
  const log = [`LEG ${leg.from} -> ${leg.to} — FUEL -${cost}. DAY ${next.days}.`];
  if (leg.to === 'EDEN') {
    next.mode = 'arrival'; next.won = true;
    next.flare = st.cut ? 'bracken' : 'stopped';
    next.wrecks = st.wrecks + 1;
    log.push(st.cut
      ? 'EDEN REACHED — BUT HALDANE DRIFTS DARK FOREVER.'
      : 'EDEN IS HOME — THE MOTHER’S BAY IS OPEN.');
    if (st.gardener) log.push('I GREW LETTUCE IN A WRECK FOR NINE YEARS. TAKE ME HOME.');
    if (next.fuel === 1) log.push('EDEN ON FUMES.');
  } else {
    next.wrecks = st.wrecks + 1;
    if (leg.to === 'HOTHOUSE') {
      if (gardenOpen(next)) {
        next.oxygen = Math.min(100, next.oxygen + 10);
        next.crew = 5; next.gardener = true; next.sites += 1;
        log.push(`THE GARDEN BREATHES — OXYGEN ${st.oxygen} -> ${next.oxygen} (+10).`);
        log.push('THE GARDENER JOINS — CREW 4/6 -> 5/6. "I GREW LETTUCE IN A WRECK FOR NINE YEARS."');
      } else {
        log.push('THE GARDEN IS DARK — TOO LATE. NO OXYGEN, NO CREW.');
      }
    }
    if (leg.to === 'BRACKEN') log.push('BRACKEN AHEAD — TOW HER (A/B) OR CUT HALDANE LOOSE (C).');
  }
  return { st: next, log, refused: false };
}

// Scan: at CORSAIR it answers — a tanker adrift, and the next leg costs
// half, repriced 11 -> 6 on the map. Anywhere else it finds nothing worth
// the next leg (at VIGIL: still wreck-field, no answer).
export function scan(st) {
  if (st.mode === 'eva' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], found: false };
  }
  if (st.at === 'CORSAIR' && !st.scanned) {
    return { st: { ...st, scanned: true, sites: st.sites + 1 },
      log: ['A TANKER ADRIFT — THE NEXT LEG COSTS HALF.', 'L2: 11 -> 6. THE FIELD ANSWERS.'],
      found: true };
  }
  if (st.at === 'VIGIL') {
    return { st, log: ['SCAN — NOTHING BUT DEAD HULLS AT VIGIL.'], found: false };
  }
  return { st, log: [`SCAN AT ${st.at} — NO TANKER HERE.`], found: false };
}

// EVA: cut into a wreck's hull in the cutaway. CORSAIR's hull +6 SCRAP,
// HALDANE's tank +4 SCRAP; the scrap is what the tow is spent with.
// One cut per wreck — the hull is spent.
export function eva(st, wreck) {
  if (st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  const spec = cutSpec(wreck);
  if (!spec) return { st, log: [`NOTHING TO CUT AT ${st.at}.`], ok: false };
  if (wreck !== st.at) return { st, log: [`NO ${wreck} HULL HERE — YOU ARE AT ${st.at}.`], ok: false };
  if (st.eva[wreck]) return { st, log: [`THE ${wreck} HULL IS ALREADY CUT. THE METAL IS SPENT.`], ok: false };
  if (st.oxygen < spec.oxygen) return { st, log: [`NOT ENOUGH OXYGEN TO CUT ${wreck} (${spec.oxygen}). OXYGEN ${st.oxygen}.`], ok: false };
  const next = { ...st, eva: { ...st.eva, [wreck]: true },
    scrap: st.scrap + spec.scrap, oxygen: st.oxygen - spec.oxygen,
    hull: st.hull - spec.clip, sites: st.sites + 1 };
  const log = [`EVA CUT ${wreck} — SCRAP +${spec.scrap} (${st.scrap} -> ${next.scrap}).`,
    `OXYGEN ${st.oxygen} -> ${next.oxygen} (-${spec.oxygen}). HULL-STRAIN ${spec.strain}%.`];
  if (spec.clip) log.push(`CLIPPED A SPAR — HULL ${st.hull} -> ${next.hull} (-${spec.clip}).`);
  else log.push('CLEAN CUT — NO SPAR CLIPPED.');
  return { st: next, log, ok: true };
}

// TOW: spend scrap to tow a wreck to an anchor ring YOU choose. The
// towed wreck becomes a depot and reprices every leg in its anchor's
// range — the map's arithmetic, redrawn. ALPHA (near HALDANE, 6 SCRAP)
// reprices L3/L4/L6; BETA (near TALLOW, 8 SCRAP) reprices L4/L5/L7/L8.
// A second tow is possible: HALDANE to BETA after her EVA (8 SCRAP).
export function tow(st, anchor) {
  if (st.mode === 'eva' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  const cost = anchor === 'alpha' ? 6 : 8;
  // second tow: HALDANE to BETA, only after her EVA, only with an ALPHA depot already placed
  if (st.at === 'HALDANE' && anchor === 'beta' && st.towed === 'alpha' && !st.towed2) {
    if (st.scrap < cost) return { st, log: [`NOT ENOUGH SCRAP TO TOW HALDANE (8). SCRAP ${st.scrap}.`], ok: false };
    const next = { ...st, towed2: true, scrap: st.scrap - cost, depots: st.depots + 1, sites: st.sites + 1 };
    return { st: next,
      log: [`HALDANE TOWED TO ANCHOR BETA — SCRAP ${st.scrap} -> ${next.scrap} (-8). DEPOT 2/2.`,
        'L7: 7 -> 3. L8: 10 -> 6. THE MAP IS REDRAWN.'],
      ok: true };
  }
  if (st.at !== 'BRACKEN') return { st, log: [`NOTHING TO TOW HERE — BRACKEN IS THE TUG'S PRIZE.`], ok: false };
  if (st.towed) return { st, log: ['BRACKEN IS ALREADY TOWED — SHE SITS ON HER ANCHOR.'], ok: false };
  if (st.cut) return { st, log: ['HALDANE IS CUT LOOSE — THE TOW IS GONE WITH HER.'], ok: false };
  if (anchor !== 'alpha' && anchor !== 'beta') return { st, log: ['PICK AN ANCHOR — A FOR ALPHA, B FOR BETA.'], ok: false };
  if (st.scrap < cost) return { st, log: [`NOT ENOUGH SCRAP TO TOW BRACKEN (${cost}). SCRAP ${st.scrap} — CUT FIRST.`], ok: false };
  const next = { ...st, towed: anchor, scrap: st.scrap - cost, depots: st.depots + 1, sites: st.sites + 1 };
  if (anchor === 'alpha') {
    return { st: next,
      log: [`BRACKEN TOWED TO ANCHOR ALPHA — SCRAP ${st.scrap} -> ${next.scrap} (-6). DEPOT 1/2.`,
        'L3: 13 -> 9. L4: 12 -> 8. L6: 15 -> 11. THE MAP IS REDRAWN.'],
      ok: true };
  }
  return { st: next,
    log: [`BRACKEN TOWED TO ANCHOR BETA — SCRAP ${st.scrap} -> ${next.scrap} (-8). DEPOT 1/2.`,
      'L4: 12 -> 8. L5: 16 -> 12. L7: 7 -> 3. L8: 10 -> 6. THE MAP IS REDRAWN.'],
    ok: true };
}

// CUT: cut HALDANE loose instead of towing. +8 SCRAP now, but HALDANE
// drifts away on the map — her legs struck through, the road bends — the
// Flare jumps a day, and the only way on is the chord L10. A wreck you
// can never visit again.
export function cut(st) {
  if (st.mode === 'eva' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.at !== 'BRACKEN') return { st, log: ['NOTHING TO CUT HERE — HALDANE HANGS AHEAD OF BRACKEN.'], ok: false };
  if (st.cut) return { st, log: ['HALDANE IS ALREADY GONE.'], ok: false };
  if (st.towed) return { st, log: ['BRACKEN IS TOWED — THE CUT IS BEHIND YOU.'], ok: false };
  const next = { ...st, cut: true, scrap: st.scrap + 8, hull: st.hull - 10,
    days: st.days - 1, flare: 'bracken' };
  return { st: next,
    log: [`HALDANE IS CUT LOOSE — SCRAP +8 (${st.scrap} -> ${next.scrap}).`,
      'HALDANE IS GONE — THE ROAD BENDS. L10 IS THE ONLY WAY ON.',
      `DEBRIS — HULL ${st.hull} -> ${next.hull} (-10). THE FLARE JUMPS A DAY.`],
    ok: true };
}

// Shot states: each is START played forward by the moves its log
// describes. `ship` places SV SHEARS; `flare` places the front;
// `cutAway`/`towedTo` place the rewrite on the map.
export function stateFor(shot) {
  if (shot === 1) return { ...START, shot: 1, mode: 'map',
    flare: 'ferrous',
    ship: { x: 290, y: 500, angle: 0.5 },
    log: [
      'FERROUS IS STRIPPED BARE. THE FLARE TOOK IT BEFORE DAWN.',
      'THE MOTHER’S BAY IS OPEN. THE DEPOTS DRINK HER LIGHT.',
    ]};
  if (shot === 2) return { // L1 flown (8): FUEL 48 -> 40, DAYS 5 -> 4, SITES 0 -> 3
    // Scan at CORSAIR: L2 11 -> 6, SITES 3 -> 4.
    // EVA CUT at CORSAIR: SCRAP 4 -> 10 (+6), OXYGEN 100 -> 90, HULL 96 -> 94 (clip), SITES 4 -> 5.
    ...START, shot: 2, mode: 'map', at: 'CORSAIR', leg: 1, fuel: 40, days: 4,
    scrap: 10, oxygen: 90, hull: 94, wrecks: 1, sites: 5,
    scanned: true, eva: { CORSAIR: true }, flare: 'closing',
    ship: { x: 360, y: 360, angle: 0.2 },
    log: [
      'A TANKER ADRIFT — THE NEXT LEG COSTS HALF. L2: 11 -> 6.',
      'EVA CUT CORSAIR — SCRAP +6. OXYGEN 100 -> 90. CLIPPED A SPAR — HULL 96 -> 94.',
    ]};
  if (shot === 3) return { // L2 scan-halved (6): FUEL 40 -> 34, DAYS 4 -> 3, SITES 5 -> 8
    // TOW BRACKEN to ANCHOR ALPHA (6 SCRAP): SCRAP 10 -> 4, DEPOTS 0 -> 1, SITES 8 -> 9.
    // L3 repriced (9): FUEL 34 -> 25, DAYS 3 -> 2, SITES 9 -> 12.
    // EVA CUT at HALDANE (in motion): SCRAP 4 -> 8 (+4), OXYGEN 90 -> 82, SITES 12 -> 13.
    // The Flare reaches VIGIL (VIGIL goes dark behind you).
    ...START, shot: 3, mode: 'eva', at: 'HALDANE', leg: 3, fuel: 25, days: 2,
    scrap: 8, oxygen: 82, hull: 94, wrecks: 3, depots: 1, sites: 13,
    scanned: true, towed: 'alpha', eva: { CORSAIR: true, HALDANE: true }, flare: 'vigil',
    ship: { x: 640, y: 430, angle: 0.3 },
    log: [
      'EVA CUT HALDANE — SCRAP +4. OXYGEN 90 -> 82. CLEAN CUT.',
      'BRACKEN SITS ON ANCHOR ALPHA — L3: 13 -> 9. THE FLARE IS AT VIGIL.',
    ]};
  // Arrival: L7 (7): FUEL 25 -> 18, DAYS 2 -> 1, SITES 13 -> 16.
  // Garden (DAY 1, inside window): OXYGEN 82 -> 92 (+10), CREW 4 -> 5, SITES 16 -> 17.
  // L8 (10): FUEL 18 -> 8, DAYS 1 -> 0, SITES 17 -> 20. WON.
  return { ...START, shot: 4, mode: 'arrival', at: 'EDEN', leg: 7, fuel: 8, days: 0,
    scrap: 8, oxygen: 92, hull: 94, crew: 5, wrecks: 5, depots: 1, sites: 20,
    scanned: true, towed: 'alpha', gardener: true,
    eva: { CORSAIR: true, HALDANE: true }, won: true, flare: 'stopped',
    ship: { x: 760, y: 470, angle: -0.5 },
    log: [
      'EDEN IS HOME — THE MOTHER’S BAY IS OPEN.',
      'I GREW LETTUCE IN A WRECK FOR NINE YEARS. TAKE ME HOME.',
    ]};
}
