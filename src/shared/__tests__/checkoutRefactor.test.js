import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { createRenderer, ref } from 'vue';
import { BUSINESS } from '../config/business';
import { payTodayInfo } from '../api/adapters/checkout';
import { checkoutErrorMessage } from '../domain/checkoutError';
import { fmt } from '../utils/formatters';

const cust = vi.hoisted(() => ({
  deliveryOptions: vi.fn(),
  availableSlots: vi.fn(),
  availableDates: vi.fn(),
  previewSubscription: vi.fn(),
  createSubscription: vi.fn(),
  topUpCredit: vi.fn(),
  getAccount: vi.fn(),
  notifications: vi.fn(),
  mergePhoneAccount: vi.fn()
}));

vi.mock('../api', () => ({ api: { customer: cust } }));

import { usePlanFlowStore } from '../../stores/usePlanFlowStore';
import {
  computeCheckoutProblems,
  computeMealRates,
  executeCheckoutBuyPack,
  executeCheckoutPay,
  hydrateCheckoutOnMount,
  useCheckoutVoucher
} from '../../components/plans/checkout/checkoutLogic';
import { useCheckoutOtp } from '../../components/plans/checkout/useCheckoutOtp';
import { useCheckoutDates } from '../../components/plans/checkout/useCheckoutDates';

const ROOT = resolve(process.cwd(), 'src');
const readSrc = (rel) => readFileSync(resolve(ROOT, rel), 'utf8');

function okRes(data) {
  return { status: 'ok', data };
}

function errRes(code, message) {
  return { status: 'error', error: { code, message } };
}

function makePreviewData(overrides = {}) {
  return {
    quote_hash: 'test-quote-hash',
    week1_payable_vnd: 900000,
    total_cycle_vnd: 3600000,
    gift_total_vnd: 100000,
    referral: { referee_bonus_vnd: 100000 },
    fresh_credit: {
      balance_vnd: 1200000,
      covered: true,
      week1_payable_vnd: 900000,
      pack_id: 'pack_4w',
      pay_vnd: 4000000,
      packs: [{ pack_id: 'pack_4w', pay_vnd: 4000000 }]
    },
    bank_transfer_4w: { pay_vnd: 3500000 },
    card: { charge_now_vnd: 900000, charges: [] },
    cycle_weeks: [],
    deliveries: [],
    full_dates: [],
    shifted_weeks: [],
    ...overrides
  };
}

function seedStoreForPreview(store) {
  store.plan = {
    household_size: 2,
    quote: { meals_per_week: 5 }
  };
  store.options = {
    zone_id: 'hcm-q1',
    province: 'TP. Hồ Chí Minh',
    districts: ['Quận 1'],
    options: [
      {
        preferred_days: ['tuesday'],
        day_labels: ['Thứ 3'],
        first_dates: { tuesday: '2026-12-15' },
        first_delivery_date: '2026-12-15',
        slots: [{ slot_id: 'evening_18_21', label: '18:00 - 21:00' }]
      }
    ]
  };
  store.preview = makePreviewData();
  store.checkout.optionIndex = 0;
  store.checkout.slotId = 'evening_18_21';
  store.checkout.name = 'Nguyễn Văn A';
  store.checkout.phone = '0912345678';
  store.checkout.phoneDial = '+84';
  store.checkout.phoneVerified = true;
  store.checkout.street = '123 Lê Lợi';
  store.checkout.district = 'Quận 1';
  store.checkout.agree = true;
}

