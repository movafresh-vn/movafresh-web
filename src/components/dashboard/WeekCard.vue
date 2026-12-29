<template>
  <article class="week pl-card" :aria-label="t('account.weekCard.weekTitle', { n: week.number })">
    <header class="head">
      <div>
        <h2 class="pl-h2">{{ t('account.weekCard.weekTitle', { n: week.number }) }}</h2>
        <p v-if="week.order_code" class="muted num" data-testid="week-order-code">{{ t('account.weekCard.orderCodeLabel') }} <b>{{ week.order_code }}</b></p>
        <p class="when">
          <span v-for="(b, i) in week.boxes" :key="b.order_id">{{ i ? t('account.weekCard.andJoin') : '' }}{{ b.delivery_label }}</span>
          <span class="muted"> · {{ week.boxes?.[0]?.slot_label }}</span>
        </p>
      </div>
      <span class="status" :class="week.status">{{ normalizeStatusLabel(week.phase_label_vi || week.status_label, week.status, week) }}</span>
    </header>

    <!-- Khoản thanh toán đến sau giờ chốt sổ: Mova Fresh xem xét, báo kết quả cho khách -->
    <p v-if="week.late_payment" class="pl-panel note late" :data-tone="week.late_payment.tone" data-testid="late-payment" role="status">
      <b>{{ t('account.weekCard.latePaymentTitle') }}</b><br />{{ week.late_payment.label }}
    </p>

    <p v-if="heldText" class="pl-panel note" data-testid="week-held" :data-held="week.held_reason">{{ heldText }}</p>
    <p v-if="week.delivery_address" class="address-line" data-testid="week-delivery-address">
      Địa chỉ giao: <b>{{ week.delivery_address }}</b>
    </p>
    <p v-if="isInsufficient && shortfallLabel" class="pl-panel warn" role="alert" data-testid="week-shortfall-alert">{{ shortfallLabel }}</p>
    <button v-if="isInsufficient" class="pl-btn orange sm" type="button" data-testid="week-topup-btn" @click="store.openModal('topup')">
      {{ topupButtonLabelVi(week.payment_shortfall || { shortfall_vnd: shortfallVnd }, fmt) }}
    </button>

    <p v-if="week.postponed_to_week != null" class="pl-panel note">
      {{ t('account.weekCard.postponedNoticePre') }} <b>{{ t('account.weekCard.weekTitle', { n: week.postponed_to_week + 1 }) }}</b>{{ t('account.weekCard.postponedNoticePost') }}
    </p>
    <p v-if="week.shifted_from" class="pl-panel note" data-testid="shifted-from">
      {{ t('account.weekCard.shiftedNotice', { date: fmtDay(week.shifted_from) }) }}
      <template v-if="week.shifted_reason"><br />{{ t('account.weekCard.shiftedReason', { reason: week.shifted_reason }) }}</template>
    </p>
    <p v-else-if="week.shifted_reason" class="pl-panel note" data-testid="shifted-reason">
      {{ t('account.weekCard.shiftedReason', { reason: week.shifted_reason }) }}
    </p>
    <p v-if="week.postponed_to_week == null && week.moved_from_week != null" class="pl-panel note">
      {{ t('account.weekCard.movedFromNotice', { n: week.moved_from_week + 1 }) }}
    </p>

    <!-- Hạn đổi món: luôn là ngày giờ cụ thể -->
    <div v-if="week.status !== 'postponed' && week.status !== 'cancelled'" class="deadline" :class="{ open: week.editable }">
      <small>{{ deadlineTitle }}</small>
      <b class="num">{{ week.deadline_label }} (giờ VN)</b>
      <span>{{ deadlineNote }}</span>
      <span v-if="devClockNote" data-testid="week-dev-clock-note">{{ devClockNote }}</span>
    </div>

    <dl class="money num">
      <div v-if="week.status !== 'postponed' && week.status !== 'cancelled'">
        <dt>{{ t('account.weekCard.weekAmountLabel') }}</dt>
        <dd>{{ fmt(week.amount_vnd) }}</dd>
      </div>
      <div v-if="week.delivery_fee_vnd != null" data-testid="week-delivery-fee">
        <dd class="fee-sentence">{{ deliveryFeeCustomerText(week) }}</dd>
      </div>
      <div v-if="week.payment_label_vi" data-testid="week-payment-state">
        <dt>Thanh toán</dt><dd>{{ normalizePaymentLockLabel(week.payment_label_vi, '', week) }}</dd>
      </div>
      <div v-if="week.discount_vnd > 0 && week.status !== 'cancelled'">
        <dt>{{ t('account.weekCard.weekDiscountLabel') }}</dt>
        <dd class="good">−{{ fmt(week.discount_vnd) }}</dd>
      </div>
      <div v-if="chargeText">
        <dt>{{ chargeText.label }}</dt>
        <dd :class="{ bad: week.charge?.state === 'failed' }">{{ chargeText.value }}</dd>
      </div>
    </dl>

    <ul class="meals">
      <li v-for="m in week.meals" :key="m.order_id + '-' + m.meal_index" class="meal">
        <div class="meal-h">
          <b>{{ t('account.weekCard.mealTitle', { n: m.meal_index }) }}</b>
          <span v-if="mealServings(m)" class="pl-pill" data-testid="meal-servings">{{ t('account.weekCard.servingsBadge', { n: mealServings(m) }) }}</span>
          <span v-if="m.western" class="pl-pill orange">{{ t('account.weekCard.westernBadge') }}</span>
          <span class="num muted">{{ fmt(m.price_vnd) }}</span>
        </div>
        <ul class="dishes">
          <li v-for="d in m.dishes" :key="d.kind">
            <span class="dn">{{ dishName(d) }}<small v-if="d.sauce_name"> · {{ sauceDisplayName(d) }}</small></span>
            <button v-if="m.editable && SWAP.includes(d.kind)" type="button" class="swap" :aria-label="t('account.weekCard.swapAria', { name: dishName(d) })" @click="$emit('change', { meal: m, dish: d })">{{ t('account.weekCard.swapBtn') }}</button>
          </li>
        </ul>
      </li>
    </ul>

    <ul v-if="week.boxes?.length > 1 && week.boxes.some((b) => ['shipping', 'delivered'].includes(b.phase))" class="box-status" :aria-label="t('account.weekCard.boxStatusAria')">
      <li v-for="b in week.boxes" :key="'bs' + b.order_id" :data-phase="b.phase"><b>{{ b.delivery_label }}</b>: {{ b.phase_label }}</li>
    </ul>

    <p v-for="b in (week.boxes || []).filter((x) => x.delivery_issue)" :key="'iss' + b.order_id" class="pl-panel note issue" :data-issue="b.delivery_issue.kind">
      <b>{{ b.delivery_issue.label }}</b><br />{{ b.delivery_issue.detail }}
    </p>

    <div v-if="week.boxes?.some((b) => b.photo_url)" class="proof" data-testid="delivery-proof">
      <figure v-for="b in week.boxes.filter((x) => x.photo_url)" :key="b.order_id">
        <template v-if="!imgFailed[b.order_id]">
          <img
            :src="b.photo_url"
            :alt="t('account.weekCard.photoAlt')"
            loading="lazy"
            :title="t('account.weekCard.photoTitle')"
            @error="onImgError(b.order_id)"
            @click="previewImg = b.photo_url"
          />
        </template>
        <span v-else class="pl-pill">{{ t('account.weekCard.photoSavedFallback') }}</span>
        <figcaption v-if="b.delivered_at">{{ t('account.weekCard.deliveredAt', { time: fmtDeadline(new Date(b.delivered_at)) }) }}</figcaption>
      </figure>

      <Teleport to="body">
        <div v-if="previewImg" class="photo-modal-backdrop" role="dialog" aria-modal="true" @click.self="previewImg = ''">
          <div class="photo-modal-content">
            <button type="button" class="photo-modal-close" :aria-label="t('account.weekCard.closeAria')" @click="previewImg = ''"><X :size="18" aria-hidden="true" /></button>
            <img :src="previewImg" :alt="t('account.weekCard.photoZoomAlt')" />
          </div>
        </div>
      </Teleport>
    </div>
    <p v-else-if="week.status === 'delivered'" class="pl-note" data-testid="delivery-proof-pending">{{ t('account.weekCard.photoPendingNote') }}</p>

    <footer v-if="week.editable || week.skip?.allowed || skipHint" class="foot">
      <div class="foot-actions">
        <button v-if="week.editable" class="pl-btn sm" type="button" data-testid="toggle-extra-meals" @click="showExtra = !showExtra">
          {{ showExtra ? t('account.weekCard.closeExtraBtn') : t('account.weekCard.openExtraBtn') }}
        </button>
        <button v-if="week.skip?.allowed" class="pl-btn" type="button" @click="$emit('skip', week)">{{ t('account.weekCard.skipBtn') }}</button>
      </div>
      <p v-if="!week.skip?.allowed && skipHint" class="pl-note">{{ skipHint }}</p>

      <form v-if="week.editable && showExtra" class="extra-form" @submit.prevent="onExtraSubmit">
        <p class="pl-note">{{ t('account.weekCard.extraLimitNote') }}</p>
        <div class="extra-mode" role="group" :aria-label="t('account.weekCard.extraModeAria')">
          <button type="button" class="pl-btn sm" :class="{ primary: extraMode === 'portion' }" :aria-pressed="extraMode === 'portion' ? 'true' : 'false'" @click="extraMode = 'portion'">{{ t('account.weekCard.portionModeBtn') }}</button>
          <button type="button" class="pl-btn sm" :class="{ primary: extraMode === 'add' }" :aria-pressed="extraMode === 'add' ? 'true' : 'false'" @click="openAddMeal">{{ t('account.weekCard.addModeBtn') }}</button>
        </div>

        <template v-if="extraMode === 'portion'">
          <div class="extra-row">
            <label>
              <span>{{ t('account.weekCard.portionMealLabel') }}</span>
              <select v-model.number="extraMealIdx" class="pl-input" @change="syncExtraServings()">
                <option v-for="m in week.meals" :key="m.meal_index" :value="m.meal_index">{{ mealOptionLabel(m) }}</option>
              </select>
            </label>
            <label>
              <span>{{ t('account.weekCard.newServingsLabel') }}</span>
              <input v-model.number="extraServings" class="pl-input num" type="number" min="1" max="10" required />
            </label>
          </div>
        </template>
        <template v-else>
          <p class="pl-note">{{ t('account.weekCard.addMealNote') }}</p>
          <div v-if="chefSuggestions.length" class="chef-suggestions" data-testid="chef-suggestions">
            <p class="chef-title"><b>{{ t('account.weekCard.chefPicksTitle') }}</b></p>
            <ul>
              <li v-for="s in chefSuggestions" :key="s.dish_id">
                <button type="button" class="chef-pick" @click="pickSuggestion(s)">
                  <b>{{ dishName(s) }}</b>
                  <span v-if="s.chef_reason">{{ s.chef_reason }}</span>
                </button>
              </li>
            </ul>
            <p class="pl-note">{{ t('account.weekCard.chefPicksSub') }}</p>
          </div>
          <p v-if="addLoading" class="pl-note" role="status">{{ t('account.weekCard.loadingAddMeals') }}</p>
          <div v-else class="extra-grid">
            <label v-for="k in ADD_KINDS" :key="k.kind">
              <span>{{ k.label }}</span>
              <select v-model="addPick[k.kind]" class="pl-input">
                <option v-if="k.kind !== 'protein'" value="">{{ t('account.weekCard.noAddOption') }}</option>
                <option v-for="o in addOptions[k.kind]" :key="o.dish_id" :value="o.dish_id">{{ dishName(o) }}</option>
              </select>
            </label>
            <label>
              <span>{{ t('account.weekCard.addServingsLabel') }}</span>
              <input v-model.number="addServings" class="pl-input num" type="number" min="1" max="10" required />
            </label>
          </div>
        </template>
        <p v-if="extraError" class="pl-error" role="alert">{{ extraError }}</p>
        <p v-if="extraOk" role="status">{{ extraOk }}</p>
        <PaymentBreakdown v-if="extraPreview" kind="meal_change" :estimate="true" :data="extraPreview.breakdown" />
        <p v-if="extraPreview && !extraPreview.enough" class="pl-error">{{ t('account.paymentBreakdown.insufficient') }}</p>
        <button class="pl-btn primary sm extra-submit-btn" type="submit" :disabled="extraBusy || addLoading || (extraPreview && !extraPreview.enough)">
          {{ extraBusy ? t('account.weekCard.updatingBtn') : extraPreview ? t('account.paymentBreakdown.confirmChange') : t('account.paymentBreakdown.reviewChange') }}
        </button>
      </form>
    </footer>

    <div v-if="week.status !== 'postponed' && week.status !== 'cancelled'" class="track-row">
      <router-link class="pl-btn sm" :to="`/don-hang/${week.number}/theo-doi`" data-testid="track-order-btn">
        {{ t('account.weekCard.trackBtn') }}
      </router-link>
    </div>
  </article>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { api } from '../../shared/api';
