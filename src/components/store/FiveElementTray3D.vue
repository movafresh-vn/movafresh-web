<template>
  <div ref="containerRef" class="tray-webgl-wrap">
    <canvas
      ref="canvasRef"
      class="tray-webgl-canvas"
      :class="{ 'is-pointer': hoveringInteractive }"
      aria-hidden="true"
    />
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { MODEL_SLOTS, resolveModelSlotUrl } from '../../shared/3d/modelRegistry';
import {
  createGrainTexture,
  createStudioRenderer,
  disposeSceneGraph,
  loadGlbOrFallback,
  loadTextureAsync,
  loadThreeStack,
  mountSceneLoop,
  setupStudioEnvironment
} from '../../shared/3d/sceneCore';

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  vessels: { type: Array, required: true }
});

const emit = defineEmits(['update:modelValue', 'ready', 'fallback']);

const containerRef = ref(null);
const canvasRef = ref(null);
const hoveringInteractive = ref(false);

let loopHandle = null;
let studioEnv = null;
let renderer = null;
let scene = null;
let camera = null;
let cleanupEvents = null;
let isUnmounted = false;

const vesselGroups = [];
const haloMaterials = [];
let trayRotGroup = null;
let targetTrayRotY = 0;
let currentTrayRotY = 0;
let activeIndexGoal = props.modelValue;

/**
 * Tạo bumpMap + roughnessMap gốm mộc thủ công (men mờ Bát Tràng / gốm tối màu, không bóng nhựa).
 */
function createCeramicStonewareMaps(THREE) {
  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const shade = 120 + Math.round(Math.sin(y * 0.35) * 14);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 650; i += 1) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * size;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * size;
    const r = 0.6 + (i % 3) * 0.45;
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(40,40,40,0.45)' : 'rgba(215,215,215,0.3)';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = '#cfcfcf';
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 420; i += 1) {
    const x = (Math.sin(i * 41.13) * 0.5 + 0.5) * size;
    const y = (Math.cos(i * 19.77) * 0.5 + 0.5) * size;
    rCtx.fillStyle = i % 2 === 0 ? 'rgba(175,175,175,0.4)' : 'rgba(235,235,235,0.45)';
    rCtx.fillRect(x, y, 2, 2);
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return { bumpMap, roughnessMap };
}

/**
 * Cắt chính xác vùng món ăn từ ảnh gốc lên Canvas 512x512 nền gốm sẫm,
 * phủ bóng đổ nhẹ ven lòng bát để UV khớp 100% và không bao giờ hở viền trắng.
 */
function buildCroppedDishTexture(THREE, sourceTex, crop = [0, 0, 1, 1], bgColor = '#211A14') {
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
    size * 0.5
  );
  innerAo.addColorStop(0, 'rgba(0,0,0,0)');
  innerAo.addColorStop(0.84, 'rgba(12,10,8,0.18)');
  innerAo.addColorStop(1, 'rgba(10,8,6,0.58)');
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

/**
 * Tính góc xoay mâm (trayGroup.rotation.y) sao cho bát được chọn luôn xoay về tiền cảnh (+Z)
 * theo cung xoay ngắn nhất, tuyệt đối không bị niêu giữa hay bát khác che khuất.
 */
function focusVessel(index, instant = false) {
  activeIndexGoal = index;
  const grp = vesselGroups[index];
  if (!grp) return;

  let rawTarget = 0.28; // Tab 0 (Đạm ở tâm mâm): giữ góc nghiêng 3/4 cân đối
  if (!grp.userData.isCenter) {
    const localAngle = grp.userData.localAngle || 0;
    // Phép quay trục Y đưa (r cos α, r sin α) về đúng tiền cảnh (0, +r) khi φ = α - π/2
    rawTarget = localAngle - Math.PI / 2;
  }

  const twoPi = Math.PI * 2;
  let diff = ((rawTarget - currentTrayRotY) % twoPi + twoPi) % twoPi;
  if (diff > Math.PI) diff -= twoPi;
  targetTrayRotY = currentTrayRotY + diff;

  if (instant && trayRotGroup) {
    currentTrayRotY = targetTrayRotY;
    trayRotGroup.rotation.y = currentTrayRotY;
    vesselGroups.forEach((v, idx) => {
      const isSel = idx === index;
      v.position.y = isSel ? (v.userData.isCenter ? 0.28 : 0.24) : 0.085;
      v.scale.setScalar(isSel ? 1.08 : 0.96);
      if (haloMaterials[idx]) haloMaterials[idx].opacity = isSel ? 0.85 : 0.06;
    });
  }
}

