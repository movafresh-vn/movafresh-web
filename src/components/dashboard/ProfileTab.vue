<template>
  <section v-if="loadingProfile" class="pl-card box state-card" aria-busy="true" aria-live="polite">
    <p class="pl-note">{{ t('account.profileTab.loading') }}</p>
  </section>

  <section v-else-if="loadError" class="pl-card box state-card" role="alert">
    <p class="pl-error">{{ loadError }}</p>
    <button type="button" class="pl-btn outline sm" @click="load">{{ t('account.profileTab.retryBtn') }}</button>
  </section>

  <form v-else-if="form" class="profile" @submit.prevent="save">
    <!-- Gắn SĐT xác thực cho tài khoản OAuth (Google/Zalo) chưa có SĐT -->
    <section v-if="store.needsPhoneLink" class="pl-card box phone-link-card" data-testid="profile-phone-link">
      <h2 class="pl-h2">{{ inMiniApp ? t('account.profileTab.linkPhoneZaloTitle') : t('account.profileTab.linkPhoneOtpTitle') }}</h2>
      <p class="pl-note">
        {{ inMiniApp ? t('account.profileTab.linkPhoneZaloDesc') : t('account.profileTab.linkPhoneWebDesc') }}
      </p>
      <div v-if="inMiniApp" class="link-row">
        <button type="button" class="pl-btn zalo-btn sm" data-testid="profile-zalo-phone-btn" :disabled="zaloPhoneBusy" @click="linkPhoneWithZalo">
          {{ zaloPhoneBusy ? t('account.profileTab.zaloConfirming') : t('account.profileTab.zaloLinkBtn') }}
        </button>
      </div>
      <div class="link-row">
        <DialSelect v-model="linkDial" :disabled="linkOtpSent || linkBusy" />
        <input
          v-model="linkPhone"
          class="pl-input num"
          type="tel"
          inputmode="tel"
          :placeholder="t('account.profileTab.phonePlaceholder')"
          :disabled="linkOtpSent || linkBusy"
          :aria-label="t('account.profileTab.linkPhoneAria')"
        />
        <button v-if="!linkOtpSent" type="button" class="pl-btn primary sm" :disabled="linkBusy" @click="sendPhoneLinkOtp">
          {{ linkBusy ? t('account.profileTab.sendingOtp') : t('account.profileTab.sendOtpBtn') }}
        </button>
      </div>
      <div v-if="linkOtpSent" class="link-row">
        <input
          v-model="linkOtp"
          class="pl-input num"
          type="text"
          inputmode="numeric"
          maxlength="10"
          :placeholder="t('account.profileTab.otpPlaceholder')"
          :disabled="linkBusy"
          :aria-label="t('account.profileTab.otpAria')"
        />
        <button type="button" class="pl-btn primary sm" :disabled="linkBusy" @click="confirmPhoneLinkOtp">
          {{ linkBusy ? t('account.profileTab.verifyingOtp') : t('account.profileTab.verifyLinkBtn') }}
        </button>
        <button type="button" class="pl-btn sm" :disabled="linkBusy" @click="resetPhoneLink">{{ t('account.profileTab.changeNumberBtn') }}</button>
      </div>
      <p v-if="linkError" class="pl-error" role="alert">{{ linkError }}</p>
    </section>

    <section class="pl-card box">
      <h2 class="pl-h2">{{ t('account.profileTab.recipientTitle') }}</h2>
      <div class="field">
        <label class="pl-label" for="pf-name">{{ t('account.profileTab.nameLabel') }}</label>
        <input id="pf-name" v-model="form.name" class="pl-input" autocomplete="name" />
      </div>
      <div class="field">
        <label class="pl-label" for="pf-phone">{{ t('account.profileTab.phoneLabel') }}</label>
        <input id="pf-phone" v-model="form.phone" class="pl-input num" inputmode="tel" autocomplete="tel" />
      </div>
      <div class="field">
        <label class="pl-label" for="pf-email">{{ t('account.profileTab.emailLabel') }}</label>
        <input id="pf-email" v-model="form.email" class="pl-input" type="email" autocomplete="email" />
      </div>
      <div class="field">
        <label class="pl-label" for="pf-address">{{ t('account.profileTab.addressLabel') }}</label>
        <input id="pf-address" v-model="form.address" class="pl-input" autocomplete="street-address" />
        <p class="pl-note">{{ t('account.profileTab.addressNote') }}</p>
      </div>
    </section>

    <section class="pl-card box">
      <h2 class="pl-h2">{{ t('account.profileTab.membersTitle') }}</h2>
      <p class="pl-note">{{ t('account.profileTab.membersNote') }}</p>
      <div v-for="(m, i) in form.members" :key="i" class="member">
        <input v-model="m.name" class="pl-input" :placeholder="t('account.profileTab.memberNamePlaceholder')" :aria-label="t('account.profileTab.memberNameAria', { n: i + 1 })" />
        <input v-model="m.relation" class="pl-input" :placeholder="t('account.profileTab.memberRelationPlaceholder')" :aria-label="t('account.profileTab.memberRelationAria', { n: i + 1 })" />
        <input v-model="m.note" class="pl-input" :placeholder="t('account.profileTab.memberNotePlaceholder')" :aria-label="t('account.profileTab.memberNoteAria', { n: i + 1 })" />
        <button type="button" class="pl-btn sm" @click="form.members.splice(i, 1)">{{ t('account.profileTab.deleteMemberBtn') }}</button>
      </div>
      <button v-if="form.members.length < 8" type="button" class="pl-btn" @click="form.members.push({ name: '', relation: '', note: '' })">{{ t('account.profileTab.addMemberBtn') }}</button>
    </section>

    <section class="pl-card box">
      <h2 class="pl-h2">{{ t('account.profileTab.safetyTitle') }}</h2>
      <p class="pl-note">{{ t('account.profileTab.safetyNote') }}</p>
      <div class="field-grid">
        <div class="field">
          <label class="pl-label" for="pf-living-area">{{ t('account.profileTab.livingAreaLabel') }}</label>
          <select id="pf-living-area" v-model="safety.living_area" class="pl-input">
            <option value="">{{ t('account.profileTab.livingAreaPlaceholder') }}</option>
            <option v-for="d in districts" :key="d" :value="d">{{ d }}</option>
          </select>
        </div>
        <div class="field">
          <label class="pl-label" for="pf-budget">{{ t('account.profileTab.budgetLabel') }}</label>
          <input id="pf-budget" v-model.number="safety.weekly_grocery_budget_vnd" class="pl-input num" type="number" min="0" step="50000" :placeholder="t('account.profileTab.budgetPlaceholder')" />
        </div>
      </div>
      <div class="field-grid three">
        <div class="field">
          <label class="pl-label" for="pf-adults">{{ t('account.profileTab.adultsLabel') }}</label>
          <input id="pf-adults" v-model.number="safety.adults_count" class="pl-input num" type="number" min="1" max="10" />
        </div>
        <div class="field">
          <label class="pl-label" for="pf-children">{{ t('account.profileTab.childrenLabel') }}</label>
          <input id="pf-children" v-model.number="safety.children_count" class="pl-input num" type="number" min="0" max="10" />
        </div>
        <div class="field">
          <label class="pl-label" for="pf-meals">{{ t('account.profileTab.mealsLabel') }}</label>
          <input id="pf-meals" v-model.number="safety.weekly_home_meals_count" class="pl-input num" type="number" min="3" max="21" />
        </div>
      </div>
      <div class="field">
        <span class="pl-label">{{ t('account.profileTab.cuisinesLabel') }}</span>
        <div class="choice-pills">
          <label
            v-for="cs in cuisineStyles"
            :key="cs.id"
            class="choice-pill"
            :class="{ on: safety.cuisines.includes(cs.id) }"
          >
            <input type="checkbox" class="choice-pill-input" :value="cs.id" v-model="safety.cuisines" />
            <span class="choice-box" aria-hidden="true">
              <Check v-if="safety.cuisines.includes(cs.id)" :size="13" :stroke-width="2.8" />
            </span>
            <span class="choice-text">{{ cs.name }}</span>
          </label>
        </div>
      </div>
      <div class="field">
        <span class="pl-label">{{ t('account.profileTab.proteinsLabel') }}</span>
        <div class="protein-grid">
          <div v-for="p in proteinSources" :key="p.id" class="protein-row">
            <span>{{ p.name }}</span>
            <select v-model="safety.protein_prefs[p.id]" class="pl-input sm-select" :aria-label="t('account.profileTab.proteinAria', { name: p.name })">
              <option value="neutral">{{ t('account.profileTab.prefNeutral') }}</option>
              <option value="like">{{ t('account.profileTab.prefLike') }}</option>
              <option value="dislike">{{ t('account.profileTab.prefDislike') }}</option>
            </select>
          </div>
        </div>
      </div>
      <div class="field">
        <span class="pl-label">{{ t('account.profileTab.needsLabel') }}</span>
        <div class="choice-pills">
          <label
            v-for="n in healthNeeds"
            :key="n.id"
            class="choice-pill"
            :class="{ on: safety.household_needs.includes(n.id) }"
          >
            <input type="checkbox" class="choice-pill-input" :value="n.id" v-model="safety.household_needs" />
            <span class="choice-box" aria-hidden="true">
              <Check v-if="safety.household_needs.includes(n.id)" :size="13" :stroke-width="2.8" />
            </span>
            <span class="choice-text">{{ n.label }}</span>
          </label>
        </div>
      </div>
      <div class="field">
        <span class="pl-label">{{ t('account.profileTab.allergensLabel') }}</span>
        <div class="choice-pills">
          <label
            v-for="a in allergens"
            :key="a.code"
            class="choice-pill danger"
            :class="{ on: safety.allergen_codes.includes(a.code) }"
          >
            <input type="checkbox" class="choice-pill-input" :value="a.code" v-model="safety.allergen_codes" />
            <span class="choice-box" aria-hidden="true">
              <Check v-if="safety.allergen_codes.includes(a.code)" :size="13" :stroke-width="2.8" />
            </span>
            <span class="choice-text">{{ a.label }}</span>
          </label>
        </div>
      </div>
      <div class="field">
        <span class="pl-label">{{ t('account.profileTab.avoidsLabel') }}</span>
        <div class="choice-pills">
          <label
            v-for="av in avoids"
            :key="av.code"
            class="choice-pill"
            :class="{ on: safety.avoid_tags.includes(av.code) }"
          >
            <input type="checkbox" class="choice-pill-input" :value="av.code" v-model="safety.avoid_tags" />
            <span class="choice-box" aria-hidden="true">
              <Check v-if="safety.avoid_tags.includes(av.code)" :size="13" :stroke-width="2.8" />
            </span>
            <span class="choice-text">{{ av.label }}</span>
          </label>
          <label
            class="choice-pill"
            :class="{ on: safety.require_vegetarian }"
          >
            <input type="checkbox" class="choice-pill-input" v-model="safety.require_vegetarian" />
            <span class="choice-box" aria-hidden="true">
              <Check v-if="safety.require_vegetarian" :size="13" :stroke-width="2.8" />
            </span>
            <span class="choice-text">{{ t('account.profileTab.vegetarianLabel') }}</span>
          </label>
        </div>
      </div>
      <p v-if="safetyError" class="pl-error" role="alert">{{ safetyError }}</p>
      <button type="button" class="pl-btn outline" :disabled="savingSafety" @click="saveSafety">
        {{ savingSafety ? t('account.profileTab.savingSafetyBtn') : t('account.profileTab.saveSafetyBtn') }}
      </button>
    </section>

    <section class="pl-card box">
      <p class="pl-note" role="status">
        <template v-if="completeness.complete">{{ t('account.profileTab.profileComplete') }}</template>
        <template v-else>{{ t('account.profileTab.profileProgress', { done: completeness.done, total: completeness.total, items: completeness.missing.join(', ') }) }}</template>
        <template v-if="!claimed">{{ t('account.profileTab.profileRewardHint', { amount: fmt(reward) }) }}</template>
      </p>
      <p v-if="error" class="pl-error" role="alert">{{ error }}</p>
      <button class="pl-btn primary" type="submit">{{ t('account.profileTab.saveProfileBtn') }}</button>
    </section>
  </form>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Check } from 'lucide-vue-next';
