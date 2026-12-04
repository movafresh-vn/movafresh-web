import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { read } from './helpers/asyncScan';
import {
  hasCycleOverlap,
  isDateCycleBlocked,
  isDateKnownClosed,
  isSlotSelectable,
  pickEarliestFeasibleDate,
  resolveDateCardState,
  resolveMinDeliveryDate
} from '../domain/deliveryDates';
import { DISHES } from '../data/catalog';
import { dishImageFor } from '../utils/assets';
import { createPlanDrafts } from '../api/planDraft';
import { CUSTOMER_ROUTES } from '../api/routes';
import { usePlanFlowStore } from '../../stores/usePlanFlowStore';

function makeDay(date, dayName, slots, extra = {}) {
  return {
    delivery_date: date,
    day_name: dayName,
    is_holiday: false,
    batch_locked: false,
    slots,
    ...extra
  };
}

const openSlot = (id = 'early_morning_06_08', label = '06:00–08:00', remaining = 5) => ({
  slot_id: id,
  label,
  available: remaining > 0,
  remaining,
  reason: remaining > 0 ? null : 'slot_full'
});

const closedSlot = (id = 'early_morning_06_08', label = '06:00–08:00', reason = 'cutoff_passed') => ({
  slot_id: id,
  label,
  available: false,
  remaining: 0,
  reason
});

