<template>
  <section class="hero" aria-labelledby="hero-heading">
    <div class="hero-glow" aria-hidden="true"></div>

    <div class="wrap hero-wrap">
      <div class="hero-grid">
        <!-- Cột Trái: Dẫn chuyện điện ảnh -->
        <div class="hero-copy">
          <p class="hero-index">
            <span class="origin-dot" aria-hidden="true"></span>
            <span>01 · TỪ CAO NGUYÊN ĐẮK LẮK ĐẾN GIAN BẾP SÀI GÒN</span>
          </p>

          <h1 id="hero-heading" class="hero-title font-display">
            Mâm cơm 5 món Việt,<br />
            <em class="h1-accent">nấu xong trong 15 phút.</em>
          </h1>

          <p class="hero-lead">
            Thịt heo thảo mộc Cư M'gar, gà đồi Buôn Đôn và rau cải xanh Đà Lạt được Đầu bếp MOVA sơ chế sạch sẽ, cân sẵn gói xốt đặc trưng. Chiều đi làm về, một chiếc chảo là đủ dọn trọn mâm cơm nóng.
          </p>

          <div class="hero-actions">
            <router-link to="/menus" class="hero-cta-primary">
              <span>Khám phá thực đơn tuần</span>
              <ArrowRight :size="18" :stroke-width="2" aria-hidden="true" />
            </router-link>
            <router-link to="/plans" class="hero-cta-secondary">
              Hoặc tự thiết kế thực đơn riêng
            </router-link>
          </div>
        </div>

        <!-- Cột Phải: Sân khấu 3D WebGL (hoặc poster ảnh tĩnh trên ZMP / giảm chuyển động) -->
        <figure class="hero-figure">
          <div class="hero-media-frame" :class="{ 'is-3d-live': webglReady }">
            <img
              :src="heroImage"
              alt="Mâm cơm gia đình Việt 5 món gồm thịt ba rọi kho, canh rau củ, cải xanh xào, cơm trắng và trái cây tráng miệng"
              width="960"
              height="720"
              class="hero-img"
              :class="{ 'is-stage-ready': webglReady }"
              loading="eager"
              fetchpriority="high"
              decoding="async"
            />
            <div v-if="enable3D && !webglFallback" class="hero-3d-overlay">
              <Hero3DStage
                @ready="webglReady = true"
                @fallback="webglFallback = true"
              />
            </div>
            <div v-if="!webglReady" class="hero-vignette" aria-hidden="true"></div>
          </div>
          <div class="hero-fig-foot">
            <figcaption class="hero-caption">
              Mâm cơm mẫu: Ba rọi kho củ sen, canh rau củ, cải xanh xào tỏi, cơm gạo ST25 và tráng miệng.
            </figcaption>
            <a href="#triet-ly-mam-com" class="scroll-cue">
              <span>Cuộn để mở mâm cơm</span>
              <ArrowDown :size="15" :stroke-width="2" aria-hidden="true" />
            </a>
          </div>
        </figure>
      </div>

      <!-- Dải chỉ số tinh gọn ở chân Hero -->
      <div class="hero-bottom">
        <dl class="hero-strip">
          <div class="strip-item">
            <dt>16 giờ xe lạnh 0–4°C</dt>
            <dd>Từ xưởng sơ chế Đắk Lắk xuyên đêm về TP.HCM</dd>
          </div>
          <div class="strip-item">
            <dt>Sơ chế sạch 100%</dt>
            <dd>Rửa sạch, cắt khúc chuẩn cỡ, không cần đi chợ chiều</dd>
          </div>
          <div class="strip-item">
            <dt>Đủ 5 phần cân bằng</dt>
            <dd>Đạm · Rau · Canh · Tinh bột · Trái cây theo khẩu vị nhà</dd>
          </div>
        </dl>
      </div>
    </div>
  </section>
</template>

<script setup>
import { defineAsyncComponent, onMounted, ref } from 'vue';
import { ArrowDown, ArrowRight } from 'lucide-vue-next';
import { figmaImg } from '../../shared/utils/assets';
import { canUseWebGL } from '../../shared/3d/sceneCore.js';

const Hero3DStage = defineAsyncComponent(() => import('./Hero3DStage.vue'));

const heroImage = figmaImg('meal-mam-com-viet.webp');
const enable3D = ref(false);
const webglReady = ref(false);
const webglFallback = ref(false);

onMounted(() => {
  enable3D.value = canUseWebGL();
});
</script>

