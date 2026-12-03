<template>
  <article class="week pl-card" :aria-label="`Tuần ${week.number}`">
    <header class="head">
      <div>
        <h2 class="pl-h2">Tuần {{ week.number }}</h2>
        <p v-if="week.order_code" class="muted num" data-testid="week-order-code">Mã đơn: <b>{{ week.order_code }}</b></p>
        <p class="when">
          <span v-for="(b, i) in week.boxes" :key="b.order_id">{{ i ? ' và ' : '' }}{{ b.delivery_label }}</span>
          <span class="muted"> · {{ week.boxes?.[0]?.slot_label }}</span>
        </p>
      </div>
      <span class="status" :class="week.status">{{ week.status_label }}</span>
    </header>

    <!-- Khoản thanh toán đến sau giờ chốt sổ: Mova Fresh xem xét, báo kết quả cho khách -->
    <p v-if="week.late_payment" class="pl-panel note late" :data-tone="week.late_payment.tone" data-testid="late-payment" role="status">
      <b>Thanh toán đến sau giờ chốt sổ</b><br />{{ week.late_payment.label }}
    </p>

    <p v-if="week.postponed_to_week != null" class="pl-panel note">
      Tuần này đã tạm hoãn. Thực đơn dời sang <b>Tuần {{ week.postponed_to_week + 1 }}</b>, ưu đãi của tuần được giữ nguyên.
    </p>
    <p v-if="week.shifted_from" class="pl-panel note" data-testid="shifted-from">
      Tuần này dời sang ngày giao mới vì nghỉ lễ Tết (ngày giao ban đầu {{ fmtDay(week.shifted_from) }}).
    </p>
    <p v-if="week.postponed_to_week == null && week.moved_from_week != null" class="pl-panel note">
      Đây là thực đơn của Tuần {{ week.moved_from_week + 1 }} đã tạm hoãn, dời xuống cuối gói.
    </p>

    <!-- Hạn đổi món: luôn là ngày giờ cụ thể -->
    <div v-if="week.status !== 'postponed' && week.status !== 'cancelled'" class="deadline" :class="{ open: week.editable }">
      <small>{{ week.editable ? 'Đổi món trước' : 'Đã khóa từ' }}</small>
      <b class="num">{{ week.deadline_label }}</b>
      <span v-if="week.editable">Sau mốc này nhà máy chốt sổ và bắt đầu sơ chế, thực đơn không đổi được nữa.</span>
      <span v-else>Nhà máy đã chốt sổ tuần này.</span>
    </div>

    <dl class="money num">
      <div v-if="week.status !== 'postponed' && week.status !== 'cancelled'">
        <dt>Số tiền tuần này</dt>
        <dd>{{ fmt(week.amount_vnd) }}</dd>
      </div>
      <div v-if="week.discount_vnd > 0 && week.status !== 'cancelled'">
        <dt>Ưu đãi của tuần (thẻ quà tặng)</dt>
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
          <b>Bữa {{ m.meal_index }}</b>
          <span v-if="mealServings(m)" class="pl-pill" data-testid="meal-servings">{{ mealServings(m) }} suất</span>
          <span v-if="m.western" class="pl-pill orange">Bữa Tây</span>
          <span class="num muted">{{ fmt(m.price_vnd) }}</span>
        </div>
        <ul class="dishes">
          <li v-for="d in m.dishes" :key="d.kind">
            <span class="dn">{{ d.name }}<small v-if="d.sauce_name"> · {{ d.sauce_name }}</small></span>
            <button v-if="m.editable && SWAP.includes(d.kind)" type="button" class="swap" :aria-label="`Đổi món ${d.name}`" @click="$emit('change', { meal: m, dish: d })">Đổi</button>
          </li>
        </ul>
      </li>
    </ul>

    <ul v-if="week.boxes?.length > 1 && week.boxes.some((b) => ['shipping', 'delivered'].includes(b.phase))" class="box-status" aria-label="Trạng thái từng thùng">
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
            alt="Ảnh giao hàng"
            loading="lazy"
            title="Bấm để xem ảnh phóng to"
            @error="onImgError(b.order_id)"
            @click="previewImg = b.photo_url"
          />
        </template>
        <span v-else class="pl-pill">Đã lưu ảnh giao hàng</span>
        <figcaption v-if="b.delivered_at">Giao lúc {{ fmtDeadline(new Date(b.delivered_at)) }}</figcaption>
      </figure>

      <Teleport to="body">
        <div v-if="previewImg" class="photo-modal-backdrop" role="dialog" aria-modal="true" @click.self="previewImg = ''">
          <div class="photo-modal-content">
            <button type="button" class="photo-modal-close" aria-label="Đóng" @click="previewImg = ''"><X :size="18" aria-hidden="true" /></button>
            <img :src="previewImg" alt="Ảnh giao hàng phóng to" />
          </div>
        </div>
      </Teleport>
    </div>
    <p v-else-if="week.status === 'delivered'" class="pl-note" data-testid="delivery-proof-pending">Ảnh giao hàng sẽ hiện ở đây khi shipper tải lên.</p>

    <footer v-if="week.editable || week.skip?.allowed || skipHint" class="foot">
      <div class="foot-actions">
        <button v-if="week.editable" class="pl-btn sm" type="button" data-testid="toggle-extra-meals" @click="showExtra = !showExtra">
          {{ showExtra ? 'Đóng thêm bữa / tăng suất' : 'Thêm bữa / tăng suất' }}
        </button>
        <button v-if="week.skip?.allowed" class="pl-btn" type="button" @click="$emit('skip', week)">Tạm hoãn tuần này</button>
      </div>
      <p v-if="!week.skip?.allowed && skipHint" class="pl-note">{{ skipHint }}</p>

      <form v-if="week.editable && showExtra" class="extra-form" @submit.prevent="onExtraSubmit">
        <p class="pl-note">Tối đa 21 bữa/tuần (bao gồm bữa bổ sung) và tối đa 10 suất/món. Phần tăng thêm của tuần đã thanh toán được trừ bằng Fresh Credit; ưu đãi tuần đầu giữ nguyên.</p>
        <div class="extra-mode" role="group" aria-label="Cách thêm">
          <button type="button" class="pl-btn sm" :class="{ primary: extraMode === 'portion' }" :aria-pressed="extraMode === 'portion' ? 'true' : 'false'" @click="extraMode = 'portion'">Tăng suất bữa có sẵn</button>
          <button type="button" class="pl-btn sm" :class="{ primary: extraMode === 'add' }" :aria-pressed="extraMode === 'add' ? 'true' : 'false'" @click="openAddMeal">Thêm bữa mới</button>
        </div>

        <template v-if="extraMode === 'portion'">
          <div class="extra-row">
            <label>
              <span>Bữa cần tăng suất</span>
              <select v-model.number="extraMealIdx" class="pl-input" @change="syncExtraServings()">
                <option v-for="m in week.meals" :key="m.meal_index" :value="m.meal_index">{{ mealOptionLabel(m) }}</option>
              </select>
            </label>
            <label>
              <span>Số suất mới (1–10)</span>
              <input v-model.number="extraServings" class="pl-input num" type="number" min="1" max="10" required />
            </label>
          </div>
        </template>
        <template v-else>
          <p class="pl-note">Chọn món cho bữa mới. Bữa chỉ được thêm khi nhà máy chưa chốt sổ tuần này; máy chủ kiểm tra lại giờ chốt sổ và lô hàng trước khi ghi.</p>
          <div v-if="chefSuggestions.length" class="chef-suggestions" data-testid="chef-suggestions">
            <p class="chef-title"><b>Đầu bếp gợi ý cho bữa này</b></p>
            <ul>
              <li v-for="s in chefSuggestions" :key="s.dish_id">
                <button type="button" class="chef-pick" @click="pickSuggestion(s)">
                  <b>{{ s.name }}</b>
                  <span v-if="s.chef_reason">{{ s.chef_reason }}</span>
                </button>
              </li>
            </ul>
            <p class="pl-note">Bạn vẫn chọn món khác bên dưới nếu muốn</p>
          </div>
          <p v-if="addLoading" class="pl-note" role="status">Đang tải món phù hợp với bạn…</p>
          <div v-else class="extra-grid">
            <label v-for="k in ADD_KINDS" :key="k.kind">
              <span>{{ k.label }}</span>
              <select v-model="addPick[k.kind]" class="pl-input">
                <option v-if="k.kind !== 'protein'" value="">— Không thêm —</option>
                <option v-for="o in addOptions[k.kind]" :key="o.dish_id" :value="o.dish_id">{{ o.name }}</option>
              </select>
            </label>
            <label>
              <span>Số suất cho bữa mới (1–10)</span>
              <input v-model.number="addServings" class="pl-input num" type="number" min="1" max="10" required />
            </label>
          </div>
        </template>
        <p v-if="extraError" class="pl-error" role="alert">{{ extraError }}</p>
        <p v-if="extraOk" role="status">{{ extraOk }}</p>
        <button class="pl-btn primary sm extra-submit-btn" type="submit" :disabled="extraBusy || addLoading">
          {{ extraBusy ? 'Đang cập nhật...' : extraMode === 'add' ? 'Xác nhận thêm bữa' : 'Xác nhận tăng suất' }}
        </button>
      </form>
    </footer>
  </article>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { api } from '../../shared/api';
