<template>
  <section ref="sectionRef" class="philosophy" id="triet-ly-mam-com" aria-labelledby="philosophy-heading">
    <div class="wrap">
      <header class="sec-head" data-reveal>
        <p class="sec-index">02 · TRIẾT LÝ PHỐI MÓN TRÊN MÂM CƠM VIỆT</p>
        <h2 id="philosophy-heading" class="sec-title font-display">
          Năm sắc, năm vị — như một mâm ngũ quả trên bàn ăn tối
        </h2>
        <p class="sec-lead">
          Vị đậm của niêu thịt kho cần đĩa rau xanh dịu lại; bát canh thanh mở đường cho hạt cơm dẻo; và chút ngọt tự nhiên cuối bữa giúp vị giác nhẹ nhõm. Đầu bếp MOVA sắp sẵn sự ăn ý ấy trong từng bữa cơm.
        </p>
      </header>

      <div class="philosophy-split">
        <!-- Cột Trái (60%): Sân khấu Mâm gốm 3D tương tác (hoặc ảnh gốm tối cho ZMP) -->
        <div class="tray-stage-col">
          <div class="tray-stage-card">
            <FiveElementTray3D
              v-if="enable3D && !webglFallback"
              :model-value="activeIndex"
              :vessels="trayVessels"
              @update:model-value="selectTab"
              @fallback="webglFallback = true"
            />
            <div v-else class="tray-fallback-frame">
              <img
                :src="activeVessel.image"
                :alt="activePart.roleTitle"
                width="800"
                height="600"
                class="tray-fallback-img"
                loading="lazy"
                decoding="async"
              />
              <div class="tray-fallback-vignette" aria-hidden="true"></div>
            </div>

            <div class="tray-stage-caption">
              <span class="caption-badge num">{{ activePart.num }} / 05</span>
              <span class="caption-hint">
                {{ enable3D && !webglFallback ? 'Chạm vào từng bát gốm hoặc chọn thẻ bên phải để xoay mâm' : activePart.label }}
              </span>
            </div>
          </div>
        </div>

        <!-- Cột Phải (40%): Tablist ARIA + Thẻ dẫn chuyện tinh gọn -->
        <div class="tray-editorial-col">
          <div
            ref="tablistRef"
            class="tray-tablist"
            role="tablist"
            aria-label="Năm thành phần trên mâm cơm Việt"
          >
            <button
              v-for="(part, idx) in trayParts"
              :id="`tab-${part.id}`"
              :key="part.id"
              type="button"
              role="tab"
              class="tray-tab"
              :aria-selected="activeIndex === idx ? 'true' : 'false'"
              :tabindex="activeIndex === idx ? 0 : -1"
              @click="selectTab(idx)"
              @keydown="onTabKeydown($event, idx)"
            >
              <span class="tab-code num">{{ part.num }}</span>
              <span>{{ part.shortLabel }}</span>
            </button>
          </div>

          <div
            :id="`panel-${activePart.id}`"
            role="tabpanel"
            :aria-labelledby="`tab-${activePart.id}`"
            tabindex="0"
            class="tray-panel"
          >
            <Transition name="tray-fade" mode="out-in">
              <div :key="activePart.id" class="editorial-card">
                <p class="col-label">{{ activePart.label }}</p>
                <h3 class="col-title font-display">{{ activePart.roleTitle }}</h3>
                <p class="col-copy">{{ activePart.roleCopy }}</p>

                <ul class="dish-pair-list">
                  <li v-for="item in activePart.pairings" :key="item.dish.id" class="pair-item">
                    <div class="pair-head">
                      <b class="pair-name">{{ item.dish.name }}</b>
                      <span class="pair-meta num">
                        {{ item.dish.terroir_region }} · {{ item.dish.nutrition_per_serving.calories }} kcal
                      </span>
                    </div>
                    <p class="pair-note">{{ item.why }}</p>
                  </li>
                </ul>

                <div class="chef-whisper">
                  <p class="whisper-head">{{ activePart.chefHeading }}</p>
                  <p class="whisper-copy">{{ activePart.chefNote }}</p>
                  <p v-if="activePart.sauceLine" class="sauce-pill-line">
                    <Sparkles :size="15" :stroke-width="2" aria-hidden="true" />
                    <span>{{ activePart.sauceLine }}</span>
                  </p>
                </div>
              </div>
            </Transition>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, defineAsyncComponent, onMounted, ref } from 'vue';
import { Sparkles } from 'lucide-vue-next';
import { DISHES, SAUCES } from '../../shared/data/catalog';
import { figmaImg } from '../../shared/utils/assets';
import { canUseWebGL } from '../../shared/3d/sceneCore.js';
import { useScrollReveal } from '../../composables/useScrollReveal';

