<template>
  <section ref="sectionRef" class="box-band-warm" id="ben-trong" aria-labelledby="box-heading">
    <div class="box-warm-halo" aria-hidden="true"></div>
    <div class="wrap box-wrap">
      <div class="box-grid-layout">
        <!-- Cột Trái >= 60%: Thùng bảo ôn Mova Fresh 3D tương tác trên nền Cream với bóng đổ ShadowMaterial -->
        <div class="box-stage-col">
          <div v-if="enable3D && !webglFallback" class="webgl-open-stage">
            <MovaBoxWebGL
              :open-progress="resolvedOpenProgress"
              :manual-open="effectiveOpen"
              :active-layer="highlightedLayer"
              @fallback="webglFallback = true"
            />

            <div class="box-control-bar">
              <span class="temp-pill num">
                <Snowflake :size="14" aria-hidden="true" />
                <span>0°C – 4°C</span>
              </span>

              <button
                type="button"
                class="box-toggle-btn"
                :aria-pressed="effectiveOpen ? 'true' : 'false'"
                @click="toggleBoxOpen"
              >
                {{ effectiveOpen ? t('home.box.closeBtn') : t('home.box.openBtn') }}
              </button>

              <span class="drag-whisper">{{ t('home.box.dragWhisper') }}</span>
            </div>
          </div>

          <MovaBox3D v-else />
        </div>

        <!-- Cột Phải: 4 tầng bên trong hộp — tương tác 2 chiều -->
        <div class="box-narrative">
          <p class="box-index">{{ t('home.box.eyebrow') }}</p>
          <h2 id="box-heading" class="box-title font-display">
            {{ t('home.box.title') }}
          </h2>
          <p class="box-lead">
            {{ t('home.box.lead') }}
          </p>

          <ul class="box-layers-list" :aria-label="t('home.box.layersAria')">
            <li
              v-for="(item, idx) in boxLayers"
              :key="item.id"
              class="layer-row"
              :class="{ 'is-highlighted': highlightedLayer === idx }"
              tabindex="0"
              @mouseenter="onLayerEnter(idx)"
              @mouseleave="onLayerLeave"
              @focus="onLayerEnter(idx)"
              @blur="onLayerLeave"
              @click="onLayerClick(idx)"
              @keydown.enter.prevent="onLayerClick(idx)"
            >
              <span class="layer-ico" aria-hidden="true">
                <component :is="item.icon" :size="18" :stroke-width="1.8" />
              </span>
              <div>
                <b>{{ item.title }}</b>
                <p>{{ item.desc }}</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue';
import { Leaf, Snowflake, Sparkles, UtensilsCrossed } from 'lucide-vue-next';
import { canUseWebGL } from '../../shared/3d/sceneCore.js';
import { useObserveChapterTheme } from '../../composables/useHomeChapterTheme';
import { useI18n } from '../../shared/i18n';
import MovaBox3D from './MovaBox3D.vue';

const { t } = useI18n();
const MovaBoxWebGL = defineAsyncComponent(() => import('./MovaBoxWebGL.vue'));

const LAYER_ICONS = {
  protein: UtensilsCrossed,
  produce: Leaf,
  sauce: Sparkles,
  gel: Snowflake
};

const boxLayers = computed(() => {
  const list = t('home.box.layers');
  return Array.isArray(list) ? list.map((item) => ({ ...item, icon: LAYER_ICONS[item.id] || UtensilsCrossed })) : [];
});

const sectionRef = ref(null);
useObserveChapterTheme(sectionRef, 'cream', 'box');
const enable3D = ref(false);
const webglFallback = ref(false);
const boxProgress = ref(0.56);
const autoExpanded = ref(false);
const manualOpenOverride = ref(null);
const highlightedLayer = ref(null);
const pinnedLayer = ref(null);

const effectiveOpen = computed(() => {
  if (manualOpenOverride.value !== null) return manualOpenOverride.value;
  return autoExpanded.value || boxProgress.value >= 0.45;
});

const resolvedOpenProgress = computed(() => {
  if (manualOpenOverride.value === false && highlightedLayer.value === null) return 0;
  return effectiveOpen.value ? 1 : boxProgress.value;
});

function toggleBoxOpen() {
  const next = !effectiveOpen.value;
  manualOpenOverride.value = next;
  if (!next) {
    pinnedLayer.value = null;
    highlightedLayer.value = null;
  }
}

function onLayerEnter(idx) {
  highlightedLayer.value = idx;
}

function onLayerLeave() {
  highlightedLayer.value = pinnedLayer.value;
}

function onLayerClick(idx) {
  if (pinnedLayer.value === idx) {
    pinnedLayer.value = null;
    highlightedLayer.value = null;
  } else {
    pinnedLayer.value = idx;
    highlightedLayer.value = idx;
    manualOpenOverride.value = true;
  }
}

let scrollCleanup = null;
let autoOpenObserver = null;

