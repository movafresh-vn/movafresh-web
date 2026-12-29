// Chuyển phản hồi của backend (mô hình dữ liệu: tuần giao, ngăn Fresh Credit, ...) sang hình dạng mà các màn /account đã dùng,
// để giao diện đổi ít nhất. Mọi hàm ở đây là hàm thuần: nhận dữ liệu backend, trả dữ liệu cho giao diện, không gọi mạng.
import { BUSINESS } from '../../config/business';
import { DISHES, SAUCES } from '../../data/catalog';
import { t } from '../../i18n';
import { fmtDay, fmtDeadline } from '../../utils/time';

/** Backend đánh số tuần từ 1; giao diện (từ bản giả lập) đánh số từ 0 và hiện "Tuần {index + 1}". */
export const toViewIndex = (n) => (n === null || n === undefined ? null : Number(n) - 1);
export const toApiIndex = (n) => Number(n) + 1;

const DISH_ORDER = ['protein', 'soup', 'veg', 'carb', 'dessert'];
const SWAPPABLE = ['protein', 'veg', 'soup', 'carb'];

/** Nhãn khung giờ theo mã (theo ngôn ngữ đang chọn). */
export function slotLabelOf(slotId) {
  if (!slotId) return '';
  const localized = t(`domain.slots.${slotId}`);
  if (localized) return localized;
  for (const z of BUSINESS.zones) {
    const s = z.slots.find((x) => x.id === slotId);
    if (s) return s.label;
  }
  return '';
}

const sauceNameOf = (dishId) => {
  const d = DISHES[dishId];
  return d && d.sauce && SAUCES[d.sauce] ? SAUCES[d.sauce].name : null;
};

const balanceOut = (b) => ({
  real_vnd: b.real_vnd,
  promo_vnd: b.promo_vnd,
  ...(b.held_real_vnd !== undefined ? { held_real_vnd: b.held_real_vnd } : {}),
  ...(b.held_promo_vnd !== undefined ? { held_promo_vnd: b.held_promo_vnd } : {}),
  total_vnd: b.total_vnd ?? b.real_vnd + b.promo_vnd
});

export function adaptSubscription(s) {
  if (!s) return null;
  return {
    id: s.id,
    status: s.status,
    weeks: s.weeks,
    payment_method: s.payment_method,
    deliveries_per_week: s.deliveries_per_week || 1,
    zone_id: s.zone_id,
    zone_name: s.zone_name,
    slot_id: s.slot_id,
    slot_label: slotLabelOf(s.slot_id),
    skips_used: s.skips_used,
    skips_max: s.skips_max,
    created_at: s.created_at,
    cancelled_at: s.cancelled_at,
    first_delivery_date: s.first_delivery_date,
    delivery_instruction: s.delivery_instruction || null,
    activation_notice: s.activation_notice || s.activation_message || null,
    activated_at: s.activated_at || null
  };
}

export function adaptAlert(a) {
  if (!a) return null;
  const pack = a.suggested_pack || a.suggested_topup || a.suggestedTopup || a.pack || null;
  const num = (...values) => {
    for (const v of values) if (v != null && v !== '' && Number.isFinite(Number(v))) return Number(v);
    return null;
  };
  const amount = num(a.amount_vnd, a.need_vnd, a.payable_vnd, a.week_amount_vnd, a.required_vnd);
  const balance = num(a.balance_vnd, a.current_balance_vnd, a.available_vnd, a.credit_balance_vnd);
  const serverShortfall = num(a.shortfall_vnd, a.amount_needed_vnd, a.missing_vnd, a.need_more_vnd);
  const shortfall = amount != null && balance != null ? Math.max(0, amount - balance) : serverShortfall;
  const pay = pack ? num(pack.pay_vnd, pack.price_vnd, pack.amount_vnd) : null;
  const credit = pack ? num(pack.credit_received_vnd, pack.value_vnd, pack.credit_vnd, pack.received_vnd) : null;
  return {
    ...a,
    week_index: toViewIndex(a.week_index),
    amount_vnd: amount,
    balance_vnd: balance,
    shortfall_vnd: shortfall,
    server_shortfall_vnd: serverShortfall,
    charge_at: a.charge_at || a.chargeAt || null,
    charge_label: a.charge_label_vi || a.charge_label || (a.charge_at ? fmtDeadline(new Date(a.charge_at)) : ''),
    suggested_topup: pack ? {
      pack_id: pack.pack_id || pack.id,
      pay_vnd: pay,
      credit_received_vnd: credit,
      bonus_vnd: num(pack.bonus_vnd, pack.discount_vnd) ?? (credit != null && pay != null ? credit - pay : null)
    } : null
  };
}

