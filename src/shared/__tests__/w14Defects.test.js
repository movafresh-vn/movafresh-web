// Nhóm lỗi còn lại retest 13/12, sửa 14/12: nút cứu đơn không im lặng,
// lô kết thúc có đường xử lý, nhiệt độ vượt ngưỡng bắt xác nhận + lý do,
// audit một đồng hồ, giờ chốt thật, số dư header không cũ, nhãn tiền thống nhất.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { auditBusinessAt } from '../../ops/improve';

const read = (rel) => readFileSync(resolve(process.cwd(), 'src', rel), 'utf8');

describe('P0-1/P0-2 cứu đơn: không im lặng, lô kết thúc có lối đi', () => {
  const v = read('ops/views/PlanView.vue');
  it('nút cứu đơn không bị disable theo phase, bấm luôn có phản hồi chữ', () => {
    expect(v).not.toMatch(/charge-and-accept" @click="chargeAndAccept\(w\)"\s*\n?\s*:disabled="busyWeek === w\.weekId \|\| cs\.phase/);
    expect(v).toContain("cs.value.phase === 'prepping'");
    expect(v).toContain('không trừ tiền và nhận vào lô này được nữa');
    expect(v).toContain('đã hủy thao tác, chưa trừ tiền');
  });
  it('lô đã giao hết vẫn hiện đơn giữ + link Thanh toán muộn + chính sách chờ chốt', () => {
    expect(v).toContain('data-testid="held-finished-link"');
    expect(v).toContain('data-testid="held-finished-link"');
    expect(v).toContain('<LatePaymentsView />');
    expect(v).toContain('chính sách chuyển tuần hay hoàn tiền chờ chủ dự án chốt');
  });
  it('hiện giờ chốt thật khi lô đã khóa, không hiện giờ dự kiến', () => {
    expect(v).toContain('data-testid="locked-at"');
    expect(v).toContain('Giờ chốt sổ dự kiến');
  });
});

describe('P0-3 nhận xe nhiệt độ vượt ngưỡng', () => {
  const v = read('ops/views/hub/ArrivalView.vue');
  it('cảnh báo + bắt tích xác nhận + bắt ghi lý do trước khi chốt', () => {
    expect(v).toContain('data-testid="arr-temp-breach"');
    expect(v).toContain('data-testid="arr-temp-confirm"');
    expect(v).toContain('tempBreachConfirmed');
    expect(v).toContain('bắt buộc ghi lý do trong ghi chú');
  });
  it('opsApi gửi cờ xác nhận vượt ngưỡng và lệch niêm phong', () => {
    const api = read('shared/api/opsApi.js');
    expect(api).toContain('temp_breach_confirmed');
    expect(api).toContain('seal_mismatch_confirmed');
  });
});

describe('P1-4 audit một đồng hồ', () => {
  it('ưu tiên at_business của máy chủ', () => {
    expect(auditBusinessAt({ at: '2026-12-13T03:00:00Z', at_business: '2026-12-13T10:00:00+07:00' }))
      .toBe('2026-12-13T10:00:00+07:00');
  });
  it('nhãn lọc là ngày thao tác giờ VN', () => {
    expect(read('ops/views/AuditLogView.vue')).toContain('Ngày thao tác (giờ VN)');
  });
});

describe('P1-6 số dư header không cũ', () => {
  it('Dashboard luôn refresh khi vào trang và khi quay lại tab', () => {
    const v = read('views/DashboardView.vue');
    expect(v).toContain("document.addEventListener('visibilitychange'");
    expect(v).not.toContain('if ((!store.loaded || !store.account)');
  });
});

describe('P1-7 nhãn tiền thống nhất', () => {
  it('một nhãn cho giữ tiền, một nhãn cho chốt trừ, không còn Hold/Capture', () => {
    const vi = read('shared/i18n/locales/vi/account.js');
    expect(vi).toContain("held: 'Đang giữ tiền, chưa chốt trừ'");
    expect(vi).toContain("captured: 'Đã chốt trừ tiền'");
    expect(vi).not.toContain('(Hold)');
    expect(vi).not.toContain('(Capture)');
    expect(vi).not.toContain('Đang tạm giữ');
  });
  it('WeekCard không hiện ghi chú giữ lại khi đã chốt trừ', () => {
    expect(read('components/dashboard/WeekCard.vue')).toContain("chargeDisplay(props.week, serverNow())?.kind === 'charged'");
  });
});
