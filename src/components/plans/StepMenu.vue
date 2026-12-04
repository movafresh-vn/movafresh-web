<template>
  <div class="menu">
    <div v-if="savedProfileBanner" class="pl-card saved-profile-bar" data-testid="saved-profile-bar">
      <span>{{ t('plans.stepMenu.savedBarText') }} <router-link to="/plans?step=1&edit=1&q=1" class="edit-pref-link">{{ t('plans.stepMenu.editPrefLink') }}</router-link></span>
    </div>

    <header class="m-head">
      <h1 class="pl-h1">{{ t('plans.stepMenu.chefTopTitle') }}</h1>
      <p class="pl-lead">
        {{ t('plans.stepMenu.chefTopLead') }}
      </p>
    </header>

    <AiAgentsPanel
      ref="assistant"
      :has-applied-menu="menuReady"
      @behavior-consent-change="behaviorTrackingEnabled = $event"
      @meal-plan-generated="applyChefMenu"
      @meal-plan-unavailable="useSuggestedMenu"
    />

    <p v-if="fallbackNotice" class="menu-fallback" role="status">{{ fallbackNotice }}</p>
    <p v-if="store.error" class="pl-error" role="alert">{{ store.error }}</p>
    <p v-if="!menuReady && !store.error" class="menu-gate" role="status">
      {{ t('plans.stepMenu.gateNotice') }}
    </p>

    <template v-if="menuReady && plan">
      <header class="m-head menu-main-head">
        <div class="menu-head-top">
          <div>
            <h2 class="pl-h1">{{ t('plans.stepMenu.weekHeading', { week: selectedWeekTab }) }}</h2>
            <p class="pl-lead">
              {{ fallbackNotice ? t('plans.stepMenu.leadFallbackPrefix') : t('plans.stepMenu.leadChefPrefix') }}
              {{ t('plans.stepMenu.leadAfter', { meals: plan.meals_per_week, people: plan.household_size }) }}
            </p>
          </div>
        </div>

        <!-- Thanh chuyển xem thực đơn 4 tuần -->
        <div v-if="weekTabs.length > 1" class="week-tabs-bar" role="tablist" :aria-label="t('plans.stepMenu.weekTabsAria')" data-testid="step2-week-tabs">
          <button
            v-for="w in weekTabs"
            :key="w.week_number"
            type="button"
            role="tab"
            class="week-tab-btn"
            :class="{ active: selectedWeekTab === w.week_number }"
            :aria-selected="selectedWeekTab === w.week_number"
            @click="selectedWeekTab = w.week_number"
          >
            <span>{{ t('plans.stepMenu.weekTabBtn', { week: w.week_number }) }}</span>
            <small v-if="w.week_number === 1">{{ t('plans.stepMenu.personalizedTag') }}</small>
            <small v-else>{{ t('plans.stepMenu.projectedTag') }}</small>
          </button>
        </div>

        <p v-if="selectedWeekTab > 1" class="projected-week-note" role="status" data-testid="projected-week-note">
          <Sparkles :size="15" aria-hidden="true" class="note-ico" />
          <span>{{ t('plans.stepMenu.projectedNote') }}</span>
        </p>
      </header>

      <div class="m-grid">
        <section class="pl-card people" style="grid-area: people">
          <div class="people-in">
            <b class="p-t">{{ t('plans.stepMenu.peopleTitle') }}</b>
            <PeopleStepper :model-value="plan.household_size" @update:model-value="(v) => store.configure({ household_size: v })" />
          </div>
          <div class="people-in meals-col">
            <b class="p-t">{{ t('plans.stepMenu.mealsPerWeekTitle') }}</b>
            <PeopleStepper :model-value="plan.meals_per_week" :min="3" :max="21" :label="t('plans.stepMenu.mealsPerWeekUnit')" @update:model-value="(v) => store.configure({ meals_per_week: v })" />
          </div>
        </section>

        <aside class="side" style="grid-area: side">
          <div class="side-price">
            <PriceBlock
              :quote="plan.quote"
              :household-size="plan.household_size"
              :active-week="selectedWeekTab"
              interactive-weeks
              @select-week="(w) => (selectedWeekTab = w)"
            />
          </div>
          <div class="side-upsell">
            <ValueQuestions :questions="plan.value_questions" @answer="(id, v) => store.answerUpsell(id, v)" />
          </div>
        </aside>

        <section class="meals" style="grid-area: meals" :aria-label="t('plans.stepMenu.mealsSectionAria', { week: selectedWeekTab })">
          <MealCard
            v-for="m in activeWeekMeals"
            :key="`${selectedWeekTab}-${m.meal_index}`"
            :meal="m"
            :plan-id="plan.plan_id"
            :household-size="plan.household_size"
            :editable="selectedWeekTab === 1"
            @swap="onSwap"
            @view="onDishView"
          />
          <p v-if="staples" class="staples">
            <b>{{ t('plans.stepMenu.staplesLabel') }}</b>
            {{ staples }}
          </p>
        </section>
      </div>

      <!-- Add-on đồ Tết: chỉ hiện khi chiến dịch đang chạy. -->
      <section v-if="addons.length" class="pl-card addons" data-testid="tet-addons" :aria-label="t('plans.stepMenu.addonsAria')">
        <h2 class="pl-h2">{{ t('plans.stepMenu.addonsTitle') }}</h2>
        <p class="pl-note">{{ t('plans.stepMenu.addonsNote') }}</p>
        <ul class="addon-list">
          <li v-for="a in addons" :key="a.id">
            <label class="addon" :class="{ on: store.checkout.addons.includes(a.id) }">
              <input type="checkbox" :checked="store.checkout.addons.includes(a.id)" @change="onAddon(a.id)" />
              <span class="addon-name">{{ localizedField(a, 'name') }} <small class="muted">({{ a.unit }})</small></span>
              <span class="num addon-price">~{{ fmt(a.priceVnd) }} <small class="muted">{{ t('plans.stepMenu.addonsExpected') }}</small></span>
            </label>
          </li>
        </ul>
      </section>

      <p v-if="store.checkout.lockMenu" class="pl-panel good" role="status" data-testid="lock-menu-on">
        {{ t('plans.stepMenu.lockMenuOn') }} <button type="button" class="link-btn" @click="onLockMenu(false)">{{ t('plans.stepMenu.unlockMenuBtn') }}</button>
      </p>

      <div class="cta">
        <div class="cta-sum">
          <small>{{ t('plans.stepMenu.ctaPackageValue', { weeks: plan.quote.weeks, amount: fmt(plan.quote.package_value_vnd) }) }}</small>
          <b class="num">
            ~{{ fmt(Math.round(plan.quote.per_meal_list_vnd / (plan.household_size || 1))) }}
            <span class="pl-unit">{{ t('plans.stepMenu.ctaPerServing') }}</span>
            <span class="pl-sub-unit"> {{ t('plans.stepMenu.ctaPerMeal', { amount: fmt(plan.quote.per_meal_list_vnd) }) }}</span>
          </b>
        </div>
        <button class="pl-btn primary" type="button" @click="$emit('next')">{{ t('plans.stepMenu.ctaNextBtn') }}</button>
      </div>
    </template>
    <div v-else-if="!plan" class="pl-card">{{ t('plans.stepMenu.loadingSurvey') }}</div>

    <!-- Popup món theo nguyên liệu mùa + ưu đãi chốt món 72h: chỉ mở khi chiến dịch đang chạy, mỗi phiên một lần -->
    <SeasonalOfferModal v-if="offerOpen" :picks="seasonalPicks" @accept="onLockMenu(true)" @decline="closeOffer" @close="closeOffer" />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { Sparkles } from 'lucide-vue-next';
