// race.js — the simulation: kart physics, drifting, the Slipstream Bank,
// items, positions, laps and the finish. No drawing happens here.
import { DRIVERS, ITEMS, SPEC } from "./data.js";
import { buildTrack, gridSlot, nearestSample, pointAt, mulberry } from "./track.js";

const KMH = 1.9;                 // world units per second -> km/h display factor
export const BASE_TOP = 96;      // world units/s at full throttle (~223 km/h shown)

export function createRace(circuit, playerDriver, seed = 1234) {
  const track = buildTrack(circuit);
  const rand = mulberry(seed);
  const order = DRIVERS.map((_, i) => i);
  // player starts 7th on the grid: rivals ahead to draft, rivals behind to fear
  const gridOrder = order.filter((i) => i !== playerDriver);
  gridOrder.splice(6, 0, playerDriver);
  const karts = gridOrder.map((driverIdx, slot) => {
    const g = gridSlot(track, slot);
    return {
      driver: DRIVERS[driverIdx], driverIdx, isPlayer: driverIdx === playerDriver,
      x: g.x, y: g.y, angle: g.angle, vx: 0, vy: 0, speed: 0,
      sample: g.sample, lateral: g.lateral, lap: 1, progress: -slot * 2,
      bank: 0, bankFlash: 0, drafting: null, boostT: 0, boostPower: 0,
      spinT: 0, shieldT: 0, starT: 0, magnetT: 0, item: null, itemCharges: 0,
      drift: 0, driftDir: 0, offroad: false, finished: false, finishTime: 0,
      place: slot + 1, aiOffset: (rand() - 0.5) * track.width * 0.7, aiSkill: 0.86 + DRIVERS[driverIdx].skill * 0.16,
      itemTimer: 2 + rand() * 4, bestLap: 0, lapStart: 0, color: DRIVERS[driverIdx].color,
    };
  });
  return {
    circuit, track, karts, rand, time: 0, countdown: 3.2, phase: "countdown",
    projectiles: [], hazards: [], particles: [], events: [],
    player: karts.find((k) => k.isPlayer), winner: null,
  };
}

function angleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// THE MECHANISM — Slipstream Bank: sit in a rival's wake (a cone 26–150 units
// behind them, roughly aligned) and your bank fills over ~4 s. The bank is
// savings, not a timer: it never decays. Press SHIFT / SPACE to spend it all
// at once as boost worth up to +54 km/h, scaled by how full it was. Drafting
// also pulls you gently toward the rival, so banking is a commitment: you
// arrive at their bumper exactly when you can afford to blow past them.
export function updateSlipstreamBank(race, kart, dt) {
  kart.drafting = null;
  if (kart.spinT > 0 || kart.finished) return;
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  for (const other of race.karts) {
    if (other === kart || other.spinT > 0) continue;
    const dx = other.x - kart.x, dy = other.y - kart.y;
    const ahead = dx * fx + dy * fy;
    const side = Math.abs(-dx * fy + dy * fx);
    if (ahead > 30 && ahead < 145 && side < 11 + ahead * 0.11 && kart.speed > 18) {
      kart.drafting = other;
      const rate = (1 / SPEC.bankFillSeconds) * kart.driver.bank * (kart.magnetT > 0 ? 2 : 1);
      const before = kart.bank;
      kart.bank = Math.min(1, kart.bank + rate * dt);
      if (before < 1 && kart.bank >= 1 && kart.isPlayer)
        race.events.push({ type: "bankfull", text: "BANK FULL — SHIFT to spend +54 km/h" });
      // wake suction: the draft tows you in
      kart.vx += fx * 9 * dt; kart.vy += fy * 9 * dt;
      break;
    }
  }
}

export function spendBank(race, kart) {
  if (kart.bank < 0.12 || kart.spinT > 0) return false;
  kart.boostPower = 10 + kart.bank * 18;              // up to +54 km/h shown
  kart.boostT = 0.8 + kart.bank * 1.9;
  race.events.push({ type: "spend", kart, amount: Math.round(kart.bank * SPEC.bankCapKmh) });
  kart.bank = 0; kart.bankFlash = 0.6;
  return true;
}

