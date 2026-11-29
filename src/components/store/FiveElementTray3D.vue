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

const vesselGroups = [];
const haloMaterials = [];
const cameraTarget = { x: 0, y: 0.18, z: 0 };
const cameraOrbit = { x: 0, y: 3.15, z: 4.95 };

function focusVessel(index, animate = true) {
  if (!camera || !vesselGroups.length) return;
  const activeGroup = vesselGroups[index];
  if (!activeGroup) return;

  const angle = activeGroup.userData.orbitAngle || 0;
  const targetCamX = Math.sin(angle) * 2.15;
  const targetCamZ = 4.35 + Math.cos(angle) * 1.15;
  const lookX = activeGroup.position.x * 0.42;
  const lookZ = activeGroup.position.z * 0.42;

  if (gsapModule && animate) {
    gsapModule.to(cameraOrbit, {
      x: targetCamX,
      y: 2.85,
      z: targetCamZ,
      duration: 0.85,
      ease: 'power3.out'
    });
    gsapModule.to(cameraTarget, {
      x: lookX,
      y: 0.24,
      z: lookZ,
      duration: 0.85,
      ease: 'power3.out'
    });
  } else {
    cameraOrbit.x = targetCamX;
    cameraOrbit.y = 2.85;
    cameraOrbit.z = targetCamZ;
    cameraTarget.x = lookX;
    cameraTarget.y = 0.24;
    cameraTarget.z = lookZ;
  }

  vesselGroups.forEach((grp, idx) => {
    const isSel = idx === index;
    const targetY = isSel ? 0.26 : 0.0;
    const targetScale = isSel ? 1.07 : 0.96;
    const haloOp = isSel ? 0.82 : 0.1;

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
    gsapModule = gsapRes.default || gsapRes;
    const { THREE, RoomEnvironment } = stack;
    const rect = container.getBoundingClientRect();

    renderer = createStudioRenderer(THREE, canvas, {
      width: rect.width || 680,
      height: rect.height || 520,
      exposure: 1.15
    });

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(34, (rect.width || 680) / (rect.height || 520), 0.1, 40);

    studioEnv = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.76,
      keyIntensity: 2.25,
      rimColor: 0xD8B77E,
      rimIntensity: 1.4,
      fillColor: 0x163022
    });

    // Tải 5 texture món thật từ public/images/figma/
    const textures = await Promise.all(props.vessels.map((v) => loadTextureAsync(THREE, v.image)));
    const walnutTex = createGrainTexture(THREE, { base: '#211711', grain: '#37261C', lines: 56 });

    const buildProceduralTray = () => {
      const root = new THREE.Group();

      // Khay gỗ óc chó tròn tối tiện viền mảnh
      const trayBase = new THREE.Mesh(
        new THREE.CylinderGeometry(2.38, 2.24, 0.1, 64),
        new THREE.MeshStandardMaterial({
          color: 0x2A1D15,
          map: walnutTex,
          roughness: 0.56,
          metalness: 0.06
        })
      );
      trayBase.position.y = -0.05;
      trayBase.receiveShadow = true;
      root.add(trayBase);

      const brassRim = new THREE.Mesh(
        new THREE.TorusGeometry(2.36, 0.016, 12, 96),
        new THREE.MeshStandardMaterial({ color: 0xD8B77E, metalness: 0.82, roughness: 0.26 })
      );
      brassRim.rotation.x = Math.PI / 2;
      brassRim.position.y = 0.01;
      root.add(brassRim);

      // Hình dáng LatheGeometry riêng cho từng vai trò trên mâm ngũ vị
      const shapeProfiles = {
        protein: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.42, 0),
          new THREE.Vector2(0.56, 0.18),
          new THREE.Vector2(0.54, 0.36),
          new THREE.Vector2(0.6, 0.4),
          new THREE.Vector2(0.49, 0.4),
          new THREE.Vector2(0.47, 0.24),
          new THREE.Vector2(0, 0.22)
        ],
        veg: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.5, 0),
          new THREE.Vector2(0.72, 0.11),
          new THREE.Vector2(0.75, 0.16),
          new THREE.Vector2(0.66, 0.16),
          new THREE.Vector2(0.48, 0.1),
          new THREE.Vector2(0, 0.09)
        ],
        soup: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.32, 0),
          new THREE.Vector2(0.56, 0.22),
          new THREE.Vector2(0.61, 0.44),
          new THREE.Vector2(0.56, 0.45),
          new THREE.Vector2(0.48, 0.24),
          new THREE.Vector2(0, 0.2)
        ],
        carb: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.26, 0),
          new THREE.Vector2(0.46, 0.18),
          new THREE.Vector2(0.52, 0.34),
          new THREE.Vector2(0.47, 0.35),
          new THREE.Vector2(0.38, 0.18),
          new THREE.Vector2(0, 0.14)
        ],
        dessert: [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.34, 0),
          new THREE.Vector2(0.48, 0.08),
          new THREE.Vector2(0.5, 0.12),
          new THREE.Vector2(0.44, 0.12),
          new THREE.Vector2(0.32, 0.07),
          new THREE.Vector2(0, 0.06)
        ]
      };

      const dishConfig = [
        { radius: 0.0, yFill: 0.24, fillR: 0.45, color: 0x38241C, angle: 0 }, // Niêu đạm ở trung tâm mâm
        { radius: 1.46, yFill: 0.115, fillR: 0.62, color: 0x1E2F26, angle: -0.9 },
        { radius: 1.44, yFill: 0.26, fillR: 0.48, color: 0x242622, angle: 0.65 },
        { radius: 1.42, yFill: 0.2, fillR: 0.41, color: 0x2E2A22, angle: 2.2 },
        { radius: 1.4, yFill: 0.085, fillR: 0.41, color: 0x1D1E1C, angle: -2.4 }
      ];

      props.vessels.forEach((v, idx) => {
        const grp = new THREE.Group();
        const cfg = dishConfig[idx];
        const x = cfg.radius === 0 ? 0 : Math.cos(cfg.angle) * cfg.radius;
        const z = cfg.radius === 0 ? 0 : Math.sin(cfg.angle) * cfg.radius;
        grp.position.set(x, 0.02, z);
        grp.userData = { partIndex: idx, orbitAngle: cfg.radius === 0 ? 0 : cfg.angle };

        const vesselGeo = new THREE.LatheGeometry(shapeProfiles[v.id] || shapeProfiles.veg, 48);
        const vesselMat = new THREE.MeshPhysicalMaterial({
          color: cfg.color,
          roughness: 0.28,
          metalness: 0.04,
          clearcoat: 0.7,
          clearcoatRoughness: 0.18
        });
        const vesselMesh = new THREE.Mesh(vesselGeo, vesselMat);
        vesselMesh.castShadow = true;
        vesselMesh.receiveShadow = true;
        vesselMesh.userData.partIndex = idx;
        grp.add(vesselMesh);

        // Mặt món ăn áp texture ảnh thật
        const foodDisc = new THREE.Mesh(
          new THREE.CircleGeometry(cfg.fillR, 48),
          new THREE.MeshStandardMaterial({
            map: textures[idx] || null,
            color: textures[idx] ? 0xFFFDF8 : 0x543F18,
            roughness: 0.5,
            metalness: 0.02
          })
        );
        foodDisc.rotation.x = -Math.PI / 2;
        foodDisc.position.y = cfg.yFill;
        foodDisc.userData.partIndex = idx;
        grp.add(foodDisc);

        // Vòng sáng vàng đồng dưới đáy mỗi bát
        const haloMat = new THREE.MeshBasicMaterial({
          color: 0xD8B77E,
          transparent: true,
          opacity: idx === props.modelValue ? 0.82 : 0.1,
          side: THREE.DoubleSide
        });
        haloMaterials.push(haloMat);
        const halo = new THREE.Mesh(new THREE.RingGeometry(cfg.fillR + 0.06, cfg.fillR + 0.11, 48), haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.008;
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
    scene.add(group);

    // Nếu nạp từ file .glb, gán map partIndex cho các con để Raycaster vẫn click chọn được
    if (!vesselGroups.length) {
      let i = 0;
      group.traverse((child) => {
        if (child.isMesh && i < props.vessels.length) {
          child.userData.partIndex = i++;
        }
      });
    }

    focusVessel(props.modelValue, false);

    // Raycaster 2 chiều (hover + click trực tiếp vào bát 3D)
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
          group.rotation.y = Math.sin(time * 0.14) * 0.08;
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
  min-height: 440px;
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
    min-height: 320px;
  }
}
</style>
