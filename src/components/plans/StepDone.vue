<template>
  <div v-if="r" class="done">
    <section class="pl-card hero">
      <span class="tick" aria-hidden="true"><Check :size="30" :stroke-width="2.8" /></span>
      <h1 class="pl-h1">{{ t('plans.done.heroTitle', { weeks: r.cycle_weeks.length }) }}</h1>
      <p class="pl-lead">{{ t('plans.done.heroLead') }}</p>
    </section>

    <section class="pl-card sum">
      <h2 class="pl-h2">{{ t('plans.done.summaryTitle') }}</h2>
      <dl>
        <div><dt>{{ t('plans.done.codeLbl') }}</dt><dd>{{ r.subscription_id }}</dd></div>
        <div v-if="r.planSummary"><dt>{{ t('plans.done.menuLbl') }}</dt><dd class="num">{{ t('plans.done.menuVal', { meals: r.planSummary.meals_per_week, size: r.planSummary.household_size }) }}</dd></div>
        <div><dt>{{ t('plans.done.valueLbl') }}</dt><dd class="num">{{ fmt(r.package_value_vnd) }}</dd></div>
        <div v-if="r.week1_charged" data-testid="week1-charged"><dt>{{ t('plans.done.week1ChargedLbl') }}</dt><dd class="num">{{ fmt(dueTodayVnd) }}</dd></div>
        <div v-else-if="r.payment_method === 'fresh_credit'" data-testid="week1-pending"><dt>{{ t('plans.done.week1PendingLbl') }}</dt><dd>{{ t('plans.done.week1PendingVal', { hours: r.auto_debit_cutoff_hours || 72 }) }} · <span class="num">{{ fmt(dueTodayVnd) }}</span></dd></div>
        <div v-else data-testid="due-today"><dt>{{ t(r.payment_method === 'bank_transfer_4w' ? 'plans.done.transferDueLbl' : 'plans.done.paidTodayLbl') }}</dt><dd class="num">{{ fmt(dueTodayVnd) }}</dd></div>
        <div v-if="r.delivery_fee_per_week_vnd != null" data-testid="delivery-fee-week"><dt>{{ t('plans.done.deliveryFeeLbl') }}</dt><dd class="num">{{ fmt(r.delivery_fee_per_week_vnd) }}</dd></div>
        <div><dt>{{ t('plans.done.methodLbl') }}</dt><dd>{{ methodLabel }}</dd></div>
        <div v-if="r.payment_method === 'bank_transfer_4w'"><dt>{{ t('plans.done.refCodeLbl') }}</dt><dd><b class="ref">{{ r.payment_ref }}</b></dd></div>
        <div v-if="r.payment_method === 'fresh_credit'"><dt>{{ t('plans.done.remainingCreditLbl') }}</dt><dd class="num">{{ fmt(r.fresh_credit_balance_remaining_vnd) }}</dd></div>
        <div><dt>{{ t('plans.done.firstDeliveryLbl') }}</dt><dd>{{ fmtDay(r.next_delivery.date) }}, {{ r.next_delivery.slot }}</dd></div>
      </dl>
      <div v-if="r.payment_method === 'bank_transfer_4w'" class="bank-qr-box">
        <div class="bank-qr-img">
          <VietQrSvg :amount="dueTodayVnd" :transfer-content="r.payment_ref" />
        </div>
        <div class="bank-qr-info">
          <p class="bank-qr-title">{{ t('plans.done.bankTitle') }}</p>
          <p><span>{{ t('plans.done.bankNameLbl') }}</span> <b>{{ bank.bankName }}</b></p>
          <p><span>{{ t('plans.done.bankAccLbl') }}</span> <b class="num">{{ bank.accountNo }}</b></p>
          <p><span>{{ t('plans.done.bankOwnerLbl') }}</span> <b>{{ bank.accountName }}</b></p>
          <p><span>{{ t('plans.done.bankAmountLbl') }}</span> <b class="num">{{ fmt(dueTodayVnd) }}</b></p>
          <p><span>{{ t('plans.done.bankContentLbl') }}</span> <b class="ref">{{ r.payment_ref }}</b></p>
        </div>
      </div>
      <div class="deadline">
        <small>{{ t('plans.done.deadlineLabel') }}</small>
        <b class="num">{{ fmtDeadline(new Date(r.next_delivery.dish_change_deadline)) }}</b>
        <span>{{ t('plans.done.deadlineNote') }}</span>
      </div>
      <ul class="weeks">
        <li v-for="w in r.cycle_weeks" :key="w.week_index">
          <span>{{ t('plans.done.weekSwapBefore', { n: w.week_index + 1 }) }} <b>{{ fmtDeadline(new Date(w.cutoff_at)) }}</b></span>
          <span class="num muted">{{ fmt(w.amount_vnd) }}</span>
        </li>
      </ul>
    </section>

    <section class="pl-card invite">
      <h2 class="pl-h2">{{ t('plans.done.inviteTitle') }}</h2>
      <p class="pl-lead">
        {{ t('plans.done.inviteLeadPre') }} <b class="num">{{ fmt(rewards.referrer) }}</b> {{ t('plans.done.inviteLeadMid') }} <b class="num">{{ fmt(rewards.referee) }}</b>.
      </p>
      <button class="pl-btn" type="button" @click="invite">{{ copied ? t('plans.done.inviteCopied') : t('plans.done.inviteBtn') }}</button>
      <p v-if="inviteError" class="pl-error" role="alert" data-testid="invite-error">{{ inviteError }}</p>
    </section>

    <div class="go">
      <router-link to="/account" class="pl-btn primary">{{ t('plans.done.viewPlanBtn') }}</router-link>
      <button class="pl-btn ghost" type="button" @click="$emit('again')">{{ t('plans.done.againBtn') }}</button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Check } from 'lucide-vue-next';
