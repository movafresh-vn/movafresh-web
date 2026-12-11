import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { read } from './helpers/asyncScan';
import { parse } from '@vue/compiler-dom';

const cust = vi.hoisted(() => ({ availableSlots: vi.fn(), previewSubscription: vi.fn(), createSubscription: vi.fn(), topUpCredit: vi.fn(), reset: vi.fn() }));
vi.mock('../api', () => ({ api: { customer: cust } }));

import { usePlanFlowStore } from '../../stores/usePlanFlowStore';
import { adaptCreated, adaptPreview, buildSubscriptionBody, DEFAULT_INSTRUCTION, INSTRUCTION_MODES, normalizeInstruction, payTodayInfo, pickPacks } from '../api/adapters/checkout';

const PACKS = [
  { pack_id: 'standard_4w', label: 'Gói 4 tuần', pay_vnd: 1_500_000, bonus_vnd: 150_000, credit_received_vnd: 1_650_000 },
  { pack_id: 'family_4w', label: 'Gói gia đình', pay_vnd: 2_800_000, bonus_vnd: 300_000, credit_received_vnd: 3_100_000 },
  { pack_id: 'nutrition_13w', label: 'Gói 13 tuần', pay_vnd: 6_000_000, bonus_vnd: 900_000, credit_received_vnd: 6_900_000 }
];
const raw = (over = {}) => ({
  duration_weeks: 4, total_order_amount_vnd: 4_000_000, total_discount_vnd: 400_000, referral: { referee_bonus_vnd: 100_000 },
  weeks: [1, 2, 3, 4].map((i) => ({ week_index: i, delivery_date: `2026-12-${String(i * 7 - 6).padStart(2, '0')}`, charge_at: `2026-11-2${i}T00:00:00Z`, cutoff_at: `2026-11-3${i - 1}T01:00:00Z`, amount_vnd: 1_000_000, discount_vnd: 100_000, pay_vnd: 900_000 })),
  slot_full: false, full_dates: [], ...over
});

beforeEach(() => {
  setActivePinia(createPinia());
  for (const f of Object.values(cust)) f.mockReset();
});

