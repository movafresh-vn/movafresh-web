<template>
  <section
    ref="sectionRef"
    class="fda-section"
    data-testid="featured-dish-accordion"
    aria-labelledby="fda-heading"
  >
    <div class="fda-container">
      <header class="fda-header" data-reveal>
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
      <div class="fda-stage" data-reveal>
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
          <Transition v-else name="fda-panel-fade" mode="out-in" appear>
            <article
              :key="item.id"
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
          </Transition>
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
import { useScrollReveal } from '../../composables/useScrollReveal';
import { useI18n } from '../../shared/i18n';

const emit = defineEmits(['select-set']);

const { locale, t } = useI18n();
const sectionRef = ref(null);
const items = FEATURED_ACCORDION_SLOTS;
const activeIdx = ref(0);
const modalDishId = ref(null);

useScrollReveal(sectionRef);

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
  max-width: 720px;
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
  color: var(--editorial-emerald, #087A4D);
}

.fda-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: var(--text-h2, clamp(1.75rem, 1.35rem + 1.4vw, 2.5rem));
  line-height: 1.18;
  color: var(--ink, #18201B);
  text-wrap: balance;
}

.fda-subtitle {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.6;
  color: var(--editorial-sage, #3E5247);
  text-wrap: pretty;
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
  box-shadow: 0 10px 26px rgba(17, 38, 28, 0.1);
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
  transition: filter 0.2s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

.fda-spine:hover {
  filter: brightness(1.1);
  transform: translate3d(0, -3px, 0);
}

.fda-spine:focus-visible {
  outline: 3px solid var(--editorial-mint, #34D399);
  outline-offset: -3px;
}

.fda-spine-num {
  padding: 4px 10px;
  border-radius: var(--r-pill, 9999px);
  border: 1px solid rgba(255, 255, 255, 0.26);
  background: rgba(255, 255, 255, 0.08);
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: 1rem;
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
  max-height: 300px;
}

/* Expanded item */
.fda-expanded-card {
  width: 100%;
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  background: var(--editorial-forest, #173628);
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
  border: 1.5px solid rgba(110, 231, 183, 0.42);
}

.fda-content {
  padding: 36px 32px;
  background: var(--editorial-forest, #173628);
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
  color: var(--editorial-mint-glow, #6EE7B7);
}

.fda-dish-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: clamp(1.45rem, 2.2vw, 1.95rem);
  line-height: 1.2;
  color: var(--text-on-dark, #FFFFFF);
  text-wrap: balance;
}

.fda-summary {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.6;
  color: rgba(249, 247, 236, 0.88);
  text-wrap: pretty;
}

.fda-meta {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  color: #A7F3D0;
  font-variant-numeric: tabular-nums;
}

.fda-meta :deep(svg) {
  flex-shrink: 0;
  color: var(--editorial-mint-glow, #6EE7B7);
}

.fda-story-btn {
  margin-top: 8px;
  align-self: flex-start;
  min-height: 46px;
  padding: 11px 18px;
  border-radius: var(--r-pill, 9999px);
  border: 0;
  background: var(--editorial-emerald, #087A4D);
  color: var(--text-on-primary, #FFFFFF);
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 0.18s ease, transform 0.18s ease;
}

.fda-story-btn :deep(svg) {
  flex-shrink: 0;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.fda-story-btn:hover {
  background: var(--editorial-emerald-bright, #0B9C63);
}

.fda-story-btn:hover :deep(svg) {
  transform: translate3d(3px, 0, 0);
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
  border: 1.5px solid rgba(23, 54, 40, 0.26);
  background: var(--cream-card, #FFFDF8);
  color: var(--editorial-forest, #173628);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}

.fda-nav-btn:hover {
  background: var(--editorial-forest, #173628);
  border-color: var(--editorial-forest, #173628);
  color: var(--text-on-dark, #FFFFFF);
}

.fda-nav-btn:focus-visible {
  outline: 2px solid var(--editorial-emerald, #087A4D);
  outline-offset: 2px;
}

.fda-counter {
  min-width: 64px;
  text-align: center;
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  color: var(--editorial-forest, #173628);
  font-variant-numeric: tabular-nums;
}

@keyframes fdaRevealImg {
  from {
    transform: scale(1.04);
  }
  to {
    transform: scale(1);
  }
}

@keyframes fdaRevealContent {
  from {
    opacity: 0;
    transform: translate3d(0, 10px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

[data-reveal].reveal-pending {
  opacity: 0;
  transform: translate3d(0, 16px, 0);
  transition: transform 0.52s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.46s ease;
}

[data-reveal].is-revealed {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

@media (prefers-reduced-motion: no-preference) {
  .fda-expanded-card .fda-img {
    animation: fdaRevealImg 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .fda-expanded-card .fda-content {
    animation: fdaRevealContent 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .fda-panel-fade-enter-active,
  .fda-panel-fade-leave-active {
    transition: opacity 0.22s ease;
  }
  .fda-panel-fade-enter-from,
  .fda-panel-fade-leave-to {
    opacity: 0;
  }
}

/* Mobile (< 900px): 4 horizontal number tabs + 1 card */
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
    border: 1.5px solid rgba(23, 54, 40, 0.24);
    background: var(--cream-card, #FFFDF8);
    color: var(--editorial-forest, #173628);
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
  .fda-story-btn :deep(svg),
  .fda-nav-btn,
  .fda-expanded-card .fda-img,
  .fda-expanded-card .fda-content,
  .fda-panel-fade-enter-active,
  .fda-panel-fade-leave-active,
  [data-reveal].reveal-pending {
    transition: none;
    animation: none;
    opacity: 1;
  }
  .fda-spine:hover,
  .fda-story-btn:hover :deep(svg) {
    transform: none;
  }
}
</style>
