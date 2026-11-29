<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { MODEL_SLOTS, resolveModelSlotUrl } from '@/shared/3d/modelRegistry.js';
import {
  canUseWebGL,
  createGrainTexture,
  createStudioRenderer,
  disposeSceneGraph,
  loadGlbOrFallback,
  loadThreeStack,
  mountSceneLoop,
  setupStudioEnvironment,
} from '@/shared/3d/sceneCore.js';

const props = defineProps({
  openProgress: { type: Number, default: 0 },
  manualOpen: { type: Boolean, default: false },
});

const emit = defineEmits(['ready', 'fallback']);

const stageRef = ref(null);
const canvasRef = ref(null);

const desiredOpen = computed(() =>
  props.manualOpen ? 1 : Math.min(1, Math.max(0, Number(props.openProgress) || 0)),
);

let cleanup = null;
let isUnmounted = false;

function buildProceduralMovaBox(THREE) {
  const root = new THREE.Group();
  const disposables = [];

  const cardTex = createGrainTexture(THREE, { base: '#1B231E', grain: '#28342D', size: 256, lines: 180 });
  const foilTex = createGrainTexture(THREE, { base: '#C7C1B5', grain: '#A49E92', size: 256, lines: 140 });
  const brassTex = createGrainTexture(THREE, { base: '#D8B77E', grain: '#A6834D', size: 128, lines: 90 });
  disposables.push(cardTex, foilTex, brassTex);

  const outerMat = new THREE.MeshStandardMaterial({
    map: cardTex,
    roughness: 0.72,
    metalness: 0.08,
  });
  const linerMat = new THREE.MeshStandardMaterial({
    map: foilTex,
    roughness: 0.3,
    metalness: 0.76,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    map: brassTex,
    roughness: 0.28,
    metalness: 0.86,
  });
  const trayDarkMat = new THREE.MeshStandardMaterial({
    color: 0x161b18,
    roughness: 0.55,
    metalness: 0.14,
  });
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xa2d4cf,
    roughness: 0.18,
    metalness: 0.04,
    transmission: 0.62,
    transparent: true,
    opacity: 0.84,
    ior: 1.36,
    thickness: 0.28,
  });
  const sauceFoilMat = new THREE.MeshStandardMaterial({
    color: 0xd8b77e,
    roughness: 0.26,
    metalness: 0.84,
  });
  const vacuumFilmMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f8f6,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.36,
  });
  disposables.push(outerMat, linerMat, brassMat, trayDarkMat, iceMat, sauceFoilMat, vacuumFilmMat);

  // Outer hollow shell dimensions
  const w = 1.65;
  const h = 0.92;
  const d = 1.24;
  const wallT = 0.065;

  const boxShell = new THREE.Group();
  const addBoxPart = (gw, gh, gd, px, py, pz, mat, parent = boxShell) => {
    const geo = new THREE.BoxGeometry(gw, gh, gd);
    disposables.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Bottom, Front, Back, Left, Right outer walls
  addBoxPart(w, wallT, d, 0, -h / 2 + wallT / 2, 0, outerMat);
  addBoxPart(w, h, wallT, 0, 0, d / 2 - wallT / 2, outerMat);
  addBoxPart(w, h, wallT, 0, 0, -d / 2 + wallT / 2, outerMat);
  addBoxPart(wallT, h, d - wallT * 2, -w / 2 + wallT / 2, 0, 0, outerMat);
  addBoxPart(wallT, h, d - wallT * 2, w / 2 - wallT / 2, 0, 0, outerMat);

  // Inner metallic foil liner walls (so interior sparkles when open)
  const iw = w - wallT * 2 - 0.01;
  const ih = h - wallT - 0.02;
  const id = d - wallT * 2 - 0.01;
  const lt = 0.018;
  addBoxPart(iw, lt, id, 0, -h / 2 + wallT + lt / 2, 0, linerMat);
  addBoxPart(iw, ih, lt, 0, 0.01, id / 2 - lt / 2, linerMat);
  addBoxPart(iw, ih, lt, 0, 0.01, -id / 2 + lt / 2, linerMat);
  addBoxPart(lt, ih, id - lt * 2, -iw / 2 + lt / 2, 0.01, 0, linerMat);
  addBoxPart(lt, ih, id - lt * 2, iw / 2 - lt / 2, 0.01, 0, linerMat);

  // Front brass brand band & clasp plate (minimal architectural cue)
  addBoxPart(0.56, 0.04, 0.018, 0, 0.04, d / 2 + 0.008, brassMat);
  addBoxPart(0.28, 0.016, 0.018, 0, -0.05, d / 2 + 0.008, brassMat);
  root.add(boxShell);

  // Hinged thermal lid along back top edge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, h / 2, -d / 2 + wallT / 2);
  addBoxPart(w + 0.03, 0.075, d + 0.03, 0, 0.038, d / 2 - wallT / 2, outerMat, lidPivot);
  addBoxPart(iw - 0.02, 0.016, id - 0.02, 0, -0.002, d / 2 - wallT / 2, linerMat, lidPivot);
  // Gold front lip trim on lid
  addBoxPart(w + 0.034, 0.014, 0.02, 0, 0.008, d - wallT / 2 + 0.014, brassMat, lidPivot);
  root.add(lidPivot);

  // Exploded layer 1 (bottom inside box): Vacuum-sealed protein tray
  const proteinLayer = new THREE.Group();
  addBoxPart(1.18, 0.07, 0.78, 0, -0.22, 0, trayDarkMat, proteinLayer);
  const filletMat = new THREE.MeshStandardMaterial({ color: 0xb8563a, roughness: 0.42, metalness: 0.06 });
  const herbMat = new THREE.MeshStandardMaterial({ color: 0x3d724e, roughness: 0.58 });
  disposables.push(filletMat, herbMat);
  const filletGeo = new THREE.BoxGeometry(0.42, 0.09, 0.52);
  disposables.push(filletGeo);
  const filletL = new THREE.Mesh(filletGeo, filletMat);
  filletL.position.set(-0.26, -0.15, 0);
  const filletR = new THREE.Mesh(filletGeo, filletMat);
  filletR.position.set(0.24, -0.15, 0.02);
  const filmCover = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.015, 0.74), vacuumFilmMat);
  disposables.push(filmCover.geometry);
  filmCover.position.set(0, -0.095, 0);
  proteinLayer.add(filletL, filletR, filmCover);
  root.add(proteinLayer);

  // Exploded layer 2: Fresh pre-cut Dalat produce tray
  const vegLayer = new THREE.Group();
  addBoxPart(1.16, 0.055, 0.76, 0, -0.04, 0, trayDarkMat, vegLayer);
  const greenVegMat = new THREE.MeshStandardMaterial({ color: 0x2f6b47, roughness: 0.52 });
  const redVegMat = new THREE.MeshStandardMaterial({ color: 0xc24529, roughness: 0.44 });
  const goldVegMat = new THREE.MeshStandardMaterial({ color: 0xd49b42, roughness: 0.48 });
  disposables.push(greenVegMat, redVegMat, goldVegMat);

  const floretGeo = new THREE.IcosahedronGeometry(0.09, 1);
  const tomatoGeo = new THREE.SphereGeometry(0.072, 16, 16);
  const rootGeo = new THREE.CylinderGeometry(0.04, 0.052, 0.24, 14);
  rootGeo.rotateZ(Math.PI / 2);
  disposables.push(floretGeo, tomatoGeo, rootGeo);

  for (let i = 0; i < 4; i += 1) {
    const fl = new THREE.Mesh(floretGeo, greenVegMat);
    fl.position.set(-0.36 + i * 0.14, 0.045, -0.14 + (i % 2) * 0.16);
    vegLayer.add(fl);
  }
  for (let i = 0; i < 3; i += 1) {
    const tm = new THREE.Mesh(tomatoGeo, redVegMat);
    tm.position.set(0.22 + (i % 2) * 0.15, 0.04, -0.12 + i * 0.11);
    vegLayer.add(tm);
  }
  const rt = new THREE.Mesh(rootGeo, goldVegMat);
  rt.position.set(-0.08, 0.032, 0.2);
  vegLayer.add(rt);
  root.add(vegLayer);

  // Exploded layer 3: 3 Signature Metallic Foil Sauce Pouches ("Gói xốt MOVA")
  const sauceLayer = new THREE.Group();
  const pouchGeo = new THREE.BoxGeometry(0.28, 0.038, 0.36);
  disposables.push(pouchGeo);
  [-0.3, 0, 0.3].forEach((px, idx) => {
    const pouch = new THREE.Mesh(pouchGeo, sauceFoilMat);
    pouch.position.set(px, 0.14 + idx * 0.012, (idx - 1) * 0.04);
    pouch.rotation.z = (idx - 1) * -0.09;
    pouch.rotation.y = (idx - 1) * 0.12;
    sauceLayer.add(pouch);
  });
  root.add(sauceLayer);

  // Exploded layer 4 (top barrier under lid): Translucent 0-4C Ice Gel Pack
  const iceLayer = new THREE.Group();
  const iceGeo = new THREE.BoxGeometry(1.12, 0.085, 0.72);
  disposables.push(iceGeo);
  const iceSlab = new THREE.Mesh(iceGeo, iceMat);
  iceSlab.position.set(0, 0.3, 0);
  iceLayer.add(iceSlab);
  root.add(iceLayer);

  root.userData.applyOpenness = (t) => {
    const clamped = Math.min(1, Math.max(0, t));
    // Lid swings smoothly from 0 to -114 deg during first 62% of progress
    const lidFactor = Math.min(1, clamped / 0.62);
    const lidEased = 1 - Math.pow(1 - lidFactor, 3);
    lidPivot.rotation.x = -lidEased * ((114 * Math.PI) / 180);

    // Exploded layers lift staggered upward when lid clears (28% -> 100%)
    const ex = Math.max(0, (clamped - 0.25) / 0.75);
    const exEased = 1 - Math.pow(1 - ex, 2.4);

    proteinLayer.position.y = exEased * 0.18;
    vegLayer.position.y = exEased * 0.44;
    sauceLayer.position.y = exEased * 0.72;
    iceLayer.position.y = exEased * 0.98;
  };

  root.userData.disposables = disposables;
  return root;
}

