<template>
  <div ref="containerRef" class="hero-artifact-wrap">
    <canvas
      ref="canvasRef"
      class="hero-artifact-canvas"
      :class="{ 'is-dragging': isDragging }"
      aria-label="Mô hình 3D thố gốm thủ công và gói xốt MOVA Fresh — bấm giữ kéo để xoay 360 độ"
    />
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { MODEL_SLOTS, resolveModelSlotUrl } from '../../shared/3d/modelRegistry';
import {
  createStudioRenderer,
  disposeSceneGraph,
  loadGlbOrFallback,
  loadThreeStack,
  mountSceneLoop,
  setupStudioEnvironment,
} from '../../shared/3d/sceneCore';
import {
  buildCulinaryAccentMeshes,
  buildMovaSaucePouch,
  createSoftShadowPlane,
  createWarmCeramicMaps,
} from '../../shared/3d/warmMaterials';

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
    const initH = Math.max(280, rect.height || 540);

    renderer = createStudioRenderer(THREE, canvas, {
      width: initW,
      height: initH,
      exposure: 1.12,
    });
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, initW / initH, 0.1, 35);

    const updateCameraPlacement = (w, h) => {
      if (!camera) return;
      const aspect = Math.max(0.62, w / Math.max(1, h));
      const zoomOut = aspect < 1.15 ? 1.18 / Math.max(0.7, aspect) : 1;
      camera.position.set(0, 0.92 * zoomOut, 5.5 * zoomOut);
      camera.lookAt(0, 0.08, 0);
    };
    updateCameraPlacement(initW, initH);

    studioEnv = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.86,
      keyIntensity: 2.35,
      keyColor: 0xFFE9C9,
      rimColor: 0xF89122,
      rimIntensity: 1.65,
      fillColor: 0x543F18,
      hemiSkyColor: 0xF9F7EC,
      bottomColor: 0xF25A29,
      bottomIntensity: 0.42,
    });

    const disposables = [];
    const { bumpMap: ceramicBump, roughnessMap: ceramicRough } = createWarmCeramicMaps(THREE);
    disposables.push(ceramicBump, ceramicRough);

    const steamUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };

    let lidGroup = null;
    let pouchGroup = null;
    let spiceItems = [];

    const buildHeroSculpture = () => {
      const root = new THREE.Group();

      // 1. Thố gốm thủ công MOVA: men kem gốm mộc ấm kết hợp viền đất nung nâu cổ & quai đất nung
      const ceramicGlazeMat = new THREE.MeshPhysicalMaterial({
        color: 0xEFE4CA,
        roughness: 0.42,
        metalness: 0.03,
        clearcoat: 0.28,
        clearcoatRoughness: 0.28,
        bumpMap: ceramicBump,
        bumpScale: 0.015,
        roughnessMap: ceramicRough,
      });
      const terracottaMat = new THREE.MeshStandardMaterial({
        color: 0x543F18,
        roughness: 0.72,
        metalness: 0.06,
        bumpMap: ceramicBump,
        bumpScale: 0.016,
      });
      const brassRimMat = new THREE.MeshStandardMaterial({
        color: 0xF89122,
        roughness: 0.26,
        metalness: 0.82,
      });
      const brothGlowMat = new THREE.MeshStandardMaterial({
        color: 0xD97724,
        emissive: 0xF89122,
        emissiveIntensity: 0.55,
        roughness: 0.22,
        metalness: 0.1,
      });
      disposables.push(ceramicGlazeMat, terracottaMat, brassRimMat, brothGlowMat);

      const potGroup = new THREE.Group();
      potGroup.position.set(-0.46, -0.44, 0.02);

      // Đế gốm mộc + thân thố men kem
      const baseFootProfile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.58, 0),
        new THREE.Vector2(0.64, 0.09),
        new THREE.Vector2(0.58, 0.14),
        new THREE.Vector2(0, 0.14),
      ];
      const bodyProfile = [
        new THREE.Vector2(0.56, 0.13),
        new THREE.Vector2(0.84, 0.36),
        new THREE.Vector2(0.92, 0.68),
        new THREE.Vector2(0.86, 0.94),
        new THREE.Vector2(0.91, 0.99),
        new THREE.Vector2(0.81, 0.99),
        new THREE.Vector2(0.76, 0.84),
        new THREE.Vector2(0.68, 0.32),
        new THREE.Vector2(0, 0.26),
      ];
      const footGeo = new THREE.LatheGeometry(baseFootProfile, 64);
      const bodyGeo = new THREE.LatheGeometry(bodyProfile, 64);
      const brassGeo = new THREE.TorusGeometry(0.865, 0.018, 12, 72);
      brassGeo.rotateX(Math.PI / 2);
      const innerBrothGeo = new THREE.CircleGeometry(0.75, 48);
      innerBrothGeo.rotateX(-Math.PI / 2);

      disposables.push(footGeo, bodyGeo, brassGeo, innerBrothGeo);

      const footMesh = new THREE.Mesh(footGeo, terracottaMat);
      footMesh.castShadow = true;
      footMesh.receiveShadow = true;
      const bodyMesh = new THREE.Mesh(bodyGeo, ceramicGlazeMat);
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      const brassBand = new THREE.Mesh(brassGeo, brassRimMat);
      brassBand.position.y = 0.975;
      const brothDisc = new THREE.Mesh(innerBrothGeo, brothGlowMat);
      brothDisc.position.y = 0.78;

      // Hai tai cầm bên thố bằng đất nung uốn cong
      const handleGeo = new THREE.TorusGeometry(0.14, 0.036, 12, 24, Math.PI);
      disposables.push(handleGeo);
      for (const side of [-1, 1]) {
        const handle = new THREE.Mesh(handleGeo, terracottaMat);
        handle.position.set(side * 0.91, 0.74, 0);
        handle.rotation.z = side * -Math.PI * 0.5;
        handle.castShadow = true;
        potGroup.add(handle);
      }

      potGroup.add(footMesh, bodyMesh, brassBand, brothDisc);

      // Nắp gốm hé mở lơ lửng tạo khe hở thoát hơi ấm
      lidGroup = new THREE.Group();
      const lidProfile = [
        new THREE.Vector2(0, 0.16),
        new THREE.Vector2(0.28, 0.14),
        new THREE.Vector2(0.66, 0.07),
        new THREE.Vector2(0.88, 0.02),
        new THREE.Vector2(0.91, -0.02),
        new THREE.Vector2(0.82, -0.03),
        new THREE.Vector2(0, 0.08),
      ];
      const lidGeo = new THREE.LatheGeometry(lidProfile, 64);
      const knobGeo = new THREE.CylinderGeometry(0.095, 0.12, 0.11, 32);
      const knobCapGeo = new THREE.SphereGeometry(0.098, 24, 16);
      disposables.push(lidGeo, knobGeo, knobCapGeo);

      const lidMesh = new THREE.Mesh(lidGeo, ceramicGlazeMat);
      lidMesh.castShadow = true;
      const knobBase = new THREE.Mesh(knobGeo, brassRimMat);
      knobBase.position.y = 0.2;
      knobBase.castShadow = true;
      const knobCap = new THREE.Mesh(knobCapGeo, terracottaMat);
      knobCap.position.y = 0.26;
      knobCap.scale.y = 0.58;

      lidGroup.add(lidMesh, knobBase, knobCap);
      lidGroup.position.set(-0.08, 1.18, -0.06);
      lidGroup.rotation.set(-0.18, 0.25, -0.26);
      potGroup.add(lidGroup);

      // Luồng hơi ấm GLSL mềm bay từ miệng thố
      const wispCount = 34;
      const wispPos = new Float32Array(wispCount * 3);
      const wispOrigins = new Float32Array(wispCount * 3);
      const wispSeeds = new Float32Array(wispCount);
      const wispSpeeds = new Float32Array(wispCount);

      for (let i = 0; i < wispCount; i += 1) {
        const ang = (i / wispCount) * Math.PI * 2 + Math.random() * 0.4;
        const r = Math.random() * 0.42;
        const ox = Math.cos(ang) * r;
        const oy = 0.88 + Math.random() * 0.14;
        const oz = Math.sin(ang) * r;
        wispPos[i * 3] = ox;
        wispPos[i * 3 + 1] = oy;
        wispPos[i * 3 + 2] = oz;
        wispOrigins[i * 3] = ox;
        wispOrigins[i * 3 + 1] = oy;
        wispOrigins[i * 3 + 2] = oz;
        wispSeeds[i] = Math.random() * Math.PI * 2;
        wispSpeeds[i] = 0.14 + Math.random() * 0.12;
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
            p.y += cycle * 0.88;
            p.x += sin(uTime * 0.75 + aSeed + cycle * 3.1415) * (0.04 + cycle * 0.11);
            p.z += cos(uTime * 0.65 + aSeed) * (0.03 + cycle * 0.08);
            float envelope = sin(cycle * 3.14159265);
            vAlpha = envelope * envelope * 0.36;
            vSeed = aSeed;
            vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = (64.0 + cycle * 56.0) * uPixelRatio / max(1.0, -mvPos.z);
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
            vec2 warped = rot * uv * vec2(1.22, 0.84);
            float dist = length(warped);
            float plume = exp(-dist * dist * 14.0);
            float edge = smoothstep(0.5, 0.08, length(uv));
            gl_FragColor = vec4(0.95, 0.62, 0.24, plume * edge * vAlpha);
          }
        `,
      });
      disposables.push(steamGeo, steamMat);
      potGroup.add(new THREE.Points(steamGeo, steamMat));
      root.add(potGroup);

      // 2. Gói Xốt MOVA ánh kim vàng đồng in nhãn siêu nét 1536x768 nổi bật bên cạnh thố gốm
      pouchGroup = buildMovaSaucePouch(THREE, RoundedBoxGeometry, maxAniso, {
        scale: 1.12,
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
      pouchGroup.position.set(0.98, 0.14, 0.56);
      pouchGroup.rotation.set(-0.08, -0.32, 0.12);
      disposables.push(...(pouchGroup.userData.disposables || []));
      root.add(pouchGroup);

      // 3. Các mảnh nguyên liệu & gia vị nổi xung quanh phản ứng theo con trỏ
      const builtAccents = buildCulinaryAccentMeshes(THREE, [
        { kind: 'pepper', pos: [-1.42, 0.52, 0.48], scale: 1.15, rot: [0.3, 0.5, 0.1] },
        { kind: 'pepper', pos: [1.46, -0.38, 0.62], scale: 1.0, rot: [0.8, 0.2, 0.5] },
        { kind: 'pepper', pos: [-0.96, -0.58, 0.95], scale: 0.95, rot: [0.1, 0.7, 0.2] },
        { kind: 'chili', pos: [-1.36, -0.18, 0.72], scale: 1.28, rot: [0.6, 0.3, -0.4] },
        { kind: 'chili', pos: [1.34, 0.72, 0.36], scale: 1.12, rot: [-0.4, 0.5, 0.3] },
        { kind: 'lemongrass', pos: [-1.18, 0.88, -0.22], scale: 1.08, rot: [0.4, 0.2, 0.75] },
        { kind: 'herb', pos: [0.36, 0.96, 0.62], scale: 1.35, rot: [0.25, -0.4, 0.35] },
        { kind: 'herb', pos: [-1.52, 0.14, -0.18], scale: 1.25, rot: [-0.35, 0.5, -0.25] },
        { kind: 'honey', pos: [1.56, 0.18, 0.42], scale: 1.35, rot: [0.15, 0.2, -0.15] },
        { kind: 'honey', pos: [-0.38, 1.08, 0.74], scale: 1.05, rot: [-0.1, 0.4, 0.2] },
      ]);
      spiceItems = builtAccents.items;
      disposables.push(...builtAccents.disposables);
      for (const item of spiceItems) {
        root.add(item.group);
      }

      // 4. Bóng tiếp xúc mềm dưới đáy
      const shadow = createSoftShadowPlane(THREE, { size: 3.4, color: 'rgba(24, 32, 27, 0.22)' });
      shadow.mesh.position.set(0.08, -0.62, 0.08);
      disposables.push(...shadow.disposables);
      root.add(shadow.mesh);

      return root;
    };

    const { group, source } = await loadGlbOrFallback(
      stack,
      resolveModelSlotUrl('heroPlatter'),
      buildHeroSculpture,
      { targetSize: MODEL_SLOTS.heroPlatter.targetSize },
    );
    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [studioEnv, ...disposables]);
      return;
    }

    scene.add(group);

    // Vật lý kéo xoay 360 độ có quán tính + lò xo đàn hồi cho nắp & gia vị
    let dragActive = false;
    let activePointerId = null;
    let lastClientX = 0;
    let lastClientY = 0;
    let velX = 0;
    let velY = 0;
    let rotY = 0.08;
    let rotX = 0.04;
    let impulseBounce = 0;

    const pointerNorm = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    const pointerVec = new THREE.Vector3();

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

      velY = dx * 0.011;
      velX = dy * 0.007;
      rotY += velY;
      rotX = Math.max(-0.48, Math.min(0.48, rotX + velX));
      impulseBounce = Math.min(0.28, impulseBounce + Math.hypot(dx, dy) * 0.0025);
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
        const step = Math.min(1, (dt || 0.016) * 6.5);
        steamUniforms.uTime.value = time;

        pointerSmooth.x += (pointerNorm.x - pointerSmooth.x) * step;
        pointerSmooth.y += (pointerNorm.y - pointerSmooth.y) * step;

        if (!dragActive) {
          // Quán tính xoay tự do + đàn hồi nhẹ nhàng về góc nghiêng mời gọi
          rotY += velY;
          velY *= Math.pow(0.92, (dt || 0.016) * 60);
          velX *= Math.pow(0.90, (dt || 0.016) * 60);
          rotX += (0.04 - rotX) * Math.min(1, (dt || 0.016) * 3.8) + velX;
        }
        impulseBounce *= Math.pow(0.88, (dt || 0.016) * 60);

        const idleBreathY = Math.sin(time * 0.52) * 0.038;
        const parallaxX = dragActive ? 0 : pointerSmooth.x * 0.14;
        const parallaxY = dragActive ? 0 : pointerSmooth.y * 0.07;

        group.rotation.y = rotY + parallaxX + Math.sin(time * 0.35) * 0.05;
        group.rotation.x = rotX + parallaxY;
        group.position.y = idleBreathY;

        if (source !== 'glb') {
          if (lidGroup) {
            lidGroup.position.y = 1.18 + Math.sin(time * 1.4) * 0.032 + impulseBounce * 0.42;
            lidGroup.rotation.z = -0.26 + Math.sin(time * 0.9) * 0.03 + impulseBounce * 0.25;
          }
          if (pouchGroup) {
            pouchGroup.position.y = 0.16 + Math.cos(time * 1.25) * 0.038 + impulseBounce * 0.24;
            pouchGroup.rotation.z = 0.14 + Math.sin(time * 0.85) * 0.035;
          }

          pointerVec.set(pointerSmooth.x * 1.7, -pointerSmooth.y * 1.1, 0.35);
          for (const item of spiceItems) {
            const floatY = Math.sin(time * item.speed + item.phase) * item.amp;
            const floatX = Math.cos(time * item.speed * 0.7 + item.phase) * (item.amp * 0.55);

            const dx = item.basePos.x - pointerVec.x;
            const dy = item.basePos.y - pointerVec.y;
            const distSq = dx * dx + dy * dy + 0.45;
            const push = (item.repel / distSq) * (0.4 + Math.abs(pointerSmooth.x) + Math.abs(pointerSmooth.y));

            const tx = item.basePos.x + floatX + dx * push * 0.45 + Math.sign(item.basePos.x || 1) * impulseBounce * 0.35;
            const ty = item.basePos.y + floatY + dy * push * 0.45 + impulseBounce * 0.25;
            const tz = item.basePos.z + Math.sin(time * 0.6 + item.phase) * 0.04;

            item.group.position.x += (tx - item.group.position.x) * step;
            item.group.position.y += (ty - item.group.position.y) * step;
            item.group.position.z += (tz - item.group.position.z) * step;
            item.group.rotation.x = item.baseRot.x + time * 0.22 + impulseBounce * 0.9;
            item.group.rotation.y = item.baseRot.y + time * 0.3;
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
  min-height: 360px;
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
