import { describe, expect, it } from 'vitest';
import {
  backendErrorText, buildActualCostBody, carrierCanBook, cheapestPricedPlan, costCellText,
  diffText, forecastRowsFromGroups, isRescueWarning, normalizeCarrierActionResult,
  normalizeCarrierSettings, normalizeCostsResponse, normalizeDispatchResponse,
  validateActualCost, validateCarrierAction, validateOverride
} from '../../ops/hybridDispatchUi.js';
import { OPS_ROUTES } from '../api/opsRoutes.js';

const fmt = (v) => `${v}đ`;

const dispatchPayload = {
  date: '2026-12-28',
  windows: [
    {
      window_key: 'sang', group_key: 'q7-phan-tan', label: 'Quận 7 phân tán', order_count: 67,
      concentrated_pct: 12, proposed_plan: 'C', plan: 'C', status: 'forecast',
      reason_line: '67 đơn phân tán > ngưỡng 40 → hybrid qua điểm gom Quận 7',
      cost_per_order: {
        A: { total_vnd: null, price_label: 'no_quote' },
        B: { total_vnd: 45000, trunk_vnd: 38000, gel_vnd: 7000, price_label: 'reference' },
        C: { total_vnd: 32226, trunk_vnd: 3510, collection_sorting_vnd: 6716, last_mile_vnd: 22000, gel_vnd: null, price_label: 'reference' },
        D: { total_vnd: null }
      },
      customer_fee_note: 'Phí khách trả riêng theo khoảng cách',
      warnings: [{ code: 'rescue_over_threshold', message: 'Đơn cứu làm nhóm vượt ngưỡng sau chốt' }]
    },
    {
      window_key: 'sang', group_key: 'toa-a', label: 'Tòa A', order_count: 20,
      concentrated_pct: 0.9, proposed_plan: 'A', plan: 'A', status: 'locked',
      reason_line: '20 đơn cùng một điểm tòa → giao thẳng',
      cost_per_order: { A: { total_vnd: 9000, trunk_vnd: 9000, price_label: 'confirmed' } }
    }
  ],
  config: { cluster_min_orders: 8, threshold_b_to_c_orders: 40, threshold_c_to_d_orders: 80, auto_switch_enabled: true }
};

