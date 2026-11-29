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
let gsapModule = null;
let cleanupEvents = null;
let isUnmounted = false;

const vesselGroups = [];
const haloMaterials = [];
const cameraTarget = { x: 0, y: 0.16, z: 0 };
const cameraOrbit = { x: 0, y: 2.55, z: 3.92 };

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

  // Vòng xoay bàn gốm mịn theo phương ngang + đốm khoáng gốm tự nhiên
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
  rCtx.fillStyle = '#cfcfcf'; // Độ nhám gốm mộc ~0.81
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

  // Nền gốm sẫm lót dưới để ảnh PNG trong suốt không bị viền trắng
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);

  const [rx, ry, rw, rh] = crop;
  const sx = Math.max(0, img.width * rx);
  const sy = Math.max(0, img.height * ry);
  const sw = Math.max(1, img.width * rw);
  const sh = Math.max(1, img.height * rh);

  // Vẽ phủ đầy tâm đĩa theo khung vuông tỷ lệ cover
  const side = Math.min(sw, sh);
  const cx = sx + (sw - side) * 0.5;
  const cy = sy + (sh - side) * 0.5;

  ctx.save();
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, size * 0.5, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(img, cx, cy, side, side, 0, 0, size, size);

  // Bóng đổ lòng bát tự nhiên ở mép ngoài rìa món ăn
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

function focusVessel(index, animate = true) {
  if (!camera || !vesselGroups.length) return;
  const activeGroup = vesselGroups[index];
  if (!activeGroup) return;

  const angle = activeGroup.userData.orbitAngle || 0;
  const targetCamX = Math.sin(angle) * 1.45;
  const targetCamZ = 3.55 + Math.cos(angle) * 0.78;
  const lookX = activeGroup.position.x * 0.36;
  const lookZ = activeGroup.position.z * 0.36;

  if (gsapModule && animate) {
    gsapModule.to(cameraOrbit, {
      x: targetCamX,
      y: 2.38,
      z: targetCamZ,
      duration: 0.85,
      ease: 'power3.out'
    });
    gsapModule.to(cameraTarget, {
      x: lookX,
      y: 0.2,
      z: lookZ,
      duration: 0.85,
      ease: 'power3.out'
    });
  } else {
    cameraOrbit.x = targetCamX;
    cameraOrbit.y = 2.38;
    cameraOrbit.z = targetCamZ;
    cameraTarget.x = lookX;
    cameraTarget.y = 0.2;
    cameraTarget.z = lookZ;
  }

  vesselGroups.forEach((grp, idx) => {
    const isSel = idx === index;
    const targetY = isSel ? 0.24 : 0.02;
    const targetScale = isSel ? 1.07 : 0.97;
    const haloOp = isSel ? 0.78 : 0.06;

    if (gsapModule && animate) {
      gsapModule.to(grp.position, { y: targetY, duration: 0.6, ease: 'power2.out' });
      gsapModule.to(grp.scale, { x: targetScale, y: targetScale, z: targetScale, duration: 0.6, ease: 'power2.out' });
      if (haloMaterials[idx]) {
        gsapModule.to(haloMaterials[idx], { opacity: haloOp, duration: 0.45 });
      }
    } else {
      grp.position.y = targetY;
      grp.scale.setScalar(targetScale);
      if (haloMaterials[idx]) haloMaterials[idx].opacity = haloOp;
    }
  });
}

