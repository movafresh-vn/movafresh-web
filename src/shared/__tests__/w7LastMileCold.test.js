import { describe, expect, it } from 'vitest';
import { createOpsApi } from '../api/opsApi';
import { OPS_ROUTES } from '../api/opsRoutes';
import { FLEET_MODE, HANDOVER_MODE, HUB_LABEL, logisticsError } from '../../ops/logisticsUi';
import { read } from './helpers/asyncScan';
import { fakeHttp } from './helpers/fakeHttp';

describe('W7-last-mile-0-4c: Chặng cuối 0–4°C, Đội xe, Điều phối & Mô phỏng', () => {
  it('OPS_ROUTES và opsApi khai báo đầy đủ route và payload mới (hỗ trợ shipperId = null & handover_mode)', async () => {
    expect(OPS_ROUTES.logShippers).toEqual(['GET', '/ops/logistics/shippers']);
    expect(OPS_ROUTES.logRouteAssign).toEqual(['PATCH', '/ops/logistics/routes/:id/assign']);
    expect(OPS_ROUTES.logLastMileMonitor).toEqual(['GET', '/ops/logistics/last-mile-monitor']);
    expect(OPS_ROUTES.logSimulate).toEqual(['POST', '/ops/logistics/simulate']);
    expect(OPS_ROUTES.logPlanConfig).toEqual(['GET', '/ops/logistics/plan-config']);
    expect(OPS_ROUTES.logSavePlanConfig).toEqual(['PATCH', '/ops/logistics/plan-config']);

    const http = fakeHttp({
      'GET /ops/logistics/shippers': { shippers: [] },
      'POST /ops/logistics/shippers': { shipper: { id: 'SH-05' } },
      'PATCH /ops/logistics/shippers/SH-05': { shipper: { id: 'SH-05', active: false } },
      'PATCH /ops/logistics/routes/B1%3As1%3AR1/assign': { routeId: 'B1:s1:R1', warnings: [] },
      'GET /ops/logistics/last-mile-monitor': { summary: {}, routes: [] },
      'POST /ops/logistics/simulate': { inputs: {}, longHaulOptions: [], lastMileTiers: [], bannedChannels: [] },
      'GET /ops/logistics/plan-config': { config: {}, warnings: [] },
      'PATCH /ops/logistics/plan-config': { config: {}, warnings: [] },
      'POST /shipper/stops/MV-10/call': { calls: 1, smsCount: 1 },
      'POST /shipper/stops/MV-10/deliver': { to: 'COMPLETED', temp_breach: false }
    });
    const a = createOpsApi({ http });

    await a.logistics.shippers();
    await a.logistics.createShipper(null, { name: 'Shipper Test', fleet_mode: 'shift_6h' });
    await a.logistics.updateShipper(null, { id: 'SH-05', active: false });
    await a.logistics.assignRoute(null, { routeId: 'B1:s1:R1', shipperId: null, hubCode: 'an_phu_cat_lai' });
    await a.logistics.lastMileMonitor(null, '2026-12-03');
    await a.logistics.simulate(null, { weekly_customers: 50, trips_per_week: 2, premium_share_pct: 30 });
    await a.logistics.planConfig();
    await a.logistics.savePlanConfig(null, { pricing: { price_status: 'confirmed' } });
    await a.shipper.callCustomer(null, { orderId: 'MV-10', channel: 'sms', note: 'Zalo' });
    await a.shipper.deliver(null, {
      orderId: 'MV-10',
      photo: 'delivery_proof/202612/p.jpg',
      tempC: 3.1,
      handoverMode: 'approved_reception_cool',
      alternateReceiverName: 'Bảo vệ Minh',
      hasCoolStorageConfirmed: true,
      customerConsentConfirmed: true
    });

    expect(http.calls[3].verb).toBe('PATCH');
    expect(http.calls[3].body).toEqual({ shipper_id: null, hub_code: 'an_phu_cat_lai' });
    expect(http.calls[8].body).toEqual({ channel: 'sms', note: 'Zalo' });
    expect(http.calls[9].body).toMatchObject({
      handover_mode: 'approved_reception_cool',
      alternate_receiver_name: 'Bảo vệ Minh',
      has_cool_storage_confirmed: true,
      customer_consent_confirmed: true
    });
  });

  it('ShipperView siết SOP 4 bước, cấm leave_at_door, có đồng hồ 120p và cảnh báo nhiệt 0–4°C; các SFC mới < 400 LOC', () => {
    const shipper = read('ops/views/shipper/ShipperView.vue');
    expect(shipper).not.toContain('leave_at_door');
    expect(shipper).toContain('approved_reception_cool');
    expect(shipper).toContain('customerConsentConfirmed');
    expect(shipper).toContain('hasCoolStorageConfirmed');
    expect(shipper).toContain('alternateReceiverName');
    expect(shipper).toContain('cold_deadline_at');
    expect(shipper).toContain('tempOutOfRange');

    const files = [
      'ops/views/shipper/ShipperView.vue',
      'ops/components/RouteBoard.vue',
      'ops/components/LastMileMonitorBar.vue',
      'ops/views/logistics/FleetHubView.vue',
      'ops/components/PlanScheduleHubCard.vue',
      'ops/components/CostSimulatorPanel.vue',
      'ops/views/logistics/CostKpiView.vue'
    ];
    for (const f of files) {
      const lines = read(f).split(/\r?\n/).length;
      expect(lines, `${f} quá 400 dòng (${lines})`).toBeLessThanOrEqual(400);
    }

    expect(FLEET_MODE.shift_6h).toBeTruthy();
    expect(HUB_LABEL.an_phu_cat_lai).toContain('An Phú');
    expect(HANDOVER_MODE.approved_reception_cool).toContain('nơi mát');
    expect(logisticsError({ code: 'LEAVE_AT_DOOR_FORBIDDEN' })).toContain('trước cửa');
    expect(logisticsError({ code: 'RECEPTION_CONSENT_REQUIRED' })).toContain('đồng ý');
  });
});
