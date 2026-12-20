/**
 * scripts/generate_oven_glb.mjs
 * Generates an authentic, museum-grade 1.20 x 0.60 x 0.45 m Solar Box Cooker (.glb)
 * Grounded in Silva et al. (2025)
 * Hierarchy:
 *   - Outer_Housing (frame, handles, feet, corner joinery)
 *   - Insulation_RockWool (5 cm fibrous mineral wool core)
 *   - Interior_Absorber (matte-black selective radiation cavity)
 *   - ThermalMass_SteelPlate (5 kg chamfered carbon steel plate + RTD thermocouple)
 *   - Cooking_Vessel (ceramic Dutch oven pot + lid + handle via LatheGeometry)
 *   - Glazing_PivotGroup (aluminum frame, EPDM gasket, Glass_Outer, Glass_Inner, tilt stays)
 */

import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'fs';
import path from 'path';

// Node polyfill for GLTFExporter binary writer
global.FileReader = class FileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      if (this.onloadend) this.onloadend();
    });
  }
};

const L = 1.20; // Length (X)
const W = 0.60; // Width (Z)
const H = 0.45; // Height (Y)
const WALL = 0.06; // Wall thickness (outer skin + rock wool + inner cavity)
const WOOL = 0.05; // 5 cm rock wool

const scene = new THREE.Scene();
scene.name = "SolarCook_Scene";

const rootGroup = new THREE.Group();
rootGroup.name = "SolarCook_Oven";
scene.add(rootGroup);

// --- Materials ---
const matHousing = new THREE.MeshStandardMaterial({
  color: 0x36322C, // Brushed anodized bronze-aluminum / architectural timber
  roughness: 0.55,
  metalness: 0.45,
  name: "Mat_Housing",
});

const matRockWool = new THREE.MeshStandardMaterial({
  color: 0x8E846A, // Fibrous mineral wool core
  roughness: 0.95,
  metalness: 0.05,
  name: "Mat_RockWool",
});

const matAbsorber = new THREE.MeshStandardMaterial({
  color: 0x161514, // Matte selective radiation cavity
  roughness: 0.90,
  metalness: 0.10,
  name: "Mat_Absorber",
});

const matSteelPlate = new THREE.MeshStandardMaterial({
  color: 0x22201D, // 5 kg machined carbon steel plate
  roughness: 0.40,
  metalness: 0.85,
  name: "Mat_SteelPlate",
});

const matCookingPot = new THREE.MeshStandardMaterial({
  color: 0x1B1A18, // Dark ceramic / cast iron Dutch oven
  roughness: 0.65,
  metalness: 0.25,
  name: "Mat_CookingPot",
});

const matFrame = new THREE.MeshStandardMaterial({
  color: 0x48443D, // Extruded aluminum cover frame
  roughness: 0.35,
  metalness: 0.60,
  name: "Mat_CoverFrame",
});

const matGasket = new THREE.MeshStandardMaterial({
  color: 0x181716, // Dark EPDM rubber gasket
  roughness: 0.92,
  metalness: 0.02,
  name: "Mat_EPDMGasket",
});

const matGlassOuter = new THREE.MeshPhysicalMaterial({
  color: 0xE6F2F5,
  transparent: true,
  opacity: 0.35,
  roughness: 0.05,
  metalness: 0.10,
  transmission: 0.82, // Silva et al. 2025 transmittance = 0.82
  ior: 1.52,
  thickness: 0.005,
  name: "Mat_GlassOuter",
});

const matGlassInner = new THREE.MeshPhysicalMaterial({
  color: 0xDAECF0,
  transparent: true,
  opacity: 0.30,
  roughness: 0.05,
  metalness: 0.10,
  transmission: 0.82,
  ior: 1.52,
  thickness: 0.005,
  name: "Mat_GlassInner",
});

const matHardware = new THREE.MeshStandardMaterial({
  color: 0x8A8882, // Stainless steel fasteners & tilt stays
  roughness: 0.30,
  metalness: 0.90,
  name: "Mat_StainlessHardware",
});

// ==============================================================================
// 1. Outer Housing
// ==============================================================================
const outerHousingGroup = new THREE.Group();
outerHousingGroup.name = "Outer_Housing";
rootGroup.add(outerHousingGroup);