import { X } from 'lucide-vue-next';
import { newKey } from '../../shared/api/http';
import { DISHES } from '../../shared/data/catalog';
import { useI18n } from '../../shared/i18n';
import { fmt } from '../../shared/utils/formatters';
import { fmtDay, fmtDeadline, serverNow } from '../../shared/utils/time';
import { useMovaStore } from '../../stores/useMovaStore';
import PaymentBreakdown from '../shared/PaymentBreakdown.vue';
import { chargeDisplay, clockBannerText, deliveryFeeCustomerText, isChargedEvidence, isDevClock, isLockedEvidence, normalizePaymentLockLabel, normalizeStatusLabel, reasonCodeOf, shortfallLabelVi, topupButtonLabelVi } from '../../shared/domain/chargeLabels';
import { filterChefSuggestions } from '../../shared/domain/dishOptions';

const { t, dishName, sauceDisplayName } = useI18n();
const props = defineProps({ week: { type: Object, required: true } });
defineEmits(['change', 'skip']);
const store = useMovaStore();
const SWAP = ['protein', 'veg', 'soup', 'carb'];
const KIND_IDS = ['protein', 'soup', 'veg', 'carb', 'dessert'];
const ADD_KINDS = computed(() => KIND_IDS.map((kind) => ({ kind, label: t(`account.weekCard.kinds.${kind}`) })));

