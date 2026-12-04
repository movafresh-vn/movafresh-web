<template>
  <div class="vietqr-box" data-testid="vietqr-preview">
    <div class="vietqr-head">
      <span class="vietqr-brand">VietQR</span>
      <span class="vietqr-badge">NAPAS 24/7</span>
    </div>
    <div class="vietqr-frame" :aria-label="t('plans.vietqr.frameAria')">
      <div class="vietqr-svg">
        <VietQrSvg
          :amount="amount"
          :transfer-content="transferContent"
          :aria-label="t('plans.vietqr.svgAria')"
        />
      </div>
    </div>
    <p class="vietqr-cap">
      {{ t('plans.vietqr.captionPre') }}<span v-if="amount"> · {{ fmt(amount) }}</span> {{ t('plans.vietqr.captionPost') }}
    </p>
  </div>
</template>

<script setup>
import { fmt } from '../../shared/utils/formatters';
import VietQrSvg from '../common/VietQrSvg.vue';
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();

defineProps({
  amount: { type: Number, default: 0 },
  transferContent: { type: String, default: '' }
});
</script>

<style scoped>
.vietqr-box {
  background: var(--white);
  border: 1.5px solid var(--green-line);
  border-radius: 16px;
  padding: 12px;
  display: grid;
  justify-items: center;
  gap: 8px;
  text-align: center;
}
.vietqr-head {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.vietqr-brand {
  font-size: 13px;
  font-weight: 800;
  color: var(--red-orange-d);
  letter-spacing: 0.02em;
}
.vietqr-badge {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 2px 7px;
  border-radius: 999px;
}
.vietqr-frame {
  padding: 6px;
  border: 1px solid var(--line-2);
  border-radius: 12px;
  background: var(--white);
  display: grid;
  place-items: center;
}
.vietqr-svg {
  display: block;
  width: 148px;
  height: 148px;
}
.vietqr-cap {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--muted);
}
</style>
