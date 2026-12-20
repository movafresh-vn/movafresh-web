import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CUSTOMER_ROUTES, fillPath } from '../api/routes';
import { DEV_ROUTES } from '../api/devApi';

// Cơ chế cũ giữ nguyên: đọc mã nguồn backend ở thư mục anh em
// ../movafresh-platform (trên Windows là clone platform cạnh clone web);
// không có thư mục đó thì các ca đối chiếu backend được skip, không bịa PASS.
const BACKEND = resolve(process.cwd(), '../movafresh-platform');
const have = existsSync(join(BACKEND, 'backend/src/routes'));

function routeFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? routeFiles(p) : p.endsWith('.ts') ? [p] : [];
  });
}

function scanDir(dir, prefix, out, skipOps = false) {
  for (const f of routeFiles(dir)) {
    if (skipOps && /[/\\]ops[/\\]/.test(f)) continue;
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/\br\.(get|post|put|patch|delete)\(\s*'([^']+)'/g)) {
      out.add(`${m[1].toUpperCase()} ${prefix}${m[2]}`);
    }
  }
}

/**
 * Mọi đường khai báo trong mã nguồn backend dạng r.get('/x') ... → "GET /x"
 * (đường nằm dưới /api/v2). Kiến trúc backend có HAI nơi khai báo đường
 * khách/dev dùng:
 * - backend/src/routes/*.ts gắn thẳng dưới /api/v2 (trừ routes/ops/* gắn
 *   dưới /ops, do w4Routes đối chiếu riêng);
 * - backend/src/dev/*.ts gắn dưới /api/v2/dev (dev/routes.ts khai
 *   r.post('/tracking/simulate') thành POST /dev/tracking/simulate).
 * Bộ quét cũ chỉ đọc routes/ nên báo thiếu simulateTracking dù endpoint
 * có thật ở dev/routes.ts (lỗi Windows 15/12).
 */
function backendRoutes() {
  const out = new Set();
  scanDir(join(BACKEND, 'backend/src/routes'), '', out, true);
  scanDir(join(BACKEND, 'backend/src/dev'), '/dev', out);
  return out;
}

/** Các dòng trong bảng đường gọi không có thật ở backend: ["tên: HTTP /đường"]. */
function missingRoutes(table, server) {
  return Object.entries(table)
    .filter(([, [method, path]]) => !server.has(`${method} ${path}`))
    .map(([name, [method, path]]) => `${name}: ${method} ${path}`);
}

const contractFlows = () => {
  const c = JSON.parse(readFileSync(join(BACKEND, 'docs/api-contract.json'), 'utf8'));
  return new Set(Object.values(c.flows).map((f) => f.endpoint).filter(Boolean).map((e) => e.replace(/^(\w+) \/api\/v2/, '$1 ')));
};

describe('W1-02: bảng đường gọi của app khách khớp backend và contract', () => {
  it('W1-02: fillPath thay tham số, mã hóa URL, thiếu tham số thì ném lỗi', () => {
    expect(fillPath('/lots/:code', { code: 'MOVA TRACE/1' })).toBe('/lots/MOVA%20TRACE%2F1');
    expect(fillPath('/subscription/weeks/:week_index/meals/:meal_index/options', { week_index: 2, meal_index: 1 })).toBe('/subscription/weeks/2/meals/1/options');
    expect(() => fillPath('/lots/:code', {})).toThrow('Thiếu tham số');
  });

  it('W1-02: mỗi dòng có HTTP hợp lệ và đường bắt đầu bằng /; không trùng tên', () => {
    for (const [name, [method, path]] of Object.entries(CUSTOMER_ROUTES)) {
      expect(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], name).toContain(method);
      expect(path.startsWith('/'), name).toBe(true);
    }
  });

  it.skipIf(!have)('W1-02: mọi đường khách + dev có thật trong mã nguồn backend (gồm dev/routes.ts)', () => {
    const server = backendRoutes();
    // simulateTracking nằm ở backend/src/dev/routes.ts, không phải routes/.
    expect(server.has('POST /dev/tracking/simulate')).toBe(true);
    expect(missingRoutes(CUSTOMER_ROUTES, server)).toEqual([]);
    // Rà luôn bảng dev (đồng hồ/job/seed/tiền giả/mẫu) cùng một bộ quét,
    // không để endpoint dev nào bị sót như simulateTracking.
    expect(missingRoutes(DEV_ROUTES, server)).toEqual([]);
  });

  it.skipIf(!have)('W1-02: bộ quét vẫn bắt được route thật sự không tồn tại (không nới test cho qua)', () => {
    const server = backendRoutes();
    expect(missingRoutes({ duongGia: ['POST', '/dev/khong-co-that-1512'] }, server))
      .toEqual(['duongGia: POST /dev/khong-co-that-1512']);
    expect(missingRoutes({ duongGia2: ['GET', '/khong-co-that-1512'] }, server))
      .toEqual(['duongGia2: GET /khong-co-that-1512']);
    // Sai HTTP của một đường có thật cũng bị bắt.
    expect(missingRoutes({ saiHttp: ['GET', '/dev/tracking/simulate'] }, server))
      .toEqual(['saiHttp: GET /dev/tracking/simulate']);
  });

  it.skipIf(!have)('W1-02: đường nào đã có flow trong api-contract.json thì cùng HTTP + đường dẫn', () => {
    const flows = contractFlows();
    const covered = ['getAccount', 'myWeeks', 'extraMealSuggestions', 'changeMeal', 'renewSubscription', 'previewSubscription', 'createSubscription', 'creditPacks', 'creditAccount', 'rewards', 'claimShare', 'saveProfile', 'pendingRatings', 'rateDish', 'captureLead', 'joinWaitlist', 'dishes', 'serviceAreas', 'deliveryOptions'];
    for (const name of covered) {
      const [method, path] = CUSTOMER_ROUTES[name];
      const norm = path.replace(/:([a-z_]+)/g, ':$1');
      const hit = [...flows].some((f) => f.split('?')[0] === `${method} ${norm}` || f.replace(/\{(\w+)\}/g, ':$1') === `${method} ${norm}`);
      expect(hit, `${name}: ${method} ${path} chưa có trong contract`).toBe(true);
    }
  });
});
