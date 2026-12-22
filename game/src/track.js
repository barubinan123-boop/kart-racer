// track.js — builds a closed centreline from a circuit recipe, answers
// "where am I on the lap" queries, and places item boxes and the start grid.
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SAMPLES = 720; // centreline samples per lap

export function buildTrack(circuit) {
  const rand = mulberry(circuit.seed * 7919);
  const phase = Array.from({ length: 4 }, () => rand() * Math.PI * 2);
  const amp = [circuit.wobble * 0.52, circuit.wobble * 0.26, circuit.wobble * 0.13, circuit.wobble * 0.06];
  const freq = [circuit.lobes, circuit.lobes + 3, circuit.lobes * 2 + 1, circuit.lobes * 3 + 2];
  const R = 560;
  const pts = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = (i / SAMPLES) * Math.PI * 2;
    let r = R;
    for (let k = 0; k < 4; k++) r += R * amp[k] * Math.sin(freq[k] * t + phase[k]);
    pts.push({ x: Math.cos(t) * r * 1.28, y: Math.sin(t) * r * 0.92 });
  }
  // cumulative length + tangents + curvature (for AI braking and corner signs)
  let length = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const a = pts[i], b = pts[(i + 1) % SAMPLES];
    a.seg = Math.hypot(b.x - a.x, b.y - a.y);
    a.s = length; length += a.seg;
  }
  for (let i = 0; i < SAMPLES; i++) {
    const p = pts[(i - 1 + SAMPLES) % SAMPLES], n = pts[(i + 1) % SAMPLES], a = pts[i];
    const dx = n.x - p.x, dy = n.y - p.y, m = Math.hypot(dx, dy) || 1;
    a.tx = dx / m; a.ty = dy / m; a.nx = -a.ty; a.ny = a.tx;
  }
  for (let i = 0; i < SAMPLES; i++) {
    const a = pts[i];
    const ahead = pts[(i + 26) % SAMPLES];
    a.curve = Math.abs(Math.atan2(ahead.ty, ahead.tx) - Math.atan2(a.ty, a.tx));
    if (a.curve > Math.PI) a.curve = Math.PI * 2 - a.curve;
  }
  const corners = circuit.corners.map((name, i) => ({
    name, frac: (i + 0.5) / circuit.corners.length,
    sample: Math.floor(((i + 0.5) / circuit.corners.length) * SAMPLES),
  }));
  // item-box rows: 6 rows per lap, 3 boxes across the road
  const boxes = [];
  for (let row = 0; row < 6; row++) {
    const idx = Math.floor(((row + 0.28) / 6) * SAMPLES);
    for (const lat of [-0.55, 0, 0.55]) boxes.push({ sample: idx, lat, taken: 0 });
  }
  // shortcut: a gravel chord cutting one lobe, marked with cones in render
  const scA = Math.floor(SAMPLES * 0.62), scB = Math.floor(SAMPLES * 0.71);
  return { circuit, pts, length, corners, boxes, width: circuit.width, shortcut: { a: scA, b: scB } };
}

export function pointAt(track, sampleFloat, lateral = 0) {
  const n = track.pts.length;
  const i = ((Math.floor(sampleFloat) % n) + n) % n;
  const f = sampleFloat - Math.floor(sampleFloat);
  const a = track.pts[i], b = track.pts[(i + 1) % n];
  return {
    x: a.x + (b.x - a.x) * f + a.nx * lateral,
    y: a.y + (b.y - a.y) * f + a.ny * lateral,
    tx: a.tx, ty: a.ty, nx: a.nx, ny: a.ny, curve: a.curve,
  };
}

// Nearest centreline sample near a hint (karts move continuously, so search a window).
export function nearestSample(track, x, y, hint) {
  const n = track.pts.length;
  let best = hint, bestD = Infinity;
  for (let d = -40; d <= 60; d++) {
    const i = ((hint + d) % n + n) % n;
    const p = track.pts[i];
    const dd = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (dd < bestD) { bestD = dd; best = i; }
  }
  const p = track.pts[best];
  const lateral = (x - p.x) * p.nx + (y - p.y) * p.ny;
  return { sample: best, lateral, dist: Math.sqrt(bestD) };
}

export function gridSlot(track, slot) {
  // two columns behind the start line (sample 0), staggered
  const row = Math.floor(slot / 2), col = slot % 2;
  const sample = track.pts.length - 14 - row * 16;
  const lateral = (col === 0 ? -1 : 1) * track.width * 0.26;
  const p = pointAt(track, sample, lateral);
  return { x: p.x, y: p.y, angle: Math.atan2(p.ty, p.tx), sample, lateral };
}

export function cornerAhead(track, sample) {
  const n = track.pts.length;
  let best = null, bestGap = Infinity;
  for (const c of track.corners) {
    const gap = ((c.sample - sample) % n + n) % n;
    if (gap < bestGap) { bestGap = gap; best = c; }
  }
  return { corner: best, samplesAway: bestGap };
}
