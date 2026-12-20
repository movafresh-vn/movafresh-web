// Sửa lỗi FAIL kiểm chứng Windows 15/12 (mục 6-7 checklist):
// 1) w1Routes quét thiếu backend/src/dev (ca riêng ở w1Routes.test.js).
// 2) Nhiệt độ ngăn đông: nhãn "tùy chọn" + báo sai "0–4°C" khi tuyến có
//    hàng đông mà thiếu số đo ngăn đông; rà nhận xe / xuất kho tuyến /
//    xuất xe-bốc hàng / shipper.
// 3) Vitest timeout/worker trên Windows.
// Ưu tiên test hành vi hàm thuần; quét nguồn chỉ cho nhãn/validate trong
// .vue không chạy được ở Vitest node.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  frozenBagCount, frozenBagInfo, frozenTempError, frozenTempErrorFor,
  frozenTempLabel, frozenTempState
} from '../../ops/improve';
import { logisticsError } from '../../ops/logisticsUi';
import { checkDepart, departOp } from '../../ops/departRules';

const read = (rel) => readFileSync(resolve(process.cwd(), rel), 'utf8');

// Payload bảng tuyến thật (backend routesOps): route/stop không có trường
// túi đông nào. Payload nhận xe thật (hubFlow arrivalsView): manifest chỉ
// có orderId/zone/slot/state/seafood.
const routePayload = {
  id: 'B:s:R-1', status: 'planned', boxes: 2, sortedCount: 2,
  stops: [
    { seq: 1, orderId: 'MV-1', district: 'Quận 2', ward: 'Thảo Điền', status: 'planned' },
    { seq: 2, orderId: 'MV-2', district: 'Quận 2', ward: 'An Phú', status: 'planned' }
  ]
};
const arrivalPayload = {
  scope: '2026-12-21|T1', manifest: [{ orderId: 'MV-1', zoneName: 'Quận 2', slotLabel: 'Sáng', state: 'ok', seafood: false }]
};

describe('nhiệt độ ngăn đông: payload không cho biết túi đông thì không ghi tùy chọn', () => {
  it('bảng tuyến / nhận xe thật: known=false, bắt buộc nhập, nhãn không phải tùy chọn', () => {
    for (const payload of [routePayload, arrivalPayload]) {
      expect(frozenBagInfo(payload)).toEqual({ known: false, bags: 0 });
      expect(frozenTempState(payload).required).toBe(true);
      expect(frozenTempLabel(payload)).toBe('bắt buộc');
      expect(frozenTempLabel(payload)).not.toMatch(/tùy chọn/);
    }
  });

  it('thiếu nhiệt độ ngăn đông bị chặn ở web trước khi gửi, đúng trường + ngưỡng', () => {
    const err = frozenTempErrorFor(routePayload, '', { context: 'trước khi xuất kho tuyến' });
    expect(err).toMatch(/nhiệt độ ngăn đông/);
    expect(err).toMatch(/≤ -18°C/);
    expect(err).not.toMatch(/0–4/);
    expect(frozenTempErrorFor(routePayload, 'abc')).toMatch(/ngăn đông/);
    expect(frozenTempErrorFor(arrivalPayload, null, { context: 'trước khi chốt nhận xe' })).toMatch(/ngăn đông.*-18°C.*chốt nhận xe/);
    expect(frozenTempErrorFor(routePayload, -19)).toBe('');
    expect(frozenTempErrorFor(routePayload, -17)).toBe(''); // vượt ngưỡng: cảnh báo QC, không chặn thiếu số đo
  });

  it('biết có túi đông: nhãn kèm số túi, lỗi kèm số túi + ngưỡng', () => {
    const p = { stops: [{ bagsByTemp: { chill: 2, frozen: 3 } }, { frozen_bags: 1 }] };
    expect(frozenBagCount(p)).toBe(4);
    expect(frozenTempLabel(p)).toBe('bắt buộc — có 4 túi đông');
    expect(frozenTempErrorFor(p, '')).toMatch(/Có 4 túi đông: nhập nhiệt độ ngăn đông \(ngưỡng ≤ -18°C\)/);
    // Backend bổ sung frozen_bag_lines vào payload thì đọc được ngay.
    expect(frozenTempState({ frozen_bag_lines: 5 })).toEqual({ known: true, bags: 5, required: true });
    expect(frozenTempLabel({ frozen_bag_lines: 5 })).toBe('bắt buộc — có 5 túi đông');
  });

  it('biết chắc không có túi đông: mới được tùy chọn và không chặn', () => {
    for (const p of [{ frozen_bags: 0 }, { frozen_bag_lines: 0 }, { bagsByTemp: { chill: 2, frozen: 0 } },
      { items: [{ temp: 'chill', bags: 2 }] }, { stops: [{ bagsByTemp: { frozen: 0 } }] }]) {
      expect(frozenTempState(p)).toEqual({ known: true, bags: 0, required: false });
      expect(frozenTempLabel(p)).toMatch(/tùy chọn/);
      expect(frozenTempErrorFor(p, '')).toBe('');
    }
  });

  it('frozenTempError giữ tương thích chữ ký cũ', () => {
    expect(frozenTempError(2, '')).toMatch(/nhập nhiệt độ ngăn đông/);
    expect(frozenTempError(2, -20)).toBe('');
    expect(frozenTempError(0, '')).toBe('');
  });
});

