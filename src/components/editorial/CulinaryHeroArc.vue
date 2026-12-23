<template>
  <section
    class="cha-hero"
    :class="{ 'is-zmp': inMiniApp }"
    data-testid="culinary-hero-arc"
    aria-labelledby="cha-brand-heading"
  >
    <!-- Deep forest green canopy #173628 + subtle backdrop + SVG arch -->
    <div class="cha-canopy">
      <img
        :src="backdropImage"
        alt=""
        aria-hidden="true"
        class="cha-canopy-bg"
        width="1600"
        height="720"
        loading="eager"
        decoding="async"
      />
      <div class="cha-canopy-scrim" aria-hidden="true"></div>

      <div class="cha-canopy-inner">
        <span class="cha-kicker cha-stagger-1">{{ t('home.editorial.hero.kicker') }}</span>
        <h1 id="cha-brand-heading" class="cha-brand-title cha-stagger-2">
          {{ t('home.editorial.hero.brandTitle') }}
        </h1>
        <p class="cha-tagline cha-stagger-3">{{ t('home.editorial.hero.tagline') }}</p>
      </div>

      <svg
        class="hero-arch-svg"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,12 C420,124 1020,124 1440,12 L1440,120 L0,120 Z"
          fill="var(--warm-cream, #F9F7EC)"
        />
      </svg>
    </div>

    <!-- 7-plate revolving arc stage -->
    <div
      class="arc-stage cha-stagger-4"
      role="region"
      :aria-label="t('home.editorial.hero.regionAria')"
      tabindex="0"
      @keydown="onStageKeydown"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
    >
      <div class="arc-orbit">
        <button
          v-for="(dish, idx) in dishes"
          :key="dish.id"
          type="button"
          class="arc-plate-slot"
          :class="{
            'is-active': getOffset(idx) === 0,
            'is-cutout': dish.isTransparentCutout
          }"
          :data-offset="getOffset(idx)"
          :data-far="Math.abs(getOffset(idx)) > 1 ? 'true' : 'false'"
          :data-testid="`arc-plate-${dish.id}`"
          :aria-current="getOffset(idx) === 0 ? 'true' : undefined"
          :aria-label="t('home.editorial.hero.plateAria', { index: idx + 1, total: dishes.length, name: field(dish, 'name') })"
          @click="onPlateClick(idx)"
        >
          <span class="arc-plate-aura" aria-hidden="true"></span>
          <span class="arc-plate-frame">
            <img
              :src="resolveCulinarySlotImage(dish)"
              :alt="field(dish, 'name')"
              width="360"
              height="360"
              class="arc-plate-img"
              :loading="idx <= 2 || idx === dishes.length - 1 ? 'eager' : 'lazy'"
              decoding="async"
            />
          </span>
        </button>
      </div>
    </div>

    <!-- Center dish caption & navigation controls -->
    <div class="arc-caption-bar cha-stagger-5">
      <div class="arc-nav-row">
        <button
          type="button"
          class="arc-arrow-btn"
          data-testid="arc-prev-btn"
          :aria-label="t('home.editorial.hero.prevAria')"
          @click="stepPrev"
        >
          <ChevronLeft :size="20" :stroke-width="2.1" aria-hidden="true" />
        </button>

        <div class="arc-title-shell" aria-live="polite">
          <Transition name="arc-caption-swap" mode="out-in">
            <div :key="activeDish.id" class="arc-title-block">
              <div class="arc-meta-pills">
                <span class="arc-origin-tag">{{ field(activeDish, 'originTag') }}</span>
                <span class="arc-prep-badge">
                  <Clock :size="14" :stroke-width="2.1" aria-hidden="true" />
                  <span>{{ t('home.editorial.hero.prepBadge', { minutes: activeDish.prepMinutes }) }}</span>
                </span>
              </div>

              <h2 class="arc-active-title arc-title" data-testid="arc-active-title">
                {{ field(activeDish, 'name') }}
              </h2>
              <p class="arc-active-sub">{{ field(activeDish, 'subtitle') }}</p>
            </div>
          </Transition>
        </div>

        <button
          type="button"
          class="arc-arrow-btn"
          data-testid="arc-next-btn"
          :aria-label="t('home.editorial.hero.nextAria')"
          @click="stepNext"
        >
          <ChevronRight :size="20" :stroke-width="2.1" aria-hidden="true" />
        </button>
      </div>

      <!-- 7-plate dot indicators -->
      <div class="arc-dots" role="group" :aria-label="t('home.editorial.hero.regionAria')">
        <button
          v-for="(dish, idx) in dishes"
          :key="`dot-${dish.id}`"
          type="button"
          class="arc-dot-btn"
          :class="{ 'is-active': idx === activeIndex }"
          :aria-current="idx === activeIndex ? 'true' : undefined"
          :aria-label="t('home.editorial.hero.plateAria', { index: idx + 1, total: dishes.length, name: field(dish, 'name') })"
          @click="activeIndex = idx"
        >
          <span class="arc-dot-pip"></span>
        </button>
      </div>

      <!-- Action button hierarchy -->
      <div class="arc-actions">
        <button
          type="button"
          class="arc-btn arc-btn-primary"
          data-testid="arc-quick-order-btn"
          @click="triggerQuickOrder"
        >
          <span>{{ t('home.editorial.hero.quickOrderCta') }}</span>
          <ArrowRight :size="17" :stroke-width="2.2" aria-hidden="true" />
        </button>

        <button
          type="button"
          class="arc-btn arc-btn-outline"
          data-testid="arc-nutrition-btn"
          @click="modalOpen = true"
        >
          <BookOpen :size="17" :stroke-width="2" aria-hidden="true" />
          <span>{{ t('home.editorial.hero.storyNutritionCta') }}</span>
        </button>

        <router-link to="/menus" class="arc-btn arc-btn-ghost">
          <Utensils :size="16" :stroke-width="2" aria-hidden="true" />
          <span>{{ t('home.editorial.hero.viewMenuCta') }}</span>
        </router-link>
      </div>
    </div>

    <EditorialDishModal
      :dish="modalOpen ? activeDish : null"
      @close="modalOpen = false"
      @select-set="onModalSelectSet"
    />
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Clock, Utensils } from 'lucide-vue-next';
import EditorialDishModal from './EditorialDishModal.vue';
import {
  ARC_DISH_SLOTS,
  HERO_BACKDROP_SLOT,
  resolveCulinarySlotImage
} from '../../shared/data/culinaryShowcaseManifest.js';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { useI18n } from '../../shared/i18n';

