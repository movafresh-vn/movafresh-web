<template>
  <div ref="containerRef" class="hero-artifact-wrap">
    <canvas
      ref="canvasRef"
      class="hero-artifact-canvas"
      :class="{ 'is-dragging': isDragging }"
      aria-label="Mô hình 3D niêu thịt kho Đắk Lắk, gói xốt MOVA Fresh và nguyên liệu tươi — rê chuột hoặc kéo để xoay"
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
  buildMovaSaucePouch,
  createStudioCutoutLayer,
} from '../../shared/3d/warmMaterials';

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
    const [stack, { RoundedBoxGeometry }] = await Promise.all([
      loadThreeStack(),
      import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
    ]);
    if (isUnmounted) return;

    const { THREE, RoomEnvironment } = stack;
    const rect = container.getBoundingClientRect();
    const initW = Math.max(300, rect.width || 960);
    const initH = Math.max(260, rect.height || 460);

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
      const aspect = Math.max(0.66, w / Math.max(1, h));
      const zoomOut = aspect < 1.32 ? 1.24 / Math.max(0.74, aspect) : 1;
      camera.position.set(0, 0.24 * zoomOut, 5.45 * zoomOut);
      camera.lookAt(0, -0.06, 0);
    };
    updateCameraPlacement(initW, initH);

    studioEnv = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.82,
      keyIntensity: 2.25,
      keyColor: 0xFFEAC8,
      rimColor: 0xF89122,
      rimIntensity: 1.55,
      fillColor: 0x543F18,
      hemiSkyColor: 0xF9F7EC,
      bottomColor: 0xF25A29,
      bottomIntensity: 0.34,
    });

    const texPaths = [
      'dish-dam-kho.webp',
      'ing-chili.webp',
      'ing-pepper.webp',
      'ing-herbs.webp',
      'ing-ginger-garlic.webp',
      'ing-lemongrass.webp',
      'ing-lotus-root.webp',
    ];
    const texEntries = await Promise.all(
      texPaths.map(async (f) => [f, await loadTextureAsync(THREE, cutoutImg(f))]),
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
    let pouchGroup = null;
    let ingredientLayers = [];

    const buildHeroParallaxScene = () => {
      const root = new THREE.Group();

      // 1. Trung cảnh sắc nét: Niêu đất thịt kho Đắk Lắk tách nền studio + bóng tiếp xúc mềm
      dishLayer = createStudioCutoutLayer(THREE, rawTex['dish-dam-kho.webp'], {
        height: 1.58,
        pos: [-0.36, -0.18, 0.1],
        rot: [0.02, 0.04, 0],
        withShadow: true,
        shadowColor: 'rgba(24, 32, 27, 0.25)',
        depthWeight: 0.9,
        emissiveIntensity: 0.4,
        maxAniso,
      });
      disposables.push(...dishLayer.disposables);
      root.add(dishLayer.group);

      // 2. Gói Xốt MOVA ánh kim vàng đồng PBR xoay tương tác bên cạnh niêu đất
      pouchGroup = buildMovaSaucePouch(THREE, RoundedBoxGeometry, maxAniso, {
        scale: 0.82,
        foilHex: 0xF89122,
        labelOpts: {
          title: 'XỐT MOVA',
          subtitle: 'MOVA FRESH · ĐẮK LẮK',
          tag: 'CHUẨN VỊ 15 PHÚT',
          bg: '#F9F7EC',
          fg: '#18201B',
          accent: '#F25A29',
          border: '#543F18',
        },
      });
      pouchGroup.position.set(0.84, -0.16, 0.36);
      pouchGroup.rotation.set(-0.08, -0.34, 0.1);
      disposables.push(...(pouchGroup.userData.disposables || []));
      root.add(pouchGroup);

      // 3. Hơi ấm bếp nhà mỏng nhẹ bay lên tự nhiên từ niêu đất (GLSL wispy steam)
      const wispCount = 22;
      const wispPos = new Float32Array(wispCount * 3);
      const wispOrigins = new Float32Array(wispCount * 3);
      const wispSeeds = new Float32Array(wispCount);
      const wispSpeeds = new Float32Array(wispCount);

      for (let i = 0; i < wispCount; i += 1) {
        const ang = (i / wispCount) * Math.PI * 2 + Math.random() * 0.4;
        const r = Math.random() * 0.24;
        const ox = -0.44 + Math.cos(ang) * r;
        const oy = 0.24 + Math.random() * 0.1;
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
            p.y += cycle * 0.68;
            p.x += sin(uTime * 0.72 + aSeed + cycle * 3.1415) * (0.035 + cycle * 0.09);
            p.z += cos(uTime * 0.6 + aSeed) * (0.02 + cycle * 0.05);
            float envelope = sin(cycle * 3.14159265);
            vAlpha = envelope * envelope * 0.17;
            vSeed = aSeed;
            vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = (46.0 + cycle * 42.0) * uPixelRatio / max(1.0, -mvPos.z);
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

      // 4. Bảy lớp nguyên liệu thật tách nền với chiều sâu Z bokeh + parallax kiểu Hozon
      const floatingSpecs = [
        // Tiền cảnh (z > 0.6): bokeh nhẹ & trượt parallax mạnh khi rê chuột/cuộn
        {
          file: 'ing-chili.webp',
          height: 0.56,
          pos: [-1.52, -0.5, 0.92],
          rot: [0.06, 0.08, -0.18],
          blurPx: 3.4,
          depthWeight: 1.65,
          expandVec: [-0.85, 0.52, 0.2],
          phase: 0.3,
          speed: 0.95,
          amp: 0.05,
        },
        {
          file: 'ing-pepper.webp',
          height: 0.62,
          pos: [1.56, -0.56, 0.76],
          rot: [-0.04, -0.12, 0.22],
          blurPx: 3.0,
          depthWeight: 1.5,
          expandVec: [0.9, 0.42, 0.18],
          phase: 1.6,
          speed: 0.85,
          amp: 0.048,
        },
        // Trung cảnh (z ~ 0): sắc nét cùng độ sâu món ăn
        {
          file: 'ing-ginger-garlic.webp',
          height: 0.64,
          pos: [-1.54, 0.1, 0.16],
          rot: [0.04, 0.12, -0.08],
          blurPx: 0,
          depthWeight: 1.08,
          expandVec: [-0.72, 0.68, -0.1],
          phase: 2.4,
          speed: 0.78,
          amp: 0.044,
        },
        {
          file: 'ing-herbs.webp',
          height: 0.74,
          pos: [1.54, 0.16, 0.12],
          rot: [-0.05, -0.1, 0.16],
          blurPx: 0,
          depthWeight: 1.12,
          expandVec: [0.76, 0.72, 0.1],
          phase: 3.5,
          speed: 0.88,
          amp: 0.052,
        },
        {
          file: 'ing-lotus-root.webp',
          height: 0.58,
          pos: [-1.14, 0.58, -0.1],
          rot: [0.08, 0.14, 0.14],
          blurPx: 0,
          depthWeight: 0.92,
          expandVec: [-0.55, 0.85, -0.15],
          phase: 4.3,
          speed: 0.74,
          amp: 0.042,
        },
        // Hậu cảnh (z < -0.5): mờ chiều sâu & trượt chậm hơn tạo không gian 3D
        {
          file: 'ing-lemongrass.webp',
          height: 0.68,
          pos: [1.14, 0.6, -0.66],
          rot: [0.06, -0.12, -0.24],
          blurPx: 2.2,
          opacity: 0.92,
          depthWeight: 0.5,
          expandVec: [0.65, 0.92, -0.2],
          phase: 5.1,
          speed: 0.68,
          amp: 0.036,
        },
        {
          file: 'ing-pepper.webp',
          height: 0.52,
          pos: [0.22, 0.68, -0.82],
          rot: [0.04, 0.08, 0.34],
          blurPx: 2.5,
          opacity: 0.85,
          depthWeight: 0.42,
          expandVec: [0.28, 0.96, -0.24],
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

    let dragActive = false;
    let activePointerId = null;
    let lastClientX = 0;
    let lastClientY = 0;
    let velX = 0;
    let velY = 0;
    let rotY = 0.03;
    let rotX = 0.02;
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

      velY = dx * 0.009;
      velX = dy * 0.0055;
      rotY += velY;
      rotX = Math.max(-0.32, Math.min(0.32, rotX + velX));
      impulseBounce = Math.min(0.24, impulseBounce + Math.hypot(dx, dy) * 0.002);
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
          // Đàn hồi nhẹ nhàng về góc chính diện sau khi xoay khám phá
          rotY += velY;
          rotY += (0.03 - rotY) * Math.min(1, delta * 1.45);
          velY *= Math.pow(0.91, delta * 60);
          velX *= Math.pow(0.89, delta * 60);
          rotX += (0.02 - rotX) * Math.min(1, delta * 3.2) + velX;
        }
        impulseBounce *= Math.pow(0.88, delta * 60);

        const idleBreathY = Math.sin(time * 0.56) * 0.028;
        const parallaxRotY = dragActive ? 0 : pointerSmooth.x * 0.11;
        const parallaxRotX = dragActive ? 0 : pointerSmooth.y * 0.055;

        group.rotation.y = rotY + parallaxRotY + Math.sin(time * 0.34) * 0.03;
        group.rotation.x = rotX + parallaxRotX;
        group.position.y = idleBreathY + smoothScroll * 0.18;

        if (source !== 'glb') {
          if (dishLayer) {
            dishLayer.group.position.y = dishLayer.basePos.y + Math.sin(time * 0.9) * 0.022 + impulseBounce * 0.15;
            dishLayer.group.position.x = dishLayer.basePos.x + pointerSmooth.x * -0.09;
          }
          if (pouchGroup) {
            pouchGroup.position.y = -0.14 + Math.cos(time * 1.2) * 0.032 + impulseBounce * 0.22;
            pouchGroup.position.x = 0.84 + pointerSmooth.x * 0.06 + smoothScroll * 0.24;
            pouchGroup.rotation.y = -0.34 + Math.sin(time * 0.7) * 0.08 + pointerSmooth.x * 0.16;
            pouchGroup.rotation.z = 0.1 + Math.sin(time * 0.82) * 0.03 + smoothScroll * 0.18;
          }

          for (const item of ingredientLayers) {
            const floatY = Math.sin(time * item.speed + item.phase) * item.amp;
            const floatX = Math.cos(time * item.speed * 0.72 + item.phase) * (item.amp * 0.65);

            // Mouse parallax theo đúng tỉ trọng chiều sâu Z + bung tỏa tự nhiên khi cuộn trang
            const mouseShiftX = -pointerSmooth.x * 0.22 * item.depthWeight;
            const mouseShiftY = pointerSmooth.y * 0.14 * item.depthWeight;
            const burstX = item.expandVec.x * smoothScroll + Math.sign(item.basePos.x || 1) * impulseBounce * 0.28;
            const burstY = item.expandVec.y * smoothScroll + impulseBounce * 0.22;
            const burstZ = item.expandVec.z * smoothScroll;

            const tx = item.basePos.x + floatX + mouseShiftX + burstX;
            const ty = item.basePos.y + floatY + mouseShiftY + burstY;
            const tz = item.basePos.z + burstZ + Math.sin(time * 0.65 + item.phase) * 0.03;

            item.group.position.x += (tx - item.group.position.x) * step;
            item.group.position.y += (ty - item.group.position.y) * step;
            item.group.position.z += (tz - item.group.position.z) * step;
            item.group.rotation.z =
              item.baseRot.z + Math.sin(time * 0.75 + item.phase) * 0.08 + smoothScroll * 0.42 * (item.depthWeight > 1 ? 1 : -1);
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
