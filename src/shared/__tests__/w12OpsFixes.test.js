import { describe, expect, it } from 'vitest';
import { maskPhone, recipientPhone } from '../../ops/phoneMask';
import { resetTripForm, tripForm } from '../../ops/tripForms';
import { bagCounts, defaultLot, expiryBeforeDelivery, resolveScanCode, tickedOverNeed } from '../../ops/packRules';
import {
  batchPhaseOf,
  chargeAcceptError,
  chargeAcceptSummary,
  chargeReasonLabel,
  deliveredWeeksCount,
  normalizeHeldWeeks
} from '../../ops/planning/heldWeeks';
import { cutoffState } from '../../ops/planning/cutoff';
import { adaptTracking, cleanNote } from '../api/adapters/tracking';
import { createOpsApi } from '../api/opsApi';
import { read } from './helpers/asyncScan';
import { fakeHttp } from './helpers/fakeHttp';

describe('a: biểu mẫu theo chuyến (hai chuyến không lẫn nhau)', () => {
  it('sửa nhiệt độ/niêm phong/ảnh chuyến 1 không đổi chuyến 2, quay lại vẫn giữ', () => {
    const forms = {};
    const defaults = { tempC: '', sealNo: '', photo: '' };
    const t1 = tripForm(forms, '2026-12-21|T1', defaults);
    t1.tempC = '2';
    t1.sealNo = 'SEAL-1';
    t1.photo = 'photo-1';
    const t2 = tripForm(forms, '2026-12-21|T2', defaults);
    expect(t2).toEqual({ tempC: '', sealNo: '', photo: '' });
    t2.tempC = '3';
    expect(tripForm(forms, '2026-12-21|T1', defaults)).toMatchObject({ tempC: '2', sealNo: 'SEAL-1', photo: 'photo-1' });
    resetTripForm(forms, '2026-12-21|T1', defaults);
    expect(tripForm(forms, '2026-12-21|T2', defaults).tempC).toBe('3');
  });

  it('LoadView/ArrivalView dùng form theo scope, không còn ref dùng chung', () => {
    expect(read('ops/views/workshop/LoadView.vue')).toMatch(/tripForm\(forms, scope\.value/);
    expect(read('ops/views/hub/ArrivalView.vue')).toMatch(/tripForm\(forms, cur\.value \? cur\.value\.scope/);
  });
});

describe('b: che SĐT khách ở màn vận hành', () => {
  it('ưu tiên phoneMasked, backend cũ chỉ có phone thì tự che', () => {
    expect(recipientPhone({ phoneMasked: '84901****567', phone: '0901234567' })).toBe('+84901****567');
    expect(recipientPhone({ phone: '0901234567' })).toBe('+84901***567');
    expect(recipientPhone(null)).toBe('');
    expect(maskPhone('')).toBe('');
  });

  it('RouteBoard/RouteSheet/Recall/Trace không còn hiện recipient.phone thô', () => {
    for (const f of ['ops/components/RouteBoard.vue', 'ops/components/RouteSheet.vue', 'ops/views/hub/RecallView.vue', 'ops/views/hub/TraceView.vue']) {
      const v = read(f);
      expect(v, f).toMatch(/recipientPhone\(/);
      expect(v, f).not.toMatch(/recipient\.phone[^M]/);
    }
  });
});

describe('c/j/k: đếm túi, hạn dùng nhãn, quét mã, lô mặc định', () => {
  it('đã làm = max(đếm tay, gán lô, tích thùng); không cảnh báo sai khi đếm tay = 0', () => {
    expect(bagCounts({ progress: 0, batched: 3, ticked: 3, need: 3 })).toMatchObject({ made: 3, unbatched: 0, remainingToBatch: 0 });
    expect(bagCounts({ progress: 5, batched: 2, ticked: 1, need: 6 })).toMatchObject({ made: 5, unbatched: 3, remainingToBatch: 4 });
    expect(tickedOverNeed({ ticked: 3, need: 3 })).toBe(false);
    expect(tickedOverNeed({ ticked: 4, need: 3 })).toBe(true);
  });

  it('HSD trước ngày giao của lô thì bị chặn in', () => {
    expect(expiryBeforeDelivery('2026-12-17T16:59:00.000Z', '2026-12-21')).toBe(true);
    expect(expiryBeforeDelivery('2026-12-21T16:59:00.000Z', '2026-12-21')).toBe(false);
    expect(expiryBeforeDelivery(null, '2026-12-21')).toBe(false);
    const v = read('ops/views/workshop/PackView.vue');
    expect(v).toMatch(/previewExpiryBad/);
    expect(v).toMatch(/data-testid="bag-scan"/);
    expect(v).toMatch(/data-testid="tick-all-sku"/);
    expect(v).not.toMatch(/vượt số túi đã làm/);
  });

  it('quét mã mẻ/lô/QR/SKU/tên ra đúng mặt hàng, mã lạ thì null', () => {
    const items = [{ key: 'SKU-BO', name: 'Thịt bò' }, { key: 'XOT-01', name: 'Xốt 1' }];
    const batches = [{ id: 'B-20261212-001', key: 'SKU-BO', lotCode: 'MOVA-TRACE-BO-202612-0001' }];
    expect(resolveScanCode('b-20261212-001', { items, batches })).toBe('SKU-BO');
    expect(resolveScanCode('https://example.test/q/MOVA-TRACE-BO-202612-0001', { items, batches })).toBe('SKU-BO');
    expect(resolveScanCode('XOT-01', { items, batches })).toBe('XOT-01');
    expect(resolveScanCode('không-có', { items, batches })).toBeNull();
  });

  it('lô mặc định: lô đạt còn tồn, gần hạn/nhận sớm nhất; hết tồn thì bỏ qua', () => {
    const lots = [
      { lotCode: 'L-MOI', leftKg: 5, at: '2026-12-12T00:00:00Z' },
      { lotCode: 'L-CU-HET', leftKg: 0, at: '2026-12-01T00:00:00Z' },
      { lotCode: 'L-CU', leftKg: 2, at: '2026-12-05T00:00:00Z' }
    ];
    expect(defaultLot(lots)).toBe('L-CU');
    expect(defaultLot([])).toBe('');
  });
});

describe('d/e: cảnh báo chia tuyến, mã kệ S/T/M, thẻ nhận xe', () => {
  it('RouteBoard: mã kệ theo khung/tuyến/đơn, cảnh báo nói rõ thùng đã trong tuyến', () => {
    const v = read('ops/components/RouteBoard.vue');
    // Mã khung thật early_morning_06_08/evening_18_21: shelfCode nhận diện S/T/M, không lấy chữ đầu E.
    expect(v).toContain('shelfCode(s, i,');
    expect(v).not.toMatch(/K-\$\{s\.slotId/);
    expect(v).toMatch(/đã nằm trong tuyến nhưng chưa bấm/);
  });

  it('ArrivalView: tiêu đề tách đã nhận/hỏng/chưa nhận', () => {
    expect(read('ops/views/hub/ArrivalView.vue')).toMatch(/Đã nhận \{\{ counts\.ok \}\} · Hỏng \{\{ counts\.damaged \}\} · Chưa nhận/);
  });
});

describe('f/g/m: audit log, trừ tiền nhận vào lô, phase DELIVERED', () => {
  it('gọi đúng đường audit-log + charge-and-accept theo hợp đồng', async () => {
    const http = fakeHttp({
      'GET /ops/audit-log': { items: [{ id: 1, at: '2026-12-12T13:00:00Z', actor: 'admin', action: 'lock', entity: 'batch', entity_id: '2026-12-21', detail: 'x' }] },
      'POST /ops/batches/2026-12-28/weeks/w1/charge-and-accept': { ok: true, status: 'charged' }
    });
    const api = createOpsApi({ http });
    const log = await api.auditLog(null, { date: '2026-12-12', order: 'MV-1', actor: 'admin', limit: 50 });
    expect(log.items).toHaveLength(1);
    expect(http.calls[0]).toMatchObject({ verb: 'GET', path: '/ops/audit-log', query: { date: '2026-12-12', order: 'MV-1', actor: 'admin', limit: 50 } });
    const r = await api.batches.chargeAndAccept(null, { date: '2026-12-28', weekId: 'w1' });
    expect(r.status).toBe('charged');
    expect(http.calls[1]).toMatchObject({ verb: 'POST', path: '/ops/batches/2026-12-28/weeks/w1/charge-and-accept' });
  });

  it('chuẩn hoá tuần tạm hoãn + lý do tiếng Việt; backend cũ thiếu field thì rỗng', () => {
    const held = normalizeHeldWeeks(
      { held_weeks: [{ week_id: 'w1', order_code: 'MV-1', status: 'charge_failed', charge_reason: 'insufficient_credit', amount_needed_vnd: 50000 }] },
      { held_weeks: [{ week_id: 'w1', order_code: 'MV-1' }, { order_code: 'MV-2' }] },
      null
    );
    expect(held).toHaveLength(1);
    expect(held[0]).toMatchObject({ weekId: 'w1', chargeReason: 'insufficient_credit', amountNeededVnd: 50000 });
    expect(normalizeHeldWeeks({}, null)).toEqual([]);
    expect(chargeReasonLabel('not_yet_charged')).toMatch(/Chưa tới mốc/);
    expect(chargeAcceptSummary({ ok: false, status: 'charge_failed', reason: 'insufficient_credit', message: 'Thiếu tiền.' }, 'MV-1')).toMatch(/chưa trừ được/);
    expect(chargeAcceptError({ status: 409, message: 'PREPPING' })).toMatch(/sơ chế/);
  });

  it('phase DELIVERED + delivered_weeks (số hoặc danh sách), thiếu thì null', () => {
    expect(batchPhaseOf({ phase: 'DELIVERED' })).toBe('DELIVERED');
    expect(deliveredWeeksCount({ delivered_weeks: 2 })).toBe(2);
    expect(deliveredWeeksCount({ delivered_weeks: [{}, {}] })).toBe(2);
    expect(deliveredWeeksCount({})).toBeNull();
    const cs = cutoffState({ batch: { status: 'PREPPING' }, cutoffAt: null, now: new Date(), phase: 'DELIVERED' });
    expect(cs.phase).toBe('delivered');
    expect(cs.canStartPrep).toBe(false);
  });

  it('menu ops có Nhật ký thao tác, PlanView có nút trừ tiền + xác nhận', () => {
    expect(read('ops/modules.js')).toMatch(/audit-log/);
    const v = read('ops/views/PlanView.vue');
    expect(v).toMatch(/data-testid="charge-and-accept"/);
    expect(v).toMatch(/window\.confirm/);
    expect(v).toMatch(/ĐÃ GIAO HẾT/);
  });
});

describe('h/i/l: phía khách', () => {
  it('adaptTracking giữ held_reason/proof, thiếu field thì null; ghi chú bỏ giờ UTC thô', () => {
    const tr = adaptTracking({
      order_state: 'COMPLETED',
      held_reason: 'not_yet_charged',
      amount_needed_vnd: 1000,
      charge_at: '2026-12-25T00:00:00Z',
      delivery_proof: { photo_url: 'x', handover_type: 'approved_reception_cool', receiver_name: 'Bảo vệ', delivery_temp_c: 3 },
      steps: [{ key: 'in_transit', state: 'done', at: '2026-12-12T13:16:41.087Z', note: 'Xuất bến 2026-12-12T13:16:41.087Z' }]
    });
    expect(tr.held_reason).toBe('not_yet_charged');
    expect(tr.delivery_proof).toMatchObject({ handover_type: 'approved_reception_cool', receiver_name: 'Bảo vệ', delivery_temp_c: 3 });
    expect(tr.steps.find((s) => s.key === 'in_transit').note).toBe('Xuất bến 12/12 20:16');
    const old = adaptTracking({ order_state: 'DRAFT' });
    expect(old.held_reason).toBeNull();
    expect(old.delivery_proof).toBeNull();
    expect(cleanNote('không có giờ')).toBe('không có giờ');
  });

  it('chú thích bản đồ không còn tuyến/nhãn cứng cũ; có giờ xuất thực tế', () => {
    for (const f of ['shared/i18n/locales/vi/account.js', 'shared/i18n/locales/en/account.js']) {
      const v = read(f);
      expect(v, f).not.toMatch(/535/);
      expect(v, f).not.toMatch(/QL14/);
      expect(v, f).not.toMatch(/Buôn Ma Thuột|Thủ Đức|Đắk Lắk/);
    }
    expect(read('components/tracking/TrackingMap.vue')).toMatch(/longHaulDepartedAt/);
  });
});
