<template>
  <div ref="containerRef" class="hero-artifact-wrap">
    <canvas
      ref="canvasRef"
      class="hero-artifact-canvas"
      :class="{ 'is-dragging': isDragging }"
      :aria-label="t('home.hero.canvas3dAria')"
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
let targetScroll = Math.min(1, Math.max(0, Number(props.scrollProgress) || 0));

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
    const stack = await loadThreeStack();
    if (isUnmounted) return;

    const { THREE, RoomEnvironment } = stack;
    const rect = container.getBoundingClientRect();
    const initW = Math.max(300, rect.width || 980);
    const initH = Math.max(250, rect.height || 440);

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
      const aspect = Math.max(0.7, w / Math.max(1, h));
      // Bù trừ liên tục theo tỷ lệ khung hình để trên mọi màn hình dọc mobile (375px & 414px) 100% ớt/tiêu nằm trọn trong khung nhìn (|NDC_X| <= 0.88), giữ nguyên Desktop (aspect ~ 2.21)
      const zoomOut = aspect < 1.85 ? Math.min(1.62, Math.max(1.0, 1.82 / aspect)) : 1.0;
      camera.position.set(0, 0.22 * zoomOut, 5.42 * zoomOut);
      camera.lookAt(0, -0.06, 0);
    };
    updateCameraPlacement(initW, initH);

    studioEnv = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.78,
      keyIntensity: 2.15,
      keyColor: 0xFFEAC8,
      rimColor: 0xF89122,
      rimIntensity: 1.45,
      fillColor: 0x543F18,
      hemiSkyColor: 0xF9F7EC,
      bottomColor: 0xF25A29,
      bottomIntensity: 0.32,
    });

    const texFiles = [
      STUDIO_CUTOUTS.dishDamKho,
      STUDIO_CUTOUTS.saucePouch,
      STUDIO_CUTOUTS.chili,
      STUDIO_CUTOUTS.pepper,
      STUDIO_CUTOUTS.herbs,
      STUDIO_CUTOUTS.gingerGarlic,
      STUDIO_CUTOUTS.lemongrass,
      STUDIO_CUTOUTS.lotusRoot,
    ];
    const texEntries = await Promise.all(
      texFiles.map(async (f) => [f, await loadTextureAsync(THREE, cutoutImg(f))]),
    );
    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [studioEnv]);
      return;
    }
    const rawTex = Object.fromEntries(texEntries);

    const disposables = [];
    Object.values(rawTex).forEach((t) => t && disposables.push(t));

    const steamUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };

    let dishLayer = null;
    let pouchLayer = null;
    let ingredientLayers = [];

    const buildHeroParallaxScene = () => {
      const root = new THREE.Group();

      // 1. Trung cảnh sắc nét (~+18% kích thước trên Desktop làm chủ khung Cream dưới chữ lớn)
      dishLayer = createStudioCutoutLayer(THREE, rawTex[STUDIO_CUTOUTS.dishDamKho], {
        height: 1.86,
        pos: [-0.4, -0.18, 0.08],
        rot: [0.02, 0.04, 0],
        withShadow: true,
        shadowColor: 'rgba(24, 32, 27, 0.25)',
        depthWeight: 0.9,
        emissiveIntensity: 0.42,
        maxAniso,
      });
      disposables.push(...dishLayer.disposables);
      root.add(dishLayer.group);

      // 2. Gói XỐT CHUẨN VỊ Mova Fresh chụp studio thật tách nền sắc nét kèm đổ bóng mềm & parallax đồng bộ
      pouchLayer = createStudioCutoutLayer(THREE, rawTex[STUDIO_CUTOUTS.saucePouch], {
        height: 1.46,
        pos: [0.82, -0.1, 0.34],
        rot: [0.02, -0.06, 0.05],
        withShadow: true,
        shadowColor: 'rgba(24, 32, 27, 0.22)',
        depthWeight: 1.15,
        emissiveIntensity: 0.44,
        maxAniso,
      });
      disposables.push(...pouchLayer.disposables);
      root.add(pouchLayer.group);

      // 3. Làn hơi ấm bếp nhà mỏng nhẹ bay tự nhiên từ niêu đất
      const wispCount = 20;
      const wispPos = new Float32Array(wispCount * 3);
      const wispOrigins = new Float32Array(wispCount * 3);
      const wispSeeds = new Float32Array(wispCount);
      const wispSpeeds = new Float32Array(wispCount);

      for (let i = 0; i < wispCount; i += 1) {
        const ang = (i / wispCount) * Math.PI * 2 + Math.random() * 0.4;
        const r = Math.random() * 0.26;
        const ox = -0.46 + Math.cos(ang) * r;
        const oy = 0.28 + Math.random() * 0.1;
        const oz = 0.14 + Math.sin(ang) * r * 0.4;
        wispPos[i * 3] = ox;
        wispPos[i * 3 + 1] = oy;
        wispPos[i * 3 + 2] = oz;
        wispOrigins[i * 3] = ox;
        wispOrigins[i * 3 + 1] = oy;
        wispOrigins[i * 3 + 2] = oz;
        wispSeeds[i] = Math.random() * Math.PI * 2;
        wispSpeeds[i] = 0.12 + Math.random() * 0.1;
      }

      const steamGeo = new THREE.BufferGeometry();
      steamGeo.setAttribute('position', new THREE.BufferAttribute(wispPos, 3));
      steamGeo.setAttribute('aOrigin', new THREE.BufferAttribute(wispOrigins, 3));
      steamGeo.setAttribute('aSeed', new THREE.BufferAttribute(wispSeeds, 1));
      steamGeo.setAttribute('aSpeed', new THREE.BufferAttribute(wispSpeeds, 1));

      const steamMat = new THREE.ShaderMaterial({
        uniforms: steamUniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: /* glsl */ `
          attribute vec3 aOrigin;
          attribute float aSeed;
          attribute float aSpeed;
          uniform float uTime;
          uniform float uPixelRatio;
          varying float vAlpha;
          varying float vSeed;

          void main() {
            float cycle = fract(aSeed * 0.15915 + uTime * aSpeed);
            vec3 p = aOrigin;
            p.y += cycle * 0.62;
            p.x += sin(uTime * 0.72 + aSeed + cycle * 3.1415) * (0.035 + cycle * 0.08);
            p.z += cos(uTime * 0.6 + aSeed) * (0.02 + cycle * 0.05);
            float envelope = sin(cycle * 3.14159265);
            vAlpha = envelope * envelope * 0.16;
            vSeed = aSeed;
            vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = (44.0 + cycle * 40.0) * uPixelRatio / max(1.0, -mvPos.z);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vAlpha;
          varying float vSeed;
          void main() {
            vec2 uv = gl_PointCoord - vec2(0.5);
            float ang = vSeed;
            mat2 rot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
            vec2 warped = rot * uv * vec2(1.25, 0.8);
            float dist = length(warped);
            float plume = exp(-dist * dist * 16.0);
            float edge = smoothstep(0.5, 0.1, length(uv));
            gl_FragColor = vec4(0.99, 0.90, 0.76, plume * edge * vAlpha);
          }
        `,
      });
      disposables.push(steamGeo, steamMat);
      const steamPoints = new THREE.Points(steamGeo, steamMat);
      steamPoints.renderOrder = 32;
      root.add(steamPoints);

      // 4. Bảy lớp nguyên liệu thật tách nền thu gọn biên X để không bị xén mép trên Mobile 375px
      const floatingSpecs = [
        // Tiền cảnh (z > 0.6): bokeh nhẹ
        {
          file: STUDIO_CUTOUTS.chili,
          height: 0.54,
          pos: [-1.34, -0.5, 0.82],
          rot: [0.05, 0.08, -0.18],
          blurPx: 3.2,
          depthWeight: 1.55,
          expandVec: [-0.72, 0.48, 0.18],
          phase: 0.3,
          speed: 0.95,
          amp: 0.046,
        },
        {
          file: STUDIO_CUTOUTS.pepper,
          height: 0.58,
          pos: [1.34, -0.56, 0.7],
          rot: [-0.04, -0.1, 0.2],
          blurPx: 2.8,
          depthWeight: 1.45,
          expandVec: [0.76, 0.42, 0.18],
          phase: 1.6,
          speed: 0.85,
          amp: 0.044,
        },
        // Trung cảnh (z ~ 0): sắc nét cùng độ sâu món ăn
        {
          file: STUDIO_CUTOUTS.gingerGarlic,
          height: 0.62,
          pos: [-1.36, 0.1, 0.16],
          rot: [0.04, 0.1, -0.08],
          blurPx: 0,
          depthWeight: 1.06,
          expandVec: [-0.62, 0.62, -0.1],
          phase: 2.4,
          speed: 0.78,
          amp: 0.042,
        },
        {
          file: STUDIO_CUTOUTS.herbs,
          height: 0.72,
          pos: [1.36, 0.18, 0.12],
          rot: [-0.05, -0.1, 0.16],
          blurPx: 0,
          depthWeight: 1.1,
          expandVec: [0.66, 0.66, 0.1],
          phase: 3.5,
          speed: 0.88,
          amp: 0.048,
        },
        {
          file: STUDIO_CUTOUTS.lotusRoot,
          height: 0.56,
          pos: [-1.06, 0.6, -0.08],
          rot: [0.08, 0.12, 0.14],
          blurPx: 0,
          depthWeight: 0.9,
          expandVec: [-0.5, 0.78, -0.14],
          phase: 4.3,
          speed: 0.74,
          amp: 0.04,
        },
        // Hậu cảnh (z < -0.5): mờ chiều sâu
        {
          file: STUDIO_CUTOUTS.lemongrass,
          height: 0.66,
          pos: [1.06, 0.64, -0.62],
          rot: [0.06, -0.1, -0.22],
          blurPx: 2.2,
          opacity: 0.92,
          depthWeight: 0.5,
          expandVec: [0.58, 0.86, -0.2],
          phase: 5.1,
          speed: 0.68,
          amp: 0.036,
        },
        {
          file: STUDIO_CUTOUTS.pepper,
          height: 0.5,
          pos: [0.18, 0.72, -0.78],
          rot: [0.04, 0.08, 0.3],
          blurPx: 2.4,
          opacity: 0.85,
          depthWeight: 0.42,
          expandVec: [0.24, 0.9, -0.22],
          phase: 0.9,
          speed: 0.64,
          amp: 0.034,
        },
      ];

      ingredientLayers = floatingSpecs.map((spec) => {
        const layer = createStudioCutoutLayer(THREE, rawTex[spec.file], {
          ...spec,
          maxAniso,
        });
        disposables.push(...layer.disposables);
        root.add(layer.group);
        return layer;
      });

      return root;
    };

    const { group, source } = await loadGlbOrFallback(
      stack,
      resolveModelSlotUrl('heroPlatter'),
      buildHeroParallaxScene,
      { targetSize: MODEL_SLOTS.heroPlatter.targetSize },
    );
    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [studioEnv, ...disposables]);
      return;
    }

    scene.add(group);

    // Cho phép kiểm tra nhanh biên NDC toàn bộ cụm Hero trên cả Desktop và Mobile 375px
    const vertVec = new THREE.Vector3();
    container.__getHeroMetrics = () => {
      if (!group || !camera) return null;
      group.updateWorldMatrix(true, true);
      camera.updateMatrixWorld(true);
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      group.traverse((obj) => {
        if (!obj.isMesh || !obj.visible || obj.userData?.isShadowPlane || !obj.geometry?.attributes?.position) return;
        const pos = obj.geometry.attributes.position;
        const step = Math.max(1, Math.floor(pos.count / 32));
        for (let i = 0; i < pos.count; i += step) {
          vertVec.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld).project(camera);
          if (vertVec.x < minX) minX = vertVec.x;
          if (vertVec.x > maxX) maxX = vertVec.x;
          if (vertVec.y < minY) minY = vertVec.y;
          if (vertVec.y > maxY) maxY = vertVec.y;
        }
      });

      return {
        minX: Number(minX.toFixed(3)),
        maxX: Number(maxX.toFixed(3)),
        minY: Number(minY.toFixed(3)),
        maxY: Number(maxY.toFixed(3)),
      };
    };

    let dragActive = false;
    let activePointerId = null;
    let lastClientX = 0;
    let lastClientY = 0;
    let velX = 0;
    let velY = 0;
    let rotY = 0.02;
    let rotX = 0.015;
    let impulseBounce = 0;
    let smoothScroll = targetScroll;

    const pointerNorm = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      dragActive = true;
      isDragging.value = true;
      activePointerId = e.pointerId;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      canvas.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e) => {
      const r = container.getBoundingClientRect();
      if (r.width && r.height) {
        pointerNorm.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
        pointerNorm.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      }

      if (!dragActive || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      const dx = e.clientX - lastClientX;
      const dy = e.clientY - lastClientY;
      lastClientX = e.clientX;
      lastClientY = e.clientY;

      velY = dx * 0.0065;
      velX = dy * 0.004;
      // Giới hạn góc xoay vừa đủ tạo chiều sâu 3D sắc nét, không lật cạnh phẳng
      rotY = Math.max(-0.34, Math.min(0.34, rotY + velY));
      rotX = Math.max(-0.18, Math.min(0.18, rotX + velX));
      impulseBounce = Math.min(0.22, impulseBounce + Math.hypot(dx, dy) * 0.002);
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

    const onPointerLeave = () => {
      if (!dragActive) {
        pointerNorm.x = 0;
        pointerNorm.y = 0;
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', stopDrag, { passive: true });
    window.addEventListener('pointercancel', stopDrag, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    cleanupEvents = () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
      container.removeEventListener('pointerleave', onPointerLeave);
      delete container.__getHeroMetrics;
    };

    loopHandle = mountSceneLoop(container, renderer, camera, {
      onResize(w, h) {
        updateCameraPlacement(w, h);
      },
      onFrame(time, dt) {
        const delta = dt || 0.016;
        const step = Math.min(1, delta * 6.5);
        steamUniforms.uTime.value = time;

        pointerSmooth.x += (pointerNorm.x - pointerSmooth.x) * step;
        pointerSmooth.y += (pointerNorm.y - pointerSmooth.y) * step;
        smoothScroll += (targetScroll - smoothScroll) * Math.min(1, delta * 7.0);

        if (!dragActive) {
          rotY = Math.max(-0.34, Math.min(0.34, rotY + velY * 0.4));
          rotY += (0.02 - rotY) * Math.min(1, delta * 2.2);
          velY *= Math.pow(0.9, delta * 60);
          velX *= Math.pow(0.88, delta * 60);
          rotX += (0.015 - rotX) * Math.min(1, delta * 3.2) + velX * 0.35;
        }
        impulseBounce *= Math.pow(0.88, delta * 60);

        const idleBreathY = Math.sin(time * 0.56) * 0.026;
        const parallaxRotY = dragActive ? 0 : pointerSmooth.x * 0.085;
        const parallaxRotX = dragActive ? 0 : pointerSmooth.y * 0.045;

        group.rotation.y = rotY + parallaxRotY + Math.sin(time * 0.34) * 0.025;
        group.rotation.x = rotX + parallaxRotX;
        group.position.y = idleBreathY + smoothScroll * 0.16;

        if (source !== 'glb') {
          if (dishLayer) {
            dishLayer.group.position.y = dishLayer.basePos.y + Math.sin(time * 0.9) * 0.022 + impulseBounce * 0.14;
            dishLayer.group.position.x = dishLayer.basePos.x - pointerSmooth.x * 0.09;
          }
          if (pouchLayer) {
            pouchLayer.group.position.y =
              pouchLayer.basePos.y + Math.cos(time * 1.18) * 0.028 + impulseBounce * 0.2 + smoothScroll * 0.18;
            pouchLayer.group.position.x =
              pouchLayer.basePos.x - pointerSmooth.x * 0.13 + smoothScroll * 0.22;
            pouchLayer.group.position.z = pouchLayer.basePos.z + smoothScroll * 0.22;
            pouchLayer.group.rotation.z =
              pouchLayer.baseRot.z + Math.sin(time * 0.82) * 0.03 + smoothScroll * 0.12;
          }

          for (const item of ingredientLayers) {
            const floatY = Math.sin(time * item.speed + item.phase) * item.amp;
            const floatX = Math.cos(time * item.speed * 0.72 + item.phase) * (item.amp * 0.65);

            const mouseShiftX = -pointerSmooth.x * 0.2 * item.depthWeight;
            const mouseShiftY = pointerSmooth.y * 0.13 * item.depthWeight;
            const burstX = item.expandVec.x * smoothScroll + Math.sign(item.basePos.x || 1) * impulseBounce * 0.24;
            const burstY = item.expandVec.y * smoothScroll + impulseBounce * 0.2;
            const burstZ = item.expandVec.z * smoothScroll * 1.45;

            const tx = item.basePos.x + floatX + mouseShiftX + burstX;
            const ty = item.basePos.y + floatY + mouseShiftY + burstY;
            const tz = item.basePos.z + burstZ + Math.sin(time * 0.65 + item.phase) * 0.03;

            item.group.position.x += (tx - item.group.position.x) * step;
            item.group.position.y += (ty - item.group.position.y) * step;
            item.group.position.z += (tz - item.group.position.z) * step;
            item.group.rotation.z =
              item.baseRot.z + Math.sin(time * 0.75 + item.phase) * 0.08 + smoothScroll * 0.4 * (item.depthWeight > 1 ? 1 : -1);
          }
        }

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
  cleanupEvents?.();
  loopHandle?.dispose();
  disposeSceneGraph(scene, renderer, [studioEnv]);
  renderer = null;
  scene = null;
  camera = null;
});
</script>

<style scoped>
.hero-artifact-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 290px;
}

.hero-artifact-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: pan-y;
}

.hero-artifact-canvas.is-dragging {
  cursor: grabbing;
}
</style>
