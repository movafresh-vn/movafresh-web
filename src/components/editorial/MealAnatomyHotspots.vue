<template>
  <section class="mah-section" data-testid="meal-anatomy-hotspots" aria-labelledby="mah-heading">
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

      <div class="mah-quote-inner">
        <span class="mah-quote-eyebrow">{{ t('home.editorial.anatomy.quoteEyebrow') }}</span>
        <blockquote class="mah-quote-text">
          {{ t('home.editorial.anatomy.quoteText') }}
        </blockquote>
        <p class="mah-quote-attr">{{ t('home.editorial.anatomy.quoteAttribution') }}</p>
      </div>
    </div>

    <!-- Part 2: 5-Point Interactive Meal Anatomy -->
    <div class="mah-anatomy-wrap">
      <header class="mah-header">
        <span class="mah-kicker">{{ t('home.editorial.anatomy.kicker') }}</span>
        <h2 id="mah-heading" class="mah-title">{{ t('home.editorial.anatomy.title') }}</h2>
        <p class="mah-subtitle">{{ t('home.editorial.anatomy.subtitle') }}</p>
      </header>

      <div class="mah-two-col">
        <!-- Left column: Top-down tray image + 5 numbered pins + 5 mobile pills -->
        <div class="mah-visual-col">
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
        <div class="mah-story-card" aria-live="polite">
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
import { useI18n } from '../../shared/i18n';

const { locale, t } = useI18n();
const hotspots = MEAL_ANATOMY_HOTSPOTS;
const activeIdx = ref(0);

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
  background: #173628;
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
  opacity: 0.28;
  pointer-events: none;
}

.mah-quote-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(23, 54, 40, 0.86) 0%, rgba(18, 36, 27, 0.92) 100%);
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
  color: var(--harvest-gold, #D9AF08);
}

.mah-quote-text {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: clamp(1.4rem, 2.7vw, 2.2rem);
  font-style: italic;
  line-height: 1.38;
  color: var(--text-on-dark, #FFFFFF);
}

.mah-quote-attr {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  font-weight: 500;
  color: rgba(255, 255, 255, 0.82);
}

/* 5-Point Anatomy Block */
.mah-anatomy-wrap {
  max-width: 1240px;
  margin: 0 auto;
  padding: 64px 20px;
}

.mah-header {
  max-width: 720px;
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
  color: var(--green-d, #087A4D);
}

.mah-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: var(--text-h2, clamp(1.75rem, 1.35rem + 1.4vw, 2.5rem));
  line-height: 1.18;
  color: var(--ink, #18201B);
}

.mah-subtitle {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.6;
  color: var(--muted, #5A5344);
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
  background: #173628;
  border: 1px solid var(--border, rgba(24, 32, 27, 0.1));
  box-shadow: var(--shadow-md, 0 8px 24px rgba(44, 34, 22, 0.1));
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
  background: radial-gradient(circle at center, transparent 42%, rgba(18, 23, 19, 0.34) 100%);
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
  background: rgba(23, 54, 40, 0.9);
  color: var(--text-on-dark, #FFFFFF);
  font-size: var(--text-xs, 0.75rem);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  touch-action: manipulation;
  box-shadow: 0 6px 18px rgba(18, 23, 19, 0.34);
  transition: transform 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
}

.mah-hotspot-pin:hover {
  transform: translate(-50%, -50%) scale(1.08);
}

.mah-hotspot-pin.is-active {
  background: var(--green-d, #087A4D);
  border-color: var(--warm-cream, #F9F7EC);
  box-shadow: 0 0 0 6px rgba(249, 247, 236, 0.42), 0 10px 22px rgba(8, 122, 77, 0.4);
  transform: translate(-50%, -50%) scale(1.12);
}

.mah-hotspot-pin:focus-visible {
  outline: 3px solid var(--harvest-gold, #D9AF08);
  outline-offset: 2px;
}

/* Dải 5 nút pill bên dưới ảnh */
.mah-pill-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.mah-pill-btn {
  min-height: 44px;
  padding: 8px 13px;
  border-radius: var(--r-pill, 9999px);
  border: 1px solid var(--line, rgba(24, 32, 27, 0.12));
  background: var(--cream-card, #FFFDF8);
  color: var(--ink, #18201B);
  font-size: var(--text-xs, 0.75rem);
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}

.mah-pill-btn:hover {
  border-color: var(--green-d, #087A4D);
}

.mah-pill-btn.is-active {
  background: #173628;
  border-color: #173628;
  color: var(--text-on-dark, #FFFFFF);
}

.mah-pill-btn:focus-visible {
  outline: 2px solid var(--green-d, #087A4D);
  outline-offset: 2px;
}

.mah-pill-num {
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--green-d, #087A4D);
}

.mah-pill-btn.is-active .mah-pill-num {
  color: var(--harvest-gold, #D9AF08);
}

/* Cột phải: Thẻ kể chuyện sắc nét */
.mah-story-card {
  padding: 28px;
  border-radius: var(--r-lg, 24px);
  background: var(--white, #FFFFFF);
  border: 1px solid var(--border, rgba(24, 32, 27, 0.1));
  box-shadow: var(--shadow-1);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.mah-step-kicker {
  display: inline-flex;
  align-self: flex-start;
  padding: 4px 11px;
  border-radius: var(--r-pill, 9999px);
  background: var(--green-soft, #E3F4EC);
  color: var(--green-d, #087A4D);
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
}

.mah-active-tagline {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  line-height: 1.45;
  color: #173628;
}

.mah-active-story {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.65;
  color: var(--muted, #5A5344);
}

.mah-note-box {
  padding: 12px 14px;
  border-radius: var(--r-md, 12px);
  background: var(--cream, #F9F7EC);
  border: 1px solid var(--line-2, #EAE3D4);
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.mah-note-box :deep(svg) {
  flex-shrink: 0;
  margin-top: 2px;
  color: var(--brown, #543F18);
}

.mah-note-box p {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--ink-dark, #28251F);
}

/* Danh sách 5 dòng chuyển nhanh Đang xem / Chọn */
.mah-quick-list {
  margin-top: 4px;
  padding-top: 14px;
  border-top: 1px solid var(--line-2, #EAE3D4);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mah-quick-heading {
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted, #5A5344);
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
  background: var(--green-tint, #F1F9F4);
  border-color: var(--green-line, #B9DFCC);
}

.mah-quick-row:focus-visible {
  outline: 2px solid var(--green-d, #087A4D);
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
  color: var(--green-d, #087A4D);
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
  color: var(--muted, #5A5344);
  background: var(--cream, #F9F7EC);
  flex-shrink: 0;
}

.mah-quick-row.is-active .mah-row-status {
  background: var(--green-d, #087A4D);
  color: var(--text-on-primary, #FFFFFF);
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
  .mah-hotspot-pin,
  .mah-pill-btn,
  .mah-quick-row {
    transition: none;
  }
}
</style>
