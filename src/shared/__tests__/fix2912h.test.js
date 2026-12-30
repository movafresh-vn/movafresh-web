// Vòng 29/12 tiếp: factory-ready lỗi bận phải có chẩn đoán, phí lịch sử
// 35.000đ không bị trình bày thành vùng 4/66.100đ, ngoặc cân bằng, và
// Ops gọn hóa (gộp màn, ẩn demo production, đổi tên điểm tập kết).
import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { balancedParens, cleanCustomerFactoryText, deliveryFeeAdminText, joinSentences, normalizeMilestones } from '../domain/chargeLabels.js';
import { autoDispatchErrorText } from '../../ops/logisticsUi.js';
import { MODULES, modulesFor } from '../../ops/modules.js';
import { guardNavigation } from '../../ops/guard.js';
import { normalizeDispatchResponse } from '../../ops/hybridDispatchUi.js';

const here = dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(join(here, '..', '..', rel), 'utf8');
const exists = (rel) => existsSync(join(here, '..', '..', rel));

describe('factory-ready: chẩn đoán máy chủ thay câu bận chung chung', () => {
  it('có diagnostic/retry/môi trường thì hiện đủ, ngoặc cân bằng', () => {
    const text = autoDispatchErrorText({
      code: 'SERVICE_BUSY', status: 503, message: 'Hệ thống đang bận',
      details: {
        diagnostic: 'Lalamove Sandbox chưa trả báo giá (thiếu tọa độ điểm lấy',
        retry_after_seconds: 30, environment: 'sandbox', quote_id: 'Q-1'
      }
    }, { orderCode: 'MV-270104-0001' });
    expect(text).toContain('Chẩn đoán từ máy chủ: Lalamove Sandbox chưa trả báo giá (thiếu tọa độ điểm lấy).');
    expect(text).toContain('mã lỗi SERVICE_BUSY');
    expect(text).toContain('HTTP 503');
    expect(text).toContain('Thử lại sau khoảng 30 giây');
    expect(text).toContain('Môi trường Sandbox');
    expect(balancedParens(text)).toBe(text);
  });
  it('chỉ bận chung chung thì nói rõ chưa có chẩn đoán + cách tra log', () => {
    const text = autoDispatchErrorText(
      { code: 'SERVICE_BUSY', status: 503, message: 'Hệ thống đang bận' },
      { orderCode: 'MV-1' });
    expect(text).toContain('chưa trả chẩn đoán chi tiết');
    expect(text).toContain('tra log theo mã đơn');
    expect(text).not.toBe('Hệ thống đang bận');
  });
  it('màn điều phối dùng bộ dịch lỗi này cho factory-ready', () => {
    const v = read('ops/views/logistics/HybridDispatchView.vue');
    expect(v).toContain('autoDispatchErrorText(e');
    expect(v).toContain('chẩn đoán/lỗi gần nhất');
  });
});

describe('Admin phí lịch sử + ngoặc', () => {
  it('35.000đ vùng 3 là cơ sở, 19,9 km chỉ đối chiếu, không vùng 4/66.100đ', () => {
    const text = deliveryFeeAdminText({
      delivery_fee_vnd: 35000, delivery_fee_zone: 3,
      delivery_fee_status: 'historical_locked',
      delivery_fee_distance_km: 19.9,
      delivery_fee_distance_source_label_vi: 'Khoảng cách từ báo giá hãng (Lalamove',
      delivery_fee_distance_measured_at: '2026-12-29T07:14:00Z'
    });
    expect(text).toContain('Phí lịch sử đã chốt 35.000đ (vùng 3, 7–12 km từ điểm lấy hàng) giữ nguyên');
    expect(text).toContain('Khoảng cách đo đối chiếu 19,9 km');
    expect(text).not.toContain('vùng 4');
    expect(text).not.toContain('66.100đ');
    expect(balancedParens(text)).toBe(text);
  });
  it('phí khớp hiệu chuẩn xa vẫn nêu công thức vùng 4', () => {
    const text = deliveryFeeAdminText({ delivery_fee_vnd: 66100, delivery_fee_distance_km: 19.9 });
    expect(text).toContain('vùng 4 (>12 km)');
    expect(text).toContain('66.100đ');
  });
  it('joinSentences đóng ngoặc thiếu của ghi chú máy chủ', () => {
    const text = joinSentences('Phí giao khách trả: 35.000đ', 'Ghi chú (phí đã chốt từ trước');
    expect(text).toBe('Phí giao khách trả: 35.000đ. Ghi chú (phí đã chốt từ trước).');
    const o = normalizeDispatchResponse({ groups: [{ orders: [{ order_code: 'MV-1', delivery_fee_note_vi: 'Phí cũ (đã chốt' }] }] })
      .groups[0].orders[0];
    expect(o.delivery_fee_note_vi).toBe('Phí cũ (đã chốt)');
  });
});

