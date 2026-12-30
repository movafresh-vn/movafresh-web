<template>
  <section class="sp">
    <header class="ops-card sp-head">
      <BrandLogo class="ops-logo-sm" variant="onWhite" :width="84" />
      <h1>Giao hàng 0–4°C</h1>
      <p v-if="data && data.shipper" class="sp-who" data-testid="sp-who">
        <b>{{ data.shipper.name }}</b> · {{ data.shipper.capacityBoxes }} thùng · tối đa {{ data.shipper.maxWeightKg || 30 }} kg
      </p>
      <p v-if="data && data.day" class="ops-muted">{{ fmtDay(data.day) }}</p>
      <div v-if="!isShipper" class="sp-pick">
        <label for="sp-as">Xem thử app của shipper</label>
        <select id="sp-as" v-model="asId" class="ops-input" data-testid="sp-as" @change="load">
          <option value="" disabled>Chọn shipper</option>
          <option v-for="s in data ? data.shippers : []" :key="s.id" :value="s.id">{{ s.name }}</option>
        </select>
        <p v-if="ctx && ctx.role === 'dispatch'" class="ops-muted">Điều phối chỉ xem, không thao tác thay shipper.</p>
      </div>
    </header>

    <!-- Chia sẻ vị trí khi đang giao: chỉ gửi khi tuyến đã xuất kho và chưa xong, ~10s/lần. -->
    <section v-if="canAct && data && data.routes && data.routes.length" class="ops-card" aria-label="Chia sẻ vị trí khi đang giao" data-testid="sp-location">
      <label class="check-row">
        <input v-model="shareLocation" type="checkbox" data-testid="sp-location-toggle" :disabled="!activeRoute" />
        <span><b>Chia sẻ vị trí khi đang giao</b></span>
      </label>
      <p v-if="!activeRoute" class="ops-muted">Chưa có tuyến đang giao — công tắc chỉ bật được khi có tuyến đã xuất kho.</p>
      <template v-else-if="!shareLocation">
        <p class="ops-error" role="alert" data-testid="sp-location-prompt">Tuyến đang giao mà chưa chia sẻ vị trí — khách chưa thấy vị trí shipper. Bật chia sẻ vị trí ngay trước khi rời kho.</p>
        <button class="ops-btn ops-btn-primary" type="button" data-testid="sp-location-enable" @click="shareLocation = true">Bật chia sẻ vị trí ngay</button>
      </template>
      <p v-if="locationStatus" class="ops-muted" role="status" data-testid="sp-location-status">{{ locationStatus }}</p>
      <p v-if="lastSentAt" class="ops-muted num" data-testid="sp-location-last">Lần gửi gần nhất: {{ lastSentAt }}</p>
      <p v-if="locationStale" class="ops-error" role="alert" data-testid="sp-location-stale">Vị trí chưa cập nhật hơn 3 phút — kiểm tra GPS/quyền vị trí, khách đang thấy vị trí cũ.</p>
      <p v-if="locationError" class="ops-error" role="alert" data-testid="sp-location-error">{{ locationError }}</p>
    </section>

    <p v-if="error" class="ops-error" role="alert" data-testid="sp-error">{{ error }}</p>
    <p v-if="toast" class="ops-ok sp-toast" role="status" data-testid="sp-toast">{{ toast }}</p>

    <section v-if="data && data.shipper && !data.routes.length" class="ops-card" data-testid="sp-empty">
      <h2>Chưa có tuyến nào</h2>
      <p class="ops-muted">Điểm tập kết xuất kho tuyến thì tuyến hiện ở đây, các điểm giao xếp sẵn theo thứ tự.</p>
    </section>

    <section v-for="r in data ? data.routes : []" :key="r.id" class="sp-route" :data-route="r.id">
      <div class="ops-card sp-route-head">
        <div class="head-row">
          <h2>{{ r.slotLabel }}</h2>
          <span v-if="r.cold_deadline_at" class="ops-pill" :class="coldCountdown(r.cold_deadline_at, nowMs).warn ? 'ops-pill-bad' : 'ops-pill-ok'" data-testid="sp-cold-timer">
            {{ coldCountdown(r.cold_deadline_at, nowMs).label }}
          </span>
        </div>
        <p class="ops-muted">
          Giao {{ hhmm(r.startAt) }}–{{ hhmm(r.endAt) }} · {{ r.boxes }} điểm ({{ r.estimatedWeightKg || (r.boxes * 3.5).toFixed(1) }} kg · {{ r.gelPacksTotal || r.stops.length }} túi gel)
          · <span class="mono" :title="r.id">{{ routeDisplayLabel(r.id, r.slotLabel) }}</span>
        </p>
        <div class="ops-bar-track"><div class="ops-bar-fill" :style="{ width: r.stops.length ? Math.round(((r.done + r.failed) / r.stops.length) * 100) + '%' : '0%' }"></div></div>
        <p data-testid="sp-progress"><b>{{ r.done }}</b> đã giao · <b :class="{ 'ops-error': r.failed }">{{ r.failed }}</b> không giao được · {{ r.stops.length - r.done - r.failed }} còn lại</p>
        <p v-if="r.status === 'done'" class="ops-ok">Tuyến đã xong.</p>
      </div>

      <article v-for="st in r.stops" :key="st.orderId" class="ops-card sp-stop" :class="['s-' + st.status, { next: nextOf(r) === st.orderId }]" :data-stop="st.orderId">
        <div class="sp-stop-top">
          <span class="sp-seq">{{ st.seq }}</span>
          <div class="sp-who2">
            <strong data-testid="sp-name">{{ st.name }}</strong>
            <span class="mono ops-muted">{{ st.orderId }} · <span data-testid="sp-gel">{{ st.recommended_gel_packs || 1 }} túi gel 500g</span></span>
          </div>
          <span class="ops-pill" :class="STOP_PILL[st.status]">{{ STOP_STATUS[st.status] || 'Đang xử lý' }}</span>
        </div>
        <p class="sp-addr" data-testid="sp-address">{{ st.address }}<small v-if="st.ward"> · {{ st.ward }}</small></p>
        <p class="sp-phone">SĐT <b class="mono" data-testid="sp-phone">{{ formatPhoneDisplay(st.phoneMasked) }}</b> <small class="ops-muted">(che một phần, liên hệ qua tổng đài ẩn số)</small></p>
        <p class="sp-instruction" data-testid="sp-instruction">
          <strong>Hướng dẫn giao:</strong> {{ instructionText(st) }}
        </p>
        <p v-if="st.instructionWarning" class="ops-error" role="alert" data-testid="sp-no-door-warning">{{ st.instructionWarning }}</p>
        <p v-if="st.recoverExpected" class="sp-recover" data-testid="sp-recover-hint">Thu lại lần giao trước: {{ st.recoverExpected.foam }} thùng xốp, {{ st.recoverExpected.gel }} túi gel</p>
        <p v-if="st.failReason" class="ops-error">Không giao được: {{ failReasonLabel(st) }}. Đem về kho mát Hub để điều phối xếp lịch giao bù.</p>
        <p v-if="st.recovered && (st.recovered.foam || st.recovered.gel)" class="ops-ok">Đã thu {{ st.recovered.foam }} thùng xốp, {{ st.recovered.gel }} túi gel.</p>
        <div v-if="st.status === 'delivered' && st.photo" class="sp-proof-photo" style="margin: 8px 0;">
          <PhotoThumbnail :photo="st.photo" alt="Ảnh bằng chứng giao hàng" cls="receipt-photo" />
        </div>

        <div class="sp-actions">
          <button class="ops-btn" type="button" :disabled="!canAct || st.status !== 'pending'" data-testid="sp-call" @click="call(st, 'call')">
            Gọi khách ({{ st.call_attempts_count ?? st.calls ?? 0 }}/2)
          </button>
          <button class="ops-btn" type="button" :disabled="!canAct || st.status !== 'pending'" data-testid="sp-sms" @click="call(st, 'sms')">
            Nhắn tin ({{ st.sms_count ?? 0 }}/1)
          </button>
          <a class="ops-btn sp-maps" :href="st.mapsUrl" target="_blank" rel="noopener noreferrer" data-testid="sp-maps">Google Maps</a>
        </div>
        <div v-if="st.status === 'pending' && canAct" class="sp-actions">
          <button class="ops-btn ops-btn-primary" type="button" data-testid="sp-deliver" @click="open(st, 'deliver')">Đã giao</button>
          <button class="ops-btn ops-btn-danger" type="button" data-testid="sp-fail" @click="open(st, 'fail')">Không giao được</button>
        </div>

        <form v-if="active.orderId === st.orderId && active.mode === 'deliver'" class="sp-panel" novalidate data-testid="sp-deliver-form" @submit.prevent="deliver(st)">
          <h3>Bàn giao 0–4°C (KHÔNG để trước cửa dưới nắng)</h3>
          <fieldset class="rb-shippers" style="margin-bottom: 10px;">
            <legend class="ops-muted">Hình thức bàn giao hợp lệ</legend>
            <label class="check-row"><input v-model="handoverMode" type="radio" name="hmode" value="direct_customer" data-testid="sp-mode-direct" /><span>Giao trực tiếp cho khách</span></label>
            <label class="check-row"><input v-model="handoverMode" type="radio" name="hmode" value="approved_reception_cool" data-testid="sp-mode-reception" /><span>Gửi bảo vệ / lễ tân (có nơi mát + khách đồng ý)</span></label>
          </fieldset>

          <div v-if="handoverMode === 'approved_reception_cool'" class="sp-recover" style="margin-bottom: 10px;" data-testid="sp-reception-box">
            <label class="check-row"><input v-model="customerConsentConfirmed" type="checkbox" data-testid="sp-rec-consent" /><span>Khách đã đồng ý rõ ràng cho gửi bảo vệ / lễ tân</span></label>
            <label class="check-row"><input v-model="hasCoolStorageConfirmed" type="checkbox" data-testid="sp-rec-cool" /><span>Có nơi mát / tủ lạnh 0–4°C tại điểm nhận</span></label>
            <label :for="`alt-${st.orderId}`">Tên người nhận thay (bắt buộc)</label>
            <input :id="`alt-${st.orderId}`" v-model="alternateReceiverName" class="ops-input" placeholder="Ví dụ: Anh Hùng bảo vệ sảnh B" data-testid="sp-rec-name" />
          </div>

          <label>Ảnh bàn giao thùng hàng {{ photoRequired(st) ? '(bắt buộc)' : '(tùy chọn: khách dặn không cần ảnh)' }}</label>
          <PhotoInput v-model="photo" testid="sp-photo" label="Chụp ảnh bàn giao" />

          <label :for="`tp-${st.orderId}`">Nhiệt độ thùng lúc giao ngăn mát (°C, ngưỡng 0–4°C{{ data.deliveryTempRequired ? ', bắt buộc' : ', tùy chọn' }})</label>
          <input :id="`tp-${st.orderId}`" v-model="tempC" class="ops-input" type="number" step="0.1" inputmode="decimal" data-testid="sp-temp" />
          <p v-if="tempOutOfRange" class="ops-error" role="alert" data-testid="sp-temp-alert">
            CẢNH BÁO ĐỎ: Nhiệt độ {{ tempC }}°C ngoài ngưỡng 0–4°C! Nếu xác nhận, hệ thống sẽ tự động chặn giao (Fail-Closed), giữ đơn và báo QC.
          </p>

          <template v-if="data.recoveryEnabled">
            <p class="sp-rec-title">Thu lại thùng xốp và túi gel của lần giao trước</p>
            <div class="field-grid two">
              <div><label :for="`rf-${st.orderId}`">Thùng xốp thu về</label><input :id="`rf-${st.orderId}`" v-model.number="recFoam" class="ops-input" type="number" min="0" inputmode="numeric" data-testid="sp-foam" /></div>
              <div><label :for="`rg-${st.orderId}`">Túi gel thu về</label><input :id="`rg-${st.orderId}`" v-model.number="recGel" class="ops-input" type="number" min="0" inputmode="numeric" data-testid="sp-gel-in" /></div>
            </div>
            <p class="help">Khách đang giữ {{ st.recoverExpected ? st.recoverExpected.foam : 0 }} thùng xốp và {{ st.recoverExpected ? st.recoverExpected.gel : 0 }} túi gel.</p>
          </template>

          <p v-if="panelError" class="ops-error" role="alert" data-testid="sp-panel-error">{{ panelError }}</p>
          <div class="sp-actions">
            <button class="ops-btn ops-btn-primary" type="submit" data-testid="sp-deliver-ok" :disabled="busy">{{ busy ? 'Đang gửi…' : 'Xác nhận bàn giao' }}</button>
            <button class="ops-btn" type="button" @click="close">Hủy</button>
          </div>
        </form>

        <form v-if="active.orderId === st.orderId && active.mode === 'fail'" class="sp-panel" novalidate data-testid="sp-fail-form" @submit.prevent="fail(st)">
          <h3>SOP không giao được &amp; mang về kho mát Hub</h3>
          <p class="ops-muted">
            Đã gọi <b>{{ st.call_attempts_count ?? st.calls ?? 0 }}/{{ data.unreachableMinCalls || 2 }}</b> lần · đã nhắn <b>{{ st.sms_count ?? 0 }}/1</b> tin.
          </p>
          <label v-for="(label, key) in data.failReasons" :key="key" class="check-row sp-reason">
            <input v-model="reason" type="radio" name="reason" :value="key" :data-reason="key" />
            <span>{{ label }}</span>
          </label>
          <p v-if="needMoreCalls(st)" class="ops-error" data-testid="sp-call-hint">
            Cần gọi khách ít nhất {{ data.unreachableMinCalls || 2 }} lần trước khi báo thất bại (đã gọi {{ st.call_attempts_count ?? st.calls ?? 0 }}).
          </p>
          <label :for="`fn-${st.orderId}`">Ghi chú hiện trường</label>
          <input :id="`fn-${st.orderId}`" v-model="note" class="ops-input" placeholder="Ví dụ: Đã gọi 2 lần + nhắn Zalo không nghe, mang về kho mát Hub" />
          <p v-if="panelError" class="ops-error" role="alert" data-testid="sp-panel-error">{{ panelError }}</p>
          <div class="sp-actions">
            <button class="ops-btn ops-btn-danger" type="submit" data-testid="sp-fail-ok" :disabled="busy">Mang về điểm tập kết · báo giao hụt</button>
            <button class="ops-btn" type="button" @click="close">Hủy</button>
          </div>
          <p class="help">Tuyệt đối không để hàng trước cửa. Hệ thống tự tạo lịch chờ giao bù để điều phối xử lý.</p>
        </form>
      </article>
    </section>
  </section>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { formatPhoneDisplay } from '../../../shared/utils/phone';
