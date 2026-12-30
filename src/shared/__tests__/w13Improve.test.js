// Cải tiến mục 5 báo cáo kiểm tra lại 13/12/2026 (9 đề xuất, phía web):
// lý do tiếng Việt, mã kệ duy nhất, chặn mềm xuất sớm, nhãn tiền không mâu
// thuẫn, đếm ngược giữ lạnh, tài xế/niêm phong/ngăn đông, nhật ký đọc được,
// lô kết thúc, tạo mẻ hàng loạt + lô gần nhất.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  chargeDisplay,
  chargeReasonLabel,
  sanitizeTechText,
  weekStatusLabel
} from '../domain/chargeLabels';
import {
  chargeAcceptError,
  chargeAcceptSummary,
  normalizeHeldWeeks,
  splitHeldWeeks
} from '../../ops/planning/heldWeeks';
import {
  auditActionLabel,
  auditActorLabel,
  auditDetailSummary,
  auditEntityLabel,
  auditTimeLabel,
  coldCountdown,
  defaultHandoverMode,
  earlyCheck,
  earlyGateError,
  finishedBatchGuidance,
  formatDurationHHMM,
  frozenBagCount,
  frozenTempError,
  isFinishedPhase,
  nearestBatchDay,
  routeDisplayLabel,
  sealCompare,
  shelfCode,
  shelfConflictMessage,
  shelfConflicts,
  slotShort,
  sortAuditItems
} from '../../ops/improve';
import { checkDepart, departOp } from '../../ops/departRules';
import { bulkBatchPlan, bulkBatchSummary } from '../../ops/packRules';
import { adaptTracking, heldReasonOf, isBeforeDeliveryDay } from '../api/adapters/tracking';
import { createOpsApi } from '../api/opsApi';

const read = (rel) => readFileSync(resolve(process.cwd(), 'src', rel), 'utf8');

describe('1. Cứu đơn giữ lại: luôn có chữ kết quả + lý do tiếng Việt', () => {
  it('dịch mọi mã kỹ thuật, kể cả chuỗi ghép và mã lạ', () => {
    expect(chargeReasonLabel('bank_transfer_pending')).toMatch(/chờ chuyển khoản/);
    expect(chargeReasonLabel('bank_transfer_pending (charge_failed)')).toMatch(/chờ chuyển khoản/);
    expect(chargeReasonLabel('charge_failed')).toBe('Chưa trừ được tiền');
    expect(chargeReasonLabel('insufficient')).toMatch(/chưa đủ/);
    expect(chargeReasonLabel('some_new_code')).not.toContain('some_new_code');
    expect(sanitizeTechText('lỗi bank_transfer_pending tại 11111111-1111-4111-8111-111111111111'))
      .not.toMatch(/bank_transfer_pending|11111111/);
    expect(weekStatusLabel('charge_failed')).toBe('Chưa trừ được tiền');
    expect(weekStatusLabel('WEIRD_STATE')).not.toContain('WEIRD_STATE');
  });

  it('thành công/thất bại đều thành câu rõ, kèm số tiền cần nạp', () => {
    expect(chargeAcceptSummary({ ok: true, status: 'charged', charged_amount_vnd: 274000 }, 'MV-261228-0001'))
      .toMatch(/thành công.*274\.000đ/);
    const fail = chargeAcceptSummary(
      { ok: false, status: 'charge_failed', reason: 'bank_transfer_pending (charge_failed)', amount_needed_vnd: 289000, message: 'bank_transfer_pending' },
      'MV-261228-0002'
    );
    expect(fail).toMatch(/thất bại.*chờ chuyển khoản.*289\.000đ/);
    expect(fail).not.toContain('bank_transfer_pending');
    expect(chargeAcceptSummary(null, 'MV-1')).toMatch(/không có phản hồi/);
    expect(chargeAcceptError({ status: 409, message: 'PREPPING' }, 'MV-1')).toMatch(/sơ chế/);
    expect(chargeAcceptError({ status: 409, message: 'PREPPING' }, 'MV-1')).not.toContain('PREPPING');
    expect(chargeAcceptError({ code: 'NETWORK_ERROR', status: 0 }, 'MV-1')).toMatch(/không kết nối/);
  });

  it('PlanView giữ thông báo ở cấp màn hình (đơn thành công rời danh sách vẫn thấy kết quả)', () => {
    const v = read('ops/views/PlanView.vue');
    expect(v).toContain('data-testid="charge-accept-msg"');
    expect(v).toContain('rescueMsg');
    expect(v).not.toContain('Trạng thái: {{ w.status }}');
  });
});

