<template>
  <section
    ref="sectionRef"
    class="flood-section"
    :class="`is-theme-${activePart.theme}`"
    id="triet-ly-mam-com"
    aria-labelledby="philosophy-heading"
    :style="floodBaseStyle"
  >
    <!-- Làn sóng tràn màu GPU khi chuyển giữa 5 vị mâm cơm -->
    <span
      v-if="waveState.active"
      class="flood-wave-disc"
      aria-hidden="true"
      :style="waveStyle"
    ></span>

    <div class="wrap flood-wrap">
      <!-- Đầu chương ngắn gọn -->
      <header class="flood-head">
        <p class="flood-eyebrow">{{ t('home.philosophy.eyebrow') }}</p>
        <h2 id="philosophy-heading" class="flood-title font-display">
          {{ t('home.philosophy.title') }}
        </h2>
      </header>

      <!-- Sân khấu trung tâm toàn màn hình -->
      <div class="flood-center-grid">
        <div class="flood-stage-box">
          <!-- Quầng sáng radial dịu phía sau món ăn để 5 nền Figma tỏa sáng sạch sẽ -->
          <div class="flood-stage-glow" aria-hidden="true"></div>

          <FiveFlavorFlood3D
            v-if="enable3D && !webglFallback"
            :model-value="activeIndex"
            :flavors="trayVessels"
            :scroll-progress="floodScrollProgress"
            @fallback="webglFallback = true"
          />
          <div v-else class="flood-static-stage">
            <img
              :src="activeVessel.image"
              :alt="activePart.roleTitle"
              width="404"
              height="306"
              class="static-dish-cutout"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>

        <!-- Khối kể chuyện cô đọng (tối đa 2 câu + 1 món thật + 1 gói xốt) -->
        <div
          :id="`panel-${activePart.id}`"
          role="tabpanel"
          :aria-labelledby="`tab-${activePart.id}`"
          tabindex="0"
          class="flood-panel"
        >
          <Transition name="flavor-fade" mode="out-in" @enter="onFlavorEnter">
            <div :key="activePart.id" class="flavor-story-card">
              <span class="flavor-step-tag flavor-stagger num">{{ activePart.num }} / 05 · {{ activePart.shortLabel }}</span>
              <h3 class="flavor-role-title flavor-stagger font-display">{{ activePart.roleTitle }}</h3>
              <p class="flavor-role-copy flavor-stagger">{{ activePart.roleCopy }}</p>

              <div class="flavor-dish-plaque flavor-stagger">
                <div class="plaque-top">
                  <b class="plaque-dish-name">{{ activePart.dishTitle }}</b>
                  <span class="plaque-meta num">
                    {{ activePart.originLabel }} · {{ activePart.featuredDish.nutrition_per_serving.calories }} kcal
                  </span>
                </div>
                <p v-if="activePart.sauceLine" class="plaque-sauce">
                  <Sparkles :size="15" :stroke-width="2" aria-hidden="true" />
                  <span>{{ activePart.sauceLine }}</span>
                </p>
              </div>
            </div>
          </Transition>
        </div>
      </div>

      <!-- Bộ chuyển 5 vị màu tràn nền chuẩn ARIA tablist -->
      <div class="flood-switcher-dock">
        <div
          ref="tablistRef"
          class="flood-tablist"
          :class="{ 'has-floating-pill': pillStyle.ready }"
          role="tablist"
          :aria-label="t('home.philosophy.tablistAria')"
        >
          <span
            v-if="pillStyle.ready"
            class="flood-active-pill"
            :style="pillTransformStyle"
            aria-hidden="true"
          ></span>
          <button
            v-for="(part, idx) in trayParts"
            :id="`tab-${part.id}`"
            :key="part.id"
            type="button"
            role="tab"
            class="flood-tab-pill"
            :class="{ 'is-selected': activeIndex === idx }"
            :aria-selected="activeIndex === idx ? 'true' : 'false'"
            :tabindex="activeIndex === idx ? 0 : -1"
            @click="selectTab(idx, $event)"
            @keydown="onTabKeydown($event, idx)"
          >
            <span class="swatch-dot" :style="{ backgroundColor: part.swatchHex }" aria-hidden="true"></span>
            <span class="tab-num num">{{ part.num }}</span>
            <span class="tab-name">{{ part.tabTitle }}</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { Sparkles } from 'lucide-vue-next';
