// THE EVA CUT — the second mode: the cutaway. SV SHEARS hangs on her
// tether beside the hull she is cutting, torch lit, sparks flying, a
// drifting spar. The cut ladder is descending cut-depth rings (CORSAIR
// hull +6 SCRAP, HALDANE tank +4 SCRAP); the big HULL-STRAIN gauge
// reads the strain of the cut in progress, with a debris check that
// costs HULL −2 when a spar is clipped. One clear job: the geometry of
// the cutaway, so the EVA shot and live EVA play draw the same hull.
import { CUTS } from './state.js';

// The cutaway frame: the hull fills the left two-thirds, open space and
// the tether to the right. The tug hangs at the cut point.
export const CUTAWAY = {
  hullX0: 60, hullY0: 150, hullX1: 780, hullY1: 600,
  ship: { x: 430, y: 330 },
  torch: { x: 560, y: 360 },
  spar: { x: 820, y: 260, r: 26, angle: 0.6 },
  sparks: [
    { x: 560, y: 360, dx: 3.2, dy: -1.4 }, { x: 560, y: 360, dx: 2.6, dy: 1.8 },
    { x: 560, y: 360, dx: 4.1, dy: 0.4 }, { x: 560, y: 360, dx: 1.8, dy: -2.6 },
    { x: 560, y: 360, dx: 3.6, dy: 2.2 }, { x: 560, y: 360, dx: -1.2, dy: 2.8 },
    { x: 560, y: 360, dx: 2.2, dy: -3.1 }, { x: 560, y: 360, dx: 4.4, dy: -0.8 },
  ],
};

// The cut ladder as descending rings down the right side: each ring is a
// cut the tug can make; the cut ones glow, the current one burns.
export const LADDER = CUTS.map((c, i) => ({
  wreck: c.wreck, scrap: c.scrap, oxygen: c.oxygen, strain: c.strain, clip: c.clip,
  x: 1120, y: 250 + i * 110, r: 38,
}));

// The big HULL-STRAIN gauge: a ring gauge on the left of the cutaway.
export const STRAIN_GAUGE = { x: 170, y: 340, r: 78 };

// Which wrecks are cuttable from the wreck the tug is at.
export function cuttableAt(at) {
  return CUTS.filter((c) => c.wreck === at).map((c) => c.wreck);
}

// HULL-STRAIN at a cut, and whether the debris check bites (strain
// >= 30% with a clip rung: the CORSAIR hull clips a spar).
export function strainFor(wreck) {
  const c = CUTS.find((d) => d.wreck === wreck);
  if (!c) return { strain: 0, clip: false };
  return { strain: c.strain, clip: c.clip > 0 };
}
