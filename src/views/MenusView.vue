<template>
  <div class="menus-view">
    <div class="wrap">
      <!-- Header Trang Thực Đơn Tuần -->
      <header class="menus-header">
        <span class="menus-badge">{{ t('menus.menusView.badge') }}</span>
        <h1 class="menus-title">{{ t('menus.menusView.title') }}</h1>
        <p class="menus-lead">
          {{ t('menus.menusView.leadBefore') }} <b>{{ t('menus.menusView.leadBold') }}</b>{{ t('menus.menusView.leadAfter') }}
        </p>
      </header>

      <!-- 1. Bộ chọn lịch theo tuần dạng thanh viên thuốc 4 tuần kế tiếp -->
      <div class="week-pill-selector" role="tablist" :aria-label="t('menus.menusView.weekTabAria')">
        <button
          v-for="w in WEEKS"
          :key="w.id"
          type="button"
          class="week-pill-btn"
          :class="{ active: selectedWeek === w.id }"
          role="tab"
          :aria-selected="selectedWeek === w.id"
          @click="selectedWeek = w.id"
        >
          <span class="w-name">{{ w.label }}</span>
          <small class="w-theme">{{ w.theme }}</small>
        </button>
      </div>

      <!-- 2. Bộ lọc nhanh theo nhóm món -->
      <div class="category-filter-bar" role="tablist" :aria-label="t('menus.menusView.catTabAria')">
        <button
          v-for="cat in CATEGORIES"
          :key="cat.key"
          type="button"
          class="cat-filter-btn"
          :class="{ active: activeCategory === cat.key }"
          role="tab"
          :aria-selected="activeCategory === cat.key"
          @click="activeCategory = cat.key"
        >
          <span class="cat-icon" aria-hidden="true"><component :is="cat.iconComp" :size="15" /></span>
          <span>{{ cat.label }}</span>
          <span class="cat-count num">{{ getCategoryCount(cat.key) }}</span>
        </button>
      </div>

      <!-- Thông tin tuần đang chọn -->
      <div class="week-intro-card">
        <div class="w-intro-left">
          <span class="w-cur-badge">{{ currentWeekObj.label }}</span>
          <h2 class="w-cur-title">{{ currentWeekObj.title }}</h2>
          <p class="w-cur-desc">{{ currentWeekObj.desc }}</p>
        </div>
        <div class="w-intro-right">
          <span class="w-stat-pill"><Sparkles :size="14" aria-hidden="true" /> {{ t('menus.menusView.statBalance') }}</span>
          <span class="w-stat-pill"><Leaf :size="14" aria-hidden="true" /> {{ t('menus.menusView.statSauce') }}</span>
          <span class="w-stat-pill"><Snowflake :size="14" aria-hidden="true" /> {{ t('menus.menusView.statCold') }}</span>
        </div>
      </div>

      <!-- 3. Lưới 3 cột thẻ món ăn chuẩn thương mại -->
      <div class="dishes-commercial-grid">
        <article
          v-for="dish in displayedDishes"
          :key="dish.id"
          class="commercial-dish-card"
          @click="openDishDetail(dish)"
        >
          <!-- Khung ảnh 16:10 có fallback nghệ thuật -->
          <div class="dish-card-media" :class="['theme-' + dish.kind, { 'is-cutout': dish.kind === 'dessert' }]">
            <img
              :src="dishImageFor(dish)"
              :alt="dishName(dish)"
              class="dish-img"
              loading="lazy"
              decoding="async"
              @error="(e) => (e.target.style.display = 'none')"
            />
            <div class="dish-fallback-art" aria-hidden="true">
              <component :is="getDishIcon(dish)" :size="52" :stroke-width="1.6" class="art-icon" />
            </div>

            <!-- Huy hiệu góc ảnh -->
            <div class="dish-badges-overlay">
              <span class="corner-badge chef-pick">
                {{ getCornerBadge(dish) }}
              </span>
              <span class="corner-badge time-badge">
                <Clock :size="12" aria-hidden="true" /> {{ t('menus.menusView.timeBadge') }}
              </span>
            </div>

            <!-- Dòng xuất xứ gắn đáy ảnh -->
            <div class="terroir-strip">
              <MapPin :size="12" aria-hidden="true" /> <span>{{ localizedField(dish, 'terroir_region') || t('menus.menusView.regionFallback') }}</span>
            </div>
          </div>

          <!-- Nội dung thẻ món -->
          <div class="dish-card-content">
            <h3 class="dish-name-heading">{{ dishName(dish) }}</h3>

            <!-- Dòng thẻ phụ: 15 phút • Hợp trẻ nhỏ • 1 chảo gọn nhẹ -->
            <div class="sub-tags-row">
              <span class="sub-tag">{{ t('menus.menusView.timeBadge') }}</span>
              <span class="sub-tag-dot">•</span>
              <span class="sub-tag">{{ isChildFriendly(dish) ? t('menus.menusView.childFriendly') : t('menus.menusView.boldTaste') }}</span>
              <span class="sub-tag-dot">•</span>
              <span class="sub-tag">{{ t('menus.menusView.onePanTag') }}</span>
            </div>

            <!-- Gói xốt & Dinh dưỡng nhanh -->
            <div class="dish-meta-snippet">
              <span class="sauce-snippet">
                <Sparkles :size="13" aria-hidden="true" class="inline-sauce-ico" /> {{ getSauceSnippet(dish) }}
              </span>
              <span class="nutri-snippet num">
                {{ dish.nutrition_per_serving?.calories || dish.nutrition?.kcal || 380 }} kcal · {{ t('menus.menusView.proteinGrams', { g: dish.nutrition_per_serving?.protein_g || dish.nutrition?.protein || 22 }) }}
              </span>
            </div>

            <!-- Đơn giá minh bạch song song & Nút Chi tiết -->
            <div class="dish-card-footer">
              <!-- Giá lẻ từng món không hiện cho khách: hiện hạng món. Giá gói do máy chủ tính ở bước /plans. -->
              <div class="price-display">
                <span class="serving-price" data-testid="dish-tier">{{ tierLabel(dish) }}</span>
              </div>
              <button
                type="button"
                class="view-detail-btn"
                :aria-label="t('menus.menusView.detailAria')"
              >
                {{ t('menus.menusView.detailBtn') }}
              </button>
            </div>
          </div>
        </article>
      </div>

      <!-- Không có kết quả -->
      <div v-if="!displayedDishes.length" class="empty-state">
        <p>{{ t('menus.menusView.emptyCat') }}</p>
        <button class="pl-btn" type="button" @click="activeCategory = 'all'">{{ t('menus.menusView.viewAllDishes') }}</button>
      </div>

      <!-- Khối giới thiệu quy chuẩn mâm cơm 5 món -->
      <section class="viet-tray-banner">
        <div class="tray-content">
          <span class="tray-badge">{{ t('menus.menusView.trayBadge') }}</span>
          <h2>{{ t('menus.menusView.trayTitle') }}</h2>
          <p>
            {{ t('menus.menusView.trayDescBefore') }}
            <template v-for="(part, idx) in trayParts" :key="idx">
              <b>{{ part }}</b><template v-if="idx < trayParts.length - 1"> + </template>
            </template>.
          </p>
          <div class="tray-icons-row">
            <div class="tray-col"><span class="tray-ico" aria-hidden="true"><Beef :size="22" /></span><b>{{ t('menus.menusView.trayCols.proteinTitle') }}</b><small>{{ t('menus.menusView.trayCols.proteinSub') }}</small></div>
            <div class="tray-col"><span class="tray-ico" aria-hidden="true"><Salad :size="22" /></span><b>{{ t('menus.menusView.trayCols.vegTitle') }}</b><small>{{ t('menus.menusView.trayCols.vegSub') }}</small></div>
            <div class="tray-col"><span class="tray-ico" aria-hidden="true"><Soup :size="22" /></span><b>{{ t('menus.menusView.trayCols.soupTitle') }}</b><small>{{ t('menus.menusView.trayCols.soupSub') }}</small></div>
            <div class="tray-col"><span class="tray-ico" aria-hidden="true"><Utensils :size="22" /></span><b>{{ t('menus.menusView.trayCols.carbTitle') }}</b><small>{{ t('menus.menusView.trayCols.carbSub') }}</small></div>
            <div class="tray-col"><span class="tray-ico" aria-hidden="true"><Sprout :size="22" /></span><b>{{ t('menus.menusView.trayCols.dessertTitle') }}</b><small>{{ t('menus.menusView.trayCols.dessertSub') }}</small></div>
          </div>
        </div>
      </section>

      <!-- 4. Thanh CTA neo đáy nhẹ nhàng -->
      <aside class="sticky-bottom-cta">
        <div class="cta-inner">
          <div class="cta-texts">
            <b>{{ t('menus.menusView.ctaTitle') }}</b>
            <span>{{ t('menus.menusView.ctaSub', { gift: fmt(giftMax) }) }}</span>
          </div>
          <router-link to="/plans" class="pl-btn orange cta-btn">
            {{ t('menus.menusView.ctaBtn') }}
          </router-link>
        </div>
      </aside>
    </div>

    <!-- Modal Chi tiết món dùng chung -->
    <DishDetailModal
      v-if="selectedDishDetail"
      :dish="selectedDishDetail"
      :household-size="2"
      :show-select="false"
      @close="selectedDishDetail = null"
    />
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import {
  Beef, ChefHat, Clock, Drumstick, Leaf, MapPin, Salad, Shell,
  Snowflake, Soup, Sparkles, Sprout, Utensils, UtensilsCrossed
} from 'lucide-vue-next';
import DishDetailModal from '../components/modals/DishDetailModal.vue';
import { DISHES, SAUCES } from '../shared/data/catalog';
import { BUSINESS } from '../shared/config/business';
import { fmt } from '../shared/utils/formatters';
import { tierLabel } from '../shared/domain/mealTier';
import { dishImageFor } from '../shared/utils/assets';
import { useI18n } from '../shared/i18n';