// Base floor slab
const floorGeom = new THREE.BoxGeometry(L, 0.03, W);
const floorMesh = new THREE.Mesh(floorGeom, matHousing);
floorMesh.position.y = -H / 2 + 0.015;
floorMesh.castShadow = true;
floorMesh.receiveShadow = true;
outerHousingGroup.add(floorMesh);

// Outer Walls (Front, Back, Left, Right)
const frontWallGeom = new THREE.BoxGeometry(L, H - 0.03, 0.02);
const frontWall = new THREE.Mesh(frontWallGeom, matHousing);
frontWall.position.set(0, 0.015, W / 2 - 0.01);
frontWall.castShadow = true;
outerHousingGroup.add(frontWall);

const backWall = new THREE.Mesh(frontWallGeom, matHousing);
backWall.position.set(0, 0.015, -W / 2 + 0.01);
backWall.castShadow = true;
outerHousingGroup.add(backWall);

const sideWallGeom = new THREE.BoxGeometry(0.02, H - 0.03, W - 0.04);
const leftWall = new THREE.Mesh(sideWallGeom, matHousing);
leftWall.position.set(-L / 2 + 0.01, 0.015, 0);
leftWall.castShadow = true;
outerHousingGroup.add(leftWall);

const rightWall = new THREE.Mesh(sideWallGeom, matHousing);
rightWall.position.set(L / 2 - 0.01, 0.015, 0);
rightWall.castShadow = true;
outerHousingGroup.add(rightWall);

// Leveling rubber feet (4 corners)
const footGeom = new THREE.CylinderGeometry(0.025, 0.028, 0.025, 16);
const footMat = new THREE.MeshStandardMaterial({ color: 0x181816, roughness: 0.9 });
const footOffsets = [
  [-L / 2 + 0.08, -H / 2 - 0.0125, -W / 2 + 0.08],
  [L / 2 - 0.08, -H / 2 - 0.0125, -W / 2 + 0.08],
  [-L / 2 + 0.08, -H / 2 - 0.0125, W / 2 - 0.08],
  [L / 2 - 0.08, -H / 2 - 0.0125, W / 2 - 0.08],
];
footOffsets.forEach(([fx, fy, fz], idx) => {
  const foot = new THREE.Mesh(footGeom, footMat);
  foot.position.set(fx, fy, fz);
  foot.name = `Foot_${idx + 1}`;
  outerHousingGroup.add(foot);
});

// Side Carry Handles (Left & Right)
function createHandle(side) {
  const handleGroup = new THREE.Group();
  const gripGeom = new THREE.CylinderGeometry(0.012, 0.012, 0.16, 16);
  gripGeom.rotateZ(Math.PI / 2);
  const grip = new THREE.Mesh(gripGeom, matHardware);
  grip.position.set(0, 0, 0.045);
  handleGroup.add(grip);

  const mountGeom = new THREE.CylinderGeometry(0.01, 0.01, 0.045, 12);
  mountGeom.rotateX(Math.PI / 2);
  const m1 = new THREE.Mesh(mountGeom, matHardware);
  m1.position.set(-0.07, 0, 0.022);
  const m2 = new THREE.Mesh(mountGeom, matHardware);
  m2.position.set(0.07, 0, 0.022);
  handleGroup.add(m1, m2);

  handleGroup.position.set(side * (L / 2 + 0.01), 0.02, 0);
  if (side === 1) handleGroup.rotation.y = Math.PI / 2;
  else handleGroup.rotation.y = -Math.PI / 2;
  handleGroup.name = `CarryHandle_${side > 0 ? "Right" : "Left"}`;
  return handleGroup;
}
outerHousingGroup.add(createHandle(-1));
outerHousingGroup.add(createHandle(1));

// ==============================================================================
// 2. Insulation - 5 cm Rock Wool Layer
// ==============================================================================
const insulationGroup = new THREE.Group();
insulationGroup.name = "Insulation_RockWool";
rootGroup.add(insulationGroup);

