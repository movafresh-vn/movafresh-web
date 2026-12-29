// Đợt 5 (29/12): fixture khớp Windows — Bảo số dư 1.152.000đ, 3 tuần còn
// lại mỗi tuần 513.000đ (tổng 1.539.000đ), thiếu 387.000đ. Chứng minh
// backend response -> adapter -> component render, không chỉ source-string.
import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createPinia, setActivePinia } from 'pinia';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import WeekCard from '../../components/dashboard/WeekCard.vue';
import { setLocale } from '../i18n';
import {
  balancedParens, deliveryFeeAdminText, derivePaymentShortfall,
  normalizeMilestones, normalizePaymentShortfall, shortfallLabelVi
} from '../domain/chargeLabels';
import {
  adaptCreditSummary, adaptOverview, adaptWeekCashflow, adaptWeeks
} from '../api/adapters/account';
import { adaptTracking } from '../api/adapters/tracking';
import { dispatchDistanceText, normalizeDispatchResponse, PLAN_LABELS } from '../../ops/hybridDispatchUi';
import { HUBS, MASTER_TIMELINE, TIERS } from '../data/logistics';

const here = dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(join(here, '..', '..', rel), 'utf8');

const BAO_SHORTFALL = {
  needs_topup: true, scope: 'remaining_weeks', unpaid_week_count: 3,
  total_unpaid_vnd: 1539000, shortfall_total_vnd: 387000,
  balance_total_vnd: 1152000, first_shortfall_week_index: 4, week_index: 4,
  amount_vnd: 1539000, balance_vnd: 1152000, shortfall_vnd: 387000,
  action: 'buy_pack',
  action_label_vi: 'Mua thêm Gói Fresh Credit — còn thiếu 387.000đ',
  label_vi: '3 tuần còn lại cần 1.539.000đ; số dư Fresh Credit hiện có 1.152.000đ; còn thiếu 387.000đ.',
  suggested_pack: { pack_id: 'p1', pay_vnd: 500000, credit_received_vnd: 550000, bonus_vnd: 50000 }
};
const baoWeek = (i) => ({
  week_index: i, status: 'editable', order_state: 'EDITABLE',
  order_code: `MV-27010${i}-0013`, delivery_date: '2027-01-04',
  deadline_at: '2027-01-02T08:00:00+07:00', editable: true,
  amount_vnd: 513000, payable_vnd: 513000, delivery_fee_vnd: 35000,
  meals: [], boxes: undefined, payment_method: 'fresh_credit'
});

