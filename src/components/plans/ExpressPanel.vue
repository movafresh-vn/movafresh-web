<template>
  <!-- Giao nhanh 24-36 giờ cho đơn đầu. Tự ẩn khi máy chủ báo tắt / chưa duyệt chính sách (hành vi cũ giữ nguyên). -->
  <section v-if="show" class="pl-card sec express-panel" :aria-label="t('plans.express.aria')" data-testid="express-panel">
    <h2 class="pl-h2">{{ t('plans.express.title') }} <small class="tag">{{ t('plans.express.optionalTag') }}</small></h2>

    <template v-if="hold">
      <div class="pl-panel ok" role="status" data-testid="express-hold">
        <b>{{ t('plans.express.holdPrefix') }}</b> {{ dayText(hold.window_start) }}, {{ timeText(hold.window_start) }} – {{ timeText(hold.window_end) }}.
        {{ t('plans.express.feeLabel') }} <b>{{ fmt(hold.fee_vnd) }}</b>. {{ t('plans.express.holdExpiresPre') }} <b>{{ timeText(hold.expires_at) }}</b>{{ t('plans.express.holdExpiresPost') }}
      </div>
      <p class="note">{{ policyNote }}</p>
      <button type="button" class="pl-btn ghost" data-testid="express-drop" :disabled="x.busy" @click="store.dropExpress()">{{ t('plans.express.dropBtn') }}</button>
    </template>

    <template v-else-if="offer.available">
      <p class="note">{{ policyNote }} {{ t('plans.express.slaNote', { min: offer.sla.min_hours, max: offer.sla.max_hours }) }}</p>
      <p v-if="offer.last_mile && offer.last_mile.fee_vnd != null" class="note" data-testid="express-fee">
        {{ t('plans.express.feeConfirmed') }} <b>{{ fmt(offer.last_mile.fee_vnd) }}</b> {{ t('plans.express.validUntil', { time: timeText(offer.last_mile.valid_until) }) }}.
      </p>
      <div class="chips" role="radiogroup" :aria-label="t('plans.express.slotsAria')">
        <button v-for="s in offer.slots" :key="`${s.day}-${s.slot_id}`" type="button" class="pl-chip" role="radio" :aria-checked="false" :disabled="x.busy" :data-slot="`${s.day}:${s.slot_id}`" @click="store.chooseExpress(s)">
          {{ dayText(s.window_start) }} · {{ timeText(s.window_start) }} – {{ timeText(s.window_end) }}
        </button>
      </div>
    </template>

    <template v-else>
      <p class="note" data-testid="express-unavailable">{{ unavailableText }}</p>
      <button type="button" class="pl-btn ghost" :disabled="x.busy" data-testid="express-refresh" @click="store.loadExpress()">{{ t('plans.express.refreshBtn') }}</button>
    </template>

    <p v-if="x.error" class="pl-error" role="alert">{{ x.error }}</p>
  </section>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue';
import { usePlanFlowStore } from '../../stores/usePlanFlowStore';
import { fmt } from '../../shared/utils/formatters';
import { useI18n } from '../../shared/i18n';

const { locale, t } = useI18n();
const store = usePlanFlowStore();
const x = store.express;
const offer = computed(() => store.express.offer || {});
const hold = computed(() => store.express.hold);
// Chỉ hiện khi máy chủ nói tính năng đang mở (cờ bật VÀ chính sách đã duyệt). Tắt thì không có gì thay đổi trên màn hình.
const show = computed(() => Boolean(store.express.offer && store.express.offer.enabled) || Boolean(store.express.hold));

const policyNote = computed(() => t('plans.express.policyNote'));

const unavailableText = computed(() =>
  offer.value.reason
    ? t(`plans.express.reasons.${offer.value.reason}`, { fallback: t('plans.express.reasons.fallback') })
    : t('plans.express.reasons.fallback')
);

const dayText = (iso) => new Date(iso).toLocaleDateString(locale.value === 'en' ? 'en-US' : 'vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });
const timeText = (iso) => new Date(iso).toLocaleTimeString(locale.value === 'en' ? 'en-GB' : 'vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });

const canCheckExpress = () => Boolean(String(store.checkout.street || '').trim()) && !store.options?.earliest_delivery_date;

onMounted(() => {
  if (canCheckExpress()) void store.loadExpress();
  else store.express.offer = null;
});
// Đổi lịch hoặc địa chỉ thì chỗ giữ cũ không còn đúng: nhả và tính lại.
watch(
  () => [store.checkout.slotId, store.checkout.optionIndex, store.checkout.district, store.checkout.street, store.checkout.ward, store.options?.earliest_delivery_date],
  async () => {
    if (store.express.hold) await store.dropExpress();
    else if (canCheckExpress()) await store.loadExpress();
    else {
      store.express.offer = null;
      store.express.error = '';
    }
  }
);
</script>

<style scoped>
.express-panel .note { font-size: 14px; color: var(--ink-2); margin: 6px 0 10px; }
.express-panel .tag { font-size: 12px; font-weight: 600; background: var(--green-soft); color: var(--green-d); padding: 2px 8px; border-radius: 6px; margin-left: 6px; }
.express-panel .chips { display: flex; flex-wrap: wrap; gap: 8px; }
</style>
