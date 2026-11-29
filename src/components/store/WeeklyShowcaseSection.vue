<template>
  <section ref="sectionRef" class="showcase" id="mam-com-mau" aria-labelledby="showcase-heading">
    <div class="wrap">
      <header class="sec-head" data-reveal>
        <p class="sec-index">05 · MỘT VÀI MÂM CƠM TUẦN NÀY</p>
        <div class="head-split">
          <div>
            <h2 id="showcase-heading" class="sec-title font-display">
              Từ bữa cơm quê đến tối cuối tuần đổi vị cùng cả nhà
            </h2>
            <p class="sec-lead">
              Chạm vào từng bức ảnh để xem định lượng thành phần, nguồn gốc nông sản và 3 bước đứng bếp trong 15 phút.
            </p>
          </div>

          <div class="track-controls" aria-label="Điều hướng danh sách món ăn">
            <button
              type="button"
              class="track-btn"
              aria-label="Món trước"
              @click="scrollTrack(-1)"
            >
              <ChevronLeft :size="20" :stroke-width="1.9" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="track-btn"
              aria-label="Món tiếp theo"
              @click="scrollTrack(1)"
            >
              <ChevronRight :size="20" :stroke-width="1.9" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <!-- Dải 5 ảnh độc bản không trùng Hero/Ch3: chạm thẻ mở DishDetailModal.vue, không nút rời -->
      <div ref="trackRef" class="dish-track" data-reveal>
        <button
          v-for="(item, idx) in showcaseDishes"
          :key="item.dish.id"
          type="button"
          class="dish-tile"
          :style="tileTransformStyle(idx)"
          @pointermove="onTileMove($event, idx)"
          @pointerleave="onTileLeave(idx)"
          @click="activeDish = item.dish"
        >
          <div class="tile-media">
            <img
              :src="item.image"
              :alt="item.alt"
              width="880"
              height="660"
              class="tile-img"
              :class="{ 'is-cutout': item.isCutout }"
              loading="lazy"
              decoding="async"
            />
            <div class="tile-vignette" aria-hidden="true"></div>
          </div>
          <div class="tile-meta">
            <span class="tile-origin num">{{ item.dish.terroir_region }} · {{ item.minutes }} phút</span>
            <h3 class="tile-title font-display">{{ item.dish.name }}</h3>
            <p class="tile-note">{{ item.summary }}</p>
          </div>
        </button>
      </div>

      <div class="showcase-more">
        <router-link to="/menus" class="more-link">
          <span>Xem đủ thực đơn Việt &amp; Âu tuần này</span>
          <ArrowRight :size="17" :stroke-width="2" aria-hidden="true" />
        </router-link>
      </div>
    </div>

    <DishDetailModal
      v-if="activeDish"
      :dish="activeDish"
      @close="activeDish = null"
    />
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-vue-next';
import DishDetailModal from '../modals/DishDetailModal.vue';
import { DISHES } from '../../shared/data/catalog';
import { recipeFor } from '../../shared/data/recipes';
import { figmaImg } from '../../shared/utils/assets';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { useScrollReveal } from '../../composables/useScrollReveal';

const sectionRef = ref(null);
const trackRef = ref(null);
useScrollReveal(sectionRef);

const activeDish = ref(null);
const allowTilt = ref(false);
const activeTilt = ref({});

onMounted(() => {
  const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  const finePointer = Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches);
  allowTilt.value = finePointer && !reduced && !isZaloMiniApp();
});

const getMinutes = (id) => recipeFor(id)?.minutes || DISHES[id]?.prepMinutes || 15;

const showcaseDishes = [
  {
    dish: DISHES['D-VEG-001'],
    minutes: getMinutes('D-VEG-001'),
    image: figmaImg('meal-salad-vuon-xanh.webp'),
    alt: 'Bông cải xanh baby Đà Lạt xào giòn xanh mướt cùng nấm hương và xốt dầu hào',
    summary: `Búp cải non giòn ngọt kèm Xốt Xào Dầu Hào Nấm, hoàn hảo khi ghép cùng ${DISHES['D-PRT-002'].name.toLowerCase()}.`,
    isCutout: false,
  },
  {
    dish: DISHES['D-PRT-005'],
    minutes: getMinutes('D-PRT-005'),
    image: figmaImg('brand-salmon-plate.webp'),
    alt: 'Cá bớp biển Vũng Tàu kho tộ săn chắc đậm vị ăn cùng cơm nóng',
    summary: 'Khúc cá biển tươi cắt vừa ăn từ kho lạnh TP.HCM, quyện Xốt Kho Thịt & Cá tiêu thơm ấm vị.',
    isCutout: false,
  },
  {
    dish: DISHES['D-SUP-002'],
    minutes: getMinutes('D-SUP-002'),
    image: figmaImg('brand-chef-bowls.webp'),
    alt: 'Bát canh chua cà chua Đà Lạt thanh mát ăn kèm mâm cơm Việt',
    summary: 'Cà chua Đà Lạt chín cây hòa vị chua thanh dịu cổ họng, cân bằng hoàn hảo các món kho đậm vị.',
    isCutout: false,
  },
  {
    dish: DISHES['D-CRB-005'],
    minutes: getMinutes('D-CRB-005'),
    image: figmaImg('fork-fresh-bite.webp'),
    alt: 'Đĩa Mì Ý xốt cà chua tươi Đà Lạt cho bữa tối cuối tuần đổi vị',
    summary: 'Sợi mì dai nhẹ áo lớp xốt cà chua tươi nấu chậm, đổi gió cuối tuần cho cả gia đình có trẻ nhỏ.',
    isCutout: false,
  },
  {
    dish: DISHES['D-DST-003'],
    minutes: getMinutes('D-DST-003'),
    image: figmaImg('produce-basket-cutout.png'),
    alt: 'Trái cây tráng miệng theo mùa từ nông trại MOVA Fresh',
    summary: 'Cấp đông nhanh -40°C giữ nguyên vị ngọt mọng, bóc gọn tay khép lại bữa tối nhẹ bụng.',
    isCutout: true,
  },
];

