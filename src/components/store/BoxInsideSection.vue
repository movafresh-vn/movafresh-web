<template>
  <section ref="sectionRef" class="box-band" id="ben-trong" aria-labelledby="box-heading">
    <div class="box-ambient" aria-hidden="true"></div>
    <div class="wrap box-wrap">
      <div class="box-grid-layout">
        <!-- Cột Trái: Sân khấu Hộp MOVA WebGL nguyên khối trên nền obsidian (không đóng khung thẻ trắng) -->
        <div class="box-stage-col">
          <div v-if="enable3D && !webglFallback" class="webgl-open-stage">
            <MovaBoxWebGL
              :open-progress="boxProgress"
              :manual-open="isManualOpen"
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
                :aria-pressed="isManualOpen ? 'true' : 'false'"
                @click="isManualOpen = !isManualOpen"
              >
                {{ isManualOpen ? 'Thu gọn nắp hộp' : 'Mở & Tách lớp 3D' }}
              </button>

              <span class="drag-whisper">Kéo trên hộp để xoay 360°</span>
            </div>
          </div>

          <MovaBox3D v-else />
        </div>

        <!-- Cột Phải: 4 lớp bên trong hộp đặt trực tiếp trên nền tối -->
        <div class="box-narrative">
          <p class="box-index">04 · MỞ HỘP GIAO BUỔI SÁNG</p>
          <h2 id="box-heading" class="box-title font-display">
            Mọi thứ được xếp lớp gọn gàng để bạn chỉ mất 30 giây cất vào tủ lạnh.
          </h2>
          <p class="box-lead">
            Thùng cách nhiệt 3 lớp kèm đá gel -18°C giữ mát ổn định nhiều giờ, kể cả khi bạn nhận hộp từ sáng sớm trước giờ đi làm. Trên mỗi khay thực tế tại nhà máy đã dán sẵn tem màu phân loại giúp cất gọn đúng chỗ chỉ trong nháy mắt.
          </p>

          <ul class="box-layers-list">
            <li class="layer-row">
              <span class="layer-ico" aria-hidden="true"><UtensilsCrossed :size="18" :stroke-width="1.8" /></span>
              <div>
                <b>Đạm tươi cắt miếng chuẩn cỡ</b>
                <p>Hút chân không từng bữa theo khẩu phần nhà bạn — mở túi là vào chảo.</p>
              </div>
            </li>
            <li class="layer-row">
              <span class="layer-ico" aria-hidden="true"><Leaf :size="18" :stroke-width="1.8" /></span>
              <div>
                <b>Rau củ sạch &amp; trái cây theo mùa</b>
                <p>Rau rửa sạch bỏ cuống; trái cây gọn tay như chuối chín cây hoặc vải thiều cấp đông sâu.</p>
              </div>
            </li>
            <li class="layer-row">
              <span class="layer-ico" aria-hidden="true"><Sparkles :size="18" :stroke-width="1.8" /></span>
              <div>
                <b>Gói xốt MOVA đặc biệt</b>
                <p>Pha chuẩn gram theo công thức đầu bếp; không đóng gói gia vị bếp cơ bản dư thừa.</p>
              </div>
            </li>
            <li class="layer-row">
              <span class="layer-ico" aria-hidden="true"><Snowflake :size="18" :stroke-width="1.8" /></span>
              <div>
                <b>Thùng bảo ôn 3 lớp &amp; đá gel</b>
                <p>Giữ lạnh suốt chuyến xe đêm từ Đắk Lắk và nhiều giờ sau khi bàn giao tận cửa.</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue';
import { Leaf, Snowflake, Sparkles, UtensilsCrossed } from 'lucide-vue-next';
import { canUseWebGL } from '../../shared/3d/sceneCore.js';
import MovaBox3D from './MovaBox3D.vue';

const MovaBoxWebGL = defineAsyncComponent(() => import('./MovaBoxWebGL.vue'));

const sectionRef = ref(null);
const enable3D = ref(false);
const webglFallback = ref(false);
const boxProgress = ref(0.25);
const isManualOpen = ref(false);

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
      start: 'top 76%',
      end: 'center 38%',
      scrub: true,
      onUpdate: (self) => {
        boxProgress.value = self.progress;
      },
    });
    scrollCleanup = () => st.kill();
  } catch {
    boxProgress.value = 0.85;
  }
});

onBeforeUnmount(() => {
  if (scrollCleanup) {
    scrollCleanup();
    scrollCleanup = null;
  }
});
</script>

<style scoped>
.box-band {
  position: relative;
  overflow: hidden;
  background: var(--cinema-bg, #0A0E0C);
  color: var(--cinema-ink, #F3EDE2);
  padding: clamp(44px, 7vw, 100px) 0;
  border-bottom: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.box-ambient {
  position: absolute;
  inset: 0 auto 0 -8%;
  width: 62%;
  background: radial-gradient(ellipse at 45% 48%, rgba(216, 183, 126, 0.1) 0%, rgba(26, 46, 35, 0.18) 38%, transparent 72%);
  pointer-events: none;
}

.box-wrap {
  position: relative;
  z-index: 1;
}

.box-grid-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(0, 0.82fr);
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
  background: rgba(162, 212, 207, 0.1);
  border: 1px solid rgba(162, 212, 207, 0.28);
  color: #B9E3DE;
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
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid var(--cinema-gold, #D8B77E);
  background: rgba(216, 183, 126, 0.12);
  color: var(--cinema-ink, #F3EDE2);
  font-size: var(--text-meta);
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.18s ease, border-color 0.18s ease;
}

.box-toggle-btn[aria-pressed='true'],
.box-toggle-btn:hover {
  background: var(--cinema-ember, #D95326);
  border-color: var(--cinema-ember, #D95326);
  color: #FFFDF8;
}

.drag-whisper {
  font-size: var(--text-meta);
  color: var(--cinema-muted, #A7A092);
}

.box-narrative {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.box-index {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--cinema-gold, #D8B77E);
  margin: 0 0 12px;
}

.box-title {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--cinema-ink, #F3EDE2);
  margin: 0 0 16px;
  text-wrap: balance;
}

.box-lead {
  font-size: var(--text-body);
  line-height: 1.65;
  color: var(--cinema-muted, #A7A092);
  margin: 0 0 24px;
  max-width: 52ch;
  text-wrap: pretty;
}

.box-layers-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.layer-row {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 15px 0;
  border-bottom: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.layer-ico {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid rgba(216, 183, 126, 0.25);
  background: rgba(216, 183, 126, 0.08);
  color: var(--cinema-gold, #D8B77E);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.layer-ico :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.layer-row b {
  display: block;
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--cinema-ink, #F3EDE2);
  margin-bottom: 3px;
}

.layer-row p {
  font-size: var(--text-meta);
  line-height: 1.5;
  color: var(--cinema-muted, #A7A092);
}

@media (max-width: 980px) {
  .box-grid-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .box-ambient {
    width: 100%;
    inset: 0 0 auto 0;
    height: 460px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .box-toggle-btn {
    transition: none;
  }
}
</style>
