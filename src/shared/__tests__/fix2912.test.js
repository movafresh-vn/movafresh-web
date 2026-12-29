import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fakeHttp } from './helpers/fakeHttp.js';
import { createOpsApi } from '../api/opsApi.js';
import {
  buildPickupPointPayload, carrierBadge, shipmentEventsState, validatePickupPoint
} from '../../ops/hybridConfigUi.js';
import {
  backendErrorText, carrierActionErrorText, normalizeCarrierCalls,
  normalizeCarrierSettings, normalizeDispatchResponse
} from '../../ops/hybridDispatchUi.js';
import { maskPhone, normalizeVnPhone } from '../../ops/phoneMask.js';
import { formatPhoneDisplay } from '../utils/phone.js';
import { normalizeReconciliation } from '../../ops/financeUi.js';
import { auditTimeLabel, filterAuditByVnDate, parseAuditAt } from '../../ops/improve.js';
import { deliveryFeeAnomalyText, deliveryFeeZoneText } from '../domain/chargeLabels.js';

const read = (rel) => readFileSync(resolve(process.cwd(), 'src', rel), 'utf8');

describe('regression quote Sandbox PASS 66.100đ: contract request không đổi', () => {
  it('carrierQuote chỉ gửi {order_code} tới đúng route, không service/vehicle/pickup', async () => {
    const http = fakeHttp({
      'POST /ops/logistics/carriers/lalamove/quote': { fee_vnd: 66100, environment: 'sandbox' }
    });
    const api = createOpsApi({ http });
    const r = await api.logistics.carrierQuote(null, { key: 'lalamove', order_code: 'MV-270104-0001' });
    expect(r.fee_vnd).toBe(66100);
    expect(http.calls).toHaveLength(1);
    expect(http.calls[0].verb).toBe('POST');
    expect(http.calls[0].path).toBe('/ops/logistics/carriers/lalamove/quote');
    // Khóa đúng body của bản PASS: thêm bất kỳ trường nào cũng phải sửa test này có chủ đích.
    expect(http.calls[0].body).toEqual({ order_code: 'MV-270104-0001' });
    expect(Object.keys(http.calls[0].body)).toEqual(['order_code']);
  });

  it('pickup payload: ô SĐT trống thì KHÔNG gửi phone (không ghi đè số máy chủ đang giữ)', () => {
    const payload = buildPickupPointPayload({
      name: '[DEV] Nhà máy', address: 'KCN Hiệp Phước', lat: 10.629907, lng: 106.758138,
      is_dev: true, phone: ''
    });
    expect(payload.pickup_point).not.toHaveProperty('phone');
    expect(payload.pickup_point).toMatchObject({ is_dev: true, lat: 10.629907, lng: 106.758138 });
  });

  it('pickup payload: SĐT nội địa được chuẩn hoá +84, số sai bị chặn ở form', () => {
    const payload = buildPickupPointPayload({
      name: 'A', address: 'B', lat: 10.6, lng: 106.7, is_dev: true, phone: '0901 234 567'
    });
    expect(payload.pickup_point.phone).toBe('+84901234567');
    expect(validatePickupPoint({ name: 'A', address: 'B', lat: 10.6, lng: 106.7, is_dev: true, phone: '123' }).phone)
      .toMatch(/\+84/);
    expect(validatePickupPoint({ name: 'A', address: 'B', lat: 10.6, lng: 106.7, is_dev: true, phone: '' }).phone)
      .toBeUndefined();
  });

  it('lỗi quote 401 hiện một lần kèm HTTP/code, lặp thì đếm lần thử', () => {
    const e = { status: 401, code: 'VALIDATION_ERROR', message: 'Invalid data' };
    expect(backendErrorText(e)).toContain('HTTP 401');
    expect(backendErrorText(e)).toContain('VALIDATION_ERROR');
    expect(backendErrorText(e).match(/VALIDATION_ERROR/g)).toHaveLength(1);
    const text = carrierActionErrorText(e, { carrierName: 'Lalamove', orderCode: 'MV-1', repeatCount: 6 });
    expect(text).toMatch(/Đã thử 6 lần/);
    expect(text.match(/Invalid data/g)).toHaveLength(1);
  });

  it('nhật ký hãng giữ dòng fail từ mọi dạng bọc', () => {
    const calls = normalizeCarrierCalls({
      calls: [{ id: 1, carrier_key: 'lalamove', action: 'quote', order_code: 'MV-1', ok: false, http_status: 401, error_code: 'VALIDATION_ERROR', error_message: 'Invalid data' }]
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ ok: false, http_status: 401, error_code: 'VALIDATION_ERROR' });
    expect(normalizeCarrierCalls({ items: calls })).toHaveLength(1);
    expect(normalizeCarrierCalls(null)).toEqual([]);
  });
});