import { DISHES, SAUCES } from '../../shared/data/catalog';
import { cutoutImg } from '../../shared/utils/assets';
import { canUseWebGL } from '../../shared/3d/sceneCore.js';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { FIGMA_WARM_HEX } from '../../shared/3d/warmMaterials';
import { setHomeChapterTheme, useObserveChapterTheme } from '../../composables/useHomeChapterTheme';
import { useI18n } from '../../shared/i18n';

const { t, dishName, sauceDisplayName } = useI18n();

const FiveFlavorFlood3D = defineAsyncComponent(() => import('./FiveFlavorFlood3D.vue'));

const sectionRef = ref(null);
const tablistRef = ref(null);
const activeIndex = ref(0);
const enable3D = ref(false);
const webglFallback = ref(false);
const floodScrollProgress = ref(0.5);
const allowMotion = ref(false);
let gsapModule = null;

const pillStyle = ref({ ready: false, x: 0, y: 0, w: 0, h: 0 });
const activePillStyle = computed(() => ({
  transform: `translate3d(${pillStyle.value.x}px, ${pillStyle.value.y}px, 0)`,
  width: `${pillStyle.value.w}px`,
  height: `${pillStyle.value.h}px`,
}));
const pillTransformStyle = activePillStyle;

function measureActivePill() {
  if (!allowMotion.value || !tablistRef.value) {
    pillStyle.value = { ready: false, x: 0, y: 0, w: 0, h: 0 };
    return;
  }
  const btn = tablistRef.value.querySelectorAll('[role="tab"]')?.[activeIndex.value];
  if (!btn || !btn.offsetWidth || !btn.offsetHeight) return;
  pillStyle.value = {
    ready: true,
    x: btn.offsetLeft,
    y: btn.offsetTop,
    w: btn.offsetWidth,
    h: btn.offsetHeight,
  };
}

function onFlavorEnter(el) {
  if (!allowMotion.value || !gsapModule || !el) return;
  const targets = el.querySelectorAll('.flavor-stagger');
  if (!targets.length) return;
  gsapModule.fromTo(
    targets,
    { y: 16, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.35, stagger: 0.055, ease: 'power3.out', clearProps: 'transform,opacity' },
  );
}

const waveState = ref({
  active: false,
  color: FIGMA_WARM_HEX.carrot,
  x: 50,
  y: 78,
});
let waveTimer = null;

const trayVessels = [
  { id: 'protein', image: cutoutImg('dish-dam-kho.webp'), rimHex: 0xF89122 },
  { id: 'veg', image: cutoutImg('dish-rau-xao.webp'), rimHex: 0xF9F7EC },
  { id: 'soup', image: cutoutImg('dish-canh-bi-do.webp'), rimHex: 0xF9F7EC },
  { id: 'carb', image: cutoutImg('dish-com-st25.webp'), rimHex: 0xF89122 },
  { id: 'dessert', image: cutoutImg('dish-vai-thieu.webp'), rimHex: 0xF25A29 },
];

