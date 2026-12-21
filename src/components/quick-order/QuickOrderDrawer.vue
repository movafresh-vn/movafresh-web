<template>
  <div v-if="sku" class="qo-backdrop" role="dialog" aria-modal="true" :aria-label="skuName" @click.self="closeDrawer">
    <div class="qo-sheet">
      <header class="qo-head">
        <div>
          <span class="qo-eyebrow">{{ t('home.quickOrder.drawer.eyebrow') }}</span>
          <h3>{{ skuName }}</h3>
        </div>
        <button type="button" class="qo-close" :aria-label="t('home.quickOrder.drawer.closeAria')" @click="closeDrawer">✕</button>
      </header>

      <!-- STEP 2: Single-screen compact checkout form -->
      <form v-if="!paymentIntent" class="qo-body" @submit.prevent="submitOrder">
        <div class="qo-summary">
          <div>
            <b>{{ formatMoney(sku.price_vnd) }}</b>
            <small>{{ t('home.quickOrder.meta', { people: sku.people_count, servings: sku.servings_count }) }}</small>
          </div>
          <label class="qo-date-pick">
            <span>{{ t('home.quickOrder.drawer.deliveryDateLabel') }}</span>
            <select v-model="form.delivery_date" required>
              <option v-for="d in deliveryDates" :key="d" :value="d">{{ formatWeekdayDate(d) || d }}</option>
            </select>
          </label>
        </div>

        <div class="qo-grid">
          <label class="qo-field">
            <span>{{ t('home.quickOrder.drawer.nameLabel') }}</span>
            <input v-model.trim="form.recipient_name" type="text" required :placeholder="t('home.quickOrder.drawer.namePlaceholder')" />
          </label>
          <label class="qo-field">
            <span>{{ t('home.quickOrder.drawer.phoneLabel') }}</span>
            <input v-model.trim="form.phone" type="tel" required :placeholder="t('home.quickOrder.drawer.phonePlaceholder')" />
          </label>
        </div>

        <label class="qo-field">
          <span>{{ t('home.quickOrder.drawer.addressLabel') }}</span>
          <input v-model.trim="form.address" type="text" required :placeholder="t('home.quickOrder.drawer.addressPlaceholder')" />
        </label>

        <label class="qo-field">
          <span>{{ t('home.quickOrder.drawer.noteLabel') }}</span>
          <input v-model.trim="form.note" type="text" :placeholder="t('home.quickOrder.drawer.notePlaceholder')" />
        </label>

        <!-- Single unchecked-by-default consent checkbox (A05) -->
        <label class="qo-consent">
          <input v-model="form.consent_accepted" type="checkbox" data-testid="qo-consent-checkbox" />
          <span>
            {{ t('home.quickOrder.drawer.consentText') }}
          </span>
        </label>

        <p v-if="errorMsg" class="qo-err" role="alert">{{ errorMsg }}</p>

        <button
          type="submit"
          class="qo-submit"
          data-testid="qo-submit-vietqr"
          :disabled="submitting || !form.consent_accepted"
        >
          {{ submitting ? t('home.quickOrder.drawer.submitting') : t('home.quickOrder.drawer.submitCta', { amount: formatMoney(sku.price_vnd) }) }}
        </button>
      </form>

      <!-- STEP 3: VietQR Payment Display with strict visibility-aware polling -->
      <div v-else class="qo-qr-wrap" data-testid="qo-qr-panel">
        <div v-if="orderStatus === 'paid'" class="qo-paid-box">
          <h4>{{ t('home.quickOrder.drawer.paidTitle') }}</h4>
          <p>{{ t('home.quickOrder.drawer.paidBody', { sku: skuName || quickOrder?.sku_code || '', date: formatWeekdayDate(quickOrder?.delivery_date) || quickOrder?.delivery_date || '' }) }}</p>
          <button type="button" class="qo-submit" @click="closeDrawer">{{ t('home.quickOrder.drawer.doneBtn') }}</button>
        </div>

        <template v-else>
          <p class="qo-qr-hint">{{ t('home.quickOrder.drawer.qrHint') }}</p>
          <div class="qo-qr-box">
            <img v-if="qrImgUrl" :src="qrImgUrl" :alt="t('home.quickOrder.drawer.qrAlt')" class="qo-qr-img" />
            <code v-else class="qo-qr-raw">{{ paymentIntent.qr_code || paymentIntent.transfer_description }}</code>
          </div>
          <div class="qo-bank-info">
            <div><span>{{ t('home.quickOrder.drawer.amountLabel') }}</span><b>{{ formatMoney(paymentIntent.expected_amount_vnd) }}</b></div>
            <div v-if="paymentIntent.account_number">
              <span>{{ t('home.quickOrder.drawer.accountLabel') }}</span>
              <b>{{ paymentIntent.account_number }}</b>
              <button type="button" class="qo-copy" @click="copyText(paymentIntent.account_number, 'account')">
                {{ copiedField === 'account' ? t('home.quickOrder.drawer.copiedBtn') : t('home.quickOrder.drawer.copyBtn') }}
              </button>
            </div>
            <div>
              <span>{{ t('home.quickOrder.drawer.transferLabel') }}</span>
              <b>{{ paymentIntent.transfer_description }}</b>
              <button type="button" class="qo-copy" @click="copyText(paymentIntent.transfer_description, 'transfer')">
                {{ copiedField === 'transfer' ? t('home.quickOrder.drawer.copiedBtn') : t('home.quickOrder.drawer.copyBtn') }}
              </button>
            </div>
          </div>
          <p class="qo-poll-status">
            {{ pollStatusText }}
          </p>
          <a
            v-if="paymentIntent.checkout_url"
            :href="paymentIntent.checkout_url"
            target="_blank"
            rel="noopener"
            class="qo-link"
          >
            {{ t('home.quickOrder.drawer.openPayos') }}
          </a>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { createQuickOrder, getQuickOrderStatus, trackFunnelStep } from '../../shared/api/quickOrderApi.js';