describe('điều phối chuyến hybrid: chuẩn hoá dispatch', () => {
  it('đọc nhóm phẳng, tách lớp chi phí, nhãn nguồn giá, null không thành 0đ', () => {
    const d = normalizeDispatchResponse(dispatchPayload);
    expect(d.date).toBe('2026-12-28');
    expect(d.groups).toHaveLength(2);
    const [cGroup, aGroup] = d.groups;
    expect(cGroup.plan).toBe('C');
    expect(cGroup.cost_per_order.C).toMatchObject({ total_vnd: 32226, trunk_vnd: 3510, last_mile_vnd: 22000, gel_vnd: null, price_label: 'Giá tham khảo' });
    expect(cGroup.cost_per_order.A.total_vnd).toBeNull();
    expect(costCellText(cGroup.cost_per_order.A, fmt)).toBe('Chưa có báo giá');
    expect(costCellText(cGroup.cost_per_order.C, fmt)).toBe('32226đ/đơn (Giá tham khảo)');
    expect(aGroup.cost_per_order.A.price_label).toBe('Báo giá thật');
    expect(aGroup.concentrated_pct).toBe(90); // tỉ lệ 0,9 -> 90%
    expect(cheapestPricedPlan(cGroup)).toBe('C');
    expect(d.config.threshold_b_to_c_orders).toBe(40);
    expect(d.customer_fees.map((t) => t.fee_vnd)).toEqual([15000, 25000, 35000, 50000]);
    expect(isRescueWarning(cGroup.warnings[0])).toBe(true);
  });

  it('thanh chuyến gộp theo khung: số đơn, trạng thái, chi phí bình quân theo đơn', () => {
    const d = normalizeDispatchResponse(dispatchPayload);
    expect(d.windows).toHaveLength(1);
    const w = d.windows[0];
    expect(w.order_count).toBe(87);
    expect(w.proposed_plans).toEqual(['C', 'A']);
    expect(w.status).toBe('forecast'); // một nhóm chưa chốt thì chuyến chưa khoá hết
    expect(w.cost_per_order_vnd).toBe(Math.round((32226 * 67 + 9000 * 20) / 87));
    expect(w.cost_partial).toBe(false);
  });

  it('chịu alias lệch: windows lồng groups, slot_id, recommended_plan, mảng chi phí, bọc data', () => {
    const d = normalizeDispatchResponse({
      data: {
        delivery_date: '2026-12-29',
        windows: [{
          slot_id: 'chieu', label: 'Chiều', status: 'proposed',
          groups: [{
            cluster_id: 'g1', name: 'Nhóm 1', orders: '15', recommended_plan: 'b',
            explanation: '15 đơn phân tán ≤ ngưỡng 40',
            plan_costs: [{ plan: 'B', per_order_vnd: 30000, linehaul_vnd: 30000, price_status: 'tham_khao' }]
          }]
        }],
        config_snapshot: { threshold_b_c: 40 }
      }
    });
    expect(d.date).toBe('2026-12-29');
    expect(d.groups[0]).toMatchObject({ window_key: 'chieu', group_key: 'g1', order_count: 15, proposed_plan: 'B', plan: 'B', status: 'forecast' });
    expect(d.groups[0].cost_per_order.B).toMatchObject({ total_vnd: 30000, trunk_vnd: 30000, price_label: 'Giá tham khảo' });
    expect(d.groups[0].cost_per_order.D.total_vnd).toBeNull();
    expect(d.config.threshold_b_to_c_orders).toBe(40);
  });

  it('backend chưa có dữ liệu / dữ liệu rác không crash, trả rỗng rõ ràng', () => {
    for (const raw of [null, undefined, {}, { windows: null }, 'x', 42, { groups: [null, 'x'] }]) {
      const d = normalizeDispatchResponse(raw);
      expect(Array.isArray(d.groups)).toBe(true);
      expect(Array.isArray(d.windows)).toBe(true);
    }
    expect(normalizeDispatchResponse(null).groups).toEqual([]);
    expect(cheapestPricedPlan(normalizeDispatchResponse(null).groups[0])).toBeNull();
  });

  it('ghi đè bắt buộc phương án khác hiện tại và lý do', () => {
    expect(validateOverride({ plan: '', reason: '', currentPlan: 'C' })).toHaveProperty('plan');
    expect(validateOverride({ plan: 'C', reason: 'xe hỏng', currentPlan: 'C' }).plan).toContain('khác');
    expect(validateOverride({ plan: 'B', reason: '  ', currentPlan: 'C' })).toHaveProperty('reason');
    expect(validateOverride({ plan: 'B', reason: 'Điểm gom đóng', currentPlan: 'C' })).toEqual({});
  });
});

describe('chi phí thực tế: dự báo vs thực tế', () => {
  it('chuẩn hoá dòng so sánh, tính chênh lệch/đơn, thiếu thực tế thì null', () => {
    const { rows } = normalizeCostsResponse({
      date: '2026-12-28',
      rows: [
        { window_key: 'sang', plan: 'C', order_count: 67, forecast_per_order_vnd: 32226, actual_per_order_vnd: 35000, trunk_vnd: 240000 },
        { window_key: 'chieu', plan: 'B', order_count: 15, forecast_total_vnd: 450000 }
      ]
    });
    expect(rows[0].diff_per_order_vnd).toBe(2774);
    expect(rows[0].actual_layers.trunk_vnd).toBe(240000);
    expect(rows[1].forecast_per_order_vnd).toBe(30000);
    expect(rows[1].actual_per_order_vnd).toBeNull();
    expect(rows[1].diff_per_order_vnd).toBeNull();
    expect(diffText(2774, fmt)).toBe('+2774đ/đơn');
    expect(diffText(-1500, fmt)).toBe('−1500đ/đơn');
    expect(diffText(null, fmt)).toBe('—');
  });

  it('gộp dòng tách forecast/actual theo khung + phương án', () => {
    const { rows } = normalizeCostsResponse({
      entries: [
        { kind: 'forecast', window_key: 'sang', plan: 'C', order_count: 10, per_order_vnd: 30000 },
        { kind: 'actual', window_key: 'sang', plan: 'C', order_count: 10, total_vnd: 330000, carrier_vnd: 200000 }
      ]
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ forecast_per_order_vnd: 30000, actual_per_order_vnd: 33000, diff_per_order_vnd: 3000 });
  });

  it('dự báo từ nhóm điều phối khi endpoint chi phí chưa có dòng', () => {
    const rows = forecastRowsFromGroups(normalizeDispatchResponse(dispatchPayload).groups);
    expect(rows[0]).toMatchObject({ window_key: 'sang', plan: 'C', forecast_per_order_vnd: 32226, actual_per_order_vnd: null, from_dispatch: true });
  });

  it('form thực tế: để trống không gửi 0/null, lỗi đúng trường', () => {
    expect(validateActualCost({ window_key: '', plan: 'C' })).toHaveProperty('window_key');
    expect(validateActualCost({ window_key: 'sang', plan: 'C' })).toHaveProperty('trunk_vnd');
    expect(validateActualCost({ window_key: 'sang', plan: 'C', trunk_vnd: -1 }).trunk_vnd).toBeTruthy();
    expect(validateActualCost({ window_key: 'sang', plan: 'C', carrier_vnd: '1500000' })).toEqual({});
    expect(buildActualCostBody({ delivery_date: '2026-12-28', window_key: 'sang', plan: 'C', trunk_vnd: '', carrier_vnd: '1500000', note: ' hoá đơn 1 ' }))
      .toEqual({ delivery_date: '2026-12-28', window_key: 'sang', plan: 'C', carrier_vnd: 1500000, note: 'hoá đơn 1' });
  });
});

