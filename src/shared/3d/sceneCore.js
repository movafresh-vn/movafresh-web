import { isZaloMiniApp } from '../../services/zaloMiniApp';

/**
 * Kiểm tra an toàn điều kiện chạy WebGL:
 * - Bị vô hiệu trên Zalo Mini App (`isZaloMiniApp()`), chế độ giảm chuyển động (`prefers-reduced-motion: reduce`),
 *   hoặc môi trường không hỗ trợ WebGL context.
 */
export function canUseWebGL() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (isZaloMiniApp()) return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return false;

  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** Tải động Three.js và addon chuẩn (chỉ nạp chunk khi trang chủ WebGL chạy). */
export async function loadThreeStack() {
  const [THREE, { RoomEnvironment }, { GLTFLoader }] = await Promise.all([
    import('three'),
    import('three/examples/jsm/environments/RoomEnvironment.js'),
    import('three/examples/jsm/loaders/GLTFLoader.js')
  ]);
  return { THREE, RoomEnvironment, GLTFLoader };
}

const RENDERER_CLEANUPS = new WeakMap();

/** Khởi tạo WebGLRenderer chuẩn điện ảnh ACES Filmic, khóa DPR <= 2. */
export function createStudioRenderer(THREE, canvas, { width, height, exposure = 1.15, onContextLost } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(Math.max(1, width || 300), Math.max(1, height || 300), false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  if (canvas?.addEventListener) {
    const handleContextLost = (event) => {
      event?.preventDefault?.();
      onContextLost?.(event);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    RENDERER_CLEANUPS.set(renderer, () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost, false);
    });
  }

  return renderer;
}

/**
 * Thiết lập môi trường phản chiếu PBR bằng RoomEnvironment + 3 nguồn sáng ẩm thực ấm sâu.
 * Gốm sứ có ánh men, gỗ có độ bóng mờ, kim loại/xốt có điểm phản chiếu chân thực.
 */
export function setupStudioEnvironment(
  THREE,
  RoomEnvironment,
  renderer,
  scene,
  {
    envIntensity = 0.72,
    keyIntensity = 2.25,
    keyColor = 0xFFE8C8,
    rimColor = 0xF89122,
    rimIntensity = 1.35,
    fillColor = 0x543F18,
    hemiSkyColor = 0xF9F7EC,
    bottomColor = 0xF89122,
    bottomIntensity = 0.45
  } = {}
) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  pmrem.dispose();

  scene.environment = envTarget.texture;
  scene.environmentIntensity = envIntensity;

  const hemi = new THREE.HemisphereLight(hemiSkyColor, fillColor, 0.68);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(keyColor, keyIntensity);
  keyLight.position.set(3.8, 5.4, 3.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 20;
  keyLight.shadow.camera.left = -4;
  keyLight.shadow.camera.right = 4;
  keyLight.shadow.camera.top = 4;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(rimColor, rimIntensity);
  rimLight.position.set(-4.2, 3.2, -3.5);
  scene.add(rimLight);

  const bottomWarm = new THREE.PointLight(bottomColor, bottomIntensity, 9, 2);
  bottomWarm.position.set(0, -1.5, 2.2);
  scene.add(bottomWarm);

  return {
    envTarget,
    keyLight,
    rimLight,
    dispose() {
      envTarget.dispose();
    }
  };
}

/**
 * Cổng cắm model .glb: kiểm tra an toàn file thực tế (tránh SPA HTML fallback gây 404/parse error),
 * tự căn giữa bounding box và chuẩn hóa kích thước, nếu chưa có trả về buildProceduralFn().
 */
