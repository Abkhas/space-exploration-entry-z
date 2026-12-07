// THE MOTHER OF WRECKS — the face. A colossal dead dreadnought at the
// field's center; her open hangar bay glows copper-gold like a mouth, a
// disc, never a dot. The bay is a mechanic: her light powers the depots
// (a depot only works while her bay is lit — the Flare reaching her
// kills every depot), and the arrival docks EDEN in her light. THE FLARE
// is the front that strips wrecks bare: it took FERROUS before the run,
// closes on VIGIL, is AT VIGIL, and stops at EDEN's hull when she
// arrives — or stands at BRACKEN's drift position on the cut arrival.
import { WRECKS, ARGENT } from './argent.js';

// The dreadnought's hull: a long black silhouette across the field's
// center. BAY is the hangar-bay disc: r=62, 124 px wide at 1280 — a
// disc, never a dot.
export const MOTHER = { x: 640, y: 300, hullX0: 470, hullX1: 815, hullY0: 268, hullY1: 332 };
export const BAY = { x: 640, y: 300, r: 62 };

// Where the Flare front sits on the map, by state.
export function flareLabel(st) {
  if (st.flare === 'ferrous') return { x: 300, y: 360, text: 'THE FLARE TOOK FERROUS' };
  if (st.flare === 'closing') return { x: 300, y: 470, text: 'THE FLARE CLOSES ON VIGIL' };
  if (st.flare === 'vigil') return { x: 300, y: 470, text: 'THE FLARE IS AT VIGIL' };
  if (st.flare === 'bracken') return { x: 820, y: 660, text: 'THE FLARE IS AT BRACKEN' };
  return { x: 1120, y: 300, text: 'THE FLARE STOPS AT EDEN’S HULL' };
}

// The wreck the Flare is eating, by state: FERROUS always; VIGIL once
// the front closes on it and while it is AT it; BRACKEN's drift position
// on the cut path.
export function flareTarget(st) {
  if (st.flare === 'vigil' || st.flare === 'closing') return WRECKS.VIGIL;
  if (st.flare === 'bracken') return { x: 796, y: 632, r: 26 };
  if (st.flare === 'stopped') return WRECKS.EDEN;
  return WRECKS.FERROUS;
}

// The bay is lit while the Flare has not reached the Mother — always in
// this run: the Flare stops at EDEN, never at her. The depots drink her
// light; the log says so on every frame.
export function bayLit(st) {
  return st.flare !== 'mother';
}

// HOTHOUSE's garden dome: the second place-moment. Bright green biolume
// spilling from a cracked dome — the only green in a dead field. The
// dome glows while the garden window is open (DAYS 3–1) and goes dark
// on DAY 0.
export function gardenLit(st) {
  return st.days >= 1;
}

export { ARGENT };
