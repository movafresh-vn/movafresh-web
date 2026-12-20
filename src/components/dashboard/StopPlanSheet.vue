<template>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="stop-title" @click.self="$emit('close')">
    <div class="mbox box">
      <button class="mclose" type="button" @click="$emit('close')" :aria-label="t('account.stopPlan.closeAria')"><X :size="18" aria-hidden="true" /></button>
      <h2 id="stop-title" class="pl-h2">{{ p && p.unpaid ? t('account.stopPlan.titleUnpaid') : t('account.stopPlan.titlePaid') }}</h2>

      <p v-if="loading" class="pl-note" style="text-align: center; padding: 24px 0;">{{ t('account.stopPlan.loading') }}</p>
      <p v-else-if="loadError" class="pl-error" role="alert">{{ loadError }}</p>
      <!-- Gói chưa trả tuần nào: hủy thẳng, không có bảng hoàn tiền -->
      <template v-else-if="p && p.unpaid">
        <section class="pl-panel good" :aria-label="t('account.stopPlan.unpaidAria')" data-testid="unpaid-cancel">
          <p>{{ t('account.stopPlan.unpaidDesc') }}</p>
          <p v-if="p.weeks_cancelled" class="pl-note" style="margin: 6px 0 0;">{{ t('account.stopPlan.unpaidWeeksCancelled', { count: p.weeks_cancelled }) }}</p>
        </section>
        <p v-if="error" class="pl-error" role="alert">{{ error }}</p>
        <div class="btns">
          <button class="pl-btn" type="button" @click="$emit('close')">{{ t('account.stopPlan.keepPlanBtn') }}</button>
          <button class="pl-btn danger" type="button" :disabled="busy" @click="confirm">{{ t('account.stopPlan.cancelUnpaidBtn') }}</button>
        </div>
      </template>
      <template v-else-if="p">
        <!-- Thông báo nếu gói không có bữa nào chưa giao để hoàn tiền -->
        <section v-if="!hasUndelivered" class="pl-panel warn" :aria-label="t('account.stopPlan.noMealsAria')">
          <p>{{ t('account.stopPlan.noMealsDesc') }}</p>
        </section>

        <section v-else class="pl-panel plan-details" :aria-label="t('account.stopPlan.mealsDetailsAria')">
          <div class="meals-summary">
            <span class="icon" aria-hidden="true"><PackageCheck :size="22" /></span>
            <div>
              <b>{{ t('account.stopPlan.undeliveredLabel') }} <span class="num">{{ p.undelivered_meals || (p.weeks_cancelled * 5) }}</span> {{ t('account.stopPlan.mealsUnit') }}</b>
              <p class="pl-note" style="margin: 0;">{{ t('account.stopPlan.weeksCancelledNote', { count: p.weeks_cancelled }) }}</p>
            </div>
          </div>
        </section>

        <section v-if="p.lost_incentives_vnd > 0 || p.gift_lost_vnd > 0 || p.forfeited_promo_vnd > 0" class="pl-panel warn" :aria-label="t('account.stopPlan.deductionAria')">
          <h3>{{ t('account.stopPlan.deductionTitle') }}</h3>
          <dl class="num">
            <div v-if="p.gift_lost_vnd > 0"><dt>{{ t('account.stopPlan.giftLostLbl') }}</dt><dd>-{{ fmt(p.gift_lost_vnd) }}</dd></div>
            <div v-if="p.forfeited_promo_vnd > 0"><dt>{{ t('account.stopPlan.promoRevokedLbl') }}</dt><dd>-{{ fmt(p.forfeited_promo_vnd) }}</dd></div>
            <div class="total"><dt>{{ t('account.stopPlan.deductionTotalLbl') }}</dt><dd>{{ fmt(p.lost_incentives_vnd) }}</dd></div>
          </dl>
          <p class="pl-note" style="margin-top: 6px;">{{ t('account.stopPlan.deductionLegalNote') }}</p>
        </section>

        <section class="pl-panel good" :aria-label="t('account.stopPlan.refundAria')">
          <h3>{{ t('account.stopPlan.refundTitle') }}</h3>
          <p class="refund num">{{ fmt(p.refund_vnd) }}</p>
          <div class="refund-promise">
            <ShieldCheck :size="16" aria-hidden="true" class="promise-ico" />
            <span><b>{{ t('account.stopPlan.refundLegalBold') }}</b> {{ t('account.stopPlan.refundLegalBodyPre') }} <b>{{ t('account.stopPlan.refundLegalBodyBold') }}</b>.</span>
          </div>
          <p class="pl-note" style="margin-top: 6px;">{{ t('account.stopPlan.refundBreakdown', { cancelled: p.weeks_cancelled, keptPart: p.kept_orders ? t('account.stopPlan.refundKeptPart', { kept: p.kept_orders }) : '' }) }}</p>
        </section>

        <section v-if="p.skip_instead" class="pl-panel alt">
          <p>{{ t('account.stopPlan.skipInsteadPre') }} <b>{{ t('account.stopPlan.skipInsteadBold', { n: p.skip_instead.number }) }}</b> {{ t('account.stopPlan.skipInsteadPost') }}</p>
          <button class="pl-btn primary" type="button" @click="$emit('skip', p.skip_instead.week_index)">{{ t('account.stopPlan.skipInsteadBtn', { n: p.skip_instead.number }) }}</button>
        </section>

        <p v-if="error" class="pl-error" role="alert">{{ error }}</p>
        <div class="btns">
          <button class="pl-btn" type="button" @click="$emit('close')">{{ t('account.stopPlan.keepPlanBtn') }}</button>
          <button class="pl-btn danger" type="button" :disabled="busy" @click="confirm">
            {{ p.refund_vnd > 0 ? t('account.stopPlan.confirmWithRefundBtn', { amount: fmt(p.refund_vnd) }) : t('account.stopPlan.confirmBtn') }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { PackageCheck, ShieldCheck, X } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { useI18n } from '../../shared/i18n';
import { fmt } from '../../shared/utils/formatters';
import { useMovaStore } from '../../stores/useMovaStore';

const { t } = useI18n();
const props = defineProps({ subscriptionId: { type: String, required: true } });
const emit = defineEmits(['close', 'done', 'skip']);
const store = useMovaStore();

const loading = ref(true);
const loadError = ref('');
const p = ref(null);
const error = ref('');
const busy = ref(false);

const hasUndelivered = computed(() => {
  if (!p.value) return false;
  return (p.value.undelivered_meals || (p.value.weeks_cancelled * 5)) > 0;
});

onMounted(async () => {
  loading.value = true;
  loadError.value = '';
  try {
    const res = await api.customer.previewCancel(props.subscriptionId);
    if (res.status === 'error') {
      loadError.value = res.error?.message || t('account.stopPlan.loadErr');
    } else {
      p.value = res.data;
    }
  } catch (err) {
    loadError.value = err?.message || t('account.stopPlan.connectErr');
  } finally {
    loading.value = false;
  }
});

async function confirm() {
  busy.value = true;
  error.value = '';
  try {
    const r = await api.customer.cancelSubscription({ confirm: true, subscription_id: props.subscriptionId });
    if (r.status === 'error') {
      error.value = r.error?.message || t('account.stopPlan.cancelErr');
      if ((r.error?.status || 0) >= 500) await store.refresh();
      return;
    }
    await store.refresh();
    const refundText = r.data?.refund_vnd ? t('account.stopPlan.toastRefund', { amount: fmt(r.data.refund_vnd) }) : '';
    store.toast(r.data?.unpaid ? t('account.stopPlan.toastUnpaid') : t('account.stopPlan.toastStopped', { refundText }));
    emit('done', r.data);
  } catch (err) {
    error.value = err?.message || t('account.stopPlan.processErr');
    await store.refresh();
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.box { max-width: 540px; padding: 26px 20px; display: grid; gap: 14px; }
h3 { font-size: 17px; font-weight: 800; }
dl { margin: 0; display: grid; }
dl > div { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; font-size: 16px; }
dt { color: var(--ink); }
dd { margin: 0; font-weight: 700; }
.total { border-top: 1px solid var(--red-line); margin-top: 4px; padding-top: 10px !important; }
.total dd { font-size: 20px; color: var(--orange-ink); }
.refund { font-size: 28px; font-weight: 800; color: var(--green-d); margin: 4px 0; }
.meals-summary { display: flex; align-items: center; gap: 12px; }
.meals-summary .icon { display: inline-flex; align-items: center; justify-content: center; color: var(--green-d); flex-shrink: 0; }
.refund-promise { display: flex; align-items: center; gap: 8px; background: var(--green-tint); border-radius: 8px; padding: 8px 12px; font-size: 14px; color: var(--green-d); margin: 8px 0; }
.promise-ico { flex-shrink: 0; display: block; }
.alt { background: var(--butter); border-color: var(--amber-line); }
.btns { display: grid; gap: 10px; }
.pl-btn.danger { background: var(--white); border-color: var(--red); color: var(--red); }
.pl-btn.danger:hover:not(:disabled) { background: var(--red-soft); }
</style>
