<template>
  <section>
    <h1>Cấu hình Logistics hybrid</h1>
    <p class="ops-muted proc-note">
      Bốn phương án: <b>A</b> giao thẳng điểm tòa/điểm gom khách tập trung · <b>B</b> tuyến thẳng phân tán ≤ ngưỡng B→C ·
      <b>C</b> hybrid qua điểm gom Quận 7 &gt; ngưỡng B→C (từ ngưỡng + 1) · <b>D</b> cross-dock/kho lạnh cố định khi vượt ngưỡng cao ổn định.
      Ngưỡng và giá sửa tại đây, mọi lần sửa đều ghi lịch sử. Giá để trống nghĩa là chưa có báo giá, không phải 0đ.
      Phương án D chỉ được xét khi đạt ngưỡng ổn định, hệ thống không tự thuê kho.
    </p>
    <p v-if="error" class="ops-error" role="alert" data-testid="hybrid-error">{{ error }}</p>
    <p v-if="ok" class="ops-ok" role="status" data-testid="hybrid-ok">{{ ok }}</p>
    <p v-if="loading" class="ops-muted">Đang tải cấu hình…</p>

    <template v-if="data">
      <section class="ops-card" aria-label="Ngưỡng phương án">
        <h2>Ngưỡng chuyển phương án A / B / C / D</h2>
        <form class="field-grid" novalidate @submit.prevent="saveConfig">
          <div>
            <label for="hc-cluster">A · Tối thiểu đơn cùng một điểm tòa/điểm gom khách (đơn/điểm)</label>
            <input id="hc-cluster" v-model.number="form.cluster_min_orders" class="ops-input" type="number" min="1" inputmode="numeric" data-testid="hc-cluster" />
            <p v-if="errors.cluster_min_orders" class="ops-error">{{ errors.cluster_min_orders }}</p>
          </div>
          <div>
            <label for="hc-threshold">B → C · Ngưỡng đơn phân tán (đơn/chuyến)</label>
            <input id="hc-threshold" v-model.number="form.threshold_b_to_c_orders" class="ops-input" type="number" min="1" inputmode="numeric" data-testid="hc-threshold" />
            <p class="ops-muted">≤ {{ form.threshold_b_to_c_orders }} đơn phân tán/chuyến đi B tuyến thẳng; &gt; {{ form.threshold_b_to_c_orders }} (từ {{ Number(form.threshold_b_to_c_orders) + 1 }}) đi C hybrid qua điểm gom Quận 7.</p>
            <p v-if="errors.threshold_b_to_c_orders" class="ops-error">{{ errors.threshold_b_to_c_orders }}</p>
          </div>
          <div>
            <label for="hc-threshold-d">C → D · Ngưỡng đơn/chuyến xét cross-dock/kho lạnh cố định</label>
            <input id="hc-threshold-d" v-model.number="form.threshold_c_to_d_orders" class="ops-input" type="number" min="1" inputmode="numeric" data-testid="hc-threshold-d" />
            <p v-if="errors.threshold_c_to_d_orders" class="ops-error">{{ errors.threshold_c_to_d_orders }}</p>
          </div>
          <div>
            <label for="hc-stable">D · Số chuyến liên tục vượt ngưỡng để coi là ổn định</label>
            <input id="hc-stable" v-model.number="form.crossdock_min_stable_trips" class="ops-input" type="number" min="1" inputmode="numeric" data-testid="hc-stable" />
            <p class="ops-muted">Chưa đủ ổn định thì vẫn đi C. Đạt ngưỡng chỉ mở việc xét thuê, không tự thuê kho.</p>
            <p v-if="errors.crossdock_min_stable_trips" class="ops-error">{{ errors.crossdock_min_stable_trips }}</p>
          </div>
          <div>
            <label for="hc-hyst">Biên trễ chống nhảy phương án (đơn)</label>
            <input id="hc-hyst" v-model.number="form.hysteresis_orders" class="ops-input" type="number" min="0" inputmode="numeric" data-testid="hc-hysteresis" />
            <p class="ops-muted" data-testid="hc-hysteresis-note">{{ hysteresisNote(form.hysteresis_orders) }}</p>
            <p v-if="errors.hysteresis_orders" class="ops-error">{{ errors.hysteresis_orders }}</p>
          </div>
          <div>
            <label for="hc-auto">Tự chuyển phương án khi đạt ngưỡng</label>
            <select id="hc-auto" v-model="form.auto_switch_enabled" class="ops-input" data-testid="hc-auto">
              <option :value="true">Bật — tự chuyển tại chốt sổ</option>
              <option :value="false">Tắt — hệ thống chỉ đề xuất, người xác nhận</option>
            </select>
          </div>
          <div>
            <label for="hc-point-fee">Phí điểm gom Quận 7 (đ, để trống = chưa có báo giá)</label>
            <input id="hc-point-fee" v-model="form.collection_point_fee_vnd" class="ops-input" type="number" min="0" inputmode="numeric" placeholder="Chưa có báo giá" />
            <p v-if="errors.collection_point_fee_vnd" class="ops-error">{{ errors.collection_point_fee_vnd }}</p>
          </div>
          <div>
            <label for="hc-point-unit">Đơn vị phí điểm gom</label>
            <select id="hc-point-unit" v-model="form.collection_point_fee_unit" class="ops-input">
              <option value="trip">Theo chuyến</option>
              <option value="order">Theo đơn</option>
            </select>
          </div>
          <div>
            <label for="hc-labor">Nhân công chia hàng (đ/chuyến)</label>
            <input id="hc-labor" v-model.number="form.sorting_labor_vnd" class="ops-input" type="number" min="0" inputmode="numeric" />
            <p v-if="errors.sorting_labor_vnd" class="ops-error">{{ errors.sorting_labor_vnd }}</p>
          </div>
          <div>
            <label for="hc-gel">Gel/bao bì giữ lạnh (đ/đơn, để trống = chưa chốt)</label>
            <input id="hc-gel" v-model="form.gel_packaging_vnd" class="ops-input" type="number" min="0" inputmode="numeric" placeholder="Chưa chốt" />
            <p v-if="errors.gel_packaging_vnd" class="ops-error">{{ errors.gel_packaging_vnd }}</p>
          </div>
          <div>
            <label for="hc-reason">Lý do/nguồn sửa</label>
            <input id="hc-reason" v-model="form.reason" class="ops-input" placeholder="Ví dụ: báo giá nhà xe ngày…" />
          </div>
          <div><button class="ops-btn ops-btn-primary" type="submit" data-testid="hc-save">Lưu cấu hình ngưỡng</button></div>
        </form>
      </section>

      <section class="ops-card" aria-label="Ghi sự kiện tay" data-testid="shipment-events-card">
        <h2>Ghi sự kiện vận chuyển bằng tay</h2>
        <p>Trạng thái máy chủ: <b data-testid="shipment-events-state">{{ shipmentEventsStateText(data.shipment_events_enabled) }}</b>.
        Bật tại đây thay vì sửa cơ sở dữ liệu tay; mọi lần đổi đều ghi lịch sử.</p>
        <button class="ops-btn ops-btn-primary" type="button" data-testid="shipment-events-toggle" @click="toggleShipmentEvents">
          {{ data.shipment_events_enabled === true ? 'Tắt ghi sự kiện tay' : 'Bật ghi sự kiện tay' }}
        </button>
      </section>

      <section class="ops-card" aria-label="Điểm lấy hàng" data-testid="pickup-point-card">
        <h2>Điểm lấy hàng (nơi hãng tới lấy hộp)</h2>
        <p class="ops-muted">
          Điểm đang dùng: <b data-testid="pickup-current">{{ pickupPointText(currentPickup) }}</b>
          <span v-if="currentPickup" class="ops-pill" :class="currentPickup.is_dev ? 'ops-pill-warn' : 'ops-pill-ok'" data-testid="pickup-current-flag">
            {{ currentPickup.is_dev ? 'DEV-giả định' : 'Điểm thật' }}
          </span>
        </p>
        <p v-if="pickupForm.is_dev" class="ops-error" role="alert" data-testid="pickup-dev-warning">
          Cảnh báo: điểm DEV-giả định chỉ dùng cho Sandbox.
          {{ hasProductionCarrier
            ? 'Đang có hãng ở môi trường Production — Production sẽ chặn đặt/giao với điểm DEV này. Đổi sang điểm lấy hàng thật và tắt cờ DEV trước khi chạy Production.'
            : 'Khi chuyển hãng sang Production, hệ thống sẽ chặn điểm DEV — phải thay bằng điểm lấy hàng thật và tắt cờ DEV.' }}
        </p>
        <form class="field-grid" novalidate @submit.prevent="savePickup">
          <div>
            <label for="hc-pickup-name">Tên điểm lấy hàng</label>
            <input id="hc-pickup-name" v-model="pickupForm.name" class="ops-input" data-testid="hc-pickup-name" />
            <p v-if="pickupErrors.name" class="ops-error">{{ pickupErrors.name }}</p>
          </div>
          <div>
            <label for="hc-pickup-address">Địa chỉ điểm lấy hàng</label>
            <input id="hc-pickup-address" v-model="pickupForm.address" class="ops-input" data-testid="hc-pickup-address" />
            <p v-if="pickupErrors.address" class="ops-error">{{ pickupErrors.address }}</p>
          </div>
          <div>
            <label for="hc-pickup-lat">Vĩ độ (lat)</label>
            <input id="hc-pickup-lat" v-model="pickupForm.lat" class="ops-input" type="text" inputmode="decimal" placeholder="10.629907" data-testid="hc-pickup-lat" />
            <p v-if="pickupErrors.lat" class="ops-error">{{ pickupErrors.lat }}</p>
          </div>
          <div>
            <label for="hc-pickup-lng">Kinh độ (lng)</label>
            <input id="hc-pickup-lng" v-model="pickupForm.lng" class="ops-input" type="text" inputmode="decimal" placeholder="106.758138" data-testid="hc-pickup-lng" />
            <p v-if="pickupErrors.lng" class="ops-error">{{ pickupErrors.lng }}</p>
          </div>
          <div>
            <label for="hc-pickup-phone">SĐT điểm lấy hàng (gửi hãng khi đặt)</label>
            <input id="hc-pickup-phone" v-model="pickupForm.phone" class="ops-input" type="tel" inputmode="tel" autocomplete="tel" data-testid="hc-pickup-phone" placeholder="0901 234 567 hoặc +84901234567" />
            <p class="ops-muted">Giữ nguyên dạng số đã lưu/hiển thị. Backend chỉ đổi sang +84 trong payload gửi Lalamove; để trống là giữ nguyên SĐT máy chủ đang có.</p>
            <p v-if="pickupErrors.phone" class="ops-error" role="alert" data-testid="hc-pickup-phone-error">{{ pickupErrors.phone }}</p>
          </div>
          <div>
            <label for="hc-pickup-dev">Cờ DEV-giả định</label>
            <select id="hc-pickup-dev" v-model="pickupForm.is_dev" class="ops-input" data-testid="hc-pickup-dev">
              <option :value="true">DEV-giả định — chỉ Sandbox, Production chặn</option>
              <option :value="false">Điểm thật — dùng được cho Production</option>
            </select>
            <p v-if="pickupErrors.is_dev" class="ops-error">{{ pickupErrors.is_dev }}</p>
          </div>
          <div>
            <button class="ops-btn" type="button" data-testid="hc-pickup-fill-dev" @click="fillDevPickup">Điền nhanh điểm DEV Sandbox</button>
            <button class="ops-btn ops-btn-primary" type="submit" :disabled="pickupSaving" data-testid="hc-pickup-save">
              {{ pickupSaving ? 'Đang lưu điểm lấy hàng…' : 'Lưu điểm lấy hàng' }}
            </button>
          </div>
        </form>
        <p class="ops-muted">Điền nhanh chỉ điền vào form, chưa lưu — kiểm tra rồi bấm “Lưu điểm lấy hàng”.</p>
      </section>

      <section class="ops-card" aria-label="Bảng giá xe lạnh">
        <h2>Bảng giá xe lạnh theo phương án (sửa từng dòng)</h2>
        <div class="ops-table-wrap">
          <table class="ops-table">
            <thead><tr><th>Phương án/tuyến</th><th>Nhà cung cấp</th><th>Loại xe</th><th>Sức chứa</th><th>Giá</th><th>Nguồn</th><th>Hiệu lực</th><th></th></tr></thead>
            <tbody>
              <tr v-for="p in data.price_lines" :key="p.id">
                <td>{{ ROUTE_LABELS[p.route_kind] || p.route_kind }}</td>
                <td>{{ p.provider }}</td>
                <td>{{ p.vehicle_type }}</td>
                <td>{{ capacityText(p.capacity_boxes) }}</td>
                <td>{{ priceText(p, fmt) }}</td>
                <td>{{ p.source_note || 'Chưa có nguồn báo giá' }}</td>
                <td>{{ effectiveDateText(p.effective_from) }}</td>
                <td><button class="ops-btn" type="button" @click="editPrice(p)">Sửa</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <h3>{{ priceForm.id ? 'Sửa dòng giá' : 'Thêm dòng giá' }}</h3>
        <form class="field-grid" novalidate @submit.prevent="savePrice">
          <div>
            <label for="hp-route">Phương án/tuyến</label>
            <select id="hp-route" v-model="priceForm.route_kind" class="ops-input">
              <option v-for="(label, key) in ROUTE_LABELS" :key="key" :value="key">{{ label }}</option>
            </select>
          </div>
          <div>
            <label for="hp-provider">Nhà cung cấp</label>
            <input id="hp-provider" v-model="priceForm.provider" class="ops-input" data-testid="hp-provider" />
            <p v-if="priceErrors.provider" class="ops-error">{{ priceErrors.provider }}</p>
          </div>
          <div>
            <label for="hp-vehicle">Loại xe</label>
            <input id="hp-vehicle" v-model="priceForm.vehicle_type" class="ops-input" />
            <p v-if="priceErrors.vehicle_type" class="ops-error">{{ priceErrors.vehicle_type }}</p>
          </div>
          <div>
            <label for="hp-cap">Sức chứa (hộp, để trống nếu chưa rõ)</label>
            <input id="hp-cap" v-model="priceForm.capacity_boxes" class="ops-input" type="number" min="1" inputmode="numeric" />
          </div>
          <div>
            <label for="hp-status">Trạng thái giá</label>
            <select id="hp-status" v-model="priceForm.price_status" class="ops-input">
              <option value="reference">Giá tham khảo</option>
              <option value="confirmed">Báo giá thật</option>
              <option value="no_quote">Chưa có báo giá</option>
            </select>
          </div>
          <div>
            <label for="hp-price">Giá (đ, để trống khi chưa có báo giá)</label>
            <input id="hp-price" v-model="priceForm.price_vnd" class="ops-input" type="number" min="1" inputmode="numeric" placeholder="Chưa có báo giá" data-testid="hp-price" />
            <p v-if="priceErrors.price_vnd" class="ops-error">{{ priceErrors.price_vnd }}</p>
          </div>
          <div>
            <label for="hp-unit">Đơn vị tính</label>
            <select id="hp-unit" v-model="priceForm.price_unit" class="ops-input">
              <option value="trip">Theo chuyến</option>
              <option value="km">Theo km</option>
              <option value="kg">Theo kg</option>
            </select>
          </div>
          <div>
            <label for="hp-effective">Ngày hiệu lực</label>
            <input id="hp-effective" v-model="priceForm.effective_from" class="ops-input" type="date" />
          </div>
          <div>
            <label for="hp-source">Nguồn báo giá</label>
            <input id="hp-source" v-model="priceForm.source_note" class="ops-input" placeholder="Số báo giá/ngày/nhà xe" />
          </div>
          <div>
            <button class="ops-btn ops-btn-primary" type="submit" data-testid="hp-save">Lưu dòng giá</button>
            <button v-if="priceForm.id" class="ops-btn" type="button" @click="resetPrice">Bỏ sửa, thêm dòng mới</button>
          </div>
        </form>
      </section>

      <section class="ops-card" aria-label="Hãng giao chặng cuối">
        <h2>Hãng giao chặng cuối + API + trần phí</h2>
        <p class="ops-muted">Chưa có tài khoản/API key và xác nhận văn bản nhận hộp mát 0–4°C thì hãng ở trạng thái chưa kết nối, chỉ ghi sự kiện tay, không tự đặt đơn.</p>
        <div v-for="c in data.carrier_settings" :key="c.carrier_key" class="carrier-row">
          <h3>{{ c.display_name }}</h3>
          <p>
            <span class="ops-pill" :class="badgePill(c.badge_tone)" :data-testid="`carrier-badge-${c.carrier_key}`">{{ c.badge_label }}</span>
          </p>
          <p class="ops-muted">Môi trường: <b>{{ c.environment === 'sandbox' ? 'Sandbox' : c.environment === 'production' ? 'Production' : 'chưa rõ — máy chủ chưa trả environment (không tự coi là Sandbox)' }}</b></p>
          <p class="ops-muted">{{ c.reference_price_note || '' }}</p>
          <form class="field-grid" novalidate @submit.prevent="saveCarrier(c)">
            <div>
              <label :for="`api-${c.carrier_key}`">Trạng thái API</label>
              <select :id="`api-${c.carrier_key}`" v-model="carrierForms[c.carrier_key].api_status" class="ops-input">
                <option v-for="(label, key) in API_STATUS_LABELS" :key="key" :value="key">{{ label }}</option>
              </select>
            </div>
            <div>
              <label :for="`max-${c.carrier_key}`">Trần phí tự đặt (đ/đơn, để trống = chưa đặt)</label>
              <input :id="`max-${c.carrier_key}`" v-model="carrierForms[c.carrier_key].max_fee_vnd" class="ops-input" type="number" min="1" inputmode="numeric" />
            </div>
            <div>
              <label :for="`note-${c.carrier_key}`">Dịch vụ được phép/ghi chú</label>
              <input :id="`note-${c.carrier_key}`" v-model="carrierForms[c.carrier_key].service_note" class="ops-input" />
            </div>
            <div>
              <button class="ops-btn ops-btn-primary" type="submit">Lưu {{ c.display_name }}</button>
              <button class="ops-btn" type="button" :disabled="checkBusy[c.carrier_key]" :data-testid="`carrier-check-${c.carrier_key}`" @click="checkCarrier(c)">
                {{ checkBusy[c.carrier_key] ? 'Đang kiểm tra kết nối…' : 'Kiểm tra kết nối' }}
              </button>
            </div>
          </form>
          <p v-if="checkResults[c.carrier_key]" class="ops-ok" role="status" :data-testid="`carrier-check-result-${c.carrier_key}`">{{ checkResults[c.carrier_key] }}</p>
          <p v-if="checkErrors[c.carrier_key]" class="ops-error" role="alert" :data-testid="`carrier-check-error-${c.carrier_key}`">{{ checkErrors[c.carrier_key] }}</p>
        </div>
      </section>

      <section class="ops-card" aria-label="Lịch sử sửa cấu hình">
        <h2>Lịch sử sửa cấu hình/giá</h2>
        <p v-if="!data.history.length" class="ops-muted">Chưa có lần sửa nào.</p>
        <ul v-else>
          <li v-for="h in data.history" :key="h.id">
            {{ dt(h.created_at) }} · {{ h.actor_name || '—' }} · {{ h.entity }} {{ h.entity_id }}<span v-if="h.reason"> · {{ h.reason }}</span>
            <span class="ops-muted"> — {{ changeText(h.changes) }}</span>
          </li>
        </ul>
      </section>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { api } from '../../../shared/api';
