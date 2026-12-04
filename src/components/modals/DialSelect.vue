<template>
  <select class="pl-input dial" :value="modelValue" :aria-label="label || t('login.dialLabel')" @change="$emit('update:modelValue', $event.target.value)">
    <option v-for="c in COUNTRIES" :key="c.iso" :value="c.dial">{{ countryLabel(c) }}</option>
  </select>
</template>

<script setup>
import { COUNTRIES, countryLabel } from '../../shared/config/countries';
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();

defineProps({
  modelValue: { type: String, default: '84' },
  label: { type: String, default: '' }
});
defineEmits(['update:modelValue']);
</script>

<style scoped>
.dial { flex: 0 0 auto; width: auto; max-width: 182px; padding-inline: 10px 28px; }
</style>
