// Regression kiểm chứng 25–26/12/2026 (phần web): bảo mật tracking, đếm đổi món,
// món ngoài danh mục, validation thoáng qua, địa chỉ lặp, adapter thông báo/lý do,
// validation Admin đúng trường, chi phí hybrid thiếu dữ liệu, nhật ký mới nhất.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dedupeAddress } from '../domain/address';
import { createSwapTracker, filterCatalogOptions, filterChefSuggestions } from '../domain/dishOptions';
import { computeCheckoutProblems } from '../../components/plans/checkout/checkoutLogic';
import { adaptOverview } from '../api/adapters/account';
import { validateDirectBuyForm, validatePoQty, validateTripForm } from '../../ops/formValidation';
import { capacityText, effectiveDateText, hysteresisNote } from '../../ops/hybridConfigUi';
import { sortAuditItems } from '../../ops/improve';
import { pctText, dishTotalCostVnd } from '../../ops/costingView';

const read = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');

describe('khách: địa chỉ không lặp quận/thành phố', () => {
  it('khử trùng Quận 1/Q.1 và TP.HCM/TP. Hồ Chí Minh, giữ đoạn đầu', () => {
    expect(dedupeAddress('12 Nguyễn Huệ, Quận 1, Q.1, TP.HCM, TP. Hồ Chí Minh'))
      .toBe('12 Nguyễn Huệ, Quận 1, TP.HCM');
    expect(dedupeAddress('')).toBe('');
    expect(dedupeAddress(null)).toBe('');
  });
});

describe('khách: món ngoài danh mục bị lọc, đếm đổi món khớp', () => {
  const catalog = { a: { id: 'a' }, b: { id: 'b' } };
  it('filterCatalogOptions bỏ món không có trong catalog', () => {
    expect(filterCatalogOptions([{ dish_id: 'a' }, { dish_id: 'ngoai' }, {}], catalog))
      .toEqual([{ dish_id: 'a' }]);
  });
  it('gợi ý Bếp trưởng phải trong catalog và trong danh sách chọn được', () => {
    const items = [
      { dish_id: 'a', kind: 'protein' },
      { dish_id: 'ngoai', kind: 'protein' },
      { dish_id: 'b', kind: 'protein' }
    ];
    expect(filterChefSuggestions(items, catalog, { protein: [{ dish_id: 'a' }] }))
      .toEqual([{ dish_id: 'a', kind: 'protein' }]);
  });
  it('đổi qua lại cùng một ô không tăng đếm; đủ 3 ô phân biệt mới due', () => {
    const t = createSwapTracker(3);
    t.record(0, 'protein', 'a');
    t.record(0, 'protein', 'b');
    expect(t.count).toBe(1);
    expect(t.due).toBe(false);
    t.record(1, 'protein', 'a');
    t.record(2, 'veg', 'a');
    expect(t.count).toBe(3);
    expect(t.due).toBe(true);
    t.clear();
    expect(t.count).toBe(0);
  });
});

describe('khách: wizard bước 3 không báo lỗi khi chưa nạp xong', () => {
  it('ready=false trả rỗng dù thiếu mọi trường', () => {
    expect(computeCheckoutProblems({ checkout: { name: '', street: '', phone: '' }, ready: false })).toEqual([]);
  });
  it('ready=true vẫn báo thiếu như cũ', () => {
    const list = computeCheckoutProblems({ checkout: { name: '', street: '', phone: '' }, ready: true });
    expect(list.length).toBeGreaterThan(0);
  });
});

describe('khách: adapter giữ thông báo kích hoạt nếu API có', () => {
  it('activation_notice ở top-level được truyền qua', () => {
    const out = adaptOverview({
      customer: { id: 'c1' },
      subscription: null,
      credit: { real_vnd: 0, promo_vnd: 0 },
      alert: null,
      activation_notice: 'Gói đã kích hoạt'
    });
    expect(out.activation_notice).toBe('Gói đã kích hoạt');
  });
  it('API không trả thì null, web không tự bịa thông báo', () => {
    const out = adaptOverview({ customer: { id: 'c1' }, subscription: null, credit: { real_vnd: 0, promo_vnd: 0 }, alert: null });
    expect(out.activation_notice).toBeNull();
  });
});