export function drawItem(race, kart) {
  // position-weighted roulette: 1st place draws defence, last place draws comebacks
  const place = race.karts.slice().sort((a, b) => b.progress - a.progress).indexOf(kart) + 1;
  const weights = ITEMS.map((it) => {
    let w = it.weight;
    if (place <= 3 && (it.id === "star" || it.id === "rocket" || it.id === "triple")) w *= 0.15;
    if (place >= 9 && (it.id === "star" || it.id === "rocket" || it.id === "triple")) w *= 3.2;
    if (place <= 3 && (it.id === "banana" || it.id === "shield")) w *= 2.4;
    return w;
  });
  let roll = race.rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ITEMS.length; i++) { roll -= weights[i]; if (roll <= 0) return ITEMS[i]; }
  return ITEMS[0];
}

export function useItem(race, kart) {
  if (!kart.item || kart.spinT > 0) return;
  const id = kart.item.id;
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  if (id === "boost" || id === "triple") { kart.boostPower = 13; kart.boostT = 2.2; }
  else if (id === "shell") race.projectiles.push({ x: kart.x + fx * 22, y: kart.y + fy * 22, vx: fx * 95 + kart.vx, vy: fy * 95 + kart.vy, owner: kart, kind: "shell", life: 6 });
  else if (id === "rocket") race.projectiles.push({ x: kart.x + fx * 22, y: kart.y + fy * 22, vx: fx * 70, vy: fy * 70, owner: kart, kind: "rocket", life: 7 });
  else if (id === "banana") race.hazards.push({ x: kart.x - fx * 24, y: kart.y - fy * 24, owner: kart, kind: "banana", life: 25 });
  else if (id === "shield") kart.shieldT = 8;
  else if (id === "magnet") kart.magnetT = 6;
  else if (id === "star") { kart.starT = 5; kart.boostPower = 10; kart.boostT = 5; }
  race.events.push({ type: "item", kart, item: kart.item });
  kart.itemCharges--;
  if (kart.itemCharges <= 0) kart.item = null;
}

function hitKart(race, kart, by) {
  if (kart.starT > 0) return;
  if (kart.shieldT > 0) { kart.shieldT = 0; race.events.push({ type: "blocked", kart }); return; }
  kart.spinT = 1.15; kart.vx *= 0.25; kart.vy *= 0.25;
  kart.bank = Math.max(0, kart.bank - 0.35);   // a hit spills a third of your savings
  race.events.push({ type: "spin", kart, by });
}

export function stepRace(race, input, dt) {
  race.events.length = 0;
  if (race.phase === "countdown") {
    race.countdown -= dt;
    if (race.countdown <= 0) { race.phase = "racing"; race.events.push({ type: "go", text: "GO!" }); }
    return;
  }
  race.time += dt;
  const { track } = race;
  for (const kart of race.karts) {
    const ctl = kart.isPlayer ? input : aiControl(race, kart, dt);
    stepKart(race, kart, ctl, dt);
    updateSlipstreamBank(race, kart, dt);
    if (!kart.isPlayer) aiItems(race, kart, dt);
  }
  stepProjectiles(race, dt);
  stepParticles(race, dt);
  // item boxes respawn
  for (const box of track.boxes) if (box.taken > 0) box.taken -= dt;
  const sorted = race.karts.slice().sort((a, b) => b.progress - a.progress);
  sorted.forEach((k, i) => { k.place = i + 1; });
  if (!race.winner && race.player.finished) race.phase = "finished";
}

