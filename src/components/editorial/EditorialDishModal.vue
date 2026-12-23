<template>
  <div
    v-if="dish"
    class="edm-backdrop"
    data-testid="editorial-dish-modal"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="titleId"
    @click.self="closeModal"
  >
    <div class="edm-dialog">
      <button
        type="button"
        class="edm-close"
        data-testid="editorial-modal-close-btn"
        :aria-label="t('home.editorial.modal.closeAria')"
        @click="closeModal"
      >
        <X :size="20" :stroke-width="2" aria-hidden="true" />
      </button>

      <div class="edm-grid">
        <!-- Column 1: Warm Cream — Storytelling & Dish Visual -->
        <div class="edm-col edm-col-story">
          <span class="edm-origin">{{ field(dish, 'originTag') }}</span>
          <h2 :id="titleId" class="edm-title">{{ field(dish, 'name') }}</h2>

          <div class="edm-plate-wrap" :class="{ 'is-cutout': dish.isTransparentCutout }">
            <img
              :src="dishImage"
              :alt="field(dish, 'name')"
              width="360"
              height="360"
              class="edm-plate-img"
              loading="lazy"
              decoding="async"
            />
          </div>

          <div class="edm-story-block">
            <h3 class="edm-subhead">{{ t('home.editorial.modal.storyHeading') }}</h3>
            <p class="edm-story-copy">{{ field(dish, 'story') }}</p>
          </div>

          <div class="edm-chef-box">
            <span class="edm-chef-label">
              <Sparkles :size="15" :stroke-width="2" aria-hidden="true" />
              <span>{{ t('home.editorial.modal.chefNoteLabel') }}</span>
            </span>
            <p class="edm-chef-copy">{{ field(dish, 'chefNote') }}</p>
          </div>

          <div class="edm-meta-row">
            <div class="edm-meta-item">
              <span class="edm-meta-key">{{ t('home.editorial.modal.prepLabel') }}</span>
              <span class="edm-meta-val">
                <Clock :size="15" :stroke-width="2" aria-hidden="true" />
                <span>{{ t('home.editorial.modal.prepValue', { minutes: dish.prepMinutes }) }}</span>
              </span>
            </div>

            <div class="edm-meta-item">
              <span class="edm-meta-key">{{ t('home.editorial.modal.allergensLabel') }}</span>
              <div v-if="allergenLabels.length > 0" class="edm-allergen-list">
                <span v-for="alg in allergenLabels" :key="alg.code" class="edm-allergen-chip">
                  {{ alg.label }}
                </span>
              </div>
              <span v-else class="edm-allergen-free">{{ t('home.editorial.modal.allergenNone') }}</span>
            </div>
          </div>
        </div>

        <!-- Column 2: Forest Green #173628 — Nutrition Panel -->
        <div class="edm-col edm-col-nutrition">
          <div class="edm-nutri-head">
            <h3 class="edm-nutri-title">{{ t('home.editorial.modal.nutritionHeading') }}</h3>
            <p class="edm-nutri-note">{{ t('home.editorial.modal.perServingNote') }}</p>
          </div>

          <div class="edm-kcal-card">
            <span class="edm-kcal-label">{{ t('home.editorial.modal.caloriesLabel') }}</span>
            <div class="edm-kcal-value">
              <strong>{{ dish.nutrition?.calories ?? 0 }}</strong>
              <span>{{ t('home.editorial.modal.caloriesUnit') }}</span>
            </div>
          </div>

          <dl class="edm-nutri-list">
            <div v-for="row in nutritionRows" :key="row.key" class="edm-nutri-row">
              <dt>{{ row.label }}</dt>
              <dd>{{ row.value }}</dd>
            </div>
          </dl>
        </div>

        <!-- Column 3: Warm Light Surface — Set Size & Quick Order -->
        <div class="edm-col edm-col-order">
          <h3 class="edm-order-title">{{ t('home.editorial.modal.orderHeading') }}</h3>
          <span class="edm-scale-label">{{ t('home.editorial.modal.scaleLabel') }}</span>

          <div class="edm-scale-group" role="group" :aria-label="t('home.editorial.modal.scaleLabel')">
            <button
              type="button"
              class="edm-scale-btn"
              :class="{ 'is-selected': selectedScale === '2p' }"
              :aria-pressed="selectedScale === '2p' ? 'true' : 'false'"
              data-testid="editorial-modal-scale-2p"
              @click="selectedScale = '2p'"
            >
              <span class="edm-scale-main">{{ t('home.editorial.modal.scale2p') }}</span>
              <span class="edm-scale-sub">{{ t('home.editorial.modal.scale2pSub') }}</span>
            </button>

            <button
              type="button"
              class="edm-scale-btn"
              :class="{ 'is-selected': selectedScale === '4p' }"
              :aria-pressed="selectedScale === '4p' ? 'true' : 'false'"
              data-testid="editorial-modal-scale-4p"
              @click="selectedScale = '4p'"
            >
              <span class="edm-scale-main">{{ t('home.editorial.modal.scale4p') }}</span>
              <span class="edm-scale-sub">{{ t('home.editorial.modal.scale4pSub') }}</span>
            </button>
          </div>

          <div class="edm-craft-box">
            <h4 class="edm-craft-title">{{ t('home.editorial.modal.craftTitle') }}</h4>
            <div class="edm-craft-items">
              <div v-for="(line, idx) in craftItems" :key="idx" class="edm-craft-row">
                <Check :size="16" :stroke-width="2.2" aria-hidden="true" />
                <span>{{ line }}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            class="edm-order-cta"
            data-testid="editorial-modal-order-btn"
            @click="triggerQuickOrder"
          >
            <span>{{ t('home.editorial.modal.orderVietQrCta') }}</span>
            <ArrowRight :size="18" :stroke-width="2.1" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { ArrowRight, Check, Clock, Sparkles, X } from 'lucide-vue-next';
