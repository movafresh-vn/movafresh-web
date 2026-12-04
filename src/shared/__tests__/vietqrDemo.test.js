import { describe, it, expect, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildVietQrPayload, crc16Ccitt } from '../utils/vietqr';
import { encodeQr } from '../utils/qr';
import { BUSINESS } from '../config/business';
import { useMovaStore } from '../../stores/useMovaStore';
import { api } from '../api';
import * as supabaseSvc from '../../services/supabase';

describe('VietQR EMVCo & Demo Resilience', () => {
  it('sinh chuỗi VietQR chuẩn EMVCo NAPAS 24/7 có CRC-16 hợp lệ và dựng được ma trận QR', () => {
    const bank = BUSINESS.finance.bank;
    const payload = buildVietQrPayload({
      bankBin: bank.bankBin,
      accountNo: bank.accountNo,
      amount: 1500000,
      addInfo: 'MOVA-KTU5FJ NAP123'
    });
    expect(payload.startsWith('000201010212')).toBe(true);
    expect(payload).toContain('A000000727');
    expect(payload).toContain(bank.bankBin);
    expect(payload).toContain(bank.accountNo);
    expect(payload).toContain('5303704');
    expect(payload).toContain('54071500000');
    expect(payload).toContain('5802VN');
    expect(payload).toContain('MOVA-KTU5FJ NAP123');

    const body = payload.slice(0, -4);
    const crc = payload.slice(-4);
    expect(crc).toBe(crc16Ccitt(body));

    const mat = encodeQr(payload, 'M');
    expect(mat.size).toBeGreaterThanOrEqual(21);
  });

  it('thông tin ngân hàng trên StepCheckout và StepDone thống nhất 1 nguồn từ BUSINESS.finance.bank', () => {
    const root = resolve(__dirname, '../..');
    const checkout = `${readFileSync(resolve(root, 'components/plans/StepCheckout.vue'), 'utf8')}\n${readFileSync(resolve(root, 'components/plans/checkout/CheckoutPaymentSection.vue'), 'utf8')}`;
    const done = readFileSync(resolve(root, 'components/plans/StepDone.vue'), 'utf8');

    expect(checkout).not.toContain('Techcombank');
    expect(checkout).toContain('BUSINESS.finance.bank');
    expect(done).toContain('BUSINESS.finance.bank');
  });

  it('không hiển thị QR hoặc tạo lệnh nạp khi thanh toán gói chưa sẵn sàng', () => {
    const topup = readFileSync(resolve(__dirname, '../../components/modals/TopupModal.vue'), 'utf8');
    const commonVi = readFileSync(resolve(__dirname, '../i18n/locales/vi/common.js'), 'utf8');
    expect(topup).toContain("t('topup.notReady')");
    expect(commonVi).toContain('Thanh toán Gói Suất ăn trả trước chưa sẵn sàng');
    expect(topup).not.toContain('VietQrSvg');
    expect(topup).not.toContain('api.customer.topUpCredit');
  });

  it('useMovaStore.refresh() không xóa trắng Dashboard khi gặp lỗi 5xx hoặc NETWORK_ERROR', async () => {
    setActivePinia(createPinia());
    const store = useMovaStore();
    store.account = { customer: { id: 'u1', name: 'Lan' }, subscriptions: [{ id: 's1' }] };
    store.notifications = [{ id: 'n1' }];

    vi.spyOn(supabaseSvc, 'getAccessToken').mockResolvedValue('tok-1');
    vi.spyOn(api.customer, 'getAccount').mockResolvedValueOnce({
      status: 'error',
      error: { status: 503, code: 'HTTP_ERROR', message: 'Render cold start' }
    });

    const ok503 = await store.refresh();
    expect(ok503).toBe(false);
    expect(store.account).not.toBeNull();
    expect(store.notifications).toHaveLength(1);

    vi.spyOn(api.customer, 'getAccount').mockRejectedValueOnce(new Error('NETWORK_ERROR'));
    const okNet = await store.refresh();
    expect(okNet).toBe(false);
    expect(store.account).not.toBeNull();

    vi.spyOn(api.customer, 'getAccount').mockResolvedValueOnce({
      status: 'error',
      error: { status: 401, code: 'UNAUTHORIZED', message: 'Expired' }
    });
    vi.spyOn(supabaseSvc, 'signOut').mockResolvedValue(undefined);
    const ok401 = await store.refresh();
    expect(ok401).toBe(false);
    expect(store.account).toBeNull();
  });
});
