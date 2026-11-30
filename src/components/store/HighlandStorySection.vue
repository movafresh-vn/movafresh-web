<template>
  <section ref="sectionRef" class="highland-warm" id="tu-cao-nguyen" aria-labelledby="highland-heading">
    <!-- Tầng 1: Toàn màn hình Earth Brown với địa hình 3D đường đồng mức phát sáng -->
    <div ref="mapBandRef" class="highland-map-band">
      <div class="highland-canvas-bg">
        <HighlandRoute3D
          v-if="enable3D && !webglFallback"
          :progress="displayProgress"
          @fallback="webglFallback = true"
        />
        <div v-else class="route-fallback">
          <svg viewBox="0 0 960 280" class="route-topo-svg" aria-hidden="true">
            <path d="M 40 200 Q 240 60 480 135 T 920 190" fill="none" stroke="#F89122" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 6" />
            <path d="M 40 230 Q 280 110 520 165 T 920 215" fill="none" stroke="#F9F7EC" stroke-opacity="0.22" stroke-width="1.2" />
            <path d="M 70 185 Q 290 70 500 130 T 885 182" fill="none" stroke="#F25A29" stroke-width="3.5" />
            <circle cx="96" cy="176" r="8" fill="#F9F7EC" />
            <circle cx="496" cy="130" r="8" fill="#F89122" />
            <circle cx="882" cy="182" r="9" fill="#F25A29" />
          </svg>
          <p class="fallback-route-note num">ĐẮK LẮK 05:00 → XƯỞNG SƠ CHẾ → XE LẠNH 0–4°C TP.HCM</p>
        </div>
        <div class="map-vignette" aria-hidden="true"></div>
      </div>

      <div class="wrap map-overlay-grid">
        <header class="map-head" data-reveal>
          <p class="map-index">03 · HÀNH TRÌNH ĐẤT ĐỎ ĐẮK LẮK → TP.HCM</p>
          <h2 id="highland-heading" class="map-title font-display">
            Không qua chợ đầu mối. Sương sáng cao nguyên giữ lạnh 16 giờ về đến căn bếp bạn.
          </h2>
        </header>

        <ol class="milestones-dock timeline-list" aria-label="Ba chặng hành trình nông sản MOVA Fresh">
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
            <div class="media-frame farm-frame" :style="parallaxFarmStyle">
              <img
                :src="harvestImg"
                alt="Đôi tay người nông dân thu hoạch rau xanh buổi sớm trên rẫy cao nguyên Đắk Lắk"
                width="800"
                height="1066"
                class="story-img"
                loading="lazy"
                decoding="async"
              />
            </div>
            <figcaption class="story-caption">
              Thu hoạch buổi sớm trên rẫy Cư M'gar — nông sản đi thẳng vào dây chuyền sơ chế sạch trong ngày.
            </figcaption>
          </figure>

          <blockquote class="chef-quote">
            <p class="quote-label">GHI CHÉP BẾP TRƯỞNG MOVA</p>
            <p class="quote-text font-display">
              “Gà thả đồi Buôn Đôn vận động nhiều nên thớ thịt chắc ngọt, nhưng nếu tẩm ướp vội rất dễ khô. Đầu bếp ướp khóa ẩm cùng mật ong rừng và gừng tươi trước — để chiều về bạn đảo đúng 15 phút là da vàng óng.”
            </p>
            <footer class="quote-meta">
              Về món <b>{{ chickenDish.name }}</b> ({{ chickenDish.terroir_region }})
            </footer>

            <figure class="dish-mini-figure">
              <div class="media-frame dish-frame" :style="parallaxDishStyle">
                <img
                  :src="honeyChickenImg"
                  alt="Đĩa gà đồi Buôn Đôn nướng sả mật ong rừng dùng kèm cải chip nướng và gừng tươi"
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
import { DISHES } from '../../shared/data/catalog';
import { figmaImg } from '../../shared/utils/assets';
import { canUseWebGL } from '../../shared/3d/sceneCore.js';
import { useScrollReveal } from '../../composables/useScrollReveal';
import { useObserveChapterTheme } from '../../composables/useHomeChapterTheme';

const HighlandRoute3D = defineAsyncComponent(() => import('./HighlandRoute3D.vue'));

const sectionRef = ref(null);
const mapBandRef = ref(null);
const editorialBandRef = ref(null);
useScrollReveal(sectionRef);
useObserveChapterTheme(mapBandRef, 'brown', 'highland-map');
useObserveChapterTheme(editorialBandRef, 'cream', 'highland-spread');

const harvestImg = figmaImg('brand-farm-harvest.webp');
const honeyChickenImg = figmaImg('meal-ga-nuong-mat-ong.webp');
const chickenDish = DISHES['D-PRT-003'];

