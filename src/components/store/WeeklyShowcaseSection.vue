<template>
  <section ref="sectionRef" class="showcase" id="mam-com-mau" aria-labelledby="showcase-heading">
    <div class="wrap">
      <header class="sec-head" data-reveal>
        <p class="sec-index">05 · MỘT VÀI MÂM CƠM TUẦN NÀY</p>
        <div class="head-split">
          <h2 id="showcase-heading" class="sec-title font-display">
            Từ bữa cơm quê đến tối cuối tuần đổi vị cùng cả nhà
          </h2>
          <p class="sec-lead">
            Chạm vào từng bức ảnh để xem định lượng từng thành phần, nguồn gốc nông sản và 3 bước đứng bếp trong 15 phút.
          </p>
        </div>
      </header>

      <!-- 3 ô biên tập sạch: chạm cả ô để mở DishDetailModal.vue, không nút Chi tiết rời, không sticker đè ảnh -->
      <div class="dish-grid" data-reveal>
        <button
          v-for="item in showcaseDishes"
          :key="item.dish.id"
          type="button"
          class="dish-tile"
          @click="activeDish = item.dish"
        >
          <div class="tile-media">
            <img
              :src="item.image"
              :alt="item.alt"
              width="880"
              height="660"
              class="tile-img"
              loading="lazy"
              decoding="async"
            />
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
import { ref } from 'vue';
import { ArrowRight } from 'lucide-vue-next';
import DishDetailModal from '../modals/DishDetailModal.vue';
import { DISHES } from '../../shared/data/catalog';
import { recipeFor } from '../../shared/data/recipes';
import { figmaImg } from '../../shared/utils/assets';
import { useScrollReveal } from '../../composables/useScrollReveal';

const sectionRef = ref(null);
useScrollReveal(sectionRef);

const activeDish = ref(null);
const getMinutes = (id) => recipeFor(id)?.minutes || DISHES[id]?.prepMinutes || 15;

const showcaseDishes = [
  {
    dish: DISHES['D-PRT-001'],
    minutes: getMinutes('D-PRT-001'),
    image: figmaImg('meal-mam-com-viet.webp'),
    alt: 'Mâm cơm Việt với ba rọi heo thảo mộc Đắk Lắk kho củ sen, canh rau củ và rau xào',
    summary: 'Đậm đà Xốt Kho Tàu Củ Sen, dịu vị khi ghép cùng cải xanh xào và gạo thơm ST25.'
  },
  {
    dish: DISHES['D-PRT-003'],
    minutes: getMinutes('D-PRT-003'),
    image: figmaImg('meal-ga-nuong-mat-ong.webp'),
    alt: 'Gà đồi thả vườn Đắk Lắk nướng sả mật ong rừng trên đĩa gốm cùng cải chip',
    summary: 'Da vàng óng mật ong rừng, thơm sả gừng; ăn hợp cả cơm trắng lẫn khoai mật Krông Búk.'
  },
  {
    dish: DISHES['D-VEG-001'],
    minutes: getMinutes('D-VEG-001'),
    image: figmaImg('meal-salad-vuon-xanh.webp'),
    alt: 'Rau củ hữu cơ Đà Lạt tươi giòn cho bữa cơm gia đình cân bằng vị giác',
    summary: `Búp cải non giòn ngọt kèm Xốt Xào Dầu Hào Nấm, hoàn hảo khi ghép với ${DISHES['D-PRT-002'].name.toLowerCase()}.`
  }
];
</script>

<style scoped>
.showcase {
  background: var(--sand);
  color: var(--ink-dark);
  padding: clamp(36px, 6.5vw, 92px) 0;
  border-bottom: 1px solid var(--line);
}

.sec-head {
  margin-bottom: 36px;
}

.sec-index {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--muted);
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
  color: var(--ink-dark);
  text-wrap: balance;
}

.sec-lead {
  font-size: var(--text-body);
  line-height: 1.65;
  color: var(--muted);
  text-wrap: pretty;
}

.dish-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 28px;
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
}

.tile-media {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: var(--r-md);
  overflow: hidden;
  border: 1px solid var(--line-strong);
  background: var(--cream-warm);
  margin-bottom: 16px;
}

.tile-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}

.dish-tile:hover .tile-img {
  transform: scale(1.03);
}

.tile-meta {
  display: grid;
  gap: 6px;
}

.tile-origin {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--green-d);
}

.tile-title {
  font-size: var(--text-h3);
  font-weight: 600;
  line-height: 1.28;
  color: var(--ink-dark);
  transition: color 0.16s ease;
}

.dish-tile:hover .tile-title {
  color: var(--red-orange-d);
}

.tile-note {
  font-size: var(--text-meta);
  line-height: 1.55;
  color: var(--muted);
  text-wrap: pretty;
}

.showcase-more {
  margin-top: 36px;
  padding-top: 24px;
  border-top: 1px solid var(--line);
}

.more-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--ink-dark);
  text-decoration: underline;
  text-decoration-color: var(--line-strong);
  text-underline-offset: 4px;
  transition: color 0.16s ease, text-decoration-color 0.16s ease;
}

.more-link:hover {
  color: var(--red-orange-d);
  text-decoration-color: var(--red-orange-d);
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
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .dish-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 32px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tile-img,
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