import { ctx } from '../../session';
import { fmt } from '../../../shared/utils/formatters';
import { logisticsError } from '../../logisticsUi';
import {
  API_STATUS_LABELS, DEV_PICKUP_POINT, HYSTERESIS_DEFAULT, ROUTE_LABELS, buildPickupPointPayload, capacityText, carrierCheckErrorText, effectiveDateText, hysteresisNote,
  normalizeCarrierCheckResult, normalizePickupPoint, pickupPointText, priceText, shipmentEventsState, shipmentEventsStateText,
  validateHybridConfig, validatePickupPoint, validatePriceLine
} from '../../hybridConfigUi';
import { normalizeCarrierSettings } from '../../hybridDispatchUi';

const data = ref(null);
const loading = ref(true);
const error = ref('');
const ok = ref('');
const errors = reactive({});
const priceErrors = reactive({});
const form = reactive({});
const carrierForms = reactive({});
const pickupForm = reactive({ name: '', address: '', lat: '', lng: '', is_dev: false, phone: '' });
const pickupErrors = reactive({});
const pickupSaving = ref(false);
const currentPickup = ref(null);
const checkBusy = reactive({});
const checkResults = reactive({});
const checkErrors = reactive({});
const badgePill = (tone) => (tone === 'ok' ? 'ops-pill-ok' : tone === 'bad' ? 'ops-pill-bad' : 'ops-pill-warn');
const hasProductionCarrier = computed(() => (data.value?.carrier_settings || []).some((c) => c.environment === 'production'));
const blankPrice = () => ({ id: '', provider: '', vehicle_type: '', route_kind: 'factory_to_collection_point', capacity_boxes: '', price_vnd: '', price_unit: 'trip', price_status: 'no_quote', source_note: '', effective_from: '' });
const priceForm = reactive(blankPrice());

