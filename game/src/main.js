// main.js — boot, menu (pick driver + circuit), input, game loop, shot mode.
// SLIPSTREAM BANK: tail a rival to fill your bank, spend it all to slingshot past.
import { CIRCUITS, DRIVERS, SPEC } from "./data.js";
import { createRace, stepRace, spendBank, useItem, aiControl, kmh } from "./race.js";
import { drawWorld, makeScenery, roundRect } from "./render.js";
import { drawHud, drawPodium } from "./hud.js";
import { initAudio, engineSound, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const view = { w: 1280, h: 720, zoom: 0.94 };
canvas.width = view.w; canvas.height = view.h;

let screen = "menu";               // menu | race
let selDriver = 4, selCircuit = 0; // Yuki on Harbour Loop by default
let race = null, scenery = null, banner = null;
const keys = {};
let mouseSteer = null;

function startRace(circuitIdx, driverIdx, seed = (Math.random() * 1e9) | 0) {
  race = createRace(CIRCUITS[circuitIdx], driverIdx, seed);
  scenery = makeScenery(race.track);
  screen = "race";
  banner = { text: `${CIRCUITS[circuitIdx].name} — bank the slipstream!`, until: performance.now() + 2600 };
}

function readInput() {
  const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
  let steer = (right ? 1 : 0) - (left ? 1 : 0);
  if (mouseSteer !== null) steer = mouseSteer;
  return {
    steer,
    throttle: keys.ArrowUp || keys.KeyW || mouseSteer !== null ? 1 : 0,
    brake: keys.ArrowDown || keys.KeyS ? 1 : 0,
    drift: !!(keys.KeyZ || keys.KeyX),
  };
}

addEventListener("keydown", (e) => {
  keys[e.code] = true;
  initAudio();
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (screen === "menu") {
    if (e.code === "ArrowLeft") selDriver = (selDriver + DRIVERS.length - 1) % DRIVERS.length;
    if (e.code === "ArrowRight") selDriver = (selDriver + 1) % DRIVERS.length;
    if (e.code === "ArrowUp") selCircuit = (selCircuit + CIRCUITS.length - 1) % CIRCUITS.length;
    if (e.code === "ArrowDown") selCircuit = (selCircuit + 1) % CIRCUITS.length;
    if (e.code === "Enter" || e.code === "Space") startRace(selCircuit, selDriver);
    return;
  }
  if (!race) return;
  if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "Space") {
    if (spendBank(race, race.player)) { sfx.spend(); flashBanner(`SLINGSHOT! +${Math.round(race.player.boostPower * 1.9)} km/h`); }
  }
  if (e.code === "KeyE") { useItem(race, race.player); sfx.item(); }
  if (e.code === "KeyM") screen = "menu";
  if (e.code === "KeyR") startRace(selCircuit, selDriver);
  if (e.code === "Enter" && race.phase === "finished") {
    selCircuit = (selCircuit + 1) % CIRCUITS.length;
    startRace(selCircuit, selDriver);
  }
});
addEventListener("keyup", (e) => { keys[e.code] = false; });

canvas.addEventListener("pointerdown", (e) => {
  initAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (view.w / rect.width);
  const y = (e.clientY - rect.top) * (view.h / rect.height);
  if (screen === "menu") { menuClick(x, y); return; }
  if (race && y > view.h - 130 && Math.abs(x - view.w / 2) < 70) { useItem(race, race.player); sfx.item(); }
  else if (race) mouseSteer = Math.max(-1, Math.min(1, (x - view.w / 2) / 260));
});
canvas.addEventListener("pointermove", (e) => {
  if (mouseSteer === null || screen !== "race") return;
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (view.w / rect.width);
  mouseSteer = Math.max(-1, Math.min(1, (x - view.w / 2) / 260));
});
addEventListener("pointerup", () => { mouseSteer = null; });

function flashBanner(text, ms = 1800) { banner = { text, until: performance.now() + ms }; }

