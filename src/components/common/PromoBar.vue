<template>
  <div v-if="!dismissed && !inMiniApp" class="promo" role="note" data-testid="promo-bar">
    <div class="wrap promo-inner">
      <div class="promo-copy">
        <span class="promo-full">
          {{ t('promo.fullPrefix', { weeks }) }} <b class="num">{{ fmt(giftMax) }}</b>{{ t('promo.fullSuffix') }}
        </span>
        <span class="promo-short">
          {{ t('promo.shortPrefix', { weeks }) }} <b class="num">{{ giftShort }}</b>
        </span>
        <router-link to="/plans" class="go">
          <span class="go-full">{{ t('promo.ctaFull') }}</span>
          <span class="go-short">{{ t('promo.ctaShort') }}</span>
        </router-link>
      </div>
      <button
        type="button"
        class="promo-close"
        :aria-label="t('promo.closeAria')"
        data-testid="promo-close"
        @click="closePromo"
      >
        <X :size="15" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { X } from 'lucide-vue-next';
import { BUSINESS } from '../../shared/config/business';
import { fmt } from '../../shared/utils/formatters';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();

const STORAGE_KEY = 'mova_promo_dismissed';
const inMiniApp = isZaloMiniApp();
const weeks = BUSINESS.subscription.minWeeks;
const giftMax = BUSINESS.incentives.giftCardWeeklyVnd.reduce((a, b) => a + b, 0);
const giftShort = `${Math.round(giftMax / 1000)}k`;

const readDismissed = () => {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

const dismissed = ref(readDismissed());

function closePromo() {
  dismissed.value = true;
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // Bỏ qua nếu sessionStorage bị chặn
  }
}
</script>

<style scoped>
.promo {
  background: var(--harvest-gold);
  color: var(--text-on-yellow);
  font-size: var(--text-sm);
  font-weight: 500;
  border-bottom: 1px solid var(--border);
}

.promo-inner {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  padding-top: 6px;
  padding-bottom: 6px;
  position: relative;
}

.promo-copy {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  text-align: center;
  min-width: 0;
}

.promo-short,
.go-short {
  display: none;
}

.go {
  color: var(--text-on-yellow);
  font-weight: 800;
  text-decoration: underline;
  text-underline-offset: 3px;
  min-height: 28px;
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
  flex-shrink: 0;
}

.promo-close {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  width: 36px;
  height: 36px;
  border-radius: var(--radius-pill);
  border: 0;
  background: rgba(40, 37, 31, 0.08);
  color: var(--text-on-yellow);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}
.promo-close:hover {
  background: rgba(40, 37, 31, 0.16);
}
.promo-close:focus-visible {
  outline: 2px solid var(--text-on-yellow);
  outline-offset: 1px;
}

@media (max-width: 640px) {
  .promo {
    font-size: var(--text-xs);
  }
  .promo-inner {
    justify-content: space-between;
    padding-top: 4px;
    padding-bottom: 4px;
    min-height: 36px;
    max-height: 40px;
    gap: 8px;
  }
  .promo-copy {
    flex-wrap: nowrap;
    justify-content: flex-start;
    gap: 8px;
    text-align: left;
    overflow: hidden;
  }
  .promo-full,
  .go-full {
    display: none;
  }
  .promo-short,
  .go-short {
    display: inline;
    white-space: nowrap;
  }
  .promo-short {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .go {
    min-height: 32px;
  }
  .promo-close {
    position: relative;
    right: auto;
    top: auto;
    transform: none;
    width: 32px;
    height: 32px;
  }
  .promo-close::after {
    content: '';
    position: absolute;
    inset: -6px;
  }
}
</style>