/** GET /account/overview → api.customer.getAccount */
export function adaptOverview(o) {
  const c = o.customer;
  const credit = balanceOut(o.credit);
  // Máy chủ không trả alert nhưng có tuần thiếu số dư: suy cảnh báo từ
  // tuần + số dư nhìn thấy được (Bảo 498k, dư 111k, thiếu 387k) thay vì
  // im lặng không cảnh báo/không nút mua thêm.
  let alert = adaptAlert(o.alert);
  if (!alert && Array.isArray(o.weeks)) {
    const balance = credit.total_vnd ?? ((credit.real_vnd || 0) + (credit.promo_vnd || 0));
    const week = o.weeks.find((w) => {
      const payable = Number(w.payable_vnd ?? w.amount_vnd ?? 0);
      const held = String(w.held_reason || w.charge_reason || w.payment_state || '').toLowerCase();
      return payable > balance && !w.charged_at && held !== 'batch_locked_unpaid'
        && !['LOCKED', 'PREPPING', 'IN_TRANSIT', 'CROSS_DOCK', 'DELIVERING', 'COMPLETED'].includes(String(w.order_state || '').toUpperCase());
    });
    if (week) {
      alert = adaptAlert({
        week_index: week.week_index,
        amount_vnd: week.payable_vnd ?? week.amount_vnd,
        balance_vnd: week.balance_vnd ?? balance,
        shortfall_vnd: week.shortfall_vnd ?? week.amount_needed_vnd,
        charge_at: week.charge_at || week.deadline_at,
        suggested_pack: week.suggested_pack || week.suggested_topup || null
      });
    }
  }
  return {
    customer: { ...c, zone_id: o.subscription ? o.subscription.zone_id : null, zone_name: o.subscription ? o.subscription.zone_name : '' },
    subscription: adaptSubscription(o.subscription),
    subscriptions: (o.subscriptions || (o.subscription ? [o.subscription] : [])).map(adaptSubscription),
    credit,
    alert,
    activation_notice: o.activation_notice || o.activation_message || o.notice || o.subscription?.activation_notice || c.activation_notice || null,
    unread_notifications: o.unread_notifications,
    renewal: o.renewal ? { due: o.renewal.due, remaining_weeks: o.renewal.remaining_weeks } : null
  };
}

/** Pha của một tuần theo mã trạng thái backend đã tính (editable | charged | locked | shipping | delivered ...). */
const phaseOf = (w) => w.status;

/** Số còn thiếu suy từ payable - số dư khi máy chủ chưa trả shortfall. */
function derivedShortfall(w) {
  const server = w.shortfall_vnd ?? w.amount_needed_vnd ?? w.missing_vnd ?? null;
  const payable = Number(w.payable_vnd ?? w.amount_vnd ?? NaN);
  const balance = Number(w.balance_vnd ?? w.current_balance_vnd ?? w.available_vnd ?? w.credit_balance_vnd ?? NaN);
  if (Number.isFinite(payable) && Number.isFinite(balance)) {
    const computed = Math.max(0, payable - balance);
    return computed > 0 ? computed : (server != null && !w.charged_at ? Number(server) : null);
  }
  return server != null ? Number(server) : null;
}