// Floor wool
const woolFloor = new THREE.Mesh(
  new THREE.BoxGeometry(L - 0.04, WOOL, W - 0.04),
  matRockWool
);
woolFloor.position.set(0, -H / 2 + 0.03 + WOOL / 2, 0);
insulationGroup.add(woolFloor);

// Wool perimeter walls
const woolFront = new THREE.Mesh(
  new THREE.BoxGeometry(L - 0.04, H - 0.03 - WOOL, WOOL),
  matRockWool
);
woolFront.position.set(0, 0.035, W / 2 - 0.02 - WOOL / 2);
insulationGroup.add(woolFront);

const woolBack = new THREE.Mesh(
  new THREE.BoxGeometry(L - 0.04, H - 0.03 - WOOL, WOOL),
  matRockWool
);
woolBack.position.set(0, 0.035, -W / 2 + 0.02 + WOOL / 2);
insulationGroup.add(woolBack);

const woolLeft = new THREE.Mesh(
  new THREE.BoxGeometry(WOOL, H - 0.03 - WOOL, W - 0.04 - 2 * WOOL),
  matRockWool
);
woolLeft.position.set(-L / 2 + 0.02 + WOOL / 2, 0.035, 0);
insulationGroup.add(woolLeft);

const woolRight = new THREE.Mesh(
  new THREE.BoxGeometry(WOOL, H - 0.03 - WOOL, W - 0.04 - 2 * WOOL),
  matRockWool
);
woolRight.position.set(L / 2 - 0.02 - WOOL / 2, 0.035, 0);
insulationGroup.add(woolRight);

// ==============================================================================
// 3. Interior Absorber Cavity (Selective matte coating)
// ==============================================================================
const cavityL = L - 2 * (0.02 + WOOL); // ~1.06m
const cavityW = W - 2 * (0.02 + WOOL); // ~0.46m
const cavityH = H - (0.03 + WOOL);      // ~0.37m

const absorberGroup = new THREE.Group();
absorberGroup.name = "Interior_Absorber";
rootGroup.add(absorberGroup);

const cavFloor = new THREE.Mesh(new THREE.BoxGeometry(cavityL, 0.005, cavityW), matAbsorber);
cavFloor.position.set(0, -H / 2 + 0.03 + WOOL + 0.0025, 0);
cavFloor.receiveShadow = true;
absorberGroup.add(cavFloor);

const cavFront = new THREE.Mesh(new THREE.BoxGeometry(cavityL, cavityH, 0.005), matAbsorber);
cavFront.position.set(0, 0.04, cavityW / 2 - 0.0025);
absorberGroup.add(cavFront);

const cavBack = new THREE.Mesh(new THREE.BoxGeometry(cavityL, cavityH, 0.005), matAbsorber);
cavBack.position.set(0, 0.04, -cavityW / 2 + 0.0025);
absorberGroup.add(cavBack);

const cavLeft = new THREE.Mesh(new THREE.BoxGeometry(0.005, cavityH, cavityW), matAbsorber);
cavLeft.position.set(-cavityL / 2 + 0.0025, 0.04, 0);
absorberGroup.add(cavLeft);

const cavRight = new THREE.Mesh(new THREE.BoxGeometry(0.005, cavityH, cavityW), matAbsorber);
cavRight.position.set(cavityL / 2 - 0.0025, 0.04, 0);
absorberGroup.add(cavRight);

// ==============================================================================
// 4. Sensible Heat Storage - 5 kg Carbon Steel Plate & Probe
// ==============================================================================
const plateL = 0.96;
const plateW = 0.40;
const plateT = 0.016; // 1.6 cm thickness = 5.0 kg steel

const steelGroup = new THREE.Group();
steelGroup.name = "ThermalMass_SteelPlate";
rootGroup.add(steelGroup);

// Chamfered steel plate mesh
const plateMesh = new THREE.Mesh(new THREE.BoxGeometry(plateL, plateT, plateW), matSteelPlate);
const plateY = -H / 2 + 0.03 + WOOL + 0.005 + 0.012 + plateT / 2;
plateMesh.position.set(0, plateY, 0);
plateMesh.castShadow = true;
plateMesh.receiveShadow = true;
plateMesh.name = "SteelPlate_Mesh";
steelGroup.add(plateMesh);

