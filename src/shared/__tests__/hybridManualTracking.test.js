import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  adaptTracking,
  buildCarrierHandoverPayload,
  buildManualShipmentEventPayload,
  normalizeCarriersResponse,
  normalizeFulfillmentLocationsResponse,
  safeCarrierTrackingUrl,
  trackingMapPoints
} from '../api/adapters/tracking';
import { OPS_ROUTES } from '../api/opsRoutes';
import { isLocationStale } from '../../ops/useShipperLocationSharing';

const read = (rel) => readFileSync(join(resolve(process.cwd(), 'src'), rel), 'utf8');

const hybridRaw = () => ({
  week_id: 'w1',
  order_state: 'DELIVERING',
  steps: [],
  substeps: [
    { type: 'packed', label: 'Đã đóng hộp', at: '2026-12-24T06:00:00+07:00', location_name: 'Nhà máy KCN Hiệp Phước' },
    { type: 'qc_temp_pass', label: null, at: '2026-12-24T06:05:00+07:00', location_name: null },
    { type: 'factory_departed', label: null, at: '2026-12-24T07:00:00+07:00', location_name: 'Nhà máy KCN Hiệp Phước' },
    { type: 'collection_arrived', label: null, at: '2026-12-24T08:00:00+07:00', location_name: 'Điểm gom Quận 7' },
    { type: 'carrier_handed_over', label: null, at: '2026-12-24T08:30:00+07:00', location_name: 'Điểm gom Quận 7' }
  ],
  carrier: {
    name: 'Carrier Mẫu',
    external_tracking_code: 'ABC-123',
    tracking_url: 'https://track.example.com/ABC-123',
    handed_over_at: '2026-12-24T08:30:00+07:00',
    last_status: 'out_for_delivery'
  },
  locations: {
    factory: { id: 'factory-hiep-phuoc', kind: 'factory', name: 'Nhà máy KCN Hiệp Phước', address: null, lat: null, lng: null, active: true },
    collection_point: { id: 'collection-point-quan-7', kind: 'collection_point', name: 'Điểm gom Quận 7', address: null, lat: 10.73, lng: 106.72, active: true }
  },
  delivery_issue: null
});

describe('hybrid manual tracking adapter', () => {
  it('chuẩn hoá substeps/carrier/locations từ contract backend', () => {
    const t = adaptTracking(hybridRaw());
    // factory_departed/collection_arrived trùng semantic với bước
    // in_transit/cross_dock nên dedupe, chỉ giữ sự kiện chi tiết riêng.
    expect(t.substeps.map((e) => e.type)).toEqual([
      'packed', 'qc_temp_pass', 'carrier_handed_over'
    ]);
    expect(t.steps.map((s) => s.key)).toContain('cross_dock');
    expect(t.uses_warehouse).toBe(true);
    expect(t.shipment_events).toEqual(t.substeps);
    expect(t.carrier).toMatchObject({ name: 'Carrier Mẫu', external_tracking_code: 'ABC-123', last_status: 'out_for_delivery' });
    expect(t.carrier.tracking_url).toContain('https://track.example.com/');
    expect(t.locations.factory).toMatchObject({ name: 'Nhà máy KCN Hiệp Phước', address: null, lat: null, lng: null });
    expect(t.locations.collection_point.lat).toBe(10.73);
    expect(t.delivery_issue).toBeNull();
  });

  it('field thiếu/null (backend cũ hoặc cờ tắt) → rỗng/null, không vỡ', () => {
    const t = adaptTracking({ order_state: 'LOCKED', substeps: [], shipment_events: [], carrier: null, locations: { factory: null, collection_point: null }, delivery_issue: null });
    expect(t.substeps).toEqual([]);
    expect(t.carrier).toBeNull();
    expect(t.locations).toMatchObject({ factory: null, collection_point: null, origin: null, destination: null, customer: null });
    expect(t.delivery_issue).toBeNull();
    const old = adaptTracking({ order_state: 'DRAFT' });
    expect(old.substeps).toEqual([]);
    expect(old.carrier).toBeNull();
    expect(old.locations.factory).toBeNull();
  });

  it('delivery_issue: failed/returned/redelivery giữ nguyên, rỗng thì null', () => {
    const t = adaptTracking({
      ...hybridRaw(),
      delivery_issue: {
        failed_at: '2026-12-24T10:00:00+07:00',
        failed_reason_code: 'unreachable',
        returned_at: '2026-12-24T11:00:00+07:00',
        return_location_name: 'Điểm gom Quận 7',
        redelivery: { day: '2026-12-25', slot_id: 'slot-1', status: 'scheduled' }
      }
    });
    expect(t.delivery_issue.failed_reason_code).toBe('unreachable');
    expect(t.delivery_issue.return_location_name).toBe('Điểm gom Quận 7');
    expect(t.delivery_issue.redelivery).toEqual({ day: '2026-12-25', slot_id: 'slot-1', status: 'scheduled' });
    expect(adaptTracking({ ...hybridRaw(), delivery_issue: { redelivery: null } }).delivery_issue).toBeNull();
  });

  it('tracking_url không an toàn bị loại (http/localhost/IP/credentials/javascript)', () => {
    expect(safeCarrierTrackingUrl('https://track.example.com/x')).toContain('https://');
    for (const bad of ['http://track.example.com/x', 'https://localhost/x', 'https://127.0.0.1/x',
      'https://user:pass@track.example.com/x', 'javascript:alert(1)', '', null]) {
      expect(safeCarrierTrackingUrl(bad), String(bad)).toBeNull();
    }
    const t = adaptTracking({ ...hybridRaw(), carrier: { name: 'X', tracking_url: 'javascript:alert(1)' } });
    expect(t.carrier.tracking_url).toBeNull();
  });

  it('bản đồ: thiếu tọa độ nhà máy thì không vẽ tuyến dài; có đủ mới vẽ', () => {
    const t = adaptTracking(hybridRaw());
    const p = trackingMapPoints(t);
    expect(p.factory).toBeNull();
    expect(p.collectionPoint).toEqual([10.73, 106.72]);
    expect(p.canDrawLongHaul).toBe(false);
    expect(p.canDrawLastMile).toBe(true);
    const full = adaptTracking({
      ...hybridRaw(),
      locations: {
        factory: { name: 'F', lat: 10.6, lng: 106.7 },
        collection_point: { name: 'C', lat: 10.73, lng: 106.72 }
      }
    });
    expect(trackingMapPoints(full).canDrawLongHaul).toBe(true);
    const none = adaptTracking({ order_state: 'IN_TRANSIT' });
    expect(trackingMapPoints(none)).toMatchObject({ canDrawLongHaul: false, canDrawLastMile: false });
  });
});

