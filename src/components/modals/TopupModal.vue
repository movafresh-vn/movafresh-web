<template>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="topup-title" @click.self="store.closeModal">
    <div class="mbox box">
      <button class="mclose" type="button" @click="store.closeModal" :aria-label="t('topup.closeAria')"><X :size="18" aria-hidden="true" /></button>
      <h2 id="topup-title" class="pl-h2">{{ t('topup.title') }}</h2>

      <p v-if="loading" class="pl-note" role="status">{{ t('topup.loading') }}</p>
      <p v-else-if="!sum" class="pl-error" role="alert">{{ error || t('topup.loadError') }}</p>

      <template v-else-if="!intent">
        <p v-if="sum.alert_unavailable" class="pl-error" role="alert">{{ t('topup.alertUnavailable') }}</p>
        <p v-if="alert" class="pl-panel warn" role="status">
          {{ t('topup.needPrefix', { week: (alert.week_index ?? 0) + 1 }) }} <b class="num">{{ fmt(alertExplain.need_vnd) }}</b>{{ t('topup.currentPrefix') }} <b class="num">{{ fmt(alertExplain.balance_vnd) }}</b>, còn thiếu <b class="num">{{ fmt(alertExplain.shortfall_vnd) }}</b>.
          {{ t('topup.needSuffix') }} <b>{{ alert.charge_label }}</b> {{ t('topup.needTail') }}
          <template v-if="alert.suggested_topup"> Gói gợi ý giá {{ fmt(alertExplain.pay_vnd) }} (giá gói cố định, không phải số thiếu), cộng {{ fmt(alertExplain.credit_received_vnd) }} Fresh Credit<template v-if="alertExplain.remaining_shortfall_vnd > 0">, mua xong vẫn còn thiếu {{ fmt(alertExplain.remaining_shortfall_vnd) }}</template><template v-else-if="alertExplain.surplus_vnd > 0">, sau tuần này còn dư {{ fmt(alertExplain.surplus_vnd) }}</template>.</template>
        </p>
        <p v-else class="pl-note">{{ t('topup.balanceNote', { balance: fmt(store.balance.total_vnd), pct: Math.round(sum.bonus_pct * 100) }) }}</p>

        <div class="pl-chips col opts" role="radiogroup" :aria-label="t('topup.groupAria')">
          <button v-if="alert && alert.suggested_topup" type="button" class="pl-chip big" :class="{ on: choice === 'need' }" role="radio" :aria-checked="choice === 'need'" @click="choice = 'need'">
            <b class="num">{{ t('topup.enoughTitle', { amount: fmt(alertExplain.pay_vnd) }) }}</b>
            <small class="num">{{ t('topup.enoughSub', { received: fmt(alertExplain.credit_received_vnd), bonus: fmt(alertExplain.bonus_vnd) }) }}</small>
          </button>
          <button v-for="p in visiblePacks" :key="p.pack_id" type="button" class="pl-chip big" :class="{ on: choice === p.pack_id }" role="radio" :aria-checked="choice === p.pack_id" @click="choice = p.pack_id">
            <b class="num">{{ localizedField(p, 'label') }}: {{ fmt(p.pay_vnd) }}</b>
            <small class="num">{{ t('topup.packSub', { received: fmt(p.credit_received_vnd), bonus: fmt(p.bonus_vnd) }) }}</small>
          </button>
        </div>

        <p class="pl-note">{{ t('payment.topupLegalNote') }}</p>
        <p v-if="error" class="pl-error" role="alert">{{ error }}</p>
        <button class="pl-btn primary" type="button" data-testid="topup-create-intent" :disabled="!choice || busy" @click="prepare">
          {{ busy ? t('payment.topupCreating') : t('payment.topupContinue') }}
        </button>
      </template>

      <template v-else>
        <PayOsQrPanel
          :intent="intent"
          @paid="onPaid"
          @cancelled="intent = null"
          @regenerate="regenerateIntent"
        />
        <button v-if="intent.status !== 'paid'" class="pl-btn ghost" type="button" @click="intent = null">{{ t('topup.chooseOther') }}</button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { X } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { fmt } from '../../shared/utils/formatters';
import { useMovaStore } from '../../stores/useMovaStore';
import { useI18n } from '../../shared/i18n';
import PayOsQrPanel from '../common/PayOsQrPanel.vue';
import { topupExplain } from '../../shared/domain/chargeLabels';

const { t, localizedField } = useI18n();
const store = useMovaStore();
const sum = ref(null);
const loading = ref(true);
const choice = ref('');
const intent = ref(null);
const busy = ref(false);
const error = ref('');
const alert = computed(() => (sum.value ? sum.value.alert : null));
const alertExplain = computed(() => topupExplain(alert.value));
const visiblePacks = computed(() => {
  const suggestedId = alert.value?.suggested_topup?.pack_id;
  return (sum.value?.packs || []).filter((pack) => !suggestedId || String(pack.pack_id) !== String(suggestedId));
});
// Khóa idempotency ổn định cho mỗi lần mở modal / mỗi pack: nhấn đúp hoặc thử lại
// mạng dùng lại cùng key nên backend không tạo trùng intent. Đổi pack thì key mới.
const intentKey = ref('');
watch(choice, () => {
  intentKey.value = '';
});

onMounted(async () => {
  let r;
  try {
    r = await api.customer.creditSummary();
  } catch {
    loading.value = false;
    error.value = t('topup.loadError');
    return;
  }
  loading.value = false;
  if (r.status === 'error') {
    error.value = r.error.message;
    return;
  }
  sum.value = r.data;
  choice.value = alert.value && alert.value.suggested_topup ? 'need' : r.data.packs[0] ? r.data.packs[0].pack_id : '';
});

async function prepare() {
  if (busy.value) return;
  error.value = '';
  const packId = choice.value === 'need' ? alert.value?.suggested_topup?.pack_id : choice.value;
  if (!packId) { error.value = t('topup.loadError'); return; }
  busy.value = true;
  let res;
  try {
    res = await api.customer.createPaymentIntent({
      purpose: 'prepaid_topup',
      pack_id: packId,
      return_path: '/account?tab=credit',
      cancel_path: '/account?tab=credit',
      idempotency_key: intentKey.value || (intentKey.value = `topup-${packId}-${Date.now().toString(36)}`)
    });
  } catch {
    error.value = t('payment.regenerateError');
    return;
  } finally {
    busy.value = false;
  }
  if (res.status === 'error') {
    error.value = res.error.message;
    return;
  }
  intent.value = res.data;
}

// Tạo lại mã sau khi hết hạn/hủy: key mới để backend tạo intent mới thay vì
// trả lại intent cũ đã hết hạn (dedupe theo key).
function regenerateIntent() {
  intentKey.value = '';
  void prepare();
}

let closeTimer = null;
async function onPaid() {
  if (typeof store.refresh === 'function') {
    await store.refresh();
  }
  store.toast(t('payment.topupPaidToast'));
  if (closeTimer !== null) clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    closeTimer = null;
    store.closeModal();
  }, 1200);
}
onUnmounted(() => {
  if (closeTimer !== null) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }
});
</script>

<style scoped>
.box { max-width: 540px; padding: 26px 22px; display: grid; gap: 14px; }
.opts { margin-top: 2px; }
</style>
