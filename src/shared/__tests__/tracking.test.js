import { describe, expect, it } from 'vitest';
import {
  SIMULATION_STEPS,
  adaptTracking,
  currentStepKey,
  isValidSimulationStep,
  normalizeSteps,
  pollIntervalFor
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
