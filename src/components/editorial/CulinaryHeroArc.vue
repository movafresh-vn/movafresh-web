<template>
  <section class="cha-hero" data-testid="culinary-hero-arc" aria-labelledby="cha-brand-heading">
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
        <span class="cha-kicker">{{ t('home.editorial.hero.kicker') }}</span>
        <h1 id="cha-brand-heading" class="cha-brand-title">{{ t('home.editorial.hero.brandTitle') }}</h1>
        <p class="cha-tagline">{{ t('home.editorial.hero.tagline') }}</p>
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
      class="arc-stage"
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
    <div class="arc-caption-bar">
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

        <div class="arc-title-block" aria-live="polite">
          <div class="arc-meta-pills">
            <span class="arc-origin-tag">{{ field(activeDish, 'originTag') }}</span>
            <span class="arc-prep-badge">
              <Clock :size="14" :stroke-width="2.1" aria-hidden="true" />
              <span>{{ t('home.editorial.hero.prepBadge', { minutes: activeDish.prepMinutes }) }}</span>
            </span>
          </div>

          <h2 class="arc-active-title" data-testid="arc-active-title">
            {{ field(activeDish, 'name') }}
          </h2>
          <p class="arc-active-sub">{{ field(activeDish, 'subtitle') }}</p>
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
import { useI18n } from '../../shared/i18n';

const emit = defineEmits(['select-set']);

const { locale, t } = useI18n();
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
  background: #173628;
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
  background: radial-gradient(circle at 50% 24%, rgba(23, 54, 40, 0.56) 0%, rgba(16, 39, 29, 0.94) 76%);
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
  background: rgba(255, 255, 255, 0.11);
  border: 1px solid rgba(255, 255, 255, 0.22);
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-on-dark, #FFFFFF);
}

.cha-brand-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: clamp(2.4rem, 5vw, 3.85rem);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.02em;
  color: var(--text-on-dark, #FFFFFF);
}

.cha-tagline {
  margin: 0;
  max-width: 620px;
  font-size: clamp(0.9375rem, 1.4vw, 1.0625rem);
  line-height: 1.55;
  color: rgba(255, 255, 255, 0.88);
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

/* Sân khấu vòng cung 7 đĩa */
.arc-stage {
  position: relative;
  z-index: 3;
  max-width: 1280px;
  height: 256px;
  margin: -124px auto 0;
  touch-action: pan-y;
}

.arc-stage:focus-visible {
  outline: 2px solid var(--green-d, #087A4D);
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
  transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease;
}

.arc-plate-slot:focus-visible .arc-plate-frame {
  outline: 3px solid var(--green-d, #087A4D);
  outline-offset: 4px;
}

/* Tọa độ đường cung & tỉ lệ thu nhỏ 1 -> 0.78 -> 0.62 -> 0.48 */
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
  display: block;
  width: 100%;
  height: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 50%;
  padding: 9px;
  background: #FFFDF8;
  border: 2px solid rgba(32, 54, 43, 0.16);
  box-shadow: 0 18px 36px rgba(24, 32, 27, 0.16), inset 0 0 0 1px rgba(255, 255, 255, 0.9);
  overflow: hidden;
  transition: box-shadow 0.25s ease, border-color 0.25s ease;
}

.arc-plate-slot.is-active .arc-plate-frame {
  border-color: #20362B;
  box-shadow: 0 24px 48px rgba(23, 54, 40, 0.24), 0 0 0 4px rgba(255, 253, 248, 0.92);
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

/* Khối thông tin trung tâm */
.arc-caption-bar {
  max-width: 820px;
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
  border: 1.5px solid var(--line-strong, #857B6B);
  background: var(--cream-card, #FFFDF8);
  color: var(--ink, #18201B);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}

.arc-arrow-btn:hover {
  background: #173628;
  border-color: #173628;
  color: var(--text-on-dark, #FFFFFF);
}

.arc-arrow-btn:focus-visible {
  outline: 2px solid var(--green-d, #087A4D);
  outline-offset: 2px;
}

.arc-title-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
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
  color: var(--forest, #52652B);
}

.arc-prep-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--r-pill, 9999px);
  background: var(--green-soft, #E3F4EC);
  color: var(--green-d, #087A4D);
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
}

.arc-active-sub {
  margin: 0;
  max-width: 560px;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.55;
  color: var(--muted, #5A5344);
}

/* Chấm chỉ báo đạt vùng chạm */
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
  background: rgba(24, 32, 27, 0.24);
  transition: width 0.2s ease, background-color 0.2s ease;
}

.arc-dot-btn.is-active .arc-dot-pip {
  width: 22px;
  background: var(--green-d, #087A4D);
}

.arc-dot-btn:focus-visible {
  outline: 2px solid var(--green-d, #087A4D);
  border-radius: var(--r-pill, 9999px);
}

/* Hàng nút hành động */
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
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}

.arc-btn :deep(svg) {
  flex-shrink: 0;
}

.arc-btn-primary {
  border: 0;
  background: var(--green-d, #087A4D);
  color: var(--text-on-primary, #FFFFFF);
  box-shadow: var(--shadow-1);
}

.arc-btn-primary:hover {
  background: var(--green-dd, #065F3C);
}

.arc-btn-outline {
  border: 1.5px solid #173628;
  background: var(--cream-card, #FFFDF8);
  color: #173628;
}

.arc-btn-outline:hover {
  background: var(--sand, #EFE8DC);
}

.arc-btn-ghost {
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink-2, #543F18);
  font-weight: 600;
}

.arc-btn-ghost:hover {
  background: rgba(84, 63, 24, 0.08);
}

.arc-btn:focus-visible {
  outline: 2px solid var(--green-d, #087A4D);
  outline-offset: 2px;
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

/* Mobile <= 768px: ẩn các đĩa rìa xa (Math.abs(offset) > 1), chỉ hiện 3 đĩa gọn gàng không tràn ngang */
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
  .arc-arrow-btn,
  .arc-dot-pip,
  .arc-btn {
    transition: none;
  }
}
</style>
