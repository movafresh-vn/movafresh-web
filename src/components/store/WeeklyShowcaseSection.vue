<template>
  <section ref="sectionRef" class="showcase-warm" id="mam-com-mau" aria-labelledby="showcase-heading">
    <div class="wrap">
      <header class="sec-head" data-reveal>
        <p class="sec-index">05 · HAI MÂM CƠM ĐẶC TRƯNG TUẦN NÀY</p>
        <div class="head-split">
          <h2 id="showcase-heading" class="sec-title font-display">
            Từ niêu thịt kho quê đến gà thả vườn mật ong rừng
          </h2>
          <p class="sec-lead">
            Bấm vào từng bức ảnh để xem chi tiết định lượng từng gram, nguồn nguyên liệu và 3 bước nấu gọn trong 15 phút.
          </p>
        </div>
      </header>

      <div class="dish-grid" data-reveal>
        <button
          v-for="(item, idx) in showcaseDishes"
          :key="item.dish.id"
          type="button"
          class="dish-tile"
          :class="{ 'is-tilting': Boolean(activeTilt[idx]) }"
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
            <span class="tile-glare" aria-hidden="true"></span>
          </div>
          <div class="tile-meta">
            <span class="tile-origin num">Sơ chế sẵn · {{ item.minutes }} phút</span>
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
      clean-home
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
import { useObserveChapterTheme } from '../../composables/useHomeChapterTheme';

const sectionRef = ref(null);
useScrollReveal(sectionRef);
useObserveChapterTheme(sectionRef, 'cream', 'showcase');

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
    dish: {
      ...DISHES['D-PRT-001'],
      name: 'Ba rọi heo thảo mộc kho củ sen',
      terroir_region: 'Nông trại tuyển chọn',
      terroir_story:
        'Heo được nuôi bằng cám thảo mộc tự nhiên cho thớ thịt săn chắc, tỷ lệ nạc mỡ cân bằng và không tanh. Kết hợp cùng củ sen tươi giòn ngọt và xốt kho tàu truyền thống, mang lại mâm cơm đậm đà chuẩn vị cơm nhà.',
    },
    minutes: getMinutes('D-PRT-001'),
    image: figmaImg('meal-mam-com-viet.webp'),
    alt: 'Mâm cơm Việt với ba rọi heo thảo mộc kho củ sen, canh rau củ và gạo thơm ST25',
    summary: 'Đậm đà Xốt Kho Tàu Củ Sen, dịu vị khi ghép cùng cải ngọt hữu cơ xào tỏi và gạo thơm ST25.',
  },
  {
    dish: {
      ...DISHES['D-PRT-003'],
      name: 'Gà thả vườn nướng sả mật ong rừng',
      terroir_region: 'Sơ chế chuẩn sạch',
      terroir_story:
        'Gà thả vườn vận động tự nhiên giúp thớ thịt săn chắc và giữ vị ngọt dịu. Mật ong hoa rừng nguyên chất quyện cùng sả gừng tươi tạo nên hương thơm vàng óng chuẩn cơm gia đình.',
      portion_specs: {
        ...DISHES['D-PRT-003'].portion_specs,
        size_detail: 'Ức và đùi gà thả vườn lọc xương thái con thoi 2.5x5cm, sơ chế sạch da và ướp lạnh nhanh',
      },
    },
    minutes: getMinutes('D-PRT-003'),
    image: figmaImg('meal-ga-nuong-mat-ong.webp'),
    alt: 'Đĩa gà thả vườn nướng sả mật ong rừng dùng kèm cải chip nướng và gừng tươi',
    summary: 'Da vàng óng mật ong rừng, thơm sả gừng; ăn hợp cả cơm gạo ST25 lẫn khoai lang mật nướng.',
  },
];

function onTileMove(e, idx) {
  if (!allowTilt.value) return;
  const rect = e.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const px = (e.clientX - rect.left) / rect.width - 0.5;
  const py = (e.clientY - rect.top) / rect.height - 0.5;
  // Khóa góc nghiêng tối đa ±4deg cùng tọa độ phản chiếu ánh sáng mềm
  activeTilt.value = {
    ...activeTilt.value,
    [idx]: {
      rx: Math.max(-4, Math.min(4, -py * 8)).toFixed(2),
      ry: Math.max(-4, Math.min(4, px * 8)).toFixed(2),
      gx: `${((px + 0.5) * 100).toFixed(1)}%`,
      gy: `${((py + 0.5) * 100).toFixed(1)}%`,
    },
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
    '--glare-x': t.gx,
    '--glare-y': t.gy,
  };
}
</script>

<style scoped>
.showcase-warm {
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
  padding: clamp(48px, 7vw, 96px) 0;
  border-bottom: 1px solid var(--warm-hairline, rgba(24, 32, 27, 0.14));
}

.sec-head {
  margin-bottom: clamp(24px, 3.5vw, 38px);
}

.sec-index {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--warm-brown, #543F18);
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
  color: var(--warm-ink, #18201B);
  margin: 0;
  text-wrap: balance;
}

.sec-lead {
  font-size: var(--text-body);
  line-height: 1.62;
  color: var(--warm-brown, #543F18);
  text-wrap: pretty;
  margin: 0;
}

.dish-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(24px, 3.2vw, 36px);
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
  border-radius: var(--r-lg, 20px);
  overflow: hidden;
  border: 1px solid var(--warm-hairline, rgba(24, 32, 27, 0.14));
  background: #EFEAD7;
  box-shadow: 0 18px 40px rgba(84, 63, 24, 0.12);
  margin-bottom: 16px;
}

.tile-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);
}

.tile-glare {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  background: radial-gradient(
    circle 210px at var(--glare-x, 50%) var(--glare-y, 50%),
    rgba(249, 247, 236, 0.26) 0%,
    rgba(248, 145, 34, 0.08) 42%,
    rgba(249, 247, 236, 0) 75%
  );
  transition: opacity 0.28s ease;
}

.dish-tile.is-tilting .tile-glare {
  opacity: 1;
}

.dish-tile:hover .tile-img {
  transform: scale(1.04);
}

.tile-meta {
  display: grid;
  gap: 6px;
}

.tile-origin {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--warm-brown, #543F18);
}

.tile-title {
  font-size: var(--text-h3);
  font-weight: 600;
  line-height: 1.28;
  color: var(--warm-ink, #18201B);
  transition: color 0.16s ease;
}

.dish-tile:hover .tile-title {
  color: var(--warm-brown, #543F18);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.tile-note {
  font-size: var(--text-meta);
  line-height: 1.55;
  color: var(--warm-brown, #543F18);
  text-wrap: pretty;
}

.showcase-more {
  margin-top: 34px;
  padding-top: 24px;
  border-top: 1px solid var(--warm-hairline, rgba(24, 32, 27, 0.14));
}

.more-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 20px;
  border-radius: 999px;
  background: var(--warm-ink, #18201B);
  color: var(--warm-cream, #F9F7EC);
  font-size: var(--text-meta);
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.16s ease, color 0.16s ease;
}

.more-link:hover {
  background: var(--warm-carrot, #F25A29);
  color: var(--warm-cream, #F9F7EC);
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
  .showcase-warm {
    padding-bottom: 84px;
  }
  .head-split,
  .dish-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tile-img,
  .dish-tile,
  .more-link,
  [data-reveal].reveal-pending {
    transition: none;
    transform: none;
    opacity: 1;
  }
  .tile-glare {
    display: none;
  }
  .dish-tile:hover .tile-img {
    transform: none;
  }
}
</style>
