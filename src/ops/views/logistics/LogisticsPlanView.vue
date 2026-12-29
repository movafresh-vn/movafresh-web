<template>
  <section>
    <h1>Phương án Logistics HCM — origin nhà máy đối tác KCN Hiệp Phước</h1>
    <p class="ops-muted proc-note">
      Semantics hiện tại: A/B giao trực tiếp từ nhà máy đối tác KCN Hiệp Phước, không qua kho/cross-dock/hub; C qua điểm gom Quận 7 như mốc trung gian; D kho trung chuyển/cross-dock chỉ khi đủ ngưỡng ổn định và có quyết định. An Phú/Cát Lái không phải mốc kho của phương án B. Số liệu chi phí là tham khảo lập kế hoạch, giá và vận hành cần xác nhận. Đơn mẫu <b>798.000đ/tuần</b> (20 suất · 4 người × 5 bữa) · tuần đầu khuyến mãi 711.000đ ·
      trọng lượng giao hàng 12kg/đơn (0,6kg/suất) · đóng gói 19.500đ/đơn (1 bộ thùng + gel, cần kiểm chứng trong chuyến chạy thử).
      Các số liệu dưới đây chỉ dùng lập kế hoạch; phí giao thanh toán do backend tính theo địa chỉ.
    </p>

    <!-- Tra cứu nhanh -->
    <section class="ops-card" aria-label="Tra cứu nhanh">
      <h2 class="plan-h2">Tra cứu nhanh</h2>
      <div class="field-grid">
        <div>
          <label for="lp-distance">Khoảng cách đã đo từ pickup/origin KCN Hiệp Phước (km)</label>
          <input
            id="lp-distance"
            v-model.number="roadDistance"
            class="ops-input"
            type="number"
            min="0"
            step="any"
            placeholder="VD: 3,5"
            data-testid="lp-distance"
          />
          <p v-if="feeZone" class="ops-ok" role="status" data-testid="lp-fee-result">
            Vùng {{ feeZone.id }} — mức tham khảo {{ fmt(feeZone.feeVnd) }}/đơn tuần; chưa phải báo giá.
          </p>
          <p v-else-if="roadDistance !== '' && roadDistance !== null" class="ops-error" role="status" data-testid="lp-fee-result">
            Cự ly phải là số không âm và hữu hạn.
          </p>
          <p v-else class="ops-muted">Nhập khoảng cách đã đo từ pickup/origin nhà máy đối tác KCN Hiệp Phước hoặc báo giá hãng; không suy từ quận/phường.</p>
        </div>
        <div>
          <label for="lp-customers">Nấc theo số khách/chuyến</label>
          <input
            id="lp-customers"
            v-model.number="customersPerTrip"
            class="ops-input"
            type="number"
            min="1"
            max="500"
            inputmode="numeric"
            data-testid="lp-customers"
          />
          <p v-if="tier" class="ops-ok" role="status" data-testid="lp-tier-result">
            Nấc {{ tier.id }} — {{ tier.customersPerTripLabel }} · {{ tier.tripsPerWeek }} chuyến/tuần ·
            logistics minh họa tại {{ tier.repCustomersPerTrip }} khách/chuyến <b>{{ fmt(tierTotalVnd(tier)) }}/đơn</b> ({{ tierSharePct(tier) }}% giá đơn) ·
            đóng góp {{ fmt(tierContributionVnd(tier)) }}/đơn.
          </p>
          <p v-else class="ops-muted">Nhập số khách mỗi chuyến để xem nấc và chi phí/đơn.</p>
        </div>
      </div>
    </section>

    <!-- Bảng quyết định theo quy mô -->
    <section class="ops-card" aria-label="Bảng quyết định theo quy mô">
      <h2 class="plan-h2">Bảng quyết định theo quy mô (khách/chuyến)</h2>
      <div class="ops-table-wrap">
        <table class="ops-table" data-testid="lp-tier-table">
          <thead>
            <tr><th>Nấc</th><th>Khách/chuyến</th><th class="r">Chuyến/tuần</th><th class="r">Chặng dài</th><th class="r">Thuê kho</th><th class="r">Nhân sự chia đơn</th><th class="r">Chặng cuối</th><th class="r">Đóng gói</th><th class="r">Tổng/đơn</th><th class="r">% giá đơn</th><th class="r">Đóng góp</th></tr>
          </thead>
          <tbody>
            <tr v-for="t in TIERS" :key="t.id" :class="{ 'row-hi': t.recommended }">
              <td>
                <strong>{{ t.name }}</strong>
                <span v-if="t.recommended" class="ops-pill ops-pill-ok">Khuyến nghị</span>
              </td>
              <td>{{ t.customersPerTripLabel }} <small class="ops-muted">(đại diện {{ t.repCustomersPerTrip }})</small></td>
              <td class="r">{{ t.tripsPerWeek }}</td>
              <td class="r">{{ fmt(t.longHaulVnd) }}<br /><small class="ops-muted">{{ t.longHaulNote }}</small></td>
              <td class="r">{{ t.hubRentVnd === 0 ? '0đ *' : fmt(t.hubRentVnd) }}<br /><small class="ops-muted">{{ t.hubRentNote }}</small></td>
              <td class="r">{{ fmt(tierHandlerVnd(t)) }}<br /><small class="ops-muted">450.000đ ÷ {{ t.repCustomersPerTrip }} khách</small></td>
              <td class="r">{{ fmt(t.lastMileVnd) }}<br /><small class="ops-muted">{{ t.lastMileNote }}</small></td>
              <td class="r">{{ fmt(t.packagingVnd) }}</td>
              <td class="r"><b>{{ fmt(tierTotalVnd(t)) }}</b></td>
              <td class="r">{{ tierSharePct(t) }}%</td>
              <td class="r">{{ fmt(tierContributionVnd(t)) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="ops-muted">
        Ranh giới B/C thống nhất mọi màn theo cấu hình máy chủ: ngưỡng gốc mặc định 40 đơn phân tán/chuyến, biên trễ mặc định 3 nên B giữ tới 43 và C bắt đầu từ 44 qua điểm gom Quận 7; sửa ngưỡng/biên trễ ở Cấu hình hybrid.
        * 0đ ở nấc A/B vì giao trực tiếp từ KCN Hiệp Phước, không qua kho/cross-dock/hub; nhân sự chia đơn tính riêng ở cột bên cạnh.
        Đóng góp = biên gộp ví dụ {{ fmt(STANDARD_ORDER.grossMarginVnd) }}/đơn (28% × 798.000đ) − tổng logistics.
        Điểm hòa vốn thuê hub: <b>{{ HUB_BREAKEVEN.ordersPerWeekMin }}–{{ HUB_BREAKEVEN.ordersPerWeekMax }} đơn/tuần</b>
        = {{ HUB_BREAKEVEN.customersPerTripMin }}–{{ HUB_BREAKEVEN.customersPerTripMax }} khách/chuyến ở {{ HUB_BREAKEVEN.tripsPerWeek }} chuyến/tuần.
        Bao xe lạnh chỉ từ <b>{{ CHARTER_THRESHOLD.customersPerTripMin }}–{{ CHARTER_THRESHOLD.customersPerTripMax }} khách/chuyến</b>.
      </p>
    </section>

    <!-- Bảng vùng phí giao -->
    <section class="ops-card" aria-label="Bảng vùng phí giao">
      <h2 class="plan-h2">Phí giao hàng theo cự ly (thu của khách/đơn tuần)</h2>
      <div class="ops-table-wrap">
        <table class="ops-table" data-testid="lp-fee-table">
          <thead><tr><th>Vùng</th><th>Cự ly đường</th><th class="r">Phí/đơn tuần</th><th>Ví dụ khu vực (minh họa)</th></tr></thead>
          <tbody>
            <tr v-for="(z, index) in FEE_ZONES" :key="z.id">
              <td><strong>Vùng {{ z.id }}</strong></td>
              <td>{{ index === 0 ? '≤ 3km' : z.maxKm === Infinity ? '> 12km' : `> ${FEE_ZONES[index - 1].maxKm}–${z.maxKm}km` }}</td>
              <td class="r"><b>{{ fmt(z.feeVnd) }}</b></td>
              <td>{{ z.examples }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="ops-muted">
        {{ FEE_REFERENCE_NOTE }}. Khách cao cấp (Quận 1, Phú Mỹ Hưng, Thảo Điền) <b>tạm gộp</b> vào giá theo cự ly như khách thường —
        An Phú/Cát Lái không phải mốc kho của phương án B hiện tại; kho trung chuyển chỉ thuộc phương án D khi đủ điều kiện. Phí tính theo cự ly đường thực tế, không theo tên quận.
      </p>
    </section>

    <!-- Hub + nhân sự -->
    <section class="ops-card" aria-label="Hub và nhân sự">
      <h2 class="plan-h2">Hub &amp; nhân sự chia đơn</h2>
      <div class="ops-table-wrap">
        <table class="ops-table" data-testid="lp-hub-table">
          <thead><tr><th>Hub</th><th>Khu vực</th><th>Nhiệt độ</th><th>Quy mô</th><th>Cách vận hành</th></tr></thead>
          <tbody>
            <tr v-for="h in HUBS" :key="h.id" :class="{ 'row-hi': h.status === 'main' }">
              <td>
                <strong>{{ h.name }}</strong>
                <span v-if="h.status === 'deferred'" class="ops-pill ops-pill-warn">Tạm hoãn</span>
              </td>
              <td>{{ h.area }}</td>
              <td>{{ h.tempC }}</td>
              <td>{{ h.size }}</td>
              <td>{{ h.mode }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="ops-muted">
        Nhân sự chia đơn tại điểm giao nhận: <b>{{ fmt(HANDLER_DAY_RATE_VND) }}/ngày giao hàng</b> (1 người, ca ~05h00–15h00:
        nhận hàng, kiểm đếm, chia đơn theo quận, bàn giao 2 khung + châm gel giữa trưa). Chi phí/đơn = 450.000đ ÷ khách/chuyến:
        A {{ fmt(tierHandlerVnd(TIERS[0])) }} · B {{ fmt(tierHandlerVnd(TIERS[1])) }} · C {{ fmt(tierHandlerVnd(TIERS[2])) }} · D {{ fmt(tierHandlerVnd(TIERS[3])) }}.
      </p>
    </section>

    <!-- Chặng cuối -->
    <section class="ops-card" aria-label="Chặng cuối">
      <h2 class="plan-h2">Chặng cuối (last-mile)</h2>
      <div class="ops-table-wrap">
        <table class="ops-table" data-testid="lp-lastmile-table">
          <thead><tr><th>Phương án</th><th>Chi tiết</th><th>Ghi chú</th></tr></thead>
          <tbody>
            <tr v-for="o in LAST_MILE_OPTIONS" :key="o.id">
              <td><strong>{{ o.name }}</strong></td>
              <td>{{ o.detail }}</td>
              <td><small class="ops-muted">{{ o.note }}</small></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="alert-bad" style="margin-top: 12px;" data-testid="lp-banned">
        <strong>Kênh CẤM tuyệt đối cho thịt tươi 0–4°C:</strong>
        <span v-for="b in BANNED_CHANNELS" :key="b.name"> • {{ b.name }}: {{ b.reason }}</span>
      </div>
    </section>

    <!-- Trục thời gian & khung giờ -->
    <section class="ops-card" aria-label="Trục thời gian và khung giờ">
      <h2 class="plan-h2">Trục thời gian vận hành &amp; khung giờ giao</h2>
      <div class="ops-table-wrap">
        <table class="ops-table" data-testid="lp-timeline-table">
          <thead><tr><th>Giờ</th><th>Việc</th></tr></thead>
          <tbody>
            <tr v-for="s in MASTER_TIMELINE" :key="s.time + s.step">
              <td class="mono">{{ s.time }}</td>
              <td>{{ s.step }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <h3 style="margin-top: 14px;">{{ DELIVERY_WINDOWS.ab.title }}</h3>
      <ul>
        <li v-for="w in DELIVERY_WINDOWS.ab.windows" :key="w.label">
          <b>{{ w.label }} {{ w.time }}</b> — {{ w.note }}
        </li>
        <li>
          <b>{{ DELIVERY_WINDOWS.ab.eveningException.label }}</b> — chỉ mở khi đủ 3 điều kiện:
          <ul>
            <li v-for="c in DELIVERY_WINDOWS.ab.eveningException.conditions" :key="c">{{ c }}</li>
          </ul>
        </li>
      </ul>
      <h3 style="margin-top: 14px;">{{ DELIVERY_WINDOWS.cd.title }}</h3>
      <ul>
        <li v-for="w in DELIVERY_WINDOWS.cd.windows" :key="w.label">
          <b>{{ w.label }} {{ w.time }}</b> — {{ w.note }}
        </li>
      </ul>
      <p class="ops-muted">{{ DELIVERY_WINDOWS.cd.note }}</p>
    </section>

    <!-- Nguyên tắc cứng -->
    <section class="ops-card" aria-label="Nguyên tắc cứng">
      <h2 class="plan-h2">6 nguyên tắc cứng</h2>
      <ol>
        <li v-for="(r, i) in HARD_RULES" :key="i">{{ r }}</li>
      </ol>
    </section>

    <!-- Mô phỏng đơn test — chỉ ở bản dev (import.meta.env.DEV). -->
    <DevSimulationPanel
      v-if="isDev" :week-id="devWeekId"
      @simulated="(r) => { if (r.week_id != null) devWeekId = String(r.week_id); }"
    />
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { fmt } from '../../../shared/utils/formatters';
import DevSimulationPanel from '../../../components/tracking/DevSimulationPanel.vue';
import {
  BANNED_CHANNELS,
  CHARTER_THRESHOLD,
  DELIVERY_WINDOWS,
  FEE_REFERENCE_NOTE,
  FEE_ZONES,
  HANDLER_DAY_RATE_VND,
  HARD_RULES,
  HUB_BREAKEVEN,
  HUBS,
  LAST_MILE_OPTIONS,
  MASTER_TIMELINE,
  STANDARD_ORDER,
  TIERS,
  feeZoneForRoadDistance,
  tierContributionVnd,
  tierForCustomersPerTrip,
  tierHandlerVnd,
  tierSharePct,
  tierTotalVnd
} from '../../../shared/data/logistics';

const roadDistance = ref(null);
const customersPerTrip = ref(null);

// Mô phỏng đơn test (chỉ dev): mã tuần test nhập trong panel, panel tự cập nhật sau bước "Tạo đơn test".
const isDev = import.meta.env.DEV;
const devWeekId = ref('');

const feeZone = computed(() => feeZoneForRoadDistance(roadDistance.value));
const tier = computed(() =>
  customersPerTrip.value ? tierForCustomersPerTrip(customersPerTrip.value) : null
);
</script>

<style scoped>
.proc-note { margin: 0 0 12px; }
.field-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.field-grid label { display: block; font-weight: 700; margin-bottom: 6px; }
.field-grid p { margin: 8px 0 0; font-size: 14px; line-height: 1.45; }
.ops-card { margin-bottom: 14px; }
.ops-card ol { margin: 4px 0 0; padding-left: 20px; display: grid; gap: 6px; }
.ops-card ul { margin: 4px 0 0; padding-left: 20px; display: grid; gap: 6px; }
.ops-card ul ul { margin-top: 4px; }
.mono { font-variant-numeric: tabular-nums; white-space: nowrap; }
@media (max-width: 720px) {
  .field-grid { grid-template-columns: 1fr; }
}
</style>
