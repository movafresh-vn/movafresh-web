import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  clockBannerText, deliveryFeeAdminText, deliveryFeeAnomalyText, deliveryFeeCustomerText,
  derivePaymentShortfall, normalizeClock, normalizeMilestones
} from '../domain/chargeLabels.js';
import { adaptOverview, adaptWeeks } from '../api/adapters/account.js';
import { adaptTracking } from '../api/adapters/tracking.js';
import { createCustomerApi } from '../api/customerApi.js';
import { serverNow, syncServerTime } from '../utils/time.js';

const read = (rel) => readFileSync(resolve(process.cwd(), 'src', rel), 'utf8');

const CLOCK_DEV = {
  business_at: '2027-01-02T08:00:00+07:00',
  real_at: '2026-12-29T13:00:00+07:00',
  clock_source: 'dev_clock',
  dev: true,
  label_vi: 'Đồng hồ DEV'
};
const SHORTFALL_BAO = {
  needs_topup: true,
  week_index: 1,
  amount_vnd: 498000,
  balance_vnd: 111000,
  shortfall_vnd: 387000,
  action: 'buy_pack',
  action_label_vi: 'Mua thêm Gói Fresh Credit',
  suggested_pack: { pack_id: 'p1', pay_vnd: 500000, credit_received_vnd: 550000, bonus_vnd: 50000 },
  charge: { at: '2027-01-02T08:00:00+07:00', label_vi: '08:00 02/01/2027' },
  cutoff: { at: '2027-01-02T08:00:00+07:00', label_vi: '08:00 02/01/2027' },
  past_cutoff: false
};

describe('phí giao khách: chỉ Phí giao: Xđ', () => {
  it('Hà 50k lịch sử không zone/km vẫn hiện; Lan 35k; null là —, không bịa', () => {
    expect(deliveryFeeCustomerText({ delivery_fee_vnd: 50000 })).toBe('Phí giao: 50.000đ');
    expect(deliveryFeeCustomerText({ delivery_fee_vnd: 50000, delivery_fee_zone: null, delivery_distance_km: null }))
      .toBe('Phí giao: 50.000đ');
    expect(deliveryFeeCustomerText({ delivery_fee_vnd: 35000, delivery_fee_zone: 3, delivery_distance_km: 19.9 }))
      .toBe('Phí giao: 35.000đ');
    expect(deliveryFeeCustomerText({ delivery_fee_vnd: null })).toBe('—');
    expect(deliveryFeeCustomerText({})).toBe('—');
    expect(deliveryFeeCustomerText(null)).toBe('—');
  });

  it('admin vẫn thấy distance/formula/source + anomaly', () => {
    const admin = deliveryFeeAdminText({ delivery_fee_vnd: 50000, delivery_distance_km: 19.9, distance_source: 'estimated' });
    expect(admin).toMatch(/19,9 km \(ước tính\)/);
    expect(admin).toMatch(/3\.320đ\/km/);
    expect(deliveryFeeAnomalyText(50000, 4, 19.9)).toMatch(/66\.100đ/);
    expect(read('ops/views/logistics/HybridDispatchView.vue')).toContain('deliveryFeeAdminText');
  });

  it('màn khách + i18n VI/EN không còn km/vùng/giải thích/anomaly phí', () => {
    const customerFiles = [
      'components/dashboard/WeekCard.vue', 'components/dashboard/CreditTab.vue',
      'components/dashboard/RenewCard.vue', 'components/shared/PaymentBreakdown.vue',
      'components/plans/checkout/CheckoutPayBar.vue', 'components/plans/StepDone.vue',
      'components/plans/ExpressPanel.vue', 'views/OrderTrackingView.vue', 'views/DashboardView.vue'
    ];
    for (const rel of customerFiles) {
      const src = read(rel);
      expect(src, rel).not.toMatch(/deliveryFeeAnomalyText|feeAnomaly|delivery_fee_zone|delivery_distance_km|deliveryFeeKnownNote|deliveryFeeProvisionalNote/);
    }
    for (const lang of ['vi', 'en']) {
      const plans = read(`shared/i18n/locales/${lang}/plans.js`);
      const account = read(`shared/i18n/locales/${lang}/account.js`);
      expect(plans).not.toMatch(/deliveryFeeKnownNote|deliveryFeeProvisionalNote|deliveryFeeUnknown|\/ lần giao/);
      expect(account).not.toMatch(/deliveryFeeNote|chưa xác định vùng|zone is unknown/);
    }
    expect(read('shared/i18n/locales/vi/plans.js')).toContain("deliveryFeeLbl: 'Phí giao:'");
    expect(read('shared/i18n/locales/en/plans.js')).toContain("deliveryFeeLbl: 'Delivery fee:'");
    expect(read('components/shared/PaymentBreakdown.vue')).not.toContain('feeAnomaly');
  });

  it('adapter khách chỉ giữ delivery_fee_vnd, bỏ zone/km/note', () => {
    const out = adaptWeeks({
      subscription: null,
      weeks: [{
        week_index: 1, status: 'locked', editable: false, deadline_at: '2027-01-02T08:00:00+07:00',
        delivery_date: '2027-01-04', meals: [], amount_vnd: 289000,
        delivery_fee_vnd: 50000, delivery_fee_zone: 4, delivery_distance_km: 19.9,
        delivery_fee_note_vi: 'cơ sở admin', distance_source: 'estimated'
      }]
    });
    expect(out.weeks[0].delivery_fee_vnd).toBe(50000);
    expect(out.weeks[0]).not.toHaveProperty('delivery_fee_zone');
    expect(out.weeks[0]).not.toHaveProperty('delivery_distance_km');
    expect(out.weeks[0]).not.toHaveProperty('delivery_fee_note_vi');
    const t = adaptTracking({ order_state: 'LOCKED', delivery_fee_vnd: 50000, delivery_fee_zone: 4, delivery_distance_km: 19.9 });
    expect(t.delivery_fee_vnd).toBe(50000);
    expect(t).not.toHaveProperty('delivery_fee_zone');
    expect(t).not.toHaveProperty('delivery_distance_km');
    expect(adaptTracking({ order_state: 'LOCKED', delivery_fee_vnd: null }).delivery_fee_vnd).toBeNull();
  });
});

