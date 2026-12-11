<template>
  <!--
    CHỈ DÙNG Ở DEV. Cả render lẫn lệnh gọi đều chặn bằng import.meta.env.DEV:
    ở bản production (import.meta.env.DEV === false) component không render,
    và simulateTracking ở customerApi cũng từ chối trước khi gọi mạng.
    Không dùng tiền thật, chỉ mô phỏng đơn test qua POST /dev/tracking/simulate.
  -->
  <section v-if="isDev" class="dev-sim pl-card" aria-label="Mô phỏng đơn test (chỉ dev)" data-testid="dev-simulation-panel">
    <h2 class="pl-h2">{{ t('account.tracking.dev.title') }}</h2>
    <label class="dev-week">
      <span>{{ t('account.tracking.dev.weekIdLabel') }}</span>
      <input v-model="localWeekId" class="pl-input num" type="text" inputmode="numeric" :placeholder="t('account.tracking.dev.weekIdPlaceholder')" />
    </label>
    <div class="dev-btns">
      <button
        v-for="s in SIMULATION_STEPS" :key="s.step" type="button" class="pl-btn sm"
        :disabled="busy" :data-testid="`dev-sim-${s.step}`" @click="run(s.step)"
      >
        {{ t(`account.tracking.dev.steps.${s.labelKey}`) }}
      </button>
    </div>
    <p v-if="busy" class="pl-note" role="status">{{ t('account.tracking.dev.running') }}</p>
    <p v-if="doneMsg" class="dev-done" role="status">{{ doneMsg }}</p>
    <p v-if="errorMsg" class="pl-error" role="alert">{{ errorMsg }}</p>
  </section>
</template>

<script setup>
import { ref, watch } from 'vue';
import { api } from '../../shared/api';
import { useI18n } from '../../shared/i18n';
import { SIMULATION_STEPS } from '../../shared/api/adapters/tracking';

const { t } = useI18n();

// Vite thay import.meta.env.DEV bằng hằng ở lúc build: false ở production
// nên nhánh v-if trên không bao giờ render ở bản production.
const isDev = import.meta.env.DEV;

const props = defineProps({
  weekId: { type: [String, Number], default: '' }
});
const emit = defineEmits(['simulated']);

const localWeekId = ref(props.weekId ? String(props.weekId) : '');
watch(() => props.weekId, (v) => { localWeekId.value = v ? String(v) : ''; });

const busy = ref(false);
const doneMsg = ref('');
const errorMsg = ref('');

async function run(step) {
  if (!isDev) return;
  if (busy.value) return;
  busy.value = true;
  doneMsg.value = '';
  errorMsg.value = '';
  try {
    const weekId = localWeekId.value.trim() || undefined;
    const r = await api.customer.simulateTracking(step, weekId);
    if (r.status === 'error') {
      errorMsg.value = r.error?.message || t('account.tracking.dev.error');
      return;
    }
    const data = r.data || {};
    if (data.week_id != null) localWeekId.value = String(data.week_id);
    doneMsg.value = t('account.tracking.dev.done', { step, state: data.order_state || '?' });
    emit('simulated', { step, week_id: data.week_id ?? null, order_state: data.order_state ?? null });
  } catch {
    errorMsg.value = t('account.tracking.dev.error');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.dev-sim { display: grid; gap: 12px; border: 2px dashed var(--orange); background: var(--orange-soft); }
.dev-week { display: grid; gap: 6px; font-size: 15px; font-weight: 700; }
.dev-btns { display: flex; flex-wrap: wrap; gap: 8px; }
.dev-done { margin: 0; color: var(--green-d); font-weight: 700; }
</style>
