// Đợt sửa kỹ thuật 15/12: hồi quy 7 lỗi 14/12 + đường kề, PayOS phía web.
// Mỗi nhóm lỗi có ca riêng; ưu tiên test hành vi hàm thuần, quét nguồn chỉ
// dùng cho phản hồi giao diện không chạy được trong Vitest node.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { adaptCreated } from '../api/adapters/checkout';
import { adaptTracking } from '../api/adapters/tracking';
import { chargeReasonLabel, weekStatusLabel } from '../domain/chargeLabels';
import { auditVnDateKey, filterAuditByVnDate } from '../../ops/improve';
import { chargeAcceptSummary } from '../../ops/planning/heldWeeks';
import { reconcileReportText } from '../../ops/financeUi';

const read = (rel) => readFileSync(resolve(process.cwd(), 'src', rel), 'utf8');

const createdRaw = (over = {}) => ({
  subscription_id: 'sub-1', status: 'active', payment_ref: 'MFS123',
  cycle_start_date: '2026-12-21', cycle_end_date: '2027-01-18',
  total_order_amount_vnd: 3600000, charged_from_fresh_credit_vnd: 0,
  credit_balance: { real_vnd: 100000, promo_vnd: 0 },
  auto_debit_cutoff_hours: 72,
  next_delivery: { date: '2026-12-21', slot: 'morning', dish_change_deadline: '2026-12-19T08:00:00+07:00' },
  cycle_weeks: [1, 2, 3, 4].map((i) => ({
    week_index: i, delivery_date: `2026-12-${20 + i}`, charge_at: '2026-12-18T08:00:00+07:00',
    cutoff_at: '2026-12-19T08:00:00+07:00', amount_vnd: 900000, discount_vnd: 0, delivery_fee_vnd: 35000
  })),
  ...over
});

describe('StepDone hết bug 0đ: số phải trả hôm nay + phí giao/tuần', () => {
  it('thẻ: hôm nay là tiền tuần 1 gồm phí giao, không phải 0đ', () => {
    const r = adaptCreated(createdRaw(), { paymentMethod: 'card' });
    expect(r.due_today_vnd).toBe(935000);
    expect(r.paid_now_vnd).toBe(935000);
    expect(r.delivery_fee_per_week_vnd).toBe(35000);
    expect(r.total_delivery_fee_vnd).toBe(140000);
  });
  it('Fresh Credit chưa trừ: hiện tiền tuần 1 sắp trừ, không 0đ', () => {
    const r = adaptCreated(createdRaw(), { paymentMethod: 'fresh_credit' });
    expect(r.week1_charged).toBe(false);
    expect(r.due_today_vnd).toBe(935000);
  });
  it('Fresh Credit đã trừ: đúng số đã trừ', () => {
    const r = adaptCreated(createdRaw({ charged_from_fresh_credit_vnd: 935000 }), { paymentMethod: 'fresh_credit' });
    expect(r.due_today_vnd).toBe(935000);
  });
  it('chuyển khoản: cả gói gồm phí giao 4 tuần', () => {
    const r = adaptCreated(createdRaw(), { paymentMethod: 'bank_transfer_4w' });
    expect(r.due_today_vnd).toBe(3740000);
  });
  it('phí giao chưa xác định (null) thì không bịa số', () => {
    const raw = createdRaw();
    raw.cycle_weeks = raw.cycle_weeks.map((w) => ({ ...w, delivery_fee_vnd: null }));
    expect(adaptCreated(raw, { paymentMethod: 'card' }).delivery_fee_per_week_vnd).toBeNull();
  });
  it('StepDone dùng dueTodayVnd + hiện phí giao/tuần; store giữ số buy_pack như thanh thanh toán', () => {
    const v = read('components/plans/StepDone.vue');
    expect(v).toContain('data-testid="due-today"');
    expect(v).toContain('data-testid="delivery-fee-week"');
    expect(v).not.toContain('fmt(r.paid_now_vnd)');
    const store = read('stores/usePlanFlowStore.js');
    expect(store).toContain('payTodayInfo(this.preview, req.payment_method');
  });
});

