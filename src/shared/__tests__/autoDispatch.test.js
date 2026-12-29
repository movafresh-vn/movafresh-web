// Factory-ready -> backend tự quote->book Lalamove: contract web/backend.
// Fields: factory_ready_at, auto_dispatch_status, carrier_order_id/status/fee,
// shipper_location{lat,lng,updated_at,source}, tracking_url.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { autoDispatchActions, normalizeAutoDispatch } from '../domain/chargeLabels';
import { adaptTracking, pollIntervalFor } from '../api/adapters/tracking';
import { normalizeDispatchResponse } from '../../ops/hybridDispatchUi';
import { OPS_ROUTES } from '../api/opsRoutes';

const here = dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(join(here, '..', '..', rel), 'utf8');

const BOOKED = {
  factory_ready_at: '2027-01-04T05:30:00+07:00',
  auto_dispatch_status: 'shipper_assigned',
  auto_dispatch: { status: 'shipper_assigned', attempts: 1, environment: 'sandbox', updated_at: '2027-01-04T05:32:00+07:00' },
  carrier_order_id: 'LALA-123', carrier_status: 'ASSIGNING_DRIVER',
  carrier_status_label_vi: 'Shipper đã nhận đơn', carrier_fee_vnd: 66100,
  tracking_url: 'https://www.lalamove.com/track/LALA-123',
  shipper: { name: 'Anh Tuấn' },
  shipper_location: { lat: 10.73, lng: 106.72, updated_at: '2027-01-04T05:40:00+07:00', source: 'lalamove' }
};

describe('contract routes Admin factory-ready', () => {
  it('đủ 4 endpoint xác nhận/thử lại/dự phòng/hủy', () => {
    expect(OPS_ROUTES.logFactoryReady).toEqual(['POST', '/ops/logistics/orders/factory-ready']);
    expect(OPS_ROUTES.logAutoDispatchRetry).toEqual(['POST', '/ops/logistics/auto-dispatch/:order_code/retry']);
    expect(OPS_ROUTES.logAutoDispatchFallback).toEqual(['POST', '/ops/logistics/auto-dispatch/:order_code/fallback']);
    expect(OPS_ROUTES.logAutoDispatchCancel).toEqual(['POST', '/ops/logistics/auto-dispatch/:order_code/cancel']);
    const view = read('ops/views/logistics/HybridDispatchView.vue');
    expect(view).toContain('Xác nhận sẵn sàng giao');
    expect(view).toContain('Thử đặt lại tự động');
    expect(view).toContain('Chuyển dự phòng thủ công');
    expect(view).toContain('Hủy đặt hãng');
    expect(view).toContain('tự báo giá rồi đặt Lalamove');
  });
});

describe('normalizeAutoDispatch + nút theo trạng thái', () => {
  it('chưa sẵn sàng -> chỉ nút xác nhận; lỗi -> thử lại + dự phòng; đã đặt -> hủy', () => {
    expect(autoDispatchActions({ dispatchable: true })).toMatchObject({
      can_confirm_ready: true, can_retry: false, can_fallback: false, can_cancel: false
    });
    expect(autoDispatchActions({ auto_dispatch_status: 'book_failed' })).toMatchObject({
      can_confirm_ready: false, can_retry: true, can_fallback: true
    });
    expect(autoDispatchActions(BOOKED)).toMatchObject({ can_cancel: true, can_retry: false });
    const ad = normalizeAutoDispatch(BOOKED);
    expect(ad).toMatchObject({
      status: 'shipper_assigned', carrier_order_id: 'LALA-123',
      carrier_fee_vnd: 66100, shipper_name: 'Anh Tuấn', environment: 'sandbox'
    });
    expect(ad.label_vi).toContain('Shipper đã nhận');
  });

  it('dispatch Admin giữ auto fields từng đơn', () => {
    const view = normalizeDispatchResponse({
      groups: [{ plan: 'B', orders: [{ order_code: 'MV-1', delivery_fee_vnd: 35000, ...BOOKED }] }]
    });
    const o = view.groups[0].orders[0];
    expect(o.auto_dispatch.status).toBe('shipper_assigned');
    expect(o.auto_dispatch.carrier_fee_vnd).toBe(66100);
    expect(o.factory_ready_at).toBe(BOOKED.factory_ready_at);
  });
});

describe('customer tracking shipper/map/link/polling', () => {
  it('có GPS: shipper + vị trí + link hãng + polling 10s', () => {
    const tr = adaptTracking({
      order_code: 'MV-1', order_state: 'LOCKED', delivery_fee_vnd: 35000,
      milestones: [{ key: 'locked', label_vi: 'Lô giao đã chốt', state: 'done' }],
      ...BOOKED
    });
    expect(tr.auto_dispatch.status).toBe('shipper_assigned');
    expect(tr.shipper.name).toBe('Anh Tuấn');
    expect(tr.shipper_location).toMatchObject({ lat: 10.73, lng: 106.72, source: 'lalamove' });
    expect(tr.carrier.tracking_url).toContain('lalamove.com');
    expect(tr.carrier.external_tracking_code).toBe('LALA-123');
    expect(tr.delivery_fee_vnd).toBe(35000); // phí khách không đổi theo phí hãng
    expect(tr.milestones.map((m) => m.semantic)).toContain('factory_ready');
    expect(tr.milestones.map((m) => m.semantic)).toContain('carrier_booked');
    expect(pollIntervalFor(tr.order_state, tr)).toBe(10_000);
  });

  it('chưa GPS: location null, giao diện ghi chờ vị trí, không bịa điểm', () => {
    const tr = adaptTracking({
      order_code: 'MV-2', order_state: 'LOCKED',
      factory_ready_at: BOOKED.factory_ready_at, auto_dispatch_status: 'booked',
      carrier_order_id: 'LALA-9', tracking_url: 'https://www.lalamove.com/track/LALA-9',
      milestones: []
    });
    expect(tr.shipper_location).toBeNull();
    expect(tr.shipper).toBeNull();
    const view = read('views/OrderTrackingView.vue');
    expect(view).toContain('tracking-shipper-no-gps');
    expect(view).toContain('Đang chờ vị trí shipper');
    expect(view).toContain('tracking-shipper-card');
    expect(read('components/tracking/TrackingMap.vue')).toContain('tracking-map-waiting-gps');
  });

  it('link hãng không https bị loại', () => {
    const tr = adaptTracking({
      order_code: 'MV-3', order_state: 'LOCKED', auto_dispatch_status: 'booked',
      carrier_order_id: 'X1', tracking_url: 'http://evil.example/track', milestones: []
    });
    expect(tr.carrier.tracking_url).toBeNull();
  });
});