import { api } from '../../../shared/api';
import { BUSINESS } from '../../../shared/config/business';
import { fmtDay, serverNow, syncServerTime } from '../../../shared/utils/time';
import { ctx } from '../../session';
import { useLive } from '../../useLive';
import { hhmm } from '../../format';
import { useShipperLocationSharing } from '../../useShipperLocationSharing';
import { FAIL_REASON, HANDOVER_MODE, STOP_PILL, STOP_STATUS, logisticsError, photoRequired } from '../../logisticsUi';
import { coldCountdown, defaultHandoverMode, routeDisplayLabel } from '../../improve';
import { sanitizeTechText } from '../../../shared/domain/chargeLabels';
import PhotoInput from '../../components/PhotoInput.vue';
import BrandLogo from '../../../components/common/BrandLogo.vue';
import PhotoThumbnail from '../../components/PhotoThumbnail.vue';
import { normalizeShipperBoard } from '../../routeBoardUi';

const data = ref(null);
const error = ref('');
const toast = ref('');
const panelError = ref('');
const asId = ref('');
const active = reactive({ orderId: '', mode: '' });
const photo = ref('');
const tempC = ref('');
const recFoam = ref(0);
const recGel = ref(0);
const handoverMode = ref('direct_customer');
const alternateReceiverName = ref('');
const hasCoolStorageConfirmed = ref(false);
const customerConsentConfirmed = ref(false);
const reason = ref('');
const note = ref('');
const busy = ref(false);
const nowMs = ref(Date.now());

