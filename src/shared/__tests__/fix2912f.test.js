// Đợt 6 (29/12 Windows): dữ liệu thật Bảo/Lan/Minh/Hà + Admin.
// Bảo: số dư 1.152.000đ đủ tuần 513.000đ hiện tại nhưng 3 tuần còn lại
// cần 1.539.000đ, thiếu 387.000đ. Backend có thể trả needs_topup=false +
// action "Không cần bổ sung" cho tuần hiện tại kèm shortfall_total.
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
  balancedParens, deliveryFeeAdminText, formatMeasuredAtVi,
  normalizePaymentShortfall, shortfallLabelVi, topupButtonLabelVi
} from '../domain/chargeLabels';
import { adaptWeeks } from '../api/adapters/account';
import { adaptTracking } from '../api/adapters/tracking';
import { dispatchDistanceText, normalizeDispatchResponse, PLAN_LABELS } from '../../ops/hybridDispatchUi';

const here = dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(join(here, '..', '..', rel), 'utf8');

// Hình dạng Windows: amount/balance là của tuần hiện tại, cumulative ở
// shortfall_total; nhãn nút backend mâu thuẫn với số thiếu tổng.
const BAO_WINDOWS = {
  needs_topup: false, scope: 'remaining_weeks', unpaid_week_count: 3,
  total_unpaid_vnd: 1539000, shortfall_total_vnd: 387000, balance_total_vnd: 1152000,
  first_shortfall_week_index: 4, week_index: 2,
  amount_vnd: 513000, balance_vnd: 1152000, shortfall_vnd: 0,
  action: 'none', action_label_vi: 'Không cần bổ sung',
  label_vi: 'Không cần bổ sung cho tuần này',
  suggested_pack: { pack_id: 'p1', pay_vnd: 500000, credit_received_vnd: 550000, bonus_vnd: 50000 }
};
const baoWeek = (i) => ({
  week_index: i, status: 'editable', order_state: 'EDITABLE',
  order_code: `MV-27010${i}-0013`, delivery_date: '2027-01-04',
  deadline_at: '2027-01-02T08:00:00+07:00', editable: true,
  amount_vnd: 513000, payable_vnd: 513000, delivery_fee_vnd: 35000,
  meals: [], payment_shortfall: { ...BAO_WINDOWS, week_index: i }
});

describe('tracking Bảo thiếu 387k dù tuần hiện tại đủ/đã trừ', () => {
  it('cumulative thắng amount tuần + needs_topup=false + nhãn Không cần bổ sung', () => {
    const n = normalizePaymentShortfall(BAO_WINDOWS);
    expect(n).toMatchObject({ needs_topup: true, shortfall_vnd: 387000, total_unpaid_vnd: 1539000 });
    expect(n.action_label_vi).toBe('Mua thêm Gói Fresh Credit');
    expect(shortfallLabelVi(n)).toContain('3 tuần còn lại cần 1.539.000đ');
    expect(shortfallLabelVi(n)).toContain('còn thiếu 387.000đ');
    expect(topupButtonLabelVi(n)).toBe('Mua thêm Gói Fresh Credit — còn thiếu 387.000đ');
  });

  it('adaptTracking không tắt cảnh báo khi tuần đang xem đã trừ tiền', () => {
    const bao = adaptTracking({
      order_code: 'MV-BAO', order_state: 'LOCKED', week_index: 2,
      charged_at: '2027-01-02T08:00:00+07:00', payable_vnd: 513000,
      balance_total_vnd: 1152000, payment_shortfall: BAO_WINDOWS, milestones: []
    });
    expect(bao.payment_shortfall.needs_topup).toBe(true);
    expect(bao.payment_shortfall.shortfall_vnd).toBe(387000);
    expect(bao.amount_needed_vnd).toBe(387000);
  });

  it('Lan/Hà không thiếu thì không cảnh báo oan', () => {
    for (const name of ['LAN', 'HA']) {
      const tr = adaptTracking({
        order_code: `MV-${name}`, order_state: 'LOCKED', charged_at: '2027-01-02T08:00:00+07:00',
        payment_shortfall: { needs_topup: false, shortfall_vnd: 0, shortfall_total_vnd: 0, action_label_vi: 'Không cần bổ sung' },
        milestones: []
      });
      expect(tr.payment_shortfall.needs_topup).toBe(false);
      expect(shortfallLabelVi(tr.payment_shortfall)).toBe('');
    }
  });
});

