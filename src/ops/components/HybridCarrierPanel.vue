<template>
  <section class="ops-card" aria-label="Hãng chặng cuối và API" data-testid="hybrid-carrier-panel">
    <h2>Hãng chặng cuối &amp; API</h2>
    <p class="ops-muted">
      Ahamove / GrabExpress / Lalamove chỉ đặt qua API khi đã có tài khoản doanh nghiệp, API key và xác nhận
      văn bản nhận hộp mát 0–4°C. Chưa kết nối thì ghi sự kiện tay ở form cuối khối này, không tự đặt đơn và
      không hiển thị giá ước tính như giá thật.
    </p>
    <p v-if="loadError" class="ops-error" role="alert" data-testid="carrier-load-error">
      Chưa tải được cấu hình hãng từ máy chủ: {{ loadError }} Các hãng dưới đây hiện ở trạng thái chưa kết nối.
    </p>
    <p v-if="loading" class="ops-muted">Đang tải cấu hình hãng…</p>
    <div class="ops-panel" data-testid="carrier-pickup-point">
      <b>Điểm lấy hàng gửi hãng:</b> {{ pickupPointText(pickupPoint) }}
      <span v-if="pickupPoint" class="ops-pill" :class="pickupPoint.is_dev ? 'ops-pill-warn' : 'ops-pill-ok'">{{ pickupPoint.is_dev ? 'DEV-giả định — chỉ Sandbox' : 'Điểm thật' }}</span>
      <p v-if="!pickupPoint" class="ops-error" role="alert">Máy chủ chưa trả pickup_point trong hybrid-config — chưa báo giá/đặt hãng được cho tới khi backend trả tên, địa chỉ, tọa độ và SĐT điểm lấy. Sửa ở Cấu hình hybrid.</p>
      <p v-else-if="!pickupPoint.phone || pickupPoint.lat == null || pickupPoint.lng == null" class="ops-error" role="alert">Điểm lấy hàng còn thiếu {{ [!pickupPoint.phone && 'SĐT', pickupPoint.lat == null && 'vĩ độ', pickupPoint.lng == null && 'kinh độ'].filter(Boolean).join(', ') }} — hãng có thể trả VALIDATION_ERROR. Bổ sung ở Cấu hình hybrid.</p>
    </div>

    <form class="field-grid" novalidate @submit.prevent>
      <div>
        <label for="hc-order-code">Mã đơn (order_code) dùng cho báo giá/đặt/huỷ</label>
        <input id="hc-order-code" v-model="orderCode" class="ops-input mono" autocomplete="off" placeholder="MV-…" data-testid="carrier-order-code" />
        <p v-if="errors.order_code" class="ops-error">{{ errors.order_code }}</p>
      </div>
      <div>
        <label for="hc-cancel-reason">Lý do huỷ đặt hãng (bắt buộc khi huỷ)</label>
        <input id="hc-cancel-reason" v-model="cancelReason" class="ops-input" autocomplete="off" data-testid="carrier-cancel-reason" />
        <p v-if="errors.reason" class="ops-error">{{ errors.reason }}</p>
      </div>
    </form>

    <div class="hd-carrier-grid">
      <article v-for="c in carriers" :key="c.key" class="hd-carrier" :data-testid="`carrier-${c.key}`">
        <h3>{{ c.name }}</h3>
        <p>
          <span class="ops-pill" :class="badgePill(c.badge_tone)" :data-testid="`carrier-badge-${c.key}`">{{ c.badge_label }}</span>
          <span v-if="c.from_backend" class="ops-pill" :class="c.is_active ? 'ops-pill-ok' : 'ops-pill-bad'">
            {{ c.is_active ? 'Đang bật' : 'Đã tắt khẩn' }}
          </span>
        </p>
        <p class="ops-muted">
          Trần phí tự đặt: {{ c.max_fee_vnd == null ? 'chưa đặt trần' : `${fmt(c.max_fee_vnd)}/đơn` }}
        </p>
        <p v-if="c.reference_price_note" class="ops-muted">Giá tham khảo (không phải giá thật): {{ c.reference_price_note }}</p>
        <p v-if="!carrierCanBook(c)" class="ops-error" role="alert" :data-testid="`carrier-blocked-${c.key}`">{{ carrierBlockedText(c) }}</p>
        <p v-else class="ops-muted">Môi trường: <b>{{ c.environment === 'sandbox' ? 'Sandbox (thử, không tạo đơn thật)' : 'Production (đơn thật)' }}</b>.</p>
        <p v-if="bookBlockers.length" class="ops-error" role="alert" :data-testid="`carrier-book-pickup-blocked-${c.key}`">
          Chưa đặt hãng được vì điểm lấy còn thiếu {{ bookBlockers.join(', ') }}. Bổ sung ở Cấu hình hybrid; báo giá Sandbox vẫn giữ nguyên cách gọi cũ.
        </p>
        <div class="hd-actions">
          <button class="ops-btn" type="button" :disabled="!carrierCanBook(c) || busy[c.key]" :data-testid="`carrier-quote-${c.key}`" @click="runAction(c, 'quote')">{{ busyAction[c.key] === 'quote' ? 'Đang báo giá…' : 'Báo giá' }}</button>
          <button class="ops-btn ops-btn-primary" type="button" :disabled="!carrierCanBook(c) || busy[c.key] || bookBlockers.length" :data-testid="`carrier-book-${c.key}`" @click="runAction(c, 'book')">{{ busyAction[c.key] === 'book' ? 'Đang đặt hãng…' : 'Đặt hãng' }}</button>
          <button class="ops-btn" type="button" :disabled="!carrierCanBook(c) || busy[c.key]" :data-testid="`carrier-cancel-${c.key}`" @click="runAction(c, 'cancel')">{{ busyAction[c.key] === 'cancel' ? 'Đang huỷ…' : 'Huỷ đặt' }}</button>
          <button
            v-if="c.from_backend"
            class="ops-btn" type="button" :disabled="busy[c.key]"
            :data-testid="`carrier-toggle-${c.key}`" @click="toggleActive(c)"
          >{{ c.is_active ? 'Tắt khẩn hãng này' : 'Bật lại hãng này' }}</button>
          <button
            v-if="c.from_backend"
            class="ops-btn" type="button" :disabled="busy[c.key]"
            :data-testid="`carrier-check-${c.key}`" @click="checkConnection(c)"
          >{{ busy[c.key] ? 'Đang xử lý…' : 'Kiểm tra kết nối' }}</button>
        </div>
        <p v-if="results[c.key]" class="ops-ok" role="status" :data-testid="`carrier-result-${c.key}`">{{ results[c.key] }}</p>
        <p v-if="actionErrors[c.key]" class="ops-error" role="alert" :data-testid="`carrier-error-${c.key}`">{{ actionErrors[c.key] }}</p>
      </article>
    </div>

    <section aria-label="Nhật ký gọi hãng" data-testid="carrier-calls">
      <h3>Nhật ký báo giá/đặt/huỷ hãng</h3>
      <button class="ops-btn" type="button" :disabled="callsLoading" data-testid="carrier-calls-reload" @click="loadCalls">{{ callsLoading ? 'Đang tải nhật ký…' : 'Tải nhật ký' }}</button>
      <p v-if="callsError" class="ops-error">{{ callsError }}</p>
      <ul v-if="calls.length">
        <li v-for="c in calls" :key="c.id" :data-testid="c.ok ? 'carrier-call-ok' : 'carrier-call-fail'">
          {{ callTime(c.created_at) }} (giờ VN) · {{ c.carrier_key || '—' }} · {{ c.action || '—' }} · {{ c.order_code || '—' }} ·
          <b>{{ c.ok ? 'thành công' : `THẤT BẠI${c.http_status ? ` HTTP ${c.http_status}` : ''} ${c.error_code || ''} ${c.error_message || ''}` }}</b>
          <span v-if="c.environment"> · {{ c.environment }}</span>
          <span v-if="c.quote_id"> · mã báo giá {{ c.quote_id }}</span>
          <span v-if="c.fee_vnd != null"> · {{ fmt(c.fee_vnd) }}</span>
          <span v-if="c.eta_minutes != null"> · ETA khoảng {{ c.eta_minutes }} phút</span>
          <span v-else-if="c.eta_at"> · ETA {{ callTime(c.eta_at) }} (giờ VN)</span>
        </li>
      </ul>
      <p v-else-if="callsLoaded" class="ops-muted" data-testid="carrier-calls-empty">Nhật ký trống: máy chủ chưa ghi dòng báo giá/đặt/huỷ nào cho lựa chọn này. Nếu vừa báo giá lỗi mà nhật ký vẫn trống, backend chưa ghi carrier_calls cho lần lỗi — cần backend ghi cả quote fail.</p>
      <p v-else class="ops-muted">Đang tải nhật ký…</p>
    </section>
    <ManualCarrierPanel mode="handover" />
    <ManualCarrierPanel mode="event" />
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { api } from '../../shared/api';
import { ctx } from '../session';
import { fmt } from '../../shared/utils/formatters';
import { carrierCheckErrorText, normalizeCarrierCheckResult, normalizePickupPoint, pickupBookBlockers, pickupPointText } from '../hybridConfigUi';
import { fmtDeadline } from '../../shared/utils/time';
import {
  backendErrorText, carrierActionErrorText, carrierActionResultText, carrierCanBook, normalizeCarrierActionResult,
  normalizeCarrierCalls, normalizeCarrierSettings, validateCarrierAction
} from '../hybridDispatchUi';
import ManualCarrierPanel from './ManualCarrierPanel.vue';