function handleEvents() {
  for (const ev of race.events) {
    if (ev.type === "bankfull") { sfx.bankFull(); flashBanner(ev.text); }
    else if (ev.type === "pickup") { sfx.pickup(); flashBanner(`${ev.item.icon} ${ev.item.name} — ${ev.item.blurb}`, 1600); }
    else if (ev.type === "lap") { sfx.lap(); flashBanner(ev.lap >= race.circuit.laps ? "FINAL LAP!" : `LAP ${ev.lap}`); }
    else if (ev.type === "go") { sfx.go(); flashBanner("GO! Tail a rival — fill the bank!", 2000); }
    else if (ev.type === "spin" && ev.kart.isPlayer) { sfx.spin(); flashBanner("SPUN OUT! A third of your bank spilled"); }
    else if (ev.type === "finish" && ev.kart.isPlayer) { sfx.finish(); flashBanner(`FINISH — P${ev.kart.place || "?"}!`, 3200); }
    else if (ev.type === "spend" && ev.kart.isPlayer) flashBanner(`BANK SPENT: +${ev.amount} km/h SLINGSHOT`);
  }
}

function drawMenu() {
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, "#0b2a4a"); g.addColorStop(0.6, "#0e4d64"); g.addColorStop(1, "#14532d");
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = "center";
  ctx.fillStyle = "#facc15"; ctx.font = "900 74px system-ui, sans-serif";
  ctx.fillText("SLIPSTREAM BANK", view.w / 2, 96);
  ctx.fillStyle = "#e0f2fe"; ctx.font = "800 23px system-ui, sans-serif";
  ctx.fillText("Tail a rival to fill your bank. Spend it all at once: +54 km/h slingshot. Savings never decay — hits spill a third.", view.w / 2, 134);
  ctx.fillStyle = "#bae6fd"; ctx.font = "700 18px system-ui, sans-serif";
  ctx.fillText(`${SPEC.circuits} circuits · ${SPEC.namedCorners} named corners · ${SPEC.drivers} drivers · ${SPEC.karts} karts · ${SPEC.items} items · ${SPEC.surfaces} surfaces · ${SPEC.weathers} weathers · ${SPEC.medals} medals`, view.w / 2, 166);

  // driver cards
  ctx.font = "900 19px system-ui, sans-serif"; ctx.fillStyle = "#f8fafc"; ctx.textAlign = "left";
  ctx.fillText("DRIVER  ← →", 70, 216);
  DRIVERS.forEach((d, i) => {
    const x = 70 + (i % 6) * 192, y = 232 + Math.floor(i / 6) * 118;
    ctx.fillStyle = i === selDriver ? "rgba(234,179,8,0.92)" : "rgba(15,23,42,0.78)";
    roundRect(ctx, x, y, 178, 104, 12); ctx.fill();
    ctx.fillStyle = d.color; roundRect(ctx, x + 12, y + 12, 52, 30, 8); ctx.fill();
    ctx.fillStyle = d.accent; ctx.fillRect(x + 38, y + 24, 26, 7);
    ctx.fillStyle = i === selDriver ? "#1c1917" : "#f1f5f9";
    ctx.font = "900 16.5px system-ui, sans-serif";
    ctx.fillText(d.name, x + 12, y + 64);
    ctx.font = "700 13.5px system-ui, sans-serif";
    ctx.fillText(`${d.kart} · bank ×${d.bank.toFixed(2)}`, x + 12, y + 84);
  });
  // circuit list
  ctx.font = "900 19px system-ui, sans-serif"; ctx.fillStyle = "#f8fafc";
  ctx.fillText("CIRCUIT  ↑ ↓", 70, 512);
  CIRCUITS.forEach((c, i) => {
    const x = 70 + (i % 4) * 292, y = 528 + Math.floor(i / 4) * 44;
    ctx.fillStyle = i === selCircuit ? "rgba(234,179,8,0.92)" : "rgba(15,23,42,0.78)";
    roundRect(ctx, x, y, 278, 36, 9); ctx.fill();
    ctx.fillStyle = i === selCircuit ? "#1c1917" : "#e2e8f0";
    ctx.font = "800 15.5px system-ui, sans-serif";
    ctx.fillText(`${c.name} · ${c.laps} laps`, x + 12, y + 24);
  });
  ctx.textAlign = "center"; ctx.fillStyle = "#fde68a"; ctx.font = "900 21px system-ui, sans-serif";
  ctx.fillText("ENTER / click a circuit to race — WASD/arrows drive · Z drift · SHIFT spend bank · E item · mouse steers", view.w / 2, 692);
}