import MealCard from './MealCard.vue';
import PriceBlock from './PriceBlock.vue';
import ValueQuestions from './ValueQuestions.vue';
import PeopleStepper from './PeopleStepper.vue';
import AiAgentsPanel from '../store/AiAgentsPanel.vue';
import { usePlanFlowStore } from '../../stores/usePlanFlowStore';
import { useMovaStore } from '../../stores/useMovaStore';
import { trackAiEvents } from '../../services/aiApi';
import { fmt } from '../../shared/utils/formatters';
import SeasonalOfferModal from '../modals/SeasonalOfferModal.vue';
import { DISHES, SKUS } from '../../shared/data/catalog';
import { campaignActive, seasonalDishes, tetAddons, toggleAddon } from '../../shared/domain/campaign';
import { useI18n } from '../../shared/i18n';

const { locale, t, localizedField, ingredientName } = useI18n();
defineEmits(['next']);
const store = usePlanFlowStore();
store.clearCheckoutErrors();
const accountStore = useMovaStore();
const savedProfileBanner = computed(() => Boolean(accountStore.isLoggedIn && accountStore.account?.customer?.onboarding_completed));
const plan = computed(() => store.plan);
const selectedWeekTab = ref(1);
const weekTabs = computed(() => {
  if (Array.isArray(plan.value?.weeks_menus) && plan.value.weeks_menus.length) return plan.value.weeks_menus;
  return plan.value ? [{ week_number: 1, meals: plan.value.meals, weekly_staples: plan.value.weekly_staples }] : [];
});
const activeWeekObj = computed(() => weekTabs.value.find((w) => w.week_number === selectedWeekTab.value) || weekTabs.value[0] || null);
const activeWeekMeals = computed(() => activeWeekObj.value?.meals || plan.value?.meals || []);
const assistant = ref(null);
const hasAiConfig = Boolean(import.meta.env.VITE_API_BASE_URL);
const menuReady = ref(store.chefMenuApplied || !hasAiConfig);
const fallbackNotice = ref(!store.chefMenuApplied && !hasAiConfig
  ? t('plans.stepMenu.fallbackUnconfigured')
  : '');
