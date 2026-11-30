<template>
  <div ref="containerRef" class="flood-webgl-wrap">
    <canvas
      ref="canvasRef"
      class="flood-webgl-canvas"
      :class="{ 'is-dragging': isDragging }"
      aria-label="Sân khấu 3D đại diện nhóm vị mâm cơm MOVA Fresh — kéo để xoay 360 độ"
    />
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { MODEL_SLOTS, resolveModelSlotUrl } from '../../shared/3d/modelRegistry';
import {
  createStudioRenderer,
  disposeSceneGraph,
  loadGlbOrFallback,
  loadTextureAsync,
  loadThreeStack,
  mountSceneLoop,
  setupStudioEnvironment,
} from '../../shared/3d/sceneCore';
import {
  buildCulinaryAccentMeshes,
  buildMovaSaucePouch,
  createSoftShadowPlane,
  createWarmCeramicMaps,
  FIGMA_WARM_HEX,
} from '../../shared/3d/warmMaterials';

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  flavors: { type: Array, required: true },
});

const emit = defineEmits(['ready', 'fallback']);

const containerRef = ref(null);
const canvasRef = ref(null);
const isDragging = ref(false);

let loopHandle = null;
let studioEnv = null;
let renderer = null;
let scene = null;
let camera = null;
let cleanupEvents = null;
let isUnmounted = false;

const flavorMeshes = [];
let activeIdx = props.modelValue;
let transitionSpring = 0;
let dragRotY = 0.22;
let dragRotX = 0.08;
let velY = 0;
let velX = 0;
let switchSpinOffset = 0;

/** Cắt vùng món ăn thật lên Canvas 512x512 với đổ bóng lòng bát giữ tỷ lệ chính xác. */
function buildCroppedDishTexture(THREE, sourceTex, crop = [0, 0, 1, 1], bgColor = '#543F18') {
  const img = sourceTex?.image;
  if (!img || !img.width || !img.height) return null;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);

  const [rx, ry, rw, rh] = crop;
  const sx = Math.max(0, img.width * rx);
  const sy = Math.max(0, img.height * ry);
  const sw = Math.max(1, img.width * rw);
  const sh = Math.max(1, img.height * rh);
  const side = Math.min(sw, sh);
  const cx = sx + (sw - side) * 0.5;
  const cy = sy + (sh - side) * 0.5;

  ctx.save();
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, size * 0.5, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(img, cx, cy, side, side, 0, 0, size, size);

  const innerAo = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.34,
    size * 0.5,
    size * 0.5,
    size * 0.5,
  );
  innerAo.addColorStop(0, 'rgba(0,0,0,0)');
  innerAo.addColorStop(0.84, 'rgba(24,32,27,0.16)');
  innerAo.addColorStop(1, 'rgba(24,32,27,0.48)');
  ctx.fillStyle = innerAo;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  const outTex = new THREE.CanvasTexture(c);
  outTex.colorSpace = THREE.SRGBColorSpace;
  outTex.wrapS = THREE.ClampToEdgeWrapping;
  outTex.wrapT = THREE.ClampToEdgeWrapping;
  outTex.anisotropy = 4;
  outTex.needsUpdate = true;
  return outTex;
}

function applyFlavorFocus(idx) {
  activeIdx = idx;
  switchSpinOffset += Math.PI * 2;
  transitionSpring = 1;
  if (studioEnv) {
    const f = props.flavors[idx];
    if (f?.rimHex && studioEnv.rimLight) {
      studioEnv.rimLight.color.setHex(f.rimHex);
    }
  }
}

watch(
  () => props.modelValue,
  (idx) => {
    applyFlavorFocus(idx);
  },
);

