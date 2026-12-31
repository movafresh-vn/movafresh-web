import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { autoDispatchErrorText } from '../../ops/logisticsUi.js';

describe('Windows 31/12 auto 502 + Kế hoạch', () => {
  it('CARRIER_API_ERROR hiện stage/mã gốc/constraint, không nói bận chung chung', () => {
    const t = autoDispatchErrorText({
      code: 'CARRIER_API_ERROR', status: 502, message: 'Hệ thống đang bận',
      details: { stage: 'factory_ready', error_code: '23514', constraint: 'weeks_auto_check' }
    }, { orderCode: 'MV-270104-0001' });
    expect(t).toContain('bước xác nhận sẵn sàng giao');
    expect(t).toContain('mã gốc 23514');
    expect(t).toContain('ràng buộc weeks_auto_check');
    expect(t).not.toContain('chỉ báo đang bận chung chung');
  });
  it('PlanView lỗi ghi endpoint + code/HTTP/stage', () => {
    const s = readFileSync(resolve(__dirname, '../../ops/views/PlanView.vue'), 'utf8');
    expect(s).toContain("let stage = 'Kế hoạch & chốt sổ'");
    expect(s).toContain("stage = 'danh sách lô giao'");
    expect(s).toContain('e?.details?.error_code');
  });
});