/** GET /subscription/weeks → api.customer.myWeeks */
export function adaptWeeks(r) {
  const sub = adaptSubscription(r.subscription);
  const weeks = (r.weeks || []).map((w) => {
    const idx = toViewIndex(w.week_index);
    const slotLabel = sub ? sub.slot_label : slotLabelOf(w.slot_id);
    const mealsByIndex = new Map();
    for (const m of w.meals || []) {
      if (!mealsByIndex.has(m.meal_index)) mealsByIndex.set(m.meal_index, { meal_index: m.meal_index, kinds: [], price_vnd: 0, editable: false, servings: null });
      const g = mealsByIndex.get(m.meal_index);
      g.kinds.push(m);
      g.price_vnd += Number(m.price_vnd) || 0;
      g.editable = g.editable || Boolean(m.editable);
      const rawServings = m.servings ?? m.portions;
      if (g.servings == null && Number.isFinite(Number(rawServings)) && Number(rawServings) > 0) {
        g.servings = Number(rawServings);
      }
    }
    const meals = [...mealsByIndex.values()].map((g) => ({
      order_id: `W${w.week_index}`,
      box_index: 0,
      meal_index: g.meal_index,
      servings: g.servings,
      western: g.kinds.some((k) => k.kind === 'protein' && Boolean(DISHES[k.dish_id] && DISHES[k.dish_id].western)),
      dishes: DISH_ORDER.map((kind) => g.kinds.find((k) => k.kind === kind)).filter(Boolean).map((k) => {
        const s = k.servings ?? k.portions;
        return {
          kind: k.kind,
          dish_id: k.dish_id,
          name: k.name,
          ...(k.name_en ? { name_en: k.name_en } : {}),
          ...(Number.isFinite(Number(s)) && Number(s) > 0 ? { servings: Number(s) } : {}),
          sauce_code: DISHES[k.dish_id] ? DISHES[k.dish_id].sauce : null,
          sauce_name: sauceNameOf(k.dish_id)
        };
      }),
      price_vnd: g.price_vnd,
      editable: g.editable
    }));
    const phase = phaseOf(w);
    const deadline = new Date(w.deadline_at);
    const proof = w.delivery_proof || { delivered_at: null, photo_url: null };
    const box = {
      order_id: `W${w.week_index}`,
      box_index: 0,
      status: w.order_state,
      phase,
      phase_label: w.status_label,
      delivery_date: w.delivery_date,
      delivery_label: fmtDay(w.delivery_date),
      delivery_at: null,
      slot_label: slotLabel,
      editable: Boolean(w.editable),
      deadline_at: w.deadline_at,
      deadline_label: fmtDeadline(deadline),
      photo_url: proof.photo_url || null,
      delivered_at: proof.delivered_at || null,
      delivery_issue: null,
      redelivery: null
    };
    return {
      week_index: idx,
      subscription_id: sub?.id || null,
      number: idx + 1,
      status: phase,
      status_label: w.status_label,
      editable: Boolean(w.editable),
      deadline_at: w.deadline_at,
      deadline_label: fmtDeadline(deadline),
      boxes: [box],
      meals,
      list_vnd: w.list_vnd,
      discount_vnd: w.discount_vnd,
      amount_vnd: w.amount_vnd,
      delivery_fee_vnd: w.delivery_fee_vnd ?? null,
      delivery_fee_zone: w.delivery_fee_zone ?? w.fee_zone ?? w.delivery_zone ?? null,
      delivery_distance_km: w.delivery_distance_km ?? w.distance_km ?? null,
      delivery_fee_note_vi: w.delivery_fee_note_vi || null,
      payment_state: w.payment_state || null,
      payment_label_vi: w.payment_label_vi || w.payment_lock_label_vi || null,
      order_state: w.order_state || null,
      delivery_address: w.delivery_address || w.recipient_address || w.address || null,
      delivery_address_source: w.delivery_address_source || w.address_source || null,
      delivery_window_label: w.delivery_window_label || w.slot_label || w.window_label || w.delivery_window?.label || null,
      balance_vnd: w.balance_vnd ?? w.current_balance_vnd ?? w.available_vnd ?? w.credit_balance_vnd ?? null,
      shortfall_vnd: derivedShortfall(w),
      charge: w.charge,
      held_reason: w.held_reason || w.charge_reason || null,
      amount_needed_vnd: derivedShortfall(w),
      charge_at: w.charge_at || null,
      charged_at: w.charged_at || (w.charge && w.charge.charged_at) || null,
      locked_at: w.locked_at || w.batch_locked_at || w.lock_at || null,
      batch_locked_at: w.batch_locked_at || w.locked_at || null,
      external_paid_vnd: w.external_paid_vnd ?? w.direct_paid_vnd ?? w.card_paid_vnd ?? w.bank_paid_vnd ?? null,
      distance_source: w.distance_source || w.delivery_distance_source || w.fee_basis || null,
      address_confirmed: w.address_confirmed ?? w.delivery_address_confirmed ?? null,
      postponed_to_week: toViewIndex(w.postponed_to_week),
      moved_from_week: toViewIndex(w.moved_from_week),
      shifted_from: w.shifted_from || null, // tuần dời vì nghỉ lễ Tết: ngày giao khách chọn ban đầu
      shifted_reason: w.shifted_reason || w.shift_reason_vi || w.shift_reason || w.delivery_day_reason || w.schedule_reason || w.holiday_name || null,
      skip: w.skip,
      order_code: w.order_code || null,
      route_id: w.route_id || null,
      delivery_instruction: w.delivery_instruction || null,
      delivery_proof: proof,
      late_payment: adaptLatePayment(w.late_payment)
    };
  });
  return { subscription: sub, weeks, renewal: r.renewal || null, now: r.now };
}

