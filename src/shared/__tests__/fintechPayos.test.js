import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createIntentPoller, parsePayosReturnParams } from '../domain/payosPolling.js';
import { resolvePlansEntry } from '../domain/plansEntry.js';
import { locale, setLocale, t } from '../i18n/index.js';
import viPayment from '../i18n/locales/vi/payment.js';
import enPayment from '../i18n/locales/en/payment.js';
import { encodeQr } from '../utils/qr.js';

const WEB_ROOT = resolve(process.cwd());

const FORBIDDEN_PATTERNS = [
  /ví\s+điện\s+tử/i,
  /e-?wallet/i,
  /digital\s+wallet/i,
  /\bwallet\b/i,
  /cash\s+on\s+delivery/i,
  /leave\s+at\s+door/i,
  /để\s+trước\s+cửa/i,
  /hellofresh/i,
  /(?<!Zero\s)(?<!zero\s)\bCOD\b/
];

describe('PayOS Zero-Trust Polling & Return URL Handling', () => {
  it('never trusts returnUrl query params as paid (always requires backend verification)', () => {
    const parsed = parsePayosReturnParams('?payos=return&status=PAID&code=00&intent_id=intent-123');
    expect(parsed.isReturn).toBe(true);
    expect(parsed.intentId).toBe('intent-123');
    expect(parsed.shouldVerifyWithBackend).toBe(true);
    expect(parsed.trustUrlAsPaid).toBe(false);
  });

  it('polls until backend returns paid, then stops and invokes onPaid exactly once', async () => {
    const statuses = ['pending', 'pending', 'paid'];
    let idx = 0;
    const onPaid = vi.fn();
    const onUpdate = vi.fn();

    const poller = createIntentPoller({
      fetchIntent: async () => ({ status: 'success', data: { id: 'i-1', status: statuses[idx++] || 'paid' } }),
      onUpdate,
      onPaid,
      intervalMs: 10
    });

    await poller.pollOnce();
    expect(onPaid).not.toHaveBeenCalled();

    await poller.pollOnce();
    expect(onPaid).not.toHaveBeenCalled();

    await poller.pollOnce();
    expect(onPaid).toHaveBeenCalledTimes(1);
    expect(poller.isActive()).toBe(false);
  });

  it('stops polling without firing onPaid when intent expires, cancels, or mismatches', async () => {
    for (const st of ['expired', 'cancelled', 'mismatch']) {
      const onPaid = vi.fn();
      const poller = createIntentPoller({
        fetchIntent: async () => ({ status: 'success', data: { id: 'i-2', status: st } }),
        onPaid,
        intervalMs: 10
      });
      poller.start();
      await poller.pollOnce();
      expect(onPaid).not.toHaveBeenCalled();
      expect(poller.isActive()).toBe(false);
    }
  });

  it('resolvePlansEntry preserves store.result and stays on step 3 when returning from PayOS checkout', async () => {
    const reset = vi.fn();
    const useSavedProfile = vi.fn(async () => true);
    const store = {
      result: { subscription_id: 'sub-payos-1', payment_method: 'bank_transfer_4w' },
      planId: 'plan-1',
      reset,
      reloadPlan: vi.fn(async () => true)
    };
    const mova = { loaded: true, isLoggedIn: true, account: { customer: { name: 'A' } }, refresh: vi.fn() };

    const decision = await resolvePlansEntry({
      routeQuery: { step: '3', payos: 'return', intent_id: 'intent-abc' },
      mova,
      store,
      useSavedProfile
    });

    expect(decision).toEqual({ step: 3, action: 'stay' });
    expect(reset).not.toHaveBeenCalled();
    expect(useSavedProfile).not.toHaveBeenCalled();
  });
});

