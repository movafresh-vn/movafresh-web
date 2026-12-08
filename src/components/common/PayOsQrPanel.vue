<template>
  <div class="payos-panel" data-testid="payos-qr-panel">
    <!-- Xác nhận thành công -->
    <div v-if="current.status === 'paid'" class="payos-paid" role="status" data-testid="payos-paid-banner">
      <span class="payos-check">✓</span>
      <div>
        <b>{{ t('payment.paidTitle') }}</b>
        <p class="pl-note">{{ t('payment.paidSub') }}</p>
      </div>
    </div>

    <!-- Hết hạn / Đã hủy -->
    <div v-else-if="current.status === 'expired' || current.status === 'cancelled'" class="pl-panel warn" role="status">
      <p>{{ current.status === 'expired' ? t('payment.expiredNotice') : t('payment.cancelledNotice') }}</p>
      <button class="pl-btn primary" type="button" data-testid="payos-regenerate" @click="$emit('regenerate')">
        {{ t('payment.regenerateQr') }}
      </button>
    </div>

    <!-- Lệch số tiền (3388 Suspense) -->
    <div v-else-if="current.status === 'mismatch'" class="pl-panel warn" role="alert">
      <p>{{ t('payment.mismatchNotice') }}</p>
    </div>

    <!-- Đang chờ thanh toán -->
    <template v-else>
      <p v-if="verifyingReturn" class="pl-panel good" role="status">{{ t('payment.verifyingReturn') }}</p>
      <p v-else class="pl-lead">{{ t('payment.scanLead') }}</p>

      <div class="payos-grid">
        <div v-if="current.qr_code" class="payos-qr-box">
          <QrCode :value="current.qr_code" :label="t('payment.title')" />
        </div>
        <div class="payos-details">
          <div class="payos-row">
            <span class="payos-lbl">{{ t('payment.amountLabel') }}</span>
            <div class="payos-val-row">
              <b class="num payos-amt">{{ fmt(current.expected_amount_vnd) }}</b>
              <button type="button" class="copy-btn" @click="copyField('amount', String(current.expected_amount_vnd))">
                {{ copiedKey === 'amount' ? t('payment.copied') : t('payment.copy') }}
              </button>
            </div>
          </div>

          <div v-if="current.account_number" class="payos-row">
            <span class="payos-lbl">{{ t('payment.accountNumberLabel') }}</span>
            <div class="payos-val-row">
              <b class="num">{{ current.account_number }}</b>
              <button type="button" class="copy-btn" @click="copyField('acc', current.account_number)">
                {{ copiedKey === 'acc' ? t('payment.copied') : t('payment.copy') }}
              </button>
            </div>
          </div>

          <div v-if="current.account_name" class="payos-row">
            <span class="payos-lbl">{{ t('payment.accountNameLabel') }}</span>
            <b>{{ current.account_name }}</b>
          </div>

          <div class="payos-row">
            <span class="payos-lbl">{{ t('payment.transferContentLabel') }}</span>
            <div class="payos-val-row">
              <b class="ref">{{ current.transfer_description }}</b>
              <button type="button" class="copy-btn" @click="copyField('desc', current.transfer_description)">
                {{ copiedKey === 'desc' ? t('payment.copied') : t('payment.copy') }}
              </button>
            </div>
          </div>

          <div class="payos-timer num">
            {{ t('payment.countdownLabel') }}: <b>{{ countdownText }}</b>
          </div>
        </div>
      </div>

      <p v-if="current.mode === 'manual_fallback'" class="pl-note">{{ t('payment.manualFallbackNote') }}</p>
      <p v-else class="pl-note">{{ t('payment.waitingBank') }}</p>
      <p v-if="pollError" class="pl-error" role="alert">{{ pollError }}</p>

      <div class="payos-actions">
        <button
          class="pl-btn primary"
          type="button"
          data-testid="payos-check-now"
          :disabled="checking"
          @click="checkNow"
        >
          {{ checking ? t('payment.checking') : t('payment.checkNow') }}
        </button>

        <template v-if="current.checkout_url">
          <button
            v-if="inMiniApp"
            class="pl-btn outline"
            type="button"
            @click="copyField('link', current.checkout_url)"
          >
            {{ copiedKey === 'link' ? t('payment.copied') : t('payment.copyCheckoutLink') }}
          </button>
          <a
            v-else
            class="pl-btn outline payos-link"
            :href="current.checkout_url"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ t('payment.openPayos') }}
          </a>
        </template>

        <button
          class="pl-btn ghost"
          type="button"
          data-testid="payos-cancel"
          :disabled="cancelling"
          @click="cancelSession"
        >
          {{ t('payment.cancelSession') }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { api } from '../../shared/api';
import { createIntentPoller, isTerminalIntentStatus } from '../../shared/domain/payosPolling';
import { useI18n } from '../../shared/i18n';
import { fmt } from '../../shared/utils/formatters';
import QrCode from './QrCode.vue';

const { t } = useI18n();
const inMiniApp = isZaloMiniApp();

const props = defineProps({
  intent: { type: Object, required: true },
  verifyingReturn: { type: Boolean, default: false }
});

const emit = defineEmits(['paid', 'updated', 'cancelled', 'regenerate']);

const current = ref({ ...props.intent });
const copiedKey = ref('');
const checking = ref(false);
const cancelling = ref(false);
const pollError = ref('');
const remainingSec = ref(0);

const countdownText = computed(() => {
  const sec = Math.max(0, remainingSec.value);
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
});

let poller = null;
let countdownTimer = null;

function updateCountdown() {
  const expMs = new Date(current.value.expires_at).getTime();
  const diff = Math.max(0, Math.floor((expMs - Date.now()) / 1000));
  remainingSec.value = diff;
  if (diff <= 0 && current.value.status === 'pending') {
    current.value = { ...current.value, status: 'expired' };
    poller?.stop();
  }
}

function setupPoller() {
  poller?.stop();
  if (!current.value?.id || isTerminalIntentStatus(current.value.status)) return;
  poller = createIntentPoller({
    fetchIntent: ({ sync }) => api.customer.getPaymentIntent(current.value.id, { sync }),
    onUpdate(next) {
      current.value = next;
      emit('updated', next);
    },
    onPaid(next) {
      emit('paid', next);
    },
    onError(msg) {
      pollError.value = msg;
    }
  });
  poller.start();
}

async function checkNow() {
  pollError.value = '';
  checking.value = true;
  try {
    if (poller) {
      await poller.pollOnce({ sync: true });
    } else {
      const r = await api.customer.getPaymentIntent(current.value.id, { sync: true });
      if (r.status === 'success') {
        current.value = r.data;
        emit('updated', r.data);
        if (r.data.status === 'paid') emit('paid', r.data);
      } else {
        pollError.value = r.error.message;
      }
    }
  } finally {
    checking.value = false;
  }
}

async function cancelSession() {
  pollError.value = '';
  cancelling.value = true;
  try {
    const r = await api.customer.cancelPaymentIntent(current.value.id);
    if (r.status === 'success') {
      current.value = r.data;
      poller?.stop();
      emit('cancelled', r.data);
    } else {
      pollError.value = r.error.message;
    }
  } finally {
    cancelling.value = false;
  }
}

async function copyField(key, val) {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(String(val));
      copiedKey.value = key;
      setTimeout(() => {
        if (copiedKey.value === key) copiedKey.value = '';
      }, 2000);
    }
  } catch {
    // ignore clipboard errors in restricted WebViews
  }
}