import { api } from '../../shared/api';
import { BUSINESS } from '../../shared/config/business';
import { profileCompleteness } from '../../shared/domain/rewards';
import {
  ALLERGENS,
  AVOIDS,
  PROTEIN_SOURCES,
  localizedAllergens,
  localizedAvoids,
  localizedCuisineStyles,
  localizedProfileHealthNeeds,
  localizedProteinSources
} from '../../shared/domain/profilePreferences';
import { useI18n } from '../../shared/i18n';
import { fmt } from '../../shared/utils/formatters';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { useMovaStore } from '../../stores/useMovaStore';
import DialSelect from '../modals/DialSelect.vue';

const { t } = useI18n();
const allergens = computed(() => localizedAllergens());
const avoids = computed(() => localizedAvoids());
const healthNeeds = computed(() => localizedProfileHealthNeeds());
const proteinSources = computed(() => localizedProteinSources());
const cuisineStyles = computed(() => localizedCuisineStyles());

const store = useMovaStore();
const inMiniApp = isZaloMiniApp();
const zaloPhoneBusy = ref(false);
const reward = BUSINESS.incentives.rewards.profileComplete;
const form = ref(null);
const loadingProfile = ref(true);
const loadError = ref('');
const claimed = ref(false);
const error = ref('');
const safetyError = ref('');
const savingSafety = ref(false);
const linkDial = ref('84');
const linkPhone = ref('');
const linkOtp = ref('');
const linkOtpSent = ref(false);
const linkBusy = ref(false);
const linkError = ref('');
const districts = BUSINESS.zones.flatMap((z) => z.districts).filter((d) => d !== 'TP. Thủ Đức');
const defaultProteinPrefs = () => Object.fromEntries(PROTEIN_SOURCES.map((p) => [p.id, 'neutral']));
const safety = ref({
  living_area: '',
  adults_count: 2,
  children_count: 0,
  weekly_home_meals_count: 5,
  weekly_grocery_budget_vnd: null,
  allergen_codes: [],
  avoid_tags: [],
  require_vegetarian: false,
  household_needs: [],
  cuisines: [],
  protein_prefs: defaultProteinPrefs(),
  servings_default: 2
});

