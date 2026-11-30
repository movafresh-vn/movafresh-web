<template>
  <div class="dish-modal-overlay" role="dialog" aria-modal="true" :aria-label="dish?.name" @click.self="$emit('close')">
    <div class="dish-modal-box">
      <!-- Nút Chia sẻ & Đóng góc trên phải -->
      <div class="hero-top-actions">
        <button
          type="button"
          class="share-btn"
          :title="copied ? 'Đã sao chép link!' : 'Chia sẻ món ăn'"
          @click="shareDish"
        >
          <Check v-if="copied" :size="13" aria-hidden="true" />
          <Sparkles v-else :size="13" aria-hidden="true" />
          <span>{{ copied ? 'Đã chép' : 'Chia sẻ' }}</span>
        </button>
        <button class="mclose" type="button" aria-label="Đóng" @click="$emit('close')"><X :size="20" aria-hidden="true" /></button>
      </div>

      <!-- 1. Ảnh lớn đầu Modal với Gradient tối nhẹ ở đáy -->
      <div class="dish-hero-banner" :class="'theme-' + (dish?.kind || 'protein')">
        <div class="hero-bg-gradient"></div>
        
        <!-- Ảnh món hoặc fallback icon nghệ thuật -->
        <div class="hero-media">
          <img
            v-if="dishImage"
            :src="dishImage"
            :alt="dish.name"
            class="hero-img"
            @error="(e) => (e.target.style.display = 'none')"
          />
          <div class="hero-fallback-icon" aria-hidden="true">
            <component :is="getDishIcon(dish)" :size="56" :stroke-width="1.6" />
          </div>
        </div>

        <!-- Lớp phủ đáy hiển thị thông tin -->
        <div class="hero-content-overlay">
          <div class="hero-meta-row">
            <span class="terroir-pill"><MapPin :size="12" aria-hidden="true" /> {{ dish?.terroir_region || (cleanHome ? 'Nông trại tuyển chọn' : 'Đắk Lắk') }}</span>
            <span class="kind-pill" :class="dish?.kind">{{ getKindBadge(dish?.kind) }}</span>
          </div>
          <h2 class="hero-dish-title">{{ dish?.name }}</h2>
        </div>
      </div>

      <!-- 2. Thân Modal cuộn -->
      <div class="dish-modal-body">
        <!-- Thanh 4 chỉ số nhanh ngang hàng -->
        <div class="quick-stats-strip">
          <div class="stat-cell">
            <span class="stat-icon" aria-hidden="true"><Clock :size="18" /></span>
            <div class="stat-texts">
              <span class="stat-lbl">Thời gian nấu</span>
              <b class="stat-val">15 phút</b>
            </div>
          </div>
          <div class="stat-cell">
            <span class="stat-icon" aria-hidden="true"><Flame :size="18" /></span>
            <div class="stat-texts">
              <span class="stat-lbl">Năng lượng</span>
              <b class="stat-val num">{{ nutrition.calories }} kcal</b>
            </div>
          </div>
          <div class="stat-cell">
            <span class="stat-icon" aria-hidden="true"><Award :size="18" /></span>
            <div class="stat-texts">
              <span class="stat-lbl">Chất đạm</span>
              <b class="stat-val num">{{ nutrition.protein_g }}g</b>
            </div>
          </div>
          <div class="stat-cell">
            <span class="stat-icon" aria-hidden="true"><ChefHat :size="18" /></span>
            <div class="stat-texts">
              <span class="stat-lbl">Độ khó</span>
              <b class="stat-val">Dễ (1 chảo)</b>
            </div>
          </div>
        </div>

        <!-- 3. Mô tả & Câu chuyện nguyên liệu + Mẹo Đầu bếp -->
        <div v-if="dish?.terroir_story || dish?.chef_note" class="info-section terroir-box">
          <div class="section-badge"><Leaf :size="13" aria-hidden="true" /> {{ cleanHome ? 'NGUỒN NGUYÊN LIỆU SẠCH & GỢI Ý NẤU NGON' : 'CÂU CHUYỆN THỔ NHƯỠNG & NÔNG SẢN ĐẶC SẢN' }}</div>
          <p v-if="dish?.terroir_story" class="terroir-text">
            {{ dish.terroir_story }}
          </p>
          <div v-if="dish?.chef_note" class="chef-note-box">
            <span class="chef-avatar" aria-hidden="true"><ChefHat :size="18" /></span>
            <div>
              <b>Mẹo vàng từ Đầu bếp {{ brandName }}:</b>
              <p>{{ dish.chef_note }}</p>
            </div>
          </div>
        </div>

        <!-- 4. Cảnh báo Dị ứng 2 tầng (Zero-Tolerance) -->
        <div class="info-section allergy-box">
          <div class="allergy-header">
            <span class="allergy-title-badge"><ShieldCheck :size="14" aria-hidden="true" /> THÔNG TIN CHẤT DỊ ỨNG &amp; AN TOÀN BẾP</span>
            <span class="zero-badge">Zero-Tolerance</span>
          </div>
          
          <!-- Tầng 1: Liệt kê chất có trong món -->
          <div class="allergy-tier-1">
            <span class="tier-label">Chất gây dị ứng có trong món:</span>
            <div class="allergen-tags">
              <span v-for="tag in allergenList" :key="tag.label" class="allergen-tag" :class="tag.type">
                <component :is="tag.iconComp" :size="13" aria-hidden="true" />
                <span>{{ tag.label }}</span>
              </span>
              <span v-if="!allergenList.length" class="safe-tag">
                <Check :size="13" aria-hidden="true" /> Không chứa chất gây dị ứng phổ biến
              </span>
            </div>
          </div>

          <!-- Tầng 2: Ghi chú quy chuẩn xưởng sơ chế -->
          <p class="allergy-tier-2">
            <Info :size="14" aria-hidden="true" class="tier2-ico" />
            <span v-if="cleanHome"><b>Ghi chú sơ chế:</b> Nguyên liệu được phân luồng vô trùng và sơ chế tách riêng tại xưởng sơ chế đạt chuẩn có xử lý hải sản, đậu phộng, mè và đậu nành. Đóng khay hút chân không kèm dán nhãn phân loại màu.</span>
            <span v-else><b>Ghi chú sơ chế:</b> Nguyên liệu được phân luồng vô trùng và sơ chế tách riêng tại xưởng Đắk Lắk có xử lý hải sản, đậu phộng, mè và đậu nành. Đóng khay hút chân không kèm dán nhãn phân loại màu.</span>
          </p>
        </div>

        <!-- 5. Lưới Nguyên liệu 2 cột (Khẩu phần cho X người) -->
        <div class="info-section">
          <div class="section-header-row">
            <h3 class="section-title"><Scale :size="17" aria-hidden="true" /> Thành phần &amp; Định lượng tịnh</h3>
            <span class="portion-badge">Khẩu phần cho <b>{{ householdSize }} người</b></span>
          </div>

          <div class="ingredients-grid">
            <div v-for="(b, idx) in bomItems" :key="idx" class="ing-card">
              <div class="ing-top">
                <span class="ing-name">{{ b.name }}</span>
                <b class="ing-grams num">{{ b.totalGrams }}g</b>
              </div>
              <small class="ing-spec">{{ b.spec }}</small>
            </div>

            <!-- Gói xốt đặc biệt đi kèm -->
            <div class="ing-card sauce-card">
              <div class="ing-top">
                <span class="ing-name ing-sauce-name"><Sparkles :size="14" aria-hidden="true" /> {{ sauceInfo.name }}</span>
                <b class="ing-grams num">{{ sauceInfo.grams }}g</b>
              </div>
              <small class="ing-spec">{{ sauceInfo.desc }}</small>
            </div>
          </div>
        </div>

        <!-- 6. Tách riêng 2 mục thực tế cho người nấu -->
        <div class="two-columns-cook-prep">
          <!-- Cột 1: Gia vị bếp cơ bản (không kèm trong hộp) -->
          <div class="prep-card">
            <div class="prep-header">
              <span class="p-icon" aria-hidden="true"><Sparkles :size="18" /></span>
              <div>
                <b>Gia vị bếp cơ bản</b>
                <small class="prep-sub">Không kèm trong hộp</small>
              </div>
            </div>
            <ul class="prep-list">
              <li><b>1–2 muỗng dầu ăn</b> (đảo áp chảo)</li>
              <li><b>Muối / Nước mắm cơ bản</b></li>
              <li><b>Nửa chén nước lọc</b> (kho / om xốt)</li>
            </ul>
            <p class="prep-note">
              <i>*Mọi căn bếp Việt đều có sẵn gia vị này; nhà máy không đóng gói để tránh lãng phí và rách vỡ bao bì.</i>
            </p>
          </div>

          <!-- Cột 2: Dụng cụ cần dùng -->
          <div class="prep-card">
            <div class="prep-header">
              <span class="p-icon" aria-hidden="true"><Utensils :size="18" /></span>
              <div>
                <b>Dụng cụ cần dùng</b>
                <small class="prep-sub">Chỉ 15 phút — 1 chảo</small>
              </div>
            </div>
            <ul class="prep-list">
              <li><b>1 chảo chống dính sâu lòng</b> (hoặc chảo gang)</li>
              <li><b>1 nồi nấu canh nhỏ</b> (với mâm cơm có canh)</li>
              <li><b>Kéo cắt túi nguyên liệu</b> chân không</li>
            </ul>
            <p class="prep-note">
              <i>*Không cần dao thớt cồng kềnh, mọi nguyên liệu đã rửa sạch và cắt khúc sẵn.</i>
            </p>
          </div>
        </div>

        <!-- 7. Bảng giá trị dinh dưỡng đầy đủ -->
        <div class="info-section">
          <h3 class="section-title"><Salad :size="17" aria-hidden="true" /> Giá trị dinh dưỡng (1 khẩu phần chuẩn)</h3>
          <div class="full-nutri-table">
            <div class="nutri-box">
              <span class="n-val num">{{ nutrition.calories }}&nbsp;<span class="n-unit">kcal</span></span>
              <span class="n-lbl">Calo</span>
            </div>
            <div class="nutri-box">
              <span class="n-val num">{{ nutrition.protein_g }}<span class="n-unit">g</span></span>
              <span class="n-lbl">Chất đạm</span>
            </div>
            <div class="nutri-box">
              <span class="n-val num">{{ nutrition.carbs_g }}<span class="n-unit">g</span></span>
              <span class="n-lbl">Tinh bột</span>
            </div>
            <div class="nutri-box">
              <span class="n-val num">{{ nutrition.fat_g }}<span class="n-unit">g</span></span>
              <span class="n-lbl">Chất béo</span>
            </div>
            <div class="nutri-box">
              <span class="n-val num">{{ nutrition.fiber_g }}<span class="n-unit">g</span></span>
              <span class="n-lbl">Chất xơ</span>
            </div>
          </div>
        </div>

        <!-- 8. 3 bước nấu nhanh dạng thẻ đánh số rõ ràng -->
        <div class="info-section">
          <h3 class="section-title"><Clock :size="17" aria-hidden="true" /> 3 bước nấu nhanh (15 phút — 1 chảo)</h3>
          <div class="cooking-steps-stack">
            <div v-for="(st, idx) in formattedSteps" :key="idx" class="step-card-item">
              <div class="step-number-pill">Bước {{ idx + 1 }}</div>
              <div class="step-text-wrap">
                <b class="step-time-badge">{{ st.time }}</b>
                <p class="step-action-desc">{{ st.action }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer Modal -->
      <div v-if="showSelect" class="dish-modal-footer">
        <button
          type="button"
          class="pl-btn primary select-this-dish-btn"
          :disabled="isCurrent"
          @click="$emit('select', dish)"
        >
          <Check v-if="isCurrent" :size="16" aria-hidden="true" />
          <span>{{ isCurrent ? 'Món hiện tại trong thực đơn' : 'Chọn đổi sang món này' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import {
  Award, Beef, Check, ChefHat, Clock, Drumstick, Flame, Info, Leaf,
  MapPin, Milk, Salad, Scale, Shell, ShieldCheck, Soup, Sparkles, Sprout,
  Utensils, UtensilsCrossed, Wheat, X
} from 'lucide-vue-next';
import { SKUS, SAUCES } from '../../shared/data/catalog';
import { recipeFor } from '../../shared/data/recipes';
import { dishImageFor } from '../../shared/utils/assets';

const props = defineProps({
  dish: { type: Object, required: true },
  householdSize: { type: Number, default: 2 },
  showSelect: { type: Boolean, default: false },
  isCurrent: { type: Boolean, default: false },
  cleanHome: { type: Boolean, default: false }
});

defineEmits(['close', 'select']);

const brandName = computed(() => (props.cleanHome ? 'Mova Fresh' : 'MOVA'));
const sanitizeLabel = (text) => {
  if (!props.cleanHome || !text) return text;
  return String(text)
    .replace(/\s*(Đắk Lắk|Đak Lak|Buôn Đôn|Cư M'gar|Chư Sê|Krông Búk|Tây Nguyên)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
};

const copied = ref(false);
const dishImage = computed(() => dishImageFor(props.dish));

function shareDish() {
  const url = window.location.origin + `/menus?dish=${props.dish?.id || ''}`;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(() => {
      copied.value = true;
      setTimeout(() => (copied.value = false), 2500);
    });
  }
}

function getDishIcon(d) {
  if (!d) return Soup;
  if (d.kind === 'protein') {
    if (d.tags?.includes('beef')) return Beef;
    if (d.tags?.includes('pork')) return Drumstick;
    if (d.tags?.includes('seafood')) return Shell;
    return UtensilsCrossed;
  }
  if (d.kind === 'veg') return Salad;
  if (d.kind === 'soup') return Soup;
  if (d.kind === 'carb') return Utensils;
  if (d.kind === 'dessert') return Sprout;
  return UtensilsCrossed;
}

function getKindBadge(kind) {
  switch (kind) {
    case 'protein': return 'Đạm tươi sạch';
    case 'veg': return 'Rau xanh hữu cơ';
    case 'soup': return 'Canh ngọt ấm';
    case 'carb': return 'Tinh bột lành mạnh';
    case 'dessert': return 'Tráng miệng IQF';
    default: return `Món ngon ${brandName.value}`;
  }
}

const nutrition = computed(() => {
  const n = props.dish?.nutrition_per_serving || props.dish?.nutrition || {};
  return {
    calories: n.calories || n.kcal || 380,
    protein_g: n.protein_g || n.protein || 22,
    carbs_g: n.carbs_g || n.carb || 28,
    fat_g: n.fat_g || n.fat || 14,
    fiber_g: n.fiber_g || (props.dish?.kind === 'veg' ? 5 : props.dish?.kind === 'dessert' ? 4 : 2)
  };
});

const allergenList = computed(() => {
  const tags = props.dish?.tags || [];
  const list = [];
  if (tags.includes('seafood')) list.push({ label: 'Hải sản / Tôm cá', iconComp: Shell, type: 'danger' });
  if (tags.includes('beef')) list.push({ label: 'Thịt bò', iconComp: Beef, type: 'warn' });
  if (tags.includes('pork')) list.push({ label: 'Thịt heo', iconComp: Drumstick, type: 'warn' });
  if (tags.includes('spicy')) list.push({ label: 'Ớt cay', iconComp: Flame, type: 'warn' });
  if (tags.includes('gluten')) list.push({ label: 'Gluten / Bột mì', iconComp: Wheat, type: 'danger' });
  if (tags.includes('lactose')) list.push({ label: 'Lactose / Sữa', iconComp: Milk, type: 'danger' });
  return list;
});

const bomItems = computed(() => {
  const bom = props.dish?.bom || [];
  const size = props.householdSize || 2;
  return bom.map((b) => {
    const sku = SKUS[b.sku];
    const totalGrams = (b.gramsPerPerson || 100) * size;
    return {
      sku: b.sku,
      name: sanitizeLabel(sku?.name || b.sku),
      totalGrams,
      spec: props.dish?.portion_specs?.size_detail || props.dish?.spec || 'Sơ chế sạch đóng khay chân không'
    };
  });
});

const sauceInfo = computed(() => {
  const sId = props.dish?.sauce;
  if (sId && SAUCES[sId]) {
    return {
      name: `Gói xốt ${brandName.value} chuẩn vị (${sanitizeLabel(SAUCES[sId].name)})`,
      grams: SAUCES[sId].grams || 70,
      desc: `Công thức độc quyền của Đầu bếp ${brandName.value}, định lượng chính xác từng gram giúp nấu nhanh không cần nêm nếm.`
    };
  }
  if (props.dish?.kind === 'dessert') {
    return {
      name: props.cleanHome ? 'Trái cây tươi cấp đông nhanh IQF' : 'Trái cây đặc sản cấp đông nhanh IQF',
      grams: (props.householdSize || 2) * 80,
      desc: 'Công nghệ cấp đông nhanh IQF giữ trọn 95% vitamin, quay lò vi sóng 1 phút ăn liền thanh mát.'
    };
  }
  return {
    name: `Gói xốt xào / ướp ${brandName.value}`,
    grams: 60,
    desc: 'Định lượng vừa vặn cho cả gia đình, chỉ cần đảo cùng chảo nóng.'
  };
});

const formattedSteps = computed(() => {
  const r = recipeFor(props.dish?.id);
  const rawSteps = r?.steps || props.dish?.cooking_steps || [];
  if (rawSteps.length >= 3) {
    return rawSteps.map((st) => {
      const matchTime = st.match(/\(([^)]+)\)/);
      const time = matchTime ? matchTime[1] : '3–5 phút';
      const action = st.replace(/\([^)]+\):?/, '').replace(/^Bước \d+:?/, '').trim();
      return { time, action: action || st };
    });
  }
  return [
    { time: '3 phút', action: 'Làm nóng chảo với 1 muỗng dầu ăn, cho nguyên liệu tươi đã để ráo vào áp chảo xém vàng đều hai mặt.' },
    { time: '9 phút', action: `Rưới Gói xốt ${brandName.value} chuẩn vị kèm nửa chén nước lọc, đậy nắp đun lửa vừa để xốt ngấm sâu vào từng thớ thịt/rau củ.` },
    { time: '3 phút', action: 'Mở nắp, đảo đều tay trên lửa lớn đến khi xốt sánh bóng thơm lừng rồi tắt bếp và dọn ra đĩa.' }
  ];
});
</script>

<style scoped>
.dish-modal-overlay {
  position: fixed;
  inset: 0;
  background: var(--overlay-dark);
  backdrop-filter: blur(5px);
  z-index: 1050;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  animation: fadeIn 0.2s ease-out;
}

.dish-modal-box {
  background: var(--white);
  color: var(--ink-dark, #181511);
  border-radius: 24px;
  max-width: 680px;
  width: 100%;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  box-shadow: var(--shadow-sheet);
}

.hero-top-actions {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.hero-top-actions .mclose {
  position: static;
  top: auto;
  right: auto;
  flex-shrink: 0;
  background: rgba(24, 21, 17, 0.64);
  color: var(--white);
  border: 1px solid rgba(255, 255, 255, 0.34);
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s ease, transform 0.15s ease;
}
.hero-top-actions .mclose:hover {
  background: rgba(24, 21, 17, 0.86);
  transform: scale(1.06);
}

/* 1. Hero banner */
.dish-hero-banner {
  position: relative;
  height: 220px;
  background: var(--green-d);
  color: var(--white);
  display: flex;
  align-items: flex-end;
  padding: 20px;
  overflow: hidden;
  flex-shrink: 0;
}
.dish-hero-banner.theme-protein {
  background: linear-gradient(135deg, var(--green-d) 0%, var(--green-dd) 65%, var(--ink-forest) 100%);
}
.dish-hero-banner.theme-veg {
  background: linear-gradient(135deg, var(--green) 0%, var(--forest) 100%);
}
.dish-hero-banner.theme-soup {
  background: linear-gradient(135deg, var(--blue) 0%, var(--blue-ink) 55%, var(--ink-forest) 100%);
}
.dish-hero-banner.theme-carb {
  background: linear-gradient(135deg, var(--amber-ink) 0%, var(--brown) 100%);
}
.dish-hero-banner.theme-dessert {
  background: linear-gradient(135deg, var(--violet) 0%, var(--ink-dark) 100%);
}

.hero-bg-gradient {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(24, 21, 17, 0.48) 0%,
    rgba(24, 21, 17, 0.08) 38%,
    rgba(24, 21, 17, 0.36) 62%,
    var(--scrim-dark) 100%
  );
  z-index: 2;
  pointer-events: none;
}
.hero-media {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
}
.hero-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 1;
}
.hero-fallback-icon {
  position: relative;
  z-index: 0;
  padding-bottom: 58px;
  color: rgba(255, 255, 255, 0.9);
  opacity: 0.24;
  pointer-events: none;
}

.hero-content-overlay {
  position: relative;
  z-index: 3;
  width: 100%;
  display: grid;
  gap: 6px;
}
.hero-meta-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.terroir-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 700;
  background: rgba(24, 21, 17, 0.54);
  backdrop-filter: blur(6px);
  color: var(--white);
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.34);
  white-space: nowrap;
}
.kind-pill {
  font-size: 11.5px;
  font-weight: 700;
  background: var(--red-orange-d);
  color: var(--white);
  padding: 4px 10px;
  border-radius: 999px;
  white-space: nowrap;
}
.share-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(24, 21, 17, 0.64);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(255, 255, 255, 0.36);
  color: var(--white);
  font-size: 12px;
  font-weight: 700;
  padding: 6px 13px;
  min-height: 44px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s ease;
}
.share-btn:hover {
  background: rgba(24, 21, 17, 0.86);
}
.hero-dish-title {
  font-family: var(--font);
  font-size: 22px;
  font-weight: var(--fw-bold);
  margin: 0;
  line-height: 1.3;
  text-shadow: 0 2px 6px rgba(24, 21, 17, 0.65);
}