const route = useRoute();
const { t, dishName, localizedField, sauceDisplayName } = useI18n();

const WEEKS = computed(() => {
  const list = t('menus.menusView.weeks');
  return Array.isArray(list) ? list : [];
});

const trayParts = computed(() => {
  const list = t('menus.menusView.trayParts');
  return Array.isArray(list) ? list : [];
});

const CATEGORIES = computed(() => [
  { key: 'all', label: t('menus.menusView.categories.all'), iconComp: UtensilsCrossed },
  { key: 'protein_viet', label: t('menus.menusView.categories.protein_viet'), iconComp: Beef },
  { key: 'protein_western', label: t('menus.menusView.categories.protein_western'), iconComp: ChefHat },
  { key: 'veg_soup', label: t('menus.menusView.categories.veg_soup'), iconComp: Salad },
  { key: 'carb', label: t('menus.menusView.categories.carb'), iconComp: Utensils },
  { key: 'dessert', label: t('menus.menusView.categories.dessert'), iconComp: Sprout }
]);

const selectedWeek = ref(1);
const activeCategory = ref('all');
const selectedDishDetail = ref(null);

const giftMax = BUSINESS.incentives.giftCardWeeklyVnd.reduce((a, b) => a + b, 0);

const currentWeekObj = computed(() => {
  return WEEKS.value.find((w) => w.id === selectedWeek.value) || WEEKS.value[0] || {};
});

