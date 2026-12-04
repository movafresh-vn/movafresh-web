<template>
  <div ref="containerRef" class="flood-webgl-wrap">
    <canvas
      ref="canvasRef"
      class="flood-webgl-canvas"
      :class="{ 'is-dragging': isDragging }"
      :aria-label="t('home.philosophy.canvas3dAria')"
    />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { MODEL_SLOTS, resolveModelSlotUrl } from '../../shared/3d/modelRegistry';
import { cutoutImg, STUDIO_CUTOUTS } from '../../shared/utils/assets';
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();
import {
  createStudioRenderer,
  disposeSceneGraph,
  loadGlbOrFallback,
  loadTextureAsync,
  loadThreeStack,
  mountSceneLoop,
  setupStudioEnvironment,
} from '../../shared/3d/sceneCore';
import { createStudioCutoutLayer } from '../../shared/3d/warmMaterials';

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
let dragRotX = 0.025;
let velY = 0;
let velX = 0;
let targetScroll = Math.min(1, Math.max(0, Number(props.scrollProgress) || 0));

const swapMotion = { rotY: 0, offsetX: 0, scale: 1 };
let swapTween = null;
let gsapModule = null;

function applyFlavorFocus(idx, prevIdx = activeIdx) {
  const dir = idx >= prevIdx ? 1 : -1;
  activeIdx = idx;
  transitionSpring = 1;

  if (gsapModule) {
    swapTween?.kill?.();
    swapMotion.rotY = dir * 0.44;
    swapMotion.offsetX = dir * 0.42;
    swapMotion.scale = 0.89;
    swapTween = gsapModule.to(swapMotion, {
      rotY: 0,
      offsetX: 0,
      scale: 1,
      duration: 0.62,
      ease: 'back.out(1.4)',
    });
  }

  if (studioEnv) {
    const f = props.flavors[idx];
    if (f?.rimHex && studioEnv.rimLight) {
      studioEnv.rimLight.color.setHex(f.rimHex);
    }
  }
}

