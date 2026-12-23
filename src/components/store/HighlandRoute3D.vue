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

function sampleElevation(x, z) {
  const westRidge = Math.exp(-((x + 2.0) * (x + 2.0)) / 2.2) * (0.76 + 0.24 * Math.sin(z * 1.45));
  const midPass = Math.exp(-((x + 0.25) * (x + 0.25) + (z + 0.35) * (z + 0.35)) / 1.4) * 0.5;
  const northCrest = Math.exp(-((x + 1.1) * (x + 1.1) + (z - 1.1) * (z - 1.1)) / 1.15) * 0.54;
  const microFold = 0.06 * Math.sin(x * 2.4 + z * 1.7) + 0.04 * Math.cos(z * 3.1 - x * 1.3);
  const eastFade = Math.max(0, 1 - Math.max(0, x - 0.6) * 0.42);
  return (westRidge + midPass + northCrest + microFold) * (0.38 + 0.62 * eastFade);
}

function buildProceduralTerrain(THREE) {
  const group = new THREE.Group();
  const disposables = [];

  const planeW = 7.6;
  const planeD = 4.9;
  const terrainGeo = new THREE.PlaneGeometry(planeW, planeD, 120, 78);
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
      uBaseColor: { value: new THREE.Color('#0F261C') },     // Deep Botanical Forest
      uSlopeColor: { value: new THREE.Color('#1E4A36') },    // Emerald Pine Slope
      uContourColor: { value: new THREE.Color('#34D399') },  // Glowing Cold-Chain Mint
      uCreamColor: { value: new THREE.Color('#E6F4EC') },    // Frosted Mint Cream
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
      uniform vec3 uCreamColor;
      uniform float uTime;
      varying vec3 vLocalPos;
      varying vec3 vNormalDir;

      void main() {
        vec3 lightDir = normalize(vec3(-0.45, 0.85, 0.35));
        float ndl = max(dot(normalize(vNormalDir), lightDir), 0.0);
        float elev = clamp(vLocalPos.y * 0.92, 0.0, 1.0);

        vec3 base = mix(uBaseColor, uSlopeColor, 0.25 + 0.62 * ndl + 0.3 * elev);

        // Đường đồng mức phát sáng màu Botanical Mint và Cream
        float hScaled = vLocalPos.y * 14.0;
        float lineDist = abs(fract(hScaled - 0.5) - 0.5) / max(fwidth(hScaled), 0.001);
        float majorDist = abs(fract(vLocalPos.y * 4.67 - 0.5) - 0.5) / max(fwidth(vLocalPos.y * 4.67), 0.001);
        float contour = 1.0 - smoothstep(0.0, 1.4, lineDist);
        float majorContour = 1.0 - smoothstep(0.0, 1.75, majorDist);

        float shimmer = 0.88 + 0.12 * sin(uTime * 0.85 + vLocalPos.x * 0.8);
        vec3 col = mix(base, uContourColor, contour * 0.52 * shimmer);
        col = mix(col, uCreamColor, majorContour * 0.76 * shimmer);

        float rx = vLocalPos.x / 3.75;
        float rz = vLocalPos.z / 2.4;
        float dist = length(vec2(rx, rz));
        float alpha = smoothstep(1.04, 0.54, dist);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  disposables.push(terrainMat);

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  group.add(terrainMesh);

  // Tuyến chuỗi lạnh Botanical Mint (#34D399 / #0B9C63) phát sáng từ nông trại -> bếp nhà
  const routeWaypoints = [
    new THREE.Vector3(-2.45, sampleElevation(-2.45, -0.3) + 0.1, -0.3),
    new THREE.Vector3(-1.35, sampleElevation(-1.35, 0.25) + 0.1, 0.25),
    new THREE.Vector3(-0.25, sampleElevation(-0.25, -0.22) + 0.1, -0.22),
    new THREE.Vector3(1.0, sampleElevation(1.0, 0.12) + 0.09, 0.12),
    new THREE.Vector3(2.35, sampleElevation(2.35, 0.32) + 0.09, 0.32),
  ];
  const routeCurve = new THREE.CatmullRomCurve3(routeWaypoints);

  const tubeGeo = new THREE.TubeGeometry(routeCurve, 108, 0.038, 10, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: 0x34D399,
    emissive: 0x0B9C63,
    emissiveIntensity: 0.92,
    roughness: 0.28,
    metalness: 0.35,
    transparent: true,
    opacity: 0.92,
  });
  disposables.push(tubeGeo, tubeMat);
  group.add(new THREE.Mesh(tubeGeo, tubeMat));

  // Vệt sáng đuổi nhẹ dọc tuyến chuỗi lạnh đồng bộ tiến độ cuộn
  const trailOrbGeo = new THREE.SphereGeometry(0.056, 16, 16);
  const trailOrbMat = new THREE.MeshBasicMaterial({
    color: 0x6EE7B7,
    transparent: true,
    opacity: 0.78,
  });
  disposables.push(trailOrbGeo, trailOrbMat);
  const trailOrbs = [0.06, 0.12, 0.18].map((lag, idx) => {
    const m = new THREE.Mesh(trailOrbGeo, trailOrbMat);
    m.scale.setScalar(0.85 - idx * 0.2);
    group.add(m);
    return { mesh: m, lag };
  });

  const pinIndices = [0, 2, 4];
  const beaconPins = [];
  const pinGeo = new THREE.SphereGeometry(0.068, 20, 20);
  const ringGeo = new THREE.RingGeometry(0.10, 0.135, 36);
  ringGeo.rotateX(-Math.PI / 2);
  disposables.push(pinGeo, ringGeo);

  for (const idx of pinIndices) {
    const pt = routeWaypoints[idx];
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0xF9F7EC,
      emissive: 0x34D399,
      emissiveIntensity: 0.85,
      roughness: 0.22,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xE6F4EC,
      transparent: true,
      opacity: 0.72,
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

  // Điểm phát tín hiệu xe lạnh chạy theo tiến độ cuộn
  const carrierGeo = new THREE.SphereGeometry(0.092, 24, 24);
  const carrierMat = new THREE.MeshStandardMaterial({
    color: 0xF9F7EC,
    emissive: 0x34D399,
    emissiveIntensity: 1.55,
    roughness: 0.18,
  });
  const carrierHaloGeo = new THREE.RingGeometry(0.13, 0.185, 36);
  carrierHaloGeo.rotateX(-Math.PI / 2);
  const carrierHaloMat = new THREE.MeshBasicMaterial({
    color: 0x6EE7B7,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  disposables.push(carrierGeo, carrierMat, carrierHaloGeo, carrierHaloMat);

  const carrierOrb = new THREE.Mesh(carrierGeo, carrierMat);
  const carrierHalo = new THREE.Mesh(carrierHaloGeo, carrierHaloMat);
  group.add(carrierOrb, carrierHalo);

  // Làn sương lạnh 0–4°C ánh mint dịu lướt dọc chuỗi bảo ôn
  const mistCount = 68;
  const mistPos = new Float32Array(mistCount * 3);
  const mistSeed = new Float32Array(mistCount);
  for (let i = 0; i < mistCount; i += 1) {
    const x = (Math.random() - 0.5) * 5.8;
    const z = (Math.random() - 0.5) * 3.2;
    const y = sampleElevation(x, z) + 0.16 + Math.random() * 0.42;
    mistPos[i * 3] = x;
    mistPos[i * 3 + 1] = y;
    mistPos[i * 3 + 2] = z;
    mistSeed[i] = Math.random() * Math.PI * 2;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  const mistMat = new THREE.PointsMaterial({
    color: 0xD1FAE5,
    size: 0.048,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(mistGeo, mistMat);
  group.add(new THREE.Points(mistGeo, mistMat));

  group.userData.updateRoute = (elapsed, prog) => {
    terrainMat.uniforms.uTime.value = elapsed;

    const p = Math.min(1, Math.max(0, prog));
    tubeMat.emissiveIntensity = 0.68 + Math.sin(elapsed * 2.2) * 0.12;
    const pt = routeCurve.getPointAt(p);
    carrierOrb.position.set(pt.x, pt.y + 0.045 + Math.sin(elapsed * 2.6) * 0.016, pt.z);
    carrierHalo.position.set(pt.x, pt.y + 0.015, pt.z);
    const haloScale = 1 + 0.2 * Math.sin(elapsed * 3.0);
    carrierHalo.scale.setScalar(haloScale);

    trailOrbs.forEach(({ mesh, lag }) => {
      const tp = Math.max(0, p - lag);
      const tpt = routeCurve.getPointAt(tp);
      mesh.position.set(tpt.x, tpt.y + 0.035, tpt.z);
      mesh.visible = p > 0.04;
    });

    const activeIdx = p < 0.38 ? 0 : p < 0.78 ? 1 : 2;
    beaconPins.forEach((b, i) => {
      const isLit = i <= activeIdx;
      b.pinMat.emissiveIntensity = isLit ? 1.35 : 0.45;
      b.ringMat.opacity = i === activeIdx ? 0.92 : isLit ? 0.52 : 0.24;
      b.ring.scale.setScalar(i === activeIdx ? 1.2 + 0.12 * Math.sin(elapsed * 2.4) : 1);
    });

    const attr = mistGeo.attributes.position;
    for (let i = 0; i < mistCount; i += 1) {
      let mx = attr.getX(i) + 0.0024;
      if (mx > 2.9) mx = -2.9;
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
    const width = stageRef.value.clientWidth || 1100;
    const height = stageRef.value.clientHeight || 520;

    const renderer = createStudioRenderer(THREE, canvasRef.value, {
      width,
      height,
      exposure: 1.08,
    });
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, width / Math.max(1, height), 0.1, 45);
    camera.position.set(0.05, 3.35, 4.95);
    camera.lookAt(0, 0.56, 0);

    const envCleanup = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.72,
      keyIntensity: 2.2,
      keyColor: 0xF0FDF4,
      rimColor: 0x34D399,
      rimIntensity: 2.0,
      fillColor: 0x173628,
      hemiSkyColor: 0xE6F4EC,
      bottomColor: 0x0B9C63,
      bottomIntensity: 0.34,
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

    // Hạ cao độ địa hình & tuyến đường ~18% để phần chữ tiêu đề phía trên hoàn toàn thoáng sạch
    terrainGroup.scale.set(1, 0.80, 1);
    terrainGroup.position.set(0, -0.34, 0.24);
    scene.add(terrainGroup);

    const loop = mountSceneLoop(stageRef.value, renderer, camera, {
      onResize(w, h) {
        const aspect = Math.max(0.7, w / Math.max(1, h));
        const zoom = aspect < 1.3 ? 1.25 / Math.max(0.75, aspect) : 1;
        camera.position.z = 4.55 * zoom;
      },
      onFrame(elapsed) {
        smoothProgress += (targetProgress - smoothProgress) * 0.08;

        if (typeof terrainGroup.userData.updateRoute === 'function') {
          terrainGroup.userData.updateRoute(elapsed, smoothProgress);
        }

        const camX = -0.52 + smoothProgress * 1.04;
        const camY = 2.86 - smoothProgress * 0.28 + Math.sin(elapsed * 0.45) * 0.04;
        const camZ = camera.position.z;
        camera.position.set(camX, camY, camZ);
        camera.lookAt(-0.18 + smoothProgress * 0.36, 0.56, 0.06);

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
  min-height: 440px;
}

.highland-3d-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

@media (max-width: 768px) {
  .highland-3d-stage {
    min-height: 320px;
  }
}
</style>
