// ARGENT — the white dwarf, its seven wrecks, and the priced arcs
// between them. One source of truth for every wreck's place on the map,
// so the cover, the scan, the EVA inset and the arrival all agree.
// No DOM here: render.js draws what this file places.
import { LEGS, legCost } from './state.js';

// The white dwarf: upper-left, dominating the frame.
export const ARGENT = { x: 235, y: 165, r: 105 };

// The seven wrecks of the ARGENT field. FERROUS is already stripped bare
// — the Flare took it before the run. EDEN is the destination: the last
// intact ark-ship. HOTHOUSE is the garden wreck.
export const WRECKS = {
  VIGIL:    { x: 150, y: 520, r: 22, label: 'VIGIL', sub: 'START', tint: '#8a7a5a' },
  CORSAIR:  { x: 330, y: 430, r: 24, label: 'CORSAIR', sub: 'SCAN HERE', tint: '#9a8a6a' },
  BRACKEN:  { x: 520, y: 480, r: 26, label: 'BRACKEN', sub: 'TOW OR CUT', tint: '#a89878' },
  HALDANE:  { x: 700, y: 560, r: 28, label: 'HALDANE', sub: 'TANKER', tint: '#b8a888' },
  TALLOW:   { x: 900, y: 520, r: 24, label: 'TALLOW', sub: 'LONG LEG', tint: '#8a7a68' },
  HOTHOUSE: { x: 980, y: 330, r: 26, label: 'HOTHOUSE', sub: 'THE GARDEN', tint: '#7fe08a' },
  EDEN:     { x: 1120, y: 215, r: 40, label: 'EDEN', sub: 'THE ARK', tint: '#e8dcc0' },
  FERROUS:  { x: 180, y: 290, r: 20, label: 'FERROUS', sub: 'STRIPPED', tint: '#5d6b7d' },
};

// The two anchor rings: ALPHA near HALDANE, BETA near TALLOW. The player
// chooses where the towed wreck becomes a depot; the two anchors reprice
// different leg sets and end at different fuel/scrap.
export const ANCHORS = {
  alpha: { x: 790, y: 620, r: 30, label: 'ANCHOR ALPHA', sub: 'L3 · L4 · L6' },
  beta: { x: 1000, y: 590, r: 30, label: 'ANCHOR BETA', sub: 'L4 · L5 · L7 · L8' },
};

// FERROUS's dead leg: struck through from shot 1 — the Flare took it
// before the run, and no leg is priced there.
export const STRUCK_ARC = { from: 'FERROUS', to: 'VIGIL', c: [150, 400] };

// Each leg's arc: a quadratic curve from wreck to wreck, with its price
// printed on the arc itself. The cut-only chord is drawn dashed until
// the CUT opens it; HALDANE's legs are struck through after the CUT.
export const ARCS = [
  { id: 'L1', from: 'VIGIL', to: 'CORSAIR', c: [240, 440] },
  { id: 'L2', from: 'CORSAIR', to: 'BRACKEN', c: [425, 420] },
  { id: 'L3', from: 'BRACKEN', to: 'HALDANE', c: [610, 480] },
  { id: 'L4', from: 'HALDANE', to: 'TALLOW', c: [800, 505] },
  { id: 'L5', from: 'TALLOW', to: 'EDEN', c: [1080, 390] },
  { id: 'L6', from: 'CORSAIR', to: 'HALDANE', c: [500, 630], chord: true, derelict: true },
  { id: 'L7', from: 'HALDANE', to: 'HOTHOUSE', c: [880, 470], chord: true },
  { id: 'L8', from: 'HOTHOUSE', to: 'EDEN', c: [1090, 270], chord: true },
  { id: 'L10', from: 'BRACKEN', to: 'HOTHOUSE', c: [760, 360], chord: true, cutOnly: true },
];

export function wreck(name) { return WRECKS[name]; }

// Midpoint of a quadratic bezier: where the price sits on the arc.
export function arcMid(arc) {
  const a = WRECKS[arc.from], b = WRECKS[arc.to], c = arc.c;
  return { x: 0.25 * a.x + 0.5 * c[0] + 0.25 * b.x, y: 0.25 * a.y + 0.5 * c[1] + 0.25 * b.y };
}

// The price the arc shows on the map: the live cost, or the repriced one
// after the scan / the tow — with the old price struck through. The
// derelict L6 lane is charted (15 -> 11) by the ALPHA depot's light but
// is not a flyable leg (state.js: it would bypass the fork).
export function arcPrice(arc, st) {
  if (arc.derelict) {
    return st.towed === 'alpha'
      ? { cost: 11, base: 15, repriced: true }
      : { cost: 15, base: 15, repriced: false };
  }
  const leg = LEGS.find((l) => l.id === arc.id);
  const cost = legCost(leg, st);
  return { cost, base: leg.base, repriced: cost !== leg.base };
}

// Which legs the ship has already flown (solid bright) vs still to fly.
export function arcFlown(arc, st) {
  if (arc.derelict) return false;
  const leg = LEGS.find((l) => l.id === arc.id);
  return leg.n <= st.leg;
}

// Is this arc dead on the map: HALDANE's legs after the CUT, the
// cut-only chord before the CUT, or the derelict lane (never flyable).
export function arcDead(arc, st) {
  if (arc.derelict) return 'derelict';
  if (arc.cutOnly && !st.cut) return 'locked';
  if (st.cut && (arc.from === 'HALDANE' || arc.to === 'HALDANE')) return 'struck';
  return null;
}

// Where a towed wreck sits: BRACKEN on her anchor ring once towed;
// HALDANE on BETA after the second tow; HALDANE drifting away after
// the CUT (she slides down-right, off her old berth).
export function wreckPos(name, st) {
  const w = WRECKS[name];
  if (name === 'BRACKEN' && st.towed) {
    const a = ANCHORS[st.towed];
    return { x: a.x, y: a.y, r: w.r };
  }
  if (name === 'HALDANE' && st.towed2) {
    const a = ANCHORS.beta;
    return { x: a.x - 52, y: a.y + 8, r: w.r };
  }
  if (name === 'HALDANE' && st.cut) {
    return { x: w.x + 96, y: w.y + 72, r: w.r, drifting: true };
  }
  return { x: w.x, y: w.y, r: w.r };
}
