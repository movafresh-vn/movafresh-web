import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import {
  createOpsQuickSku,
  createQuickOrder,
  exportOpsQuickOrdersCsv,
  getOpsFunnelSummary,
  getOpsQuickOrders,
  getOpsQuickSkus,
  getPublicQuickSkus,
  getQuickOrderStatus,
  patchOpsFintechConfig,
  patchOpsQuickSku,
  postOpsB2bDeposit,
  postOpsKitchenPayableSettle,
  trackFunnelStep
} from '../api/quickOrderApi.js';
import { withBom } from '../../ops/download.js';
import { setLocale } from '../i18n';
import QuickOrderDrawer from '../../components/quick-order/QuickOrderDrawer.vue';

describe('P0-2 & P0-3: Quick Order (<= 3 taps) & True Free Cash Ops UI', () => {
  afterEach(() => {
    setLocale('vi');
    vi.restoreAllMocks();
  });

  it('HomeView mounts QuickOrderSection immediately below HeroSection', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/views/HomeView.vue'), 'utf8');
    expect(src).toMatch(/<HeroSection\s*\/>\s*<QuickOrderSection\s*\/>\s*<MealPhilosophySection\s*\/>/);
  });

  it('QuickOrderDrawer has unchecked-by-default consent checkbox and visibility-aware polling', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/components/quick-order/QuickOrderDrawer.vue'),
      'utf8'
    );
    expect(src).toContain('consent_accepted: false');
    expect(src).toContain('data-testid="qo-consent-checkbox"');
    expect(src).toContain('visibilitychange');
    expect(src).toContain('stopPolling()');
    expect(src).not.toMatch(/setInterval\s*\(/);
  });

  it('QuickOrderDrawer declares pollTimer/pollingActive before immediate watch (no TDZ ReferenceError)', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/components/quick-order/QuickOrderDrawer.vue'),
      'utf8'
    );
    const pollTimerIdx = src.indexOf('let pollTimer = null');
    const pollingActiveIdx = src.indexOf('let pollingActive = false');
    const watchIdx = src.indexOf('watch(');
    expect(pollTimerIdx).toBeGreaterThan(-1);
    expect(pollingActiveIdx).toBeGreaterThan(-1);
    expect(watchIdx).toBeGreaterThan(pollTimerIdx);
    expect(watchIdx).toBeGreaterThan(pollingActiveIdx);
  });

  it('QuickOrderSection tracks view_home and select_sku funnel events', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/components/quick-order/QuickOrderSection.vue'),
      'utf8'
    );
    expect(src).toContain("step: 'view_home'");
    expect(src).toContain("step: 'select_sku'");
  });

  it('PayosFintechView mounts TrueFreeCashCard and QuickOrderOpsPanel', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/ops/views/finance/PayosFintechView.vue'),
      'utf8'
    );
    expect(src).toContain('<TrueFreeCashCard');
    expect(src).toContain('<QuickOrderOpsPanel');
  });

  it('QuickOrderOpsPanel displays error banner instead of silently swallowing API failures', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/ops/components/QuickOrderOpsPanel.vue'),
      'utf8'
    );
    expect(src).toContain('data-testid="qo-ops-error"');
    expect(src).toContain('Promise.allSettled');
    expect(src).toContain('<QuickOrdersListPanel');
  });

  it('QuickOrdersListPanel provides summary counts, filters, Fail-Closed kitchen & reconcile CSV download buttons, and TDZ-safe declaration order', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/ops/components/QuickOrdersListPanel.vue'),
      'utf8'
    );
    expect(src).toContain('data-testid="qo-orders-summary"');
    expect(src).toContain('data-testid="qo-orders-table"');
    expect(src).toContain('data-testid="qo-export-kitchen-btn"');
    expect(src).toContain('data-testid="qo-export-reconcile-btn"');
    expect(src).toContain('data-testid="qo-orders-error"');
    expect(src).toContain('downloadText(');
    expect(src).toContain('withBom(');
    expect(src).not.toMatch(/setInterval\s*\(/);

    const scriptPart = src.match(/<script setup>([\s\S]*?)<\/script>/)?.[1] || '';
    const onMountedIdx = scriptPart.indexOf('onMounted(');
    const loadFnIdx = scriptPart.indexOf('async function loadOrders(');
    expect(loadFnIdx).toBeGreaterThan(-1);
    expect(onMountedIdx).toBeGreaterThan(loadFnIdx);
  });

  it('TrueFreeCashCard shows neutral empty state when ledger is empty and Kill-Switch only when depleted/negative/suspense', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/ops/components/TrueFreeCashCard.vue'),
      'utf8'
    );
    expect(src).toContain('data-testid="tfc-empty-state"');
    expect(src).toContain('Chưa phát sinh giao dịch trên Sổ cái — sẵn sàng ghi nhận đơn đầu tiên.');
    expect(src).toContain('data-testid="tfc-kill-switch"');
    expect(src).toContain('trueFreeCash.value < 0 || (bankCash.value > 0 && trueFreeCash.value === 0)');
    expect(src).toContain('patchOpsFintechConfig');
  });

  it('quickOrderApi calls REAL http.js module (no mock) without TypeError and hits correct URLs/methods/headers', async () => {
    const calls = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        calls.push({ url: String(url), method: init?.method, headers: init?.headers || {}, body: init?.body });
        return new Response(JSON.stringify({ status: 'success', data: { ok: true } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );

    await expect(getPublicQuickSkus()).resolves.toEqual({ ok: true });
    await expect(createQuickOrder({ sku_code: 'HERO_STD_2P' })).resolves.toEqual({ ok: true });
    await expect(getQuickOrderStatus('ord-123')).resolves.toEqual({ ok: true });
    await expect(trackFunnelStep({ step: 'view_home' })).resolves.toEqual({ ok: true });
    await expect(getOpsQuickSkus()).resolves.toEqual({ ok: true });
    await expect(createOpsQuickSku({ code: 'NEW_SKU' })).resolves.toEqual({ ok: true });
    await expect(patchOpsQuickSku('sku-1', { price_vnd: 900000 })).resolves.toEqual({ ok: true });
    await expect(getOpsFunnelSummary(7)).resolves.toEqual({ ok: true });
    await expect(patchOpsFintechConfig({ vat_reserve_rate_pct: 8 })).resolves.toEqual({ ok: true });
    await expect(postOpsB2bDeposit({ amount_vnd: 1000000 })).resolves.toEqual({ ok: true });
    await expect(postOpsKitchenPayableSettle({ amount_vnd: 500000 })).resolves.toEqual({ ok: true });

    expect(calls[0]).toMatchObject({ method: 'GET' });
    expect(calls[0].url).toContain('/api/v2/public/quick-skus');
    expect(calls[0].headers.Authorization).toBeUndefined();

    expect(calls[1]).toMatchObject({ method: 'POST' });
    expect(calls[1].url).toContain('/api/v2/quick-orders');
    expect(calls[1].headers['Idempotency-Key']).toBeTruthy();

    expect(calls[2]).toMatchObject({ method: 'GET' });
    expect(calls[2].url).toContain('/api/v2/quick-orders/ord-123/status');

    expect(calls[3]).toMatchObject({ method: 'POST' });
    expect(calls[3].url).toContain('/api/v2/analytics/funnel');

    expect(calls[4]).toMatchObject({ method: 'GET' });
    expect(calls[4].url).toContain('/api/v2/ops/quick-skus');

    expect(calls[5]).toMatchObject({ method: 'POST' });
    expect(calls[5].url).toContain('/api/v2/ops/quick-skus');

    expect(calls[6]).toMatchObject({ method: 'PATCH' });
    expect(calls[6].url).toContain('/api/v2/ops/quick-skus/sku-1');

    expect(calls[7]).toMatchObject({ method: 'GET' });
    expect(calls[7].url).toContain('/api/v2/ops/analytics/funnel?days=7');

    expect(calls[8]).toMatchObject({ method: 'PATCH' });
    expect(calls[8].url).toContain('/api/v2/ops/fintech/config');
    expect(calls[8].headers['Idempotency-Key']).toBeTruthy();

    expect(calls[9]).toMatchObject({ method: 'POST' });
    expect(calls[9].url).toContain('/api/v2/ops/fintech/b2b-deposit');

    expect(calls[10]).toMatchObject({ method: 'POST' });
    expect(calls[10].url).toContain('/api/v2/ops/fintech/kitchen-payable/settle');
  });

  it('getOpsQuickOrders and exportOpsQuickOrdersCsv call REAL http.js for JSON list and text/csv download', async () => {
    const calls = [];
    const csvPayload = '\uFEFFSTT,Mã đơn\r\n1,qo-1\r\n';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        const urlStr = String(url);
        calls.push({ url: urlStr, method: init?.method, headers: init?.headers || {} });
        if (urlStr.includes('/ops/quick-orders/export')) {
          return new Response(csvPayload, {
            status: 200,
            headers: {
              'Content-Type': 'text/csv; charset=utf-8',
              'X-Request-Id': 'req-csv-1'
            }
          });
        }
        return new Response(
          JSON.stringify({
            status: 'success',
            data: {
              counts: { total: 1, paid: 1, mismatch: 0, pending_payment: 0, cancelled: 0, expired: 0, paid_amount_vnd: 890000 },
              orders: [{ id: 'qo-1', status: 'paid' }]
            }
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      })
    );

    const listRes = await getOpsQuickOrders({ status: 'paid', delivery_date: '2026-12-24' });
    expect(listRes.counts.paid).toBe(1);
    expect(listRes.orders).toHaveLength(1);

    const csvRes = await exportOpsQuickOrdersCsv({ scope: 'kitchen', delivery_date: '2026-12-24' });
    // WHATWG Response.text() strips leading UTF-8 BOM; withBom() re-attaches it once for Excel
    expect(csvRes.text).toContain('STT,Mã đơn\r\n1,qo-1\r\n');
    expect(withBom(csvRes.text)).toBe(csvPayload);
    expect(csvRes.headers.get('X-Request-Id')).toBe('req-csv-1');

    expect(calls[0]).toMatchObject({ method: 'GET' });
    expect(calls[0].url).toContain('/api/v2/ops/quick-orders?status=paid&delivery_date=2026-12-24');

    expect(calls[1]).toMatchObject({ method: 'GET' });
    expect(calls[1].url).toContain('/api/v2/ops/quick-orders/export?scope=kitchen&delivery_date=2026-12-24');
  });

  it('QuickOrderDrawer renders bilingual VI/EN copy via SSR without leftover Vietnamese in EN mode', async () => {
    const sampleSku = {
      id: 'sku-test-1',
      code: 'HERO_STD_2P',
      name_vi: 'Set Tiêu Chuẩn 2 Người',
      name_en: 'Standard Set for 2',
      people_count: 2,
      servings_count: 6,
      price_vnd: 890000,
      next_delivery_dates: ['2026-12-24']
    };

    const renderDrawer = async () => {
      const app = createSSRApp(
        defineComponent({
          render() {
            return h(QuickOrderDrawer, { sku: sampleSku, initialProfile: {} });
          }
        })
      );
      return renderToString(app);
    };

    setLocale('vi');
    const viHtml = await renderDrawer();
    expect(viHtml).toContain('Đặt nhanh trong 3 chạm · VietQR');
    expect(viHtml).toContain('Set Tiêu Chuẩn 2 Người');
    expect(viHtml).toContain('890.000đ');
    expect(viHtml).toContain('Họ tên người nhận *');
    expect(viHtml).toContain('Thanh toán VietQR · 890.000đ');

    setLocale('en');
    const enHtml = await renderDrawer();
    expect(enHtml).toContain('3-Tap Quick Order · VietQR');
    expect(enHtml).toContain('Standard Set for 2');
    expect(enHtml).toContain('890,000₫');
    expect(enHtml).toContain('Recipient name *');
    expect(enHtml).toContain('Pay via VietQR · 890,000₫');
    expect(enHtml).not.toContain('Đặt nhanh');
    expect(enHtml).not.toContain('Họ tên người nhận');
    expect(enHtml).not.toContain('Set Tiêu Chuẩn');
  });

  it('QuickOrderSection uses useI18n and formatMoney with no hardcoded VI template strings', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/components/quick-order/QuickOrderSection.vue'),
      'utf8'
    );
    expect(src).toContain('useI18n');
    expect(src).toContain("t('home.quickOrder.");
    expect(src).toContain('formatMoney');
    expect(src).not.toContain('ĐẶT NHANH TRONG 3 CHẠM');
    expect(src).not.toContain('Chọn đặt nhanh');
    const templatePart = src.match(/<template>([\s\S]*?)<\/template>/)?.[1] || '';
    expect(templatePart).not.toContain('sku.name_vi');
  });

  it('QuickOrderOpsPanel exposes input for s.name_en and sends name_en in patchOpsQuickSku', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/ops/components/QuickOrderOpsPanel.vue'),
      'utf8'
    );
    expect(src).toContain('Tên hiển thị (EN)');
    expect(src).toContain('v-model="s.name_en"');
    expect(src).toMatch(/patchOpsQuickSku\([\s\S]*?name_en:\s*s\.name_en/);
  });
});
