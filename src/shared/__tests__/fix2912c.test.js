import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeDispatchResponse } from '../../ops/hybridDispatchUi.js';
import {
  calibratedDeliveryFeeVnd, deliveryFeeAdminText, deliveryFeeAnomalyText,
  deliveryFeeCustomerText, isChargedEvidence, isLockedEvidence, joinSentences,
  normalizePaymentLockLabel, normalizeStatusLabel
} from '../domain/chargeLabels.js';
import { adaptOverview, adaptWeekCashflow, adaptWeeks } from '../api/adapters/account.js';
import { adaptTracking } from '../api/adapters/tracking.js';
import { auditTimeLabel } from '../../ops/improve.js';
import { normalizeBoard } from '../../ops/routeBoardUi.js';
import { normalizeReconciliation, reconcileSummary } from '../../ops/financeUi.js';

const read = (rel) => readFileSync(resolve(process.cwd(), 'src', rel), 'utf8');

describe('dispatch: LOCKED/đã trừ thắng snapshot cũ', () => {
  it('4 đơn LOCKED đã trừ: pending 0, không cảnh báo chờ trừ, nhãn đã chốt', () => {
    const d = normalizeDispatchResponse({
      warnings: [{ message: '2 đơn chờ trừ tiền' }],
      groups: [{
        order_count: 4, pending_order_count: 2, dispatchable_order_count: 2,
        warnings: [{ message: '2 đơn chờ trừ tiền vẫn hiện ở đây' }],
        orders: ['MV-270104-0001', 'MV-270104-0005', 'MV-270104-0009', 'MV-270104-0013'].map((code) => ({
          order_code: code, order_state: 'LOCKED', charged_at: '2027-01-02T08:00:00+07:00',
          payment_state: 'awaiting_charge', held_reason: 'insufficient_credit', dispatchable: false,
          payment_label_vi: 'Đã chốt sổ nhưng chưa trừ tiền', amount_needed_vnd: 387000
        }))
      }]
    });
    const g = d.groups[0];
    expect(g.pending_order_count).toBe(0);
    expect(g.dispatchable_order_count).toBe(4);
    expect(g.pending_count_mismatch).toBe(true);
    expect(g.warnings).toHaveLength(0);
    expect(d.warnings).toHaveLength(0);
    for (const o of g.orders) {
      expect(o.dispatchable).toBe(true);
      expect(o.payment_label_vi).toMatch(/Đã chốt trừ tiền · đã chốt sổ/);
      expect(o.payment_label_vi).not.toMatch(/chưa trừ|chờ trừ/);
      expect(o.amount_needed_vnd).toBeNull();
    }
  });

  it('chưa có bằng chứng đã trừ thì chờ trừ/thiếu số dư vẫn giữ nguyên', () => {
    const d = normalizeDispatchResponse({
      groups: [{
        order_count: 2,
        orders: [
          { order_code: 'MV-HA', payment_state: 'awaiting_charge', payment_label_vi: 'Đã chốt trừ tiền' },
          { order_code: 'MV-BAO', payment_state: 'insufficient_credit', amount_needed_vnd: 387000 }
        ]
      }]
    });
    expect(d.groups[0].pending_order_count).toBe(2);
    expect(d.groups[0].orders[0].payment_label_vi).toMatch(/chờ/);
    expect(d.groups[0].orders[1].payment_label_vi).toContain('387.000đ');
    // batch_locked_unpaid: chốt sổ thật nhưng chưa trừ, không giả đã trừ
    expect(isChargedEvidence({ order_state: 'LOCKED', held_reason: 'batch_locked_unpaid' })).toBe(false);
    expect(normalizePaymentLockLabel('', '', { order_state: 'LOCKED', held_reason: 'batch_locked_unpaid' }))
      .toMatch(/Đã chốt sổ.*chưa chốt trừ tiền/);
    expect(isLockedEvidence({ status: 'locked' })).toBe(true);
    expect(normalizeStatusLabel('Chờ trừ tiền', 'locked', { held_reason: 'insufficient_credit' })).toBe('Đã chốt sổ');
  });
});