const dt = (v) => (v ? new Date(v).toLocaleString('vi-VN') : '—');
const numOrNull = (v) => (v === '' || v == null ? null : Number(v));
const changeText = (changes) => Object.entries(changes || {}).map(([k, v]) => `${k}: ${v.from ?? 'trống'} → ${v.to ?? 'trống'}`).join('; ');

function apply(d) {
  const config = d?.config || {};
  // Hãng backend trả ở carrier_settings hoặc carriers, kèm environment/badge_label.
  const carriers = normalizeCarrierSettings(d).filter((c) => c.from_backend)
    .map((c) => ({ ...c, carrier_key: c.key, display_name: c.name }));
  data.value = { ...d, config, shipment_events_enabled: shipmentEventsState(d), carrier_settings: carriers, price_lines: d?.price_lines || [], history: d?.history || [] };
  Object.assign(form, { ...config, hysteresis_orders: config.hysteresis_orders ?? HYSTERESIS_DEFAULT, collection_point_fee_vnd: config.collection_point_fee_vnd ?? '', gel_packaging_vnd: config.gel_packaging_vnd ?? '', reason: '' });
  currentPickup.value = normalizePickupPoint(d);
  Object.assign(pickupForm, currentPickup.value
    ? { ...currentPickup.value, lat: currentPickup.value.lat ?? '', lng: currentPickup.value.lng ?? '' }
    : { name: '', address: '', lat: '', lng: '', is_dev: false, phone: '' });
  for (const c of carriers) {
    carrierForms[c.carrier_key] = { api_status: c.api_status, max_fee_vnd: c.max_fee_vnd ?? '', service_note: c.service_note || '' };
  }
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    apply(await api.ops.logistics.hybridConfig(ctx.value));
  } catch (e) {
    error.value = logisticsError(e);
  } finally {
    loading.value = false;
  }
}
onMounted(load);

