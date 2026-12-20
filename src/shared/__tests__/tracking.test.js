import { describe, expect, it } from 'vitest';
import {
  SIMULATION_STEPS,
  adaptSimulationResult,
  adaptTracking,
  currentStepKey,
  displayPhoneForLogin,
  initialDevWeekId,
  isValidSimulationStep,
  normalizeSteps,
  pollIntervalFor,
  simulationErrorKey
} from '../api/adapters/tracking';

const raw = () => ({
  week_id: '7',
  order_code: 'MV-261212-0007',
  order_state: 'IN_TRANSIT',
  delivery_date: '2026-12-12',
  delivery_address: '123 Phạm Văn Đồng, Thủ Đức',
  steps: [
    { key: 'locked', label: 'Nhà máy chốt sổ', state: 'done', at: '2026-12-10T17:00:00+07:00' },
    { key: 'prepping', label: 'Đóng gói', state: 'done', at: '2026-12-11T10:00:00+07:00' },
    { key: 'in_transit', label: 'Xe đang chạy', state: 'current', note: 'Xuất phát ~20h00' }
  ],
  shipper: { name: 'Anh Ba' },
  shipper_location: null,
  stop: { seq: 3, total: 8 },
  eta_minutes: 45,
  eta_label: 'Dự kiến giao trong ~45 phút',
  delivery_proof: null,
  switchboard_phone: null,
  route: { code: 'R-TD-01' }
});

describe('tracking adapter', () => {
  it('adaptTracking: giữ đủ 6 bước, suy state cho bước backend chưa gửi', () => {
    const t = adaptTracking(raw());
    expect(t.week_id).toBe('7');
    expect(t.steps.map((s) => s.key)).toEqual(['locked', 'prepping', 'in_transit', 'cross_dock', 'delivering', 'completed']);
    expect(t.steps.map((s) => s.state)).toEqual(['done', 'done', 'current', 'upcoming', 'upcoming', 'upcoming']);
    expect(t.shipper.name).toBe('Anh Ba');
    expect(t.eta_minutes).toBe(45);
  });

  it('adaptTracking: không tự bịa tọa độ shipper/khách khi backend không gửi', () => {
    const t = adaptTracking(raw());
    expect(t.shipper_location).toBeNull();
    expect(t.stop).toEqual({ seq: 3, total: 8 });
    expect(t.switchboard_phone).toBeNull();
  });

  it('adaptTracking: tọa độ chỉ giữ khi là số hữu hạn', () => {
    const t = adaptTracking({ ...raw(), shipper_location: { lat: 10.85, lng: 106.78, recorded_at: '2026-12-12T08:00:00+07:00' }, stop: { seq: 1, total: 2, lat: 'x', lng: 106.7 } });
    expect(t.shipper_location.lat).toBe(10.85);
    expect(t.stop).toEqual({ seq: 1, total: 2 });
  });

  it('normalizeSteps: COMPLETED thì mọi bước done; DRAFT thì chưa bước nào chạy', () => {
    expect(normalizeSteps([], 'COMPLETED').every((s) => s.state === 'done')).toBe(true);
    expect(normalizeSteps([], 'DRAFT').every((s) => s.state === 'upcoming')).toBe(true);
    expect(currentStepKey('DELIVERING')).toBe('delivering');
    expect(currentStepKey('DRAFT')).toBeNull();
  });

  it('pollIntervalFor: 15s khi đang giao, 60s còn lại, 0 khi xong/hỏng', () => {
    expect(pollIntervalFor('DELIVERING')).toBe(15_000);
    expect(pollIntervalFor('IN_TRANSIT')).toBe(60_000);
    expect(pollIntervalFor('DRAFT')).toBe(60_000);
    expect(pollIntervalFor('COMPLETED')).toBe(0);
    expect(pollIntervalFor('FAILED')).toBe(0);
  });

  it('mô phỏng DEV: đủ 8 bước theo đúng thứ tự create → reset', () => {
    expect(SIMULATION_STEPS.map((s) => s.step)).toEqual([
      'create', 'lock', 'prep', 'dispatch', 'arrive_hub', 'deliver_start', 'delivered', 'reset'
    ]);
    expect(isValidSimulationStep('dispatch')).toBe(true);
    expect(isValidSimulationStep('xuat_xe')).toBe(false);
  });
});