describe('Bilingual i18n Parity (vi <-> en), Zero Forbidden Words & Scoped CSS Safety', () => {
  it('has 100% key parity between vi and en payment dictionaries and integrates with global useI18n', () => {
    const viKeys = Object.keys(viPayment).sort();
    const enKeys = Object.keys(enPayment).sort();
    expect(viKeys.length).toBeGreaterThan(20);
    expect(enKeys).toEqual(viKeys);

    setLocale('en');
    expect(locale.value).toBe('en');
    expect(t('payment.paidTitle')).toBe('Payment confirmed!');
    setLocale('vi');
    expect(t('payment.paidTitle')).toBe('Đã xác nhận thanh toán thành công!');
  });

  it('contains zero forbidden words across vi/en payment locales and new PayOS Vue components', () => {
    const targets = [
      ...Object.values(viPayment),
      ...Object.values(enPayment),
      readFileSync(resolve(WEB_ROOT, 'src/components/common/PayOsQrPanel.vue'), 'utf8'),
      readFileSync(resolve(WEB_ROOT, 'src/components/modals/TopupModal.vue'), 'utf8'),
      readFileSync(resolve(WEB_ROOT, 'src/ops/views/finance/PayosFintechView.vue'), 'utf8')
    ];

    for (const text of targets) {
      for (const re of FORBIDDEN_PATTERNS) {
        expect(re.test(text), `Matched forbidden pattern ${re}`).toBe(false);
      }
    }
  });

  it('TopupModal is unlocked with PayOS intent + store.refresh(), CheckoutPaymentSection/CreditTab wire PayOsQrPanel, and QrCode supports 240-byte EMVCo', () => {
    const topupSrc = readFileSync(resolve(WEB_ROOT, 'src/components/modals/TopupModal.vue'), 'utf8');
    const checkoutSrc = readFileSync(resolve(WEB_ROOT, 'src/components/plans/StepCheckout.vue'), 'utf8');
    const paySecSrc = readFileSync(resolve(WEB_ROOT, 'src/components/plans/checkout/CheckoutPaymentSection.vue'), 'utf8');
    const creditSrc = readFileSync(resolve(WEB_ROOT, 'src/components/dashboard/CreditTab.vue'), 'utf8');
    const opsSrc = readFileSync(resolve(WEB_ROOT, 'src/ops/views/finance/PayosFintechView.vue'), 'utf8');

    expect(topupSrc).toContain('createPaymentIntent');
    expect(topupSrc).toContain('PayOsQrPanel');
    expect(topupSrc).toContain("return_path: '/account?tab=credit'");
    expect(topupSrc).toContain('store.refresh()');
    expect(topupSrc).not.toContain('refreshAccount');
    expect(topupSrc).not.toContain('topup.notReady');

    const payosComposableSrc = readFileSync(resolve(WEB_ROOT, 'src/components/plans/checkout/useCheckoutPayos.js'), 'utf8');
    expect(checkoutSrc).toContain('useCheckoutPayos');
    expect(payosComposableSrc).toContain('account.refresh()');
    expect(payosComposableSrc).toContain('parsePayosReturnParams');
    expect(paySecSrc).toContain('PayOsQrPanel');

    expect(creditSrc).toContain('store.refresh()');
    expect(creditSrc).toContain('parsePayosReturnParams');
    expect(creditSrc).toContain('PayOsQrPanel');

    expect(opsSrc).toContain('smoke-webhook-proof');
    expect(opsSrc).toContain('smoke-journal-proof');
    expect(opsSrc).toContain('fintechConfirmWebhook');
    expect(opsSrc).toContain('fintechIssueEinvoices');
    expect(opsSrc).toContain('projected_cogs_and_logistics_14d_vnd');
    expect(opsSrc).toContain('recent_journals');

    const longEmvco = '00020101021238570010A000000727012700069704180113VQRQ0001234560208QRIBFTTA5303704540715000005802VN62290825MOVA FRESH GOI 4 TUAN 001' + '0'.repeat(110) + '6304ABCD';
    expect(longEmvco.length).toBeGreaterThan(220);
    const matrix = encodeQr(longEmvco, 'L');
    expect(matrix.size).toBeGreaterThan(0);
    const qrSrc = readFileSync(resolve(WEB_ROOT, 'src/components/common/QrCode.vue'), 'utf8');
    expect(qrSrc).toContain("encodeQr(props.value, 'L')");
  });

  it('uses zero :global(...) inside <style scoped> across all touched Vue components', () => {
    const files = [
      'src/components/common/PayOsQrPanel.vue',
      'src/components/modals/TopupModal.vue',
      'src/components/plans/StepCheckout.vue',
      'src/components/plans/checkout/CheckoutPaymentSection.vue',
      'src/components/dashboard/CreditTab.vue',
      'src/ops/views/finance/PayosFintechView.vue',
      'src/ops/views/finance/FinanceLayout.vue'
    ];
    for (const rel of files) {
      const src = readFileSync(resolve(WEB_ROOT, rel), 'utf8');
      const scopedMatch = src.match(/<style\s+scoped[^>]*>([\s\S]*?)<\/style>/gi) || [];
      for (const block of scopedMatch) {
        expect(block, `Found :global(...) in <style scoped> of ${rel}`).not.toMatch(/:global\s*\(/);
      }
    }
  });

  it('does not run unconditional background store.startPolling() in App.vue and cleans up timers on unmount', () => {
    const appSrc = readFileSync(resolve(WEB_ROOT, 'src/App.vue'), 'utf8');
    const dashSrc = readFileSync(resolve(WEB_ROOT, 'src/views/DashboardView.vue'), 'utf8');
    const creditSrc = readFileSync(resolve(WEB_ROOT, 'src/components/dashboard/CreditTab.vue'), 'utf8');
    const topupSrc = readFileSync(resolve(WEB_ROOT, 'src/components/modals/TopupModal.vue'), 'utf8');
    expect(appSrc).not.toMatch(/store\.startPolling\s*\(/);
    expect(dashSrc).toContain('visibilitychange'); // so du header refresh khi vao trang/quay lai tab (sua stale 14/12)
    expect(creditSrc).toMatch(/onUnmounted\s*\(/);
    expect(topupSrc).toMatch(/onUnmounted\s*\(/);
  });
});
