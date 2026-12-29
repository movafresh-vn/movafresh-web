import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import { execSync } from 'child_process'

function buildId() {
  if (process.env.VITE_BUILD_ID) return process.env.VITE_BUILD_ID
  try { return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim() } catch { return 'local' }
}

/**
 * Plugin nhẹ dành riêng cho build Zalo Mini App (`--mode zmp`):
 * Loại bỏ hoàn toàn `three`, `gsap`, `lenis` và 4 component WebGL 3D khỏi gói `www/`
 * (ZMP đã tắt WebGL qua `canUseWebGL() -> false` và dùng giao diện tĩnh/CSS GPU ấm áp).
 * Build Web chuẩn (`npm run build`) không dùng plugin này.
 */
function zmpStripHeavy3dPlugin() {
  const STUB_MOD_PREFIX = '\0zmp-3d-noop:';
  const STUB_COMP_ID = '\0zmp-3d-comp-noop';
  const HEAVY_COMP_RE = /(?:^|\/)(?:HeroArtifact3D|FiveFlavorFlood3D|HighlandRoute3D|MovaBoxWebGL)\.vue$/;

  return {
    name: 'zmp-strip-heavy-3d',
    enforce: 'pre',
    resolveId(id) {
      if (
        id === 'three' ||
        id.startsWith('three/') ||
        id === 'gsap' ||
        id.startsWith('gsap/') ||
        id === 'lenis'
      ) {
        return `${STUB_MOD_PREFIX}${id}`;
      }
      if (HEAVY_COMP_RE.test(id)) {
        return STUB_COMP_ID;
      }
      return null;
    },
    load(id) {
      if (id === STUB_COMP_ID) {
        return 'export default { render: () => null };';
      }
      if (id.startsWith(STUB_MOD_PREFIX)) {
        return [
          'export const ScrollTrigger = { create: () => ({ kill() {} }), refresh() {}, update() {} };',
          'const noop = new Proxy(function () {}, { get: () => noop, apply: () => noop, construct: () => ({}) });',
          'export default { registerPlugin() {}, ticker: { add() {}, remove() {}, lagSmoothing() {} } };',
        ].join('\n');
      }
      return null;
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isZmp = mode === 'zmp' || process.env.VITE_ZALO_MINIAPP === 'true'
  return {
    define: { __BUILD_ID__: JSON.stringify(buildId()) },
    plugins: isZmp ? [zmpStripHeavy3dPlugin(), vue()] : [vue()],
    base: isZmp ? './' : '/',
    ...(isZmp
      ? {
          define: {
            __BUILD_ID__: JSON.stringify(buildId()),
            'import.meta.env.VITE_ZALO_MINIAPP': JSON.stringify('true')
          }
        }
      : {}),
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src')
      }
    },
    build: isZmp
      ? {
          outDir: 'www',
          cssCodeSplit: false,
          target: ['es2020', 'safari14'],
          rollupOptions: {
            input: {
              main: resolve(__dirname, 'index.html')
            },
            output: {
              entryFileNames: 'assets/[name]-[hash].module.js',
              chunkFileNames: 'assets/[name]-[hash].module.js',
              assetFileNames: 'assets/[name]-[hash][extname]'
            }
          }
        }
      : {
          rollupOptions: {
            // Hai app trong cùng repo: web khách (index.html) và app vận hành (ops.html)
            input: {
              main: resolve(__dirname, 'index.html'),
              ops: resolve(__dirname, 'ops.html')
            }
          }
        },
    test: {
      environment: 'node',
      include: ['src/shared/**/*.test.js'],
      // Ổn định trên Windows (lỗi 15/12: 9 ca timeout 5000ms + 2 worker
      // "Timeout calling onTaskUpdate" khi chạy song song mặc định, chạy
      // tuần tự thì chỉ còn 1 fail thật). Nguyên nhân đo được 15/12 tại
      // máy Muse: 71 file, collect+transform+prepare chiếm phần lớn
      // (collect ~47s cộng dồn, tests ~10s), ca chậm nhất thật là
      // i18nBilingual quét mọi .vue ~2,8s, ca thứ hai ~1,4s, còn lại
      // <0,5s. Mặc định Vitest mở worker theo số lõi: máy nhiều lõi +
      // quét đĩa/antivirus làm các worker tranh CPU, ca 2,8s bị đẩy qua
      // 5s và RPC onTaskUpdate hết hạn. Giới hạn 2 worker (đo tại máy
      // Muse: 33,7s so với 37,7s mặc định và 35,2s với 4 worker) giảm
      // tranh CPU mà không chậm hơn. testTimeout 15s ≈ 5 lần ca chậm
      // nhất đo được: đủ đệm cho máy Windows bận, vẫn bắt được test treo
      // thật (không nới lên 120s như lần chạy tuần tự chẩn đoán).
      pool: 'forks',
      maxWorkers: 2,
      minWorkers: 1,
      testTimeout: 15000,
      hookTimeout: 15000
    }
  }
})
