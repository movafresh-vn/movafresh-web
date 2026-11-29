<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { MODEL_SLOTS, resolveModelSlotUrl } from '@/shared/3d/modelRegistry.js';
import {
  canUseWebGL,
  createStudioRenderer,
  disposeSceneGraph,
  loadGlbOrFallback,
  loadThreeStack,
  mountSceneLoop,
  setupStudioEnvironment,
} from '@/shared/3d/sceneCore.js';

const props = defineProps({
  progress: { type: Number, default: 0 },
});

const emit = defineEmits(['ready', 'fallback']);

const stageRef = ref(null);
const canvasRef = ref(null);

let cleanup = null;
let isUnmounted = false;
let targetProgress = Math.min(1, Math.max(0, props.progress || 0));

watch(
  () => props.progress,
  (val) => {
    targetProgress = Math.min(1, Math.max(0, Number(val) || 0));
  },
);

/**
 * Compute continuous elevation at local planar coordinates (x, z)
 * simulating Dak Lak highland ridges descending into the TP.HCM alluvial plain.
 */
function sampleElevation(x, z) {
  const westRidge = Math.exp(-((x + 2.0) * (x + 2.0)) / 2.2) * (0.72 + 0.24 * Math.sin(z * 1.45));
  const midPass = Math.exp(-((x + 0.25) * (x + 0.25) + (z + 0.35) * (z + 0.35)) / 1.4) * 0.48;
  const northCrest = Math.exp(-((x + 1.1) * (x + 1.1) + (z - 1.1) * (z - 1.1)) / 1.15) * 0.52;
  const microFold = 0.06 * Math.sin(x * 2.4 + z * 1.7) + 0.04 * Math.cos(z * 3.1 - x * 1.3);
  const eastFade = Math.max(0, 1 - Math.max(0, x - 0.6) * 0.42);
  return (westRidge + midPass + northCrest + microFold) * (0.38 + 0.62 * eastFade);
}