describe('ops manual payload builders (contract backend)', () => {
  it('carrier-handover: đúng một order_ref/week_id, đúng một carrier_id/carrier_name', () => {
    expect(buildCarrierHandoverPayload({ order_ref: 'MV-1', carrier_name: 'Carrier Mẫu' }))
      .toEqual({ ok: true, body: { order_ref: 'MV-1', carrier_name: 'Carrier Mẫu' } });
    expect(buildCarrierHandoverPayload({ week_id: 'w1', carrier_id: 'c1', external_tracking_code: 'ABC-123', location_id: 'collection-point-quan-7' }).ok).toBe(true);
    expect(buildCarrierHandoverPayload({ order_ref: 'MV-1', week_id: 'w1', carrier_name: 'X' }).ok).toBe(false);
    expect(buildCarrierHandoverPayload({ carrier_name: 'X' }).ok).toBe(false);
    expect(buildCarrierHandoverPayload({ order_ref: 'MV-1', carrier_id: 'c1', carrier_name: 'X' }).ok).toBe(false);
    expect(buildCarrierHandoverPayload({ order_ref: 'MV-1' }).ok).toBe(false);
  });

  it('carrier-handover: mã vận đơn/link sai định dạng bị chặn trước khi gửi', () => {
    expect(buildCarrierHandoverPayload({ order_ref: 'MV-1', carrier_name: 'X', external_tracking_code: 'ab' }).error)
      .toBe('external_tracking_code');
    expect(buildCarrierHandoverPayload({ order_ref: 'MV-1', carrier_name: 'X', external_tracking_code: 'có dấu cách' }).ok).toBe(false);
    expect(buildCarrierHandoverPayload({ order_ref: 'MV-1', carrier_name: 'X', tracking_url: 'http://x.example' }).error)
      .toBe('tracking_url');
    const ok = buildCarrierHandoverPayload({ order_ref: 'MV-1', carrier_name: 'X', tracking_url: 'https://track.example.com/1' });
    expect(ok.ok).toBe(true);
    expect(ok.body).not.toHaveProperty('idempotency_key');
  });

  it('shipment-events/manual: từng event_type đúng field bắt buộc', () => {
    expect(buildManualShipmentEventPayload({ order_ref: 'MV-1', event_type: 'return_received' }))
      .toEqual({ ok: true, body: { order_ref: 'MV-1', event_type: 'return_received' } });
    expect(buildManualShipmentEventPayload({ week_id: 'w1', event_type: 'carrier_status', status: 'out_for_delivery' }).ok).toBe(true);
    expect(buildManualShipmentEventPayload({ week_id: 'w1', event_type: 'carrier_status', status: 'handed_over' }).ok).toBe(false);
    expect(buildManualShipmentEventPayload({ order_ref: 'MV-1', event_type: 'redelivery_scheduled', day: '2026-12-25', slot_id: 's1' }).ok).toBe(true);
    expect(buildManualShipmentEventPayload({ order_ref: 'MV-1', event_type: 'redelivery_scheduled', day: '25/12/2026', slot_id: 's1' }).ok).toBe(false);
    expect(buildManualShipmentEventPayload({ order_ref: 'MV-1', event_type: 'redelivery_scheduled', day: '2026-12-25' }).ok).toBe(false);
    expect(buildManualShipmentEventPayload({ order_ref: 'MV-1', event_type: 'delivered' }).ok).toBe(false);
  });

  it('route constants khớp contract; response locations/carriers chịu null', () => {
    expect(OPS_ROUTES.logFulfillmentLocations).toEqual(['GET', '/ops/logistics/fulfillment-locations']);
    expect(OPS_ROUTES.logCarriers).toEqual(['GET', '/ops/logistics/carriers']);
    expect(OPS_ROUTES.logCarrierHandover).toEqual(['POST', '/ops/logistics/carrier-handover']);
    expect(OPS_ROUTES.logManualShipmentEvent).toEqual(['POST', '/ops/logistics/shipment-events/manual']);
    expect(normalizeFulfillmentLocationsResponse({ enabled: true, locations: [{ id: 'a', kind: 'factory', name: 'F', address: null, lat: null, lng: null, active: true }] }).locations[0].lat).toBeNull();
    expect(normalizeFulfillmentLocationsResponse(null)).toEqual({ enabled: false, locations: [] });
    expect(normalizeCarriersResponse({ enabled: true, carriers: [{ id: 'c1', name: 'X', api_mode: 'manual', active: true }] }).carriers[0].name).toBe('X');
    expect(normalizeCarriersResponse(undefined).carriers).toEqual([]);
  });
});

