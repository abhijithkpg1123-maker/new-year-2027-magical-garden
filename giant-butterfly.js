/**
 * Procedural Giant Butterfly Swarm Blueprint.
 * Generates 100% pure tiny-butterfly particle instances (ZERO photo, ZERO solid giant butterfly mesh).
 * Symmetrical forewings, scalloped swallowtail hindwings, golden filigree veins, iridescent eye-spots,
 * sculpted velvet-gold body, curved antennae, companion orbiting butterflies, and Act VI release swarm.
 *
 * Palette: pink, lavender, purple, blue, emerald green, and molten gold.
 */

// Seeded PRNG (mulberry32) for deterministic, balanced symmetry & patterns
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cubicBezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
  ];
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToPolyEdge(x, y, poly) {
  let minD2 = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j][0], ay = poly[j][1];
    const bx = poly[i][0], by = poly[i][1];
    const abx = bx - ax, aby = by - ay;
    const len2 = abx * abx + aby * aby + 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * abx + (y - ay) * aby) / len2));
    const px = ax + abx * t, py = ay + aby * t;
    const d2 = (x - px) * (x - px) + (y - py) * (y - py);
    if (d2 < minD2) minD2 = d2;
  }
  return Math.sqrt(minD2);
}

function lerp3(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

// Color palette constants (rich jewel tones in RGB 0..1)
const COL = {
  goldBright: [1.00, 0.88, 0.42],
  goldDeep: [0.90, 0.66, 0.18],
  pearl: [1.00, 0.95, 0.92],
  pinkBright: [0.98, 0.42, 0.72],
  pinkSoft: [0.98, 0.62, 0.82],
  magenta: [0.86, 0.18, 0.56],
  lavender: [0.76, 0.56, 0.98],
  purple: [0.48, 0.20, 0.82],
  violetDark: [0.16, 0.08, 0.34],
  sapphire: [0.18, 0.52, 0.98],
  cyanBlue: [0.22, 0.78, 0.98],
  emerald: [0.12, 0.84, 0.58],
  emeraldDeep: [0.06, 0.48, 0.36],
  bodyDark: [0.14, 0.10, 0.24],
};

function buildRightForewingPoly() {
  // Sweeping graceful right forewing outline (centered thorax near [0.04, 0.14])
  const pts = [];
  const segs = [
    [[0.05, 0.26], [0.36, 0.72], [0.88, 0.98], [1.26, 0.84]], // sweeping leading costal edge
    [[1.26, 0.84], [1.38, 0.72], [1.28, 0.34], [1.06, 0.12]], // graceful outer wingtip curve
    [[1.06, 0.12], [0.84, -0.04], [0.44, -0.04], [0.06, 0.04]], // scalloped trailing edge back to thorax
  ];
  for (const [p0, p1, p2, p3] of segs) {
    for (let i = 0; i < 20; i++) {
      pts.push(cubicBezier(p0, p1, p2, p3, i / 20));
    }
  }
  return pts;
}

function buildRightHindwingPoly() {
  // Graceful scalloped Swallowtail right hindwing
  const pts = [];
  const segs = [
    [[0.06, 0.06], [0.34, 0.04], [0.76, -0.08], [0.92, -0.34]], // upper edge tucked gently behind forewing
    [[0.92, -0.34], [0.98, -0.54], [0.82, -0.76], [0.64, -0.82]], // outer curve
    [[0.64, -0.82], [0.68, -0.98], [0.62, -1.08], [0.54, -1.06]], // swallowtail outer sweep
    [[0.54, -1.06], [0.48, -0.96], [0.50, -0.86], [0.42, -0.82]], // swallowtail inner return
    [[0.42, -0.82], [0.24, -0.86], [0.10, -0.68], [0.06, -0.34]], // inner lower scallop back up to abdomen
  ];
  for (const [p0, p1, p2, p3] of segs) {
    for (let i = 0; i < 18; i++) {
      pts.push(cubicBezier(p0, p1, p2, p3, i / 18));
    }
  }
  return pts;
}

function colorForForewing(x, y, edgeDist, rnd) {
  // Distance from thorax pivot (0.06, 0.14)
  const dx = x - 0.06;
  const dy = y - 0.14;
  const r = Math.hypot(dx, dy);
  const rn = clamp01(r / 1.38);
  const ang = Math.atan2(dy, dx); // ~-0.25 to +1.05 rad

  // Ornate curved golden filigree veining rays radiating from thorax
  const veinWave = Math.abs(Math.sin((ang - rn * 0.22) * 7.8));
  const isVein = rn > 0.14 && rn < 0.90 && veinWave > 0.962;

  // Delicate outer scalloped dark violet margin with golden/pearl marginal spots
  if (edgeDist < 0.065) {
    const spotWave = Math.sin(ang * 22.0 + r * 4.5);
    if (edgeDist > 0.018 && edgeDist < 0.048 && spotWave > 0.72) {
      return { col: rnd > 0.35 ? COL.pearl : COL.goldBright, shimmer: 0.95, species: 3, sizeBoost: 0.85 };
    }
    return { col: lerp3(COL.purple, COL.violetDark, 0.65), shimmer: 0.42, species: 1, sizeBoost: 0.92 };
  }

  if (isVein) {
    return { col: lerp3(COL.goldDeep, COL.goldBright, clamp01(1.0 - rn * 0.5)), shimmer: 0.96, species: 3, sizeBoost: 0.72 };
  }

  // Signature forewing jewel eyespot near outer apex
  const spD = Math.hypot(x - 1.02, y - 0.58);
  if (spD < 0.125) {
    if (spD < 0.042) return { col: COL.goldBright, shimmer: 1.0, species: 3, sizeBoost: 0.75 };
    if (spD < 0.075) return { col: COL.pearl, shimmer: 0.9, species: 3, sizeBoost: 0.80 };
    if (spD < 0.105) return { col: COL.sapphire, shimmer: 0.82, species: 1, sizeBoost: 0.88 };
    return { col: COL.violetDark, shimmer: 0.4, species: 1, sizeBoost: 0.9 };
  }

  // Multi-tone jewel band gradient across wing:
  // Core (gold/pink) -> heart (lotus pink + lavender) -> outer crest (emerald green -> sapphire blue -> purple)
  let base;
  if (rn < 0.26) {
    base = lerp3(COL.goldBright, COL.pinkSoft, rn / 0.26);
  } else if (rn < 0.58) {
    const t = (rn - 0.26) / 0.32;
    const upperBlend = clamp01((ang - 0.18) / 0.48);
    const heart = lerp3(COL.pinkBright, COL.lavender, t);
    base = lerp3(heart, COL.emerald, upperBlend * t * 0.48);
  } else if (rn < 0.82) {
    const t = (rn - 0.58) / 0.24;
    const upperBlend = clamp01((ang - 0.12) / 0.50);
    const lo = lerp3(COL.lavender, COL.sapphire, t);
    const hi = lerp3(COL.emerald, COL.cyanBlue, t * 0.72);
    base = lerp3(lo, hi, upperBlend);
  } else {
    const t = (rn - 0.82) / 0.18;
    const upperBlend = clamp01((ang - 0.16) / 0.45);
    base = lerp3(lerp3(COL.purple, COL.sapphire, upperBlend), COL.violetDark, t * 0.78);
  }

  // Smooth emerald sheen cresting softly along upper costal margin
  if (ang > 0.55 && rn > 0.30 && rn < 0.85) {
    base = lerp3(base, COL.emerald, clamp01((ang - 0.55) * 1.4) * 0.55);
  }

  // Tiny jewel sparkles scattered harmoniously across wing
  const shimmer = rn > 0.55 ? 0.65 + 0.35 * rnd : 0.35 + 0.4 * rnd;
  const species = rn > 0.62 ? 1 : 2;
  return { col: base, shimmer, species, sizeBoost: 0.85 + 0.32 * rn };
}

function colorForHindwing(x, y, edgeDist, rnd) {
  const dx = x - 0.06;
  const dy = y - 0.0;
  const r = Math.hypot(dx, dy);
  const rn = clamp01(r / 1.05);
  const ang = Math.atan2(dy, dx);

  // Elegant swallowtail golden tip accents
  if (y < -0.84) {
    return {
      col: lerp3(COL.purple, COL.goldBright, clamp01((-y - 0.84) / 0.22)),
      shimmer: 0.92,
      species: 0,
      sizeBoost: 0.84,
    };
  }

  // Scalloped dark violet rim with luminous pink/gold marginal eyespots
  if (edgeDist < 0.058) {
    const spotWave = Math.sin(ang * 18.0 + r * 5.0);
    if (edgeDist > 0.016 && edgeDist < 0.044 && spotWave > 0.62) {
      return { col: rnd > 0.45 ? COL.pinkSoft : COL.goldBright, shimmer: 0.95, species: 3, sizeBoost: 0.82 };
    }
    return { col: lerp3(COL.purple, COL.violetDark, 0.68), shimmer: 0.45, species: 1, sizeBoost: 0.9 };
  }

  // Signature concentric jewel eyespot in lower center of each hindwing!
  const espD = Math.hypot(x - 0.48, y + 0.44);
  if (espD < 0.165) {
    if (espD < 0.045) return { col: COL.goldBright, shimmer: 1.0, species: 3, sizeBoost: 0.72 };
    if (espD < 0.078) return { col: COL.pinkBright, shimmer: 0.88, species: 2, sizeBoost: 0.78 };
    if (espD < 0.118) return { col: COL.cyanBlue, shimmer: 0.92, species: 1, sizeBoost: 0.82 };
    if (espD < 0.145) return { col: COL.emerald, shimmer: 0.85, species: 2, sizeBoost: 0.85 };
    return { col: COL.violetDark, shimmer: 0.45, species: 1, sizeBoost: 0.88 };
  }

  // Curved golden veins
  const veinWave = Math.abs(Math.sin((ang + rn * 0.18) * 6.8));
  if (rn > 0.18 && rn < 0.86 && veinWave > 0.95) {
    return { col: COL.goldBright, shimmer: 0.94, species: 3, sizeBoost: 0.70 };
  }

  let base;
  if (rn < 0.30) {
    base = lerp3(COL.goldBright, COL.lavender, rn / 0.30);
  } else if (rn < 0.62) {
    const t = (rn - 0.30) / 0.32;
    base = lerp3(COL.lavender, ang < -0.9 ? COL.purple : COL.pinkBright, t);
  } else {
    const t = (rn - 0.62) / 0.38;
    base = lerp3(ang < -0.8 ? COL.sapphire : COL.emerald, COL.purple, t);
  }

  return { col: base, shimmer: 0.45 + 0.45 * rnd, species: rn > 0.5 ? 0 : 2, sizeBoost: 0.84 + 0.28 * rn };
}

/**
 * Emits tightly packed Float32Array of 16 floats per butterfly instance:
 *   0..2  : target (x, y, z) on the giant butterfly
 *   3..5  : start (x, y, z) freely flying inside the enchanted flower garden
 *   6..8  : color (r, g, b)
 *   9     : size (small realistic butterfly span)
 *   10    : angle (wing alignment tangent)
 *   11    : role (0=forewing, 1=hindwing, 2=body/antennae, 3=companion orbit, 4=release burst!)
 *   12    : species (0=swallowtail, 1=morpho, 2=silk, 3=gossamer)
 *   13    : delay (0..1 choreographed formation arrival order)
 *   14    : phase (individual wing flap & sparkle seed)
 *   15    : shimmer (metallic gold / iridescence strength)
 */
export function buildGiantButterflySwarm() {
  const rng = mulberry32(202701);
  const fwPoly = buildRightForewingPoly();
  const hwPoly = buildRightHindwingPoly();

  const records = [];
  const push = (tx, ty, tz, col, size, angle, role, species, delay, shimmer) => {
    // Free-flight starting position distributed across the entire enchanted 3D flower garden!
    const spreadAng = rng() * Math.PI * 2;
    const spreadRad = 0.7 + rng() * 3.1;
    const sx = Math.cos(spreadAng) * spreadRad * 1.45;
    const sy = -1.18 + rng() * 2.15; // many fluttering right over the glowing flower garden!
    const sz = Math.sin(spreadAng) * spreadRad * 0.95 - 0.35;
    const phase = rng() * Math.PI * 2;
    records.push(
      tx, ty, tz,
      sx, sy, sz,
      col[0], col[1], col[2],
      size, angle, role, species, delay, phase, shimmer
    );
  };

  // --- 1. SYMMETRICAL FOREWINGS (right wing sampled with tight hex lattice, mirrored to left!) ---
  const stepF = 0.025;
  const dyF = stepF * 0.866;
  let fwCount = 0;
  for (let row = 0, y = -0.06; y <= 1.00; row++, y += dyF) {
    const off = (row & 1) ? stepF * 0.5 : 0;
    for (let x = 0.045 + off; x <= 1.38; x += stepF) {
      const px = x + (rng() - 0.5) * stepF * 0.32;
      const py = y + (rng() - 0.5) * dyF * 0.32;
      if (!pointInPoly(px, py, fwPoly)) continue;
      const edgeD = distToPolyEdge(px, py, fwPoly);
      const info = colorForForewing(px, py, edgeD, rng());
      const rn = clamp01(Math.hypot(px - 0.06, py - 0.14) / 1.38);
      // Slight graceful upward arch curvature in Z
      const tz = 0.03 + 0.06 * Math.sin(rn * Math.PI) + (rng() - 0.5) * 0.025;
      const baseSize = 0.020 + rng() * 0.014;
      const size = baseSize * info.sizeBoost;
      const angR = Math.atan2(py - 0.14, px - 0.06) - Math.PI * 0.5 + (rng() - 0.5) * 0.35;
      const delay = clamp01(0.14 + rn * 0.62 + (rng() - 0.5) * 0.08);
      // Right wing
      push(px, py, tz, info.col, size, angR, 0, info.species, delay, info.shimmer);
      // Symmetrical Left wing (mirror X and angle, slight organic color sparkle variation)
      const colL = [
        clamp01(info.col[0] * (0.97 + rng() * 0.06)),
        clamp01(info.col[1] * (0.97 + rng() * 0.06)),
        clamp01(info.col[2] * (0.97 + rng() * 0.06)),
      ];
      push(-px, py, tz, colL, size, -angR, 0, info.species, delay, info.shimmer);
      fwCount += 2;
    }
  }

  // --- 2. SYMMETRICAL SCALLOPED SWALLOWTAIL HINDWINGS ---
  const stepH = 0.027;
  const dyH = stepH * 0.866;
  let hwCount = 0;
  for (let row = 0, y = -1.10; y <= 0.07; row++, y += dyH) {
    const off = (row & 1) ? stepH * 0.5 : 0;
    for (let x = 0.055 + off; x <= 1.00; x += stepH) {
      const px = x + (rng() - 0.5) * stepH * 0.32;
      const py = y + (rng() - 0.5) * dyH * 0.32;
      if (!pointInPoly(px, py, hwPoly)) continue;
      const edgeD = distToPolyEdge(px, py, hwPoly);
      const info = colorForHindwing(px, py, edgeD, rng());
      const rn = clamp01(Math.hypot(px - 0.06, py) / 1.05);
      const tz = -0.025 + 0.05 * Math.sin(rn * Math.PI) + (rng() - 0.5) * 0.022;
      const size = (0.019 + rng() * 0.014) * info.sizeBoost;
      const angR = Math.atan2(py, px - 0.06) - Math.PI * 0.5 + (rng() - 0.5) * 0.35;
      const delay = clamp01(0.22 + rn * 0.62 + (rng() - 0.5) * 0.08);
      push(px, py, tz, info.col, size, angR, 1, info.species, delay, info.shimmer);
      const colL = [
        clamp01(info.col[0] * (0.97 + rng() * 0.06)),
        clamp01(info.col[1] * (0.97 + rng() * 0.06)),
        clamp01(info.col[2] * (0.97 + rng() * 0.06)),
      ];
      push(-px, py, tz, colL, size, -angR, 1, info.species, delay, info.shimmer);
      hwCount += 2;
    }
  }

  // --- 3. SCULPTED BUTTERFLY BODY (Head + Thorax + Segmented Tapered Abdomen) ---
  let bodyCount = 0;
  for (let i = 0; i < 420; i++) {
    const t = i / 419; // 0 = abdomen tip (-0.64), 1 = head top (+0.40)
    const y = -0.64 + t * 1.04;
    let halfW;
    if (y > 0.27) {
      // Round head
      const d = (y - 0.335) / 0.068;
      halfW = 0.058 * Math.sqrt(Math.max(0.05, 1 - d * d));
    } else if (y > -0.02) {
      // Plush thorax
      const d = (y - 0.125) / 0.155;
      halfW = 0.078 * Math.sqrt(Math.max(0.08, 1 - d * d));
    } else {
      // Slender tapering segmented abdomen
      const s = (y + 0.64) / 0.62;
      halfW = 0.016 + 0.044 * Math.sin(s * Math.PI * 0.72);
    }
    const x = (rng() - 0.5) * 2.0 * halfW;
    const z = 0.08 + Math.sqrt(Math.max(0, 1 - (x / (halfW + 1e-4)) ** 2)) * 0.055;
    // Fine golden dorsal segment stripes across abdomen!
    const ring = y < 0.02 && Math.sin(y * 58.0) > 0.62;
    const col = ring
      ? lerp3(COL.goldDeep, COL.goldBright, rng())
      : (y > 0.28 ? lerp3(COL.goldDeep, COL.purple, 0.35) : lerp3(COL.bodyDark, COL.purple, 0.45 + rng() * 0.3));
    push(x, y, z, col, 0.015 + rng() * 0.010, (rng() - 0.5) * 0.3, 2, 3, 0.05 + t * 0.18, ring ? 0.98 : 0.45);
    bodyCount++;
  }

  // --- 4. GRACEFUL SYMMETRICAL CURVED ANTENNAE (tipped in glowing gold!) ---
  for (let i = 0; i < 65; i++) {
    const t = i / 64;
    const pt = cubicBezier([0.02, 0.38], [0.06, 0.58], [0.18, 0.78], [0.34, 0.90], t);
    const tip = t > 0.88;
    const col = tip ? COL.pearl : lerp3(COL.goldDeep, COL.goldBright, t);
    const size = tip ? 0.017 + rng() * 0.006 : 0.012 + rng() * 0.005;
    const delay = 0.26 + t * 0.30;
    push(pt[0], pt[1], 0.09, col, size, -0.35 + t * 0.4, 2, 3, delay, 0.96);
    push(-pt[0], pt[1], 0.09, col, size, 0.35 - t * 0.4, 2, 3, delay, 0.96);
    bodyCount += 2;
  }

  // --- 5. TINY COMPANION BUTTERFLIES (orbiting gracefully around the giant butterfly!) ---
  const jewelPalette = [
    COL.pinkBright,
    COL.lavender,
    COL.purple,
    COL.sapphire,
    COL.emerald,
    COL.goldBright,
    COL.pinkSoft,
    COL.cyanBlue,
  ];
  const compCount = 1600;
  for (let i = 0; i < compCount; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 1.05 + rng() * 1.45;
    const tx = Math.cos(a) * rad * 1.35;
    const ty = (rng() - 0.5) * 1.95;
    const tz = Math.sin(a) * rad * 0.75 - 0.25;
    const col = jewelPalette[Math.floor(rng() * jewelPalette.length)];
    const size = 0.016 + rng() * 0.028;
    const spec = Math.floor(rng() * 3);
    push(tx, ty, tz, col, size, rng() * Math.PI * 2, 3, spec, rng(), 0.55 + rng() * 0.45);
  }

  // --- 6. RELEASE SWARM (3,200 tiny glowing butterflies erupting into the sky at New Year 2027!) ---
  const relCount = 3200;
  for (let i = 0; i < relCount; i++) {
    // Sit glowing lightly nestled along the giant butterfly wings & halo before bursting upward!
    const side = rng() > 0.5 ? 1 : -1;
    const u = rng();
    const tx = side * (0.08 + u * 1.15);
    const ty = -0.65 + rng() * 1.45;
    const tz = (rng() - 0.5) * 0.16 + 0.04;
    const col = jewelPalette[Math.floor(rng() * jewelPalette.length)];
    const glowingCol = lerp3(col, COL.goldBright, rng() < 0.35 ? 0.55 : 0.15);
    const size = 0.014 + rng() * 0.024;
    push(tx, ty, tz, glowingCol, size, rng() * Math.PI * 2, 4, Math.floor(rng() * 4), rng(), 0.85 + rng() * 0.15);
  }

  const data = new Float32Array(records);
  const strideFloats = 16;
  const total = data.length / strideFloats;

  return {
    data,
    strideFloats,
    total,
    counts: {
      forewings: fwCount,
      hindwings: hwCount,
      bodyAndAntennae: bodyCount,
      companions: compCount,
      releaseSwarm: relCount,
    },
  };
}