/* 2. Thân Modal */
.dish-modal-body {
  padding: 18px 24px 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  background: var(--white);
}

/* Quick stats strip */
.quick-stats-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 10px 14px;
}
@media (max-width: 540px) {
  .quick-stats-strip {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
}
.stat-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}
.stat-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--green-d);
  flex-shrink: 0;
}
.stat-texts {
  display: grid;
}
.stat-lbl {
  font-size: 11px;
  color: var(--muted);
}
.stat-val {
  font-size: 13.5px;
  color: var(--ink);
  font-weight: 800;
}

/* Sections */
.info-section {
  display: grid;
  gap: 10px;
}
.section-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 800;
  color: var(--green-d);
  letter-spacing: 0.05em;
}
.section-badge :deep(svg),
.section-title :deep(svg),
.allergy-title-badge :deep(svg),
.allergen-tag :deep(svg),
.safe-tag :deep(svg),
.terroir-pill :deep(svg),
.share-btn :deep(svg) {
  flex-shrink: 0;
  display: block;
}
.section-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 800;
  color: var(--ink);
  margin: 0;
}
.section-header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.portion-badge {
  font-size: 12px;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 4px 9px;
  border-radius: 6px;
  white-space: nowrap;
  flex-shrink: 0;
}

/* Terroir box */
.terroir-box {
  background: var(--green-tint);
  border: 1px solid var(--green-line);
  border-radius: 14px;
  padding: 14px;
}
.terroir-text {
  font-size: 13px;
  line-height: 1.5;
  color: var(--ink);
  margin: 0;
}
.chef-note-box {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--white);
  border-left: 3px solid var(--green);
  border-radius: 8px;
  padding: 10px 12px;
  margin-top: 4px;
}
.chef-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--green-d);
  flex-shrink: 0;
}
.chef-avatar :deep(svg) {
  display: block;
  flex-shrink: 0;
}
.chef-note-box b {
  font-size: 12.5px;
  color: var(--green-d);
  display: block;
  margin-bottom: 2px;
}
.chef-note-box p {
  font-size: 12.5px;
  color: var(--ink-2);
  margin: 0;
  line-height: 1.4;
  font-style: italic;
}

