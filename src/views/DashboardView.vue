<template>
  <div class="dash-view">
    <div class="wrap">
      <!-- Chưa có khách: mời đăng nhập hoặc thiết kế gói -->
      <BaseCard v-if="store.loaded && !store.hasMovaSession" tag="section" class="gate">
        <h1 class="pl-h1">{{ t('account.dashView.title') }}</h1>
        <p class="pl-lead">{{ t('account.dashView.loginLead') }}</p>
        <div class="gate-btns">
          <BaseButton @click="store.openModal('login')">{{ t('account.dashView.loginBtn') }}</BaseButton>
          <BaseButton tag="router-link" to="/plans" variant="secondary">{{ t('account.dashView.designPlanBtn') }}</BaseButton>
        </div>
      </BaseCard>

      <!-- Đã đăng nhập nhưng chưa có gói ăn/hồ sơ (tài khoản mới) -->
      <BaseCard v-else-if="store.loaded && !store.account" tag="section" class="gate">
        <h1 class="pl-h1">{{ t('account.dashView.title') }}</h1>
        <p class="pl-lead">
          {{ t('account.dashView.emptyLeadPre') }} <b>{{ formatPhoneDisplay(store.authUser?.phone) || store.authUser?.email || t('account.dashView.emptyLeadFallback') }}</b> {{ t('account.dashView.emptyLeadPost') }}
        </p>
        <div class="gate-btns">
          <BaseButton tag="router-link" to="/plans">{{ t('account.dashView.designPlanBtn') }}</BaseButton>
        </div>
      </BaseCard>

      <template v-else-if="store.isLoggedIn">
        <DashHeader @tab="setTab" />

        <!-- Nhắc liên kết SĐT gọn gàng cho tài khoản Google/Zalo chưa có SĐT xác thực -->
        <section v-if="store.needsPhoneLink" class="pl-panel warn alert phone-link-banner" role="status" data-testid="phone-link-banner">
          <b>{{ t('account.dashView.phoneLinkTitle') }}</b>
          <p>{{ t('account.dashView.phoneLinkBody') }}</p>
          <button v-if="tab !== 'profile'" class="pl-btn primary sm" type="button" @click="setTab('profile')">{{ t('account.dashView.phoneLinkBtn') }}</button>
        </section>

        <p v-if="devClockBanner" class="pl-panel note" role="status" data-testid="dev-clock-banner">{{ devClockBanner }}</p>

        <section v-if="activationNotice" class="pl-panel alert" role="status" data-testid="activation-notice">
          <b>{{ t('account.dashView.activationTitle') }}</b>
          <p>{{ activationNotice }}</p>
        </section>

        <!-- Cảnh báo cần xử lý, hiện ở mọi tab -->
        <section v-if="alert" class="pl-panel warn alert" role="alert">
          <b>{{ t('account.dashView.alertTitle', { week: (alert.week_index ?? 0) + 1 }) }}</b>
          <p class="num" data-testid="dash-shortfall-alert">
            {{ alert.label_vi || alert.payment_shortfall?.label_vi || t('account.dashView.alertBody', { need: fmt(alertExplain.need_vnd), balance: fmt(alertExplain.balance_vnd), shortfall: fmt(alertExplain.shortfall_vnd), time: alert.charge_label }) }}
          </p>
          <button class="pl-btn orange sm" type="button" data-testid="dash-topup-btn" @click="store.openModal('topup')">{{ alert.action_label_vi || alert.payment_shortfall?.action_label_vi || t('account.dashView.topupBtn') }}<template v-if="alert.suggested_topup"> — gói {{ fmt(alertExplain.pay_vnd) }}</template><template v-if="alertExplain.shortfall_vnd != null"> · còn thiếu {{ fmt(alertExplain.shortfall_vnd) }}</template></button>
          <p v-if="alert.past_cutoff" class="pl-note" data-testid="dash-past-cutoff">Đã qua mốc chốt sổ<template v-if="alert.cutoff_label"> {{ alert.cutoff_label }}</template>.</p>
          <p class="pl-note" data-testid="dash-topup-explain">
            <template v-if="alert.suggested_topup">Số {{ fmt(alertExplain.pay_vnd) }} trên nút là giá gói trả trước cố định, không phải số còn thiếu {{ fmt(alertExplain.shortfall_vnd) }} của các tuần còn lại (cần {{ fmt(alertExplain.need_vnd) }}, số dư {{ fmt(alertExplain.balance_vnd) }}). Gói cộng {{ fmt(alertExplain.credit_received_vnd) }} Fresh Credit<template v-if="topupSurplus > 0">, sau các tuần còn lại còn dư {{ fmt(topupSurplus) }}</template><template v-if="topupRemaining > 0">, mua xong vẫn còn thiếu {{ fmt(topupRemaining) }}</template>.</template>
            <template v-else>Máy chủ chưa gợi ý gói bổ sung cụ thể; bấm nút để chọn gói. Số còn thiếu của các tuần còn lại là {{ fmt(alertExplain.shortfall_vnd) }} (cần {{ fmt(alertExplain.need_vnd) }}, số dư {{ fmt(alertExplain.balance_vnd) }}).</template>
          </p>
        </section>

        <div class="dash-tabs" role="tablist" :aria-label="t('account.dashView.tablistAria')">
          <button v-for="tb in tabs" :key="tb.id" type="button" class="dash-tab-btn" :class="{ active: tab === tb.id }" role="tab" :aria-selected="tab === tb.id" @click="setTab(tb.id)">
            {{ tb.label }}
          </button>
        </div>

        <div class="tab-content">
          <WeeksTab v-if="tab === 'weeks'" @tab="setTab" />
          <CreditTab v-else-if="tab === 'credit'" />
          <RewardsTab v-else-if="tab === 'rewards'" @tab="setTab" />
          <ProfileTab v-else-if="tab === 'profile'" />
          <SupportPanel v-if="supportOpened" v-show="tab === 'support'" />
        </div>

      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMovaStore } from '../stores/useMovaStore';