describe('logisticsError: TEMP_REQUIRED phân biệt ngăn đông / ngăn mát', () => {
  it('backend 422 thiếu ngăn đông (details.frozen_bag_lines) báo đúng trường + ngưỡng', () => {
    const e = {
      code: 'TEMP_REQUIRED', status: 422,
      message: 'Tuyến này có 3 dòng túi đông nên bắt buộc nhập nhiệt độ ngăn đông lúc xuất kho.',
      details: { frozen_bag_lines: 3 }
    };
    const msg = logisticsError(e);
    expect(msg).toMatch(/3 dòng túi đông/);
    expect(msg).toMatch(/nhiệt độ ngăn đông \(ngưỡng ≤ -18°C\)/);
    expect(msg).not.toMatch(/0–4/);
  });

  it('chỉ có lời nhắn nhắc ngăn đông (không details) vẫn báo ngăn đông', () => {
    expect(logisticsError({ code: 'TEMP_REQUIRED', message: 'Nhiệt độ ngăn đông không hợp lệ' }))
      .toMatch(/ngăn đông.*-18°C/);
    expect(logisticsError({ code: 'ARRIVAL_INVALID', message: 'Nhiệt độ ngăn đông không hợp lệ' }))
      .toMatch(/ngăn đông.*-18°C/);
    expect(logisticsError({ code: 'FROZEN_TEMP_REQUIRED' })).toMatch(/ngăn đông.*-18°C/);
  });

  it('thiếu ngăn mát vẫn báo ngăn mát 0–4°C', () => {
    expect(logisticsError({ code: 'TEMP_REQUIRED', message: 'Nhập nhiệt độ lúc xuất kho' }))
      .toBe('Nhập nhiệt độ ngăn mát (ngưỡng 0–4°C) trước khi xác nhận.');
    expect(logisticsError({ code: 'TEMP_REQUIRED' })).toMatch(/ngăn mát.*0–4°C/);
  });
});