function stepKart(race, kart, ctl, dt) {
  const { track } = race;
  const d = kart.driver;
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  const fwdSpeed = kart.vx * fx + kart.vy * fy;
  kart.speed = fwdSpeed;
  if (kart.spinT > 0) {
    kart.spinT -= dt; kart.angle += dt * 9;
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
  } else {
    const top = BASE_TOP * d.top * (kart.offroad ? 0.52 : 1) + (kart.boostT > 0 ? kart.boostPower : 0);
    if (ctl.throttle > 0 && fwdSpeed < top)
      { kart.vx += fx * 58 * d.accel * ctl.throttle * dt; kart.vy += fy * 58 * d.accel * ctl.throttle * dt; }
    if (ctl.brake > 0) {
      if (fwdSpeed > 2) { kart.vx -= fx * 46 * dt; kart.vy -= fy * 46 * dt; }
      else if (fwdSpeed > -14) { kart.vx -= fx * 16 * dt; kart.vy -= fy * 16 * dt; }
    }
    // steering scales with speed; drifting sharpens it and charges a mini-boost
    const steerAuthority = Math.min(1, Math.abs(fwdSpeed) / 26) * Math.sign(fwdSpeed || 1);
    const drifting = ctl.drift && Math.abs(ctl.steer) > 0.25 && fwdSpeed > 30;
    if (drifting) {
      if (kart.driftDir === 0) kart.driftDir = Math.sign(ctl.steer);
      kart.drift = Math.min(1, kart.drift + dt * 0.55);
      kart.angle += kart.driftDir * 2.5 * d.grip * dt * steerAuthority;
    } else {
      if (kart.driftDir !== 0 && kart.drift > 0.45) {
        kart.boostPower = Math.max(kart.boostPower, 6 + kart.drift * 6);
        kart.boostT = Math.max(kart.boostT, 0.5 + kart.drift * 0.7);
        race.events.push({ type: "driftboost", kart });
      }
      kart.drift = 0; kart.driftDir = 0;
      kart.angle += ctl.steer * 2.05 * d.grip * dt * steerAuthority;
    }
    // grip: kill lateral velocity (less while drifting, so the kart slides)
    const nfx = Math.cos(kart.angle), nfy = Math.sin(kart.angle);
    const f = kart.vx * nfx + kart.vy * nfy;
    const l = -kart.vx * nfy + kart.vy * nfx;
    const keep = Math.pow(drifting ? 0.55 : 0.02, dt);
    kart.vx = nfx * f - nfy * l * keep;
    kart.vy = nfy * f + nfx * l * keep;
  }
  // drag + boost timers
  const drag = Math.pow(kart.offroad ? 0.35 : 0.72, dt);
  if (kart.boostT <= 0) { kart.vx *= drag; kart.vy *= drag; }
  kart.boostT = Math.max(0, kart.boostT - dt);
  kart.shieldT = Math.max(0, kart.shieldT - dt);
  kart.starT = Math.max(0, kart.starT - dt);
  kart.magnetT = Math.max(0, kart.magnetT - dt);
  kart.bankFlash = Math.max(0, kart.bankFlash - dt);
  kart.x += kart.vx * dt; kart.y += kart.vy * dt;
  // where on the lap?
  const near = nearestSample(track, kart.x, kart.y, kart.sample);
  const prevSample = kart.sample;
  kart.sample = near.sample; kart.lateral = near.lateral;
  kart.offroad = Math.abs(near.lateral) > track.width / 2;
  let delta = near.sample - prevSample;
  if (delta < -track.pts.length / 2) delta += track.pts.length;
  if (delta > track.pts.length / 2) delta -= track.pts.length;
  kart.progress += delta;
  const newLap = Math.floor(kart.progress / track.pts.length) + 1;
  if (newLap > kart.lap && !kart.finished) {
    const lapTime = race.time - kart.lapStart;
    if (kart.lap >= 1 && lapTime > 5 && (!kart.bestLap || lapTime < kart.bestLap)) kart.bestLap = lapTime;
    kart.lapStart = race.time; kart.lap = newLap;
    if (kart.isPlayer) race.events.push({ type: "lap", lap: newLap });
    if (newLap > race.circuit.laps) {
      kart.finished = true; kart.finishTime = race.time;
      if (!race.winner) race.winner = kart;
      race.events.push({ type: "finish", kart });
    }
  }
  // item box pickup
  if (!kart.item) for (const box of track.boxes) {
    if (box.taken > 0) continue;
    const p = pointAt(track, box.sample, box.lat * track.width * 0.62);
    if (Math.hypot(p.x - kart.x, p.y - kart.y) < 24) {
      box.taken = 6;
      kart.item = drawItem(race, kart);
      kart.itemCharges = kart.item.id === "triple" ? 3 : 1;
      if (kart.isPlayer) race.events.push({ type: "pickup", item: kart.item });
      break;
    }
  }
  // hazards
  for (const hz of race.hazards) {
    if (hz.owner === kart && hz.life > 24.4) continue;
    if (Math.hypot(hz.x - kart.x, hz.y - kart.y) < 17) { hz.life = 0; hitKart(race, kart, hz.owner); }
  }
  // kart-kart bumps: soft push, star karts shove
  for (const other of race.karts) {
    if (other === kart) continue;
    const dx = kart.x - other.x, dy = kart.y - other.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01 && dist < 26) {
      const push = (26 - dist) * (other.starT > 0 ? 3.2 : 1.1) * dt;
      kart.vx += (dx / dist) * push * 8; kart.vy += (dy / dist) * push * 8;
      if (other.starT > 0 && kart.spinT <= 0) hitKart(race, kart, other);
    }
  }
  // drift / boost particles
  if (kart.drift > 0.1 || kart.boostT > 0) {
    race.particles.push({
      x: kart.x - Math.cos(kart.angle) * 14, y: kart.y - Math.sin(kart.angle) * 14,
      vx: -kart.vx * 0.25 + (race.rand() - 0.5) * 8, vy: -kart.vy * 0.25 + (race.rand() - 0.5) * 8,
      life: 0.55, kind: kart.boostT > 0 ? "flame" : "smoke", color: kart.color,
    });
  }
}

