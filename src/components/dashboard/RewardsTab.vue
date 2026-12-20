<template>
  <section v-if="loading && !data" class="pl-card fc-card" aria-busy="true" aria-live="polite">
    <p class="pl-note">{{ t('account.rewardsTab.loading') }}</p>
  </section>

  <section v-else-if="loadError && !data" class="pl-card fc-card" role="alert">
    <p class="pl-error">{{ loadError }}</p>
    <button type="button" class="pl-btn outline sm" @click="load">{{ t('account.rewardsTab.retryBtn') }}</button>
  </section>

  <div v-else-if="data" class="rewards">
    <!-- Bảng số dư Fresh Credit đa năng -->
    <section v-if="creditSum?.balance" class="pl-card fc-card">
      <p v-if="creditSum.alert_unavailable" class="pl-error" role="alert">{{ t('account.rewardsTab.alertUnavailable') }}</p>
      <div class="fc-head">
        <div>
          <span class="account-tier-badge">{{ t('account.rewardsTab.tierBadge') }}</span>
          <h2 class="pl-h2">{{ t('account.rewardsTab.fcTitle') }}</h2>
        </div>
        <p class="total-amt num">{{ fmt(creditSum.balance.total_vnd) }}</p>
      </div>

      <div class="fc-split">
        <div class="fc-part">
          <small>{{ t('account.rewardsTab.realTitle') }}</small>
          <b class="num">{{ fmt(creditSum.balance.real_vnd) }}</b>
          <span>{{ t('account.rewardsTab.realDesc') }}</span>
        </div>
        <div class="fc-part promo">
          <small>{{ t('account.rewardsTab.promoTitle') }}</small>
          <b class="num">{{ fmt(creditSum.balance.promo_vnd) }}</b>
          <span>{{ t('account.rewardsTab.promoDesc') }}</span>
        </div>
      </div>

      <div class="fc-note">
        <p class="fc-note-line">
          <Sparkles :size="16" aria-hidden="true" class="fc-note-ico" />
          <span><b>{{ t('account.rewardsTab.flexibleBold') }}</b> {{ t('account.rewardsTab.flexibleBodyPre') }} <b>{{ t('account.rewardsTab.flexibleBodyVietqr') }}</b> {{ t('account.rewardsTab.flexibleBodyOr') }} <b>{{ t('account.rewardsTab.flexibleBodyCard') }}</b>{{ t('account.rewardsTab.flexibleBodyMid') }} <b>{{ t('account.rewardsTab.flexibleBodyFc') }}</b> {{ t('account.rewardsTab.flexibleBodyPost') }}</span>
        </p>
      </div>
    </section>

    <section class="pl-card">
      <h2 class="pl-h2">{{ t('account.rewardsTab.inviteTitle') }}</h2>
      <p class="pl-lead">
        {{ t('account.rewardsTab.inviteLeadPre') }} <b class="num">{{ fmt(r.referral.referee_vnd) }} {{ t('account.rewardsTab.inviteLeadUnit') }}</b> {{ t('account.rewardsTab.inviteLeadMid') }} <b class="num">+{{ fmt(r.referral.referrer_vnd) }} {{ t('account.rewardsTab.inviteLeadUnit') }}</b> {{ t('account.rewardsTab.inviteLeadPost') }}
      </p>
      <label class="pl-label" for="invite-link">{{ t('account.rewardsTab.inviteLinkLabel') }}</label>
      <input id="invite-link" class="pl-input link" type="text" readonly :value="inviteUrl" @focus="$event.target.select()" />
      <div class="btns">
        <button class="pl-btn primary" type="button" @click="shareInvite">{{ copiedInvite ? t('account.rewardsTab.copiedBtn') : t('account.rewardsTab.sendInviteBtn') }}</button>
      </div>
      <ul v-if="r.referral.invited.length" class="invited">
        <li v-for="i in r.referral.invited" :key="i.id"><span>{{ t('account.rewardsTab.invitedRow', { name: i.name }) }}</span><b class="num">+{{ fmt(i.reward_vnd) }}</b></li>
      </ul>
      <p v-else class="pl-note">{{ t('account.rewardsTab.noInvitedNote') }}</p>
    </section>

    <section class="pl-card">
      <h2 class="pl-h2">{{ t('account.rewardsTab.profileTitle') }}</h2>
      <p class="pl-lead">{{ t('account.rewardsTab.profileLeadPre') }} <b class="num">{{ fmt(r.profile.reward_vnd) }}</b> {{ t('account.rewardsTab.profileLeadPost') }}</p>
      <template v-if="r.profile.claimed"><span class="pl-pill">{{ t('account.rewardsTab.profileClaimed') }}</span></template>
      <template v-else>
        <p class="pl-note">{{ t('account.rewardsTab.profileProgress', { done: r.profile.progress.done, total: r.profile.progress.total, missingPart: r.profile.progress.missing.length ? t('account.rewardsTab.profileMissingPart', { items: r.profile.progress.missing.join(', ') }) : '' }) }}</p>
        <button class="pl-btn" type="button" @click="$emit('tab', 'profile')">{{ t('account.rewardsTab.openProfileBtn') }}</button>
      </template>
    </section>

    <section class="pl-card">
      <h2 class="pl-h2">{{ t('account.rewardsTab.shareTitle') }}</h2>
      <p class="pl-lead">{{ t('account.rewardsTab.shareLeadPre') }} <b class="num">{{ fmt(r.share.reward_vnd) }}</b> {{ t('account.rewardsTab.shareLeadPost', { max: r.share.max_per_week, used: r.share.used_this_week }) }}</p>
      <div class="btns">
        <button class="pl-btn" type="button" :disabled="busy" @click="shareMenu">{{ t('account.rewardsTab.shareMenuBtn') }}</button>
        <label class="pl-btn file" :class="{ disabled: busy }">
          {{ t('account.rewardsTab.sharePhotoBtn') }}
          <input type="file" accept="image/*" class="sr" :disabled="busy" @change="sharePhoto" />
        </label>
      </div>
      <p v-if="message" class="pl-note" role="status">{{ message }}</p>
      <p class="pl-note">{{ t('account.rewardsTab.shareHashNote') }}</p>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { Sparkles } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { useI18n } from '../../shared/i18n';