async function toggleShipmentEvents() {
  error.value = ''; ok.value = '';
  try {
    const raw = await api.ops.logistics.setShipmentEvents(ctx.value, { enabled: data.value.shipment_events_enabled !== true, reason: 'Admin đổi công tắc ghi sự kiện tay' });
    if (raw && (raw.config || raw.price_lines || raw.carrier_settings || raw.carriers)) apply(raw);
    else await load();
    ok.value = data.value.shipment_events_enabled === true ? 'Đã bật ghi sự kiện tay.'
      : data.value.shipment_events_enabled === false ? 'Đã tắt ghi sự kiện tay.'
      : 'Đã gọi đổi công tắc nhưng máy chủ chưa trả shipment_events_enabled — chưa xác nhận được trạng thái (backend cần trả cờ này).';
  } catch (e) { error.value = logisticsError(e); }
}
async function saveConfig() {
  Object.keys(errors).forEach((k) => delete errors[k]);
  Object.assign(errors, validateHybridConfig(form));
  if (Object.keys(errors).length) { error.value = 'Kiểm tra lại các trường được đánh dấu.'; return; }
  error.value = ''; ok.value = '';
  try {
    apply(await api.ops.logistics.saveHybridConfig(ctx.value, {
      threshold_b_to_c_orders: Number(form.threshold_b_to_c_orders),
      auto_switch_enabled: form.auto_switch_enabled,
      cluster_min_orders: Number(form.cluster_min_orders),
      hysteresis_orders: Number(form.hysteresis_orders),
      threshold_c_to_d_orders: Number(form.threshold_c_to_d_orders),
      crossdock_min_stable_trips: Number(form.crossdock_min_stable_trips),
      collection_point_fee_vnd: numOrNull(form.collection_point_fee_vnd),
      collection_point_fee_unit: form.collection_point_fee_unit,
      sorting_labor_vnd: Number(form.sorting_labor_vnd),
      gel_packaging_vnd: numOrNull(form.gel_packaging_vnd),
      ...(form.reason ? { reason: form.reason } : {})
    }));
    ok.value = 'Đã lưu cấu hình ngưỡng A/B/C/D và ghi lịch sử sửa.';
  } catch (e) { error.value = logisticsError(e); }
}