const LATE_TONE = {
  pending_review: 'wait',
  accepted: 'good',
  rolled_over: 'info',
  credited: 'info'
};

/** Trạng thái thanh toán đến sau giờ chốt sổ (nếu có) → nhãn cho thẻ tuần. */
export function adaptLatePayment(lp) {
  if (!lp) return null;
  const key = LATE_TONE[lp.status] ? lp.status : LATE_TONE[lp.decision] ? lp.decision : null;
  return {
    status: lp.status,
    decision: lp.decision || null,
    label: key ? t(`domain.latePayment.${key}`) : t('domain.latePayment.fallback'),
    tone: key ? LATE_TONE[key] : 'wait'
  };
}

/** GET …/options → api.customer.mealOptions */
export function adaptMealOptions(r) {
  return {
    editable: r.editable,
    deadline_at: r.deadline_at,
    deadline_label: fmtDeadline(new Date(r.deadline_at)),
    options: r.options.map((o) => ({
      dish_id: o.dish_id,
      name: o.name,
      ...(o.name_en ? { name_en: o.name_en } : {}),
      sauce_name: sauceNameOf(o.dish_id),
      prep_time_minutes: DISHES[o.dish_id] ? DISHES[o.dish_id].prepMinutes : null,
      price_delta_vnd: o.price_delta_vnd,
      current: o.current
    }))
  };
}

/** POST /subscription/meal-change (dry_run hoặc thật) → api.customer.previewMealChange / changeMeal */
export function adaptMealChange(r) {
  const named = (d) => ({
    kind: r.kind,
    dish_id: d.dish_id,
    name: d.name,
    unit_price_vnd: d.unit_price_vnd,
    amount_vnd: d.amount_vnd,
    ...(d.name_en ? { name_en: d.name_en } : {}),
    sauce_code: DISHES[d.dish_id] ? DISHES[d.dish_id].sauce : null,
    sauce_name: sauceNameOf(d.dish_id)
  });
  const out = {
    quote_hash: r.quote_hash,
    breakdown: r.breakdown,
    week_index: toViewIndex(r.week_index),
    meal_index: r.meal_index,
    kind: r.kind,
    from: named(r.from),
    to: named(r.to),
    carb_reset: null,
    order_status: r.week_status,
    paid: r.paid,
    old_amount_vnd: r.old_amount_vnd,
    new_amount_vnd: r.new_amount_vnd,
    delta_vnd: r.delta_vnd,
    deadline_at: r.deadline_at,
    deadline_label: fmtDeadline(new Date(r.deadline_at)),
    charge_at: r.charge_at,
    charge_label: fmtDeadline(new Date(r.charge_at)),
    settle: r.settle
  };
  if (r.balance) out.balance = balanceOut(r.balance);
  return out;
}

