<template>
  <!-- 4. Cam kết & Điều khoản giao dịch từ xa (luôn hiển thị checkbox đồng ý kể cả khi preview chưa sẵn sàng) -->
  <section class="pl-card sec terms" data-testid="checkout-terms">
    <div class="terms-toggle-bar" @click="showTerms = !showTerms">
      <h2 class="pl-h2" style="margin: 0;">{{ t('plans.checkout.terms.title') }}</h2>
      <button type="button" class="terms-toggle-btn" :aria-expanded="showTerms">
        <ChevronUp v-if="showTerms" :size="16" aria-hidden="true" />
        <ChevronDown v-else :size="16" aria-hidden="true" />
        <span>{{ showTerms ? t('plans.checkout.terms.collapseBtn') : t('plans.checkout.terms.expandBtn') }}</span>
      </button>
    </div>

    <div v-show="showTerms" class="terms-collapsible">
      <div class="legal-badge">
        <Scale :size="14" aria-hidden="true" />
        <span>{{ t('plans.checkout.terms.legalBadge') }}</span>
      </div>
      <ul class="rules legal-list">
        <li v-for="(item, idx) in legalItems" :key="idx">
          <b>{{ item.bold }}</b> {{ item.text }}
        </li>
      </ul>
    </div>

    <ul v-if="preview" class="rules" style="margin-top: 14px;">
      <li>{{ t('plans.checkout.terms.ruleCommitmentPre') }} <b>{{ t('plans.checkout.terms.ruleCommitmentMid', { weeks: preview.cycle_weeks.length }) }}</b> {{ t('plans.checkout.terms.ruleCommitmentPost') }}</li>
      <li>{{ t('plans.checkout.terms.ruleSkipPre') }} <b>{{ t('plans.checkout.terms.ruleSkipMid', { maxSkip }) }}</b> {{ t('plans.checkout.terms.ruleSkipPost') }}</li>
      <li>
        {{ t('plans.checkout.terms.cutoffListTitle') }}
        <ul class="deadlines">
          <li v-for="w in preview.cycle_weeks" :key="w.week_index">
            <span>{{ t('plans.checkout.terms.weekItem', { n: w.week_index + 1 }) }}</span>
            <b>{{ t('plans.checkout.terms.beforeCutoff', { time: fmtDeadline(new Date(w.cutoff_at)) }) }}</b>
          </li>
        </ul>
      </li>
      <!-- Tuần dời vì nghỉ lễ Tết: máy chủ trả shifted_from (ngày khách chọn ban đầu) -->
      <li v-for="w in preview.shifted_weeks" :key="'sh' + w.week_index" data-testid="shifted-notice">
        <b>{{ t('plans.checkout.terms.shiftedWeekPre', { n: w.week_index + 1 }) }}</b> {{ t('plans.checkout.terms.shiftedWeekMid') }} <b>{{ fmtDay(w.delivery_date) }}</b> {{ t('plans.checkout.terms.shiftedWeekMid2') }} {{ fmtDay(w.shifted_from) }} {{ t('plans.checkout.terms.shiftedWeekPost') }}<template v-if="w.shifted_reason"> {{ t('account.weekCard.shiftedReason', { reason: w.shifted_reason }) }}</template>
      </li>
    </ul>
    <div class="checkbox-stack">
      <label class="agree">
        <input v-model="c.agree" type="checkbox" @change="emit('save')" />
        <span>
          {{ t('plans.checkout.terms.agreePre') }}
          <router-link to="/terms" :target="inMiniApp ? undefined : '_blank'" class="legal-link" @click.stop>{{ t('plans.checkout.terms.agreeTerms') }}</router-link>,
          <router-link to="/refund-policy" :target="inMiniApp ? undefined : '_blank'" class="legal-link" @click.stop>{{ t('plans.checkout.terms.agreeRefund') }}</router-link> {{ t('plans.checkout.terms.agreeAnd') }}
          <router-link to="/privacy" :target="inMiniApp ? undefined : '_blank'" class="legal-link" @click.stop>{{ t('plans.checkout.terms.agreePrivacy') }}</router-link>
          {{ t('plans.checkout.terms.agreePost') }}
        </span>
      </label>
      <label class="agree newsletter">
        <input v-model="c.newsletterOptin" type="checkbox" @change="emit('save')" />
        <span>{{ t('plans.checkout.terms.newsletterOptin') }}</span>
      </label>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { ChevronDown, ChevronUp, Scale } from 'lucide-vue-next';
import { BUSINESS } from '../../../shared/config/business';
import { useI18n } from '../../../shared/i18n';
import { fmtDay, fmtDeadline } from '../../../shared/utils/time';

const { t } = useI18n();
const maxSkip = BUSINESS.subscription.maxSkipWeeksPerCycle;
const legalItems = computed(() =>
  (t('plans.checkout.terms.legalList') || []).map((it) => ({
    bold: it.bold,
    text: String(it.text || '').replace('{maxSkip}', String(maxSkip))
  }))
);

const props = defineProps({
  checkout: { type: Object, required: true },
  preview: { type: Object, default: null },
  inMiniApp: { type: Boolean, default: false }
});

const emit = defineEmits(['save']);

const c = props.checkout;
const showTerms = ref(false);
</script>

<style scoped>
.sec { display: grid; gap: 14px; min-width: 0; }
.sec > * { min-width: 0; max-width: 100%; }

.terms-toggle-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  cursor: pointer;
  padding-bottom: 8px;
}
.terms-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  color: var(--green-d);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  padding: 6px 8px;
  min-height: 44px;
}
.terms-toggle-btn :deep(svg),
.legal-badge :deep(svg) { flex-shrink: 0; display: block; }
.terms-collapsible {
  margin-top: 8px;
  padding: 14px;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 14px;
}
.legal-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--green-soft);
  color: var(--green-d);
  font-size: 12px;
  font-weight: 800;
  padding: 5px 12px;
  border-radius: 999px;
  margin-bottom: 10px;
}
.legal-list {
  display: grid;
  gap: 10px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--ink);
}

.rules { margin: 0; padding-left: 20px; display: grid; gap: 8px; font-size: 16px; }
.deadlines { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 4px; }
.deadlines li { display: flex; justify-content: space-between; gap: 10px; background: var(--bg); border-radius: 10px; padding: 8px 12px; font-size: 16px; }
.checkbox-stack { display: grid; gap: 8px; margin-top: 10px; }
.agree { display: flex; gap: 12px; align-items: flex-start; min-height: 44px; font-size: 15px; font-weight: 600; cursor: pointer; }
.agree input { width: 22px; height: 22px; accent-color: var(--green); flex-shrink: 0; margin-top: 2px; }

.legal-link {
  color: var(--green-d);
  text-decoration: underline;
  font-weight: 700;
}
.legal-link:hover {
  color: var(--green);
}
</style>
