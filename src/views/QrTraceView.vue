<template>
  <div class="trace">
    <div class="wrap narrow">
      <section v-if="!loaded" class="pl-card" role="status"><p class="pl-lead">{{ t('legal.qrTrace.loading') }}</p></section>

      <section v-else-if="!lot" class="pl-card">
        <h1 class="pl-h1">{{ isBrowseMode ? t('legal.qrTrace.browseTitle') : t('legal.qrTrace.notFoundTitle') }}</h1>
        <p class="pl-lead">
          <template v-if="isBrowseMode">{{ t('legal.qrTrace.browseLead') }}</template>
          <template v-else>{{ t('legal.qrTrace.notFoundLeadPre') }} <b class="code">{{ code }}</b> {{ t('legal.qrTrace.notFoundLeadPost') }}</template>
        </p>
        <ul class="samples">
          <li v-for="s in samples" :key="s.qr_code"><router-link :to="`/q/${s.qr_code}`">{{ s.product_name }}<small>{{ s.qr_code }}</small></router-link></li>
        </ul>
      </section>

      <template v-else>
        <header class="pl-card top">
          <p class="kicker">{{ t('legal.qrTrace.kicker') }}</p>
          <h1 class="pl-h1">{{ lot.product_name }}</h1>
          <p class="pl-note">{{ t('legal.qrTrace.lotCodeLabel') }} <b class="code">{{ lot.qr_code }}</b></p>
          <p v-if="lot.sample" class="pl-panel sample">{{ t('legal.qrTrace.sampleNote') }}</p>
        </header>

        <!-- 1. Công thức nấu 15 phút -->
        <section class="pl-card sec" aria-labelledby="sec-recipe">
          <h2 id="sec-recipe" class="pl-h2">{{ t('legal.qrTrace.cook15Title') }}</h2>
          <p v-if="!lot.recipes.length" class="pl-note">{{ t('legal.qrTrace.multiDishNote') }}</p>
          <article v-for="r in lot.recipes" :key="r.dish_id" class="recipe">
            <h3>{{ dishName(r) }} <span class="pl-pill">{{ t('legal.qrTrace.minutesPill', { minutes: r.minutes }) }}</span></h3>
            <p v-if="r.sauce_name" class="pl-note">{{ t('legal.qrTrace.sauceNote', { sauce: sauceDisplayName(r) }) }}</p>
            <ol>
              <li v-for="(s, i) in dishSteps(r, r.steps)" :key="i">{{ s }}</li>
            </ol>
          </article>
        </section>

        <!-- 2. Nguồn gốc lô -->
        <section class="pl-card sec" aria-labelledby="sec-origin">
          <h2 id="sec-origin" class="pl-h2">{{ t('legal.qrTrace.originTitle') }}</h2>
          <dl class="facts">
            <div><dt>{{ t('legal.qrTrace.coopLabel') }}</dt><dd>{{ lot.farm.name }}</dd></div>
            <div><dt>{{ t('legal.qrTrace.locationLabel') }}</dt><dd>{{ lot.farm.location }}</dd></div>
            <div><dt>{{ harvestLabel }}</dt><dd class="num">{{ lot.harvest_or_slaughter_at ? fmtDate(new Date(lot.harvest_or_slaughter_at)) : t('legal.qrTrace.notRecorded') }}</dd></div>
            <div><dt>{{ t('legal.qrTrace.processedAtLabel') }}</dt><dd class="num">{{ lot.processed_at ? fmtDate(new Date(lot.processed_at)) : t('legal.qrTrace.notRecorded') }}</dd></div>
            <div><dt>{{ t('legal.qrTrace.peerValidationsLabel') }}</dt><dd class="num">{{ t('legal.qrTrace.peerCountUnit', { count: lot.peer_validations_count }) }}<small v-if="lot.last_peer_check">{{ t('legal.qrTrace.nearestTime', { time: fmtDeadline(new Date(lot.last_peer_check)) }) }}</small></dd></div>
            <div v-if="lot.inspector.verified"><dt>{{ t('legal.qrTrace.inspectorLabel') }}</dt><dd>{{ t('legal.qrTrace.inspectedVal') }}<small>{{ t('legal.qrTrace.antibioticTest', { result: testText }) }}</small></dd></div>
            <div v-if="lot.trust_score != null"><dt>{{ t('legal.qrTrace.trustScoreLabel') }}</dt><dd class="num">{{ t('legal.qrTrace.trustScoreVal', { score: lot.trust_score }) }}</dd></div>
          </dl>
          <p class="pl-note">{{ t('legal.qrTrace.peerExplainNote') }}</p>

          <h3>{{ t('legal.qrTrace.tempLogTitle') }}</h3>
          <template v-if="lot.temperature.readings.length">
            <p class="temp" :class="{ ok: lot.temperature.within_limit, bad: lot.temperature.within_limit === false }">
              <b class="num">{{ lot.temperature.min }}°C {{ t('legal.qrTrace.tempRangeMid') }} {{ lot.temperature.max }}°C</b>
              <span v-if="lot.temperature.limit">
                {{ ' ' + (lot.temperature.within_limit ? t('legal.qrTrace.withinLimitNote', { min: lot.temperature.limit.min, max: lot.temperature.limit.max }) : t('legal.qrTrace.overLimitNote', { min: lot.temperature.limit.min, max: lot.temperature.limit.max })) }}
              </span>
            </p>
            <ul class="readings">
              <li v-for="r in lot.temperature.readings" :key="r.at"><span>{{ r.point }}<small>{{ fmtDeadline(new Date(r.at)) }}</small></span><b class="num">{{ r.celsius }}°C</b></li>
            </ul>
          </template>
          <p v-else class="pl-note">{{ lot.temperature.log || t('legal.qrTrace.noColdChainNote') }}</p>
        </section>

        <!-- 3. Chia sẻ nhận thưởng -->
        <section class="pl-card sec share" aria-labelledby="sec-share">
          <h2 id="sec-share" class="pl-h2">{{ t('legal.qrTrace.shareTitle') }}</h2>
          <p class="pl-lead">{{ t('legal.qrTrace.shareLeadPre') }} <b class="num">{{ fmt(reward) }}</b> {{ t('legal.qrTrace.shareLeadPost') }}</p>
          <button class="pl-btn primary" type="button" :disabled="busy" @click="share">{{ t('legal.qrTrace.shareBtn') }}</button>
          <p v-if="message" class="pl-note msg" role="status">{{ message }}</p>
          <p v-if="!store.isLoggedIn" class="pl-note">
            {{ t('legal.qrTrace.notLoggedInNote') }}
            <button class="link" type="button" @click="store.openModal('login')">{{ t('legal.qrTrace.loginRewardBtn') }}</button>
          </p>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../shared/api';
