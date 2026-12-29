<template>
  <div class="tracking-view">
    <div class="wrap narrow">
      <router-link to="/account" class="pl-btn sm back">← {{ t('account.tracking.backBtn') }}</router-link>

      <section v-if="loading && !tracking" class="pl-card" role="status">
        <p class="pl-lead">{{ t('account.tracking.loading') }}</p>
      </section>

      <section v-else-if="loadError" class="pl-card" role="alert">
        <h1 class="pl-h1">{{ t('account.tracking.title') }}</h1>
        <p class="pl-error">{{ loadError }}</p>
        <router-link to="/account" class="pl-btn primary">{{ t('account.tracking.backBtn') }}</router-link>
      </section>

      <template v-else-if="tracking">
        <header class="pl-card">
          <h1 class="pl-h1">{{ t('account.tracking.title') }}</h1>
          <p v-if="tracking.order_code" class="pl-note">
            {{ t('account.tracking.orderCodeLabel') }} <b>{{ tracking.order_code }}</b>
          </p>
          <dl class="facts">
            <div v-if="tracking.phase_label_vi || tracking.status_label_vi || tracking.order_state" data-testid="tracking-status">
              <dt>Trạng thái đơn</dt><dd>{{ tracking.status_label_vi || tracking.phase_label_vi || orderStateLabel }}</dd>
            </div>
            <div v-if="tracking.auto_dispatch" data-testid="tracking-auto-dispatch"><dt>Đặt hãng tự động</dt><dd>{{ tracking.auto_dispatch.label_vi }}</dd></div>
            <div v-if="tracking.next_milestone_label_vi"><dt>Mốc tiếp theo</dt><dd>{{ tracking.next_milestone_label_vi }}</dd></div>
            <div v-if="tracking.delivery_date">
              <dt>{{ t('account.tracking.deliveryDateLabel') }}</dt>
              <dd class="num">{{ fmtDay(tracking.delivery_date) }}</dd>
            </div>
            <div v-if="tracking.delivery_window_label">
              <dt>Khung giờ giao</dt><dd>{{ tracking.delivery_window_label }}<template v-if="windowTimeText"> · {{ windowTimeText }}</template></dd>
            </div>
            <div v-if="tracking.delivery_fee_vnd != null" data-testid="tracking-delivery-fee">
              <dd class="num fee-sentence">{{ deliveryFeeCustomerText(tracking) }}</dd>
            </div>
            <div v-if="tracking.payable_vnd != null"><dt>Tổng tuần</dt><dd class="num">{{ fmt(tracking.payable_vnd) }}</dd></div>
            <div v-if="tracking.balance_vnd != null"><dt>Số dư Fresh Credit</dt><dd class="num">{{ fmt(tracking.balance_vnd) }}</dd></div>
            <div v-if="tracking.payment_shortfall?.needs_topup"><dt>{{ tracking.payment_shortfall.unpaid_week_count > 1 || tracking.payment_shortfall.scope === 'remaining_weeks' ? 'Còn thiếu (các tuần còn lại)' : 'Còn thiếu' }}</dt><dd class="num">{{ fmt(tracking.payment_shortfall.shortfall_vnd) }}</dd></div>
            <div v-if="tracking.payment_lock_label_vi || tracking.payment_state"><dt>Thanh toán</dt><dd>{{ normalizePaymentLockLabel(tracking.payment_lock_label_vi, '', tracking) }}</dd></div>
            <div v-if="tracking.delivery_address">
              <dt>{{ t('account.tracking.deliveryAddressLabel') }}</dt>
              <dd>{{ dedupeAddress(tracking.delivery_address) }}</dd>
            </div>
            <div v-if="tracking.eta_label || tracking.eta_minutes != null || tracking.eta_at">
              <dt>{{ t('account.tracking.etaLabel') }}</dt>
              <dd>{{ tracking.eta_label || (tracking.eta_at ? `${fmtDeadline(new Date(tracking.eta_at))} (giờ VN)` : `khoảng ${tracking.eta_minutes} phút`) }}</dd>
            </div>
            <div v-if="tracking.stop">
              <dt>{{ t('account.tracking.stopLabel', { seq: tracking.stop.seq, total: tracking.stop.total ?? '?' }) }}</dt>
              <dd v-if="tracking.shipper">{{ tracking.shipper.name }}</dd>
            </div>
          </dl>
          <p v-if="devClockBanner" class="pl-panel note" role="status" data-testid="dev-clock-banner">{{ devClockBanner }}</p>
          <p v-if="tracking.payment_shortfall?.needs_topup" class="pl-panel warn" role="alert" data-testid="tracking-shortfall-alert">{{ shortfallLabelVi(tracking.payment_shortfall, fmt) }}</p>
          <div v-if="tracking.payment_shortfall?.needs_topup && tracking.payment_shortfall?.action === 'buy_pack'" class="head-actions">
            <router-link class="pl-btn orange sm" to="/account?tab=credit" data-testid="tracking-topup-btn">{{ topupButtonLabelVi(tracking.payment_shortfall, fmt) }}</router-link>
          </div>
          <div class="head-actions">
            <button class="pl-btn sm" type="button" :disabled="refreshing" @click="refresh">
              {{ refreshing ? t('account.tracking.refreshing') : t('account.tracking.refreshBtn') }}
            </button>
          </div>
        </header>

        <section class="pl-card" aria-label="Tiến trình đơn hàng">
          <p class="journey" data-testid="tracking-journey"><b>Hành trình:</b> {{ journeyText }}</p>
          <TrackingTimeline :steps="displaySteps" :substeps="tracking.substeps || []" :milestones="tracking.milestones || []" :clock="tracking.clock" :uses-warehouse="tracking.uses_warehouse" :failed="tracking.order_state === 'FAILED'" />
          <p v-if="heldMessage" class="pl-panel note" data-testid="held-message" :data-held="tracking.held_reason">
            <b>{{ heldMessage.title }}</b><br />{{ heldMessage.note }}
          </p>
          <p v-if="tracking.before_delivery_day" class="pl-panel note" data-testid="scheduled-note">
            <b>{{ t('account.tracking.scheduledTitle') }}</b><br />
            {{ t('account.tracking.scheduledNote', { date: fmtDay(tracking.delivery_date), window: tracking.delivery_window_label ? ` · ${tracking.delivery_window_label}` : '' }) }}
          </p>
          <p v-if="chargedNotLocked" class="pl-panel note" data-testid="charged-not-locked">
            <b>{{ t('account.tracking.chargedNotLockedTitle') }}</b><br />{{ t('account.tracking.chargedNotLockedNote') }}
          </p>
          <p v-else-if="tracking.order_state === 'DRAFT' && !lockedStepReached" class="pl-panel note">
            <b>{{ t('account.tracking.notStartedTitle') }}</b><br />{{ t('account.tracking.notStartedNote') }}
          </p>
          <div v-if="tracking.order_state === 'COMPLETED' && tracking.delivery_proof" class="proof">
            <p><b>{{ t('account.tracking.deliveredTitle') }}</b></p>
            <p v-if="tracking.delivery_proof.delivered_at" class="num">
              {{ t('account.tracking.deliveredAt', { time: fmtDeadline(new Date(tracking.delivery_proof.delivered_at)) }) }}
            </p>
            <p v-if="handoverText" data-testid="proof-handover">{{ t('account.tracking.proof.handoverLabel') }} <b>{{ handoverText }}</b></p>
            <p v-if="tracking.delivery_proof.receiver_name" data-testid="proof-receiver">{{ t('account.tracking.proof.receiverLabel') }} <b>{{ tracking.delivery_proof.receiver_name }}</b></p>
            <p v-if="tracking.delivery_proof.handover_note" data-testid="proof-note">{{ tracking.delivery_proof.handover_note }}</p>
            <p v-if="tracking.delivery_proof.delivery_temp_c != null" class="num" data-testid="proof-temp">{{ t('account.tracking.proof.tempLabel') }} <b>{{ t('account.tracking.proof.tempValue', { temp: tracking.delivery_proof.delivery_temp_c }) }}</b></p>
            <img v-if="tracking.delivery_proof.photo_url" :src="tracking.delivery_proof.photo_url" alt="Ảnh giao hàng" loading="lazy" />
          </div>
        </section>

        <section v-if="showShipperCard" class="pl-card" data-testid="tracking-shipper-card">
          <h2 class="pl-h2">Shipper giao hàng</h2>
          <p v-if="tracking.shipper?.name"><b>{{ tracking.shipper.name }}</b><span v-if="tracking.auto_dispatch?.carrier_name"> · {{ tracking.auto_dispatch.carrier_name }}</span></p>
          <p v-else class="pl-note" data-testid="tracking-shipper-waiting">Đang chờ hãng gán shipper cho đơn của bạn.</p>
          <p v-if="tracking.shipper_location" class="num" data-testid="tracking-shipper-location">
            Vị trí shipper<template v-if="tracking.shipper_location.updated_at || tracking.shipper_location.recorded_at"> cập nhật lúc {{ fmtDeadline(new Date(tracking.shipper_location.updated_at || tracking.shipper_location.recorded_at)) }} (giờ VN)</template><template v-if="tracking.shipper_location.source"> · nguồn {{ shipperSourceLabel }}</template>
          </p>
          <p v-else class="pl-note" data-testid="tracking-shipper-no-gps">Đang chờ vị trí shipper — hãng chưa gửi GPS nên bản đồ chưa hiện điểm shipper. Trang tự cập nhật khi có vị trí thật.</p>
          <a v-if="tracking.carrier?.tracking_url" class="pl-btn primary" :href="tracking.carrier.tracking_url" target="_blank" rel="noopener noreferrer" data-testid="tracking-carrier-link">
            Xem hành trình trên trang hãng
          </a>
        </section>

        <section v-if="tracking.carrier" class="pl-card" data-testid="tracking-carrier">
          <h2 class="pl-h2">{{ t('account.tracking.carrierTitle') }}</h2>
          <p v-if="tracking.carrier.name"><b>{{ tracking.carrier.name }}</b></p>
          <p v-if="tracking.carrier.external_tracking_code" class="num">
            {{ t('account.tracking.carrierCodeLabel') }} <b>{{ tracking.carrier.external_tracking_code }}</b>
          </p>
          <p v-if="tracking.carrier.last_status">{{ t('account.tracking.carrierStatusLabel') }} {{ carrierStatusText }}</p>
          <p v-if="tracking.carrier.handed_over_at" class="num">
            {{ t('account.tracking.carrierHandedOverAt', { time: fmtDeadline(new Date(tracking.carrier.handed_over_at)) }) }}
          </p>
          <a v-if="tracking.carrier.tracking_url" class="pl-btn primary" :href="tracking.carrier.tracking_url" target="_blank" rel="noopener noreferrer">
            {{ t('account.tracking.carrierTrackBtn') }}
          </a>
        </section>

        <section v-if="locationRows.length" class="pl-card" data-testid="tracking-locations">
          <h2 class="pl-h2">{{ t('account.tracking.locationsTitle') }}</h2>
          <dl class="facts">
            <div v-for="row in locationRows" :key="row.key">
              <dt>{{ row.label }}</dt>
              <dd>{{ row.name }}<template v-if="row.address"> · {{ dedupeAddress(row.address) }}</template></dd>
            </div>
          </dl>
        </section>

        <section v-if="tracking.delivery_issue" class="pl-card" data-testid="tracking-delivery-issue" role="status">
          <h2 class="pl-h2">{{ t('account.tracking.issueTitle') }}</h2>
          <p v-if="tracking.delivery_issue.failed_at" class="num">
            {{ t('account.tracking.issueFailedAt', { time: fmtDeadline(new Date(tracking.delivery_issue.failed_at)) }) }}
          </p>
          <p v-if="tracking.delivery_issue.returned_at" class="num">
            {{ t('account.tracking.issueReturnedAt', { place: tracking.delivery_issue.return_location_name || t('account.tracking.collectionLocationLabel'), time: fmtDeadline(new Date(tracking.delivery_issue.returned_at)) }) }}
          </p>
          <p v-else-if="tracking.delivery_issue.return_location_name">{{ t('account.tracking.issueReturned') }}</p>
          <p v-if="tracking.delivery_issue.redelivery && tracking.delivery_issue.redelivery.day" class="num">
            {{ t('account.tracking.issueRedelivery', { day: fmtDay(tracking.delivery_issue.redelivery.day) }) }}
          </p>
        </section>

        <section v-if="showMap" class="pl-card" aria-label="Bản đồ theo dõi">
          <TrackingMap :key="tracking.order_state" :tracking="tracking" />
        </section>

        <!-- Không lộ SĐT shipper; nút gọi chỉ hiện khi API có số tổng đài thật. -->
        <section v-if="tracking.shipper || tracking.switchboard_phone" class="pl-card contact">
          <p v-if="tracking.shipper">
            {{ t('account.tracking.shipperLabel') }} <b>{{ tracking.shipper.name }}</b>
          </p>
          <a v-if="tracking.switchboard_phone" class="pl-btn primary" :href="phoneHref(tracking.switchboard_phone)">
            {{ t('account.tracking.callSwitchboardBtn') }}
          </a>
        </section>

        <!-- Panel mô phỏng dev KHÔNG hiện ở tracking khách (kể cả bản dev
             local): chỉ dùng ở màn vận hành LogisticsPlanView của Admin/dev. -->
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../shared/api';
import { useI18n } from '../shared/i18n';
import { fmtDay, fmtDeadline } from '../shared/utils/time';
import { fmt } from '../shared/utils/formatters';
import { pollIntervalFor, trackingErrorKey } from '../shared/api/adapters/tracking';
import { useMovaStore } from '../stores/useMovaStore';
import { dedupeAddress } from '../shared/domain/address';
import { balancedParens, clockBannerText, deliveryFeeCustomerText, normalizePaymentLockLabel, shortfallLabelVi, topupButtonLabelVi, weekStatusLabel } from '../shared/domain/chargeLabels';
import { phoneHref } from '../shared/utils/phone';
import TrackingTimeline from '../components/tracking/TrackingTimeline.vue';
import TrackingMap from '../components/tracking/TrackingMap.vue';

