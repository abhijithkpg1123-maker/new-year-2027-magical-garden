/**
 * Enchanted Magical Flower Garden Background & Meadow Renderer (Pure WebGL2).
 * Renders:
 *   1. Deep twilight sky with twinkling stars, soft moonlit glow & dreamy aurora wisps.
 *   2. Rolling dark meadow hills & golden ground mist with dynamic shadow/light pool
 *      tracking the giant butterfly gliding overhead!
 *   3. 280 glowing swaying stylized flowers in pink, lavender, purple, blue, emerald & gold.
 *   4. 480 drifting golden fireflies & glowing garden pollen orbs.
 */

const SKY_VERT = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.999, 1.0);
}`;

const SKY_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform float uTime;
uniform float uAspect;
uniform vec2 uButterflyXY;
uniform float uFormationGlow; // 0..1 brightens golden moonlit halo as giant butterfly forms!

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  vec2 uv = vUv;

  // Enchanted twilight-to-midnight sky gradient
  vec3 zenith = vec3(0.016, 0.018, 0.068);
  vec3 midSky = vec3(0.058, 0.036, 0.135);
  vec3 horizon = vec3(0.14, 0.075, 0.21);
  vec3 col = mix(horizon, midSky, smoothstep(0.14, 0.56, uv.y));
  col = mix(col, zenith, smoothstep(0.50, 1.0, uv.y));

  // Subtle flowing emerald-lavender aurora ribbons in upper sky
  float aur = noise(vec2(uv.x * 3.8 + uTime * 0.06, uv.y * 2.2 - uTime * 0.03));
  float aurD = (uv.y - 0.68 - 0.08 * sin(uv.x * 4.5 + uTime * 0.18)) * 4.2;
  float aurBand = exp(-(aurD * aurD));
  vec3 aurCol = mix(vec3(0.10, 0.42, 0.36), vec3(0.36, 0.16, 0.52), aur);
  col += aurCol * aurBand * (0.14 + 0.10 * aur);

  // Soft golden moonlit aura centered behind the soaring giant butterfly
  vec2 bUv = vec2(0.5 + uButterflyXY.x * 0.22, 0.56 + uButterflyXY.y * 0.18);
  vec2 bd = (uv - bUv) * vec2(uAspect, 1.0);
  float br = length(bd);
  float pulse = 0.92 + 0.08 * sin(uTime * 0.9);
  col += vec3(0.58, 0.40, 0.18) * exp(-br * br * 3.8) * (0.18 + 0.44 * uFormationGlow) * pulse;
  col += vec3(0.34, 0.14, 0.36) * exp(-br * br * 1.4) * (0.15 + 0.22 * uFormationGlow);

  // Crisp twinkling starfield above horizon
  if (uv.y > 0.20) {
    vec2 g = floor(uv * vec2(150.0 * uAspect, 150.0));
    vec2 gv = fract(uv * vec2(150.0 * uAspect, 150.0)) - 0.5;
    float rnd = hash(g);
    if (rnd > 0.991) {
      float tw = 0.3 + 0.7 * sin(uTime * (1.2 + rnd * 3.0) + rnd * 60.0);
      float star = exp(-dot(gv, gv) * 52.0) * tw * smoothstep(0.20, 0.42, uv.y);
      col += mix(vec3(1.0, 0.90, 0.68), vec3(0.75, 0.86, 1.0), fract(rnd * 13.7)) * star * 0.68;
    }
  }

  // Rolling distant misty garden hill (back ridge)
  float hill1 = 0.235 + 0.035 * sin(uv.x * 3.2 + 0.6) + 0.015 * sin(uv.x * 7.5);
  if (uv.y < hill1) {
    float depth = clamp((hill1 - uv.y) / max(0.01, hill1), 0.0, 1.0);
    vec3 hCol = mix(vec3(0.06, 0.11, 0.13), vec3(0.018, 0.034, 0.046), depth);
    col = mix(col, hCol, smoothstep(hill1, hill1 - 0.014, uv.y));
  }

  // Soft golden-rose horizon mist floating over the meadow
  float mistD = (uv.y - 0.225) * 9.5;
  float mist = exp(-(mistD * mistD));
  col += vec3(0.24, 0.16, 0.28) * mist * 0.42;

  // Foreground lush meadow ground plane
  float hill2 = 0.185 + 0.028 * cos(uv.x * 4.1 - 0.4) + 0.010 * sin(uv.x * 9.0 + 1.1);
  if (uv.y < hill2) {
    float depth = clamp((hill2 - uv.y) / max(0.01, hill2), 0.0, 1.0);
    vec3 meadow = mix(vec3(0.045, 0.13, 0.10), vec3(0.012, 0.040, 0.035), depth);
    // Soft dynamic shadow + warm golden rim reflection directly beneath the giant butterfly!
    float shX = (uv.x - (0.5 + uButterflyXY.x * 0.24)) * uAspect;
    float shY = (uv.y - 0.105) * 3.8;
    float shR2 = shX * shX + shY * shY;
    float shadow = exp(-shR2 * 7.5) * uFormationGlow;
    float glowRim = exp(-shR2 * 2.4) * uFormationGlow;
    meadow *= (1.0 - 0.42 * shadow);
    meadow += vec3(0.32, 0.24, 0.12) * glowRim * 0.35;
    col = mix(col, meadow, smoothstep(hill2, hill2 - 0.012, uv.y));
  }

  // Subtle dithering against banding
  col += (hash(uv * 888.0 + fract(uTime)) - 0.5) * 0.004;
  outColor = vec4(col, 1.0);
}`;

