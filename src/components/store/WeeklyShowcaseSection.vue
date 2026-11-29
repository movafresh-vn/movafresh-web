<template>
  <section ref="sectionRef" class="showcase" id="mam-com-mau" aria-labelledby="showcase-heading">
    <div class="wrap">
      <header class="sec-head" data-reveal>
        <p class="sec-index">05 · HAI MÂM CƠM ĐẶC TRƯNG TUẦN NÀY</p>
        <div class="head-split">
          <h2 id="showcase-heading" class="sec-title font-display">
            Từ niêu thịt kho quê đến gà đồi mật ong rừng
          </h2>
          <p class="sec-lead">
            Bấm vào từng bức ảnh để xem chi tiết định lượng từng gram, nguồn gốc nông sản Đắk Lắk và 3 bước nấu gọn trong 15 phút.
          </p>
        </div>
      </header>

      <!-- Chỉ hiển thị các món có ảnh thật khớp 100% đúng tên món ngoài đời -->
      <div class="dish-grid" data-reveal>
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
              width="960"
              height="720"
              class="tile-img"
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
          <span>Khám phá trọn bộ thực đơn Việt &amp; Âu tuần này</span>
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
import { ArrowRight } from 'lucide-vue-next';
import DishDetailModal from '../modals/DishDetailModal.vue';
import { DISHES } from '../../shared/data/catalog';
import { recipeFor } from '../../shared/data/recipes';
import { figmaImg } from '../../shared/utils/assets';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { useScrollReveal } from '../../composables/useScrollReveal';

const sectionRef = ref(null);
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
    dish: DISHES['D-PRT-001'],
    minutes: getMinutes('D-PRT-001'),
    image: figmaImg('meal-mam-com-viet.webp'),
    alt: 'Mâm cơm Việt với ba rọi heo thảo mộc Đắk Lắk kho củ sen, canh rau củ và gạo thơm ST25',
    summary: 'Đậm đà Xốt Kho Tàu Củ Sen, dịu vị khi ghép cùng Cải ngọt hữu cơ Đắk Lắk xào tỏi và Gạo thơm ST25.'
  },
  {
    dish: DISHES['D-PRT-003'],
    minutes: getMinutes('D-PRT-003'),
    image: figmaImg('meal-ga-nuong-mat-ong.webp'),
    alt: 'Đĩa gà đồi thả vườn Đắk Lắk nướng sả mật ong rừng dùng kèm cải chip nướng và gừng tươi',
    summary: 'Da vàng óng mật ong rừng, thơm sả gừng; ăn hợp cả cơm gạo ST25 lẫn Khoai lang mật Krông Búk.'
  }
];

function onTileMove(e, idx) {
  if (!allowTilt.value) return;
  const rect = e.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const px = (e.clientX - rect.left) / rect.width - 0.5;
  const py = (e.clientY - rect.top) / rect.height - 0.5;
  activeTilt.value = {
    ...activeTilt.value,
    [idx]: { rx: (-py * 5).toFixed(2), ry: (px * 6).toFixed(2) },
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
  margin-bottom: clamp(24px, 3.5vw, 38px);
}

.sec-index {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--cinema-gold, #D8B77E);
  margin: 0 0 12px;
}

.head-split {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 24px;
  align-items: end;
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

.sec-lead {
  font-size: var(--text-body);
  line-height: 1.62;
  color: var(--cinema-muted, #A7A092);
  text-wrap: pretty;
  margin: 0;
}

.dish-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(22px, 3vw, 34px);
}

.dish-tile {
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
  background: #0E1411;
  margin-bottom: 16px;
}

.tile-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  filter: brightness(0.92) contrast(1.03);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), filter 0.3s ease;
}

.dish-tile:hover .tile-img {
  transform: scale(1.03);
  filter: brightness(0.98) contrast(1.04);
}

.tile-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse at center, transparent 48%, rgba(10, 14, 12, 0.56) 100%),
    linear-gradient(to top, rgba(10, 14, 12, 0.72) 0%, transparent 42%);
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
  .head-split,
  .dish-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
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
