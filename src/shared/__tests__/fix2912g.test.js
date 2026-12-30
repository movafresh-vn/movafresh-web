import { describe, expect, it } from 'vitest';
import {
  balancedParens, deliveryFeeAdminText, normalizeMilestones,
  normalizePaymentShortfall, shortfallLabelVi
} from '../domain/chargeLabels.js';
import { normalizeDispatchResponse } from '../../ops/hybridDispatchUi.js';

// Windows 29/12 vòng 071: mốc dự kiến hiện trước thanh toán/chốt lô,
// Hà trả trực tiếp bị cảnh báo thiếu 289.000đ, ngoặc thiếu, câu Bảo cắt cụt,
// Admin phí Lan 15.000đ/vùng 1 thay vì lịch sử 35.000đ/vùng 3.
describe('tracking thứ tự chuẩn một chuỗi', () => {
  it('dự kiến không giờ không nhảy lên đầu; warehouse loại khi không dùng kho', () => {
    const rows = normalizeMilestones([
      { key: 'prepping', label_vi: 'Sơ chế tại nhà máy đối tác KCN Hiệp Phước', temporal_state: 'scheduled' },
      { key: 'warehouse_or_collection', label_vi: 'Đã về kho TP.HCM', temporal_state: 'scheduled' },
      { key: 'in_transit', label_vi: 'Vận chuyển từ nhà máy đối tác KCN Hiệp Phước', temporal_state: 'scheduled' },
      { key: 'last_mile', label_vi: 'Shipper giao chặng cuối', temporal_state: 'scheduled' },
      { key: 'completed', label_vi: 'Giao tới bạn', temporal_state: 'scheduled' },
      { key: 'payment', label_vi: 'Đã thanh toán 274.000đ', at_business: '2027-01-01T00:00:00Z', temporal_state: 'occurred',
        payment_explanation_vi: 'Đã thanh toán 274.000đ (Fresh Credit ngăn tiền thật 124.000đ + Fresh Credit ngăn khuyến mãi 150.000đ' },
      { key: 'order_locked', label_vi: 'Lô giao đã chốt — đang chuẩn bị giao', at_business: '2027-01-02T01:00:00Z', temporal_state: 'occurred' }
    ], { businessAt: '2027-01-02T01:01:00Z', usesWarehouse: false });
    expect(rows.map((r) => r.key)).toEqual(
      ['payment', 'order_locked', 'prepping', 'in_transit', 'last_mile', 'completed']);
    expect(rows[0].payment_explanation_vi).toBe(
      'Đã thanh toán 274.000đ (Fresh Credit ngăn tiền thật 124.000đ + Fresh Credit ngăn khuyến mãi 150.000đ)');
  });
  it('warehouse đúng vị trí sau vận chuyển khi option/event thật', () => {
    const rows = normalizeMilestones([
      { key: 'last_mile', label_vi: 'Shipper giao chặng cuối' },
      { key: 'warehouse_or_collection', label_vi: 'Đã tới điểm tập kết Quận 7' },
      { key: 'payment', label_vi: 'Đã thanh toán 274.000đ' },
      { key: 'in_transit', label_vi: 'Vận chuyển từ nhà máy đối tác KCN Hiệp Phước' },
      { key: 'order_locked', label_vi: 'Lô giao đã chốt — đang chuẩn bị giao' },
      { key: 'prepping', label_vi: 'Sơ chế tại nhà máy đối tác KCN Hiệp Phước' },
      { key: 'completed', label_vi: 'Giao tới bạn' }
    ], { usesWarehouse: true });
    expect(rows.map((r) => r.key)).toEqual(
      ['payment', 'order_locked', 'prepping', 'in_transit', 'warehouse_or_collection', 'last_mile', 'completed']);
  });
});