const carriers = ref(normalizeCarrierSettings(null));
const loading = ref(true);
const loadError = ref('');
const orderCode = ref('');
const cancelReason = ref('');
const errors = reactive({});
const busy = reactive({});
const busyAction = reactive({});
const inFlight = new Set();
const results = reactive({});
const actionErrors = reactive({});
const calls = ref([]);
const callsError = ref('');
const callsLoaded = ref(false);
const callsLoading = ref(false);
let callsPromise = null;
const pickupPoint = ref(null);
const bookBlockers = computed(() => pickupBookBlockers(pickupPoint.value));
const errorSignatures = reactive({});
const badgePill = (tone) => (tone === 'ok' ? 'ops-pill-ok' : tone === 'bad' ? 'ops-pill-bad' : 'ops-pill-warn');
const callTime = (v) => (v && !Number.isNaN(Date.parse(v)) ? fmtDeadline(new Date(v)) : (v || 'chưa có giờ'));
function carrierBlockedText(c) {
  if (!c.from_backend) return 'Máy chủ chưa trả cấu hình hãng này — ghi sự kiện tay, nút báo giá/đặt/huỷ đang tắt (fail-closed).';
  if (c.api_status !== 'connected') return 'Chưa kết nối API — ghi sự kiện tay, nút báo giá/đặt/huỷ đang tắt.';
  if (!c.is_active) return 'Đang tắt khẩn — nút báo giá/đặt/huỷ đang tắt cho tới khi bật lại.';
  if (!c.environment) return 'Đã kết nối API nhưng máy chủ chưa trả environment (Sandbox/Production) — nút báo giá/đặt/huỷ đang tắt để không đặt nhầm môi trường. Backend cần trả environment trong carrier_settings.';
  return 'Chưa đủ điều kiện báo giá/đặt/huỷ.';
}

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    const raw = await api.ops.logistics.hybridConfig(ctx.value);
    carriers.value = normalizeCarrierSettings(raw);
    pickupPoint.value = normalizePickupPoint(raw);
  } catch (e) {
    carriers.value = normalizeCarrierSettings(null);
    loadError.value = backendErrorText(e);
  } finally {
    loading.value = false;
  }
}
onMounted(() => { void load(); void loadCalls(); });