function menuClick(x, y) {
  DRIVERS.forEach((d, i) => {
    const cx = 70 + (i % 6) * 192, cy = 232 + Math.floor(i / 6) * 118;
    if (x >= cx && x <= cx + 178 && y >= cy && y <= cy + 104) selDriver = i;
  });
  CIRCUITS.forEach((c, i) => {
    const cx = 70 + (i % 4) * 292, cy = 528 + Math.floor(i / 4) * 44;
    if (x >= cx && x <= cx + 278 && y >= cy && y <= cy + 36) { selCircuit = i; startRace(selCircuit, selDriver); }
  });
}

// ---- deterministic screenshot scenes (?shot=1..4): real simulation, fixed seed
function setupShot(n) {
  const scenes = [
    { circuit: 8, driver: 4, seconds: 17 },   // Night Market: pack drafting, bank near full
    { circuit: 0, driver: 0, seconds: 0.4 },  // Harbour grid under the gantry, countdown
    { circuit: 2, driver: 5, seconds: 22 },   // Cinder Caldera drift + boost at a named corner
    { circuit: 6, driver: 2, seconds: 112 },   // Bamboo Gorge final-lap item chaos
  ];
  const s = scenes[n - 1] || scenes[0];
  selCircuit = s.circuit; selDriver = s.driver;
  startRace(s.circuit, s.driver, 20261223);
  race.countdown = n === 2 ? 2.4 : 0;
  if (n !== 2) race.phase = "racing";
  const dt = 1 / 60;
  const steps = Math.floor(s.seconds / dt);
  for (let i = 0; i < steps; i++) {
    const auto = aiControl(race, race.player, dt);
    // the shot driver banks hard, then spends when full — the mechanism on camera
    if (race.player.bank > 0.97 && i < steps - 90) spendBank(race, race.player);
    if (race.player.item && i % 700 === 699) useItem(race, race.player);
    stepRace(race, auto, dt);
  }
  if (n === 1) { // freeze mid-draft with a nearly-full bank and an item in hand
    race.player.bank = 0.86;
    if (!race.player.item) { race.player.item = { id: "rocket", name: "Paper Rocket", icon: "➤", color: "#7c3aed" }; race.player.itemCharges = 1; }
    flashBanner("BANK 86% — SHIFT soon: +46 km/h", 60000);
  }
  if (n === 3) {
    race.player.drift = 0.8; race.player.boostT = 1.2; race.player.boostPower = 12; race.player.bank = 0.42;
    flashBanner("DRIFT BOOST — bank still saved", 60000);
  }
  if (n === 4) {
    race.player.lap = race.circuit.laps; race.player.bank = 1;
    race.player.shieldT = 5;
    if (!race.player.item) { race.player.item = { id: "triple", name: "Triple Chili", icon: "▲▲▲", color: "#dc2626" }; race.player.itemCharges = 3; }
    flashBanner("FINAL LAP — BANK FULL +54 km/h!", 60000);
  }
  drawFrame();
  document.title = "shot-ready";
}

function drawFrame() {
  if (screen === "menu") { drawMenu(); return; }
  drawWorld(ctx, race, scenery, view);
  drawHud(ctx, race, view, banner);
  if (race.phase === "finished") drawPodium(ctx, race, view);
}

const shotParam = new URLSearchParams(location.search).get("shot");
if (shotParam) {
  setupShot(parseInt(shotParam, 10) || 1);
} else {
  let last = performance.now(), acc = 0;
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (screen === "race" && race && race.phase !== "finished") {
      acc += dt;
      const step = 1 / 120;
      while (acc >= step) { stepRace(race, readInput(), step); handleEvents(); acc -= step; }
      engineSound(kmh(race.player), race.player.boostT > 0);
    }
    drawFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