describe('hãng chặng cuối & API', () => {
  it('luôn đủ 3 hãng, chưa có cấu hình thì chưa kết nối và không đặt được', () => {
    const carriers = normalizeCarrierSettings(null);
    expect(carriers.map((c) => c.name)).toEqual(['Ahamove', 'GrabExpress', 'Lalamove']);
    expect(carriers.every((c) => c.api_status === 'not_connected' && !carrierCanBook(c))).toBe(true);
  });

  it('chỉ đặt được khi connected + đang bật; tắt khẩn thì chặn; alias grab_express khớp', () => {
    const carriers = normalizeCarrierSettings({
      carrier_settings: [
        { carrier_key: 'ahamove', display_name: 'Ahamove', api_status: 'connected', is_active: true, max_fee_vnd: 40000, environment: 'sandbox' },
        { carrier_key: 'grab_express', display_name: 'GrabExpress', api_status: 'connected', is_active: false },
        { carrier_key: 'lalamove', display_name: 'Lalamove', api_status: 'has_account', is_active: true }
      ]
    });
    expect(carriers.map((c) => carrierCanBook(c))).toEqual([true, false, false]);
    expect(carriers[1].key).toBe('grab_express'); // giữ khóa backend để gọi API
    expect(carriers[0].max_fee_vnd).toBe(40000);
  });

  it('kiểm tra mã đơn/lý do huỷ, kết quả chỉ có phí khi backend trả phí, lỗi nguyên văn', () => {
    expect(validateCarrierAction({ order_code: '' }, 'quote')).toHaveProperty('order_code');
    expect(validateCarrierAction({ order_code: 'MV-1', reason: '' }, 'cancel')).toHaveProperty('reason');
    expect(validateCarrierAction({ order_code: 'MV-1' }, 'book')).toEqual({});
    expect(normalizeCarrierActionResult({ status: 'quoted' }).fee_vnd).toBeNull();
    expect(normalizeCarrierActionResult({ fee_vnd: 32000, external_tracking_code: 'AH1' }))
      .toMatchObject({ fee_vnd: 32000, tracking_code: 'AH1' });
    expect(backendErrorText({ message: 'Carrier not connected', code: 'CARRIER_NOT_CONNECTED' }))
      .toBe('Carrier not connected (CARRIER_NOT_CONNECTED)');
  });

  it('bảng route có đủ đường điều phối/chi phí/hãng đúng hợp đồng', () => {
    expect(OPS_ROUTES.logDispatch).toEqual(['GET', '/ops/logistics/dispatch']);
    expect(OPS_ROUTES.logDispatchOverride).toEqual(['POST', '/ops/logistics/dispatch/override']);
    expect(OPS_ROUTES.logDispatchLock).toEqual(['POST', '/ops/logistics/dispatch/lock']);
    expect(OPS_ROUTES.logCostsActual).toEqual(['POST', '/ops/logistics/costs/actual']);
    expect(OPS_ROUTES.logCarrierQuote).toEqual(['POST', '/ops/logistics/carriers/:key/quote']);
    expect(OPS_ROUTES.logCarrierBook).toEqual(['POST', '/ops/logistics/carriers/:key/book']);
    expect(OPS_ROUTES.logCarrierCancel).toEqual(['POST', '/ops/logistics/carriers/:key/cancel']);
    expect(OPS_ROUTES.logCarrierCheckConnection).toEqual(['POST', '/ops/logistics/carriers/:key/check-connection']);
  });
});