const trayParts = computed(() => [
  {
    id: 'protein',
    num: '01',
    shortLabel: t('home.philosophy.parts.protein.shortLabel'),
    tabTitle: t('home.philosophy.parts.protein.tabTitle'),
    theme: 'carrot',
    bgHex: FIGMA_WARM_HEX.carrot,
    swatchHex: FIGMA_WARM_HEX.carrot,
    roleTitle: t('home.philosophy.parts.protein.roleTitle'),
    roleCopy: t('home.philosophy.parts.protein.roleCopy'),
    featuredDish: DISHES['D-PRT-001'],
    dishTitle: t('home.philosophy.parts.protein.dishTitle'),
    originLabel: t('home.philosophy.parts.protein.originLabel'),
    sauceLine: `${sauceDisplayName(SAUCES['XOT-01'])} (${SAUCES['XOT-01'].grams}g)`,
  },
  {
    id: 'veg',
    num: '02',
    shortLabel: t('home.philosophy.parts.veg.shortLabel'),
    tabTitle: t('home.philosophy.parts.veg.tabTitle'),
    theme: 'green',
    bgHex: FIGMA_WARM_HEX.green,
    swatchHex: FIGMA_WARM_HEX.green,
    roleTitle: t('home.philosophy.parts.veg.roleTitle'),
    roleCopy: t('home.philosophy.parts.veg.roleCopy'),
    featuredDish: DISHES['D-VEG-001'],
    dishTitle: t('home.philosophy.parts.veg.dishTitle'),
    originLabel: t('home.philosophy.parts.veg.originLabel'),
    sauceLine: t('home.philosophy.parts.veg.sauceLine'),
  },
  {
    id: 'soup',
    num: '03',
    shortLabel: t('home.philosophy.parts.soup.shortLabel'),
    tabTitle: t('home.philosophy.parts.soup.tabTitle'),
    theme: 'orange',
    bgHex: FIGMA_WARM_HEX.orange,
    swatchHex: FIGMA_WARM_HEX.orange,
    roleTitle: t('home.philosophy.parts.soup.roleTitle'),
    roleCopy: t('home.philosophy.parts.soup.roleCopy'),
    featuredDish: DISHES['D-SUP-001'],
    dishTitle: t('home.philosophy.parts.soup.dishTitle'),
    originLabel: t('home.philosophy.parts.soup.originLabel'),
    sauceLine: t('home.philosophy.parts.soup.sauceLine'),
  },
  {
    id: 'carb',
    num: '04',
    shortLabel: t('home.philosophy.parts.carb.shortLabel'),
    tabTitle: t('home.philosophy.parts.carb.tabTitle'),
    theme: 'brown',
    bgHex: FIGMA_WARM_HEX.brown,
    swatchHex: FIGMA_WARM_HEX.brown,
    roleTitle: t('home.philosophy.parts.carb.roleTitle'),
    roleCopy: t('home.philosophy.parts.carb.roleCopy'),
    featuredDish: DISHES['D-CRB-001'],
    dishTitle: dishName(DISHES['D-CRB-001']),
    originLabel: t('home.philosophy.parts.carb.originLabel'),
    sauceLine: t('home.philosophy.parts.carb.sauceLine'),
  },
  {
    id: 'dessert',
    num: '05',
    shortLabel: t('home.philosophy.parts.dessert.shortLabel'),
    tabTitle: t('home.philosophy.parts.dessert.tabTitle'),
    theme: 'cream',
    bgHex: FIGMA_WARM_HEX.cream,
    swatchHex: FIGMA_WARM_HEX.cream,
    roleTitle: t('home.philosophy.parts.dessert.roleTitle'),
    roleCopy: t('home.philosophy.parts.dessert.roleCopy'),
    featuredDish: DISHES['D-DST-003'],
    dishTitle: dishName(DISHES['D-DST-003']),
    originLabel: t('home.philosophy.parts.dessert.originLabel'),
    sauceLine: t('home.philosophy.parts.dessert.sauceLine'),
  },
]);

const activePart = computed(() => trayParts.value[activeIndex.value] || trayParts.value[0]);
const activeVessel = computed(() => trayVessels[activeIndex.value] || trayVessels[0]);

const floodBaseStyle = computed(() => ({
  '--flood-bg': activePart.value.bgHex,
}));

const waveStyle = computed(() => ({
  backgroundColor: waveState.value.color,
  left: `${waveState.value.x}%`,
  top: `${waveState.value.y}%`,
}));

function triggerColorWave(nextPart, event) {
  if (typeof window === 'undefined' || !sectionRef.value) return;
  const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  if (reduced) return;

  const secRect = sectionRef.value.getBoundingClientRect();
  let xPct = 50;
  let yPct = 82;
  if (event?.currentTarget && secRect.width && secRect.height) {
    const btnRect = event.currentTarget.getBoundingClientRect();
    xPct = ((btnRect.left + btnRect.width * 0.5 - secRect.left) / secRect.width) * 100;
    yPct = ((btnRect.top + btnRect.height * 0.5 - secRect.top) / secRect.height) * 100;
  }

  if (waveTimer) window.clearTimeout(waveTimer);
  waveState.value = { active: false, color: nextPart.bgHex, x: xPct, y: yPct };
  requestAnimationFrame(() => {
    waveState.value = { active: true, color: nextPart.bgHex, x: xPct, y: yPct };
    waveTimer = window.setTimeout(() => {
      waveState.value.active = false;
    }, 640);
  });
}

const { isHeaderZoneActive } = useObserveChapterTheme(
  sectionRef,
  () => activePart.value.theme,
  'philosophy',
);

function selectTab(idx, event = null) {
  if (idx === activeIndex.value) return;
  const parts = trayParts.value;
  const nextPart = parts[idx] || parts[0];
  if (!nextPart) return;
  triggerColorWave(nextPart, event);
  activeIndex.value = idx;
  if (isHeaderZoneActive.value) {
    setHomeChapterTheme(nextPart.theme, 'philosophy');
  }
  void nextTick(() => {
    measureActivePill();
    const tabs = tablistRef.value?.querySelectorAll('[role="tab"]');
    tabs?.[idx]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  });
}