describe('Ops gọn hóa: gộp màn, redirect cũ, ẩn demo production', () => {
  it('menu không còn Thanh toán muộn/Giám sát riêng; demo chỉ dev', () => {
    const names = MODULES.map((m) => m.name);
    expect(names).not.toContain('late-payments');
    expect(names).not.toContain('monitoring');
    expect(modulesFor('admin', {}).map((m) => m.name)).not.toContain('demo');
    expect(modulesFor('admin', { VITE_DEV_TOOLS: 'true' }).map((m) => m.name)).toContain('demo');
    const admin = { role: 'admin', permissions: [] };
    expect(guardNavigation(admin, { name: 'demo', meta: { module: MODULES.find((m) => m.name === 'demo') } }, { dev: false })).toBe('/');
    expect(guardNavigation(admin, { name: 'demo', meta: { module: MODULES.find((m) => m.name === 'demo') } }, { dev: true })).toBe(true);
  });
  it('route cũ chuyển hướng, màn gộp render đúng mục', () => {
    const router = read('ops/router.js');
    expect(router).toContain("path: '/thanh-toan-tre', redirect:");
    expect(router).toContain("path: '/giam-sat', redirect: '/mua-hang/giam-sat'");
    expect(router).toContain("path: 'giam-sat', name: 'purchasing-monitoring'");
    expect(router).toContain("path: 'payos', redirect:");
    expect(router).toContain("path: 'dong-tien', redirect:");
    expect(router).toContain("path: 'gia-von-mon', redirect:");
    expect(router).toContain("path: '/logistics/phuong-an', redirect: '/logistics'");
    expect(read('ops/views/purchasing/PurchasingLayout.vue')).toContain('Giám sát nhà cung cấp');
    expect(read('ops/views/finance/ReconcilePayosView.vue')).toContain('<PayosFintechView');
    expect(read('ops/views/finance/RevenueCashflowView.vue')).toContain('<CashflowView');
    expect(read('ops/views/finance/MarginCostingView.vue')).toContain('<CostingView');
    const finTabs = read('ops/views/finance/FinanceLayout.vue');
    expect(finTabs).not.toContain("to: '/tai-chinh/payos'");
    expect(finTabs).not.toContain("to: '/tai-chinh/dong-tien'");
    expect(finTabs).not.toContain("to: '/tai-chinh/gia-von-mon'");
  });
  it('màn xem trước/mô phỏng tĩnh đã bỏ, mô phỏng dev chuyển vào điều phối', () => {
    expect(exists('ops/views/ModuleView.vue')).toBe(false);
    expect(exists('ops/views/logistics/LogisticsPlanView.vue')).toBe(false);
    expect(exists('ops/components/CostSimulatorPanel.vue')).toBe(false);
    expect(read('ops/views/logistics/CostKpiView.vue')).not.toContain('Mô phỏng toàn tuyến');
    const dispatch = read('ops/views/logistics/HybridDispatchView.vue');
    expect(dispatch).toContain('<DevSimulationPanel v-if="isDev"');
    expect(read('ops/views/logistics/LogisticsLayout.vue')).not.toContain('Phương án HCM');
  });
  it('Kho phụ đã đổi tên điểm tập kết/kho trung chuyển trong Ops', () => {
    expect(MODULES.find((m) => m.name === 'hub').title).toBe('Điểm tập kết/Kho trung chuyển TP.HCM');
    for (const rel of ['ops/views/hub/HubLayout.vue', 'ops/views/hub/ReceiveGoodsView.vue',
      'ops/views/purchasing/PurchasingLayout.vue', 'shared/config/roles.js']) {
      expect(read(rel), rel).not.toMatch(/Kho phụ|kho phụ/);
      expect(read(rel), rel).toMatch(/điểm tập kết|Điểm tập kết/i);
    }
  });
});