import { fmt } from '../../shared/utils/formatters';
import { useMovaStore } from '../../stores/useMovaStore';

const { t, dishName } = useI18n();
defineEmits(['tab']);
const store = useMovaStore();
const data = ref(null);
const creditSum = ref(null);
const loading = ref(true);
const loadError = ref('');
const copiedInvite = ref(false);
const message = ref('');
const busy = ref(false);

const r = computed(() => data.value.rewards);
const inviteUrl = computed(() => `${location.origin}${data.value.invite_path}`);

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    const [res, cRes] = await Promise.all([api.customer.rewards(), api.customer.creditSummary()]);
    if (res.status === 'success') data.value = res.data;
    else loadError.value = res.error?.message || t('account.rewardsTab.loadErr');
    if (cRes.status === 'success') creditSum.value = cRes.data;
  } catch {
    loadError.value = t('account.rewardsTab.connectErr');
  } finally {
    loading.value = false;
  }
}
load();
watch(() => store.version, load);

async function send(text, url, title = 'Mova Fresh') {
  try {
    if (navigator.share) await navigator.share({ title, text, url });
    else await navigator.clipboard.writeText(`${text} ${url}`);
    return true;
  } catch (e) {
    // Khách đóng hộp chia sẻ thì không tính là đã chia sẻ; trình duyệt chặn sao chép thì báo để khách tự làm
    if (!e || e.name !== 'AbortError') message.value = t('account.rewardsTab.copyManual') + text + ' ' + url;
    return false;
  }
}

async function shareInvite() {
  const done = await send(t('account.rewardsTab.inviteShareText'), inviteUrl.value);
  if (done && !navigator.share) copiedInvite.value = true;
}

async function claim(req) {
  try {
    const res = await api.customer.claimShare({ ...req });
    if (res.status === 'error') {
      message.value = res.error.message;
      if ((res.error?.status || 0) >= 500) await store.refresh();
      return;
    }
    message.value = t('account.rewardsTab.claimSuccess', { amount: fmt(res.data.reward_vnd) });
    await store.refresh();
  } catch {
    message.value = t('account.rewardsTab.connectErr');
    await store.refresh();
  }
}

async function shareMenu() {
  if (busy.value) return;
  busy.value = true;
  message.value = '';
  try {
    const weeks = await api.customer.myWeeks();
    const w = weeks.status === 'success' ? weeks.data.weeks.find((x) => x.editable) || weeks.data.weeks[0] : null;
    if (!w) {
      message.value = t('account.rewardsTab.noMenuToShare');
      return;
    }
    const names = w.meals.map((m) => dishName(m.dishes[0])).slice(0, 4).join(', ');
    const done = await send(t('account.rewardsTab.menuShareText', { names }), `${location.origin}/`);
    if (done) await claim({ kind: 'menu', ref: `week-${w.week_index}` });
  } catch {
    message.value = t('account.rewardsTab.connectErr');
  } finally {
    busy.value = false;
  }
}

async function sharePhoto(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  message.value = '';
  await claim({ kind: 'photo', ref: `photo:${file.name}:${file.size}`, photo_name: file.name });
}
</script>

<style scoped>
.rewards { display: grid; gap: 16px; max-width: 760px; }
.rewards > section { display: grid; gap: 12px; }
.fc-card {
  background: var(--white);
  border: 1px solid var(--line-2);
  border-radius: 16px;
  padding: 20px;
  box-shadow: var(--shadow-1);
}
.fc-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}
.account-tier-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 3px 8px;
  border-radius: 6px;
  margin-bottom: 4px;
}
.total-amt {
  font-size: 32px;
  font-weight: 800;
  color: var(--green-d);
}
.fc-split {
  display: grid;
  gap: 12px;
  grid-template-columns: 1fr 1fr;
  margin-top: 14px;
}
@media (max-width: 540px) {
  .fc-split { grid-template-columns: 1fr; }
  .total-amt { font-size: 28px; }
}
.fc-part {
  background: var(--green-soft);
  border-radius: 12px;
  padding: 12px 14px;
  display: grid;
  gap: 4px;
}
.fc-part.promo {
  background: var(--butter);
}
.fc-part small {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
}
.fc-part b {
  font-size: 20px;
}
.fc-part span {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.4;
}
.fc-note {
  margin-top: 14px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--ink-2);
}
.fc-note p {
  margin: 0;
}
.fc-note-line {
  display: flex;
  align-items: center;
  gap: 8px;
}
.fc-note-ico {
  flex-shrink: 0;
  display: block;
  color: var(--green-d);
}
.link { font-size: 15px; }
.btns { display: grid; gap: 10px; }
@media (min-width: 641px) { .btns { grid-auto-flow: column; justify-content: start; } }
.invited { list-style: none; margin: 0; padding: 0; display: grid; }
.invited li { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--line-2); font-size: 16px; }
.invited b { color: var(--green-d); }
.file { cursor: pointer; position: relative; }
.file.disabled { opacity: .45; pointer-events: none; }
.pl-pill { justify-self: start; }
</style>