function onTabKeydown(event, idx) {
  const len = trayParts.value.length;
  if (!len) return;
  let nextIdx = null;
  if (event.key === 'ArrowRight') nextIdx = (idx + 1) % len;
  else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + len) % len;
  else if (event.key === 'Home') nextIdx = 0;
  else if (event.key === 'End') nextIdx = len - 1;

  if (nextIdx === null) return;
  event.preventDefault();
  selectTab(nextIdx);
  const tabs = tablistRef.value?.querySelectorAll('[role="tab"]');
  tabs?.[nextIdx]?.focus?.();
}

let scrollCleanup = null;
let tabResizeObserver = null;

onMounted(async () => {
  const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  allowMotion.value = !reduced && !isZaloMiniApp();
  enable3D.value = canUseWebGL();

  if (allowMotion.value && tablistRef.value) {
    void nextTick(measureActivePill);
    if (typeof ResizeObserver !== 'undefined') {
      tabResizeObserver = new ResizeObserver(measureActivePill);
      tabResizeObserver.observe(tablistRef.value);
    }
  }

  if (!enable3D.value || !sectionRef.value) return;

  try {
    const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]);
    gsapModule = gsap;
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      trigger: sectionRef.value,
      start: 'top bottom',
      end: 'bottom top',
      scrub: true,
      onUpdate: (self) => {
        floodScrollProgress.value = self.progress;
      },
    });
    scrollCleanup = () => st.kill();
  } catch {
    floodScrollProgress.value = 0.5;
  }
});

onBeforeUnmount(() => {
  if (waveTimer) window.clearTimeout(waveTimer);
  tabResizeObserver?.disconnect?.();
  scrollCleanup?.();
});
</script>

