<template>
  <section ref="sectionRef" class="highland" id="tu-cao-nguyen" aria-labelledby="highland-heading">
    <div class="wrap">
      <header class="sec-head" data-reveal>
        <p class="sec-index">03 · HÀNH TRÌNH 16 GIỜ TỪ VƯỜN ĐẾN CHẢO</p>
        <h2 id="highland-heading" class="sec-title font-display">
          Không qua chợ đầu mối. Rau thịt giữ trọn sương sáng cao nguyên về đến Sài Gòn.
        </h2>
      </header>

      <!-- Tầng 1: Địa hình 3D Đắk Lắk -> TP.HCM nối 3 chặng cuộn -->
      <div class="route-grid">
        <div class="route-stage-shell">
          <HighlandRoute3D
            v-if="enable3D && !webglFallback"
            :progress="displayProgress"
            @fallback="webglFallback = true"
          />
          <div v-else class="route-fallback">
            <svg viewBox="0 0 640 240" class="route-topo-svg" aria-hidden="true">
              <path d="M 40 165 Q 170 65 320 120 T 600 175" fill="none" stroke="rgba(216,183,126,0.32)" stroke-width="1.5" stroke-dasharray="5 5" />
              <path d="M 40 185 Q 200 100 340 140 T 600 190" fill="none" stroke="rgba(243,237,226,0.12)" stroke-width="1" />
              <circle cx="80" cy="145" r="6" fill="#D8B77E" />
              <circle cx="320" cy="122" r="6" fill="#D8B77E" />
              <circle cx="568" cy="168" r="7" fill="#D95326" />
            </svg>
            <p class="fallback-route-note num">ĐẮK LẮK 05:00 → KHO LẠNH 0–4°C → TP.HCM</p>
          </div>
          <div class="route-vignette" aria-hidden="true"></div>
        </div>

        <ol class="timeline-list">
          <li
            v-for="(step, idx) in milestones"
            :key="step.stamp"
            class="timeline-row"
            :class="{ 'is-active': activeMilestone === idx }"
            @mouseenter="pinnedProgress = step.progress"
            @mouseleave="pinnedProgress = null"
            @click="pinnedProgress = pinnedProgress === step.progress ? null : step.progress"
          >
            <span class="time-stamp num">{{ step.stamp }}</span>
            <div class="time-body">
              <h3>{{ step.title }}</h3>
              <p>{{ step.desc }}</p>
            </div>
          </li>
        </ol>
      </div>

      <!-- Tầng 2: Ảnh rẫy sương & Món gà đồi Buôn Đôn hòa nền tối -->
      <div class="story-pair" data-reveal>
        <figure class="media-card">
          <div class="media-frame farm-frame">
            <img
              :src="harvestImg"
              alt="Đôi tay người nông dân thu hoạch rau xanh buổi sớm trên rẫy cao nguyên Đắk Lắk"
              width="800"
              height="1066"
              class="story-img"
              loading="lazy"
              decoding="async"
            />
            <div class="photo-vignette" aria-hidden="true"></div>
          </div>
          <figcaption class="story-caption">
            Thu hoạch buổi sớm trên rẫy Cư M'gar — nông sản đi thẳng vào dây chuyền làm sạch ngay trong ngày.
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
            <div class="media-frame dish-frame">
              <img
                :src="honeyChickenImg"
                alt="Đĩa gà đồi Buôn Đôn nướng sả mật ong rừng dùng kèm cải chip nướng và gừng tươi"
                width="880"
                height="660"
                class="story-img"
                loading="lazy"
                decoding="async"
              />
              <div class="photo-vignette" aria-hidden="true"></div>
            </div>
          </figure>
        </blockquote>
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

const HighlandRoute3D = defineAsyncComponent(() => import('./HighlandRoute3D.vue'));

const sectionRef = ref(null);
useScrollReveal(sectionRef);

const harvestImg = figmaImg('brand-farm-harvest.webp');
const honeyChickenImg = figmaImg('meal-ga-nuong-mat-ong.webp');
const chickenDish = DISHES['D-PRT-003'];

const milestones = [
  {
    stamp: '05:00 · Đắk Lắk',
    progress: 0.12,
    title: 'Thu hoạch sáng trên cao nguyên & vùng trồng liên kết',
    desc: 'Gà đồi Buôn Đôn, thịt heo thảo mộc Cư M\'gar, tiêu đen Chư Sê và rau Đà Lạt hòa nhịp cùng hải sản biển Vũng Tàu và gạo ST25 Sóc Trăng.'
  },
  {
    stamp: 'Trong ngày · Xưởng sơ chế',
    progress: 0.52,
    title: 'Sơ chế sạch 100% & tách riêng Gói xốt MOVA đặc biệt',
    desc: 'Nhặt cuống, rửa sạch ba nước và cắt khúc đồng đều. Nhà máy không đóng gói mắm, muối, dầu ăn mà chỉ cô sẵn gói xốt chuẩn gram từng bữa.'
  },
  {
    stamp: '16 giờ · Xe lạnh 0–4°C',
    progress: 0.92,
    title: 'Chuyến xe đêm về TP.HCM, lên mâm với 1 chiếc chảo',
    desc: 'Thực phẩm nằm yên trong thùng bảo ôn xuyên đêm về đến cửa. Chiều tan làm bạn mở hộp nấu thẳng — không đi chợ muộn, không bừa bếp.'
  }
];

