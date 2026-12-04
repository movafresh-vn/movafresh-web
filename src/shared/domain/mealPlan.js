import { DISHES, SAUCES, SKUS } from '../data/catalog';
import { BUSINESS } from '../config/business';

const BLOCKING_TAG = {
  no_beef: 'beef',
  no_pork: 'pork',
  no_seafood: 'seafood',
  // Giữ tương thích hồ sơ cũ nếu có no_shellfish -> lọc hải sản
  no_shellfish: 'seafood',
  no_spicy: 'spicy',
  no_gluten: 'gluten',
  no_lactose: 'lactose'
};

export const DEFAULT_CARB = 'D-CRB-001'; // cơm gạo ST25: tinh bột mặc định
export const LOW_CARB_CARB = 'D-CRB-003'; // khoai lang thay cơm cho người cần ít tinh bột

const blockedSet = (restrictions) => new Set(restrictions.map((r) => BLOCKING_TAG[r]).filter(Boolean));
const AVOID_PREFIX_RE = /^(?:không\s+ăn|không\s+dùng|không|ko|kiêng|dị\s+ứng(?:\s+với)?|bị\s+dị\s+ứng|tránh|ít|no|avoid|allergic\s+to|allergy\s+to|without|don'?t\s+eat|less)\s+/iu;

export function parseCustomAvoidKeywords(avoidNote = '') {
  return String(avoidNote || '')
    .normalize('NFC')
    .split(/[,;\n/]|(?<![\p{L}])(?:và|and)(?![\p{L}])/giu)
    .map((s) => s.replace(AVOID_PREFIX_RE, '').trim().toLowerCase())
    .filter((k) => k.length >= 2);
}

function dishMatchesCustomKeywords(dish, keywords) {
  if (!keywords.length) return false;
  const parts = [dish.name || ''];
  if (dish.sauce && SAUCES[dish.sauce]?.name) parts.push(SAUCES[dish.sauce].name);
  for (const b of dish.bom || []) {
    if (b?.sku && SKUS[b.sku]?.name) parts.push(SKUS[b.sku].name);
  }
  const hay = parts.join(' ').normalize('NFC').toLowerCase();
  return keywords.some((kw) => hay.includes(kw));
}

/** Món cùng loại, đã bỏ món bị kiêng. `western` chọn nhóm món Tây hoặc nhóm món Việt. */
export function allowedDishes(kind, restrictions = [], { western = false, avoidNote = '' } = {}) {
  const blocked = blockedSet(restrictions);
  const base = Object.values(DISHES).filter(
    (d) => d.kind === kind && Boolean(d.western) === western && !d.tags.some((t) => blocked.has(t))
  );
  const keywords = parseCustomAvoidKeywords(avoidNote);
  if (!keywords.length) return base;
  const filtered = base.filter((d) => !dishMatchesCustomKeywords(d, keywords));
  // Luôn giữ ít nhất phương án an toàn nếu từ khóa tự nhập lọc hết mọi món cùng loại
  return filtered.length > 0 ? filtered : base;
}

/** Hệ số khẩu phần của một món trong một bữa (đạm / tinh bột / rau có thể đổi qua câu hỏi giá trị). */
export function dishFactor(meal, dish) {
  if (dish.kind === 'protein') return meal.proteinFactor || 1;
  if (dish.kind === 'carb') return meal.carbFactor || 1;
  if (dish.kind === 'veg') return meal.vegFactor || 1;
  return 1;
}

/** Số bữa Tây mỗi tuần theo khẩu vị khách chọn. */
export function westernCountFor(cuisine, mealsCount, cfg = BUSINESS) {
  if (cuisine === 'western') return mealsCount >= 5 ? 3 : 2;
  if (cuisine === 'viet_western') {
    const w = cfg.plan.westernMealsWhenMixed;
    return mealsCount >= w.withMealsAtLeast ? w.extra : w.base;
  }
  return 0;
}

/**
 * Sinh thực đơn của một tuần cho một hồ sơ (bản mock, ai-engine thật sẽ thay).
 * - 1 người: món đạm + rau + tinh bột (suất nấu 1 chảo).
 * - Từ 2 người: mâm cơm Việt đủ 5 phần: đạm + rau + canh + tinh bột + tráng miệng.
 * - Tinh bột mặc định là cơm. Muốn ít tinh bột → khoai lang thay cơm. Muốn nhiều đạm → tăng khẩu phần đạm 30%.
 * - westernCount: số bữa Tây ở cuối tuần (đạm Tây + rau + tinh bột, từ 2 người thêm trái cây).
 * - weeklyBudgetVnd: trần MỀM, nếu thực đơn vượt thì thay bớt món đạm đắt bằng món rẻ hơn. Không bao giờ ép dưới mức hợp lý.
 * `rand` là hàm trả số trong [0,1) để kết quả lặp lại được.
 */
export function generateMeals({
  householdSize, goals = [], restrictions = [], avoidNote = '', mealsCount, rand,
  westernCount = 0, weeklyBudgetVnd = null
}) {
  const pick = (kind, opts) => {
    const pool = allowedDishes(kind, restrictions, { ...opts, avoidNote });
    if (!pool.length) return null;
    return pool[Math.floor(rand() * pool.length)];
  };
  const lowCarb = goals.includes('low_carb') || goals.includes('limit_sugar');
  const highProtein = goals.includes('high_protein');
  const family = householdSize >= 2;
  const westFrom = mealsCount - Math.min(westernCount, mealsCount);

  const meals = [];
  for (let i = 0; i < mealsCount; i++) {
    const dishes = {};
    const west = i >= westFrom;
    dishes.protein = pick('protein', { western: west }).id;
    dishes.veg = pick('veg').id;
    dishes.carb = lowCarb ? LOW_CARB_CARB : DEFAULT_CARB;
    if (family) {
      if (!west) dishes.soup = pick('soup').id;
      dishes.dessert = pick('dessert').id;
    }
    const meal = { index: i + 1, dishes, proteinFactor: highProtein ? 1.3 : 1 };
    if (west) meal.western = true;
    meals.push(meal);
  }
  return weeklyBudgetVnd ? fitSoftBudget(meals, { householdSize, restrictions, avoidNote, weeklyBudgetVnd }) : meals;
}

function fitSoftBudget(meals, { householdSize, restrictions, avoidNote = '', weeklyBudgetVnd }) {
  const out = meals.map((m) => ({ ...m, dishes: { ...m.dishes } }));
  let total = mealsPriceVnd(out, householdSize);
  if (total <= weeklyBudgetVnd) return out;
  const cheapest = allowedDishes('protein', restrictions, { avoidNote }).sort((a, b) => a.pricePerPersonVnd - b.pricePerPersonVnd);
  const order = out
    .map((m, i) => ({ i, price: mealPriceVnd(m, householdSize) }))
    .filter(({ i }) => !out[i].western)
    .sort((a, b) => b.price - a.price);
  for (const { i } of order) {
    if (total <= weeklyBudgetVnd) break;
    const cur = DISHES[out[i].dishes.protein];
    const cheaper = cheapest.find((d) => d.pricePerPersonVnd < cur.pricePerPersonVnd);
    if (!cheaper) continue;
    out[i].dishes.protein = cheaper.id;
    total = mealsPriceVnd(out, householdSize);
  }
  return out;
}

/** Giá một bữa cho cả hộ. */
export function mealPriceVnd(meal, householdSize) {
  let total = 0;
  for (const dishId of Object.values(meal.dishes)) {
    const d = DISHES[dishId];
    total += d.pricePerPersonVnd * householdSize * dishFactor(meal, d);
  }
  return Math.round(total / 1000) * 1000;
}

export const mealsPriceVnd = (meals, householdSize) =>
  meals.reduce((sum, m) => sum + mealPriceVnd(m, householdSize), 0);

/** Dinh dưỡng một bữa cho cả hộ. */
export function mealNutrition(meal, householdSize) {
  const sum = { kcal: 0, protein: 0, carb: 0, fat: 0 };
  for (const dishId of Object.values(meal.dishes)) {
    const d = DISHES[dishId];
    const factor = dishFactor(meal, d);
    for (const k of Object.keys(sum)) sum[k] += d.nutrition[k] * householdSize * factor;
  }
  for (const k of Object.keys(sum)) sum[k] = Math.round(sum[k]);
  return sum;
}

/** Các món tinh bột khách được chọn cho một bữa: cơm, món đang có, và món tinh bột hợp với các món trong bữa. */
export function carbOptionsFor(meal) {
  return [...new Set([DEFAULT_CARB, meal.dishes.carb, ...carbAlternatives(meal)])];
}

function carbAlternatives(meal) {
  const ids = [];
  for (const [kind, id] of Object.entries(meal.dishes)) {
    if (kind !== 'carb') ids.push(...(DISHES[id].carbAlt || []));
  }
  return ids;
}

/** Các món khách đổi được cho một phần của bữa (đạm, rau, canh, tinh bột). */
export function swapOptionsFor(meal, kind, restrictions = [], { avoidNote = '' } = {}) {
  if (kind === 'carb') return carbOptionsFor(meal).map((id) => DISHES[id]);
  if (!meal.dishes[kind]) return [];
  return allowedDishes(kind, restrictions, { western: kind === 'protein' && Boolean(meal.western), avoidNote });
}

/**
 * Áp các lần đổi món của khách: swaps = { [meal.index]: { protein?, veg?, soup?, carb?, dessert? } }.
 * Món không hợp lệ (bị kiêng, sai loại, tinh bột không hợp) bị bỏ qua; đổi đạm xong mà tinh bột
 * đang chọn không còn hợp thì quay về cơm.
 */
export function applySwaps(meals, swaps = {}, restrictions = [], { avoidNote = '' } = {}) {
  return meals.map((m) => {
    const sw = swaps[m.index];
    if (!sw) return m;
    const next = { ...m, dishes: { ...m.dishes } };
    for (const kind of ['protein', 'veg', 'soup', 'dessert']) {
      const id = sw[kind];
      if (!id || !next.dishes[kind]) continue;
      if (swapOptionsFor(next, kind, restrictions, { avoidNote }).some((d) => d.id === id)) next.dishes[kind] = id;
    }
    if (sw.carb && carbOptionsFor(next).includes(sw.carb)) next.dishes.carb = sw.carb;
    if (![DEFAULT_CARB, LOW_CARB_CARB, ...carbAlternatives(next)].includes(next.dishes.carb)) next.dishes.carb = DEFAULT_CARB;
    return next;
  });
}
