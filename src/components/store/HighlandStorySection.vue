<template>
  <section ref="sectionRef" class="highland-warm" id="chuoi-lanh" aria-labelledby="coldchain-heading">
    <!-- Tầng 1: Nền Cream thống nhất với khối bản đồ tuyến đường Earth Brown & các thẻ mốc 0–4°C -->
    <div ref="mapBandRef" class="highland-map-band">
      <div class="wrap map-overlay-grid">
        <header class="map-head" data-reveal>
          <p class="map-index">{{ t('home.story.eyebrow') }}</p>
          <h2 id="coldchain-heading" class="map-title font-display">
            {{ t('home.story.title') }}
          </h2>
        </header>

        <div class="highland-route-stage">
          <div class="highland-canvas-bg">
            <HighlandRoute3D
              v-if="enable3D && !webglFallback"
              :progress="displayProgress"
              @fallback="webglFallback = true"
            />
            <div v-else class="route-fallback">
              <svg viewBox="0 0 960 280" class="route-topo-svg" aria-hidden="true">
                <path d="M 40 200 Q 240 60 480 135 T 920 190" fill="none" stroke="#6EE7B7" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 6" />
                <path d="M 40 230 Q 280 110 520 165 T 920 215" fill="none" stroke="#E6F4EC" stroke-opacity="0.24" stroke-width="1.2" />
                <path d="M 70 185 Q 290 70 500 130 T 885 182" fill="none" stroke="#34D399" stroke-width="3.5" />
                <circle cx="96" cy="176" r="8" fill="#E6F4EC" />
                <circle cx="496" cy="130" r="8" fill="#0B9C63" />
                <circle cx="882" cy="182" r="9" fill="#34D399" />
              </svg>
              <p class="fallback-route-note num">{{ t('home.story.fallbackRoute') }}</p>
            </div>
            <div class="map-vignette" aria-hidden="true"></div>
          </div>
        </div>

        <ol class="milestones-dock timeline-list" :aria-label="t('home.story.milestonesAria')">
          <li
            v-for="(step, idx) in milestones"
            :key="step.stamp"
            class="milestone-card"
            :class="{ 'is-active': activeMilestone === idx }"
            @mouseenter="pinnedProgress = step.progress"
            @mouseleave="pinnedProgress = null"
            @click="pinnedProgress = pinnedProgress === step.progress ? null : step.progress"
          >
            <span class="time-stamp num">{{ step.stamp }}</span>
            <h3>{{ step.title }}</h3>
            <p>{{ step.desc }}</p>
          </li>
        </ol>
      </div>
    </div>

    <!-- Tầng 2: Nền Cream ấm áp — 2 bức ảnh thật cỡ lớn với hiệu ứng chiều sâu & ghi chép bếp trưởng -->
    <div ref="editorialBandRef" class="highland-cream-spread">
      <div class="wrap">
        <div class="story-pair" data-reveal>
          <figure class="media-card">
            <div ref="farmFrameRef" class="media-frame farm-frame" :style="parallaxFarmStyle">
              <img
                :src="harvestImg"
                :alt="t('home.story.harvestAlt')"
                width="800"
                height="1200"
                class="story-img"
                loading="lazy"
                decoding="async"
              />
            </div>
            <figcaption class="story-caption">
              {{ t('home.story.harvestCaption') }}
            </figcaption>
          </figure>

          <blockquote class="chef-quote" :style="parallaxQuoteStyle">
            <p class="quote-label">{{ t('home.story.chefQuoteLabel') }}</p>
            <p class="quote-text font-display">
              {{ t('home.story.chefQuoteText') }}
            </p>
            <footer class="quote-meta">
              {{ t('home.story.chefQuoteDishPrefix') }} <b>{{ t('home.story.chefQuoteDishName') }}</b>
            </footer>

            <figure class="dish-mini-figure">
              <div ref="dishFrameRef" class="media-frame dish-frame">
                <img
                  :src="honeyChickenImg"
                  :alt="t('home.story.honeyChickenAlt')"
                  width="880"
                  height="660"
                  class="story-img"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </figure>
          </blockquote>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue';
import { figmaImg } from '../../shared/utils/assets';
import { canUseWebGL } from '../../shared/3d/sceneCore.js';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { useScrollReveal } from '../../composables/useScrollReveal';
import { useObserveChapterTheme } from '../../composables/useHomeChapterTheme';
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();

const HighlandRoute3D = defineAsyncComponent(() => import('./HighlandRoute3D.vue'));

const sectionRef = ref(null);
const mapBandRef = ref(null);
const editorialBandRef = ref(null);
const farmFrameRef = ref(null);
const dishFrameRef = ref(null);
useScrollReveal(sectionRef);
useObserveChapterTheme(mapBandRef, 'cream', 'highland-map');
useObserveChapterTheme(editorialBandRef, 'cream', 'highland-spread');