function mealServings(m) {
  if (!m) return null;
  const direct = m.servings ?? m.portions;
  if (Number.isFinite(Number(direct)) && Number(direct) > 0) return Number(direct);
  const fromDish = (m.dishes || []).map((d) => d.servings ?? d.portions).find((v) => Number.isFinite(Number(v)) && Number(v) > 0);
  return fromDish != null ? Number(fromDish) : null;
}

function mealOptionLabel(m) {
  const s = mealServings(m);
  return s ? t('account.weekCard.portionMealOpt', { n: m.meal_index, s }) : t('account.weekCard.portionMealOptSimple', { n: m.meal_index });
}

function defaultNewServingsFor(mealIdx) {
  const meal = (props.week.meals || []).find((m) => m.meal_index === mealIdx);
  const current = mealServings(meal);
  if (!current) return 3;
  return Math.min(10, current + 1);
}

const showExtra = ref(false);
const extraMode = ref('portion');
const extraMealIdx = ref(props.week.meals?.[0]?.meal_index || 1);
const extraServings = ref(defaultNewServingsFor(extraMealIdx.value));
const extraBusy = ref(false);
const extraError = ref('');
const extraOk = ref('');
const extraPreview = ref(null);
let extraKey = null;

function syncExtraServings(idx = extraMealIdx.value) {
  extraServings.value = defaultNewServingsFor(idx);
}