// Chia sẻ vị trí khi đang giao (composable riêng để SFC giữ dưới 400 dòng).
const { shareLocation, locationStatus, locationError, lastSentAt, locationStale, activeRoute, stopSharing } = useShipperLocationSharing({ data, ctx });


const chill = BUSINESS.temperature.chill;
const isShipper = computed(() => Boolean(ctx.value && ctx.value.role === 'shipper'));
const canAct = computed(() => Boolean(ctx.value && ['shipper', 'admin'].includes(ctx.value.role)));
const tempOutOfRange = computed(() => {
  if (tempC.value === '' || !Number.isFinite(Number(tempC.value))) return false;
  const n = Number(tempC.value);
  return n < chill.min || n > chill.max;
});

function instructionText(st) {
  const base = HANDOVER_MODE[defaultHandoverMode(st)];
  const extra = st.delivery_instruction && st.delivery_instruction.note ? ` · ${st.delivery_instruction.note}` : '';
  return `${base}${extra}`;
}

const failReasonLabel = (st) =>
  (data.value && data.value.failReasons && data.value.failReasons[st.failReason])
  || FAIL_REASON[st.failReason]
  || sanitizeTechText(st.failReason)
  || 'lý do chưa rõ';

function needMoreCalls(st) {
  if (!reason.value || reason.value === 'technical_issue' || reason.value === 'temp_breach') return false;
  const min = (data.value && data.value.unreachableMinCalls) || 2;
  const calls = st.call_attempts_count ?? st.calls ?? 0;
  return calls < min;
}

