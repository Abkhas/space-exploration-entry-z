// THE WRECK ROAD — playable loop + deterministic shot mode.
// ?shot=1..4 renders one fixed frame (same state, same frame, every run).
// Without ?shot, the game plays: WASD thrust with drift, 1-9 select a
// leg, ENTER fly the priced leg, SPACE scan, E EVA cut (then 1-2 pick a
// cut ring, ENTER cut, ESC back to the map), A tow to ANCHOR ALPHA,
// B tow to ANCHOR BETA (or HALDANE to BETA for the second depot), C cut
// HALDANE loose, R restart after arrival or loss.
import { stateFor, START, LEGS, flyLeg, scan, eva, tow, cut, cutSpec, flareState } from './state.js';
import { wreck } from './argent.js';
import { drawShot, drawShip, W, H } from './render.js';

const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = W; canvas.height = H;

if (shot >= 1 && shot <= 4) {
  const st = stateFor(shot);
  drawShot(ctx, shot, st);
  status.textContent =
    `THE WRECK ROAD — shot ${shot}: DAY ${st.days}, FUEL ${st.fuel}, SCRAP ${st.scrap}, OXYGEN ${st.oxygen}, CREW ${st.crew}/${st.crewMax}, HULL ${st.hull}%, WRECKS ${st.wrecks}/${st.wrecksMax}, DEPOTS ${st.depots}/${st.depotsMax}, SITES ${st.sites}/${st.sitesMax}, FLARE ${st.flare}.`;
} else {
  play();
}

function play() {
  const start = wreck('VIGIL');
  const st = { ...START, mode: 'map', live: true, x: start.x, y: start.y + 60, vx: 0, vy: 0, sel: 0,
    flare: 'ferrous', cutSel: 0,
    log: ['FERROUS IS STRIPPED BARE. THE FLARE TOOK IT BEFORE DAWN.', 'THE MOTHER’S BAY IS OPEN. THE DEPOTS DRINK HER LIGHT.'] };
  const keys = {};
  addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'Enter') doFly(st);
    if (e.key === ' ') { e.preventDefault(); doScan(st); }
    if (e.key.toLowerCase() === 'e') doEvaMode(st);
    if (e.key.toLowerCase() === 'a') doTow(st, 'alpha');
    if (e.key.toLowerCase() === 'b') doTow(st, 'beta');
    if (e.key.toLowerCase() === 'c') doCut(st);
    if (e.key.toLowerCase() === 'r') doRestart(st);
    if (e.key === 'Escape') { if (st.mode === 'eva') { st.mode = 'map'; st.cutSel = 0; } }
    if (/^[1-9]$/.test(e.key)) {
      if (st.mode === 'eva') st.cutSel = Number(e.key) - 1;
      else st.sel = Number(e.key) - 1;
    }
  });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const acc = 260;
    if (keys['w'] || keys['arrowup']) st.vy -= acc * dt;
    if (keys['s'] || keys['arrowdown']) st.vy += acc * dt;
    if (keys['a'] || keys['arrowleft']) st.vx -= acc * dt;
    if (keys['d'] || keys['arrowright']) st.vx += acc * dt;
    st.vx *= 0.985; st.vy *= 0.985; // drift: thrust fades, motion lingers
    st.x = Math.max(40, Math.min(W - 40, st.x + st.vx * dt));
    st.y = Math.max(60, Math.min(660, st.y + st.vy * dt));
    // the frame follows the mode: map, scan-flash, eva, or arrival.
    // The scan answer is a 2 s flash, NOT a mode: keys stay live through
    // the flash; only the frame changes.
    const showingScan = st.scanUntil && now < st.scanUntil;
    const shotNo = showingScan ? 2 : st.mode === 'eva' ? 3 : (st.mode === 'arrival' || st.mode === 'lost') ? 4 : 1;
    st.flare = flareState(st);
    drawShot(ctx, shotNo, st);
    // staged frames carry their own ship (st.ship); live play draws the
    // ship where the player steered it — never both at once.
    if (!st.ship && st.mode !== 'lost' && st.mode !== 'eva') {
      drawShip(ctx, st.x, st.y, Math.atan2(st.vy, st.vx) || -0.4, 1.15);
    }
    status.textContent = `DAY ${st.days}, FUEL ${st.fuel}, SCRAP ${st.scrap}, OXYGEN ${st.oxygen}, CREW ${st.crew}/${st.crewMax}, HULL ${st.hull}%, WRECKS ${st.wrecks}/${st.wrecksMax}, DEPOTS ${st.depots}/${st.depotsMax}, SITES ${st.sites}/${st.sitesMax}, FLARE ${st.flare}${st.won ? ' — WON, EDEN IS HOME' : ''}${st.lost ? ' — LOST, THE FLARE TOOK EDEN' : ''}.`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function pushLog(st, lines) {
  st.log.push(...lines);
  if (st.log.length > 6) st.log = st.log.slice(-6);
}