watch(extraMealIdx, (idx) => {
  syncExtraServings(idx);
});

watch(
  () => props.week.meals,
  () => {
    syncExtraServings(extraMealIdx.value);
  },
  { deep: true }
);

// --- Thêm bữa mới (POST /subscription/week-meals, trường add_meals) ---
// Máy chủ đã hỗ trợ add_meals từ trước: bữa mới được ghi khi tuần còn ở
// trạng thái mở, chưa qua giờ chốt sổ và lô giao chưa khóa (BATCH_LOCKED /
// CUTOFF_PASSED). Giao diện chỉ mở form khi week.editable do máy chủ trả về.
const addOptions = reactive({ protein: [], soup: [], veg: [], carb: [], dessert: [] });
const addPick = reactive({ protein: '', soup: '', veg: '', carb: '', dessert: '' });
const addServings = ref(3);
const addLoading = ref(false);
const addLoaded = ref(false);
let addKey = null;
watch([extraMode, extraMealIdx, extraServings, addServings, addPick], () => { extraPreview.value = null; }, { deep: true });

async function ensureExtraPreview(payload) {
  const fingerprint = JSON.stringify(payload);
  if (extraPreview.value?.fingerprint === fingerprint) return true;
  const r = await api.customer.addWeekMeals({ ...payload, dry_run: true });
  if (r.status === 'error') {
    extraError.value = addMealErrorMessage(r.error);
    return false;
  }
  if (!r.data.quote_hash) {
    extraError.value = t('plans.checkout.payBar.quoteRequired');
    return false;
  }
  extraPreview.value = { ...r.data, fingerprint };
  return false;
}

// --- Gợi ý món của Đầu bếp MOVA cho bữa mới (GET /subscription/weeks/:week_index/extra-meal-suggestions) ---
// Lỗi gợi ý được nuốt nhẹ: nếu không có gợi ý thì form chọn món vẫn dùng như bình thường.
// Máy chủ đã loại món có sẵn trong tuần và món không phù hợp hồ sơ; giao diện chỉ giữ món có trong danh sách chọn.
const chefSuggestions = ref([]);

async function loadChefSuggestions() {
  try {
    const res = await api.customer.getExtraMealSuggestions({ week_index: props.week.week_index, subscription_id: props.week.subscription_id });
    const items = Array.isArray(res?.items) ? res.items : [];
    const valid = filterChefSuggestions(items, DISHES, addOptions);
    // Đưa món được gợi ý lên đầu danh sách chọn của từng nhóm món (giữ đúng thứ tự gợi ý).
    for (const k of ADD_KINDS.value) {
      const suggested = valid.filter((s) => s.kind === k.kind);
      if (!suggested.length) continue;
      const byId = new Map(addOptions[k.kind].map((o) => [o.dish_id, o]));
      addOptions[k.kind] = [
        ...suggested.map((s) => byId.get(s.dish_id)).filter(Boolean),
        ...addOptions[k.kind].filter((o) => !suggested.some((s) => s.dish_id === o.dish_id))
      ];
    }
    chefSuggestions.value = valid.slice(0, 6);
  } catch {
    chefSuggestions.value = [];
  }
}

