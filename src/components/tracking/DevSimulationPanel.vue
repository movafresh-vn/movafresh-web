<template>
  <!--
    CHỈ DÙNG Ở DEV. Cả render lẫn lệnh gọi đều chặn bằng import.meta.env.DEV:
    ở bản production (import.meta.env.DEV === false) component không render,
    và simulateTracking ở customerApi cũng từ chối trước khi gọi mạng.
    Không dùng tiền thật, chỉ mô phỏng đơn test qua POST /dev/tracking/simulate.
    Đơn test thuộc về KHÁCH MẪU (tài khoản demo), trang theo dõi của khách
    chỉ chủ đơn xem được nên phải mở ở cửa sổ ẩn danh/trình duyệt thứ hai
    đăng nhập bằng khách mẫu — panel này không vượt qua kiểm tra chủ đơn.
  -->
  <section v-if="isDev" class="dev-sim pl-card" aria-label="Mô phỏng đơn test (chỉ dev)" data-testid="dev-simulation-panel">
    <h2 class="pl-h2">{{ t('account.tracking.dev.title') }}</h2>
    <label class="dev-week">
      <span>{{ t('account.tracking.dev.weekIdLabel') }}</span>
      <!-- Luôn bắt đầu trống: weekId của trang là week_index (vd "1"),
           không phải UUID tuần test, điền sẵn sẽ bị backend từ chối. -->
      <input v-model="localWeekId" class="pl-input" type="text" autocomplete="off" spellcheck="false" :placeholder="t('account.tracking.dev.weekIdPlaceholder')" />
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
    <div v-if="sample" class="dev-sample" data-testid="dev-sample-customer">
      <h3 class="dev-sample-title">{{ t('account.tracking.dev.sampleTitle') }}</h3>
      <p v-if="sample.name">{{ t('account.tracking.dev.sampleName', { name: sample.name }) }}</p>
      <p v-if="sample.login_phone">{{ t('account.tracking.dev.samplePhone', { phone: sample.login_phone }) }}</p>
      <p>{{ t('account.tracking.dev.sampleOtp', { otp: sample.otp }) }}</p>
      <p v-if="trackingPath">
        <a class="pl-btn sm" :href="trackingPath" target="_blank" rel="noopener" data-testid="dev-sample-tracking-link">
          {{ t('account.tracking.dev.sampleLink') }}
        </a>
      </p>
      <p class="pl-note">{{ t('account.tracking.dev.sampleHint') }}</p>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { api } from '../../shared/api';
import { useI18n } from '../../shared/i18n';
import {
  SIMULATION_STEPS,
  adaptSimulationResult,
  initialDevWeekId,
  simulationErrorKey
} from '../../shared/api/adapters/tracking';

const { t } = useI18n();

// Vite thay import.meta.env.DEV bằng hằng ở lúc build: false ở production
// nên nhánh v-if trên không bao giờ render ở bản production.
const isDev = import.meta.env.DEV;

// weekId giữ lại cho nơi gọi (trang theo dõi/LogisticsPlanView) nhưng
// KHÔNG điền vào ô nhập: đó là week_index, không phải UUID tuần test.
defineProps({
  weekId: { type: [String, Number], default: '' }
});
const emit = defineEmits(['simulated']);

const localWeekId = ref(initialDevWeekId());
const sample = ref(null);
const trackingPath = ref('');

const busy = ref(false);
const doneMsg = ref('');
const errorMsg = ref('');

/** Lỗi đã nhận diện → câu hướng dẫn cụ thể; lạ → nguyên văn backend. */
function describeError(error) {
  const key = simulationErrorKey(error);
  const backendMsg = error && error.message ? String(error.message) : '';
  if (key) {
    const specific = t(`account.tracking.dev.errors.${key}`);
    return backendMsg && !specific.includes(backendMsg) ? `${specific} (${backendMsg})` : specific;
  }
  return backendMsg || t('account.tracking.dev.error');
}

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
      errorMsg.value = describeError(r.error);
      return;
    }
    const data = adaptSimulationResult(r.data);
    if (step === 'reset') {
      // Đặt lại xong thì đơn test cũ không còn: xóa ô mã + hộp khách mẫu
      // để lần tạo mới bắt đầu từ ô trống.
      localWeekId.value = initialDevWeekId();
      sample.value = null;
      trackingPath.value = '';
    } else {
      if (data.week_id != null) localWeekId.value = data.week_id;
      if (data.sample_customer || data.tracking_path) {
        sample.value = data.sample_customer || sample.value;
        trackingPath.value = data.tracking_path || trackingPath.value;
      }
    }
    doneMsg.value = t('account.tracking.dev.done', { step, state: data.order_state || '?' });
    emit('simulated', { step, week_id: data.week_id, order_state: data.order_state });
  } catch (e) {
    // envelope() ném lỗi mạng (NETWORK_ERROR) thay vì trả phong bì lỗi.
    errorMsg.value = describeError(e);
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
.dev-sample { display: grid; gap: 6px; border: 1px solid var(--line-strong, var(--orange)); border-radius: 8px; padding: 12px; background: var(--white, transparent); }
.dev-sample p { margin: 0; }
.dev-sample-title { margin: 0; font-size: 16px; }
</style>