describe('hybrid manual tracking UI logic', () => {
  it('không còn nhãn/tọa độ cứng cũ trong luồng tracking khách', () => {
    const banned = /Buôn Ma Thuột|Thủ Đức|Đắk Lắk|12\.667|108\.05|10\.849|106\.78/;
    for (const f of [
      'components/tracking/TrackingMap.vue',
      'components/tracking/TrackingTimeline.vue',
      'views/OrderTrackingView.vue',
      'shared/i18n/locales/vi/account.js',
      'shared/i18n/locales/en/account.js'
    ]) {
      expect(read(f), f).not.toMatch(banned);
    }
  });

  it('khách thấy carrier/mã/link, delivery_issue, substeps; nút gọi chỉ khi có số thật', () => {
    const view = read('views/OrderTrackingView.vue');
    expect(view).toMatch(/tracking\.carrier\.external_tracking_code/);
    expect(view).toMatch(/tracking\.carrier\.tracking_url/);
    expect(view).toMatch(/tracking\.delivery_issue/);
    expect(view).toMatch(/:substeps=/);
    expect(view).toMatch(/v-if="tracking\.switchboard_phone"/);
    expect(view).not.toMatch(/showSwitchboardNote/);
    expect(read('components/tracking/TrackingMap.vue')).toMatch(/tracking-map-fallback/);
  });

  it('ops panel có form handover + manual event, trạng thái duplicate/disabled', () => {
    const panel = read('ops/components/ManualCarrierPanel.vue');
    expect(panel).toMatch(/carrier-handover-form/);
    expect(panel).toMatch(/manual-event-form/);
    expect(panel).toMatch(/SHIPMENT_EVENTS_DISABLED/);
    expect(panel).toMatch(/duplicate/);
    expect(panel).toMatch(/fulfillmentLocations/);
    expect(read('ops/components/HybridCarrierPanel.vue')).toMatch(/ManualCarrierPanel mode="handover"/);
    expect(read('ops/views/logistics/ExceptionsView.vue')).toMatch(/ManualCarrierPanel mode="event"/);
  });

  it('shipper GPS stale sau 3 phút', () => {
    expect(isLocationStale(0, 10 * 60 * 1000)).toBe(false);
    expect(isLocationStale(1000, 1000 + 3 * 60 * 1000)).toBe(false);
    expect(isLocationStale(1000, 1000 + 3 * 60 * 1000 + 1)).toBe(true);
  });
});