const behaviorTrackingEnabled = ref(false);
const trackedSwapCount = ref(0);

// Chiến dịch (mặc định tắt): add-on Tết và popup chốt món chỉ hiện khi máy chủ/cấu hình báo chiến dịch đang chạy.
const campaignOn = computed(() => campaignActive({ plan: store.plan, preview: store.preview }));
const addons = computed(() => tetAddons(campaignOn.value));
const seasonalPicks = computed(() => seasonalDishes(DISHES, new Date().getMonth() + 1, { skus: SKUS }));
const OFFER_SEEN = 'mova_seasonal_offer_seen';
const offerOpen = ref(false);

function offerSeen() {
  try {
    return sessionStorage.getItem(OFFER_SEEN) === '1';
  } catch {
    return false;
  }
}

function closeOffer() {
  offerOpen.value = false;
  try {
    sessionStorage.setItem(OFFER_SEEN, '1');
  } catch {
    // bỏ qua
  }
}

function onLockMenu(on) {
  store.checkout.lockMenu = on;
  store.persist();
  closeOffer();
}

function onAddon(id) {
  store.checkout.addons = toggleAddon(store.checkout.addons || [], id);
  store.persist();
}

watch([campaignOn, menuReady], ([on, ready]) => {
  if (on && ready && plan.value && !offerSeen()) offerOpen.value = true;
}, { immediate: true });

async function useSuggestedMenu(reason = t('plans.stepMenu.fallbackIncomplete')) {
  if (!(await store.useSuggestedMenu())) return;
  menuReady.value = true;
  fallbackNotice.value = reason;
}

