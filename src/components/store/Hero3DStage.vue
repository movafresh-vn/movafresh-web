<template>
  <div ref="containerRef" class="hero-webgl-wrap">
    <canvas ref="canvasRef" class="hero-webgl-canvas" aria-hidden="true" />
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { MODEL_SLOTS, resolveModelSlotUrl } from '../../shared/3d/modelRegistry';
import {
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
let isUnmounted = false;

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

    renderer = createStudioRenderer(THREE, canvas, {
      width: rect.width || 720,
      height: rect.height || 540,
      exposure: 1.08
    });

    scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      30,
      Math.max(1, rect.width || 720) / Math.max(1, rect.height || 540),
      0.1,
      30
    );
    camera.position.set(0, 0.02, 5.15);
    camera.lookAt(0, 0, 0);

    studioEnv = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.72,
      keyIntensity: 2.0,
      rimColor: 0xD8B77E,
      rimIntensity: 1.25,
      fillColor: 0x163022
    });

    const foodTex = await loadTextureAsync(THREE, figmaImg('meal-mam-com-viet.webp'));
    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [studioEnv]);
      return;
    }

    if (foodTex) {
      foodTex.wrapS = THREE.ClampToEdgeWrapping;
      foodTex.wrapT = THREE.ClampToEdgeWrapping;
    }

    const imgW = foodTex?.image?.width || 960;
    const imgH = foodTex?.image?.height || 720;
    const aspect = imgW / Math.max(1, imgH);
    const planeH = 2.48;
    const planeW = planeH * aspect;

    const cinemaUniforms = {
      uTexture: { value: foodTex },
      uHasTex: { value: foodTex ? 1.0 : 0.0 },
      uPointer: { value: new THREE.Vector2(0.06, 0.08) },
      uTime: { value: 0 },
      uHoverStrength: { value: 0.0 }
    };

    const steamUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    };

    const buildCinemaStage = () => {
      const root = new THREE.Group();

      // Mặt phẳng ảnh ẩm thực hơi uốn cong nhẹ tạo chiều sâu không gian khi parallax
      const planeGeo = new THREE.PlaneGeometry(planeW, planeH, 32, 24);
      const posAttr = planeGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i += 1) {
        const vx = posAttr.getX(i) / (planeW * 0.5);
        const vy = posAttr.getY(i) / (planeH * 0.5);
        const arch = (1.0 - Math.min(1.0, (vx * vx * 0.45 + vy * vy * 0.35))) * 0.085;
        posAttr.setZ(i, arch);
      }
      planeGeo.computeVertexNormals();

      const cinemaMat = new THREE.ShaderMaterial({
        uniforms: cinemaUniforms,
        transparent: true,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormalView;
          void main() {
            vUv = uv;
            vNormalView = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uTexture;
          uniform float uHasTex;
          uniform vec2 uPointer;
          uniform float uTime;
          uniform float uHoverStrength;
          varying vec2 vUv;
          varying vec3 vNormalView;

          float sdRoundedBox(vec2 p, vec2 b, float r) {
            vec2 q = abs(p) - b + r;
            return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
          }

          void main() {
            vec3 texCol = uHasTex > 0.5
              ? texture2D(uTexture, vUv).rgb
              : vec3(0.14, 0.16, 0.13);

            // Chuyển tọa độ về [-1, 1] giữ tỷ lệ bo góc & vignette mượt
            vec2 centered = (vUv - 0.5) * 2.0;

            // Nguồn sáng studio ấm di chuyển mượt theo vị trí chuột
            vec2 spotCenter = vec2(0.04, 0.06) + uPointer * vec2(0.45, -0.38);
            float spotDist = length((centered - spotCenter) * vec2(0.9, 1.15));
            float spotlight = exp(-spotDist * spotDist * 2.2) * (0.14 + 0.12 * uHoverStrength);

            // Specular ánh gốm và độ bóng nước xốt dịu theo góc nghiêng mặt cong
            vec3 lightDir = normalize(vec3(uPointer.x * 0.65, -uPointer.y * 0.55 + 0.35, 1.0));
            vec3 viewDir = vec3(0.0, 0.0, 1.0);
            vec3 halfVec = normalize(lightDir + viewDir);
            float spec = pow(max(dot(vNormalView, halfVec), 0.0), 22.0) * (0.045 + 0.045 * uHoverStrength);

            // Đẩy nhẹ sắc ấm và giữ vùng tối sâu
            vec3 warmTint = vec3(1.0, 0.91, 0.78);
            vec3 litCol = texCol * (0.96 + spotlight * 1.38) + warmTint * (spotlight * 0.16 + spec);

            // Hòa tan viền mượt 2 tầng dạng super-ellipse + radial vào nền #0A0E0C (0 viền hộp)
            vec2 se = abs(centered) / vec2(0.92, 0.90);
            float superDist = pow(pow(se.x, 3.0) + pow(se.y, 3.0), 1.0 / 3.0);
            float outerFeather = 1.0 - smoothstep(0.56, 0.96, superDist);
            float radialVig = 1.0 - smoothstep(0.46, 1.02, length(centered * vec2(0.84, 0.88)));
            float blendFactor = clamp(outerFeather * (0.28 + 0.72 * radialVig), 0.0, 1.0);

            vec3 bgObsidian = vec3(0.039, 0.055, 0.047);
            vec3 finalCol = mix(bgObsidian, litCol, blendFactor);

            gl_FragColor = vec4(finalCol, outerFeather);
          }
        `
      });

      const cinemaPlane = new THREE.Mesh(planeGeo, cinemaMat);
      root.add(cinemaPlane);

      // Hai luồng hơi ấm mỏng (Volumetric-feel Steam Shader) bay chậm từ niêu thịt kho & bát canh nóng
      const steamCenters = [
        { x: -0.06, y: -0.06, spread: 0.34 }, // Niêu ba rọi kho trung tâm
        { x: planeW * 0.25, y: planeH * 0.14, spread: 0.26 } // Bát canh nóng góc trên phải
      ];
      const wispsPerPot = 20;
      const totalWisps = wispsPerPot * steamCenters.length;
      const wispPos = new Float32Array(totalWisps * 3);
      const wispSeeds = new Float32Array(totalWisps);
      const wispSpeeds = new Float32Array(totalWisps);
      const wispOrigins = new Float32Array(totalWisps * 3);

      let ptr = 0;
      for (const c of steamCenters) {
        for (let i = 0; i < wispsPerPot; i += 1) {
          const ang = (i / wispsPerPot) * Math.PI * 2 + Math.random() * 0.5;
          const r = Math.random() * c.spread;
          const ox = c.x + Math.cos(ang) * r * 0.9;
          const oy = c.y + Math.sin(ang) * r * 0.55;
          const oz = 0.13 + Math.random() * 0.06;
          wispPos[ptr * 3] = ox;
          wispPos[ptr * 3 + 1] = oy;
          wispPos[ptr * 3 + 2] = oz;
          wispOrigins[ptr * 3] = ox;
          wispOrigins[ptr * 3 + 1] = oy;
          wispOrigins[ptr * 3 + 2] = oz;
          wispSeeds[ptr] = Math.random() * Math.PI * 2;
          wispSpeeds[ptr] = 0.09 + Math.random() * 0.08;
          ptr += 1;
        }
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
        blending: THREE.AdditiveBlending,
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
            p.x += sin(uTime * 0.55 + aSeed + cycle * 3.1415) * (0.04 + cycle * 0.08);
            p.z += cycle * 0.12 + cos(uTime * 0.45 + aSeed) * 0.03;

            // Fade êm ở chân bát và tan dần lên cao
            float envelope = sin(cycle * 3.14159265);
            vAlpha = envelope * envelope * 0.085;
            vSeed = aSeed;

            vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = (64.0 + cycle * 58.0) * uPixelRatio / max(1.0, -mvPos.z);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vAlpha;
          varying float vSeed;

          void main() {
            vec2 uv = gl_PointCoord - vec2(0.5);
            // Làm nhòe kiểu dải khói mềm lệch tâm nhẹ, không thành chấm tròn cứng
            float ang = vSeed;
            mat2 rot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
            vec2 warped = rot * uv * vec2(1.25, 0.82);
            float dist = length(warped);
            float plume = exp(-dist * dist * 16.0);
            float edge = smoothstep(0.5, 0.08, length(uv));
            gl_FragColor = vec4(0.96, 0.92, 0.84, plume * edge * vAlpha);
          }
        `
      });

      const steamPoints = new THREE.Points(steamGeo, steamMat);
      root.add(steamPoints);

      return root;
    };

    const { group, source } = await loadGlbOrFallback(
      stack,
      resolveModelSlotUrl('heroPlatter'),
      buildCinemaStage,
      { targetSize: MODEL_SLOTS.heroPlatter.targetSize }
    );
    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [studioEnv]);
      return;
    }

    scene.add(group);

    // Con trỏ chuột điều khiển parallax & spotlight mượt
    const targetPointer = { x: 0.06, y: 0.08 };
    const currentPointer = { x: 0.06, y: 0.08 };
    let targetHover = 0;
    let currentHover = 0;

    const onPointerMove = (e) => {
      const r = container.getBoundingClientRect();
      if (!r.width || !r.height) return;
      targetPointer.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      targetPointer.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      targetHover = 1;
    };
    const onPointerLeave = () => {
      targetPointer.x = 0.06;
      targetPointer.y = 0.08;
      targetHover = 0;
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
        cinemaUniforms.uTime.value = time;

        const lerp = Math.min(1, dt * 5.0);
        currentPointer.x += (targetPointer.x - currentPointer.x) * lerp;
        currentPointer.y += (targetPointer.y - currentPointer.y) * lerp;
        currentHover += (targetHover - currentHover) * lerp;

        cinemaUniforms.uPointer.value.set(currentPointer.x, currentPointer.y);
        cinemaUniforms.uHoverStrength.value = currentHover;

        const idleBreath = Math.sin(time * 0.45) * 0.018;
        if (source === 'glb') {
          group.rotation.y = Math.sin(time * 0.18) * 0.14 + currentPointer.x * 0.18;
          group.rotation.x = currentPointer.y * 0.08;
        } else {
          group.rotation.y = currentPointer.x * 0.085 + idleBreath;
          group.rotation.x = currentPointer.y * 0.055;
        }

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