function editPrice(p) {
  Object.assign(priceForm, { ...p, capacity_boxes: p.capacity_boxes ?? '', price_vnd: p.price_vnd ?? '', source_note: p.source_note || '', effective_from: p.effective_from || '' });
}
function resetPrice() { Object.assign(priceForm, blankPrice()); }

async function savePrice() {
  Object.keys(priceErrors).forEach((k) => delete priceErrors[k]);
  Object.assign(priceErrors, validatePriceLine(priceForm));
  if (Object.keys(priceErrors).length) { error.value = 'Kiểm tra lại dòng giá được đánh dấu.'; return; }
  error.value = ''; ok.value = '';
  try {
    apply(await api.ops.logistics.saveHybridPriceLine(ctx.value, {
      ...(priceForm.id ? { id: priceForm.id } : {}),
      provider: priceForm.provider.trim(),
      vehicle_type: priceForm.vehicle_type.trim(),
      route_kind: priceForm.route_kind,
      capacity_boxes: numOrNull(priceForm.capacity_boxes),
      price_vnd: numOrNull(priceForm.price_vnd),
      price_unit: priceForm.price_unit,
      price_status: priceForm.price_status,
      source_note: priceForm.source_note || null,
      effective_from: priceForm.effective_from || null,
      is_active: true
    }));
    resetPrice();
    ok.value = 'Đã lưu dòng giá và ghi lịch sử sửa.';
  } catch (e) { error.value = logisticsError(e); }
}

