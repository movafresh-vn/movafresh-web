<template>
  <section ref="sectionRef" class="hero-warm" aria-labelledby="hero-heading">
    <!-- Ánh tỏa ấm Harvest Orange phía sau vật thể trung tâm -->
    <div class="hero-warm-aura" aria-hidden="true"></div>

    <!-- Nhãn khởi đầu gọn phía trên -->
    <div class="hero-top-bar">
      <p class="hero-eyebrow">
        <span class="eyebrow-dot" aria-hidden="true"></span>
        <span>01 · CAO NGUYÊN ĐẮK LẮK → GIAN BẾP SÀI GÒN</span>
      </p>
    </div>

    <!-- Sân khấu toàn màn hình: Chữ khổng lồ phía sau lớp vật thể 3D tương tác -->
    <div class="hero-stage-field">
      <h1 id="hero-heading" class="hero-backdrop-display font-display">
        <span class="display-line">MÂM CƠM 15 PHÚT</span>
        <span class="display-line display-sub">VỊ NHÀ ĐẮK LẮK</span>
      </h1>

      <div class="hero-object-layer">
        <HeroArtifact3D
          v-if="enable3D && !webglFallback"
          :scroll-progress="heroScrollProgress"
          @ready="webglReady = true"
          @fallback="webglFallback = true"
        />

        <!-- Fallback tĩnh GPU ấm áp trên Zalo Mini App hoặc prefers-reduced-motion -->
        <div v-else class="hero-static-medallion">
          <div class="medallion-ring">
            <img
              :src="heroImage"
              alt="Mâm cơm gia đình Việt 5 món gồm ba rọi kho tàu, canh rau củ, rau củ luộc theo mùa, gỏi trộn đậu phộng và cơm gạo thơm ST25"
              width="720"
              height="720"
              class="medallion-img"
              loading="eager"
              fetchpriority="high"
              decoding="async"
            />
          </div>
          <span class="medallion-stamp">GÓI XỐT MOVA · SƠ CHẾ SẠCH ĐẮK LẮK</span>
        </div>
      </div>
    </div>

    <!-- Chân màn hình Hero tinh gọn -->
    <div class="wrap hero-dock">
      <p class="hero-story-line">
        Sơ chế sạch từ Đắk Lắk, kèm gói xốt MOVA cân sẵn từng gram — chiều về chỉ một chiếc chảo là đủ dọn trọn mâm cơm nóng.
      </p>

      <div class="hero-dock-actions">
        <router-link to="/menus" class="hero-cta-carrot">
          <span>Khám phá thực đơn tuần</span>
          <ArrowRight :size="18" :stroke-width="2.2" aria-hidden="true" />
        </router-link>

        <a href="#triet-ly-mam-com" class="hero-whisper-cue">
          <span>{{ enable3D && !webglFallback ? 'Kéo để xoay 3D · Cuộn để khám phá vị nhà' : 'Cuộn để khám phá vị nhà' }}</span>
          <ArrowDown :size="15" :stroke-width="2" aria-hidden="true" />
        </a>
      </div>
    </div>
  </section>
</template>

<script setup>
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue';
import { ArrowDown, ArrowRight } from 'lucide-vue-next';
import { figmaImg } from '../../shared/utils/assets';
import { canUseWebGL } from '../../shared/3d/sceneCore.js';
import { useObserveChapterTheme } from '../../composables/useHomeChapterTheme';

const HeroArtifact3D = defineAsyncComponent(() => import('./HeroArtifact3D.vue'));

const sectionRef = ref(null);
const heroImage = figmaImg('meal-mam-com-viet.webp');
const enable3D = ref(false);
const webglReady = ref(false);
const webglFallback = ref(false);
const heroScrollProgress = ref(0);

useObserveChapterTheme(sectionRef, 'cream', 'hero');

let scrollCleanup = null;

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
      start: 'top top',
      end: 'bottom top',
      scrub: true,
      onUpdate: (self) => {
        heroScrollProgress.value = self.progress;
      },
    });
    scrollCleanup = () => st.kill();
  } catch {
    heroScrollProgress.value = 0;
  }
});

onBeforeUnmount(() => {
  scrollCleanup?.();
});
</script>

<style scoped>
.hero-warm {
  position: relative;
  overflow: hidden;
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
  min-height: calc(100svh - 68px);
  display: grid;
  grid-template-rows: auto 1fr auto;
  padding: clamp(14px, 2.2vw, 26px) 0 clamp(22px, 3vw, 34px);
  border-bottom: 1px solid var(--warm-hairline, rgba(24, 32, 27, 0.14));
}

.hero-warm-aura {
  position: absolute;
  inset: 50% auto auto 50%;
  width: min(86vw, 760px);
  aspect-ratio: 1 / 1;
  transform: translate3d(-50%, -52%, 0);
  border-radius: 50%;
  background: radial-gradient(
    circle at center,
    rgba(248, 145, 34, 0.34) 0%,
    rgba(242, 90, 41, 0.12) 42%,
    rgba(249, 247, 236, 0) 72%
  );
  pointer-events: none;
  z-index: 0;
}

.hero-top-bar {
  position: relative;
  z-index: 3;
  display: flex;
  justify-content: center;
  padding-inline: 20px;
}

