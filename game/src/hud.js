// hud.js — seven live panels: position/lap, leaderboard, minimap, speedometer
// with the Slipstream Bank gauge, item slot, corner-ahead sign, race clock.
import { kmh, formatTime } from "./race.js";
import { cornerAhead } from "./track.js";
import { roundRect, surfaceWeatherLabel } from "./render.js";
import { SPEC } from "./data.js";

const PANEL = "rgba(10,16,30,0.82)";
const LINE = "rgba(250,204,21,0.85)";

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = LINE; ctx.lineWidth = 1.6; ctx.stroke();
}

export function drawHud(ctx, race, view, banner) {
  const p = race.player;
  ctx.save();
  ctx.textBaseline = "alphabetic";
  drawPositionPanel(ctx, race, p);
  drawLeaderboard(ctx, race, view);
  drawMinimap(ctx, race, view);
  drawSpeedAndBank(ctx, race, p, view);
  drawItemSlot(ctx, race, p, view);
  drawCornerSign(ctx, race, p, view);
  drawClockPanel(ctx, race, view);
  if (banner && banner.until > performance.now()) drawBanner(ctx, banner.text, view);
  if (race.phase === "countdown") drawCountdown(ctx, race, view);
  ctx.restore();
}

function drawPositionPanel(ctx, race, p) {
  panel(ctx, 16, 14, 218, 96);
  ctx.fillStyle = "#facc15"; ctx.font = "900 52px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(`${p.place || 12}`, 30, 72);
  ctx.font = "800 21px system-ui, sans-serif"; ctx.fillStyle = "#f8fafc";
  ctx.fillText(`/ ${SPEC.gridSize}`, 30 + (String(p.place || 12).length > 1 ? 62 : 34), 72);
  ctx.font = "800 19px system-ui, sans-serif"; ctx.fillStyle = "#7dd3fc";
  ctx.fillText(`LAP ${Math.min(p.lap, race.circuit.laps)}/${race.circuit.laps}`, 128, 46);
  ctx.font = "700 14.5px system-ui, sans-serif"; ctx.fillStyle = "#cbd5e1";
  ctx.fillText(p.lap >= race.circuit.laps ? "FINAL LAP!" : `${race.circuit.laps - p.lap + 1} laps to go`, 128, 70);
  ctx.fillStyle = "#94a3b8"; ctx.font = "600 12.5px system-ui, sans-serif";
  ctx.fillText(race.circuit.name, 30, 98);
}

function drawLeaderboard(ctx, race, view) {
  const sorted = race.karts.slice().sort((a, b) => b.progress - a.progress);
  const w = 238, rowH = 21.5, h = 34 + rowH * sorted.length;
  const x = view.w - w - 16, y = 14;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = "#facc15"; ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("LEADERBOARD", x + 14, y + 23);
  ctx.fillStyle = "#94a3b8"; ctx.font = "700 11.5px system-ui, sans-serif"; ctx.textAlign = "right";
  ctx.fillText("BANK", x + w - 14, y + 23);
  sorted.forEach((k, i) => {
    const ry = y + 34 + i * rowH;
    if (k.isPlayer) { ctx.fillStyle = "rgba(234,179,8,0.25)"; roundRect(ctx, x + 6, ry - 15, w - 12, rowH - 2, 5); ctx.fill(); }
    ctx.fillStyle = k.color; roundRect(ctx, x + 12, ry - 12, 13, 13, 3); ctx.fill();
    ctx.fillStyle = "#f1f5f9"; ctx.font = "700 13.5px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`${i + 1}. ${k.driver.name}`, x + 32, ry);
    // mini bank bar per rival — you can see who is saving a slingshot
    ctx.fillStyle = "rgba(148,163,184,0.35)"; roundRect(ctx, x + w - 62, ry - 10, 48, 7, 3); ctx.fill();
    ctx.fillStyle = k.bank >= 1 ? "#facc15" : "#38bdf8";
    if (k.bank > 0.02) { roundRect(ctx, x + w - 62, ry - 10, 48 * k.bank, 7, 3); ctx.fill(); }
    if (k.finished) { ctx.fillStyle = "#4ade80"; ctx.font = "900 12px system-ui, sans-serif"; ctx.fillText("🏁", x + w - 78, ry); }
  });
}

function drawMinimap(ctx, race, view) {
  const w = 218, h = 168, x = 16, y = view.h - h - 16;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = "#facc15"; ctx.font = "900 13px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("TRACK MAP", x + 12, y + 20);
  const pts = race.track.pts;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const sc = Math.min((w - 28) / (maxX - minX), (h - 46) / (maxY - minY));
  const ox = x + w / 2 - ((minX + maxX) / 2) * sc, oy = y + h / 2 + 12 - ((minY + maxY) / 2) * sc;
  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 7; ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= pts.length; i += 6) {
    const p = pts[i % pts.length];
    if (i === 0) ctx.moveTo(ox + p.x * sc, oy + p.y * sc); else ctx.lineTo(ox + p.x * sc, oy + p.y * sc);
  }
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 4; ctx.stroke();
  // start line tick
  ctx.fillStyle = "#facc15";
  ctx.fillRect(ox + pts[0].x * sc - 3, oy + pts[0].y * sc - 3, 6, 6);
  for (const k of race.karts) {
    ctx.fillStyle = k.isPlayer ? "#facc15" : k.color;
    ctx.beginPath(); ctx.arc(ox + k.x * sc, oy + k.y * sc, k.isPlayer ? 5.5 : 4, 0, 7); ctx.fill();
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.4; ctx.stroke();
  }
}

