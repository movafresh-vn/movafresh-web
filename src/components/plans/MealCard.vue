<template>
  <article class="meal" :class="{ west: meal.western }">
    <header class="meal-h">
      <div>
        <b class="meal-t">{{ t('plans.mealCard.mealTitle', { index: meal.meal_index }) }} <span class="muted">· {{ meal.day_label }}</span></b>
        <span v-if="showThemePill && meal.theme" class="pl-pill" :class="{ orange: meal.western }">{{ meal.theme }}</span>
      </div>
      <span v-if="showPrice" class="meal-price num">{{ fmt(meal.price_vnd) }}</span>
    </header>

    <ul class="parts">
      <li v-for="p in parts" :key="p.kind" class="part">
        <div class="part-row">
          <span class="kind">{{ p.label }}</span>
          <span class="dish">
            {{ dishName(p.dish) }}
            <small v-if="p.note" class="muted">{{ p.note }}</small>
          </span>
          <div v-if="showDetail || (editable && p.swappable)" class="action-btns">
            <button
              v-if="showDetail"
              type="button"
              class="detail-btn"
              :title="t('plans.mealCard.detailTitle')"
              @click="openDishDetail(p.dish.dish_id)"
            >{{ t('plans.mealCard.detailBtn') }}</button>
            <button
              v-if="editable && p.swappable"
              type="button"
              class="swap-btn"
              :aria-expanded="open === p.kind"
              @click="toggle(p.kind)"
            >{{ open === p.kind ? t('plans.mealCard.closeSwap') : t('plans.mealCard.swapBtn') }}</button>
          </div>
        </div>

        <!-- Khung đổi món nâng cao -->
        <div v-if="open === p.kind" class="swap-panel" :aria-label="t('plans.mealCard.swapPanelAria', { label: p.label })">
          <div class="swap-header">
            <div class="search-box">
              <Search :size="15" class="search-ico" aria-hidden="true" />
              <input
                v-model="searchQuery"
                type="text"
                class="search-input"
                :placeholder="t('plans.mealCard.searchPlaceholder')"
              />
            </div>
            <button
              type="button"
              class="view-all-btn"
              @click="openFactoryModal(p.kind, p.dish?.dish_id)"
            >
              <Store :size="15" aria-hidden="true" />
              <span>{{ t('plans.mealCard.openCatalogBtn') }}</span>
            </button>
          </div>

          <!-- Gợi ý đổi chéo nguyên liệu chính -->
          <div v-if="!searchQuery && crossIngredientOptions.length" class="cross-suggestions">
            <span class="sugg-label">{{ t('plans.mealCard.crossSuggLabel') }}</span>
            <div class="sugg-grid">
              <button
                v-for="o in crossIngredientOptions"
                :key="o.dish_id"
                type="button"
                class="sugg-item"
                @click="choose(p.kind, o.dish_id)"
              >
                <b class="sugg-name">{{ dishName(o) }}</b>
                <span class="sugg-delta tier" data-testid="dish-tier">{{ tierText(o.dish_id) }}</span>
              </button>
            </div>
          </div>

          <ul class="opts">
            <li v-for="o in displayedOptions" :key="o.dish_id">
              <button type="button" class="opt" :class="{ cur: o.current }" :disabled="o.current" @click="choose(p.kind, o.dish_id)">
                <div class="opt-left">
                  <span class="opt-name">{{ dishName(o) }}</span>
                  <small v-if="o.sauce_name" class="muted">{{ t('plans.mealCard.saucePrefix', { name: sauceDisplayName(o) }) }}</small>
                </div>
                <span class="delta tier" data-testid="dish-tier">
                  {{ o.current ? t('plans.mealCard.currentDish') : tierText(o.dish_id) }}
                </span>
              </button>
            </li>
          </ul>
        </div>
      </li>
    </ul>

    <footer v-if="meal.highlight_sauce" class="sauce">
      {{ t('plans.mealCard.highlightSauceLabel') }} <b>{{ sauceDisplayName(meal.highlight_sauce) }}</b>
    </footer>

    <!-- Modal Chi tiết món dùng chung -->
    <DishDetailModal
      v-if="showDetail && detailDish"
      :dish="detailDish"
      :household-size="effectiveHouseholdSize"
      :show-select="false"
      @close="detailDish = null"
    />

    <!-- Modal Toàn bộ thực đơn nhà máy -->
    <FactoryMenuModal
      v-if="activeFactoryKind"
      :current-dish-id="activeFactoryDishId"
      :current-kind="activeFactoryKind"
      :household-size="effectiveHouseholdSize"
      :options="options"
      @close="activeFactoryKind = ''"
      @select="onFactorySelect"
    />
  </article>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Search, Store } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { fmt } from '../../shared/utils/formatters';
