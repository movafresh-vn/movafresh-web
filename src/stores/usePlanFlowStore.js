import { defineStore } from 'pinia';
import { api } from '../shared/api';
import { errorKind, withGiftCard } from '../shared/api/requests';
import { DEFAULT_INSTRUCTION, normalizeInstruction, payTodayInfo } from '../shared/api/adapters/checkout';
import { BUSINESS } from '../shared/config/business';
import { normalizeContact } from '../shared/domain/leads';
import { resolveZoneAlias } from '../shared/domain/delivery';
import { normalizeRestrictionIds, surveyAnswersFromProfile } from '../shared/domain/profilePreferences';
import { checkoutErrorMessage, PAYMENT_TOKEN_REQUIRED, PLAN_FLOW_KEY } from '../shared/domain/checkoutError';
import { t } from '../shared/i18n';

// Trạng thái phễu /plans. Lưu vào localStorage để khách tải lại trang hoặc bấm quay lại không mất dữ liệu.
// Thực đơn nháp nằm ở trình duyệt (api.customer giữ), còn GIÁ, ƯU ĐÃI, SỨC CHỨA và lịch trừ tiền luôn do máy chủ trả (xem trước / đăng ký).
// Mọi lời gọi api.customer đều được chờ (await); lỗi mạng ném ra và được bắt ở mỗi hành động để báo cho khách.
const KEY = PLAN_FLOW_KEY;

const freshAnswers = () => ({
  district: '',
  adults: 2,
  children: 0,
  size: BUSINESS.plan.householdDefault,
  needs: [],
  cuisine: 'viet',
  cuisines: ['viet'],
  proteinPrefs: {},
  avoid: [],
  avoidNote: '',
  meals: BUSINESS.plan.mealsPerWeekDefault,
  budget: null
});

const freshCheckout = () => ({
  frequency: 1,
  startDate: '',
  optionIndex: 0,
  slotId: '',
  // Hướng dẫn giao BẮT BUỘC chọn; mặc định "để ở lễ tân, shipper chụp ảnh" (hàng lạnh để lại thì phải có ảnh bằng chứng).
  instruction: { ...DEFAULT_INSTRUCTION, note: '' },
  name: '',
  phone: '',
  phoneDial: '84', // mã vùng đang chọn ở ô số điện thoại người nhận (không có dấu +)
  phoneVerified: false,
  newsletterOptin: false,
  voucherCode: '',
  street: '',
  ward: '',
  district: '',
  method: 'fresh_credit',
  packId: 'exact',
  lockMenu: false, // chiến dịch chốt món: chỉ true khi khách nhận ưu đãi (xem SeasonalOfferModal)
  addons: [], // add-on Tết đã chọn (mã trong src/shared/domain/campaign.js)
  agree: false
});

const freshState = () => ({
  contact: '',
  leadId: null,
  answers: freshAnswers(),
  profileId: null,
  planId: null,
  chefMenuApplied: false,
  checkout: freshCheckout(),
  result: null,
  waitlist: null,
  refCode: '' // mã mời từ link ?ref=MOVA-AB12; người mời nhận thưởng khi khách này trả gói đầu tiên
});

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const fresh = freshCheckout();
      const checkout = { ...fresh, ...s.checkout, instruction: normalizeInstruction({ ...fresh.instruction, ...(s.checkout && s.checkout.instruction) }) };
      if (checkout.frequency !== 1) {
        checkout.frequency = 1;
        checkout.optionIndex = 0;
        checkout.slotId = '';
      }
      return { ...freshState(), ...s, answers: { ...freshAnswers(), ...s.answers }, checkout };
    }
  } catch {
    // dùng trạng thái mới
  }
  return freshState();
}

const messageOf = (e) => (e && e.code === 'NETWORK_ERROR' ? t('plans.storeErrors.network') : (e && e.message) || t('plans.storeErrors.fallback'));

