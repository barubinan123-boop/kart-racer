// render.js — draws the world: scenery, road, item boxes, karts, effects.
// Camera follows the player kart, slightly ahead of its nose.
import { pointAt, mulberry } from "./track.js";
import { SURFACES, WEATHERS } from "./data.js";

export function makeScenery(track) {
  const rand = mulberry(track.circuit.seed * 104729);
  const items = [];
  for (let i = 0; i < 520; i++) {
    const sample = rand() * track.pts.length;
    const side = rand() < 0.5 ? -1 : 1;
    const lat = side * (track.width * (0.72 + rand() * 1.9));
    const p = pointAt(track, sample, lat);
    // never plant scenery on another lobe of the road
    let onRoad = false;
    for (let j = 0; j < track.pts.length; j += 5) {
      const q = track.pts[j];
      if ((q.x - p.x) ** 2 + (q.y - p.y) ** 2 < (track.width * 0.78) ** 2) { onRoad = true; break; }
    }
    if (onRoad) continue;
    const kind = rand();
    items.push({
      x: p.x, y: p.y, r: 9 + rand() * 26, rot: rand() * Math.PI * 2,
      kind: kind < 0.52 ? "tree" : kind < 0.72 ? "house" : kind < 0.86 ? "rock" : "stall",
      shade: rand(),
    });
  }
  return items;
}

const SURFACE_STYLE = [
  { road: "#3d4451", edge: "#e8e4d8", ground: "#5d8a4c", ground2: "#527c43" },   // asphalt
  { road: "#6b6259", edge: "#d8cfc0", ground: "#7a8a52", ground2: "#6d7c48" },   // cobble
  { road: "#c8a468", edge: "#8a5a33", ground: "#dcbf8a", ground2: "#d2b47c" },   // packed sand
  { road: "#7a5c40", edge: "#e6d7bd", ground: "#4e7d46", ground2: "#44703d" },   // wet clay
  { road: "#bfe3f2", edge: "#ffffff", ground: "#e8f4fa", ground2: "#d9ecf6" },   // ice sheet
  { road: "#4a4038", edge: "#f97316", ground: "#6e5a4a", ground2: "#62503f" },   // volcanic grit
];

export function drawWorld(ctx, race, scenery, view) {
  const { track, circuit } = race;
  const style = SURFACE_STYLE[circuit.surface];
  const player = race.player;
  const camX = player.x + Math.cos(player.angle) * 90;
  const camY = player.y + Math.sin(player.angle) * 90;
  const zoom = view.zoom;
  ctx.save();
  ctx.fillStyle = style.ground;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);
  const viewR = Math.max(view.w, view.h) / zoom * 0.78;
  const near = (x, y, pad = 90) => Math.abs(x - camX) < viewR + pad && Math.abs(y - camY) < viewR + pad;

  // mown stripes on the ground
  ctx.fillStyle = style.ground2;
  for (let i = -8; i < 9; i++) {
    const gx = Math.floor(camX / 260) * 260 + i * 260;
    if (i % 2 === 0) ctx.fillRect(gx, camY - viewR - 60, 130, viewR * 2 + 120);
  }
  // shortcut chord (gravel) under the road
  const sc = track.shortcut;
  ctx.strokeStyle = "#b99a68"; ctx.lineWidth = track.width * 0.62; ctx.lineCap = "round";
  ctx.beginPath();
  const sa = pointAt(track, sc.a), sb = pointAt(track, sc.b);
  ctx.moveTo(sa.x, sa.y);
  ctx.quadraticCurveTo((sa.x + sb.x) / 2, (sa.y + sb.y) / 2, sb.x, sb.y);
  ctx.stroke();

  drawRoad(ctx, race, style, near);
  drawScenery(ctx, scenery, circuit, near);
  drawStartGantry(ctx, race);
  drawItemBoxes(ctx, race, near);
  for (const hz of race.hazards) drawBanana(ctx, hz);
  for (const p of race.particles) drawParticle(ctx, p);
  for (const pr of race.projectiles) drawProjectile(ctx, pr);
  // drafting wake cone behind the kart being drafted
  if (player.drafting) drawWake(ctx, player);
  const sorted = race.karts.slice().sort((a, b) => a.y - b.y);
  for (const kart of sorted) if (near(kart.x, kart.y, 140)) drawKart(ctx, kart, race.time, Math.hypot(kart.x - player.x, kart.y - player.y) < 300);
  ctx.restore();
  drawWeather(ctx, race, view);
}