// 4 Brass Standoffs
const standoffGeom = new THREE.CylinderGeometry(0.012, 0.014, 0.012, 12);
const standoffMat = new THREE.MeshStandardMaterial({ color: 0xA88B42, metalness: 0.9, roughness: 0.3 });
[
  [-plateL / 2 + 0.06, -plateW / 2 + 0.06],
  [plateL / 2 - 0.06, -plateW / 2 + 0.06],
  [-plateL / 2 + 0.06, plateW / 2 - 0.06],
  [plateL / 2 - 0.06, plateW / 2 - 0.06],
].forEach(([sx, sz]) => {
  const so = new THREE.Mesh(standoffGeom, standoffMat);
  so.position.set(sx, plateY - plateT / 2 - 0.006, sz);
  steelGroup.add(so);
});

// RTD Thermocouple Probe Detail
const probeGeom = new THREE.CylinderGeometry(0.004, 0.004, 0.06, 12);
probeGeom.rotateZ(Math.PI / 2);
const probe = new THREE.Mesh(probeGeom, matHardware);
probe.position.set(-plateL / 2 - 0.025, plateY, 0.05);
steelGroup.add(probe);

// ==============================================================================
// 5. Cooking Vessel - Low Profile Ceramic/Cast Iron Pot via LatheGeometry
// ==============================================================================
const vesselGroup = new THREE.Group();
vesselGroup.name = "Cooking_Vessel";
rootGroup.add(vesselGroup);

// Pot Profile curve for LatheGeometry
const potPoints = [];
potPoints.push(new THREE.Vector2(0, 0));
potPoints.push(new THREE.Vector2(0.13, 0));
potPoints.push(new THREE.Vector2(0.145, 0.02));
potPoints.push(new THREE.Vector2(0.145, 0.09));
potPoints.push(new THREE.Vector2(0.155, 0.10));
potPoints.push(new THREE.Vector2(0.148, 0.102));
potPoints.push(new THREE.Vector2(0.135, 0.09));
potPoints.push(new THREE.Vector2(0.135, 0.015));
potPoints.push(new THREE.Vector2(0, 0.015));

const potGeom = new THREE.LatheGeometry(potPoints, 32);
const potMesh = new THREE.Mesh(potGeom, matCookingPot);
potMesh.castShadow = true;
potMesh.receiveShadow = true;

// Pot Lid Profile curve
const lidPoints = [];
lidPoints.push(new THREE.Vector2(0, 0.03));
lidPoints.push(new THREE.Vector2(0.06, 0.025));
lidPoints.push(new THREE.Vector2(0.12, 0.012));
lidPoints.push(new THREE.Vector2(0.152, 0.00));
lidPoints.push(new THREE.Vector2(0.145, -0.012));
lidPoints.push(new THREE.Vector2(0, -0.005));

const lidGeom = new THREE.LatheGeometry(lidPoints, 32);
const lidMesh = new THREE.Mesh(lidGeom, matCookingPot);
lidMesh.position.y = 0.10;
lidMesh.castShadow = true;

// Lid Handle Knob
const knobGeom = new THREE.TorusGeometry(0.018, 0.005, 12, 24);
knobGeom.rotateX(Math.PI / 2);
const knob = new THREE.Mesh(knobGeom, matHardware);
knob.position.y = 0.135;

vesselGroup.add(potMesh, lidMesh, knob);
vesselGroup.position.set(0, plateY + plateT / 2, 0);

// ==============================================================================
// 6. Glazing Pivot Group (Hinged at rear upper edge: z = -W/2, y = H/2)
// ==============================================================================
const hingeY = H / 2;
const hingeZ = -W / 2;

const glazingPivotGroup = new THREE.Group();
glazingPivotGroup.name = "Glazing_PivotGroup";
glazingPivotGroup.position.set(0, hingeY, hingeZ);
rootGroup.add(glazingPivotGroup);

// The cover extends from hinge (z=0 relative to pivot) forward by W (z=+W)
const coverCenterZ = W / 2;
const frameThickness = 0.035;

