<template>
  <div class="ps" role="group" :aria-label="resolvedLabel">
    <button type="button" class="ps-btn" :disabled="modelValue <= min" :aria-label="t('plans.stepper.lessAria', { label: resolvedLabel })" @click="$emit('update:modelValue', modelValue - 1)">−</button>
    <div class="ps-val num">
      <b>{{ modelValue }}</b>
      <span>{{ resolvedLabel }}</span>
      <small v-if="sublabel" class="sublabel">{{ sublabel }}</small>
    </div>
    <button type="button" class="ps-btn" :disabled="modelValue >= max" :aria-label="t('plans.stepper.moreAria', { label: resolvedLabel })" @click="$emit('update:modelValue', modelValue + 1)">+</button>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { BUSINESS } from '../../shared/config/business';
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();

const props = defineProps({
  modelValue: { type: Number, required: true },
  min: { type: Number, default: BUSINESS.plan.householdMin },
  max: { type: Number, default: BUSINESS.plan.householdMax },
  label: { type: String, default: '' },
  sublabel: { type: String, default: '' }
});
defineEmits(['update:modelValue']);

const resolvedLabel = computed(() => props.label || t('plans.stepper.defaultLabel'));
</script>

<style scoped>
.ps { display: inline-flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; max-width: 240px; }
.ps-btn {
  width: 44px; height: 44px; min-width: 44px; min-height: 44px;
  border-radius: var(--r-ctl, 12px); border: 1.5px solid var(--green-d);
  background: var(--white); color: var(--green-d); font-size: 22px; font-weight: 700; line-height: 1;
  display: inline-grid; place-items: center; flex-shrink: 0;
  cursor: pointer; transition: background-color 0.15s ease;
}
.ps-btn:hover:not(:disabled) { background: var(--green-soft); }
.ps-btn:disabled { opacity: .35; cursor: not-allowed; }
.ps-val { min-width: 68px; flex: 1; text-align: center; display: flex; flex-direction: column; line-height: 1.1; }
.ps-val b { font-size: 26px; font-weight: 800; color: var(--ink); }
.ps-val span { font-size: 12.5px; color: var(--muted); margin-top: 2px; font-weight: 600; white-space: nowrap; }
.sublabel { font-size: 11px; color: var(--muted); margin-top: 1px; font-weight: 500; }

@media (max-width: 420px) {
  .ps { gap: 4px; }
  .ps-btn { width: 40px; height: 40px; min-width: 40px; min-height: 40px; font-size: 20px; }
  .ps-val { min-width: 50px; }
  .ps-val b { font-size: 22px; }
  .ps-val span { font-size: 11.5px; }
}
</style>
