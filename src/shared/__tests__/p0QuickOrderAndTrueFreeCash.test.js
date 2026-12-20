import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  createOpsQuickSku,
  createQuickOrder,
  getOpsFunnelSummary,
  getOpsQuickSkus,
  getPublicQuickSkus,
  getQuickOrderStatus,
  patchOpsFintechConfig,
  patchOpsQuickSku,
  postOpsB2bDeposit,
  postOpsKitchenPayableSettle,
  trackFunnelStep
} from '../api/quickOrderApi.js';

describe('P0-2 & P0-3: Quick Order (<= 3 taps) & True Free Cash Ops UI', () => {
  afterEach(() => {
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
});