import { X } from 'lucide-vue-next';
import { newKey } from '../../shared/api/http';
import { DISHES } from '../../shared/data/catalog';
import { fmt } from '../../shared/utils/formatters';
import { fmtDay, fmtDeadline, serverNow } from '../../shared/utils/time';
import { useMovaStore } from '../../stores/useMovaStore';

const props = defineProps({ week: { type: Object, required: true } });
defineEmits(['change', 'skip']);
const store = useMovaStore();
const SWAP = ['protein', 'veg', 'soup', 'carb'];
// Các nhóm món của một bữa MOVA (5 món). Món đạm bắt buộc, các nhóm còn lại tùy chọn.
const ADD_KINDS = [
  { kind: 'protein', label: 'Món đạm' },
  { kind: 'soup', label: 'Món canh' },
  { kind: 'veg', label: 'Món rau' },
  { kind: 'carb', label: 'Món tinh bột' },
  { kind: 'dessert', label: 'Tráng miệng' }
];

function mealServings(m) {
  if (!m) return null;
  const direct = m.servings ?? m.portions;
  if (Number.isFinite(Number(direct)) && Number(direct) > 0) return Number(direct);
  const fromDish = (m.dishes || []).map((d) => d.servings ?? d.portions).find((v) => Number.isFinite(Number(v)) && Number(v) > 0);
  return fromDish != null ? Number(fromDish) : null;
}