async function load() {
  loadingProfile.value = true;
  loadError.value = '';
  try {
    const r = await api.customer.findCustomer();
    if (r.status !== 'success') {
      loadError.value = r.error?.message || t('account.profileTab.loadErr');
      return;
    }
    const c = r.data;
    claimed.value = c.profile_reward_claimed;
    form.value = { name: c.name || '', phone: c.phone || '', email: c.email || '', address: c.address || '', members: (c.members || []).map((m) => ({ ...m })) };
    if (c.safety_profile) {
      const sp = c.safety_profile;
      const adults = Math.max(1, Math.min(10, Number(sp.adults_count ?? sp.servings_default ?? 2)));
      const children = Math.max(0, Math.min(10, Number(sp.children_count ?? 0)));
      const allowedCodes = new Set(ALLERGENS.map((a) => a.code));
      const normalizedCodes = [...new Set((sp.allergen_codes || []).map((code) => (code === 'shellfish' ? 'seafood' : code)).filter((code) => allowedCodes.has(code)))];
      const allowedTags = new Set(AVOIDS.map((t) => t.code));
      const normalizedTags = [...new Set((sp.avoid_tags || []).filter((tag) => allowedTags.has(tag)))];
      safety.value = {
        living_area: sp.living_area || c.district || '',
        adults_count: adults,
        children_count: children,
        weekly_home_meals_count: Math.max(3, Math.min(21, Number(sp.weekly_home_meals_count ?? 5))),
        weekly_grocery_budget_vnd: sp.weekly_grocery_budget_vnd || null,
        allergen_codes: normalizedCodes,
        avoid_tags: normalizedTags,
        require_vegetarian: Boolean(sp.require_vegetarian),
        household_needs: [...(sp.household_needs || [])],
        cuisines: [...(sp.cuisines || [])],
        protein_prefs: { ...defaultProteinPrefs(), ...(sp.protein_prefs || {}) },
        servings_default: sp.servings_default || Math.min(10, Math.max(1, adults + children))
      };
    }
  } catch {
    loadError.value = t('account.profileTab.connectErr');
  } finally {
    loadingProfile.value = false;
  }
}
load();

