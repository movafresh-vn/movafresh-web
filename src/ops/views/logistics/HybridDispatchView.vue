<template>
  <section data-testid="hybrid-dispatch-view">
    <h1>Điều phối chuyến</h1>
    <p class="ops-muted proc-note">
      MOVA Fresh hybrid: <b>A</b> giao thẳng điểm tòa/điểm gom khách tập trung · <b>B</b> tuyến trực tiếp phân tán ≤ ngưỡng B→C ·
      <b>C</b> hybrid qua điểm gom Quận 7 &gt; ngưỡng B→C (từ ngưỡng + 1) · <b>D</b> cross-dock/kho lạnh cố định khi vượt ngưỡng cao ổn định
      (chỉ xét thuê, hệ thống không tự thuê kho). Hệ thống đề xuất phương án theo từng nhóm đơn, người ghi đè được kèm lý do.
      Ngưỡng và bảng giá sửa ở <RouterLink to="/logistics/cau-hinh-hybrid">Cấu hình hybrid A/B/C/D</RouterLink>.
      Giá để trống là chưa có báo giá, không phải 0đ.
    </p>

    <form class="field-grid" novalidate @submit.prevent="load">
      <div>
        <label for="hd-date">Ngày giao</label>
        <input id="hd-date" v-model="date" class="ops-input" type="date" data-testid="hd-date" @change="onDateChange" />
      </div>
      <div>
        <label for="hd-window">Khung giờ</label>
        <select id="hd-window" v-model="windowFilter" class="ops-input" data-testid="hd-window" @change="load">
          <option value="">Tất cả khung giờ</option>
          <option v-for="w in knownWindows" :key="w.window_key" :value="w.window_key">{{ w.window_label }} ({{ w.window_key }})</option>
        </select>
      </div>
      <div>
        <button class="ops-btn" type="submit" :disabled="loading" data-testid="hd-reload">{{ loading ? 'Đang tải…' : 'Tải lại điều phối' }}</button>
      </div>
    </form>

    <p v-if="error" class="ops-error" role="alert" data-testid="hd-error">
      Chưa tải được điều phối ngày {{ date }}: {{ error }}
      <button class="ops-btn" type="button" @click="load">Thử lại</button>
    </p>
    <p v-if="ok" class="ops-ok" role="status" data-testid="hd-ok">{{ ok }}</p>
    <p v-if="loading" class="ops-muted">Đang tải nhóm đơn, phương án đề xuất và chi phí/đơn…</p>

    <template v-if="data">
      <p v-if="configLine" class="ops-muted" data-testid="hd-config">{{ configLine }}</p>
      <p class="ops-muted" data-testid="hd-pickup-point">
        Điểm lấy hàng đang dùng: <b>{{ pickupPointText(pickupPoint) }}</b>
        <span v-if="pickupPoint" class="ops-pill" :class="pickupPoint.is_dev ? 'ops-pill-warn' : 'ops-pill-ok'" data-testid="hd-pickup-flag">
          {{ pickupPoint.is_dev ? 'DEV-giả định' : 'Điểm thật' }}
        </span>
        <span v-if="!pickupPoint"> Sửa ở <RouterLink to="/logistics/cau-hinh-hybrid">Cấu hình hybrid</RouterLink>.</span>
      </p>
      <p v-if="pickupPoint?.is_dev" class="ops-error" role="alert" data-testid="hd-pickup-dev-warning">
        Cảnh báo: điểm lấy hàng DEV-giả định chỉ dùng cho Sandbox — Production sẽ chặn đặt/giao với điểm này.
        Đổi sang điểm thật ở Cấu hình hybrid trước khi chạy Production.
      </p>

      <div v-for="(w, i) in rescueWarnings" :key="i" class="ops-error" role="alert" :data-testid="isRescueWarning(w) ? 'hd-rescue-warning' : 'hd-warning'">
        {{ isRescueWarning(w) ? 'Cảnh báo đơn cứu vượt ngưỡng: ' : 'Cảnh báo: ' }}{{ w.message }}
        <span v-if="isRescueWarning(w)">Phương án đã khoá không tự đổi — điều phối viên quyết định ghi đè kèm lý do nếu cần.</span>
      </div>

      <section class="ops-card" aria-label="Thanh chuyến theo khung giờ">
        <h2>Chuyến theo khung giờ ngày {{ date }}</h2>
        <p v-if="!data.windows.length" class="ops-muted" data-testid="hd-empty">
          Chưa có nhóm đơn nào cho ngày {{ date }}{{ windowFilter ? `, khung ${windowFilter}` : '' }}.
          Có thể chưa có đơn chốt cho ngày này, hoặc máy chủ chưa có dữ liệu điều phối. Chọn ngày khác hoặc tải lại sau chốt sổ.
        </p>
        <div v-else class="hd-window-grid">
          <article v-for="w in data.windows" :key="w.window_key" class="hd-window" :data-testid="`hd-window-${w.window_key}`">
            <h3>{{ w.window_label }}</h3>
            <p>
              <b>{{ w.order_count }} đơn</b> · {{ w.group_count }} nhóm ·
              tập trung {{ pctText(w.concentrated_pct) }}
            </p>
            <p>
              Đề xuất: {{ w.proposed_plans.length ? w.proposed_plans.map((p) => PLAN_SHORT[p]).join(', ') : '—' }}<br />
              Hiện tại: {{ w.plans.length ? w.plans.map((p) => PLAN_SHORT[p]).join(', ') : '—' }}
            </p>
            <p>
              Chi phí/đơn hiện tại:
              <b>{{ w.cost_per_order_vnd == null ? 'Chưa có báo giá' : `${fmt(w.cost_per_order_vnd)}/đơn` }}</b>
              <span v-if="w.cost_partial" class="ops-muted">(một phần nhóm chưa có báo giá, chưa tính vào)</span>
            </p>
            <p><span class="ops-pill" :class="statusPill(w.status)">{{ DISPATCH_STATUS_LABELS[w.status] }}</span></p>
          </article>
        </div>

        <div class="hd-lock">
          <p class="ops-muted">
            <b>Khoá phương án</b> dùng tại mốc chốt sổ (mặc định 08:00 ngày D-2): sau khoá, đơn cứu vào lô không tự đổi
            phương án cả nhóm mà chỉ cảnh báo. Khi test local, đưa <b>đồng hồ dev</b> tới mốc chốt sổ rồi mới khoá —
            <b>không chốt/khoá sớm</b> trước mốc để tránh khoá nhầm số đơn chưa đủ.
          </p>
          <template v-if="!confirmLock">
            <button class="ops-btn ops-btn-primary" type="button" :disabled="locking || allLocked || !data.groups.length" data-testid="hd-lock" @click="confirmLock = true">
              {{ allLocked ? `Phương án ngày ${date} đã khoá` : `Khoá phương án ngày ${date}` }}
            </button>
          </template>
          <template v-else>
            <p class="ops-error" role="alert">
              Xác nhận khoá phương án mọi nhóm ngày {{ date }} tại mốc chốt sổ? Sau khoá chỉ đổi được bằng ghi đè kèm lý do.
            </p>
            <div class="hd-actions">
              <button class="ops-btn ops-btn-primary" type="button" :disabled="locking" data-testid="hd-lock-confirm" @click="lock">
                {{ locking ? 'Đang khoá…' : 'Xác nhận khoá phương án' }}
              </button>
              <button class="ops-btn" type="button" :disabled="locking" @click="confirmLock = false">Huỷ, chưa khoá</button>
            </div>
          </template>
        </div>
      </section>

      <section class="ops-card" aria-label="Phí giao khách trả">
        <h2>Phí giao khách trả (hiển thị riêng)</h2>
        <p class="ops-muted">
          {{ data.customer_fee_note || 'Phí giao khách trả theo khoảng cách, hiển thị riêng cạnh chi phí, không trừ thẳng vào chi phí logistics/đơn.' }}
        </p>
        <ul class="hd-fee-list">
          <li v-for="(t, i) in data.customer_fees" :key="i">
            <span v-if="t.label">{{ t.label }}: </span><b>{{ fmt(t.fee_vnd) }}</b>
          </li>
        </ul>
      </section>

      <section aria-label="Bảng nhóm đơn">
        <h2>Nhóm đơn và so sánh chi phí 4 phương án</h2>
        <p v-if="!data.groups.length" class="ops-muted">Chưa có nhóm đơn để so sánh phương án cho lựa chọn hiện tại.</p>
        <article v-for="g in data.groups" :key="groupId(g)" class="ops-card hd-group" :data-testid="`hd-group-${g.group_key || g.label}`">
          <div class="hd-group-head">
            <h3>{{ g.label }}</h3>
            <span class="ops-pill" :class="statusPill(g.status)">{{ DISPATCH_STATUS_LABELS[g.status] }}</span>
          </div>
          <p class="ops-muted">
            Khung {{ g.window_label }}<span v-if="g.window_key"> ({{ g.window_key }})</span> ·
            <b>{{ g.order_count }} đơn</b><span v-if="g.capacity"> / sức chứa {{ g.capacity }}</span> ·
            tập trung {{ pctText(g.concentrated_pct) }}
          </p>
          <p>
            Phương án đề xuất: <b>{{ g.proposed_plan ? PLAN_LABELS[g.proposed_plan] : '—' }}</b> ·
            Phương án hiện tại: <b>{{ g.plan ? PLAN_LABELS[g.plan] : '—' }}</b>
          </p>
          <p v-if="g.pending_order_count" class="ops-error" role="alert" data-testid="hd-pending-orders">
            {{ g.pending_order_count }} đơn chờ trừ tiền vẫn hiện ở đây nhưng chưa vào chuyến/snapshot chốt sổ.
          </p>
          <ul v-if="g.orders?.length" data-testid="hd-order-codes">
            <li v-for="o in g.orders" :key="o.order_code" class="hd-order">
              <b>{{ o.order_code }}</b><span v-if="o.customer_name"> · {{ o.customer_name }}</span> · {{ o.district || 'chưa rõ quận' }} ·
              <span class="ops-pill" :class="o.dispatchable ? 'ops-pill-ok' : 'ops-pill-warn'">{{ o.payment_label_vi }}</span>
              <span v-if="o.amount_needed_vnd != null"> · còn thiếu {{ fmt(o.amount_needed_vnd) }}</span>
              <span v-if="o.plan"> · {{ PLAN_LABELS[o.plan] }}</span>
              <span v-if="o.delivery_window_label"> · khung {{ o.delivery_window_label }}</span>
              <span class="hd-order-distance" data-testid="hd-order-distance">{{ dispatchDistanceText(o) }}</span>
              <span class="hd-order-fee" data-testid="hd-order-fee-basis">
                {{ joinSentences(`Phí giao khách trả: ${deliveryFeeAmountText(o)}`, `Cơ sở tính: ${deliveryFeeAdminText(o)}`, o.delivery_fee_note_vi) }}
              </span>
              <span v-if="o.delivery_address" class="hd-order-address">Địa chỉ giao: {{ o.delivery_address }} · {{ deliveryAddressSourceText(o.delivery_address_source) }}</span>
              <span v-else class="hd-order-address">Máy chủ chưa trả địa chỉ giao/nguồn địa chỉ cho đơn này.</span>
              <span class="hd-auto" :data-testid="`hd-auto-${o.order_code}`">
                <b>Tự động đặt hãng:</b> {{ o.auto_dispatch?.label_vi || 'Chưa xác nhận sẵn sàng giao' }}
                <template v-if="o.auto_dispatch?.factory_ready_at"> · nhà máy sẵn sàng lúc {{ fmtTime(o.auto_dispatch.factory_ready_at) }} (giờ VN)</template>
                <template v-if="o.auto_dispatch?.carrier_order_id"> · mã hãng {{ o.auto_dispatch.carrier_order_id }}</template>
                <template v-if="o.auto_dispatch?.carrier_fee_vnd != null"> · phí hãng {{ fmt(o.auto_dispatch.carrier_fee_vnd) }}</template>
                <template v-if="o.auto_dispatch?.attempts"> · đã thử {{ o.auto_dispatch.attempts }} lần</template>
                <template v-if="o.auto_dispatch?.last_error_label_vi"> · chẩn đoán/lỗi gần nhất: {{ o.auto_dispatch.last_error_label_vi }}</template>
                <template v-if="o.auto_dispatch?.last_error_code"> · mã lỗi {{ o.auto_dispatch.last_error_code }}</template>
                <template v-if="o.auto_dispatch?.next_retry_after_seconds"> · thử lại sau khoảng {{ o.auto_dispatch.next_retry_after_seconds }} giây</template>
                <template v-if="o.auto_dispatch?.next_retry_at"> · thử lại lúc {{ fmtTime(o.auto_dispatch.next_retry_at) }} (giờ VN)</template>
                <template v-if="o.auto_dispatch?.updated_at"> · cập nhật lúc {{ fmtTime(o.auto_dispatch.updated_at) }} (giờ VN)</template>
                <template v-if="o.auto_dispatch?.environment"> · môi trường {{ o.auto_dispatch.environment === 'sandbox' ? 'Sandbox' : o.auto_dispatch.environment === 'production' ? 'Production' : o.auto_dispatch.environment }}</template>
                <template v-if="o.auto_dispatch?.shipper_name"> · shipper {{ o.auto_dispatch.shipper_name }}</template>
                <template v-if="o.auto_dispatch?.shipper_location?.lat != null"> · đã có vị trí shipper<template v-if="o.auto_dispatch.shipper_location.updated_at"> lúc {{ fmtTime(o.auto_dispatch.shipper_location.updated_at) }} (giờ VN)</template></template>
                <template v-else-if="['booked','shipper_assigned','picking_up','delivering'].includes(o.auto_dispatch?.status)"> · đang chờ vị trí shipper (hãng chưa gửi GPS)</template>
                <a v-if="safeTrackingUrl(o.auto_dispatch?.tracking_url)" :href="o.auto_dispatch.tracking_url" target="_blank" rel="noopener noreferrer"> · xem hành trình hãng</a>
              </span>
              <span class="hd-auto-actions">
                <template v-if="confirmAuto[o.order_code]">
                  <span class="ops-error" role="alert">{{ confirmAutoText(o) }}</span>
                  <button class="ops-btn ops-btn-primary" type="button" :disabled="autoBusy[o.order_code]" :data-testid="`hd-auto-confirm-${o.order_code}`" @click="runAuto(o, confirmAuto[o.order_code])">
                    {{ autoBusy[o.order_code] ? 'Đang gửi…' : 'Xác nhận' }}
                  </button>
                  <button class="ops-btn" type="button" :disabled="autoBusy[o.order_code]" @click="confirmAuto[o.order_code] = ''">Chưa làm</button>
                </template>
                <template v-else>
                  <button v-if="autoDispatchActions(o).can_confirm_ready" class="ops-btn ops-btn-primary" type="button" :disabled="!o.dispatchable || autoBusy[o.order_code]" :data-testid="`hd-factory-ready-${o.order_code}`" @click="confirmAuto[o.order_code] = 'factory_ready'">Xác nhận sẵn sàng giao</button>
                  <button v-if="autoDispatchActions(o).can_retry" class="ops-btn ops-btn-primary" type="button" :disabled="autoBusy[o.order_code]" :data-testid="`hd-auto-retry-${o.order_code}`" @click="confirmAuto[o.order_code] = 'retry'">Thử đặt lại tự động</button>
                  <button v-if="autoDispatchActions(o).can_fallback" class="ops-btn" type="button" :disabled="autoBusy[o.order_code]" :data-testid="`hd-auto-fallback-${o.order_code}`" @click="confirmAuto[o.order_code] = 'fallback'">Chuyển dự phòng thủ công</button>
                  <button v-if="autoDispatchActions(o).can_cancel" class="ops-btn" type="button" :disabled="autoBusy[o.order_code]" :data-testid="`hd-auto-cancel-${o.order_code}`" @click="confirmAuto[o.order_code] = 'cancel'">Hủy đặt hãng</button>
                </template>
                <span v-if="autoErrors[o.order_code]" class="ops-error" role="alert">{{ autoErrors[o.order_code] }}</span>
              </span>
            </li>
          </ul>
          <p v-else-if="g.order_codes?.length" data-testid="hd-order-codes">Mã đơn: {{ g.order_codes.join(', ') }}</p>
          <p v-if="g.missing_order_code_count" class="ops-error" role="alert" data-testid="hd-missing-order-codes">
            Máy chủ đếm {{ g.order_count }} đơn trong nhóm này nhưng chỉ trả mã cho {{ g.order_count - g.missing_order_code_count }} đơn — còn {{ g.missing_order_code_count }} đơn chưa có mã MV-… trong phản hồi điều phối. Backend cần trả orders[].order_code (kèm payment_state, delivery_fee_vnd, delivery_fee_zone) cho mọi đơn, kể cả đơn chờ trừ tiền.
          </p>
          <p v-if="g.reason_line" data-testid="hd-reason">Lý do: {{ g.reason_line }}</p>
          <p v-if="g.override_reason" class="ops-muted">Lý do ghi đè đã ghi: {{ g.override_reason }}</p>
          <div v-for="(w, i) in g.warnings" :key="i" class="ops-error" role="alert">
            {{ isRescueWarning(w) ? 'Cảnh báo đơn cứu vượt ngưỡng: ' : 'Cảnh báo: ' }}{{ w.message }}
          </div>

          <div class="ops-table-wrap">
            <table class="ops-table">
              <thead>
                <tr>
                  <th>Phương án</th><th>Tổng chi phí/đơn</th><th>Tuyến trục/đơn</th>
                  <th>Điểm gom + chia hàng/đơn</th><th>Chặng cuối/đơn</th><th>Gel/bao bì/đơn</th><th>Nguồn giá</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in PLANS" :key="p" :class="{ 'row-hi': p === g.plan }">
                  <td>
                    <b>{{ PLAN_SHORT[p] }}</b>
                    <span v-if="p === g.plan" class="ops-pill ops-pill-ok">đang chọn</span>
                    <span v-if="p === g.proposed_plan && p !== g.plan" class="ops-pill ops-pill-warn">đề xuất</span>
                    <span v-if="p === cheapestPricedPlan(g)" class="ops-pill">rẻ nhất trong các phương án có giá</span>
                  </td>
                  <td><b>{{ costCellText(g.cost_per_order[p], fmt).replace(/ \(.*\)$/, '') }}</b></td>
                  <td>{{ layerText(g.cost_per_order[p].trunk_vnd, fmt) }}</td>
                  <td>{{ layerText(g.cost_per_order[p].collection_sorting_vnd, fmt) }}</td>
                  <td>{{ layerText(g.cost_per_order[p].last_mile_vnd, fmt) }}</td>
                  <td>{{ layerText(g.cost_per_order[p].gel_vnd, fmt) }}</td>
                  <td>{{ g.cost_per_order[p].price_label }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="ops-muted">
            Phí khách trả riêng: {{ g.customer_fees.map((t) => `${t.label ? `${t.label} ` : ''}${fmt(t.fee_vnd)}`).join(' · ') }}
            <span v-if="g.customer_fee_note">— {{ g.customer_fee_note }}</span>
          </p>

          <form class="field-grid" novalidate :data-testid="`hd-override-${g.group_key || g.label}`" @submit.prevent="override(g)">
            <div>
              <label :for="`ov-plan-${groupId(g)}`">Ghi đè phương án cho nhóm này</label>
              <select :id="`ov-plan-${groupId(g)}`" v-model="overrideForms[groupId(g)].plan" class="ops-input" :data-testid="`ov-plan-${g.group_key || g.label}`">
                <option value="">— Chọn phương án ghi đè —</option>
                <option v-for="p in PLANS" :key="p" :value="p" :disabled="p === g.plan">{{ PLAN_LABELS[p] }}{{ p === g.plan ? ' (hiện tại)' : '' }}</option>
              </select>
              <p v-if="overrideErrors[groupId(g)]?.plan" class="ops-error">{{ overrideErrors[groupId(g)].plan }}</p>
            </div>
            <div>
              <label :for="`ov-reason-${groupId(g)}`">Lý do ghi đè (bắt buộc)</label>
              <input
                :id="`ov-reason-${groupId(g)}`" v-model="overrideForms[groupId(g)].reason" class="ops-input" autocomplete="off"
                placeholder="Ví dụ: xe hỏng, điểm gom đóng, thời tiết…" :data-testid="`ov-reason-${g.group_key || g.label}`"
              />
              <p v-if="overrideErrors[groupId(g)]?.reason" class="ops-error">{{ overrideErrors[groupId(g)].reason }}</p>
            </div>
            <div>
              <button class="ops-btn" type="submit" :disabled="overrideBusy[groupId(g)] || !g.group_key || !g.window_key" :data-testid="`ov-submit-${g.group_key || g.label}`">
                {{ overrideBusy[groupId(g)] ? 'Đang ghi đè…' : 'Ghi đè phương án' }}
              </button>
            </div>
          </form>
          <p v-if="!g.group_key || !g.window_key" class="ops-muted">Máy chủ chưa trả đủ window_key/group_key cho nhóm này nên chưa ghi đè được.</p>
        </article>
      </section>
    </template>

    <HybridCarrierPanel />
    <HybridActualCostsPanel :date="date" :groups="data?.groups || []" :windows="knownWindows" />
    <!-- Mô phỏng đơn test: chỉ bản dev, không hiện ở production. -->
    <DevSimulationPanel v-if="isDev" :week-id="devWeekId" @simulated="(r) => { if (r.week_id != null) devWeekId = String(r.week_id); }" />
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { api } from '../../../shared/api';
import { ctx } from '../../session';
import { fmt } from '../../../shared/utils/formatters';
import { dayKey, fmtDeadline, serverNow } from '../../../shared/utils/time';
import { autoDispatchErrorText, logisticsError } from '../../logisticsUi';
import {
  DISPATCH_STATUS_LABELS, PLAN_LABELS, PLAN_SHORT, PLANS, autoDispatchActions, cheapestPricedPlan, costCellText,
  dispatchDistanceText, isRescueWarning, layerText, normalizeDispatchResponse, pctText, validateOverride
} from '../../hybridDispatchUi';
import { normalizePickupPoint, pickupPointText } from '../../hybridConfigUi';
import { deliveryAddressSourceText, deliveryFeeAdminText, deliveryFeeAmountText, joinSentences } from '../../../shared/domain/chargeLabels';
import HybridCarrierPanel from '../../components/HybridCarrierPanel.vue';
import HybridActualCostsPanel from '../../components/HybridActualCostsPanel.vue';
import DevSimulationPanel from '../../../components/tracking/DevSimulationPanel.vue';

const date = ref(dayKey(serverNow()));
const windowFilter = ref('');
const data = ref(null);
const knownWindows = ref([]);
const loading = ref(true);
const locking = ref(false);
const confirmLock = ref(false);
const error = ref('');
const ok = ref('');
const overrideForms = reactive({});
const overrideErrors = reactive({});
const overrideBusy = reactive({});
const configPickupPoint = ref(null);
const confirmAuto = reactive({});
const autoBusy = reactive({});
const autoErrors = reactive({});
const isDev = import.meta.env.DEV;
const devWeekId = ref('');
const fmtTime = (iso) => fmtDeadline(new Date(iso));
const safeTrackingUrl = (url) => typeof url === 'string' && /^https:\/\//.test(url);
const confirmAutoText = (o) => {
  const action = confirmAuto[o.order_code];
  const env = o.auto_dispatch?.environment;
  const envText = env === 'production' ? ' Môi trường Production: thao tác này tác động đơn hãng thật.'
    : env === 'sandbox' ? ' Môi trường Sandbox.' : '';
  if (action === 'factory_ready') return `Xác nhận nhà máy đã sẵn sàng giao đơn ${o.order_code}? Hệ thống sẽ tự báo giá rồi đặt Lalamove ngay.${envText}`;
  if (action === 'retry') return `Thử báo giá + đặt Lalamove lại tự động cho đơn ${o.order_code}?${envText}`;
  if (action === 'fallback') return `Chuyển đơn ${o.order_code} sang dự phòng thủ công (đặt hãng tay ở panel hãng bên dưới)? Hệ thống ngừng tự đặt lại.`;
  return `Hủy đặt hãng cho đơn ${o.order_code}?${envText}`;
};
let autoPollTimer = null;
function scheduleAutoPoll() {
  if (autoPollTimer) clearTimeout(autoPollTimer);
  const statuses = (data.value?.groups || []).flatMap((g) => g.orders.map((o) => o.auto_dispatch?.status));
  // Đang báo giá/đặt hãng: 5 giây. Đã đặt hãng/đang chờ GPS shipper: 10 giây
  // để vị trí thật hiện lên không cần tải lại tay.
  if (statuses.some((s) => ['ready', 'quoting', 'booking', 'retrying'].includes(s))) {
    autoPollTimer = setTimeout(() => { void load({ silent: true }); }, 5000);
  } else if (statuses.some((s) => ['booked', 'shipper_assigned', 'picking_up', 'picked_up', 'delivering'].includes(s))) {
    autoPollTimer = setTimeout(() => { void load({ silent: true }); }, 10000);
  }
}
async function runAuto(o, action) {
  if (!action || autoBusy[o.order_code]) return;
  autoBusy[o.order_code] = true;
  autoErrors[o.order_code] = '';
  const key = `auto-${action}-${o.order_code}-${Date.now().toString(36)}`;
  try {
    const fn = action === 'factory_ready' ? api.ops.logistics.factoryReady
      : action === 'retry' ? api.ops.logistics.autoDispatchRetry
      : action === 'fallback' ? api.ops.logistics.autoDispatchFallback
      : api.ops.logistics.autoDispatchCancel;
    await fn(ctx.value, { order_code: o.order_code }, key);
    ok.value = action === 'factory_ready'
      ? `Đã xác nhận sẵn sàng giao đơn ${o.order_code} — hệ thống đang tự báo giá/đặt Lalamove.`
      : action === 'retry' ? `Đang thử đặt hãng lại tự động cho đơn ${o.order_code}.`
      : action === 'fallback' ? `Đã chuyển đơn ${o.order_code} sang dự phòng thủ công.`
      : `Đã gửi yêu cầu hủy đặt hãng cho đơn ${o.order_code}.`;
    confirmAuto[o.order_code] = '';
    await load({ silent: true });
  } catch (e) {
    autoErrors[o.order_code] = autoDispatchErrorText(e, {
      actionLabel: action === 'factory_ready' ? 'Xác nhận sẵn sàng giao'
        : action === 'retry' ? 'Thử đặt lại tự động'
        : action === 'fallback' ? 'Chuyển dự phòng thủ công' : 'Hủy đặt hãng',
      orderCode: o.order_code
    });
  } finally {
    autoBusy[o.order_code] = false;
  }
}

const groupId = (g) => `${g.window_key}|${g.group_key || g.label}`;
const statusPill = (s) => (s === 'locked' ? 'ops-pill-ok' : s === 'override' ? 'ops-pill-warn' : '');
const allLocked = computed(() => Boolean(data.value?.groups.length) && data.value.groups.every((g) => g.status === 'locked'));
const rescueWarnings = computed(() => (data.value
  ? [...data.value.warnings, ...data.value.groups.flatMap((g) => g.warnings).filter(isRescueWarning)]
  : []));
// Điểm lấy hàng: ưu tiên bản trong phản hồi điều phối, thiếu thì lấy từ cấu hình hybrid.
const pickupPoint = computed(() => data.value?.pickup_point || configPickupPoint.value);
const configLine = computed(() => {
  const c = data.value?.config || {};
  const parts = [];
  if (c.cluster_min_orders != null) parts.push(`cụm A tối thiểu ${c.cluster_min_orders} đơn/điểm`);
  if (c.threshold_label_vi) parts.push(c.threshold_label_vi); else if (c.threshold_b_to_c_orders != null) parts.push(`B ≤ ${c.threshold_b_to_c_orders} đơn phân tán/chuyến, C > ${c.threshold_b_to_c_orders} (từ ${c.threshold_b_to_c_orders + 1})`);
  if (c.threshold_c_to_d_orders != null) parts.push(`ngưỡng xét D ${c.threshold_c_to_d_orders} khách/chuyến`);
  if (c.auto_switch_enabled != null) parts.push(c.auto_switch_enabled ? 'tự chuyển tại chốt sổ đang bật' : 'tự chuyển đang tắt, hệ thống chỉ đề xuất');
  return parts.length ? `Cấu hình đang hiệu lực: ${parts.join(' · ')}.` : '';
});

function apply(raw) {
  data.value = normalizeDispatchResponse(raw);
  if (data.value.date && data.value.date !== date.value && !windowFilter.value) date.value = data.value.date;
  const seen = new Map(knownWindows.value.map((w) => [w.window_key, w]));
  for (const w of data.value.windows) if (w.window_key) seen.set(w.window_key, { window_key: w.window_key, window_label: w.window_label });
  knownWindows.value = [...seen.values()];
  for (const g of data.value.groups) {
    overrideForms[groupId(g)] ??= { plan: '', reason: '' };
  }
}

async function load({ silent = false } = {}) {
  if (!silent) loading.value = true;
  error.value = '';
  try {
    apply(await api.ops.logistics.dispatch(ctx.value, { date: date.value, window: windowFilter.value || null }));
  } catch (e) {
    if (!silent) data.value = normalizeDispatchResponse(null);
    error.value = logisticsError(e);
  } finally {
    loading.value = false;
    scheduleAutoPoll();
  }
}
async function loadPickupPoint() {
  try {
    configPickupPoint.value = normalizePickupPoint(await api.ops.logistics.hybridConfig(ctx.value));
  } catch {
    configPickupPoint.value = null; // panel hãng bên dưới đã báo lỗi tải cấu hình riêng
  }
}
onMounted(() => { void load(); void loadPickupPoint(); });
onBeforeUnmount(() => { if (autoPollTimer) clearTimeout(autoPollTimer); });

function onDateChange() {
  windowFilter.value = '';
  knownWindows.value = [];
  confirmLock.value = false;
  ok.value = '';
  void load();
}

async function override(g) {
  const id = groupId(g);
  const form = overrideForms[id] || { plan: '', reason: '' };
  overrideErrors[id] = validateOverride({ plan: form.plan, reason: form.reason, currentPlan: g.plan });
  if (Object.keys(overrideErrors[id]).length) return;
  overrideBusy[id] = true;
  error.value = '';
  ok.value = '';
  try {
    await api.ops.logistics.overrideDispatch(ctx.value, {
      delivery_date: date.value,
      window_key: g.window_key,
      group_key: g.group_key,
      plan: form.plan,
      reason: form.reason.trim()
    });
    ok.value = `Đã ghi đè nhóm ${g.label} sang phương án ${form.plan} kèm lý do.`;
    overrideForms[id] = { plan: '', reason: '' };
    await load();
  } catch (e) {
    error.value = logisticsError(e);
  } finally {
    overrideBusy[id] = false;
  }
}

async function lock() {
  locking.value = true;
  error.value = '';
  ok.value = '';
  try {
    await api.ops.logistics.lockDispatch(ctx.value, { delivery_date: date.value });
    ok.value = `Đã khoá phương án ngày ${date.value}. Đơn cứu sau khoá sẽ cảnh báo vượt ngưỡng, không tự đổi phương án.`;
    confirmLock.value = false;
    await load();
  } catch (e) {
    error.value = logisticsError(e);
    confirmLock.value = false;
  } finally {
    locking.value = false;
  }
}
</script>

<style scoped>
.hd-order { overflow-wrap: anywhere; }
.hd-order-fee, .hd-order-address, .hd-auto { display: block; margin-top: 2px; overflow-wrap: anywhere; }
.hd-auto-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 6px; }
</style>