const ACTION_LABELS = { quote: 'Báo giá', book: 'Đặt hãng', cancel: 'Huỷ đặt' };

async function runAction(c, action) {
  const order_code = orderCode.value.trim();
  const flightKey = `${c.key}|${action}|${order_code}`;
  if (busy[c.key] || inFlight.has(flightKey)) return; // chống bấm đúp/Enter tạo quote trùng
  Object.keys(errors).forEach((k) => delete errors[k]);
  Object.assign(errors, validateCarrierAction({ order_code, reason: cancelReason.value }, action));
  if (Object.keys(errors).length) return;
  if (action === 'book' && bookBlockers.value.length) {
    actionErrors[c.key] = `Chưa đặt hãng được vì điểm lấy còn thiếu ${bookBlockers.value.join(', ')}. Bổ sung ở Cấu hình hybrid rồi đặt lại.`;
    return;
  }
  inFlight.add(flightKey);
  busy[c.key] = true;
  busyAction[c.key] = action;
  results[c.key] = '';
  actionErrors[c.key] = '';
  try {
    const raw = action === 'quote'
      ? await api.ops.logistics.carrierQuote(ctx.value, { key: c.key, order_code })
      : action === 'book'
        ? await api.ops.logistics.carrierBook(ctx.value, { key: c.key, order_code })
        : await api.ops.logistics.carrierCancel(ctx.value, { key: c.key, order_code, reason: cancelReason.value.trim() });
    const r = normalizeCarrierActionResult(raw);
    results[c.key] = carrierActionResultText(r, {
      action,
      carrierName: c.name,
      orderCode: order_code,
      fmt,
      fmtTime: (v) => callTime(v)
    });
    void loadCalls();
  } catch (e) {
    const sig = `${action}|${order_code}|${backendErrorText(e)}`;
    const prev = errorSignatures[c.key];
    const repeatCount = prev && prev.sig === sig ? prev.count + 1 : 1;
    errorSignatures[c.key] = { sig, count: repeatCount };
    actionErrors[c.key] = carrierActionErrorText(e, { carrierName: c.name, actionLabel: ACTION_LABELS[action], orderCode: order_code, repeatCount });
    void loadCalls();
  } finally {
    inFlight.delete(flightKey);
    busy[c.key] = false;
    busyAction[c.key] = '';
  }
}