describe('Bảo cumulative shortfall: backend -> adapter -> render', () => {
  it('overview chỉ có supplementary_payment vẫn ra alert 387.000đ', () => {
    const o = adaptOverview({
      customer: { id: 'bao' }, subscription: null,
      credit: { real_vnd: 1152000, promo_vnd: 0, total_vnd: 1152000 },
      alert: null,
      supplementary_payment: {
        needs_topup: true, total_unpaid_vnd: 1539000,
        shortfall_total_vnd: 387000, balance_total_vnd: 1152000,
        payment_shortfall: BAO_SHORTFALL,
        unpaid_weeks: [{ week_index: 2 }, { week_index: 3 }, { week_index: 4 }]
      }
    });
    expect(o.alert.shortfall_vnd).toBe(387000);
    expect(o.alert.label_vi).toContain('3 tuần còn lại cần 1.539.000đ');
    expect(o.payment_shortfall.unpaid_week_count).toBe(3);
  });

  it('derive fallback trừ dần số dư: đủ từng tuần vẫn thiếu tổng', () => {
    const d = derivePaymentShortfall({
      balanceVnd: 1152000,
      weeks: [baoWeek(2), baoWeek(3), baoWeek(4)]
    });
    expect(d).toMatchObject({
      needs_topup: true, shortfall_vnd: 387000,
      total_unpaid_vnd: 1539000, unpaid_week_count: 3,
      first_shortfall_week_index: 4
    });
    expect(shortfallLabelVi(d)).toContain('còn thiếu 387.000đ');
    // Đủ tổng thì không cảnh báo.
    expect(derivePaymentShortfall({ balanceVnd: 1539000, weeks: [baoWeek(2), baoWeek(3), baoWeek(4)] })).toBeNull();
  });

  it('credit account + week-cashflow cumulative ra alert', () => {
    const sum = adaptCreditSummary({
      account: {
        balance: { real_vnd: 1152000, promo_vnd: 0, total_vnd: 1152000 },
        alert: { ...BAO_SHORTFALL }, payment_shortfall: BAO_SHORTFALL, ledger: []
      },
      packs: [], overview: null
    });
    expect(sum.alert.shortfall_vnd).toBe(387000);
    const wf = adaptWeekCashflow({
      weeks: [baoWeek(2), baoWeek(3), { ...baoWeek(4), payment_shortfall: BAO_SHORTFALL }],
      payment_shortfall: BAO_SHORTFALL, remaining_weeks_shortfall: BAO_SHORTFALL
    });
    expect(wf.payment_shortfall.shortfall_vnd).toBe(387000);
    expect(wf.weeks[2].payment_shortfall.shortfall_vnd).toBe(387000);
  });

  it('adaptWeeks gắn cảnh báo tổng vào tuần đầu bị thiếu; WeekCard render thật', async () => {
    setLocale('vi');
    const r = adaptWeeks({
      subscription: null, credit: { total_vnd: 1152000 },
      payment_shortfall: BAO_SHORTFALL,
      weeks: [baoWeek(2), baoWeek(3), baoWeek(4)]
    });
    const focus = r.weeks.find((w) => w.payment_shortfall?.needs_topup);
    expect(focus.number).toBe(4);
    expect(focus.payment_shortfall.shortfall_vnd).toBe(387000);

    setActivePinia(createPinia());
    const app = createSSRApp({ render: () => h(WeekCard, { week: focus }) });
    app.use(createPinia());
    const html = await renderToString(app);
    expect(html).toContain('week-shortfall-alert');
    expect(html).toContain('3 tuần còn lại cần 1.539.000đ');
    expect(html).toContain('còn thiếu 387.000đ');
    expect(html).toContain('week-topup-btn');
    expect(html).toContain('Mua thêm Gói Fresh Credit');
  });

  it('Dashboard/CreditTab/TopupModal/tracking cùng dùng label cumulative + nút', () => {
    expect(read('views/DashboardView.vue')).toContain('dash-shortfall-alert');
    expect(read('components/dashboard/CreditTab.vue')).toContain('shortfallLabelVi(effectiveAlert');
    expect(read('components/modals/TopupModal.vue')).toContain('topup-shortfall-alert');
    expect(read('views/OrderTrackingView.vue')).toContain('tracking-shortfall-alert');
    expect(read('views/OrderTrackingView.vue')).toContain('tracking-topup-btn');
  });

  it('tracking Bảo hiện shortfall; Lan đã trả không cảnh báo oan', () => {
    const bao = adaptTracking({
      order_code: 'MV-BAO', order_state: 'LOCKED', week_index: 4,
      payment_shortfall: BAO_SHORTFALL, milestones: []
    });
    expect(bao.payment_shortfall.needs_topup).toBe(true);
    expect(bao.payment_shortfall.shortfall_vnd).toBe(387000);
    const lan = adaptTracking({
      order_code: 'MV-LAN', order_state: 'LOCKED', week_index: 1,
      charged_at: '2027-01-02T08:00:00+07:00',
      payment_shortfall: { needs_topup: false, shortfall_vnd: 0, shortfall_total_vnd: 0 },
      milestones: []
    });
    expect(lan.payment_shortfall.needs_topup).toBe(false);
  });
});

