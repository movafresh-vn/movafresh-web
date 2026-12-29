import { describe, expect, it } from 'vitest';
import {
  DEV_PICKUP_POINT, buildPickupPointPayload, carrierBadge, carrierCheckErrorText,
  normalizeCarrierCheckResult, normalizePickupPoint, pickupPointText, priceText,
  validateHybridConfig, validatePickupPoint, validatePriceLine
} from '../../ops/hybridConfigUi.js';

const fmt = (v) => `${v}đ`;
const base = {
  cluster_min_orders: 8, threshold_b_to_c_orders: 40, threshold_c_to_d_orders: 80,
  crossdock_min_stable_trips: 4, hysteresis_orders: 0, collection_point_fee_vnd: '',
  sorting_labor_vnd: 450000, gel_packaging_vnd: ''
};

describe('cấu hình hybrid A/B/C/D', () => {
  it('mặc định A=8, B→C=40, C→D=80 ổn định hợp lệ', () => {
    expect(validateHybridConfig(base)).toEqual({});
  });
  it('ngưỡng D phải lớn hơn ngưỡng B→C, lỗi đúng trường', () => {
    const e = validateHybridConfig({ ...base, threshold_c_to_d_orders: 40 });
    expect(e.threshold_c_to_d_orders).toContain('lớn hơn');
  });
  it('chưa có báo giá hiện chữ, không 0đ', () => {
    expect(priceText({ price_vnd: null, price_status: 'no_quote' }, fmt)).toBe('Chưa có báo giá');
    expect(priceText({ price_vnd: 235170, price_unit: 'trip', price_status: 'reference' }, fmt)).toContain('tham khảo');
  });
  it('dòng giá chưa báo giá mà nhập giá thì báo trường price_vnd', () => {
    const e = validatePriceLine({ provider: 'VISTA', vehicle_type: 'Xe lạnh', price_status: 'no_quote', price_vnd: 100000 });
    expect(e.price_vnd).toBeTruthy();
  });
});

describe('điểm lấy hàng hybrid', () => {
  it('đọc config.pickup_point snake_case và pickupPoint camelCase như nhau', () => {
    const snake = normalizePickupPoint({ config: { pickup_point: { name: 'Nhà máy', address: 'KCN Hiệp Phước', lat: 10.629907, lng: 106.758138, is_dev: true } } });
    const camel = normalizePickupPoint({ config: { pickupPoint: { name: 'Nhà máy', address: 'KCN Hiệp Phước', lat: '10.629907', lng: '106.758138', isDev: true } } });
    expect(snake).toEqual({ name: 'Nhà máy', address: 'KCN Hiệp Phước', lat: 10.629907, lng: 106.758138, is_dev: true, phone: '' });
    expect(camel).toEqual(snake);
    expect(normalizePickupPoint({ config: {} })).toBeNull();
    expect(normalizePickupPoint(null)).toBeNull();
  });
  it('điểm DEV điền nhanh đúng giá trị Sandbox đã chốt và hợp lệ', () => {
    expect(DEV_PICKUP_POINT).toEqual({
      name: '[DEV] Nhà máy MOVA Fresh — KCN Hiệp Phước',
      address: '[DEV] Khu công nghiệp Hiệp Phước, Nhà Bè, TP.HCM',
      lat: 10.629907, lng: 106.758138, is_dev: true
    });
    expect(validatePickupPoint(DEV_PICKUP_POINT)).toEqual({});
    expect(pickupPointText(DEV_PICKUP_POINT)).toContain('DEV-giả định');
  });
  it('validation báo đúng trường: thiếu tên/địa chỉ, tọa độ ngoài khoảng, [DEV] mà tắt cờ', () => {
    const e = validatePickupPoint({ name: ' ', address: '', lat: 91, lng: 'abc', is_dev: false });
    expect(Object.keys(e).sort()).toEqual(['address', 'lat', 'lng', 'name']);
    expect(validatePickupPoint({ ...DEV_PICKUP_POINT, is_dev: false }).is_dev).toContain('cờ DEV đang tắt');
    expect(validatePickupPoint({ name: 'X', address: 'Y', lat: '', lng: 200, is_dev: 'x' }))
      .toMatchObject({ lat: expect.stringContaining('vĩ độ'), lng: expect.stringContaining('Kinh độ'), is_dev: expect.any(String) });
  });
  it('payload PATCH là pickup_point snake_case, tọa độ số, chấp nhận dấu phẩy thập phân', () => {
    expect(buildPickupPointPayload({ name: ' A ', address: ' B ', lat: '10,629907', lng: '106.758138', is_dev: true }))
      .toEqual({ pickup_point: { name: 'A', address: 'B', lat: 10.629907, lng: 106.758138, is_dev: true, phone: null } });
  });
});

describe('badge môi trường hãng + kiểm tra kết nối', () => {
  it('Sandbox/Production đã kết nối, chưa kết nối ghi sự kiện tay', () => {
    expect(carrierBadge({ environment: 'sandbox', connection_status: 'connected' }).label).toBe('Sandbox — đã kết nối');
    expect(carrierBadge({ environment: 'production', connection_status: 'connected' }).label).toBe('Production — đã kết nối');
    expect(carrierBadge({ environment: null, connection_status: 'not_connected' }).label).toBe('Chưa kết nối — ghi sự kiện tay');
    expect(carrierBadge({ environment: 'sandbox', connection_status: 'not_connected' }).label).toBe('Chưa kết nối — ghi sự kiện tay');
    expect(carrierBadge({ connection_status: 'connected' }).label).toBe('Đã kết nối — chưa rõ môi trường');
  });
  it('ưu tiên badge_label backend, không đọc secret', () => {
    const b = carrierBadge({ environment: 'sandbox', connection_status: 'connected', badge_label: 'Sandbox — đã kết nối', api_key: 'secret-1', token: 'secret-2' });
    expect(b.label).toBe('Sandbox — đã kết nối');
    expect(JSON.stringify(b)).not.toContain('secret');
    const r = normalizeCarrierCheckResult({ ok: true, environment: 'production', badge_label: 'Production — đã kết nối', api_key: 'secret-3' });
    expect(r).toMatchObject({ ok: true, environment: 'production', badge_label: 'Production — đã kết nối' });
    expect(JSON.stringify(r)).not.toContain('secret');
  });
  it('lỗi 404 kiểm tra kết nối nói rõ backend chưa có endpoint', () => {
    const text = carrierCheckErrorText({ status: 404, message: 'Not Found' }, 'Ahamove');
    expect(text).toContain('chưa có endpoint kiểm tra kết nối');
    expect(text).toContain('check-connection');
    expect(text).toContain('ghi sự kiện tay');
    expect(carrierCheckErrorText({ message: 'Carrier timeout', code: 'CARRIER_TIMEOUT' })).toBe('Carrier timeout (CARRIER_TIMEOUT)');
  });
});
