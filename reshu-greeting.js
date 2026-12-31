/**
 * Procedural Butterfly-Formed Greeting Target Generator for Reshu.
 * Renders "Happy New Year," / "Reshu" PLUS sculpted heart, mini-butterfly, and sparkle icons
 * onto an offscreen canvas and maps EVERY existing giant-butterfly particle to a crisp readable
 * letter coordinate in emerald green, lotus pink, lavender, and molten gold!
 *
 * ZERO ordinary text overlaid — 100% of the greeting letters & icons are formed by the butterflies themselves.
 */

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

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function lerp3(a, b, t) {
  const k = clamp01(t);
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

const PAL = {
  goldBright: [1.00, 0.89, 0.44],
  goldWarm: [0.96, 0.72, 0.24],
  pinkBright: [1.00, 0.42, 0.72],
  pinkSoft: [1.00, 0.68, 0.84],
  emerald: [0.16, 0.88, 0.60],
  emeraldSoft: [0.34, 0.94, 0.72],
  lavender: [0.80, 0.60, 1.00],
  pearl: [1.00, 0.96, 0.92],
};

function drawHeart(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.72);
  ctx.bezierCurveTo(cx - r * 1.15, cy + r * 0.06, cx - r * 1.02, cy - r * 0.92, cx, cy - r * 0.30);
  ctx.bezierCurveTo(cx + r * 1.02, cy - r * 0.92, cx + r * 1.15, cy + r * 0.06, cx, cy + r * 0.72);
  ctx.closePath();
  ctx.fill();
}