describe('wording khách/Admin: sơ chế xử lí, chỉ nhà máy phía khách', () => {
  it('chuỗi mốc chuẩn đúng thứ tự và nhãn dù backend gửi tên nội bộ', () => {
    const rows = normalizeMilestones([
      { key: 'completed', label_vi: 'Giao tới bạn' },
      { key: 'last_mile', label_vi: 'Shipper giao chặng cuối' },
      { key: 'in_transit', label_vi: 'Vận chuyển từ nhà máy đối tác KCN Hiệp Phước' },
      { key: 'prepping', label_vi: 'Sơ chế tại nhà máy đối tác KCN Hiệp Phước' },
      { key: 'order_locked', label_vi: 'Lô giao đã chốt — đang chuẩn bị giao' },
      { key: 'payment', label_vi: 'Đã thanh toán 274.000đ' }
    ], { usesWarehouse: false });
    expect(rows.map((r) => r.label_vi)).toEqual([
      'Đã thanh toán 274.000đ', 'Lô giao đã chốt', 'Sơ chế xử lí tại nhà máy',
      'Vận chuyển từ nhà máy', 'Shipper giao chặng cuối', 'Giao tới bạn'
    ]);
    expect(cleanCustomerFactoryText('Nhà máy đối tác KCN Hiệp Phước — đang chuẩn bị giao'))
      .toBe('Nhà máy — sơ chế xử lí');
  });
  it('UI khách/i18n không còn cụm cũ; Admin giữ Hiệp Phước nội bộ', () => {
    for (const rel of ['components/dashboard/WeekCard.vue', 'views/OrderTrackingView.vue',
      'shared/i18n/locales/vi/account.js', 'shared/i18n/locales/vi/common.js']) {
      expect(read(rel), rel).not.toContain('nhà máy đối tác KCN Hiệp Phước');
      expect(read(rel), rel).not.toContain('đang chuẩn bị giao');
    }
    expect(read('shared/i18n/locales/vi/account.js')).toContain("prepping: 'Sơ chế xử lí tại nhà máy'");
    expect(read('ops/hybridDispatchUi.js')).toContain('nhà máy đối tác KCN Hiệp Phước');
    expect(read('ops/modules.js')).toContain('Nhà máy đối tác KCN Hiệp Phước');
  });
});