async function saveCarrier(c) {
  const f = carrierForms[c.carrier_key];
  error.value = ''; ok.value = '';
  if (f.max_fee_vnd !== '' && (!Number.isInteger(Number(f.max_fee_vnd)) || Number(f.max_fee_vnd) <= 0)) {
    error.value = `Trần phí ${c.display_name} phải là số nguyên lớn hơn 0, hoặc để trống.`;
    return;
  }
  try {
    apply(await api.ops.logistics.saveHybridCarrier(ctx.value, {
      key: c.carrier_key,
      api_status: f.api_status,
      max_fee_vnd: numOrNull(f.max_fee_vnd),
      service_note: f.service_note || null
    }));
    ok.value = `Đã lưu cấu hình hãng ${c.display_name}.`;
  } catch (e) { error.value = logisticsError(e); }
}


function fillDevPickup() {
  Object.keys(pickupErrors).forEach((k) => delete pickupErrors[k]);
  Object.assign(pickupForm, { ...DEV_PICKUP_POINT });
  ok.value = 'Đã điền điểm DEV Sandbox vào form — kiểm tra rồi bấm “Lưu điểm lấy hàng”.';
  error.value = '';
}

async function savePickup() {
  Object.keys(pickupErrors).forEach((k) => delete pickupErrors[k]);
  Object.assign(pickupErrors, validatePickupPoint(pickupForm));
  if (Object.keys(pickupErrors).length) { error.value = 'Kiểm tra lại các trường điểm lấy hàng được đánh dấu.'; return; }
  error.value = ''; ok.value = '';
  pickupSaving.value = true;
  const payload = buildPickupPointPayload(pickupForm);
  try {
    const raw = await api.ops.logistics.saveHybridConfig(ctx.value, payload);
    // Backend có thể trả toàn bộ cấu hình hoặc chỉ điểm lấy hàng vừa lưu.
    if (raw && (raw.price_lines || raw.carrier_settings || raw.carriers || raw.history)) apply(raw);
    else {
      currentPickup.value = normalizePickupPoint(raw) || payload.pickup_point;
      Object.assign(pickupForm, { ...currentPickup.value });
      if (data.value?.config) data.value.config = { ...data.value.config, pickup_point: currentPickup.value };
    }
    ok.value = currentPickup.value?.is_dev
      ? 'Đã lưu điểm lấy hàng DEV-giả định (chỉ dùng cho Sandbox; Production sẽ chặn điểm này).'
      : 'Đã lưu điểm lấy hàng.';
  } catch (e) { error.value = logisticsError(e); } finally { pickupSaving.value = false; }
}

