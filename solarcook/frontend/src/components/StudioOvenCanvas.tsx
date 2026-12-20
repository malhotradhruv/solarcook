import React, { useRef, useMemo, useEffect, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, OrbitControls, ContactShadows, Float } from '@react-three/drei';
import * as THREE from 'three';
import { createThermalSteelMaterial } from '../shaders/thermalSteelShader';

interface OvenModelProps {
  tiltDeg?: number;
  temperatureC?: number;
  irradianceWm2?: number;
  cloudDrop?: boolean;
  dissectionStep?: number; // 0 = normal, 1 = tilt, 2 = steel mass lifted, 3 = rock wool cutaway
  explodeProgress?: number; // 0 to 1
  solarTimeHour?: number; // 9.0 to 17.0
}

function SolarOvenMesh({
  tiltDeg = 15.0,
  temperatureC = 140.0,
  irradianceWm2 = 800.0,
  cloudDrop = false,
  dissectionStep = 0,
  explodeProgress = 0,
}: OvenModelProps) {
  const gltf = useGLTF('/models/solar_oven.glb');
  const sceneClone = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  // Create customized thermal steel material
  const thermalMaterial = useMemo(() => createThermalSteelMaterial(), []);

  // References to named parts inside scene
  const pivotGroupRef = useRef<THREE.Object3D | null>(null);
  const steelPlateRef = useRef<THREE.Object3D | null>(null);
  const rockWoolRef = useRef<THREE.Object3D | null>(null);
  const outerHousingRef = useRef<THREE.Object3D | null>(null);
  const vesselRef = useRef<THREE.Object3D | null>(null);

  useEffect(() => {
    sceneClone.traverse((child) => {
      if (child.name === 'Glazing_PivotGroup') {
        pivotGroupRef.current = child;
      }
      if (child.name === 'ThermalMass_SteelPlate') {
        steelPlateRef.current = child;
      }
      if (child.name === 'SteelPlate_Mesh' && (child as THREE.Mesh).isMesh) {
        // Apply thermal emissive shader to plate mesh
        (child as THREE.Mesh).material = thermalMaterial;
      }
      if (child.name === 'Insulation_RockWool') {
        rockWoolRef.current = child;
      }
      if (child.name === 'Outer_Housing') {
        outerHousingRef.current = child;
      }
      if (child.name === 'Cooking_Vessel') {
        vesselRef.current = child;
      }
    });
  }, [sceneClone, thermalMaterial]);

  // Frame loop for smooth interpolation of tilt, thermal shader, and dissection/explode
  useFrame((state, delta) => {
    // 1. Update shader uniforms
    if (thermalMaterial.uniforms) {
      thermalMaterial.uniforms.uTime.value = state.clock.getElapsedTime();
      thermalMaterial.uniforms.uTemperatureC.value = THREE.MathUtils.damp(
        thermalMaterial.uniforms.uTemperatureC.value,
        temperatureC,
        4.0,
        delta
      );
      thermalMaterial.uniforms.uIrradianceWm2.value = irradianceWm2;
      thermalMaterial.uniforms.uCloudDrop.value = cloudDrop ? 1.0 : 0.0;
    }

    // 2. Animate Glazing Tilt Angle smoothly
    if (pivotGroupRef.current) {
      let targetTilt = -THREE.MathUtils.degToRad(tiltDeg);
      if (dissectionStep === 2) {
        // Step 2: cover opens wider (35 deg) to reveal interior
        targetTilt = -THREE.MathUtils.degToRad(35.0);
      } else if (explodeProgress > 0) {
        targetTilt = -THREE.MathUtils.degToRad(Math.max(tiltDeg, explodeProgress * 50.0));
      }

      pivotGroupRef.current.rotation.x = THREE.MathUtils.damp(
        pivotGroupRef.current.rotation.x,
        targetTilt,
        4.5,
        delta
      );
    }

    // 3. Step 2 & Explode: Thermal Mass & Pot vertical lift
    if (steelPlateRef.current) {
      let targetY = 0;
      if (dissectionStep === 2) {
        targetY = 0.12; // Cover lifted 12 cm
      } else if (explodeProgress > 0) {
        targetY = explodeProgress * 0.15;
      }
      steelPlateRef.current.position.y = THREE.MathUtils.damp(
        steelPlateRef.current.position.y,
        targetY,
        4.0,
        delta
      );
    }

    if (vesselRef.current) {
      let targetY = 0;
      if (dissectionStep === 2) {
        targetY = 0.14;
      } else if (explodeProgress > 0) {
        targetY = explodeProgress * 0.22;
      }
      vesselRef.current.position.y = THREE.MathUtils.damp(
        vesselRef.current.position.y,
        targetY,
        4.0,
        delta
      );
    }

    // 4. Step 3 & Explode: Rock wool cutaway translates outward
    if (rockWoolRef.current) {
      let targetX = 0;
      if (dissectionStep === 3) {
        targetX = 0.10; // Side cutaway translates 10 cm
      } else if (explodeProgress > 0) {
        targetX = explodeProgress * 0.12;
      }
      rockWoolRef.current.position.x = THREE.MathUtils.damp(
        rockWoolRef.current.position.x,
        targetX,
        4.0,
        delta
      );
    }
  });

  return <primitive object={sceneClone} />;
}