describe('2. Mã kệ duy nhất theo khung + tuyến + vị trí', () => {
  it('khung thật early_morning/evening không còn trùng E', () => {
    expect(slotShort({ slotId: 'early_morning_06_08' })).toBe('S');
    expect(slotShort({ slotId: 'noon_11_13' })).toBe('T');
    expect(slotShort({ slotId: 'evening_18_21' })).toBe('M');
    expect(shelfCode({ slotId: 'early_morning_06_08' }, 0, 1)).toBe('S1-1');
    expect(shelfCode({ slotId: 'evening_18_21' }, 0, 1)).toBe('M1-1');
    expect(routeDisplayLabel('2026-12-21:early:R-Q1-BENNGHE', { label: 'Sáng sớm 06:00 – 08:00' }))
      .toBe('R-Q1-BENNGHE · Sáng sớm 06:00 – 08:00');
  });

  it('chặn hai thùng khác khung cùng một kệ', () => {
    const entries = [
      { orderId: 'MV-1', location: 'S1-1', slotId: 'early_morning_06_08' },
      { orderId: 'MV-2', location: 's1-1', slotId: 'evening_18_21' }
    ];
    expect(shelfConflicts(entries)).toHaveLength(1);
    expect(shelfConflictMessage(entries)).toMatch(/trùng.*MV-1.*MV-2/);
    expect(shelfConflictMessage([{ orderId: 'MV-1', location: 'S1-1' }, { orderId: 'MV-2', location: 'M1-1' }])).toBe('');
    expect(read('ops/components/RouteBoard.vue')).toContain('shelfConflictMessage');
  });
});

describe('3. Chặn mềm xuất sớm + khách chưa bị báo đang giao trước ngày giao', () => {
  it('xe rời 08:08 khi lịch 16:00 là xuất sớm; 15:30 thì không', () => {
    const sched = '2026-12-20T09:00:00.000Z'; // 16:00 VN
    expect(earlyCheck({ kind: 'truck', now: '2026-12-20T01:08:00.000Z', scheduledAt: sched }).isEarly).toBe(true);
    expect(earlyCheck({ kind: 'truck', now: '2026-12-20T08:30:00.000Z', scheduledAt: sched }).isEarly).toBe(false);
  });

  it('xuất kho ngày hôm trước là sớm; trong 60 phút trước dispatchBy thì không', () => {
    const dispatchBy = '2026-12-21T11:00:00.000Z'; // 18:00 VN, khung tối
    expect(earlyCheck({ kind: 'release', now: '2026-12-20T01:19:00.000Z', scheduledAt: dispatchBy }).isEarly).toBe(true);
    expect(earlyCheck({ kind: 'release', now: '2026-12-21T10:30:00.000Z', scheduledAt: dispatchBy }).isEarly).toBe(false);
    const check = earlyCheck({ kind: 'release', now: '2026-12-20T01:19:00.000Z', scheduledAt: dispatchBy });
    expect(earlyGateError(check, {})).toMatch(/xác nhận/);
    expect(earlyGateError(check, { confirmEarly: true, earlyReason: '  ' })).toMatch(/lý do/);
    expect(earlyGateError(check, { confirmEarly: true, earlyReason: 'Khách hẹn nhận sớm' })).toBe('');
  });

  it('gửi early_reason + confirm_early trong depart op và dispatch route', async () => {
    const op = departOp({
      scope: '2026-12-21|T2', tempC: 3, sealNo: 'SEAL-1', photo: 'x', confirmMissing: false,
      expected: [], driverName: 'Anh Tuấn', vehiclePlate: '51c-123.45',
      confirmEarly: true, earlyReason: 'Đi sớm tránh kẹt xe'
    });
    expect(op).toMatchObject({
      driver_name: 'Anh Tuấn', vehicle_plate: '51C-123.45',
      confirm_early: true, early_reason: 'Đi sớm tránh kẹt xe'
    });
    const calls = [];
    const http = { request: async (verb, path, opts) => { calls.push({ verb, path, ...opts }); return {}; } };
    const api = createOpsApi({ http });
    await api.hub.dispatchRoute(null, { routeId: 'r1', tempC: 3, frozenTempC: -20, earlyReason: 'Shipper rảnh sớm', confirmEarly: true });
    expect(calls[0].body).toMatchObject({ early_reason: 'Shipper rảnh sớm', confirm_early: true, frozenTempC: -20 });
  });

  it('tracking DELIVERING trước ngày giao: bước giao chưa tới, ETA bị ẩn, có khung lịch', () => {
    const raw = {
      order_state: 'DELIVERING',
      delivery_date: '2026-12-21',
      delivery_window_label: 'Tối muộn 18:30 – 21:00',
      business_now: '2026-12-20T01:19:00.000Z',
      eta_minutes: 30,
      eta_label: 'Đang giao, còn 30 phút',
      steps: []
    };
    expect(isBeforeDeliveryDay(raw)).toBe(true);
    const tr = adaptTracking(raw);
    expect(tr.before_delivery_day).toBe(true);
    expect(tr.eta_minutes).toBeNull();
    expect(tr.eta_label).toBeNull();
    expect(tr.delivery_window_label).toContain('18:30');
    expect(tr.steps.find((x) => x.key === 'delivering').state).toBe('upcoming');
    // Không plan/sự kiện kho: không tự thêm mốc cross_dock/kho.
    expect(tr.steps.map((x) => x.key)).not.toContain('cross_dock');
    expect(tr.uses_warehouse).toBe(false);
    const onDay = adaptTracking({ ...raw, business_now: '2026-12-21T12:00:00.000Z' });
    expect(onDay.before_delivery_day).toBe(false);
    expect(onDay.eta_minutes).toBe(30);
  });
});