describe('ngoặc + header tracking thân thiện', () => {
  it('payment explanation thiếu đóng ngoặc được cân bằng, components riêng', () => {
    expect(balancedParens('Đã thanh toán 274.000đ (Fresh Credit ngăn tiền thật 124.000đ + ngăn khuyến mãi 150.000đ'))
      .toBe('Đã thanh toán 274.000đ (Fresh Credit ngăn tiền thật 124.000đ + ngăn khuyến mãi 150.000đ)');
    const rows = normalizeMilestones([{
      key: 'charged', state: 'done', label_vi: 'Đã thanh toán',
      payment_explanation_vi: 'Đã thanh toán 274.000đ (ngăn tiền thật 124.000đ + ngăn khuyến mãi 150.000đ',
      components: [{ label_vi: 'Ngăn tiền thật', amount_vnd: 124000 }],
      note_vi: 'Đã thanh toán 274.000đ (ngăn tiền thật 124.000đ + ngăn khuyến mãi 150.000đ'
    }]);
    expect(rows[0].payment_explanation_vi.endsWith(')')).toBe(true);
    expect(rows[0].components[0].amount_vnd).toBe(124000);
    expect(rows[0].note).toBeNull();
  });

  it('header không còn riêng "Đã chốt sổ"', () => {
    const tr = adaptTracking({
      order_code: 'MV-X', order_state: 'LOCKED',
      phase_label_vi: 'Đã chốt sổ', milestones: []
    });
    expect(tr.status_label_vi).toBe('Lô giao đã chốt — đang chuẩn bị giao');
    const rows = normalizeMilestones([{ key: 'locked', state: 'current', label_vi: 'Đã chốt sổ' }]);
    expect(rows[0].label_vi).toBe('Lô giao đã chốt — đang chuẩn bị giao');
  });
});

describe('Admin khoảng cách từng đơn', () => {
  it('đọc delivery_fee_distance_* backend: km + nguồn + measured', () => {
    const view = normalizeDispatchResponse({
      groups: [{
        plan: 'B', orders: [{
          order_code: 'MV-HA', delivery_fee_vnd: 50000,
          delivery_fee_basis: 'historical_stored_fee',
          delivery_fee_distance_km: 19.9, delivery_fee_distance_m: 19900,
          delivery_fee_distance_source: 'carrier_quote',
          delivery_fee_distance_source_label_vi: 'khoảng cách từ báo giá hãng vận chuyển',
          delivery_fee_distance_measured_at: '2026-12-28T10:00:00+07:00'
        }, {
          order_code: 'MV-NEW', delivery_fee_vnd: 35000
        }]
      }]
    });
    const [ha, fresh] = view.groups[0].orders;
    expect(ha.delivery_distance_km).toBe(19.9);
    expect(dispatchDistanceText(ha)).toContain('19,9 km');
    expect(dispatchDistanceText(ha)).toContain('báo giá hãng vận chuyển');
    expect(dispatchDistanceText(ha)).toContain('28/12/2026 10:00 (giờ VN)');
    expect(ha.delivery_fee_vnd).toBe(50000);
    expect(dispatchDistanceText(fresh)).toContain('Chưa đo khoảng cách');
    expect(dispatchDistanceText(fresh)).toContain('không bịa km');
    const admin = deliveryFeeAdminText(ha);
    expect(admin).toContain('19,9 km');
    expect(admin).toContain('phí lịch sử đã chốt 50.000đ giữ nguyên');
  });
});

describe('semantics A/B/C/D nhất quán', () => {
  it('B không kho/cross-dock/hub; origin Hiệp Phước; An Phú không phải mốc B', () => {
    expect(PLAN_LABELS.B).toContain('không qua kho/cross-dock/hub');
    expect(PLAN_LABELS.B).toContain('KCN Hiệp Phước');
    expect(PLAN_LABELS.A).toContain('không qua kho');
    expect(PLAN_LABELS.C).toContain('mốc trung gian');
    expect(PLAN_LABELS.D).toContain('chỉ khi đủ ngưỡng');
    expect(TIERS[1].hubRentNote).toContain('không qua kho/cross-dock/hub');
    expect(HUBS[0].name).toContain('KCN Hiệp Phước');
    expect(HUBS.map((x) => x.name).join(' ')).not.toContain('Hub An Phú');
    expect(MASTER_TIMELINE.map((x) => x.step).join(' ')).toContain('KCN Hiệp Phước');
    const plan = read('ops/views/logistics/LogisticsPlanView.vue');
    expect(plan).toContain('origin nhà máy đối tác KCN Hiệp Phước');
    expect(plan).not.toContain('mượn kho chành');
    expect(plan).not.toContain('hub Thủ Đức');
  });

  it('normalizePaymentShortfall giữ cumulative fields', () => {
    const n = normalizePaymentShortfall(BAO_SHORTFALL);
    expect(n).toMatchObject({
      needs_topup: true, scope: 'remaining_weeks', unpaid_week_count: 3,
      total_unpaid_vnd: 1539000, shortfall_total_vnd: 387000,
      balance_total_vnd: 1152000, first_shortfall_week_index: 4
    });
  });
});