describe('StepCheckout Refactor Characterization Tests (PR 1)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    if (typeof localStorage !== 'undefined') localStorage.clear();
  });

  describe('Cấu trúc PR 1: tách CheckoutFaqSection, CheckoutVoucherCard & checkoutLogic.js', () => {
    it('StepCheckout.vue giữ nguyên defineEmits(["done"]), nhúng 2 sub-component và import từ checkoutLogic.js', () => {
      const src = readSrc('components/plans/StepCheckout.vue');
      expect(src).toContain("defineEmits(['done'])");
      expect(src).toContain("import CheckoutFaqSection from './checkout/CheckoutFaqSection.vue'");
      expect(src).toContain("import CheckoutVoucherCard from './checkout/CheckoutVoucherCard.vue'");
      expect(src).toContain("from './checkout/checkoutLogic'");
      expect(src).toContain('<CheckoutFaqSection />');
      expect(src).toContain('<CheckoutVoucherCard');
      expect(src).not.toContain('const checkoutFaqs = [');
      expect(src).not.toContain('class="pl-card sec voucher-card"');
      expect(src).not.toContain('async function applyVoucher()');
    });

    it('CheckoutFaqSection.vue chứa đủ 5 câu hỏi FAQ, mặc định mở faq1 và tự quản toggleFaq', () => {
      const faqSrc = readSrc('components/plans/checkout/CheckoutFaqSection.vue');
      const plansLocaleVi = readSrc('shared/i18n/locales/vi/plans.js');
      expect(faqSrc).toContain("t('plans.checkout.faq.items')");
      for (const id of ['faq1', 'faq2', 'faq3', 'faq4', 'faq5']) {
        expect(plansLocaleVi).toContain(`id: '${id}'`);
      }
      expect(faqSrc).toContain("const openFaqId = ref('faq1')");
      expect(faqSrc).toContain('function toggleFaq(id)');
      expect(plansLocaleVi).toContain('08:00 sáng ngày D-2');
      expect(faqSrc).not.toMatch(/\b8 tiếng\b/);
      expect(plansLocaleVi).not.toMatch(/\b8 tiếng\b/);
    });

    it('CheckoutVoucherCard.vue giữ nguyên class CSS, props & emits contract', () => {
      const voucherSrc = readSrc('components/plans/checkout/CheckoutVoucherCard.vue');
      expect(voucherSrc).toContain('class="pl-card sec voucher-card"');
      expect(voucherSrc).toContain('class="voucher-box"');
      expect(voucherSrc).toContain('class="applied-voucher"');
      expect(voucherSrc).toContain("defineEmits(['update:voucherInput', 'apply', 'remove'])");
    });
  });

  describe('useCheckoutVoucher (import thật từ checkoutLogic.js)', () => {
    it('áp dụng đúng mã thẻ quà tặng THEQUATANG và không gọi setRef', async () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);
      const setRefSpy = vi.spyOn(store, 'setRef');
      const v = useCheckoutVoucher({ store });

      v.voucherInput.value = '  thequatang  ';
      await v.applyVoucher();

      expect(setRefSpy).not.toHaveBeenCalled();
      expect(store.checkout.voucherCode).toBe(BUSINESS.incentives.giftCardCode);
      expect(v.appliedVoucher.value).toEqual({
        code: BUSINESS.incentives.giftCardCode,
        name: 'Thẻ quà tặng Mova Fresh (trải đều 4 tuần)'
      });
      expect(v.voucherMsg.value).toBe('Đã kích hoạt thẻ quà tặng 4 tuần!');
    });

    it('báo lỗi khi để trống hoặc nhập mã lạ', async () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);
      const v = useCheckoutVoucher({ store });

      v.voucherInput.value = '   ';
      await v.applyVoucher();
      expect(v.voucherMsg.value).toBe('Vui lòng nhập mã ưu đãi');
      expect(v.appliedVoucher.value).toBeNull();

      v.voucherInput.value = 'SALE50';
      await v.applyVoucher();
      expect(v.voucherMsg.value).toBe('Mã ưu đãi không hợp lệ hoặc đã hết hạn');
      expect(v.appliedVoucher.value).toBeNull();
      expect(store.refCode).toBe('');
    });

    it('áp dụng mã giới thiệu MOVA-* hợp lệ và hiển thị mức giảm từ preview.referral', async () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);
      cust.previewSubscription.mockResolvedValue(okRes(makePreviewData()));

      const v = useCheckoutVoucher({ store });
      v.voucherInput.value = 'mova-banbe';
      await v.applyVoucher();

      expect(store.refCode).toBe('MOVA-BANBE');
      expect(store.checkout.voucherCode).toBe('MOVA-BANBE');
      expect(v.appliedVoucher.value).toEqual({
        code: 'MOVA-BANBE',
        name: 'Ưu đãi người quen giới thiệu (MOVA-BANBE)'
      });
      expect(v.voucherMsg.value).toContain('MOVA-BANBE');
      expect(v.voucherMsg.value).toContain(fmt(100000));
    });

    it('rollback refCode & voucherCode khi backend trả REFERRAL_INVALID hoặc REFERRAL_NOT_ELIGIBLE', async () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);
      store.setRef('MOVA-OLD');
      store.checkout.voucherCode = 'MOVA-OLD';

      cust.previewSubscription
        .mockResolvedValueOnce(errRes('REFERRAL_INVALID', 'Mã giới thiệu không hợp lệ'))
        .mockResolvedValueOnce(okRes(makePreviewData({ gift_total_vnd: 0, referral: null })));

      const v = useCheckoutVoucher({ store });
      v.voucherInput.value = 'MOVA-INVALID';
      await v.applyVoucher();

      expect(cust.previewSubscription).toHaveBeenCalledTimes(2);
      expect(store.refCode).toBe('MOVA-OLD');
      expect(store.checkout.voucherCode).toBe('MOVA-OLD');
      expect(v.appliedVoucher.value).toBeNull();
      expect(v.voucherMsg.value).toBe('Mã giới thiệu không hợp lệ');

      cust.previewSubscription
        .mockResolvedValueOnce(errRes('REFERRAL_NOT_ELIGIBLE', 'Chỉ áp dụng cho khách mới'))
        .mockResolvedValueOnce(okRes(makePreviewData({ gift_total_vnd: 0, referral: null })));

      v.voucherInput.value = 'MOVA-NOTNEW';
      await v.applyVoucher();
      expect(store.refCode).toBe('MOVA-OLD');
      expect(store.checkout.voucherCode).toBe('MOVA-OLD');
      expect(v.voucherMsg.value).toBe('Chỉ áp dụng cho khách mới');
    });

    it('removeVoucher xóa refCode nếu đang dùng mã MOVA-* và đặt lại toàn bộ state voucher', async () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);
      cust.previewSubscription.mockResolvedValue(okRes(makePreviewData()));

      const v = useCheckoutVoucher({ store });
      v.voucherInput.value = 'MOVA-TEST1';
      await v.applyVoucher();
      expect(store.refCode).toBe('MOVA-TEST1');

      v.removeVoucher();
      expect(store.refCode).toBe('');
      expect(store.checkout.voucherCode).toBe('');
      expect(v.appliedVoucher.value).toBeNull();
      expect(v.voucherInput.value).toBe('');
      expect(v.voucherMsg.value).toBe('');
    });
  });

  describe('computeMealRates (import thật từ checkoutLogic.js)', () => {
    const samplePreview = {
      week1_payable_vnd: 1000000,
      fresh_credit: { covered: true, week1_payable_vnd: 1000000, balance_vnd: 1500000, packs: [] },
      bank_transfer_4w: { pay_vnd: 3800000 },
      card: { charge_now_vnd: 1000000 }
    };

    it('chia cho 1 tuần khi method = fresh_credit (covered) hoặc card', () => {
      const fcPayInfo = payTodayInfo(samplePreview, 'fresh_credit', { fmtVnd: fmt });
      expect(fcPayInfo.kind).toBe('activate');
      expect(computeMealRates(fcPayInfo, { mealsCount: 5, householdSize: 2 })).toEqual({
        mealPayToday: 200000,
        servingPayToday: 100000
      });

      const cardPayInfo = payTodayInfo(samplePreview, 'card', { fmtVnd: fmt });
      expect(cardPayInfo.kind).toBe('card');
      expect(computeMealRates(cardPayInfo, { mealsCount: 5, householdSize: 2 })).toEqual({
        mealPayToday: 200000,
        servingPayToday: 100000
      });
    });

    it('chia cho 4 tuần khi method = bank_transfer_4w hoặc buy_pack, và trả 0 khi payToday = 0', () => {
      const bankPayInfo = payTodayInfo(samplePreview, 'bank_transfer_4w', { fmtVnd: fmt });
      expect(bankPayInfo.kind).toBe('bank');
      const expectedMeal = Math.round(3800000 / 20);
      expect(computeMealRates(bankPayInfo, { mealsCount: 5, householdSize: 2 })).toEqual({
        mealPayToday: expectedMeal,
        servingPayToday: Math.round(expectedMeal / 2)
      });

      const buyPackPreview = { ...samplePreview, fresh_credit: { covered: false, balance_vnd: 0, packs: [] } };
      const packPayInfo = payTodayInfo(buyPackPreview, 'fresh_credit', { packPayVnd: 4000000, fmtVnd: fmt });
      expect(packPayInfo.kind).toBe('buy_pack');
      expect(computeMealRates(packPayInfo, { mealsCount: 5, householdSize: 2 })).toEqual({
        mealPayToday: 200000,
        servingPayToday: 100000
      });

      expect(computeMealRates({ kind: 'activate', amount_vnd: 0 })).toEqual({
        mealPayToday: 0,
        servingPayToday: 0
      });
    });
  });

  describe('computeCheckoutProblems (import thật từ checkoutLogic.js)', () => {
    it('trả về [] khi mọi trường hợp lệ và liệt kê đủ thông báo khi thiếu', () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);
      expect(computeCheckoutProblems({ checkout: store.checkout })).toEqual([]);

      store.checkout.slotId = '';
      store.checkout.name = 'A';
      store.checkout.phone = '123';
      store.checkout.street = '12';
      store.checkout.method = 'card';
      store.checkout.agree = false;

      const list = computeCheckoutProblems({
        checkout: store.checkout,
        cycleConflictDate: '2026-12-20',
        hasFullDate: true,
        cardLinkNeeded: true
      });

      expect(list).toEqual([
        'ngày bắt đầu từ 20/12/2026 trở đi',
        'ngày và khung giờ giao',
        'ngày giao còn chỗ',
        'tên người nhận',
        'số điện thoại người nhận hợp lệ',
        'địa chỉ',
        'liên kết thẻ/ví đối tác',
        'đồng ý với điều khoản dịch vụ'
      ]);

      store.checkout.phone = '0912345678';
      store.checkout.phoneVerified = false;
      expect(computeCheckoutProblems({ checkout: store.checkout })).toContain('xác thực OTP số điện thoại');
    });
  });

  describe('usePlanFlowStore.submitOrder() / orderSelectedPack() & executeCheckoutPay', () => {
    it('gọi trực tiếp usePlanFlowStore.submitOrder() và orderSelectedPack() kiểm tra kết quả { ok, kind, message }', async () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);

      cust.createSubscription.mockResolvedValueOnce(errRes('SLOT_FULL', 'Khung giờ vừa đầy'));
      const slotErr = await store.submitOrder();
      expect(slotErr).toMatchObject({ ok: false, kind: 'SLOT_FULL' });
      expect(cust.createSubscription).toHaveBeenLastCalledWith(expect.objectContaining({
        expected_quote_hash: 'test-quote-hash',
        confirm_week1_charge: true
      }));

      cust.createSubscription.mockResolvedValueOnce(errRes('PHONE_NOT_VERIFIED', 'Chưa xác thực SĐT'));
      const phoneErr = await store.submitOrder();
      expect(phoneErr).toMatchObject({
        ok: false,
        kind: 'PHONE_NOT_VERIFIED',
        message: checkoutErrorMessage('PHONE_NOT_VERIFIED')
      });

      cust.createSubscription.mockResolvedValueOnce(okRes({ subscription_id: 'sub-direct', status: 'active' }));
      const okOrder = await store.submitOrder();
      expect(okOrder).toMatchObject({ ok: true });

      store.preview.fresh_credit.covered = false;
      cust.topUpCredit.mockResolvedValueOnce(okRes({ order_id: 'pack-direct', amount_vnd: 4000000 }));
      const okPack = await store.orderSelectedPack();
      expect(okPack).toMatchObject({ ok: true, order: { order_id: 'pack-direct' } });
    });

    it('executeCheckoutPay & executeCheckoutBuyPack xử lý đủ các nhánh lỗi và done', async () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);

      const onDone = vi.fn();
      const autoPick = vi.fn();
      const refresh = vi.fn();

      // 1. buy_pack
      store.preview.fresh_credit.covered = false;
      cust.topUpCredit.mockResolvedValueOnce(okRes({ order_id: 'pack-1', amount_vnd: 4000000 }));
      const resBuyPack = await executeCheckoutBuyPack(store);
      expect(resBuyPack.packOrder).toMatchObject({ order_id: 'pack-1' });
      expect(resBuyPack.message).toContain('Chuyển khoản mua gói');
      store.preview.fresh_credit.covered = true;

      const validDeliveryOptions = {
        zone_id: 'hcm-q1',
        province: 'TP. Hồ Chí Minh',
        districts: ['Quận 1'],
        options: [
          {
            preferred_days: ['tuesday'],
            first_delivery_date: '2026-12-15',
            first_dish_change_deadline: '2026-12-13T08:00:00+07:00',
            slots: [{ slot_id: 'evening_18_21', label: '18:00 - 21:00' }]
          }
        ]
      };

      // 2. CYCLE_FULL
      cust.createSubscription.mockResolvedValueOnce(errRes('CYCLE_FULL', 'cycle full'));
      cust.deliveryOptions.mockResolvedValueOnce(okRes(validDeliveryOptions));
      const resCycle = await executeCheckoutPay({ store, payKind: 'activate', onDone, autoPick, refresh });
      expect(store.checkout.slotId).toBe('');
      expect(autoPick).toHaveBeenCalledTimes(1);
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(resCycle.message).toContain('Năng lực giao của một ngày trong gói vừa hết');

      // 3. SLOT_FULL
      store.checkout.slotId = 'evening_18_21';
      cust.createSubscription.mockResolvedValueOnce(errRes('SLOT_FULL', 'slot full'));
      cust.deliveryOptions.mockResolvedValueOnce(okRes(validDeliveryOptions));
      const resSlot = await executeCheckoutPay({ store, payKind: 'activate', onDone, autoPick, refresh });
      expect(resSlot.message).toContain('Khung giờ bạn chọn vừa kín chỗ');

      // 4. INSUFFICIENT_CREDIT
      store.checkout.slotId = 'evening_18_21';
      store.preview.fresh_credit.covered = false;
      cust.createSubscription.mockResolvedValueOnce(errRes('INSUFFICIENT_CREDIT', 'no credit'));
      const resInsuff = await executeCheckoutPay({ store, payKind: 'activate', onDone, autoPick, refresh });
      expect(resInsuff.packOrder).toBeNull();
      expect(cust.topUpCredit).toHaveBeenCalledTimes(1);
      expect(resInsuff.message).toContain('Fresh Credit chưa đủ cho tuần đầu');
      store.preview.fresh_credit.covered = true;

      // 5. AUTH_REQUIRED
      cust.createSubscription.mockResolvedValueOnce(errRes('AUTH_REQUIRED', 'auth'));
      const resAuth = await executeCheckoutPay({ store, payKind: 'activate', onDone, autoPick, refresh });
      expect(resAuth.message).toBe('Hãy xác thực số điện thoại trước khi trả tiền.');

      // 6. PHONE_NOT_VERIFIED
      cust.createSubscription.mockResolvedValueOnce(errRes('PHONE_NOT_VERIFIED', 'phone not verified'));
      const resPhone = await executeCheckoutPay({ store, payKind: 'activate', onDone, autoPick, refresh });
      expect(resPhone.phoneNotVerified).toBe(true);
      expect(store.checkout.phoneVerified).toBe(false);

      // 7. PAYMENT_TOKEN_REQUIRED
      store.checkout.phoneVerified = true;
      cust.createSubscription.mockResolvedValueOnce(errRes('PAYMENT_TOKEN_REQUIRED', 'token req'));
      const resTok = await executeCheckoutPay({ store, payKind: 'activate', onDone, autoPick, refresh });
      expect(store.cardLinkNeeded).toBe(true);
      expect(resTok.message).toBe('');

      // 8. Success -> onDone
      cust.createSubscription.mockResolvedValueOnce(okRes({ subscription_id: 'sub-1', status: 'active' }));
      const resDone = await executeCheckoutPay({ store, payKind: 'activate', onDone, autoPick, refresh });
      expect(resDone.done).toBe(true);
      expect(onDone).toHaveBeenCalledTimes(1);
    });
  });

  describe('useCheckoutOtp (PR 2 - import thật từ useCheckoutOtp.js)', () => {
    function createOtpHarness(overrides = {}) {
      const checkout = {
        name: '',
        phone: '0912345678',
        phoneDial: '+84',
        phoneVerified: false,
        street: '',
        district: ''
      };
      const account = {
        authUser: null,
        account: null,
        requestOtp: vi.fn(async () => ''),
        verifyOtp: vi.fn(async () => ''),
        requestPhoneLink: vi.fn(async () => ''),
        verifyPhoneLink: vi.fn(async () => ''),
        loginWithZaloMiniApp: vi.fn(async () => ({ ok: true, data: { user: { phone_verified: true } } })),
        linkPhoneViaZaloMiniApp: vi.fn(async () => ({ ok: true, data: { user: { phone_local: '0987654321' } } })),
        ...overrides.account
      };
      const phoneValue = ref('phoneValue' in overrides ? overrides.phoneValue : '0912345678');
      const phoneNotVerified = ref(false);
      const message = ref('');
      const save = vi.fn();
      const onAuthSynced = vi.fn(async () => {});
      const onFocusOtp = vi.fn();

      const intervalCallbacks = new Map();
      let nextId = 1;
      const setIntervalFn = vi.fn((cb) => {
        const id = nextId++;
        intervalCallbacks.set(id, cb);
        return id;
      });
      const clearIntervalFn = vi.fn((id) => {
        intervalCallbacks.delete(id);
      });
      const abortControllers = [];
      const createAbortController = () => {
        const ac = { signal: { aborted: false }, abort: vi.fn(() => { ac.signal.aborted = true; }) };
        abortControllers.push(ac);
        return ac;
      };

      const otp = useCheckoutOtp({
        checkout,
        account,
        phoneValue,
        phoneNotVerified,
        message,
        save,
        onAuthSynced,
        onFocusOtp,
        setIntervalFn,
        clearIntervalFn,
        nextTickFn: async () => {},
        getWindow: overrides.getWindow || (() => undefined),
        getNavigator: overrides.getNavigator || (() => undefined),
        createAbortController,
        registerCleanup: false
      });

      return {
        checkout,
        account,
        phoneValue,
        phoneNotVerified,
        message,
        save,
        onAuthSynced,
        onFocusOtp,
        intervalCallbacks,
        setIntervalFn,
        clearIntervalFn,
        abortControllers,
        otp
      };
    }

    it('validate SĐT, gửi OTP (guest vs auth), đếm ngược 45s và chặn gửi lại khi chưa hết giờ', async () => {
      const bad = createOtpHarness({ phoneValue: null });
      expect(await bad.otp.requestInlineOtp()).toBe(false);
      expect(bad.otp.phoneErr.value).toContain('Vui lòng nhập số điện thoại hợp lệ');

      const h = createOtpHarness();
      expect(await h.otp.requestInlineOtp()).toBe(true);
      expect(h.account.requestOtp).toHaveBeenCalledWith('0912345678');
      expect(h.otp.showOtpInline.value).toBe(true);
      expect(h.otp.otpResendLeft.value).toBe(45);
      expect(h.onFocusOtp).toHaveBeenCalledTimes(1);

      // Chưa hết 45s thì resend bị chặn
      expect(await h.otp.resendInlineOtp()).toBe(false);
      expect(h.account.requestOtp).toHaveBeenCalledTimes(1);

      // Giả lập hết 45s
      const [timerId, cb] = [...h.intervalCallbacks.entries()][0];
      for (let i = 0; i < 45; i++) cb();
      expect(h.otp.otpResendLeft.value).toBe(0);
      expect(h.clearIntervalFn).toHaveBeenCalledWith(timerId);

      // Khi đã authUser -> gọi requestPhoneLink
      h.account.authUser = { id: 'u1' };
      expect(await h.otp.resendInlineOtp()).toBe(true);
      expect(h.account.requestPhoneLink).toHaveBeenCalledWith('0912345678');
    });

    it('verifyOtp cập nhật phoneVerified, gọi onAuthSynced và xử lý lỗi từ server', async () => {
      const h = createOtpHarness();
      await h.otp.requestInlineOtp();
      h.otp.otpInput.value = '000000';
      h.account.verifyOtp.mockResolvedValueOnce('Mã OTP không đúng');
      expect(await h.otp.verifyOtp()).toBe(false);
      expect(h.otp.otpError.value).toBe('Mã OTP không đúng');
      expect(h.checkout.phoneVerified).toBe(false);

      h.otp.otpInput.value = '123456';
      expect(await h.otp.verifyOtp()).toBe(true);
      expect(h.checkout.phoneVerified).toBe(true);
      expect(h.otp.showOtpInline.value).toBe(false);
      expect(h.otp.otpResendLeft.value).toBe(0);
      expect(h.save).toHaveBeenCalled();
      expect(h.onAuthSynced).toHaveBeenCalledWith(true);
    });

    it('WebOTP tự điền mã, onPhoneChange & cleanup dọn sạch timer + AbortController', async () => {
      let resolveCreds;
      const credsPromise = new Promise((r) => { resolveCreds = r; });
      const h = createOtpHarness({
        getWindow: () => ({ OTPCredential: function OTPCredential() {} }),
        getNavigator: () => ({ credentials: { get: vi.fn(() => credsPromise) } })
      });

      await h.otp.requestInlineOtp();
      expect(h.abortControllers).toHaveLength(1);
      expect(h.intervalCallbacks.size).toBe(1);

      // Đổi SĐT -> dọn timer + abort WebOTP + reset verify state
      h.checkout.phoneVerified = true;
      h.otp.onPhoneChange();
      expect(h.checkout.phoneVerified).toBe(false);
      expect(h.otp.showOtpInline.value).toBe(false);
      expect(h.abortControllers[0].abort).toHaveBeenCalledTimes(1);
      expect(h.intervalCallbacks.size).toBe(0);

      // Mở lại OTP và nhận SMS code qua WebOTP
      await h.otp.requestInlineOtp();
      resolveCreds({ code: '654321' });
      await vi.waitFor(() => expect(h.checkout.phoneVerified).toBe(true));
      expect(h.account.verifyOtp).toHaveBeenCalledWith('0912345678', '654321');

      // cleanup() khi unmount dọn sạch timer & AbortController
      await h.otp.requestInlineOtp();
      h.otp.cleanup();
      expect(h.abortControllers[h.abortControllers.length - 1].abort).toHaveBeenCalled();
      expect(h.intervalCallbacks.size).toBe(0);
    });

    it('hủy kết quả dispatchOtpRequest đang pending khi onPhoneChange và vẫn gửi được OTP mới', async () => {
      let resolveFirst;
      const firstPromise = new Promise((r) => { resolveFirst = r; });
      const h = createOtpHarness({
        getWindow: () => ({ OTPCredential: function OTPCredential() {} }),
        getNavigator: () => ({ credentials: { get: vi.fn(() => new Promise(() => {})) } })
      });
      h.account.requestOtp
        .mockReturnValueOnce(firstPromise)
        .mockResolvedValueOnce('');

      // Bắt đầu gửi OTP cho SĐT cũ (đang pending)
      const pendingFirst = h.otp.requestInlineOtp();
      expect(h.otp.otpBusy.value).toBe(true);

      // Khách đổi SĐT trong lúc requestOtp cũ chưa trả về
      h.phoneValue.value = '0987654321';
      h.otp.onPhoneChange();
      expect(h.otp.otpBusy.value).toBe(false);

      // Request cũ resolve sau khi đã đổi SĐT -> phải bị bỏ qua, không bật countdown/WebOTP
      resolveFirst('');
      expect(await pendingFirst).toBe(false);
      expect(h.otp.showOtpInline.value).toBe(false);
      expect(h.otp.otpResendLeft.value).toBe(0);
      expect(h.intervalCallbacks.size).toBe(0);
      expect(h.abortControllers).toHaveLength(0);

      // Gửi OTP cho SĐT mới vẫn hoạt động bình thường (disposed không bị bật nhầm bởi onPhoneChange)
      expect(await h.otp.requestInlineOtp()).toBe(true);
      expect(h.account.requestOtp).toHaveBeenLastCalledWith('0987654321');
      expect(h.otp.showOtpInline.value).toBe(true);
      expect(h.otp.otpResendLeft.value).toBe(45);
      expect(h.intervalCallbacks.size).toBe(1);
      expect(h.abortControllers).toHaveLength(1);
    });

    it('hủy kết quả dispatchOtpRequest đang pending khi component unmount (disposed = true)', async () => {
      let resolveOtp;
      const pendingOtp = new Promise((r) => { resolveOtp = r; });
      const intervalCallbacks = new Map();
      let nextId = 1;
      const abortControllers = [];
      const account = {
        authUser: null,
        account: null,
        requestOtp: vi.fn(() => pendingOtp),
        requestPhoneLink: vi.fn(async () => ''),
        verifyOtp: vi.fn(async () => ''),
        verifyPhoneLink: vi.fn(async () => ''),
        loginWithZaloMiniApp: vi.fn(),
        linkPhoneViaZaloMiniApp: vi.fn()
      };
      const checkout = {
        name: '',
        phone: '0912345678',
        phoneDial: '84',
        phoneVerified: false,
        street: '',
        district: ''
      };

      let otp;
      const noop = () => {};
      const renderer = createRenderer({
        createElement: () => ({}),
        createText: () => ({}),
        createComment: () => ({}),
        setText: noop,
        setElementText: noop,
        insert: noop,
        remove: noop,
        patchProp: noop,
        parentNode: () => null,
        nextSibling: () => null
      });
      const app = renderer.createApp({
        setup() {
          otp = useCheckoutOtp({
            checkout,
            account,
            phoneValue: ref('0912345678'),
            phoneNotVerified: ref(false),
            message: ref(''),
            save: vi.fn(),
            setIntervalFn: vi.fn((cb) => {
              const id = nextId++;
              intervalCallbacks.set(id, cb);
              return id;
            }),
            clearIntervalFn: vi.fn((id) => intervalCallbacks.delete(id)),
            nextTickFn: async () => {},
            getWindow: () => ({ OTPCredential: function OTPCredential() {} }),
            getNavigator: () => ({ credentials: { get: vi.fn(() => new Promise(() => {})) } }),
            createAbortController: () => {
              const ac = { signal: { aborted: false }, abort: vi.fn(() => { ac.signal.aborted = true; }) };
              abortControllers.push(ac);
              return ac;
            },
            registerCleanup: true
          });
          return () => null;
        }
      });

      app.mount({});
      const reqPromise = otp.requestInlineOtp();
      app.unmount();

      resolveOtp('');
      expect(await reqPromise).toBe(false);
      expect(otp.showOtpInline.value).toBe(false);
      expect(otp.otpResendLeft.value).toBe(0);
      expect(intervalCallbacks.size).toBe(0);
      expect(abortControllers).toHaveLength(0);
    });

    it('loginZaloInCheckout & linkZaloPhone đồng bộ hồ sơ và kích hoạt onAuthSynced', async () => {
      const h = createOtpHarness();
      h.account.account = { customer: { name: 'Lan', address: '12 Lê Lợi', district: 'Quận 1', phone: '0987654321' } };

      expect(await h.otp.loginZaloInCheckout()).toBe(true);
      expect(h.checkout.name).toBe('Lan');
      expect(h.checkout.street).toBe('12 Lê Lợi');
      expect(h.checkout.district).toBe('Quận 1');
      expect(h.checkout.phoneVerified).toBe(true);
      expect(h.onAuthSynced).toHaveBeenCalledWith(true);

      h.checkout.phoneVerified = false;
      expect(await h.otp.linkZaloPhone()).toBe(true);
      expect(h.checkout.phoneVerified).toBe(true);
      expect(h.checkout.phoneDial).toBe('84');
      expect(h.checkout.phone).toBe('0987654321');
    });
  });

  describe('useCheckoutDates (PR 3 - import thật từ useCheckoutDates.js)', () => {
    it('loadAvailableDates, pickAvailableDate, changeStartDate snap ngày & tính cycleConflictDate / hasFullDate', async () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);
      store.checkout.startDate = '2026-12-15';

      const account = {
        authUser: null,
        account: null,
        toast: vi.fn()
      };
      const phoneValue = ref('0912345678');
      const phoneNotVerified = ref(false);
      const save = vi.fn();
      const refresh = vi.fn(async () => {});

      const dates = useCheckoutDates({
        store,
        account,
        phoneValue,
        phoneNotVerified,
        syncCustomerFieldsFromAccount: vi.fn(),
        save,
        refresh,
        watchAuth: false
      });

      cust.availableDates.mockResolvedValueOnce({
        status: 'success',
        data: {
          min_lead_hours: 36,
          earliest_delivery_date: null,
          occupied_intervals: [],
          dates: [
            {
              delivery_date: '2026-12-15',
              day_name: 'tuesday',
              slots: [{ slot_id: 'evening_18_21', label: '18:00 - 21:00', available: true, remaining: 5 }]
            },
            {
              delivery_date: '2026-12-17',
              day_name: 'thursday',
              slots: [{ slot_id: 'early_morning_06_08', label: '06:00 - 08:00', available: true, remaining: 3 }]
            }
          ]
        }
      });

      await dates.loadAvailableDates();
      expect(cust.availableDates).toHaveBeenCalledWith('hcm-q1', 21, null);
      expect(dates.minSelectableDate.value).toBe('2026-12-15');
      expect(dates.selectableAvailDates.value.map((d) => d.delivery_date)).toEqual(['2026-12-15', '2026-12-17']);
      expect(dates.hasFullDate.value).toBe(false);

      // hasFullDate bật khi preview.full_dates chứa ngày giao
      store.preview.deliveries = [{ delivery_date: '2026-12-15' }];
      store.preview.full_dates = ['2026-12-15'];
      expect(dates.hasFullDate.value).toBe(true);
      store.preview.full_dates = [];

      // changeStartDate với ngày quá khứ (< minSelectableDate) -> tự snap về minSelectableDate + tạo notice
      store.checkout.startDate = '2026-12-01';
      cust.deliveryOptions.mockResolvedValueOnce({
        status: 'success',
        data: store.options
      });
      cust.availableDates.mockResolvedValueOnce({
        status: 'success',
        data: {
          min_lead_hours: 36,
          dates: [
            {
              delivery_date: '2026-12-15',
              day_name: 'tuesday',
              slots: [{ slot_id: 'evening_18_21', label: '18:00 - 21:00', available: true, remaining: 5 }]
            }
          ]
        }
      });

      await dates.changeStartDate();
      expect(store.checkout.startDate).toBe('2026-12-15');
      expect(dates.dateSnapNotice.value).toContain('Mova Fresh đã giữ ngày sớm nhất khả dụng');
      expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('reconcileDatesAfterAuthChange tự chuyển ngày khi tài khoản đã có chu kỳ trùng và thông báo rõ ràng', async () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);
      store.checkout.startDate = '2026-12-15';
      store.checkout.slotId = 'evening_18_21';

      const account = {
        authUser: { id: 'user-1', phone: '+84912345678', phone_confirmed_at: '2026-12-01T00:00:00Z' },
        account: { customer: { phone: '0912345678', phone_verified: true } },
        toast: vi.fn()
      };
      const phoneValue = ref('0912345678');
      const phoneNotVerified = ref(true);
      const syncCustomerFieldsFromAccount = vi.fn();
      const save = vi.fn();
      const refresh = vi.fn(async () => {});

      const dates = useCheckoutDates({
        store,
        account,
        phoneValue,
        phoneNotVerified,
        syncCustomerFieldsFromAccount,
        save,
        refresh,
        watchAuth: false
      });

      const reconciledOptions = {
        zone_id: 'hcm-q1',
        province: 'TP. Hồ Chí Minh',
        districts: ['Quận 1'],
        earliest_delivery_date: '2027-01-12',
        suggested_start_date: '2027-01-12',
        occupied_intervals: [{ start: '2026-12-08', end: '2027-01-04' }],
        options: [
          {
            preferred_days: ['tuesday'],
            day_labels: ['Thứ 3'],
            first_delivery_date: '2027-01-12',
            slots: [{ slot_id: 'evening_18_21', label: '18:00 - 21:00' }]
          }
        ]
      };

      cust.deliveryOptions.mockResolvedValue({ status: 'success', data: reconciledOptions });
      cust.availableDates.mockResolvedValueOnce({
        status: 'success',
        data: {
          min_lead_hours: 36,
          earliest_delivery_date: '2027-01-12',
          occupied_intervals: [{ start: '2026-12-08', end: '2027-01-04' }],
          dates: [
            {
              delivery_date: '2026-12-15',
              day_name: 'tuesday',
              cycle_blocked: true,
              slots: [{ slot_id: 'evening_18_21', label: '18:00 - 21:00', available: false, reason: 'cycle_overlap' }]
            },
            {
              delivery_date: '2027-01-12',
              day_name: 'tuesday',
              slots: [{ slot_id: 'evening_18_21', label: '18:00 - 21:00', available: true, remaining: 4 }]
            }
          ]
        }
      });

      await dates.reconcileDatesAfterAuthChange(true);
      expect(store.checkout.startDate).toBe('2027-01-12');
      expect(store.checkout.slotId).toBe('evening_18_21');
      expect(dates.dateReconcileNotice.value).toContain('12/01/2027');
      expect(account.toast).toHaveBeenCalledWith('Đã tự động chuyển lịch giao sang 12/01/2027');
      expect(syncCustomerFieldsFromAccount).toHaveBeenCalledTimes(1);
      expect(phoneNotVerified.value).toBe(false);
      expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('chống race condition khi 2 lần loadAvailableDates chồng chéo resolve đảo ngược và giữ loadingDates đúng', async () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);
      const dates = useCheckoutDates({
        store,
        account: { authUser: null, account: null, toast: vi.fn() },
        phoneValue: ref('0912345678'),
        phoneNotVerified: ref(false),
        syncCustomerFieldsFromAccount: vi.fn(),
        save: vi.fn(),
        refresh: vi.fn(async () => {}),
        watchAuth: false
      });

      let resolveReq1;
      let resolveReq2;
      const req1 = new Promise((r) => { resolveReq1 = r; });
      const req2 = new Promise((r) => { resolveReq2 = r; });

      cust.availableDates
        .mockReturnValueOnce(req1)
        .mockReturnValueOnce(req2);

      const p1 = dates.loadAvailableDates();
      const p2 = dates.loadAvailableDates('2027-02-01');
      expect(dates.loadingDates.value).toBe(true);

      // Request 2 resolve trước
      resolveReq2({
        status: 'success',
        data: {
          min_lead_hours: 48,
          earliest_delivery_date: '2027-02-02',
          occupied_intervals: [{ start: '2027-01-01', end: '2027-01-28' }],
          dates: [
            {
              delivery_date: '2027-02-02',
              day_name: 'tuesday',
              slots: [{ slot_id: 'evening_18_21', label: '18:00 - 21:00', available: true, remaining: 4 }]
            }
          ]
        }
      });
      await p2;
      expect(dates.loadingDates.value).toBe(false);
      expect(dates.availDates.value.map((d) => d.delivery_date)).toEqual(['2027-02-02']);
      expect(dates.availEarliestCycleDate.value).toBe('2027-02-02');
      expect(dates.availOccupiedIntervals.value).toEqual([{ start: '2027-01-01', end: '2027-01-28' }]);

      // Request 1 resolve sau -> bị bỏ qua hoàn toàn, không ghi đè dữ liệu của request 2
      resolveReq1({
        status: 'success',
        data: {
          min_lead_hours: 36,
          earliest_delivery_date: '2026-12-15',
          occupied_intervals: [],
          dates: [
            {
              delivery_date: '2026-12-15',
              day_name: 'tuesday',
              slots: [{ slot_id: 'evening_18_21', label: '18:00 - 21:00', available: true, remaining: 5 }]
            }
          ]
        }
      });
      await p1;

      expect(dates.loadingDates.value).toBe(false);
      expect(dates.availDates.value.map((d) => d.delivery_date)).toEqual(['2027-02-02']);
      expect(dates.baseAvailDates.value).toEqual([]);
      expect(dates.availEarliestCycleDate.value).toBe('2027-02-02');
      expect(dates.availOccupiedIntervals.value).toEqual([{ start: '2027-01-01', end: '2027-01-28' }]);
    });
  });

  describe('hydrateCheckoutOnMount & Orchestrator StepCheckout (PR 6)', () => {
    it('hydrateCheckoutOnMount đồng bộ contact/SĐT đã xác thực và tự áp dụng voucher/refCode nếu có', async () => {
      const store = usePlanFlowStore();
      seedStoreForPreview(store);
      store.checkout.phone = '';
      store.checkout.phoneVerified = false;
      store.checkout.voucherCode = '';
      store.contact = '0908111222';
      store.setRef('MOVA-MOUNT');
      cust.previewSubscription.mockResolvedValueOnce(okRes(makePreviewData()));

      const account = {
        authUser: { id: 'u1', phone: '+84908111222', phone_confirmed_at: '2026-12-01T00:00:00Z' },
        account: { customer: { name: 'Lan', address: '12 Lê Lợi', district: 'Quận 1', phone: '0908111222', phone_verified: true } }
      };
      const phoneValue = ref('0908111222');
      const syncCustomerFieldsFromAccount = vi.fn();
      const v = useCheckoutVoucher({ store });

      await hydrateCheckoutOnMount({
        store,
        account,
        phoneValue,
        syncCustomerFieldsFromAccount,
        applyVoucher: v.applyVoucher,
        voucherInput: v.voucherInput
      });

      expect(syncCustomerFieldsFromAccount).toHaveBeenCalledWith({ preserveExistingPhone: true });
      expect(store.checkout.phone).toBe('0908111222');
      expect(store.checkout.phoneVerified).toBe(true);
      expect(v.appliedVoucher.value?.code).toBe('MOVA-MOUNT');
    });

    it('StepCheckout.vue giữ vai trò orchestrator và kết nối đủ các section checkout/', () => {
      const src = readSrc('components/plans/StepCheckout.vue');
      const lines = src.trimEnd().split('\n').length;
      expect(lines).toBeGreaterThanOrEqual(200);
      expect(lines).toBeLessThanOrEqual(310);
      expect(src).toContain("defineEmits(['done'])");
      for (const comp of [
        'CheckoutDeliverySection',
        'CheckoutRecipientSection',
        'CheckoutPaymentSection',
        'CheckoutVoucherCard',
        'CheckoutTermsSection',
        'CheckoutFaqSection',
        'CheckoutPayBar'
      ]) {
        expect(src).toContain(`<${comp}`);
      }
    });
  });
});