const FLOWER_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aQuad;     // [-1..1]
layout(location = 1) in vec4 aPosScale; // x, y, z, scale
layout(location = 2) in vec4 aColSeed;  // r, g, b, seed

uniform mat4 uViewProj;
uniform float uTime;
uniform vec2 uButterflyXY;
uniform float uFormationGlow;

out vec2 vUv;
out vec3 vColor;
out float vGlow;

void main() {
  float seed = aColSeed.w;
  float sway = sin(uTime * (0.9 + 0.5 * fract(seed * 7.1)) + seed * 30.0) * 0.045;
  vec3 pos = aPosScale.xyz;
  pos.x += sway * (aQuad.y * 0.5 + 0.5);
  float s = aPosScale.w;

  // Billboard facing camera subtly swaying
  vec3 local = vec3(aQuad.x * s, aQuad.y * s * 1.15, 0.0);
  gl_Position = uViewProj * vec4(pos + local, 1.0);

  vUv = aQuad;
  vColor = aColSeed.rgb;
  // Blossoms gently illuminate warmer as the giant butterfly glides over them!
  float dB = abs(pos.x - uButterflyXY.x);
  vGlow = (0.72 + 0.28 * sin(uTime * 1.4 + seed * 19.0)) + exp(-dB * dB * 1.6) * uFormationGlow * 0.45;
}`;

const FLOWER_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vColor;
in float vGlow;
out vec4 outColor;

void main() {
  vec2 p = vUv;
  // Soft emerald stem below blossom center
  float stem = 0.0;
  if (p.y < -0.05) {
    float sx = abs(p.x - 0.04 * sin(p.y * 3.0));
    stem = smoothstep(0.065, 0.015, sx) * smoothstep(-1.0, -0.1, p.y);
  }
  // Delicate 5-petal luminous flower head centered at (0, 0.15)
  vec2 fp = p - vec2(0.0, 0.16);
  float r = length(fp);
  float a = atan(fp.y, fp.x + 1e-5);
  float petals = 0.40 + 0.18 * cos(a * 5.0);
  float blossom = smoothstep(petals + 0.08, petals - 0.10, r);
  float core = exp(-r * r * 36.0);
  float halo = exp(-r * r * 6.5) * 0.34;

  vec3 stemCol = vec3(0.10, 0.44, 0.28);
  vec3 petalCol = vColor * vGlow * (0.85 + 0.35 * (1.0 - r));
  vec3 coreCol = vec3(1.0, 0.90, 0.48) * 1.15;

  vec3 col = stemCol * stem;
  col = mix(col, petalCol, blossom);
  col += coreCol * core;
  col += vColor * halo * vGlow;

  float alpha = clamp(max(max(stem * 0.85, blossom * 0.92), max(core, halo)), 0.0, 1.0);
  if (alpha < 0.04) discard;
  outColor = vec4(col, alpha);
}`;