async function saveSafety() {
  savingSafety.value = true;
  safetyError.value = '';
  try {
    const adults = Math.max(1, Math.min(10, Math.round(Number(safety.value.adults_count) || 2)));
    const children = Math.max(0, Math.min(10, Math.round(Number(safety.value.children_count) || 0)));
    const householdSize = Math.max(1, Math.min(10, adults + children));
    const meals = Math.max(3, Math.min(21, Math.round(Number(safety.value.weekly_home_meals_count) || 5)));
    const budget = safety.value.weekly_grocery_budget_vnd > 0 ? Math.round(Number(safety.value.weekly_grocery_budget_vnd)) : null;
    const r = await api.customer.saveSafetyProfile({
      living_area: safety.value.living_area || null,
      adults_count: adults,
      children_count: children,
      household_size: householdSize,
      servings_default: householdSize,
      weekly_home_meals_count: meals,
      weekly_grocery_budget_vnd: budget,
      allergen_codes: safety.value.allergen_codes,
      avoid_tags: safety.value.avoid_tags,
      require_vegetarian: safety.value.require_vegetarian,
      household_needs: safety.value.household_needs,
      cuisine_preferences: safety.value.cuisines,
      protein_prefs: safety.value.protein_prefs
    });
    if (r.status === 'error') {
      safetyError.value = r.error.message;
      return;
    }
    await store.refresh();
    store.toast(t('account.profileTab.safetySavedToast'));
  } finally {
    savingSafety.value = false;
  }
}