describe('nhãn tiền thống nhất mọi màn hình', () => {
  it('charged/paid/captured một nhãn Đã chốt trừ tiền; released giải tỏa', () => {
    for (const code of ['charged', 'paid', 'captured', 'week_hold_capture']) {
      expect(chargeReasonLabel(code)).toBe('Đã chốt trừ tiền');
    }
    expect(chargeReasonLabel('released')).toBe('Đã giải tỏa tiền giữ');
    expect(weekStatusLabel('charged')).toBe('Đã chốt trừ tiền');
    expect(weekStatusLabel('released')).toBe('Đã giải tỏa tiền giữ');
  });
  it('kết quả cứu đơn dùng Đã chốt trừ tiền', () => {
    expect(chargeAcceptSummary({ ok: true, charged_amount_vnd: 935000 }, 'MV-1')).toContain('Đã chốt trừ tiền 935.000đ');
  });
  it('không còn Hold/Capture/tạm giữ trong nhãn tiền vi/en', () => {
    for (const rel of ['shared/i18n/locales/vi/account.js', 'shared/i18n/locales/vi/common.js',
      'shared/i18n/locales/en/account.js', 'shared/i18n/locales/en/common.js']) {
      const s = read(rel);
      expect(s).not.toMatch(/\(Hold\)|\(Capture\)|'Captured:|Hold status|Tạm giữ|tạm giữ/);
    }
    expect(read('shared/i18n/locales/vi/common.js')).toContain("week_hold: 'Đang giữ tiền, chưa chốt trừ");
  });
});

describe('audit lọc ngày thao tác giờ VN + một nguồn lỗi không mất danh sách', () => {
  it('17:30 UTC là 00:30 hôm sau giờ VN', () => {
    expect(auditVnDateKey({ at: '2026-12-13T17:30:00Z' })).toBe('2026-12-14');
    expect(auditVnDateKey({ at_business: '2026-12-13T10:00:00+07:00', at: '2026-12-14T00:00:00Z' })).toBe('2026-12-13');
  });
  it('lọc chỉ giữ đúng ngày VN', () => {
    const items = [{ id: 1, at: '2026-12-13T16:59:00Z' }, { id: 2, at: '2026-12-13T17:01:00Z' }];
    expect(filterAuditByVnDate(items, '2026-12-13').map((i) => i.id)).toEqual([1]);
    expect(filterAuditByVnDate(items, '2026-12-14').map((i) => i.id)).toEqual([2]);
    expect(filterAuditByVnDate(items, null)).toHaveLength(2);
  });
  it('AuditLogView lọc lại phía giao diện và giữ danh sách khi partial', () => {
    const v = read('ops/views/AuditLogView.vue');
    expect(v).toContain('filterAuditByVnDate(rawItems, date.value || null)');
    expect(v).toContain('Một phần nhật ký chưa tải được');
  });
});

describe('timeline giờ chốt thật', () => {
  const base = { order_state: 'LOCKED', business_now: '2026-12-19T09:00:00+07:00' };
  it('ưu tiên locked_at của lô hơn giờ bước máy chủ gửi', () => {
    const r = adaptTracking({ ...base, locked_at: '2026-12-19T08:05:00+07:00',
      steps: [{ key: 'locked', state: 'done', at: '2026-12-19T08:00:00+07:00' }] });
    expect(r.steps[0].at).toBe('2026-12-19T08:05:00+07:00');
  });
  it('giờ chốt dự kiến ở tương lai không hiện như giờ chốt thật', () => {
    const r = adaptTracking({ ...base, steps: [{ key: 'locked', state: 'current', at: '2026-12-20T08:00:00+07:00' }] });
    expect(r.steps[0].at).toBeNull();
  });
});

describe('cảnh báo nhiệt độ ở các điểm nhận/xuất', () => {
  it('xuất xe xưởng: dưới ngưỡng mát cũng cảnh báo', () => {
    const v = read('ops/views/workshop/LoadView.vue');
    expect(v).toContain('data-testid="d-temp-breach"');
    expect(v).toContain('Number(form.tempC) < chillMin');
  });
  it('nhận nguyên liệu + nhận hàng kho phụ: cảnh báo vượt ngưỡng rõ chữ', () => {
    expect(read('ops/views/workshop/ReceiveView.vue')).toContain('data-testid="temp-breach"');
    const rg = read('ops/views/hub/ReceiveGoodsView.vue');
    expect(rg).toContain('temp-breach-${l.sku}');
    expect(rg).not.toContain('&& Number(f[l.sku].accepted) > 0');
  });
  it('nhận xe + xuất kho tuyến + shipper giao vẫn có cảnh báo (hồi quy 14/12)', () => {
    expect(read('ops/views/hub/ArrivalView.vue')).toContain('data-testid="arr-temp-breach"');
    expect(read('ops/components/RouteBoard.vue')).toContain('Vượt ngưỡng vẫn xuất được nhưng thành cảnh báo cho QC');
    expect(read('ops/views/shipper/ShipperView.vue')).toContain('CẢNH BÁO ĐỎ');
  });
});

describe('PayOS phía web', () => {
  it('đối soát hiện đủ 5 trường kể cả trường còn chờ/lỗi', () => {
    expect(reconcileReportText({ scanned: 10, settled_paid: 4, marked_mismatch: 1, marked_expired: 2, still_pending: 3 }))
      .toBe('Đối soát xong 10 lệnh: 4 đã thanh toán, 1 lệch tiền, 2 hết hạn, 3 còn chờ.');
    expect(reconcileReportText({ scanned: 5, settled_paid: 2, marked_mismatch: 0, marked_expired: 1, errors: 2 }))
      .toContain('2 lỗi khi đối soát');
    expect(reconcileReportText({ scanned: 5, settled_paid: 2, marked_mismatch: 0, marked_expired: 1 }))
      .toContain('2 còn lại chưa kết luận');
  });
  it('placeholder webhook không còn URL onrender', () => {
    expect(read('ops/views/finance/PayosFintechView.vue')).not.toContain('onrender.com');
  });
  it('nút kiểm tra tiền chưa về hiện thông báo, copy lỗi không nuốt', () => {
    const v = read('components/common/PayOsQrPanel.vue');
    expect(v).toContain("checkNotice.value = t('payment.checkNotYet')");
    expect(v).toContain('data-testid="payos-check-notice"');
    expect(v).toContain("copyError.value = t('payment.copyFailed')");
    expect(v).not.toContain('ignore clipboard errors');
    expect(read('shared/i18n/locales/vi/payment.js')).toContain('Chưa thấy tiền về — kiểm tra lại sau ít phút');
  });
  it('verifyingReturn không kẹt true ở mọi đường trả về', () => {
    const v = read('components/plans/checkout/useCheckoutPayos.js');
    expect(v).toContain('} finally {');
    expect(v).toContain('verifyingReturn.value = false;');
    expect(v).toContain("pi.data.purpose === 'prepaid_topup'");
  });
  it('QR tạo lỗi hiện chữ thay vì khoảng trống im lặng', () => {
    expect(read('components/common/QrCode.vue')).toContain('data-testid="qr-unavailable"');
    expect(read('components/common/VietQrSvg.vue')).toContain('data-testid="qr-unavailable"');
  });
  it('một khối PayosFintech lỗi không làm mất các khối còn lại', () => {
    expect(read('ops/views/finance/PayosFintechView.vue')).toContain('Promise.allSettled');
  });
});

describe('nút/form không im lặng, không kẹt busy', () => {
  it('khách: Skip/Renew/Topup/StepCheckout có try/finally mở lại nút', () => {
    for (const rel of ['components/dashboard/SkipSheet.vue', 'components/dashboard/RenewCard.vue',
      'components/modals/TopupModal.vue', 'components/plans/StepCheckout.vue']) {
      const v = read(rel);
      expect(v, rel).toContain('} finally {');
      expect(v, rel).toContain('busy.value = false;');
    }
  });
  it('Topup không chọn được gói thì báo lỗi chữ', () => {
    expect(read('components/modals/TopupModal.vue')).toContain("if (!packId) { error.value =");
  });
  it('ops: quét mã trống có phản hồi; hỗ trợ trống có lỗi dòng; hủy hoàn tiền có thông báo', () => {
    expect(read('ops/views/hub/ArrivalView.vue')).toContain('Nhập hoặc quét mã đơn trước.');
    expect(read('ops/views/workshop/LoadView.vue')).toContain('Nhập hoặc quét mã đơn trước.');
    expect(read('ops/views/workshop/PackView.vue')).toContain('Nhập hoặc quét mã túi/mẻ/lô trước.');
    expect(read('ops/views/SupportView.vue')).toContain('Nhập nội dung phản hồi trước khi gửi.');
    expect(read('ops/views/finance/ReconcileView.vue')).toContain('đã hủy xác nhận, chưa ghi nhận hoàn tiền');
  });
  it('đơn giữ lô kết thúc vẫn có lối đi Thanh toán muộn (hồi quy 14/12)', () => {
    const v = read('ops/views/PlanView.vue');
    expect(v).toContain('data-testid="held-finished-link"');
    expect(v).toContain('không trừ tiền và nhận vào lô này được nữa');
    expect(v).toContain('Chưa tải được chi tiết lô');
  });
});

describe('refresh số dư ở mọi đường trừ/nạp tiền', () => {
  it('đường chưa chắc chắn (lỗi 5xx/mạng) cũng refresh số dư', () => {
    for (const rel of ['components/dashboard/WeekCard.vue', 'components/dashboard/MealChangeSheet.vue',
      'components/dashboard/SkipSheet.vue', 'components/dashboard/StopPlanSheet.vue',
      'components/dashboard/RenewCard.vue', 'components/dashboard/RewardsTab.vue']) {
      const v = read(rel);
      expect((v.match(/store\.refresh\(\)/g) || []).length, rel).toBeGreaterThanOrEqual(2);
    }
  });
  it('nạp tiền + thanh toán gói xong refresh số dư header', () => {
    expect(read('components/modals/TopupModal.vue')).toContain('await store.refresh()');
    expect(read('components/plans/checkout/useCheckoutPayos.js')).toContain('account.refresh()');
    expect(read('components/plans/StepCheckout.vue')).toContain('await account.refresh()');
    expect(read('views/DashboardView.vue')).toContain("document.addEventListener('visibilitychange'");
  });
});