import { BUSINESS } from '../shared/config/business';
import { useI18n } from '../shared/i18n';
import { fmt } from '../shared/utils/formatters';
import { fmtDate, fmtDeadline } from '../shared/utils/time';
import { useMovaStore } from '../stores/useMovaStore';

const { t, locale, dishName, sauceDisplayName, dishSteps } = useI18n();
const route = useRoute();
const store = useMovaStore();
const reward = BUSINESS.incentives.rewards.share;
const lot = ref(null);
const loaded = ref(false);
const samples = ref([]);
const message = ref('');
const busy = ref(false);

const code = computed(() => String(route.params.code || ''));
const isBrowseMode = computed(() => !code.value || code.value === 'demo');
const harvestLabel = computed(() => (lot.value && lot.value.kind === 'rice' ? t('legal.qrTrace.harvestRiceLabel') : t('legal.qrTrace.harvestOtherLabel')));
const testText = computed(() => (lot.value.inspector.antibiotic_test === 'NEGATIVE' ? t('legal.qrTrace.antibioticNeg') : lot.value.inspector.antibiotic_test || t('legal.qrTrace.antibioticMissing')));

function syncTitle() {
  document.title = lot.value ? `${lot.value.product_name} | Mova Fresh` : t('legal.qrTrace.docTitleBase');
}