const completeness = computed(() => (form.value ? profileCompleteness(form.value) : { done: 0, total: 0, missing: [], complete: false }));

async function save() {
  error.value = '';
  const r = await api.customer.saveProfile({ ...form.value });
  if (r.status === 'error') {
    error.value = r.error.message;
    return;
  }
  claimed.value = r.data.customer.profile_reward_claimed;
  await store.refresh();
  store.toast(r.data.reward_vnd ? t('account.profileTab.profileSavedRewardToast', { amount: fmt(r.data.reward_vnd) }) : t('account.profileTab.profileSavedToast'));
}

async function sendPhoneLinkOtp() {
  if (linkBusy.value) return;
  linkBusy.value = true;
  linkError.value = '';
  try {
    const err = await store.requestPhoneLink(linkPhone.value, { dial: linkDial.value });
    if (err) {
      linkError.value = err;
      return;
    }
    linkOtpSent.value = true;
  } finally {
    linkBusy.value = false;
  }
}

async function confirmPhoneLinkOtp() {
  if (linkBusy.value) return;
  linkBusy.value = true;
  linkError.value = '';
  try {
    const err = await store.verifyPhoneLink(linkPhone.value, linkOtp.value, { dial: linkDial.value });
    if (err) {
      linkError.value = err;
      return;
    }
    linkOtpSent.value = false;
    linkOtp.value = '';
    await load();
  } finally {
    linkBusy.value = false;
  }
}

