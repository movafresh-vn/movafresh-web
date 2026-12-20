<template>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="swap-title" @click.self="close">
    <div class="mbox box">
      <button class="mclose" type="button" :disabled="busy" @click="close" :aria-label="t('account.mealChange.closeAria')"><X :size="18" aria-hidden="true" /></button>
      <h2 id="swap-title" class="pl-h2">{{ t('account.mealChange.title') }}</h2>
      <p class="pl-note">{{ t('account.mealChange.subtitlePre', { week: week.number, meal: target.meal.meal_index }) }} <b>{{ dishName(target.dish) }}</b></p>

      <p v-if="loadError" class="pl-error" role="alert">{{ loadError }}</p>

      <template v-else-if="!preview">
        <p class="pl-note">{{ t('account.mealChange.deadlinePre') }} <b>{{ deadline }}</b>.</p>

        <!-- Tìm kiếm và Mở rộng -->
        <div class="swap-search-bar">
          <div class="search-box-wrap">
            <Search :size="15" class="search-ico" aria-hidden="true" />
            <input
              v-model="searchQuery"
              type="text"
              class="pl-input search-box"
              :placeholder="t('account.mealChange.searchPlaceholder')"
            />
          </div>
          <button
            type="button"
            class="open-factory-btn"
            @click="showFactoryModal = true"
          >
            <Store :size="15" aria-hidden="true" />
            <span>{{ t('account.mealChange.openFactoryBtn') }}</span>
          </button>
        </div>

        <!-- Gợi ý chéo nguyên liệu -->
        <div v-if="!searchQuery && crossSuggestions.length" class="cross-box">
          <span class="cross-title">{{ t('account.mealChange.crossSuggTitle') }}</span>
          <div class="cross-chips">
            <button
              v-for="o in crossSuggestions"
              :key="o.dish_id"
              type="button"
              class="sugg-chip"
              @click="choose(o)"
            >
              <b>{{ dishName(o) }}</b>
              <span class="num sugg-delta" :class="{ up: o.price_delta_vnd > 0, down: o.price_delta_vnd < 0 }">
                {{ deltaText(o.price_delta_vnd) }}
              </span>
            </button>
          </div>
        </div>

        <div class="pl-chips col" role="list">
          <div v-for="o in filteredOptions" :key="o.dish_id" class="opt-row">
            <button
              type="button"
              class="pl-chip big flex-1"
              :class="{ on: o.current }"
              :disabled="o.current"
              role="listitem"
              @click="choose(o)"
            >
              <b>{{ dishName(o) }}</b>
              <small>
                <template v-if="o.sauce_name">{{ sauceDisplayName(o) }} · </template>
                <span class="num" :class="{ up: o.price_delta_vnd > 0, down: o.price_delta_vnd < 0 }">
                  {{ o.current ? t('account.mealChange.currentTag') : deltaText(o.price_delta_vnd) }}
                </span>
              </small>
            </button>
            <button
              type="button"
              class="detail-mini-btn"
              :title="t('account.mealChange.detailTitle')"
              :aria-label="t('account.mealChange.detailAria')"
              @click.stop="openDetail(o.dish_id)"
            ><Info :size="16" aria-hidden="true" /></button>
          </div>
        </div>
      </template>

      <template v-else>
        <p class="pl-note">{{ t('account.mealChange.swapDeadlinePre') }} <b>{{ preview.deadline_label }}</b>.</p>
        <div class="sum">
          <p><span class="muted">{{ t('account.mealChange.fromLbl') }}</span> <b>{{ dishName(preview.from) }}</b></p>
          <p v-if="preview.from.amount_vnd != null" class="num">{{ fmt(preview.from.amount_vnd) }}</p>
          <p><span class="muted">{{ t('account.mealChange.toLbl') }}</span> <b>{{ dishName(preview.to) }}</b></p>
          <p v-if="preview.to.amount_vnd != null" class="num">{{ fmt(preview.to.amount_vnd) }}</p>
          <p v-if="preview.carb_reset" class="pl-note">{{ t('account.mealChange.carbResetNote', { name: dishName(preview.carb_reset) }) }}</p>
        </div>

        <PaymentBreakdown v-if="preview.breakdown" kind="meal_change" :estimate="true" :data="preview.breakdown" />
        <div class="pl-panel" :class="preview.delta_vnd > 0 ? 'warn' : 'good'" role="status">
          <p class="num">
            <template v-if="preview.delta_vnd === 0">{{ t('account.mealChange.noPriceChange') }}</template>
            <template v-else>{{ t('account.mealChange.diffPrefix') }} <b class="big">{{ preview.delta_vnd > 0 ? '+' : '−' }}{{ fmt(Math.abs(preview.delta_vnd)) }}</b></template>
          </p>
          <p v-if="preview.settle?.mode === 'charge'" class="num">
            {{ t('account.mealChange.settleCharge') }}
            <b>{{ fmt(preview.settle.balance_before_vnd) }}</b> → <b>{{ fmt(preview.settle.balance_after_vnd) }}</b>.
          </p>
          <p v-else-if="preview.settle?.mode === 'refund'" class="num">
            {{ t('account.mealChange.settleRefund') }}
            <b>{{ fmt(preview.settle.balance_before_vnd) }}</b> {{ t('account.mealChange.settleRefundMid') }} <b>{{ fmt(preview.settle.balance_after_vnd) }}</b>.
          </p>
          <p v-else class="num">
            {{ t('account.mealChange.settleUnchargedPre') }} <b>{{ preview.charge_label }}</b> {{ t('account.mealChange.settleUnchargedMid') }} {{ fmt(preview.old_amount_vnd) }} {{ t('account.mealChange.settleUnchargedTo') }} <b>{{ fmt(preview.new_amount_vnd) }}</b>.
          </p>
        </div>

        <p v-if="preview.settle && !preview.settle.enough" class="pl-error" role="alert">
          {{ t('account.mealChange.shortErr', { amount: fmt(preview.settle.short_vnd) }) }}
        </p>
        <p v-if="error" class="pl-error" role="alert">{{ error }}</p>

        <div class="btns">
          <button v-if="!preview.settle || preview.settle.enough" class="pl-btn primary" type="button" :disabled="busy || !preview.quote_hash" @click="confirm">{{ t('account.mealChange.confirmBtn') }}</button>
          <button v-else class="pl-btn orange" type="button" @click="topup">{{ t('account.mealChange.topupBtn') }}</button>
          <button class="pl-btn" type="button" :disabled="busy || uncertain" @click="preview = null">{{ t('account.mealChange.pickOtherBtn') }}</button>
        </div>
      </template>

      <!-- Modal Chi tiết món dùng chung -->
      <DishDetailModal
        v-if="selectedDishDetail"
        :dish="selectedDishDetail"
        :household-size="target.meal.household_size || 2"
        :show-select="true"
        :is-current="selectedDishDetail.id === target.dish.dish_id"
        @close="selectedDishDetail = null"
        @select="chooseFromDetail(selectedDishDetail)"
      />

      <!-- Modal Danh sách thực đơn toàn bộ nhà máy -->
      <FactoryMenuModal
        v-if="showFactoryModal"
        :current-dish-id="target.dish.dish_id"
        :current-kind="target.dish.kind"
        :household-size="target.meal.household_size || 2"
        :options="options"
        @close="showFactoryModal = false"
        @select="onFactorySelect"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { Info, Search, Store, X } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { newKey } from '../../shared/api/http';
