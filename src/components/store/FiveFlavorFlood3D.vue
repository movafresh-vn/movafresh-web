<template>
  <div ref="containerRef" class="flood-webgl-wrap">
    <canvas
      ref="canvasRef"
      class="flood-webgl-canvas"
      :class="{ 'is-dragging': isDragging }"
      aria-label="Sân khấu 3D món ăn thật tách nền MOVA Fresh — kéo để khám phá góc nghiêng"
    />
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { MODEL_SLOTS, resolveModelSlotUrl } from '../../shared/3d/modelRegistry';
import { cutoutImg } from '../../shared/utils/assets';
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
  createStudioCutoutLayer,
  FIGMA_WARM_HEX,
} from '../../shared/3d/warmMaterials';

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  flavors: { type: Array, required: true },
  scrollProgress: { type: Number, default: 0 },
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
let dragRotY = 0;
let dragRotX = 0.03;
let velY = 0;
let velX = 0;
let switchSpinOffset = 0;
let targetScroll = Math.min(1, Math.max(0, Number(props.scrollProgress) || 0));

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

watch(
  () => props.scrollProgress,
  (val) => {
    targetScroll = Math.min(1, Math.max(0, Number(val) || 0));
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
    const initH = Math.max(300, rect.height || 500);

    renderer = createStudioRenderer(THREE, canvas, {
      width: initW,
      height: initH,
      exposure: 1.08,
    });
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(31, initW / initH, 0.1, 35);

    // Góc nhìn chính diện hơi chếch cao nhẹ giữ tỷ lệ món ăn thật sắc nét và biên an toàn |NDC| <= 0.85
    const updateCameraPlacement = (w, h) => {
      if (!camera) return;
      const aspect = Math.max(0.68, w / Math.max(1, h));
      const scale = aspect < 1.15 ? 1.32 / Math.max(0.76, aspect) : 1.05;
      camera.position.set(0.06, 0.34 * scale, 5.48 * scale);
      camera.lookAt(0.06, -0.02, 0);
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
      bottomIntensity: 0.34,
    });

    const ingFiles = [
      'ing-chili.webp',
      'ing-pepper.webp',
      'ing-herbs.webp',
      'ing-ginger-garlic.webp',
      'ing-lemongrass.webp',
      'ing-lotus-root.webp',
    ];
    const urlsToLoad = [
      ...new Set([
        ...props.flavors.map((v) => v.image),
        ...ingFiles.map((f) => cutoutImg(f)),
      ]),
    ];
    const texEntries = await Promise.all(
      urlsToLoad.map(async (u) => [u, await loadTextureAsync(THREE, u)]),
    );
    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [studioEnv]);
      return;
    }

    const rawTexByUrl = Object.fromEntries(texEntries);
    const extraDisposables = Object.values(rawTexByUrl).filter(Boolean);

    const dishSpecs = {
      protein: {
        dishHeight: 1.5,
        dishPos: [-0.2, -0.04, 0.1],
        hasPouch: true,
        pouchTag: 'XỐT KHO TÀU',
        pouchAccent: FIGMA_WARM_HEX.carrot,
        floaters: [
          { file: 'ing-chili.webp', height: 0.5, pos: [-0.96, 0.42, 0.5], rot: [0.05, 0.1, -0.18], blurPx: 2.4, phase: 0.2 },
          { file: 'ing-pepper.webp', height: 0.54, pos: [0.92, 0.6, -0.24], rot: [-0.04, -0.12, 0.18], blurPx: 0, phase: 1.4 },
          { file: 'ing-lotus-root.webp', height: 0.5, pos: [-0.92, -0.4, 0.18], rot: [0.06, 0.08, 0.12], blurPx: 0, phase: 2.6 },
          { file: 'ing-ginger-garlic.webp', height: 0.52, pos: [0.58, -0.54, 0.38], rot: [-0.04, -0.08, -0.1], blurPx: 2.0, phase: 3.7 },
        ],
      },
      veg: {
        dishHeight: 1.5,
        dishPos: [-0.18, -0.05, 0.1],
        hasPouch: true,
        pouchTag: 'XỐT XÀO NẤM',
        pouchAccent: FIGMA_WARM_HEX.green,
        floaters: [
          { file: 'ing-herbs.webp', height: 0.62, pos: [-0.96, 0.46, 0.46], rot: [0.06, 0.1, -0.16], blurPx: 2.2, phase: 0.4 },
          { file: 'ing-ginger-garlic.webp', height: 0.52, pos: [0.9, 0.6, -0.22], rot: [-0.05, -0.1, 0.14], blurPx: 0, phase: 1.8 },
          { file: 'ing-pepper.webp', height: 0.5, pos: [-0.9, -0.44, 0.2], rot: [0.05, 0.08, -0.12], blurPx: 0, phase: 3.1 },
          { file: 'ing-herbs.webp', height: 0.54, pos: [0.54, -0.54, -0.38], rot: [0, 0, 0.26], blurPx: 1.8, phase: 4.3 },
        ],
      },
      soup: {
        dishHeight: 1.5,
        dishPos: [-0.18, -0.03, 0.1],
        hasPouch: true,
        pouchTag: 'XỐT CANH HẦM',
        pouchAccent: FIGMA_WARM_HEX.orange,
        floaters: [
          { file: 'ing-lemongrass.webp', height: 0.56, pos: [-0.96, 0.44, 0.44], rot: [0.04, 0.1, -0.2], blurPx: 2.2, phase: 0.5 },
          { file: 'ing-herbs.webp', height: 0.58, pos: [0.92, 0.6, -0.2], rot: [-0.04, -0.1, 0.18], blurPx: 0, phase: 1.9 },
          { file: 'ing-chili.webp', height: 0.46, pos: [-0.88, -0.44, 0.22], rot: [0.06, 0.08, 0.16], blurPx: 0, phase: 3.2 },
          { file: 'ing-ginger-garlic.webp', height: 0.5, pos: [0.5, -0.54, -0.36], rot: [0, 0, -0.14], blurPx: 1.8, phase: 4.5 },
        ],
      },
      carb: {
        dishHeight: 1.46,
        dishPos: [0, -0.03, 0.1],
        hasPouch: false,
        floaters: [
          { file: 'ing-lemongrass.webp', height: 0.56, pos: [-0.94, 0.44, 0.42], rot: [0.06, 0.1, -0.22], blurPx: 2.0, phase: 0.7 },
          { file: 'ing-herbs.webp', height: 0.58, pos: [0.94, 0.4, 0.2], rot: [-0.04, -0.1, 0.18], blurPx: 0, phase: 2.0 },
          { file: 'ing-ginger-garlic.webp', height: 0.5, pos: [-0.9, -0.42, -0.2], rot: [0.04, 0.08, 0.12], blurPx: 0, phase: 3.4 },
          { file: 'ing-pepper.webp', height: 0.48, pos: [0.86, -0.44, 0.42], rot: [-0.04, -0.08, -0.14], blurPx: 2.2, phase: 4.8 },
        ],
      },
      dessert: {
        dishHeight: 1.46,
        dishPos: [0, -0.03, 0.1],
        hasPouch: false,
        floaters: [
          { file: 'ing-herbs.webp', height: 0.52, pos: [-0.92, 0.42, 0.4], rot: [0.04, 0.08, -0.24], blurPx: 2.0, phase: 0.8 },
          { file: 'ing-herbs.webp', height: 0.48, pos: [0.92, 0.4, -0.24], rot: [-0.04, -0.1, 0.28], blurPx: 1.6, phase: 2.3 },
        ],
        accents: [
          { kind: 'honey', pos: [-0.82, -0.32, 0.34], scale: 1.28 },
          { kind: 'honey', pos: [0.84, -0.3, 0.28], scale: 1.18 },
          { kind: 'herb', pos: [0.54, 0.56, 0.4], scale: 1.16 },
        ],
      },
    };

    const buildCenterStage = () => {
      const root = new THREE.Group();

      props.flavors.forEach((f, idx) => {
        const cfg = dishSpecs[f.id] || dishSpecs.protein;
        const grp = new THREE.Group();
        grp.visible = idx === props.modelValue;

        // 1. Ảnh món ăn thật tách nền studio sắc nét
        const dishLayer = createStudioCutoutLayer(THREE, rawTexByUrl[f.image], {
          height: cfg.dishHeight || 1.52,
          pos: cfg.dishPos || [0, -0.04, 0.1],
          withShadow: true,
          shadowColor: 'rgba(24, 32, 27, 0.28)',
          emissiveIntensity: 0.42,
          maxAniso,
        });
        extraDisposables.push(...dishLayer.disposables);
        grp.add(dishLayer.group);

        // 2. Gói xốt MOVA 3D đặt tách hẳn bên phải để không che món ăn
        let pouchGrp = null;
        if (cfg.hasPouch) {
          pouchGrp = buildMovaSaucePouch(THREE, RoundedBoxGeometry, maxAniso, {
            scale: 0.64,
            foilHex: 0xF89122,
            labelOpts: {
              title: cfg.pouchTag,
              subtitle: 'MOVA FRESH · ĐẮK LẮK',
              tag: 'CHUẨN GRAM',
              bg: '#F9F7EC',
              fg: '#18201B',
              accent: cfg.pouchAccent,
              border: '#543F18',
            },
          });
          pouchGrp.position.set(0.94, 0.02, 0.26);
          pouchGrp.rotation.set(-0.06, -0.34, 0.1);
          extraDisposables.push(...(pouchGrp.userData.disposables || []));
          grp.add(pouchGrp);
        }

        // 3. Các nguyên liệu thật tách nền bay theo vị
        const floaterItems = (cfg.floaters || []).map((fl) => {
          const item = createStudioCutoutLayer(THREE, rawTexByUrl[cutoutImg(fl.file)], {
            ...fl,
            depthWeight: fl.pos[2] > 0.35 ? 1.45 : fl.pos[2] < -0.2 ? 0.65 : 1.0,
            maxAniso,
          });
          extraDisposables.push(...item.disposables);
          grp.add(item.group);
          return item;
        });

        let accentItems = [];
        if (cfg.accents?.length) {
          const accentData = buildCulinaryAccentMeshes(THREE, cfg.accents);
          extraDisposables.push(...accentData.disposables);
          accentData.items.forEach((a) => grp.add(a.group));
          accentItems = accentData.items;
        }

        flavorMeshes.push({
          group: grp,
          dishLayer,
          pouch: pouchGrp,
          floaters: floaterItems,
          accents: accentItems,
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
        const step = Math.max(1, Math.floor(pos.count / 64));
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

    let dragActive = false;
    let activePointerId = null;
    let lastX = 0;
    let lastY = 0;
    const pointerNorm = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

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
      const r = container.getBoundingClientRect();
      if (r.width && r.height) {
        pointerNorm.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
        pointerNorm.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      }

      if (!dragActive || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.008;
      velX = dy * 0.0045;
      dragRotY = Math.max(-0.55, Math.min(0.55, dragRotY + velY));
      dragRotX = Math.max(-0.22, Math.min(0.22, dragRotX + velX));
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
    let smoothScroll = targetScroll;

    loopHandle = mountSceneLoop(container, renderer, camera, {
      onResize(w, h) {
        updateCameraPlacement(w, h);
      },
      onFrame(time, dt) {
        const delta = dt || 0.016;
        const step = Math.min(1, delta * 6.5);
        currentSpin += (switchSpinOffset - currentSpin) * Math.min(1, delta * 5.2);
        transitionSpring *= Math.pow(0.88, delta * 60);
        smoothScroll += (targetScroll - smoothScroll) * Math.min(1, delta * 6.0);

        pointerSmooth.x += (pointerNorm.x - pointerSmooth.x) * step;
        pointerSmooth.y += (pointerNorm.y - pointerSmooth.y) * step;

        if (!dragActive) {
          dragRotY += (0 - dragRotY) * Math.min(1, delta * 2.2) + velY * 0.35;
          velY *= Math.pow(0.9, delta * 60);
          velX *= Math.pow(0.88, delta * 60);
          dragRotX += (0.03 - dragRotX) * Math.min(1, delta * 3.8) + velX * 0.35;
        }

        group.rotation.y = dragRotY + currentSpin + pointerSmooth.x * 0.08 + Math.sin(time * 0.45) * 0.04;
        group.rotation.x = dragRotX + pointerSmooth.y * 0.04;
        group.position.y = Math.sin(time * 0.85) * 0.025 + (smoothScroll - 0.5) * 0.14;

        const popScale = 1 + Math.sin(transitionSpring * Math.PI) * 0.07;
        group.scale.setScalar(popScale);

        flavorMeshes.forEach((entry, idx) => {
          const isCur = idx === activeIdx;
          entry.group.visible = isCur;
          if (!isCur) return;

          if (entry.dishLayer) {
            entry.dishLayer.group.position.y =
              entry.dishLayer.basePos.y + Math.sin(time * 0.95) * 0.02 + transitionSpring * 0.05;
          }
          if (entry.pouch) {
            entry.pouch.position.y = 0.02 + Math.sin(time * 1.28) * 0.03 + transitionSpring * 0.08;
            entry.pouch.rotation.y = -0.34 + Math.sin(time * 0.7) * 0.08;
          }
          for (const fl of entry.floaters) {
            const fy = Math.sin(time * fl.speed + fl.phase) * 0.045;
            const fx = Math.cos(time * fl.speed * 0.75 + fl.phase) * 0.03;
            const scrollLift = (smoothScroll - 0.5) * 0.24 * (fl.depthWeight - 0.3);
            const burst = transitionSpring * 0.22;
            const dirX = Math.sign(fl.basePos.x || 1);
            fl.group.position.x = fl.basePos.x + fx - pointerSmooth.x * 0.14 * fl.depthWeight + dirX * burst;
            fl.group.position.y = fl.basePos.y + fy + pointerSmooth.y * 0.09 * fl.depthWeight + scrollLift + burst * 0.4;
            fl.group.rotation.z = fl.baseRot.z + Math.sin(time * 0.7 + fl.phase) * 0.08 + transitionSpring * 0.35;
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
  min-height: 410px;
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
    min-height: 300px;
  }
}
</style>