watch(
  () => props.modelValue,
  (idx) => {
    focusVessel(idx, true);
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
    const [stack, gsapRes] = await Promise.all([loadThreeStack(), import('gsap')]);
    if (isUnmounted) return;
    gsapModule = gsapRes.default || gsapRes;
    const { THREE, RoomEnvironment } = stack;
    const rect = container.getBoundingClientRect();

    renderer = createStudioRenderer(THREE, canvas, {
      width: rect.width || 700,
      height: rect.height || 520,
      exposure: 1.04
    });

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(
      31,
      Math.max(1, rect.width || 700) / Math.max(1, rect.height || 520),
      0.1,
      36
    );

    // Ánh sáng dịu ấm tôn gốm mộc, tránh phản chiếu loá trắng
    studioEnv = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.36,
      keyIntensity: 1.55,
      rimColor: 0xD8B77E,
      rimIntensity: 0.95,
      fillColor: 0x16291E
    });

    // Nạp ảnh thật (tái sử dụng cache theo URL) và cắt đúng lòng từng món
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

      // Mâm gỗ óc chó tròn sẫm gốm Việt có mép bo và chỉ đồng chìm tinh tế
      const trayProfile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(2.22, 0),
        new THREE.Vector2(2.42, 0.06),
        new THREE.Vector2(2.44, 0.14),
        new THREE.Vector2(2.34, 0.14),
        new THREE.Vector2(2.28, 0.085),
        new THREE.Vector2(0, 0.085)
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
        new THREE.TorusGeometry(2.39, 0.012, 10, 96),
        new THREE.MeshStandardMaterial({ color: 0xD8B77E, metalness: 0.78, roughness: 0.36 })
      );
      brassInlay.rotation.x = Math.PI / 2;
      brassInlay.position.y = 0.135;
      root.add(brassInlay);

      // Dáng gốm thủ công riêng cho từng món (mép gốm dày tự nhiên)
      const shapeProfiles = {
        protein: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.45, 0),
          new THREE.Vector2(0.62, 0.16),
          new THREE.Vector2(0.60, 0.34),
          new THREE.Vector2(0.65, 0.38),
          new THREE.Vector2(0.56, 0.38),
          new THREE.Vector2(0.52, 0.24),
          new THREE.Vector2(0, 0.22)
        ],
        veg: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.52, 0),
          new THREE.Vector2(0.75, 0.10),
          new THREE.Vector2(0.79, 0.15),
          new THREE.Vector2(0.71, 0.15),
          new THREE.Vector2(0.54, 0.095),
          new THREE.Vector2(0, 0.09)
        ],
        soup: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.34, 0),
          new THREE.Vector2(0.58, 0.20),
          new THREE.Vector2(0.64, 0.41),
          new THREE.Vector2(0.58, 0.42),
          new THREE.Vector2(0.51, 0.23),
          new THREE.Vector2(0, 0.20)
        ],
        carb: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.28, 0),
          new THREE.Vector2(0.49, 0.17),
          new THREE.Vector2(0.55, 0.33),
          new THREE.Vector2(0.49, 0.34),
          new THREE.Vector2(0.42, 0.18),
          new THREE.Vector2(0, 0.15)
        ],
        dessert: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.38, 0),
          new THREE.Vector2(0.52, 0.07),
          new THREE.Vector2(0.55, 0.115),
          new THREE.Vector2(0.49, 0.115),
          new THREE.Vector2(0.36, 0.07),
          new THREE.Vector2(0, 0.065)
        ]
      };

      const dishConfig = [
        { radius: 0.0, yFill: 0.26, fillR: 0.54, color: 0x3D261D, angle: 0 }, // Niêu đạm đất nung
        { radius: 1.44, yFill: 0.125, fillR: 0.69, color: 0x1E2B24, angle: -0.78 }, // Đĩa rau xanh gốm rêu trầm
        { radius: 1.46, yFill: 0.275, fillR: 0.53, color: 0x262823, angle: 0.72 }, // Bát canh men tro
        { radius: 1.42, yFill: 0.215, fillR: 0.45, color: 0x2E2821, angle: 2.32 }, // Chén cơm gốm nâu sẫm
        { radius: 1.4, yFill: 0.095, fillR: 0.47, color: 0x211F1D, angle: -2.35 } // Đĩa trái cây than mộc
      ];

      props.vessels.forEach((v, idx) => {
        const grp = new THREE.Group();
        const cfg = dishConfig[idx];
        const x = cfg.radius === 0 ? 0 : Math.cos(cfg.angle) * cfg.radius;
        const z = cfg.radius === 0 ? 0 : Math.sin(cfg.angle) * cfg.radius;
        grp.position.set(x, 0.085, z);
        grp.userData = { partIndex: idx, orbitAngle: cfg.radius === 0 ? 0 : cfg.angle };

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

        // Mặt món ăn phẳng khít lòng gốm (roughness tự nhiên tránh lóa sáng)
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

        // Quầng vàng đồng mảnh dịu dưới đáy bát khi được chọn
        const haloMat = new THREE.MeshBasicMaterial({
          color: 0xD8B77E,
          transparent: true,
          opacity: idx === props.modelValue ? 0.78 : 0.06,
          side: THREE.DoubleSide
        });
        haloMaterials.push(haloMat);
        const halo = new THREE.Mesh(new THREE.RingGeometry(cfg.fillR + 0.06, cfg.fillR + 0.11, 56), haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.01;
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

    // Tăng tỉ lệ hiển thị mâm rõ nét hơn ~15% trên sân khấu không viền
    group.scale.multiplyScalar(1.12);
    scene.add(group);

    if (!vesselGroups.length) {
      let i = 0;
      group.traverse((child) => {
        if (child.isMesh && i < props.vessels.length) {
          child.userData.partIndex = i++;
        }
      });
    }

    focusVessel(props.modelValue, false);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hitIndexAt = (clientX, clientY) => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return -1;
      pointer.x = ((clientX - r.left) / r.width) * 2 - 1;
      pointer.y = -((clientY - r.top) / r.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(vesselGroups.length ? vesselGroups : [group], true);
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
    };

    loopHandle = mountSceneLoop(container, renderer, camera, {
      onFrame(time) {
        if (vesselGroups.length) {
          group.rotation.y = Math.sin(time * 0.14) * 0.065;
        }
        camera.position.set(cameraOrbit.x, cameraOrbit.y, cameraOrbit.z);
        camera.lookAt(cameraTarget.x, cameraTarget.y, cameraTarget.z);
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
});
</script>

<style scoped>
.tray-webgl-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 460px;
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
    min-height: 340px;
  }
}
</style>