onMounted(async () => {
  enable3D.value = canUseWebGL();

  if (!enable3D.value || !sectionRef.value) return;

  if (typeof IntersectionObserver !== 'undefined') {
    autoOpenObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && manualOpenOverride.value === null) {
          autoExpanded.value = true;
        }
      },
      { threshold: 0.14 },
    );
    autoOpenObserver.observe(sectionRef.value);
  } else {
    autoExpanded.value = true;
  }

  try {
    const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]);
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      trigger: sectionRef.value,
      start: 'top 88%',
      end: 'center 42%',
      scrub: true,
      onEnter: () => {
        if (manualOpenOverride.value === null) autoExpanded.value = true;
      },
      onUpdate: (self) => {
        boxProgress.value = Math.max(0.45, self.progress);
        if (self.progress >= 0.12 && manualOpenOverride.value === null) {
          autoExpanded.value = true;
        }
      },
    });
    scrollCleanup = () => st.kill();
  } catch {
    autoExpanded.value = true;
    boxProgress.value = 0.92;
  }
});

onBeforeUnmount(() => {
  scrollCleanup?.();
  autoOpenObserver?.disconnect();
});
</script>

<style scoped>
.box-band-warm {
  position: relative;
  overflow: hidden;
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
  padding: clamp(48px, 7vw, 100px) 0;
  border-bottom: 1px solid var(--warm-hairline, rgba(24, 32, 27, 0.14));
}

.box-warm-halo {
  position: absolute;
  inset: 8% auto auto 4%;
  width: min(62vw, 680px);
  aspect-ratio: 1 / 1;
  border-radius: 50%;
  background: radial-gradient(
    circle at center,
    rgba(11, 156, 99, 0.16) 0%,
    rgba(52, 211, 153, 0.06) 45%,
    rgba(249, 247, 236, 0) 72%
  );
  pointer-events: none;
}

.box-wrap {
  position: relative;
  z-index: 1;
}

.box-grid-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 0.96fr);
  gap: clamp(28px, 4.5vw, 56px);
  align-items: center;
}

.box-stage-col {
  min-width: 0;
}

.webgl-open-stage {
  display: grid;
  gap: 14px;
}

.box-control-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
}

.temp-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 12px;
  border-radius: 999px;
  background: var(--green-d, #087A4D);
  color: var(--text-on-primary, #FFFFFF);
  font-size: var(--text-micro);
  font-weight: 700;
}

.temp-pill :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.box-toggle-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 0 20px;
  border-radius: 999px;
  border: 1.5px solid var(--editorial-forest, #173628);
  background: var(--editorial-forest, #173628);
  color: var(--warm-cream, #F9F7EC);
  font-size: var(--text-meta);
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}

.box-toggle-btn[aria-pressed='true'],
.box-toggle-btn:hover {
  background: var(--editorial-emerald, #087A4D);
  border-color: var(--editorial-emerald, #087A4D);
  color: var(--warm-cream, #F9F7EC);
}

.drag-whisper {
  font-size: var(--text-meta);
  font-weight: 600;
  color: var(--editorial-sage, #3E5247);
}

.box-narrative {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.box-index {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--editorial-emerald, #087A4D);
  margin: 0 0 10px;
}

.box-title {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  color: var(--warm-ink, #18201B);
  margin: 0 0 14px;
  text-wrap: balance;
}

.box-lead {
  font-size: var(--text-body);
  line-height: 1.62;
  color: var(--editorial-sage, #3E5247);
  margin: 0 0 22px;
  max-width: 48ch;
  text-wrap: pretty;
}

.box-layers-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid rgba(23, 54, 40, 0.14);
}

.layer-row {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 14px 12px;
  border-bottom: 1px solid rgba(23, 54, 40, 0.14);
  border-left: 3px solid transparent;
  cursor: pointer;
  transition: background-color 0.18s ease, border-left-color 0.18s ease, transform 0.2s ease;
}

.layer-row:hover {
  transform: translateX(3px);
  background: rgba(8, 122, 77, 0.04);
}

.layer-row.is-highlighted {
  background: rgba(8, 122, 77, 0.10);
  border-left-color: var(--editorial-emerald, #087A4D);
}

.layer-row:focus-visible {
  outline: 2px solid var(--editorial-emerald, #087A4D);
  outline-offset: -2px;
}

.layer-ico {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--editorial-forest, #173628);
  color: var(--editorial-mint-glow, #6EE7B7);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.layer-row.is-highlighted .layer-ico {
  background: var(--editorial-emerald, #087A4D);
  color: #F9F7EC;
}

.layer-ico :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.layer-row b {
  display: block;
  font-size: var(--text-body);
  font-weight: 700;
  color: var(--warm-ink, #18201B);
  text-wrap: balance;
  margin-bottom: 2px;
}

.layer-row p {
  font-size: var(--text-meta);
  line-height: 1.5;
  color: var(--editorial-sage, #3E5247);
  text-wrap: pretty;
  margin: 0;
}

@media (max-width: 980px) {
  .box-band-warm {
    padding-bottom: 84px;
  }
  .box-grid-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .box-warm-halo {
    width: 100%;
    inset: 0 0 auto 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .box-toggle-btn,
  .layer-row {
    transition: none;
  }
  .layer-row:hover {
    transform: none;
  }
}
</style>