function scrollTrack(dir) {
  const el = trackRef.value;
  if (!el) return;
  const step = Math.min(el.clientWidth * 0.85, 420);
  el.scrollBy({ left: dir * step, behavior: 'smooth' });
}

function onTileMove(e, idx) {
  if (!allowTilt.value) return;
  const rect = e.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const px = (e.clientX - rect.left) / rect.width - 0.5;
  const py = (e.clientY - rect.top) / rect.height - 0.5;
  activeTilt.value = {
    ...activeTilt.value,
    [idx]: { rx: (-py * 6).toFixed(2), ry: (px * 8).toFixed(2) },
  };
}

function onTileLeave(idx) {
  if (!activeTilt.value[idx]) return;
  const next = { ...activeTilt.value };
  delete next[idx];
  activeTilt.value = next;
}

function tileTransformStyle(idx) {
  const t = activeTilt.value[idx];
  if (!t) return undefined;
  return {
    transform: `perspective(920px) rotateX(${t.rx}deg) rotateY(${t.ry}deg) translate3d(0, -3px, 0)`,
  };
}
</script>

<style scoped>
.showcase {
  background: var(--cinema-surface, #121815);
  color: var(--cinema-ink, #F3EDE2);
  padding: clamp(44px, 7vw, 96px) 0;
  border-bottom: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.sec-head {
  margin-bottom: clamp(24px, 3.5vw, 36px);
}

.sec-index {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--cinema-gold, #D8B77E);
  margin: 0 0 12px;
}

.head-split {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
}

.sec-title {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--cinema-ink, #F3EDE2);
  max-width: 24ch;
  margin: 0 0 12px;
  text-wrap: balance;
}

.sec-lead {
  font-size: var(--text-body);
  line-height: 1.6;
  color: var(--cinema-muted, #A7A092);
  max-width: 54ch;
  text-wrap: pretty;
}

.track-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.track-btn {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.16));
  background: var(--cinema-surface-2, #161D19);
  color: var(--cinema-ink, #F3EDE2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 0.16s ease, color 0.16s ease;
}

.track-btn:hover {
  border-color: var(--cinema-gold, #D8B77E);
  color: var(--cinema-gold, #D8B77E);
}

.track-btn :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.dish-track {
  display: flex;
  gap: 24px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  padding: 6px 2px 12px;
}

.dish-track::-webkit-scrollbar {
  display: none;
}

.dish-tile {
  flex: 0 0 clamp(268px, 29vw, 370px);
  scroll-snap-align: start;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  text-align: left;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  min-width: 0;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.tile-media {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: var(--r-md, 12px);
  overflow: hidden;
  border: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.14));
  background: radial-gradient(circle at 50% 45%, #232D27 0%, #0E1411 85%);
  margin-bottom: 16px;
}

.tile-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  filter: brightness(0.88) contrast(1.04);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), filter 0.3s ease;
}

.tile-img.is-cutout {
  object-fit: contain;
  padding: 14px;
}

.dish-tile:hover .tile-img {
  transform: scale(1.03);
  filter: brightness(0.96) contrast(1.05);
}

.tile-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse at center, transparent 42%, rgba(10, 14, 12, 0.65) 100%),
    linear-gradient(to top, rgba(10, 14, 12, 0.82) 0%, transparent 52%);
}

.tile-meta {
  display: grid;
  gap: 6px;
}

.tile-origin {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--cinema-gold, #D8B77E);
}

.tile-title {
  font-size: var(--text-h3);
  font-weight: 600;
  line-height: 1.28;
  color: var(--cinema-ink, #F3EDE2);
  transition: color 0.16s ease;
}

.dish-tile:hover .tile-title {
  color: var(--cinema-ember-hover, #E86335);
}

.tile-note {
  font-size: var(--text-meta);
  line-height: 1.55;
  color: var(--cinema-muted, #A7A092);
  text-wrap: pretty;
}

.showcase-more {
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.more-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--cinema-gold, #D8B77E);
  text-decoration: underline;
  text-decoration-color: rgba(216, 183, 126, 0.45);
  text-underline-offset: 4px;
  transition: color 0.16s ease, text-decoration-color 0.16s ease;
}

.more-link:hover {
  color: var(--cinema-ink, #F3EDE2);
  text-decoration-color: var(--cinema-gold, #D8B77E);
}

.more-link :deep(svg) {
  display: block;
  flex-shrink: 0;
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

@media (max-width: 900px) {
  .head-split {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tile-img,
  .dish-tile,
  [data-reveal].reveal-pending {
    transition: none;
    transform: none;
    opacity: 1;
  }
  .dish-tile:hover .tile-img {
    transform: none;
  }
}
</style>