describe('payment_shortfall backend + fallback một chỗ', () => {
  it('overview: Bảo thiếu 387k + nút/action/pack/charge/cutoff đồng bộ', () => {
    const o = adaptOverview({
      customer: { id: 'bao' }, subscription: null,
      credit: { real_vnd: 111000, promo_vnd: 0, total_vnd: 111000 },
      clock: CLOCK_DEV, payment_shortfall: SHORTFALL_BAO, alert: null, weeks: []
    });
    expect(o.payment_shortfall).toMatchObject({
      needs_topup: true, amount_vnd: 498000, balance_vnd: 111000, shortfall_vnd: 387000,
      action: 'buy_pack', action_label_vi: 'Mua thêm Gói Fresh Credit', past_cutoff: false
    });
    expect(o.alert.shortfall_vnd).toBe(387000);
    expect(o.alert.week_index).toBe(0);
    expect(o.alert.suggested_topup.pack_id).toBe('p1');
    expect(o.alert.charge_label).toBe('08:00 02/01/2027');
    expect(o.clock.is_dev).toBe(true);
  });

  it('weeks + tracking cùng object; past_cutoff giữ nguyên backend', () => {
    const past = { ...SHORTFALL_BAO, past_cutoff: true };
    const out = adaptWeeks({
      subscription: null, clock: CLOCK_DEV, payment_shortfall: past,
      weeks: [{
        week_index: 1, status: 'editable', editable: false, deadline_at: '2027-01-02T08:00:00+07:00',
        delivery_date: '2027-01-04', meals: [], amount_vnd: 498000, delivery_fee_vnd: 35000,
        phase_label_vi: 'Chưa đủ số dư — chưa chốt trừ tiền'
      }]
    });
    expect(out.weeks[0].payment_shortfall.shortfall_vnd).toBe(387000);
    expect(out.weeks[0].payment_shortfall.past_cutoff).toBe(true);
    expect(out.weeks[0].shortfall_vnd).toBe(387000);
    expect(out.weeks[0].phase_label_vi).toMatch(/Chưa đủ số dư/);
    const t = adaptTracking({
      order_state: 'DRAFT', clock: CLOCK_DEV, payment_shortfall: past,
      phase_label_vi: 'Chưa đủ số dư — chưa chốt trừ tiền', delivery_fee_vnd: 35000
    });
    expect(t.payment_shortfall.shortfall_vnd).toBe(387000);
    expect(t.shortfall_vnd).toBe(387000);
    expect(t.phase_label_vi).toMatch(/Chưa đủ số dư/);
  });

  it('thiếu field: fallback suy từ credit + tuần chưa trừ; đã trừ thì không cảnh báo', () => {
    const derived = derivePaymentShortfall({
      credit: { total_vnd: 111000 },
      weeks: [
        { week_index: 1, amount_vnd: 498000, held_reason: 'insufficient_credit' },
        { week_index: 2, amount_vnd: 498000 }
      ]
    });
    expect(derived).toMatchObject({ needs_topup: true, shortfall_vnd: 885000, total_unpaid_vnd: 996000, unpaid_week_count: 2, source: 'derived' });
    expect(derivePaymentShortfall({
      credit: { total_vnd: 111000 },
      weeks: [{ week_index: 1, amount_vnd: 498000, charged_at: '2027-01-02T08:00:00+07:00' }]
    })).toBeNull();
    // Tuần đã giữ đủ tiền (held) không báo thiếu oan.
    expect(derivePaymentShortfall({
      balanceVnd: 4000,
      weeks: [{ week_index: 1, payable_vnd: 450000, hold_state: 'held', held_real_vnd: 400000, held_promo_vnd: 50000 }]
    })).toBeNull();
    const o = adaptOverview({
      customer: { id: 'bao' }, subscription: null,
      credit: { real_vnd: 111000, promo_vnd: 0, total_vnd: 111000 },
      alert: null,
      weeks: [{ week_index: 1, amount_vnd: 498000, held_reason: 'insufficient_credit' }]
    });
    expect(o.alert.shortfall_vnd).toBe(387000);
    expect(o.payment_shortfall.source).toBe('derived');
  });

  it('backend cũ needs_topup=false nhưng tổng tuần > số dư thì vẫn cảnh báo (root cause Bảo)', () => {
    const o = adaptOverview({
      customer: { id: 'bao' }, subscription: null,
      credit: { real_vnd: 111000, promo_vnd: 0, total_vnd: 111000 },
      payment_shortfall: { needs_topup: false, amount_vnd: 498000, balance_vnd: 111000, shortfall_vnd: 0 },
      alert: null,
      weeks: [{ week_index: 1, amount_vnd: 498000, held_reason: 'insufficient_credit' }]
    });
    expect(o.alert.shortfall_vnd).toBe(387000);
    expect(o.payment_shortfall.needs_topup).toBe(true);
  });

  it('Dashboard/WeekCard/CreditTab cùng render shortfall + nút mua thêm', () => {
    expect(read('views/DashboardView.vue')).toContain('dash-topup-btn');
    expect(read('components/dashboard/WeekCard.vue')).toContain('week.payment_shortfall');
    expect(read('components/dashboard/WeekCard.vue')).toContain('week-topup-btn');
    const credit = read('components/dashboard/CreditTab.vue');
    expect(credit).toContain('derivePaymentShortfall');
    expect(credit).toContain('credit-topup-btn');
    expect(credit).not.toMatch(/payable > balance && w\.hold_state/);
  });
});