import { resolveCulinarySlotImage } from '../../shared/data/culinaryShowcaseManifest.js';
import { useI18n } from '../../shared/i18n';

const props = defineProps({
  dish: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['close', 'select-set']);

const { locale, t } = useI18n();
const selectedScale = ref(props.dish?.quickSkuCode === 'HERO_STD_4P' ? '4p' : '2p');

const titleId = computed(() => `edm-title-${props.dish?.id || 'active'}`);

const dishImage = computed(() => (props.dish ? resolveCulinarySlotImage(props.dish) : ''));

const allergenLabels = computed(() => {
  const list = Array.isArray(props.dish?.allergens) ? props.dish.allergens : [];
  return list.map((code) => ({
    code,
    label: t(`home.editorial.modal.allergens.${code}`)
  }));
});

const nutritionRows = computed(() => {
  const n = props.dish?.nutrition || {};
  return [
    { key: 'protein', label: t('home.editorial.modal.proteinLabel'), value: `${n.protein_g ?? 0} g` },
    { key: 'fat', label: t('home.editorial.modal.fatLabel'), value: `${n.fat_g ?? 0} g` },
    { key: 'carbs', label: t('home.editorial.modal.carbsLabel'), value: `${n.carbs_g ?? 0} g` },
    { key: 'fiber', label: t('home.editorial.modal.fiberLabel'), value: `${n.fiber_g ?? 0} g` },
    { key: 'sodium', label: t('home.editorial.modal.sodiumLabel'), value: `${n.sodium_mg ?? 0} mg` }
  ];
});

const craftItems = computed(() => [
  t('home.editorial.modal.craftItem1'),
  t('home.editorial.modal.craftItem2'),
  t('home.editorial.modal.craftItem3')
]);

function field(item, key) {
  if (!item) return '';
  if (locale.value === 'en') {
    return item[`${key}_en`] || item[`${key}_vi`] || '';
  }
  return item[`${key}_vi`] || item[`${key}_en`] || '';
}

function closeModal() {
  emit('close');
}

function resolveTargetSku() {
  if (selectedScale.value === '4p') {
    return { skuCode: 'HERO_STD_4P', skuIndex: 1 };
  }
  if (props.dish?.quickSkuCode === 'HERO_GIFT_2P') {
    return { skuCode: 'HERO_GIFT_2P', skuIndex: 2 };
  }
  return { skuCode: 'HERO_STD_2P', skuIndex: 0 };
}

function triggerQuickOrder() {
  emit('select-set', resolveTargetSku());
  emit('close');
}

function onKeydown(event) {
  if (event.key === 'Escape' && props.dish) {
    closeModal();
  }
}

watch(
  () => props.dish,
  (nextDish) => {
    if (nextDish) {
      selectedScale.value = nextDish.quickSkuCode === 'HERO_STD_4P' ? '4p' : '2p';
    }
  }
);

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeydown);
  }
});

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', onKeydown);
  }
});
</script>

<style scoped>
.edm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 95;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(17, 38, 28, 0.62);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  overscroll-behavior: contain;
}