function drawSpeedAndBank(ctx, race, p, view) {
  const w = 308, h = 118, x = view.w - w - 16, y = view.h - h - 16;
  panel(ctx, x, y, w, h);
  ctx.textAlign = "right";
  ctx.fillStyle = p.boostT > 0 ? "#fb923c" : "#f8fafc";
  ctx.font = "900 46px system-ui, sans-serif";
  ctx.fillText(String(kmh(p)), x + w - 74, y + 66);
  ctx.font = "800 17px system-ui, sans-serif"; ctx.fillStyle = "#94a3b8";
  ctx.fillText("km/h", x + w - 16, y + 62);
  // THE BANK GAUGE — savings bar, gold when full, labelled with its cash value
  ctx.textAlign = "left";
  ctx.fillStyle = "#7dd3fc"; ctx.font = "900 14px system-ui, sans-serif";
  ctx.fillText("SLIPSTREAM BANK", x + 16, y + 30);
  ctx.fillStyle = "#facc15"; ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "right";
  ctx.fillText(`+${Math.round(p.bank * SPEC.bankCapKmh)} km/h saved`, x + w - 16, y + 30);
  ctx.fillStyle = "rgba(148,163,184,0.35)"; roundRect(ctx, x + 16, y + 76, w - 32, 17, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x + 16, 0, x + w - 16, 0);
  grad.addColorStop(0, "#0284c7"); grad.addColorStop(0.7, "#38bdf8"); grad.addColorStop(1, "#facc15");
  ctx.fillStyle = grad;
  if (p.bank > 0.01) { roundRect(ctx, x + 16, y + 76, (w - 32) * p.bank, 17, 8); ctx.fill(); }
  for (let i = 1; i < 4; i++) {
    ctx.fillStyle = "rgba(10,16,30,0.75)";
    ctx.fillRect(x + 16 + ((w - 32) / 4) * i - 1.5, y + 76, 3, 17);
  }
  ctx.fillStyle = p.bank >= 1 ? "#facc15" : "#cbd5e1";
  ctx.font = "800 13.5px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(p.drafting ? `drafting ${p.drafting.driver.name.split(" ")[0]} — filling…`
    : p.bank >= 1 ? "FULL! SHIFT / SPACE to spend it all"
    : "tail a rival to fill · SHIFT to spend", x + 16, y + 110);
  if (p.drift > 0.05) {
    ctx.fillStyle = p.drift > 0.45 ? "#fb923c" : "#e2e8f0";
    ctx.font = "900 14px system-ui, sans-serif"; ctx.textAlign = "right";
    ctx.fillText(p.drift > 0.45 ? "DRIFT BOOST READY" : "DRIFTING…", x + w - 16, y + 52);
  }
}

function drawItemSlot(ctx, race, p, view) {
  const s = 92, x = view.w / 2 - s / 2, y = view.h - s - 16;
  panel(ctx, x, y, s, s);
  ctx.textAlign = "center";
  if (p.item) {
    ctx.fillStyle = p.item.color; ctx.font = "900 34px system-ui, sans-serif";
    ctx.fillText(p.item.icon, x + s / 2, y + 44);
    ctx.fillStyle = "#f8fafc"; ctx.font = "800 13px system-ui, sans-serif";
    ctx.fillText(p.item.name, x + s / 2, y + 66);
    ctx.fillStyle = "#94a3b8"; ctx.font = "700 11px system-ui, sans-serif";
    ctx.fillText(p.itemCharges > 1 ? `×${p.itemCharges} · E / click` : "E / click to use", x + s / 2, y + 82);
  } else {
    ctx.fillStyle = "#475569"; ctx.font = "900 36px system-ui, sans-serif";
    ctx.fillText("?", x + s / 2, y + 50);
    ctx.fillStyle = "#94a3b8"; ctx.font = "700 11.5px system-ui, sans-serif";
    ctx.fillText("hit a ? box", x + s / 2, y + 74);
  }
  if (p.shieldT > 0 || p.starT > 0 || p.magnetT > 0) {
    ctx.fillStyle = "#67e8f9"; ctx.font = "900 13px system-ui, sans-serif";
    const active = [p.shieldT > 0 && `⬢ ${p.shieldT.toFixed(0)}s`, p.starT > 0 && `★ ${p.starT.toFixed(0)}s`,
      p.magnetT > 0 && `🧲 ${p.magnetT.toFixed(0)}s`].filter(Boolean).join("  ");
    ctx.fillText(active, x + s / 2, y - 8);
  }
}