/** GET /subscription/skip-preview → api.customer.previewSkip */
export function adaptSkipPreview(r) {
  return {
    week_index: toViewIndex(r.week_index),
    new_week_index: toViewIndex(r.new_week_index),
    new_deliveries: r.new_deliveries.map((d) => ({
      delivery_date: d.delivery_date,
      delivery_label: fmtDay(d.delivery_date),
      cutoff_label: d.cutoff_at ? fmtDeadline(new Date(d.cutoff_at)) : '',
      charge_label: d.charge_at ? fmtDeadline(new Date(d.charge_at)) : ''
    })),
    keeps_discount_vnd: r.keeps_discount_vnd,
    skips_left: r.skips_left
  };
}

/** POST /subscription/skip-week → api.customer.skipWeek */
export function adaptSkipResult(r) {
  const dates = r.new_deliveries || (r.new_delivery_date ? [{ delivery_date: r.new_delivery_date }] : []);
  return {
    week_index: toViewIndex(r.week_index ?? r.skipped_week_index),
    new_week_index: toViewIndex(r.new_week_index),
    new_deliveries: dates.map((d) => ({ delivery_date: d.delivery_date, delivery_label: fmtDay(d.delivery_date) })),
    skips_left: r.skips_left ?? null
  };
}

/** POST /subscription/cancel (dry_run) → api.customer.previewCancel */
export function adaptCancelPreview(r, { mealsPerWeek = BUSINESS.plan.mealsPerWeekDefault, skipWeek = null, balance = null } = {}) {
  return {
    weeks_cancelled: r.cancelled_weeks,
    undelivered_meals: r.cancelled_weeks * mealsPerWeek,
    refund_vnd: r.refund_vnd,
    reversed_vnd: 0,
    forfeited_promo_vnd: r.promo_forfeited_vnd,
    gift_lost_vnd: r.discount_clawback_vnd,
    lost_incentives_vnd: r.promo_forfeited_vnd + r.discount_clawback_vnd,
    balance_before: balance ? balanceOut(balance) : r.balance ? balanceOut(r.balance) : null,
    kept_orders: r.kept_weeks,
    refund_days_commitment: r.refund_days_commitment,
    refund_due_by: r.refund_due_by || null,
    // Gói chưa trả tuần nào: hủy thẳng, không hoàn tiền (máy chủ trả unpaid và has_paid_weeks, kể cả khi dry_run).
    unpaid: r.unpaid === true,
    has_paid_weeks: r.has_paid_weeks === undefined ? r.unpaid !== true : r.has_paid_weeks === true,
    skip_instead: skipWeek
  };
}

/** POST /subscription/cancel (thật) → api.customer.cancelSubscription */
export function adaptCancelResult(r) {
  return {
    refund_vnd: r.refund_vnd,
    forfeited_promo_vnd: r.promo_forfeited_vnd,
    gift_lost_vnd: r.discount_clawback_vnd,
    weeks_cancelled: r.cancelled_weeks,
    kept_orders: r.kept_weeks,
    refund_days_commitment: r.refund_days_commitment,
    refund_due_by: r.refund_due_by || null,
    unpaid: r.unpaid === true
  };
}