const { t } = useI18n();
const route = useRoute();
const accountStore = useMovaStore();

const weekId = computed(() => String(route.params.week_id || ''));
const tracking = ref(null);
const loading = ref(true);
const refreshing = ref(false);
const loadError = ref('');

// Trước ngày giao, bước cuối chưa bắt đầu: nhãn không được nói "đang giao".
const displaySteps = computed(() => {
  const steps = tracking.value?.steps || [];
  if (!tracking.value?.before_delivery_day) return steps;
  return steps.map((step) => (step.key === 'delivering' ? { ...step, label: t('account.tracking.scheduledTitle'), label_vi: t('account.tracking.scheduledTitle') } : step));
});
const devClockBanner = computed(() => clockBannerText(tracking.value?.clock, (iso) => fmtDeadline(new Date(iso))));
const journeyText = computed(() => {
  const locs = tracking.value?.locations || {};
  const origin = locs.factory || locs.origin;
  const originName = origin?.name || 'Nhà máy đối tác KCN Hiệp Phước';
  const originAddress = origin?.address && !originName.includes(origin.address) ? ` (${origin.address})` : '';
  const collection = locs.collection_point;
  const middle = collection && (collection.name || collection.address)
    ? ` → ${collection.name || 'Điểm gom'}${collection.address ? ` (${collection.address})` : ''}` : '';
  return balancedParens(`${originName}${originAddress}${middle} → địa chỉ của bạn`);
});
const showShipperCard = computed(() => Boolean(tracking.value?.auto_dispatch || tracking.value?.shipper || tracking.value?.carrier));
const shipperSourceLabel = computed(() => {
  const src = String(tracking.value?.shipper_location?.source || '').toLowerCase();
  return src === 'lalamove' || src === 'carrier' ? 'hãng vận chuyển' : src === 'gps' ? 'GPS shipper' : 'hãng vận chuyển';
});
const showMap = computed(() => !tracking.value?.before_delivery_day
  && (['IN_TRANSIT', 'CROSS_DOCK', 'DELIVERING'].includes(tracking.value?.order_state)
    || Boolean(tracking.value?.shipper_location)
    || ['booked', 'shipper_assigned', 'picking_up', 'picked_up', 'delivering'].includes(tracking.value?.auto_dispatch?.status)));
