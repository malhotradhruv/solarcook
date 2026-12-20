import * as THREE from 'three';

/**
 * Custom WebGL GLSL ShaderMaterial for the 5.0 kg Carbon Steel Absorber Plate.
 * Simulates both realistic blackbody incandescence AND scientific false-color FLIR Ironbow
 * thermography displaying spatial heat distribution across the 1.20 x 0.60 m core.
 *
 * Grounded in Silva et al. (2025) sensible heat storage thermodynamics.
 */

export const ThermalPlateVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const ThermalPlateFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uTemperatureC;
  uniform float uIrradianceWm2;
  uniform float uCloudDrop;
  uniform float uFlirMode; // 0.0 = Optical Blackbody, 1.0 = FLIR Ironbow Thermography

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    vec2 shift = vec2(100.0);
    mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
    for (int i = 0; i < 3; ++i) {
      v += a * (sin(p.x) * cos(p.y));
      p = rot * p * 2.0 + shift;
      a *= 0.5;
    }
    return v;
  }

  // FLIR Ironbow Thermography Ramp (Deep Indigo -> Magenta -> Vermilion -> Amber -> Corona White)
  vec3 getFlirIronbow(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c0 = vec3(0.051, 0.020, 0.149); // 25°C Indigo
    vec3 c1 = vec3(0.188, 0.000, 0.376); // 60°C Violet
    vec3 c2 = vec3(0.620, 0.098, 0.345); // 100°C Magenta
    vec3 c3 = vec3(1.000, 0.231, 0.000); // 140°C Vermilion
    vec3 c4 = vec3(1.000, 0.627, 0.000); // 170°C Amber
    vec3 c5 = vec3(1.000, 0.965, 0.839); // 185°C+ Corona White

    if (t < 0.20) return mix(c0, c1, t / 0.20);
    if (t < 0.45) return mix(c1, c2, (t - 0.20) / 0.25);
    if (t < 0.70) return mix(c2, c3, (t - 0.45) / 0.25);
    if (t < 0.88) return mix(c3, c4, (t - 0.70) / 0.18);
    return mix(c4, c5, (t - 0.88) / 0.12);
  }

  void main() {
    vec2 p = vUv - vec2(0.5);

    // Normalized thermodynamic temperature intensity [25°C to 180°C+]
    float h = clamp((uTemperatureC - 25.0) / 155.0, 0.0, 1.15);

    // Spatial heat gradient across plate (concentrated at core)
    float radialDist = length(vec2(p.x * 1.1, p.y * 1.9));
    float focalGradient = smoothstep(0.68, 0.08, radialDist);
    float localHeat = clamp(h * (0.62 + 0.38 * focalGradient), 0.0, 1.15);

    // Brushed metal texture & grain
    float brushedNoise = sin(vUv.y * 420.0) * cos(vUv.x * 50.0) * 0.035;
    float grain = (hash21(vUv * 80.0) - 0.5) * 0.04;

    // Convective shimmer ripples
    vec2 shimmerCoord = vUv * 6.0 + vec2(uTime * 0.35, -uTime * 0.25);
    float convectiveWave = fbm(shimmerCoord) * 0.06 * smoothstep(0.3, 0.95, localHeat);

    // === MODE A: Realistic Blackbody Optical Ramp ===
    vec3 colCold = vec3(0.118, 0.141, 0.188) + brushedNoise + grain;
    vec3 colWarm = vec3(0.486, 0.176, 0.071);
    vec3 colCooking = vec3(0.918, 0.345, 0.047);
    vec3 colPeak = vec3(0.984, 0.749, 0.141);
    vec3 colCore = vec3(1.0, 0.94, 0.78);

    vec3 opticalColor;
    if (localHeat < 0.25) {
      opticalColor = mix(colCold, colWarm, smoothstep(0.0, 1.0, localHeat / 0.25));
    } else if (localHeat < 0.55) {
      opticalColor = mix(colWarm, colCooking, smoothstep(0.0, 1.0, (localHeat - 0.25) / 0.30));
    } else if (localHeat < 0.90) {
      opticalColor = mix(colCooking, colPeak, smoothstep(0.0, 1.0, (localHeat - 0.55) / 0.35));
    } else {
      opticalColor = mix(colPeak, colCore, smoothstep(0.0, 1.0, clamp((localHeat - 0.90) / 0.25, 0.0, 1.0)));
    }
    opticalColor += convectiveWave * vec3(1.0, 0.65, 0.2);

    float solarFluxRatio = clamp(uIrradianceWm2 / 900.0, 0.0, 1.2);
    float cloudDimming = mix(1.0, 0.35, uCloudDrop);
    float caustic = pow(max(0.0, 1.0 - radialDist * 1.5), 2.5) * solarFluxRatio * cloudDimming * 0.22;
    opticalColor += caustic * vec3(1.0, 0.95, 0.7);

    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float fresnel = pow(1.0 - max(0.0, dot(viewDir, vNormal)), 3.0);
    opticalColor += fresnel * mix(vec3(0.1, 0.15, 0.25), vec3(0.9, 0.4, 0.1), h) * 0.35;

    // === MODE B: False-Color FLIR Scientific Thermography ===
    // FLIR camera false-color heat distribution with subtle grid reticle lines
    float flirNorm = clamp((uTemperatureC - 25.0) / 160.0 * (0.7 + 0.3 * focalGradient), 0.0, 1.0);
    vec3 flirColor = getFlirIronbow(flirNorm);
    // Add thermal scan lines
    float scanline = sin(vUv.y * 300.0) * 0.02;
    flirColor += scanline;

    // Cross-fade smoothly between Optical and FLIR
    vec3 finalColor = mix(opticalColor, flirColor, uFlirMode);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export function createThermalPlateMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: ThermalPlateVertexShader,
    fragmentShader: ThermalPlateFragmentShader,
    uniforms: {
      uTime: { value: 0.0 },
      uTemperatureC: { value: 180.0 },
      uIrradianceWm2: { value: 850.0 },
      uCloudDrop: { value: 0.0 },
      uFlirMode: { value: 0.0 },
    },
    roughness: 0.4,
    metalness: 0.7,
  });
}