function resetPhoneLink() {
  linkOtpSent.value = false;
  linkOtp.value = '';
  linkError.value = '';
}

async function linkPhoneWithZalo() {
  if (zaloPhoneBusy.value) return;
  zaloPhoneBusy.value = true;
  linkError.value = '';
  try {
    const res = await store.linkPhoneViaZaloMiniApp();
    if (!res.ok) {
      linkError.value = res.message || t('account.profileTab.zaloLinkErr');
      return;
    }
    await load();
  } finally {
    zaloPhoneBusy.value = false;
  }
}
</script>

<style scoped>
.profile { display: grid; gap: 16px; max-width: 720px; }
.state-card { max-width: 720px; align-items: flex-start; }
.box { display: grid; gap: 12px; }
.field { display: grid; gap: 8px; }

.choice-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.choice-pill {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 8px 14px;
  border-radius: var(--r-pill);
  border: 1.5px solid var(--line);
  background: var(--white);
  color: var(--ink-dark);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  transition: border-color .15s ease, background-color .15s ease, color .15s ease;
}
.choice-pill:hover {
  border-color: var(--line-strong);
  background: var(--surface-tint);
}
.choice-pill.on {
  border-color: var(--green-d);
  background: var(--green-tint);
  color: var(--green-dd);
}
.choice-pill.danger.on {
  border-color: var(--red-orange-d);
  background: var(--red-soft);
  color: var(--red-orange-dd);
}
.choice-pill-input {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.choice-box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  border: 1.5px solid var(--line-strong);
  background: var(--white);
  color: var(--text-on-primary);
  flex-shrink: 0;
  transition: background-color .15s ease, border-color .15s ease;
}
.choice-pill.on .choice-box {
  background: var(--green-d);
  border-color: var(--green-d);
}
.choice-pill.danger.on .choice-box {
  background: var(--red-orange-d);
  border-color: var(--red-orange-d);
}
.choice-pill-input:focus-visible + .choice-box {
  outline: 2px solid var(--green-d);
  outline-offset: 2px;
}
.choice-text {
  line-height: 1.3;
  white-space: nowrap;
}

.member { display: grid; gap: 10px; border: 1px solid var(--line); border-radius: 14px; padding: 12px; }
.member .pl-btn { justify-self: start; }
.field-grid { display: grid; gap: 12px; }
@media (min-width: 641px) {
  .member { grid-template-columns: 1fr 1fr 2fr auto; align-items: center; }
  .field-grid { grid-template-columns: 1fr 1fr; }
  .field-grid.three { grid-template-columns: 1fr 1fr 1fr; }
}
.protein-grid { display: grid; gap: 8px; }
.protein-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; min-height: 46px; padding: 8px 12px; border: 1px solid var(--line); border-radius: var(--r-ctl); background: var(--surface-tint); }
.sm-select { width: auto; min-width: 145px; padding: 6px 10px; min-height: 44px; }
.phone-link-card {
  border-color: var(--red-orange);
  border-left: 4px solid var(--red-orange-d);
  background: var(--orange-soft);
}
.zalo-btn { background: var(--pay-zalo); border-color: var(--pay-zalo); color: var(--text-on-primary); }
.zalo-btn:hover:not(:disabled) { background: var(--pay-zalo-d); border-color: var(--pay-zalo-d); }
.link-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; min-width: 0; }
.link-row .pl-input { flex: 1; min-width: 140px; }
@media (max-width: 560px) {
  .link-row .pl-btn { width: 100%; min-height: 44px; justify-content: center; }
}
</style>