const FiveElementTray3D = defineAsyncComponent(() => import('./FiveElementTray3D.vue'));

const sectionRef = ref(null);
const tablistRef = ref(null);
useScrollReveal(sectionRef);

const activeIndex = ref(0);
const enable3D = ref(false);
const webglFallback = ref(false);

onMounted(() => {
  enable3D.value = canUseWebGL();
});

const trayVessels = [
  { id: 'protein', image: figmaImg('meal-mam-com-viet.webp') },
  { id: 'veg', image: figmaImg('meal-salad-vuon-xanh.webp') },
  { id: 'soup', image: figmaImg('brand-chef-bowls.webp') },
  { id: 'carb', image: figmaImg('fork-fresh-bite.webp') },
  { id: 'dessert', image: figmaImg('produce-basket-cutout.png') },
];

const trayParts = [
  {
    id: 'protein',
    num: '01',
    shortLabel: 'Đạm',
    label: '01 · Đậm đà (Đạm)',
    roleTitle: 'Điểm neo vị giác cho cả bàn ăn',
    roleCopy:
      'Món mặn khơi mùi thơm ngay khi mở nắp chảo, cung cấp 26g–34g đạm mỗi khẩu phần và dẫn vị cho cả mâm cơm nhờ tiêu đen, sả và mật ong vùng cao.',
    pairings: [
      {
        dish: DISHES['D-PRT-001'],
        why: `Cân vị béo với ${DISHES['D-VEG-002'].name.toLowerCase()} và ${DISHES['D-SUP-002'].name.toLowerCase()}.`
      },
      {
        dish: DISHES['D-PRT-002'],
        why: `Thịt thăn mềm nồng tiêu sọ Chư Sê, ghép mượt cùng ${DISHES['D-CRB-004'].name.toLowerCase()}.`
      }
    ],
    chefHeading: 'Khóa trọn 15 phút trên đúng 1 chiếc chảo',
    chefNote:
      'Thịt cá cắt miếng chuẩn độ chín đồng đều; nhà bạn luôn có sẵn mắm, muối, dầu ăn nên MOVA không đóng gói lẻ gây rách vỡ.',
    sauceLine: `${SAUCES['XOT-01'].name} (${SAUCES['XOT-01'].grams}g) · ${SAUCES['XOT-02'].name} (${SAUCES['XOT-02'].grams}g)`
  },
  {
    id: 'veg',
    num: '02',
    shortLabel: 'Rau',
    label: '02 · Thanh mát (Rau)',
    roleTitle: 'Nhịp thở xanh cân bằng vị béo',
    roleCopy:
      'Rau củ vùng cao làm dịu đầu lưỡi sau món mặn. Xào lửa lớn sau cùng trên phần hương ấm của chảo giữ trọn sắc xanh và độ giòn tự nhiên.',
    pairings: [
      {
        dish: DISHES['D-VEG-001'],
        why: 'Búp cải non ngọt thân, thấm đều xốt dầu hào nấm chỉ sau 7 phút đảo chảo.'
      },
      {
        dish: DISHES['D-VEG-002'],
        why: 'Cải ngọt đất đỏ nhặt sạch tận cuống, mở túi trút thẳng vào chảo nóng.'
      }
    ],
    chefHeading: 'Sơ chế sạch tận cuống tại xưởng Đắk Lắk',
    chefNote:
      'Lá úa, gốc già và bụi đất được loại bỏ hoàn toàn trước khi đóng gói — buổi chiều không cần đứng nhặt rau.',
    sauceLine: `${SAUCES['XOT-04'].name} (${SAUCES['XOT-04'].grams}g) tách riêng từng bữa`
  },
  {
    id: 'soup',
    num: '03',
    shortLabel: 'Canh',
    label: '03 · Dịu ấm (Canh)',
    roleTitle: 'Cầu nối làm mềm từng thìa cơm',
    roleCopy:
      'Bát canh nóng giúp cổ họng dịu lại giữa các món mặn, tạo cảm giác thư thả cho bữa cơm gia đình có trẻ nhỏ và người lớn tuổi.',
    pairings: [
      {
        dish: DISHES['D-SUP-001'],
        why: 'Xương sườn non chần sạch hòa vị béo bùi của bí đỏ cao nguyên.'
      },
      {
        dish: DISHES['D-SUP-002'],
        why: `Vị chua dịu từ cà chua Đà Lạt cân hoàn hảo với ${DISHES['D-PRT-005'].name.toLowerCase()}.`
      }
    ],
    chefHeading: 'Thanh nước trong 10 phút đứng bếp',
    chefNote:
      'Sườn non và rau củ cắt đều độ chín, không cần ninh 2 tiếng vào cuối ngày bận rộn.',
    sauceLine: `${SAUCES['XOT-03'].name} (${SAUCES['XOT-03'].grams}g) cho vị chua thanh`
  },
  {
    id: 'carb',
    num: '04',
    shortLabel: 'Tinh bột',
    label: '04 · Chắc dạ (Tinh bột)',
    roleTitle: 'Nền ấm linh hoạt theo từng món mặn',
    roleCopy:
      'Mỗi món đạm đều có gợi ý tinh bột ăn ý từ hạt cơm ST25 đến bún gạo Ea Kar hay khoai mật cho nhà ăn nhẹ bụng.',
    pairings: [
      {
        dish: DISHES['D-CRB-001'],
        why: 'Hạt cơm dẻo thơm hương lá dứa nhẹ, nâng vị mọi món kho Việt.'
      },
      {
        dish: DISHES['D-CRB-002'],
        why: `Sợi bún gạo Ea Kar dai vừa độ, hợp nhất với ${DISHES['D-PRT-005'].name.toLowerCase()}.`
      }
    ],
    chefHeading: 'Đổi tinh bột mượt mà cho cả món Việt lẫn món Âu',
    chefNote:
      `Cuối tuần đổi vị sang ${DISHES['D-WST-001'].name.toLowerCase()}, tinh bột tự động phối hợp sang ${DISHES['D-CRB-005'].name.toLowerCase()}.`,
    sauceLine: ''
  },
  {
    id: 'dessert',
    num: '05',
    shortLabel: 'Tráng miệng',
    label: '05 · Ngọt hậu (Tráng miệng)',
    roleTitle: 'Dư vị thanh sạch khép lại bữa tối',
    roleCopy:
      'Chút ngọt chín tự nhiên rửa trôi dầu mỡ còn vương trên vòm miệng, thay đồ ngọt công nghiệp để cả nhà nhẹ bụng trước giờ nghỉ.',
    pairings: [
      {
        dish: DISHES['D-DST-002'],
        why: 'Chuối chín cây thu hoạch tại vườn Cư M’gar, vị ngọt êm và giàu kali.'
      },
      {
        dish: DISHES['D-DST-003'],
        why: 'Cấp đông nhanh -40°C giữ nguyên cấu trúc quả; hâm vi sóng 1 phút tươi ~90%.'
      }
    ],
    chefHeading: 'Trái cây gọn tay, không gọt vỏ cầu kỳ',
    chefNote:
      'Đầu bếp chọn các loại quả bóc gọn trong 1 phút, không thâm nát hay chảy nhựa trên bàn ăn.',
    sauceLine: ''
  }
];