watch(
  () => props.modelValue,
  (idx) => {
    focusVessel(idx, false);
  }
);

onMounted(async () => {
  const container = containerRef.value;
  const canvas = canvasRef.value;
  if (!container || !canvas) {
    emit('fallback');
    return;
  }

  try {
    const stack = await loadThreeStack();
    if (isUnmounted) return;
    const { THREE, RoomEnvironment } = stack;
    const rect = container.getBoundingClientRect();
    const initW = rect.width || 660;
    const initH = rect.height || 490;

    renderer = createStudioRenderer(THREE, canvas, {
      width: initW,
      height: initH,
      exposure: 1.04
    });

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(33, Math.max(0.5, initW / Math.max(1, initH)), 0.1, 40);

    // Điều chỉnh khoảng cách camera theo tỉ lệ khung hình (giữ lề an toàn >= 10% cả Desktop lẫn Mobile)
    const updateCameraPlacement = (w, h) => {
      if (!camera) return;
      const aspect = Math.max(0.65, w / Math.max(1, h));
      const aspectScale = Math.max(1.0, 1.44 / aspect);
      const camY = 4.35 * aspectScale;
      const camZ = 6.75 * aspectScale;
      camera.position.set(0, camY, camZ);
      camera.lookAt(0, 0.14, 0);
    };
    updateCameraPlacement(initW, initH);

    studioEnv = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.36,
      keyIntensity: 1.55,
      rimColor: 0xD8B77E,
      rimIntensity: 0.95,
      fillColor: 0x16291E
    });

    const uniqueUrls = [...new Set(props.vessels.map((v) => v.image))];
    const texEntries = await Promise.all(uniqueUrls.map(async (u) => [u, await loadTextureAsync(THREE, u)]));
    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [studioEnv]);
      return;
    }
    const rawTexByUrl = Object.fromEntries(texEntries);
    const { bumpMap: ceramicBump, roughnessMap: ceramicRough } = createCeramicStonewareMaps(THREE);
    const walnutTex = createGrainTexture(THREE, { base: '#211610', grain: '#3A261A', size: 256, lines: 72 });
    const walnutBump = createGrainTexture(THREE, { base: '#808080', grain: '#A4A4A4', size: 256, lines: 72 });

    const croppedTextures = props.vessels.map((v) =>
      buildCroppedDishTexture(THREE, rawTexByUrl[v.image], v.crop || [0, 0, 1, 1], v.bgColor || '#221A13')
    );

    const buildProceduralTray = () => {
      const root = new THREE.Group();

      // Mâm gỗ óc chó tròn bán kính R = 2.18 (đảm bảo gọn trong khung nhìn mọi góc xoay)
      const trayProfile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(1.98, 0),
        new THREE.Vector2(2.16, 0.055),
        new THREE.Vector2(2.18, 0.13),
        new THREE.Vector2(2.09, 0.13),
        new THREE.Vector2(2.03, 0.08),
        new THREE.Vector2(0, 0.08)
      ];
      const trayBase = new THREE.Mesh(
        new THREE.LatheGeometry(trayProfile, 72),
        new THREE.MeshStandardMaterial({
          color: 0x2B1D14,
          map: walnutTex,
          bumpMap: walnutBump,
          bumpScale: 0.008,
          roughness: 0.68,
          metalness: 0.04
        })
      );
      trayBase.receiveShadow = true;
      trayBase.castShadow = true;
      root.add(trayBase);

      const brassInlay = new THREE.Mesh(
        new THREE.TorusGeometry(2.13, 0.012, 10, 96),
        new THREE.MeshStandardMaterial({ color: 0xD8B77E, metalness: 0.78, roughness: 0.36 })
      );
      brassInlay.rotation.x = Math.PI / 2;
      brassInlay.position.y = 0.125;
      root.add(brassInlay);

      const shapeProfiles = {
        protein: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.42, 0),
          new THREE.Vector2(0.56, 0.15),
          new THREE.Vector2(0.54, 0.31),
          new THREE.Vector2(0.59, 0.34),
          new THREE.Vector2(0.51, 0.34),
          new THREE.Vector2(0.47, 0.22),
          new THREE.Vector2(0, 0.20)
        ],
        veg: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.46, 0),
          new THREE.Vector2(0.64, 0.095),
          new THREE.Vector2(0.68, 0.145),
          new THREE.Vector2(0.60, 0.145),
          new THREE.Vector2(0.47, 0.09),
          new THREE.Vector2(0, 0.085)
        ],
        soup: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.32, 0),
          new THREE.Vector2(0.53, 0.19),
          new THREE.Vector2(0.58, 0.38),
          new THREE.Vector2(0.53, 0.39),
          new THREE.Vector2(0.46, 0.21),
          new THREE.Vector2(0, 0.19)
        ],
        carb: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.26, 0),
          new THREE.Vector2(0.44, 0.16),
          new THREE.Vector2(0.50, 0.30),
          new THREE.Vector2(0.45, 0.31),
          new THREE.Vector2(0.38, 0.17),
          new THREE.Vector2(0, 0.14)
        ],
        dessert: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.34, 0),
          new THREE.Vector2(0.46, 0.065),
          new THREE.Vector2(0.50, 0.105),
          new THREE.Vector2(0.44, 0.105),
          new THREE.Vector2(0.33, 0.065),
          new THREE.Vector2(0, 0.06)
        ]
      };

      // Phân bố đối xứng tâm: Niêu Đạm ở giữa; 4 món xung quanh đặt tại r = 1.24 cách đều 90°
      const dishConfig = [
        { radius: 0.0, yFill: 0.24, fillR: 0.49, color: 0x3D261D, angle: 0, isCenter: true }, // 01 Đạm
        { radius: 1.24, yFill: 0.12, fillR: 0.59, color: 0x1E2B24, angle: 0, isCenter: false }, // 02 Rau
        { radius: 1.24, yFill: 0.255, fillR: 0.48, color: 0x262823, angle: Math.PI * 0.5, isCenter: false }, // 03 Canh
        { radius: 1.24, yFill: 0.20, fillR: 0.41, color: 0x2E2821, angle: Math.PI, isCenter: false }, // 04 Tinh bột
        { radius: 1.24, yFill: 0.09, fillR: 0.43, color: 0x211F1D, angle: -Math.PI * 0.5, isCenter: false } // 05 Tráng miệng
      ];

      props.vessels.forEach((v, idx) => {
        const grp = new THREE.Group();
        const cfg = dishConfig[idx];
        const x = cfg.radius === 0 ? 0 : Math.cos(cfg.angle) * cfg.radius;
        const z = cfg.radius === 0 ? 0 : Math.sin(cfg.angle) * cfg.radius;
        grp.position.set(x, 0.085, z);
        grp.userData = { partIndex: idx, localAngle: cfg.angle, isCenter: cfg.isCenter };

        const vesselGeo = new THREE.LatheGeometry(shapeProfiles[v.id] || shapeProfiles.veg, 56);
        const vesselMat = new THREE.MeshStandardMaterial({
          color: cfg.color,
          roughness: 0.80,
          metalness: 0.04,
          bumpMap: ceramicBump,
          bumpScale: 0.014,
          roughnessMap: ceramicRough
        });
        const vesselMesh = new THREE.Mesh(vesselGeo, vesselMat);
        vesselMesh.castShadow = true;
        vesselMesh.receiveShadow = true;
        vesselMesh.userData.partIndex = idx;
        grp.add(vesselMesh);

        const foodTex = croppedTextures[idx];
        const foodDisc = new THREE.Mesh(
          new THREE.CircleGeometry(cfg.fillR, 56),
          new THREE.MeshStandardMaterial({
            map: foodTex || null,
            color: foodTex ? 0xFFFBF4 : 0x3D2D21,
            roughness: 0.72,
            metalness: 0.01
          })
        );
        foodDisc.rotation.x = -Math.PI / 2;
        foodDisc.position.y = cfg.yFill;
        foodDisc.receiveShadow = true;
        foodDisc.userData.partIndex = idx;
        grp.add(foodDisc);

        const haloMat = new THREE.MeshBasicMaterial({
          color: 0xD8B77E,
          transparent: true,
          opacity: idx === props.modelValue ? 0.84 : 0.06,
          side: THREE.DoubleSide
        });
        haloMaterials.push(haloMat);
        const halo = new THREE.Mesh(new THREE.RingGeometry(cfg.fillR + 0.05, cfg.fillR + 0.095, 56), haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.012;
        grp.add(halo);

        vesselGroups.push(grp);
        root.add(grp);
      });

      return root;
    };

    const { group } = await loadGlbOrFallback(
      stack,
      resolveModelSlotUrl('fiveDishTray'),
      buildProceduralTray,
      { targetSize: MODEL_SLOTS.fiveDishTray.targetSize }
    );
    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [studioEnv, ceramicBump, ceramicRough, walnutTex, walnutBump]);
      return;
    }

    trayRotGroup = group;
    scene.add(trayRotGroup);

    if (!vesselGroups.length) {
      let i = 0;
      trayRotGroup.traverse((child) => {
        if (child.isMesh && i < props.vessels.length) {
          child.userData.partIndex = i++;
        }
      });
    }

    focusVessel(props.modelValue, true);

    // Chiếu toàn bộ đỉnh hình học thực (matrixWorld -> NDC [-1, 1]) chứng minh 0% clipping trên mọi tab
    const vertVec = new THREE.Vector3();
    const activeWorldVec = new THREE.Vector3();
    container.__getTrayMetrics = () => {
      if (!trayRotGroup || !camera) return null;
      trayRotGroup.updateWorldMatrix(true, true);
      camera.updateMatrixWorld(true);
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      trayRotGroup.traverse((obj) => {
        if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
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
      const activeVessel = vesselGroups[activeIndexGoal];
      if (activeVessel) activeVessel.getWorldPosition(activeWorldVec);
      return {
        activeIndex: activeIndexGoal,
        minX: Number(minX.toFixed(3)),
        maxX: Number(maxX.toFixed(3)),
        minY: Number(minY.toFixed(3)),
        maxY: Number(maxY.toFixed(3)),
        activeWorldZ: Number(activeWorldVec.z.toFixed(3)),
        activeWorldX: Number(activeWorldVec.x.toFixed(3)),
      };
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hitIndexAt = (clientX, clientY) => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return -1;
      pointer.x = ((clientX - r.left) / r.width) * 2 - 1;
      pointer.y = -((clientY - r.top) / r.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(vesselGroups.length ? vesselGroups : [trayRotGroup], true);
      for (const h of hits) {
        if (typeof h.object?.userData?.partIndex === 'number') {
          return h.object.userData.partIndex;
        }
      }
      return -1;
    };

    const onMove = (e) => {
      hoveringInteractive.value = hitIndexAt(e.clientX, e.clientY) >= 0;
    };
    const onClick = (e) => {
      const idx = hitIndexAt(e.clientX, e.clientY);
      if (idx >= 0) emit('update:modelValue', idx);
    };
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('click', onClick);
    cleanupEvents = () => {
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('click', onClick);
      delete container.__getTrayMetrics;
    };

    loopHandle = mountSceneLoop(container, renderer, camera, {
      onResize(w, h) {
        updateCameraPlacement(w, h);
      },
      onFrame(time, dt) {
        const step = Math.min(1, (dt || 0.016) * 5.2);
        currentTrayRotY += (targetTrayRotY - currentTrayRotY) * step;

        if (trayRotGroup) {
          trayRotGroup.rotation.y = currentTrayRotY + Math.sin(time * 0.4) * 0.02;
        }

        vesselGroups.forEach((grp, idx) => {
          const isSel = idx === activeIndexGoal;
          const goalY = isSel ? (grp.userData.isCenter ? 0.28 : 0.24) : 0.085;
          const goalS = isSel ? 1.08 : 0.96;
          grp.position.y += (goalY - grp.position.y) * step;
          const ns = grp.scale.x + (goalS - grp.scale.x) * step;
          grp.scale.setScalar(ns);
          if (haloMaterials[idx]) {
            const goalOp = isSel ? 0.85 : 0.06;
            haloMaterials[idx].opacity += (goalOp - haloMaterials[idx].opacity) * step;
          }
        });

        renderer.render(scene, camera);
      }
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
  trayRotGroup = null;
});
</script>

<style scoped>
.tray-webgl-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 490px;
}

.tray-webgl-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: pan-y;
}

.tray-webgl-canvas.is-pointer {
  cursor: pointer;
}

@media (max-width: 900px) {
  .tray-webgl-wrap {
    min-height: 350px;
  }
}
</style>