<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  background: var(--cinema-bg, #0A0E0C);
  color: var(--cinema-ink, #F3EDE2);
  padding: clamp(20px, 3vw, 40px) 0 0;
  border-bottom: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  min-height: calc(100svh - 68px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.hero-glow {
  position: absolute;
  inset: -12% -10% auto 32%;
  height: 540px;
  background: radial-gradient(ellipse at center, rgba(216, 183, 126, 0.12) 0%, rgba(28, 49, 36, 0.18) 38%, transparent 72%);
  pointer-events: none;
}

.hero-wrap {
  position: relative;
  z-index: 1;
  width: 100%;
  flex: 1 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: clamp(20px, 3.8vw, 52px);
  align-items: center;
  padding: clamp(8px, 1.8vw, 24px) 0 clamp(24px, 3vw, 40px);
}

.hero-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}

.hero-index {
  display: inline-flex;
  align-items: flex-start;
  gap: 8px;
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1.45;
  color: var(--cinema-gold, #D8B77E);
  margin: 0 0 16px;
}

.origin-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--cinema-gold, #D8B77E);
  box-shadow: 0 0 10px rgba(216, 183, 126, 0.7);
  flex-shrink: 0;
  margin-top: 5px;
}

.hero-title {
  font-size: var(--text-hero);
  font-weight: 600;
  line-height: 1.12;
  letter-spacing: -0.01em;
  color: var(--cinema-ink, #F3EDE2);
  margin: 0 0 18px;
  text-wrap: balance;
}

.h1-accent {
  font-style: italic;
  font-weight: 600;
  color: var(--cinema-ember-hover, #E86335);
}

.hero-lead {
  font-size: var(--text-lead);
  line-height: 1.6;
  color: var(--cinema-muted, #A7A092);
  max-width: 48ch;
  margin: 0 0 28px;
  text-wrap: pretty;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 24px;
}

.hero-cta-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 26px;
  border-radius: 999px;
  background: var(--cinema-ember, #D95326);
  color: #FFFDF8;
  font-size: var(--text-body);
  font-weight: 600;
  text-decoration: none;
  box-shadow: 0 12px 28px rgba(217, 83, 38, 0.28);
  transition: background-color 0.18s ease, transform 0.18s ease;
}

.hero-cta-primary:hover {
  background: var(--cinema-ember-hover, #E86335);
  transform: translate3d(0, -1px, 0);
}

.hero-cta-primary :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.hero-cta-secondary {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-size: var(--text-meta);
  font-weight: 600;
  color: var(--cinema-gold, #D8B77E);
  text-decoration: underline;
  text-decoration-color: rgba(216, 183, 126, 0.45);
  text-underline-offset: 4px;
  transition: color 0.16s ease, text-decoration-color 0.16s ease;
}

.hero-cta-secondary:hover {
  color: var(--cinema-ink, #F3EDE2);
  text-decoration-color: var(--cinema-gold, #D8B77E);
}

.hero-figure {
  margin: 0;
  min-width: 0;
}

.hero-media-frame {
  position: relative;
  border-radius: var(--r-md);
  overflow: hidden;
  border: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  background: radial-gradient(circle at 50% 45%, #161D19 0%, #0A0E0C 85%);
  aspect-ratio: 4 / 3;
}

.hero-media-frame.is-3d-live {
  border-color: transparent;
  background: transparent;
}

.hero-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: opacity 0.55s ease;
}

.hero-img.is-stage-ready {
  opacity: 0;
  pointer-events: none;
}

.hero-3d-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
}

.hero-vignette {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  background:
    radial-gradient(ellipse at center, transparent 58%, rgba(10, 14, 12, 0.52) 100%),
    linear-gradient(to top, rgba(10, 14, 12, 0.55) 0%, transparent 28%);
}

.hero-fig-foot {
  margin-top: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.hero-caption {
  margin: 0;
  font-size: var(--text-meta);
  line-height: 1.5;
  color: var(--cinema-muted, #A7A092);
}

.hero-bottom {
  border-top: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.hero-strip {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;
}

.strip-item {
  padding: 18px 20px 20px 0;
  display: grid;
  gap: 4px;
}

.strip-item + .strip-item {
  padding-left: 24px;
  border-left: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.strip-item dt {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--cinema-ink, #F3EDE2);
  font-variant-numeric: lining-nums;
}

.strip-item dd {
  margin: 0;
  font-size: var(--text-meta);
  line-height: 1.5;
  color: var(--cinema-muted, #A7A092);
}

.scroll-cue {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 14px;
  flex-shrink: 0;
  font-size: var(--text-meta);
  font-weight: 600;
  color: var(--cinema-gold, #D8B77E);
  text-decoration: none;
  border: 1px solid rgba(216, 183, 126, 0.24);
  border-radius: 999px;
  transition: border-color 0.16s ease, color 0.16s ease;
}

.scroll-cue:hover {
  border-color: var(--cinema-gold, #D8B77E);
  color: var(--cinema-ink, #F3EDE2);
}

.scroll-cue :deep(svg) {
  display: block;
  flex-shrink: 0;
}

@media (max-width: 1080px) {
  .hero-bottom {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  .scroll-cue {
    display: none;
  }
}

/* Mobile 375x812: ảnh/sân khấu + H1 + CTA nằm gọn ngay màn hình đầu */
@media (max-width: 900px) {
  .hero {
    min-height: auto;
    padding-top: 14px;
  }
  .hero-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
    padding-bottom: 20px;
  }
  .hero-figure {
    order: -1;
  }
  .hero-media-frame {
    aspect-ratio: 16 / 10;
    max-height: 224px;
  }
  .hero-fig-foot,
  .hero-caption {
    display: none;
  }
  .hero-index {
    margin-bottom: 8px;
  }
  .hero-title {
    margin-bottom: 10px;
  }
  .hero-lead {
    font-size: var(--text-body);
    line-height: 1.5;
    margin-bottom: 16px;
  }
  .hero-actions {
    width: 100%;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .hero-cta-primary {
    width: 100%;
  }
  .hero-cta-secondary {
    justify-content: center;
    padding-inline: 52px;
    text-align: center;
  }
  .hero-strip {
    width: 100%;
    grid-template-columns: minmax(0, 1fr);
  }
  .strip-item {
    padding: 14px 0;
  }
  .strip-item + .strip-item {
    padding-left: 0;
    border-left: 0;
    border-top: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-cta-primary,
  .hero-cta-secondary,
  .hero-img,
  .scroll-cue {
    transition: none;
  }
  .hero-cta-primary:hover {
    transform: none;
  }
}
</style>