const emit = defineEmits(['select-set']);

const { locale, t } = useI18n();
const inMiniApp = isZaloMiniApp();
const dishes = ARC_DISH_SLOTS;
const activeIndex = ref(0);
const modalOpen = ref(false);
const touchStartX = ref(0);
const touchStartY = ref(0);

const backdropImage = computed(() => resolveCulinarySlotImage(HERO_BACKDROP_SLOT));
const activeDish = computed(() => dishes[activeIndex.value] || dishes[0]);

function field(item, key) {
  if (!item) return '';
  if (locale.value === 'en') {
    return item[`${key}_en`] || item[`${key}_vi`] || '';
  }
  return item[`${key}_vi`] || item[`${key}_en`] || '';
}

function getOffset(idx) {
  const total = dishes.length;
  let diff = (idx - activeIndex.value) % total;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

function stepPrev() {
  activeIndex.value = (activeIndex.value - 1 + dishes.length) % dishes.length;
}

function stepNext() {
  activeIndex.value = (activeIndex.value + 1) % dishes.length;
}

function onPlateClick(idx) {
  if (idx === activeIndex.value) {
    modalOpen.value = true;
    return;
  }
  activeIndex.value = idx;
}

function onStageKeydown(event) {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    stepPrev();
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    stepNext();
  }
}

function onTouchStart(event) {
  const touch = event.changedTouches?.[0];
  if (!touch) return;
  touchStartX.value = touch.clientX;
  touchStartY.value = touch.clientY;
}

function onTouchEnd(event) {
  const touch = event.changedTouches?.[0];
  if (!touch) return;
  const dx = touch.clientX - touchStartX.value;
  const dy = touch.clientY - touchStartY.value;
  if (Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy)) {
    if (dx < 0) stepNext();
    else stepPrev();
  }
}

function triggerQuickOrder() {
  const dish = activeDish.value;
  emit('select-set', {
    skuCode: dish.quickSkuCode,
    skuIndex: dish.quickSkuIndex
  });
}

function onModalSelectSet(payload) {
  emit('select-set', payload);
}
</script>