async function load() {
  try {
    nowMs.value = serverNow().getTime();
    data.value = normalizeShipperBoard(await api.ops.shipper.board(ctx.value, { asShipperId: asId.value || null }));
    if (!isShipper.value && !asId.value && data.value.shipper?.id) asId.value = String(data.value.shipper.id);
    if (!isShipper.value && !asId.value && data.value.shippers.length) {
      asId.value = String(data.value.shippers[0].id);
      data.value = normalizeShipperBoard(await api.ops.shipper.board(ctx.value, { asShipperId: asId.value }));
    }
    if (asId.value && data.value.shippers.length && !data.value.shippers.some((sh) => sh.id === String(asId.value))) {
      asId.value = data.value.shipper?.id ? String(data.value.shipper.id) : '';
    }
    if (data.value && (data.value.now || data.value.server_now || data.value.business_now)) {
      syncServerTime(data.value.now || data.value.server_now || data.value.business_now);
      nowMs.value = serverNow().getTime();
    }
    // Tuyến xong thì tự dừng chia sẻ vị trí (không gửi tiếp sau khi giao xong).
    if (shareLocation.value && !activeRoute.value) stopSharing('Tuyến đã xong — đã dừng chia sẻ vị trí.');
  } catch (e) {
    error.value = logisticsError(e);
  }
}
useLive(() => {
  if (!active.orderId) load();
  else nowMs.value = serverNow().getTime();
}, { every: 6000 });