import { DISHES, SKUS } from '../../shared/data/catalog';
import { tierLabelById } from '../../shared/domain/mealTier';
import { recipeFor } from '../../shared/data/recipes';
import FactoryMenuModal from '../modals/FactoryMenuModal.vue';
import DishDetailModal from '../modals/DishDetailModal.vue';
import { useI18n } from '../../shared/i18n';

const { t, dishName, sauceDisplayName, ingredientName } = useI18n();

const props = defineProps({
  meal: { type: Object, required: true },
  planId: { type: String, default: '' },
  editable: { type: Boolean, default: false },
  showPrice: { type: Boolean, default: true },
  showDetail: { type: Boolean, default: true },
  showThemePill: { type: Boolean, default: true },
  householdSize: { type: Number, default: 2 }
});
const emit = defineEmits(['swap', 'view']);

const open = ref('');
const options = ref([]);
const searchQuery = ref('');
const showAllDishes = ref(false);
const detailDish = ref(null);
const activeFactoryKind = ref('');
const activeFactoryDishId = ref('');

function openFactoryModal(kind, dishId) {
  activeFactoryKind.value = kind;
  activeFactoryDishId.value = dishId || '';
}

function onFactorySelect(dish) {
  const kind = activeFactoryKind.value;
  activeFactoryKind.value = '';
  choose(kind, dish.id);
}

const RICE = 'D-CRB-001';

const effectiveHouseholdSize = computed(() => props.householdSize || 2);

const parts = computed(() => {
  const s = props.meal.meal_structure;
  const list = [];
  if (s.protein_dish) list.push({ kind: 'protein', label: t('plans.mealCard.kinds.protein'), dish: s.protein_dish, swappable: true });
  if (s.veggie_dish) list.push({ kind: 'veg', label: t('plans.mealCard.kinds.veg'), dish: s.veggie_dish, swappable: true });
  if (s.soup_dish) list.push({ kind: 'soup', label: t('plans.mealCard.kinds.soup'), dish: s.soup_dish, swappable: true });
  if (s.carb_dish) {
    const rice = s.carb_dish.dish_id === RICE;
    list.push({
      kind: 'carb', label: t('plans.mealCard.kinds.carb'), dish: s.carb_dish,
      swappable: props.meal.carb_choices && props.meal.carb_choices.length > 1,
      note: rice ? t('plans.mealCard.riceWeeklyNote') : ''
    });
  }
  if (s.dessert) list.push({ kind: 'dessert', label: t('plans.mealCard.kinds.dessert'), dish: s.dessert, swappable: false, note: t('plans.mealCard.fruitWeeklyNote') });
  return list;
});

async function toggle(kind) {
  if (open.value === kind) {
    open.value = '';
    return;
  }
  searchQuery.value = '';
  showAllDishes.value = false;
  const res = await api.customer.swapOptions({ plan_id: props.planId, meal_index: props.meal.meal_index, kind });
  options.value = res.status === 'success' ? res.data.options : [];
  open.value = kind;
}

const currentDishId = computed(() => {
  const p = parts.value.find((x) => x.kind === open.value);
  return p ? p.dish.dish_id : '';
});

// Gợi ý 3-4 món khác hẳn nguyên liệu gốc
const crossIngredientOptions = computed(() => {
  const curId = currentDishId.value;
  const curDish = DISHES[curId];
  if (!curDish) return [];

  const curSku = curDish.bom?.[0]?.sku;
  const curTag = curDish.tags?.[0];

  return options.value
    .filter((o) => {
      if (o.dish_id === curId) return false;
      const d = DISHES[o.dish_id];
      if (!d) return true;
      const otherSku = d.bom?.[0]?.sku;
      const otherTag = d.tags?.[0];
      return otherSku !== curSku && otherTag !== curTag;
    })
    .slice(0, 4);
});

const displayedOptions = computed(() => {
  let list = options.value;
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.trim().toLowerCase();
    list = list.filter((o) => {
      const d = DISHES[o.dish_id];
      const matchName =
        (o.name || '').toLowerCase().includes(q) ||
        dishName(o).toLowerCase().includes(q);
      const matchSauce =
        (o.sauce_name && o.sauce_name.toLowerCase().includes(q)) ||
        (o.sauce_name && sauceDisplayName(o).toLowerCase().includes(q));
      const matchSku = d?.bom?.some((b) => {
        const sku = SKUS[b.sku];
        return (
          (sku?.name || '').toLowerCase().includes(q) ||
          ingredientName(sku || b.sku, b.sku).toLowerCase().includes(q)
        );
      });
      return matchName || matchSauce || matchSku;
    });
  } else if (!showAllDishes.value && crossIngredientOptions.value.length) {
    // Chỉ hiện các món nổi bật hoặc món đang chọn
    list = list.slice(0, 6);
  }
  return list;
});

function choose(kind, dishId) {
  open.value = '';
  emit('swap', props.meal.meal_index, kind, dishId);
}