const allDishesList = computed(() => Object.values(DISHES));

function getDishCategory(dish) {
  if (dish.id.startsWith('D-WST-')) return 'protein_western';
  if (dish.kind === 'protein') return 'protein_viet';
  if (dish.kind === 'veg' || dish.kind === 'soup') return 'veg_soup';
  if (dish.kind === 'carb') return 'carb';
  if (dish.kind === 'dessert') return 'dessert';
  return 'other';
}

function getCategoryCount(key) {
  if (key === 'all') return allDishesList.value.length;
  return allDishesList.value.filter((d) => getDishCategory(d) === key).length;
}

const displayedDishes = computed(() => {
  let list = allDishesList.value;
  if (activeCategory.value !== 'all') {
    list = list.filter((d) => getDishCategory(d) === activeCategory.value);
  }
  return list;
});

function getDishIcon(dish) {
  if (dish.kind === 'protein') {
    if (dish.tags?.includes('beef')) return Beef;
    if (dish.tags?.includes('pork')) return Drumstick;
    if (dish.tags?.includes('seafood')) return Shell;
    return UtensilsCrossed;
  }
  if (dish.kind === 'veg') return Salad;
  if (dish.kind === 'soup') return Soup;
  if (dish.kind === 'carb') return Utensils;
  if (dish.kind === 'dessert') return Sprout;
  return UtensilsCrossed;
}