/* Allergy box */
.allergy-box {
  background: var(--amber-soft);
  border: 1px solid var(--amber-line);
  border-radius: 14px;
  padding: 14px;
}
.allergy-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.allergy-title-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 800;
  color: var(--amber-ink);
  letter-spacing: 0.05em;
}
.zero-badge {
  font-size: 11px;
  font-weight: 800;
  background: var(--red);
  color: var(--white);
  padding: 3px 8px;
  border-radius: 6px;
  white-space: nowrap;
  flex-shrink: 0;
}
.allergy-tier-1 {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tier-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--amber-ink);
}
.allergen-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.allergen-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  padding: 4px 9px;
  border-radius: 6px;
}
.allergen-tag.danger {
  background: var(--red-soft);
  color: var(--red);
}
.allergen-tag.warn {
  background: var(--amber-soft);
  color: var(--amber-ink);
}
.safe-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  background: var(--green-soft);
  color: var(--green-d);
  padding: 4px 9px;
  border-radius: 6px;
}
.allergy-tier-2 {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--amber-ink);
  line-height: 1.45;
  margin: 0;
  padding-top: 6px;
  border-top: 1px dashed var(--amber-line);
}
.tier2-ico { flex-shrink: 0; display: block; }

/* Ingredients Grid */
.ingredients-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
@media (max-width: 540px) {
  .ingredients-grid {
    grid-template-columns: 1fr;
  }
}
.ing-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px 12px;
  display: grid;
  gap: 2px;
}
.ing-card.sauce-card {
  background: var(--orange-soft);
  border-color: var(--red-line);
}
.ing-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}
.ing-name {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
}
.ing-sauce-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.ing-sauce-name :deep(svg) {
  flex-shrink: 0;
  color: var(--orange-ink);
}
.ing-grams {
  font-size: 14px;
  color: var(--green-d);
}
.sauce-card .ing-grams {
  color: var(--orange-ink);
}
.ing-spec {
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.35;
}