watch(
  () => props.intent,
  (next) => {
    if (next && next.id !== current.value?.id) {
      current.value = { ...next };
      updateCountdown();
      setupPoller();
    }
  }
);

onMounted(() => {
  updateCountdown();
  countdownTimer = setInterval(updateCountdown, 1000);
  setupPoller();
  if (props.verifyingReturn && current.value.status === 'pending') {
    void checkNow();
  }
});

onUnmounted(() => {
  poller?.stop();
  if (countdownTimer !== null) clearInterval(countdownTimer);
});
</script>

<style scoped>
.payos-panel { display: grid; gap: 12px; padding: 14px; border: 1.5px solid var(--line); border-radius: 14px; background: var(--bg); }
.payos-grid { display: grid; grid-template-columns: 184px 1fr; gap: 14px; align-items: start; }
@media (max-width: 560px) { .payos-grid { grid-template-columns: 1fr; justify-items: center; } }
.payos-qr-box { width: 184px; height: 184px; background: var(--white); padding: 8px; border-radius: 12px; border: 1px solid var(--line); }
.payos-details { display: grid; gap: 8px; width: 100%; }
.payos-row { display: grid; gap: 2px; font-size: 14px; }
.payos-lbl { color: var(--muted); font-size: 13px; }
.payos-val-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.payos-amt { font-size: 20px; color: var(--green-d); }
.ref { background: var(--butter); padding: 2px 8px; border-radius: 8px; letter-spacing: .03em; }
.copy-btn { border: 1px solid var(--line); background: var(--white); border-radius: 8px; padding: 3px 10px; font-size: 12px; font-weight: 700; cursor: pointer; }
.payos-timer { font-size: 13px; color: var(--orange-ink); margin-top: 2px; }
.payos-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.payos-link { text-decoration: none; text-align: center; }
.payos-paid { display: flex; align-items: center; gap: 12px; padding: 12px; border-radius: 12px; background: var(--green-soft); color: var(--green-d); }
.payos-check { width: 32px; height: 32px; border-radius: 50%; background: var(--green); color: var(--white); display: flex; align-items: center; justify-content: center; font-weight: 800; flex-shrink: 0; }
</style>