const nextOf = (r) => (r.stops.find((s) => s.status === 'pending') || {}).orderId;
const who = () => (isShipper.value ? {} : { asShipperId: asId.value });

function open(st, mode) {
  active.orderId = st.orderId;
  active.mode = mode;
  photo.value = '';
  tempC.value = '';
  // Mặc định theo hướng dẫn của đơn (gửi bảo vệ thì mở sẵn gửi bảo vệ).
  handoverMode.value = defaultHandoverMode(st);
  alternateReceiverName.value = '';
  hasCoolStorageConfirmed.value = false;
  customerConsentConfirmed.value = false;
  recFoam.value = st.recoverExpected ? st.recoverExpected.foam : 0;
  recGel.value = st.recoverExpected ? st.recoverExpected.gel : 0;
  reason.value = '';
  note.value = '';
  panelError.value = '';
  toast.value = '';
}
async function close() {
  active.orderId = '';
  active.mode = '';
  await load();
}

async function call(st, channel = 'call') {
  error.value = '';
  try {
    await api.ops.shipper.callCustomer(ctx.value, { orderId: st.orderId, channel, ...who() });
    toast.value = channel === 'call'
      ? `Đang kết nối cuộc gọi tới ${st.name} (${formatPhoneDisplay(st.phoneMasked)}) qua tổng đài ẩn số; lượt gọi đã được ghi lại.`
      : `Đã gửi tin nhắn xác nhận tới ${st.name} qua tổng đài ẩn số.`;
  } catch (e) {
    error.value = logisticsError(e);
  }
  await load();
}