describe('shortfall direct-paid/Fresh Credit contract', () => {
  it('Hà: shortfall_total 0 thắng trường cũ 289.000đ, không nút mua', () => {
    const a = normalizePaymentShortfall({
      needs_topup: false, show_alert: false, scope: 'remaining_weeks', unpaid_week_count: 0,
      total_unpaid_vnd: 0, balance_total_vnd: 0, shortfall_total_vnd: 0,
      amount_vnd: 289000, balance_vnd: 0, shortfall_vnd: 289000,
      label_vi: 'Số dư Fresh Credit đủ cho tuần này.',
      payment_method: 'bank_transfer_4w', action: 'none'
    });
    expect(a.needs_topup).toBe(false);
    expect(a.shortfall_vnd).toBe(0);
    expect(a.action).toBe('none');
    expect(shortfallLabelVi(a)).toBe('');
  });
  it('Bảo: câu cảnh báo đủ, không cắt cụt "(tuần 4 là"', () => {
    const label = shortfallLabelVi({
      needs_topup: true, scope: 'remaining_weeks', unpaid_week_count: 3,
      total_unpaid_vnd: 1539000, balance_total_vnd: 1152000, shortfall_total_vnd: 387000,
      first_shortfall_week_index: 4, payment_method: 'fresh_credit', action: 'buy_pack',
      label_vi: '3 tuần còn lại cần 1.539.000đ; còn thiếu 387.000đ (tuần 4 là'
    });
    expect(label).toBe('3 tuần còn lại cần 1.539.000đ; số dư Fresh Credit hiện có 1.152.000đ; còn thiếu 387.000đ. Tuần 4 là tuần đầu tiên chưa đủ số dư.');
    expect(balancedParens(label)).toBe(label);
  });
  it('thiếu tiền trực tiếp: action contact_support, không ép buy_pack', () => {
    const a = normalizePaymentShortfall({
      needs_topup: true, scope: 'remaining_weeks', unpaid_week_count: 1,
      total_unpaid_vnd: 289000, balance_total_vnd: 0, shortfall_total_vnd: 289000,
      payment_method: 'bank_transfer_4w', action: 'contact_support',
      label_vi: 'Còn 289.000đ cần thanh toán trực tiếp cho 1 tuần còn lại; không cần mua thêm Gói Fresh Credit cho phần này.'
    });
    expect(a.action).toBe('contact_support');
    expect(a.action_label_vi).toBeNull();
    expect(shortfallLabelVi(a)).toContain('thanh toán trực tiếp');
  });
});

describe('Admin phí lịch sử Lan', () => {
  it('35.000đ/vùng 3 giữ nguyên, 19,9km chỉ đối chiếu', () => {
    const data = normalizeDispatchResponse({
      groups: [{
        window_key: 'evening_18_21', group_key: 'dispersed', order_count: 1, plan: 'B',
        orders: [{
          order_code: 'MV-270104-0001', payment_state: 'locked', dispatchable: true,
          delivery_fee_vnd: 35000, delivery_fee_zone: 3,
          delivery_fee_status: 'historical_locked', delivery_fee_basis: 'historical_locked',
          delivery_fee_distance_m: 19900, delivery_fee_distance_km: 19.9,
          delivery_fee_distance_source: 'carrier_quote',
          delivery_fee_distance_source_label_vi: 'Khoảng cách từ báo giá hãng vận chuyển',
          delivery_fee_distance_measured_at: '2026-12-29T07:14:00Z'
        }]
      }]
    });
    const o = data.groups[0].orders[0];
    expect(o.delivery_fee_vnd).toBe(35000);
    expect(o.delivery_fee_zone).toBe(3);
    expect(o.delivery_fee_status).toBe('historical_locked');
    const text = deliveryFeeAdminText(o);
    expect(text).toContain('19,9 km');
    expect(text).toContain('Phí lịch sử đã chốt 35.000đ (vùng 3, 7–12 km từ điểm lấy hàng) giữ nguyên');
    expect(text).not.toContain('vùng 4');
    expect(text).not.toContain('66.100đ');
    expect(text).not.toContain('15.000đ');
  });
});
