import { useEffect, useRef, useState } from 'react';
import { ResilientImage } from './ResilientImage';

interface HeroLivingSceneProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  variant: 'seokchon' | 'seokchon-calm' | 'complex' | 'hanriver';
  className?: string;
}

interface CoverTransform {
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
}

interface FallingLeaf {
  u0: number;
  v0: number;
  fallSpeed: number;
  swayAmp: number;
  swayFreq: number;
  size: number;
  phase: number;
  tint: string;
}

// Subtle willow leaves drifting down from the overhanging branches
const DRIFTING_LEAVES: FallingLeaf[] = [
  { u0: 0.16, v0: 0.18, fallSpeed: 0.02, swayAmp: 0.018, swayFreq: 0.55, size: 7, phase: 0.2, tint: 'rgba(84, 114, 52, 0.72)' },
  { u0: 0.28, v0: 0.12, fallSpeed: 0.017, swayAmp: 0.021, swayFreq: 0.48, size: 6, phase: 2.1, tint: 'rgba(104, 134, 62, 0.64)' },
  { u0: 0.76, v0: 0.14, fallSpeed: 0.019, swayAmp: 0.024, swayFreq: 0.52, size: 6.5, phase: 3.8, tint: 'rgba(78, 106, 48, 0.68)' },
  { u0: 0.89, v0: 0.26, fallSpeed: 0.022, swayAmp: 0.019, swayFreq: 0.6, size: 7.5, phase: 5.1, tint: 'rgba(66, 94, 42, 0.72)' },
  { u0: 0.36, v0: 0.46, fallSpeed: 0.015, swayAmp: 0.015, swayFreq: 0.44, size: 5.5, phase: 1.4, tint: 'rgba(112, 142, 66, 0.58)' },
];