function pickSuggestion(s) {
  if (!s || !s.kind || !s.dish_id) return;
  addPick[s.kind] = s.dish_id;
}

function catalogOptions(kind) {
  return Object.values(DISHES).filter((d) => d.kind === kind).map((d) => ({ dish_id: d.id, name: d.name }));
}

async function openAddMeal() {
  extraMode.value = 'add';
  if (addLoaded.value) return;
  addLoaded.value = true;
  addLoading.value = true;
  try {
    // Lấy món phù hợp (đã lọc dị ứng/kiêng cữ) từ bữa có sẵn cùng nhóm món;
    // món tráng miệng không đổi được nên lấy từ danh mục món của web.
    for (const k of ['protein', 'soup', 'veg', 'carb']) {
      const meal = (props.week.meals || []).find((m) => (m.dishes || []).some((d) => d.kind === k));
      let loaded = false;
      if (meal) {
        const res = await api.customer.mealOptions({ subscription_id: props.week.subscription_id, week_index: props.week.week_index, meal_index: meal.meal_index, kind: k });
        if (res.status === 'success' && res.data.options?.length) {
          addOptions[k] = res.data.options.map((o) => ({ dish_id: o.dish_id, name: o.name }));
          loaded = true;
        }
      }
      if (!loaded) addOptions[k] = catalogOptions(k);
    }
    addOptions.dessert = catalogOptions('dessert');
    await loadChefSuggestions();
    if (!addPick.protein && addOptions.protein.length) addPick.protein = addOptions.protein[0].dish_id;
  } finally {
    addLoading.value = false;
  }
}

function onExtraSubmit() {
  if (extraMode.value === 'add') return submitAddMeal();
  return submitExtra();
}

function addMealErrorMessage(err) {
  if (err.code === 'CUTOFF_PASSED' || err.code === 'BATCH_LOCKED') return t('account.weekCard.errors.cutoffLocked');
  if (err.code === 'MEAL_LIMIT_EXCEEDED') return t('account.weekCard.errors.limitExceeded');
  if (err.code === 'DISH_NOT_ELIGIBLE') return t('account.weekCard.errors.dishNotEligible');
  return err.message || t('account.weekCard.errors.fallback');
}

async function submitAddMeal() {
  if (extraBusy.value) return;
  const dishes = ADD_KINDS.value.filter((k) => addPick[k.kind]).map((k) => ({ kind: k.kind, dish_id: addPick[k.kind], servings: addServings.value }));
  if (!addPick.protein || !dishes.length) {
    extraError.value = t('account.weekCard.errors.missingProtein');
    return;
  }
  if (!Number.isInteger(addServings.value) || addServings.value < 1 || addServings.value > 10) {
    extraError.value = t('account.weekCard.errors.invalidServings');
    return;
  }
  extraBusy.value = true;
  extraError.value = '';
  extraOk.value = '';
  addKey ||= newKey();
  try {
    const payload = {
      subscription_id: props.week.subscription_id,
      week_index: props.week.number,
      add_meals: [{ dishes }],
      idempotency_key: addKey
    };
    if (!(await ensureExtraPreview(payload))) return;
    const r = await api.customer.addWeekMeals({ ...payload, expected_quote_hash: extraPreview.value.quote_hash });
    if (r.status === 'error') {
      extraError.value = addMealErrorMessage(r.error);
      if (r.error.status < 500) { addKey = null; extraPreview.value = null; }
      else await store.refresh();
      return;
    }
    addKey = null;
    extraPreview.value = null;
    extraOk.value = t('account.weekCard.addSuccess', { delta: fmt(r.data.delta_vnd) });
    await store.refresh();
  } catch {
    extraError.value = t('account.weekCard.errors.connectRetry');
    await store.refresh();
  } finally {
    extraBusy.value = false;
  }
}