describe('thẻ tuần + nút Dashboard không lặp/mâu thuẫn', () => {
  it('cumulative trên mọi tuần chỉ hiện nút ở tuần đầu bị thiếu (tuần 4)', async () => {
    setLocale('vi');
    const r = adaptWeeks({
      subscription: null, credit: { total_vnd: 1152000 },
      weeks: [baoWeek(2), baoWeek(3), baoWeek(4)]
    });
    const withButton = r.weeks.filter((w) => w.payment_shortfall?.needs_topup);
    expect(withButton.map((w) => w.number)).toEqual([4]);

    setActivePinia(createPinia());
    const focusHtml = await renderToString(createSSRApp({ render: () => h(WeekCard, { week: withButton[0] }) }));
    expect(focusHtml).toContain('week-topup-btn');
    expect(focusHtml).toContain('Mua thêm Gói Fresh Credit — còn thiếu 387.000đ');
    expect(focusHtml).not.toContain('Không cần bổ sung');
    expect(focusHtml.match(/còn thiếu 387\.000đ/g)).toHaveLength(2); // câu cảnh báo + nút, mỗi nơi một lần

    const otherHtml = await renderToString(createSSRApp({ render: () => h(WeekCard, { week: r.weeks[0] }) }));
    expect(otherHtml).not.toContain('week-topup-btn');
    expect(otherHtml).not.toContain('Không cần bổ sung');
  });

  it('mọi màn dùng một helper nhãn nút, không ghép action_label + còn thiếu nữa', () => {
    for (const f of ['views/DashboardView.vue', 'views/OrderTrackingView.vue',
      'components/dashboard/WeekCard.vue', 'components/dashboard/CreditTab.vue']) {
      const src = read(f);
      expect(src, f).toContain('topupButtonLabelVi(');
      expect(src, f).not.toMatch(/action_label_vi[^<]*còn thiếu/);
    }
    const dash = read('views/DashboardView.vue');
    expect(dash).not.toContain('— gói {{');
    expect(dash).toContain('giá gói trả trước cố định, không phải số còn thiếu');
  });
});

describe('ngoặc tracking Lan/Minh/Bảo', () => {
  it('đóng ngoặc trước dấu chấm/câu tiếp theo, bỏ ngoặc thừa', () => {
    expect(balancedParens('Đã thanh toán 274.000đ (ngăn tiền thật 124.000đ + ngăn khuyến mãi 150.000đ.'))
      .toBe('Đã thanh toán 274.000đ (ngăn tiền thật 124.000đ + ngăn khuyến mãi 150.000đ).');
    expect(balancedParens('Đã chốt trừ tiền (Fresh Credit 498.000đ. Chốt sổ lúc 08:00 02/01/2027.'))
      .toBe('Đã chốt trừ tiền (Fresh Credit 498.000đ). Chốt sổ lúc 08:00 02/01/2027.');
    expect(balancedParens('Khung giờ (08:00–10:00')).toBe('Khung giờ (08:00–10:00)');
    expect(balancedParens('Đã giao (lễ tân nhận))')).toBe('Đã giao (lễ tân nhận)');
    expect(balancedParens('Còn thiếu 387.000đ (3 tuần còn lại')).toBe('Còn thiếu 387.000đ (3 tuần còn lại)');
  });

  it('khung giờ/địa chỉ tracking qua adapter đều cân ngoặc', () => {
    const tr = adaptTracking({
      order_code: 'MV-MINH', order_state: 'LOCKED',
      delivery_window_label: 'Sáng (08:00–10:00',
      delivery_address: 'Chung cư A (Quận 7',
      milestones: []
    });
    expect(tr.delivery_window_label).toBe('Sáng (08:00–10:00)');
    expect(tr.delivery_address).toBe('Chung cư A (Quận 7)');
  });
});