describe('phí giao: khách ngắn gọn, admin cơ sở, hiệu chuẩn km', () => {
  it('giữ 15/25/35/50k tới vùng 4 phẳng, 19,9 km = 66.100đ', () => {
    expect(calibratedDeliveryFeeVnd(2)).toBe(15000);
    expect(calibratedDeliveryFeeVnd(5)).toBe(25000);
    expect(calibratedDeliveryFeeVnd(10)).toBe(35000);
    expect(calibratedDeliveryFeeVnd(12)).toBe(35000);
    expect(calibratedDeliveryFeeVnd(13)).toBe(50000);
    expect(calibratedDeliveryFeeVnd(15)).toBe(50000);
    expect(calibratedDeliveryFeeVnd(19.9)).toBe(66100);
    expect(calibratedDeliveryFeeVnd(null)).toBeNull();
  });

  it('khách chỉ thấy phí + khoảng cách; Lan/Minh/Bảo khóa 35k', () => {
    for (const name of ['Lan', 'Minh', 'Bảo']) {
      expect(deliveryFeeCustomerText({ delivery_fee_vnd: 35000, delivery_fee_zone: 3 }), name)
        .toBe('35.000đ · 7–12 km');
    }
    expect(deliveryFeeCustomerText({ delivery_fee_vnd: 66100, delivery_distance_km: 19.9, distance_source: 'estimated' }))
      .toBe('66.100đ · ước tính 19,9 km');
    expect(deliveryFeeCustomerText({ delivery_fee_vnd: 66100, delivery_distance_km: 19.9, distance_source: 'measured' }))
      .toBe('66.100đ · 19,9 km');
    // chưa đo địa chỉ: cần xác nhận, không mặc định 50k
    expect(deliveryFeeCustomerText({ delivery_fee_vnd: 50000 })).toMatch(/Cần xác nhận địa chỉ/);
    expect(deliveryFeeCustomerText({})).toMatch(/Cần xác nhận địa chỉ/);
    expect(deliveryFeeCustomerText({ delivery_fee_vnd: 50000, address_confirmed: false, delivery_distance_km: 19.9 }))
      .toMatch(/Cần xác nhận địa chỉ/);
  });

  it('admin thấy cơ sở + lệch Hà 50k ở 19,9 km; câu không lặp/dính', () => {
    const admin = deliveryFeeAdminText({ delivery_fee_vnd: 50000, delivery_distance_km: 19.9, distance_source: 'estimated' });
    expect(admin).toMatch(/19,9 km \(ước tính\)/);
    expect(admin).toMatch(/3\.320đ\/km làm tròn 100đ/);
    expect(admin).toMatch(/66\.100đ/);
    expect(admin).toMatch(/backend cần tính lại/);
    expect(deliveryFeeAdminText({ delivery_fee_vnd: 50000 })).toMatch(/không mặc định 50\.000đ/);
    expect(deliveryFeeAnomalyText(66100, 4, 19.9)).toBe('');
    expect(deliveryFeeAnomalyText(50000, 4, 19.9)).toMatch(/66\.100đ/);
    expect(joinSentences('Phí giao 35.000đ', 'Phí giao 35.000đ.', 'Cơ sở tính: vùng 3'))
      .toBe('Phí giao 35.000đ. Cơ sở tính: vùng 3.');
    const view = read('ops/views/logistics/HybridDispatchView.vue');
    expect(view).toContain('deliveryFeeAdminText');
    expect(view).toContain('joinSentences');
  });
});