const milestones = [
  {
    stamp: '05:00 · Cao nguyên Đắk Lắk',
    progress: 0.14,
    title: 'Thu hoạch sáng tại vùng trồng liên kết',
    desc: 'Gà đồi Buôn Đôn, thịt heo thảo mộc Cư M\'gar, tiêu Chư Sê và rau Đà Lạt hòa nhịp cùng hải sản Vũng Tàu, gạo ST25 Sóc Trăng.',
  },
  {
    stamp: 'Trong ngày · Xưởng sơ chế',
    progress: 0.52,
    title: 'Sơ chế sạch & Gói xốt MOVA đặc biệt',
    desc: 'Rửa sạch ba nước, cắt khúc đồng đều, không đóng gói mắm muối dầu ăn mà cô sẵn gói xốt chuẩn gram từng bữa.',
  },
  {
    stamp: '16 giờ · Xe lạnh 0–4°C',
    progress: 0.90,
    title: 'Chuyến xe đêm về TP.HCM tận bếp',
    desc: 'Thực phẩm giữ mát xuyên đêm về Sài Gòn. Chiều tan làm bạn mở hộp nấu thẳng — gọn trọn trên 1 chiếc chảo.',
  },
];

const enable3D = ref(false);
const webglFallback = ref(false);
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
  if (!enable3D.value) return undefined;
  return { transform: `translate3d(0, ${(parallaxShift.value * -14).toFixed(1)}px, 0)` };
});

const parallaxDishStyle = computed(() => {
  if (!enable3D.value) return undefined;
  return { transform: `translate3d(0, ${(parallaxShift.value * 12).toFixed(1)}px, 0)` };
});

let scrollTriggerCleanup = null;

onMounted(async () => {
  enable3D.value = canUseWebGL();

  if (!enable3D.value || !sectionRef.value) return;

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
      scrub: true,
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

    scrollTriggerCleanup = () => {
      stMap.kill();
      stParallax?.kill();
    };
  } catch {
    // Giữ giá trị mặc định nếu GSAP chưa tải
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

/* Tầng 1: Bản đồ địa hình Earth Brown full-bleed */
.highland-map-band {
  position: relative;
  overflow: hidden;
  background: var(--warm-brown, #543F18);
  color: var(--warm-cream, #F9F7EC);
  min-height: clamp(540px, 78svh, 760px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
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
  background: linear-gradient(
    to bottom,
    rgba(84, 63, 24, 0.96) 0%,
    rgba(84, 63, 24, 0.72) 24%,
    rgba(84, 63, 24, 0.14) 44%,
    rgba(84, 63, 24, 0.22) 72%,
    rgba(84, 63, 24, 0.95) 100%
  );
}

.route-fallback {
  height: 100%;
  min-height: 440px;
  padding: 120px 24px 160px;
  display: grid;
  place-items: center;
  gap: 16px;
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
  color: var(--warm-orange, #F89122);
}

.map-overlay-grid {
  position: relative;
  z-index: 2;
  flex: 1 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: clamp(195px, 24vw, 315px);
  padding-top: clamp(36px, 5vw, 60px);
  padding-bottom: clamp(32px, 4.5vw, 52px);
}

.map-head {
  max-width: 720px;
}

.map-index {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.09em;
  color: var(--warm-orange, #F89122);
  margin: 0 0 10px;
}

.map-title {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.16;
  color: var(--warm-cream, #F9F7EC);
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
  padding: 16px 18px;
  border-radius: var(--r-card, 16px);
  background: rgba(24, 32, 27, 0.72);
  border: 1px solid rgba(249, 247, 236, 0.2);
  backdrop-filter: blur(10px);
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease;
}

.milestone-card.is-active {
  background: var(--warm-ink, #18201B);
  border-color: var(--warm-orange, #F89122);
  transform: translate3d(0, -3px, 0);
}

.time-stamp {
  display: block;
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--warm-orange, #F89122);
  margin-bottom: 6px;
}

.milestone-card h3 {
  font-size: var(--text-body);
  font-weight: 600;
  line-height: 1.38;
  color: var(--warm-cream, #F9F7EC);
  margin: 0 0 6px;
}

.milestone-card p {
  font-size: var(--text-meta);
  line-height: 1.5;
  color: rgba(249, 247, 236, 0.86);
  margin: 0;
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
  border: 1px solid var(--warm-hairline, rgba(24, 32, 27, 0.12));
  background: #EAE5D3;
  box-shadow: 0 24px 52px rgba(84, 63, 24, 0.12);
  transition: transform 0.18s ease-out;
}

.farm-frame {
  aspect-ratio: 3 / 4;
}

.dish-frame {
  aspect-ratio: 16 / 9;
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
  color: var(--warm-brown, #543F18);
  font-weight: 500;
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
  color: var(--warm-brown, #543F18);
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
  color: var(--warm-brown, #543F18);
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
    gap: 132px;
    padding-bottom: 84px;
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