describe('4. Bàn giao đúng trường API + nhãn tiền không mâu thuẫn', () => {
  it('đã trừ thật hiện charged_at thật, không hiện tạm giữ mốc dự kiến', () => {
    const now = new Date('2026-12-13T00:00:00.000Z');
    const d = chargeDisplay({
      status: 'charged',
      charged_at: '2026-12-13T02:41:00.000Z',
      charge: { state: 'held', at: '2026-12-18T11:30:00.000Z' }
    }, now);
    expect(d).toEqual({ kind: 'charged', atIso: '2026-12-13T02:41:00.000Z', reasonLabel: null });
    // Đã khóa/giao mà thiếu charged_at: không bịa giờ, không quay về tạm giữ.
    const d2 = chargeDisplay({ status: 'delivered', charge: { state: 'held', at: '2026-12-18T11:30:00.000Z' } }, now);
    expect(d2.kind).toBe('charged');
    expect(d2.atIso).toBeNull();
    // Tuần còn đổi món, tiền dự kiến tương lai: vẫn là tạm giữ.
    const d3 = chargeDisplay({ status: 'editable', charge: { state: 'paid', at: '2027-01-01T00:00:00.000Z' } }, now);
    expect(d3.kind).toBe('held');
    const d4 = chargeDisplay({ status: 'charge_failed', charge: { state: 'failed', reason: 'bank_transfer_pending' } }, now);
    expect(d4.reasonLabel).toMatch(/chờ chuyển khoản/);
  });

  it('proof giữ nguyên người nhận thay + nhiệt độ 3.2 của máy chủ', () => {
    const tr = adaptTracking({
      order_state: 'COMPLETED',
      delivery_proof: {
        delivered_at: '2026-12-21T01:24:00.000Z',
        handover_type: 'approved_reception_cool',
        receiver_name: 'Bảo vệ sảnh test',
        delivery_temp_c: 3.2,
        photo_url: '/p.jpg'
      }
    });
    expect(tr.delivery_proof.receiver_name).toBe('Bảo vệ sảnh test');
    expect(tr.delivery_proof.delivery_temp_c).toBe(3.2);
    expect(heldReasonOf({ held_reason: 'bank_transfer_pending (charge_failed)' })).toBe('bank_transfer_pending');
    expect(heldReasonOf({ held_reason: 'brand_new_code' })).toBe('generic');
  });
});

describe('5. Đếm ngược giữ lạnh, nhắc vị trí, bàn giao mặc định theo hướng dẫn', () => {
  it('HH:MM kèm mốc hết hạn tuyệt đối, kể cả 10501 phút', () => {
    expect(formatDurationHHMM(10501)).toBe('175:01');
    const deadline = '2026-12-21T01:24:00.000Z'; // 08:24 VN
    const label = coldCountdown(deadline, Date.parse('2026-12-20T23:39:00.000Z')).label;
    expect(label).toMatch(/Còn 01:45 giữ lạnh · hết hạn .*08:24/);
    expect(coldCountdown(deadline, Date.parse('2026-12-21T02:00:00.000Z')).label).toMatch(/QUÁ HẠN LẠNH 00:36/);
  });

  it('hướng dẫn gửi bảo vệ thì mặc định gửi bảo vệ', () => {
    expect(defaultHandoverMode({ delivery_instruction: { mode: 'leave_with_reception' } })).toBe('approved_reception_cool');
    expect(defaultHandoverMode({ delivery_instruction: { mode: 'hand_to_customer' } })).toBe('direct_customer');
    expect(defaultHandoverMode({ delivery_instruction: { note: 'Gửi bảo vệ sảnh B' } })).toBe('approved_reception_cool');
    const v = read('ops/views/shipper/ShipperView.vue');
    expect(v).toContain('sp-location-prompt');
    expect(v).toContain('defaultHandoverMode(st)');
    expect(v).not.toContain('10501');
    expect(v).not.toMatch(/Còn \$\{diffMin\}p/);
  });
});