function getCornerBadge(dish) {
  if (dish.id === 'D-PRT-001' || dish.id === 'D-PRT-002') return t('menus.menusView.cornerChef');
  if (dish.id.startsWith('D-WST-')) return t('menus.menusView.cornerWestern');
  if (dish.kind === 'dessert') return t('menus.menusView.cornerIqF');
  return t('menus.menusView.cornerClean');
}

function isChildFriendly(dish) {
  return !dish.tags?.includes('spicy');
}

function getSauceSnippet(dish) {
  if (dish.sauce && SAUCES[dish.sauce]) {
    return sauceDisplayName(SAUCES[dish.sauce]);
  }
  if (dish.kind === 'dessert') return t('menus.menusView.sauceIqF');
  if (dish.kind === 'carb') return t('menus.menusView.sauceSt25');
  return t('menus.menusView.sauceSpecial');
}

function openDishDetail(dish) {
  selectedDishDetail.value = dish;
}

onMounted(() => {
  if (route.query.dish && DISHES[route.query.dish]) {
    selectedDishDetail.value = DISHES[route.query.dish];
  }
});
</script>

<style scoped>
.menus-view {
  padding: 30px 0 56px;
  background: var(--bg);
  min-height: 85vh;
}

.menus-header {
  text-align: center;
  max-width: 760px;
  margin: 0 auto 28px;
}
.menus-badge {
  display: inline-block;
  font-size: var(--text-xs);
  font-weight: 800;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 4px 12px;
  border-radius: var(--radius-pill);
  letter-spacing: 0.06em;
  margin-bottom: 8px;
}
.menus-title {
  font-family: var(--font-display);
  font-variant-numeric: lining-nums;
  font-size: var(--text-display);
  font-weight: var(--fw-bold);
  letter-spacing: -0.015em;
  color: var(--ink);
  margin: 0 0 10px;
  line-height: 1.2;
}
.menus-lead {
  font-size: var(--text-base);
  color: var(--ink-muted);
  line-height: 1.55;
  margin: 0;
}

/* 1. Week pill selector */
.week-pill-selector {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  max-width: 820px;
  margin: 0 auto 24px;
}
@media (max-width: 640px) {
  .week-pill-selector {
    grid-template-columns: repeat(2, 1fr);
  }
}
.week-pill-btn {
  min-height: 44px;
  background: var(--white);
  border: 1.5px solid var(--border);
  border-radius: var(--radius-md);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  cursor: pointer;
  transition: all 0.18s ease;
}
.week-pill-btn:hover {
  border-color: var(--line-strong);
  transform: translateY(-1px);
}
.week-pill-btn.active {
  border-color: var(--green-d);
  background: var(--green-soft);
  box-shadow: 0 4px 12px rgba(11, 156, 99, 0.12);
}
.w-name {
  font-size: var(--text-sm);
  font-weight: 800;
  color: var(--ink);
}
.week-pill-btn.active .w-name {
  color: var(--green-d);
}
.w-theme {
  font-size: var(--text-xs);
  color: var(--ink-muted);
}