onMounted(async () => {
  const container = containerRef.value;
  const canvas = canvasRef.value;
  if (!container || !canvas) {
    emit('fallback');
    return;
  }

  try {
    const [stack, { RoundedBoxGeometry }] = await Promise.all([
      loadThreeStack(),
      import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
    ]);
    if (isUnmounted) return;

    const { THREE, RoomEnvironment } = stack;
    const rect = container.getBoundingClientRect();
    const initW = Math.max(300, rect.width || 620);
    const initH = Math.max(300, rect.height || 520);

    renderer = createStudioRenderer(THREE, canvas, {
      width: initW,
      height: initH,
      exposure: 1.08,
    });
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(31, initW / initH, 0.1, 35);

    // Giữ lề an toàn tuyệt đối (|NDC| <= 0.85) trên cả Desktop và Mobile 375px
    const updateCameraPlacement = (w, h) => {
      if (!camera) return;
      const aspect = Math.max(0.68, w / Math.max(1, h));
      const scale = aspect < 1.15 ? 1.18 / Math.max(0.76, aspect) : 1.0;
      camera.position.set(0.1, 3.05 * scale, 5.45 * scale);
      camera.lookAt(0.12, 0.14, 0);
    };
    updateCameraPlacement(initW, initH);

    studioEnv = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.78,
      keyIntensity: 2.15,
      keyColor: 0xFFE8C6,
      rimColor: props.flavors[props.modelValue]?.rimHex || 0xF89122,
      rimIntensity: 1.5,
      fillColor: 0x543F18,
      hemiSkyColor: 0xF9F7EC,
      bottomColor: 0xF89122,
      bottomIntensity: 0.36,
    });

    const uniqueUrls = [...new Set(props.flavors.map((v) => v.image))];
    const texEntries = await Promise.all(uniqueUrls.map(async (u) => [u, await loadTextureAsync(THREE, u)]));
    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [studioEnv]);
      return;
    }

    const rawTexByUrl = Object.fromEntries(texEntries);
    const { bumpMap: ceramicBump, roughnessMap: ceramicRough } = createWarmCeramicMaps(THREE);
    const extraDisposables = [ceramicBump, ceramicRough];

    const vesselProfiles = {
      protein: [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.56, 0),
        new THREE.Vector2(0.82, 0.24),
        new THREE.Vector2(0.86, 0.56),
        new THREE.Vector2(0.92, 0.62),
        new THREE.Vector2(0.79, 0.62),
        new THREE.Vector2(0.74, 0.42),
        new THREE.Vector2(0, 0.38),
      ],
      veg: [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.62, 0),
        new THREE.Vector2(0.96, 0.16),
        new THREE.Vector2(1.04, 0.28),
        new THREE.Vector2(0.92, 0.28),
        new THREE.Vector2(0.76, 0.18),
        new THREE.Vector2(0, 0.16),
      ],
      soup: [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.46, 0),
        new THREE.Vector2(0.84, 0.28),
        new THREE.Vector2(0.92, 0.62),
        new THREE.Vector2(0.84, 0.64),
        new THREE.Vector2(0.74, 0.36),
        new THREE.Vector2(0, 0.34),
      ],
      carb: [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.44, 0),
        new THREE.Vector2(0.76, 0.24),
        new THREE.Vector2(0.86, 0.52),
        new THREE.Vector2(0.78, 0.54),
        new THREE.Vector2(0.66, 0.28),
        new THREE.Vector2(0, 0.24),
      ],
      dessert: [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.48, 0),
        new THREE.Vector2(0.54, 0.12),
        new THREE.Vector2(0.92, 0.22),
        new THREE.Vector2(0.98, 0.29),
        new THREE.Vector2(0.86, 0.29),
        new THREE.Vector2(0.66, 0.19),
        new THREE.Vector2(0, 0.18),
      ],
    };

    const dishSpecs = {
      protein: {
        fillR: 0.72,
        yFill: 0.48,
        ceramicHex: 0xEFE4CA,
        rimHex: 0x543F18,
        hasPouch: true,
        pouchTag: 'XỐT KHO TÀU',
        pouchAccent: FIGMA_WARM_HEX.carrot,
        accents: [
          { kind: 'pepper', pos: [-1.05, 0.48, 0.42], scale: 1.02 },
          { kind: 'chili', pos: [0.95, 0.62, -0.35], scale: 1.18 },
          { kind: 'lemongrass', pos: [-0.95, 0.18, -0.48], scale: 0.92 },
          { kind: 'pepper', pos: [0.58, 0.76, 0.56], scale: 0.88 },
        ],
      },
      veg: {
        fillR: 0.84,
        yFill: 0.22,
        ceramicHex: 0xEFE4CA,
        rimHex: 0x18201B,
        hasPouch: true,
        pouchTag: 'XỐT XÀO NẤM',
        pouchAccent: FIGMA_WARM_HEX.green,
        accents: [
          { kind: 'herb', pos: [-1.02, 0.52, 0.4], scale: 1.28 },
          { kind: 'herb', pos: [0.96, 0.46, -0.35], scale: 1.15 },
          { kind: 'lemongrass', pos: [-0.88, 0.22, -0.52], scale: 0.9 },
          { kind: 'pepper', pos: [0.64, 0.72, 0.46], scale: 0.92 },
        ],
      },
      soup: {
        fillR: 0.72,
        yFill: 0.44,
        ceramicHex: 0xEFE4CA,
        rimHex: 0x543F18,
        hasPouch: true,
        pouchTag: 'XỐT CANH CHUA',
        pouchAccent: FIGMA_WARM_HEX.orange,
        accents: [
          { kind: 'honey', pos: [-0.98, 0.54, 0.34], scale: 1.18 },
          { kind: 'chili', pos: [0.95, 0.58, -0.32], scale: 1.12 },
          { kind: 'herb', pos: [0.54, 0.76, 0.44], scale: 1.2 },
          { kind: 'lemongrass', pos: [-0.82, 0.22, -0.5], scale: 0.92 },
        ],
      },
      carb: {
        fillR: 0.68,
        yFill: 0.36,
        ceramicHex: 0xEFE4CA,
        rimHex: 0xF89122,
        hasPouch: false,
        accents: [
          { kind: 'rice', pos: [-0.94, 0.5, 0.4], scale: 1.32 },
          { kind: 'rice', pos: [0.94, 0.62, -0.18], scale: 1.24 },
          { kind: 'rice', pos: [0.64, 0.76, 0.46], scale: 1.2 },
          { kind: 'rice', pos: [-0.74, 0.28, -0.5], scale: 1.16 },
        ],
      },
      dessert: {
        fillR: 0.74,
        yFill: 0.23,
        ceramicHex: 0x543F18,
        rimHex: 0xF89122,
        hasPouch: false,
        accents: [
          { kind: 'honey', pos: [-0.94, 0.5, 0.36], scale: 1.28 },
          { kind: 'honey', pos: [0.94, 0.56, -0.18], scale: 1.16 },
          { kind: 'herb', pos: [0.58, 0.74, 0.4], scale: 1.16 },
        ],
      },
    };

    const buildCenterStage = () => {
      const root = new THREE.Group();

      // Đĩa nền bóng mềm (đánh dấu isShadowPlane để loại khỏi hộp đo clipping hình khối thật)
      const shadow = createSoftShadowPlane(THREE, { size: 2.9, color: 'rgba(24, 32, 27, 0.22)' });
      shadow.mesh.position.set(0.1, -0.42, 0);
      shadow.mesh.userData.isShadowPlane = true;
      extraDisposables.push(...shadow.disposables);
      root.add(shadow.mesh);

      props.flavors.forEach((f, idx) => {
        const cfg = dishSpecs[f.id] || dishSpecs.protein;
        const grp = new THREE.Group();
        grp.visible = idx === props.modelValue;

        const vesselGeo = new THREE.LatheGeometry(vesselProfiles[f.id] || vesselProfiles.protein, 64);
        const vesselMat = new THREE.MeshPhysicalMaterial({
          color: cfg.ceramicHex,
          roughness: 0.38,
          metalness: 0.03,
          clearcoat: 0.35,
          clearcoatRoughness: 0.28,
          bumpMap: ceramicBump,
          bumpScale: 0.012,
          roughnessMap: ceramicRough,
        });
        const rimMat = new THREE.MeshStandardMaterial({
          color: cfg.rimHex,
          roughness: 0.46,
          metalness: 0.24,
        });
        extraDisposables.push(vesselGeo, vesselMat, rimMat);

        const vesselMesh = new THREE.Mesh(vesselGeo, vesselMat);
        vesselMesh.position.y = -0.24;
        vesselMesh.castShadow = true;
        vesselMesh.receiveShadow = true;
        grp.add(vesselMesh);

        const rimRingGeo = new THREE.TorusGeometry(cfg.fillR + 0.08, 0.022, 12, 64);
        rimRingGeo.rotateX(Math.PI / 2);
        extraDisposables.push(rimRingGeo);
        const rimRing = new THREE.Mesh(rimRingGeo, rimMat);
        rimRing.position.y = cfg.yFill - 0.14;
        grp.add(rimRing);

        const foodTex = buildCroppedDishTexture(THREE, rawTexByUrl[f.image], f.crop, f.vesselBg || '#543F18');
        if (foodTex) extraDisposables.push(foodTex);
        const foodGeo = new THREE.CircleGeometry(cfg.fillR, 56);
        const foodMat = new THREE.MeshStandardMaterial({
          map: foodTex || null,
          color: foodTex ? 0xFFFDF8 : 0x543F18,
          roughness: 0.68,
          metalness: 0.02,
        });
        extraDisposables.push(foodGeo, foodMat);
        const foodMesh = new THREE.Mesh(foodGeo, foodMat);
        foodMesh.rotation.x = -Math.PI / 2;
        foodMesh.position.y = cfg.yFill - 0.24;
        foodMesh.receiveShadow = true;
        grp.add(foodMesh);

        // Gói xốt đặt tách hẳn bên ngoài miệng bát để không chạm viền gốm ở mọi góc xoay
        let pouchGrp = null;
        if (cfg.hasPouch) {
          pouchGrp = buildMovaSaucePouch(THREE, RoundedBoxGeometry, maxAniso, {
            scale: 0.54,
            foilHex: 0xF89122,
            labelOpts: {
              title: cfg.pouchTag,
              subtitle: 'MOVA FRESH',
              tag: 'CHUẨN GRAM',
              bg: '#F9F7EC',
              fg: '#18201B',
              accent: cfg.pouchAccent,
              border: '#543F18',
            },
          });
          pouchGrp.position.set(1.22, 0.36, 0.24);
          pouchGrp.rotation.set(-0.08, -0.38, 0.12);
          extraDisposables.push(...(pouchGrp.userData.disposables || []));
          grp.add(pouchGrp);
        }

        const accentData = buildCulinaryAccentMeshes(THREE, cfg.accents || []);
        extraDisposables.push(...accentData.disposables);
        accentData.items.forEach((a) => grp.add(a.group));

        flavorMeshes.push({
          group: grp,
          pouch: pouchGrp,
          accents: accentData.items,
        });
        root.add(grp);
      });

      return root;
    };

    const { group } = await loadGlbOrFallback(
      stack,
      resolveModelSlotUrl('fiveDishTray'),
      buildCenterStage,
      { targetSize: MODEL_SLOTS.fiveDishTray.targetSize },
    );
    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [studioEnv, ...extraDisposables]);
      return;
    }

    scene.add(group);

    // Đo chính xác NDC bounding box của vật thể đang hiển thị (khẳng định 0% clipping)
    const vertVec = new THREE.Vector3();
    container.__getTrayMetrics = () => {
      if (!group || !camera) return null;
      group.updateWorldMatrix(true, true);
      camera.updateMatrixWorld(true);
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      group.traverse((obj) => {
        if (!obj.isMesh || !obj.visible || obj.userData?.isShadowPlane || !obj.geometry?.attributes?.position) return;
        let cur = obj;
        while (cur) {
          if (!cur.visible) return;
          cur = cur.parent;
        }
        const pos = obj.geometry.attributes.position;
        const step = Math.max(1, Math.floor(pos.count / 96));
        for (let i = 0; i < pos.count; i += step) {
          vertVec.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld).project(camera);
          if (vertVec.x < minX) minX = vertVec.x;
          if (vertVec.x > maxX) maxX = vertVec.x;
          if (vertVec.y < minY) minY = vertVec.y;
          if (vertVec.y > maxY) maxY = vertVec.y;
        }
      });

      return {
        activeIndex: activeIdx,
        minX: Number(minX.toFixed(3)),
        maxX: Number(maxX.toFixed(3)),
        minY: Number(minY.toFixed(3)),
        maxY: Number(maxY.toFixed(3)),
      };
    };

    // Kéo xoay 360 độ với quán tính mượt
    let dragActive = false;
    let activePointerId = null;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      dragActive = true;
      isDragging.value = true;
      activePointerId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture?.(e.pointerId);
    };

    const onMove = (e) => {
      if (!dragActive || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.012;
      velX = dy * 0.006;
      dragRotY += velY;
      dragRotX = Math.max(-0.28, Math.min(0.28, dragRotX + velX));
    };

    const stopDrag = (e) => {
      if (!dragActive) return;
      dragActive = false;
      isDragging.value = false;
      if (activePointerId !== null && e?.pointerId === activePointerId) {
        canvas.releasePointerCapture?.(e.pointerId);
      }
      activePointerId = null;
    };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', stopDrag, { passive: true });
    window.addEventListener('pointercancel', stopDrag, { passive: true });

    cleanupEvents = () => {
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
      delete container.__getTrayMetrics;
    };

    let currentSpin = 0;

    loopHandle = mountSceneLoop(container, renderer, camera, {
      onResize(w, h) {
        updateCameraPlacement(w, h);
      },
      onFrame(time, dt) {
        const step = Math.min(1, (dt || 0.016) * 6.5);
        currentSpin += (switchSpinOffset - currentSpin) * Math.min(1, (dt || 0.016) * 5.2);
        transitionSpring *= Math.pow(0.88, (dt || 0.016) * 60);

        if (!dragActive) {
          dragRotY += velY;
          velY *= Math.pow(0.92, (dt || 0.016) * 60);
          velX *= Math.pow(0.90, (dt || 0.016) * 60);
          dragRotX += (0.08 - dragRotX) * Math.min(1, (dt || 0.016) * 4.0) + velX;
        }

        group.rotation.y = dragRotY + currentSpin + Math.sin(time * 0.42) * 0.08;
        group.rotation.x = dragRotX;
        group.position.y = Math.sin(time * 0.9) * 0.032;

        const popScale = 1 + Math.sin(transitionSpring * Math.PI) * 0.08;
        group.scale.setScalar(popScale);

        flavorMeshes.forEach((entry, idx) => {
          const isCur = idx === activeIdx;
          entry.group.visible = isCur;
          if (!isCur) return;

          if (entry.pouch) {
            entry.pouch.position.y = 0.34 + Math.sin(time * 1.3) * 0.03;
          }
          for (const a of entry.accents) {
            a.group.position.y = a.basePos.y + Math.sin(time * a.speed + a.phase) * a.amp;
            a.group.rotation.y = a.baseRot.y + time * 0.35;
          }
        });

        renderer.render(scene, camera);
      },
    });

    loopHandle.renderOnce();
    emit('ready');
  } catch {
    emit('fallback');
  }
});

onUnmounted(() => {
  isUnmounted = true;
  cleanupEvents?.();
  loopHandle?.dispose();
  disposeSceneGraph(scene, renderer, [studioEnv]);
  renderer = null;
  scene = null;
  camera = null;
});
</script>

<style scoped>
.flood-webgl-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 430px;
}

.flood-webgl-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: pan-y;
}

.flood-webgl-canvas.is-dragging {
  cursor: grabbing;
}

@media (max-width: 900px) {
  .flood-webgl-wrap {
    min-height: 310px;
  }
}
</style>