async function submitExtra() {
  if (extraBusy.value) return;
  const meal = (props.week.meals || []).find((m) => m.meal_index === extraMealIdx.value);
  if (!meal || !meal.dishes?.length) {
    extraError.value = t('account.weekCard.errors.invalidMeal');
    return;
  }
  extraBusy.value = true;
  extraError.value = '';
  extraOk.value = '';
  extraKey ||= newKey();
  try {
    const payload = {
      subscription_id: props.week.subscription_id,
      week_index: props.week.number,
      portion_updates: meal.dishes.map((d) => ({ meal_index: meal.meal_index, kind: d.kind, servings: extraServings.value })),
      idempotency_key: extraKey
    };
    if (!(await ensureExtraPreview(payload))) return;
    const r = await api.customer.addWeekMeals({ ...payload, expected_quote_hash: extraPreview.value.quote_hash });
    if (r.status === 'error') {
      extraError.value = r.error.message;
      if (r.error.status < 500) { extraKey = null; extraPreview.value = null; }
      else await store.refresh();
      return;
    }
    extraKey = null;
    extraPreview.value = null;
    extraOk.value = t('account.weekCard.portionSuccess', { delta: fmt(r.data.delta_vnd) });
    await store.refresh();
  } catch {
    extraError.value = t('account.weekCard.errors.connectRetry');
    await store.refresh();
  } finally {
    extraBusy.value = false;
  }
}

const previewImg = ref('');
const imgFailed = reactive({});
const onImgError = (id) => {
  imgFailed[id] = true;
};

// Thông điệp theo held_reason (backend cũ chưa có field thì null, giữ hiển thị cũ).
// Chưa tới mốc trừ tiền thì không báo thiếu số dư.
const heldText = computed(() => {
  // Đã chốt trừ tiền thì không hiện ghi chú giữ lại nữa (tránh mâu thuẫn nhãn).
  if (isChargedEvidence(props.week) || chargeDisplay(props.week, serverNow())?.kind === 'charged') return null;
  const reason = reasonCodeOf(props.week.held_reason) || props.week.held_reason;
  if (!reason) return null;
  const chargeAt = props.week.charge_at ? fmtDeadline(new Date(props.week.charge_at)) : null;
  switch (reason) {
    case 'not_yet_charged':
    case 'awaiting_charge':
    case 'charge_scheduled':
      return chargeAt ? t('account.weekCard.heldNotYetCharged', { time: chargeAt }) : t('account.weekCard.heldNotYetChargedNoTime');
    case 'insufficient_credit':
    case 'insufficient_balance':
    case 'insufficient_funds':
    case 'insufficient':
      return props.week.amount_needed_vnd != null
        ? t('account.weekCard.heldInsufficient', { amount: fmt(props.week.amount_needed_vnd) })
        : t('account.weekCard.heldInsufficientNoAmount');
    case 'bank_transfer_pending':
    case 'awaiting_bank_transfer':
    case 'awaiting_payment':
    case 'payment_pending':
      return t('account.weekCard.heldBankTransferPending');
    case 'no_active_token':
    case 'card_declined':
    case 'card_expired':
      return t('account.weekCard.heldNoToken');
    case 'batch_locked_unpaid':
      return t('account.weekCard.heldBatchLocked');
    default:
      return t('account.weekCard.heldGeneric');
  }
});

// Nhãn tiền không mâu thuẫn: đã trừ thật thì hiện charged_at thật, không
// hiện dòng "Tạm giữ · Chốt trừ lúc <mốc dự kiến>" nữa (xem chargeDisplay).
const chargeText = computed(() => {
  const d = chargeDisplay(props.week, serverNow());
  if (!d) return null;
  const at = d.atIso && Number.isFinite(Date.parse(d.atIso)) ? fmtDeadline(new Date(d.atIso)) : '';
  switch (d.kind) {
    case 'scheduled': return { label: t('account.weekCard.chargeScheduled'), value: at };
    case 'held': return { label: t('account.weekCard.chargeHeldFuture'), value: at };
    case 'charged': return { label: at ? t('account.weekCard.chargeCaptured') : t('account.weekCard.chargeCapturedNoTime'), value: at };
    case 'prepaid': return { label: t('account.weekCard.chargePrepaid'), value: at };
    case 'failed': return { label: t('account.weekCard.chargeFailed'), value: d.reasonLabel };
    default: return null;
  }
});

