import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fakeHttp } from './helpers/fakeHttp.js';
import { createOpsApi } from '../api/opsApi.js';
import {
  DEV_PICKUP_POINT, buildPickupPointPayload, isValidVnPickupPhone,
  normalizePickupPoint, pickupBookBlockers, pickupPointText, validatePickupPoint
} from '../../ops/hybridConfigUi.js';
import {
  carrierActionResultText, normalizeCarrierActionResult, normalizeCarrierCalls,
  normalizeDispatchResponse, planOrNull
} from '../../ops/hybridDispatchUi.js';
import {
  deliveryAddressSourceText, deliveryFeeAnomalyText, deliveryFeeZoneText,
  normalizePaymentLockLabel, normalizeStatusLabel, topupExplain
} from '../domain/chargeLabels.js';
import { adaptAlert, adaptWeeks } from '../api/adapters/account.js';
import { adaptTracking } from '../api/adapters/tracking.js';
import { auditTimeLabel, filterAuditByVnDate, parseAuditAt } from '../../ops/improve.js';
import { normalizeBoard, normalizeShipperBoard } from '../../ops/routeBoardUi.js';

const read = (rel) => readFileSync(resolve(process.cwd(), 'src', rel), 'utf8');
const fmt = (v) => `${Number(v).toLocaleString('vi-VN')}đ`;

describe('PASS quote 66.100đ + pickup Hiệp Phước + phone storage/display', () => {
  it('quote request vẫn chỉ {order_code}; DEV pickup là KCN Hiệp Phước, không Đắk Lắk', async () => {
    const http = fakeHttp({
      'POST /ops/logistics/carriers/lalamove/quote': { fee_vnd: 66100, environment: 'sandbox' }
    });
    const api = createOpsApi({ http });
    const r = await api.logistics.carrierQuote(null, { key: 'lalamove', order_code: 'MV-270104-0001' });
    expect(r.fee_vnd).toBe(66100);
    expect(http.calls[0].body).toEqual({ order_code: 'MV-270104-0001' });
    expect(DEV_PICKUP_POINT.address).toMatch(/Hiệp Phước/);
    expect(DEV_PICKUP_POINT.address).not.toMatch(/Đắk Lắk|Buôn Ma Thuột/);
    expect(DEV_PICKUP_POINT.is_dev).toBe(true);
  });

  it('phone pickup giữ nguyên dạng lưu/hiển thị; chỉ backend Lalamove mới E.164', () => {
    expect(isValidVnPickupPhone('0901 234 567')).toBe(true);
    expect(isValidVnPickupPhone('+84901234567')).toBe(true);
    const payload = buildPickupPointPayload({
      name: 'Nhà máy đối tác', address: 'KCN Hiệp Phước', lat: 10.629907, lng: 106.758138,
      is_dev: true, phone: '0901 234 567'
    });
    expect(payload.pickup_point.phone).toBe('0901 234 567');
    const point = normalizePickupPoint({ pickup_point: payload.pickup_point });
    expect(point.phone).toBe('0901 234 567');
    expect(pickupPointText(point)).toContain('SĐT 0901 234 567');
    expect(validatePickupPoint({ ...payload.pickup_point, phone: '123' }).phone).toMatch(/backend chỉ đổi sang \+84/);
    expect(read('ops/views/logistics/HybridConfigView.vue')).toContain('hc-pickup-phone-error');
  });

  it('book bị chặn khi pickup thiếu SĐT/tọa độ, quote không đổi contract', () => {
    expect(pickupBookBlockers({ name: 'A', address: 'KCN Hiệp Phước', lat: 10.6, lng: 106.7, phone: '' }))
      .toContain('SĐT điểm lấy');
    expect(pickupBookBlockers({ name: 'A', address: 'KCN Hiệp Phước', lat: 10.6, lng: 106.7, phone: '0901234567' }))
      .toEqual([]);
    const panel = read('ops/components/HybridCarrierPanel.vue');
    expect(panel).toContain('bookBlockers.length');
    expect(panel).toContain('inFlight.has(flightKey)');
  });
});