// Đơn đã trừ tiền trong lô đã khóa: backend suy bước đã chốt từ lô dù order_state còn DRAFT
// (dữ liệu lệch cũ) — khi đó không hiện ghi chú "chưa bắt đầu" mâu thuẫn với timeline.
const lockedStepReached = computed(() => {
  const step = tracking.value?.steps?.find((s) => s.key === 'locked');
  return !!step && step.state !== 'upcoming';
});

// Phân biệt hai mốc khác nhau: tiền ĐÃ chốt trừ (charged_at) nhưng lô CHƯA chốt sổ
// sản xuất (bước locked chưa tới) — nhãn tài khoản và tracking không mâu thuẫn.
const chargedNotLocked = computed(() => Boolean(tracking.value?.charged_at) && !lockedStepReached.value);

const orderStateLabel = computed(() => weekStatusLabel(String(tracking.value?.order_state || '').toLowerCase(), 'Đang xử lý'));
const windowTimeText = computed(() => {
  const w = tracking.value?.delivery_window;
  if (!w?.start_at && !w?.end_at) return '';
  const fmtAt = (v) => (v && Number.isFinite(Date.parse(v)) ? fmtDeadline(new Date(v)) : '');
  return [fmtAt(w.start_at), fmtAt(w.end_at)].filter(Boolean).join(' – ');
});
const carrierStatusText = computed(() => {
  const status = tracking.value?.carrier?.last_status;
  if (!status) return '';
  return tracking.value?.carrier?.last_status_label_vi || t(`account.tracking.events.${status}`) || status;
});
const locationRows = computed(() => {
  const locs = tracking.value?.locations || {};
  return [
    { key: 'factory', label: t('account.tracking.factoryLocationLabel'), loc: locs.factory || locs.origin },
    { key: 'collection_point', label: t('account.tracking.collectionLocationLabel'), loc: locs.collection_point },
    { key: 'customer', label: 'Điểm giao của bạn', loc: locs.customer || locs.destination }
  ].filter((r) => r.loc && (r.loc.name || r.loc.address))
    .map((r) => ({ key: r.key, label: r.label, name: r.loc.name || r.label, address: r.loc.address }));
});

