import { describe, expect, it } from 'vitest';
import { priceText, validateHybridConfig, validatePriceLine } from '../../ops/hybridConfigUi.js';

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