async function applyChefMenu(chefPlan) {
  store.error = '';
  menuReady.value = false;
  store.setChefMenuApplied(false);

  if (!plan.value || !Array.isArray(chefPlan?.meals) || chefPlan.meals.length !== plan.value.meals.length) {
    await useSuggestedMenu(t('plans.stepMenu.fallbackUnsafeCount'));
    return;
  }
  if (!chefPlan.meals.every((meal, index) => meal?.meal_index === plan.value.meals[index].meal_index)) {
    await useSuggestedMenu(t('plans.stepMenu.fallbackMismatch'));
    return;
  }

  const meals = chefPlan.meals.map((meal) => ({
    meal_index: meal.meal_index,
    western: meal.western,
    dishes: {
      protein: meal.meal_structure?.protein_dish?.dish_id,
      soup: meal.meal_structure?.soup_dish?.dish_id,
      veg: meal.meal_structure?.veggie_dish?.dish_id,
      carb: meal.meal_structure?.carb_dish?.dish_id,
      dessert: meal.meal_structure?.dessert?.dish_id
    }
  }));
  if (!(await store.applyChefMenu(meals))) {
    const reason = store.error || t('plans.stepMenu.fallbackDishMismatch');
    await useSuggestedMenu(`${reason} ${t('plans.stepMenu.fallbackSuffix')}`);
    return;
  }
  fallbackNotice.value = '';
  menuReady.value = true;
}

async function onSwap(mealIndex, kind, dishId) {
  const meal = plan.value?.meals.find((item) => item.meal_index === mealIndex);
  const partName = { protein: 'protein_dish', veg: 'veggie_dish', soup: 'soup_dish', carb: 'carb_dish' }[kind];
  const previousDishId = partName ? meal?.meal_structure?.[partName]?.dish_id : null;
  const changed = await store.swap(mealIndex, kind, dishId);
  if (!changed || !behaviorTrackingEnabled.value || !previousDishId || previousDishId === dishId) return;

  try {
    await trackAiEvents([
      { dish_id: previousDishId, event_type: 'swap_out' },
      { dish_id: dishId, event_type: 'swap_in' }
    ]);
    trackedSwapCount.value += 1;
    if (trackedSwapCount.value >= 3) {
      trackedSwapCount.value = 0;
      await assistant.value?.refreshGu();
    }
  } catch (cause) {
    accountStore.toast(cause instanceof Error ? cause.message : t('plans.stepMenu.trackSwapErr'));
  }
}

async function onDishView(dishId) {
  if (!behaviorTrackingEnabled.value) return;
  try {
    await trackAiEvents([{ dish_id: dishId, event_type: 'view_detail' }]);
  } catch (cause) {
    accountStore.toast(cause instanceof Error ? cause.message : t('plans.stepMenu.trackViewErr'));
  }
}

const staples = computed(() => {
  const s = activeWeekObj.value?.weekly_staples || (plan.value && plan.value.weekly_staples);
  if (!s) return '';
  const rawKg = s.rice_grams ? (s.rice_grams / 1000).toFixed(1) : '';
  const kg = locale.value === 'en' ? rawKg : rawKg.replace('.', ',');
  const rice = s.rice_grams ? t('plans.stepMenu.staplesRiceWeek', { kg }) : '';
  const fruitsText = Array.isArray(s.fruits) && s.fruits.length
    ? s.fruits.map((f) => ingredientName(f)).join(', ')
    : '';
  const fruit = fruitsText ? t('plans.stepMenu.staplesFruitWeek', { fruits: fruitsText }) : '';
  return [rice, fruit].filter(Boolean).join('; ') + '.';
});
</script>

<style scoped>
.saved-profile-bar { margin-bottom: 12px; padding: 10px 14px; background: var(--green-soft); color: var(--green-d); font-size: 14px; font-weight: 600; display: flex; justify-content: space-between; align-items: center; }
.edit-pref-link { color: var(--green-d); text-decoration: underline; font-weight: 700; }
.m-head { margin-bottom: 14px; }
.menu-main-head {
  margin-top: 28px;
  padding-top: 22px;
  border-top: 1px solid var(--line-2);
}
.week-tabs-bar {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-top: 12px;
}
.week-tab-btn {
  min-height: 46px;
  padding: 8px 10px;
  border-radius: var(--r-ctl, 12px);
  border: 1.5px solid var(--line);
  background: var(--card);
  color: var(--ink);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}
