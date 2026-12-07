// THE WRECK ROAD — canvas renderer. One 1280x720 frame per shot, drawn
// from the reconciled state in state.js, so the four screenshots agree.
// Blue-white dwarf + black wreck silhouettes + copper-gold work-lights +
// one green garden accent on deep violet-black space — bright and
// legible, a place in one frame, not a chart. No panel, no table, no
// ledger anywhere: the 8 systems live in the thin top strip, the costs
// live ON the arcs, the tow/cut prices live at the wrecks, the log is
// bare lines on the map, and the pinch is printed on the hull.
import { WRECKS, ARGENT, ANCHORS, ARCS, STRUCK_ARC, arcPrice, arcFlown, arcDead, wreckPos } from './argent.js';
import { MOTHER, BAY, flareLabel, flareTarget, bayLit, gardenLit } from './mother.js';
import { CUTAWAY, LADDER, STRAIN_GAUGE } from './eva.js';
import { LEGS, legCost, pinchLine, cutSpec } from './state.js';

export const W = 1280, H = 720;
const FONT = '"ui-monospace", Menlo, Consolas, monospace';
const SERIF = 'Georgia, "Times New Roman", serif';
const ICE = '#eef2ff', COPPER = '#e8a54b', GOLD = '#ffcf7a', GREEN = '#7fe08a', RUST = '#ff9d7a';

// Deterministic stars: the same sky every run.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const stars = (() => {
  const rnd = mulberry32(20261207);
  const out = [];
  for (let i = 0; i < 220; i++) out.push({ x: rnd() * W, y: 50 + rnd() * (H - 50), r: rnd() * 1.5 + 0.4, a: 0.25 + rnd() * 0.6 });
  return out;
})();

function text(ctx, s, x, y, size = 13, color = ICE, bold = false, align = 'left', font = FONT) {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${font}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function shadowText(ctx, s, x, y, size, color, bold, align, font) {
  ctx.save();
  ctx.shadowColor = 'rgba(4,4,16,0.9)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1;
  text(ctx, s, x, y, size, color, bold, align, font);
  ctx.restore();
}
function wrapLines(ctx, s, maxW, size) {
  ctx.font = `${size}px ${FONT}`;
  const words = s.split(' '); const out = []; let line = '';
  for (const wd of words) {
    const t = line ? line + ' ' + wd : wd;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = wd; }
    else line = t;
  }
  if (line) out.push(line);
  return out;
}
function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
}