import { useI18n } from '../shared/i18n';
import { fmt } from '../shared/utils/formatters';
import { formatPhoneDisplay } from '../shared/utils/phone';
import { clockBannerText, topupExplain } from '../shared/domain/chargeLabels';
import { fmtDeadline } from '../shared/utils/time';
import BaseButton from '../components/ui/BaseButton.vue';
import BaseCard from '../components/ui/BaseCard.vue';
import DashHeader from '../components/dashboard/DashHeader.vue';
import WeeksTab from '../components/dashboard/WeeksTab.vue';
import CreditTab from '../components/dashboard/CreditTab.vue';
import RewardsTab from '../components/dashboard/RewardsTab.vue';
import ProfileTab from '../components/dashboard/ProfileTab.vue';
import SupportPanel from '../components/dashboard/SupportPanel.vue';

const { t } = useI18n();
const TAB_IDS = ['weeks', 'credit', 'rewards', 'support', 'profile'];
const tabs = computed(() => TAB_IDS.map((id) => ({ id, label: t(`account.dashView.tabs.${id}`) })));

const store = useMovaStore();
const route = useRoute();
const router = useRouter();

const tab = ref(TAB_IDS.includes(route.query.tab) ? route.query.tab : 'weeks');
const supportOpened = ref(tab.value === 'support');
const alert = computed(() => (store.account ? store.account.alert : null));
const devClockBanner = computed(() => clockBannerText(store.account?.clock, (iso) => fmtDeadline(new Date(iso))));
const alertExplain = computed(() => topupExplain(alert.value));
const topupSurplus = computed(() => alertExplain.value.surplus_vnd || 0);
const topupRemaining = computed(() => alertExplain.value.remaining_shortfall_vnd || 0);
const activationNotice = computed(() => {
  const a = store.account;
  const raw = a?.activation_notice || a?.subscription?.activation_notice || a?.customer?.activation_notice;
  if (!raw) return '';
  return typeof raw === 'string' ? raw : (raw.message || raw.text || raw.label || '');
});
watch(tab, (value) => { if (value === 'support') supportOpened.value = true; });

function setTab(id) {
  tab.value = id;
  router.replace({ path: '/account', query: { ...route.query, tab: id === 'weeks' ? undefined : id } });
}

watch(
  () => route.query.tab,
  (q) => {
    if (TAB_IDS.includes(q)) tab.value = q;
    else if (!q) tab.value = 'weeks';
  }
);

onMounted(() => {
  // Luôn tải lại khi vào trang tài khoản: số dư header không được cũ sau khi
  // tiền bị trừ ở nơi khác (chốt sổ, admin cứu đơn) trong lúc trang đang mở nơi khác.
  if (!store.refreshing) void store.refresh();
  const onVisible = () => { if (!document.hidden && !store.refreshing) void store.refresh(); };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('focus', onVisible);
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('focus', onVisible);
  });
});
</script>

<style scoped>
.dash-view { padding: 22px 0 86px; min-height: 70vh; }
.gate { max-width: 560px; margin: 24px auto; }
.gate-btns { display: grid; gap: 10px; }
.alert { margin-bottom: 16px; }
.alert p { font-size: 16px; }
.alert .pl-btn { justify-self: start; }
.phone-link-banner {
  border-left: 4px solid var(--red-orange-d);
  background: var(--orange-soft);
}

.dash-tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1.5px solid var(--line);
  margin-bottom: 20px;
  overflow-x: auto;
  scrollbar-width: none;
}
.dash-tabs::-webkit-scrollbar { display: none; }
.dash-tab-btn {
  border: 0;
  background: none;
  padding: 12px 14px;
  min-height: 48px;
  font-size: 16px;
  font-weight: 600;
  color: var(--muted);
  border-radius: 12px 12px 0 0;
  white-space: nowrap;
  position: relative;
}
.dash-tab-btn:hover { color: var(--ink); }
.dash-tab-btn.active { color: var(--green-d); font-weight: var(--fw-bold); }
.dash-tab-btn.active::after {
  content: "";
  position: absolute;
  left: 8px; right: 8px; bottom: -1.5px;
  height: 3px;
  background: var(--green);
  border-radius: 3px;
}
</style>
