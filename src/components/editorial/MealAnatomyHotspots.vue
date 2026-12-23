<template>
  <section
    ref="sectionRef"
    class="mah-section"
    :class="{ 'is-zmp': inMiniApp }"
    data-testid="meal-anatomy-hotspots"
    aria-labelledby="mah-heading"
  >
    <!-- Part 1: Warm Pull-Quote Banner -->
    <div class="mah-quote-banner">
      <img
        :src="quoteImage"
        alt=""
        aria-hidden="true"
        width="1600"
        height="680"
        class="mah-quote-img"
        loading="lazy"
        decoding="async"
      />
      <div class="mah-quote-scrim" aria-hidden="true"></div>

      <div class="mah-quote-inner" data-reveal>
        <span class="mah-quote-eyebrow">{{ t('home.editorial.anatomy.quoteEyebrow') }}</span>
        <blockquote class="mah-quote-text">
          {{ t('home.editorial.anatomy.quoteText') }}
        </blockquote>
        <p class="mah-quote-attr">{{ t('home.editorial.anatomy.quoteAttribution') }}</p>
      </div>
    </div>

    <!-- Part 2: 5-Point Interactive Meal Anatomy -->
    <div class="mah-anatomy-wrap">
      <header class="mah-header" data-reveal>
        <span class="mah-kicker">{{ t('home.editorial.anatomy.kicker') }}</span>
        <h2 id="mah-heading" class="mah-title">{{ t('home.editorial.anatomy.title') }}</h2>
        <p class="mah-subtitle">{{ t('home.editorial.anatomy.subtitle') }}</p>
      </header>

      <div class="mah-two-col">
        <!-- Left column: Top-down tray image + 5 numbered pins + 5 mobile pills -->
        <div class="mah-visual-col" data-reveal>
          <div class="mah-tray-frame">
            <img
              :src="trayImage"
              :alt="t('home.editorial.anatomy.trayAlt')"
              width="1200"
              height="900"
              class="mah-tray-img"
              loading="lazy"
              decoding="async"
            />
            <div class="mah-tray-vignette" aria-hidden="true"></div>

            <button
              v-for="(item, idx) in hotspots"
              :key="item.id"
              type="button"
              class="mah-hotspot-pin"
              :class="{ 'is-active': activeIdx === idx }"
              :style="{ left: `${item.x}%`, top: `${item.y}%` }"
              :aria-pressed="activeIdx === idx ? 'true' : 'false'"
              :aria-label="t('home.editorial.anatomy.hotspotAria', { number: item.number, title: field(item, 'title') })"
              :data-testid="`anatomy-hotspot-${item.number}`"
              @click="selectHotspot(idx)"
            >
              <span>{{ item.number }}</span>
            </button>
          </div>

          <!-- 5 pill buttons below tray for effortless mobile tapping -->
          <div class="mah-pill-bar" role="group" :aria-label="t('home.editorial.anatomy.quickListLabel')">
            <button
              v-for="(item, idx) in hotspots"
              :key="`pill-${item.id}`"
              type="button"
              class="mah-pill-btn"
              :class="{ 'is-active': activeIdx === idx }"
              :aria-pressed="activeIdx === idx ? 'true' : 'false'"
              :data-testid="`anatomy-pill-${item.number}`"
              @click="selectHotspot(idx)"
            >
              <span class="mah-pill-num">{{ item.number }}</span>
              <span>{{ field(item, 'pill') }}</span>
            </button>
          </div>
        </div>

        <!-- Right column: Story card & 5-row quick switcher -->
        <div class="mah-story-card" data-reveal aria-live="polite">
          <Transition name="anatomy-swap" mode="out-in">
            <div :key="activeHotspot.id" class="mah-story-active-pane">
              <span class="mah-step-kicker" data-testid="anatomy-active-step">
                {{ t('home.editorial.anatomy.stepKicker', { number: activeHotspot.number }) }}
              </span>

              <h3 class="mah-active-title" data-testid="anatomy-active-title">
                {{ field(activeHotspot, 'title') }}
              </h3>

              <p class="mah-active-tagline">{{ field(activeHotspot, 'tagline') }}</p>
              <p class="mah-active-story">{{ field(activeHotspot, 'story') }}</p>

              <div class="mah-note-box">
                <Sparkles :size="16" :stroke-width="2" aria-hidden="true" />
                <p>
                  <strong>{{ t('home.editorial.anatomy.chefNotePrefix') }}</strong>
                  {{ field(activeHotspot, 'note') }}
                </p>
              </div>
            </div>
          </Transition>

          <div class="mah-quick-list">
            <span class="mah-quick-heading">{{ t('home.editorial.anatomy.quickListLabel') }}</span>
            <button
              v-for="(item, idx) in hotspots"
              :key="`row-${item.id}`"
              type="button"
              class="mah-quick-row"
              :class="{ 'is-active': activeIdx === idx }"
              :aria-pressed="activeIdx === idx ? 'true' : 'false'"
              :data-testid="`anatomy-row-${item.number}`"
              @click="selectHotspot(idx)"
            >
              <span class="mah-row-left">
                <span class="mah-row-num">{{ item.number }}</span>
                <span class="mah-row-title">{{ field(item, 'title') }}</span>
              </span>
              <span class="mah-row-status">
                {{ activeIdx === idx ? t('home.editorial.anatomy.viewingBadge') : t('home.editorial.anatomy.selectAction') }}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Sparkles } from 'lucide-vue-next';