function mealOptionLabel(m) {
  const s = mealServings(m);
  return s ? `Bữa ${m.meal_index} (hiện tại: ${s} suất)` : `Bữa ${m.meal_index}`;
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

// --- Gợi ý món của Đầu bếp MOVA cho bữa mới (GET /subscription/weeks/:week_index/extra-meal-suggestions) ---
// Lỗi gợi ý được nuốt nhẹ: nếu không có gợi ý thì form chọn món vẫn dùng như bình thường.
// Máy chủ đã loại món có sẵn trong tuần và món không phù hợp hồ sơ; giao diện chỉ giữ món có trong danh sách chọn.
const chefSuggestions = ref([]);

async function loadChefSuggestions() {
  try {
    const res = await api.customer.getExtraMealSuggestions({ week_index: props.week.week_index, subscription_id: props.week.subscription_id });
    const items = Array.isArray(res?.items) ? res.items : [];
    const valid = items.filter((s) => s && s.dish_id && s.kind && (addOptions[s.kind] || []).some((o) => o.dish_id === s.dish_id));
    // Đưa món được gợi ý lên đầu danh sách chọn của từng nhóm món (giữ đúng thứ tự gợi ý).
    for (const k of ADD_KINDS) {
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
  if (err.code === 'CUTOFF_PASSED' || err.code === 'BATCH_LOCKED') return 'Nhà máy đã chốt sổ tuần này nên không thêm bữa được nữa.';
  if (err.code === 'MEAL_LIMIT_EXCEEDED') return 'Tuần này đã đủ 21 bữa nên không thêm bữa mới được nữa.';
  if (err.code === 'DISH_NOT_ELIGIBLE') return 'Có món không phù hợp với hồ sơ của bạn nên chưa thêm bữa được.';
  return err.message || 'Có lỗi xảy ra, bạn thử lại nhé.';
}

async function submitAddMeal() {
  if (extraBusy.value) return;
  const dishes = ADD_KINDS.filter((k) => addPick[k.kind]).map((k) => ({ kind: k.kind, dish_id: addPick[k.kind], servings: addServings.value }));
  if (!addPick.protein || !dishes.length) {
    extraError.value = 'Hãy chọn ít nhất món đạm cho bữa mới.';
    return;
  }
  if (!Number.isInteger(addServings.value) || addServings.value < 1 || addServings.value > 10) {
    extraError.value = 'Số suất phải từ 1 đến 10.';
    return;
  }
  extraBusy.value = true;
  extraError.value = '';
  extraOk.value = '';
  addKey ||= newKey();
  try {
    const r = await api.customer.addWeekMeals({
      subscription_id: props.week.subscription_id,
      week_index: props.week.number,
      add_meals: [{ dishes }],
      idempotency_key: addKey
    });
    if (r.status === 'error') {
      extraError.value = addMealErrorMessage(r.error);
      if (r.error.status < 500) addKey = null;
      return;
    }
    addKey = null;
    extraOk.value = `Đã thêm bữa mới! Chênh lệch: ${fmt(r.data.delta_vnd)}.`;
    await store.refresh();
  } catch {
    extraError.value = 'Không kết nối được máy chủ. Bấm xác nhận lại để gửi cùng yêu cầu an toàn.';
  } finally {
    extraBusy.value = false;
  }
}

async function submitExtra() {
  if (extraBusy.value) return;
  const meal = (props.week.meals || []).find((m) => m.meal_index === extraMealIdx.value);
  if (!meal || !meal.dishes?.length) {
    extraError.value = 'Không tìm thấy bữa ăn hợp lệ.';
    return;
  }
  extraBusy.value = true;
  extraError.value = '';
  extraOk.value = '';
  extraKey ||= newKey();
  try {
    const r = await api.customer.addWeekMeals({
      subscription_id: props.week.subscription_id,
      week_index: props.week.number,
      portion_updates: meal.dishes.map((d) => ({ meal_index: meal.meal_index, kind: d.kind, servings: extraServings.value })),
      idempotency_key: extraKey
    });
    if (r.status === 'error') {
      extraError.value = r.error.message;
      if (r.error.status < 500) extraKey = null;
      return;
    }
    extraKey = null;
    extraOk.value = `Đã cập nhật! Chênh lệch: ${fmt(r.data.delta_vnd)}.`;
    await store.refresh();
  } catch {
    extraError.value = 'Không kết nối được máy chủ. Bấm xác nhận lại để gửi cùng yêu cầu an toàn.';
  } finally {
    extraBusy.value = false;
  }
}

const previewImg = ref('');
const imgFailed = reactive({});
const onImgError = (id) => {
  imgFailed[id] = true;
};

const chargeText = computed(() => {
  const c = props.week.charge;
  if (!c) return null;
  const atDate = c.at ? new Date(c.at) : null;
  const atMs = atDate ? atDate.getTime() : NaN;
  const at = Number.isFinite(atMs) ? fmtDeadline(atDate) : '';
  const isFuture = Number.isFinite(atMs) && atMs > serverNow().getTime();
  switch (c.state) {
    case 'scheduled': return { label: 'Mova Fresh sẽ trừ tiền lúc', value: at };
    case 'paid':
    case 'held':
      return { label: isFuture ? 'Tạm giữ · Chốt trừ lúc' : 'Đã trừ tiền lúc', value: at };
    case 'prepaid': return { label: 'Đã trả trọn gói lúc', value: at };
    case 'failed': return { label: 'Chưa trừ được tiền', value: c.reason };
    default: return null;
  }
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
.money dt { color: var(--muted); }
.money dd { margin: 0; font-weight: 700; text-align: right; }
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