describe('quote wording / duplicate / ETA', () => {
  it('câu báo giá nói chưa đặt hãng, ETA giây/eta_at, không lặp message', () => {
    const r = normalizeCarrierActionResult({
      fee_vnd: 66100, environment: 'sandbox', quote_id: 'Q1', eta_seconds: 2700,
      message: 'Báo giá thành công', route: {
        pickup: { name: 'Nhà máy đối tác', address: 'KCN Hiệp Phước', phone: '0901234567', is_dev: true },
        dropoff: { address: 'Quận 7' }
      }
    });
    const text = carrierActionResultText(r, { action: 'quote', carrierName: 'Lalamove', orderCode: 'MV-1', fmt, fmtTime: (v) => v });
    expect(text).toMatch(/chỉ là báo giá, chưa đặt hãng/);
    expect(text).toContain('66.100đ');
    expect(text).toContain('khoảng 45 phút');
    expect(text).toContain('SĐT 0901234567');
    expect(text.match(/Báo giá thành công/g)).toHaveLength(1);
    expect(normalizeCarrierActionResult({ eta_at: '2027-01-04T09:00:00+07:00' }).eta_at).toContain('2027-01-04');
  });

  it('nhật ký quote trùng id/chữ ký chỉ còn một dòng', () => {
    const row = { id: 9, carrier_key: 'lalamove', action: 'quote', order_code: 'MV-1', ok: true, fee_vnd: 66100, quote_id: 'Q1' };
    expect(normalizeCarrierCalls({ calls: [row, { ...row }] })).toHaveLength(1);
    expect(normalizeCarrierCalls({ calls: [{ ...row, id: null }, { ...row, id: null }] })).toHaveLength(1);
  });
});

describe('dispatch labels / Hà direct / fee zone / Bảo address', () => {
  it('plan direct, payment_state thắng nhãn cũ, địa chỉ/nguồn/khung giờ được giữ', () => {
    expect(planOrNull('direct_route')).toBe('B');
    expect(planOrNull('factory_to_customer')).toBe('B');
    const d = normalizeDispatchResponse({
      windows: [{
        window_key: 'sang', group_key: 'g1', label: 'Quận 7', order_count: 2, route_kind: 'direct_route',
        orders: [
          {
            order_code: 'MV-HA', customer_name: 'Hà', payment_state: 'awaiting_charge', payment_label_vi: 'Đã chốt trừ tiền',
            delivery_fee_vnd: 50000, delivery_fee_zone: null, route_kind: 'direct_route',
            delivery_address: 'Địa chỉ Hà', delivery_address_source: 'order_snapshot', delivery_window_label: '08:00–10:00'
          },
          {
            order_code: 'MV-BAO', customer_name: 'Bảo', payment_state: 'insufficient_credit', payment_label_vi: 'Đã chốt trừ tiền',
            delivery_fee_vnd: 35000, delivery_fee_zone: 3, amount_needed_vnd: 387000,
            delivery_address: 'Địa chỉ Bảo', delivery_address_source: 'profile'
          }
        ]
      }]
    });
    const g = d.groups[0];
    expect(g.plan).toBe('B');
    expect(g.orders[0]).toMatchObject({ plan: 'B', delivery_address_source: 'order_snapshot', delivery_window_label: '08:00–10:00' });
    expect(g.orders[0].payment_label_vi).toMatch(/Chờ trừ tiền/);
    expect(g.orders[1].payment_label_vi).toMatch(/Số dư chưa đủ/);
    expect(g.orders[1].dispatchable).toBe(false);
  });

  it('vùng explicit thắng khoảng cách; thiếu vùng thì suy từ phí kèm nguồn', () => {
    expect(deliveryFeeZoneText(null, null, 50000)).toMatch(/vùng 4.*suy từ mức phí 50\.000đ.*chưa trả vùng/);
    expect(deliveryFeeZoneText(4, 8, 50000)).toMatch(/vùng 4.*khoảng cách.*vùng 3/);
    expect(deliveryFeeAnomalyText(50000, 4, 8)).toMatch(/chưa khớp|không khớp|thuộc vùng 3/);
    expect(deliveryAddressSourceText('profile')).toMatch(/hồ sơ/);
    expect(deliveryAddressSourceText('')).toMatch(/chưa trả nguồn địa chỉ/);
  });
});