/* 2. Category filter bar */
.category-filter-bar {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 8px;
  margin-bottom: 22px;
  scrollbar-width: thin;
}
.cat-filter-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 9px 16px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--line-strong);
  background: var(--card);
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--ink);
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}
.cat-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.cat-icon :deep(svg),
.w-stat-pill :deep(svg),
.corner-badge :deep(svg),
.terroir-strip :deep(svg) {
  display: block;
  flex-shrink: 0;
}
.cat-filter-btn:hover {
  border-color: var(--faint);
}
.cat-filter-btn.active {
  background: var(--green-d);
  border-color: var(--green-d);
  color: var(--text-on-primary);
}
.cat-count {
  font-size: 11px;
  background: rgba(0, 0, 0, 0.08);
  padding: 1px 6px;
  border-radius: 999px;
}
.cat-filter-btn.active .cat-count {
  background: rgba(255, 255, 255, 0.25);
  color: var(--white);
}

/* Week intro banner */
.week-intro-card {
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 18px 22px;
  margin-bottom: 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}
.w-intro-left {
  display: grid;
  gap: 4px;
  max-width: 600px;
}
.w-cur-badge {
  font-size: 11px;
  font-weight: 800;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 2px 8px;
  border-radius: 6px;
  width: fit-content;
}
.w-cur-title {
  font-family: var(--font-display);
  font-size: clamp(19px, 2.5vw, 22px);
  font-weight: var(--fw-bold);
  letter-spacing: -0.01em;
  line-height: 1.28;
  color: var(--ink);
  margin: 0;
}
.w-cur-desc {
  font-size: 13px;
  color: var(--muted);
  line-height: 1.45;
  margin: 0;
}
.w-intro-right {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.w-stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 6px 12px;
  border-radius: 8px;
}
.w-stat-pill :deep(svg) {
  flex-shrink: 0;
}

/* 3. Lưới 3 cột thương mại */
.dishes-commercial-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 22px;
  margin-bottom: 36px;
}
@media (max-width: 920px) {
  .dishes-commercial-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 580px) {
  .dishes-commercial-grid {
    grid-template-columns: 1fr;
  }
}

.commercial-dish-card {
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}
.commercial-dish-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 28px rgba(11, 156, 99, 0.1);
  border-color: var(--green);
}

.dish-card-media {
  position: relative;
  aspect-ratio: 16 / 10;
  background: var(--green-d);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.dish-card-media.theme-protein {
  background: linear-gradient(135deg, var(--green-d) 0%, var(--green-dd) 65%, var(--ink-forest) 100%);
}
.dish-card-media.theme-veg {
  background: linear-gradient(135deg, var(--green) 0%, var(--forest) 100%);
}
.dish-card-media.theme-soup {
  background: linear-gradient(135deg, var(--blue) 0%, var(--blue-ink) 55%, var(--ink-forest) 100%);
}
.dish-card-media.theme-carb {
  background: linear-gradient(135deg, var(--amber-ink) 0%, var(--brown) 100%);
}
.dish-card-media.theme-dessert {
  background: linear-gradient(135deg, var(--violet) 0%, var(--ink-dark) 100%);
}

.dish-img {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.dish-card-media.is-cutout {
  background: linear-gradient(145deg, var(--green-tint) 0%, var(--cream-warm) 100%);
  padding: 12px;
}
.dish-card-media.is-cutout .dish-img {
  object-fit: contain;
}
.dish-fallback-art {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.4);
  z-index: 0;
}
.art-icon {
  filter: drop-shadow(0 6px 14px rgba(24, 21, 17, 0.35));
}

.dish-badges-overlay {
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 2;
}
.corner-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 800;
  padding: 4px 9px;
  border-radius: 999px;
  backdrop-filter: blur(4px);
}
.corner-badge :deep(svg) {
  flex-shrink: 0;
}
.corner-badge.chef-pick {
  background: rgba(8, 122, 77, 0.88);
  color: var(--white);
  border: 1px solid rgba(255, 255, 255, 0.3);
}
.corner-badge.time-badge {
  background: rgba(24, 21, 17, 0.64);
  color: var(--white);
}

.terroir-strip {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(to top, var(--scrim-dark), transparent);
  padding: 14px 10px 7px;
  font-size: 11px;
  font-weight: 700;
  color: var(--white);
  display: flex;
  align-items: center;
  gap: 6px;
}
.terroir-strip :deep(svg) {
  flex-shrink: 0;
}