function computeCoverTransform(
  canvasW: number,
  canvasH: number,
  imgW: number,
  imgH: number
): CoverTransform {
  const scale = Math.max(canvasW / imgW, canvasH / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const drawX = (canvasW - drawW) * 0.5;
  const drawY = (canvasH - drawH) * 0.5;
  return { drawX, drawY, drawW, drawH };
}

const VERTEX_SHADER_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// GLSL fragment shader for photorealistic swaying willow branches (optional via u_treeSway), flowing lake water, and drifting clouds
const FRAGMENT_SHADER_SEOKCHON = `
precision highp float;
uniform sampler2D u_tex;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_imgSize;
uniform float u_treeSway;
varying vec2 v_uv;

vec2 toImageUv(vec2 screenUv) {
  float canvasAspect = u_resolution.x / max(u_resolution.y, 1.0);
  float imgAspect = u_imgSize.x / max(u_imgSize.y, 1.0);
  vec2 uv = vec2(screenUv.x, 1.0 - screenUv.y);
  if (canvasAspect > imgAspect) {
    float scale = imgAspect / canvasAspect;
    uv.y = (uv.y - 0.5) * scale + 0.5;
  } else {
    float scale = canvasAspect / imgAspect;
    uv.x = (uv.x - 0.5) * scale + 0.5;
  }
  return uv;
}

float foliageWeight(vec3 c) {
  float greenExcess = c.g - max(c.r * 0.92, c.b * 0.95);
  float isGreen = smoothstep(-0.01, 0.09, greenExcess);
  float luma = dot(c, vec3(0.299, 0.587, 0.114));
  float isDarkLeaf = smoothstep(0.62, 0.34, luma);
  return max(isGreen, isDarkLeaf * 0.88);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float cloudFbm(vec2 p) {
  float v = 0.0;
  v += 0.55 * vnoise(p);
  v += 0.30 * vnoise(p * 2.1 + vec2(4.2, 1.7));
  v += 0.15 * vnoise(p * 4.3 + vec2(9.1, 3.4));
  return v;
}

void main() {
  vec2 uv = toImageUv(v_uv);
  vec3 baseCol = texture2D(u_tex, clamp(uv, 0.001, 0.999)).rgb;
  float fMask = foliageWeight(baseCol);

  // Slow organic wind gust envelope (shifts gently over ~10-14 seconds)
  float gust = 0.72 + 0.28 * sin(u_time * 0.42 + uv.x * 2.2) * cos(u_time * 0.27);
  vec2 offset = vec2(0.0);

  // 1-4. Willow branches & foreground bush sway (active on main hero when u_treeSway > 0, locked still on calm detail pages)
  if (u_treeSway > 0.01) {
    float leftZoneX = 1.0 - smoothstep(0.18, 0.38, uv.x);
    float leftZoneY = (1.0 - smoothstep(0.50, 0.74, uv.y)) * smoothstep(0.0, 0.16, uv.y + 0.05);
    float leftWillow = leftZoneX * leftZoneY * (0.35 + 0.65 * fMask);
    float leftPendulum = 0.45 + 0.55 * smoothstep(0.0, 0.55, uv.y);
    float leftWave = sin(u_time * 0.78 + uv.y * 6.5 + uv.x * 14.0)
                   + 0.45 * sin(u_time * 1.48 - uv.y * 13.0 + uv.x * 26.0);
    offset.x += leftWillow * leftPendulum * leftWave * 0.0052 * gust * u_treeSway;
    offset.y += leftWillow * leftPendulum * cos(u_time * 0.72 + uv.x * 11.0) * 0.0020 * gust * u_treeSway;

    float rightTopZone = smoothstep(0.52, 0.72, uv.x) * (1.0 - smoothstep(0.26, 0.48, uv.y));
    float rightSideZone = smoothstep(0.76, 0.90, uv.x) * (1.0 - smoothstep(0.68, 0.88, uv.y));
    float rightWillow = clamp(rightTopZone + rightSideZone, 0.0, 1.0) * smoothstep(0.0, 0.08, uv.y + 0.02);
    float rightHang = 0.4 + 0.6 * smoothstep(0.0, 0.58, uv.y);
    float rightWave = sin(u_time * 0.70 + uv.x * 12.0 - uv.y * 5.5)
                    + 0.42 * sin(u_time * 1.38 + uv.y * 16.0 - uv.x * 22.0);
    offset.x += rightWillow * rightHang * rightWave * 0.0068 * gust * u_treeSway;
    offset.y += rightWillow * rightHang * sin(u_time * 0.95 + uv.x * 9.0) * 0.0024 * gust * u_treeSway;

    float midWillowZone = smoothstep(0.14, 0.24, uv.x) * (1.0 - smoothstep(0.38, 0.47, uv.x))
                        * smoothstep(0.38, 0.47, uv.y) * (1.0 - smoothstep(0.64, 0.73, uv.y));
    float midWillow = midWillowZone * fMask;
    float midWave = sin(u_time * 0.85 + uv.x * 18.0 + uv.y * 8.0)
                  + 0.35 * sin(u_time * 1.65 - uv.x * 30.0);
    offset.x += midWillow * midWave * 0.0038 * gust * u_treeSway;
    offset.y += midWillow * cos(u_time * 0.9 + uv.x * 14.0) * 0.0014 * gust * u_treeSway;

    float bushZone = (1.0 - smoothstep(0.30, 0.46, uv.x)) * smoothstep(0.76, 0.84, uv.y);
    float bushWave = sin(u_time * 0.92 + uv.x * 16.0) + 0.4 * sin(u_time * 1.75 + uv.y * 22.0);
    offset.x += bushZone * fMask * bushWave * 0.0032 * gust * u_treeSway;
    offset.y += bushZone * fMask * cos(u_time * 0.84 + uv.x * 12.0) * 0.0014 * gust * u_treeSway;
  }

  // 5. Seokchon Lake: slow directional flowing water current + subtle warm sunlight reflection
  float shoreTop = 0.684 - 0.004 * smoothstep(0.45, 0.95, uv.x);
  // Smoothly trace the curved left grassy bank & foreground bushes
  float dBank1 = (uv.y - 0.745) / 0.048;
  float dBank2 = (uv.y - 0.865) / 0.068;
  float bankCurve = 0.415
                  + 0.030 * exp(-(dBank1 * dBank1))
                  - 0.068 * exp(-(dBank2 * dBank2))
                  + 0.032 * smoothstep(0.91, 1.0, uv.y);
  float lakeMask = smoothstep(bankCurve, bankCurve + 0.035, uv.x)
                 * smoothstep(shoreTop, shoreTop + 0.024, uv.y);
  // Preserve dark hanging willow twigs silhouetted on the far-right edge
  float baseLuma = dot(baseCol, vec3(0.299, 0.587, 0.114));
  float rightTwigGuard = mix(1.0, smoothstep(0.26, 0.46, baseLuma), smoothstep(0.84, 0.93, uv.x) * (1.0 - smoothstep(0.74, 0.84, uv.y)));
  float waterMask = lakeMask * rightTwigGuard;

  // Depth perspective factor: 0 near distant bank, 1 near foreground water
  float waterDepth = clamp((uv.y - shoreTop) / (1.0 - shoreTop), 0.0001, 1.0);
  float perspY = mix(175.0, 48.0, pow(waterDepth, 0.65));

  // Two slowly drifting current wave layers flowing gently across the water
  float flowT = u_time * 0.58;
  float driftX1 = uv.x * 16.0 - flowT * 0.65;
  float driftX2 = uv.x * 29.0 - flowT * 0.92;
  float wave1 = sin(driftX1 + uv.y * perspY + sin(uv.x * 9.0 - flowT * 0.35) * 1.4);
  float wave2 = sin(driftX2 - uv.y * perspY * 1.38 + flowT * 0.45);
  float wave3 = sin(uv.x * 42.0 - flowT * 1.25 + uv.y * perspY * 0.72);
  float currentWave = wave1 * 0.52 + wave2 * 0.33 + wave3 * 0.15;

  // Flowing horizontal + gentle vertical water displacement (stronger slightly closer to viewer)
  float flowAmp = mix(0.0012, 0.0042, pow(waterDepth, 0.7));
  offset.x += waterMask * currentWave * flowAmp;
  offset.y += waterMask * (wave1 * 0.55 - wave2 * 0.45) * flowAmp * 0.34;

  vec2 displacedUv = clamp(uv + offset, 0.001, 0.999);
  vec3 finalCol = texture2D(u_tex, displacedUv).rgb;

  // Subtle warm golden sunlight reflections shimmering across the flowing water crests
  float sunCorridor = smoothstep(0.46, 0.72, uv.x) * (1.0 - smoothstep(0.95, 1.02, uv.x));
  float sunFadeDepth = smoothstep(0.02, 0.18, waterDepth) * (1.0 - smoothstep(0.88, 1.0, waterDepth) * 0.35);
  float glintFieldA = sin(uv.x * 34.0 - flowT * 1.15 + uv.y * perspY * 1.15);
  float glintFieldB = sin(uv.x * 58.0 - flowT * 1.65 - uv.y * perspY * 1.65 + 1.7);
  float glintFieldC = cos(uv.x * 18.0 - flowT * 0.55 + uv.y * perspY * 0.52);
  float crest = glintFieldA * 0.48 + glintFieldB * 0.34 + glintFieldC * 0.18;
  float spark = smoothstep(0.56, 0.92, crest);
  float softSheen = smoothstep(0.10, 0.78, glintFieldA * 0.6 + glintFieldC * 0.4);
  float brightWaterFactor = smoothstep(0.28, 0.68, dot(finalCol, vec3(0.299, 0.587, 0.114)));

  vec3 warmSunTint = vec3(1.0, 0.96, 0.85);
  float glintStrength = waterMask * sunCorridor * sunFadeDepth * (0.35 + 0.65 * brightWaterFactor);
  // Subtle sunlit sheen + crisp gentle specular ripples along the water flow
  finalCol += warmSunTint * glintStrength * (softSheen * 0.045 + spark * 0.145);

  // Subtle traveling water surface highlight ribbon on darker green tree reflections too
  float gentleRibbon = smoothstep(0.62, 0.94, wave1 * 0.6 + wave3 * 0.4);
  finalCol += vec3(0.96, 0.94, 0.86) * waterMask * (1.0 - sunCorridor * 0.5) * sunFadeDepth * gentleRibbon * 0.032;

  // Guard architectural towers from accidental neighbor bleed when foliage mask transitions
  float towerBox = smoothstep(0.33, 0.36, uv.x) * (1.0 - smoothstep(0.79, 0.82, uv.x))
                 * smoothstep(0.14, 0.18, uv.y) * (1.0 - smoothstep(0.56, 0.62, uv.y));
  if (towerBox > 0.01 && fMask < 0.25) {
    finalCol = mix(finalCol, baseCol, towerBox * (1.0 - fMask * 4.0));
  }

  // 6. Slowly drifting soft afternoon clouds in the bright sky (strictly sky-only, never over towers or willow leaves)
  float finalLuma = dot(finalCol, vec3(0.299, 0.587, 0.114));
  float skyNeutral = 1.0 - smoothstep(0.06, 0.16, abs(finalCol.r - finalCol.b));
  float skyZone = (1.0 - smoothstep(0.38, 0.53, uv.y))
                * smoothstep(0.76, 0.85, finalLuma)
                * skyNeutral
                * (1.0 - fMask);
  vec2 cloudUv = vec2(uv.x * 3.4 - u_time * 0.024, uv.y * 6.2);
  float cLayer1 = cloudFbm(cloudUv);
  float cLayer2 = cloudFbm(cloudUv * 1.55 + vec2(-u_time * 0.015, 2.3));
  float cloudDensity = smoothstep(0.40, 0.76, cLayer1 * 0.62 + cLayer2 * 0.38);
  vec3 cloudBaseTone = vec3(0.84, 0.85, 0.87);
  vec3 cloudSunTone = vec3(1.0, 0.98, 0.94);
  vec3 cloudShade = mix(cloudBaseTone, cloudSunTone, smoothstep(0.32, 0.72, cLayer2));
  finalCol = mix(finalCol, cloudShade, skyZone * cloudDensity * 0.34);

  gl_FragColor = vec4(finalCol, 1.0);
}
`;

// Subtle tree-canopy sway shader for Layer 2 apartment photo (keeps all towers 100% locked)
const FRAGMENT_SHADER_COMPLEX = `
precision highp float;
uniform sampler2D u_tex;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_imgSize;
varying vec2 v_uv;

vec2 toImageUv(vec2 screenUv) {
  float canvasAspect = u_resolution.x / max(u_resolution.y, 1.0);
  float imgAspect = u_imgSize.x / max(u_imgSize.y, 1.0);
  vec2 uv = vec2(screenUv.x, 1.0 - screenUv.y);
  if (canvasAspect > imgAspect) {
    float scale = imgAspect / canvasAspect;
    uv.y = (uv.y - 0.5) * scale + 0.5;
  } else {
    float scale = canvasAspect / imgAspect;
    uv.x = (uv.x - 0.5) * scale + 0.5;
  }
  return uv;
}

float greenTreeMask(vec3 c) {
  float greenExcess = c.g - max(c.r * 0.96, c.b * 1.02);
  return smoothstep(0.01, 0.08, greenExcess);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float cloudFbm(vec2 p) {
  return 0.58 * vnoise(p) + 0.28 * vnoise(p * 2.15 + vec2(3.7, 1.9)) + 0.14 * vnoise(p * 4.2 + vec2(8.1, 4.3));
}

void main() {
  vec2 uv = toImageUv(v_uv);
  vec3 baseCol = texture2D(u_tex, clamp(uv, 0.001, 0.999)).rgb;
  float gMask = greenTreeMask(baseCol);

  float rightTree = smoothstep(0.55, 0.68, uv.x) * smoothstep(0.24, 0.36, uv.y);
  float topRightPine = smoothstep(0.73, 0.84, uv.x) * (1.0 - smoothstep(0.36, 0.50, uv.y));
  float bottomLeftTrees = (1.0 - smoothstep(0.32, 0.48, uv.x)) * smoothstep(0.48, 0.64, uv.y);
  float bottomEdge = smoothstep(0.80, 0.90, uv.y);
  float zone = clamp(rightTree + topRightPine + bottomLeftTrees + bottomEdge, 0.0, 1.0);

  float gust = 0.75 + 0.25 * sin(u_time * 0.45 + uv.x * 2.5);
  float wave = sin(u_time * 0.82 + uv.x * 15.0 + uv.y * 8.0)
             + 0.4 * sin(u_time * 1.55 - uv.y * 18.0);

  vec2 offset = vec2(wave * 0.0036, cos(u_time * 0.78 + uv.x * 12.0) * 0.0014) * zone * gMask * gust;
  vec3 displaced = texture2D(u_tex, clamp(uv + offset, 0.001, 0.999)).rgb;
  vec3 finalCol = mix(baseCol, displaced, gMask);

  // Subtle wispy clouds slowly drifting across the clear blue sky between apartment towers
  float blueSky = smoothstep(0.14, 0.26, finalCol.b - finalCol.r)
                * smoothstep(0.52, 0.68, finalCol.b)
                * (1.0 - gMask);
  vec2 skyCloudUv = vec2(uv.x * 3.2 - u_time * 0.016, uv.y * 4.4 - u_time * 0.006);
  float wisp = smoothstep(0.50, 0.84, cloudFbm(skyCloudUv));
  finalCol = mix(finalCol, vec3(0.95, 0.97, 1.0), blueSky * wisp * 0.22);

  gl_FragColor = vec4(finalCol, 1.0);
}
`;

// GLSL fragment shader for Han River view through arched window:
// slow flowing river current + warm sunset sunlight reflection (윤슬), keeping frames, bridges, vase, and trees razor sharp
const FRAGMENT_SHADER_HANRIVER = `
precision highp float;
uniform sampler2D u_tex;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_imgSize;
varying vec2 v_uv;

vec2 toImageUv(vec2 screenUv) {
  float canvasAspect = u_resolution.x / max(u_resolution.y, 1.0);
  float imgAspect = u_imgSize.x / max(u_imgSize.y, 1.0);
  vec2 uv = vec2(screenUv.x, 1.0 - screenUv.y);
  if (canvasAspect > imgAspect) {
    float scale = imgAspect / canvasAspect;
    uv.y = (uv.y - 0.5) * scale + 0.5;
  } else {
    float scale = canvasAspect / imgAspect;
    uv.x = (uv.x - 0.5) * scale + 0.5;
  }
  return uv;
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float cloudFbm(vec2 p) {
  float v = 0.0;
  v += 0.54 * vnoise(p);
  v += 0.30 * vnoise(p * 2.15 + vec2(3.4, 2.1));
  v += 0.16 * vnoise(p * 4.35 + vec2(7.8, 5.2));
  return v;
}

void main() {
  vec2 uv = toImageUv(v_uv);
  vec3 baseCol = texture2D(u_tex, clamp(uv, 0.001, 0.999)).rgb;
  float luma = dot(baseCol, vec3(0.299, 0.587, 0.114));

  // Window pane spatial masks (strictly excluding outer frames, vertical mullions, and bridge deck)
  float leftPane = smoothstep(0.112, 0.120, uv.x) * (1.0 - smoothstep(0.208, 0.216, uv.x))
                 * smoothstep(0.565, 0.576, uv.y) * (1.0 - smoothstep(0.695, 0.725, uv.y));

  // Main center-left pane river band below bridge deck (v >= 0.536) down to diagonal riverside shoreline
  float centerShore = mix(0.715, 0.588, smoothstep(0.25, 0.50, uv.x));
  float centerLeftPane = smoothstep(0.234, 0.242, uv.x) * (1.0 - smoothstep(0.490, 0.496, uv.x))
                       * smoothstep(0.535, 0.546, uv.y) * (1.0 - smoothstep(centerShore - 0.025, centerShore + 0.015, uv.y));

  // Narrow far river ribbon in center-right pane
  float centerRightPane = smoothstep(0.504, 0.511, uv.x) * (1.0 - smoothstep(0.585, 0.605, uv.x))
                        * smoothstep(0.534, 0.542, uv.y) * (1.0 - smoothstep(0.562, 0.578, uv.y));

  float paneMask = clamp(leftPane + centerLeftPane + centerRightPane, 0.0, 1.0);

  // Photometric water isolation: Han River is luminous warm amber/silver; exclude dark mullions/vase twigs & green trees
  float brightEnough = smoothstep(0.50, 0.66, luma);
  float notGreen = 1.0 - smoothstep(-0.015, 0.038, baseCol.g - baseCol.r);
  float waterMask = paneMask * brightEnough * notGreen;

  // Perspective depth across the river (0 near bridge, 1 near foreground shore)
  float riverDepth = clamp((uv.y - 0.535) / 0.185, 0.0001, 1.0);
  float perspY = mix(240.0, 95.0, pow(riverDepth, 0.65));

  // Slow directional Han River current drifting gently right-to-left
  float flowT = u_time * 0.52;
  float w1 = sin(uv.x * 24.0 + flowT * 0.72 + uv.y * perspY + sin(uv.x * 12.0 + flowT * 0.34) * 1.1);
  float w2 = sin(uv.x * 46.0 + flowT * 1.12 - uv.y * perspY * 1.32);
  float w3 = sin(uv.x * 74.0 + flowT * 1.48 + uv.y * perspY * 0.78);
  float flowWave = w1 * 0.52 + w2 * 0.33 + w3 * 0.15;

  float flowAmp = mix(0.0009, 0.0028, pow(riverDepth, 0.65));
  vec2 offset = vec2(flowWave * flowAmp, (w1 * 0.5 - w2 * 0.5) * flowAmp * 0.28) * waterMask;

  vec2 sampleUv = clamp(uv + offset, 0.001, 0.999);
  vec3 sampledCol = texture2D(u_tex, sampleUv).rgb;
  // Re-verify displaced sample isn't pulling dark mullions/twigs into the water
  float sampledLuma = dot(sampledCol, vec3(0.299, 0.587, 0.114));
  float safeBlend = waterMask * smoothstep(0.46, 0.60, sampledLuma);
  vec3 finalCol = mix(baseCol, sampledCol, safeBlend);

  // Subtle warm sunset sunlight reflection (윤슬) drifting slowly over the Han River surface
  float sunBand = smoothstep(0.14, 0.30, uv.x) * (1.0 - smoothstep(0.46, 0.57, uv.x));
  float depthFade = smoothstep(0.03, 0.22, riverDepth) * (1.0 - smoothstep(0.85, 1.0, riverDepth) * 0.35);
  float gA = sin(uv.x * 44.0 + flowT * 0.95 + uv.y * perspY * 1.12);
  float gB = sin(uv.x * 78.0 + flowT * 1.55 - uv.y * perspY * 1.58 + 1.4);
  float gC = cos(uv.x * 22.0 + flowT * 0.46 + uv.y * perspY * 0.55);
  float crest = gA * 0.46 + gB * 0.36 + gC * 0.18;

  float glintSpark = smoothstep(0.58, 0.93, crest);
  float softGlow = smoothstep(0.12, 0.78, gA * 0.55 + gC * 0.45);
  vec3 sunsetGold = vec3(1.0, 0.94, 0.80);

  finalCol += sunsetGold * waterMask * depthFade * (0.45 + 0.55 * sunBand) * (softGlow * 0.036 + glintSpark * 0.135);

  // Slow drifting sunset clouds visible through all 4 arched window panes
  // Strictly exclude window frames, mullions, horizontal transom, stone arch, Namsan, 63 Building, bridges, and trees
  float notLeftMullion = 1.0 - smoothstep(0.208, 0.215, uv.x) * (1.0 - smoothstep(0.233, 0.240, uv.x));
  float notMidMullion = 1.0 - smoothstep(0.489, 0.495, uv.x) * (1.0 - smoothstep(0.505, 0.511, uv.x));
  float notRightMullion = 1.0 - smoothstep(0.744, 0.750, uv.x) * (1.0 - smoothstep(0.764, 0.770, uv.x));
  float notTransomBar = 1.0 - smoothstep(0.270, 0.276, uv.y) * (1.0 - smoothstep(0.292, 0.298, uv.y));
  float insideWindowX = smoothstep(0.106, 0.116, uv.x) * (1.0 - smoothstep(0.864, 0.876, uv.x));

  // Trace above Namsan Tower (~u=0.41, v=0.39) & 63 Building (~u=0.642, v=0.40) so city skyline stays razor sharp
  float dNamsan = (uv.x - 0.41) / 0.11;
  float d63 = (uv.x - 0.642) / 0.045;
  float skylineV = 0.458 - 0.062 * exp(-(dNamsan * dNamsan)) - 0.056 * exp(-(d63 * d63));
  float aboveSkyline = smoothstep(0.135, 0.165, uv.y) * (1.0 - smoothstep(skylineV - 0.025, skylineV + 0.01, uv.y));

  float frameClear = insideWindowX * notLeftMullion * notMidMullion * notRightMullion * notTransomBar;
  float skyOnly = frameClear * aboveSkyline * smoothstep(0.68, 0.80, luma);

  // Two slowly drifting sunset cloud strata gliding peacefully across the sky behind the window
  vec2 cloudDriftUv = vec2(uv.x * 3.8 - u_time * 0.026, uv.y * 7.8);
  float c1 = cloudFbm(cloudDriftUv);
  float c2 = cloudFbm(cloudDriftUv * 1.55 + vec2(-u_time * 0.016, 1.85));
  float cloudDensity = smoothstep(0.36, 0.75, c1 * 0.60 + c2 * 0.40);

  // Gentle real-sky horizontal drift strictly within high-luminance sky pixels
  float skyShift = (sin(u_time * 0.24 + uv.y * 5.5) * 0.0065 + (c1 - 0.5) * 0.0075) * skyOnly;
  vec3 shiftedSky = texture2D(u_tex, clamp(vec2(uv.x + skyShift, uv.y), 0.001, 0.999)).rgb;
  float shiftedLuma = dot(shiftedSky, vec3(0.299, 0.587, 0.114));
  float safeSkyBlend = skyOnly * smoothstep(0.69, 0.81, shiftedLuma);
  finalCol = mix(finalCol, shiftedSky, safeSkyBlend * 0.62);

  // Painterly warm sunset cloud shading: gentle taupe underside + sunlit golden-cream tops
  vec3 cloudUnderside = vec3(0.77, 0.73, 0.70);
  vec3 cloudSunlit = vec3(1.0, 0.96, 0.87);
  vec3 cloudColor = mix(cloudUnderside, cloudSunlit, smoothstep(0.28, 0.72, c2));
  float cloudVerticalFade = smoothstep(0.14, 0.22, uv.y) * (1.0 - smoothstep(skylineV - 0.035, skylineV, uv.y));
  finalCol = mix(finalCol, cloudColor, skyOnly * cloudVerticalFade * cloudDensity * 0.34);

  gl_FragColor = vec4(finalCol, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function HeroLivingScene({
  src,
  alt,
  fallbackTitle,
  variant,
  className = '',
}: HeroLivingSceneProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const glCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const [glReady, setGlReady] = useState(false);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const wrapper = wrapperRef.current;
    const glCanvas = glCanvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!wrapper || !glCanvas) return;

    let cancelled = false;
    let rafId = 0;
    let isVisible = true;
    let startTime = performance.now();
    let imgNaturalW = 1408;
    let imgNaturalH = 768;

    let gl: WebGLRenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let texture: WebGLTexture | null = null;
    let posBuffer: WebGLBuffer | null = null;
    let uTimeLoc: WebGLUniformLocation | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let uImgSizeLoc: WebGLUniformLocation | null = null;
    let uTreeSwayLoc: WebGLUniformLocation | null = null;

    const overlayCtx = variant === 'seokchon' && overlayCanvas ? overlayCanvas.getContext('2d') : null;

    const resizeCanvases = () => {
      const rect = wrapper.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));

      if (glCanvas.width !== targetW || glCanvas.height !== targetH) {
        glCanvas.width = targetW;
        glCanvas.height = targetH;
      }
      if (overlayCanvas && (overlayCanvas.width !== targetW || overlayCanvas.height !== targetH)) {
        overlayCanvas.width = targetW;
        overlayCanvas.height = targetH;
      }
    };

    const img = new Image();
    img.decoding = 'async';
    img.src = src;

    const initWebGL = (sourceImg: HTMLImageElement) => {
      const context = glCanvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        powerPreference: 'default',
        preserveDrawingBuffer: false,
      });
      if (!context) return false;
      gl = context;

      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
      const fragmentSrc =
        variant === 'seokchon' || variant === 'seokchon-calm'
          ? FRAGMENT_SHADER_SEOKCHON
          : variant === 'hanriver'
            ? FRAGMENT_SHADER_HANRIVER
            : FRAGMENT_SHADER_COMPLEX;
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSrc);
      if (!vs || !fs) return false;

      program = gl.createProgram();
      if (!program) return false;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        program = null;
        return false;
      }

      gl.useProgram(program);
      posBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      const posLoc = gl.getAttribLocation(program, 'a_pos');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceImg);

      uTimeLoc = gl.getUniformLocation(program, 'u_time');
      uResLoc = gl.getUniformLocation(program, 'u_resolution');
      uImgSizeLoc = gl.getUniformLocation(program, 'u_imgSize');
      uTreeSwayLoc = gl.getUniformLocation(program, 'u_treeSway');
      return true;
    };

    const drawDriftingLeaves = (elapsedSec: number) => {
      if (!overlayCtx || !overlayCanvas) return;
      const cw = overlayCanvas.width;
      const ch = overlayCanvas.height;
      overlayCtx.clearRect(0, 0, cw, ch);

      const { drawX, drawY, drawW, drawH } = computeCoverTransform(cw, ch, imgNaturalW, imgNaturalH);

      for (const leaf of DRIFTING_LEAVES) {
        const cycle = (elapsedSec * leaf.fallSpeed + leaf.phase * 0.17) % 1;
        const u = leaf.u0 + Math.sin(elapsedSec * leaf.swayFreq + leaf.phase) * leaf.swayAmp + cycle * 0.025;
        const v = leaf.v0 + cycle * 0.56;
        const lx = drawX + u * drawW;
        const ly = drawY + v * drawH;
        const fade = Math.sin(cycle * Math.PI);
        const angle = Math.sin(elapsedSec * 1.1 + leaf.phase) * 0.9 + 0.4;
        const size = leaf.size * (drawH / 800);

        overlayCtx.save();
        overlayCtx.translate(lx, ly);
        overlayCtx.rotate(angle);
        overlayCtx.globalAlpha = fade * 0.72;
        overlayCtx.fillStyle = leaf.tint;
        overlayCtx.beginPath();
        overlayCtx.ellipse(0, 0, size * 1.1, size * 0.28, 0, 0, Math.PI * 2);
        overlayCtx.fill();
        overlayCtx.restore();
      }
    };

    const renderFrame = (now: number) => {
      if (cancelled) return;
      rafId = window.requestAnimationFrame(renderFrame);
      if (!isVisible || document.hidden) return;

      const elapsedSec = (now - startTime) * 0.001;
      resizeCanvases();

      if (gl && program) {
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
        gl.uniform1f(uTimeLoc, elapsedSec);
        gl.uniform2f(uResLoc, glCanvas.width, glCanvas.height);
        gl.uniform2f(uImgSizeLoc, imgNaturalW, imgNaturalH);
        if (uTreeSwayLoc) {
          gl.uniform1f(uTreeSwayLoc, variant === 'seokchon' ? 1.0 : 0.0);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      if (variant === 'seokchon') {
        drawDriftingLeaves(elapsedSec);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.01 }
    );
    observer.observe(wrapper);

    const handleVisibility = () => {
      if (!document.hidden) {
        startTime = performance.now() - ((performance.now() - startTime) % 1000000);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    img.onload = () => {
      if (cancelled) return;
      imgNaturalW = img.naturalWidth || 1408;
      imgNaturalH = img.naturalHeight || 768;
      resizeCanvases();

      const initialized = initWebGL(img);
      if (initialized) {
        setGlReady(true);
      }
      startTime = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      if (gl) {
        if (texture) gl.deleteTexture(texture);
        if (posBuffer) gl.deleteBuffer(posBuffer);
        if (program) gl.deleteProgram(program);
      }
    };
  }, [src, variant]);

  return (
    <div ref={wrapperRef} className={`relative w-full h-full ${className}`}>
      {/* Instant initial paint & resilient fallback if WebGL is unavailable */}
      <ResilientImage
        src={src}
        alt={alt}
        fallbackTitle={fallbackTitle}
        className="w-full h-full object-cover object-center"
      />

      {/* Real-time WebGL living foliage breeze & water shimmer layer */}
      <canvas
        ref={glCanvasRef}
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full transition-opacity duration-500 ${
          glReady ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Subtle drifting willow leaves overlay (Seokchon Lake hero) */}
      {variant === 'seokchon' && (
        <canvas
          ref={overlayCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full"
        />
      )}
    </div>
  );
}