// Thông điệp theo held_reason: chưa tới mốc trừ thì KHÔNG báo kiểm tra số dư.
const heldMessage = computed(() => {
  const tr = tracking.value;
  if (!tr || !tr.held_reason) return null;
  const chargeAt = tr.charge_at ? fmtDeadline(new Date(tr.charge_at)) : null;
  switch (tr.held_reason) {
    case 'not_yet_charged':
      return {
        title: t('account.tracking.held.notYetChargedTitle'),
        note: chargeAt ? t('account.tracking.held.notYetChargedNote', { time: chargeAt }) : t('account.tracking.held.notYetChargedNoteNoTime')
      };
    case 'insufficient_credit':
      return {
        title: t('account.tracking.held.insufficientTitle'),
        note: (tr.payment_shortfall?.shortfall_vnd ?? tr.amount_needed_vnd) != null
          ? t('account.tracking.held.insufficientNote', { amount: fmt(tr.payment_shortfall?.shortfall_vnd ?? tr.amount_needed_vnd) })
          : t('account.tracking.held.insufficientNoteNoAmount')
      };
    case 'no_active_token':
      return { title: t('account.tracking.held.noTokenTitle'), note: t('account.tracking.held.noTokenNote') };
    case 'bank_transfer_pending':
      return { title: t('account.tracking.held.bankTransferPendingTitle'), note: t('account.tracking.held.bankTransferPendingNote') };
    case 'batch_locked_unpaid':
      return { title: t('account.tracking.held.batchLockedTitle'), note: t('account.tracking.held.batchLockedNote') };
    default:
      return { title: t('account.tracking.held.genericTitle'), note: t('account.tracking.held.genericNote') };
  }
});