async function load() {
  loaded.value = false;
  if (isBrowseMode.value) {
    lot.value = null;
    samples.value = await api.customer.sampleLotCodes();
    message.value = '';
    loaded.value = true;
    syncTitle();
    return;
  }
  const res = await api.customer.traceLot(code.value);
  lot.value = res.status === 'success' ? res.data : null;
  samples.value = lot.value ? [] : await api.customer.sampleLotCodes();
  message.value = '';
  loaded.value = true;
  syncTitle();
}
load();
watch(code, load);
watch(locale, syncTitle);

async function share() {
  busy.value = true;
  message.value = '';
  const url = location.href;
  const text = t('legal.qrTrace.sharePromptText', { product: lot.value.product_name, location: lot.value.farm.location });
  try {
    if (navigator.share) await navigator.share({ title: lot.value.product_name, text, url });
    else await navigator.clipboard.writeText(`${text} ${url}`);
  } catch (e) {
    if (!e || e.name !== 'AbortError') message.value = t('legal.qrTrace.copyManual', { url });
    busy.value = false;
    return;
  }
  if (!store.isLoggedIn) {
    message.value = t('legal.qrTrace.sharedGuestMsg');
  } else {
    const res = await api.customer.claimShare({ kind: 'qr', ref: lot.value.qr_code });
    if (res.status === 'error') message.value = t('legal.qrTrace.sharedErrMsg', { msg: res.error.message });
    else {
      message.value = t('legal.qrTrace.sharedRewardMsg', { amount: fmt(res.data.reward_vnd) });
      await store.refresh();
    }
  }
  busy.value = false;
}
</script>

<style scoped>
.trace { padding: 20px 0 60px; }
.narrow { max-width: 720px; display: grid; gap: 16px; }
.top { display: grid; gap: 8px; }
.kicker { font-size: 14px; font-weight: 700; color: var(--green-d); text-transform: uppercase; letter-spacing: .05em; }
.code { background: var(--butter); padding: 2px 8px; border-radius: 8px; letter-spacing: .02em; overflow-wrap: anywhere; }
.sample { background: var(--butter); border-color: var(--amber-line); font-size: 15px; }
.sec { display: grid; gap: 14px; }
h3 { font-size: 18px; font-weight: 800; }
.recipe { border: 1px solid var(--line); border-radius: 14px; padding: 14px; display: grid; gap: 8px; }
.recipe ol { margin: 0; padding-left: 22px; display: grid; gap: 8px; font-size: 17px; }
.facts { margin: 0; display: grid; }
.facts > div { display: flex; justify-content: space-between; gap: 14px; padding: 11px 0; border-bottom: 1px solid var(--line-2); font-size: 16px; }
.facts dt { color: var(--muted); flex: 0 0 44%; }
.facts dd { margin: 0; font-weight: 700; text-align: right; display: grid; justify-items: end; }
.facts small, .readings small { display: block; font-weight: 400; color: var(--muted); font-size: 14px; }
.temp { font-size: 17px; padding: 10px 14px; border-radius: 12px; background: var(--line-2); }
.temp.ok { background: var(--green-soft); color: var(--green-d); }
.temp.bad { background: var(--red-soft); color: var(--red); }
.readings { list-style: none; margin: 0; padding: 0; display: grid; }
.readings li { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line-2); font-size: 16px; }
.share { background: var(--green-soft); border-color: var(--green-line); }
.msg { color: var(--green-d); font-weight: 600; }
.link { background: none; border: 0; padding: 0; color: var(--green-d); font-weight: 700; text-decoration: underline; min-height: 44px; font-size: inherit; }
.samples { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.samples a { display: block; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; font-weight: 700; text-decoration: none; }
.samples small { display: block; font-weight: 400; color: var(--muted); }
</style>