describe('xuất xe / bốc hàng: có túi đông lên xe thì bắt nhiệt độ ngăn đông', () => {
  const base = {
    tempC: 3, sealNo: 'SEAL-1', photo: 'data:image/jpeg;base64,AAAA',
    loadedCount: 2, missingCount: 0, confirmMissing: false,
    driverName: 'Anh Tuấn', vehiclePlate: '51C-123.45'
  };
  it('thiếu ngăn đông khi có túi đông: chặn, đúng trường + ngưỡng', () => {
    expect(checkDepart({ ...base, frozenBags: 4, frozenTempC: '' }))
      .toMatch(/4 túi đông.*nhiệt độ ngăn đông \(ngưỡng ≤ -18°C\)/);
    expect(checkDepart({ ...base, frozenBags: 4, frozenTempC: -19 })).toBe('');
    expect(checkDepart({ ...base, frozenBags: 0, frozenTempC: '' })).toBe('');
    expect(checkDepart(base)).toBe(''); // không truyền frozenBags: tương thích cũ
  });
  it('thiếu ngăn mát báo ngăn mát, không lẫn ngăn đông', () => {
    expect(checkDepart({ ...base, tempC: '', frozenBags: 4, frozenTempC: '' })).toMatch(/ngăn mát.*0–4°C/);
  });
  it('departOp gửi frozenTempC + frozen_temp_c khi có số đo, bỏ khi trống', () => {
    const op = departOp({ scope: '2026-12-21|T1', tempC: 3, frozenTempC: '-19.5', sealNo: 'S1', photo: 'p', expected: [] });
    expect(op.frozenTempC).toBe(-19.5);
    expect(op.frozen_temp_c).toBe(-19.5);
    const op2 = departOp({ scope: 's', tempC: 3, frozenTempC: '', sealNo: 'S1', photo: 'p', expected: [] });
    expect(op2).not.toHaveProperty('frozenTempC');
  });
});

describe('mọi form nhiệt độ: nhãn/validate khớp nhau', () => {
  it('xuất kho tuyến + nhận xe dùng frozenTempLabel/frozenTempErrorFor, không còn nhãn tùy chọn cứng', () => {
    for (const rel of ['src/ops/components/RouteBoard.vue', 'src/ops/views/hub/ArrivalView.vue']) {
      const v = read(rel);
      expect(v, rel).toContain('frozenTempLabel(');
      expect(v, rel).toContain('frozenTempErrorFor(');
      expect(v, rel).not.toMatch(/túi đông.*tùy chọn|tùy chọn.*túi đông/);
      expect(v, rel).toMatch(/Ngưỡng ngăn đông ≤/);
      expect(v, rel).toMatch(/ngăn mát.*bắt buộc/);
    }
  });
  it('xuất xe có ô ngăn đông theo túi đông đã lên xe + cảnh báo vượt ngưỡng ngăn đông', () => {
    const v = read('src/ops/views/workshop/LoadView.vue');
    expect(v).toContain('data-testid="d-temp-frozen"');
    expect(v).toContain('frozenBagsLoaded');
    expect(v).toContain('d-temp-frozen-breach');
    expect(v).toMatch(/frozenBags: frozenBagsLoaded\.value/);
  });
  it('shipper: nhãn bắt buộc khi deliveryTempRequired, validate trước khi gửi', () => {
    const v = read('src/ops/views/shipper/ShipperView.vue');
    expect(v).toMatch(/deliveryTempRequired \? ', bắt buộc' : ', tùy chọn'/);
    expect(v).toMatch(/deliveryTempRequired && t === null/);
    expect(v).toMatch(/ngăn mát \(ngưỡng 0–4°C\)/);
  });
});

describe('cấu hình Vitest ổn định Windows, không che test chậm thật', () => {
  it('giới hạn worker + timeout hợp lý trong vite.config.js', () => {
    const cfg = read('vite.config.js');
    expect(cfg).toMatch(/maxWorkers:\s*2/);
    expect(cfg).toMatch(/testTimeout:\s*15000/);
    expect(cfg).toMatch(/hookTimeout:\s*15000/);
    // Không nới timeout kiểu 120s của lần chạy tuần tự chẩn đoán.
    expect(cfg).not.toMatch(/testTimeout:\s*120000/);
  });
});
