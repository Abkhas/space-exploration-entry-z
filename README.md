# THE WRECK ROAD — The Mother of Wrecks

Captain Dario Venn flies salvage tug SV SHEARS through the wreck-field of
dead ships orbiting the white dwarf ARGENT, to the last intact ark-ship
EDEN before THE FLARE strips the field. Every wreck you CUT loose drifts
away forever and every wreck you TOW becomes a depot that redraws the map,
and at the center of the field waits the Mother of Wrecks, whose open bay
is the only light left.

## The pinch

60 FUEL to reach EDEN — you have 48. The scan, the scrap, and the tow are
the only way through — or cut a wreck loose and burn.

## How to play

- **WASD / arrows** — thrust with drift
- **1–8** — select a leg (the chord L10 opens only after the CUT)
- **ENTER** — fly the priced leg
- **SPACE** — scan (at CORSAIR it halves the next leg, 11 → 6)
- **E** — EVA cut at a wreck (CORSAIR hull +6 SCRAP, HALDANE tank +4
  SCRAP), then **1** pick the cut ring, **ENTER** cut, **ESC** back
- **A** — tow BRACKEN to ANCHOR ALPHA (6 SCRAP: L3 13 → 9, L4 12 → 8,
  L6 15 → 11)
- **B** — tow BRACKEN to ANCHOR BETA (8 SCRAP: L4 12 → 8, L5 16 → 12,
  L7 7 → 3, L8 10 → 6), or tow HALDANE to BETA for a second depot
- **C** — cut HALDANE loose (+8 SCRAP, HULL −10, the Flare jumps a day,
  L10 is the only way on)
- **R** — restart after arrival or loss

The Flare is a spatial front: it took FERROUS before the run, closes on
VIGIL, is AT VIGIL, and stops at EDEN's hull when she arrives — or stands
at BRACKEN's drift position on the cut arrival. HOTHOUSE's garden breathes
only while ARGENT's light hits it (DAYS 3–1): arrive inside the window and
the gardener joins the crew (OXYGEN +10, CREW 4/6 → 5/6). Arrive on DAY 0
and the garden is dark.

No route reaches all 24 sites: the most any win path scores is 21/24
(double-tow). TALLOW's 3 sites are never reachable on a win path — the
TALLOW road reaches TALLOW but skips the garden, and the garden road
skips TALLOW.

## Source layout

- `game/src/state.js` — route math: legs, scan, EVA cut, tow/cut/anchor/
  garden branches, lose path, shot states
- `game/src/argent.js` — ARGENT, the seven wrecks, the priced arcs, the
  anchor rings
- `game/src/mother.js` — the Mother of Wrecks (bay disc + Flare front)
- `game/src/eva.js` — the EVA cutaway: tether, sparks, strain gauge,
  cut ladder
- `game/src/render.js` — canvas renderer: one 1280×720 frame per shot
- `game/src/main.js` — playable loop + deterministic shot mode
