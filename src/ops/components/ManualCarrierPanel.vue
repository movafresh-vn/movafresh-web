<template>
  <section class="ops-card" :class="{ 'carrier-disabled': featureDisabled }" aria-label="Bàn giao carrier thủ công" data-testid="manual-carrier-panel">
    <h2 class="plan-h2">Bàn giao carrier thủ công (hybrid)</h2>
    <p class="ops-muted">
      Ghi bàn giao đơn vị vận chuyển và sự kiện thủ công (hoàn về điểm gom, trạng thái carrier, xếp giao lại).
      Mã vận đơn/link chỉ nhập khi carrier thật đã cấp; không tự bịa mã.
    </p>
    <div class="ops-panel" data-testid="manual-shipment-events-toggle">
      <p>Trạng thái ghi sự kiện tay ở máy chủ: <b>{{ shipmentEventsStateText(eventsState) }}</b>.</p>
      <button class="ops-btn ops-btn-primary" type="button" :disabled="toggleBusy" data-testid="manual-shipment-events-btn" @click="toggleShipmentEvents">
        {{ toggleBusy ? 'Đang đổi trạng thái…' : eventsState === true ? 'Tắt ghi sự kiện tay' : 'Bật ghi sự kiện tay' }}
      </button>
      <span class="ops-muted"> Công tắc gọi PATCH /ops/logistics/hybrid-config/shipment-events; không cần sửa cơ sở dữ liệu tay.</span>
      <p v-if="toggleError" class="ops-error" role="alert">{{ toggleError }}</p>
      <p v-if="toggleOk" class="ops-ok" role="status">{{ toggleOk }}</p>
    </div>
    <p v-if="featureDisabled" class="ops-error" role="alert" data-testid="manual-carrier-disabled">
      Tính năng ghi sự kiện carrier thủ công đang tắt ở máy chủ (SHIPMENT_EVENTS_DISABLED) — form đã bị khóa. Bấm “Bật ghi sự kiện tay” ở ngay trên rồi ghi lại.
    </p>
    <p v-else-if="metaError" class="ops-error" role="alert" data-testid="manual-meta-error">{{ metaError }}</p>
    <p v-else-if="metaLoaded && !locations.length && !carriers.length" class="ops-muted" data-testid="manual-meta-empty">
      Chưa có địa điểm/carrier cấu hình từ hệ thống — vẫn nhập được tên carrier thủ công.
    </p>
    <div v-if="locations.length" data-testid="manual-locations">
      <h3>Địa điểm fulfillment</h3>
      <ul>
        <li v-for="loc in locations" :key="loc.id || loc.name">
          <b>{{ loc.name || loc.id }}</b>
          <span v-if="loc.kind" class="ops-muted"> · {{ loc.kind === 'factory' ? 'Nhà máy' : loc.kind === 'collection_point' ? 'Điểm gom' : loc.kind }}</span>
          <span v-if="loc.address" class="ops-muted"> · {{ loc.address }}</span>
          <span v-if="loc.lat == null || loc.lng == null" class="ops-muted"> · chưa có tọa độ</span>
        </li>
      </ul>
    </div>

    <fieldset :disabled="featureDisabled" class="carrier-fieldset">
    <form v-if="mode !== 'event'" class="field-grid" novalidate data-testid="carrier-handover-form" @submit.prevent="submitHandover">
      <h3>Bàn giao carrier</h3>
      <div>
        <label for="mh-order-ref">Mã đơn (order_ref)</label>
        <input id="mh-order-ref" v-model="handover.order_ref" class="ops-input mono" autocomplete="off" data-testid="mh-order-ref" />
      </div>
      <div>
        <label for="mh-week-id">Hoặc mã tuần (week_id)</label>
        <input id="mh-week-id" v-model="handover.week_id" class="ops-input mono" autocomplete="off" data-testid="mh-week-id" />
      </div>
      <div v-if="carriers.length">
        <label for="mh-carrier-id">Carrier</label>
        <select id="mh-carrier-id" v-model="handover.carrier_id" class="ops-input" data-testid="mh-carrier-id">
          <option value="">— Nhập tên thủ công ở dưới —</option>
          <option v-for="c in carriers" :key="c.id" :value="c.id" :disabled="!c.active">{{ c.name }}</option>
        </select>
      </div>
      <div>
        <label for="mh-carrier-name">Tên carrier (khi không chọn ở trên)</label>
        <input id="mh-carrier-name" v-model="handover.carrier_name" class="ops-input" autocomplete="off" :disabled="Boolean(handover.carrier_id)" data-testid="mh-carrier-name" />
      </div>
      <div>
        <label for="mh-code">Mã vận đơn ngoài (nếu có)</label>
        <input id="mh-code" v-model="handover.external_tracking_code" class="ops-input mono" autocomplete="off" data-testid="mh-code" />
      </div>
      <div>
        <label for="mh-url">Link theo dõi carrier https (nếu có)</label>
        <input id="mh-url" v-model="handover.tracking_url" class="ops-input" autocomplete="off" inputmode="url" data-testid="mh-url" />
      </div>
      <div v-if="locations.length">
        <label for="mh-location">Địa điểm bàn giao</label>
        <select id="mh-location" v-model="handover.location_id" class="ops-input" data-testid="mh-location">
          <option value="">Mặc định điểm gom</option>
          <option v-for="loc in locations" :key="loc.id" :value="loc.id">{{ loc.name || loc.id }}</option>
        </select>
      </div>
      <p v-if="handoverError" class="ops-error" role="alert" data-testid="mh-error">{{ handoverError }}</p>
      <p v-if="handoverOk" class="ops-ok" role="status" data-testid="mh-ok">{{ handoverOk }}</p>
      <div><button class="ops-btn ops-btn-primary" type="submit" :disabled="handoverBusy" data-testid="mh-submit">
        {{ handoverBusy ? 'Đang ghi…' : 'Ghi bàn giao carrier' }}
      </button></div>
    </form>

    <form v-if="mode !== 'handover'" class="field-grid" novalidate data-testid="manual-event-form" @submit.prevent="submitEvent">
      <h3>Sự kiện thủ công: hoàn / trạng thái / giao lại</h3>
      <div>
        <label for="me-order-ref">Mã đơn (order_ref)</label>
        <input id="me-order-ref" v-model="eventForm.order_ref" class="ops-input mono" autocomplete="off" data-testid="me-order-ref" />
      </div>
      <div>
        <label for="me-week-id">Hoặc mã tuần (week_id)</label>
        <input id="me-week-id" v-model="eventForm.week_id" class="ops-input mono" autocomplete="off" data-testid="me-week-id" />
      </div>
      <div>
        <label for="me-type">Loại sự kiện</label>
        <select id="me-type" v-model="eventForm.event_type" class="ops-input" data-testid="me-type">
          <option value="return_received">Hàng đã về điểm gom (return_received)</option>
          <option value="carrier_status">Trạng thái carrier (carrier_status)</option>
          <option value="redelivery_scheduled">Xếp giao lại (redelivery_scheduled)</option>
        </select>
      </div>
      <div v-if="eventForm.event_type === 'carrier_status'">
        <label for="me-status">Trạng thái carrier</label>
        <select id="me-status" v-model="eventForm.status" class="ops-input" data-testid="me-status">
          <option value="in_transit">Đang vận chuyển</option>
          <option value="out_for_delivery">Đang giao</option>
          <option value="delivered">Đã giao</option>
          <option value="delivery_failed">Giao không thành công</option>
          <option value="returned">Đã hoàn</option>
        </select>
      </div>
      <div v-if="eventForm.event_type === 'return_received' && locations.length">
        <label for="me-location">Địa điểm nhận hoàn</label>
        <select id="me-location" v-model="eventForm.location_id" class="ops-input" data-testid="me-location">
          <option value="">Mặc định điểm gom</option>
          <option v-for="loc in locations" :key="loc.id" :value="loc.id">{{ loc.name || loc.id }}</option>
        </select>
      </div>
      <template v-if="eventForm.event_type === 'redelivery_scheduled'">
        <div>
          <label for="me-day">Ngày giao lại</label>
          <input id="me-day" v-model="eventForm.day" class="ops-input" type="date" data-testid="me-day" />
        </div>
        <div>
          <label for="me-slot">Mã khung giờ (slot_id)</label>
          <input id="me-slot" v-model="eventForm.slot_id" class="ops-input mono" autocomplete="off" data-testid="me-slot" />
        </div>
      </template>
      <p v-if="eventError" class="ops-error" role="alert" data-testid="me-error">{{ eventError }}</p>
      <p v-if="eventOk" class="ops-ok" role="status" data-testid="me-ok">{{ eventOk }}</p>
      <div><button class="ops-btn ops-btn-primary" type="submit" :disabled="eventBusy" data-testid="me-submit">
        {{ eventBusy ? 'Đang ghi…' : 'Ghi sự kiện' }}
      </button></div>
    </form>
    </fieldset>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { api } from '../../shared/api';
