<template>
  <section ref="sectionRef" class="philosophy" id="triet-ly-mam-com" aria-labelledby="philosophy-heading">
    <div class="wrap">
      <header class="sec-head" data-reveal>
        <p class="sec-index">02 · TRIẾT LÝ PHỐI MÓN TRÊN MÂM CƠM VIỆT</p>
        <h2 id="philosophy-heading" class="sec-title font-display">
          Năm sắc, năm vị — như một mâm ngũ quả trên bàn ăn tối
        </h2>
        <p class="sec-lead">
          Người Việt không ăn từng món đơn lẻ. Vị đậm đà của niêu thịt kho cần đĩa rau xanh dịu lại; bát canh thanh mở đường cho hạt cơm dẻo; và chút ngọt tự nhiên cuối bữa giúp vị giác nhẹ nhõm. Đầu bếp MOVA sắp sẵn sự ăn ý ấy trong từng bữa cơm.
        </p>
      </header>

      <!-- Thanh chọn 5 phần mâm cơm theo chuẩn ARIA tablist, không xuống dòng trên mobile -->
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
          <span>{{ part.label }}</span>
        </button>
      </div>

      <!-- Khung 3 cột biên tập (Anècdota rhythm), dữ liệu món lấy trực tiếp từ catalog.js -->
      <div
        :id="`panel-${activePart.id}`"
        role="tabpanel"
        :aria-labelledby="`tab-${activePart.id}`"
        tabindex="0"
        class="tray-panel"
      >
        <Transition name="tray-fade" mode="out-in">
          <div :key="activePart.id" class="panel-grid">
            <div class="panel-col">
              <p class="col-label">Vai trò trên mâm</p>
              <h3 class="col-title font-display">{{ activePart.roleTitle }}</h3>
              <p class="col-copy">{{ activePart.roleCopy }}</p>
            </div>

            <div class="panel-col">
              <p class="col-label">Món thật &amp; cách ghép ăn ý</p>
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
            </div>

            <div class="panel-col panel-col-chef">
              <p class="col-label">Bí quyết đầu bếp MOVA</p>
              <h3 class="chef-sub">{{ activePart.chefHeading }}</h3>
              <p class="col-copy">{{ activePart.chefNote }}</p>
              <div v-if="activePart.sauceLine" class="sauce-footer">
                <p class="sauce-pill-line">
                  <Sparkles :size="15" :stroke-width="2" aria-hidden="true" />
                  <span>{{ activePart.sauceLine }}</span>
                </p>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Sparkles } from 'lucide-vue-next';
import { DISHES, SAUCES } from '../../shared/data/catalog';
import { useScrollReveal } from '../../composables/useScrollReveal';

const sectionRef = ref(null);
const tablistRef = ref(null);
useScrollReveal(sectionRef);

const activeIndex = ref(0);