// Exported for the deterministic screenshot scenes, which drive the player
// kart with the same racing-line brain the rivals use.
export function aiControl(race, kart, dt) {
  if (!race || !kart || !(dt > 0)) return { steer: 0, throttle: 0, brake: 0, drift: false };
  const { track } = race;
  const look = 34 + Math.abs(kart.speed) * 0.85;
  // racing line: aim inside the coming bend, plus a personal offset that
  // slowly wanders; a kart with a full bank pulls out to spend it
  const bend = pointAt(track, kart.sample + look * 1.7);
  const inside = -Math.sign(bend.nx * Math.cos(kart.angle) + bend.ny * Math.sin(kart.angle) || 1);
  let targetLat = kart.aiOffset * 0.55 + inside * track.width * 0.10 * Math.min(1, bend.curve * 3);
  if (kart.drafting && kart.bank > 0.75) targetLat = kart.lateral > 0 ? -track.width * 0.3 : track.width * 0.3;
  const target = pointAt(track, kart.sample + look, targetLat);
  const want = Math.atan2(target.y - kart.y, target.x - kart.x);
  let diff = (want - kart.angle) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  const cornerSpeed = BASE_TOP * kart.aiSkill * (1 - Math.min(0.45, bend.curve * 0.85));
  // rubber-banding keeps the pack honest but beatable
  const gap = race.player.progress - kart.progress;
  const rubber = Math.max(-0.07, Math.min(0.09, gap / 9000));
  const topHere = cornerSpeed * (1 + rubber);
  return {
    steer: Math.max(-1, Math.min(1, diff * 2.4)),
    throttle: kart.speed < topHere ? 1 : 0,
    brake: kart.speed > topHere + 9 ? 1 : 0,
    drift: Math.abs(diff) > 0.62 && kart.speed > 38,
  };
}

function aiItems(race, kart, dt) {
  kart.itemTimer -= dt;
  if (kart.bank >= 0.99 || (kart.bank > 0.85 && !kart.drafting)) spendBank(race, kart);
  if (kart.item && kart.itemTimer <= 0) {
    useItem(race, kart);
    kart.itemTimer = 2.5 + race.rand() * 4;
  }
}

function stepProjectiles(race, dt) {
  for (const pr of race.projectiles) {
    pr.life -= dt;
    if (pr.kind === "rocket") {
      const targets = race.karts.filter((k) => k !== pr.owner && k.progress > pr.owner.progress)
        .sort((a, b) => a.progress - b.progress);
      const t = targets[0];
      if (t) {
        const want = Math.atan2(t.y - pr.y, t.x - pr.x);
        const cur = Math.atan2(pr.vy, pr.vx);
        const next = angleLerp(cur, want, Math.min(1, dt * 3.2));
        const sp = Math.min(118, Math.hypot(pr.vx, pr.vy) + 60 * dt);
        pr.vx = Math.cos(next) * sp; pr.vy = Math.sin(next) * sp;
      }
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    for (const kart of race.karts) {
      if (kart === pr.owner || pr.life <= 0) continue;
      if (Math.hypot(kart.x - pr.x, kart.y - pr.y) < 19) { pr.life = 0; hitKart(race, kart, pr.owner); }
    }
  }
  race.projectiles = race.projectiles.filter((p) => p.life > 0);
  for (const hz of race.hazards) hz.life -= dt;
  race.hazards = race.hazards.filter((h) => h.life > 0);
}

function stepParticles(race, dt) {
  for (const p of race.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  race.particles = race.particles.filter((p) => p.life > 0).slice(-420);
}

export function kmh(kart) { return Math.max(0, Math.round(kart.speed * KMH)); }
export function formatTime(t) {
  if (!t) return "--:--.-";
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}