function syncFlare(st) {
  st.flare = flareState(st);
}

function doFly(st) {
  if (st.mode === 'arrival' || st.mode === 'lost') return;
  if (st.mode === 'eva') { doEvaPick(st); return; }
  const leg = LEGS[st.sel];
  if (!leg) return;
  const { st: next, log, refused } = flyLeg(st, leg.id);
  Object.assign(st, next);
  syncFlare(st);
  pushLog(st, log);
  if (!refused) {
    const dest = wreck(next.at);
    st.x = dest.x; st.y = dest.y + 60; st.vx = 0; st.vy = 0;
    st.sel = LEGS.findIndex((l) => l.from === next.at && (!l.cutOnly || next.cut));
    if (st.sel < 0) st.sel = 0;
    if (next.won) pushLog(st, [`WON AT FUEL ${next.fuel}/60 — EDEN IS HOME.`]);
  }
}

function doScan(st) {
  if (st.mode !== 'map') return;
  const { st: next, log, found } = scan(st);
  Object.assign(st, next);
  syncFlare(st);
  pushLog(st, log);
  if (found) st.scanUntil = performance.now() + 2000;
}

function doEvaMode(st) {
  if (st.mode !== 'map') return;
  // only where a hull can be cut: CORSAIR, HALDANE
  if (!['CORSAIR', 'HALDANE'].includes(st.at)) {
    pushLog(st, [`NOTHING TO CUT AT ${st.at} — CUT AT CORSAIR OR HALDANE.`]);
    return;
  }
  if (st.eva[st.at]) {
    pushLog(st, [`THE ${st.at} HULL IS ALREADY CUT. THE METAL IS SPENT.`]);
    return;
  }
  st.mode = 'eva'; st.cutSel = 0;
}

const EVA_RINGS = { CORSAIR: ['CORSAIR'], HALDANE: ['HALDANE'] };

function doEvaPick(st) {
  const rings = EVA_RINGS[st.at] || [];
  const target = rings[st.cutSel || 0];
  if (!target) return;
  // eva() guards against mode 'arrival'/'lost' only — but live play IS
  // in eva mode while the cut is picked. Drop to 'map' for the call;
  // the result carries mode 'map' back.
  st.mode = 'map';
  const { st: next, log } = eva(st, target);
  Object.assign(st, next);
  syncFlare(st);
  pushLog(st, log);
  st.mode = 'map'; st.cutSel = 0;
}

function doTow(st, anchor) {
  if (st.mode !== 'map') return;
  const { st: next, log } = tow(st, anchor);
  Object.assign(st, next);
  syncFlare(st);
  pushLog(st, log);
}

function doCut(st) {
  if (st.mode !== 'map') return;
  const { st: next, log } = cut(st);
  Object.assign(st, next);
  syncFlare(st);
  pushLog(st, log);
}

function doRestart(st) {
  if (st.mode !== 'arrival' && st.mode !== 'lost') return;
  const start = wreck('VIGIL');
  Object.assign(st, { ...START, mode: 'map', x: start.x, y: start.y + 60, vx: 0, vy: 0, sel: 0,
    flare: 'ferrous', cutSel: 0, scanUntil: 0,
    log: ['FERROUS IS STRIPPED BARE. THE FLARE TOOK IT BEFORE DAWN.', 'THE MOTHER’S BAY IS OPEN. THE DEPOTS DRINK HER LIGHT.'] });
}