function buildProceduralTerrain(THREE) {
  const group = new THREE.Group();
  const disposables = [];

  const planeW = 6.8;
  const planeD = 4.6;
  const terrainGeo = new THREE.PlaneGeometry(planeW, planeD, 112, 74);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, sampleElevation(x, z));
  }
  terrainGeo.computeVertexNormals();
  disposables.push(terrainGeo);

  const terrainMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uBaseColor: { value: new THREE.Color('#0A0E0C') },
      uSlopeColor: { value: new THREE.Color('#131C17') },
      uContourColor: { value: new THREE.Color('#D8B77E') },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vNormalDir;
      void main() {
        vLocalPos = position;
        vNormalDir = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uSlopeColor;
      uniform vec3 uContourColor;
      uniform float uTime;
      varying vec3 vLocalPos;
      varying vec3 vNormalDir;

      void main() {
        vec3 lightDir = normalize(vec3(-0.45, 0.85, 0.35));
        float ndl = max(dot(normalize(vNormalDir), lightDir), 0.0);
        float elev = clamp(vLocalPos.y * 0.95, 0.0, 1.0);

        vec3 base = mix(uBaseColor, uSlopeColor, 0.25 + 0.65 * ndl + 0.25 * elev);

        // Warm gold topographic contour isolines
        float hScaled = vLocalPos.y * 14.0;
        float lineDist = abs(fract(hScaled - 0.5) - 0.5) / max(fwidth(hScaled), 0.001);
        float majorDist = abs(fract(vLocalPos.y * 4.67 - 0.5) - 0.5) / max(fwidth(vLocalPos.y * 4.67), 0.001);
        float contour = 1.0 - smoothstep(0.0, 1.35, lineDist);
        float majorContour = 1.0 - smoothstep(0.0, 1.65, majorDist);

        float shimmer = 0.88 + 0.12 * sin(uTime * 0.85 + vLocalPos.x * 0.8);
        vec3 col = mix(base, uContourColor, contour * 0.22 * shimmer + majorContour * 0.42 * shimmer);

        // Radial vignette edge blend into obsidian background
        float rx = vLocalPos.x / 3.35;
        float rz = vLocalPos.z / 2.25;
        float dist = length(vec2(rx, rz));
        float alpha = smoothstep(1.02, 0.62, dist);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  disposables.push(terrainMat);

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  group.add(terrainMesh);

  // Supply route spline from Dak Lak (west highlands) to TP.HCM (east basin)
  const routeWaypoints = [
    new THREE.Vector3(-2.35, sampleElevation(-2.35, -0.3) + 0.09, -0.3),
    new THREE.Vector3(-1.3, sampleElevation(-1.3, 0.25) + 0.09, 0.25),
    new THREE.Vector3(-0.25, sampleElevation(-0.25, -0.22) + 0.09, -0.22),
    new THREE.Vector3(0.95, sampleElevation(0.95, 0.12) + 0.08, 0.12),
    new THREE.Vector3(2.25, sampleElevation(2.25, 0.32) + 0.08, 0.32),
  ];
  const routeCurve = new THREE.CatmullRomCurve3(routeWaypoints);

  const tubeGeo = new THREE.TubeGeometry(routeCurve, 96, 0.017, 8, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: 0xd8b77e,
    emissive: 0xd8b77e,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.6,
    transparent: true,
    opacity: 0.42,
  });
  disposables.push(tubeGeo, tubeMat);
  group.add(new THREE.Mesh(tubeGeo, tubeMat));

  // Waypoint pins (0: Dak Lak farm, 1: Processing hub, 2: TP.HCM kitchen)
  const pinIndices = [0, 2, 4];
  const beaconPins = [];
  const pinGeo = new THREE.SphereGeometry(0.055, 18, 18);
  const ringGeo = new THREE.RingGeometry(0.085, 0.112, 32);
  ringGeo.rotateX(-Math.PI / 2);
  disposables.push(pinGeo, ringGeo);

  for (const idx of pinIndices) {
    const pt = routeWaypoints[idx];
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0xf3ede2,
      emissive: 0xd8b77e,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd8b77e,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    disposables.push(pinMat, ringMat);

    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.copy(pt);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(pt.x, pt.y - 0.02, pt.z);
    group.add(pin, ring);
    beaconPins.push({ pin, ring, pinMat, ringMat });
  }

  // Active moving cold-chain courier beacon
  const carrierGeo = new THREE.SphereGeometry(0.078, 22, 22);
  const carrierMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e4,
    emissive: 0xd95326,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const carrierHaloGeo = new THREE.RingGeometry(0.11, 0.155, 36);
  carrierHaloGeo.rotateX(-Math.PI / 2);
  const carrierHaloMat = new THREE.MeshBasicMaterial({
    color: 0xd95326,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  disposables.push(carrierGeo, carrierMat, carrierHaloGeo, carrierHaloMat);

  const carrierOrb = new THREE.Mesh(carrierGeo, carrierMat);
  const carrierHalo = new THREE.Mesh(carrierHaloGeo, carrierHaloMat);
  group.add(carrierOrb, carrierHalo);

  // Floating 0-4C cold mist micro-particles drifting above the corridor
  const mistCount = 64;
  const mistPos = new Float32Array(mistCount * 3);
  const mistSeed = new Float32Array(mistCount);
  for (let i = 0; i < mistCount; i += 1) {
    const x = (Math.random() - 0.5) * 5.2;
    const z = (Math.random() - 0.5) * 3.0;
    const y = sampleElevation(x, z) + 0.16 + Math.random() * 0.42;
    mistPos[i * 3] = x;
    mistPos[i * 3 + 1] = y;
    mistPos[i * 3 + 2] = z;
    mistSeed[i] = Math.random() * Math.PI * 2;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  const mistMat = new THREE.PointsMaterial({
    color: 0xd8e4df,
    size: 0.045,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(mistGeo, mistMat);
  const mistPoints = new THREE.Points(mistGeo, mistMat);
  group.add(mistPoints);

  group.userData.updateRoute = (elapsed, prog) => {
    terrainMat.uniforms.uTime.value = elapsed;

    const p = Math.min(1, Math.max(0, prog));
    const pt = routeCurve.getPointAt(p);
    carrierOrb.position.set(pt.x, pt.y + 0.04 + Math.sin(elapsed * 2.6) * 0.015, pt.z);
    carrierHalo.position.set(pt.x, pt.y + 0.01, pt.z);
    const haloScale = 1 + 0.18 * Math.sin(elapsed * 3.0);
    carrierHalo.scale.setScalar(haloScale);

    // Highlight the closest milestone beacon
    const activeIdx = p < 0.38 ? 0 : p < 0.78 ? 1 : 2;
    beaconPins.forEach((b, i) => {
      const isLit = i <= activeIdx;
      b.pinMat.emissiveIntensity = isLit ? 1.2 : 0.4;
      b.ringMat.opacity = i === activeIdx ? 0.85 : isLit ? 0.45 : 0.2;
      b.ring.scale.setScalar(i === activeIdx ? 1.18 + 0.1 * Math.sin(elapsed * 2.4) : 1);
    });

    const attr = mistGeo.attributes.position;
    for (let i = 0; i < mistCount; i += 1) {
      let mx = attr.getX(i) + 0.0022;
      if (mx > 2.6) mx = -2.6;
      const mz = attr.getZ(i);
      const my = sampleElevation(mx, mz) + 0.22 + 0.08 * Math.sin(elapsed * 0.9 + mistSeed[i]);
      attr.setXYZ(i, mx, my, mz);
    }
    attr.needsUpdate = true;
  };

  group.userData.disposables = disposables;
  return group;
}

onMounted(async () => {
  if (!canUseWebGL() || !stageRef.value || !canvasRef.value) {
    emit('fallback');
    return;
  }

  let disposed = false;
  let smoothProgress = targetProgress;

  try {
    const stack = await loadThreeStack();
    if (disposed || !stageRef.value || !canvasRef.value) return;

    const { THREE, RoomEnvironment } = stack;
    const width = stageRef.value.clientWidth || 720;
    const height = stageRef.value.clientHeight || 420;

    const renderer = createStudioRenderer(THREE, canvasRef.value, {
      width,
      height,
      exposure: 1.05,
    });
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, width / Math.max(1, height), 0.1, 45);
    camera.position.set(0.2, 2.75, 4.1);
    camera.lookAt(0, 0.22, 0);

    const envCleanup = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.72,
      keyIntensity: 2.2,
      rimColor: 0xd8b77e,
      rimIntensity: 2.4,
      fillColor: 0x3f6e52,
      fillIntensity: 0.65,
    });

    const slot = MODEL_SLOTS.highlandTerrain;
    const { group: terrainGroup } = await loadGlbOrFallback(
      stack,
      resolveModelSlotUrl('highlandTerrain'),
      () => buildProceduralTerrain(THREE),
      { targetSize: slot.targetSize },
    );

    if (disposed || isUnmounted) {
      disposeSceneGraph(scene, renderer, [envCleanup]);
      return;
    }

    scene.add(terrainGroup);

    const loop = mountSceneLoop(stageRef.value, renderer, camera, {
      onFrame(elapsed) {
        smoothProgress += (targetProgress - smoothProgress) * 0.08;

        if (typeof terrainGroup.userData.updateRoute === 'function') {
          terrainGroup.userData.updateRoute(elapsed, smoothProgress);
        }

        // Gentle camera pan & tilt tracking progress across the corridor
        const camX = -0.55 + smoothProgress * 1.1;
        const camY = 2.85 - smoothProgress * 0.35 + Math.sin(elapsed * 0.45) * 0.06;
        const camZ = 4.05 + Math.cos(elapsed * 0.35) * 0.08;
        camera.position.set(camX, camY, camZ);
        camera.lookAt(-0.2 + smoothProgress * 0.4, 0.2, 0.05);

        renderer.render(scene, camera);
      },
    });

    loop.renderOnce();
    emit('ready');

    cleanup = () => {
      disposed = true;
      loop.dispose();
      const extra = [envCleanup, ...(terrainGroup.userData.disposables || [])];
      disposeSceneGraph(scene, renderer, extra);
    };
  } catch {
    emit('fallback');
  }
});

onBeforeUnmount(() => {
  isUnmounted = true;
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
});
</script>

<template>
  <div ref="stageRef" class="highland-3d-stage">
    <canvas ref="canvasRef" class="highland-3d-canvas" aria-hidden="true"></canvas>
  </div>
</template>

<style scoped>
.highland-3d-stage {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 360px;
}

.highland-3d-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