import { fmt } from '../../shared/utils/formatters';
import { checkoutErrorMessage } from '../../shared/domain/checkoutError';
import { useI18n } from '../../shared/i18n';
import { useMovaStore } from '../../stores/useMovaStore';
import { DISHES, SKUS } from '../../shared/data/catalog';
import { recipeFor } from '../../shared/data/recipes';
import FactoryMenuModal from '../modals/FactoryMenuModal.vue';
import DishDetailModal from '../modals/DishDetailModal.vue';
import PaymentBreakdown from '../shared/PaymentBreakdown.vue';

const { t, dishName, sauceDisplayName, ingredientName } = useI18n();
const props = defineProps({
  week: { type: Object, required: true },
  target: { type: Object, required: true } // { meal, dish }
});
const emit = defineEmits(['close', 'done']);
const store = useMovaStore();

const base = { subscription_id: props.week.subscription_id, week_index: props.week.week_index, meal_index: props.target.meal.meal_index, kind: props.target.dish.kind };
const loadError = ref('');
const options = ref([]);
const deadline = ref('');
onMounted(async () => {
  const res = await api.customer.mealOptions(base);
  if (res.status === 'success') {
    options.value = res.data.options;
    deadline.value = res.data.deadline_label;
  } else {
    loadError.value = res.error.message;
  }
});
const preview = ref(null);
const error = ref('');
const busy = ref(false);
const uncertain = ref(false);
const searchQuery = ref('');
const showFactoryModal = ref(false);
const selectedDishDetail = ref(null);
let picked = null;
let requestKey = null;

