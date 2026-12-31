/**
 * Procedural 4-species high-resolution butterfly wing atlas (2048x1024).
 * Each cell (512x1024 or 1024x512 -> 2x2 grid of 1024x512 cells, single butterfly centered facing +Y).
 * Actually we store ONE RIGHT WING per cell mirrored in shader, OR full top-down symmetric butterfly per cell.
 * Storing a FULL symmetric butterfly in a 2x2 grid (each cell 1024x1024 => 2048x2048 atlas) lets the vertex shader
 * hinge smoothly along U=0.5 (x=0 center spine) to flap left & right wings independently in true 3D!
 */

export function createButterflyAtlas() {
  const size = 1024; // 2x2 grid of 512x512 cells (fast generation, razor-sharp with mipmaps)
  const cell = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Cell 0 (top-left): Swallowtail / Royal Gown (large clothing & silhouette)
  drawButterflyCell(ctx, 0, 0, cell, 'swallowtail');
  // Cell 1 (top-right): Iridescent Morpho (hair & sapphire sheen)
  drawButterflyCell(ctx, cell, 0, cell, 'morpho');
  // Cell 2 (bottom-left): Emerald Silk / Brushfoot (outfit emerald & pink)
  drawButterflyCell(ctx, 0, cell, cell, 'silk');
  // Cell 3 (bottom-right): Gossamer Micro (high-fill clean wings for face, eyes, glasses, earrings)
  drawButterflyCell(ctx, cell, cell, cell, 'gossamer');

  return canvas;
}