// Perimeter aluminum extrusion frame
const frameGroup = new THREE.Group();
frameGroup.name = "Cover_FrameGroup";
glazingPivotGroup.add(frameGroup);

// Front rim of cover
const fRim = new THREE.Mesh(new THREE.BoxGeometry(L, frameThickness, 0.035), matFrame);
fRim.position.set(0, frameThickness / 2, W - 0.0175);
fRim.castShadow = true;
frameGroup.add(fRim);

// Back rim of cover (at hinge)
const bRim = new THREE.Mesh(new THREE.BoxGeometry(L, frameThickness, 0.035), matFrame);
bRim.position.set(0, frameThickness / 2, 0.0175);
bRim.castShadow = true;
frameGroup.add(bRim);

// Left & right frame rails
const sideRailGeom = new THREE.BoxGeometry(0.035, frameThickness, W - 0.07);
const lRail = new THREE.Mesh(sideRailGeom, matFrame);
lRail.position.set(-L / 2 + 0.0175, frameThickness / 2, coverCenterZ);
lRail.castShadow = true;
const rRail = new THREE.Mesh(sideRailGeom, matFrame);
rRail.position.set(L / 2 - 0.0175, frameThickness / 2, coverCenterZ);
rRail.castShadow = true;
frameGroup.add(lRail, rRail);

// EPDM Gasket rim
const gasketMesh = new THREE.Mesh(
  new THREE.BoxGeometry(L - 0.04, 0.008, W - 0.04),
  matGasket
);
gasketMesh.position.set(0, -0.004, coverCenterZ);
glazingPivotGroup.add(gasketMesh);

// Dual-pane Tempered Glass
const glassW = W - 0.07;
const glassL = L - 0.07;

// Outer Glass Pane (top surface)
const glassOuterGeom = new THREE.BoxGeometry(glassL, 0.005, glassW);
const glassOuter = new THREE.Mesh(glassOuterGeom, matGlassOuter);
glassOuter.position.set(0, frameThickness - 0.005, coverCenterZ);
glassOuter.name = "Glass_Outer";
glazingPivotGroup.add(glassOuter);

// Inner Glass Pane (bottom surface, separated by 1.8 cm air gap)
const glassInnerGeom = new THREE.BoxGeometry(glassL, 0.005, glassW);
const glassInner = new THREE.Mesh(glassInnerGeom, matGlassInner);
glassInner.position.set(0, 0.008, coverCenterZ);
glassInner.name = "Glass_Inner";
glazingPivotGroup.add(glassInner);

// Telescopic Stainless Steel Tilt Stay Struts
function createTiltStay(side) {
  const stay = new THREE.Group();
  const cylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.32, 12),
    matHardware
  );
  cylinder.position.y = -0.12;
  cylinder.position.z = 0.06;
  cylinder.rotation.x = -Math.PI / 8;
  stay.add(cylinder);
  stay.position.set(side * (L / 2 - 0.01), 0, W * 0.45);
  stay.name = `TiltStay_${side > 0 ? "Right" : "Left"}`;
  return stay;
}
glazingPivotGroup.add(createTiltStay(-1));
glazingPivotGroup.add(createTiltStay(1));

// ==============================================================================
// Export to .glb
// ==============================================================================
const exporter = new GLTFExporter();
exporter.parse(
  scene,
  (gltf) => {
    const buffer = Buffer.from(gltf);
    const targetDirs = [
      path.resolve(process.cwd(), 'public/models'),
      path.resolve(process.cwd(), 'solarcook/frontend/public/models'),
      path.resolve(process.cwd(), 'frontend/public/models'),
      path.resolve(process.cwd(), '../../frontend/public/models'),
    ];

    for (const dir of targetDirs) {
      try {
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        const filePath = path.join(dir, 'solar_oven.glb');
        fs.writeFileSync(filePath, buffer);
        console.log(`Saved solar_oven.glb (${(buffer.length / 1024).toFixed(1)} KB) to: ${filePath}`);
      } catch (err) {
        // Silently skip if path not reachable from current cwd
      }
    }
  },
  (err) => {
    console.error('GLTFExporter Error:', err);
    process.exit(1);
  },
  { binary: true }
);
