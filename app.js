import { createButterflyAtlas } from './butterfly-atlas.js';
import { buildGiantButterflySwarm } from './giant-butterfly.js';
import { buildReshuGreetingTargets } from './reshu-greeting.js';
import { EnchantedGarden } from './garden.js';
import { ButterflySoundscape } from './audio.js';

const TIMELINE = {
  duration: 21.0,
  gatherStart: 4.5,
  spiralStart: 9.0,
  formStart: 14.5,
  interactiveReady: 20.2,
};

// =========================================================================
// GLSL SHADERS — THOUSANDS OF TINY 3D BUTTERFLIES
//   Giant Butterfly <-> "Happy New Year, Reshu 💖🦋✨" <-> Giant Butterfly
// =========================================================================
const BFLY_VERT = `#version 300 es
precision highp float;

// Curved hinged miniature butterfly strip (2 quads = 4 triangles)
layout(location = 0) in vec3 aQuadPos;
layout(location = 1) in vec2 aQuadUv;

// Per-instance attributes (divisor = 1)
layout(location = 2) in vec3 aTarget;
layout(location = 3) in vec3 aStart;
layout(location = 4) in vec3 aColor;
layout(location = 5) in vec4 aProps;       // size, angle, role, species
layout(location = 6) in vec3 aTiming;      // delay, phase, shimmer
layout(location = 7) in vec3 aTextTarget;  // exact butterfly-letter position
layout(location = 8) in vec3 aTextColor;   // emerald, pink, lavender & gold palette

uniform mat4 uViewProj;
uniform float uTime;
uniform float uFlapRate;
uniform vec2 uGiantOffset;
uniform float uGiantScale;
uniform float uGiantBank;
uniform float uHover;         // 0..1 gentle glow & flutter boost when hovered/touched
uniform float uMorph;         // 0 = Giant Butterfly, 1 = "Happy New Year, Reshu 💖🦋✨"
uniform float uMorphSwirl;    // 0..1 outward burst + swirling vortex during transition
uniform float uTextScale;     // responsive fit so greeting always reads crisply on mobile & desktop
uniform float uIsLetterFlag;  // unused placeholder not needed (derived from role/text pos)
uniform vec3 uRipplePos;      // x, y, strength
uniform float uRippleRadius;

out vec2 vUv;
out vec3 vColor;
out float vAlpha;
out float vShimmer;
out float vWingTilt;
out float vGlowBoost;

vec3 curlOffset(vec3 p, float t, float seed) {
  return vec3(
    sin(p.y * 1.9 + t * 1.2 + seed) * cos(p.z * 1.6 + t * 0.8),
    sin(p.z * 1.8 + t * 1.0 + seed * 1.3) * cos(p.x * 1.5 + t * 0.9),
    cos(p.x * 2.0 + t * 1.1 + seed * 0.7) * sin(p.y * 1.5 + t * 0.8)
  );
}

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float easeInOutCubic(float t) {
  float x = clamp(t, 0.0, 1.0);
  if (x < 0.5) return 4.0 * x * x * x;
  float u = -2.0 * x + 2.0;
  return 1.0 - (u * u * u) * 0.5;
}

float easeOutCubic(float t) {
  float u = 1.0 - clamp(t, 0.0, 1.0);
  return 1.0 - u * u * u;
}

void main() {
  float size = aProps.x;
  float targetAngle = aProps.y;
  float role = aProps.z; // 0=forewing, 1=hindwing, 2=body/antennae, 3=companion, 4=release/letter pool
  float species = aProps.w;
  float delay = aTiming.x;
  float phase = aTiming.y;
  float shimmer = aTiming.z;

  bool isGiantPart = role < 2.5;
  bool isBody = abs(role - 2.0) < 0.5;
  bool isCompanion = abs(role - 3.0) < 0.5;
  bool isRelease = role > 3.5;

  // --- Act I (0..4.5s): Free colourful flight throughout the enchanted flower garden ---
  float freeSpeed = 0.65 + 0.45 * fract(phase * 3.1);
  vec3 freePos = aStart + vec3(
    sin(uTime * freeSpeed + phase * 2.0) * 0.55,
    cos(uTime * (freeSpeed * 0.8) + phase * 1.3) * 0.34,
    sin(uTime * (freeSpeed * 0.7) + phase * 2.7) * 0.42
  );
  freePos.y = max(freePos.y, -1.08 + 0.12 * sin(uTime * 1.5 + phase));

  // --- Act II & III (4.5..14.5s): Gathering call into a magnificent swirling 3D spiral! ---
  float toGather = smoothstep(4.2, 9.2, uTime);
  float spiralSpin = uTime * (1.25 + 0.35 * fract(phase * 2.3)) + delay * 6.2831;
  float ribbon = fract(phase * 1.7) > 0.5 ? 0.0 : 3.14159;
  float vortexY = -0.82 + 1.85 * delay + sin(uTime * 1.1 + phase) * 0.18;
  float vortexR = mix(0.45, 1.58, sin(clamp(delay, 0.0, 1.0) * 3.14159)) * (0.85 + 0.15 * sin(uTime * 1.4 + phase));
  vec3 spiralPos = vec3(
    cos(spiralSpin + ribbon) * vortexR * 1.15,
    vortexY,
    sin(spiralSpin + ribbon) * vortexR * 0.72 - 0.12
  );
  spiralPos += curlOffset(spiralPos, uTime * 0.85, phase) * 0.18;
  vec3 preFormPos = mix(freePos, spiralPos, easeInOutCubic(toGather));

  // --- Act IV (14.5..20.2s): Formation into the EXACT Giant Butterfly ---
  float fStart = 13.8 + delay * 3.4;
  float settle = clamp((uTime - fStart) / 3.0, 0.0, 1.0);
  float settleEase = easeInOutCubic(settle);

  // --- HIERARCHICAL GIANT 3D WING FLAPPING (hinged along central spine X=0) ---
  vec3 formedPos = aTarget;
  float hoverFlapBoost = 1.0 + uHover * 0.42;
  float giantFlap = sin(uTime * uFlapRate * hoverFlapBoost) * (0.52 + uHover * 0.10);
  float wingStrength = smoothstep(16.5, 20.2, uTime);
  float flapMacroAmt = mix(0.18, 1.0, wingStrength);
  if (!isBody && isGiantPart) {
    float wingDist = abs(aTarget.x);
    float wingLag = wingDist * wingDist * 0.18 * cos(uTime * uFlapRate * hoverFlapBoost);
    float macroAng = (giantFlap - wingLag) * flapMacroAmt;
    float side = aTarget.x >= 0.0 ? 1.0 : -1.0;
    formedPos.x = side * wingDist * cos(macroAng);
    formedPos.z = wingDist * sin(macroAng) + aTarget.z * cos(macroAng * 0.45);
    if (role > 0.5) {
      formedPos.y += sin(uTime * uFlapRate - wingDist * 1.2) * 0.025 * wingStrength;
    }
  } else if (isBody) {
    formedPos.y -= sin(uTime * uFlapRate * hoverFlapBoost) * 0.032 * wingStrength;
  }

  formedPos *= uGiantScale;
  formedPos.xy = rot2(uGiantBank) * formedPos.xy;
  formedPos.x += uGiantOffset.x;
  formedPos.y += uGiantOffset.y;

  vec3 giantOrPre = mix(preFormPos, formedPos, settleEase);
  float midArc = sin(settleEase * 3.14159);
  giantOrPre += vec3(cos(phase * 2.0) * 0.25, sin(phase * 1.7) * 0.18 + 0.12, 0.35 * sin(phase)) * midArc;

  // Companion butterflies playfully orbiting around & behind the giant butterfly
  if (isCompanion) {
    float orbT = uTime * (0.28 + 0.24 * fract(phase * 4.1)) + phase;
    float orbR = length(aTarget.xz) * (0.85 + 0.22 * sin(uTime * 0.55 + phase));
    vec3 orbPos = vec3(
      cos(orbT) * orbR * 1.15 + uGiantOffset.x * 0.5,
      aTarget.y + sin(uTime * 0.72 + phase * 1.8) * 0.28 + uGiantOffset.y * 0.4,
      sin(orbT) * orbR * 0.68 - 0.34
    );
    giantOrPre = mix(preFormPos, orbPos, smoothstep(13.0, 19.5, uTime));
  }

  // Release pool butterflies shimmer softly as subtle golden aura sparks when in Giant Butterfly state
  if (isRelease && uMorph < 0.02 && uMorphSwirl < 0.02) {
    float orbT = uTime * (0.35 + 0.3 * fract(phase * 3.3)) + phase * 2.0;
    vec3 halo = formedPos + vec3(
      cos(orbT) * (0.85 + 0.9 * fract(phase * 2.1)),
      sin(orbT * 0.8 + phase) * 0.75,
      -0.45 - 0.4 * fract(phase * 1.7)
    );
    giantOrPre = mix(preFormPos, halo, smoothstep(13.5, 19.8, uTime));
  }

  // --- STAGE 2 & STAGE 3: SMOOTH BUTTERFLY <-> "Happy New Year, Reshu 💖🦋✨" MORPH ---
  vec3 letterPos = aTextTarget * uTextScale;
  letterPos.y += 0.12; // gently lifted above lower invitation pill!
  // Living delicate breathing flutter on the formed greeting so letters stay crystal-clear & readable
  bool isTextCore = aTextTarget.z > 0.0;
  float letterSway = isTextCore ? 0.005 : 0.065;
  letterPos.x += sin(uTime * 1.35 + phase) * letterSway;
  letterPos.y += cos(uTime * 1.15 + phase * 1.2) * letterSway;
  if (!isTextCore) {
    // Frame halo gently drifts around the greeting
    float hSpin = uTime * 0.16 + phase * 0.05;
    letterPos.xy = rot2(sin(hSpin) * 0.06) * letterPos.xy;
  }

  // Blend smoothly from Giant Butterfly -> Outward Burst & Swirl -> Readable Greeting (and back!)
  float localMorph = clamp((uMorph - delay * 0.28) / 0.72, 0.0, 1.0);
  float morphEase = easeInOutCubic(localMorph);
  vec3 pos = mix(giantOrPre, letterPos, morphEase);

  // Cinematic outward burst & luminous vortex swirl during BOTH transitions (Stage 2 & Stage 3!)
  if (uMorphSwirl > 0.001) {
    float burstAng = phase * 3.1 + delay * 6.2831;
    float swirlAng = burstAng + uMorphSwirl * 3.8 + uTime * 1.6;
    float rBurst = (0.75 + 1.45 * fract(phase * 2.7)) * uMorphSwirl;
    vec3 burstSwirl = vec3(
      cos(swirlAng) * rBurst * 1.35,
      sin(swirlAng * 0.85) * rBurst * 0.82 + sin(phase * 2.1) * 0.35 * uMorphSwirl,
      sin(swirlAng) * rBurst * 0.75 + 0.18 * sin(phase)
    );
    burstSwirl += curlOffset(pos, uTime * 1.25, phase) * 0.36 * uMorphSwirl;
    pos = mix(pos, burstSwirl, easeInOutCubic(min(1.0, uMorphSwirl * 1.15)));
  }

  // --- Interactive click/hover shimmer ripple ---
  float rippleAmt = 0.0;
  if (uRipplePos.z > 0.001) {
    vec2 dp = pos.xy - uRipplePos.xy;
    float distR = length(dp);
    float dr = (distR - uRippleRadius) * 3.4;
    rippleAmt = exp(-(dr * dr)) * uRipplePos.z;
    vec2 dir = distR > 0.001 ? dp / distR : vec2(0.0, 1.0);
    pos.xy += dir * rippleAmt * (isTextCore && morphEase > 0.7 ? 0.025 : 0.095);
    pos.z += rippleAmt * 0.16;
  }

  // --- Individual miniature butterfly wing flapping ---
  float indSpeed = isGiantPart ? mix(8.5, 3.8 + 1.8 * fract(phase), settleEase) : (6.8 + 3.6 * fract(phase * 1.9));
  indSpeed *= (1.0 + uHover * 0.35 * (1.0 - morphEase) + uMorphSwirl * 0.9);
  float indWave = phase + uTime * indSpeed;
  float settledAmp = mix(isBody ? 0.16 : 0.34, isTextCore ? 0.22 : 0.65, morphEase);
  float indAmp = mix(isGiantPart ? mix(0.95, settledAmp, settleEase) : 0.92, 0.98, uMorphSwirl);
  indAmp = min(1.06, indAmp + rippleAmt * 0.55);

  float absX = abs(aQuadPos.x);
  float localWingAng = sin(indWave) * indAmp - 0.12 * (1.0 - absX);

  // Tune butterfly size crisply for readable letters when formed as "Happy New Year, Reshu 💖🦋✨"!
  float letterSize = isTextCore ? clamp(0.017 + 0.006 * fract(phase), 0.016, 0.023) * uTextScale : size * 0.85;
  float giantSize = size * mix(1.28, 1.0, settleEase) * uGiantScale;
  float s = mix(giantSize, letterSize, morphEase);
  s *= (1.0 + uMorphSwirl * 0.42 + uHover * 0.08 * (1.0 - morphEase));

  vec3 local = vec3(aQuadPos.x * s, aQuadPos.y * s * 0.92, 0.0);
  local.x = sign(local.x) * abs(local.x) * cos(localWingAng);
  local.z = abs(local.x) * sin(localWingAng);

  // Rotation alignment
  float flyAng = atan(pos.y, pos.x + 1e-5) + 1.57;
  float giantAng = isGiantPart ? mix(flyAng, targetAngle + uGiantBank, easeOutCubic(settleEase)) : flyAng;
  float letterAng = isTextCore ? sin(uTime * 1.1 + phase) * 0.22 : (flyAng + uTime * 0.4);
  float finalAng = mix(giantAng, letterAng, morphEase);
  if (uMorphSwirl > 0.05) {
    finalAng = mix(finalAng, flyAng + sin(uTime * 2.4 + phase) * 0.5, uMorphSwirl);
  }
  local.xy = rot2(finalAng) * local.xy;

  // Match giant wing 3D fold only when in Giant Butterfly state
  if (!isBody && isGiantPart && morphEase < 0.85) {
    float wingDist = abs(aTarget.x);
    float wingLag = wingDist * wingDist * 0.18 * cos(uTime * uFlapRate * hoverFlapBoost);
    float macroAng = (giantFlap - wingLag) * flapMacroAmt * 0.72 * settleEase * (1.0 - morphEase) * (1.0 - uMorphSwirl);
    float side = aTarget.x >= 0.0 ? 1.0 : -1.0;
    float my = side * macroAng;
    float cx = cos(my), sx = sin(my);
    float nx = local.x * cx + local.z * sx;
    float nz = -local.x * sx + local.z * cx;
    local.x = nx;
    local.z = nz;
  }

  gl_Position = uViewProj * vec4(pos + local, 1.0);

  // Map UV into 2x2 detailed butterfly species atlas
  float col = mod(species, 2.0);
  float row = floor(species * 0.5);
  vUv = vec2((col + aQuadUv.x) * 0.5, (row + aQuadUv.y) * 0.5);

  // Blend smoothly from exact giant butterfly jewel colors -> Reshu greeting emerald/pink/gold colors!
  vec3 c = mix(aColor, aTextColor, morphEase);
  if (uMorphSwirl > 0.02) {
    c = mix(c, vec3(1.0, 0.90, 0.58), 0.28 * uMorphSwirl * shimmer);
  }
  if (rippleAmt > 0.05) {
    c = mix(c, vec3(1.0, 0.94, 0.72), rippleAmt * 0.45);
  }
  vColor = c;
  vShimmer = shimmer;
  vWingTilt = abs(sin(localWingAng));
  vGlowBoost = uHover * (1.0 - morphEase) * 0.55 + uMorphSwirl * 0.70 + (isTextCore ? morphEase * 0.35 : 0.0);

  float baseAlpha = isGiantPart ? 0.96 : (isCompanion ? 0.76 : (isRelease ? 0.56 : 0.85));
  float textAlpha = isTextCore ? 0.98 : 0.46;
  float alpha = mix(baseAlpha, textAlpha, morphEase);
  alpha = mix(alpha, 0.94, uMorphSwirl);
  vAlpha = alpha * smoothstep(0.0, 1.2, uTime);
}`;