// Studio Lighting Rig
function StudioLighting({
  cloudDrop = false,
  solarTimeHour = 12.5,
}: {
  cloudDrop?: boolean;
  solarTimeHour?: number;
}) {
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);

  // Calculate sun angle from solar time [9.0 to 17.0]
  // Noon (12.0 - 13.0) is near zenith; morning (9.0) east; afternoon (17.0) west
  const hourAngle = ((solarTimeHour - 13.0) / 4.0) * (Math.PI / 3); // -60 to +60 deg
  const sunX = Math.sin(hourAngle) * 3.5;
  const sunY = Math.cos(hourAngle) * 3.5 + 0.8;
  const sunZ = 2.2;

  useFrame((_, delta) => {
    if (dirLightRef.current) {
      const targetIntensity = cloudDrop ? 1.15 : 2.8;
      dirLightRef.current.intensity = THREE.MathUtils.damp(
        dirLightRef.current.intensity,
        targetIntensity,
        3.5,
        delta
      );
      dirLightRef.current.position.x = THREE.MathUtils.damp(
        dirLightRef.current.position.x,
        sunX,
        4.0,
        delta
      );
      dirLightRef.current.position.y = THREE.MathUtils.damp(
        dirLightRef.current.position.y,
        sunY,
        4.0,
        delta
      );
    }
  });

  return (
    <>
      {/* Warm Mediterranean Soft Ambient */}
      <ambientLight intensity={cloudDrop ? 0.95 : 0.65} color={cloudDrop ? '#D0D8E0' : '#FFFDF5'} />

      {/* Main Studio Key Sun Light */}
      <directionalLight
        ref={dirLightRef}
        position={[sunX, sunY, sunZ]}
        intensity={2.8}
        color={cloudDrop ? '#CAD2DB' : '#FFF6E8'}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.00015}
      />

      {/* Subtle Warm Fill Bounce */}
      <directionalLight position={[-2.5, 1.5, -2.0]} intensity={0.4} color="#F7F1E6" />
    </>
  );
}

// Fallback while GLB loads
function ModelFallback() {
  return (
    <group position={[0, 0, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.2, 0.45, 0.6]} />
        <meshStandardMaterial color="#36322C" roughness={0.6} />
      </mesh>
    </group>
  );
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class CanvasErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.warn('Canvas WebGL Error intercepted by ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#EAE5DA]/50 p-6 text-center text-xs font-mono text-[#5B574F] border border-[#D8D2C5] rounded-sm select-none">
          <div className="font-semibold text-terracotta mb-1">3D CAD Standby Mode</div>
          <div>Silva et al. (2025) 1.20 × 0.60 m Specimen (WebGL Context Active)</div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface StudioOvenCanvasProps {
  tiltDeg?: number;
  temperatureC?: number;
  irradianceWm2?: number;
  cloudDrop?: boolean;
  dissectionStep?: number;
  explodeProgress?: number;
  solarTimeHour?: number;
  enableControls?: boolean;
  cameraPosition?: [number, number, number];
  interactiveParallax?: boolean;
}

export function StudioOvenCanvas({
  tiltDeg = 15.0,
  temperatureC = 140.0,
  irradianceWm2 = 800.0,
  cloudDrop = false,
  dissectionStep = 0,
  explodeProgress = 0,
  solarTimeHour = 12.5,
  enableControls = true,
  cameraPosition = [1.8, 1.4, 2.0],
  interactiveParallax = false,
}: StudioOvenCanvasProps) {
  return (
    <div className="relative w-full h-full min-h-[320px] select-none">
      <CanvasErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: cameraPosition, fov: 38 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <StudioLighting cloudDrop={cloudDrop} solarTimeHour={solarTimeHour} />

          <Suspense fallback={<ModelFallback />}>
            <SolarOvenMesh
              tiltDeg={tiltDeg}
              temperatureC={temperatureC}
              irradianceWm2={irradianceWm2}
              cloudDrop={cloudDrop}
              dissectionStep={dissectionStep}
              explodeProgress={explodeProgress}
              solarTimeHour={solarTimeHour}
            />
          </Suspense>

          {/* Soft studio contact shadows */}
          <ContactShadows
            position={[0, -0.23, 0]}
            opacity={cloudDrop ? 0.25 : 0.48}
            scale={2.6}
            blur={1.8}
            far={1.2}
            color="#1A1815"
          />

          {enableControls && (
            <OrbitControls
              enableZoom={false}
              enablePan={false}
              minPolarAngle={Math.PI / 5}
              maxPolarAngle={Math.PI / 2.1}
              minAzimuthAngle={-Math.PI / 3}
              maxAzimuthAngle={Math.PI / 3}
              dampingFactor={0.05}
            />
          )}
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}

// Preload the GLB model
useGLTF.preload('/models/solar_oven.glb');