describe('clock backend + dev banner + sync serverNow', () => {
  it('normalizeClock + banner tách giờ nghiệp vụ/giờ thật; không dev thì ẩn', () => {
    const clock = normalizeClock({ clock: CLOCK_DEV });
    expect(clock).toMatchObject({ business_at: CLOCK_DEV.business_at, real_at: CLOCK_DEV.real_at, is_dev: true });
    const banner = clockBannerText(clock, (iso) => iso.slice(0, 16));
    expect(banner).toContain('Giờ nghiệp vụ: 2027-01-02T08:00');
    expect(banner).toContain('Giờ thật: 2026-12-29T13:00');
    expect(clockBannerText({ business_at: CLOCK_DEV.business_at, clock_source: 'real' })).toBeNull();
    expect(read('views/DashboardView.vue')).toContain('dev-clock-banner');
    expect(read('views/OrderTrackingView.vue')).toContain('dev-clock-banner');
  });

  it('customer API sync serverNow từ clock mọi response', async () => {
    syncServerTime(new Date().toISOString());
    const api = createCustomerApi({
      http: {
        request: async () => ({
          customer: { id: 'bao' }, subscription: null,
          credit: { real_vnd: 111000, promo_vnd: 0, total_vnd: 111000 },
          clock: CLOCK_DEV, payment_shortfall: SHORTFALL_BAO, alert: null, weeks: []
        })
      },
      token: async () => 'tok'
    });
    const r = await api.getAccount();
    expect(r.status).toBe('success');
    expect(Math.abs(serverNow().getTime() - Date.parse(CLOCK_DEV.business_at))).toBeLessThan(5000);
    syncServerTime(new Date().toISOString());
  });
});

