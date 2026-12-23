<template>
  <section class="fda-section" data-testid="featured-dish-accordion" aria-labelledby="fda-heading">
    <div class="fda-container">
      <header class="fda-header">
        <span class="fda-kicker">{{ t('home.editorial.accordion.kicker') }}</span>
        <h2 id="fda-heading" class="fda-title">{{ t('home.editorial.accordion.title') }}</h2>
        <p class="fda-subtitle">{{ t('home.editorial.accordion.subtitle') }}</p>
      </header>

      <!-- Mobile 4-number bar (< 900px) -->
      <div class="fda-mobile-tabs" role="group" :aria-label="t('home.editorial.accordion.title')">
        <button
          v-for="(item, idx) in items"
          :key="`mob-${item.id}`"
          type="button"
          class="fda-mob-tab"
          :class="{ 'is-active': activeIdx === idx }"
          :style="activeIdx === idx ? { backgroundColor: item.spineColor, borderColor: item.spineColor } : undefined"
          :aria-pressed="activeIdx === idx ? 'true' : 'false'"
          :data-testid="`accordion-mob-tab-${item.number}`"
          @click="activeIdx = idx"
        >
          <span>{{ item.number }}</span>
        </button>
      </div>

      <!-- Desktop Horizontal Accordion (>= 900px) & Mobile Active Card (< 900px) -->
      <div class="fda-stage">
        <div
          v-for="(item, idx) in items"
          :key="item.id"
          class="fda-panel"
          :class="{ 'is-expanded': activeIdx === idx }"
        >
          <!-- Vertical spine when collapsed on Desktop -->
          <button
            v-if="activeIdx !== idx"
            type="button"
            class="fda-spine"
            :style="{ backgroundColor: item.spineColor }"
            :aria-expanded="activeIdx === idx ? 'true' : 'false'"
            :data-testid="`accordion-spine-${item.number}`"
            @click="activeIdx = idx"
          >
            <span class="fda-spine-num">{{ item.number }}</span>
            <span class="fda-spine-title">{{ field(item, 'title') }}</span>
          </button>

          <!-- Expanded panel: Dish photo left + #173628 story panel right -->
          <article
            v-else
            class="fda-expanded-card"
            :data-testid="`accordion-expanded-${item.number}`"
          >
            <div class="fda-media">
              <img
                :src="resolveCulinarySlotImage(item)"
                :alt="field(item, 'title')"
                width="1000"
                height="750"
                class="fda-img"
                loading="lazy"
                decoding="async"
              />
              <span class="fda-media-num" :style="{ backgroundColor: item.spineColor }">
                {{ item.number }}
              </span>
            </div>

            <div class="fda-content">
              <span class="fda-category">{{ field(item, 'category') }}</span>
              <h3 class="fda-dish-title">{{ field(item, 'title') }}</h3>
              <p class="fda-summary">{{ field(item, 'summary') }}</p>

              <div class="fda-meta">
                <Flame :size="15" :stroke-width="2" aria-hidden="true" />
                <span>{{ t('home.editorial.accordion.metaLine', { calories: item.calories, minutes: item.prepMinutes }) }}</span>
              </div>

              <button
                type="button"
                class="fda-story-btn"
                :data-testid="`accordion-story-btn-${item.number}`"
                @click="openDishModal(item.arcDishId)"
              >
                <span>{{ t('home.editorial.accordion.storyNutritionCta') }}</span>
                <ArrowRight :size="17" :stroke-width="2.2" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </div>

      <!-- Section footer pager: < 01 / 04 > -->
      <div class="fda-footer">
        <div class="fda-pager">
          <button
            type="button"
            class="fda-nav-btn"
            data-testid="accordion-prev-btn"
            :aria-label="t('home.editorial.accordion.prevAria')"
            @click="stepPrev"
          >
            <ChevronLeft :size="19" :stroke-width="2.1" aria-hidden="true" />
          </button>

          <span class="fda-counter" data-testid="accordion-counter">
            {{ activeItem.number }} / {{ totalFormatted }}
          </span>

          <button
            type="button"
            class="fda-nav-btn"
            data-testid="accordion-next-btn"
            :aria-label="t('home.editorial.accordion.nextAria')"
            @click="stepNext"
          >
            <ChevronRight :size="19" :stroke-width="2.1" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>

    <EditorialDishModal
      :dish="modalDish"
      @close="modalDishId = null"
      @select-set="onModalSelectSet"
    />
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { ArrowRight, ChevronLeft, ChevronRight, Flame } from 'lucide-vue-next';
import EditorialDishModal from './EditorialDishModal.vue';
import {
  ARC_DISH_SLOTS,
  FEATURED_ACCORDION_SLOTS,
  resolveCulinarySlotImage
} from '../../shared/data/culinaryShowcaseManifest.js';
import { useI18n } from '../../shared/i18n';