describe('W2-05: số tiền ở bước thanh toán do máy chủ tính', () => {
  it('phí máy chủ tính vào tổng chuyển khoản và tuần đầu, không cộng vào giá mua gói Fresh Credit', () => {
    const weeks = raw().weeks.map((w) => ({ ...w, delivery_fee_vnd: 35000, pay_vnd: w.pay_vnd + 35000 }));
    const v = adaptPreview(raw({ weeks, week1_payable_vnd: 935000, delivery_fee_per_week_vnd: 35000, total_delivery_fee_vnd: 140000 }), { perWeek: 1, packs: PACKS, balanceVnd: 0 });
    expect(v.bank_transfer_4w.pay_vnd).toBe(3740000);
    expect(v.card.charge_now_vnd).toBe(935000);
    expect(payTodayInfo(v, 'fresh_credit', { packPayVnd: 1500000 }).amount_vnd).toBe(1500000);
    const created = adaptCreated({
      cycle_weeks: weeks.map((w) => ({ ...w, amount_vnd: 1000000 })),
      total_order_amount_vnd: 4000000, charged_from_fresh_credit_vnd: 0,
      credit_balance: { real_vnd: 0, promo_vnd: 0 },
      next_delivery: { date: weeks[0].delivery_date, slot: 'x', dish_change_deadline: weeks[0].cutoff_at }
    }, { paymentMethod: 'bank_transfer_4w' });
    expect(created.paid_now_vnd).toBe(v.bank_transfer_4w.pay_vnd);
    expect(created.cycle_weeks.map((w) => w.amount_vnd)).toEqual([935000, 935000, 935000, 935000]);
  });

  it('hai lần giao mỗi tuần: tổng chuyển khoản cộng phí của cả tám lần giao', () => {
    const weeks = [...raw().weeks, ...raw().weeks].map((w, i) => ({ ...w, week_index: i + 1, delivery_fee_vnd: 35000, pay_vnd: 935000 }));
    const v = adaptPreview(raw({ weeks, week1_payable_vnd: 935000, delivery_fee_per_week_vnd: 70000, total_delivery_fee_vnd: 280000 }), { perWeek: 2, packs: PACKS, balanceVnd: 0 });
    expect(v.bank_transfer_4w.pay_vnd).toBe(7480000);
    const created = adaptCreated({
      cycle_weeks: weeks, total_order_amount_vnd: 8000000, charged_from_fresh_credit_vnd: 0,
      credit_balance: { real_vnd: 0, promo_vnd: 0 },
      next_delivery: { date: weeks[0].delivery_date, slot: 'x', dish_change_deadline: weeks[0].cutoff_at }
    }, { paymentMethod: 'bank_transfer_4w', perWeek: 2 });
    expect(created.paid_now_vnd).toBe(v.bank_transfer_4w.pay_vnd);
  });

  it('W2-05: chuyển khoản trọn gói, thẻ tuần đầu, ưu đãi lấy đúng số máy chủ trả', () => {
    const v = adaptPreview(raw(), { perWeek: 1, packs: PACKS, balanceVnd: 0 });
    expect(v.bank_transfer_4w.pay_vnd).toBe(3_600_000);
    expect(v.card.charge_now_vnd).toBe(900_000);
    expect(v.card.charges).toHaveLength(4);
    expect(v.package_value_vnd).toBe(4_000_000);
    expect(v.gift_total_vnd).toBe(400_000);
    expect(v.referral.referee_bonus_vnd).toBe(100_000);
    expect(v.cycle_weeks.map((w) => w.amount_vnd)).toEqual([900_000, 900_000, 900_000, 900_000]);
  });

  it('W2-05: Fresh Credit: chọn gói nhỏ nhất đủ phần còn thiếu; đủ số dư thì không phải mua; gói lớn hơn là lựa chọn thêm', () => {
    const need = adaptPreview(raw({ week1_payable_vnd: 3_600_000 }), { perWeek: 1, packs: PACKS, balanceVnd: 0 }).fresh_credit;
    // Gói 4 tuần (1,65 triệu) và gói gia đình (3,1 triệu) nhận được ít hơn 3,6 triệu cần có: gói đủ nhỏ nhất là gói 13 tuần
    expect(need).toMatchObject({ covered: false, need_vnd: 3_600_000, pack_id: 'nutrition_13w', pay_vnd: 6_000_000, credit_received_vnd: 6_900_000 });
    expect(need.packs).toEqual([]);
  });

  it('W2-05: chọn gói theo giá trị nhận được (không theo giá trả) và số dư hiện có được trừ trước', () => {
    const partial = adaptPreview(raw({ week1_payable_vnd: 3_600_000 }), { perWeek: 1, packs: PACKS, balanceVnd: 1_000_000 }).fresh_credit;
    expect(partial).toMatchObject({ need_vnd: 2_600_000, pack_id: 'family_4w' });
    expect(partial.packs.map((p) => p.pack_id)).toEqual(['nutrition_13w']);
    const covered = adaptPreview(raw({ week1_payable_vnd: 3_600_000 }), { perWeek: 1, packs: PACKS, balanceVnd: 5_000_000 }).fresh_credit;
    expect(covered).toMatchObject({ covered: true, pay_vnd: 0, pack_id: null, need_vnd: 0 });
    expect(pickPacks([], 100).exact).toBeNull();
    // Quy tắc mới: chỉ cần đủ tiền tuần 1 (900.000đ): số dư 1.000.000đ là đã đủ (covered = true)
    const week1Covered = adaptPreview(raw(), { perWeek: 1, packs: PACKS, balanceVnd: 1_000_000 }).fresh_credit;
    expect(week1Covered.covered).toBe(true);
  });

  it('W2-05: store: số phải trả khi dùng Fresh Credit là giá gói đang chọn; chọn gói lớn hơn đổi số tiền', () => {
    const s = usePlanFlowStore();
    s.preview = adaptPreview(raw({ week1_payable_vnd: 3_600_000 }), { perWeek: 1, packs: PACKS, balanceVnd: 1_000_000 });
    expect(s.selectedPackId()).toBe('family_4w');
    expect(s.selectedTopupPay()).toBe(2_800_000);
    s.checkout.packId = 'nutrition_13w';
    expect(s.selectedPackId()).toBe('nutrition_13w');
    expect(s.selectedTopupPay()).toBe(6_000_000);
    s.checkout.packId = 'gói-lạ';
    expect(s.selectedPackId()).toBe('family_4w');
    s.preview = adaptPreview(raw(), { perWeek: 1, packs: PACKS, balanceVnd: 9_000_000 });
    expect(s.selectedPackId()).toBeNull();
    expect(s.selectedTopupPay()).toBe(0);
  });

  it('W2-05: giao diện thanh toán không còn con số ưu đãi tự tính hay mã giảm giá giả', () => {
    const tpl = [
      read('components/plans/StepCheckout.vue'),
      read('components/plans/checkout/CheckoutPaymentSection.vue'),
      read('components/plans/checkout/CheckoutPayBar.vue')
    ].join('\n');
    expect(tpl).not.toMatch(/100000|15000|20000|25000/);
    expect(tpl).not.toMatch(/MOVA20|FREESHIP|1234/);
    expect(tpl).toMatch(/data-testid="pay-breakdown"/);
    expect(tpl).toMatch(/preview\.referral|referral\.referee_bonus_vnd/);
  });

  it('W2-05: xem trước gửi mã giới thiệu để máy chủ tính ưu đãi; Fresh Credit chưa đủ thì tạo lệnh mua gói (không nạp tiền lẻ)', async () => {
    const s = usePlanFlowStore();
    s.options = { zone_id: 'Z', province: 'P', districts: ['Q'], options: [{ preferred_days: ['monday'], first_dates: { monday: '2026-12-07' }, slots: [] }] };
    Object.assign(s.checkout, { optionIndex: 0, slotId: 'x', street: '1', district: 'Q', name: 'N', phone: '0987654321' });
    s.refCode = 'MOVA-AB12';
    cust.previewSubscription.mockResolvedValue({ status: 'success', data: { ok: true } });
    await s.loadPreview();
    expect(cust.previewSubscription.mock.calls[0][0]).toMatchObject({ referral_code: 'MOVA-AB12', payment_method: 'fresh_credit' });
    s.preview = adaptPreview(raw({ week1_payable_vnd: 3_600_000 }), { perWeek: 1, packs: PACKS, balanceVnd: 1_000_000 });
    cust.topUpCredit.mockResolvedValue({ status: 'success', data: { transfer_content: 'MOVA-X', pay_vnd: 2_800_000 } });
    const o = await s.orderSelectedPack();
    expect(cust.topUpCredit).toHaveBeenCalledWith({ pack_id: 'family_4w' });
    expect(o.ok).toBe(true);
  });

  it('W2-05: chưa xác thực số điện thoại thì xem trước trả AUTH_REQUIRED và không có giá', async () => {
    const s = usePlanFlowStore();
    s.options = { zone_id: 'Z', province: 'P', districts: ['Q'], options: [{ preferred_days: ['monday'], first_dates: { monday: '2026-12-07' }, slots: [] }] };
    Object.assign(s.checkout, { optionIndex: 0, slotId: 'x' });
    cust.previewSubscription.mockResolvedValue({ status: 'error', error: { code: 'AUTH_REQUIRED', message: 'Hãy xác thực' } });
    await s.loadPreview();
    expect(s.preview).toBeNull();
    expect(s.errorCode).toBe('AUTH_REQUIRED');
  });

  it('không dùng báo giá cũ khi địa chỉ thay đổi trong lúc đang tải', async () => {
    const s = usePlanFlowStore();
    s.options = { zone_id: 'Z', province: 'P', districts: ['Q'], options: [{ preferred_days: ['monday'], first_dates: { monday: '2026-12-07' }, slots: [] }] };
    Object.assign(s.checkout, { optionIndex: 0, slotId: 'x', street: 'địa chỉ cũ', district: 'Q' });
    let resolveOld;
    cust.previewSubscription.mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }))
      .mockResolvedValueOnce({ status: 'success', data: { fee: 25000 } });
    const old = s.loadPreview();
    s.checkout.street = 'địa chỉ mới';
    const current = s.loadPreview();
    await current;
    resolveOld({ status: 'success', data: { fee: 35000 } });
    await old;
    expect(s.preview).toEqual({ fee: 25000 });
    s.invalidatePreview();
    expect(s.preview).toBeNull();
  });

  it('giữ nguyên Option 3 (card) khi chưa liên kết thẻ/ví đối tác, kể cả khi preview trả requires_payment_token hoặc PAYMENT_TOKEN_REQUIRED', async () => {
    const s = usePlanFlowStore();
    s.options = { zone_id: 'Z', province: 'P', districts: ['Q'], options: [{ preferred_days: ['monday'], first_dates: { monday: '2026-12-07' }, slots: [] }] };
    Object.assign(s.checkout, { optionIndex: 0, slotId: 'x', method: 'card' });
    cust.previewSubscription.mockResolvedValueOnce({ status: 'error', error: { code: 'PAYMENT_TOKEN_REQUIRED' } })
      .mockResolvedValueOnce({ status: 'error', error: { code: 'NETWORK_ERROR', message: 'Không thể tải giá' } });
    await s.loadPreview();
    expect(s.checkout.method).toBe('card');
    expect(s.cardLinkNeeded).toBe(true);
    expect(s.preview).toBeNull();

    // Khi preview trả 200 OK kèm requires_payment_token: true -> giữ tab Option 3 và bật nút liên kết tại chỗ
    const pvUnlinked = adaptPreview(raw({ requires_payment_token: true }), { perWeek: 1, packs: PACKS, balanceVnd: 0 });
    cust.previewSubscription.mockResolvedValueOnce({ status: 'success', data: pvUnlinked });
    await s.loadPreview();
    expect(s.checkout.method).toBe('card');
    expect(s.cardLinkNeeded).toBe(true);
    expect(s.preview?.requires_payment_token).toBe(true);

    // Sau khi liên kết xong (requires_payment_token: false) -> tắt cardLinkNeeded
    const pvLinked = adaptPreview(raw({ requires_payment_token: false }), { perWeek: 1, packs: PACKS, balanceVnd: 0 });
    cust.previewSubscription.mockResolvedValueOnce({ status: 'success', data: pvLinked });
    await s.loadPreview();
    expect(s.checkout.method).toBe('card');
    expect(s.cardLinkNeeded).toBe(false);

    const paymentSrc = read('components/plans/checkout/CheckoutPaymentSection.vue');
    const ast = parse(paymentSrc.split('<script setup>')[0]);
    const find = (node) => {
      if (node.props?.some((p) => p.name === 'class' && p.value?.content === 'methods')) return node;
      for (const child of node.children || []) {
        const found = find(child);
        if (found) return found;
      }
      return null;
    };
    const methods = find(ast);
    expect(methods).toBeTruthy();
    expect(methods.props.some((p) => p.type === 7 && ['if', 'else', 'else-if'].includes(p.name))).toBe(false);
    expect(paymentSrc).toContain('v-if="preview && c.method === \'fresh_credit\'"');
    expect(paymentSrc).toContain('v-if="preview && c.method === \'bank_transfer_4w\'"');
    expect(paymentSrc).toContain('<ul v-if="preview" class="charges">');
    expect(paymentSrc).toContain('VietQrPreview');
  });
});