describe('6. Tài xế/biển số, so niêm phong, nhiệt độ ngăn đông', () => {
  it('checkDepart bắt tài xế + biển số khi biểu mẫu có hai trường', () => {
    const base = { tempC: 3, sealNo: 'S1', photo: 'x', loadedCount: 2, missingCount: 0, confirmMissing: false };
    expect(checkDepart({ ...base, driverName: '', vehiclePlate: '51C-1' })).toMatch(/tài xế/);
    expect(checkDepart({ ...base, driverName: 'Anh Tuấn', vehiclePlate: '' })).toMatch(/biển số/);
    expect(checkDepart({ ...base, driverName: 'Anh Tuấn', vehiclePlate: '51C-1' })).toBe('');
  });

  it('so niêm phong khớp/lệch/chưa nhập', () => {
    expect(sealCompare('SEAL-01', 'seal-01').match).toBe(true);
    expect(sealCompare('SEAL-01', 'SEAL-02').state).toBe('mismatch');
    expect(sealCompare('SEAL-01', '').state).toBe('empty');
    expect(read('ops/views/hub/ArrivalView.vue')).toContain('arr-seal');
    expect(read('ops/views/hub/ArrivalView.vue')).toContain('driverText');
  });

  it('có túi đông thì nhiệt độ ngăn đông bắt buộc (nhận xe + xuất kho)', () => {
    expect(frozenBagCount([{ frozen_bags: 2 }, { bagsByTemp: { frozen: 3 } }])).toBe(5);
    expect(frozenBagCount({ stops: [{ frozenBags: 1 }] })).toBe(1);
    expect(frozenTempError(2, '')).toMatch(/bắt buộc|nhập nhiệt độ ngăn đông/);
    expect(frozenTempError(2, -20)).toBe('');
    expect(frozenTempError(0, '')).toBe('');
    expect(read('ops/components/RouteBoard.vue')).toContain('dispatchFrozenTemp');
  });
});