describe('W2: chọn ngày giao khả dụng sớm nhất & đồng bộ bảng ngày', () => {
  it('bỏ qua ngày quá giờ chốt sổ, hết suất, ngày lễ, lô đã chốt và trùng chu kỳ để chọn ngày + khung giờ mở đầu tiên', () => {
    const dates = [
      makeDay('2026-11-28', 'saturday', [closedSlot('s1', '06:00–08:00', 'cutoff_passed'), closedSlot('s2', '10:00–12:00', 'lead_time_not_met')]),
      makeDay('2026-11-29', 'sunday', [openSlot('s1', '06:00–08:00', 8)], { is_holiday: true }),
      makeDay('2026-11-30', 'monday', [openSlot('s1', '06:00–08:00', 8)], { batch_locked: true }),
      makeDay('2026-12-01', 'tuesday', [openSlot('s1', '06:00–08:00', 0), openSlot('s2', '17:00–19:00', 4)]),
      makeDay('2026-12-02', 'wednesday', [openSlot('s1', '06:00–08:00', 9)])
    ];

    const picked = pickEarliestFeasibleDate(dates);
    expect(picked).not.toBeNull();
    expect(picked.delivery_date).toBe('2026-12-01');
    expect(picked.slot_id).toBe('s2');
    expect(resolveMinDeliveryDate(dates)).toBe('2026-12-01');
  });

  it('tôn trọng earliestCycleDate và bỏ qua các ngày nằm trong chu kỳ hiện tại', () => {
    const dates = [
      makeDay('2026-12-01', 'tuesday', [openSlot('s1', '06:00–08:00', 6)]),
      makeDay('2026-12-08', 'tuesday', [openSlot('s1', '06:00–08:00', 4)])
    ];
    const picked = pickEarliestFeasibleDate(dates, '2026-12-08');
    expect(picked?.delivery_date).toBe('2026-12-08');
    expect(resolveMinDeliveryDate(dates, '2026-12-08')).toBe('2026-12-08');
  });

  it('giữ nguyên ngày tương lai hợp lệ ngoài cửa sổ 14 ngày thay vì ép quay về ngày sớm nhất', () => {
    const dates = [
      makeDay('2026-11-28', 'saturday', [closedSlot()]),
      makeDay('2026-11-30', 'monday', [openSlot('s1', '06:00–08:00', 5)])
    ];
    expect(isDateKnownClosed(dates, '2026-11-28')).toBe(true);
    expect(isDateKnownClosed(dates, '2026-11-30', 's1')).toBe(false);
    expect(isDateKnownClosed(dates, '2026-12-22')).toBe(false);
  });

  it('trả về trạng thái Date Group Card rõ ràng: Sớm nhất vs Đã chốt sổ vs Hết chỗ', () => {
    const d0 = makeDay('2026-11-28', 'saturday', [closedSlot('s1', '06:00–08:00', 'cutoff_passed')]);
    const d1 = makeDay('2026-11-30', 'monday', [openSlot('s1', '06:00–08:00', 5)]);
    const d2 = makeDay('2026-12-01', 'tuesday', [closedSlot('s1', '06:00–08:00', 'slot_full')]);

    expect(resolveDateCardState(d0, null, '2026-11-30')).toMatchObject({ isClosed: true, statusTag: 'Đã chốt sổ', statusKind: 'closed' });
    expect(resolveDateCardState(d1, null, '2026-11-30')).toMatchObject({ isClosed: false, isEarliest: true, statusTag: 'Sớm nhất', statusKind: 'earliest' });
    expect(resolveDateCardState(d2, null, '2026-11-30')).toMatchObject({ isClosed: true, statusTag: 'Hết chỗ', statusKind: 'closed' });
    expect(isSlotSelectable(d1, openSlot('s1', '06:00–08:00', 0))).toBe(false);
  });

  it('StepCheckout.vue ràng buộc #first-date :min, banner Sớm nhất khả dụng và bố cục nút 2 phần không dính chữ', () => {
    const src = [
      read('components/plans/StepCheckout.vue'),
      read('components/plans/checkout/CheckoutDeliverySection.vue'),
      read('components/plans/checkout/useCheckoutDates.js')
    ].join('\n');
    const plansVi = read('shared/i18n/locales/vi/plans.js');
    expect(src).toMatch(/:min="minSelectableDate \|\| undefined"/);
    expect(src).toMatch(/plans\.checkout\.delivery\.earliestLabel/);
    expect(plansVi).toMatch(/Sớm nhất khả dụng:/);
    expect(src).toMatch(/pickEarliestFeasibleDate/);
    expect(src).toMatch(/slot-left[\s\S]*slot-right-pill/);
  });

  it('StepAbout.vue bỏ emoji nổi giữa ảnh và ProfileTab.vue chuẩn hóa checkbox sang pill card', () => {
    const about = read('components/plans/StepAbout.vue');
    expect(about).not.toMatch(/art-center-illustration|center-emoji/);

    const profile = read('components/dashboard/ProfileTab.vue');
    expect(profile).toMatch(/choice-pill-input/);
    expect(profile).toMatch(/inline-flex/);
    expect(profile).toMatch(/min-height:\s*44px/);
  });

  it('routes & StepCheckout: gửi auth optional cho deliveryOptions/availableDates, đồng bộ from_date tương lai và giữ mốc Sớm nhất', () => {
    expect(CUSTOMER_ROUTES.deliveryOptions[2]).not.toEqual({ auth: false });
    expect(CUSTOMER_ROUTES.availableDates[2]).not.toEqual({ auth: false });

    const checkout = [
      read('components/plans/StepCheckout.vue'),
      read('components/plans/checkout/CheckoutPaymentSection.vue'),
      read('components/plans/checkout/useCheckoutDates.js')
    ].join('\n');
    expect(checkout).toContain('baseAvailDates');
    expect(checkout).toContain('loadAvailableDates(c.startDate || null, prevZoneId)');
    expect(checkout).toContain('fc-summary-box');
    expect(checkout).toContain('bank-sample-card');
  });

  it('usePlanFlowStore.loadOptions tự nâng ngày cũ lên earliest_delivery_date khi bị cycle_blocked', async () => {
    setActivePinia(createPinia());
    const store = usePlanFlowStore();
    store.profileId = 'prof_1';
    store.checkout.startDate = '2026-12-03';
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        status: 'success',
        data: {
          zone_id: 'Z1',
          zone_name: 'Quận 1',
          province: 'TP.HCM',
          districts: ['Quận 1'],
          earliest_delivery_date: '2027-01-04',
          suggested_start_date: '2027-01-04',
          cycle_blocked: true,
          options: [{ preferred_days: ['monday'], first_delivery_date: '2027-01-04', first_dish_change_deadline: '2027-01-02T01:00:00Z', slots: [{ slot_id: 'early_morning_06_08', label: 'Sáng sớm' }] }]
        }
      })
    });
    const { api } = await import('../api');
    const spy = vi.spyOn(api.customer, 'deliveryOptions').mockResolvedValueOnce({
      status: 'success',
      data: {
        zone_id: 'Z1',
        province: 'TP.HCM',
        districts: ['Quận 1'],
        earliest_delivery_date: '2027-01-04',
        suggested_start_date: '2027-01-04',
        cycle_blocked: true,
        options: [{ preferred_days: ['monday'], first_dates: { monday: '2026-12-07' }, first_delivery_date: '2026-12-07', slots: [{ slot_id: 'early_morning_06_08', label: 'Sáng' }] }]
      }
    }).mockResolvedValueOnce({
      status: 'success',
      data: {
        zone_id: 'Z1',
        province: 'TP.HCM',
        districts: ['Quận 1'],
        earliest_delivery_date: '2027-01-04',
        suggested_start_date: '2027-01-04',
        cycle_blocked: false,
        options: [{ preferred_days: ['monday'], first_dates: { monday: '2027-01-04' }, first_delivery_date: '2027-01-04', slots: [{ slot_id: 'early_morning_06_08', label: 'Sáng' }] }]
      }
    });
    await store.loadOptions();
    expect(store.checkout.startDate).toBe('2027-01-04');
    expect(store.options.cycle_blocked).toBe(false);
    expect(spy).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });

  it('StepMenu hỗ trợ xem 4 tuần, gom 2 stepper 1 hàng; /menus, DishDetailModal, JourneySection và WeeksTab hiển thị đúng', () => {
    const drafts = createPlanDrafts();
    const { out } = drafts.createProfile({
      req: { user_contact: { phone_or_email: '0901234567' }, survey_answers: { living_area: 'Quận 1', household_size: 2, weekly_home_meals_count: 5 } },
      zone: { zone_id: 'Z1', zone_name: 'Q1', province: 'TP.HCM' }
    });
    const generated = drafts.generate({ profileId: out.profile_id, weekNumber: 1 });
    expect(generated.view.weeks_menus).toHaveLength(4);
    expect(generated.view.weeks_menus.map((w) => w.week_number)).toEqual([1, 2, 3, 4]);

    const menuSrc = read('components/plans/StepMenu.vue');
    expect(menuSrc).toContain('step2-week-tabs');
    expect(menuSrc).toContain('projected-week-note');
    expect(menuSrc).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');

    const highlandSrc = read('components/store/HighlandStorySection.vue');
    expect(highlandSrc).toContain('timeline-list');
    expect(highlandSrc).not.toContain('Thổ nhưỡng');
    expect(highlandSrc).not.toContain('Terroir');

    const modalSrc = read('components/modals/DishDetailModal.vue');
    expect(modalSrc).toContain('{{ nutrition.protein_g }}<span class="n-unit">g</span>');

    const menusSrc = read('views/MenusView.vue');
    expect(menusSrc).not.toContain('đặc sản Terroir');
    expect(menusSrc).toContain('dishImageFor(dish)');

    const weeksSrc = read('components/dashboard/WeeksTab.vue');
    expect(weeksSrc).toContain('/${y}');

    for (const d of Object.values(DISHES)) {
      expect(dishImageFor(d)).toMatch(/\/images\/figma\/.+/);
    }
  });

  it('Guest -> Login/OTP có earliest_delivery_date xa hơn: store tự nâng ngày, khớp optionIndex, xóa CYCLE_BLOCKED & StepCheckout dùng bộ chọn 2 tầng gọn', async () => {
    setActivePinia(createPinia());
    const store = usePlanFlowStore();
    store.profileId = 'prof_guest';
    store.checkout.startDate = '2026-12-03';
    store.checkout.optionIndex = 1;
    store.checkout.slotId = 'early_morning_06_08';
    store.errorCode = 'CYCLE_BLOCKED';
    store.error = 'Đã có gói';
    store.errorDetails = { earliest_delivery_date: '2027-05-31' };

    const { api } = await import('../api');
    const spy = vi.spyOn(api.customer, 'deliveryOptions').mockResolvedValueOnce({
      status: 'success',
      data: {
        zone_id: 'Z1',
        province: 'TP.HCM',
        districts: ['Quận 1'],
        earliest_delivery_date: '2027-05-31',
        suggested_start_date: '2027-05-31',
        cycle_blocked: true,
        options: [
          { preferred_days: ['monday'], first_delivery_date: '2026-12-07', slots: [{ slot_id: 'early_morning_06_08', label: 'Sáng sớm' }] },
          { preferred_days: ['thursday'], first_delivery_date: '2026-12-03', slots: [{ slot_id: 'early_morning_06_08', label: 'Sáng sớm' }] }
        ]
      }
    }).mockResolvedValueOnce({
      status: 'success',
      data: {
        zone_id: 'Z1',
        province: 'TP.HCM',
        districts: ['Quận 1'],
        earliest_delivery_date: '2027-05-31',
        suggested_start_date: '2027-05-31',
        cycle_blocked: false,
        options: [
          { preferred_days: ['monday'], first_delivery_date: '2027-05-31', slots: [{ slot_id: 'early_morning_06_08', label: 'Sáng sớm' }] },
          { preferred_days: ['thursday'], first_delivery_date: '2027-06-03', slots: [{ slot_id: 'early_morning_06_08', label: 'Sáng sớm' }] }
        ]
      }
    });

    await store.loadOptions();
    expect(store.checkout.startDate).toBe('2027-05-31');
    expect(store.checkout.optionIndex).toBe(0);
    expect(store.options.cycle_blocked).toBe(false);
    expect(store.errorCode).toBe('');
    expect(store.errorDetails).toBeNull();
    spy.mockRestore();

    const checkoutSrc = [
      read('components/plans/StepCheckout.vue'),
      read('components/plans/checkout/CheckoutDeliverySection.vue'),
      read('components/plans/checkout/useCheckoutDates.js')
    ].join('\n');
    expect(checkoutSrc).toContain('selectableAvailDates');
    expect(checkoutSrc).toContain('date-pills-grid');
    expect(checkoutSrc).toContain('schedule-sync-summary');
    expect(checkoutSrc).toContain('reconcileDatesAfterAuthChange');
    expect(checkoutSrc).toContain('date-reconcile-notice');
  });

  it('PromoBar 1 dòng mobile ẩn trên / và ZMP, chỉ hiện ở /plans; DishDetailModal, WeekCard và WeeksTab chuẩn responsive', () => {
    const appSrc = read('App.vue');
    expect(appSrc).not.toContain('route.path === \'/\' && !inMiniApp');
    expect(appSrc).toContain("route.path.startsWith('/plans') && !inMiniApp");

    const promoSrc = read('components/common/PromoBar.vue');
    expect(promoSrc).toContain('promo-close');
    expect(promoSrc).toContain('mova_promo_dismissed');
    expect(promoSrc).toContain('!inMiniApp');
    expect(promoSrc).toContain('max-height: 40px');

    const modalSrc = read('components/modals/DishDetailModal.vue');
    expect(modalSrc).toContain('hero-top-actions');
    expect(modalSrc).toMatch(/\.zero-badge\s*\{[^}]*white-space:\s*nowrap/);
    expect(modalSrc).toMatch(/\.portion-badge\s*\{[^}]*white-space:\s*nowrap/);

    const weekCardSrc = read('components/dashboard/WeekCard.vue');
    expect(weekCardSrc).toMatch(/\.foot-actions\s*\{[^}]*gap:\s*12px/);
    expect(weekCardSrc).toMatch(/\.extra-submit-btn\s*\{[^}]*margin-top:\s*14px/);

    const weeksTabSrc = read('components/dashboard/WeeksTab.vue');
    expect(weeksTabSrc).toContain('pl-btn outline skip-action-btn');
    expect(weeksTabSrc).toContain('weeks-tab-skip-btn');
  });

  it('Interval Overlap đa gói realtime: Case 1 (Lan 07/12 & 03/05), Case 2 (Hủy/Dừng giải phóng), Case 3 (Hoàn tất không chặn)', () => {
    // Case 1: 2 gói cách xa nhau [2026-12-07..2027-01-03] & [2027-05-03..2027-05-30]
    const occupied = [
      { start: '2026-12-07', end: '2027-01-03' },
      { start: '2027-05-03', end: '2027-05-30' }
    ];
    expect(hasCycleOverlap(occupied, '2026-12-14', 4)).toEqual(occupied[0]);
    expect(hasCycleOverlap(occupied, '2027-01-04', 4)).toBeNull();
    expect(hasCycleOverlap(occupied, '2027-04-05', 4)).toBeNull();
    expect(hasCycleOverlap(occupied, '2027-04-12', 4)).toEqual(occupied[1]);
    expect(hasCycleOverlap(occupied, '2027-05-31', 4)).toBeNull();

    const dates = [
      makeDay('2026-12-28', 'monday', [openSlot('s1', '06:00–08:00', 5)]),
      makeDay('2027-01-04', 'monday', [openSlot('s1', '06:00–08:00', 5)]),
      makeDay('2027-04-05', 'monday', [openSlot('s1', '06:00–08:00', 5)]),
      makeDay('2027-04-12', 'monday', [closedSlot('s1', '06:00–08:00', 'cycle_overlap')], { cycle_blocked: true })
    ];
    expect(pickEarliestFeasibleDate(dates, '2027-01-04', occupied)?.delivery_date).toBe('2027-01-04');
    expect(isDateKnownClosed(dates, '2027-04-05', 's1', '2027-01-04', occupied)).toBe(false);
    expect(isDateKnownClosed(dates, '2027-04-12', 's1', '2027-01-04', occupied)).toBe(true);
    expect(resolveDateCardState(dates[3], '2027-01-04', '2027-01-04', occupied).statusKind).toBe('blocked');

    // Case 2 & 3: sau khi hủy/dừng hoặc hoàn tất -> occupied = [], earliest = null -> cho đặt ngày sớm nhất kế tiếp
    const freedDates = [
      makeDay('2026-12-03', 'thursday', [openSlot('s1', '06:00–08:00', 5)]),
      makeDay('2026-12-07', 'monday', [openSlot('s1', '06:00–08:00', 5)])
    ];
    expect(isDateCycleBlocked('2026-12-03', null, [])).toBe(false);
    expect(pickEarliestFeasibleDate(freedDates, null, [])?.delivery_date).toBe('2026-12-03');
  });

  it('Inline OTP, StepAbout, StepMenu mobile order, WeeklyShowcaseSection & MovaBox3D đạt chuẩn thiết kế mới', () => {
    const checkoutSrc = `${read('components/plans/StepCheckout.vue')}\n${read('components/plans/checkout/CheckoutRecipientSection.vue')}`;
    expect(checkoutSrc).toContain('inline-otp-box');
    expect(checkoutSrc).not.toContain('otp-modal-backdrop');

    const aboutSrc = read('components/plans/StepAbout.vue');
    expect(aboutSrc).not.toContain('Terroir');
    expect(aboutSrc).toMatch(/\.context-commitment-box\s*\{[^}]*margin-top:\s*var\(--mob-gap-commitment/);

    const menuSrc = read('components/plans/StepMenu.vue');
    expect(menuSrc).toContain("grid-template-areas: 'people' 'price' 'meals' 'upsell'");

    const showcaseSrc = read('components/store/WeeklyShowcaseSection.vue');
    expect(showcaseSrc).toContain('DishDetailModal');
    expect(showcaseSrc).toContain('dish-tile');
    expect(showcaseSrc).not.toContain('audience-badge');

    const boxSrc = read('components/store/MovaBox3D.vue');
    expect(boxSrc).not.toContain('box3d-legend');
    expect(boxSrc).not.toContain('lite-box');
  });
});