import { isZaloMiniApp } from '../../services/zaloMiniApp.js';
import { useI18n } from '../../shared/i18n';

const props = defineProps({
  sku: { type: Object, default: null },
  initialProfile: { type: Object, default: () => ({}) }
});

const emit = defineEmits(['close']);

const { locale, t, formatMoney, formatWeekdayDate } = useI18n();
const channel = isZaloMiniApp() ? 'zmp' : 'web';
const submitting = ref(false);
const errorMsg = ref('');
const quickOrder = ref(null);
const paymentIntent = ref(null);
const orderStatus = ref('pending_payment');

const skuName = computed(() => {
  if (!props.sku) return '';
  if (locale.value === 'en') {
    return props.sku.name_en?.trim() || props.sku.name_vi?.trim() || '';
  }
  return props.sku.name_vi?.trim() || props.sku.name_en?.trim() || '';
});

const pollStatusText = computed(() => {
  if (orderStatus.value === 'expired') return t('home.quickOrder.drawer.statusExpired');
  if (orderStatus.value === 'cancelled') return t('home.quickOrder.drawer.statusCancelled');
  if (orderStatus.value === 'mismatch') return t('home.quickOrder.drawer.statusMismatch');
  return t('home.quickOrder.drawer.statusChecking');
});

const deliveryDates = computed(() => {
  const list = props.sku?.next_delivery_dates;
  if (Array.isArray(list) && list.length > 0) return list;
  const fallback = new Date(Date.now() + 2 * 86400 * 1000).toISOString().slice(0, 10);
  return [fallback];
});

const form = reactive({
  delivery_date: '',
  recipient_name: '',
  phone: '',
  address: '',
  note: '',
  consent_accepted: false
});

// Strict polling discipline: only while QR is shown and tab is visible
let pollTimer = null;
let pollingActive = false;
const copiedField = ref('');

function stopPolling() {
  pollingActive = false;
  if (pollTimer) {
    clearTimeout(pollTimer);
    pollTimer = null;
  }
}

watch(
  () => props.sku,
  (next) => {
    stopPolling();
    copiedField.value = '';
    quickOrder.value = null;
    paymentIntent.value = null;
    orderStatus.value = 'pending_payment';
    errorMsg.value = '';
    if (next) {
      form.delivery_date = deliveryDates.value[0] || '';
      form.recipient_name = props.initialProfile?.name || form.recipient_name || '';
      form.phone = props.initialProfile?.phone || form.phone || '';
      form.address = props.initialProfile?.address || form.address || '';
      form.consent_accepted = false;
    }
  },
  { immediate: true }
);

const qrImgUrl = computed(() => {
  const pi = paymentIntent.value;
  if (!pi) return '';
  if (pi.bank_bin && pi.account_number) {
    const desc = encodeURIComponent(pi.transfer_description || '');
    const name = encodeURIComponent(pi.account_name || 'MOVA FRESH');
    return `https://img.vietqr.io/image/${pi.bank_bin}-${pi.account_number}-compact2.png?amount=${pi.expected_amount_vnd}&addInfo=${desc}&accountName=${name}`;
  }
  return '';
});

async function copyText(txt, field) {
  try {
    await navigator.clipboard?.writeText(String(txt || ''));
    copiedField.value = field || '';
  } catch {
    // ignore clipboard errors in restricted webviews
  }
}

async function pollOnce() {
  if (!pollingActive || !quickOrder.value?.id) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  try {
    const res = await getQuickOrderStatus(quickOrder.value.id);
    const st = res?.status || 'pending_payment';
    orderStatus.value = st;
    if (st === 'paid' || st === 'expired' || st === 'cancelled') {
      stopPolling();
      return;
    }
  } catch {
    // continue quietly
  }
  if (pollingActive) {
    pollTimer = setTimeout(pollOnce, 4000);
  }
}

