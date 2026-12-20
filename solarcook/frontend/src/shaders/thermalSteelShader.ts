import * as THREE from 'three';

/**
 * thermalSteelShader.ts
 * Physically grounded GLSL ShaderMaterial for the 5.0 kg Carbon Steel Absorber Plate.
 * Shifts gently from cold dark machined steel (25°C) to deep kiln-terracotta / amber ember (100°C–180°C).
 * Grounded in Silva et al. (2025) sensible heat storage thermodynamics.
 * Restrained, museum-grade—zero tacky neon bloom.
 */

export const ThermalSteelVertexShader = /* glsl */ `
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

export const ThermalSteelFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uTemperatureC;
  uniform float uIrradianceWm2;
  uniform float uCloudDrop;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 p = vUv - vec2(0.5);

    // Normalized thermodynamic heat intensity [25°C to 180°C]
    float h = clamp((uTemperatureC - 25.0) / 155.0, 0.0, 1.0);

    // Radial heat concentration from collector focal region
    float radial = length(vec2(p.x * 1.15, p.y * 1.85));
    float focalCenter = smoothstep(0.65, 0.05, radial);
    float localHeat = clamp(h * (0.65 + 0.35 * focalCenter), 0.0, 1.0);

    // Subtle brushed steel surface micro-grain
    float brushed = sin(vUv.y * 360.0) * cos(vUv.x * 40.0) * 0.02;
    float grain = (hash(vUv * 60.0) - 0.5) * 0.03;

    // Convective micro-shimmer when >100°C
    float shimmer = sin(uTime * 1.8 + vUv.x * 12.0) * cos(uTime * 1.4 + vUv.y * 10.0) * 0.015 * smoothstep(0.4, 0.8, localHeat);

    // --- Color Gradient Ramp (Studio Physical PBR) ---
    // Cold: Dark machined carbon steel (#22201D)
    vec3 colCold = vec3(0.133, 0.125, 0.114) + brushed + grain;
    // Warm: Deep kiln terracotta (#7A2E16)
    vec3 colWarm = vec3(0.478, 0.180, 0.086);
    // Cooking (>100°C): Kiln Terracotta (#C84B1F)
    vec3 colCooking = vec3(0.784, 0.294, 0.122);
    // Peak (180°C): Solar Amber Core (#D87228)
    vec3 colPeak = vec3(0.847, 0.447, 0.157);

    vec3 baseColor;
    if (localHeat < 0.35) {
      baseColor = mix(colCold, colWarm, smoothstep(0.0, 0.35, localHeat));
    } else if (localHeat < 0.75) {
      baseColor = mix(colWarm, colCooking, smoothstep(0.35, 0.75, localHeat));
    } else {
      baseColor = mix(colCooking, colPeak, smoothstep(0.75, 1.0, localHeat));
    }

    baseColor += vec3(shimmer);

    // Simple directional illumination with subtle Fresnel rim
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float fresnel = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 3.0) * 0.18;
    vec3 lightDir = normalize(vec3(0.4, 0.9, 0.3));
    float diff = max(dot(vNormal, lightDir), 0.0) * 0.4 + 0.6;

    // Emissive warmth radiates when hot
    vec3 emissive = colCooking * (localHeat * 0.55);

    vec3 finalColor = baseColor * diff + emissive + vec3(fresnel * 0.3);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export function createThermalSteelMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: ThermalSteelVertexShader,
    fragmentShader: ThermalSteelFragmentShader,
    uniforms: {
      uTime: { value: 0.0 },
      uTemperatureC: { value: 25.0 },
      uIrradianceWm2: { value: 800.0 },
      uCloudDrop: { value: 0.0 },
    },
  });
}