describe('badge/pickup/phone/manual-events', () => {
  it('badge luôn nói Sandbox/Production hoặc chưa rõ môi trường', () => {
    expect(carrierBadge({ environment: 'sandbox', connection_status: 'connected', badge_label: 'Đã kết nối API' }).label)
      .toMatch(/Sandbox/);
    expect(carrierBadge({ api_environment: 'production', status: 'connected' }).label).toMatch(/Production/);
    expect(carrierBadge({ connection_status: 'connected' }).label).toMatch(/chưa rõ môi trường/);
    const carriers = normalizeCarrierSettings({
      carrier_settings: [{ carrier_key: 'lalamove', display_name: 'Lalamove', api_status: 'connected', is_active: true, connection: { environment: 'sandbox' } }]
    });
    expect(carriers.find((c) => c.key === 'lalamove').environment).toBe('sandbox');
  });

  it('phone thiếu dấu + được bổ sung, masked local thành +84', () => {
    expect(normalizeVnPhone('84901234567')).toBe('+84901234567');
    expect(normalizeVnPhone('0901234567')).toBe('+84901234567');
    expect(maskPhone('0901****567')).toBe('+84901****567');
    expect(maskPhone('84901****567')).toBe('+84901****567');
    expect(formatPhoneDisplay('84901****567')).toBe('+84901****567');
  });

  it('cờ ghi sự kiện tay đọc từ config/nested, thiếu thì null không tự tắt', () => {
    expect(shipmentEventsState({ config: { shipment_events_enabled: true } })).toBe(true);
    expect(shipmentEventsState({ shipment_events: { enabled: false } })).toBe(false);
    expect(shipmentEventsState({ config: {} })).toBeNull();
  });
});

describe('dispatch/fee/labels', () => {
  it('dispatch giữ mã 2 đã trừ + 2 chờ, nhãn chờ không thành đã trừ', () => {
    const d = normalizeDispatchResponse({
      windows: [{
        window_key: 'sang', group_key: 'g1', label: 'Quận 7', order_count: 4, plan: 'B',
        orders: [
          { order_code: 'MV-1', payment_state: 'charged', dispatchable: true, delivery_fee_vnd: 35000, delivery_fee_zone: 3 },
          { order_code: 'MV-2', payment_state: 'charged', dispatchable: true, delivery_fee_vnd: 35000, delivery_fee_zone: 3 },
          { order_code: 'MV-3', payment_state: 'awaiting_charge', dispatchable: false, delivery_fee_vnd: 50000, delivery_fee_zone: 4 },
          { order_code: 'MV-4', payment_state: 'awaiting_charge', dispatchable: false, delivery_fee_vnd: 35000, delivery_fee_zone: 3 }
        ]
      }]
    });
    const g = d.groups[0];
    expect(g.orders.map((o) => o.order_code)).toEqual(['MV-1', 'MV-2', 'MV-3', 'MV-4']);
    expect(g.pending_order_count).toBe(2);
    expect(g.orders[2].payment_label_vi).toMatch(/Chờ trừ tiền/);
    expect(g.missing_order_code_count).toBe(0);
  });

  it('phí/vùng giải thích được; 150k khuyến mãi không phải phí giao', () => {
    expect(deliveryFeeZoneText(4)).toMatch(/vùng 4.*>12 km/);
    expect(deliveryFeeZoneText(null)).toMatch(/chưa rõ vùng/);
    expect(deliveryFeeAnomalyText(150000, 3)).toMatch(/không khớp|không thuộc/);
    expect(deliveryFeeAnomalyText(35000, 3)).toBe('');
  });
});

describe('đối soát/audit/route/dev-panel/build', () => {
  it('đối soát 0/0 mà tự khớp 4 thì suy lại từ danh sách và gắn cờ lệch', () => {
    const receipts = Array.from({ length: 4 }, (_, i) => ({
      ledgerId: i + 1, state: 'received', matchedBy: 'auto', amountVnd: 100000
    }));
    const d = normalizeReconciliation({
      totals: { received: 0, expected: 0, autoMatched: 4, manualMatched: 0, queue: 0, waitingVnd: 0 },
      receipts, waiting: [], queue: [], txns: []
    });
    expect(d.totals).toMatchObject({ received: 4, expected: 4, autoMatched: 4 });
    expect(d.totals_mismatch).toBe(true);
  });

  it('audit: giờ naive là giờ VN, lọc đúng ngày VN, hiện cả giờ ghi khi dev clock lệch', () => {
    expect(parseAuditAt('2026-12-29T08:00:00').toISOString()).toBe('2026-12-29T01:00:00.000Z');
    expect(filterAuditByVnDate([{ id: 1, at: '2026-12-29T00:30:00' }], '2026-12-29')).toHaveLength(1);
    expect(auditTimeLabel({ business_at: '2026-12-29T08:00:00+07:00', created_at: '2026-12-28T08:00:00+07:00' }))
      .toMatch(/giờ nghiệp vụ.*ghi lúc/);
  });

  it('panel dev không còn ở customer tracking; route shipper có chuẩn hoá select; có build stamp', () => {
    expect(read('views/OrderTrackingView.vue')).not.toContain('DevSimulationPanel');
    expect(read('ops/components/RouteBoard.vue')).toContain('normalizeBoard');
    expect(read('ops/App.vue')).toContain('ops-build');
    expect(read('shared/buildInfo.js')).toContain('BUILD_ID');
  });
});