const DUST_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aDust; // x, y, z, seed
uniform mat4 uViewProj;
uniform float uTime;
uniform float uDpr;
out float vAlpha;
out vec3 vColor;

void main() {
  float s = aDust.w;
  float dx = sin(uTime * (0.28 + s * 0.30) + s * 22.0) * 0.22;
  float dy = mod(aDust.y + uTime * (0.05 + s * 0.08) + 1.6, 3.3) - 1.6;
  float dz = cos(uTime * (0.24 + s * 0.26) + s * 14.0) * 0.18;
  vec4 clip = uViewProj * vec4(aDust.x + dx, dy, aDust.z + dz, 1.0);
  gl_Position = clip;
  float dist = max(1.2, clip.w);
  gl_PointSize = clamp((10.0 + 20.0 * s) * uDpr / dist, 1.5, 22.0);
  float tw = 0.4 + 0.6 * sin(uTime * (1.6 + s * 2.5) + s * 40.0);
  vAlpha = tw * (0.28 + 0.55 * s);
  if (s < 0.42) vColor = vec3(1.0, 0.88, 0.48);
  else if (s < 0.68) vColor = vec3(0.98, 0.54, 0.80);
  else if (s < 0.86) vColor = vec3(0.76, 0.58, 1.0);
  else vColor = vec3(0.32, 0.94, 0.72);
}`;

const DUST_FRAG = `#version 300 es
precision highp float;
in float vAlpha;
in vec3 vColor;
out vec4 outColor;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float r2 = dot(p, p);
  if (r2 > 0.25) discard;
  outColor = vec4(vColor, exp(-r2 * 17.0) * vAlpha);
}`;

function compileProg(gl, vsSrc, fsSrc) {
  const c = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || 'Garden shader compile error');
    }
    return sh;
  };
  const p = gl.createProgram();
  const vs = c(gl.VERTEX_SHADER, vsSrc);
  const fs = c(gl.FRAGMENT_SHADER, fsSrc);
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || 'Garden program link error');
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return p;
}

export class EnchantedGarden {
  constructor(gl) {
    this.gl = gl;
    this.skyProg = compileProg(gl, SKY_VERT, SKY_FRAG);
    this.flowerProg = compileProg(gl, FLOWER_VERT, FLOWER_FRAG);
    this.dustProg = compileProg(gl, DUST_VERT, DUST_FRAG);

    this.uSky = {
      time: gl.getUniformLocation(this.skyProg, 'uTime'),
      aspect: gl.getUniformLocation(this.skyProg, 'uAspect'),
      bxy: gl.getUniformLocation(this.skyProg, 'uButterflyXY'),
      glow: gl.getUniformLocation(this.skyProg, 'uFormationGlow'),
    };
    this.uFlower = {
      vp: gl.getUniformLocation(this.flowerProg, 'uViewProj'),
      time: gl.getUniformLocation(this.flowerProg, 'uTime'),
      bxy: gl.getUniformLocation(this.flowerProg, 'uButterflyXY'),
      glow: gl.getUniformLocation(this.flowerProg, 'uFormationGlow'),
    };
    this.uDust = {
      vp: gl.getUniformLocation(this.dustProg, 'uViewProj'),
      time: gl.getUniformLocation(this.dustProg, 'uTime'),
      dpr: gl.getUniformLocation(this.dustProg, 'uDpr'),
    };

    this.skyVao = gl.createVertexArray();

    // --- Build 280 luminous stylized flowers along the rolling meadow ---
    const flowerCount = 280;
    this.flowerCount = flowerCount;
    const palette = [
      [0.98, 0.44, 0.74], // lotus pink
      [0.82, 0.56, 1.00], // lavender
      [0.58, 0.28, 0.92], // royal purple
      [0.28, 0.68, 1.00], // sapphire blue
      [0.22, 0.90, 0.66], // emerald glow
      [1.00, 0.82, 0.36], // warm gold
    ];
    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const instPos = new Float32Array(flowerCount * 4);
    const instCol = new Float32Array(flowerCount * 4);
    for (let i = 0; i < flowerCount; i++) {
      const z = -1.9 + Math.random() * 2.1; // layered depth across meadow
      const x = (Math.random() - 0.5) * (6.8 - z * 1.4);
      const y = -1.24 + (z + 1.9) * -0.05 + (Math.random() - 0.5) * 0.14;
      const scale = 0.08 + Math.random() * 0.12;
      instPos[i * 4] = x;
      instPos[i * 4 + 1] = y;
      instPos[i * 4 + 2] = z;
      instPos[i * 4 + 3] = scale;
      const c = palette[Math.floor(Math.random() * palette.length)];
      instCol[i * 4] = c[0];
      instCol[i * 4 + 1] = c[1];
      instCol[i * 4 + 2] = c[2];
      instCol[i * 4 + 3] = Math.random();
    }

    this.flowerVao = gl.createVertexArray();
    gl.bindVertexArray(this.flowerVao);

    const qb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const pb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(gl.ARRAY_BUFFER, instPos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);

    const cb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cb);
    gl.bufferData(gl.ARRAY_BUFFER, instCol, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);

    // --- Build 480 glowing garden fireflies & pollen dust ---
    const dustCount = 480;
    this.dustCount = dustCount;
    const dustArr = new Float32Array(dustCount * 4);
    for (let i = 0; i < dustCount; i++) {
      dustArr[i * 4] = (Math.random() - 0.5) * 7.6;
      dustArr[i * 4 + 1] = (Math.random() - 0.5) * 3.3;
      dustArr[i * 4 + 2] = (Math.random() - 0.5) * 4.0 - 0.4;
      dustArr[i * 4 + 3] = Math.random();
    }
    this.dustVao = gl.createVertexArray();
    gl.bindVertexArray(this.dustVao);
    const db = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, db);
    gl.bufferData(gl.ARRAY_BUFFER, dustArr, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  render(vp, time, aspect, bxy, formationGlow, dpr) {
    const gl = this.gl;

    // 1. Twilight sky, aurora, moonlit halo, distant hills & dynamic shadow pool
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.skyProg);
    gl.bindVertexArray(this.skyVao);
    gl.uniform1f(this.uSky.time, time);
    gl.uniform1f(this.uSky.aspect, aspect);
    gl.uniform2f(this.uSky.bxy, bxy[0], bxy[1]);
    gl.uniform1f(this.uSky.glow, formationGlow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 2. Glowing swaying flowers across the meadow
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.flowerProg);
    gl.bindVertexArray(this.flowerVao);
    gl.uniformMatrix4fv(this.uFlower.vp, false, vp);
    gl.uniform1f(this.uFlower.time, time);
    gl.uniform2f(this.uFlower.bxy, bxy[0], bxy[1]);
    gl.uniform1f(this.uFlower.glow, formationGlow);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.flowerCount);

    // 3. Drifting golden & jewel fireflies (additive glow)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.useProgram(this.dustProg);
    gl.bindVertexArray(this.dustVao);
    gl.uniformMatrix4fv(this.uDust.vp, false, vp);
    gl.uniform1f(this.uDust.time, time);
    gl.uniform1f(this.uDust.dpr, dpr || 1);
    gl.drawArrays(gl.POINTS, 0, this.dustCount);
  }
}