/** GET /subscription/renewal-offer → api.customer.renewalOffer */
export function adaptRenewalOffer(r) {
  return {
    quote_hash: r.quote_hash,
    due: r.due,
    remaining_weeks: r.remaining_weeks,
    weeks: r.weeks.map((w) => ({
      week_index: toViewIndex(w.week_index),
      number: Number(w.week_index),
      amount_vnd: w.amount_vnd,
      delivery_fee_vnd: w.delivery_fee_vnd ?? null,
      delivery_fee_zone: w.delivery_fee_zone ?? w.fee_zone ?? w.delivery_zone ?? null,
      delivery_distance_km: w.delivery_distance_km ?? w.distance_km ?? null,
      delivery_fee_note_vi: w.delivery_fee_note_vi || null,
      payment_state: w.payment_state || null,
      payment_label_vi: w.payment_label_vi || w.payment_lock_label_vi || null,
      delivery_address: w.delivery_address || w.recipient_address || w.address || null,
      delivery_address_source: w.delivery_address_source || w.address_source || null,
      items: w.items,
      delivery_date: w.delivery_date,
      delivery_label: fmtDay(w.delivery_date),
      charge_label: fmtDeadline(new Date(w.charge_at)),
      deadline_label: fmtDeadline(new Date(w.cutoff_at))
    })),
    total_vnd: r.total_vnd,
    payment_method: r.payment_method,
    switched_from_bank: r.switched_from_bank,
    needs_credit: r.needs_credit,
    balance: balanceOut(r.balance)
  };
}

/** Mỗi bút toán là một dòng; số dư trước và sau thuộc ngăn của bút đó. */
export function adaptHistory(ledger = []) {
  return ledger.map((l, index) => ({
    id: l.id ?? `${l.created_at}|${index}`, kind: l.entry_type,
    label: l.label_vi || l.description_vi || t(`domain.ledger.${l.entry_type}`, { fallback: 'Bút Fresh Credit' }), amount_vnd: l.amount_vnd,
    real_vnd: l.compartment === 'real' ? l.amount_vnd : 0,
    promo_vnd: l.compartment === 'promo' ? l.amount_vnd : 0,
    compartment: l.compartment,
    before_vnd: l.balance_before_vnd ?? (l.balance_after_vnd - l.amount_vnd),
    after_vnd: l.balance_after_vnd, ref_id: l.ref_id, order_code: l.order_code,
    week_index: l.week_index,
    delivery_fee_charged_vnd: l.delivery_fee_charged_vnd ?? null,
    source_allocations: l.source_allocations || [],
    manual_reconciliation_required: Boolean(l.manual_reconciliation_required),
    at: l.created_at
  })).sort((a, b) => b.at.localeCompare(a.at));
}

/** Dòng tiền theo tuần: thanh toán trực tiếp không phải "chưa giữ tiền". */
export function adaptWeekCashflow(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const list = Array.isArray(data.weeks) ? data.weeks : Array.isArray(raw) ? raw : [];
  const num = (...values) => {
    for (const v of values) if (v != null && v !== '' && Number.isFinite(Number(v))) return Number(v);
    return 0;
  };
  return {
    weeks: list.map((w) => {
      const external = num(w.external_paid_vnd, w.direct_paid_vnd, w.card_paid_vnd, w.bank_paid_vnd, w.paid_external_vnd);
      const captured = num(w.captured_real_vnd) + num(w.captured_promo_vnd);
      const held = num(w.held_real_vnd) + num(w.held_promo_vnd);
      let holdState = w.hold_state || w.holdState || 'none';
      if (external > 0 && captured === 0 && held === 0) holdState = 'direct_paid';
      else if (captured > 0) holdState = 'captured';
      else if (held > 0) holdState = 'held';
      return {
        ...w,
        week_index: w.week_index,
        external_paid_vnd: external || null,
        hold_state: holdState
      };
    })
  };
}

/** Gói Suất ăn trả trước (GET /credit/packs) → thẻ chọn gói. */
export function adaptPacks(packs = []) {
  return packs.map((p) => ({
    pack_id: p.id,
    label: p.label,
    pay_vnd: p.price_vnd,
    bonus_vnd: p.discount_vnd,
    credit_received_vnd: p.value_vnd,
    bonus_pct: p.price_vnd ? p.discount_vnd / p.price_vnd : 0,
    weeks: p.weeks,
    meals: p.meals
  }));
}