const trayParts = [
  {
    id: 'protein',
    num: '01',
    label: 'Đậm đà (Đạm)',
    roleTitle: 'Điểm neo vị giác cho cả bàn ăn',
    roleCopy:
      'Món mặn giữ vai trò khơi mùi thơm ngay khi vừa mở nắp chảo, cung cấp 26g–34g đạm mỗi khẩu phần và dẫn vị cho cả mâm cơm nhờ tiêu đen, sả và mật ong vùng cao.',
    pairings: [
      {
        dish: DISHES['D-PRT-001'],
        why: `Thịt kho cùng ${DISHES['D-VEG-002'].name.toLowerCase()} để cân vị béo, mở vị với ${DISHES['D-SUP-002'].name.toLowerCase()}.`
      },
      {
        dish: DISHES['D-PRT-002'],
        why: `Thịt thăn mềm thơm nồng tiêu sọ Chư Sê, ghép mượt cùng ${DISHES['D-CRB-004'].name.toLowerCase()}.`
      },
      {
        dish: DISHES['D-PRT-005'],
        why: `Cá biển giữ tươi từ kho lạnh TP.HCM, ăn ý nhất với ${DISHES['D-CRB-002'].name.toLowerCase()}.`
      }
    ],
    chefHeading: 'Khóa trọn 15 phút trên đúng 1 chiếc chảo',
    chefNote:
      'Nguyên liệu đạm được cắt miếng chuẩn độ chín đồng đều để không cần nấu lâu mà vẫn giữ độ mọng bên trong. Toàn bộ mắm, muối, tiêu và dầu ăn nhà bạn đã sẵn có nên MOVA không đóng gói lẻ gây rách vỡ.',
    sauceLine: `${SAUCES['XOT-01'].name} (${SAUCES['XOT-01'].grams}g) · ${SAUCES['XOT-02'].name} (${SAUCES['XOT-02'].grams}g)`
  },
  {
    id: 'veg',
    num: '02',
    label: 'Thanh mát (Rau)',
    roleTitle: 'Nhịp thở xanh cân bằng vị béo',
    roleCopy:
      'Nếu món mặn giữ nhịp đậm, thì rau củ vùng cao đóng vai trò làm dịu đầu lưỡi. Xào lửa lớn sau cùng giữ trọn màu xanh ngọc và độ giòn sần sật tự nhiên.',
    pairings: [
      {
        dish: DISHES['D-VEG-001'],
        why: 'Búp cải non ngọt thân, không xơ cứng; thấm đều xốt dầu hào nấm chỉ sau 7 phút đảo chảo.'
      },
      {
        dish: DISHES['D-VEG-002'],
        why: 'Cải ngọt đất đỏ nhặt sạch tận cuống, xào nhanh 5 phút ngay trên phần hương còn ấm của chảo thịt.'
      }
    ],
    chefHeading: 'Sơ chế sạch tận cuống, không mất công nhặt rau',
    chefNote:
      'Lá úa, gốc già và bụi đất được loại bỏ ngay tại xưởng Đắk Lắk. Chiều đi làm về bạn chỉ cắt túi trút thẳng vào chảo nóng.',
    sauceLine: `${SAUCES['XOT-04'].name} (${SAUCES['XOT-04'].grams}g) tách riêng từng bữa`
  },
  {
    id: 'soup',
    num: '03',
    label: 'Dịu ấm (Canh)',
    roleTitle: 'Cầu nối làm mềm từng thìa cơm',
    roleCopy:
      'Bát canh nóng giúp cổ họng dịu lại giữa các món mặn, tạo cảm giác thư thả đặc biệt phù hợp cho bữa cơm có trẻ nhỏ và người lớn tuổi.',
    pairings: [
      {
        dish: DISHES['D-SUP-001'],
        why: 'Xương sườn non ninh vừa độ hòa vị béo bùi của bí đỏ cao nguyên.'
      },
      {
        dish: DISHES['D-SUP-002'],
        why: `Vị chua dịu từ cà chua Đà Lạt cân hoàn hảo khi đi cùng ${DISHES['D-PRT-005'].name.toLowerCase()}.`
      },
      {
        dish: DISHES['D-SUP-003'],
        why: 'Nước canh ngọt thanh trong 10 phút, giữ trọn sắc xanh mướt.'
      }
    ],
    chefHeading: 'Nấu trong 10–15 phút mà vẫn thanh nước',
    chefNote:
      'Sườn non và rau củ được chần/sơ chế trước đúng định lượng, không cần đứng canh ninh 2 tiếng buổi chiều.',
    sauceLine: `${SAUCES['XOT-03'].name} (${SAUCES['XOT-03'].grams}g) cho vị chua thanh`
  },
  {
    id: 'carb',
    num: '04',
    label: 'Chắc dạ (Tinh bột)',
    roleTitle: 'Nền ấm linh hoạt theo từng món mặn',
    roleCopy:
      'Mâm cơm Việt tại MOVA không đóng khung chỉ một bát cơm trắng. Mỗi món đạm đều có gợi ý tinh bột ăn ý nhất hoặc đổi sang lựa chọn nhẹ bụng hơn.',
    pairings: [
      {
        dish: DISHES['D-CRB-001'],
        why: 'Hạt cơm dẻo thơm hương lá dứa nhẹ, nâng vị mọi món kho Việt.'
      },
      {
        dish: DISHES['D-CRB-002'],
        why: `Sợi bún gạo Ea Kar dai vừa độ, hợp nhất với ${DISHES['D-PRT-005'].name.toLowerCase()} và canh chua.`
      },
      {
        dish: DISHES['D-CRB-003'],
        why: `Khoai mật nướng dẻo ngọt tự nhiên cho nhà ăn ít cơm hoặc đi kèm ${DISHES['D-PRT-003'].name.toLowerCase()}.`
      }
    ],
    chefHeading: 'Đổi tinh bột mượt mà cho cả món Việt lẫn món Âu',
    chefNote:
      `Khi cuối tuần nhà đổi vị sang ${DISHES['D-WST-001'].name.toLowerCase()} hoặc ${DISHES['D-WST-002'].name.toLowerCase()}, phần tinh bột tự động phối hợp sang ${DISHES['D-CRB-004'].name.toLowerCase()} hay ${DISHES['D-CRB-005'].name.toLowerCase()}.`,
    sauceLine: ''
  },
  {
    id: 'dessert',
    num: '05',
    label: 'Ngọt hậu (Tráng miệng)',
    roleTitle: 'Dư vị thanh sạch khép lại bữa tối',
    roleCopy:
      'Chút ngọt chín tự nhiên rửa trôi dầu mỡ còn vương trên vòm miệng, thay thế đồ ngọt công nghiệp để cả nhà nhẹ bụng trước giờ nghỉ ngơi.',
    pairings: [
      {
        dish: DISHES['D-DST-002'],
        why: 'Chuối chín cây thu hoạch tại vườn Cư M’gar, vị ngọt êm và giàu kali.'
      },
      {
        dish: DISHES['D-DST-003'],
        why: 'Cấp đông nhanh -40°C giữ nguyên cấu trúc quả; quay lò vi sóng 1 phút là mọng tươi ~90%.'
      }
    ],
    chefHeading: 'Loại bỏ trái cây gọt vỏ cầu kỳ dễ thâm',
    chefNote:
      'Đầu bếp chủ động chọn các loại quả bóc gọn tay, chín đều tự nhiên để bữa cơm kết thúc nhẹ nhàng trong 1 phút.',
    sauceLine: ''
  }
];