describe('7. Nhật ký: tiếng Việt, người thao tác thân thiện, một hệ giờ', () => {
  it('dịch thao tác/đối tượng, ẩn UUID, chi tiết đọc được', () => {
    expect(auditActionLabel('batch_locked')).toBe('Chốt sổ lô giao');
    expect(auditActionLabel('charge_and_accept_failed')).toMatch(/không thành công/);
    expect(auditActionLabel('weird_action')).toBe('Thao tác vận hành');
    expect(auditActorLabel({ actor: '11111111-1111-4111-8111-111111111111', actor_role: 'hub' }))
      .toBe('Nhân viên điểm tập kết');
    expect(auditActorLabel({ actor_name: 'Chị Hoa', actor_role: 'admin' })).toBe('Chị Hoa (Quản trị viên)');
    expect(auditEntityLabel({ entity: 'week', entity_id: '11111111-1111-4111-8111-111111111111', order_code: 'MV-261221-0001' }))
      .toBe('Đơn MV-261221-0001');
    const detail = auditDetailSummary({
      ok: false, reason: 'bank_transfer_pending', amount_needed_vnd: 289000,
      week_id: '11111111-1111-4111-8111-111111111111', raw_json: { x: 1 }
    });
    expect(detail).toMatch(/không thành công.*chờ chuyển khoản.*289\.000đ/);
    expect(detail).not.toMatch(/bank_transfer_pending|11111111|\{/);
    expect(auditDetailSummary('{"reason":"charge_failed"}')).toMatch(/Chưa trừ được tiền/);
  });

  it('giờ nghiệp vụ business_at thắng giờ thật, sắp xếp mới nhất trước', () => {
    const item = { business_at: '2026-12-20T01:00:00.000Z', at: '2026-12-13T01:00:00.000Z' };
    expect(auditTimeLabel(item)).toMatch(/20\/12\/2026/);
    const sorted = sortAuditItems([
      { id: 1, at: '2026-12-13T01:00:00.000Z' },
      { id: 2, business_at: '2026-12-20T01:00:00.000Z', at: '2026-12-13T02:00:00.000Z' }
    ]);
    expect(sorted[0].id).toBe(2);
  });
});

describe('8. Lô kết thúc, chưa tới mốc trừ, mã đơn đúng như API', () => {
  it('tách đơn chờ mốc trừ khỏi đơn giữ lại', () => {
    const weeks = normalizeHeldWeeks({
      held_weeks: [
        { week_id: 'w1', order_code: 'MV-261228-0001', status: 'scheduled', charge_reason: 'not_yet_charged', charge_at: '2026-12-25T00:00:00Z' },
        { week_id: 'w2', order_code: 'MV-261228-0002', status: 'charge_failed', charge_reason: 'bank_transfer_pending (charge_failed)', amount_needed_vnd: 289000 },
        { week_id: 'w3', status: 'charge_failed', charge_reason: 'insufficient_credit' }
      ]
    });
    const { awaiting, held } = splitHeldWeeks(weeks);
    expect(awaiting.map((w) => w.orderCode)).toEqual(['MV-261228-0001']);
    expect(held).toHaveLength(2);
    expect(held[0].reasonLabel).toMatch(/chờ chuyển khoản/);
    expect(held[1].orderCode).toBeNull();
  });

  it('lô giao hết: ẩn nút cứu, hiện hướng dẫn chuyển tuần/hoàn tiền', () => {
    expect(isFinishedPhase('delivered')).toBe(true);
    expect(isFinishedPhase('locked')).toBe(false);
    expect(finishedBatchGuidance({ nextAction: 'refund' })).toMatch(/hoàn/);
    expect(finishedBatchGuidance({})).toMatch(/tuần giao kế tiếp.*hoàn/);
    const v = read('ops/views/PlanView.vue');
    expect(v).toContain('batchFinished');
    expect(v).toContain('held-finished-guidance');
    expect(v).toContain('Đơn chờ tới mốc trừ tiền');
  });
});

describe('9. Tạo mẻ hàng loạt, xác nhận chữ, lô gần nhất, mã quét đúng định dạng', () => {
  it('bulk plan bỏ qua dòng thiếu lô/hạn dùng kèm lý do', () => {
    const lines = [
      { key: 'NL-BO-01', name: 'Thịt bò', type: 'sku', requiresLot: true, remainingToBatch: 12 },
      { key: 'NL-GA-03', name: 'Thịt gà', type: 'sku', requiresLot: false, remainingToBatch: 6 },
      { key: 'XOT-01', name: 'Xốt', type: 'sauce', requiresLot: false, remainingToBatch: 0 },
      { key: 'NL-RAU-01', name: 'Rau', type: 'sku', requiresLot: false, remainingToBatch: 4 }
    ];
    const plan = bulkBatchPlan(lines, {
      lotFor: (l) => (l.key === 'NL-BO-01' ? '' : 'LOT-1'),
      expiryBadFor: (l) => l.key === 'NL-RAU-01'
    });
    expect(plan.create).toEqual([{ key: 'NL-GA-03', name: 'Thịt gà', bags: 6, lotCode: 'LOT-1' }]);
    expect(plan.skipped.map((x) => x.key)).toEqual(['NL-BO-01', 'NL-RAU-01']);
    expect(bulkBatchSummary(plan)).toMatch(/Đã tạo 1 mẻ \(6 túi\).*Bỏ qua 2 dòng/);
  });

  it('lô gần nhất từ hôm nay, placeholder mã đơn thật, xác nhận đóng thùng/bàn giao', () => {
    expect(nearestBatchDay([{ day: '2026-12-28' }, { day: '2026-12-21' }], '2026-12-13')).toBe('2026-12-21');
    expect(nearestBatchDay(['2026-12-28', '2027-01-04'], '2026-12-29')).toBe('2027-01-04');
    expect(read('ops/views/workshop/LoadView.vue')).toContain('MV-261221-0001');
    expect(read('ops/views/hub/ArrivalView.vue')).toContain('MV-261221-0001');
    expect(read('ops/views/workshop/LoadView.vue')).not.toContain('ORD-00012');
    expect(read('ops/views/workshop/PackView.vue')).toContain('b-create-all');
    expect(read('ops/views/workshop/PackView.vue')).toContain('Đã đóng thùng');
    expect(read('ops/views/shipper/ShipperView.vue')).toContain('Đã giao thành công');
    expect(read('ops/factoryStore.js')).toContain('nearestBatchDay');
  });
});
