<template>
  <div class="weeks-tab">
    <p v-if="loadError" class="pl-error" role="alert">{{ loadError }}</p>
    <p v-if="!data" class="pl-note">{{ t('account.weeksTab.loading') }}</p>

    <section v-else-if="!data.subscription" class="pl-card empty">
      <h2 class="pl-h2">{{ t('account.weeksTab.emptyTitle') }}</h2>
      <p class="pl-lead">{{ t('account.weeksTab.emptyLead') }}</p>
      <router-link to="/plans" class="pl-btn primary">{{ t('account.weeksTab.emptyBtn') }}</router-link>
    </section>

    <template v-else>
      <label v-if="subscriptions.length > 1" class="pl-card">
        <span class="pl-label">{{ t('account.weeksTab.selectPlanLabel') }}</span>
        <select v-model="selectedSubscription" class="pl-input" @change="changeSubscription">
          <option v-for="s in subscriptions" :key="s.id" :value="s.id">
            {{ s.first_delivery_date ? t('account.weeksTab.subStartDate', { date: shortDate(s.first_delivery_date) }) : t('account.weeksTab.subNoSchedule') }} — {{ s.status === 'active' ? t('account.weeksTab.subActive') : t('account.weeksTab.subStopped') }}
          </option>
        </select>
      </label>
      <section v-if="data.subscription.status !== 'active'" class="pl-panel note-end">
        {{ t('account.weeksTab.stoppedBanner') }}
        <router-link to="/plans" class="pl-btn sm">{{ t('account.weeksTab.registerNewBtn') }}</router-link>
      </section>

      <RatingCard v-if="ratings.length" :orders="ratings" @rated="loadRatings" />

      <RenewCard v-if="data.renewal && data.renewal.due && data.subscription.status === 'active'" :key="data.subscription.id + ':' + data.weeks.length" :subscription-id="data.subscription.id" :remaining="data.renewal.remaining_weeks" @done="load" />

      <!-- Dải tuần -->
      <nav class="strip" :aria-label="t('account.weeksTab.stripAria')">
        <button
          v-for="w in data.weeks" :key="w.week_index" type="button" class="pill" :class="[w.status, { sel: w.week_index === selected }]"
          :aria-pressed="w.week_index === selected" @click="selected = w.week_index"
        >
          <b>{{ t('account.weeksTab.weekTitle', { n: w.number }) }}</b>
          <span class="d">{{ w.boxes?.[0]?.delivery_date ? shortDate(w.boxes[0].delivery_date) : '' }}</span>
          <span class="s">{{ w.status_label }}</span>
        </button>
      </nav>

      <WeekCard v-if="current" :key="`${data.subscription.id}:${current.week_index}`" :week="current" @change="(t) => (changing = { week: current, target: t })" @skip="(w) => (skipping = w)" />

      <!-- Quyền lợi khách hàng & Quản lý thanh toán 1 chạm (Luật BVQLNTD 19/2023) -->
      <section v-if="data.subscription.status === 'active'" class="pl-card plan-actions-card">
        <div class="actions-header">
          <span class="shield-badge"><ShieldCheck :size="14" aria-hidden="true" /> {{ t('account.weeksTab.actionsBadge') }}</span>
          <h3 class="actions-h3">{{ t('account.weeksTab.actionsTitle') }}</h3>
          <p class="actions-sub">{{ t('account.weeksTab.actionsSub') }}</p>
        </div>
        <div class="actions-btns">
          <button class="pl-btn outline danger-btn" type="button" @click="stopping = true">
            <CircleSlash :size="16" aria-hidden="true" />
            <span>{{ t('account.weeksTab.stopOrCancelBtn') }}</span>
          </button>
          <button
            v-if="data.subscription.payment_method === 'card'"
            class="pl-btn outline"
            type="button"
            @click="unlinkCardAction"
          >
            <CreditCard :size="16" aria-hidden="true" />
            <span>{{ t('account.weeksTab.unlinkBtn') }}</span>
          </button>
          <button
            v-if="ENABLE_CARD_PAYMENT && data.subscription.payment_method !== 'card'"
            class="pl-btn outline"
            type="button"
            data-testid="link-card-open"
            @click="linking = true"
          >
            <CreditCard :size="16" aria-hidden="true" />
            <span>{{ t('account.weeksTab.linkBtn') }}</span>
          </button>
          <button
            v-if="current?.skip?.allowed"
            class="pl-btn outline skip-action-btn"
            type="button"
            data-testid="weeks-tab-skip-btn"
            @click="skipping = current"
          >
            <PauseCircle :size="16" aria-hidden="true" />
            <span>{{ t('account.weeksTab.skipThisWeekBtn') }}</span>
          </button>
        </div>
      </section>
    </template>

    <MealChangeSheet v-if="changing" :week="changing.week" :target="changing.target" @close="changing = null" @done="changing = null" />
    <SkipSheet v-if="skipping" :week="skipping" @close="skipping = null" @done="afterSkip" />
    <LinkCardSheet v-if="ENABLE_CARD_PAYMENT && linking && data && data.subscription" :linked="data.subscription.payment_method === 'card'" @close="linking = false" @linked="afterLink" @unlinked="afterUnlink" />
    <StopPlanSheet v-if="stopping && data?.subscription" :subscription-id="data.subscription.id" @close="stopping = false" @done="afterStop" @skip="skipFromStop" />
  </div>