/* Nội dung thẻ */
.dish-card-content {
  padding: 14px 16px 16px;
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 6px;
}
.dish-name-heading {
  font-family: var(--font);
  font-size: var(--text-base);
  font-weight: var(--fw-bold);
  color: var(--ink);
  margin: 0;
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 44px;
}

.sub-tags-row {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--green-d);
}
.sub-tag-dot {
  color: var(--line);
}

.dish-meta-snippet {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 6px;
  border-top: 1px dashed var(--line-2);
  margin-top: auto;
}
.sauce-snippet {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-xs);
  color: var(--ink-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.inline-sauce-ico { color: var(--green-d); flex-shrink: 0; display: block; }
.nutri-snippet {
  font-size: var(--text-xs);
  color: var(--ink-muted);
}

.dish-card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding-top: 8px;
  margin-top: 4px;
}
.price-display {
  display: flex;
  flex-direction: column;
}
.serving-price {
  font-size: var(--text-sm);
  font-weight: 800;
  color: var(--orange-ink);
}
.meal-price {
  font-size: var(--text-xs);
  color: var(--ink-muted);
}

.view-detail-btn {
  min-height: 44px;
  padding: 8px 14px;
  border: 1px solid var(--border);
  background: var(--bg);
  border-radius: var(--radius-sm);
  font-size: var(--text-xs);
  font-weight: 700;
  color: var(--green-d);
  cursor: pointer;
  transition: all 0.15s ease;
}
.view-detail-btn:hover {
  background: var(--green-soft);
  border-color: var(--green);
}

/* Banner mâm cơm Á Đông */
.viet-tray-banner {
  background: var(--amber-soft);
  border: 1.5px solid var(--red-line);
  border-radius: 20px;
  padding: 26px 24px;
  margin-bottom: 40px;
  text-align: center;
}
.tray-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 800;
  color: var(--orange-ink);
  background: var(--orange-soft);
  padding: 3px 10px;
  border-radius: 999px;
  margin-bottom: 8px;
}
.viet-tray-banner h2 {
  font-family: var(--font-display);
  font-size: clamp(21px, 3vw, 26px);
  font-weight: var(--fw-bold);
  letter-spacing: -0.01em;
  line-height: 1.25;
  color: var(--ink);
  margin: 0 0 8px;
}
.viet-tray-banner p {
  font-size: 14px;
  color: var(--muted);
  max-width: 680px;
  margin: 0 auto 20px;
  line-height: 1.5;
}
.tray-icons-row {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
  max-width: 720px;
  margin: 0 auto;
}
@media (max-width: 600px) {
  .tray-icons-row {
    grid-template-columns: repeat(3, 1fr);
  }
}
.tray-col {
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.tray-col .tray-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--green-tint);
  color: var(--green-d);
  margin-bottom: 4px;
}
.tray-col .tray-ico :deep(svg) {
  flex-shrink: 0;
  display: block;
}
.tray-col b {
  font-size: 12.5px;
  color: var(--ink);
}
.tray-col small {
  font-size: 10.5px;
  color: var(--muted);
}

/* 4. Bottom CTA banner */
.sticky-bottom-cta {
  position: static;
  margin-top: 28px;
}
.cta-inner {
  background: rgba(249, 247, 236, 0.96);
  backdrop-filter: blur(10px);
  border: 1.5px solid var(--green);
  border-radius: 18px;
  padding: 14px 22px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  box-shadow: 0 10px 30px rgba(11, 156, 99, 0.15);
}
@media (max-width: 768px) {
  .sticky-bottom-cta {
    position: static;
    margin-top: 24px;
  }
}
@media (max-width: 700px) {
  .cta-inner {
    flex-direction: column;
    align-items: stretch;
    text-align: center;
  }
}
.cta-texts {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.cta-texts b {
  font-size: 15px;
  color: var(--green-d);
}
.cta-texts span {
  font-size: 13px;
  color: var(--muted);
}
.cta-btn {
  text-decoration: none;
  min-height: 44px;
  padding: 10px 22px;
  font-size: 14px;
  font-weight: 700;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.empty-state {
  text-align: center;
  padding: 40px;
  color: var(--muted);
}
</style>