.edm-dialog {
  position: relative;
  width: min(1100px, 100%);
  max-height: min(88vh, 820px);
  overflow-y: auto;
  overscroll-behavior: contain;
  border-radius: var(--r-lg, 24px);
  background: var(--cream-card, #FFFDF8);
  border: 1px solid rgba(23, 54, 40, 0.14);
  box-shadow: 0 28px 68px rgba(17, 38, 28, 0.28);
  color: var(--ink-dark, #28251F);
}

@keyframes modalBackdropFade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes modalCardPop {
  from {
    opacity: 0;
    transform: translate3d(0, 12px, 0) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .edm-backdrop {
    animation: modalBackdropFade 0.22s ease both;
  }
  .edm-dialog {
    animation: modalCardPop 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
}

.edm-close {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 4;
  min-width: 44px;
  min-height: 44px;
  width: 44px;
  height: 44px;
  border-radius: var(--r-pill, 9999px);
  border: 1px solid var(--line, rgba(24, 32, 27, 0.12));
  background: var(--cream-card, #FFFDF8);
  color: var(--ink-dark, #28251F);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.16s ease, transform 0.16s ease;
}

.edm-close:hover {
  background: var(--sand, #EFE8DC);
}

.edm-close:focus-visible {
  outline: 2px solid var(--green-d, #087A4D);
  outline-offset: 2px;
}

.edm-grid {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr 1fr;
  min-height: 100%;
}

.edm-col {
  padding: 28px 26px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Column 1: Story & Dish Visual */
.edm-col-story {
  background: var(--cream-card, #FFFDF8);
}

.edm-origin {
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--green-d, #087A4D);
}

.edm-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: clamp(1.35rem, 2vw, 1.75rem);
  line-height: 1.2;
  color: var(--ink, #18201B);
  padding-right: 28px;
  text-wrap: balance;
}

.edm-plate-wrap {
  width: 176px;
  height: 176px;
  aspect-ratio: 1 / 1;
  margin: 2px auto 4px;
  border-radius: 50%;
  padding: 7px;
  background: var(--white, #FFFFFF);
  border: 2px solid var(--line-2, #EAE3D4);
  box-shadow: var(--shadow-md, 0 8px 24px rgba(44, 34, 22, 0.1));
  overflow: hidden;
  flex-shrink: 0;
}

.edm-plate-wrap.is-cutout {
  border: 0;
  padding: 0;
  background: transparent;
  box-shadow: none;
  overflow: visible;
}

.edm-plate-img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}

.edm-plate-wrap.is-cutout .edm-plate-img {
  border-radius: 0;
  object-fit: contain;
  filter: drop-shadow(0 14px 24px rgba(24, 32, 27, 0.22));
}

.edm-subhead {
  margin: 0 0 6px;
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  color: var(--ink, #18201B);
}

.edm-story-copy {
  margin: 0;
  font-size: var(--text-sm, 0.875rem);
  line-height: 1.6;
  color: var(--editorial-sage, #3E5247);
}

.edm-chef-box {
  padding: 12px 14px;
  border-radius: var(--r-md, 12px);
  background: var(--editorial-mint-soft, #E6F4EC);
  border: 1px solid rgba(8, 122, 77, 0.16);
}

.edm-chef-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  color: var(--editorial-forest, #173628);
  margin-bottom: 4px;
}

.edm-chef-label :deep(svg) {
  flex-shrink: 0;
  color: var(--editorial-emerald, #087A4D);
}

.edm-chef-copy {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--ink-dark, #28251F);
}

.edm-meta-row {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid var(--line-2, #EAE3D4);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.edm-meta-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.edm-meta-key {
  font-size: var(--text-xs, 0.75rem);
  font-weight: 600;
  color: var(--muted, #5A5344);
}

.edm-meta-val {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  color: var(--ink, #18201B);
  font-variant-numeric: tabular-nums;
}

.edm-meta-val :deep(svg) {
  flex-shrink: 0;
}

.edm-allergen-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.edm-allergen-chip {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: var(--r-pill, 9999px);
  background: var(--editorial-mint-soft, #E6F4EC);
  border: 1px solid rgba(23, 54, 40, 0.18);
  color: var(--editorial-forest, #173628);
  font-size: var(--text-xs, 0.75rem);
  font-weight: 600;
}

.edm-allergen-free {
  font-size: var(--text-xs, 0.75rem);
  font-weight: 600;
  color: var(--green-d, #087A4D);
}

/* Column 2: Forest Green #173628 Nutrition Panel */
.edm-col-nutrition {
  background: #173628;
  color: var(--text-on-dark, #FFFFFF);
}

.edm-nutri-title {
  margin: 0 0 4px;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: 1.25rem;
  color: var(--text-on-dark, #FFFFFF);
}

.edm-nutri-note {
  margin: 0;
  font-size: var(--text-xs, 0.75rem);
  color: var(--on-dark-muted, rgba(255, 255, 255, 0.72));
}

.edm-kcal-card {
  padding: 16px 18px;
  border-radius: var(--r-card, 16px);
  background: rgba(110, 231, 183, 0.1);
  border: 1px solid rgba(110, 231, 183, 0.24);
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.edm-kcal-label {
  font-size: var(--text-sm, 0.875rem);
  font-weight: 600;
  color: rgba(249, 247, 236, 0.9);
}

.edm-kcal-value {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  font-variant-numeric: tabular-nums;
}

.edm-kcal-value strong {
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: 2rem;
  line-height: 1;
  color: var(--text-on-dark, #FFFFFF);
}

.edm-kcal-value span {
  font-size: var(--text-sm, 0.875rem);
  font-weight: 600;
  color: var(--editorial-mint-glow, #6EE7B7);
}

.edm-nutri-list {
  margin: 0;
  display: flex;
  flex-direction: column;
}

.edm-nutri-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
  font-size: var(--text-sm, 0.875rem);
}

.edm-nutri-row:last-child {
  border-bottom: 0;
}

.edm-nutri-row dt {
  color: rgba(255, 255, 255, 0.84);
  font-weight: 500;
}

.edm-nutri-row dd {
  margin: 0;
  font-weight: 700;
  color: var(--text-on-dark, #FFFFFF);
  font-variant-numeric: tabular-nums;
}

/* Column 3: Quick Order Scale & Action */
.edm-col-order {
  background: var(--cream, #F9F7EC);
}

.edm-order-title {
  margin: 0;
  font-family: var(--font-display, 'Fraunces', Georgia, serif);
  font-size: 1.25rem;
  color: var(--ink, #18201B);
  padding-right: 36px;
  text-wrap: balance;
}

.edm-scale-label {
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--editorial-sage, #3E5247);
}

.edm-scale-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.edm-scale-btn {
  min-height: 56px;
  padding: 12px 14px;
  border-radius: var(--r-md, 12px);
  border: 1.5px solid var(--line, rgba(24, 32, 27, 0.12));
  background: var(--cream-card, #FFFDF8);
  color: var(--ink, #18201B);
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 3px;
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;
}

.edm-scale-btn:hover {
  border-color: var(--green-d, #087A4D);
}

.edm-scale-btn.is-selected {
  border-color: var(--green-d, #087A4D);
  background: var(--green-tint, #F1F9F4);
}

.edm-scale-btn:focus-visible {
  outline: 2px solid var(--green-d, #087A4D);
  outline-offset: 2px;
}

.edm-scale-main {
  font-size: var(--text-sm, 0.875rem);
  font-weight: 700;
  color: var(--ink, #18201B);
}

.edm-scale-sub {
  font-size: var(--text-xs, 0.75rem);
  color: var(--muted, #5A5344);
}

.edm-craft-box {
  padding: 14px;
  border-radius: var(--r-md, 12px);
  background: var(--cream-card, #FFFDF8);
  border: 1px solid var(--line-2, #EAE3D4);
}

.edm-craft-title {
  margin: 0 0 10px;
  font-size: var(--text-xs, 0.75rem);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--editorial-pine, #234F3A);
}

.edm-craft-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.edm-craft-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 0.8125rem;
  line-height: 1.45;
  color: var(--ink-dark, #28251F);
}

.edm-craft-row :deep(svg) {
  flex-shrink: 0;
  margin-top: 2px;
  color: var(--green-d, #087A4D);
}

.edm-order-cta {
  margin-top: auto;
  min-height: 48px;
  padding: 12px 18px;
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
  transition: background-color 0.16s ease, transform 0.16s ease;
}

.edm-order-cta :deep(svg) {
  flex-shrink: 0;
}

.edm-order-cta:hover {
  background: var(--green-dd, #065F3C);
}

.edm-order-cta:focus-visible {
  outline: 2px solid var(--ink, #18201B);
  outline-offset: 2px;
}

@media (max-width: 920px) {
  .edm-grid {
    grid-template-columns: 1fr;
  }
  .edm-order-title {
    padding-right: 0;
  }
}

@media (max-width: 640px) {
  .edm-backdrop {
    align-items: flex-end;
    padding: 0;
  }
  .edm-dialog {
    width: 100%;
    max-height: 90vh;
    border-radius: var(--r-lg, 24px) var(--r-lg, 24px) 0 0;
  }
  .edm-col {
    padding: 22px 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .edm-backdrop,
  .edm-dialog,
  .edm-close,
  .edm-scale-btn,
  .edm-order-cta {
    transition: none;
    animation: none;
  }
}
</style>