import {
  MEAL_ANATOMY_HOTSPOTS,
  MEAL_ANATOMY_TRAY_SLOT,
  STORY_QUOTE_SLOT,
  resolveCulinarySlotImage
} from '../../shared/data/culinaryShowcaseManifest.js';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { useScrollReveal } from '../../composables/useScrollReveal';
import { useI18n } from '../../shared/i18n';

const { locale, t } = useI18n();
const inMiniApp = isZaloMiniApp();
const sectionRef = ref(null);
const hotspots = MEAL_ANATOMY_HOTSPOTS;
const activeIdx = ref(0);

useScrollReveal(sectionRef);

const quoteImage = computed(() => resolveCulinarySlotImage(STORY_QUOTE_SLOT));
const trayImage = computed(() => resolveCulinarySlotImage(MEAL_ANATOMY_TRAY_SLOT));
const activeHotspot = computed(() => hotspots[activeIdx.value] || hotspots[0]);

function field(item, key) {
  if (!item) return '';
  if (locale.value === 'en') {
    return item[`${key}_en`] || item[`${key}_vi`] || '';
  }
  return item[`${key}_vi`] || item[`${key}_en`] || '';
}

function selectHotspot(idx) {
  activeIdx.value = idx;
}
</script>

<style scoped>
.mah-section {
  background: var(--cream-warm, #F6F1E7);
  color: var(--ink, #18201B);
}

/* Pull-Quote Banner */
.mah-quote-banner {
  position: relative;
  padding: 68px 20px;
  background: var(--editorial-forest, #173628);
  color: var(--text-on-dark, #FFFFFF);
  overflow: hidden;
  text-align: center;
}

.mah-quote-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.26;
  pointer-events: none;
  transition: transform 1.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.mah-quote-banner:hover .mah-quote-img {
  transform: scale(1.03);
}

.mah-quote-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(23, 54, 40, 0.86) 0%, rgba(17, 38, 28, 0.94) 100%);
  pointer-events: none;
}

.mah-quote-inner {
  position: relative;
  z-index: 2;
  max-width: 880px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

.mah-quote-eyebrow {
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--editorial-mint-glow, #6EE7B7);
}

.mah-quote-text {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: clamp(1.4rem, 2.7vw, 2.2rem);
  font-style: italic;
  line-height: 1.38;
  color: var(--text-on-dark, #FFFFFF);
  text-wrap: balance;
}

.mah-quote-attr {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  font-weight: 500;
  color: rgba(249, 247, 236, 0.84);
}

/* 5-Point Anatomy Block */
.mah-anatomy-wrap {
  max-width: 1240px;
  margin: 0 auto;
  padding: 64px 20px;
}

.mah-header {
  max-width: 820px;
  margin: 0 auto 36px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.mah-kicker {
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--editorial-emerald, #087A4D);
}

.mah-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: var(--text-h2, clamp(1.75rem, 1.35rem + 1.4vw, 2.5rem));
  line-height: 1.18;
  color: var(--ink, #18201B);
  text-wrap: balance;
}

.mah-subtitle {
  margin: 0;
  max-width: 660px;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.6;
  color: var(--editorial-sage, #3E5247);
  text-wrap: pretty;
}

.mah-two-col {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: 28px;
  align-items: start;
}

.mah-visual-col {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.mah-tray-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: var(--r-lg, 24px);
  overflow: hidden;
  background: var(--editorial-forest, #173628);
  border: 1px solid rgba(23, 54, 40, 0.14);
  box-shadow: 0 12px 30px rgba(17, 38, 28, 0.12);
}

.mah-tray-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.mah-tray-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 42%, rgba(17, 38, 28, 0.36) 100%);
  pointer-events: none;
}

.mah-hotspot-pin {
  position: absolute;
  transform: translate(-50%, -50%);
  min-width: 44px;
  min-height: 44px;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 2.5px solid #FFFDF8;
  background: rgba(23, 54, 40, 0.92);
  color: var(--text-on-dark, #FFFFFF);
  font-size: var(--text-xs, 0.75rem);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  touch-action: manipulation;
  box-shadow: 0 6px 18px rgba(17, 38, 28, 0.34);
  transition: transform 0.22s ease, background-color 0.22s ease, box-shadow 0.22s ease;
}

.mah-hotspot-pin::after {
  content: '';
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  border: 2px solid var(--editorial-mint-glow, #6EE7B7);
  opacity: 0;
  pointer-events: none;
}

.mah-hotspot-pin:hover {
  transform: translate(-50%, -50%) scale(1.08);
}

.mah-hotspot-pin.is-active {
  background: var(--editorial-emerald, #087A4D);
  border-color: var(--warm-cream, #F9F7EC);
  box-shadow: 0 0 0 6px rgba(249, 247, 236, 0.42), 0 10px 24px rgba(8, 122, 77, 0.44);
  transform: translate(-50%, -50%) scale(1.12);
}

.mah-hotspot-pin:focus-visible {
  outline: 3px solid var(--editorial-mint-glow, #6EE7B7);
  outline-offset: 2px;
}

@keyframes anatomyPulse {
  0% {
    transform: scale(0.95);
    opacity: 0.85;
  }
  100% {
    transform: scale(1.68);
    opacity: 0;
  }
}

/* 5 pill buttons below image */
.mah-pill-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.mah-pill-btn {
  min-height: 44px;
  padding: 8px 13px;
  border-radius: var(--r-pill, 9999px);
  border: 1px solid rgba(23, 54, 40, 0.14);
  background: var(--cream-card, #FFFDF8);
  color: var(--ink, #18201B);
  font-size: var(--text-xs, 0.75rem);
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}

.mah-pill-btn:hover {
  border-color: var(--editorial-emerald, #087A4D);
}

.mah-pill-btn.is-active {
  background: var(--editorial-forest, #173628);
  border-color: var(--editorial-forest, #173628);
  color: var(--text-on-dark, #FFFFFF);
}

.mah-pill-btn:focus-visible {
  outline: 2px solid var(--editorial-emerald, #087A4D);
  outline-offset: 2px;
}

.mah-pill-num {
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--editorial-emerald, #087A4D);
}

.mah-pill-btn.is-active .mah-pill-num {
  color: var(--editorial-mint-glow, #6EE7B7);
}

/* Right storytelling card */
.mah-story-card {
  padding: 28px;
  border-radius: var(--r-lg, 24px);
  background: var(--white, #FFFFFF);
  border: 1px solid rgba(23, 54, 40, 0.12);
  box-shadow: 0 10px 28px rgba(17, 38, 28, 0.06);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.mah-story-active-pane {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.mah-step-kicker {
  display: inline-flex;
  align-self: flex-start;
  padding: 4px 11px;
  border-radius: var(--r-pill, 9999px);
  background: var(--editorial-mint-soft, #E6F4EC);
  color: var(--editorial-emerald, #087A4D);
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
}

.mah-active-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: clamp(1.45rem, 2.2vw, 1.9rem);
  line-height: 1.2;
  color: var(--ink, #18201B);
  text-wrap: balance;
}

.mah-active-tagline {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  line-height: 1.45;
  color: var(--editorial-forest, #173628);
}

.mah-active-story {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.65;
  color: var(--editorial-sage, #3E5247);
  text-wrap: pretty;
}

.mah-note-box {
  padding: 12px 14px;
  border-radius: var(--r-md, 12px);
  background: var(--editorial-mint-soft, #E6F4EC);
  border: 1px solid rgba(8, 122, 77, 0.16);
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.mah-note-box :deep(svg) {
  flex-shrink: 0;
  margin-top: 2px;
  color: var(--editorial-emerald, #087A4D);
}

.mah-note-box p {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--ink, #18201B);
}

/* 5-row quick switcher */
.mah-quick-list {
  margin-top: 4px;
  padding-top: 14px;
  border-top: 1px solid rgba(23, 54, 40, 0.1);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mah-quick-heading {
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--editorial-sage, #3E5247);
  margin-bottom: 4px;
}

.mah-quick-row {
  min-height: 44px;
  padding: 8px 12px;
  border-radius: var(--r-sm, 8px);
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink, #18201B);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  text-align: left;
  transition: background-color 0.16s ease, border-color 0.16s ease;
}

.mah-quick-row:hover {
  background: var(--cream, #F9F7EC);
}

.mah-quick-row.is-active {
  background: var(--editorial-mint-soft, #E6F4EC);
  border-color: rgba(8, 122, 77, 0.24);
}

.mah-quick-row:focus-visible {
  outline: 2px solid var(--editorial-emerald, #087A4D);
  outline-offset: 2px;
}

.mah-row-left {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.mah-row-num {
  font-size: var(--text-xs, 0.75rem);
  font-weight: 800;
  color: var(--editorial-emerald, #087A4D);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.mah-row-title {
  font-size: 0.84375rem;
  font-weight: 600;
  color: var(--ink, #18201B);
}

.mah-row-status {
  padding: 3px 10px;
  border-radius: var(--r-pill, 9999px);
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  color: var(--editorial-sage, #3E5247);
  background: var(--cream, #F9F7EC);
  flex-shrink: 0;
}

.mah-quick-row.is-active .mah-row-status {
  background: var(--editorial-emerald, #087A4D);
  color: var(--text-on-primary, #FFFFFF);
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
  .mah-section:not(.is-zmp) .mah-hotspot-pin.is-active::after {
    animation: anatomyPulse 2.4s ease-out infinite;
  }

  .anatomy-swap-enter-active,
  .anatomy-swap-leave-active {
    transition: opacity 0.2s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .anatomy-swap-enter-from {
    opacity: 0;
    transform: translate3d(0, 10px, 0);
  }
  .anatomy-swap-leave-to {
    opacity: 0;
    transform: translate3d(0, -8px, 0);
  }
}

@media (max-width: 960px) {
  .mah-two-col {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .mah-quote-banner {
    padding: 46px var(--mob-pad-x, 18px);
  }
  .mah-anatomy-wrap {
    padding: 40px var(--mob-pad-x, 18px);
  }
  .mah-story-card {
    padding: 20px 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mah-quote-img,
  .mah-hotspot-pin,
  .mah-hotspot-pin::after,
  .mah-pill-btn,
  .mah-quick-row,
  .anatomy-swap-enter-active,
  .anatomy-swap-leave-active,
  [data-reveal].reveal-pending {
    transition: none;
    animation: none;
    opacity: 1;
  }
  .mah-quote-banner:hover .mah-quote-img {
    transform: none;
  }
}
</style>