const harvestImg = figmaImg('brand-farm-harvest.webp');
const honeyChickenImg = figmaImg('meal-ga-nuong-mat-ong.webp');

const STEP_PROGRESS = [0.14, 0.52, 0.90];
const milestones = computed(() => {
  const list = t('home.story.milestones');
  return Array.isArray(list) ? list.map((m, i) => ({ ...m, progress: STEP_PROGRESS[i] ?? 0.5 })) : [];
});

const enable3D = ref(false);
const webglFallback = ref(false);
const allowMotion = ref(false);
const scrollProgress = ref(0.28);
const parallaxShift = ref(0);
const pinnedProgress = ref(null);

const displayProgress = computed(() =>
  pinnedProgress.value !== null ? pinnedProgress.value : scrollProgress.value,
);

const activeMilestone = computed(() => {
  const p = displayProgress.value;
  if (p < 0.36) return 0;
  if (p < 0.72) return 1;
  return 2;
});

const parallaxFarmStyle = computed(() => {
  if (!allowMotion.value) return undefined;
  return { transform: `translate3d(0, ${(parallaxShift.value * -18).toFixed(1)}px, 0)` };
});

const parallaxQuoteStyle = computed(() => {
  if (!allowMotion.value) return undefined;
  return { transform: `translate3d(0, ${(parallaxShift.value * 18).toFixed(1)}px, 0)` };
});

let scrollTriggerCleanup = null;

onMounted(async () => {
  const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  allowMotion.value = !reduced && !isZaloMiniApp();
  enable3D.value = canUseWebGL();

  if (!allowMotion.value || !sectionRef.value) return;

  try {
    const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]);
    gsap.registerPlugin(ScrollTrigger);
    const stMap = ScrollTrigger.create({
      trigger: mapBandRef.value || sectionRef.value,
      start: 'top 76%',
      end: 'bottom 42%',
      scrub: 0.8,
      onUpdate: (self) => {
        scrollProgress.value = self.progress;
      },
    });
    const stParallax = editorialBandRef.value
      ? ScrollTrigger.create({
          trigger: editorialBandRef.value,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            parallaxShift.value = (self.progress - 0.5) * 2;
          },
        })
      : null;

    // Soft mask + scale reveal trên 2 khung ảnh biên tập khi cuộn vào tầm nhìn
    const imgsToReveal = [farmFrameRef.value, dishFrameRef.value]
      .filter(Boolean)
      .map((frame) => frame.querySelector('.story-img'))
      .filter(Boolean);

    const stReveal = imgsToReveal.length
      ? ScrollTrigger.create({
          trigger: editorialBandRef.value,
          start: 'top 84%',
          once: true,
          onEnter: () => {
            gsap.fromTo(
              imgsToReveal,
              {
                scale: 1.08,
                opacity: 0,
                clipPath: 'inset(6% 0% 6% 0% round 18px)',
              },
              {
                scale: 1,
                opacity: 1,
                clipPath: 'inset(0% 0% 0% 0% round 0px)',
                duration: 0.9,
                stagger: 0.14,
                ease: 'power3.out',
                clearProps: 'transform,opacity,clipPath',
              },
            );
          },
        })
      : null;

    scrollTriggerCleanup = () => {
      stMap.kill();
      stParallax?.kill();
      stReveal?.kill();
    };
  } catch {
    // Giữ trạng thái tĩnh an toàn nếu GSAP chưa tải
  }
});

onBeforeUnmount(() => {
  scrollTriggerCleanup?.();
});
</script>

<style scoped>
.highland-warm {
  position: relative;
}

/* Tầng 1: Nền Cream thống nhất với khối bản đồ tuyến đường Earth Brown ở giữa */
.highland-map-band {
  position: relative;
  overflow: hidden;
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
  padding: clamp(48px, 6.5vw, 88px) 0;
  border-bottom: 1px solid var(--warm-hairline, rgba(24, 32, 27, 0.14));
}

.highland-route-stage {
  position: relative;
  overflow: hidden;
  background: var(--editorial-forest-deep, #11261C);
  color: var(--warm-cream, #F9F7EC);
  border-radius: var(--r-lg, 24px);
  border: 1px solid rgba(52, 211, 153, 0.22);
  box-shadow: 0 20px 48px rgba(17, 38, 28, 0.2);
  min-height: clamp(220px, 32vw, 340px);
}

.highland-canvas-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.map-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    ellipse at center,
    rgba(17, 38, 28, 0.04) 45%,
    rgba(17, 38, 28, 0.45) 100%
  );
}

.route-fallback {
  height: 100%;
  min-height: clamp(220px, 32vw, 340px);
  padding: 28px 24px;
  display: grid;
  place-items: center;
  gap: 12px;
}