describe('audit bổ sung: wording/parentheses/auto/GPS/phí note backend', () => {
  it('events/substeps + explanation/components/note cũng về wording khách, ngoặc cân bằng', async () => {
    const { normalizeShipmentEvents } = await import('../api/adapters/tracking.js');
    const events = normalizeShipmentEvents([
      { type: 'production_started', label_vi: 'Đang sơ chế tại nhà máy đối tác KCN Hiệp Phước', location_name: 'Kho phụ TP.HCM', payment_explanation_vi: 'Đã trừ (ngăn thật 124.000đ', note: 'Đang chuẩn bị giao (lô 04/01' },
      { type: 'factory_departed', label_vi: 'Xe lạnh rời nhà máy đối tác KCN Hiệp Phước' },
      { type: 'collection_arrived', label_vi: 'Đã về kho phụ' }
    ]);
    expect(events.map((e) => e.label_vi)).toEqual([
      'Sơ chế xử lí tại nhà máy', 'Vận chuyển từ nhà máy', 'Đã về điểm tập kết'
    ]);
    expect(events[0].location_name).toContain('Điểm tập kết');
    expect(balancedParens(events[0].payment_explanation_vi)).toBe(events[0].payment_explanation_vi);
    expect(events[0].note).toContain('sơ chế xử lí');
    expect(balancedParens(events[0].note)).toBe(events[0].note);
    const rows = normalizeMilestones([
      { key: 'payment', label_vi: 'Đã thanh toán', payment_explanation_vi: 'Đã trừ tại nhà máy đối tác KCN Hiệp Phước (ngăn thật', components: [{ label_vi: 'Phí giao (kho phụ', amount_vnd: 35000, note_vi: 'ghi chú (chưa đóng' }] }
    ]);
    expect(rows[0].payment_explanation_vi).not.toContain('Hiệp Phước');
    expect(balancedParens(rows[0].payment_explanation_vi)).toBe(rows[0].payment_explanation_vi);
    expect(rows[0].components[0].label_vi).toBe('Phí giao (điểm tập kết)');
    expect(balancedParens(rows[0].components[0].note_vi)).toBe(rows[0].components[0].note_vi);
    expect(cleanCustomerFactoryText('Đang sơ chế')).toBe('Sơ chế xử lí tại nhà máy');
    expect(read('components/dashboard/WeekCard.vue')).not.toContain('nhà máy đối tác');
  });
  it('auto error: diagnostic object + câu bận có dấu phẩy không thành chẩn đoán giả', () => {
    const nested = autoDispatchErrorText({
      code: 'SERVICE_BUSY', status: 503, message: 'Hệ thống đang bận, vui lòng thử lại sau',
      details: { diagnostic: { label_vi: 'Thiếu tọa độ điểm lấy hàng (pickup', code: 'PICKUP_POINT_MISSING' } }
    }, { orderCode: 'MV-1' });
    expect(nested).toContain('Chẩn đoán từ máy chủ: Thiếu tọa độ điểm lấy hàng (pickup).');
    expect(nested).not.toContain('[object Object]');
    const generic = autoDispatchErrorText(
      { code: 'SERVICE_BUSY', status: 503, message: 'Hệ thống đang bận, vui lòng thử lại sau' },
      { orderCode: 'MV-1' });
    expect(generic).toContain('chưa trả chẩn đoán chi tiết');
    expect(generic).not.toContain('Chẩn đoán từ máy chủ: Hệ thống đang bận');
  });
  it('GPS lồng trong auto_dispatch/carrier vẫn nhận; Admin poll cả trạng thái chờ GPS', async () => {
    const { normalizeAutoDispatch } = await import('../domain/chargeLabels.js');
    const ad = normalizeAutoDispatch({ auto_dispatch: { status: 'delivering', shipper_location: { lat: 10.7, lng: 106.7, updated_at: '2026-12-29T07:00:00Z' } } });
    expect(ad.shipper_location.lat).toBe(10.7);
    const view = read('ops/views/logistics/HybridDispatchView.vue');
    expect(view).toContain("'booked', 'shipper_assigned', 'picking_up', 'picked_up', 'delivering'");
    expect(view).toContain('đang chờ vị trí shipper (hãng chưa gửi GPS)');
    expect(view).toContain('cập nhật lúc');
  });
  it('ghi chú phí backend mâu thuẫn phí lịch sử bị bỏ câu vùng 4/66.100đ', () => {
    const o = normalizeDispatchResponse({ groups: [{ orders: [{
      order_code: 'MV-LAN', delivery_fee_vnd: 35000, delivery_fee_zone: 3,
      delivery_fee_status: 'historical_locked', delivery_fee_distance_km: 19.9,
      delivery_fee_note_vi: 'Cơ sở vùng 4 hiệu chuẩn 66.100đ theo 19,9 km. Phí đã chốt từ trước, giữ nguyên.'
    }] }] }).groups[0].orders[0];
    expect(o.delivery_fee_note_vi).toBe('Phí đã chốt từ trước, giữ nguyên.');
    expect(o.delivery_fee_note_vi).not.toContain('66.100đ');
  });
});