function drawButterflyCell(ctx, ox, oy, s, species) {
  ctx.save();
  ctx.translate(ox + s * 0.5, oy + s * 0.52);
  const scale = s * 0.43;

  // Draw mirrored right and left wings (right=+1, left=-1)
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);

    // --- FORE WING ---
    ctx.beginPath();
    if (species === 'swallowtail') {
      ctx.moveTo(0.03 * scale, -0.14 * scale);
      ctx.bezierCurveTo(0.32 * scale, -0.68 * scale, 0.78 * scale, -0.88 * scale, 1.00 * scale, -0.64 * scale);
      ctx.bezierCurveTo(1.06 * scale, -0.46 * scale, 0.96 * scale, -0.14 * scale, 0.72 * scale, 0.06 * scale);
      ctx.bezierCurveTo(0.50 * scale, 0.20 * scale, 0.20 * scale, 0.16 * scale, 0.04 * scale, 0.08 * scale);
    } else if (species === 'morpho') {
      ctx.moveTo(0.03 * scale, -0.12 * scale);
      ctx.bezierCurveTo(0.30 * scale, -0.74 * scale, 0.80 * scale, -0.90 * scale, 1.02 * scale, -0.58 * scale);
      ctx.bezierCurveTo(1.05 * scale, -0.26 * scale, 0.90 * scale, 0.02 * scale, 0.62 * scale, 0.14 * scale);
      ctx.bezierCurveTo(0.38 * scale, 0.22 * scale, 0.16 * scale, 0.16 * scale, 0.03 * scale, 0.08 * scale);
    } else if (species === 'silk') {
      ctx.moveTo(0.03 * scale, -0.12 * scale);
      ctx.bezierCurveTo(0.28 * scale, -0.70 * scale, 0.76 * scale, -0.84 * scale, 0.98 * scale, -0.50 * scale);
      ctx.bezierCurveTo(1.02 * scale, -0.20 * scale, 0.84 * scale, 0.08 * scale, 0.54 * scale, 0.16 * scale);
      ctx.bezierCurveTo(0.30 * scale, 0.20 * scale, 0.14 * scale, 0.15 * scale, 0.03 * scale, 0.08 * scale);
    } else {
      // Gossamer: fuller, softer, clean wings so micro-butterflies faithfully carry facial color
      ctx.moveTo(0.02 * scale, -0.16 * scale);
      ctx.bezierCurveTo(0.28 * scale, -0.72 * scale, 0.78 * scale, -0.84 * scale, 0.98 * scale, -0.44 * scale);
      ctx.bezierCurveTo(1.00 * scale, -0.12 * scale, 0.82 * scale, 0.16 * scale, 0.52 * scale, 0.22 * scale);
      ctx.bezierCurveTo(0.28 * scale, 0.24 * scale, 0.12 * scale, 0.18 * scale, 0.02 * scale, 0.10 * scale);
    }
    ctx.closePath();

    const fg = ctx.createRadialGradient(
      0.20 * scale, -0.20 * scale, 0.05 * scale,
      0.56 * scale, -0.34 * scale, 0.86 * scale
    );
    if (species === 'gossamer') {
      // Pure luminous brightness so micro-butterflies faithfully carry real facial pixels!
      fg.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      fg.addColorStop(0.76, 'rgba(253, 251, 250, 0.98)');
      fg.addColorStop(0.95, 'rgba(238, 234, 238, 0.94)');
      fg.addColorStop(1.0, 'rgba(218, 212, 220, 0.88)');
    } else if (species === 'morpho') {
      fg.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      fg.addColorStop(0.55, 'rgba(232, 240, 255, 0.97)');
      fg.addColorStop(0.82, 'rgba(150, 175, 220, 0.95)');
      fg.addColorStop(0.95, 'rgba(52, 62, 92, 0.94)');
      fg.addColorStop(1.0, 'rgba(26, 32, 52, 0.88)');
    } else if (species === 'swallowtail') {
      fg.addColorStop(0.0, 'rgba(255, 252, 242, 0.98)');
      fg.addColorStop(0.52, 'rgba(246, 240, 232, 0.96)');
      fg.addColorStop(0.80, 'rgba(196, 182, 170, 0.95)');
      fg.addColorStop(0.94, 'rgba(72, 62, 58, 0.94)');
      fg.addColorStop(1.0, 'rgba(34, 28, 26, 0.88)');
    } else {
      fg.addColorStop(0.0, 'rgba(255, 255, 252, 0.98)');
      fg.addColorStop(0.58, 'rgba(242, 238, 236, 0.96)');
      fg.addColorStop(0.85, 'rgba(182, 170, 175, 0.94)');
      fg.addColorStop(1.0, 'rgba(66, 56, 62, 0.90)');
    }
    ctx.fillStyle = fg;
    ctx.fill();

    // Subtle delicate forewing veins
    drawWingVeins(ctx, scale, species, true);

    // Subtle marginal pearl spots on swallowtail/morpho/silk
    if (species !== 'gossamer') {
      ctx.save();
      ctx.fillStyle = species === 'morpho' ? 'rgba(235, 246, 255, 0.72)' : 'rgba(255, 248, 224, 0.65)';
      const spots = [
        [0.86, -0.58, 0.030],
        [0.91, -0.45, 0.026],
        [0.89, -0.32, 0.024],
        [0.82, -0.19, 0.022],
        [0.72, -0.07, 0.020],
      ];
      for (const [sx, sy, r] of spots) {
        ctx.beginPath();
        ctx.ellipse(sx * scale, sy * scale, r * scale * 1.15, r * scale * 0.78, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // --- HIND WING ---
    ctx.beginPath();
    if (species === 'swallowtail') {
      ctx.moveTo(0.03 * scale, 0.06 * scale);
      ctx.bezierCurveTo(0.28 * scale, 0.02 * scale, 0.64 * scale, 0.14 * scale, 0.72 * scale, 0.42 * scale);
      ctx.bezierCurveTo(0.75 * scale, 0.56 * scale, 0.64 * scale, 0.68 * scale, 0.54 * scale, 0.72 * scale);
      // Signature graceful swallowtail extension
      ctx.bezierCurveTo(0.58 * scale, 0.88 * scale, 0.54 * scale, 0.99 * scale, 0.46 * scale, 1.00 * scale);
      ctx.bezierCurveTo(0.42 * scale, 0.92 * scale, 0.46 * scale, 0.80 * scale, 0.40 * scale, 0.76 * scale);
      ctx.bezierCurveTo(0.26 * scale, 0.82 * scale, 0.10 * scale, 0.74 * scale, 0.05 * scale, 0.54 * scale);
      ctx.bezierCurveTo(0.02 * scale, 0.36 * scale, 0.02 * scale, 0.20 * scale, 0.03 * scale, 0.06 * scale);
    } else if (species === 'morpho') {
      ctx.moveTo(0.03 * scale, 0.06 * scale);
      ctx.bezierCurveTo(0.28 * scale, 0.06 * scale, 0.66 * scale, 0.20 * scale, 0.74 * scale, 0.48 * scale);
      ctx.bezierCurveTo(0.78 * scale, 0.70 * scale, 0.58 * scale, 0.86 * scale, 0.34 * scale, 0.84 * scale);
      ctx.bezierCurveTo(0.16 * scale, 0.82 * scale, 0.04 * scale, 0.64 * scale, 0.03 * scale, 0.38 * scale);
      ctx.closePath();
    } else if (species === 'silk') {
      ctx.moveTo(0.03 * scale, 0.06 * scale);
      ctx.bezierCurveTo(0.28 * scale, 0.06 * scale, 0.64 * scale, 0.20 * scale, 0.70 * scale, 0.46 * scale);
      ctx.bezierCurveTo(0.72 * scale, 0.68 * scale, 0.52 * scale, 0.82 * scale, 0.28 * scale, 0.78 * scale);
      ctx.bezierCurveTo(0.12 * scale, 0.74 * scale, 0.04 * scale, 0.56 * scale, 0.03 * scale, 0.34 * scale);
      ctx.closePath();
    } else {
      ctx.moveTo(0.02 * scale, 0.06 * scale);
      ctx.bezierCurveTo(0.26 * scale, 0.06 * scale, 0.64 * scale, 0.18 * scale, 0.72 * scale, 0.46 * scale);
      ctx.bezierCurveTo(0.74 * scale, 0.70 * scale, 0.54 * scale, 0.84 * scale, 0.28 * scale, 0.80 * scale);
      ctx.bezierCurveTo(0.10 * scale, 0.76 * scale, 0.02 * scale, 0.56 * scale, 0.02 * scale, 0.32 * scale);
      ctx.closePath();
    }
    ctx.closePath();

    const hg = ctx.createRadialGradient(
      0.16 * scale, 0.26 * scale, 0.04 * scale,
      0.40 * scale, 0.48 * scale, 0.68 * scale
    );
    if (species === 'gossamer') {
      hg.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      hg.addColorStop(0.78, 'rgba(251, 248, 250, 0.98)');
      hg.addColorStop(1.0, 'rgba(222, 216, 224, 0.90)');
    } else if (species === 'morpho') {
      hg.addColorStop(0.0, 'rgba(250, 252, 255, 0.98)');
      hg.addColorStop(0.56, 'rgba(220, 232, 255, 0.96)');
      hg.addColorStop(0.84, 'rgba(112, 138, 188, 0.94)');
      hg.addColorStop(1.0, 'rgba(28, 34, 54, 0.90)');
    } else {
      hg.addColorStop(0.0, 'rgba(255, 252, 244, 0.98)');
      hg.addColorStop(0.58, 'rgba(238, 230, 224, 0.95)');
      hg.addColorStop(0.86, 'rgba(148, 134, 128, 0.93)');
      hg.addColorStop(1.0, 'rgba(42, 34, 34, 0.88)');
    }
    ctx.fillStyle = hg;
    ctx.fill();

    drawWingVeins(ctx, scale, species, false);

    // Subtle delicate scalloped edge highlight on hindwing
    if (species === 'swallowtail') {
      ctx.fillStyle = 'rgba(255, 244, 210, 0.58)';
      for (let i = 0; i < 4; i++) {
        const a = 0.25 + i * 0.28;
        ctx.beginPath();
        ctx.arc((0.18 + Math.sin(a) * 0.44) * scale, (0.36 + Math.cos(a) * 0.34) * scale, 0.025 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // --- SLENDER BODY (THORAX + ABDOMEN + HEAD + ANTENNAE) ---
  ctx.fillStyle = species === 'gossamer' ? 'rgba(188, 176, 182, 0.42)' : 'rgba(24, 20, 26, 0.92)';
  // Thorax
  ctx.beginPath();
  ctx.ellipse(0, -0.04 * scale, 0.052 * scale, 0.16 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Abdomen
  ctx.beginPath();
  ctx.ellipse(0, 0.30 * scale, 0.036 * scale, 0.25 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head
  ctx.beginPath();
  ctx.arc(0, -0.22 * scale, 0.046 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Delicate curved antennae
  if (species !== 'gossamer') {
    ctx.strokeStyle = 'rgba(30, 24, 30, 0.88)';
    ctx.lineWidth = Math.max(1.5, 0.014 * scale);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 0.018 * scale, -0.25 * scale);
      ctx.quadraticCurveTo(side * 0.12 * scale, -0.46 * scale, side * 0.22 * scale, -0.56 * scale);
      ctx.stroke();
      ctx.fillStyle = 'rgba(42, 34, 42, 0.9)';
      ctx.beginPath();
      ctx.arc(side * 0.225 * scale, -0.565 * scale, 0.020 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawWingVeins(ctx, scale, species, isFore) {
  ctx.save();
  ctx.strokeStyle = species === 'gossamer'
    ? 'rgba(190, 182, 188, 0.08)'
    : 'rgba(34, 28, 36, 0.34)';
  ctx.lineWidth = species === 'gossamer' ? Math.max(1.0, 0.008 * scale) : Math.max(1.3, 0.015 * scale);
  ctx.lineCap = 'round';

  if (isFore) {
    const rays = [
      [0.10, -0.10, 0.92, -0.58],
      [0.10, -0.06, 0.96, -0.42],
      [0.10, -0.02, 0.90, -0.24],
      [0.10, 0.02, 0.78, -0.06],
      [0.08, 0.05, 0.56, 0.08],
    ];
    for (const [x0, y0, x1, y1] of rays) {
      ctx.beginPath();
      ctx.moveTo(x0 * scale, y0 * scale);
      ctx.quadraticCurveTo(((x0 + x1) * 0.52) * scale, (y0 * 0.35 + y1 * 0.65) * scale, x1 * scale, y1 * scale);
      ctx.stroke();
    }
  } else {
    const rays = [
      [0.08, 0.12, 0.64, 0.38],
      [0.08, 0.18, 0.62, 0.56],
      [0.06, 0.24, 0.48, 0.72],
      [0.05, 0.28, 0.26, 0.74],
    ];
    for (const [x0, y0, x1, y1] of rays) {
      ctx.beginPath();
      ctx.moveTo(x0 * scale, y0 * scale);
      ctx.quadraticCurveTo(((x0 + x1) * 0.46) * scale, (y0 * 0.4 + y1 * 0.6) * scale, x1 * scale, y1 * scale);
      ctx.stroke();
    }
  }
  ctx.restore();
}
