import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { MODEL_SLOTS, resolveModelSlotUrl } from '../3d/modelRegistry.js';
import { canUseWebGL, loadGlbOrFallback } from '../3d/sceneCore.js';

const ROOT = resolve(process.cwd());
const readRoot = (p) => readFileSync(resolve(ROOT, p), 'utf8');

describe('3D WebGL Architecture, .glb Slots & ZMP Guardrails', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('MODEL_SLOTS khai báo đủ 4 cổng .glb mặc định tắt để không phát sinh 404 và hỗ trợ overrideUrl', () => {
    for (const key of ['heroPlatter', 'fiveDishTray', 'movaThermalBox', 'highlandTerrain']) {
      expect(MODEL_SLOTS[key]).toBeDefined();
      expect(MODEL_SLOTS[key].path).toMatch(/^\/models\/.+\.glb$/);
      expect(MODEL_SLOTS[key].targetSize).toBeGreaterThan(0);

      // Mặc định enabled: false -> trả về null để dùng procedural ngay
      expect(resolveModelSlotUrl(key)).toBeNull();
      // Khi có file .glb thật (override hoặc bật enabled)
      expect(resolveModelSlotUrl(key, MODEL_SLOTS[key].path)).toBe(MODEL_SLOTS[key].path);
    }
  });

  it('canUseWebGL() trả về false trong môi trường Node / ZMP / prefers-reduced-motion / thiếu WebGL', () => {
    // Node (không có document/window)
    expect(canUseWebGL()).toBe(false);

    // Giả lập trình duyệt + Zalo Mini App -> phải tắt WebGL
    vi.stubGlobal('window', {
      ZJSBridge: {},
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal('document', {
      createElement: () => ({ getContext: () => ({ getExtension: () => null }) }),
    });
    expect(canUseWebGL()).toBe(false);

    // Giả lập prefers-reduced-motion: reduce -> phải tắt WebGL
    vi.stubGlobal('window', {
      matchMedia: (q) => ({ matches: q.includes('prefers-reduced-motion') }),
    });
    expect(canUseWebGL()).toBe(false);

    // Giả lập Web chuẩn nhưng không khởi tạo được WebGL context
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal('document', {
      createElement: () => ({ getContext: () => null }),
    });
    expect(canUseWebGL()).toBe(false);

    // Giả lập Web chuẩn đủ WebGL context -> trả về true
    const loseContext = vi.fn();
    vi.stubGlobal('document', {
      createElement: () => ({
        getContext: () => ({
          getExtension: (ext) => (ext === 'WEBGL_lose_context' ? { loseContext } : null),
        }),
      }),
    });
    expect(canUseWebGL()).toBe(true);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });

  it('loadGlbOrFallback rơi sạch về mô hình procedural khi file .glb trả 404 hoặc SPA text/html fallback', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'text/html; charset=utf-8' },
    });
    vi.stubGlobal('fetch', fetchSpy);

    const buildProcedural = vi.fn(() => {
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 1));
      g.add(mesh);
      return g;
    });

    const out = await loadGlbOrFallback(
      { THREE, GLTFLoader: class {} },
      '/models/hero-mam-com.glb',
      buildProcedural,
      { targetSize: 3.0 },
    );

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(buildProcedural).toHaveBeenCalledTimes(1);
    expect(out.group).toBeInstanceOf(THREE.Group);
    expect(out.source).toBe('procedural');
  });

  it('Mọi stage 3D dùng cleanup dispose, slot registry và tách async chunk ngoài /plans & ops', () => {
    const stageFiles = [
      'src/components/store/HeroArtifact3D.vue',
      'src/components/store/FiveFlavorFlood3D.vue',
      'src/components/store/HighlandRoute3D.vue',
      'src/components/store/MovaBoxWebGL.vue',
    ];

    for (const rel of stageFiles) {
      const code = readRoot(rel);
      expect(code).toContain('MODEL_SLOTS');
      expect(code).toContain('resolveModelSlotUrl');
      expect(code).toContain('loadGlbOrFallback');
      expect(code).toContain('mountSceneLoop');
      expect(code).toContain('disposeSceneGraph');
      expect(code).toMatch(/on(Before)?Unmount/);
      expect(code).not.toMatch(/HelloFresh|Thổ nhưỡng|\bTerroir\b|Ngăn mát|Ngăn đông|Fresh Credit/i);
    }

    const homeView = readRoot('src/views/HomeView.vue');
    expect(homeView).not.toMatch(/^import\s+.*\s+from\s+['"]lenis['"]/m);
    expect(homeView).not.toMatch(/^import\s+.*\s+from\s+['"]gsap/m);
    expect(homeView).toContain('canUseWebGL');
    expect(homeView).toContain("import('lenis')");
    expect(homeView).toContain("import('gsap')");

    for (const host of [
      'src/components/store/HeroSection.vue',
      'src/components/store/MealPhilosophySection.vue',
      'src/components/store/HighlandStorySection.vue',
      'src/components/store/BoxInsideSection.vue',
    ]) {
      const code = readRoot(host);
      expect(code).toContain('defineAsyncComponent');
      expect(code).toContain('canUseWebGL');
    }

    const zmpBuildScript = readRoot('scripts/zmp-build.mjs');
    expect(zmpBuildScript).toContain("resolve(OUT_DIR, 'models')");
    expect(zmpBuildScript).toContain('rmSync');
  });
});