async function checkCarrier(c) {
  checkBusy[c.carrier_key] = true;
  checkResults[c.carrier_key] = '';
  checkErrors[c.carrier_key] = '';
  try {
    const raw = await api.ops.logistics.carrierCheckConnection(ctx.value, { key: c.carrier_key });
    if (raw && (raw.carrier_settings || raw.carriers) && (raw.config || raw.price_lines || raw.history)) apply(raw);
    else if (raw && (raw.carrier_settings || raw.carriers)) {
      // Phản hồi chỉ có danh sách hãng: cập nhật badge/môi trường tại chỗ,
      // không xoá bảng giá/lịch sử đang hiển thị.
      for (const next of normalizeCarrierSettings(raw).filter((x) => x.from_backend)) {
        const row = data.value?.carrier_settings.find((x) => x.carrier_key === next.key);
        if (row) Object.assign(row, {
          environment: next.environment, connection_status: next.connection_status,
          badge_label: next.badge_label, badge_tone: next.badge_tone, api_status: next.api_status
        });
      }
      const row = data.value?.carrier_settings.find((x) => x.carrier_key === c.carrier_key);
      checkResults[c.carrier_key] = `Đã kiểm tra kết nối ${c.display_name}${row ? `: ${row.badge_label}` : ''}.`;
    }
    else {
      const r = normalizeCarrierCheckResult(raw);
      const row = data.value?.carrier_settings.find((x) => x.carrier_key === c.carrier_key);
      if (row) {
        if (r.environment) row.environment = r.environment;
        if (r.badge_label) row.badge_label = r.badge_label;
        if (r.connection_status) row.connection_status = r.connection_status;
      }
      const label = row?.badge_label || r.badge_label;
      checkResults[c.carrier_key] = [
        `Kiểm tra kết nối ${c.display_name}: máy chủ đã phản hồi.`,
        label ? `Trạng thái hiện tại: ${label}.` : '',
        r.message
      ].filter(Boolean).join(' ');
    }
    if (!checkResults[c.carrier_key]) checkResults[c.carrier_key] = `Đã kiểm tra kết nối ${c.display_name}, badge môi trường đã cập nhật theo máy chủ.`;
  } catch (e) {
    checkErrors[c.carrier_key] = carrierCheckErrorText(e, c.display_name);
  } finally { checkBusy[c.carrier_key] = false; }
}
</script>