describe('thẻ tuần khóa 02/01: giờ nghiệp vụ DEV tách khỏi giờ thật', () => {
  it('render mốc khóa kèm (giờ VN) + ghi chú DEV/giờ thật', async () => {
    setLocale('vi');
    const r = adaptWeeks({
      subscription: null,
      clock: {
        business_at: '2027-01-02T09:00:00+07:00', real_at: '2026-12-29T14:00:00+07:00',
        clock_source: 'dev', is_dev: true
      },
      weeks: [{
        ...baoWeek(1), status: 'locked', order_state: 'LOCKED', editable: false,
        payment_shortfall: null, charged_at: '2027-01-02T08:00:00+07:00'
      }]
    });
    setActivePinia(createPinia());
    const html = await renderToString(createSSRApp({ render: () => h(WeekCard, { week: r.weeks[0] }) }));
    expect(html).toContain('(giờ VN)');
    expect(html).toContain('week-dev-clock-note');
    expect(html).toContain('giờ nghiệp vụ giả lập (DEV), không phải giờ thật');
    expect(html).toContain('Giờ thật:');
  });
});

describe('Admin khoảng cách + thời điểm đo giờ VN', () => {
  it('đọc distance lồng nhau, quy đổi UTC sang giờ VN, naive nói rõ', () => {
    const view = normalizeDispatchResponse({
      groups: [{
        plan: 'B', orders: [
          { order_code: 'MV-1', delivery_fee_vnd: 35000, distance: { km: 8.4, source: 'road_distance', measured_at: '2026-12-29T03:00:00Z' } },
          { order_code: 'MV-2', delivery_fee_vnd: 25000, delivery_fee: { distance_km: '5,2', source_label_vi: 'báo giá hãng', measured_at: '2026-12-29T10:00:00' } },
          { order_code: 'MV-3', delivery_fee_vnd: 50000 }
        ]
      }]
    });
    const [a, b, c] = view.groups[0].orders;
    expect(dispatchDistanceText(a)).toContain('8,4 km');
    expect(dispatchDistanceText(a)).toContain('29/12/2026 10:00 (giờ VN)');
    expect(dispatchDistanceText(b)).toContain('5,2 km');
    expect(dispatchDistanceText(b)).toContain('máy chủ không ghi múi giờ');
    expect(dispatchDistanceText(c)).toContain('Chưa đo khoảng cách');
    expect(deliveryFeeAdminText(a)).toContain('29/12/2026 10:00 (giờ VN)');
    expect(formatMeasuredAtVi('2026-12-29T03:00:00+00:00')).toBe('29/12/2026 10:00 (giờ VN)');
  });
});

describe('ngưỡng B/C một wording', () => {
  it('B ≤ ngưỡng, C > ngưỡng (từ ngưỡng + 1) ở mọi màn', () => {
    expect(PLAN_LABELS.B).toContain('≤ ngưỡng B→C');
    expect(PLAN_LABELS.C).toContain('> ngưỡng B→C');
    expect(read('ops/views/logistics/LogisticsPlanView.vue'))
      .toContain('B giữ tới 43 và C bắt đầu từ 44');
    expect(read('ops/views/logistics/LogisticsPlanView.vue')).not.toContain('Tạm xếp');
    expect(read('ops/views/logistics/HybridConfigView.vue')).toContain('từ {{ Number(form.threshold_b_to_c_orders) + 1 }}');
    expect(read('ops/views/logistics/HybridDispatchView.vue')).toContain('c.threshold_label_vi');
  });
});