// Hình thức bàn giao bước 6: chỉ hiện khi backend gửi, giá trị lạ thì ẩn.
const handoverText = computed(() => {
  const h = tracking.value?.delivery_proof?.handover_type;
  if (h === 'direct_customer' || h === 'hand_to_customer' || h === 'direct') return t('account.tracking.proof.handoverDirect');
  if (h === 'approved_reception_cool' || h === 'reception' || h === 'security' || h === 'leave_with_reception') return t('account.tracking.proof.handoverReception');
  return null;
});

let pollTimer = null;
function clearPoll() {
  if (pollTimer !== null) {
    clearTimeout(pollTimer);
    pollTimer = null;
  }
}
function schedulePoll() {
  clearPoll();
  const ms = pollIntervalFor(tracking.value?.before_delivery_day ? 'CROSS_DOCK' : tracking.value?.order_state, tracking.value);
  if (ms > 0) pollTimer = setTimeout(() => { void load(false); }, ms);
}

let loadGeneration = 0;
function clearTracking(message = '') {
  loadGeneration += 1; // phản hồi đang bay của phiên cũ bị bỏ, không hiện lại dữ liệu cũ
  clearPoll();
  tracking.value = null;
  loading.value = false;
  refreshing.value = false;
  loadError.value = message;
}