describe('mô phỏng DEV: khách mẫu + lỗi cụ thể', () => {
  it('ô mã tuần luôn bắt đầu trống, không điền sẵn week_index của trang', () => {
    expect(initialDevWeekId()).toBe('');
    expect(initialDevWeekId('1')).toBe('');
    expect(initialDevWeekId(7)).toBe('');
  });

  it('adaptSimulationResult: hộp khách mẫu + liên kết theo dõi từ phản hồi backend', () => {
    const r = adaptSimulationResult({
      week_id: '9f1c2a3b-0000-4000-8000-000000000001',
      order_state: 'DRAFT',
      tracking_path: '/don-hang/9f1c2a3b-0000-4000-8000-000000000001/theo-doi',
      sample_customer: { name: 'Nguyễn Thị Lan', phone: '84901000001' }
    });
    expect(r.tracking_path).toBe('/don-hang/9f1c2a3b-0000-4000-8000-000000000001/theo-doi');
    expect(r.sample_customer.name).toBe('Nguyễn Thị Lan');
    // Form đăng nhập có sẵn mã vùng +84, placeholder dạng 0908 123 456.
    expect(r.sample_customer.login_phone).toBe('0901000001');
    expect(r.sample_customer.otp).toBe('123456');
  });

  it('adaptSimulationResult: thiếu tracking_path thì dựng từ week_id; thiếu khách mẫu thì null', () => {
    const r = adaptSimulationResult({ week_id: 'abc-123', order_state: 'LOCKED' });
    expect(r.tracking_path).toBe('/don-hang/abc-123/theo-doi');
    expect(r.sample_customer).toBeNull();
    // Đường dẫn ngoài (protocol-relative) không được dùng làm liên kết.
    expect(adaptSimulationResult({ week_id: 'abc-123', tracking_path: '//evil.example/x' }).tracking_path)
      .toBe('/don-hang/abc-123/theo-doi');
    expect(adaptSimulationResult(null).tracking_path).toBeNull();
  });

  it('displayPhoneForLogin: 84…/+84… về dạng 0…, số đã đúng dạng thì giữ nguyên', () => {
    expect(displayPhoneForLogin('84901000001')).toBe('0901000001');
    expect(displayPhoneForLogin('+84901000001')).toBe('0901000001');
    expect(displayPhoneForLogin('0901000001')).toBe('0901000001');
    expect(displayPhoneForLogin('')).toBe('');
    expect(displayPhoneForLogin(null)).toBe('');
  });

  it('simulationErrorKey: phân biệt từng loại lỗi, lạ thì null để hiện nguyên văn backend', () => {
    expect(simulationErrorKey({ code: 'VALIDATION_ERROR', status: 400, message: 'week_id must be a UUID' })).toBe('validation');
    expect(simulationErrorKey({ code: 'FORBIDDEN', status: 403, message: 'dev simulation disabled' })).toBe('forbidden');
    expect(simulationErrorKey({ code: 'DEV_ONLY', message: 'Mô phỏng chỉ dùng ở bản dev' })).toBe('forbidden');
    expect(simulationErrorKey({ code: 'AUTH_REQUIRED', status: 401, message: 'login required' })).toBe('forbidden');
    expect(simulationErrorKey({ code: 'SAMPLE_CUSTOMER_NOT_SEEDED', status: 409, message: 'run seed' })).toBe('sampleNotSeeded');
    expect(simulationErrorKey({ code: 'CONFLICT', status: 409, message: 'Chưa có khách mẫu, chạy npm run seed:dev' })).toBe('sampleNotSeeded');
    expect(simulationErrorKey({ code: 'NETWORK_ERROR', status: 0, message: 'Không kết nối được máy chủ' })).toBe('unreachable');
    expect(simulationErrorKey({ code: 'HTTP_ERROR', status: 404, message: 'Not Found' })).toBe('unreachable');
    // 404 nói rõ không tìm thấy tuần: giữ nguyên văn backend, không đoán là dev tools tắt.
    expect(simulationErrorKey({ code: 'NOT_FOUND', status: 404, message: 'Không tìm thấy tuần test' })).toBeNull();
    expect(simulationErrorKey({ code: 'INTERNAL_ERROR', status: 500, message: 'boom' })).toBeNull();
    expect(simulationErrorKey(null)).toBeNull();
  });
});

describe('delivery_location + lỗi thiếu migration 052', () => {
  it('adaptTracking: giữ delivery_location thật (Chợ Bến Thành), thiếu/sai thì null', async () => {
    const { adaptTracking: adapt } = await import('../api/adapters/tracking');
    expect(adapt({ ...raw(), delivery_location: { lat: 10.7725, lng: 106.698 } }).delivery_location)
      .toEqual({ lat: 10.7725, lng: 106.698 });
    expect(adapt(raw()).delivery_location).toBeNull();
    expect(adapt({ ...raw(), delivery_location: { lat: 'x', lng: 106.698 } }).delivery_location).toBeNull();
  });

  it('trackingErrorKey/simulationErrorKey: TRACKING_SCHEMA_MISSING có khóa riêng, lỗi lạ giữ nguyên', async () => {
    const { trackingErrorKey } = await import('../api/adapters/tracking');
    expect(trackingErrorKey({ code: 'TRACKING_SCHEMA_MISSING', status: 503 })).toBe('schemaMissingError');
    expect(trackingErrorKey({ code: 'INTERNAL_ERROR', status: 500 })).toBeNull();
    expect(trackingErrorKey(null)).toBeNull();
    expect(simulationErrorKey({ code: 'TRACKING_SCHEMA_MISSING', status: 503 })).toBe('schemaMissing');
  });
});