const activePart = computed(() => trayParts[activeIndex.value] || trayParts[0]);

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
  background: var(--cream-warm);
  color: var(--ink-dark);
  padding: clamp(36px, 6.5vw, 92px) 0;
  border-bottom: 1px solid var(--line);
}

.sec-head {
  max-width: 760px;
  margin-bottom: 32px;
}

.sec-index {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--muted);
  margin: 0 0 12px;
}

.sec-title {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--ink-dark);
  margin: 0 0 14px;
  text-wrap: balance;
}

.sec-lead {
  font-size: var(--text-lead);
  line-height: 1.65;
  color: var(--muted);
  max-width: 58ch;
  text-wrap: pretty;
}

/* Single-row ARIA tablist (scrollable cleanly on touch viewports) */
.tray-tablist {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
  scroll-snap-type: x proximity;
  border-bottom: 1px solid var(--line);
  padding-bottom: 0;
}

.tray-tablist::-webkit-scrollbar {
  display: none;
}

.tray-tab {
  position: relative;
  flex: 0 0 auto;
  scroll-snap-align: start;
  min-height: 46px;
  padding: 0 16px;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: var(--text-meta);
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  transition: color 0.16s ease;
}

.tray-tab:hover {
  color: var(--ink-dark);
}

.tab-code {
  font-size: var(--text-micro);
  color: var(--muted);
  font-weight: 600;
}

.tray-tab[aria-selected='true'] {
  color: var(--ink-dark);
}

.tray-tab[aria-selected='true'] .tab-code {
  color: var(--red-orange-d);
}

.tray-tab[aria-selected='true']::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  border-block-end: 3px solid var(--red-orange-d);
}

/* 3-column editorial breakdown panel */
.tray-panel {
  border-bottom: 1px solid var(--line);
  background: var(--surface-tint);
  min-block-size: 320px;
}

.panel-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr) minmax(0, 1fr);
}

.panel-col {
  padding: 28px 26px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.panel-col + .panel-col {
  border-left: 1px solid var(--line);
}

.col-label {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--muted);
  text-transform: uppercase;
}

.col-title {
  font-size: var(--text-h3);
  font-weight: 600;
  line-height: 1.28;
  color: var(--ink-dark);
  text-wrap: balance;
}

.chef-sub {
  font-size: var(--text-body);
  font-weight: 600;
  line-height: 1.45;
  color: var(--ink-dark);
}

.col-copy {
  font-size: var(--text-body);
  line-height: 1.65;
  color: var(--muted);
  text-wrap: pretty;
}

.dish-pair-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 14px;
}

.pair-item + .pair-item {
  padding-top: 14px;
  border-top: 1px solid var(--line-2);
}

.pair-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 4px;
}

.pair-name {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--ink-dark);
}

.pair-meta {
  font-size: var(--text-micro);
  color: var(--green-d);
  font-weight: 600;
}

.pair-note {
  font-size: var(--text-meta);
  line-height: 1.55;
  color: var(--muted);
}

.sauce-footer {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid var(--line-2);
}

.sauce-pill-line {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--text-meta);
  font-weight: 600;
  color: var(--green-d);
  line-height: 1.45;
}

.sauce-pill-line :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.tray-fade-enter-active,
.tray-fade-leave-active {
  transition: opacity 0.18s ease;
}

.tray-fade-enter-from,
.tray-fade-leave-to {
  opacity: 0;
}

/* Scroll reveal helper */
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
  .panel-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .panel-col {
    padding: 22px 18px;
  }
  .panel-col + .panel-col {
    border-left: 0;
    border-top: 1px solid var(--line);
  }
  .tray-panel {
    min-block-size: 0;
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
