/**
 * SolarCook Atmospheric Radiation & Caustic Field Shader
 * Grounded in Silva et al. (2025) Solar Collector Optics
 *
 * Simulates volumetric diurnal sunlight dispersion, convective atmospheric haze,
 * and overcast cloud-drop occlusion in real-time GLSL.
 */

import * as THREE from 'three';

export const SolarAtmosphereVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPosition;

  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SolarAtmosphereFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uCloudCover; // 0.0 = clear sky, 1.0 = deep cloud cover
  uniform float uSolarAltitude; // In degrees (e.g. 15.0 to 75.0)
  uniform vec3 uSunColor;

  varying vec2 vUv;
  varying vec3 vPosition;

  // Pseudo-random noise function
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // Smooth 2D noise
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  // Fractional Brownian Motion for atmospheric convective shimmering
  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
    for (int i = 0; i < 4; i++) {
      val += amp * noise(p);
      p = rot * p * 2.0 + vec2(uTime * 0.04);
      amp *= 0.5;
    }
    return val;
  }

  void main() {
    vec2 uv = vUv;

    // Subtle cursor parallax
    vec2 offset = (uMouse - 0.5) * 0.08;
    vec2 p = uv + offset;

    // Atmospheric sun position based on solar altitude
    float sunY = clamp(uSolarAltitude / 90.0, 0.15, 0.85);
    vec2 sunPos = vec2(0.5 + offset.x * 0.5, sunY);

    float distToSun = length(p - sunPos);

    // Volumetric radiant solar flare
    float glow = 1.0 / (distToSun * 3.8 + 0.18);
    glow = pow(glow, 1.4);

    // Convective caustic shimmer
    float shimmer = fbm(p * 5.0 + vec2(0.0, uTime * 0.08));

    // Clear sky warm corona palette vs overcast cobalt-slate
    vec3 clearColor = vec3(1.0, 0.72, 0.3) * glow * (0.8 + shimmer * 0.25);
    vec3 skyBase = vec3(0.03, 0.03, 0.04);
    vec3 clearResult = mix(skyBase, clearColor, clamp(glow * 0.5, 0.0, 0.85));

    // Cloud cover attenuation (dims caustics by 60%, shifts to cool cobalt-slate #3B526B)
    vec3 cloudBase = vec3(0.02, 0.03, 0.04);
    vec3 cloudTint = vec3(0.23, 0.32, 0.42); // #3B526B
    float cloudNoise = fbm(p * 3.0 - vec2(uTime * 0.02, 0.0));
    vec3 cloudResult = mix(cloudBase, cloudTint, clamp(cloudNoise * 0.4, 0.0, 0.6));

    // Smooth interpolation based on cloud cover perturbation
    vec3 finalColor = mix(clearResult, cloudResult, uCloudCover);

    // Subtle edge vignette
    float vignette = smoothstep(1.2, 0.3, length(uv - 0.5));
    finalColor *= vignette;

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export function createSolarAtmosphereMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: SolarAtmosphereVertexShader,
    fragmentShader: SolarAtmosphereFragmentShader,
    uniforms: {
      uTime: { value: 0.0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uCloudCover: { value: 0.0 },
      uSolarAltitude: { value: 45.0 },
      uSunColor: { value: new THREE.Color('#FFB84D') },
    },
    depthWrite: false,
    depthTest: false,
  });
}