// Ảnh bằng chứng: bắt buộc trừ khi hướng dẫn giao của khách nói không cần (máy chủ báo qua st.photoRequired).
async function deliver(st) {
  panelError.value = '';
  if (busy.value) return;
  if (photoRequired(st) && !photo.value) {
    panelError.value = 'Cần chụp ảnh bàn giao thùng hàng để xác nhận đã giao.';
    return;
  }
  const t = tempC.value === '' || !Number.isFinite(Number(tempC.value)) ? null : Number(tempC.value);
  if (data.value.deliveryTempRequired && t === null) {
    panelError.value = 'Nhập nhiệt độ thùng lúc giao ngăn mát (ngưỡng 0–4°C).';
    return;
  }
  if (handoverMode.value === 'approved_reception_cool' && (!customerConsentConfirmed.value || !hasCoolStorageConfirmed.value || !alternateReceiverName.value.trim())) {
    panelError.value = logisticsError({ code: 'RECEPTION_CONSENT_REQUIRED' });
    return;
  }
  busy.value = true;
  try {
    const r = await api.ops.shipper.deliver(ctx.value, {
      orderId: st.orderId,
      photo: photo.value || null,
      tempC: t,
      handoverMode: handoverMode.value,
      alternateReceiverName: handoverMode.value === 'approved_reception_cool' ? alternateReceiverName.value.trim() : null,
      hasCoolStorageConfirmed: handoverMode.value === 'approved_reception_cool' ? hasCoolStorageConfirmed.value : false,
      customerConsentConfirmed: handoverMode.value === 'approved_reception_cool' ? customerConsentConfirmed.value : false,
      recovered: data.value.recoveryEnabled ? { foam: Number(recFoam.value) || 0, gel: Number(recGel.value) || 0 } : null,
      ...who()
    });
    if (r && r.temp_breach) {
      toast.value = `Đã chặn giao ${st.orderId} do nhiệt độ ${t}°C ngoài 0–4°C; đơn đã chuyển QC giữ lạnh.`;
    } else {
      const modeText = HANDOVER_MODE[handoverMode.value];
      const receiverText = handoverMode.value === 'approved_reception_cool' && alternateReceiverName.value.trim()
        ? ` Người nhận thay: ${alternateReceiverName.value.trim()}.` : '';
      const tempText = t != null ? ` Nhiệt độ lúc giao ${t}°C.` : '';
      toast.value = `Đã giao thành công ${st.orderId} (${modeText})${photo.value ? ' kèm ảnh' : ''}.${receiverText}${tempText}${r && r.recovered && (r.recovered.foam || r.recovered.gel) ? ` Đã thu ${r.recovered.foam} thùng xốp, ${r.recovered.gel} túi gel.` : ''}`;
    }
    await close();
  } catch (e) {
    panelError.value = logisticsError(e);
  } finally {
    busy.value = false;
  }
}

async function fail(st) {
  panelError.value = '';
  if (busy.value) return;
  if (!reason.value) {
    panelError.value = 'Chọn lý do không giao được.';
    return;
  }
  busy.value = true;
  try {
    await api.ops.shipper.fail(ctx.value, { orderId: st.orderId, reason: reason.value, note: note.value, ...who() });
    toast.value = `Đã ghi nhận mang ${st.orderId} về kho mát Hub; điều phối đã nhận lịch chờ giao bù.`;
    await close();
  } catch (e) {
    panelError.value = logisticsError(e);
  } finally {
    busy.value = false;
  }
}
</script>
