<template>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="skip-title" @click.self="$emit('close')">
    <div class="mbox box">
      <button class="mclose" type="button" @click="$emit('close')" :aria-label="t('account.skipSheet.closeAria')"><X :size="18" aria-hidden="true" /></button>
      <h2 id="skip-title" class="pl-h2">{{ t('account.skipSheet.title', { n: week.number }) }}</h2>

      <p v-if="loadError" class="pl-error" role="alert">{{ loadError }}</p>
      <p v-else-if="!preview" class="pl-note">{{ t('account.skipSheet.loading') }}</p>
      <template v-else>
        <p class="pl-lead">{{ t('account.skipSheet.lead') }}</p>
        <div class="pl-panel good">
          <p v-for="d in preview.new_deliveries" :key="d.delivery_date">{{ t('account.skipSheet.rescheduleLbl') }} <b>{{ d.delivery_label }}</b></p>
          <p>{{ t('account.skipSheet.keepWeeksNote') }}</p>
          <p v-if="preview.keeps_discount_vnd > 0" class="num">{{ t('account.skipSheet.keepDiscountNote', { amount: fmt(preview.keeps_discount_vnd) }) }}</p>
          <p>{{ t('account.skipSheet.skipsLeftNote', { count: preview.skips_left }) }}</p>
        </div>
        <p v-if="error" class="pl-error" role="alert">{{ error }}</p>
        <div class="btns">
          <button class="pl-btn primary" type="button" :disabled="busy" @click="confirm">{{ t('account.skipSheet.confirmBtn') }}</button>
          <button class="pl-btn" type="button" @click="$emit('close')">{{ t('account.skipSheet.keepBtn') }}</button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { X } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { useI18n } from '../../shared/i18n';
import { fmt } from '../../shared/utils/formatters';
import { useMovaStore } from '../../stores/useMovaStore';

const { t } = useI18n();
const props = defineProps({ week: { type: Object, required: true } });
const emit = defineEmits(['close', 'done']);
const store = useMovaStore();

const req = { subscription_id: props.week.subscription_id, week_index: props.week.week_index };
const loadError = ref('');
const preview = ref(null);
const error = ref('');
const busy = ref(false);

onMounted(async () => {
  const p = await api.customer.previewSkip(req);
  if (p.status === 'error') loadError.value = p.error?.message || t('account.skipSheet.loadErr');
  else preview.value = p.data;
});

async function confirm() {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  let r;
  try {
    r = await api.customer.skipWeek(req);
  } catch {
    error.value = t('account.skipSheet.confirmErr');
    await store.refresh();
    return;
  } finally {
    busy.value = false;
  }
  if (r.status === 'error') {
    error.value = r.error?.message || t('account.skipSheet.confirmErr');
    if ((r.error?.status || 0) >= 500) await store.refresh();
    return;
  }
  await store.refresh();
  const newDateLabel = r.data.new_deliveries?.[0]?.delivery_label || r.data.new_week?.delivery_date || '';
  const datePart = newDateLabel ? t('account.skipSheet.doneDatePart', { date: newDateLabel }) : '';
  store.toast(t('account.skipSheet.doneToast', { week: props.week.number, datePart }));
  emit('done', r.data);
}
</script>

<style scoped>
.box { max-width: 500px; padding: 26px 20px; display: grid; gap: 14px; }
.btns { display: grid; gap: 10px; }
</style>