.week-tab-btn span { font-size: 14px; font-weight: 800; }
.week-tab-btn small { font-size: 11px; font-weight: 600; color: var(--muted); }
.week-tab-btn:hover { border-color: var(--green); }
.week-tab-btn.active {
  background: var(--green-soft);
  border-color: var(--green-d);
  color: var(--green-d);
}
.week-tab-btn.active small { color: var(--green-d); }
.projected-week-note {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 0 0;
  padding: 10px 14px;
  border-radius: var(--r-ctl, 12px);
  background: var(--amber-soft);
  border: 1px solid var(--amber-line);
  color: var(--amber-ink);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.45;
}
.note-ico { flex-shrink: 0; display: block; color: var(--orange-ink); }
.addons { display: grid; gap: 10px; margin-top: 16px; }
.addon-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.addon { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 8px 12px; border: 1.5px solid var(--line); border-radius: 12px; }
.addon.on { border-color: var(--green); background: var(--green-soft); }
.addon-name { flex: 1; }
.addon-price { font-weight: 700; }
.link-btn { background: none; border: 0; padding: 0; font: inherit; text-decoration: underline; cursor: pointer; color: inherit; }
.menu-gate { margin: 18px 0 0; padding: 14px 18px; border-radius: 12px; background: var(--green-soft); color: var(--green-d); }
.menu-fallback { margin: 18px 0 0; padding: 14px 18px; border-radius: 12px; background: var(--green-soft); color: var(--green-d); }
.m-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  grid-template-areas: 'people side' 'meals side';
  grid-template-rows: auto 1fr;
  gap: 16px;
  align-items: start;
}
.m-grid > * { min-width: 0; }
.people {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  padding: 16px 18px;
  align-items: center;
}
.people-in {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.people-in.meals-col {
  padding-left: 14px;
  border-left: 1px dashed var(--line);
}
.p-t { font-size: 15.5px; font-weight: 800; color: var(--ink); text-align: center; }
.side { display: grid; gap: 14px; position: sticky; top: 84px; min-width: 0; }
.side-price, .side-upsell { min-width: 0; }
.meals { display: grid; gap: 12px; min-width: 0; }
.staples { font-size: 15px; background: var(--green-soft); color: var(--green-d); border-radius: 12px; padding: 10px 14px; }
.cta {
  position: sticky; bottom: 0; z-index: 15; margin: 18px -20px 0; padding: 12px 20px max(12px, var(--zmp-safe-bottom, env(safe-area-inset-bottom, 0px)));
  background: rgba(249, 247, 236, .96); backdrop-filter: blur(8px); border-top: 1px solid var(--line);
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
}
.cta-sum { display: grid; line-height: 1.15; }
.cta-sum small { font-size: 14px; color: var(--muted); }
.cta-sum b { font-size: 22px; }
.pl-unit { font-size: 15px; font-weight: 500; color: var(--muted); }

@media (max-width: 900px) {
  .m-grid { grid-template-columns: minmax(0, 1fr); grid-template-areas: 'people' 'price' 'meals' 'upsell'; }
  .side { display: contents; position: static; }
  .side-price { grid-area: price; min-width: 0; }
  .side-upsell { grid-area: upsell; min-width: 0; }
}
@media (max-width: 768px) {
  .week-tabs-bar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .people {
    padding: 14px 10px;
    gap: 8px;
  }
  .people-in.meals-col {
    padding-left: 8px;
  }
  .p-t { font-size: 13.5px; }
  .cta {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    margin-inline: -16px;
    padding: 12px 16px max(12px, var(--zmp-safe-bottom, env(safe-area-inset-bottom, 0px)));
  }
  .cta-sum {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 10px;
    line-height: 1.3;
  }
  .cta-sum small { font-size: 13px; }
  .cta-sum b { font-size: 18px; }
  .cta .pl-btn {
    width: 100%;
    min-height: 48px;
    padding: 12px 16px;
    font-size: 15.5px;
    white-space: normal;
    line-height: 1.25;
  }
}
</style>