const BFLY_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
in vec3 vColor;
in float vAlpha;
in float vShimmer;
in float vWingTilt;
in float vGlowBoost;

uniform sampler2D uAtlas;
uniform float uTime;

out vec4 outColor;

void main() {
  vec4 tex = texture(uAtlas, vUv);
  if (tex.a < 0.08) discard;

  vec3 col = vColor * mix(tex.rgb, vec3(1.0), 0.24);
  col *= mix(0.86, 1.10, smoothstep(0.08, 0.68, tex.a));

  float sWave = max(0.0001, 0.5 + 0.5 * sin(uTime * 3.2 + vShimmer * 20.0 + vUv.x * 18.0));
  float glint = pow(sWave, 7.0) * (vShimmer + vGlowBoost * 0.5);
  float tiltFlash = pow(max(0.0001, vWingTilt), 1.8) * 0.34 * vShimmer;
  col += mix(vColor, vec3(1.0, 0.92, 0.62), 0.62) * (glint * 0.42 + tiltFlash + vGlowBoost * 0.20);

  outColor = vec4(clamp(col, 0.0, 1.0), tex.a * vAlpha);
}`;

// =========================================================================
// MINIMAL 4x4 MATRIX HELPERS
// =========================================================================
function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function mat4LookAt(eye, target, up) {
  const zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  const zl = Math.hypot(zx, zy, zz) || 1;
  const z0 = zx / zl, z1 = zy / zl, z2 = zz / zl;
  const xx = up[1] * z2 - up[2] * z1;
  const xy = up[2] * z0 - up[0] * z2;
  const xz = up[0] * z1 - up[1] * z0;
  const xl = Math.hypot(xx, xy, xz) || 1;
  const x0 = xx / xl, x1 = xy / xl, x2 = xz / xl;
  const y0 = z1 * x2 - z2 * x1;
  const y1 = z2 * x0 - z0 * x2;
  const y2 = z0 * x1 - z1 * x0;
  return new Float32Array([
    x0, y0, z0, 0, x1, y1, z1, 0, x2, y2, z2, 0,
    -(x0 * eye[0] + x1 * eye[1] + x2 * eye[2]),
    -(y0 * eye[0] + y1 * eye[1] + y2 * eye[2]),
    -(z0 * eye[0] + z1 * eye[1] + z2 * eye[2]),
    1,
  ]);
}

function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    const b0 = b[i * 4], b1 = b[i * 4 + 1], b2 = b[i * 4 + 2], b3 = b[i * 4 + 3];
    out[i * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[i * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[i * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[i * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function createProgram(gl, vsSrc, fsSrc) {
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile failed');
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) || 'Program link failed');
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return prog;
}

function buildButterflyMesh() {
  const positions = new Float32Array([
    -1,  1, 0,   0,  1, 0,   1,  1, 0,
    -1, -1, 0,   0, -1, 0,   1, -1, 0,
  ]);
  const uvs = new Float32Array([
    0, 0,   0.5, 0,   1, 0,
    0, 1,   0.5, 1,   1, 1,
  ]);
  const indices = new Uint16Array([
    0, 3, 1,  1, 3, 4,
    1, 4, 2,  2, 4, 5,
  ]);
  return { positions, uvs, indices };
}

class GiantButterflyApp {
  constructor() {
    this.stageEl = document.getElementById('stage');
    this.canvas = document.getElementById('gl-canvas');
    this.loader = document.getElementById('loader');
    this.invite1 = document.getElementById('invite-stage1');
    this.invite3 = document.getElementById('invite-stage3');
    this.chapterLabel = document.getElementById('chapter-label');
    this.chapterDot = document.getElementById('chapter-dot');
    this.timelineEl = document.getElementById('timeline');
    this.timeReadout = document.getElementById('time-readout');
    this.btnPlay = document.getElementById('btn-play');
    this.iconPlay = document.getElementById('icon-play');
    this.iconPause = document.getElementById('icon-pause');
    this.btnReplay = document.getElementById('btn-replay');
    this.btnSound = document.getElementById('btn-sound');
    this.btnFullscreen = document.getElementById('btn-fullscreen');
    this.btnFlap = document.getElementById('btn-flap');
    this.btnGreetingJump = document.getElementById('btn-greeting-jump');
    this.countBadge = document.getElementById('particle-count');
    this.enterOverlay = document.getElementById('enter-overlay');
    this.btnEnter = document.getElementById('btn-enter');
    this.musicWidget = document.getElementById('music-widget');
    this.mwPlay = document.getElementById('mw-play');
    this.mwIconPlay = document.getElementById('mw-icon-play');
    this.mwIconPause = document.getElementById('mw-icon-pause');
    this.mwMute = document.getElementById('mw-mute');
    this.mwIconVol = document.getElementById('mw-icon-vol');
    this.mwIconMuted = document.getElementById('mw-icon-muted');
    this.mwVolume = document.getElementById('mw-volume');

    this.sound = new ButterflySoundscape('assets/music.mp3');
    this.sound.preload();
    this.entered = false;

    this.gl = this.canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!this.gl) {
      document.getElementById('webgl-error').hidden = false;
      this.loader.classList.add('hidden');
      return;
    }

    this.time = 0.0;
    this.playing = true;
    this.lastFrame = performance.now();
    this.mouseTarget = { x: 0, y: 0 };
    this.mouseCur = { x: 0, y: 0 };
    this.hoverTarget = 0;
    this.hoverCur = 0;
    this.ripple = { x: 0, y: 0, strength: 0, radius: 0 };
    this.hudTimer = null;
    this.isScrubbing = false;

    // Interactive 3-stage finale state machine (strict lock prevents double-click interruption!)
    // 'intro' -> 'idle_butterfly' -> 'to_greeting' -> 'greeting_hold' -> 'to_butterfly' -> 'recreated_butterfly'
    this.finaleState = 'intro';
    this.stateElapsed = 0.0;
    this.morph = 0.0;
    this.morphSwirl = 0.0;

    this.flapModes = [
      { label: 'Wings: Majestic', rate: 1.55 },
      { label: 'Wings: Gentle', rate: 0.95 },
      { label: 'Wings: Lively', rate: 2.35 },
    ];
    this.flapIdx = 0;

    this._init();
  }

  _init() {
    const gl = this.gl;
    this.garden = new EnchantedGarden(gl);

    // Build exact existing Giant Butterfly swarm (unchanged shape, colors & quality!)
    const swarm = buildGiantButterflySwarm();
    const greeting = buildReshuGreetingTargets(swarm.data, swarm.total, swarm.strideFloats);
    this.totalInstances = swarm.total;
    this.countBadge.textContent = `${swarm.total.toLocaleString()} butterflies`;

    this.bflyProg = createProgram(gl, BFLY_VERT, BFLY_FRAG);

    const atlasCanvas = createButterflyAtlas();
    this.atlasTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const mesh = buildButterflyMesh();
    this.indexCount = mesh.indices.length;
    this.bflyVao = gl.createVertexArray();
    gl.bindVertexArray(this.bflyVao);

    const pb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const ub = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ub);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.uvs, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    const byteStride = swarm.strideFloats * 4;
    const instBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, swarm.data, gl.STATIC_DRAW);

    const bindInst = (loc, count, off) => {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, count, gl.FLOAT, false, byteStride, off * 4);
      gl.vertexAttribDivisor(loc, 1);
    };
    bindInst(2, 3, 0);  // aTarget
    bindInst(3, 3, 3);  // aStart
    bindInst(4, 3, 6);  // aColor
    bindInst(5, 4, 9);  // aProps (size, angle, role, species)
    bindInst(6, 3, 13); // aTiming (delay, phase, shimmer)

    // Bind greeting letter target & emerald/pink/gold color buffers
    const tPosBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tPosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, greeting.textTargets, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(7);
    gl.vertexAttribPointer(7, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(7, 1);

    const tColBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tColBuf);
    gl.bufferData(gl.ARRAY_BUFFER, greeting.textColors, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(8);
    gl.vertexAttribPointer(8, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(8, 1);

    gl.bindVertexArray(null);

    this.uBfly = {
      vp: gl.getUniformLocation(this.bflyProg, 'uViewProj'),
      time: gl.getUniformLocation(this.bflyProg, 'uTime'),
      flapRate: gl.getUniformLocation(this.bflyProg, 'uFlapRate'),
      giantOff: gl.getUniformLocation(this.bflyProg, 'uGiantOffset'),
      giantScale: gl.getUniformLocation(this.bflyProg, 'uGiantScale'),
      giantBank: gl.getUniformLocation(this.bflyProg, 'uGiantBank'),
      hover: gl.getUniformLocation(this.bflyProg, 'uHover'),
      morph: gl.getUniformLocation(this.bflyProg, 'uMorph'),
      morphSwirl: gl.getUniformLocation(this.bflyProg, 'uMorphSwirl'),
      textScale: gl.getUniformLocation(this.bflyProg, 'uTextScale'),
      ripplePos: gl.getUniformLocation(this.bflyProg, 'uRipplePos'),
      rippleRad: gl.getUniformLocation(this.bflyProg, 'uRippleRadius'),
      atlas: gl.getUniformLocation(this.bflyProg, 'uAtlas'),
    };

    // Match timeline max cleanly to interactive-ready formation
    if (this.timelineEl) this.timelineEl.max = String(TIMELINE.duration);

    this._bindEvents();
    this._resize();
    this._bumpHud();

    const params = new URLSearchParams(window.location.search);
    if (params.has('t') || params.has('stage')) {
      this.enterOverlay?.classList.add('hidden');
      this.entered = true;
    }
    if (params.has('t')) {
      const tVal = parseFloat(params.get('t'));
      if (!Number.isNaN(tVal)) this.time = Math.max(0, tVal);
    }
    const stageParam = params.get('stage');
    if (stageParam === 'butterfly') {
      this.time = TIMELINE.interactiveReady + 0.5;
      this.finaleState = 'idle_butterfly';
    } else if (stageParam === 'greeting') {
      this.time = TIMELINE.interactiveReady + 2.0;
      this.finaleState = 'greeting_hold';
      this.stateElapsed = 4.5;
      this.morph = 1.0;
    } else if (stageParam === 'recreated') {
      this.time = TIMELINE.interactiveReady + 2.0;
      this.finaleState = 'recreated_butterfly';
      this.morph = 0.0;
    }
    if (params.get('paused') === '1') {
      this.playing = false;
      this._syncPlayIcon();
    }

    requestAnimationFrame(() => this.loader.classList.add('hidden'));
    this.lastFrame = performance.now();
    requestAnimationFrame((now) => this._tick(now));
  }

  _triggerInteractiveMagic(clientX, clientY) {
    // Strictly block accidental double-clicks/taps while a morph transition is running!
    if (this.finaleState === 'to_greeting' || this.finaleState === 'to_butterfly') {
      return;
    }

    if (clientX != null && clientY != null) {
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      const aspect = rect.width / Math.max(1, rect.height);
      const camZ = this._computeCameraZ(aspect);
      const halfH = Math.tan((42 * Math.PI) / 360) * camZ;
      this.ripple.x = nx * halfH * aspect;
      this.ripple.y = ny * halfH;
      this.ripple.strength = 1.0;
      this.ripple.radius = 0.04;
    }

    if (this.finaleState === 'idle_butterfly' || this.finaleState === 'recreated_butterfly') {
      // STAGE 2: Giant Butterfly breaks apart -> swirls -> forms "Happy New Year, Reshu 💖🦋✨"!
      this.finaleState = 'to_greeting';
      this.stateElapsed = 0.0;
      this.sound.syncStage('spiral');
    } else if (this.finaleState === 'greeting_hold' && this.stateElapsed >= 1.2) {
      // STAGE 3: Butterfly letters dissolve -> swirl -> recreate the EXACT same giant butterfly!
      this.finaleState = 'to_butterfly';
      this.stateElapsed = 0.0;
      this.sound.syncStage('transition');
    }
    this._bumpHud();
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._resize());

    window.addEventListener('pointermove', (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      this.mouseTarget.x = nx;
      this.mouseTarget.y = ny;
      // Detect gentle hover near centre giant butterfly
      const dist = Math.hypot(nx * 1.1, ny * 1.15);
      this.hoverTarget = dist < 0.72 ? 1.0 - dist / 0.72 : 0.0;
      this._bumpHud();
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoverTarget = 0;
    });

    this.canvas.addEventListener('click', (e) => {
      if (this.finaleState === 'idle_butterfly' || this.finaleState === 'greeting_hold' || this.finaleState === 'recreated_butterfly') {
        this._triggerInteractiveMagic(e.clientX, e.clientY);
      } else {
        // Regular golden shimmer ripple during intro stages
        const rect = this.canvas.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        const aspect = rect.width / Math.max(1, rect.height);
        const camZ = this._computeCameraZ(aspect);
        const halfH = Math.tan((42 * Math.PI) / 360) * camZ;
        this.ripple.x = nx * halfH * aspect;
        this.ripple.y = ny * halfH;
        this.ripple.strength = 1.0;
        this.ripple.radius = 0.04;
      }
      this._bumpHud();
    });

    this.invite1?.addEventListener('click', (e) => {
      e.stopPropagation();
      this._triggerInteractiveMagic(window.innerWidth * 0.5, window.innerHeight * 0.48);
    });

    this.invite3?.addEventListener('click', (e) => {
      e.stopPropagation();
      this._triggerInteractiveMagic(window.innerWidth * 0.5, window.innerHeight * 0.48);
    });

    this.btnPlay.addEventListener('click', () => {
      this.playing = !this.playing;
      this._syncPlayIcon();
    });

    this.btnReplay.addEventListener('click', () => {
      this.time = 0.0;
      this.finaleState = 'intro';
      this.stateElapsed = 0.0;
      this.morph = 0.0;
      this.morphSwirl = 0.0;
      this.playing = true;
      this._syncPlayIcon();
      this._bumpHud();
    });

    this.timelineEl.addEventListener('pointerdown', () => { this.isScrubbing = true; });
    window.addEventListener('pointerup', () => { this.isScrubbing = false; });
    this.timelineEl.addEventListener('input', () => {
      this.time = parseFloat(this.timelineEl.value);
      if (this.time < TIMELINE.interactiveReady) {
        this.finaleState = 'intro';
        this.morph = 0.0;
        this.morphSwirl = 0.0;
      } else {
        this.finaleState = 'idle_butterfly';
      }
      this._updateHud();
    });

    // Music widget synced to ONE single audio instance (never restarts during butterfly morph!)
    const syncMusicUI = (st) => {
      const playingSound = st.isPlaying && !st.isMuted;
      this.musicWidget?.classList.toggle('playing', playingSound);
      if (this.mwIconPlay && this.mwIconPause) {
        this.mwIconPlay.style.display = st.isPlaying ? 'none' : 'block';
        this.mwIconPause.style.display = st.isPlaying ? 'block' : 'none';
      }
      if (this.mwIconVol && this.mwIconMuted) {
        const showMute = st.isMuted || st.volume <= 0.005;
        this.mwIconVol.style.display = showMute ? 'none' : 'block';
        this.mwIconMuted.style.display = showMute ? 'block' : 'none';
      }
      if (this.mwVolume && document.activeElement !== this.mwVolume) {
        this.mwVolume.value = String(st.isMuted ? 0 : st.volume);
      }
      this.btnSound.classList.toggle('active', playingSound);
      document.getElementById('sound-icon').textContent = playingSound ? '♫' : '♪';
    };
    this.sound.onChange(syncMusicUI);
    syncMusicUI(this.sound.getState());

    this.btnEnter?.addEventListener('click', () => {
      this.entered = true;
      this.enterOverlay?.classList.add('hidden');
      this.time = 0.0;
      this.finaleState = 'intro';
      this.morph = 0.0;
      this.morphSwirl = 0.0;
      this.playing = true;
      this._syncPlayIcon();
      this.sound.syncStage('garden');
      this.sound.start();
      this._bumpHud();
    });

    this.mwPlay?.addEventListener('click', () => { this.sound.toggle(); this._bumpHud(); });
    this.mwMute?.addEventListener('click', () => {
      if (!this.sound.isPlaying && this.sound.isMuted) {
        this.sound.setMuted(false);
        this.sound.start();
      } else {
        this.sound.toggleMute();
      }
      this._bumpHud();
    });
    this.mwVolume?.addEventListener('input', () => {
      this.sound.setVolume(parseFloat(this.mwVolume.value));
      this._bumpHud();
    });
    this.btnSound.addEventListener('click', () => { this.sound.toggle(); this._bumpHud(); });

    this.btnFullscreen.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    });

    document.querySelectorAll('.stage-pill[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.time = parseFloat(btn.dataset.jump);
        this.finaleState = this.time >= TIMELINE.interactiveReady - 0.5 ? 'idle_butterfly' : 'intro';
        this.morph = 0.0;
        this.morphSwirl = 0.0;
        this.stateElapsed = 0.0;
        this.playing = true;
        this._syncPlayIcon();
        this._bumpHud();
      });
    });

    this.btnGreetingJump?.addEventListener('click', () => {
      this.entered = true;
      this.enterOverlay?.classList.add('hidden');
      if (this.time < TIMELINE.interactiveReady) {
        this.time = TIMELINE.interactiveReady + 0.2;
      }
      this.finaleState = 'to_greeting';
      this.stateElapsed = 0.0;
      this.playing = true;
      this._syncPlayIcon();
      this._bumpHud();
    });

    this.btnFlap.addEventListener('click', () => {
      this.flapIdx = (this.flapIdx + 1) % this.flapModes.length;
      this.btnFlap.textContent = this.flapModes[this.flapIdx].label;
      this._bumpHud();
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        this.playing = !this.playing;
        this._syncPlayIcon();
      } else if (e.key === 'r' || e.key === 'R') {
        this.btnReplay.click();
      } else if (e.key === 'f' || e.key === 'F') {
        this.btnFullscreen.click();
      }
    });
  }

  _bumpHud() {
    document.body.classList.remove('hud-idle');
    clearTimeout(this.hudTimer);
    this.hudTimer = setTimeout(() => {
      if (this.time > TIMELINE.formStart) {
        document.body.classList.add('hud-idle');
      }
    }, 3600);
  }

  _syncPlayIcon() {
    this.iconPlay.style.display = this.playing ? 'none' : 'block';
    this.iconPause.style.display = this.playing ? 'block' : 'none';
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
  }

  _computeCameraZ(aspect) {
    return aspect < 1.1 ? (2.35 / Math.max(0.45, aspect)) : 3.65;
  }

  _updateFinaleState(dt) {
    if (this.finaleState === 'intro') {
      if (this.time >= TIMELINE.interactiveReady) {
        this.finaleState = 'idle_butterfly';
        this.stateElapsed = 0.0;
        this.sound.syncStage('giant');
      }
      return;
    }

    this.stateElapsed += dt;

    if (this.finaleState === 'to_greeting') {
      // Smooth 6.2s cinematic transition: break apart -> swirl -> gather into "Happy New Year, Reshu 💖🦋✨"!
      const dur = 6.2;
      const p = Math.min(1.0, this.stateElapsed / dur);
      // Outward burst & swirl peaks gracefully at mid-transition (p=0.38)
      const sEnv = Math.sin(Math.pow(p, 0.85) * Math.PI);
      this.morphSwirl = Math.max(0, sEnv * sEnv * 0.92);
      // Morph smoothly over the full arc into exact letter shape
      this.morph = Math.min(1.0, Math.max(0.0, (p - 0.14) / 0.78));

      if (p >= 1.0) {
        this.finaleState = 'greeting_hold';
        this.stateElapsed = 0.0;
        this.morph = 1.0;
        this.morphSwirl = 0.0;
        this.sound.syncStage('release');
      }
    } else if (this.finaleState === 'to_butterfly') {
      // Smooth 6.4s cinematic return: letters dissolve -> swirl -> recreate EXACT giant butterfly!
      const dur = 6.4;
      const p = Math.min(1.0, this.stateElapsed / dur);
      const sEnv = Math.sin(Math.pow(p, 0.85) * Math.PI);
      this.morphSwirl = Math.max(0, sEnv * sEnv * 0.95);
      this.morph = 1.0 - Math.min(1.0, Math.max(0.0, (p - 0.14) / 0.78));

      if (p >= 1.0) {
        this.finaleState = 'recreated_butterfly';
        this.stateElapsed = 0.0;
        this.morph = 0.0;
        this.morphSwirl = 0.0;
        this.sound.syncStage('giant');
      }
    }
  }

  _updateHud() {
    const t = Math.min(this.time, TIMELINE.duration);
    if (!this.isScrubbing) {
      this.timelineEl.value = t.toFixed(2);
    }
    const mins = Math.floor(t / 60);
    const secs = Math.floor(t % 60);
    this.timeReadout.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    let label = 'Enchanted Garden Swarm';
    let color = '#f872b8';
    let musicStage = 'garden';

    if (this.finaleState === 'to_greeting') {
      label = 'Transforming for Reshu…';
      color = '#ffe284';
      musicStage = 'spiral';
    } else if (this.finaleState === 'greeting_hold') {
      label = 'Happy New Year, Reshu';
      color = '#ff86c8';
      musicStage = 'release';
    } else if (this.finaleState === 'to_butterfly') {
      label = 'Recreating Giant Butterfly…';
      color = '#4be6b0';
      musicStage = 'transition';
    } else if (this.finaleState === 'idle_butterfly' || this.finaleState === 'recreated_butterfly') {
      label = this.finaleState === 'recreated_butterfly' ? 'The Magic Lives On' : 'Touch the Butterfly';
      color = '#b88aff';
      musicStage = 'giant';
    } else if (this.time >= TIMELINE.formStart) {
      label = 'Giant Butterfly Awakens';
      color = '#b88aff';
      musicStage = this.time < TIMELINE.formStart + 1.8 ? 'transition' : 'giant';
    } else if (this.time >= TIMELINE.spiralStart) {
      label = 'The Swirling Spiral';
      color = '#6ab8ff';
      musicStage = 'spiral';
    } else if (this.time >= TIMELINE.gatherStart) {
      label = 'Gathering to the Centre';
      color = '#f6d884';
      musicStage = 'gather';
    }

    if (this.entered && this.finaleState === 'intro') {
      this.sound.syncStage(musicStage);
    }

    if (this.chapterLabel.textContent !== label) {
      this.chapterLabel.textContent = label;
      this.chapterDot.style.background = color;
      this.chapterDot.style.boxShadow = `0 0 10px ${color}`;
    }

    // Show Stage 1 glowing invitation once giant butterfly settles (and hide cleanly during transitions/greeting)
    const showInvite1 = (this.finaleState === 'idle_butterfly' && this.stateElapsed >= 0.4)
      || (this.finaleState === 'recreated_butterfly' && this.stateElapsed >= 1.4);
    this.invite1?.classList.toggle('visible', showInvite1);

    // Show Stage 3 glowing invitation after greeting has been displayed for a few seconds!
    const showInvite3 = this.finaleState === 'greeting_hold' && this.stateElapsed >= 3.6;
    this.invite3?.classList.toggle('visible', showInvite3);

    // Update cursor affordance
    const isInteractive = this.finaleState === 'idle_butterfly'
      || this.finaleState === 'recreated_butterfly'
      || (this.finaleState === 'greeting_hold' && this.stateElapsed >= 1.2);
    const isTrans = this.finaleState === 'to_greeting' || this.finaleState === 'to_butterfly';
    this.stageEl?.classList.toggle('interactive-ready', isInteractive);
    this.stageEl?.classList.toggle('transitioning', isTrans);

    // Active stage pill highlight
    const activeJump = this.time >= TIMELINE.formStart ? '19.8' : (this.time >= TIMELINE.spiralStart ? '11.2' : '1.0');
    document.querySelectorAll('.stage-pill[data-jump]').forEach((p) => {
      p.classList.toggle('active', this.finaleState !== 'greeting_hold' && this.finaleState !== 'to_greeting' && p.dataset.jump === activeJump);
    });
    this.btnGreetingJump?.classList.toggle('active', this.finaleState === 'greeting_hold' || this.finaleState === 'to_greeting');
  }

  _tick(now) {
    const dt = Math.min(0.05, Math.max(0.0, (now - this.lastFrame) * 0.001));
    this.lastFrame = now;
    if (this.playing && this.entered) {
      this.time += dt;
      this._updateFinaleState(dt);
    }

    this.mouseCur.x += (this.mouseTarget.x - this.mouseCur.x) * Math.min(1, dt * 4.2);
    this.mouseCur.y += (this.mouseTarget.y - this.mouseCur.y) * Math.min(1, dt * 4.2);
    this.hoverCur += (this.hoverTarget - this.hoverCur) * Math.min(1, dt * 4.5);

    if (this.ripple.strength > 0.001) {
      this.ripple.radius += dt * 1.6;
      this.ripple.strength *= Math.pow(0.22, dt);
    }

    const gl = this.gl;
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);

    // Gentle living floating hover in the centre of the screen (keeps butterfly poised symmetrically!)
    const floatX = Math.sin(this.time * 0.42) * 0.08 * (1.0 - this.morph);
    const floatY = 0.16 + Math.sin(this.time * 1.05) * 0.06 * (1.0 - this.morph);
    const bank = Math.sin(this.time * 0.48) * 0.05 * (1.0 - this.morph);
    const gScale = 0.96 + this.hoverCur * 0.04;

    // Responsive greeting scale so "Happy New Year, Reshu 💖🦋✨" reads crisply on iPhone, Android, tablet & desktop!
    const textScale = aspect < 0.72 ? Math.max(0.54, aspect * 0.86) : (aspect < 1.15 ? 0.82 : 1.0);
    const formationGlow = Math.max(0, Math.min(1, (this.time - 13.5) / 5.5)) + this.hoverCur * 0.25 + this.morphSwirl * 0.35;

    const camZ = this._computeCameraZ(aspect);
    const eye = [
      this.mouseCur.x * (0.28 + 0.08 * (1 - this.morph)) + Math.sin(this.time * 0.18) * 0.06,
      -this.mouseCur.y * 0.16 + Math.cos(this.time * 0.14) * 0.04,
      camZ,
    ];
    const view = mat4LookAt(eye, [0, 0.02, 0], [0, 1, 0]);
    const proj = mat4Perspective((42 * Math.PI) / 180, aspect, 0.1, 30.0);
    const vp = mat4Multiply(proj, view);

    // 1. Existing enchanted twilight flower garden (100% preserved!)
    this.garden.render(vp, this.time, aspect, [floatX, floatY], Math.min(1.4, formationGlow), this.dpr || 1);

    // 2. Thousands of living butterflies forming Giant Butterfly <-> "Happy New Year, Reshu 💖🦋✨"
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.bflyProg);
    gl.bindVertexArray(this.bflyVao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    gl.uniform1i(this.uBfly.atlas, 0);
    gl.uniformMatrix4fv(this.uBfly.vp, false, vp);
    gl.uniform1f(this.uBfly.time, this.time);
    gl.uniform1f(this.uBfly.flapRate, this.flapModes[this.flapIdx].rate);
    gl.uniform2f(this.uBfly.giantOff, floatX, floatY);
    gl.uniform1f(this.uBfly.giantScale, gScale);
    gl.uniform1f(this.uBfly.giantBank, bank);
    gl.uniform1f(this.uBfly.hover, this.hoverCur);
    gl.uniform1f(this.uBfly.morph, this.morph);
    gl.uniform1f(this.uBfly.morphSwirl, this.morphSwirl);
    gl.uniform1f(this.uBfly.textScale, textScale);
    gl.uniform3f(this.uBfly.ripplePos, this.ripple.x, this.ripple.y, this.ripple.strength);
    gl.uniform1f(this.uBfly.rippleRad, this.ripple.radius);
    gl.drawElementsInstanced(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0, this.totalInstances);

    this._updateHud();
    requestAnimationFrame((t) => this._tick(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new GiantButterflyApp();
});