async function loadCalls() {
  if (callsPromise) return callsPromise;
  callsLoading.value = true;
  callsError.value = '';
  callsPromise = (async () => {
    try {
      const raw = await api.ops.logistics.carrierCalls(ctx.value, { order_code: orderCode.value.trim() || null });
      calls.value = normalizeCarrierCalls(raw);
      callsLoaded.value = true;
    } catch (e) {
      callsError.value = `Chưa tải được nhật ký hãng: ${backendErrorText(e)}`;
      callsLoaded.value = true;
    } finally {
      callsLoading.value = false;
      callsPromise = null;
    }
  })();
  return callsPromise;
}

async function toggleActive(c) {
  busy[c.key] = true;
  results[c.key] = '';
  actionErrors[c.key] = '';
  try {
    const raw = await api.ops.logistics.setCarrierActive(ctx.value, { key: c.key, is_active: !c.is_active });
    const next = normalizeCarrierSettings(raw);
    if (next.some((x) => x.from_backend)) carriers.value = next;
    else await load();
    results[c.key] = c.is_active
      ? `Đã tắt khẩn ${c.name}: không đặt mới qua hãng này cho tới khi bật lại.`
      : `Đã bật lại ${c.name}.`;
  } catch (e) {
    actionErrors[c.key] = backendErrorText(e);
  } finally {
    busy[c.key] = false;
  }
}

async function checkConnection(c) {
  busy[c.key] = true;
  results[c.key] = '';
  actionErrors[c.key] = '';
  try {
    const raw = await api.ops.logistics.carrierCheckConnection(ctx.value, { key: c.key });
    const next = normalizeCarrierSettings(raw);
    if (next.some((x) => x.from_backend) && (raw?.carrier_settings || raw?.carriers)) {
      carriers.value = next;
      const updated = next.find((x) => x.key === c.key);
      results[c.key] = `Đã kiểm tra kết nối ${c.name}${updated ? `: ${updated.badge_label}` : ''}.`;
    } else {
      const r = normalizeCarrierCheckResult(raw);
      const row = carriers.value.find((x) => x.key === c.key);
      if (row) {
        if (r.environment) row.environment = r.environment;
        if (r.badge_label) row.badge_label = r.badge_label;
        if (r.connection_status) row.connection_status = r.connection_status;
      }
      results[c.key] = [
        `Kiểm tra kết nối ${c.name}: máy chủ đã phản hồi.`,
        row?.badge_label ? `Trạng thái hiện tại: ${row.badge_label}.` : '',
        r.message
      ].filter(Boolean).join(' ');
    }
  } catch (e) {
    actionErrors[c.key] = carrierCheckErrorText(e, c.name);
  } finally {
    busy[c.key] = false;
  }
}
</script>