describe('khách: tracking xoá dữ liệu khi đăng xuất/đổi tài khoản (kiểm tra tĩnh)', () => {
  const src = read('views/OrderTrackingView.vue');
  it('watch customerId, đăng xuất xoá state và dừng poll', () => {
    expect(src).toContain('accountStore.customerId');
    expect(src).toContain('tracking.value = null');
    expect(src).toContain('clearPoll');
  });
  it('phân biệt tiền đã trừ với chưa chốt sổ sản xuất', () => {
    expect(src).toContain('charged_at');
    expect(src).toContain('chargedNotLocked');
  });
});

describe('admin: validation chỉ trường sai Mua hàng/Chuyến xe/PO', () => {
  it('chuyến xe: chỉ trường sai có lỗi', () => {
    const errors = validateTripForm({ carrier: 'Xe A', plate: '', capacityBoxes: 0, costVnd: -1 });
    expect(Object.keys(errors).sort()).toEqual(['capacityBoxes', 'costVnd', 'plate']);
    expect(validateTripForm({ carrier: 'Xe A', plate: '51A-1', capacityBoxes: 20, costVnd: 0 })).toEqual({});
  });
  it('mua trực tiếp: CCCD/số lượng/đơn giá sai đúng trường', () => {
    const errors = validateDirectBuyForm({
      seller: { name: 'A', cccd: '123', address: 'B', phone: '' },
      items: [{ sku: 'x', qty: 0, unitPriceVnd: 0 }],
      method: 'cash', intoStock: false, location: ''
    });
    expect(errors['seller.cccd']).toBeTruthy();
    expect(errors['items.0.qty']).toBeTruthy();
    expect(errors['items.0.unitPriceVnd']).toBeTruthy();
    expect(errors['seller.name']).toBeUndefined();
  });
  it('PO: trống/âm là lỗi, 0 hợp lệ', () => {
    expect(validatePoQty('')).toBeTruthy();
    expect(validatePoQty(-1)).toBeTruthy();
    expect(validatePoQty(0)).toBe('');
    expect(validatePoQty('2.5')).toBe('');
  });
});

describe('admin: chi phí hybrid thiếu dữ liệu + ngày hiệu lực + biên trễ', () => {
  it('sức chứa thiếu hiện Chưa có báo giá, không phải —/0', () => {
    expect(capacityText(null)).toContain('Chưa có báo giá');
    expect(capacityText(40)).toBe('40 hộp');
  });
  it('ngày hiệu lực dạng date và datetime quy về Asia/Bangkok', () => {
    expect(effectiveDateText('2027-02-01')).toBe('01/02/2027');
    // 2027-01-31T18:30Z = 01:30 ngày 01/02/2027 giờ Bangkok
    expect(effectiveDateText('2027-01-31T18:30:00.000Z')).toBe('01/02/2027');
    expect(effectiveDateText(null)).toContain('Chưa có');
  });
  it('biên trễ 0 có cảnh báo nhảy phương án', () => {
    expect(hysteresisNote(0)).toContain('không có biên trễ');
    expect(hysteresisNote(5)).toContain('5 đơn');
  });
});

describe('admin: nhật ký mới nhất trước, giá vốn nhất quán', () => {
  it('sort giảm dần theo giờ, cùng giờ id lớn trước', () => {
    const sorted = sortAuditItems([
      { id: 1, created_at: '2026-12-25T01:00:00Z' },
      { id: 3, created_at: '2026-12-25T02:00:00Z' },
      { id: 2, created_at: '2026-12-25T02:00:00Z' }
    ]);
    expect(sorted.map((i) => i.id)).toEqual([3, 2, 1]);
  });
  it('tổng giá vốn và % một chữ số thập phân', () => {
    expect(dishTotalCostVnd({ ingredientVnd: 100, packagingVnd: 10, laborVnd: 5 })).toBe(115);
    expect(dishTotalCostVnd({ totalCostVnd: 200, ingredientVnd: 100 })).toBe(200);
    expect(pctText(33.333)).toBe('33,3%');
  });
});

describe('admin: form carrier khóa khi cờ tắt (kiểm tra tĩnh)', () => {
  const src = read('ops/components/ManualCarrierPanel.vue');
  it('fieldset disabled + banner khi enabled=false/SHIPMENT_EVENTS_DISABLED', () => {
    expect(src).toContain(':disabled="featureDisabled"');
    expect(src).toContain('manual-carrier-disabled');
    expect(src).toContain('SHIPMENT_EVENTS_DISABLED');
  });
});