import { usePlanFlowStore } from '../../stores/usePlanFlowStore';
import { BUSINESS } from '../../shared/config/business';
import { fmt } from '../../shared/utils/formatters';
import { fmtDay, fmtDeadline } from '../../shared/utils/time';
import { useI18n } from '../../shared/i18n';
import VietQrSvg from '../common/VietQrSvg.vue';

const { t } = useI18n();
defineEmits(['again']);
const store = usePlanFlowStore();
const r = computed(() => store.result);
const bank = BUSINESS.finance.bank;
const rewards = BUSINESS.incentives.rewards;
const copied = ref(false);
const inviteError = ref('');
// Số phải trả hôm nay: ưu tiên due_today_vnd, dữ liệu cũ rơi về paid_now/tuần 1, không hiện 0đ.
const dueTodayVnd = computed(() => {
  const v = r.value?.due_today_vnd ?? r.value?.paid_now_vnd;
  if (v != null && Number(v) > 0) return Number(v);
  return Number(r.value?.week1_amount_vnd ?? r.value?.cycle_weeks?.[0]?.amount_vnd ?? v ?? 0);
});

const methodLabel = computed(() => t(`plans.done.methods.${r.value.payment_method}`, { fallback: '' }));

async function invite() {
  inviteError.value = '';
  const code = r.value.referral_code;
  if (!code) { inviteError.value = t('plans.done.inviteError'); return; }
  const url = `${location.origin}/plans?${new URLSearchParams({ ref: code })}`;
  const text = t('plans.done.shareText');
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Mova Fresh', text, url });
    } else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      copied.value = true;
    }
  } catch (e) {
    copied.value = false;
    if (!e || e.name !== 'AbortError') inviteError.value = t('plans.done.inviteError');
  }
}
</script>

<style scoped>
.done { display: grid; gap: 16px; max-width: 680px; margin: 0 auto; }
.hero { text-align: center; background: var(--green-soft); border-color: var(--green-line); }
.tick { width: 60px; height: 60px; border-radius: 50%; background: var(--green); color: var(--white); display: inline-flex; align-items: center; justify-content: center; margin-bottom: 10px; }
.sum { display: grid; gap: 14px; }
dl { margin: 0; display: grid; gap: 0; }
dl > div { display: flex; justify-content: space-between; gap: 14px; padding: 10px 0; border-bottom: 1px solid var(--line-2); font-size: 16px; }
dt { color: var(--muted); }
dd { margin: 0; font-weight: 700; text-align: right; }
.ref { background: var(--butter); padding: 2px 8px; border-radius: 8px; letter-spacing: .04em; }
.bank-qr-box { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; background: var(--bg-soft, #f7f5eb); border: 1px solid var(--green-line); border-radius: 14px; padding: 14px; }
.bank-qr-img { width: 136px; height: 136px; background: var(--white); padding: 6px; border-radius: 10px; border: 1px solid var(--line-2); flex-shrink: 0; }
.bank-qr-info { display: grid; gap: 4px; font-size: 14.5px; }
.bank-qr-info p { margin: 0; }
.bank-qr-info span { color: var(--muted); }
.bank-qr-title { font-weight: 800; color: var(--green-d); margin-bottom: 2px; }
.deadline { background: var(--orange-soft); border-radius: 14px; padding: 14px; display: grid; gap: 4px; }
.deadline small { font-size: 15px; color: var(--orange-ink); font-weight: 700; }
.deadline b { font-size: 24px; color: var(--orange-ink); }
.deadline span { font-size: 15px; }
.weeks { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.weeks li { display: flex; justify-content: space-between; gap: 10px; font-size: 15px; padding: 6px 0; }
.go { display: grid; gap: 8px; }
</style>