/* Two columns cook prep */
.two-columns-cook-prep {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
@media (max-width: 540px) {
  .two-columns-cook-prep {
    grid-template-columns: 1fr;
  }
}
.prep-card {
  background: var(--cream);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 12px 14px;
  display: grid;
  gap: 8px;
}
.prep-header {
  display: flex;
  align-items: center;
  gap: 8px;
}
.p-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--green-d);
  flex-shrink: 0;
}
.prep-header b {
  font-size: 13.5px;
  color: var(--ink);
  display: block;
}
.prep-sub {
  font-size: 11px;
  color: var(--muted);
}
.prep-list {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 3px;
  font-size: 12.5px;
  color: var(--ink);
}
.prep-note {
  font-size: 11px;
  color: var(--muted);
  margin: 0;
  line-height: 1.35;
}

/* Full nutrition table */
.full-nutri-table {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  background: var(--butter);
  border-radius: 14px;
  padding: 12px 10px;
  text-align: center;
}
@media (max-width: 480px) {
  .full-nutri-table {
    grid-template-columns: repeat(3, 1fr);
  }
}
.nutri-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
.n-val {
  display: inline-flex;
  align-items: baseline;
  justify-content: center;
  white-space: nowrap;
  font-size: 17px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.2;
}
.n-unit {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink-2);
  margin: 0;
}
.n-lbl {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--green-d);
}