describe('customer week/banner/Bảo thiếu 387k', () => {
  it('topupExplain tính lại 498k - 111k = 387k dù shortfall máy chủ lệch', () => {
    const x = topupExplain({
      amount_vnd: 498000, balance_vnd: 111000, shortfall_vnd: 1,
      suggested_pack: { id: 'p1', price_vnd: 500000, value_vnd: 550000 }
    });
    expect(x.shortfall_vnd).toBe(387000);
    expect(x.shortfall_mismatch).toBe(true);
    expect(x.pay_vnd).toBe(500000);
    expect(x.surplus_vnd).toBe(163000);
    const alert = adaptAlert({
      week_index: 1, amount_vnd: 498000, balance_vnd: 111000, shortfall_vnd: 1,
      charge_at: '2027-01-02T08:00:00+07:00',
      suggested_topup: { id: 'p1', price_vnd: 500000, value_vnd: 550000 }
    });
    expect(alert.shortfall_vnd).toBe(387000);
    expect(alert.suggested_topup.pack_id).toBe('p1');
  });

  it('nhãn tuần Bảo/Hà theo held/payment, không theo nhãn cũ', () => {
    expect(normalizeStatusLabel('Có thể đổi món', 'editable', {
      editable: false, held_reason: 'insufficient_credit', payment_state: 'insufficient_credit'
    })).toMatch(/Chưa đủ số dư/);
    expect(normalizeStatusLabel('Đã chốt', 'editable', {
      editable: false, held_reason: 'not_yet_charged', payment_state: 'awaiting_charge'
    })).toMatch(/Chờ trừ tiền/);
    expect(normalizePaymentLockLabel('Đã chốt trừ tiền', '', {
      payment_state: 'insufficient_credit', amount_needed_vnd: 387000
    })).toContain('387.000đ');
    const weekCard = read('components/dashboard/WeekCard.vue');
    expect(weekCard).toContain('week-topup-btn');
    expect(weekCard).toContain('fee-sentence');
  });

  it('adaptWeeks giữ địa chỉ/nguồn/khung giờ/số thiếu', () => {
    const out = adaptWeeks({
      subscription: null,
      weeks: [{
        week_index: 1, status: 'editable', status_label: 'Có thể đổi món', editable: false,
        deadline_at: '2027-01-02T08:00:00+07:00', delivery_date: '2027-01-04', meals: [],
        amount_vnd: 498000, delivery_fee_vnd: 35000, delivery_fee_zone: 3,
        held_reason: 'insufficient_credit', amount_needed_vnd: 387000,
        delivery_address: 'Địa chỉ Bảo', delivery_address_source: 'profile',
        delivery_window_label: '08:00–10:00'
      }]
    });
    expect(out.weeks[0]).toMatchObject({
      delivery_address: 'Địa chỉ Bảo', delivery_address_source: 'profile',
      delivery_window_label: '08:00–10:00', amount_needed_vnd: 387000
    });
  });
});

describe('reconcile/audit/shipper', () => {
  it('reconcile có loading/refreshing/retry và giữ dữ liệu khi polling lỗi', () => {
    const view = read('ops/views/finance/ReconcileView.vue');
    expect(view).toContain('rec-loading');
    expect(view).toContain('rec-refreshing');
    expect(view).toContain('rec-retry');
    expect(view).toContain('loadPromise');
  });

  it('audit parse fractional/+0700/epoch và tách giờ nghiệp vụ/giờ ghi', () => {
    expect(parseAuditAt('2026-12-29T08:00:00.500').toISOString()).toBe('2026-12-29T01:00:00.500Z');
    expect(parseAuditAt('2026-12-29T08:00:00+0700').toISOString()).toBe('2026-12-29T01:00:00.000Z');
    expect(parseAuditAt(1798506000).toISOString()).toBe('2026-12-29T01:00:00.000Z');
    expect(auditTimeLabel({
      business_at: '2026-12-29T08:00:00+07:00', created_at: '2026-12-28T08:00:00+07:00'
    })).toMatch(/Giờ nghiệp vụ.*ghi lúc.*giờ VN/);
    expect(filterAuditByVnDate([{ business_date: '2026-12-29', at: '2026-12-28T20:00:00Z' }], '2026-12-29')).toHaveLength(1);
  });

  it('shipper select chuẩn hoá id số/alias và route giữ shipper/hub lạ', () => {
    const board = normalizeShipperBoard({
      shippers: [{ shipper_id: 7, display_name: 'Shipper A', capacity_boxes: 10 }],
      shipper: { shipper_id: '7' }, routes: []
    });
    expect(board.shippers[0].id).toBe('7');
    expect(board.shipper).toMatchObject({ id: '7', name: 'Shipper A', capacityBoxes: 10 });
    const routeBoard = normalizeBoard({
      shippers: [{ id: 7, name: 'Shipper A' }],
      slots: [{ busy_shipper_ids: [7], routes: [{ shipper: { id: '7', name: 'Shipper A' }, hub_code: 'hiep_phuoc' }] }]
    });
    expect(routeBoard.slots[0].busyShippers).toEqual(['7']);
    expect(routeBoard.slots[0].routes[0]).toMatchObject({ shipperId: '7', shipperName: 'Shipper A', hubCode: 'hiep_phuoc' });
  });
});

