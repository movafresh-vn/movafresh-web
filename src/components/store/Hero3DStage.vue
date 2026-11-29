<template>
  <div ref="containerRef" class="hero-webgl-wrap">
    <canvas ref="canvasRef" class="hero-webgl-canvas" aria-hidden="true" />
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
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
import { figmaImg } from '../../shared/utils/assets';

const emit = defineEmits(['ready', 'fallback']);

const containerRef = ref(null);
const canvasRef = ref(null);

let loopHandle = null;
let studioEnv = null;
let renderer = null;
let scene = null;
let removePointer = null;

onMounted(async () => {
  const container = containerRef.value;
  const canvas = canvasRef.value;
  if (!container || !canvas) {
    emit('fallback');
    return;
  }

  try {
    const stack = await loadThreeStack();
    const { THREE, RoomEnvironment } = stack;
    const rect = container.getBoundingClientRect();

    renderer = createStudioRenderer(THREE, canvas, {
      width: rect.width || 720,
      height: rect.height || 640,
      exposure: 1.18
    });

    scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, (rect.width || 720) / (rect.height || 640), 0.1, 40);
    camera.position.set(0.35, 3.05, 4.15);
    camera.lookAt(0, 0.18, 0);

    studioEnv = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.78,
      keyIntensity: 2.35,
      rimColor: 0xD8B77E,
      rimIntensity: 1.45,
      fillColor: 0x163022
    });

    const foodTex = await loadTextureAsync(THREE, figmaImg('meal-mam-com-viet.webp'));
    const slateTex = createGrainTexture(THREE, { base: '#141917', grain: '#222A25', lines: 36 });

    const buildProceduralPlatter = () => {
      const root = new THREE.Group();

      // Đĩa đá obsidian làm bệ mâm cơm
      const slateGeo = new THREE.CylinderGeometry(1.92, 1.98, 0.09, 64);
      const slateMat = new THREE.MeshStandardMaterial({
        color: 0x171D19,
        map: slateTex,
        roughness: 0.62,
        metalness: 0.12
      });
      const slate = new THREE.Mesh(slateGeo, slateMat);
      slate.position.y = -0.045;
      slate.receiveShadow = true;
      root.add(slate);

      // Chỉ viền vàng đồng mảnh ôm mép đá
      const rimRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.92, 0.012, 12, 96),
        new THREE.MeshStandardMaterial({ color: 0xD8B77E, metalness: 0.82, roughness: 0.28 })
      );
      rimRing.rotation.x = Math.PI / 2;
      rimRing.position.y = 0.005;
      root.add(rimRing);

      // Đĩa gốm chính ở trung tâm (LatheGeometry có chân đế & lòng trũng men gốm)
      const platterPoints = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.82, 0.0),
        new THREE.Vector2(1.18, 0.11),
        new THREE.Vector2(1.24, 0.22),
        new THREE.Vector2(1.2, 0.25),
        new THREE.Vector2(1.12, 0.16),
        new THREE.Vector2(0.0, 0.11)
      ];
      const platterGeo = new THREE.LatheGeometry(platterPoints, 64);
      const ceramicMat = new THREE.MeshPhysicalMaterial({
        color: 0x201E1A,
        roughness: 0.26,
        metalness: 0.04,
        clearcoat: 0.72,
        clearcoatRoughness: 0.18
      });
      const platter = new THREE.Mesh(platterGeo, ceramicMat);
      platter.castShadow = true;
      platter.receiveShadow = true;
      root.add(platter);

      // Bề mặt mâm cơm ảnh thật áp sâu trong lòng đĩa gốm
      const mealDiscGeo = new THREE.CircleGeometry(1.11, 64);
      const mealMat = new THREE.MeshStandardMaterial({
        map: foodTex,
        color: 0xFFFDF8,
        roughness: 0.54,
        metalness: 0.02
      });
      const mealDisc = new THREE.Mesh(mealDiscGeo, mealMat);
      mealDisc.rotation.x = -Math.PI / 2;
      mealDisc.position.y = 0.145;
      mealDisc.receiveShadow = true;
      root.add(mealDisc);

      // Hai bát phụ gốm thủ công tạo bố cục mâm cơm 3D đa lớp
      const sideSpecs = [
        { pos: [-1.28, 0.0, 0.64], scale: 0.42, color: 0x243028 },
        { pos: [1.32, 0.0, -0.58], scale: 0.36, color: 0x2C251E }
      ];
      const sidePts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.45, 0),
        new THREE.Vector2(0.86, 0.34),
        new THREE.Vector2(0.92, 0.62),
        new THREE.Vector2(0.84, 0.64),
        new THREE.Vector2(0.74, 0.35),
        new THREE.Vector2(0, 0.16)
      ];
      const sideGeo = new THREE.LatheGeometry(sidePts, 48);

      for (const s of sideSpecs) {
        const bowl = new THREE.Mesh(
          sideGeo,
          new THREE.MeshPhysicalMaterial({
            color: s.color,
            roughness: 0.28,
            clearcoat: 0.68,
            clearcoatRoughness: 0.2
          })
        );
        bowl.position.set(s.pos[0], s.pos[1], s.pos[2]);
        bowl.scale.setScalar(s.scale);
        bowl.castShadow = true;
        bowl.receiveShadow = true;
        root.add(bowl);
      }

      // Đôi đũa gỗ mun + gác đũa đồng thau tinh giản bên phải đĩa
      const restMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.055, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xD8B77E, metalness: 0.85, roughness: 0.26 })
      );
      restMesh.position.set(1.36, 0.03, 0.56);
      restMesh.castShadow = true;
      root.add(restMesh);

      const chopGeo = new THREE.CylinderGeometry(0.014, 0.022, 1.35, 16);
      const chopMat = new THREE.MeshStandardMaterial({ color: 0x2F2219, roughness: 0.42, metalness: 0.05 });
      for (let i = 0; i < 2; i++) {
        const chop = new THREE.Mesh(chopGeo, chopMat);
        chop.rotation.x = Math.PI / 2;
        chop.rotation.z = 0.08;
        chop.position.set(1.33 + i * 0.06, 0.072, 0.48);
        chop.castShadow = true;
        root.add(chop);
      }

      return root;
    };

    const { group } = await loadGlbOrFallback(
      stack,
      resolveModelSlotUrl('heroPlatter'),
      buildProceduralPlatter,
      { targetSize: MODEL_SLOTS.heroPlatter.targetSize }
    );
    scene.add(group);

    // Lớp hạt khói hơi nước ấm bằng Custom GLSL Shader
    const steamCount = 90;
    const positions = new Float32Array(steamCount * 3);
    const phases = new Float32Array(steamCount);
    const speeds = new Float32Array(steamCount);
    for (let i = 0; i < steamCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.15 + Math.random() * 0.95;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = Math.random() * 1.35;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.14 + Math.random() * 0.16;
    }

    const steamGeo = new THREE.BufferGeometry();
    steamGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    steamGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    steamGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    const steamUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    };

    const steamMat = new THREE.ShaderMaterial({
      uniforms: steamUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aPhase;
        attribute float aSpeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float cycle = fract((p.y + uTime * aSpeed) * 0.65);
          p.y = 0.22 + cycle * 1.45;
          p.x += sin(uTime * 0.8 + aPhase + cycle * 3.14) * 0.11;
          p.z += cos(uTime * 0.6 + aPhase + cycle * 2.5) * 0.08;
          vAlpha = sin(cycle * 3.14159265) * 0.24;
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (26.0 + cycle * 24.0) * uPixelRatio / max(1.0, -mvPos.z);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          float soft = smoothstep(0.5, 0.06, dist);
          gl_FragColor = vec4(0.95, 0.91, 0.82, soft * vAlpha);
        }
      `
    });
    const steamPoints = new THREE.Points(steamGeo, steamMat);
    scene.add(steamPoints);

    // Theo dõi con trỏ tạo parallax 3D mượt
    const targetPointer = { x: 0, y: 0 };
    const currentPointer = { x: 0, y: 0 };
    const onPointerMove = (e) => {
      const r = container.getBoundingClientRect();
      if (!r.width || !r.height) return;
      targetPointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      targetPointer.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      targetPointer.x = 0;
      targetPointer.y = 0;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });
    removePointer = () => {
      window.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
    };

    loopHandle = mountSceneLoop(container, renderer, camera, {
      onFrame(time, dt) {
        steamUniforms.uTime.value = time;
        currentPointer.x += (targetPointer.x - currentPointer.x) * Math.min(1, dt * 4.5);
        currentPointer.y += (targetPointer.y - currentPointer.y) * Math.min(1, dt * 4.5);

        group.rotation.y = Math.sin(time * 0.16) * 0.12 + currentPointer.x * 0.16;
        group.rotation.x = currentPointer.y * 0.06;
        camera.position.x = 0.35 + currentPointer.x * 0.24;
        camera.position.y = 3.05 - currentPointer.y * 0.14;
        camera.lookAt(0, 0.18, 0);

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
  removePointer?.();
  loopHandle?.dispose();
  disposeSceneGraph(scene, renderer, [studioEnv]);
  renderer = null;
  scene = null;
});
</script>

<style scoped>
.hero-webgl-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 100%;
}

.hero-webgl-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