const shortfallVnd = computed(() => {
  if (props.week.payment_shortfall) {
    return props.week.payment_shortfall.needs_topup ? props.week.payment_shortfall.shortfall_vnd : null;
  }
  if (isChargedEvidence(props.week)) return null;
  const server = props.week.amount_needed_vnd ?? props.week.shortfall_vnd;
  const payable = Number(props.week.payable_vnd ?? props.week.amount_vnd ?? NaN);
  const balance = Number(props.week.balance_vnd ?? NaN);
  if (Number.isFinite(payable) && Number.isFinite(balance) && payable > balance) return payable - balance;
  return server != null && Number.isFinite(Number(server)) && Number(server) > 0 ? Number(server) : null;
});
const shortfallLabel = computed(() => shortfallLabelVi(props.week.payment_shortfall, fmt));
const isInsufficient = computed(() => {
  if (props.week.payment_shortfall) return Boolean(props.week.payment_shortfall.needs_topup);
  if (isChargedEvidence(props.week)) return false;
  const reason = reasonCodeOf(props.week.held_reason) || props.week.held_reason;
  return reason === 'insufficient_credit' || props.week.payment_state === 'insufficient_credit'
    || shortfallVnd.value != null;
});
// Chưa qua hạn đổi món mà editable=false (vd Hà/Bảo chưa trừ được tiền) thì
// KHÔNG nói "nhà máy đã chốt sổ": chốt sổ là mốc deadline, còn khóa đổi
// món/bổ sung lúc này là do thanh toán. Hai mốc tách rõ.
const businessNowMs = computed(() => {
  const at = props.week.clock?.business_at ? Date.parse(props.week.clock.business_at) : NaN;
  return Number.isFinite(at) ? at : serverNow().getTime();
});
const deadlinePassed = computed(() => {
  const at = props.week.deadline_at ? Date.parse(props.week.deadline_at) : NaN;
  return Number.isFinite(at) && at <= businessNowMs.value;
});
// Mốc khóa 02/01 dễ gây nhầm là giờ thật khi đang chạy đồng hồ DEV:
// nói rõ mốc trên thẻ theo giờ nghiệp vụ giả lập, kèm giờ thật.
const devClockNote = computed(() => {
  if (!isDevClock(props.week.clock)) return '';
  const banner = clockBannerText(props.week.clock, (iso) => fmtDeadline(new Date(iso)));
  return `Mốc trên thẻ này tính theo giờ nghiệp vụ giả lập (DEV), không phải giờ thật ngoài đời. ${banner} (giờ VN).`;
});
const lockedEvidence = computed(() => isLockedEvidence(props.week));
const deadlineTitle = computed(() => (props.week.editable
  ? t('account.weekCard.deadlineOpen')
  : lockedEvidence.value || deadlinePassed.value ? t('account.weekCard.deadlineLocked') : 'Đổi món/bổ sung đang tạm khóa — hạn đổi món là'));
const deadlineNote = computed(() => {
  if (props.week.editable) return t('account.weekCard.deadlineOpenNote');
  if (lockedEvidence.value) return 'Lô giao đã chốt tại nhà máy đối tác KCN Hiệp Phước — đang chuẩn bị giao; đổi món và bổ sung bữa đã khóa cho tuần này.';
  if (deadlinePassed.value) return t('account.weekCard.deadlineLockedNote');
  if (isChargedEvidence(props.week)) return 'Đã chốt trừ tiền — đổi món/bổ sung đang khóa, nhà máy đối tác sẽ chốt sổ theo lịch giao.';
  return 'Chưa tới mốc chốt sổ tuần này. Đổi món và nút bổ sung bữa chỉ mở khi đơn đã chốt trừ tiền/đủ số dư; bổ sung Fresh Credit hoặc chờ mốc trừ tiền rồi tải lại.';
});

// Chỉ nhắc lý do khi tuần còn đổi món được mà không tạm hoãn được (hết lượt)
const skipHint = computed(() => (props.week.editable && props.week.skip?.code === 'SKIP_LIMIT' ? props.week.skip.reason : ''));
</script>

<style scoped>
.week { display: grid; gap: 14px; }
.head { display: flex; justify-content: space-between; gap: 10px; align-items: flex-start; }
.when { font-size: 16px; margin-top: 4px; }
.status {
  flex-shrink: 0; font-size: 14px; font-weight: 700; border-radius: 999px; padding: 5px 12px;
  background: var(--line-2); color: var(--ink); white-space: nowrap;
}
.status.editable { background: var(--green-soft); color: var(--green-d); }
.status.charged { background: var(--blue-soft); color: var(--blue); }
.status.charge_failed { background: var(--red-soft); color: var(--red); }
.status.locked, .status.in_production { background: var(--butter); color: var(--amber-ink); }
.status.shipping { background: var(--orange-soft); color: var(--orange-ink); }
.status.delivered { background: var(--green-d); color: var(--white); }
.status.postponed, .status.cancelled { background: var(--line); color: var(--muted); }

.note { font-size: 16px; background: var(--butter); border-color: var(--amber-line); }

.deadline { border-radius: 14px; padding: 12px 14px; background: var(--line-2); display: grid; gap: 2px; }
.deadline.open { background: var(--orange-soft); }
.deadline small { font-size: 15px; font-weight: 700; color: var(--orange-ink); }
.deadline:not(.open) small { color: var(--muted); }
.deadline b { font-size: 22px; }
.deadline span { font-size: 15px; color: var(--ink); }