import { ctx } from '../session';
import { logisticsError } from '../logisticsUi';
import { shipmentEventsState, shipmentEventsStateText } from '../hybridConfigUi';

defineProps({
  // 'both' | 'handover' | 'event'
  mode: { type: String, default: 'both' }
});

const locations = ref([]);
const carriers = ref([]);
const metaLoaded = ref(false);
const metaError = ref('');
const featureDisabled = ref(false);
const eventsState = ref(null);
const toggleBusy = ref(false);
const toggleError = ref('');
const toggleOk = ref('');

const handover = reactive({
  order_ref: '', week_id: '', carrier_id: '', carrier_name: '',
  external_tracking_code: '', tracking_url: '', location_id: ''
});
const eventForm = reactive({
  order_ref: '', week_id: '', event_type: 'return_received',
  status: 'in_transit', location_id: '', day: '', slot_id: ''
});
const handoverBusy = ref(false);
const handoverError = ref('');
const handoverOk = ref('');
const eventBusy = ref(false);
const eventError = ref('');
const eventOk = ref('');

// Idempotency: cùng nội dung gửi lại (retry sau lỗi mạng) dùng lại cùng khóa
// để backend replay duplicate:true; sửa nội dung thì khóa mới.
const attempts = { handover: { fingerprint: '', key: '' }, event: { fingerprint: '', key: '' } };
function idempotencyKeyFor(kind, body) {
  const fingerprint = JSON.stringify(body);
  const attempt = attempts[kind];
  if (attempt.fingerprint === fingerprint && attempt.key) return attempt.key;
  const key = (globalThis.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : `manual-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  attempts[kind] = { fingerprint, key };
  return key;
}

function manualError(e) {
  if (e && e.code === 'SHIPMENT_EVENTS_DISABLED') {
    return 'Tính năng ghi sự kiện thủ công đang tắt ở máy chủ (SHIPMENT_EVENTS_DISABLED). Bấm “Bật ghi sự kiện tay” ở đầu panel này rồi thử lại.';
  }
  if (e && e.code === 'VALIDATION_ERROR') {
    const field = String(e.message || '');
    const labels = {
      order_ref_or_week_id: 'Nhập đúng một trong hai: mã đơn hoặc mã tuần.',
      carrier_id_or_carrier_name: 'Chọn carrier hoặc nhập tên carrier (chỉ một).',
      external_tracking_code: 'Mã vận đơn phải 3–64 ký tự chữ/số và . _ / -',
      tracking_url: 'Link theo dõi phải là https công khai (không localhost/IP).',
      event_type: 'Chọn loại sự kiện hợp lệ.',
      status: 'Chọn trạng thái carrier hợp lệ.',
      day: 'Chọn ngày giao lại hợp lệ.',
      slot_id: 'Nhập mã khung giờ giao lại.'
    };
    return labels[field] || 'Thông tin chưa hợp lệ, kiểm tra lại các ô.';
  }
  return logisticsError(e);
}

async function loadMeta() {
  const [locResult, carrierResult, configResult] = await Promise.allSettled([
    api.ops.logistics.fulfillmentLocations(),
    api.ops.logistics.carriers(),
    api.ops.logistics.hybridConfig(ctx.value)
  ]);
  if (configResult.status === 'fulfilled') eventsState.value = shipmentEventsState(configResult.value);
  if (locResult.status === 'fulfilled') locations.value = locResult.value.locations;
  if (carrierResult.status === 'fulfilled') carriers.value = carrierResult.value.carriers;
  // Cờ tắt: backend trả enabled=false hoặc lỗi SHIPMENT_EVENTS_DISABLED -> khóa form ngay.
  featureDisabled.value = eventsState.value === false || [locResult, carrierResult].some((r) =>
    (r.status === 'fulfilled' && r.value && r.value.enabled === false)
    || (r.status === 'rejected' && r.reason && r.reason.code === 'SHIPMENT_EVENTS_DISABLED'));
  if (featureDisabled.value && eventsState.value == null) eventsState.value = false;
  const failed = [locResult, carrierResult].find((r) => r.status === 'rejected');
  if (failed && !featureDisabled.value) metaError.value = manualError(failed.reason);
  metaLoaded.value = true;
}
onMounted(() => { void loadMeta(); });

async function submitHandover() {
  if (featureDisabled.value) return;
  handoverError.value = '';
  handoverOk.value = '';
  handoverBusy.value = true;
  try {
    const input = { ...handover };
    const r = await api.ops.logistics.carrierHandover(ctx.value, input, idempotencyKeyFor('handover', input));
    handoverOk.value = r && r.duplicate
      ? `Đã ghi bàn giao trước đó cho đơn ${r.order_code || ''} (gửi trùng an toàn, không tạo bản ghi mới).`
      : `Đã ghi bàn giao carrier cho đơn ${r.order_code || ''}${r.external_tracking_code ? ` · mã ${r.external_tracking_code}` : ''}.`;
    attempts.handover = { fingerprint: '', key: '' };
  } catch (e) {
    if (e && e.code === 'SHIPMENT_EVENTS_DISABLED') featureDisabled.value = true;
    handoverError.value = manualError(e);
  } finally {
    handoverBusy.value = false;
  }
}

async function submitEvent() {
  if (featureDisabled.value) return;
  eventError.value = '';
  eventOk.value = '';
  eventBusy.value = true;
  try {
    const input = { ...eventForm };
    const r = await api.ops.logistics.manualShipmentEvent(ctx.value, input, idempotencyKeyFor('event', input));
    eventOk.value = r && r.duplicate
      ? `Sự kiện đã ghi trước đó cho đơn ${r.order_code || ''} (gửi trùng an toàn).`
      : `Đã ghi sự kiện ${r.event_type || input.event_type} cho đơn ${r.order_code || ''}.`;
    attempts.event = { fingerprint: '', key: '' };
  } catch (e) {
    if (e && e.code === 'SHIPMENT_EVENTS_DISABLED') featureDisabled.value = true;
    eventError.value = manualError(e);
  } finally {
    eventBusy.value = false;
  }
}
async function toggleShipmentEvents() {
  toggleBusy.value = true;
  toggleError.value = '';
  toggleOk.value = '';
  const next = eventsState.value !== true;
  try {
    const raw = await api.ops.logistics.setShipmentEvents(ctx.value, { enabled: next, reason: 'Admin đổi công tắc ghi sự kiện tay' });
    eventsState.value = shipmentEventsState(raw);
    if (eventsState.value == null) {
      // PATCH không trả cờ: tải lại hybrid-config để xác nhận, không tự đoán.
      eventsState.value = shipmentEventsState(await api.ops.logistics.hybridConfig(ctx.value));
    }
    if (eventsState.value == null) {
      toggleError.value = 'Máy chủ chưa trả shipment_events_enabled sau khi đổi công tắc — chưa xác nhận được trạng thái. Backend cần trả cờ này trong hybrid-config và phản hồi PATCH .../shipment-events.';
    } else {
      toggleOk.value = eventsState.value ? 'Đã bật ghi sự kiện tay — form đã mở khóa.' : 'Đã tắt ghi sự kiện tay.';
    }
    await loadMeta();
  } catch (e) {
    toggleError.value = `Chưa đổi được công tắc ghi sự kiện tay: ${manualError(e)}`;
  } finally {
    toggleBusy.value = false;
  }
}
</script>

<style scoped>
.carrier-fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
.carrier-disabled .carrier-fieldset { opacity: .55; }
</style>