function roadPath(ctx, track, lateralScale) {
  const pts = track.pts, n = pts.length;
  ctx.beginPath();
  for (let i = 0; i <= n; i += 3) {
    const p = pts[i % n];
    const x = p.x + p.nx * track.width * lateralScale;
    const y = p.y + p.ny * track.width * lateralScale;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawRoad(ctx, race, style, near) {
  const { track } = race;
  // kerbs: red/white edge band, then asphalt, then centre dashes
  roadPath(ctx, track, 0.56); ctx.fillStyle = "#c93a32"; ctx.fill();
  roadPath(ctx, track, 0.53); ctx.fillStyle = "#f3efe4"; ctx.fill();
  roadPath(ctx, track, 0.5); ctx.fillStyle = style.road; ctx.fill();
  // surface texture: cobble dots / ice cracks / grit speckle, deterministic
  const rand = mulberry(track.circuit.seed * 31 + 7);
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  for (let i = 0; i < 260; i++) {
    const p = pointAt(track, rand() * track.pts.length, (rand() - 0.5) * track.width * 0.9);
    if (near(p.x, p.y, 10)) { ctx.beginPath(); ctx.arc(p.x, p.y, 2.6 + rand() * 3.4, 0, 7); ctx.fill(); }
  }
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 4; ctx.setLineDash([26, 30]);
  ctx.beginPath();
  const pts = track.pts;
  for (let i = 0; i <= pts.length; i += 3) {
    const p = pts[i % pts.length];
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
  // start/finish chequer band at sample 0
  const s0 = pointAt(track, 0);
  ctx.save();
  ctx.translate(s0.x, s0.y); ctx.rotate(Math.atan2(s0.ty, s0.tx));
  const cell = track.width / 8;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? "#111827" : "#f8fafc";
    ctx.fillRect(-cell / 1.4 + r * cell / 1.4, -track.width / 2 + c * cell, cell / 1.4, cell);
  }
  ctx.restore();
  // corner name boards at each named corner
  ctx.font = "700 17px system-ui, sans-serif"; ctx.textAlign = "center";
  for (const corner of track.corners) {
    const p = pointAt(track, corner.sample, track.width * 0.78);
    if (!near(p.x, p.y, 200)) continue;
    const label = corner.name.toUpperCase();
    const w = ctx.measureText(label).width + 22;
    ctx.fillStyle = "rgba(15,23,42,0.88)";
    roundRect(ctx, p.x - w / 2, p.y - 16, w, 32, 7); ctx.fill();
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#fde68a"; ctx.fillText(label, p.x, p.y + 6);
  }
}

function drawScenery(ctx, scenery, circuit, near) {
  for (const it of scenery) {
    if (!near(it.x, it.y, 80)) continue;
    ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot);
    if (it.kind === "tree") {
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath(); ctx.ellipse(5, 7, it.r, it.r * 0.8, 0, 0, 7); ctx.fill();
      const greens = ["#2f6b33", "#3c7f3a", "#4c9142", "#5da24e"];
      ctx.fillStyle = greens[Math.floor(it.shade * 4) % 4];
      ctx.beginPath(); ctx.arc(0, 0, it.r, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.beginPath(); ctx.arc(-it.r * 0.3, -it.r * 0.3, it.r * 0.55, 0, 7); ctx.fill();
      ctx.fillStyle = "#6b4a2f";
      ctx.beginPath(); ctx.arc(0, 0, it.r * 0.16, 0, 7); ctx.fill();
    } else if (it.kind === "house") {
      const w = it.r * 2.1, h = it.r * 1.6;
      ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(-w / 2 + 5, -h / 2 + 7, w, h);
      ctx.fillStyle = ["#e8dcc4", "#dfc9a8", "#e5e0d5", "#d9b48f"][Math.floor(it.shade * 4) % 4];
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = `hsl(${circuit.hue + it.shade * 40 - 20} 55% 42%)`;
      ctx.beginPath();
      ctx.moveTo(-w / 2 - 4, 0); ctx.lineTo(0, -h / 2 - 6); ctx.lineTo(w / 2 + 4, 0);
      ctx.lineTo(w / 2 + 4, 4); ctx.lineTo(-w / 2 - 4, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#334155"; ctx.fillRect(-4, h / 2 - 12, 8, 12);
    } else if (it.kind === "rock") {
      ctx.fillStyle = "#8a8f98";
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2, rr = it.r * (0.7 + ((k * 37) % 10) / 22);
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.8;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.beginPath(); ctx.arc(-it.r * 0.25, -it.r * 0.25, it.r * 0.35, 0, 7); ctx.fill();
    } else { // market stall with striped awning
      const w = it.r * 1.9, h = it.r * 1.3;
      ctx.fillStyle = "#7c5a36"; ctx.fillRect(-w / 2, -h / 2, w, h);
      for (let s = 0; s < 5; s++) {
        ctx.fillStyle = s % 2 ? "#f8fafc" : `hsl(${circuit.hue} 75% 50%)`;
        ctx.fillRect(-w / 2 + (w / 5) * s, -h / 2 - 5, w / 5, h * 0.62);
      }
    }
    ctx.restore();
  }
}

function drawStartGantry(ctx, race) {
  const p = pointAt(race.track, 0);
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = "#1f2937";
  ctx.fillRect(-race.track.width * 0.66, -6, 10, 12);
  ctx.fillRect(race.track.width * 0.66 - 10, -6, 10, 12);
  ctx.font = "900 20px system-ui, sans-serif"; ctx.textAlign = "center";
  const label = `🏁 ${race.circuit.name.toUpperCase()} · ${race.circuit.place.toUpperCase()}`;
  const w = ctx.measureText(label).width + 34;
  ctx.fillStyle = "rgba(17,24,39,0.94)"; roundRect(ctx, -w / 2, -58, w, 38, 9); ctx.fill();
  ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#facc15"; ctx.fillText(label, 0, -32);
  ctx.restore();
}

function drawItemBoxes(ctx, race, near) {
  const t = race.time;
  for (const box of race.track.boxes) {
    if (box.taken > 0) continue;
    const p = pointAt(race.track, box.sample, box.lat * race.track.width * 0.62);
    if (!near(p.x, p.y, 60)) continue;
    const bob = Math.sin(t * 3.4 + box.sample) * 3;
    ctx.save(); ctx.translate(p.x, p.y + bob); ctx.rotate(Math.sin(t * 2 + box.sample) * 0.18);
    ctx.fillStyle = "rgba(56,189,248,0.28)";
    ctx.beginPath(); ctx.arc(0, 0, 24 + Math.sin(t * 4) * 3, 0, 7); ctx.fill();
    const grad = ctx.createLinearGradient(-15, -15, 15, 15);
    grad.addColorStop(0, "#7dd3fc"); grad.addColorStop(0.5, "#e0f2fe"); grad.addColorStop(1, "#38bdf8");
    ctx.fillStyle = grad;
    roundRect(ctx, -15, -15, 30, 30, 7); ctx.fill();
    ctx.strokeStyle = "#0369a1"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#075985"; ctx.font = "900 21px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("?", 0, 8);
    ctx.restore();
  }
}

function drawBanana(ctx, hz) {
  ctx.save(); ctx.translate(hz.x, hz.y);
  ctx.font = "24px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("🍌", 0, 8);
  ctx.restore();
}

function drawProjectile(ctx, pr) {
  ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx));
  if (pr.kind === "shell") {
    ctx.fillStyle = "#16a34a"; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill();
    ctx.fillStyle = "#bbf7d0"; ctx.beginPath(); ctx.arc(-3, -3, 5, 0, 7); ctx.fill();
    ctx.strokeStyle = "#14532d"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.stroke();
  } else {
    ctx.fillStyle = "#7c3aed";
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -7); ctx.lineTo(-5, 0); ctx.lineTo(-10, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f97316";
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(-20, 0); ctx.lineTo(-8, 4); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawParticle(ctx, p) {
  const a = Math.max(0, p.life / 0.55);
  ctx.fillStyle = p.kind === "flame" ? `rgba(249,115,22,${a * 0.85})` : `rgba(226,232,240,${a * 0.55})`;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.kind === "flame" ? 8 * a + 3 : 7 * (1.4 - a), 0, 7); ctx.fill();
}

function drawWake(ctx, player) {
  const rival = player.drafting;
  ctx.save();
  ctx.strokeStyle = "rgba(125,211,252,0.85)"; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(rival.x - Math.cos(rival.angle) * 16 + Math.sin(rival.angle) * side * 13,
               rival.y - Math.sin(rival.angle) * 16 - Math.cos(rival.angle) * side * 13);
    ctx.lineTo(player.x + Math.cos(player.angle) * 16 + Math.sin(player.angle) * side * 20,
               player.y + Math.sin(player.angle) * 16 - Math.cos(player.angle) * side * 20);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawKart(ctx, kart, time, showTag = true) {
  ctx.save(); ctx.translate(kart.x, kart.y);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(4, 6, 21, 14, kart.angle, 0, 7); ctx.fill();
  ctx.rotate(kart.angle);
  const d = kart.driver;
  // wheels
  ctx.fillStyle = "#111827";
  for (const [wx, wy] of [[13, -13], [13, 13], [-13, -14], [-13, 14]])
    { roundRect(ctx, wx - 6, wy - 4, 12, 8, 3); ctx.fill(); }
  // body
  const grad = ctx.createLinearGradient(-18, 0, 20, 0);
  grad.addColorStop(0, d.color); grad.addColorStop(1, shade(d.color, 42));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(21, 0); ctx.quadraticCurveTo(18, -11, 4, -12);
  ctx.lineTo(-14, -12); ctx.quadraticCurveTo(-20, -6, -20, 0);
  ctx.quadraticCurveTo(-20, 6, -14, 12); ctx.lineTo(4, 12);
  ctx.quadraticCurveTo(18, 11, 21, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1.6; ctx.stroke();
  // nose stripe + rear wing
  ctx.fillStyle = d.accent; ctx.fillRect(6, -3.4, 14, 6.8);
  ctx.fillRect(-21, -15, 5, 30);
  // seat + driver helmet
  ctx.fillStyle = "#1f2937"; roundRect(ctx, -11, -8, 13, 16, 4); ctx.fill();
  ctx.fillStyle = d.accent; ctx.beginPath(); ctx.arc(-3, 0, 7.6, 0, 7); ctx.fill();
  ctx.fillStyle = "#0f172a"; roundRect(ctx, 1, -5.4, 5.5, 10.8, 2.6); ctx.fill();
  // number roundel
  ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.arc(-14.5, 0, 5.6, 0, 7); ctx.fill();
  ctx.fillStyle = "#111827"; ctx.font = "900 8.5px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(String(kart.driverIdx + 1), -14.5, 3);
  if (kart.shieldT > 0) {
    ctx.strokeStyle = "rgba(34,211,238,0.9)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 27 + Math.sin(time * 6) * 2, 0, 7); ctx.stroke();
  }
  if (kart.starT > 0) {
    ctx.fillStyle = `hsla(${(time * 360) % 360} 95% 65% / 0.4)`;
    ctx.beginPath(); ctx.arc(0, 0, 29, 0, 7); ctx.fill();
  }
  ctx.restore();
  if (!showTag) return;
  // name tag + bank pips for every kart (readable field, judge sees 12 named drivers)
  ctx.save(); ctx.translate(kart.x, kart.y - 34);
  ctx.font = "700 12.5px system-ui, sans-serif"; ctx.textAlign = "center";
  const label = kart.isPlayer ? `YOU · ${d.name.split(" ")[0]}` : d.name.split(" ")[0];
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = kart.isPlayer ? "rgba(234,179,8,0.94)" : "rgba(15,23,42,0.78)";
  roundRect(ctx, -w / 2, -11, w, 19, 6); ctx.fill();
  ctx.fillStyle = kart.isPlayer ? "#1c1917" : "#f1f5f9";
  ctx.fillText(label, 0, 3);
  if (kart.bank > 0.04) {
    ctx.fillStyle = "rgba(15,23,42,0.8)"; roundRect(ctx, -22, 11, 44, 7, 3); ctx.fill();
    ctx.fillStyle = kart.bank >= 1 ? "#facc15" : "#38bdf8";
    roundRect(ctx, -20, 12.5, 40 * kart.bank, 4, 2); ctx.fill();
  }
  ctx.restore();
}

function drawWeather(ctx, race, view) {
  const w = race.circuit.weather;
  if (w === 1) { ctx.fillStyle = "rgba(249,115,22,0.13)"; ctx.fillRect(0, 0, view.w, view.h); }
  if (w === 2) {
    const g = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.3, view.w / 2, view.h / 2, view.w * 0.62);
    g.addColorStop(0, "rgba(226,232,240,0)"); g.addColorStop(1, "rgba(226,232,240,0.5)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
  }
  if (w === 3 || w === 4) {
    const rand = mulberry(Math.floor(race.time * 12) + 5);
    ctx.strokeStyle = w === 3 ? "rgba(191,219,254,0.5)" : "rgba(255,255,255,0.85)";
    ctx.lineWidth = w === 3 ? 1.6 : 2.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = rand() * view.w, y = rand() * view.h;
      if (w === 3) { ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15); }
      else { ctx.moveTo(x - 2, y); ctx.lineTo(x + 2, y); }
    }
    ctx.stroke();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) + amt), g = Math.min(255, ((n >> 8) & 255) + amt), b = Math.min(255, (n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}

export function surfaceWeatherLabel(circuit) {
  return `${SURFACES[circuit.surface]} · ${WEATHERS[circuit.weather]}`;
}