describe('reconcile/audit/shipper', () => {
  it('reconcile import reconcileSummary và normalize không vỡ khi thiếu khối', () => {
    expect(read('ops/views/finance/ReconcileView.vue')).toContain('reconcileSummary }');
    const d = normalizeReconciliation({ receipts: [{ ledgerId: '1', state: 'received', matchedBy: 'auto', amountVnd: 1 }] });
    expect(d.bank.bankName).toBeTruthy();
    expect(d.cards.totals.netVnd).toBe(0);
    expect(d.card.feePct).toBe(0);
    expect(reconcileSummary(d).received).toBe(1);
  });

  it('audit mỗi dòng tách giờ nghiệp vụ/giờ ghi thật, thiếu phía nào nói rõ', () => {
    expect(auditTimeLabel({ business_at: '2027-01-02T08:00:00+07:00', created_at: '2026-12-29T08:00:00+07:00' }))
      .toMatch(/Giờ nghiệp vụ: .*02\/01\/2027.*ghi lúc .*29\/12\/2026.*giờ ghi thật/);
    expect(auditTimeLabel({ created_at: '2026-12-29T08:00:00+07:00' }))
      .toMatch(/Giờ nghiệp vụ: chưa rõ.*ghi lúc/);
    expect(auditTimeLabel({ business_at: '2027-01-02T08:00:00+07:00' }))
      .toMatch(/ghi lúc chưa rõ/);
    expect(auditTimeLabel({ at: '2026-12-29T08:00:00+07:00', detail: { business_at: '2027-01-02T08:00:00+07:00' } }))
      .toMatch(/Giờ nghiệp vụ: .*02\/01\/2027/);
  });

  it('shipper đã gán ngoài danh sách/chỉ có tên vẫn hiện trong select', () => {
    const board = normalizeBoard({
      shippers: [{ id: 7, name: 'Shipper A' }],
      slots: [{ routes: [
        { shipper_id: 99, shipper_name: 'Shipper B' },
        { shipper_name: 'Shipper A (0901234567)' },
        { shipper_name: 'Nguyễn Văn C' },
        {}
      ] }]
    });
    const routes = board.slots[0].routes;
    expect(routes[0]).toMatchObject({ shipperId: '99', shipperName: 'Shipper B' });
    expect(board.shippers.some((sh) => sh.id === '99')).toBe(true);
    expect(routes[1].shipperId).toBe('7');
    expect(routes[2].shipperName).toBe('Nguyễn Văn C');
    expect(board.shippers.some((sh) => sh.id === routes[2].shipperId)).toBe(true);
    expect(routes[3].shipperId).toBe('');
    expect(read('ops/components/RouteBoard.vue')).toContain('(đã gán)');
  });
});

describe('khách: banner chốt sổ, Hà trực tiếp, Bảo thiếu 387k', () => {
  it('adaptWeeks giữ locked/external và suy shortfall 498k-111k=387k', () => {
    const out = adaptWeeks({
      subscription: null,
      weeks: [{
        week_index: 1, status: 'locked', editable: false, deadline_at: '2027-01-02T08:00:00+07:00',
        delivery_date: '2027-01-04', meals: [], amount_vnd: 498000, balance_vnd: 111000,
        delivery_fee_vnd: 35000, delivery_fee_zone: 3, locked_at: '2027-01-02T08:00:00+07:00',
        external_paid_vnd: 289000, order_state: 'LOCKED'
      }]
    });
    expect(out.weeks[0]).toMatchObject({ locked_at: '2027-01-02T08:00:00+07:00', external_paid_vnd: 289000, order_state: 'LOCKED' });
    expect(isLockedEvidence(out.weeks[0])).toBe(true);
    const weekCard = read('components/dashboard/WeekCard.vue');
    expect(weekCard).toContain('Đã chốt sổ tại nhà máy đối tác KCN Hiệp Phước');
    expect(weekCard).not.toContain('Nhà máy chưa chốt sổ');
    expect(weekCard).not.toContain('deliveryAddressSourceText');
    expect(weekCard).toContain('deliveryFeeCustomerText(week)');
  });

  it('overview không alert vẫn suy cảnh báo Bảo; weekCashflow Hà direct_paid', () => {
    const o = adaptOverview({
      customer: { id: 'bao' }, subscription: null,
      credit: { real_vnd: 111000, promo_vnd: 0, total_vnd: 111000 },
      alert: null,
      weeks: [{ week_index: 1, amount_vnd: 498000, held_reason: 'insufficient_credit' }]
    });
    expect(o.alert.shortfall_vnd).toBe(387000);
    expect(o.alert.amount_vnd).toBe(498000);
    expect(o.alert.balance_vnd).toBe(111000);
    const flows = adaptWeekCashflow({ weeks: [
      { week_index: 1, payable_vnd: 289000, hold_state: 'none', external_paid_vnd: 289000 },
      { week_index: 1, payable_vnd: 498000, hold_state: 'none', direct_paid_vnd: 0 }
    ] });
    expect(flows.weeks[0].hold_state).toBe('direct_paid');
    const creditTab = read('components/dashboard/CreditTab.vue');
    expect(creditTab).toContain('effectiveAlert');
    expect(creditTab).toContain('không phát sinh bút Fresh Credit');
  });
});