// Giá lẻ từng món không hiện cho khách: hiện hạng món thay cho chênh lệch giá (tiền vẫn do máy chủ tính).
function tierText(dishId) {
  return tierLabelById(DISHES, dishId);
}

function openDishDetail(dishId) {
  const d = DISHES[dishId];
  if (d) {
    detailDish.value = d;
    emit('view', dishId);
  }
}

const dishSteps = computed(() => {
  if (!detailDish.value) return [];
  const r = recipeFor(detailDish.value.id);
  const fb = t('plans.mealCard.fallbackSteps');
  return r?.steps || (Array.isArray(fb) ? fb : []);
});

function formatBomGrams(gramsPerPerson) {
  const total = (gramsPerPerson || 0) * effectiveHouseholdSize.value;
  return `${total}g`;
}

function getSkuName(skuId) {
  return ingredientName(SKUS[skuId] || skuId, skuId);
}

function kindLabel(kind) {
  return t(`plans.mealCard.kindLabels.${kind}`, { fallback: t('plans.mealCard.kindLabels.fallback') });
}
</script>

<style scoped>
.meal {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 10px;
}
.meal.west { background: var(--amber-soft); border-color: var(--red-line); }
.meal-h { display: flex; justify-content: space-between; gap: 10px; align-items: flex-start; }
.meal-h > div { display: grid; gap: 6px; justify-items: start; }
.meal-t { font-size: 17px; }
.meal-price { font-size: 16px; font-weight: 700; white-space: nowrap; }
.parts {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 6px;
}
.part-row { display: grid; grid-template-columns: 76px 1fr auto; gap: 10px; align-items: center; min-height: 44px; }
.kind { font-size: 14px; font-weight: 700; color: var(--green-d); }
.dish { font-size: 16px; line-height: 1.35; }
.dish small { display: block; font-size: 13px; }

.action-btns { display: flex; gap: 6px; align-items: center; }
.detail-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 12px;
  min-height: 44px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--ink);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1.25;
  cursor: pointer;
}
.detail-btn:hover { background: var(--line-2); }

.swap-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 58px;
  min-height: 44px;
  padding: 8px 12px;
  border: 1.5px solid var(--green-d);
  background: var(--card);
  color: var(--green-d);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  font-weight: 700;
  line-height: 1.25;
  cursor: pointer;
}
.swap-btn:hover { background: var(--green-soft); }

.swap-panel {
  margin: 8px 0 12px;
  padding: 12px;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 14px;
  display: grid;
  gap: 10px;
}
.swap-header {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.search-box {
  flex: 1;
  min-width: 180px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--white);
}
.search-box:focus-within {
  border-color: var(--green);
}
.search-ico {
  color: var(--muted);
  flex-shrink: 0;
  display: block;
}
.search-input {
  width: 100%;
  flex: 1;
  min-width: 0;
  padding: 8px 0;
  border: 0;
  font-size: 14px;
  background: transparent;
  outline: none;
}
.view-all-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 12px;
  background: var(--green-soft);
  border: 1px solid var(--green);
  color: var(--green-d);
  border-radius: 8px;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.25;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}
.view-all-btn :deep(svg) {
  flex-shrink: 0;
  display: block;
}
.view-all-btn:hover {
  background: var(--green-d);
  color: var(--white);
}

.cross-suggestions {
  background: var(--white);
  border: 1px solid var(--line-2);
  border-radius: 10px;
  padding: 10px;
  display: grid;
  gap: 6px;
}
.sugg-label { font-size: 12px; font-weight: 700; color: var(--muted); text-transform: uppercase; }
.sugg-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 6px; }
.sugg-item {
  padding: 6px 8px;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 8px;
  text-align: left;
  display: grid;
  gap: 2px;
  cursor: pointer;
}
.sugg-item:hover { border-color: var(--green); background: var(--green-soft); }
.sugg-name { font-size: 13px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sugg-delta { font-size: 12px; font-weight: 700; }

.opts { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.opt {
  width: 100%;
  min-height: 44px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  text-align: left;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 8px 12px;
  cursor: pointer;
}
.opt:hover:not(:disabled) { border-color: var(--green); background: var(--green-soft); }
.opt.cur { background: var(--green-soft); border-color: var(--green); font-weight: 600; }
.opt-left { display: grid; gap: 2px; }
.opt-name { font-size: 15px; font-weight: 600; }
.delta { font-size: 14px; font-weight: 700; white-space: nowrap; }
.delta.up { color: var(--orange-ink); }
.delta.down { color: var(--green-d); }

.sauce {
  font-size: 14px;
  background: var(--orange-soft);
  color: var(--orange-ink);
  border-radius: 10px;
  padding: 8px 12px;
  margin-top: auto;
}

@media (max-width: 480px) {
  .part-row { grid-template-columns: 60px 1fr auto; gap: 6px; }
  .detail-btn, .swap-btn { padding: 4px 6px; font-size: 13px; }
}
</style>