function drawMiniButterfly(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  for (const sgn of [-1, 1]) {
    ctx.save();
    ctx.scale(sgn, 1);
    // Forewing
    ctx.beginPath();
    ctx.moveTo(0.06 * r, -0.10 * r);
    ctx.bezierCurveTo(0.35 * r, -0.92 * r, 1.12 * r, -0.95 * r, 1.08 * r, -0.25 * r);
    ctx.bezierCurveTo(1.04 * r, 0.14 * r, 0.56 * r, 0.22 * r, 0.06 * r, 0.10 * r);
    ctx.closePath();
    ctx.fill();
    // Hindwing
    ctx.beginPath();
    ctx.moveTo(0.06 * r, 0.08 * r);
    ctx.bezierCurveTo(0.42 * r, 0.05 * r, 0.88 * r, 0.32 * r, 0.72 * r, 0.78 * r);
    ctx.bezierCurveTo(0.54 * r, 1.04 * r, 0.16 * r, 0.90 * r, 0.06 * r, 0.34 * r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Slender body
  ctx.beginPath();
  ctx.ellipse(0, 0.05 * r, 0.09 * r, 0.48 * r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFourPointStar(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = (i % 2 === 0) ? r : r * 0.28;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Generates exact per-instance attributes for the butterfly-shaped greeting:
 *   textTargets: Float32Array (total * 3)  — world x, y, z
 *   textColors : Float32Array (total * 3)  — jewel RGB matching emerald, pink & gold palette
 */
export function buildReshuGreetingTargets(swarmData, total, strideFloats) {
  const rng = mulberry32(202702);

  // High-resolution offscreen canvas representing world box x∈[-1.55, +1.55], y∈[-0.78, +0.78]
  const W = 1240;
  const H = 620;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  // Color-coded semantic zones drawn on RGB channels:
  //   R=255, G=0,   B=0   -> Line 1: "Happy New Year,"
  //   R=0,   G=255, B=0   -> Line 2: "Reshu"
  //   R=0,   G=0,   B=255 -> Heart icon (💖)
  //   R=255, G=255, B=0   -> Mini butterfly icon (🦋)
  //   R=255, G=0,   B=255 -> Sparkles (✨)

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Line 1: "Happy New Year," (bold crisp serif-like geometric stroke for maximum readability!)
  ctx.fillStyle = 'rgb(255, 0, 0)';
  ctx.font = '700 108px "Georgia", "Times New Roman", serif';
  ctx.fillText('Happy New Year,', W * 0.5, H * 0.30);

  // Line 2: "Reshu" with generous breathing room before the sculpted heart, mini-butterfly & sparkle icons!
  ctx.fillStyle = 'rgb(0, 255, 0)';
  ctx.font = '700 184px "Georgia", "Times New Roman", serif';
  const reshuCenterX = W * 0.335;
  const reshuY = H * 0.65;
  ctx.fillText('Reshu', reshuCenterX, reshuY);

  // Sculpted Heart icon (💖) — pure living pink butterflies!
  ctx.fillStyle = 'rgb(0, 0, 255)';
  drawHeart(ctx, W * 0.665, reshuY + 4, 48);

  // Sculpted Mini Butterfly icon (🦋) — pure emerald & lavender butterflies!
  ctx.fillStyle = 'rgb(255, 255, 0)';
  drawMiniButterfly(ctx, W * 0.795, reshuY - 6, 54);

  // Sculpted Sparkles cluster (✨) — pure molten gold butterflies!
  ctx.fillStyle = 'rgb(255, 0, 255)';
  drawFourPointStar(ctx, W * 0.905, reshuY - 36, 32);
  drawFourPointStar(ctx, W * 0.940, reshuY + 14, 18);
  drawFourPointStar(ctx, W * 0.880, reshuY + 34, 14);
  // Subtle sparkle accent above left side of line 1 for balance
  drawFourPointStar(ctx, W * 0.10, H * 0.24, 16);
  drawFourPointStar(ctx, W * 0.90, H * 0.24, 16);

  const imgData = ctx.getImageData(0, 0, W, H).data;

  // Collect tight sampled pixel pools per semantic zone
  const letterPts = []; // { x, y, z, col }
  const step = 4.2;
  const dy = step * 0.866;

  const toWorldX = (px) => ((px / W) * 2 - 1) * 1.48;
  const toWorldY = (py) => (1 - (py / H) * 2) * 0.74;

  for (let row = 0, y = 4; y < H - 4; row++, y += dy) {
    const off = (row & 1) ? step * 0.5 : 0;
    for (let x = 4 + off; x < W - 4; x += step) {
      const ix = Math.round(x);
      const iy = Math.round(y);
      const idx = (iy * W + ix) * 4;
      const a = imgData[idx + 3];
      if (a < 130) continue;

      const r = imgData[idx];
      const g = imgData[idx + 1];
      const b = imgData[idx + 2];

      const jx = (rng() - 0.5) * 0.004;
      const jy = (rng() - 0.5) * 0.004;
      const wx = toWorldX(x) + jx;
      const wy = toWorldY(y) + jy;
      const tX = clamp01(x / W);

      let col;
      let wz = 0.08 + rng() * 0.04;

      if (r > 180 && g > 180 && b < 80) {
        // Mini butterfly icon (🦋): emerald + pink + lavender jewel gradient!
        const dist = clamp01(Math.hypot(x - W * 0.795, y - (reshuY - 6)) / 54);
        col = dist < 0.45 ? lerp3(PAL.goldBright, PAL.emerald, dist / 0.45) : lerp3(PAL.emeraldSoft, PAL.lavender, (dist - 0.45) / 0.55);
        wz = 0.14;
      } else if (r > 180 && b > 180 && g < 80) {
        // Sparkles (✨): radiant molten gold + pearl!
        col = lerp3(PAL.goldBright, PAL.pearl, 0.35 + rng() * 0.45);
        wz = 0.16;
      } else if (b > 180 && r < 80 && g < 80) {
        // Heart icon (💖): lush lotus pink & champagne core!
        const dist = clamp01(Math.hypot(x - W * 0.665, y - (reshuY + 4)) / 48);
        col = dist < 0.38 ? lerp3(PAL.pearl, PAL.pinkSoft, dist / 0.38) : lerp3(PAL.pinkBright, PAL.pinkSoft, rng() * 0.5);
        wz = 0.15;
      } else if (g > 180 && r < 80) {
        // "Reshu": breathtaking flowing pink -> gold -> emerald highlight gradient!
        const u = clamp01((x - W * 0.08) / (W * 0.50));
        if (u < 0.5) {
          col = lerp3(PAL.pinkBright, PAL.goldBright, u * 2.0);
        } else {
          col = lerp3(PAL.goldBright, PAL.emeraldSoft, (u - 0.5) * 2.0);
        }
        wz = 0.14 + Math.sin(u * Math.PI) * 0.03;
      } else {
        // "Happy New Year,": radiant champagne gold with warm rose & emerald accents!
        col = lerp3(PAL.goldBright, PAL.pinkSoft, 0.18 + 0.25 * Math.sin(tX * Math.PI * 2.0) * 0.5 + 0.15);
        wz = 0.12;
      }

      letterPts.push({ x: wx, y: wy, z: wz, col });
    }
  }

  // Shuffle deterministically so butterflies from ALL parts of the giant butterfly weave seamlessly into the letters!
  for (let i = letterPts.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = letterPts[i];
    letterPts[i] = letterPts[j];
    letterPts[j] = tmp;
  }

  const textTargets = new Float32Array(total * 3);
  const textColors = new Float32Array(total * 3);
  const nLetters = letterPts.length;

  // Assign letter targets cleanly to giant-butterfly parts FIRST (roles 0, 1, 2),
  // then borrow release-swarm butterflies (role 4) if needed so ZERO stroke pixels are ever dropped!
  const giantIdx = [];
  const releaseIdx = [];
  const otherIdx = [];
  for (let i = 0; i < total; i++) {
    const role = swarmData[i * strideFloats + 11];
    if (role < 2.5) giantIdx.push(i);
    else if (role > 3.5) releaseIdx.push(i);
    else otherIdx.push(i);
  }

  let cursor = 0;
  const assignPool = (pool, isPrimary) => {
    for (let k = 0; k < pool.length; k++) {
      const i = pool[k];
      const base3 = i * 3;
      if (cursor < nLetters) {
        const p = letterPts[cursor++];
        textTargets[base3] = p.x;
        textTargets[base3 + 1] = p.y;
        textTargets[base3 + 2] = p.z;
        textColors[base3] = p.col[0];
        textColors[base3 + 1] = p.col[1];
        textColors[base3 + 2] = p.col[2];
      } else if (isPrimary) {
        // Gentle glowing elliptical halo ring framing the greeting (NEVER obscuring letters!)
        const a = rng() * Math.PI * 2;
        const rx = 1.66 + rng() * 0.28;
        const ry = 0.88 + rng() * 0.20;
        textTargets[base3] = Math.cos(a) * rx;
        textTargets[base3 + 1] = Math.sin(a) * ry + 0.02;
        textTargets[base3 + 2] = -0.35 - rng() * 0.35;
        const haloCol = rng() < 0.35 ? PAL.goldBright : (rng() < 0.65 ? PAL.pinkSoft : PAL.emerald);
        textColors[base3] = haloCol[0];
        textColors[base3 + 1] = haloCol[1];
        textColors[base3 + 2] = haloCol[2];
      } else {
        // Ambient sparkles drifting gracefully behind & outside the greeting
        const a = rng() * Math.PI * 2;
        const rx = 1.62 + rng() * 1.15;
        const ry = 0.84 + rng() * 0.78;
        textTargets[base3] = Math.cos(a) * rx;
        textTargets[base3 + 1] = Math.sin(a) * ry + 0.04;
        textTargets[base3 + 2] = -0.58 - rng() * 0.65;
        textColors[base3] = swarmData[i * strideFloats + 6];
        textColors[base3 + 1] = swarmData[i * strideFloats + 7];
        textColors[base3 + 2] = swarmData[i * strideFloats + 8];
      }
    }
  };

  assignPool(giantIdx, true);
  assignPool(releaseIdx, false);
  assignPool(otherIdx, false);

  return { textTargets, textColors, letterCount: Math.min(cursor, nLetters), totalSampled: nLetters };
}