onMounted(async () => {
  if (!canUseWebGL() || !stageRef.value || !canvasRef.value) {
    emit('fallback');
    return;
  }

  let disposed = false;
  let currentOpen = desiredOpen.value;

  try {
    const [stack, { OrbitControls }] = await Promise.all([
      loadThreeStack(),
      import('three/examples/jsm/controls/OrbitControls.js'),
    ]);
    if (disposed || !stageRef.value || !canvasRef.value) return;

    const { THREE, RoomEnvironment } = stack;
    const width = stageRef.value.clientWidth || 640;
    const height = stageRef.value.clientHeight || 460;

    const renderer = createStudioRenderer(THREE, canvasRef.value, {
      width,
      height,
      exposure: 1.08,
    });
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / Math.max(1, height), 0.1, 40);
    camera.position.set(3.15, 2.35, 3.65);

    const envCleanup = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.9,
      keyIntensity: 2.3,
      rimColor: 0xd8b77e,
      rimIntensity: 2.6,
      fillColor: 0x3b6a4d,
      fillIntensity: 0.8,
    });

    const slot = MODEL_SLOTS.movaThermalBox;
    const { group: boxGroup } = await loadGlbOrFallback(
      stack,
      resolveModelSlotUrl('movaThermalBox'),
      () => buildProceduralMovaBox(THREE),
      { targetSize: slot.targetSize },
    );

    if (disposed || isUnmounted) {
      disposeSceneGraph(scene, renderer, [envCleanup]);
      return;
    }

    boxGroup.position.y = -0.15;
    scene.add(boxGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    renderer.domElement.style.touchAction = 'pan-y';
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false; // Never hijack vertical page scroll
    controls.enablePan = false;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = 1.42;
    controls.target.set(0, 0.25, 0);
    controls.update();

    const loop = mountSceneLoop(stageRef.value, renderer, camera, {
      onFrame(elapsed) {
        currentOpen += (desiredOpen.value - currentOpen) * 0.09;

        if (typeof boxGroup.userData.applyOpenness === 'function') {
          boxGroup.userData.applyOpenness(currentOpen);
        } else {
          // Safe fallback motion if external .glb replaces procedural mesh
          boxGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.15 + currentOpen * 0.45;
        }

        // Subtle breathing levitation
        boxGroup.position.y = -0.15 + Math.sin(elapsed * 1.1) * 0.025;
        controls.target.y = 0.18 + currentOpen * 0.35;
        controls.update();

        renderer.render(scene, camera);
      },
    });

    loop.renderOnce();
    emit('ready');

    cleanup = () => {
      disposed = true;
      controls.dispose();
      loop.dispose();
      const extra = [envCleanup, ...(boxGroup.userData.disposables || [])];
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
  <div ref="stageRef" class="box-webgl-stage">
    <canvas
      ref="canvasRef"
      class="box-webgl-canvas"
      aria-label="Mô hình 3D hộp nguyên liệu cách nhiệt MOVA Fresh — kéo để xoay"
    ></canvas>
  </div>
</template>

<style scoped>
.box-webgl-stage {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 360px;
}

.box-webgl-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: pan-y;
}

.box-webgl-canvas:active {
  cursor: grabbing;
}
</style>