.money { margin: 0; display: grid; }
.money > div { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--line-2); font-size: 16px; }
.money dt { color: var(--muted); min-width: 0; overflow-wrap: anywhere; }
.fee-sentence, .address-line { overflow-wrap: anywhere; line-height: 1.45; }
.fee-sentence { margin: 0; padding: 8px 0; border-bottom: 1px solid var(--line-2); color: var(--ink); }
.money dd { margin: 0; font-weight: 700; text-align: right; min-width: 0; overflow-wrap: anywhere; }
.money .good { color: var(--green-d); }
.money .bad { color: var(--red); }

.meals { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.meal { border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; display: grid; gap: 8px; }
.meal-h { display: flex; align-items: center; gap: 8px; font-size: 16px; }
.meal-h .num { margin-left: auto; font-size: 15px; }
.dishes { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.dishes li { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 44px; border-top: 1px dashed var(--line-2); font-size: 16px; }
.dishes li:first-child { border-top: 0; }
.dn small { color: var(--muted); font-size: 14px; }
.swap {
  min-width: 64px; min-height: 44px; border: 1.5px solid var(--green); background: var(--white); color: var(--green-d);
  border-radius: 12px; font-weight: 700; font-size: 16px; padding: 0 14px;
}
.swap:hover { background: var(--green-soft); }

.box-status { list-style: none; margin: 8px 0; padding: 0; display: grid; gap: 4px; font-size: 16px; }
.box-status li { padding: 6px 10px; border-radius: 10px; background: var(--line-2); }
.box-status li[data-phase="delivered"] { background: var(--green-soft); color: var(--green-d); }
.proof { display: grid; gap: 8px; }
.proof img { width: 100%; max-height: 220px; object-fit: cover; border-radius: 12px; background: var(--line-2); cursor: pointer; transition: transform 0.15s ease; }
.proof img:hover { transform: scale(1.02); }
.proof figure { margin: 0; display: grid; gap: 4px; }
.proof figcaption { font-size: 14px; color: var(--muted); }
.photo-modal-backdrop {
  position: fixed;
  inset: 0;
  background: var(--overlay-dark);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
  padding: 24px;
  cursor: zoom-out;
}
.photo-modal-content {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: default;
}
.photo-modal-content img {
  max-width: 90vw;
  max-height: 85vh;
  object-fit: contain;
  border-radius: 10px;
  box-shadow: var(--shadow-sheet);
  background: var(--ink-dark);
}
.photo-modal-close {
  position: absolute;
  top: -16px;
  right: -16px;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--white);
  color: var(--ink-dark);
  border: 1px solid var(--line);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow-md);
  transition: background 0.15s ease, transform 0.15s ease;
}
.photo-modal-close:hover {
  background: var(--surface);
  transform: scale(1.08);
}
.late[data-tone="good"] { background: var(--green-soft); border-color: var(--green-line); }
.late[data-tone="wait"] { background: var(--orange-soft); border-color: var(--red-line); }
.late[data-tone="info"] { background: var(--blue-soft); }
.foot { display: grid; gap: 10px; }
.track-row { display: flex; }
.track-row .pl-btn { text-decoration: none; }
.foot-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}
.extra-form {
  margin-top: 4px;
  padding: 14px 16px;
  border-radius: var(--r-card, 16px);
  background: var(--surface);
  border: 1px solid var(--line);
  display: grid;
  gap: 12px;
}
.extra-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.extra-mode {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.extra-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.extra-grid label {
  display: grid;
  gap: 6px;
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
  min-width: 0;
}
.extra-row label {
  display: grid;
  gap: 6px;
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
  min-width: 0;
}
.chef-suggestions { display: grid; gap: 8px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); }
.chef-suggestions ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.chef-title { margin: 0; font-size: 16px; }
.chef-pick {
  display: grid;
  gap: 2px;
  width: 100%;
  text-align: left;
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--white);
  color: var(--ink);
  font-size: 16px;
  cursor: pointer;
}
.chef-pick:hover { background: var(--green-soft); }
.chef-pick span { font-size: 14px; font-weight: 400; color: var(--muted); }
.extra-submit-btn {
  margin-top: 14px;
  min-height: var(--touch-min-h, 44px);
}
@media (max-width: 640px) {
  .foot-actions {
    flex-direction: column;
    align-items: stretch;
    gap: var(--mob-gap-actions, 12px);
  }
  .extra-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .extra-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .extra-submit-btn {
    width: 100%;
  }
}
@media (min-width: 641px) { .foot { justify-items: start; } }
</style>