describe('tracking origin Hiệp Phước → khách, mốc đồng nhất', () => {
  it('origin gộp từ pickup/route_legs, nhãn Đắk Lắk cũ đổi, state label canonical', () => {
    const t = adaptTracking({
      order_code: 'MV-HA', order_state: 'LOCKED', charged_at: '2027-01-02T08:00:00+07:00',
      held_reason: 'insufficient_credit', amount_needed_vnd: 387000, shortfall_vnd: 387000,
      delivery_fee_vnd: 66100, delivery_distance_km: 19.9, distance_source: 'estimated',
      locations: { customer: { name: 'Hà', address: 'Địa chỉ Hà' } },
      pickup_point: { name: 'Xưởng Đắk Lắk', address: 'Buôn Ma Thuột, Đắk Lắk' },
      steps: [
        { key: 'locked', state: 'done', label_vi: 'Đã chốt đơn', state_label_vi: 'Đã chốt đơn' },
        { key: 'prepping', state: 'current', state_label_vi: 'Chưa tới' },
        { key: 'in_transit', state: 'upcoming', state_label_vi: 'Đang thực hiện' }
      ],
      shipment_events: [{ id: 'e1', type: 'batch_locked', label_vi: 'Đã chốt đơn' }]
    });
    expect(t.locations.factory.name).toMatch(/Hiệp Phước/);
    expect(t.locations.factory.address).not.toMatch(/Đắk Lắk/);
    expect(t.held_reason).toBeNull();
    expect(t.shortfall_vnd).toBeNull();
    expect(t.steps.every((s) => s.state_label_vi === null)).toBe(true);
    expect(t.substeps).toHaveLength(0);
    const view = read('views/OrderTrackingView.vue');
    expect(view).toContain('tracking-journey');
    expect(view).toContain('Nhà máy đối tác KCN Hiệp Phước');
    expect(view).not.toContain('deliveryAddressSourceText');
    expect(view).not.toContain('feeAnomaly');
    expect(view).not.toContain('DevSimulationPanel');
  });

  it('footer không còn Đắk Lắk/Quận 7, header là khu giao', () => {
    const footer = read('shared/i18n/locales/vi/common.js');
    expect(footer).toContain('KCN Hiệp Phước, Nhà Bè');
    expect(footer).not.toContain('Buôn Ma Thuột, Đắk Lắk');
    expect(footer).not.toContain('Phường Tân Phong, Quận 7');
    expect(read('shared/i18n/locales/vi/account.js')).toContain("zonePrefix: 'Khu giao {zone}'");
  });
});

describe('PASS giữ nguyên: quote/badge/DEV pickup/tracking A→B', () => {
  it('carrier panel và tracking session guard còn nguyên', () => {
    const panel = read('ops/components/HybridCarrierPanel.vue');
    expect(panel).toMatch(/Sandbox/);
    expect(panel).toContain('carrierCanBook');
    const tracking = read('views/OrderTrackingView.vue');
    expect(tracking).toContain('accountStore.customerId');
    expect(tracking).toContain('clearTracking');
    const credit = read('components/dashboard/CreditTab.vue');
    expect(credit).toContain('store.customerId');
  });
});