export async function loadGlbOrFallback(
  { THREE, GLTFLoader },
  url,
  buildProceduralFn,
  { targetSize = 3.0 } = {}
) {
  if (!url) {
    return { group: buildProceduralFn(), source: 'procedural' };
  }

  try {
    const headResp = await fetch(url, { method: 'HEAD' });
    const ct = String(headResp.headers.get('content-type') || '').toLowerCase();
    if (!headResp.ok || ct.includes('text/html')) {
      return { group: buildProceduralFn(), source: 'procedural' };
    }

    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url);
    const root = gltf.scene || gltf.scenes?.[0];
    if (!root) {
      return { group: buildProceduralFn(), source: 'procedural' };
    }

    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = targetSize / maxDim;
    root.scale.setScalar(scale);

    // Đặt tâm XZ về 0 và đáy đứng trên y = 0
    const scaledBox = new THREE.Box3().setFromObject(root);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    root.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    return { group: root, source: 'glb' };
  } catch {
    return { group: buildProceduralFn(), source: 'procedural' };
  }
}

/** Nạp ảnh WebP/PNG từ public/ thành Texture Three.js chuẩn màu sRGB. */
export async function loadTextureAsync(THREE, url) {
  return new Promise((resolve) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      () => resolve(null)
    );
  });
}

/** Tạo vật liệu bề mặt gỗ óc chó / đá tối mịn bằng CanvasTexture 2D (nhẹ GPU). */
export function createGrainTexture(THREE, { base = '#201611', grain = '#322219', size = 256, lines = 48 } = {}) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < lines; i++) {
    const y = (i / lines) * size;
    ctx.strokeStyle = grain;
    ctx.globalAlpha = 0.14 + (i % 5) * 0.04;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.33, y + Math.sin(i) * 6, size * 0.66, y - Math.cos(i) * 6, size, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Quản lý vòng lặp rAF theo viewport (IntersectionObserver), Tab visibility, ResizeObserver và cleanup triệt để. */
export function mountSceneLoop(containerEl, renderer, camera, { onFrame, onResize } = {}) {
  let rafId = 0;
  let visible = true;
  let pageActive = !document.hidden;
  let disposed = false;

  const updateSize = () => {
    if (disposed || !containerEl) return;
    const rect = containerEl.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    onResize?.(w, h);
  };

  let lastTime = performance.now();
  const loop = (now) => {
    rafId = 0;
    if (disposed || !visible || !pageActive) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    onFrame?.(now / 1000, dt);
    rafId = window.requestAnimationFrame(loop);
  };

  const ensureRunning = () => {
    if (!disposed && visible && pageActive && !rafId) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(loop);
    }
  };

  const stopLoop = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const io =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            visible = Boolean(entries.some((e) => e.isIntersecting));
            if (visible) ensureRunning();
            else stopLoop();
          },
          { threshold: 0.02 }
        )
      : null;

  const ro =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => updateSize())
      : null;

  const onVis = () => {
    pageActive = !document.hidden;
    if (pageActive) ensureRunning();
    else stopLoop();
  };

  if (io && containerEl) io.observe(containerEl);
  if (ro && containerEl) ro.observe(containerEl);
  document.addEventListener('visibilitychange', onVis);
  updateSize();
  ensureRunning();

  return {
    renderOnce() {
      if (!disposed) onFrame?.(performance.now() / 1000, 0.016);
    },
    dispose() {
      disposed = true;
      stopLoop();
      io?.disconnect();
      ro?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    }
  };
}

/** Giải phóng sạch toàn bộ Geometry, Material, Texture, Listener và Renderer khi unmount. */
export function disposeSceneGraph(scene, renderer, extraDisposables = []) {
  scene?.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose?.();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        for (const key of [
          'map',
          'roughnessMap',
          'metalnessMap',
          'normalMap',
          'alphaMap',
          'emissiveMap',
          'aoMap',
          'bumpMap',
          'specularMap',
          'lightMap',
          'displacementMap',
          'envMap'
        ]) {
          if (m[key] && typeof m[key].dispose === 'function') m[key].dispose();
        }
        m.dispose?.();
      }
    }
  });
  if (scene?.environment && typeof scene.environment.dispose === 'function') {
    scene.environment.dispose();
  }
  for (const d of extraDisposables) {
    d?.dispose?.();
  }
  if (renderer) {
    const cleanupListener = RENDERER_CLEANUPS.get(renderer);
    if (cleanupListener) {
      cleanupListener();
      RENDERER_CLEANUPS.delete(renderer);
    }
    renderer.dispose?.();
  }
}