describe('milestones: một chuỗi backend, dedupe semantic, không tự thêm kho', () => {
  const milestonesDup = [
    { key: 'locked', label_vi: 'Đã chốt đơn', at_business: '2027-01-02T08:00:00+07:00', at_real: '2026-12-29T13:00:00+07:00', temporal_state: 'occurred', payment_explanation_vi: 'Đã chốt trừ tiền 498.000đ.', components: [{ label_vi: 'Phí giao:', amount_vnd: 35000 }] },
    { type: 'batch_locked', label_vi: 'Đã chốt sổ', at_business: '2027-01-02T08:00:00+07:00', temporal_state: 'occurred' },
    { key: 'prepping', label_vi: 'Đang sơ chế', at_business: '2027-01-03T06:00:00+07:00', temporal_state: 'current' },
    { type: 'production_started', label_vi: 'Đang sơ chế tại nhà máy', at_business: '2027-01-03T06:05:00+07:00', temporal_state: 'current' },
    { key: 'in_transit', label_vi: 'Đang vận chuyển', at_business: '2027-01-04T06:00:00+07:00', temporal_state: 'scheduled' },
    { type: 'factory_departed', label_vi: 'Đang vận chuyển trên xe lạnh', at_business: '2027-01-04T06:05:00+07:00', temporal_state: 'scheduled' }
  ];

  it('dedupe Đã chốt đơn/Đang sơ chế/Đang vận chuyển; giữ wording/payment/components backend', () => {
    const rows = normalizeMilestones(milestonesDup, { businessAt: CLOCK_DEV.business_at });
    expect(rows.map((r) => r.semantic)).toEqual(['locked', 'prepping', 'in_transit']);
    expect(rows[0].label_vi).toBe('Lô giao đã chốt — đang chuẩn bị giao');
    expect(rows[0].payment_explanation_vi).toMatch(/498\.000đ/);
    expect(rows[0].components[0].amount_vnd).toBe(35000);
    expect(rows[0].at_real).toBe(CLOCK_DEV.real_at);
    const t = adaptTracking({
      order_state: 'PREPPING', plan: 'B', clock: CLOCK_DEV, milestones: milestonesDup,
      steps: [
        { key: 'locked', state: 'done', label_vi: 'Đã chốt đơn' },
        { key: 'prepping', state: 'current', label_vi: 'Đang sơ chế' },
        { key: 'in_transit', state: 'upcoming', label_vi: 'Đang vận chuyển' },
        { key: 'cross_dock', state: 'upcoming', label_vi: 'Đã về kho TP.HCM' }
      ],
      shipment_events: [
        { type: 'batch_locked', label_vi: 'Đã chốt đơn' },
        { type: 'production_started', label_vi: 'Đang sơ chế' },
        { type: 'factory_departed', label_vi: 'Đang vận chuyển' },
        { type: 'collection_arrived', label_vi: 'Đã về kho TP.HCM' }
      ],
      locations: { collection_point: { name: 'Kho TP.HCM', address: 'Quận 7' } }
    });
    expect(t.milestones.map((m) => m.semantic)).toEqual(['locked', 'prepping', 'in_transit']);
    expect(t.substeps).toEqual([]);
    expect(t.uses_warehouse).toBe(false);
    expect(t.locations.collection_point).toBeNull();
    expect(t.steps.map((s) => s.key)).not.toContain('cross_dock');
    expect(JSON.stringify(t.milestones)).not.toMatch(/kho TP\.HCM/);
  });

  it('A/B direct + direct carrier: không kho kể cả mốc kho cũ; C/D + sự kiện mới hiện kho', () => {
    const warehouseMilestone = { key: 'cross_dock', label_vi: 'Đã về kho TP.HCM', at_business: '2027-01-04T07:00:00+07:00', temporal_state: 'occurred' };
    for (const plan of ['A', 'B', 'direct', 'direct_carrier']) {
      const t = adaptTracking({
        order_state: 'IN_TRANSIT', plan, clock: CLOCK_DEV,
        milestones: [...milestonesDup, warehouseMilestone],
        carrier: { name: 'Lalamove', external_tracking_code: 'LLM-1' },
        locations: { collection_point: { name: 'Kho TP.HCM' } },
        phase_label_vi: 'Đã về kho TP.HCM', next_milestone_label_vi: 'Đã về kho TP.HCM'
      });
      expect(t.uses_warehouse, plan).toBe(false);
      expect(t.milestones.some((m) => m.semantic === 'warehouse'), plan).toBe(false);
      expect(t.phase_label_vi, plan).not.toMatch(/kho/);
      expect(t.next_milestone_label_vi, plan).not.toMatch(/kho/);
    }
    for (const plan of ['C', 'D']) {
      const withEvent = adaptTracking({
        order_state: 'CROSS_DOCK', plan, clock: CLOCK_DEV,
        milestones: [...milestonesDup, warehouseMilestone],
        locations: { collection_point: { name: 'Điểm gom Quận 7' } }
      });
      expect(withEvent.uses_warehouse, plan).toBe(true);
      expect(withEvent.milestones.filter((m) => m.semantic === 'warehouse')).toHaveLength(1);
      const noEvent = adaptTracking({
        order_state: 'IN_TRANSIT', plan, clock: CLOCK_DEV, milestones: milestonesDup,
        steps: [{ key: 'cross_dock', state: 'upcoming', label_vi: 'Đã về kho TP.HCM' }],
        locations: { collection_point: { name: 'Điểm gom Quận 7' } }
      });
      expect(noEvent.uses_warehouse, `${plan} no event`).toBe(false);
      expect(noEvent.steps.map((s) => s.key)).not.toContain('cross_dock');
      expect(noEvent.milestones.some((m) => m.semantic === 'warehouse')).toBe(false);
    }
  });

  it('admin đổi phương án C -> B: tracking không giữ mốc kho cũ', () => {
    const base = {
      order_state: 'IN_TRANSIT', clock: CLOCK_DEV,
      milestones: [...milestonesDup, { key: 'cross_dock', label_vi: 'Đã về kho TP.HCM', temporal_state: 'occurred' }],
      locations: { collection_point: { name: 'Kho TP.HCM' } }
    };
    expect(adaptTracking({ ...base, plan: 'C' }).uses_warehouse).toBe(true);
    const changed = adaptTracking({ ...base, plan: 'B' });
    expect(changed.uses_warehouse).toBe(false);
    expect(changed.milestones.some((m) => /kho/.test(m.label_vi || ''))).toBe(false);
    expect(changed.locations.collection_point).toBeNull();
  });

  it('future dev-clock: mốc tương lai là Dự kiến kể cả state done', () => {
    const rows = normalizeMilestones([
      { key: 'locked', label_vi: 'Đã chốt đơn', at_business: '2027-01-05T08:00:00+07:00', temporal_state: 'occurred' }
    ], { businessAt: CLOCK_DEV.business_at });
    expect(rows[0].temporal_state).toBe('scheduled');
    const timeline = read('components/tracking/TrackingTimeline.vue');
    expect(timeline).toContain('Dự kiến');
    expect(timeline).toContain('milestones');
    expect(read('views/OrderTrackingView.vue')).toContain(':milestones="tracking.milestones');
  });
});