/** GET /credit/account + /credit/packs + cảnh báo của /account/overview → api.customer.creditSummary */
export function adaptCreditSummary({ account, packs, overview, alert_unavailable = false }) {
  const bal = account.balance;
  const list = adaptPacks(packs);
  return {
    balance: balanceOut(bal),
    spend_order: account.spend_order ?? null,
    reconciliation: account.reconciliation ?? { unallocated_real_vnd: 0, manual_reconciliation_required: false },
    alert: overview ? adaptAlert(overview.alert) : null,
    alert_unavailable,
    history: adaptHistory(account.ledger),
    next_cursor: account.next_cursor || null,
    packs: list,
    bonus_pct: list[0] ? list[0].bonus_pct : 0
  };
}

/** POST /credit/pack-orders → kết quả "đặt mua gói": chờ chuyển khoản, tiền về qua ngân hàng mới cộng Fresh Credit. */
export function adaptPackOrder(o) {
  return {
    order_id: o.order_id,
    pack_id: o.pack_id,
    label: o.label,
    pay_vnd: o.pay_vnd,
    credit_received_vnd: o.credit_received_vnd,
    bonus_vnd: o.credit_received_vnd - o.pay_vnd,
    transfer_content: o.transfer_content,
    ref: o.transfer_content,
    status: o.status,
    expires_at: o.expires_at,
    pending: o.status === 'pending'
  };
}

export const adaptNotifications = (list = []) =>
  list.map((n) => ({ id: n.id, type: n.type, title: n.title, body: n.body, created_at: n.created_at, read: n.read, meta: n.meta || null }));

/** GET /ratings/pending → api.customer.pendingRatings */
export function adaptPendingRatings(list = []) {
  return list.map((w) => ({
    order_id: w.week_id,
    week_id: w.week_id,
    week_index: toViewIndex(w.week_index),
    delivered_at: w.delivered_at,
    delivery_label: fmtDay(w.delivery_date),
    dishes: w.dishes.map((d) => ({
      dish_id: d.dish_id,
      name: d.name,
      ...(d.name_en ? { name_en: d.name_en } : {}),
      kind: d.kind,
      sauce_code: DISHES[d.dish_id] ? DISHES[d.dish_id].sauce : null,
      sauce_name: sauceNameOf(d.dish_id),
      rated: d.rated,
      rating: d.rated ? { thumb: null, sauce_salt: null, spice: null } : null
    }))
  }));
}

/** Truy xuất QR (GET /lots/:code) → trang /q/:code. */
export function adaptLot(l) {
  const farm = l.farm_info || {};
  const v = l.verifications || {};
  const readings = Array.isArray(l.temperature_readings) ? l.temperature_readings : [];
  const temps = readings.map((r) => r.celsius);
  const recipes = (l.dish_ids || []).filter((id) => DISHES[id]).map((id) => ({
    dish_id: id, name: DISHES[id].name, sauce_name: sauceNameOf(id), minutes: DISHES[id].prepMinutes, steps: DISHES[id].cooking_steps || []
  }));
  return {
    qr_code: l.qr_code,
    product_name: l.product_name,
    sample: Boolean(l.sample),
    kind: l.kind || null,
    farm: { name: farm.farm_name || '', location: farm.location || '', region: farm.region || farm.location || '' },
    trust_score: l.trust_score ?? null,
    harvest_or_slaughter_at: l.harvest_or_slaughter_timestamp || null,
    processed_at: l.processed_timestamp || null,
    inspector: { verified: Boolean(v.mova_inspector && v.mova_inspector.verified), antibiotic_test: v.mova_inspector ? v.mova_inspector.antibiotic_test : null },
    peer_validations_count: v.peer_validations_count || 0,
    last_peer_check: v.last_peer_check || null,
    temperature: {
      log: '',
      readings,
      needs_cold_chain: readings.length > 0,
      min: temps.length ? Math.min(...temps) : null,
      max: temps.length ? Math.max(...temps) : null,
      within_limit: temps.length ? Math.min(...temps) >= BUSINESS.temperature.chill.min && Math.max(...temps) <= BUSINESS.temperature.chill.max : null,
      limit: readings.length ? BUSINESS.temperature.chill : null
    },
    recipes
  };
}

export const SWAPPABLE_KINDS = SWAPPABLE;