describe('tracking logic cũ + origin nhà máy phía khách', () => {
  it('đồng bộ trạng thái/mốc/thời gian/địa chỉ/khung giờ/phí/tiền từ backend', () => {
    const t = adaptTracking({
      order_code: 'MV-BAO', order_state: 'IN_TRANSIT', status_label_vi: 'Đang trên xe lạnh từ nhà máy đối tác',
      delivery_date: '2027-01-04', delivery_window_label: '08:00–10:00',
      delivery_fee_vnd: 35000, delivery_fee_zone: 3, payable_vnd: 498000,
      balance_vnd: 111000, shortfall_vnd: 387000, payment_state: 'insufficient_credit',
      payment_label_vi: 'Đã chốt trừ tiền', held_reason: 'insufficient_credit', amount_needed_vnd: 387000,
      delivery_address: 'Địa chỉ Bảo', delivery_address_source: 'profile',
      eta_seconds: 2700,
      locations: {
        factory: { name: 'Nhà máy đối tác KCN Hiệp Phước', address: 'KCN Hiệp Phước, Nhà Bè' },
        customer: { name: 'Bảo', address: 'Địa chỉ Bảo', address_source: 'profile' }
      },
      steps: [{
        key: 'in_transit', state: 'current', label_vi: 'Xe lạnh rời KCN Hiệp Phước',
        at: '2027-01-04T06:00:00+07:00', location_name: 'Nhà máy đối tác KCN Hiệp Phước',
        location_address: 'KCN Hiệp Phước, Nhà Bè', window_label: '08:00–10:00'
      }],
      shipment_events: [{
        id: 'e1', type: 'factory_departed', label_vi: 'Đã rời nhà máy đối tác',
        at: '2027-01-04T06:05:00+07:00', location_address: 'KCN Hiệp Phước, Nhà Bè'
      }],
      substeps: [{
        id: 'e1', type: 'factory_departed', label_vi: 'Đã rời nhà máy đối tác',
        at: '2027-01-04T06:05:00+07:00', location_address: 'KCN Hiệp Phước, Nhà Bè'
      }]
    });
    expect(t.status_label_vi).toMatch(/nhà máy/);
    expect(t.status_label_vi).not.toMatch(/đối tác|Hiệp Phước/);
    expect(t.locations.factory.name).toBe('Nhà máy');
    expect(t.locations.factory.address).not.toMatch(/Hiệp Phước/);
    expect(t.locations.factory.address).not.toMatch(/Đắk Lắk/);
    expect(t.delivery_address_source).toBe('profile');
    expect(t.eta_minutes).toBe(45);
    expect(t.shortfall_vnd).toBe(387000);
    expect(t.steps.find((s) => s.key === 'in_transit')).toMatchObject({
      label: 'Vận chuyển từ nhà máy', window_label: '08:00–10:00'
    });
    expect(t.steps.find((s) => s.key === 'in_transit').location_address).not.toMatch(/Hiệp Phước/);
    // factory_departed trùng semantic in_transit với step: dedupe còn 0 substep.
    expect(t.substeps).toHaveLength(0);
    expect(read('views/OrderTrackingView.vue')).not.toContain('DevSimulationPanel');
  });
});