/* Cooking steps */
.cooking-steps-stack {
  display: grid;
  gap: 8px;
}
.step-card-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px 14px;
}
.step-number-pill {
  background: var(--green-soft);
  color: var(--green-d);
  font-size: 12px;
  font-weight: 800;
  padding: 4px 8px;
  border-radius: 8px;
  white-space: nowrap;
  flex-shrink: 0;
  margin-top: 1px;
}
.step-text-wrap {
  display: grid;
  gap: 2px;
}
.step-time-badge {
  font-size: 12px;
  color: var(--orange-ink);
}
.step-action-desc {
  font-size: 13px;
  color: var(--ink);
  line-height: 1.45;
  margin: 0;
}

/* Modal Footer */
.dish-modal-footer {
  padding: 14px 24px;
  border-top: 1px solid var(--line-2);
  background: var(--cream);
  display: flex;
  justify-content: flex-end;
}
.select-this-dish-btn {
  min-height: 44px;
  padding: 8px 20px;
  font-weight: 700;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@media (max-width: 640px) {
  .dish-modal-overlay {
    align-items: flex-end;
    padding: 0;
  }
  .dish-modal-box {
    border-radius: 22px 22px 0 0;
    max-height: 92svh;
  }
  .dish-hero-banner {
    height: 185px;
    padding: 16px;
  }
}
</style>