watch(
  () => props.modelValue,
  (idx, oldIdx) => {
    applyFlavorFocus(idx, typeof oldIdx === 'number' ? oldIdx : idx);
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
    const [stack, gsapMod] = await Promise.all([
      loadThreeStack(),
      import('gsap').catch(() => null),
    ]);
    if (isUnmounted) return;
    gsapModule = gsapMod?.default || null;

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

    const updateCameraPlacement = (w, h) => {
      if (!camera) return;
      const aspect = Math.max(0.68, w / Math.max(1, h));
      const scale = aspect < 1.15 ? 1.32 / Math.max(0.76, aspect) : 1.04;
      camera.position.set(0.06, 0.3 * scale, 5.45 * scale);
      camera.lookAt(0.06, -0.02, 0);
    };
    updateCameraPlacement(initW, initH);

    studioEnv = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.78,
      keyIntensity: 2.15,
      keyColor: 0xFFE8C6,
      rimColor: props.flavors[props.modelValue]?.rimHex || 0xF89122,
      rimIntensity: 1.45,
      fillColor: 0x543F18,
      hemiSkyColor: 0xF9F7EC,
      bottomColor: 0xF89122,
      bottomIntensity: 0.34,
    });

    const cutoutFilesToLoad = [
      STUDIO_CUTOUTS.saucePouch,
      STUDIO_CUTOUTS.chili,
      STUDIO_CUTOUTS.pepper,
      STUDIO_CUTOUTS.herbs,
      STUDIO_CUTOUTS.gingerGarlic,
      STUDIO_CUTOUTS.lemongrass,
      STUDIO_CUTOUTS.lotusRoot,
      STUDIO_CUTOUTS.riceStalks,
      STUDIO_CUTOUTS.pandan,
      STUDIO_CUTOUTS.lycheeBranch,
      STUDIO_CUTOUTS.mint,
    ];
    const urlsToLoad = [
      ...new Set([
        ...props.flavors.map((v) => v.image),
        ...cutoutFilesToLoad.map((f) => cutoutImg(f)),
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
        dishHeight: 1.56,
        dishPos: [-0.22, -0.05, 0.08],
        hasPouch: true,
        pouchPos: [0.84, 0.0, 0.28],
        pouchHeight: 1.2,
        floaters: [
          { file: STUDIO_CUTOUTS.chili, height: 0.5, pos: [-0.96, 0.42, 0.48], rot: [0.04, 0.08, -0.18], blurPx: 2.4, phase: 0.2 },
          { file: STUDIO_CUTOUTS.pepper, height: 0.54, pos: [0.92, 0.62, -0.24], rot: [-0.04, -0.1, 0.16], blurPx: 0, phase: 1.4 },
          { file: STUDIO_CUTOUTS.lotusRoot, height: 0.5, pos: [-0.92, -0.4, 0.18], rot: [0.06, 0.08, 0.12], blurPx: 0, phase: 2.6 },
          { file: STUDIO_CUTOUTS.gingerGarlic, height: 0.52, pos: [0.38, -0.68, -0.24], rot: [-0.04, -0.08, -0.1], blurPx: 1.8, phase: 3.7 },
        ],
      },
      veg: {
        dishHeight: 1.56,
        dishPos: [-0.2, -0.06, 0.08],
        hasPouch: true,
        pouchPos: [0.84, 0.0, 0.28],
        pouchHeight: 1.2,
        floaters: [
          { file: STUDIO_CUTOUTS.herbs, height: 0.62, pos: [-0.96, 0.46, 0.46], rot: [0.05, 0.08, -0.16], blurPx: 2.2, phase: 0.4 },
          { file: STUDIO_CUTOUTS.gingerGarlic, height: 0.52, pos: [0.9, 0.6, -0.22], rot: [-0.05, -0.1, 0.14], blurPx: 0, phase: 1.8 },
          { file: STUDIO_CUTOUTS.pepper, height: 0.5, pos: [-0.9, -0.44, 0.2], rot: [0.05, 0.08, -0.12], blurPx: 0, phase: 3.1 },
          { file: STUDIO_CUTOUTS.herbs, height: 0.54, pos: [0.54, -0.54, -0.38], rot: [0, 0, 0.26], blurPx: 1.8, phase: 4.3 },
        ],
      },
      soup: {
        // D-SUP-001 (Canh sườn non bí đỏ) không đi kèm gói xốt riêng (catalog.js sauce: null)
        dishHeight: 1.58,
        dishPos: [0, -0.04, 0.08],
        hasPouch: false,
        floaters: [
          { file: STUDIO_CUTOUTS.lemongrass, height: 0.58, pos: [-0.94, 0.44, 0.42], rot: [0.04, 0.08, -0.2], blurPx: 2.0, phase: 0.5 },
          { file: STUDIO_CUTOUTS.herbs, height: 0.6, pos: [0.94, 0.46, 0.24], rot: [-0.04, -0.08, 0.18], blurPx: 0, phase: 1.9 },
          { file: STUDIO_CUTOUTS.chili, height: 0.46, pos: [-0.88, -0.44, 0.22], rot: [0.06, 0.08, 0.16], blurPx: 0, phase: 3.2 },
          { file: STUDIO_CUTOUTS.gingerGarlic, height: 0.52, pos: [0.84, -0.46, -0.24], rot: [0, 0, -0.14], blurPx: 1.8, phase: 4.5 },
        ],
      },
      carb: {
        // 04 Chắc dạ · Tinh bột (Gạo ST25 thơm lá dứa): chỉ bông lúa vàng + lá dứa tươi
        dishHeight: 1.52,
        dishPos: [0, -0.04, 0.08],
        hasPouch: false,
        floaters: [
          { file: STUDIO_CUTOUTS.riceStalks, height: 0.64, pos: [-0.86, 0.42, 0.36], rot: [0.04, 0.08, -0.14], blurPx: 0, phase: 0.7 },
          { file: STUDIO_CUTOUTS.pandan, height: 0.6, pos: [0.88, 0.38, 0.24], rot: [-0.04, -0.08, 0.16], blurPx: 0, phase: 2.1 },
          { file: STUDIO_CUTOUTS.pandan, height: 0.54, pos: [-0.84, -0.44, -0.24], rot: [0.03, 0.06, -0.22], blurPx: 2.0, phase: 3.5 },
          { file: STUDIO_CUTOUTS.riceStalks, height: 0.52, pos: [0.82, -0.46, 0.44], rot: [-0.04, -0.08, 0.22], blurPx: 2.4, phase: 4.8 },
        ],
      },
      dessert: {
        // 05 Ngọt hậu · Tráng miệng (Vải thiều): chỉ chùm vải nguyên cành & lá bạc hà tươi
        dishHeight: 1.52,
        dishPos: [0, -0.04, 0.08],
        hasPouch: false,
        floaters: [
          { file: STUDIO_CUTOUTS.lycheeBranch, height: 0.68, pos: [-0.88, 0.42, 0.38], rot: [0.04, 0.08, -0.14], blurPx: 0, phase: 0.8 },
          { file: STUDIO_CUTOUTS.mint, height: 0.56, pos: [0.9, 0.42, 0.22], rot: [-0.04, -0.08, 0.2], blurPx: 0, phase: 2.3 },
          { file: STUDIO_CUTOUTS.mint, height: 0.5, pos: [-0.82, -0.46, 0.44], rot: [0.04, 0.06, -0.28], blurPx: 2.2, phase: 3.7 },
          { file: STUDIO_CUTOUTS.lycheeBranch, height: 0.56, pos: [0.82, -0.44, -0.28], rot: [-0.04, -0.08, 0.16], blurPx: 2.0, phase: 5.0 },
        ],
      },
    };

    const buildCenterStage = () => {
      const root = new THREE.Group();

      props.flavors.forEach((f, idx) => {
        const cfg = dishSpecs[f.id] || dishSpecs.protein;
        const grp = new THREE.Group();
        grp.visible = idx === props.modelValue;

        const dishLayer = createStudioCutoutLayer(THREE, rawTexByUrl[f.image], {
          height: cfg.dishHeight || 1.54,
          pos: cfg.dishPos || [0, -0.04, 0.08],
          withShadow: true,
          shadowColor: 'rgba(24, 32, 27, 0.28)',
          emissiveIntensity: 0.42,
          maxAniso,
        });
        extraDisposables.push(...dishLayer.disposables);
        grp.add(dishLayer.group);

        let pouchLayer = null;
        if (cfg.hasPouch) {
          pouchLayer = createStudioCutoutLayer(
            THREE,
            rawTexByUrl[cutoutImg(STUDIO_CUTOUTS.saucePouch)],
            {
              height: cfg.pouchHeight || 1.12,
              pos: cfg.pouchPos || [0.88, -0.02, 0.28],
              rot: [0.02, -0.08, 0.06],
              withShadow: true,
              shadowColor: 'rgba(24, 32, 27, 0.22)',
              emissiveIntensity: 0.44,
              maxAniso,
            },
          );
          extraDisposables.push(...pouchLayer.disposables);
          grp.add(pouchLayer.group);
        }

        const floaterItems = (cfg.floaters || []).map((fl) => {
          const item = createStudioCutoutLayer(THREE, rawTexByUrl[cutoutImg(fl.file)], {
            ...fl,
            depthWeight: fl.pos[2] > 0.35 ? 1.45 : fl.pos[2] < -0.18 ? 0.65 : 1.0,
            maxAniso,
          });
          extraDisposables.push(...item.disposables);
          grp.add(item.group);
          return item;
        });

        flavorMeshes.push({
          group: grp,
          dishLayer,
          pouchLayer,
          floaters: floaterItems,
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
        const step = Math.max(1, Math.floor(pos.count / 48));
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
      velY = dx * 0.0065;
      velX = dy * 0.004;
      dragRotY = Math.max(-0.34, Math.min(0.34, dragRotY + velY));
      dragRotX = Math.max(-0.18, Math.min(0.18, dragRotX + velX));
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

    let smoothScroll = targetScroll;

    loopHandle = mountSceneLoop(container, renderer, camera, {
      onResize(w, h) {
        updateCameraPlacement(w, h);
      },
      onFrame(time, dt) {
        const delta = dt || 0.016;
        const step = Math.min(1, delta * 6.5);
        transitionSpring *= Math.pow(0.88, delta * 60);
        smoothScroll += (targetScroll - smoothScroll) * Math.min(1, delta * 6.0);

        pointerSmooth.x += (pointerNorm.x - pointerSmooth.x) * step;
        pointerSmooth.y += (pointerNorm.y - pointerSmooth.y) * step;

        if (!dragActive) {
          dragRotY = Math.max(-0.34, Math.min(0.34, dragRotY + velY * 0.35));
          dragRotY += (0 - dragRotY) * Math.min(1, delta * 2.4);
          velY *= Math.pow(0.9, delta * 60);
          velX *= Math.pow(0.88, delta * 60);
          dragRotX += (0.025 - dragRotX) * Math.min(1, delta * 3.6) + velX * 0.35;
        }

        group.rotation.y = dragRotY + pointerSmooth.x * 0.075 + Math.sin(time * 0.45) * 0.03 + swapMotion.rotY;
        group.rotation.x = dragRotX + pointerSmooth.y * 0.035;
        group.position.x = swapMotion.offsetX;
        group.position.y = Math.sin(time * 0.85) * 0.024 + (smoothScroll - 0.5) * 0.14;

        const popScale = (1 + Math.sin(transitionSpring * Math.PI) * 0.075) * swapMotion.scale;
        group.scale.setScalar(popScale);

        flavorMeshes.forEach((entry, idx) => {
          const isCur = idx === activeIdx;
          entry.group.visible = isCur;
          if (!isCur) return;

          if (entry.dishLayer) {
            entry.dishLayer.group.position.y =
              entry.dishLayer.basePos.y + Math.sin(time * 0.95) * 0.02 + transitionSpring * 0.05;
            entry.dishLayer.group.position.x =
              entry.dishLayer.basePos.x - pointerSmooth.x * 0.06;
          }
          if (entry.pouchLayer) {
            entry.pouchLayer.group.position.y =
              entry.pouchLayer.basePos.y + Math.sin(time * 1.24) * 0.026 + transitionSpring * 0.07;
            entry.pouchLayer.group.position.x =
              entry.pouchLayer.basePos.x - pointerSmooth.x * 0.09 + transitionSpring * 0.08;
            entry.pouchLayer.group.rotation.z =
              entry.pouchLayer.baseRot.z + Math.sin(time * 0.72) * 0.03;
          }
          for (const fl of entry.floaters) {
            const fy = Math.sin(time * fl.speed + fl.phase) * 0.045;
            const fx = Math.cos(time * fl.speed * 0.75 + fl.phase) * 0.03;
            const scrollLift = (smoothScroll - 0.5) * 0.24 * (fl.depthWeight - 0.3);
            const burst = transitionSpring * 0.2;
            const dirX = Math.sign(fl.basePos.x || 1);
            fl.group.position.x = fl.basePos.x + fx - pointerSmooth.x * 0.14 * fl.depthWeight + dirX * burst;
            fl.group.position.y = fl.basePos.y + fy + pointerSmooth.y * 0.09 * fl.depthWeight + scrollLift + burst * 0.4;
            fl.group.rotation.z = fl.baseRot.z + Math.sin(time * 0.7 + fl.phase) * 0.08 + transitionSpring * 0.32;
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

onBeforeUnmount(() => {
  isUnmounted = true;
  swapTween?.kill?.();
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