const emit = defineEmits(['select-set']);

const { locale, t } = useI18n();
const items = FEATURED_ACCORDION_SLOTS;
const activeIdx = ref(0);
const modalDishId = ref(null);

const activeItem = computed(() => items[activeIdx.value] || items[0]);
const totalFormatted = computed(() => String(items.length).padStart(2, '0'));

const modalDish = computed(() => {
  if (!modalDishId.value) return null;
  return ARC_DISH_SLOTS.find((d) => d.id === modalDishId.value) || ARC_DISH_SLOTS[0];
});

function field(item, key) {
  if (!item) return '';
  if (locale.value === 'en') {
    return item[`${key}_en`] || item[`${key}_vi`] || '';
  }
  return item[`${key}_vi`] || item[`${key}_en`] || '';
}

function stepPrev() {
  activeIdx.value = (activeIdx.value - 1 + items.length) % items.length;
}

function stepNext() {
  activeIdx.value = (activeIdx.value + 1) % items.length;
}

function openDishModal(arcDishId) {
  modalDishId.value = arcDishId;
}

function onModalSelectSet(payload) {
  emit('select-set', payload);
}
</script>

<style scoped>
.fda-section {
  padding: 64px 20px;
  background: var(--warm-cream, #F9F7EC);
  color: var(--ink, #18201B);
}

.fda-container {
  max-width: 1240px;
  margin: 0 auto;
}

.fda-header {
  max-width: 680px;
  margin: 0 auto 32px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.fda-kicker {
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--green-d, #087A4D);
}

.fda-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: var(--text-h2, clamp(1.75rem, 1.35rem + 1.4vw, 2.5rem));
  line-height: 1.18;
  color: var(--ink, #18201B);
}

.fda-subtitle {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.6;
  color: var(--muted, #5A5344);
}

/* Mobile number tabs hidden on Desktop >= 900px */
.fda-mobile-tabs {
  display: none;
}

/* Desktop Horizontal Flex Accordion */
.fda-stage {
  display: flex;
  align-items: stretch;
  gap: 12px;
  min-height: 440px;
}

.fda-panel {
  display: flex;
  flex: 0 0 68px;
  border-radius: var(--r-lg, 24px);
  overflow: hidden;
  box-shadow: var(--shadow-1);
}

.fda-panel.is-expanded {
  flex: 1 1 auto;
}

.fda-spine {
  width: 68px;
  min-width: 68px;
  height: 100%;
  padding: 20px 10px;
  border: 0;
  color: var(--text-on-dark, #FFFFFF);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  cursor: pointer;
  touch-action: manipulation;
  transition: filter 0.16s ease;
}

.fda-spine:hover {
  filter: brightness(1.08);
}

.fda-spine:focus-visible {
  outline: 3px solid var(--green-d, #087A4D);
  outline-offset: -3px;
}

.fda-spine-num {
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: 1.125rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.fda-spine-title {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  letter-spacing: 0.03em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-height: 320px;
}

/* Expanded item */
.fda-expanded-card {
  width: 100%;
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  background: #173628;
  color: var(--text-on-dark, #FFFFFF);
}

.fda-media {
  position: relative;
  min-height: 320px;
  overflow: hidden;
}

.fda-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.fda-media-num {
  position: absolute;
  top: 16px;
  left: 16px;
  min-width: 40px;
  height: 40px;
  padding: 0 10px;
  border-radius: var(--r-pill, 9999px);
  color: var(--text-on-dark, #FFFFFF);
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: 1rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid rgba(255, 255, 255, 0.35);
}

.fda-content {
  padding: 36px 32px;
  background: #173628;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
}

.fda-category {
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--harvest-gold, #D9AF08);
}

.fda-dish-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: clamp(1.45rem, 2.2vw, 1.95rem);
  line-height: 1.2;
  color: var(--text-on-dark, #FFFFFF);
}

.fda-summary {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.86);
}

.fda-meta {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  color: var(--text-on-dark, #FFFFFF);
  font-variant-numeric: tabular-nums;
}

.fda-meta :deep(svg) {
  flex-shrink: 0;
  color: var(--orange, #F89122);
}

.fda-story-btn {
  margin-top: 8px;
  align-self: flex-start;
  min-height: 46px;
  padding: 11px 18px;
  border-radius: var(--r-pill, 9999px);
  border: 0;
  background: var(--green-d, #087A4D);
  color: var(--text-on-primary, #FFFFFF);
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 0.16s ease;
}

.fda-story-btn :deep(svg) {
  flex-shrink: 0;
}

.fda-story-btn:hover {
  background: var(--green-dd, #065F3C);
}

.fda-story-btn:focus-visible {
  outline: 2px solid var(--cream, #F9F7EC);
  outline-offset: 2px;
}

/* Footer navigation < 01 / 04 > */
.fda-footer {
  margin-top: 18px;
  display: flex;
  justify-content: flex-end;
}

.fda-pager {
  display: inline-flex;
  align-items: center;
  gap: 12px;
}

.fda-nav-btn {
  min-width: 44px;
  min-height: 44px;
  width: 44px;
  height: 44px;
  border-radius: var(--r-pill, 9999px);
  border: 1.5px solid var(--line-strong, #857B6B);
  background: var(--cream-card, #FFFDF8);
  color: var(--ink, #18201B);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.fda-nav-btn:hover {
  background: #173628;
  border-color: #173628;
  color: var(--text-on-dark, #FFFFFF);
}

.fda-nav-btn:focus-visible {
  outline: 2px solid var(--green-d, #087A4D);
  outline-offset: 2px;
}

.fda-counter {
  min-width: 64px;
  text-align: center;
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  color: var(--ink, #18201B);
  font-variant-numeric: tabular-nums;
}

/* Mobile (< 900px): Thanh 4 nút số ngang + 1 thẻ đơn */
@media (max-width: 899px) {
  .fda-mobile-tabs {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    margin-bottom: 14px;
  }

  .fda-mob-tab {
    min-height: 44px;
    border-radius: var(--r-md, 12px);
    border: 1.5px solid var(--line-strong, #857B6B);
    background: var(--cream-card, #FFFDF8);
    color: var(--ink, #18201B);
    font-family: var(--font-display, 'Fraunces', Georgia, serif);
    font-size: 1rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    touch-action: manipulation;
  }

  .fda-mob-tab.is-active {
    color: var(--text-on-dark, #FFFFFF);
  }

  .fda-stage {
    display: block;
    min-height: 0;
  }

  .fda-panel {
    display: none;
  }

  .fda-panel.is-expanded {
    display: block;
  }

  .fda-expanded-card {
    grid-template-columns: 1fr;
  }

  .fda-media {
    min-height: 0;
    aspect-ratio: 16 / 10;
  }

  .fda-content {
    padding: 24px 20px;
  }
}

@media (max-width: 768px) {
  .fda-section {
    padding: 40px var(--mob-pad-x, 18px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fda-spine,
  .fda-story-btn,
  .fda-nav-btn {
    transition: none;
  }
}
</style>