export const usePlanFlowStore = defineStore('planFlow', {
  state: () => ({
    ...load(),
    // Không lưu: lấy lại từ API
    plan: null,
    options: null,
    preview: null,
    previewRequestId: 0,
    capacity: null, // [{ date, remaining, effective_remaining, cycle_remaining }] của khung giờ đang chọn
    busy: false,
    error: '',
    errorCode: '',
    errorDetails: null,
    cardLinkNeeded: false, // máy chủ báo chưa liên kết thẻ/ví (PAYMENT_TOKEN_REQUIRED): hiện nút liên kết
    // Giao nhanh 24-36 giờ (ĐỀ XUẤT 2.4.0, mặc định tắt ở máy chủ). offer = phản hồi options; hold = chỗ đã giữ cho tuần 1.
    express: { offer: null, hold: null, busy: false, error: '' }
  }),

  getters: {
    areaName: (s) => s.answers.district,
    hasPlan: (s) => Boolean(s.planId),
    /** Ngày giao nào đã hết chỗ (khung giờ hoặc năng lực chu kỳ). */
    fullDates: (s) => (s.capacity ? s.capacity.filter((d) => d.effective_remaining <= 0).map((d) => d.date) : [])
  },

  actions: {
    persist() {
      try {
        const { contact, leadId, answers, profileId, planId, chefMenuApplied, checkout, result, waitlist, refCode } = this;
        localStorage.setItem(KEY, JSON.stringify({ contact, leadId, answers, profileId, planId, chefMenuApplied, checkout, result, waitlist, refCode }));
      } catch {
        // chế độ riêng tư: bỏ qua
      }
    },

    fail(res) {
      this.error = res && res.error ? res.error.message : '';
      this.errorCode = res && res.error ? res.error.code : '';
      this.errorDetails = res && res.error ? res.error.details || null : null;
    },

    /** Xóa lỗi xác thực / thanh toán của Step 3 để không rò rỉ sang Step 1 hoặc Step 2. */
    clearCheckoutErrors() {
      const STEP3_CODES = new Set([
        'AUTH_REQUIRED',
        'PAYMENT_TOKEN_REQUIRED',
        'PHONE_NOT_VERIFIED',
        'CYCLE_BLOCKED',
        'CUTOFF_PASSED',
        'DAY_NOT_AVAILABLE',
        'SLOT_NOT_AVAILABLE'
      ]);
      if (STEP3_CODES.has(this.errorCode) || /xác thực số điện thoại/i.test(String(this.error || ''))) {
        this.error = '';
        this.errorCode = '';
        this.errorDetails = null;
      }
    },

    reset() {
      const refCode = this.refCode; // mã mời giữ lại khi khách làm lại từ đầu
      Object.assign(this, freshState(), { refCode, plan: null, options: null, preview: null, previewRequestId: this.previewRequestId + 1, capacity: null, busy: false, error: '', errorCode: '', errorDetails: null, cardLinkNeeded: false, express: { offer: null, hold: null, busy: false, error: '' } });
      api.customer.reset();
      this.persist();
    },

    /** Lưu mã mời từ link /plans?ref=... */
    setRef(code) {
      const c = String(code || '').trim().toUpperCase();
      if (c !== this.refCode) {
        this.refCode = c;
        this.persist();
      }
    },

    /** Màn đầu: lưu lead ngay khi khách nhập số Zalo hoặc email. */
    async saveContact(raw) {
      try {
        const res = await api.customer.captureLead({ contact: raw, source: 'plans' });
        if (res.status === 'error') {
          this.fail(res);
          return false;
        }
        this.error = '';
        this.contact = raw.trim();
        this.leadId = res.data.lead_id;
        this.persist();
        return true;
      } catch (e) {
        this.error = messageOf(e);
        return false;
      }
    },

    setAnswer(key, value) {
      this.answers[key] = value;
      if (key === 'adults' || key === 'children') {
        const a = Number(this.answers.adults != null ? this.answers.adults : 2);
        const c = Number(this.answers.children != null ? this.answers.children : 0);
        this.answers.size = Math.min(10, Math.max(1, a + c));
        if (c > 0) {
          if (!this.answers.needs.includes('young_child')) this.answers.needs.push('young_child');
          if (!this.answers.avoid.includes('no_spicy')) this.answers.avoid.push('no_spicy');
        }
      } else if (key === 'size') {
        const s = Number(value) || 2;
        this.answers.size = s;
        if ((this.answers.adults || 0) + (this.answers.children || 0) !== s) {
          this.answers.adults = s;
          this.answers.children = 0;
        }
      }
      this.persist();
    },

    applyProfileFromAccount(customer) {
      if (!customer) return;
      this.answers = { ...freshAnswers(), ...surveyAnswersFromProfile(customer) };
      if (!this.contact && (customer.phone || customer.email)) {
        this.contact = customer.phone || customer.email;
      }
      this.persist();
    },

    /** Gửi hồ sơ và dựng thực đơn tuần 1. Trả 'ok' | 'out_of_zone' | 'error'. */
    async submitProfile() {
      this.error = '';
      this.errorCode = '';
      this.errorDetails = null;
      const a = this.answers;
      const restrictions = normalizeRestrictionIds(a.avoid);
      const avoidFreeText = String(a.avoidNote || '').trim();
      try {
        // Món, giá và nhãn dị ứng lấy từ máy chủ trước khi xếp thực đơn (lỗi mạng thì dùng danh mục có sẵn).
        await api.customer.loadDishes().catch(() => null);
        const res = await api.customer.onboardingProfile({
          user_contact: { phone_or_email: this.contact },
          lead_id: this.leadId,
          survey_answers: {
            living_area: a.district,
            household_size: a.size,
            adults_count: a.adults,
            children_count: a.children,
            household_needs: a.needs,
            cuisine: a.cuisine,
            cuisine_preferences: a.cuisines,
            protein_prefs: a.proteinPrefs || {},
            allergies_and_restrictions: restrictions,
            ...(avoidFreeText ? { avoid_free_text: avoidFreeText } : {}),
            weekly_home_meals_count: a.meals,
            weekly_grocery_budget_vnd: a.budget || undefined
          }
        });
        if (res.status === 'error') {
          if (errorKind(res) === 'OUT_OF_ZONE') return 'out_of_zone';
          this.fail(res);
          return 'error';
        }
        this.profileId = res.data.profile_id;
        const planRes = await api.customer.generateMealPlan({ profile_id: this.profileId, week_number: 1, skipAi: true });
        if (planRes.status === 'error') {
          this.fail(planRes);
          return 'error';
        }
        this.planId = planRes.data.plan_id;
        this.plan = planRes.data;
        this.chefMenuApplied = false;
        this.checkout = freshCheckout();
        this.options = null;
        this.preview = null;
        this.persist();
        return 'ok';
      } catch (e) {
        this.error = messageOf(e);
        return 'error';
      }
    },

    async joinWaitlist() {
      try {
        const res = await api.customer.joinWaitlist({ lead_id: this.leadId, contact: this.contact, district: this.answers.district });
        if (res.status === 'error') {
          this.fail(res);
          return false;
        }
        this.waitlist = { district: this.answers.district, position: res.data.position };
        this.persist();
        return true;
      } catch (e) {
        this.error = messageOf(e);
        return false;
      }
    },

    /** Tải lại bản nháp thực đơn. Trả false nếu bản nháp không còn (đã xóa dữ liệu trình duyệt). */
    async reloadPlan() {
      if (!this.planId) return false;
      const res = await api.customer.getPlan(this.planId);
      if (res.status === 'error') return false;
      this.plan = res.data;
      return true;
    },

    async configure(change) {
      const res = await api.customer.configurePlan({ plan_id: this.planId, ...change });
      if (res.status === 'error') {
        this.fail(res);
        return false;
      }
      this.error = '';
      this.plan = res.data;
      if (change.household_size) this.answers.size = res.data.household_size;
      if (change.meals_per_week) this.answers.meals = res.data.meals_per_week;
      this.preview = null;
      this.persist();
      return true;
    },

    answerUpsell(id, value) {
      return this.configure({ upsells: { [id]: value } });
    },

    swap(mealIndex, kind, dishId) {
      return this.configure({ swap: { meal_index: mealIndex, kind, dish_id: dishId } });
    },

    setChefMenuApplied(value) {
      this.chefMenuApplied = Boolean(value);
      this.persist();
    },

    async applyChefMenu(meals) {
      const res = await api.customer.applyChefMenu({ plan_id: this.planId, meals });
      if (res.status === 'error') {
        this.fail(res);
        return false;
      }
      this.plan = res.data;
      this.chefMenuApplied = true;
      this.error = '';
      this.persist();
      return true;
    },

    async useSuggestedMenu() {
      const res = await api.customer.generateMealPlan({ profile_id: this.profileId, week_number: (this.plan && this.plan.week_number) || 1, skipAi: true });
      if (res.status === 'error') {
        this.fail(res);
        return false;
      }
      this.plan = res.data;
      this.chefMenuApplied = false;
      this.error = '';
      this.persist();
      return true;
    },

    async loadOptions() {
      try {
        let res = await api.customer.deliveryOptions({ profile_id: this.profileId, deliveries_per_week: this.checkout.frequency, start_date: this.checkout.startDate });
        if (res.status === 'error') {
          this.fail(res);
          return;
        }
        const c = this.checkout;
        if (
          res.data.cycle_blocked ||
          (res.data.earliest_delivery_date && (!c.startDate || c.startDate < res.data.earliest_delivery_date))
        ) {
          const nextStart = res.data.suggested_start_date || res.data.earliest_delivery_date;
          if (nextStart) c.startDate = nextStart;
          if (res.data.cycle_blocked && nextStart) {
            const reloaded = await api.customer.deliveryOptions({ profile_id: this.profileId, deliveries_per_week: c.frequency, start_date: nextStart });
            if (reloaded.status === 'success') res = reloaded;
          }
        }
        this.options = res.data;
        if (!res.data.cycle_blocked && this.errorCode === 'CYCLE_BLOCKED') {
          this.errorCode = '';
          this.error = '';
          this.errorDetails = null;
        }
        const matchedOpt = c.startDate
          ? res.data.options.find((o) => o.first_delivery_date === c.startDate)
          : null;
        const opt = matchedOpt || res.data.options[c.optionIndex] || res.data.options[0];
        c.optionIndex = Math.max(0, res.data.options.indexOf(opt));
        // Khung đã chọn mà hết chỗ thì bỏ chọn
        if (!opt || !opt.slots.some((s) => s.slot_id === c.slotId)) c.slotId = '';
        if (!c.district && res.data.districts.length) c.district = this.districtForForm(res.data.districts);
        this.persist();
      } catch (e) {
        this.error = messageOf(e);
      }
    },

    districtForForm(districts) {
      const typed = this.answers.district.toLowerCase();
      const direct = districts.find((d) => typed.includes(d.toLowerCase()));
      if (direct) return direct;
      const alias = resolveZoneAlias(this.answers.district);
      if (alias) {
        const matched = districts.find((d) => d.toLowerCase() === alias.district.toLowerCase());
        if (matched) return matched;
      }
      return districts[0];
    },

    /** Sức chứa còn lại của từng ngày giao (khung giờ đã chọn): ngày hết chỗ không cho chọn. */
    async loadCapacity() {
      const c = this.checkout;
      const opt = this.options && this.options.options[c.optionIndex];
      const profile = this.options;
      if (!opt || !c.slotId || !profile) {
        this.capacity = null;
        return;
      }
      try {
        const res = await api.customer.availableSlots(profile.zone_id, BUSINESS.subscription.defaultWeeks * 7, opt.preferred_days, opt.first_delivery_date);
        if (res.status === 'error') {
          this.capacity = null;
          return;
        }
        const slot = res.data.slots.find((s) => s.slot_id === c.slotId);
        this.capacity = slot ? slot.dates.map((d) => ({ date: d.date, remaining: d.remaining, cycle_remaining: d.cycle_remaining, effective_remaining: d.effective_remaining })) : null;
      } catch {
        this.capacity = null;
      }
    },

    scheduleRequest() {
      const c = this.checkout;
      const opt = this.options && this.options.options[c.optionIndex];
      if (!opt || !c.slotId) return null;
      return {
        delivery_frequency: c.frequency === 2 ? 'twice_a_week' : 'once_a_week',
        preferred_days: opt.preferred_days,
        first_dates: opt.first_dates,
        preferred_time_slot: c.slotId,
        delivery_instruction: normalizeInstruction(c.instruction),
        shipping_address: {
          street: c.street.trim(),
          ...(c.ward && c.ward.trim() ? { ward: c.ward.trim() } : {}),
          district: c.district,
          city: this.options.province,
          receiver_name: c.name.trim(),
          // Số Việt Nam giữ 0xxxxxxxxx; số quốc tế gửi E.164 (+819012345678)
          receiver_phone: (normalizeContact(c.phone, { dial: c.phoneDial }) || {}).value || c.phone.trim()
        }
      };
    },

    /** Mã giới thiệu đang áp (từ link mời hoặc ô mã ưu đãi). */
    activeRef() {
      const c = this.checkout;
      return this.refCode || (c.voucherCode && c.voucherCode.startsWith('MOVA-') ? c.voucherCode : '');
    },

    invalidatePreview() {
      this.previewRequestId += 1;
      this.preview = null;
    },

    /** Xem trước giá thật từ máy chủ. Cần đã xác thực SĐT (đăng nhập): chưa thì `needsAuth` và không có giá. */
    async loadPreview(retried = false) {
      this.invalidatePreview();
      const requestId = this.previewRequestId;
      const schedule = this.scheduleRequest();
      if (!schedule) {
        this.preview = null;
        return;
      }
      try {
        const req = withGiftCard({
          profile_id: this.profileId,
          plan_id: this.planId,
          duration_weeks: BUSINESS.subscription.defaultWeeks,
          payment_method: this.checkout.method,
          schedule
        });
        const ref = this.activeRef();
        if (ref) req.referral_code = ref;
        if (this.checkout.lockMenu) req.lock_menu = true;
        if (this.express.hold) req.express = { hold_id: this.express.hold.hold_id, day: this.express.hold.day };
        const res = await api.customer.previewSubscription(req);
        if (requestId !== this.previewRequestId) return;
        if (res.status === 'error') {
          if (res.error.code === PAYMENT_TOKEN_REQUIRED && !retried) return this.recoverTokenRequired(requestId);
          this.fail(res);
          this.preview = null;
          return;
        }
        this.error = '';
        this.errorCode = '';
        this.errorDetails = null;
        this.preview = res.data;
        if (this.checkout.method === 'card') {
          this.cardLinkNeeded = Boolean(res.data.requires_payment_token);
        }
      } catch (e) {
        if (requestId !== this.previewRequestId) return;
        this.error = messageOf(e);
        this.errorCode = 'NETWORK_ERROR';
        this.preview = null;
      }
    },

    /**
     * PAYMENT_TOKEN_REQUIRED: chọn "Thẻ / Ví" khi chưa liên kết. Giữ nguyên tab đang chọn ở 'card' (không văng về Fresh Credit),
     * bật `cardLinkNeeded` để hiển thị danh sách đối tác và nút liên kết ngay tại chỗ, đồng thời giữ số liệu xem trước để UI không trống.
     */
    async recoverTokenRequired(requestId) {
      this.cardLinkNeeded = true;
      this.persist();
      const schedule = this.scheduleRequest();
      if (!schedule) {
        this.preview = null;
        return;
      }
      try {
        const req = withGiftCard({
          profile_id: this.profileId,
          plan_id: this.planId,
          duration_weeks: BUSINESS.subscription.defaultWeeks,
          payment_method: 'fresh_credit',
          schedule
        });
        const ref = this.activeRef();
        if (ref) req.referral_code = ref;
        if (this.checkout.lockMenu) req.lock_menu = true;
        if (this.express.hold) req.express = { hold_id: this.express.hold.hold_id, day: this.express.hold.day };
        const fallback = await api.customer.previewSubscription(req);
        if (requestId !== this.previewRequestId) return;
        if (fallback.status === 'success') {
          this.preview = fallback.data;
          this.error = '';
          this.errorCode = '';
          this.errorDetails = null;
        } else {
          this.preview = null;
          this.fail(fallback);
        }
      } catch (e) {
        if (requestId !== this.previewRequestId) return;
        this.preview = null;
        this.error = messageOf(e);
        this.errorCode = 'NETWORK_ERROR';
      }
    },

    /** Trả tiền và đăng ký. Trả { ok } hoặc { ok:false, kind, message, details }. */
    async submitOrder() {
      const c = this.checkout;
      const schedule = this.scheduleRequest();
      if (!schedule) return { ok: false, kind: 'NO_SCHEDULE', message: t('plans.storeErrors.noSchedule') };
      if (!this.preview?.quote_hash) return { ok: false, kind: 'QUOTE_REQUIRED', message: t('plans.checkout.payBar.quoteRequired') };
      const req = withGiftCard({
        profile_id: this.profileId,
        plan_id: this.planId,
        duration_weeks: BUSINESS.subscription.defaultWeeks,
        payment_method: c.method,
        auto_debit_enabled: c.method !== 'bank_transfer_4w',
        phone_verified: Boolean(c.phoneVerified),
        newsletter_optin: Boolean(c.newsletterOptin),
        schedule,
        expected_quote_hash: this.preview.quote_hash,
        confirm_week1_charge: c.method === 'fresh_credit' && this.preview.fresh_credit.covered
      });
      // Đủ credit cho tuần 1 thì KHÔNG gửi topup_pay_vnd (selectedPackId trả null); thiếu thì gửi giá đúng gói đã chọn.
      if (c.method === 'fresh_credit' && this.selectedPackId()) req.topup_pay_vnd = this.selectedTopupPay();
      if (c.lockMenu) req.lock_menu = true;
      const ref = this.activeRef();
      if (ref) req.referral_code = ref;
      if (this.express.hold) {
        req.express = { hold_id: this.express.hold.hold_id, day: this.express.hold.day };
        req.payment_method = 'fresh_credit'; // giao nhanh trừ Fresh Credit ngay lúc đặt
        req.auto_debit_enabled = true;
      }
      try {
        const res = await api.customer.createSubscription(req);
        if (res.status === 'error') {
          const kind = errorKind(res);
          // Chỗ giữ giao nhanh hết hạn hoặc không còn hợp lệ: bỏ chỗ giữ, khách chọn lại khung.
          if (typeof res.error.code === 'string' && /^EXPRESS_|^LAST_MILE_/.test(res.error.code)) {
            this.express.hold = null;
            this.express.offer = null;
          }
          if (kind === PAYMENT_TOKEN_REQUIRED) {
            this.cardLinkNeeded = true;
            this.persist();
          }
          return { ok: false, kind, message: checkoutErrorMessage(kind, res.error.message), details: res.error };
        }
        // Màn Hoàn tất hiện đúng số phải trả hôm nay như thanh thanh toán đã hiện
        // (buy_pack: chỉ giá gói trả trước, không cộng phí giao — D-09 chưa đổi).
        const payInfo = payTodayInfo(this.preview, req.payment_method, { packPayVnd: this.selectedTopupPay() });
        this.result = {
          ...res.data,
          due_today_vnd: payInfo.amount_vnd > 0 ? payInfo.amount_vnd : res.data.due_today_vnd,
          paid_now_vnd: payInfo.amount_vnd > 0 ? payInfo.amount_vnd : res.data.paid_now_vnd,
          delivery_fee_per_week_vnd: res.data.delivery_fee_per_week_vnd ?? this.preview?.delivery_fee_per_week_vnd ?? null,
          planSummary: this.summary()
        };
        this.persist();
        return { ok: true };
      } catch (e) {
        return { ok: false, kind: 'NETWORK_ERROR', message: messageOf(e) };
      }
    },

    /** Các khung giao nhanh thực hiện được (máy chủ trả enabled=false khi tính năng tắt: panel tự ẩn). Không làm hỏng luồng thường nếu lỗi. */
    async loadExpress() {
      const schedule = this.scheduleRequest();
      const x = this.express;
      const street = String(schedule?.shipping_address?.street || '').trim();
      const earliestCycle = this.options?.earliest_delivery_date;
      if (!schedule || !street || earliestCycle) {
        x.offer = null;
        x.error = '';
        return;
      }
      x.busy = true;
      x.error = '';
      try {
        const res = await api.customer.expressOptions({ profile_id: this.profileId, plan_id: this.planId, duration_weeks: BUSINESS.subscription.defaultWeeks, schedule });
        x.offer = res.status === 'error' ? null : res.data;
        if (res.status === 'error' && res.error.code !== 'AUTH_REQUIRED') x.error = res.error.message;
      } catch (e) {
        x.offer = null;
      } finally {
        x.busy = false;
      }
    },

    /** Giữ chỗ một khung giao nhanh cho tuần 1 (có hạn). Thành công thì chuyển sang trả bằng Fresh Credit và tính lại giá. */
    async chooseExpress(slot) {
      const x = this.express;
      const schedule = this.scheduleRequest();
      if (!schedule || !x.offer || !x.offer.last_mile) return false;
      x.busy = true;
      x.error = '';
      try {
        const res = await api.customer.holdExpress({
          profile_id: this.profileId, plan_id: this.planId, duration_weeks: BUSINESS.subscription.defaultWeeks, schedule,
          request_id: x.offer.last_mile.request_id, day: slot.day, slot_id: slot.slot_id
        });
        if (res.status === 'error') {
          x.error = res.error.message;
          await this.loadExpress();
          return false;
        }
        x.hold = res.data;
        this.checkout.method = 'fresh_credit';
        await this.loadPreview();
        return true;
      } finally {
        x.busy = false;
      }
    },

    /** Bỏ giao nhanh: nhả chỗ đã giữ (nếu có) và tính lại giá theo lịch thường. */
    async dropExpress() {
      const x = this.express;
      const held = x.hold;
      x.hold = null;
      if (held) await api.customer.releaseExpress({ hold_id: held.hold_id }).catch(() => null);
      await this.loadPreview();
      await this.loadExpress();
    },

    /** Gói Suất ăn trả trước đang chọn ở bước thanh toán bằng Fresh Credit (mã gói máy chủ chọn sẵn hoặc một gói lớn hơn). */
    selectedPackId() {
      const f = this.preview && this.preview.fresh_credit;
      if (!f || f.covered) return null;
      if (this.checkout.packId === 'exact') return f.pack_id;
      return f.packs.some((p) => p.pack_id === this.checkout.packId) ? this.checkout.packId : f.pack_id;
    },

    selectedTopupPay() {
      const f = this.preview && this.preview.fresh_credit;
      if (!f) return 0;
      const id = this.selectedPackId();
      if (!id) return 0;
      const pack = id === f.pack_id ? f : f.packs.find((p) => p.pack_id === id);
      return pack ? pack.pay_vnd : f.pay_vnd;
    },

    /** Fresh Credit chưa đủ: tạo lệnh mua gói để khách chuyển khoản, tiền về mới kích hoạt được gói. */
    async orderSelectedPack() {
      const id = this.selectedPackId();
      if (!id) return { ok: false, message: t('plans.storeErrors.noPack') };
      try {
        const res = await api.customer.topUpCredit({ pack_id: id });
        if (res.status === 'error') return { ok: false, message: res.error.message };
        return { ok: true, order: res.data };
      } catch (e) {
        return { ok: false, message: messageOf(e) };
      }
    },

    summary() {
      const p = this.plan;
      return p ? { household_size: p.household_size, meals_per_week: p.meals_per_week, week_value_vnd: p.week_value_vnd } : null;
    }
  }
});