async function load(first = false) {
  const generation = ++loadGeneration;
  const ownerId = accountStore.customerId;
  if (first) loading.value = true;
  else refreshing.value = true;
  loadError.value = '';
  try {
    const r = await api.customer.getTracking(weekId.value);
    if (generation !== loadGeneration || ownerId !== accountStore.customerId) return;
    if (r.status === 'error') {
      const errKey = trackingErrorKey(r.error);
      loadError.value = errKey ? t(`account.tracking.${errKey}`) : (r.error?.message || t('account.tracking.loadError'));
      tracking.value = null;
    } else {
      tracking.value = r.data;
    }
  } catch {
    if (generation !== loadGeneration || ownerId !== accountStore.customerId) return;
    // Lỗi mạng khi poll: giữ bản đang hiện chỉ khi vẫn cùng phiên đăng nhập.
    if (!tracking.value) loadError.value = t('account.tracking.loadError');
  } finally {
    if (generation === loadGeneration) {
      loading.value = false;
      refreshing.value = false;
      if (tracking.value) schedulePoll();
    }
  }
}

// Đăng xuất/đổi tài khoản ngay trên trang tracking: xoá mã đơn/địa chỉ cũ ngay,
// đăng nhập (lại) thì tự tải bản của tài khoản mới, không chờ bấm Làm mới.
watch(
  () => accountStore.customerId,
  (nextId, prevId) => {
    if (nextId === prevId) return;
    if (!nextId) {
      clearTracking(t('account.tracking.signedOutNote'));
    } else {
      clearTracking('');
      void load(true);
    }
  }
);

function refresh() {
  void load(false);
}

watch(weekId, (next, prev) => { if (next !== prev) { clearTracking(''); void load(true); } });
onMounted(() => { void load(true); });
onBeforeUnmount(() => { clearPoll(); });
</script>

<style scoped>
.tracking-view { padding: 16px 0 48px; }
.wrap.narrow { max-width: 720px; margin: 0 auto; padding: 0 16px; display: grid; gap: 14px; }
.back { justify-self: start; }
.facts { margin: 12px 0 0; display: grid; gap: 8px; }
.facts > div { display: flex; justify-content: space-between; gap: 12px; font-size: 16px; }
.facts dt { color: var(--muted); }
.facts dd { margin: 0; font-weight: 700; text-align: right; min-width: 0; overflow-wrap: anywhere; }
.facts dt { min-width: 0; overflow-wrap: anywhere; }
.fee-sentence { overflow-wrap: anywhere; line-height: 1.45; }
.journey { margin: 0 0 8px; font-size: 16px; overflow-wrap: anywhere; }
.head-actions { margin-top: 12px; display: flex; gap: 8px; }
.note { font-size: 16px; background: var(--butter); border-color: var(--amber-line); }
.proof { display: grid; gap: 6px; margin-top: 12px; }
.proof img { width: 100%; max-height: 240px; object-fit: cover; border-radius: 12px; }
.contact { display: grid; gap: 10px; }
.contact p { margin: 0; font-size: 16px; }
</style>