</template>

<script setup>
import { computed, ref, watch, onMounted, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { CircleSlash, CreditCard, PauseCircle, ShieldCheck } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { ENABLE_CARD_PAYMENT } from '../../shared/featureFlags.js';
import { useI18n } from '../../shared/i18n';
import { parseDayKey } from '../../shared/utils/time';
import { useMovaStore } from '../../stores/useMovaStore';
import WeekCard from './WeekCard.vue';
import MealChangeSheet from './MealChangeSheet.vue';
import SkipSheet from './SkipSheet.vue';
import StopPlanSheet from './StopPlanSheet.vue';
import LinkCardSheet from './LinkCardSheet.vue';
import RenewCard from './RenewCard.vue';
import RatingCard from './RatingCard.vue';

const { t, locale, formatShortWeekday } = useI18n();
defineEmits(['tab']);
const store = useMovaStore();
const route = useRoute();

const data = ref(null);
const subscriptions = ref([]);
const selectedSubscription = ref('');
const loadError = ref('');
const ratings = ref([]);
const selected = ref(null);
const changing = ref(null);
const skipping = ref(null);
const stopping = ref(false);
const linking = ref(false);

const DONE = ['delivered', 'postponed', 'cancelled'];
const current = computed(() => (data.value ? data.value.weeks.find((w) => w.week_index === selected.value) || null : null));

function shortDate(key) {
  const { y, m, d } = parseDayKey(key);
  const dow = formatShortWeekday(key);
  return `${dow} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

async function load() {
  const account = await api.customer.getAccount();
  if (account.status === 'error') {
    loadError.value = account.error.message;
    return;
  }
  subscriptions.value = account.data.subscriptions;
  if (!subscriptions.value.some((s) => s.id === selectedSubscription.value)) {
    selectedSubscription.value = subscriptions.value.find((s) => s.status === 'active')?.id || account.data.subscription?.id || '';
  }
  const requested = selectedSubscription.value;
  const res = await api.customer.myWeeks(requested || undefined);
  if (requested !== selectedSubscription.value) return;
  if (res.status === 'error') {
    loadError.value = res.error.message;
    return;
  }
  loadError.value = '';
  data.value = res.data;
  const weeks = res.data.weeks;
  if (!weeks.some((w) => w.week_index === selected.value)) {
    const next = weeks.find((w) => !DONE.includes(w.status)) || weeks[weeks.length - 1];
    selected.value = next ? next.week_index : null;
  }
  await loadRatings();
}

function changeSubscription() {
  selected.value = null;
  data.value = null;
  load();
}

async function afterStop() {
  stopping.value = false;
  await load();
}

async function loadRatings() {
  const r = await api.customer.pendingRatings();
  ratings.value = r.status === 'success' ? r.data : [];
}

async function afterSkip() {
  skipping.value = null;
  await load();
}

async function afterLink() {
  linking.value = false;
  await load();
}

async function afterUnlink() {
  linking.value = false;
  store.toast(t('account.weeksTab.unlinkSuccess'));
  await load();
}

async function unlinkCardAction() {
  if (window.confirm(t('account.weeksTab.unlinkConfirm'))) {
    const res = await api.customer.unlinkCard();
    if (res.status === 'success') {
      store.toast(t('account.weeksTab.unlinkSuccess'));
      await load();
    } else {
      store.toast(locale.value === 'en' ? t('account.weeksTab.unlinkErr') : (res.error?.message || t('account.weeksTab.unlinkErr')));
    }
  }
}

function skipFromStop(weekIndex) {
  stopping.value = false;
  const w = data.value.weeks.find((x) => x.week_index === weekIndex);
  if (w) {
    selected.value = weekIndex;
    skipping.value = w;
  }
}

watch(() => store.version, load);
onMounted(async () => {
  load();
  if (route.hash === '#danh-gia') {
    await nextTick();
    const el = document.getElementById('danh-gia');
    if (el) el.scrollIntoView({ block: 'start' });
  }
});
</script>

<style scoped>
.weeks-tab { display: grid; gap: 16px; }
.empty { max-width: 560px; }
.note-end { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; font-size: 16px; }

.strip {
  display: flex; gap: 8px; overflow-x: auto; padding: 2px 2px 8px; scroll-snap-type: x proximity; scrollbar-width: thin;
}
.pill {
  scroll-snap-align: start; flex: 0 0 auto; min-width: 118px; min-height: 76px; text-align: left; padding: 10px 12px;
  border: 1.5px solid var(--line); background: var(--card); border-radius: 16px; display: grid; gap: 1px; font-size: 15px;
}
.pill b { font-size: 16px; }
.pill .d { color: var(--muted); }
.pill .s { font-size: 14px; font-weight: 700; }
.pill.sel { border-color: var(--green); box-shadow: 0 0 0 2px var(--green-soft); background: var(--white); }
.pill.editable .s { color: var(--green-d); }
.pill.charged .s { color: var(--blue); }
.pill.charge_failed .s { color: var(--red); }
.pill.locked .s, .pill.in_production .s { color: var(--amber-ink); }
.pill.shipping .s { color: var(--orange-ink); }
.pill.delivered .s { color: var(--green-d); }
.pill.postponed, .pill.cancelled { background: var(--line-2); }
.pill.postponed .s, .pill.cancelled .s { color: var(--muted); }

.plan-actions-card {
  margin-top: 12px;
  background: var(--bg);
  border: 1px dashed var(--line);
  border-radius: 16px;
  padding: 16px 18px;
  display: grid;
  gap: 12px;
}
.shield-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--green-soft);
  color: var(--green-d);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .04em;
  padding: 3px 9px;
  border-radius: 6px;
  margin-bottom: 4px;
}
.shield-badge :deep(svg) {
  flex-shrink: 0;
  display: block;
}
.actions-h3 {
  font-size: 16px;
  font-weight: 700;
  margin: 0;
  color: var(--ink);
}
.actions-sub {
  font-size: 13px;
  color: var(--muted);
  margin: 4px 0 0;
  line-height: 1.4;
}
.actions-btns {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: stretch;
}
.actions-btns .pl-btn {
  min-height: 44px;
  padding: 10px 16px;
}
.skip-action-btn {
  border-color: var(--line-strong);
  color: var(--ink);
  background: var(--white);
}
.skip-action-btn:hover:not(:disabled) {
  background: var(--surface);
  border-color: var(--green-d);
  color: var(--green-d);
}
@media (max-width: 640px) {
  .actions-btns {
    flex-direction: column;
  }
  .actions-btns .pl-btn {
    width: 100%;
    white-space: normal;
    line-height: 1.3;
  }
}
.danger-btn {
  color: var(--red);
  border-color: var(--red-line);
}
.danger-btn:hover {
  background: var(--red-soft);
}
.stop { display: grid; gap: 6px; justify-items: start; margin-top: 8px; }
.stop-btn {
  min-height: 44px; background: none; border: 0; color: var(--red); font-weight: 700; font-size: 16px;
  text-decoration: underline; padding: 0 4px;
}
</style>