const enable3D = ref(false);
const webglFallback = ref(false);
const scrollProgress = ref(0.28);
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
    const st = ScrollTrigger.create({
      trigger: sectionRef.value,
      start: 'top 72%',
      end: 'bottom 45%',
      scrub: true,
      onUpdate: (self) => {
        scrollProgress.value = self.progress;
      },
    });
    scrollTriggerCleanup = () => st.kill();
  } catch {
    // ScrollTrigger optional fallback keeps static progress 0.28
  }
});

onBeforeUnmount(() => {
  if (scrollTriggerCleanup) {
    scrollTriggerCleanup();
    scrollTriggerCleanup = null;
  }
});
</script>

<style scoped>
.highland {
  background: var(--cinema-bg, #0A0E0C);
  color: var(--cinema-ink, #F3EDE2);
  padding: clamp(44px, 7vw, 96px) 0;
  border-bottom: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.sec-head {
  max-width: 780px;
  margin-bottom: clamp(28px, 4vw, 44px);
}

.sec-index {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--cinema-gold, #D8B77E);
  margin: 0 0 12px;
}

.sec-title {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--cinema-ink, #F3EDE2);
  margin: 0;
  text-wrap: balance;
}

.route-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: clamp(24px, 4vw, 48px);
  align-items: center;
  margin-bottom: clamp(44px, 6vw, 72px);
}

.route-stage-shell {
  position: relative;
  border-radius: var(--r-card, 16px);
  background: radial-gradient(ellipse at center, #131B16 0%, #0A0E0C 78%);
  overflow: hidden;
  min-height: 360px;
}

.route-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(ellipse at center, transparent 58%, rgba(10, 14, 12, 0.72) 100%);
}

.route-fallback {
  min-height: 240px;
  padding: 28px 20px;
  display: grid;
  place-items: center;
  gap: 12px;
}

.route-topo-svg {
  width: 100%;
  max-width: 560px;
  height: auto;
}

.fallback-route-note {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--cinema-gold, #D8B77E);
}

.timeline-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.timeline-row {
  display: grid;
  gap: 6px;
  padding: 18px 16px;
  border-bottom: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  border-left: 2px solid transparent;
  cursor: pointer;
  transition: background-color 0.2s ease, border-left-color 0.2s ease;
}

.timeline-row.is-active {
  background: rgba(216, 183, 126, 0.05);
  border-left-color: var(--cinema-gold, #D8B77E);
}

.time-stamp {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--cinema-gold, #D8B77E);
}

.time-body h3 {
  font-size: var(--text-body);
  font-weight: 600;
  line-height: 1.45;
  color: var(--cinema-ink, #F3EDE2);
  margin: 0 0 4px;
}

.time-body p {
  font-size: var(--text-meta);
  line-height: 1.6;
  color: var(--cinema-muted, #A7A092);
  text-wrap: pretty;
}

.story-pair {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: clamp(24px, 4vw, 56px);
  align-items: center;
  padding-top: clamp(32px, 5vw, 56px);
  border-top: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.media-card,
.dish-mini-figure {
  margin: 0;
  min-width: 0;
}

.media-frame {
  position: relative;
  border-radius: var(--r-md, 12px);
  overflow: hidden;
  border: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  background: #121815;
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

.photo-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(ellipse at center, transparent 52%, rgba(10, 14, 12, 0.56) 100%);
}

.story-caption {
  margin-top: 10px;
  font-size: var(--text-meta);
  line-height: 1.5;
  color: var(--cinema-muted, #A7A092);
}

.chef-quote {
  margin: 0;
  display: grid;
  gap: 16px;
}

.quote-label {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--cinema-gold, #D8B77E);
  margin: 0;
}

.quote-text {
  font-style: italic;
  font-size: var(--text-h3);
  font-weight: 400;
  line-height: 1.45;
  color: var(--cinema-ink, #F3EDE2);
  text-wrap: pretty;
  margin: 0;
}

.quote-meta {
  font-size: var(--text-meta);
  color: var(--cinema-muted, #A7A092);
}

.quote-meta b {
  color: var(--cinema-ink, #F3EDE2);
  font-weight: 600;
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
  .route-grid,
  .story-pair {
    grid-template-columns: minmax(0, 1fr);
  }
  .farm-frame {
    aspect-ratio: 4 / 3;
  }
}

@media (prefers-reduced-motion: reduce) {
  .timeline-row,
  [data-reveal].reveal-pending {
    transition: none;
    transform: none;
    opacity: 1;
  }
}
</style>