function bg(ctx, deep = false) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (deep) { g.addColorStop(0, '#160a2e'); g.addColorStop(0.6, '#0d0718'); g.addColorStop(1, '#05030d'); }
  else { g.addColorStop(0, '#1a0f33'); g.addColorStop(0.55, '#120a24'); g.addColorStop(1, '#070412'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (!deep) {
    for (const [x, y, r, c] of [[1080, 620, 300, 'rgba(232,165,75,0.05)'], [620, 120, 260, 'rgba(238,242,255,0.05)'], [200, 560, 240, 'rgba(127,224,138,0.04)']]) {
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  for (const s of stars) {
    ctx.globalAlpha = s.a; ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

// The thin top strip: all 8 systems, values changing across shots, plus
// SITES. The flare clock rides in the strip's left label.
function hudStrip(ctx, st) {
  ctx.fillStyle = 'rgba(12,7,26,0.94)'; ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = 'rgba(232,165,75,0.55)'; ctx.fillRect(0, 46, W, 1);
  text(ctx, 'CAPT. DARIO VENN · SV SHEARS', 16, 29, 12, '#c9b8f0', true);
  const figs = `FUEL ${st.fuel}/${st.fuelMax} · SCRAP ${st.scrap} · OXY ${st.oxygen} · CREW ${st.crew}/${st.crewMax} · HULL ${st.hull}% · DAYS ${st.days} · WRECKS ${st.wrecks}/${st.wrecksMax} · DEPOTS ${st.depots}/${st.depotsMax} · SITES ${st.sites}/${st.sitesMax}`;
  text(ctx, figs, W - 16, 29, 11, GOLD, true, 'right');
}

function titleBlock(ctx) {
  const g = ctx.createLinearGradient(700, 60, 1264, 60);
  g.addColorStop(0, '#ffcf7a'); g.addColorStop(1, '#e8a54b');
  ctx.fillStyle = g;
  ctx.font = '700 46px ' + SERIF; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('THE WRECK ROAD', 1264, 104);
  text(ctx, 'THE MOTHER OF WRECKS', 1264, 130, 15, '#c9b8f0', true, 'right');
}

function frameLabel(ctx, s) {
  ctx.font = `700 13px ${FONT}`;
  const w = ctx.measureText(s).width + 20;
  pill(ctx, 12, 68, w, 24, 'rgba(12,9,26,0.85)');
  ctx.strokeStyle = 'rgba(232,165,75,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(12, 68, w, 24, 8); ctx.stroke();
  text(ctx, s, 22, 85, 13, ICE, true);
}

// ARGENT: the white dwarf, upper-left, dominating the frame.
function drawArgent(ctx) {
  const { x, y, r } = ARGENT;
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.6);
  glow.addColorStop(0, 'rgba(238,242,255,0.55)');
  glow.addColorStop(0.5, 'rgba(200,210,255,0.16)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
  const body = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  body.addColorStop(0, '#ffffff'); body.addColorStop(0.6, '#eef2ff'); body.addColorStop(1, '#b9c4ee');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(238,242,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  // corona spikes
  ctx.strokeStyle = 'rgba(238,242,255,0.5)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const r1 = r + 6, r2 = r + 14 + (i % 3) * 8;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
    ctx.stroke();
  }
  shadowText(ctx, 'ARGENT', x, y + r + 26, 13, ICE, true, 'center');
  text(ctx, 'THE WHITE DWARF', x, y + r + 41, 9, '#9fb8d8', false, 'center');
}

// THE MOTHER OF WRECKS: a colossal dead dreadnought, black silhouette
// across the field's center; her open hangar bay glows copper-gold like
// a mouth — a disc, never a dot.
function drawMother(ctx, st) {
  const m = MOTHER;
  // hull shadow mass
  ctx.fillStyle = '#0a0a12';
  ctx.beginPath();
  ctx.moveTo(m.hullX0, m.hullY0 + 18);
  ctx.lineTo(m.hullX0 + 30, m.hullY0);
  ctx.lineTo(m.hullX1 - 60, m.hullY0);
  ctx.lineTo(m.hullX1, m.hullY0 + 22);
  ctx.lineTo(m.hullX1 - 20, m.hullY1);
  ctx.lineTo(m.hullX0 + 40, m.hullY1);
  ctx.closePath(); ctx.fill();
  // broken spine towers + antennae
  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(520, m.hullY0 - 26, 26, 30);
  ctx.fillRect(730, m.hullY0 - 34, 22, 38);
  ctx.strokeStyle = '#0a0a12'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(560, m.hullY0 - 26); ctx.lineTo(575, m.hullY0 - 62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(700, m.hullY0 - 34); ctx.lineTo(688, m.hullY0 - 70); ctx.stroke();
  // hull edge light
  ctx.strokeStyle = 'rgba(232,165,75,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(m.hullX0 + 30, m.hullY0); ctx.lineTo(m.hullX1 - 60, m.hullY0);
  ctx.stroke();
  // copper work-lights along the hull
  ctx.fillStyle = GOLD;
  for (const [lx, ly] of [[500, 300], [545, 288], [590, 312], [700, 288], [745, 312], [790, 300]]) {
    ctx.beginPath(); ctx.arc(lx, ly, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // the bay: glow, then the disc, then the dark mouth slit
  const lit = bayLit(st);
  const gg = ctx.createRadialGradient(BAY.x, BAY.y, BAY.r * 0.2, BAY.x, BAY.y, BAY.r * 2.4);
  gg.addColorStop(0, lit ? 'rgba(255,207,122,0.6)' : 'rgba(232,165,75,0.12)');
  gg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gg; ctx.fillRect(BAY.x - BAY.r * 2.4, BAY.y - BAY.r * 2.4, BAY.r * 4.8, BAY.r * 4.8);
  const bg2 = ctx.createRadialGradient(BAY.x - BAY.r * 0.3, BAY.y - BAY.r * 0.3, BAY.r * 0.1, BAY.x, BAY.y, BAY.r);
  if (lit) {
    bg2.addColorStop(0, '#fff3d0'); bg2.addColorStop(0.45, '#ffcf7a'); bg2.addColorStop(0.8, '#e8a54b'); bg2.addColorStop(1, '#8a5a1e');
  } else {
    bg2.addColorStop(0, '#5d5348'); bg2.addColorStop(1, '#241d14');
  }
  ctx.fillStyle = bg2;
  ctx.beginPath(); ctx.arc(BAY.x, BAY.y, BAY.r, 0, Math.PI * 2); ctx.fill();
  // the mouth: a dark hangar slit across the disc
  ctx.fillStyle = lit ? 'rgba(20,10,4,0.85)' : 'rgba(10,8,6,0.9)';
  ctx.beginPath(); ctx.ellipse(BAY.x, BAY.y, BAY.r * 0.72, BAY.r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  // hangar ribs: teeth of the bay
  ctx.strokeStyle = lit ? 'rgba(255,243,208,0.9)' : 'rgba(120,100,80,0.6)'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(BAY.x + i * 16, BAY.y - BAY.r * 0.28);
    ctx.lineTo(BAY.x + i * 16, BAY.y + BAY.r * 0.28);
    ctx.stroke();
  }
  ctx.strokeStyle = lit ? 'rgba(255,243,208,0.9)' : 'rgba(120,100,80,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(BAY.x, BAY.y, BAY.r, 0, Math.PI * 2); ctx.stroke();
  shadowText(ctx, 'THE MOTHER OF WRECKS', BAY.x, m.hullY1 + 24, 13, GOLD, true, 'center');
  text(ctx, lit ? 'HER BAY IS OPEN — THE DEPOTS DRINK HER LIGHT' : 'HER BAY IS DARK', BAY.x, m.hullY1 + 40, 9, '#c9b8f0', false, 'center');
}

// One wreck: a black hull silhouette with copper work-lights. HOTHOUSE
// carries the green garden dome; FERROUS is grey and struck; a cut
// HALDANE drifts, tilted and dim, her legs struck through.
function drawWreck(ctx, name, st) {
  const pos = wreckPos(name, st);
  const w = WRECKS[name];
  const x = pos.x, y = pos.y, r = pos.r;
  const drifting = !!pos.drifting;
  const stripped = name === 'FERROUS';
  const garden = name === 'HOTHOUSE';
  const lit = garden && gardenLit(st);
  ctx.save();
  if (drifting) { ctx.translate(x, y); ctx.rotate(0.35); ctx.translate(-x, -y); ctx.globalAlpha = 0.55; }
  // glow halo
  const hg = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2);
  hg.addColorStop(0, stripped ? 'rgba(139,152,168,0.14)' : garden && lit ? 'rgba(127,224,138,0.22)' : 'rgba(232,165,75,0.12)');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg; ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  // hull: a broken elongated hex
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  if (stripped) { g.addColorStop(0, '#6d7b8d'); g.addColorStop(1, '#3a4552'); }
  else { g.addColorStop(0, '#1c1626'); g.addColorStop(0.6, '#0d0a14'); g.addColorStop(1, '#050308'); }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - r * 1.5, y - r * 0.3);
  ctx.lineTo(x - r * 0.6, y - r * 0.75);
  ctx.lineTo(x + r * 0.9, y - r * 0.55);
  ctx.lineTo(x + r * 1.5, y);
  ctx.lineTo(x + r * 0.8, y + r * 0.6);
  ctx.lineTo(x - r * 0.7, y + r * 0.7);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = stripped ? 'rgba(139,152,168,0.6)' : 'rgba(232,165,75,0.45)'; ctx.lineWidth = 1.5;
  ctx.stroke();
  // a broken spar jutting off the hull
  ctx.strokeStyle = stripped ? 'rgba(139,152,168,0.5)' : 'rgba(232,165,75,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + r * 0.9, y - r * 0.4); ctx.lineTo(x + r * 1.9, y - r * 1.1); ctx.stroke();
  // copper work-lights
  if (!stripped) {
    ctx.fillStyle = GOLD;
    for (const [lx, ly] of [[-0.8, -0.2], [-0.1, 0.3], [0.6, -0.1]]) {
      ctx.beginPath(); ctx.arc(x + lx * r, y + ly * r, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // the garden dome on HOTHOUSE: green biolume, the only green in the field
  if (garden) {
    const dg = ctx.createRadialGradient(x, y - r * 0.5, 2, x, y - r * 0.5, r * 1.6);
    dg.addColorStop(0, lit ? 'rgba(127,224,138,0.85)' : 'rgba(90,110,90,0.35)');
    dg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = dg; ctx.fillRect(x - r * 1.6, y - r * 2.1, r * 3.2, r * 3.2);
    ctx.fillStyle = lit ? '#7fe08a' : '#5a6e5a';
    ctx.beginPath(); ctx.arc(x, y - r * 0.5, r * 0.55, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = lit ? 'rgba(127,224,138,0.9)' : 'rgba(120,140,120,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y - r * 0.5, r * 0.55, Math.PI, 0); ctx.stroke();
  }
  if (stripped) {
    // strike through the dead wreck
    ctx.strokeStyle = 'rgba(238,242,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - r - 8, y + r + 6); ctx.lineTo(x + r + 8, y - r - 6); ctx.stroke();
  }
  ctx.restore();
  const labelColor = stripped ? '#8b98a8' : garden && lit ? GREEN : ICE;
  const ly = y + r + 18;
  shadowText(ctx, w.label, x, ly, 13, labelColor, true, 'center');
  text(ctx, drifting ? 'ADRIFT — GONE FOREVER' : w.sub, x, ly + 13, 9, drifting ? RUST : (stripped ? '#6d7b8d' : '#c9a86a'), false, 'center');
  if (drifting) {
    shadowText(ctx, 'HALDANE DRIFTS DARK', x, ly + 30, 10, RUST, true, 'center');
  }
}

// The anchor rings: dashed while empty, lit gold once a wreck sits on
// them as a depot.
function drawAnchors(ctx, st) {
  for (const [key, a] of Object.entries(ANCHORS)) {
    const occupied = (key === 'alpha' && st.towed === 'alpha') || (key === 'beta' && (st.towed === 'beta' || st.towed2));
    const depotNo = key === 'alpha' ? 1 : (st.towed === 'beta' ? 1 : 2);
    ctx.save();
    ctx.strokeStyle = occupied ? GOLD : 'rgba(232,165,75,0.55)';
    ctx.lineWidth = occupied ? 3.5 : 2;
    ctx.setLineDash([8, 6]);
    if (occupied) { ctx.shadowColor = GOLD; ctx.shadowBlur = 14; }
    ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = occupied ? GOLD : 'rgba(232,165,75,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(a.x, a.y, a.r * 0.6, 0, Math.PI * 2); ctx.stroke();
    const lx = a.x + a.r + 8;
    shadowText(ctx, a.label, lx, a.y - 2, 11, occupied ? GOLD : '#c9a86a', true, 'left');
    text(ctx, occupied ? `DEPOT ${depotNo}/2 — LIT BY THE MOTHER` : a.sub, lx, a.y + 14, 9, occupied ? GREEN : '#8a7a5a', false, 'left');
  }
}

// The priced arcs: costs live ON the arcs, never in a table. Flown legs
// burn bright; repriced legs show the old price struck through; the
// cut-only chord is dashed until the CUT opens it; HALDANE's legs are
// struck through after the CUT.
function drawArcs(ctx, st) {
  for (const arc of ARCS) {
    const a = wreckPos(arc.from, st), b = wreckPos(arc.to, st);
    const { cost, base, repriced } = arcPrice(arc, st);
    const flown = arcFlown(arc, st);
    const dead = arcDead(arc, st);
    ctx.save();
    ctx.lineCap = 'round';
    if (dead) ctx.setLineDash([7, 7]);
    ctx.strokeStyle = dead === 'struck' ? 'rgba(139,152,168,0.4)'
      : dead === 'locked' ? 'rgba(139,152,168,0.55)'
      : flown ? 'rgba(238,242,255,0.95)' : 'rgba(232,165,75,0.75)';
    ctx.lineWidth = flown ? 3.5 : 2.5;
    if (flown) { ctx.shadowColor = 'rgba(255,207,122,0.7)'; ctx.shadowBlur = 8; }
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(arc.c[0], arc.c[1], b.x, b.y);
    ctx.stroke();
    ctx.restore();
    if (dead === 'struck') {
      // strike through the dead leg
      const mid = { x: 0.25 * a.x + 0.5 * arc.c[0] + 0.25 * b.x, y: 0.25 * a.y + 0.5 * arc.c[1] + 0.25 * b.y };
      ctx.strokeStyle = 'rgba(255,157,122,0.9)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(mid.x - 22, mid.y + 12); ctx.lineTo(mid.x + 22, mid.y - 12); ctx.stroke();
      continue;
    }
    // price pill on the arc
    const mid = { x: 0.25 * a.x + 0.5 * arc.c[0] + 0.25 * b.x, y: 0.25 * a.y + 0.5 * arc.c[1] + 0.25 * b.y };
    const label = repriced ? `${base} → ${cost}` : `${cost}`;
    ctx.font = `700 13px ${FONT}`;
    const w = ctx.measureText(label).width + 16;
    pill(ctx, mid.x - w / 2, mid.y - 12, w, 22, dead === 'locked' ? 'rgba(40,44,58,0.9)' : 'rgba(12,9,26,0.88)');
    ctx.strokeStyle = repriced ? GREEN : 'rgba(232,165,75,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(mid.x - w / 2, mid.y - 12, w, 22, 8); ctx.stroke();
    text(ctx, label, mid.x, mid.y + 4, 13, repriced ? GREEN : ICE, true, 'center');
    if (dead === 'locked') {
      shadowText(ctx, 'CUT HALDANE TO OPEN', mid.x, mid.y + 32, 10, '#8b98a8', true, 'center');
    }
    if (dead === 'derelict') {
      shadowText(ctx, 'DERELICT LANE — NO CLEAR WAY', mid.x, mid.y + 32, 10, '#8b98a8', true, 'center');
    }
  }
  // FERROUS's dead leg, struck through from shot 1
  const fa = WRECKS[STRUCK_ARC.from], fb = WRECKS[STRUCK_ARC.to];
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(139,152,168,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(fa.x, fa.y);
  ctx.quadraticCurveTo(STRUCK_ARC.c[0], STRUCK_ARC.c[1], fb.x, fb.y);
  ctx.stroke();
  ctx.restore();
  const fm = { x: 0.25 * fa.x + 0.5 * STRUCK_ARC.c[0] + 0.25 * fb.x, y: 0.25 * fa.y + 0.5 * STRUCK_ARC.c[1] + 0.25 * fb.y };
  ctx.strokeStyle = 'rgba(255,157,122,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(fm.x - 18, fm.y + 10); ctx.lineTo(fm.x + 18, fm.y - 10); ctx.stroke();
}

// The Flare front: an orange-red wash over the wreck it is eating, plus
// its label and the clock line.
function drawFlare(ctx, st) {
  const t = flareTarget(st);
  const f = flareLabel(st);
  const fg = ctx.createRadialGradient(t.x, t.y, t.r * 0.4, t.x, t.y, t.r * 3.2);
  fg.addColorStop(0, 'rgba(255,120,60,0.35)');
  fg.addColorStop(0.6, 'rgba(255,80,40,0.14)');
  fg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fg; ctx.fillRect(t.x - t.r * 3.2, t.y - t.r * 3.2, t.r * 6.4, t.r * 6.4);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,120,60,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.arc(t.x, t.y, t.r * 2.1, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
  ctx.restore();
  shadowText(ctx, f.text, 640, 640, 12, '#ffb08a', true, 'center');
  text(ctx, `FLARE IN: DAY ${st.days}`, 640, 656, 10, '#c9a86a', true, 'center');
}

// SV SHEARS: a salvage tug — hull, cutting torch at the bow, tether line
// trailing behind, thrust plume.
export function drawShip(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  // tether line trailing behind
  ctx.strokeStyle = 'rgba(255,207,122,0.7)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-32, 4);
  ctx.quadraticCurveTo(-52, 14, -66, 6);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(-66, 6, 2.5, 0, Math.PI * 2); ctx.fill();
  // thrust plume
  const pg = ctx.createLinearGradient(-34, 0, -62, 0);
  pg.addColorStop(0, 'rgba(255,207,122,0.95)'); pg.addColorStop(0.5, 'rgba(232,165,75,0.6)'); pg.addColorStop(1, 'rgba(232,165,75,0)');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.moveTo(-32, -5); ctx.lineTo(-64, 0); ctx.lineTo(-32, 5); ctx.closePath(); ctx.fill();
  // hull
  ctx.fillStyle = '#eef2ff';
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(18, -9); ctx.lineTo(-22, -9); ctx.lineTo(-32, -4); ctx.lineTo(-32, 4); ctx.lineTo(-22, 9); ctx.lineTo(18, 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COPPER;
  ctx.fillRect(-14, -9, 26, 4);
  // cutting torch at the bow: the claw that cuts hulls
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(48, -6); ctx.lineTo(44, 0); ctx.lineTo(48, 6); ctx.lineTo(34, 0);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(48, 0, 2.5, 0, Math.PI * 2); ctx.fill();
  // windows
  ctx.fillStyle = '#120a24';
  ctx.beginPath(); ctx.arc(8, -3, 2.2, 0, Math.PI * 2); ctx.arc(-2, -3, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// The tow/cut prices live at the wrecks: shown on the scan shot and
// whenever the tug sits at BRACKEN deciding. Small pills above the
// wrecks, clear of the arc price pills.
function drawTowCutPrices(ctx, st) {
  if (st.towed || st.cut) return;
  const tow = 'TOW BRACKEN:  A  ALPHA 6  ·  B  BETA 8 SCRAP';
  ctx.font = `700 11px ${FONT}`;
  const tw = ctx.measureText(tow).width + 16;
  pill(ctx, 520 - tw / 2, 393, tw, 22, 'rgba(12,9,26,0.92)');
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(520 - tw / 2, 393, tw, 22, 8); ctx.stroke();
  text(ctx, tow, 520, 409, 11, GOLD, true, 'center');
  const cut = 'CUT HALDANE:  C  +8 SCRAP';
  const cw = ctx.measureText(cut).width + 16;
  pill(ctx, 660 - cw / 2, 508, cw, 22, 'rgba(12,9,26,0.92)');
  ctx.strokeStyle = RUST; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(660 - cw / 2, 508, cw, 22, 8); ctx.stroke();
  text(ctx, cut, 660, 524, 11, RUST, true, 'center');
}

function logLines(ctx, st, x = 16, y = 588, maxLines = 4) {
  st.log.slice(0, maxLines).forEach((line, i) => {
    shadowText(ctx, line, x, y + i * 19, 12, i === 0 ? ICE : '#c9d8f0', i === 0, 'left');
  });
}

function pinch(ctx, st) {
  const lines = wrapLines(ctx, pinchLine(st), 1060, 13);
  lines.forEach((line, i) => {
    shadowText(ctx, line, W / 2, 676 + i * 17, 13, GOLD, true, 'center');
  });
}

function mapView(ctx, st) {
  drawArgent(ctx);
  drawMother(ctx, st);
  drawArcs(ctx, st);
  drawAnchors(ctx, st);
  for (const name of ['VIGIL', 'CORSAIR', 'BRACKEN', 'HALDANE', 'TALLOW', 'HOTHOUSE', 'EDEN', 'FERROUS']) drawWreck(ctx, name, st);
  drawFlare(ctx, st);
}

// ---- SHOT 1: the cover — the ARGENT field as a place ----
function shotCover(ctx, st) {
  bg(ctx);
  mapView(ctx, st);
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.15);
  hudStrip(ctx, st);
  titleBlock(ctx);
  frameLabel(ctx, 'ARGENT FIELD — SEVEN WRECKS');
  logLines(ctx, st, 16, 588);
  pinch(ctx, st);
}

// ---- SHOT 2: the scan at CORSAIR ----
function shotScan(ctx, st) {
  bg(ctx);
  mapView(ctx, st);
  // scan rings on CORSAIR
  const b = WRECKS.CORSAIR;
  for (let i = 1; i <= 3; i++) {
    ctx.save();
    ctx.strokeStyle = `rgba(232,165,75,${0.85 - i * 0.2})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r + i * 22, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  drawTowCutPrices(ctx, st);
  // the answer plate, top-center — clear of the dwarf, the title, and the rings
  const plate = 'A TANKER ADRIFT — THE NEXT LEG COSTS HALF';
  ctx.font = `700 15px ${FONT}`;
  const pw = ctx.measureText(plate).width + 28;
  pill(ctx, 560 - pw / 2, 60, pw, 30, 'rgba(12,9,26,0.92)');
  ctx.strokeStyle = GREEN; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(560 - pw / 2, 60, pw, 30, 8); ctx.stroke();
  shadowText(ctx, plate, 560, 80, 15, GREEN, true, 'center');
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.15);
  hudStrip(ctx, st);
  titleBlock(ctx);
  frameLabel(ctx, 'ARGENT FIELD — SEVEN WRECKS');
  logLines(ctx, st, 16, 588);
  pinch(ctx, st);
}

// ---- SHOT 3: the EVA cut — the second mode, IN MOTION at HALDANE ----
function shotEva(ctx, st) {
  bg(ctx, true);
  // the hull she is cutting: a dark steel cross-section
  const h = CUTAWAY;
  ctx.fillStyle = '#14101e';
  ctx.fillRect(h.hullX0, h.hullY0, h.hullX1 - h.hullX0, h.hullY1 - h.hullY0);
  ctx.strokeStyle = 'rgba(232,165,75,0.4)'; ctx.lineWidth = 2;
  ctx.strokeRect(h.hullX0, h.hullY0, h.hullX1 - h.hullX0, h.hullY1 - h.hullY0);
  // plate seams + rivets
  ctx.strokeStyle = 'rgba(238,242,255,0.14)'; ctx.lineWidth = 1;
  for (const py of [250, 350, 450]) {
    ctx.beginPath(); ctx.moveTo(h.hullX0, py); ctx.lineTo(h.hullX1, py); ctx.stroke();
  }
  for (const px of [180, 320, 460, 600, 720]) {
    ctx.beginPath(); ctx.moveTo(px, h.hullY0); ctx.lineTo(px, h.hullY1); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(238,242,255,0.25)';
  for (let i = 0; i < 24; i++) {
    const rx = 90 + (i % 8) * 90, ry = 180 + Math.floor(i / 8) * 190;
    ctx.fillRect(rx, ry, 3, 3);
  }
  // the cut point: torch glow + the cut seam
  const cg = ctx.createRadialGradient(h.torch.x, h.torch.y, 4, h.torch.x, h.torch.y, 90);
  cg.addColorStop(0, 'rgba(255,207,122,0.9)'); cg.addColorStop(0.4, 'rgba(255,140,60,0.35)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cg; ctx.fillRect(h.torch.x - 90, h.torch.y - 90, 180, 180);
  ctx.strokeStyle = 'rgba(255,207,122,0.95)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.shadowColor = GOLD; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.moveTo(h.torch.x - 40, h.torch.y - 26); ctx.lineTo(h.torch.x + 30, h.torch.y + 18); ctx.stroke();
  ctx.shadowBlur = 0;
  // torch cone from the tug to the cut
  const tg = ctx.createLinearGradient(h.ship.x + 48, h.ship.y, h.torch.x, h.torch.y);
  tg.addColorStop(0, 'rgba(255,207,122,0.85)'); tg.addColorStop(1, 'rgba(255,207,122,0.1)');
  ctx.strokeStyle = tg; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(h.ship.x + 48, h.ship.y); ctx.lineTo(h.torch.x, h.torch.y); ctx.stroke();
  // sparks flying off the cut
  ctx.fillStyle = '#fff3d0';
  for (const s of h.sparks) {
    ctx.beginPath(); ctx.arc(s.x + s.dx * 6, s.y + s.dy * 6, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,207,122,0.7)';
    ctx.beginPath(); ctx.arc(s.x + s.dx * 11, s.y + s.dy * 11, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d0';
  }
  // the tether line, drifting loose
  ctx.strokeStyle = 'rgba(255,207,122,0.8)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(h.ship.x - 32, h.ship.y + 4);
  ctx.quadraticCurveTo(h.ship.x - 60, h.ship.y + 90, h.ship.x + 40, h.ship.y + 130);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(h.ship.x + 40, h.ship.y + 130, 3, 0, Math.PI * 2); ctx.fill();
  drawShip(ctx, h.ship.x, h.ship.y, 0.3, 1.3);
  // a drifting spar
  const sp = h.spar;
  ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(sp.angle);
  ctx.fillStyle = 'rgba(216,220,235,0.85)';
  ctx.beginPath(); ctx.moveTo(-sp.r, 0); ctx.lineTo(0, -sp.r * 0.7); ctx.lineTo(sp.r, 0); ctx.lineTo(0, sp.r * 0.7); ctx.closePath(); ctx.fill();
  ctx.restore();
  shadowText(ctx, 'A DRIFTING SPAR — CLIP IT AND THE HULL PAYS', sp.x, sp.y - sp.r - 10, 10, '#c9b8f0', true, 'center');
  // cut ladder: descending rings on the right
  for (const ring of LADDER) {
    const done = !!st.eva[ring.wreck];
    const current = st.at === ring.wreck;
    ctx.save();
    ctx.strokeStyle = done ? GREEN : 'rgba(232,165,75,0.55)';
    ctx.lineWidth = current ? 4 : 2.5;
    if (current) { ctx.shadowColor = GOLD; ctx.shadowBlur = 14; }
    ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    text(ctx, ring.wreck, ring.x, ring.y - 4, 13, done ? GREEN : ICE, true, 'center');
    text(ctx, `+${ring.scrap} SCRAP · −${ring.oxygen} OXY`, ring.x, ring.y + ring.r + 14, 9, '#c9a86a', false, 'center');
    if (current) text(ctx, '◀ YOU ARE HERE', ring.x - ring.r - 8, ring.y + 4, 11, GOLD, true, 'right');
    if (ring.clip) text(ctx, 'CLIP COSTS HULL −2', ring.x, ring.y + ring.r + 28, 9, RUST, true, 'center');
  }
  // big HULL-STRAIN gauge
  const pg = STRAIN_GAUGE;
  const spec = cutSpec(st.at) || { strain: 41 };
  ctx.save();
  ctx.strokeStyle = 'rgba(238,242,255,0.25)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(pg.x, pg.y, pg.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = RUST; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(pg.x, pg.y, pg.r, -Math.PI / 2, -Math.PI / 2 + (spec.strain / 100) * Math.PI * 2); ctx.stroke();
  ctx.restore();
  text(ctx, `${spec.strain}%`, pg.x, pg.y + 8, 30, RUST, true, 'center');
  text(ctx, 'HULL-STRAIN', pg.x, pg.y + pg.r + 22, 12, ICE, true, 'center');
  text(ctx, `OXYGEN ${st.oxygen} — BURNING −${spec.oxygen || 8} THIS CUT`, pg.x, pg.y + pg.r + 44, 11, GOLD, true, 'center');
  // inset map: the depot repricing + the Flare AT VIGIL
  const ix = 880, iy = 58, iw = 384, ih = 150;
  pill(ctx, ix, iy, iw, ih, 'rgba(8,7,22,0.88)');
  ctx.strokeStyle = 'rgba(232,165,75,0.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 10); ctx.stroke();
  text(ctx, 'ARGENT — THE FLARE IS AT VIGIL', ix + 14, iy + 20, 11, '#ffb08a', true);
  text(ctx, 'BRACKEN ON ANCHOR ALPHA — DEPOT 1/2', ix + 14, iy + 44, 12, GOLD, true);
  text(ctx, 'L3: 13 -> 9 · L4: 12 -> 8 · L6: 15 -> 11', ix + 14, iy + 66, 11, GREEN, true);
  text(ctx, 'THE MOTHER’S BAY IS LIT — THE DEPOT DRINKS', ix + 14, iy + 88, 11, '#c9b8f0', true);
  // mini wrecks
  const mini = [['VIGIL', 930, 178], ['CORSAIR', 990, 170], ['BRACKEN', 1050, 180], ['HALDANE', 1105, 172], ['TALLOW', 1150, 188], ['HOTHOUSE', 1120, 158], ['EDEN', 1210, 160]];
  for (const [name, mx, my] of mini) {
    const dim = name === 'VIGIL';
    ctx.fillStyle = dim ? '#5d6b7d' : (name === 'HOTHOUSE' ? GREEN : '#eef2ff');
    ctx.beginPath(); ctx.arc(mx, my, name === 'EDEN' ? 9 : 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(232,165,75,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(930, 178); ctx.lineTo(990, 170); ctx.lineTo(1050, 180); ctx.lineTo(1105, 172); ctx.lineTo(1150, 188); ctx.stroke();
  ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(127,224,138,0.8)';
  ctx.beginPath(); ctx.moveTo(1105, 172); ctx.lineTo(1120, 158); ctx.lineTo(1210, 160); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'EVA CUT — HALDANE TANK', 16, 130, 13, ICE, true);
  hudStrip(ctx, st);
  logLines(ctx, st, 16, 600);
  pinch(ctx, st);
}

// ---- SHOT 4: the arrival — EDEN huge, the garden glowing, the Mother's bay open ----
function shotArrival(ctx, st) {
  bg(ctx);
  // the Mother's bay, small in the background left, her light reaching EDEN
  const bx = 300, by = 300, br = 62;
  const bg3 = ctx.createRadialGradient(bx, by, br * 0.2, bx, by, br * 2.4);
  bg3.addColorStop(0, 'rgba(255,207,122,0.6)'); bg3.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg3; ctx.fillRect(bx - br * 2.4, by - br * 2.4, br * 4.8, br * 4.8);
  ctx.fillStyle = '#0a0a12';
  ctx.beginPath(); ctx.ellipse(bx, by, 130, 42, 0, 0, Math.PI * 2); ctx.fill();
  const bayg = ctx.createRadialGradient(bx - 18, by - 18, 6, bx, by, br);
  bayg.addColorStop(0, '#fff3d0'); bayg.addColorStop(0.5, '#ffcf7a'); bayg.addColorStop(1, '#8a5a1e');
  ctx.fillStyle = bayg;
  ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(20,10,4,0.85)';
  ctx.beginPath(); ctx.ellipse(bx, by, br * 0.72, br * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  shadowText(ctx, 'THE MOTHER OF WRECKS', bx, by + br + 24, 12, GOLD, true, 'center');
  text(ctx, 'HER BAY IS OPEN', bx, by + br + 40, 10, '#c9b8f0', false, 'center');
  // her light: a beam from the bay to EDEN
  const beam = ctx.createLinearGradient(bx + br, by, 880, 330);
  beam.addColorStop(0, 'rgba(255,207,122,0.35)'); beam.addColorStop(1, 'rgba(255,207,122,0.02)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(bx + br, by - 26); ctx.lineTo(880, 200); ctx.lineTo(880, 460); ctx.lineTo(bx + br, by + 26);
  ctx.closePath(); ctx.fill();
  // HOTHOUSE garden glowing green in the background
  const hx = 200, hy = 500;
  const hg = ctx.createRadialGradient(hx, hy, 4, hx, hy, 110);
  hg.addColorStop(0, 'rgba(127,224,138,0.5)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg; ctx.fillRect(hx - 110, hy - 110, 220, 220);
  ctx.fillStyle = '#0d0a14';
  ctx.beginPath();
  ctx.moveTo(hx - 60, hy + 10); ctx.lineTo(hx - 30, hy - 26); ctx.lineTo(hx + 30, hy - 26); ctx.lineTo(hx + 60, hy + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = GREEN;
  ctx.beginPath(); ctx.arc(hx, hy - 26, 30, Math.PI, 0); ctx.closePath(); ctx.fill();
  shadowText(ctx, 'HOTHOUSE — THE GARDEN', hx, hy + 34, 12, GREEN, true, 'center');
  text(ctx, 'THE GARDENER CAME ABOARD', hx, hy + 50, 10, '#c9b8f0', false, 'center');
  // BRACKEN on ANCHOR ALPHA, glowing as DEPOT 1
  const ax = 620, ay = 600;
  ctx.save();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.shadowColor = GOLD; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(ax, ay, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#0d0a14';
  ctx.beginPath();
  ctx.moveTo(ax - 34, ay - 8); ctx.lineTo(ax - 14, ay - 18); ctx.lineTo(ax + 20, ay - 14); ctx.lineTo(ax + 34, ay); ctx.lineTo(ax + 18, ay + 14); ctx.lineTo(ax - 16, ay + 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(ax - 8, ay - 4, 2.5, 0, Math.PI * 2); ctx.arc(ax + 8, ay + 4, 2.5, 0, Math.PI * 2); ctx.fill();
  shadowText(ctx, 'BRACKEN — DEPOT 1/2', ax, ay - 44, 11, GOLD, true, 'center');
  // EDEN huge: the last intact ark-ship, lit
  const ex = 880, ey = 330, er = 205;
  const eg = ctx.createRadialGradient(ex - 60, ey - 70, 20, ex, ey, er * 1.5);
  eg.addColorStop(0, 'rgba(255,207,122,0.22)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = eg; ctx.fillRect(ex - er * 1.5, ey - er * 1.5, er * 3, er * 3);
  // ark hull: a long lit ship, not a planet
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(ex - er, ey - 40);
  ctx.lineTo(ex - er * 0.4, ey - 78);
  ctx.lineTo(ex + er * 0.7, ey - 62);
  ctx.lineTo(ex + er, ey);
  ctx.lineTo(ex + er * 0.7, ey + 62);
  ctx.lineTo(ex - er * 0.4, ey + 78);
  ctx.lineTo(ex - er, ey + 40);
  ctx.closePath(); ctx.fill();
  const hullg = ctx.createLinearGradient(ex - er, ey - 78, ex - er, ey + 78);
  hullg.addColorStop(0, 'rgba(255,255,255,0.5)'); hullg.addColorStop(0.5, 'rgba(255,255,255,0.05)'); hullg.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = hullg;
  ctx.beginPath();
  ctx.moveTo(ex - er, ey - 40);
  ctx.lineTo(ex - er * 0.4, ey - 78);
  ctx.lineTo(ex + er * 0.7, ey - 62);
  ctx.lineTo(ex + er, ey);
  ctx.lineTo(ex + er * 0.7, ey + 62);
  ctx.lineTo(ex - er * 0.4, ey + 78);
  ctx.lineTo(ex - er, ey + 40);
  ctx.closePath(); ctx.fill();
  // lit windows in rows
  ctx.fillStyle = '#ffcf7a';
  for (let row = -2; row <= 2; row++) {
    for (let i = 0; i < 9; i++) {
      const wx = ex - er * 0.8 + i * 38, wy = ey + row * 26;
      ctx.fillRect(wx, wy, 10, 5);
    }
  }
  // the ark's ring
  ctx.save();
  ctx.strokeStyle = 'rgba(232,165,75,0.7)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(ex, ey, er * 1.12, 34, -0.12, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  shadowText(ctx, 'EDEN', ex, ey + er + 50, 15, ICE, true, 'center');
  shadowText(ctx, 'THE LAST INTACT ARK-SHIP', ex, ey + er + 68, 11, GOLD, true, 'center');
  // the Flare stopped AT EDEN's hull
  ctx.save();
  ctx.strokeStyle = 'rgba(255,120,60,0.85)'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.arc(ex, ey, er + 26, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.restore();
  shadowText(ctx, 'THE FLARE STOPS AT EDEN’S HULL', ex, ey + er + 90, 12, '#ffb08a', true, 'center');
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.3);
  hudStrip(ctx, st);
  titleBlock(ctx);
  // the headline
  ctx.font = '700 30px ' + SERIF; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d0';
  ctx.shadowColor = 'rgba(255,207,122,0.8)'; ctx.shadowBlur = 16;
  ctx.fillText('EDEN IS HOME', 640, 118);
  ctx.shadowBlur = 0;
  text(ctx, 'THE MOTHER’S BAY IS OPEN', 640, 150, 16, GOLD, true, 'center');
  logLines(ctx, st, 16, 588, 2);
  pinch(ctx, st);
}

export function drawShot(ctx, shot, st) {
  if (shot === 1) shotCover(ctx, st);
  else if (shot === 2) shotScan(ctx, st);
  else if (shot === 3) shotEva(ctx, st);
  else shotArrival(ctx, st);
}
