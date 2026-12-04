<template>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="topup-title" @click.self="store.closeModal">
    <div class="mbox box">
      <button class="mclose" type="button" @click="store.closeModal" :aria-label="t('topup.closeAria')"><X :size="18" aria-hidden="true" /></button>
      <h2 id="topup-title" class="pl-h2">{{ t('topup.title') }}</h2>

      <p v-if="loading" class="pl-note" role="status">{{ t('topup.loading') }}</p>
      <p v-else-if="!sum" class="pl-error" role="alert">{{ error || t('topup.loadError') }}</p>

      <template v-else-if="!showPaymentMethods">
        <p v-if="sum.alert_unavailable" class="pl-error" role="alert">{{ t('topup.alertUnavailable') }}</p>
        <p v-if="alert" class="pl-panel warn" role="status">
          {{ t('topup.needPrefix', { week: alert.week_index + 1 }) }} <b class="num">{{ fmt(alert.amount_vnd) }}</b>{{ t('topup.currentPrefix') }} <b class="num">{{ fmt(alert.balance_vnd) }}</b>.
          {{ t('topup.needSuffix') }} <b>{{ alert.charge_label }}</b> {{ t('topup.needTail') }}
        </p>
        <p v-else class="pl-note">{{ t('topup.balanceNote', { balance: fmt(store.balance.total_vnd), pct: Math.round(sum.bonus_pct * 100) }) }}</p>

        <div class="pl-chips col opts" role="radiogroup" :aria-label="t('topup.groupAria')">
          <button v-if="alert && alert.suggested_topup" type="button" class="pl-chip big" :class="{ on: choice === 'need' }" role="radio" :aria-checked="choice === 'need'" @click="choice = 'need'">
            <b class="num">{{ t('topup.enoughTitle', { amount: fmt(alert.suggested_topup.pay_vnd) }) }}</b>
            <small class="num">{{ t('topup.enoughSub', { received: fmt(alert.suggested_topup.credit_received_vnd), bonus: fmt(alert.suggested_topup.bonus_vnd) }) }}</small>
          </button>
          <button v-for="p in sum.packs" :key="p.pack_id" type="button" class="pl-chip big" :class="{ on: choice === p.pack_id }" role="radio" :aria-checked="choice === p.pack_id" @click="choice = p.pack_id">
            <b class="num">{{ localizedField(p, 'label') }}: {{ fmt(p.pay_vnd) }}</b>
            <small class="num">{{ t('topup.packSub', { received: fmt(p.credit_received_vnd), bonus: fmt(p.bonus_vnd) }) }}</small>
          </button>
        </div>
        <p v-if="error" class="pl-error" role="alert">{{ error }}</p>
        <button class="pl-btn primary" type="button" :disabled="!choice" @click="showPaymentMethods = true">{{ t('topup.seeMethods') }}</button>
      </template>

      <template v-else>
        <p class="pl-error" role="status">{{ t('topup.notReady') }}</p>
        <button class="pl-btn ghost" type="button" @click="showPaymentMethods = false">{{ t('topup.chooseOther') }}</button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { X } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { fmt } from '../../shared/utils/formatters';
import { useMovaStore } from '../../stores/useMovaStore';
import { useI18n } from '../../shared/i18n';

const { t, localizedField } = useI18n();
const store = useMovaStore();
const sum = ref(null);
const loading = ref(true);
const choice = ref('');
const showPaymentMethods = ref(false);
const error = ref('');
const alert = computed(() => (sum.value ? sum.value.alert : null));

onMounted(async () => {
  const r = await api.customer.creditSummary();
  loading.value = false;
  if (r.status === 'error') {
    error.value = r.error.message;
    return;
  }
  sum.value = r.data;
  choice.value = alert.value && alert.value.suggested_topup ? 'need' : r.data.packs[0] ? r.data.packs[0].pack_id : '';
});

</script>

<style scoped>
.box { max-width: 480px; padding: 26px 22px; display: grid; gap: 14px; }
.opts { margin-top: 2px; }
</style>