<style scoped>
.cha-hero {
  position: relative;
  background: var(--warm-cream, #F9F7EC);
  color: var(--ink, #18201B);
  overflow: hidden;
  padding-bottom: 44px;
}

.cha-canopy {
  position: relative;
  background: var(--editorial-forest, #173628);
  color: var(--text-on-dark, #FFFFFF);
  padding: 44px 20px 148px;
  text-align: center;
  overflow: hidden;
}

.cha-canopy-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.18;
  pointer-events: none;
}

.cha-canopy-scrim {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 50% 24%,
    rgba(23, 54, 40, 0.54) 0%,
    rgba(17, 38, 28, 0.94) 76%
  );
  pointer-events: none;
}

.cha-canopy-inner {
  position: relative;
  z-index: 2;
  max-width: 760px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.cha-kicker {
  display: inline-block;
  padding: 5px 14px;
  border-radius: var(--r-pill, 9999px);
  background: rgba(110, 231, 183, 0.12);
  border: 1px solid rgba(110, 231, 183, 0.28);
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--editorial-mint-glow, #6EE7B7);
}

.cha-brand-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: clamp(2.4rem, 5vw, 3.85rem);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.02em;
  color: var(--text-on-dark, #FFFFFF);
  text-wrap: balance;
}

.cha-tagline {
  margin: 0;
  max-width: 620px;
  font-size: clamp(0.9375rem, 1.4vw, 1.0625rem);
  line-height: 1.55;
  color: rgba(249, 247, 236, 0.88);
  text-wrap: pretty;
}

.hero-arch-svg {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  width: 100%;
  height: 108px;
  display: block;
  z-index: 2;
  pointer-events: none;
}

/* 7-plate revolving arc stage */
.arc-stage {
  position: relative;
  z-index: 3;
  max-width: 1280px;
  height: 256px;
  margin: -124px auto 0;
  touch-action: pan-y;
}

.arc-stage:focus-visible {
  outline: 2px solid var(--editorial-emerald, #087A4D);
  outline-offset: 4px;
  border-radius: var(--r-md, 12px);
}

.arc-orbit {
  position: relative;
  width: 100%;
  height: 100%;
}

.arc-plate-slot {
  position: absolute;
  left: 50%;
  bottom: 8px;
  width: 228px;
  height: 228px;
  margin-left: -114px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  touch-action: manipulation;
  transition: transform 0.48s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.34s ease;
}

.arc-plate-slot:focus-visible .arc-plate-frame {
  outline: 3px solid var(--editorial-emerald, #087A4D);
  outline-offset: 4px;
}

.arc-plate-aura {
  position: absolute;
  inset: -20px;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(52, 211, 153, 0.28) 0%,
    rgba(11, 156, 99, 0.08) 48%,
    rgba(249, 247, 236, 0) 72%
  );
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.35s ease;
}

.arc-plate-slot.is-active .arc-plate-aura {
  opacity: 1;
}

/* Arc coordinates & scale 1 -> 0.78 -> 0.62 -> 0.48 */
.arc-plate-slot[data-offset="0"] {
  z-index: 10;
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1);
}

.arc-plate-slot[data-offset="-1"] {
  z-index: 8;
  opacity: 0.96;
  transform: translate3d(-218px, -28px, 0) scale(0.78);
}

.arc-plate-slot[data-offset="1"] {
  z-index: 8;
  opacity: 0.96;
  transform: translate3d(218px, -28px, 0) scale(0.78);
}

.arc-plate-slot[data-offset="-2"] {
  z-index: 6;
  opacity: 0.88;
  transform: translate3d(-394px, -72px, 0) scale(0.62);
}

.arc-plate-slot[data-offset="2"] {
  z-index: 6;
  opacity: 0.88;
  transform: translate3d(394px, -72px, 0) scale(0.62);
}

.arc-plate-slot[data-offset="-3"] {
  z-index: 4;
  opacity: 0.74;
  transform: translate3d(-536px, -124px, 0) scale(0.48);
}

.arc-plate-slot[data-offset="3"] {
  z-index: 4;
  opacity: 0.74;
  transform: translate3d(536px, -124px, 0) scale(0.48);
}

.arc-plate-frame {
  position: relative;
  z-index: 1;
  display: block;
  width: 100%;
  height: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 50%;
  padding: 9px;
  background: #FFFDF8;
  border: 2px solid rgba(23, 54, 40, 0.16);
  box-shadow: 0 18px 36px rgba(17, 38, 28, 0.16), inset 0 0 0 1px rgba(255, 255, 255, 0.92);
  overflow: hidden;
  transition: box-shadow 0.25s ease, border-color 0.25s ease;
}

.arc-plate-slot.is-active .arc-plate-frame {
  border-color: var(--editorial-forest, #173628);
  box-shadow: 0 24px 48px rgba(23, 54, 40, 0.25), 0 0 0 4px rgba(255, 253, 248, 0.95);
}

.arc-plate-img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}

.arc-plate-slot.is-cutout .arc-plate-frame {
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  overflow: visible;
}

.arc-plate-slot.is-cutout .arc-plate-img {
  border-radius: 0;
  object-fit: contain;
  filter: drop-shadow(0 18px 28px rgba(23, 54, 40, 0.26));
}

/* Center caption block */
.arc-caption-bar {
  max-width: 840px;
  margin: 14px auto 0;
  padding: 0 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.arc-nav-row {
  width: 100%;
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) 48px;
  align-items: center;
  gap: 14px;
}

.arc-arrow-btn {
  min-width: 44px;
  min-height: 44px;
  width: 48px;
  height: 48px;
  border-radius: var(--r-pill, 9999px);
  border: 1.5px solid rgba(23, 54, 40, 0.24);
  background: var(--cream-card, #FFFDF8);
  color: var(--editorial-forest, #173628);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
}

.arc-arrow-btn:hover {
  background: var(--editorial-forest, #173628);
  border-color: var(--editorial-forest, #173628);
  color: var(--text-on-dark, #FFFFFF);
  transform: scale(1.04);
}

.arc-arrow-btn:focus-visible {
  outline: 2px solid var(--editorial-emerald, #087A4D);
  outline-offset: 2px;
}

.arc-title-shell {
  min-width: 0;
  min-height: 112px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.arc-title-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.arc-meta-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.arc-origin-tag {
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--editorial-pine, #234F3A);
}

.arc-prep-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--r-pill, 9999px);
  background: var(--editorial-mint-soft, #E6F4EC);
  color: var(--editorial-emerald, #087A4D);
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.arc-prep-badge :deep(svg) {
  flex-shrink: 0;
}

.arc-active-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: clamp(1.55rem, 3vw, 2.35rem);
  line-height: 1.18;
  color: var(--ink, #18201B);
  text-wrap: balance;
}

.arc-active-sub {
  margin: 0;
  max-width: 580px;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.55;
  color: var(--editorial-sage, #3E5247);
  text-wrap: pretty;
}

/* Dot indicators */
.arc-dots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.arc-dot-btn {
  min-width: 32px;
  min-height: 32px;
  padding: 8px;
  border: 0;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.arc-dot-pip {
  width: 8px;
  height: 8px;
  border-radius: var(--r-pill, 9999px);
  background: rgba(23, 54, 40, 0.22);
  transition: width 0.22s ease, background-color 0.22s ease;
}

.arc-dot-btn.is-active .arc-dot-pip {
  width: 24px;
  background: var(--editorial-emerald, #087A4D);
}

.arc-dot-btn:focus-visible {
  outline: 2px solid var(--editorial-emerald, #087A4D);
  border-radius: var(--r-pill, 9999px);
}

/* Action buttons */
.arc-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.arc-btn {
  min-height: 46px;
  padding: 10px 18px;
  border-radius: var(--r-pill, 9999px);
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
}

.arc-btn :deep(svg) {
  flex-shrink: 0;
}

.arc-btn-primary {
  border: 0;
  background: var(--editorial-emerald, #087A4D);
  color: var(--text-on-primary, #FFFFFF);
  box-shadow: 0 10px 24px rgba(8, 122, 77, 0.2);
}

.arc-btn-primary:hover {
  background: var(--editorial-forest, #173628);
  transform: translateY(-1px);
}

.arc-btn-outline {
  border: 1.5px solid var(--editorial-forest, #173628);
  background: var(--cream-card, #FFFDF8);
  color: var(--editorial-forest, #173628);
}

.arc-btn-outline:hover {
  background: var(--editorial-mint-soft, #E6F4EC);
  border-color: var(--editorial-emerald, #087A4D);
}

.arc-btn-ghost {
  border: 1px solid transparent;
  background: transparent;
  color: var(--editorial-pine, #234F3A);
  font-weight: 600;
}

.arc-btn-ghost:hover {
  background: var(--editorial-mint-soft, #E6F4EC);
  color: var(--editorial-forest, #173628);
}

.arc-btn:focus-visible {
  outline: 2px solid var(--editorial-emerald, #087A4D);
  outline-offset: 2px;
}

/* Editorial GPU Motions (only when prefers-reduced-motion: no-preference) */
@keyframes heroFadeUp {
  from {
    opacity: 0;
    transform: translate3d(0, 14px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes arcPlateFloat {
  0%, 100% {
    transform: translate3d(0, 0, 0);
  }
  50% {
    transform: translate3d(0, -6px, 0);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .cha-hero:not(.is-zmp) .cha-stagger-1 {
    animation: heroFadeUp 0.52s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .cha-hero:not(.is-zmp) .cha-stagger-2 {
    animation: heroFadeUp 0.56s cubic-bezier(0.22, 1, 0.36, 1) 0.06s both;
  }
  .cha-hero:not(.is-zmp) .cha-stagger-3 {
    animation: heroFadeUp 0.58s cubic-bezier(0.22, 1, 0.36, 1) 0.12s both;
  }
  .cha-hero:not(.is-zmp) .cha-stagger-4 {
    animation: heroFadeUp 0.62s cubic-bezier(0.22, 1, 0.36, 1) 0.16s both;
  }
  .cha-hero:not(.is-zmp) .cha-stagger-5 {
    animation: heroFadeUp 0.62s cubic-bezier(0.22, 1, 0.36, 1) 0.22s both;
  }
  .cha-hero:not(.is-zmp) .arc-plate-slot.is-active .arc-plate-frame {
    animation: arcPlateFloat 5.5s ease-in-out infinite;
  }

  .arc-caption-swap-enter-active,
  .arc-caption-swap-leave-active {
    transition: opacity 0.22s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .arc-caption-swap-enter-from {
    opacity: 0;
    transform: translate3d(0, 10px, 0);
  }
  .arc-caption-swap-leave-to {
    opacity: 0;
    transform: translate3d(0, -8px, 0);
  }
}

@media (max-width: 1120px) {
  .arc-plate-slot {
    width: 196px;
    height: 196px;
    margin-left: -98px;
  }
  .arc-plate-slot[data-offset="-1"] {
    transform: translate3d(-178px, -24px, 0) scale(0.78);
  }
  .arc-plate-slot[data-offset="1"] {
    transform: translate3d(178px, -24px, 0) scale(0.78);
  }
  .arc-plate-slot[data-offset="-2"] {
    transform: translate3d(-320px, -62px, 0) scale(0.62);
  }
  .arc-plate-slot[data-offset="2"] {
    transform: translate3d(320px, -62px, 0) scale(0.62);
  }
  .arc-plate-slot[data-offset="-3"] {
    transform: translate3d(-430px, -104px, 0) scale(0.48);
  }
  .arc-plate-slot[data-offset="3"] {
    transform: translate3d(430px, -104px, 0) scale(0.48);
  }
}

/* Mobile <= 768px: show 3 neat plates without horizontal overflow */
@media (max-width: 768px) {
  .cha-hero {
    padding-bottom: 32px;
  }
  .cha-canopy {
    padding: 30px 16px 116px;
  }
  .hero-arch-svg {
    height: 76px;
  }
  .arc-stage {
    height: 196px;
    margin-top: -96px;
  }
  .arc-plate-slot {
    width: 168px;
    height: 168px;
    margin-left: -84px;
  }
  .arc-plate-slot[data-offset="-1"] {
    transform: translate3d(-122px, -18px, 0) scale(0.72);
  }
  .arc-plate-slot[data-offset="1"] {
    transform: translate3d(122px, -18px, 0) scale(0.72);
  }
  .arc-plate-slot[data-far="true"] {
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
  }
  .arc-caption-bar {
    padding: 0 var(--mob-pad-x, 18px);
  }
  .arc-nav-row {
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    gap: 8px;
  }
  .arc-arrow-btn {
    width: 44px;
    height: 44px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .arc-plate-slot,
  .arc-plate-frame,
  .arc-plate-aura,
  .arc-arrow-btn,
  .arc-dot-pip,
  .arc-btn,
  .arc-caption-swap-enter-active,
  .arc-caption-swap-leave-active {
    transition: none;
    animation: none;
  }
  .arc-arrow-btn:hover,
  .arc-btn-primary:hover {
    transform: none;
  }
}
</style>