function drawCornerSign(ctx, race, p, view) {
  const { corner, samplesAway } = cornerAhead(race.track, p.sample);
  const metres = Math.round(samplesAway * (race.track.length / race.track.pts.length) / 4);
  const label = `▲ ${corner.name} · ${metres} m`;
  ctx.font = "900 17px system-ui, sans-serif";
  const w = ctx.measureText(label).width + 36;
  const x = view.w / 2 - w / 2, y = 14;
  panel(ctx, x, y, w, 40);
  ctx.fillStyle = "#fde68a"; ctx.textAlign = "center";
  ctx.fillText(label, view.w / 2, y + 27);
}

function drawClockPanel(ctx, race, view) {
  const w = 252, h = 62, x = 16, y = 122;
  panel(ctx, x, y, w, h);
  ctx.textAlign = "left";
  ctx.fillStyle = "#f8fafc"; ctx.font = "900 24px system-ui, sans-serif";
  ctx.fillText(formatTime(race.time), x + 14, y + 30);
  ctx.fillStyle = "#94a3b8"; ctx.font = "700 12.5px system-ui, sans-serif";
  ctx.fillText(`best lap ${formatTime(race.player.bestLap)} · ${surfaceWeatherLabel(race.circuit)}`, x + 14, y + 50);
}

function drawBanner(ctx, text, view) {
  ctx.font = "900 24px system-ui, sans-serif"; ctx.textAlign = "center";
  const w = Math.min(view.w - 560, ctx.measureText(text).width + 44);
  panel(ctx, view.w / 2 - w / 2, 64, w, 46);
  ctx.fillStyle = "#facc15";
  ctx.fillText(text, view.w / 2, 95);
}

function drawCountdown(ctx, race, view) {
  const n = Math.ceil(race.countdown);
  ctx.fillStyle = "rgba(10,16,30,0.45)"; ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = "center";
  ctx.fillStyle = "#facc15"; ctx.font = "900 120px system-ui, sans-serif";
  ctx.fillText(n > 0 ? String(n) : "GO!", view.w / 2, view.h / 2 + 20);
  ctx.fillStyle = "#f8fafc"; ctx.font = "800 22px system-ui, sans-serif";
  ctx.fillText(`${race.circuit.name} · ${race.circuit.laps} laps · tail rivals, bank the slipstream, spend it to pass`, view.w / 2, view.h / 2 + 66);
}

export function drawPodium(ctx, race, view) {
  const sorted = race.karts.slice().sort((a, b) => (b.finished - a.finished) || (a.finishTime - b.finishTime) || (b.progress - a.progress));
  ctx.save();
  ctx.fillStyle = "rgba(8,12,24,0.72)"; ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = "center";
  ctx.fillStyle = "#facc15"; ctx.font = "900 46px system-ui, sans-serif";
  ctx.fillText(`🏁 ${race.circuit.name} — Results`, view.w / 2, 84);
  const steps = [1, 0, 2], heights = [150, 210, 110], medals = ["🥈", "🥇", "🥉"];
  steps.forEach((placeIdx, i) => {
    const k = sorted[placeIdx]; if (!k) return;
    const x = view.w / 2 + (i - 1) * 230, baseY = 470, h = heights[i];
    ctx.fillStyle = ["#94a3b8", "#eab308", "#b45309"][i];
    roundRect(ctx, x - 95, baseY - h, 190, h, 10); ctx.fill();
    ctx.fillStyle = "#111827"; ctx.font = "900 44px system-ui, sans-serif";
    ctx.fillText(String(placeIdx + 1), x, baseY - h + 56);
    ctx.font = "44px system-ui, sans-serif";
    ctx.fillText(medals[i], x, baseY - h - 66);
    ctx.fillStyle = k.color; roundRect(ctx, x - 34, baseY - h - 58, 68, 30, 8); ctx.fill();
    ctx.fillStyle = "#f8fafc"; ctx.font = "900 20px system-ui, sans-serif";
    ctx.fillText(k.driver.name, x, baseY - h - 82);
    ctx.fillStyle = "#cbd5e1"; ctx.font = "700 15px system-ui, sans-serif";
    ctx.fillText(k.driver.kart, x, baseY + 30);
  });
  ctx.font = "800 19px system-ui, sans-serif"; ctx.fillStyle = "#e2e8f0";
  sorted.slice(3, 8).forEach((k, i) => {
    ctx.fillText(`${i + 4}. ${k.driver.name} — ${k.driver.kart}${k.isPlayer ? "  ← YOU" : ""}`, view.w / 2, 540 + i * 27);
  });
  ctx.fillStyle = "#facc15"; ctx.font = "900 19px system-ui, sans-serif";
  ctx.fillText("ENTER: next circuit · R: rematch · M: menu", view.w / 2, view.h - 26);
  ctx.restore();
}