.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(84, 63, 24, 0.24);
  background: rgba(249, 247, 236, 0.84);
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--warm-brown, #543F18);
  margin: 0;
}

.eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--warm-carrot, #F25A29);
  flex-shrink: 0;
}

.hero-stage-field {
  position: relative;
  display: grid;
  place-items: center;
  min-height: clamp(390px, 60svh, 590px);
  padding-inline: clamp(12px, 3vw, 36px);
}

/* Chữ khổng lồ nằm gọn ở tầng trên phía sau, đọc rõ 100% không bị che */
.hero-backdrop-display {
  position: relative;
  z-index: 1;
  grid-area: 1 / 1;
  align-self: start;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin: 0;
  padding-top: clamp(4px, 1.4svh, 14px);
  font-size: clamp(38px, 7.2vw, 108px);
  font-weight: 700;
  line-height: 0.96;
  letter-spacing: -0.025em;
  color: var(--warm-ink, #18201B);
  user-select: none;
  pointer-events: none;
  max-width: 100%;
}

.display-line {
  display: block;
}

.display-sub {
  color: var(--warm-brown, #543F18);
  font-style: italic;
  font-weight: 600;
  font-size: 0.7em;
  margin-top: 0.08em;
}

/* Lớp 3D tách bên dưới dòng chữ khổng lồ với parallax theo chuột & cuộn */
.hero-object-layer {
  position: relative;
  z-index: 2;
  grid-area: 1 / 1;
  align-self: end;
  width: min(100%, 1060px);
  height: clamp(330px, 49svh, 480px);
  margin-top: clamp(92px, 16svh, 152px);
  display: grid;
  place-items: center;
}

.hero-static-medallion {
  display: grid;
  justify-items: center;
  gap: 12px;
}

.medallion-ring {
  width: clamp(220px, 36vw, 340px);
  aspect-ratio: 1 / 1;
  border-radius: 50%;
  padding: 10px;
  background: linear-gradient(145deg, var(--warm-orange, #F89122), var(--warm-cream, #F9F7EC));
  box-shadow: 0 22px 48px rgba(84, 63, 24, 0.22);
}

.medallion-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
  display: block;
}

.medallion-stamp {
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--warm-ink, #18201B);
  color: var(--warm-cream, #F9F7EC);
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.06em;
}

/* Chân màn hình gọn sắc nét, chừa khoảng trống cho nút nổi Chat Zalo bên phải */
.hero-dock {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px 28px;
  padding-top: 16px;
  padding-right: 152px;
  border-top: 1px solid var(--warm-hairline, rgba(24, 32, 27, 0.14));
}

.hero-story-line {
  margin: 0;
  max-width: 52ch;
  font-size: var(--text-body);
  line-height: 1.55;
  color: var(--warm-brown, #543F18);
  font-weight: 500;
  text-wrap: pretty;
}

.hero-dock-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px 18px;
  flex-shrink: 0;
}

.hero-cta-carrot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 26px;
  border-radius: 999px;
  background: var(--warm-carrot, #F25A29);
  color: var(--warm-cream, #F9F7EC);
  font-size: var(--text-body);
  font-weight: 700;
  text-decoration: none;
  box-shadow: 0 12px 26px rgba(242, 90, 41, 0.28);
  transition: background-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
}

.hero-cta-carrot:hover {
  background: var(--warm-ink, #18201B);
  color: var(--warm-cream, #F9F7EC);
  transform: translate3d(0, -1px, 0);
}

.hero-cta-carrot :deep(svg),
.hero-whisper-cue :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.hero-whisper-cue {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid rgba(24, 32, 27, 0.22);
  background: rgba(249, 247, 236, 0.72);
  color: var(--warm-ink, #18201B);
  font-size: var(--text-meta);
  font-weight: 600;
  text-decoration: none;
  transition: border-color 0.16s ease, background-color 0.16s ease;
}

.hero-whisper-cue:hover {
  border-color: var(--warm-ink, #18201B);
  background: var(--warm-cream, #F9F7EC);
}

@media (max-width: 960px) {
  .hero-warm {
    min-height: auto;
    padding-top: 14px;
    padding-bottom: 34px;
  }
  .hero-stage-field {
    min-height: 360px;
  }
  .hero-object-layer {
    height: 300px;
    margin-top: 88px;
  }
  .hero-dock {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
    padding-right: 16px;
    padding-bottom: 12px;
  }
  .hero-dock-actions {
    width: 100%;
    flex-direction: column;
    align-items: stretch;
  }
  .hero-cta-carrot,
  .hero-whisper-cue {
    justify-content: center;
    width: 100%;
  }
}

@media (max-width: 480px) {
  .hero-backdrop-display {
    font-size: clamp(32px, 8.6vw, 44px);
    align-self: start;
    padding-top: 6px;
  }
  .hero-stage-field {
    min-height: 324px;
    padding-inline: 12px;
  }
  .hero-object-layer {
    height: 256px;
    margin-top: 74px;
  }
  .hero-static-medallion {
    padding-top: 4px;
    gap: 10px;
  }
  .medallion-ring {
    width: 186px;
    padding: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-cta-carrot,
  .hero-whisper-cue {
    transition: none;
  }
  .hero-cta-carrot:hover {
    transform: none;
  }
}
</style>
