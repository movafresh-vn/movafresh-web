<template>
  <section class="ese-section" data-testid="editorial-set-explorer" aria-labelledby="ese-heading">
    <div class="ese-container">
      <header class="ese-header">
        <span class="ese-kicker">{{ t('home.editorial.sets.kicker') }}</span>
        <h2 id="ese-heading" class="ese-title">{{ t('home.editorial.sets.title') }}</h2>
        <p class="ese-subtitle">{{ t('home.editorial.sets.subtitle') }}</p>
      </header>

      <div class="ese-grid">
        <article
          v-for="set in sets"
          :key="set.id"
          class="ese-card"
          :data-testid="`editorial-set-card-${set.id}`"
        >
          <img
            :src="resolveCulinarySlotImage(set)"
            :alt="field(set, 'title')"
            width="900"
            height="1200"
            class="ese-card-img"
            loading="lazy"
            decoding="async"
          />
          <div class="ese-card-scrim" aria-hidden="true"></div>

          <div class="ese-card-top">
            <span class="ese-badge">{{ field(set, 'badge') }}</span>
            <span class="ese-audience">
              <Users :size="14" :stroke-width="2" aria-hidden="true" />
              <span>{{ field(set, 'audience') }}</span>
            </span>
          </div>

          <div class="ese-card-body">
            <h3 class="ese-card-title">{{ field(set, 'title') }}</h3>
            <p class="ese-card-story">{{ field(set, 'story') }}</p>

            <div class="ese-menu-box">
              <span class="ese-menu-label">{{ t('home.editorial.sets.menuLabel') }}</span>
              <ol class="ese-dish-list">
                <li v-for="(dishTitle, dIdx) in dishesOf(set)" :key="`${set.id}-${dIdx}`" class="ese-dish-item">
                  <span class="ese-dish-num">{{ pad2(dIdx + 1) }}</span>
                  <span class="ese-dish-name">{{ dishTitle }}</span>
                </li>
              </ol>
            </div>

            <button
              type="button"
              class="ese-order-btn"
              :data-testid="`editorial-set-order-${set.id}`"
              @click="selectSet(set)"
            >
              <span>{{ t('home.editorial.sets.orderSetCta') }}</span>
              <ArrowRight :size="17" :stroke-width="2.2" aria-hidden="true" />
            </button>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ArrowRight, Users } from 'lucide-vue-next';
import {
  EDITORIAL_SET_SLOTS,
  resolveCulinarySlotImage
} from '../../shared/data/culinaryShowcaseManifest.js';
import { useI18n } from '../../shared/i18n';

const emit = defineEmits(['select-set']);

const { locale, t } = useI18n();
const sets = EDITORIAL_SET_SLOTS;

function pad2(n) {
  return String(n).padStart(2, '0');
}

function field(item, key) {
  if (!item) return '';
  if (locale.value === 'en') {
    return item[`${key}_en`] || item[`${key}_vi`] || '';
  }
  return item[`${key}_vi`] || item[`${key}_en`] || '';
}

function dishesOf(set) {
  if (!set) return [];
  if (locale.value === 'en' && Array.isArray(set.dishes_en)) {
    return set.dishes_en;
  }
  return Array.isArray(set.dishes_vi) ? set.dishes_vi : [];
}

function selectSet(set) {
  emit('select-set', {
    skuCode: set.quickSkuCode,
    skuIndex: set.quickSkuIndex
  });
}
</script>

<style scoped>
.ese-section {
  padding: 64px 20px;
  background: var(--warm-cream, #F9F7EC);
  color: var(--ink, #18201B);
}

.ese-container {
  max-width: 1240px;
  margin: 0 auto;
}

.ese-header {
  max-width: 720px;
  margin: 0 auto 36px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.ese-kicker {
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--green-d, #087A4D);
}

.ese-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: var(--text-h2, clamp(1.75rem, 1.35rem + 1.4vw, 2.5rem));
  line-height: 1.16;
  color: var(--ink, #18201B);
}

.ese-subtitle {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.6;
  color: var(--muted, #5A5344);
}

.ese-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}

.ese-card {
  position: relative;
  aspect-ratio: 3 / 4;
  min-height: 540px;
  border-radius: var(--r-lg, 24px);
  overflow: hidden;
  background: #173628;
  color: var(--text-on-dark, #FFFFFF);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 22px;
  box-shadow: var(--shadow-md, 0 8px 24px rgba(44, 34, 22, 0.1));
}

.ese-card-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}

.ese-card:hover .ese-card-img {
  transform: scale(1.035);
}

.ese-card-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(18, 23, 19, 0.36) 0%,
    rgba(18, 23, 19, 0.12) 26%,
    rgba(18, 23, 19, 0.72) 52%,
    rgba(18, 23, 19, 0.96) 100%
  );
  pointer-events: none;
}

.ese-card-top {
  position: relative;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ese-badge {
  display: inline-flex;
  align-items: center;
  padding: 5px 11px;
  border-radius: var(--r-pill, 9999px);
  background: rgba(23, 54, 40, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.24);
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--text-on-dark, #FFFFFF);
}

.ese-audience {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--r-pill, 9999px);
  background: rgba(18, 23, 19, 0.66);
  font-size: var(--text-xs, 0.75rem);
  font-weight: 600;
  color: rgba(255, 255, 255, 0.92);
}

.ese-audience :deep(svg) {
  flex-shrink: 0;
}

.ese-card-body {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ese-card-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: clamp(1.4rem, 2vw, 1.75rem);
  line-height: 1.18;
  color: var(--text-on-dark, #FFFFFF);
}

.ese-card-story {
  margin: 0;
  font-size: 0.84375rem;
  line-height: 1.52;
  color: rgba(255, 255, 255, 0.88);
}

.ese-menu-box {
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.18);
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.ese-menu-label {
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.72);
}

.ese-dish-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.ese-dish-item {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--text-on-dark, #FFFFFF);
}

.ese-dish-num {
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--harvest-gold, #D9AF08);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.ese-dish-name {
  font-weight: 500;
}

.ese-order-btn {
  margin-top: 6px;
  min-height: 46px;
  padding: 11px 16px;
  border-radius: var(--r-md, 12px);
  border: 0;
  background: var(--green-d, #087A4D);
  color: var(--text-on-primary, #FFFFFF);
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 0.16s ease;
}

.ese-order-btn :deep(svg) {
  flex-shrink: 0;
}

.ese-order-btn:hover {
  background: var(--green-dd, #065F3C);
}

.ese-order-btn:focus-visible {
  outline: 2px solid var(--cream, #F9F7EC);
  outline-offset: 2px;
}

@media (max-width: 960px) {
  .ese-grid {
    grid-template-columns: 1fr;
    gap: 18px;
  }
  .ese-card {
    aspect-ratio: auto;
    min-height: 470px;
  }
}

@media (max-width: 768px) {
  .ese-section {
    padding: 40px var(--mob-pad-x, 18px);
  }
  .ese-header {
    margin-bottom: 24px;
  }
  .ese-card {
    padding: 18px;
    min-height: 440px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ese-card-img,
  .ese-order-btn {
    transition: none;
  }
  .ese-card:hover .ese-card-img {
    transform: none;
  }
}
</style>