const activePart = computed(() => trayParts[activeIndex.value] || trayParts[0]);
const activeVessel = computed(() => trayVessels[activeIndex.value] || trayVessels[0]);

function selectTab(idx) {
  activeIndex.value = idx;
  const listEl = tablistRef.value;
  const target = listEl?.children?.[idx];
  target?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}

function onTabKeydown(event, idx) {
  const len = trayParts.length;
  let nextIdx = null;
  if (event.key === 'ArrowRight') nextIdx = (idx + 1) % len;
  else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + len) % len;
  else if (event.key === 'Home') nextIdx = 0;
  else if (event.key === 'End') nextIdx = len - 1;

  if (nextIdx === null) return;
  event.preventDefault();
  selectTab(nextIdx);
  tablistRef.value?.children?.[nextIdx]?.focus?.();
}
</script>

<style scoped>
.philosophy {
  background: var(--cinema-surface, #121815);
  color: var(--cinema-ink, #F3EDE2);
  padding: clamp(44px, 7vw, 96px) 0;
  border-bottom: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.sec-head {
  max-width: 760px;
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
  margin: 0 0 14px;
  text-wrap: balance;
}

.sec-lead {
  font-size: var(--text-lead);
  line-height: 1.65;
  color: var(--cinema-muted, #A7A092);
  max-width: 58ch;
  text-wrap: pretty;
}

.philosophy-split {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: clamp(24px, 4vw, 48px);
  align-items: start;
}

.tray-stage-col {
  position: sticky;
  top: 92px;
  min-width: 0;
}

.tray-stage-card {
  position: relative;
  border-radius: var(--r-card, 16px);
  border: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  background: radial-gradient(circle at 50% 42%, #19221D 0%, #0A0E0C 82%);
  overflow: hidden;
  padding: 16px 16px 14px;
}

.tray-fallback-frame {
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: var(--r-md, 12px);
  overflow: hidden;
  background: #0A0E0C;
}

.tray-fallback-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.tray-fallback-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(ellipse at center, transparent 52%, rgba(10, 14, 12, 0.65) 100%);
}

.tray-stage-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  margin-top: 8px;
}

.caption-badge {
  font-size: var(--text-micro);
  font-weight: 700;
  color: var(--cinema-gold, #D8B77E);
  letter-spacing: 0.08em;
  flex-shrink: 0;
}

.caption-hint {
  font-size: var(--text-meta);
  color: var(--cinema-muted, #A7A092);
  text-align: right;
}

.tray-editorial-col {
  min-width: 0;
}

.tray-tablist {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 6px;
  border-bottom: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.tray-tablist::-webkit-scrollbar {
  display: none;
}

.tray-tab {
  position: relative;
  flex: 0 0 auto;
  min-height: 44px;
  padding: 0 8px;
  border: 0;
  background: transparent;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: var(--text-meta);
  font-weight: 600;
  color: var(--cinema-muted, #A7A092);
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.16s ease;
}

.tray-tab:hover {
  color: var(--cinema-ink, #F3EDE2);
}

.tab-code {
  font-size: var(--text-micro);
  color: var(--cinema-gold, #D8B77E);
  opacity: 0.8;
}

.tray-tab[aria-selected='true'] {
  color: var(--cinema-ink, #F3EDE2);
}

.tray-tab[aria-selected='true']::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 0;
  height: 2px;
  background: var(--cinema-gold, #D8B77E);
}

.tray-tab:focus-visible,
.tray-panel:focus-visible {
  outline: 2px solid var(--cinema-gold, #D8B77E);
  outline-offset: 2px;
}

.tray-panel {
  margin-top: 20px;
}

.editorial-card {
  border-radius: var(--r-card, 16px);
  border: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  background: var(--cinema-surface-2, #161D19);
  padding: clamp(20px, 3vw, 28px);
}

.col-label {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--cinema-gold, #D8B77E);
  margin: 0 0 8px;
}

.col-title {
  font-size: var(--text-h3);
  font-weight: 600;
  line-height: 1.25;
  color: var(--cinema-ink, #F3EDE2);
  margin: 0 0 10px;
}

.col-copy {
  font-size: var(--text-body);
  line-height: 1.62;
  color: var(--cinema-muted, #A7A092);
  text-wrap: pretty;
  margin: 0;
}

.dish-pair-list {
  list-style: none;
  margin: 20px 0;
  padding: 0;
  display: grid;
  gap: 12px;
  border-top: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  padding-top: 18px;
}

.pair-item {
  padding-bottom: 12px;
  border-bottom: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
}

.pair-item:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.pair-head {
  display: grid;
  gap: 2px;
  margin-bottom: 4px;
}

.pair-name {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--cinema-ink, #F3EDE2);
}

.pair-meta {
  font-size: var(--text-micro);
  font-weight: 600;
  color: var(--cinema-gold, #D8B77E);
}

.pair-note {
  font-size: var(--text-meta);
  line-height: 1.52;
  color: var(--cinema-muted, #A7A092);
}

.chef-whisper {
  background: rgba(10, 14, 12, 0.55);
  border: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  border-radius: var(--r-md, 12px);
  padding: 16px 18px;
}

.whisper-head {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--cinema-ink, #F3EDE2);
  margin: 0 0 6px;
}

.whisper-copy {
  font-size: var(--text-meta);
  line-height: 1.55;
  color: var(--cinema-muted, #A7A092);
  margin: 0;
}

.sauce-pill-line {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  font-size: var(--text-meta);
  font-weight: 600;
  color: var(--cinema-gold, #D8B77E);
  line-height: 1.45;
}

.sauce-pill-line :deep(svg) {
  display: block;
  flex-shrink: 0;
  margin-top: 2px;
}

.tray-fade-enter-active,
.tray-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.22s ease;
}

.tray-fade-enter-from,
.tray-fade-leave-to {
  opacity: 0;
  transform: translate3d(0, 6px, 0);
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
  .philosophy-split {
    grid-template-columns: minmax(0, 1fr);
  }
  .tray-stage-col {
    position: static;
  }
  .caption-hint {
    text-align: left;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tray-fade-enter-active,
  .tray-fade-leave-active,
  [data-reveal].reveal-pending {
    transition: none;
    transform: none;
    opacity: 1;
  }
}
</style>