.route-topo-svg {
  width: 100%;
  max-width: 880px;
  height: auto;
}

.fallback-route-note {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--editorial-mint-glow, #6EE7B7);
  margin: 0;
}

.map-overlay-grid {
  position: relative;
  z-index: 2;
  display: grid;
  gap: clamp(20px, 2.8vw, 32px);
}

.map-head {
  max-width: 720px;
}

.map-index {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--editorial-emerald, #087A4D);
  margin: 0 0 10px;
}

.map-title {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--warm-ink, #18201B);
  margin: 0;
  text-wrap: balance;
}

.milestones-dock {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.milestone-card {
  padding: 18px 20px;
  border-radius: var(--r-card, 16px);
  background: var(--cream-card, #FFFDF8);
  border: 1px solid rgba(23, 54, 40, 0.14);
  box-shadow: 0 8px 22px rgba(23, 54, 40, 0.06);
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}

.milestone-card:hover {
  border-color: rgba(8, 122, 77, 0.36);
  transform: translate3d(0, -2px, 0);
}

.milestone-card.is-active {
  background: var(--editorial-forest, #173628);
  border-color: var(--editorial-mint, #34D399);
  box-shadow: 0 14px 32px rgba(23, 54, 40, 0.22);
  transform: translate3d(0, -3px, 0);
}

.time-stamp {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--editorial-mint-soft, #E6F4EC);
  color: var(--editorial-emerald, #087A4D);
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.06em;
  margin-bottom: 10px;
}

.milestone-card.is-active .time-stamp {
  background: var(--editorial-mint, #34D399);
  color: #0F261C;
}

.milestone-card h3 {
  font-size: var(--text-body);
  font-weight: 700;
  line-height: 1.38;
  color: var(--warm-ink, #18201B);
  text-wrap: balance;
  margin: 0 0 6px;
}

.milestone-card.is-active h3 {
  color: var(--warm-cream, #F9F7EC);
}

.milestone-card p {
  font-size: var(--text-meta);
  line-height: 1.5;
  color: var(--editorial-sage, #3E5247);
  text-wrap: pretty;
  margin: 0;
}

.milestone-card.is-active p {
  color: rgba(249, 247, 236, 0.9);
}

/* Tầng 2: Chuyển tiếp sang nền Cream ấm áp với 2 ảnh lớn */
.highland-cream-spread {
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
  padding: clamp(48px, 7vw, 96px) 0;
  border-bottom: 1px solid var(--warm-hairline, rgba(24, 32, 27, 0.14));
}

.story-pair {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: clamp(28px, 4.5vw, 56px);
  align-items: center;
}

.media-card,
.dish-mini-figure {
  margin: 0;
  min-width: 0;
}

.media-frame {
  position: relative;
  border-radius: var(--r-lg, 20px);
  overflow: hidden;
  border: 1px solid rgba(23, 54, 40, 0.12);
  background: #E6EFE9;
  box-shadow: 0 24px 52px rgba(23, 54, 40, 0.12);
  transition: transform 0.18s ease-out;
}

.farm-frame {
  aspect-ratio: 3 / 4;
}

.dish-frame {
  aspect-ratio: 4 / 3;
}

.story-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.story-caption {
  margin-top: 12px;
  font-size: var(--text-meta);
  line-height: 1.5;
  color: var(--editorial-sage, #3E5247);
  font-weight: 500;
  text-wrap: pretty;
}

.chef-quote {
  margin: 0;
  display: grid;
  gap: 16px;
}

.quote-label {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--editorial-emerald, #087A4D);
  margin: 0;
}

.quote-text {
  font-style: italic;
  font-size: var(--text-h3);
  font-weight: 500;
  line-height: 1.45;
  color: var(--warm-ink, #18201B);
  text-wrap: pretty;
  margin: 0;
}

.quote-meta {
  font-size: var(--text-meta);
  color: var(--editorial-sage, #3E5247);
}

.quote-meta b {
  color: var(--warm-ink, #18201B);
  font-weight: 700;
}

[data-reveal].reveal-pending {
  opacity: 0;
  transform: translate3d(0, 14px, 0);
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease;
}

[data-reveal].is-revealed {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

@media (max-width: 960px) {
  .map-overlay-grid {
    gap: 20px;
  }
  .milestones-dock,
  .story-pair {
    grid-template-columns: minmax(0, 1fr);
  }
  .highland-cream-spread {
    padding-bottom: 84px;
  }
  .farm-frame {
    aspect-ratio: 4 / 3;
  }
}

@media (prefers-reduced-motion: reduce) {
  .milestone-card,
  .media-frame,
  [data-reveal].reveal-pending {
    transition: none;
    transform: none !important;
    opacity: 1;
  }
}
</style>