describe('môi trường hãng + điểm lấy hàng ở điều phối', () => {
  it('carriers[] có environment/connection_status/badge_label, secret không lọt qua chuẩn hoá', () => {
    const carriers = normalizeCarrierSettings({
      carriers: [
        { carrier_key: 'ahamove', display_name: 'Ahamove', environment: 'sandbox', connection_status: 'connected', badge_label: 'Sandbox — đã kết nối', is_active: true, api_key: 'secret-ahamove' },
        { carrier_key: 'grabexpress', display_name: 'GrabExpress', environment: 'production', connection_status: 'connected', is_active: true, token: 'secret-grab' },
        { carrier_key: 'lalamove', display_name: 'Lalamove', environment: null, connection_status: 'not_connected', is_active: true }
      ]
    });
    expect(carriers.map((c) => c.badge_label)).toEqual([
      'Sandbox — đã kết nối', 'Production — đã kết nối', 'Chưa kết nối — ghi sự kiện tay'
    ]);
    expect(carriers.map((c) => c.environment)).toEqual(['sandbox', 'production', null]);
    expect(carriers.map((c) => carrierCanBook(c))).toEqual([true, true, false]);
    expect(JSON.stringify(carriers)).not.toContain('secret');
  });

  it('dispatch trả config.pickup_point (snake) hoặc pickupPoint (camel) đều hiện kèm cờ DEV', () => {
    const point = { name: '[DEV] Nhà máy MOVA Fresh — KCN Hiệp Phước', address: '[DEV] Khu công nghiệp Hiệp Phước, Nhà Bè, TP.HCM', lat: 10.629907, lng: 106.758138, is_dev: true };
    expect(normalizeDispatchResponse({ windows: [], config: { pickup_point: point } }).pickup_point).toEqual({ ...point, phone: '' });
    const camel = normalizeDispatchResponse({ windows: [], config: { pickupPoint: { ...point, isDev: true, is_dev: undefined } } });
    expect(camel.pickup_point).toMatchObject({ name: point.name, is_dev: true });
    expect(normalizeDispatchResponse({ windows: [] }).pickup_point).toBeNull();
  });
});


describe('vòng lỗi 28/12 web', () => {
  it('dispatch giữ mã đơn + đơn chờ trừ, quote giữ mã/môi trường/tuyến', () => {
    const d = normalizeDispatchResponse({ groups: [{ group_key: 'g', window_key: 'slot_1', order_count: 2,
      order_codes: ['MV-1', 'MV-2'], pending_order_count: 1,
      orders: [{ order_code: 'MV-1', payment_state: 'charged', payment_label_vi: 'Đã trừ tiền, chờ chốt sổ', dispatchable: true },
        { order_code: 'MV-2', payment_state: 'awaiting_charge', payment_label_vi: 'Chờ trừ tiền — chưa vào chuyến', dispatchable: false }] }] });
    expect(d.groups[0].order_codes).toEqual(['MV-1', 'MV-2']);
    expect(d.groups[0].pending_order_count).toBe(1);
    expect(d.groups[0].orders[1].dispatchable).toBe(false);
    const q = normalizeCarrierActionResult({ fee_vnd: 66100, quote_id: 'Q1', environment: 'sandbox',
      badge_label: 'Sandbox — đã kết nối', service_type: 'MOTORCYCLE', route: { pickup: { address: 'A' }, dropoff: { address: 'B' } } });
    expect(q).toMatchObject({ fee_vnd: 66100, quote_id: 'Q1', environment: 'sandbox', service_type: 'MOTORCYCLE' });
    expect(q.route.dropoff.address).toBe('B');
  });
});