function startPolling() {
  stopPolling();
  pollingActive = true;
  pollTimer = setTimeout(pollOnce, 4000);
}

function onVisibilityChange() {
  if (typeof document === 'undefined') return;
  if (document.hidden) {
    if (pollTimer) {
      clearTimeout(pollTimer);
      pollTimer = null;
    }
  } else if (pollingActive && paymentIntent.value && orderStatus.value === 'pending_payment') {
    pollOnce();
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', onVisibilityChange);
}

onBeforeUnmount(() => {
  stopPolling();
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', onVisibilityChange);
  }
});

async function submitOrder() {
  if (!props.sku || submitting.value) return;
  if (!form.consent_accepted) {
    errorMsg.value = t('home.quickOrder.drawer.consentRequiredErr');
    return;
  }
  errorMsg.value = '';
  submitting.value = true;
  trackFunnelStep({ flow: 'quick_order', step: 'checkout_start', channel, skuCode: props.sku.code });

  try {
    const data = await createQuickOrder({
      sku_code: props.sku.code,
      delivery_date: form.delivery_date,
      recipient_name: form.recipient_name,
      phone: form.phone,
      address: form.address,
      note: form.note || null,
      consent_accepted: true,
      channel
    });
    quickOrder.value = data.quick_order;
    paymentIntent.value = data.payment_intent;
    orderStatus.value = data.quick_order?.status || 'pending_payment';
    trackFunnelStep({
      flow: 'quick_order',
      step: 'qr_shown',
      channel,
      skuCode: props.sku.code,
      orderId: data.quick_order?.id || null
    });
    if (orderStatus.value !== 'paid') {
      startPolling();
    }
  } catch (e) {
    errorMsg.value = e?.message || t('home.quickOrder.drawer.createErr');
  } finally {
    submitting.value = false;
  }
}

function closeDrawer() {
  stopPolling();
  copiedField.value = '';
  emit('close');
}
</script>

<style scoped>
.qo-backdrop {
  position: fixed;
  inset: 0;
  z-index: 900;
  background: rgba(15, 23, 42, 0.56);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.qo-sheet {
  width: 100%;
  max-width: 520px;
  max-height: 92vh;
  overflow-y: auto;
  background: #fffdf9;
  color: #1c241b;
  border-radius: 20px;
  padding: 20px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.22);
}
.qo-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
}
.qo-eyebrow {
  font-size: 12px;
  font-weight: 600;
  color: #2f6b3c;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.qo-head h3 {
  margin: 2px 0 0;
  font-size: 20px;
}
.qo-close {
  border: 0;
  background: #eef1ea;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 16px;
}
.qo-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  background: #f3f7f0;
  padding: 12px 14px;
  border-radius: 12px;
  margin-bottom: 14px;
}
.qo-summary b {
  display: block;
  font-size: 18px;
  color: #1f4d2b;
}
.qo-summary small {
  color: #556355;
}
.qo-date-pick {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
}
.qo-date-pick select {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid #cfd9cc;
  background: #fff;
}
.qo-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.qo-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 10px;
  font-size: 13px;
}
.qo-field input {
  padding: 10px 12px;
  border: 1px solid #d5ddd2;
  border-radius: 10px;
  font-size: 14px;
}
.qo-consent {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12px;
  color: #465446;
  margin: 10px 0 14px;
  cursor: pointer;
}
.qo-err {
  color: #b91c1c;
  font-size: 13px;
  margin: 0 0 10px;
}
.qo-submit {
  width: 100%;
  padding: 13px 16px;
  border: 0;
  border-radius: 12px;
  background: #1f5c34;
  color: #fff;
  font-weight: 700;
  font-size: 15px;
  cursor: pointer;
}
.qo-submit:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.qo-qr-wrap {
  text-align: center;
}
.qo-qr-img {
  width: 240px;
  max-width: 100%;
  border-radius: 12px;
  border: 1px solid #e2e8e0;
  margin: 10px auto;
  display: block;
}
.qo-bank-info {
  text-align: left;
  background: #f5f7f3;
  padding: 12px;
  border-radius: 12px;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.qo-bank-info div {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.qo-copy {
  border: 1px solid #c5d1c2;
  background: #fff;
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 12px;
  cursor: pointer;
}
.qo-poll-status {
  font-size: 12px;
  color: #4b5c4b;
  margin: 10px 0 6px;
}
.qo-link {
  display: inline-block;
  font-size: 13px;
  color: #1f5c34;
  font-weight: 600;
}
@media (max-width: 520px) {
  .qo-grid {
    grid-template-columns: 1fr;
  }
}
</style>