async function onFactorySelect(dish) {
  showFactoryModal.value = false;
  const o = options.value.find((x) => x.dish_id === dish.id) || { dish_id: dish.id, name: dish.name };
  await choose(o);
}

const deltaText = (v) => (v === 0 ? t('account.mealChange.samePrice') : `${v > 0 ? '+' : '−'}${fmt(Math.abs(v))}`);

const crossSuggestions = computed(() => {
  const curDish = DISHES[props.target.dish.dish_id];
  if (!curDish) return [];
  const curSku = curDish.bom?.[0]?.sku;
  const curTag = curDish.tags?.[0];

  return options.value
    .filter((o) => {
      if (o.dish_id === props.target.dish.dish_id) return false;
      const d = DISHES[o.dish_id];
      if (!d) return true;
      return d.bom?.[0]?.sku !== curSku && d.tags?.[0] !== curTag;
    })
    .slice(0, 4);
});

const filteredOptions = computed(() => {
  if (!searchQuery.value.trim()) return options.value;
  const q = searchQuery.value.trim().toLowerCase();
  return options.value.filter((o) => {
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
});

async function choose(o) {
  error.value = '';
  picked = o;
  requestKey = null;
  const p = await api.customer.previewMealChange({ ...base, dish_id: o.dish_id });
  if (p.status === 'error') error.value = checkoutErrorMessage(p.error.code, p.error.message);
  else preview.value = p.data;
}

function openDetail(dishId) {
  selectedDishDetail.value = DISHES[dishId] || null;
}

const detailSteps = computed(() => {
  if (!selectedDishDetail.value) return [];
  const r = recipeFor(selectedDishDetail.value.id);
  return r?.steps || [];
});

function chooseFromDetail(dish) {
  const o = options.value.find((x) => x.dish_id === dish.id);
  selectedDishDetail.value = null;
  if (o) choose(o);
  else error.value = t('account.mealChange.dishUnavailable');
}

async function confirm() {
  if (busy.value) return;
  busy.value = true;
  requestKey ||= newKey();
  try {
    const r = await api.customer.changeMeal({ ...base, dish_id: picked.dish_id, key: requestKey, expected_quote_hash: preview.value.quote_hash });
    if (r.status === 'error') {
      if (r.error.code === 'BAD_RESPONSE' || r.error.status >= 500) uncertain.value = true;
      if (uncertain.value) await store.refresh();
      error.value = uncertain.value
        ? t('account.mealChange.uncertainErr')
        : r.error.details?.reason === 'PRICE_CHANGED'
          ? t('plans.checkout.payBar.quoteChanged')
          : checkoutErrorMessage(r.error.code, r.error.message);
      return;
    }
    uncertain.value = false;
    await store.refresh();
    store.toast(t('account.mealChange.swappedToast', { name: dishName(picked) }));
    emit('done');
  } catch {
    uncertain.value = true;
    error.value = t('account.mealChange.networkUncertainErr');
    await store.refresh();
  } finally {
    busy.value = false;
  }
}

function close() {
  if (busy.value) return;
  if (uncertain.value && !window.confirm(t('account.mealChange.closeConfirm'))) return;
  emit('close');
}

function topup() {
  emit('close');
  store.openModal('topup');
}
</script>

<style scoped>
.box {
  box-sizing: border-box;
  width: 100%;
  max-width: 540px;
  min-width: 0;
  padding: 26px 20px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  position: relative;
}
.box > * { min-width: 0; }
.box .pl-h2 { padding-right: 48px; }
.box .pl-note,
.sum p,
.pl-panel p { min-width: 0; overflow-wrap: break-word; }
.sum { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; font-size: 17px; }
.big { font-size: 22px; }
.btns { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }
.up { color: var(--orange-ink); font-weight: 700; }
.down { color: var(--green-d); font-weight: 700; }
.pl-chip.big:disabled { opacity: 1; cursor: default; }

.swap-search-bar {
  margin: -4px 0 4px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: stretch;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
.search-box-wrap {
  flex: 1 1 220px;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 12px;
  border: 1.5px solid var(--line-strong);
  border-radius: 10px;
  background: var(--white);
}
.search-box-wrap:focus-within {
  border-color: var(--green-d);
  box-shadow: 0 0 0 3px var(--green-soft);
}
.search-ico {
  color: var(--muted);
  flex-shrink: 0;
  display: block;
}
.search-box { flex: 1; min-width: 0; min-height: 40px; border: 0; border-radius: 0; font-size: 14px; padding: 6px 0; background: transparent; box-shadow: none; }
.search-box:focus { box-shadow: none; }
.open-factory-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex: 0 1 auto;
  min-width: 0;
  max-width: 100%;
  min-height: 44px;
  padding: 8px 12px;
  box-sizing: border-box;
  background: var(--green-soft);
  color: var(--green-d);
  border: 1px solid var(--green);
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.3;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: normal;
  overflow-wrap: break-word;
}
.open-factory-btn span { min-width: 0; }
.open-factory-btn :deep(svg) {
  flex-shrink: 0;
  display: block;
}
.open-factory-btn:hover {
  background: var(--green-dd);
  color: var(--white);
}

.cross-box {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
.cross-title { font-size: 12px; font-weight: 700; color: var(--muted); text-transform: uppercase; min-width: 0; overflow-wrap: break-word; }
.cross-chips {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
  gap: 8px;
  width: 100%;
  min-width: 0;
}
.sugg-chip {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  min-height: 44px;
  padding: 8px 10px;
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: 8px;
  text-align: left;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 4px 8px;
  cursor: pointer;
}
.sugg-chip:hover { border-color: var(--green); background: var(--green-soft); }
.sugg-chip b {
  flex: 1 1 120px;
  min-width: 0;
  font-size: 13px;
  line-height: 1.35;
  white-space: normal;
  overflow-wrap: break-word;
}
.sugg-delta {
  flex: 0 0 auto;
  min-width: 0;
  max-width: 100%;
  font-size: 12px;
  font-weight: 700;
  white-space: normal;
}

.pl-chips.col { min-width: 0; max-width: 100%; width: 100%; gap: 8px; }
.opt-row {
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
.pl-chip.big {
  min-height: 44px;
  padding: 10px 14px;
  border-radius: 11px;
  line-height: 1.35;
}
.flex-1 {
  flex: 1 1 0%;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
  white-space: normal;
  overflow-wrap: break-word;
}
.pl-chip.big b {
  display: block;
  min-width: 0;
  max-width: 100%;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  white-space: normal;
  overflow-wrap: break-word;
}
.pl-chip.big small {
  display: block;
  min-width: 0;
  max-width: 100%;
  font-size: 12.5px;
  line-height: 1.35;
  margin-top: 2px;
  white-space: normal;
  overflow-wrap: break-word;
}
@media (max-width: 520px) {
  .box { padding: 22px 16px; }
  .open-factory-btn { flex: 1 1 100%; width: 100%; }
}
.detail-mini-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  flex-shrink: 0;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 11px;
  padding: 0 10px;
  color: var(--green-d);
  cursor: pointer;
}
.detail-mini-btn :deep(svg) {
  display: block;
  flex-shrink: 0;
}
.detail-mini-btn:hover { background: var(--line); }

.sub-modal {
  position: absolute;
  inset: 0;
  background: var(--overlay-dark);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 10;
}
.sub-modal-box {
  background: var(--white);
  border-radius: 16px;
  padding: 20px;
  width: 100%;
  max-width: 440px;
  max-height: 85vh;
  overflow-y: auto;
  display: grid;
  gap: 10px;
  position: relative;
  box-shadow: var(--shadow-sheet);
}
.detail-header { display: grid; gap: 4px; }
.terroir-pill { font-size: 12px; font-weight: 700; color: var(--green-d); background: var(--green-soft); padding: 2px 8px; border-radius: 6px; width: fit-content; }
.detail-name { font-size: 18px; font-weight: 800; margin: 0; }
.detail-story { background: var(--surface); border-left: 3px solid var(--green); padding: 8px 10px; border-radius: 6px; font-size: 13px; line-height: 1.45; color: var(--ink-2); display: grid; gap: 4px; }
.detail-story p { margin: 0; }
.chef-note { color: var(--green-d); background: var(--green-tint); padding: 4px 8px; border-radius: 4px; }
.detail-section { font-size: 13px; display: grid; gap: 2px; }
.spec-line { font-size: 13px; color: var(--muted); margin: 0; }
.storage-line { font-size: 12px; color: var(--blue); margin: 0; }
.nutri-bar { font-size: 13px; color: var(--ink); background: var(--bg); padding: 6px 10px; border-radius: 6px; }
.detail-steps { font-size: 13px; background: var(--amber-soft); border: 1px solid var(--amber-line); padding: 8px 10px; border-radius: 8px; }
.detail-steps ol { margin: 4px 0 0; padding-left: 18px; display: grid; gap: 4px; }
.detail-actions { margin-top: 6px; }
</style>