<style scoped>
.flood-section {
  position: relative;
  overflow: hidden;
  min-height: 100svh;
  background-color: var(--flood-bg, #F25A29);
  color: var(--warm-ink, #18201B);
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(36px, 5vw, 68px) 0;
  transition: background-color 0.55s cubic-bezier(0.22, 1, 0.36, 1), color 0.35s ease;
  border-bottom: 1px solid rgba(24, 32, 27, 0.14);
}

/* Làn sóng tràn màu chạy thuần GPU qua transform: scale() */
.flood-wave-disc {
  position: absolute;
  width: 140vmax;
  height: 140vmax;
  border-radius: 50%;
  pointer-events: none;
  z-index: 0;
  transform: translate3d(-50%, -50%, 0) scale(0.02);
  opacity: 0.92;
  animation: floodExpand 0.62s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

@keyframes floodExpand {
  0% {
    transform: translate3d(-50%, -50%, 0) scale(0.02);
    opacity: 0.95;
  }
  100% {
    transform: translate3d(-50%, -50%, 0) scale(1.65);
    opacity: 0;
  }
}

.flood-stage-box {
  position: relative;
  overflow: hidden;
  min-width: 0;
}

.flood-stage-glow {
  position: absolute;
  inset: 50% auto auto 50%;
  width: min(88%, 480px);
  aspect-ratio: 1 / 1;
  transform: translate3d(-50%, -50%, 0);
  border-radius: 50%;
  background: radial-gradient(
    circle at center,
    rgba(249, 247, 236, 0.3) 0%,
    rgba(249, 247, 236, 0.08) 48%,
    rgba(249, 247, 236, 0) 74%
  );
  pointer-events: none;
  z-index: 0;
}

.flood-wrap {
  position: relative;
  z-index: 2;
  display: grid;
  gap: clamp(20px, 3vw, 32px);
  min-width: 0;
  max-width: 100%;
}

.flood-head {
  text-align: center;
  display: grid;
  gap: 8px;
  justify-items: center;
  min-width: 0;
  max-width: 100%;
}

.flood-eyebrow {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.09em;
  margin: 0;
}

.flood-title {
  font-size: var(--text-h2);
  font-weight: 500;
  line-height: 1.2;
  margin: 0;
  text-wrap: balance;
}

.flood-center-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: clamp(20px, 3.8vw, 48px);
  align-items: center;
}

.flood-static-stage {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  padding: 20px 0;
}

.static-dish-cutout {
  width: min(78%, 320px);
  height: auto;
  display: block;
  filter: drop-shadow(0 18px 28px rgba(24, 32, 27, 0.28));
}

.flood-panel {
  min-width: 0;
}

.flood-panel:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 4px;
  border-radius: 16px;
}

.flavor-story-card {
  display: grid;
  gap: 14px;
}

.flavor-step-tag {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.08em;
  background: var(--warm-ink, #18201B);
  color: var(--warm-cream, #F9F7EC);
}

.flavor-role-title {
  font-size: clamp(1.5rem, 2.5vw, 2.2rem);
  font-weight: 500;
  line-height: 1.24;
  letter-spacing: -0.012em;
  margin: 0;
  text-wrap: balance;
}

.flavor-role-copy {
  font-size: var(--text-lead);
  font-weight: 450;
  line-height: 1.66;
  margin: 0;
  max-width: 44ch;
  text-wrap: pretty;
}

/* Thẻ món & xốt luôn khóa độ tương phản >= 9.3:1 trên mọi màu tràn nền */
.flavor-dish-plaque {
  border-radius: var(--r-card, 16px);
  padding: 16px 18px;
  background: var(--warm-ink, #18201B);
  color: var(--warm-cream, #F9F7EC);
  display: grid;
  gap: 10px;
  box-shadow: 0 14px 32px rgba(24, 32, 27, 0.2);
}

.plaque-top {
  display: grid;
  gap: 4px;
}

.plaque-dish-name {
  font-size: var(--text-body);
  font-weight: 600;
  line-height: 1.38;
  color: var(--warm-cream, #F9F7EC);
}

.plaque-meta {
  font-size: var(--text-micro);
  font-weight: 600;
  color: var(--warm-orange, #F89122);
}

.plaque-sauce {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding-top: 10px;
  border-top: 1px solid rgba(249, 247, 236, 0.18);
  font-size: var(--text-meta);
  font-weight: 600;
  color: var(--warm-cream, #F9F7EC);
}

.plaque-sauce :deep(svg) {
  color: var(--warm-orange, #F89122);
  flex-shrink: 0;
  display: block;
}

/* Quy tắc màu chữ chuẩn WCAG theo từng nền Figma */
.flood-section.is-theme-carrot .flood-eyebrow,
.flood-section.is-theme-green .flood-eyebrow {
  color: var(--warm-cream, #F9F7EC);
  background: rgba(24, 32, 27, 0.34);
  padding: 5px 14px;
  border-radius: 999px;
}
.flood-section.is-theme-carrot .flood-title,
.flood-section.is-theme-carrot .flavor-role-title,
.flood-section.is-theme-carrot .flavor-role-copy,
.flood-section.is-theme-green .flood-title,
.flood-section.is-theme-green .flavor-role-title,
.flood-section.is-theme-green .flavor-role-copy {
  color: var(--warm-ink, #18201B);
}
.flood-section.is-theme-carrot .flavor-dish-plaque,
.flood-section.is-theme-green .flavor-dish-plaque {
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
}
.flood-section.is-theme-carrot .plaque-dish-name,
.flood-section.is-theme-carrot .plaque-sauce,
.flood-section.is-theme-green .plaque-dish-name,
.flood-section.is-theme-green .plaque-sauce {
  color: var(--warm-ink, #18201B);
}
.flood-section.is-theme-carrot .plaque-meta,
.flood-section.is-theme-green .plaque-meta {
  color: var(--warm-brown, #543F18);
}
.flood-section.is-theme-carrot .plaque-sauce,
.flood-section.is-theme-green .plaque-sauce {
  border-top-color: rgba(24, 32, 27, 0.14);
}
.flood-section.is-theme-carrot .plaque-sauce :deep(svg),
.flood-section.is-theme-green .plaque-sauce :deep(svg) {
  color: var(--warm-carrot, #F25A29);
}

.flood-section.is-theme-orange .flood-eyebrow,
.flood-section.is-theme-orange .flood-title,
.flood-section.is-theme-orange .flavor-role-title,
.flood-section.is-theme-orange .flavor-role-copy {
  color: var(--warm-ink, #18201B);
}

.flood-section.is-theme-brown {
  color: var(--warm-cream, #F9F7EC);
}
.flood-section.is-theme-brown .flood-stage-glow {
  background: radial-gradient(
    circle at center,
    rgba(248, 145, 34, 0.24) 0%,
    rgba(248, 145, 34, 0.06) 50%,
    rgba(84, 63, 24, 0) 76%
  );
}
.flood-section.is-theme-brown .flood-eyebrow {
  color: var(--warm-orange, #F89122);
}
.flood-section.is-theme-brown .flood-title,
.flood-section.is-theme-brown .flavor-role-title,
.flood-section.is-theme-brown .flavor-role-copy {
  color: var(--warm-cream, #F9F7EC);
}
.flood-section.is-theme-brown .flavor-step-tag {
  background: var(--warm-orange, #F89122);
  color: var(--warm-ink, #18201B);
}
.flood-section.is-theme-brown .flavor-dish-plaque {
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
}
.flood-section.is-theme-brown .plaque-dish-name,
.flood-section.is-theme-brown .plaque-sauce {
  color: var(--warm-ink, #18201B);
}
.flood-section.is-theme-brown .plaque-meta {
  color: var(--warm-brown, #543F18);
}
.flood-section.is-theme-brown .plaque-sauce {
  border-top-color: rgba(24, 32, 27, 0.16);
}

.flood-section.is-theme-cream .flood-stage-glow {
  background: radial-gradient(
    circle at center,
    rgba(248, 145, 34, 0.2) 0%,
    rgba(248, 145, 34, 0.05) 52%,
    rgba(249, 247, 236, 0) 76%
  );
}
.flood-section.is-theme-cream .flood-eyebrow {
  color: var(--warm-brown, #543F18);
}
.flood-section.is-theme-cream .flood-title,
.flood-section.is-theme-cream .flavor-role-title {
  color: var(--warm-ink, #18201B);
}
.flood-section.is-theme-cream .flavor-role-copy {
  color: var(--warm-brown, #543F18);
}

/* Bộ chuyển 5 nút màu tròn/pill dưới đáy sân khấu */
.flood-switcher-dock {
  display: flex;
  justify-content: center;
  min-width: 0;
  max-width: 100%;
}

.flood-tablist {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  padding: 8px;
  border-radius: 999px;
  background: rgba(24, 32, 27, 0.9);
  border: 1px solid rgba(249, 247, 236, 0.18);
  box-shadow: 0 12px 32px rgba(24, 32, 27, 0.24);
  max-width: 100%;
  min-width: 0;
}

.flood-active-pill {
  position: absolute;
  top: 0;
  left: 0;
  border-radius: 999px;
  background: var(--warm-cream, #F9F7EC);
  box-shadow: 0 6px 16px rgba(24, 32, 27, 0.16);
  pointer-events: none;
  z-index: 0;
  transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), width 0.34s cubic-bezier(0.22, 1, 0.36, 1);
}

.flood-tab-pill {
  position: relative;
  z-index: 1;
  min-height: 44px;
  padding: 0 16px 0 10px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--warm-cream, #F9F7EC);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--text-meta);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease, transform 0.18s ease;
}

.flood-tab-pill:hover {
  background: rgba(249, 247, 236, 0.12);
}

.flood-tab-pill.is-selected {
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
  transform: translate3d(0, -1px, 0);
}

.flood-tablist.has-floating-pill .flood-tab-pill.is-selected {
  background: transparent;
  transform: none;
}

.swatch-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid rgba(249, 247, 236, 0.85);
  flex-shrink: 0;
}

.flood-tab-pill.is-selected .swatch-dot {
  border-color: var(--warm-ink, #18201B);
}

.tab-num {
  font-size: var(--text-micro);
  font-weight: 700;
  opacity: 0.78;
}

.flavor-fade-enter-active,
.flavor-fade-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}
.flavor-fade-enter-from,
.flavor-fade-leave-to {
  opacity: 0;
  transform: translate3d(0, 8px, 0);
}

@media (max-width: 960px) {
  .flood-section {
    min-height: auto;
    padding: 40px 0 88px;
  }
  .flood-center-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }
  .flood-tablist {
    border-radius: 20px;
    width: 100%;
    justify-content: flex-start;
    overflow-x: auto;
    flex-wrap: nowrap;
    scrollbar-width: none;
  }
  .flood-tablist::-webkit-scrollbar {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .flood-section,
  .flood-tab-pill,
  .flavor-fade-enter-active,
  .flavor-fade-leave-active {
    transition: none;
  }
  .flood-wave-disc,
  .flood-active-pill {
    display: none;
  }
  .flood-tab-pill.is-selected {
    transform: none;
  }
}
</style>
