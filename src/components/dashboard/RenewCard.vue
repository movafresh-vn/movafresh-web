<template>
  <p v-if="error && !offer" class="pl-error" role="alert">{{ error }}</p>
  <section v-if="offer" class="pl-card renew" aria-labelledby="renew-title">
    <h2 id="renew-title" class="pl-h2">{{ remaining ? t('account.renew.titleExpiring') : t('account.renew.titleExpired') }}</h2>
    <p class="pl-lead">
      {{ t('account.renew.leadPre') }} <b>{{ t('account.renew.leadBold') }}</b>. {{ t('account.renew.leadPost', { weeks: offer.weeks.length }) }}
    </p>

    <ul class="weeks num">
      <li v-for="w in offer.weeks" :key="w.week_index">
        <span>{{ t('account.renew.weekRow', { n: w.number, delivery: w.delivery_label }) }}<small>{{ t('account.renew.deadlineRow', { deadline: w.deadline_label }) }}</small>
          <details>
            <summary>{{ t('account.paymentBreakdown.historyTitle') }}</summary>
            <PaymentBreakdown kind="week" :estimate="true" :data="{ items: w.items, discounts: [], gross_vnd: w.amount_vnd - w.delivery_fee_vnd, delivery_fee_vnd: w.delivery_fee_vnd, delivery_discount_vnd: 0, paid_vnd: w.amount_vnd }" />
          </details>
        </span>
        <b>{{ fmt(w.amount_vnd) }}</b>
      </li>
    </ul>
    <p class="pl-note num">
      {{ t('account.renew.summaryNote', { total: fmt(offer.total_vnd), source: offer.payment_method === 'fresh_credit' ? t('account.renew.sourceCredit') : t('account.renew.sourceCard') }) }}
      <template v-if="offer.switched_from_bank">{{ t('account.renew.switchedFromBank') }}</template>
    </p>
    <p class="pl-note">{{ t('account.renew.deliveryFeeNote') }}</p>
    <p class="pl-note">{{ t('plans.checkout.payBar.reviewNote') }}</p>
    <p v-if="offer.needs_credit && (offer.balance?.total_vnd ?? 0) < (offer.weeks?.[0]?.amount_vnd ?? 0)" class="pl-panel warn">
      {{ t('account.renew.shortCredit', { balance: fmt(offer.balance.total_vnd) }) }}
      <button class="pl-btn sm" type="button" @click="store.openModal('topup')">{{ t('account.renew.topupBtn') }}</button>
    </p>

    <label class="agree">
      <input v-model="agree" type="checkbox" />
      <span>{{ t('account.renew.agreePre', { weeks: offer.weeks.length }) }} <b class="num">{{ fmt(offer.total_vnd) }}</b>{{ t('account.renew.agreePost') }}</span>
    </label>
    <p v-if="error" class="pl-error" role="alert">{{ error }}</p>
    <button class="pl-btn primary" type="button" :disabled="!agree || busy || !offer.quote_hash" @click="renew">{{ t('account.renew.submitBtn', { weeks: offer.weeks.length }) }}</button>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { api } from '../../shared/api';
import { useI18n } from '../../shared/i18n';
import { fmt } from '../../shared/utils/formatters';
import { useMovaStore } from '../../stores/useMovaStore';
import PaymentBreakdown from '../shared/PaymentBreakdown.vue';

const { t } = useI18n();
const props = defineProps({ remaining: { type: Number, default: 0 }, subscriptionId: { type: String, required: true } });
const emit = defineEmits(['done']);
const store = useMovaStore();

const offer = ref(null);
const agree = ref(false);
const error = ref('');
const busy = ref(false);

async function loadOffer() {
  try {
    const res = await api.customer.renewalOffer(props.subscriptionId);
    if (res.status === 'success') offer.value = res.data;
    else error.value = res.error.message;
  } catch {
    error.value = t('account.renew.loadErr');
  }
}
onMounted(loadOffer);

async function renew() {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  let r;
  try {
    r = await api.customer.renewSubscription({ consent: agree.value, subscription_id: props.subscriptionId, expected_quote_hash: offer.value.quote_hash });
  } catch {
    error.value = t('account.renew.loadErr');
    await store.refresh();
    return;
  } finally {
    busy.value = false;
  }
  if (r.status === 'error') {
    if ((r.error?.status || 0) >= 500) await store.refresh();
    if (r.error.details?.reason === 'PRICE_CHANGED') {
      agree.value = false;
      await loadOffer();
      error.value = t('plans.checkout.payBar.quoteChanged');
    } else error.value = r.error.message;
    return;
  }
  await store.refresh();
  store.toast(t('account.renew.doneToast', { weeks: r.data.weeks_added }));
  emit('done');
}
</script>

<style scoped>
.renew { display: grid; gap: 14px; background: var(--green-soft); border-color: var(--green-line); }
.weeks { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.weeks li { display: flex; justify-content: space-between; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--green-line); font-size: 16px; }
.weeks small { display: block; color: var(--muted); font-size: 14px; }
.agree { display: flex; gap: 12px; align-items: flex-start; font-size: 16px; cursor: pointer; min-height: 44px; }
.agree input { width: 24px; height: 24px; margin-top: 2px; accent-color: var(--green); flex-shrink: 0; }
</style>
