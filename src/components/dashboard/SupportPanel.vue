<template>
  <section class="pl-card support" :aria-label="t('account.support.aria')">
    <h2 class="pl-h2">{{ t('account.support.title') }}</h2>
    <p class="pl-note">{{ t('account.support.note') }}</p>
    <p v-if="loadError" class="pl-error" role="alert">{{ loadError }}</p>
    <template v-if="account">
      <p class="num">{{ t('account.support.fcLine', { total: fmt(account.credit.total_vnd), real: fmt(account.credit.real_vnd), promo: fmt(account.credit.promo_vnd) }) }}</p>
      <p v-if="account.alert" class="pl-error">{{ t('account.support.alertLine', { week: (account.alert.week_index ?? 0) + 1, shortfall: fmt(account.alert.shortfall_vnd), time: account.alert.charge_label }) }}</p>
    </template>
    <ul v-if="weeks.length">
      <li v-for="w in weeks" :key="`${w.subscription_id || 'sub'}:${w.week_index}:${w.delivery_date}`">
        {{ t('account.support.weekLine', { n: w.number, codePart: w.order_code ? ` · ${w.order_code}` : '', status: w.status_label, deadline: w.deadline_label }) }}
      </li>
    </ul>
    <p v-else-if="loaded && !loadError" class="pl-note">{{ t('account.support.noWeeks') }}</p>
    <button class="pl-btn sm" type="button" :disabled="loading" @click="load">{{ t('account.support.refreshBtn') }}</button>

    <div v-if="requests.length" class="history">
      <h3>{{ t('account.support.historyTitle') }}</h3>
      <ul>
        <li v-for="req in requests" :key="req.id" class="req-item">
          <div>
            <b>#{{ req.id }} · {{ statusLabel[req.status] || req.status }}</b>
            <p class="msg">{{ req.message }}</p>
            <p v-if="req.reply_message" class="reply">
              <b>{{ t('account.support.replyPrefix') }}</b> {{ req.reply_message }}
            </p>
          </div>
        </li>
      </ul>
    </div>
    <form class="support-form" @submit.prevent="submit">
      <label for="support-category">{{ t('account.support.categoryLabel') }}</label>
      <select id="support-category" v-model="category" class="pl-input" :disabled="busy || uncertain">
        <option value="address_change">{{ t('account.support.categories.address_change') }}</option>
        <option value="damaged_goods">{{ t('account.support.categories.damaged_goods') }}</option>
        <option value="other">{{ t('account.support.categories.other') }}</option>
      </select>
      <label for="support-message">{{ t('account.support.messageLabel') }}</label>
      <textarea id="support-message" v-model.trim="message" class="pl-input" maxlength="2000" required :disabled="busy || uncertain" />
      <p v-if="sendError" class="pl-error" role="alert">{{ sendError }}</p>
      <p v-if="sent" role="status">{{ t('account.support.sentMsg', { id: sent }) }}</p>
      <button class="pl-btn primary" type="submit" :disabled="busy || !message">{{ uncertain ? t('account.support.resendBtn') : t('account.support.submitBtn') }}</button>
    </form>

    <div class="oa-channel" :aria-label="t('account.support.oaAria')">
      <div>
        <b>{{ t('account.support.oaTitle') }}</b>
        <p class="pl-note">{{ t('account.support.oaDesc') }}</p>
      </div>
      <div class="oa-actions">
        <a
          href="https://zalo.me"
          :target="inMiniApp ? undefined : '_blank'"
          :rel="inMiniApp ? undefined : 'noopener noreferrer'"
          class="pl-btn sm zalo-oa-btn"
          @click="openExt($event, 'https://zalo.me')"
        >
          <MessageCircle :size="16" aria-hidden="true" />
          <span>{{ t('account.support.oaChatBtn') }}</span>
        </a>
        <a href="tel:19008899" class="pl-btn outline sm" @click="openExt($event, 'tel:19008899')">
          <Phone :size="16" aria-hidden="true" />
          <span>1900 8899</span>
        </a>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { MessageCircle, Phone } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { newKey } from '../../shared/api/http';
import { useI18n } from '../../shared/i18n';
import { fmt } from '../../shared/utils/formatters';
import { isZaloMiniApp, openExternalUrl } from '../../services/zaloMiniApp';

const { t } = useI18n();
const inMiniApp = isZaloMiniApp();
function openExt(event, url) {
  if (!inMiniApp) return;
  event.preventDefault();
  void openExternalUrl(url);
}

const account = ref(null);
const weeks = ref([]);
const requests = ref([]);
const statusLabel = computed(() => t('account.support.statusLabels') || {});
const loading = ref(false);
const loaded = ref(false);
const loadError = ref('');
const category = ref('address_change');
const message = ref('');
const sendError = ref('');
const sent = ref(null);
const busy = ref(false);
const uncertain = ref(false);
let key = null;

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    const [a, reqs] = await Promise.all([api.customer.getAccount(), api.customer.listSupportRequests()]);
    if (a.status === 'error') {
      loadError.value = a.error.message;
      return;
    }
    account.value = a.data;
    const activeSubs = (a.data.subscriptions || []).filter((s) => s.status === 'active');
    const weekResponses = activeSubs.length > 0
      ? await Promise.all(activeSubs.map((s) => api.customer.myWeeks(s.id)))
      : [await api.customer.myWeeks()];
    const firstErr = weekResponses.find((r) => r.status === 'error');
    if (firstErr && weekResponses.every((r) => r.status === 'error')) {
      loadError.value = firstErr.error.message;
      return;
    }
    const merged = [];
    for (const [idx, res] of weekResponses.entries()) {
      if (res.status !== 'success') continue;
      const subId = activeSubs[idx]?.id || null;
      for (const w of res.data.weeks || []) merged.push({ ...w, subscription_id: w.subscription_id || subId });
    }
    merged.sort((x, y) => String(x.delivery_date || '').localeCompare(String(y.delivery_date || '')) || Number(x.number || 0) - Number(y.number || 0));
    weeks.value = merged;
    if (reqs.status === 'success') requests.value = reqs.data.requests || [];
  } catch {
    loadError.value = t('account.support.loadErr');
  } finally {
    loading.value = false;
    loaded.value = true;
  }
}

async function submit() {
  if (busy.value || !message.value) return;
  busy.value = true;
  sendError.value = '';
  sent.value = null;
  key ||= newKey();
  try {
    const r = await api.customer.supportRequest({ category: category.value, message: message.value, key });
    if (r.status === 'error') {
      if (r.error.code === 'BAD_RESPONSE' || r.error.status >= 500) uncertain.value = true;
      sendError.value = uncertain.value ? t('account.support.uncertainErr') : r.error.message;
      if (!uncertain.value) key = null;
      return;
    }
    sent.value = r.data.id;
    message.value = '';
    uncertain.value = false;
    key = null;
    await load();
  } catch {
    uncertain.value = true;
    sendError.value = t('account.support.networkUncertainErr');
  } finally {
    busy.value = false;
  }
}
load();
</script>

<style scoped>
.support, .support-form { display: grid; gap: 12px; }
.support ul { padding-left: 20px; }
.support textarea { min-height: 100px; }
.oa-channel {
  margin-top: 8px;
  padding: 14px;
  border-radius: 14px;
  background: var(--cream-warm);
  border: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.oa-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.oa-actions a { text-decoration: none; min-height: 44px; display: inline-flex; align-items: center; }
.zalo-oa-btn { background: var(--pay-zalo); border-color: var(--pay-zalo); color: var(--text-on-primary); }
</style>
