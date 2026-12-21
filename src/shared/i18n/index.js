import { ref } from 'vue';
import vi from './locales/vi';
import en from './locales/en';
import {
  EN_DISHES,
  EN_REGIONS,
  EN_SAUCES,
  EN_SKUS,
  EN_STAPLES,
  DISH_BY_NORM_NAME,
  SAUCE_BY_NORM_NAME,
  SKU_BY_NORM_NAME,
  normalizeCatalogText
} from './locales/en/catalog';

export const LOCALE_STORAGE_KEY = 'movafresh_locale';
export const SUPPORTED_LOCALES = ['vi', 'en'];
const MESSAGES = { vi, en };

const VN_TZ_OFFSET_MS = 7 * 3600 * 1000;
const pad2 = (n) => String(n).padStart(2, '0');

function normalizeLocale(lang) {
  return lang === 'en' ? 'en' : 'vi';
}

export function readStoredLocale() {
  try {
    if (typeof location !== 'undefined' && /\/ops\.html(?:$|[?#])/.test(location.pathname)) {
      return 'vi';
    }
    if (typeof location !== 'undefined' && location.search) {
      const langParam = new URLSearchParams(location.search).get('lang')?.trim().toLowerCase();
      if (langParam === 'en' || langParam === 'vi') {
        return langParam;
      }
    }
    const ls = typeof globalThis !== 'undefined' ? globalThis.localStorage : null;
    if (!ls) return 'vi';
    const saved = ls.getItem(LOCALE_STORAGE_KEY);
    return saved === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
}

function persistLocale(lang) {
  try {
    const ls = typeof globalThis !== 'undefined' ? globalThis.localStorage : null;
    if (ls) ls.setItem(LOCALE_STORAGE_KEY, lang);
  } catch {
    // Zalo Mini App / Private browsing may block storage
  }
}

export const locale = ref(readStoredLocale());
const currentRouteTitleKey = ref('home');

function lookupPath(dict, key) {
  if (!dict || !key) return undefined;
  const parts = String(key).split('.');
  let cur = dict;
  for (const part of parts) {
    if (cur == null || typeof cur !== 'object' || !(part in cur)) return undefined;
    cur = cur[part];
  }
  return cur;
}

function interpolate(str, params) {
  if (typeof str !== 'string' || !params || typeof params !== 'object') return str;
  return str.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, k) => (Object.hasOwn(params, k) && params[k] != null ? String(params[k]) : full));
}

export function t(key, params) {
  const curDict = MESSAGES[locale.value] || MESSAGES.vi;
  let val = lookupPath(curDict, key);
  if (val === undefined) val = lookupPath(MESSAGES.vi, key);
  if (val === undefined) {
    if (params && typeof params.fallback === 'string') return interpolate(params.fallback, params);
    return String(key).includes('.') ? '' : String(key);
  }
  if (typeof val === 'function') return val(params);
  if (typeof val === 'string') return interpolate(val, params);
  return val;
}

export function syncDocumentMeta(titleKey = currentRouteTitleKey.value) {
  if (typeof document === 'undefined') return;
  if (document.documentElement) {
    document.documentElement.lang = locale.value;
  }
  const key = titleKey || 'home';
  const translated = t(`meta.titles.${key}`);
  if (translated) document.title = translated;
}

export function setRouteTitleKey(titleKey) {
  currentRouteTitleKey.value = titleKey || 'home';
  syncDocumentMeta(currentRouteTitleKey.value);
}

export function setLocale(lang) {
  const next = normalizeLocale(lang);
  locale.value = next;
  persistLocale(next);
  syncDocumentMeta(currentRouteTitleKey.value);
  return next;
}

export function toggleLocale() {
  return setLocale(locale.value === 'vi' ? 'en' : 'vi');
}

const nfVi = new Intl.NumberFormat('vi-VN');
const nfEn = new Intl.NumberFormat('en-US');

export function formatMoney(n) {
  const rounded = Math.round(Number(n) || 0);
  return locale.value === 'en' ? `${nfEn.format(rounded)}₫` : `${nfVi.format(rounded)}đ`;
}

function toVnParts(input) {
  if (!input) return null;
  let d;
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, day] = input.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, day, 12, 0, 0));
    return { y, m, d: day, h: 0, min: 0, dow: dt.getUTCDay() };
  }
  d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  const v = new Date(d.getTime() + VN_TZ_OFFSET_MS);
  return {
    y: v.getUTCFullYear(),
    m: v.getUTCMonth() + 1,
    d: v.getUTCDate(),
    h: v.getUTCHours(),
    min: v.getUTCMinutes(),
    dow: v.getUTCDay()
  };
}

export function formatDate(input) {
  const p = toVnParts(input);
  if (!p) return '';
  return `${pad2(p.d)}/${pad2(p.m)}/${p.y}`;
}

export function formatWeekdayDate(input) {
  const p = toVnParts(input);
  if (!p) return '';
  const weekdays = t('domain.weekdaysFull');
  const wd = Array.isArray(weekdays) ? weekdays[p.dow] : '';
  const dmy = `${pad2(p.d)}/${pad2(p.m)}/${p.y}`;
  return locale.value === 'en' ? `${wd.slice(0, 3)}, ${dmy}` : `${wd} ${dmy}`;
}

export function formatShortWeekday(dowOrDate) {
  const list = t('domain.weekdaysShort');
  if (!Array.isArray(list)) return '';
  let idx = dowOrDate;
  if (typeof dowOrDate !== 'number' || !Number.isInteger(dowOrDate)) {
    const p = toVnParts(dowOrDate);
    idx = p ? p.dow : -1;
  }
  return list[idx] || '';
}

export function formatDeadline(input) {
  const p = toVnParts(input);
  if (!p) return '';
  const weekdays = t('domain.weekdaysFull');
  const wd = Array.isArray(weekdays) ? weekdays[p.dow] : '';
  const hm = `${pad2(p.h)}:${pad2(p.min)}`;
  const dmy = `${pad2(p.d)}/${pad2(p.m)}/${p.y}`;
  return locale.value === 'en' ? `${hm} ${wd.slice(0, 3)}, ${dmy}` : `${hm} ${wd} ${dmy}`;
}

function resolveDishId(dish) {
  if (!dish || typeof dish !== 'object') return '';
  const direct = dish.dish_id || dish.id || dish.slug || '';
  if (direct && EN_DISHES[direct]) return direct;
  const rawName = dish.name || '';
  return rawName ? (DISH_BY_NORM_NAME.get(normalizeCatalogText(rawName)) || '') : '';
}

function resolveSauceCode(sauce) {
  if (!sauce) return '';
  if (typeof sauce === 'string') {
    if (EN_SAUCES[sauce]) return sauce;
    return SAUCE_BY_NORM_NAME.get(normalizeCatalogText(sauce)) || '';
  }
  if (typeof sauce !== 'object') return '';
  const code = sauce.sauce_code || sauce.code || sauce.id || sauce.sauce || '';
  if (code && EN_SAUCES[code]) return code;
  const rawName = sauce.sauce_name || sauce.name || '';
  return rawName ? (SAUCE_BY_NORM_NAME.get(normalizeCatalogText(rawName)) || '') : '';
}

function resolveSkuCode(item) {
  if (!item) return '';
  if (typeof item === 'string') {
    if (EN_SKUS[item]) return item;
    return SKU_BY_NORM_NAME.get(normalizeCatalogText(item)) || '';
  }
  if (typeof item !== 'object') return '';
  const code = item.sku || item.id || '';
  if (code && EN_SKUS[code]) return code;
  const rawName = item.name || '';
  return rawName ? (SKU_BY_NORM_NAME.get(normalizeCatalogText(rawName)) || '') : '';
}

export function localizedField(obj, field = 'name') {
  if (!obj || typeof obj !== 'object') return '';
  if (locale.value === 'en') {
    const camel = `${field}En`;
    const snake = `${field}_en`;
    const enVal = obj[snake] || obj[camel];
    if (typeof enVal === 'string' && enVal.trim()) return enVal.trim();
  }
  const base = obj[field];
  return typeof base === 'string' ? base : '';
}

export function dishName(dish) {
  if (typeof dish === 'string') {
    if (locale.value === 'en') {
      const id = EN_DISHES[dish] ? dish : DISH_BY_NORM_NAME.get(normalizeCatalogText(dish));
      if (id && EN_DISHES[id]?.name) return EN_DISHES[id].name;
    }
    return dish;
  }
  if (!dish || typeof dish !== 'object') return '';
  if (locale.value === 'en') {
    const apiEn = dish.name_en || dish.nameEn;
    if (typeof apiEn === 'string' && apiEn.trim()) return apiEn.trim();
    const id = resolveDishId(dish);
    if (id && EN_DISHES[id]?.name) return EN_DISHES[id].name;
  }
  return typeof dish.name === 'string' ? dish.name : '';
}

export function regionName(regionOrDish) {
  if (!regionOrDish) return '';
  if (typeof regionOrDish === 'object') {
    if (locale.value === 'en') {
      const apiEn = regionOrDish.terroir_region_en || regionOrDish.terroir_regionEn;
      if (typeof apiEn === 'string' && apiEn.trim()) return apiEn.trim();
      const id = resolveDishId(regionOrDish);
      if (id && EN_DISHES[id]?.terroir_region && !regionOrDish.terroir_region_en) {
        // Respect region lookup if raw terroir_region matches a known map or use catalog entry
        const mappedRaw = EN_REGIONS[regionOrDish.terroir_region];
        return mappedRaw || EN_DISHES[id].terroir_region;
      }
    }
    const raw = regionOrDish.terroir_region || '';
    if (locale.value !== 'en') return raw;
    return regionName(raw);
  }
  const raw = String(regionOrDish);
  if (locale.value !== 'en') return raw;
  if (EN_REGIONS[raw]) return EN_REGIONS[raw];
  const norm = normalizeCatalogText(raw);
  for (const [k, v] of Object.entries(EN_REGIONS)) {
    if (normalizeCatalogText(k) === norm) return v;
  }
  let replaced = raw;
  for (const [k, v] of Object.entries(EN_REGIONS)) {
    if (replaced.includes(k)) replaced = replaced.replaceAll(k, v);
  }
  return replaced;
}

export function dishProvenance(dish) {
  if (!dish || typeof dish !== 'object') return '';
  if (locale.value === 'en') {
    const apiEn = dish.terroir_story_en || dish.terroir_storyEn || dish.description_en || dish.descriptionEn;
    if (typeof apiEn === 'string' && apiEn.trim()) return apiEn.trim();
    const id = resolveDishId(dish);
    if (id && EN_DISHES[id]?.terroir_story) return EN_DISHES[id].terroir_story;
  }
  return dish.terroir_story || dish.description || '';
}

export const dishDesc = dishProvenance;

export function dishChefTip(dish) {
  if (!dish || typeof dish !== 'object') return '';
  if (locale.value === 'en') {
    const apiEn = dish.chef_note_en || dish.chef_noteEn;
    if (typeof apiEn === 'string' && apiEn.trim()) return apiEn.trim();
    const id = resolveDishId(dish);
    if (id && EN_DISHES[id]?.chef_note) return EN_DISHES[id].chef_note;
  }
  return dish.chef_note || '';
}

export function dishPrepDetail(dish) {
  if (!dish || typeof dish !== 'object') return '';
  if (locale.value === 'en') {
    const apiEn = dish.portion_specs?.size_detail_en || dish.size_detail_en || dish.spec_en;
    if (typeof apiEn === 'string' && apiEn.trim()) return apiEn.trim();
    const id = resolveDishId(dish);
    if (id && EN_DISHES[id]?.size_detail) return EN_DISHES[id].size_detail;
  }
  return dish.portion_specs?.size_detail || dish.spec || '';
}

export function dishSteps(dish, fallbackRecipeSteps = []) {
  const viSteps = Array.isArray(fallbackRecipeSteps) && fallbackRecipeSteps.length
    ? fallbackRecipeSteps
    : (Array.isArray(dish?.cooking_steps) ? dish.cooking_steps : []);
  if (locale.value !== 'en') return viSteps;
  if (Array.isArray(dish?.cooking_steps_en) && dish.cooking_steps_en.length) {
    return dish.cooking_steps_en;
  }
  const id = resolveDishId(dish);
  if (id && Array.isArray(EN_DISHES[id]?.steps) && EN_DISHES[id].steps.length) {
    return EN_DISHES[id].steps;
  }
  return viSteps;
}

export function sauceDisplayName(sauce) {
  if (!sauce) return '';
  if (typeof sauce === 'string') {
    if (locale.value === 'en') {
      const code = resolveSauceCode(sauce);
      if (code && EN_SAUCES[code]?.name) return EN_SAUCES[code].name;
    }
    return sauce;
  }
  if (typeof sauce !== 'object') return '';
  if (locale.value === 'en') {
    const apiEn = sauce.sauce_name_en || sauce.sauceNameEn || sauce.name_en || sauce.nameEn;
    if (typeof apiEn === 'string' && apiEn.trim()) return apiEn.trim();
    const code = resolveSauceCode(sauce);
    if (code && EN_SAUCES[code]?.name) return EN_SAUCES[code].name;
  }
  return sauce.sauce_name || sauce.name || '';
}

export function sauceDesc(sauce) {
  if (!sauce) return '';
  if (locale.value === 'en') {
    if (typeof sauce === 'object') {
      const apiEn = sauce.desc_en || sauce.descEn;
      if (typeof apiEn === 'string' && apiEn.trim()) return apiEn.trim();
    }
    const code = resolveSauceCode(sauce);
    if (code && EN_SAUCES[code]?.desc) return EN_SAUCES[code].desc;
  }
  return typeof sauce === 'object' ? (sauce.desc || '') : '';
}

export function ingredientName(item, fallbackId = '') {
  const raw = typeof item === 'string' ? item : (item?.name || fallbackId || '');
  if (locale.value !== 'en') return raw;
  if (item && typeof item === 'object') {
    const apiEn = item.name_en || item.nameEn;
    if (typeof apiEn === 'string' && apiEn.trim()) return apiEn.trim();
  }
  const code = resolveSkuCode(item) || resolveSkuCode(fallbackId);
  if (code && EN_SKUS[code]?.name) return EN_SKUS[code].name;
  const directStaple = EN_STAPLES[raw];
  if (directStaple) return directStaple;
  return raw;
}

export function ingredientDesc(skuOrDish) {
  if (!skuOrDish) return '';
  if (typeof skuOrDish === 'object' && skuOrDish.portion_specs) {
    return dishPrepDetail(skuOrDish);
  }
  if (locale.value === 'en') {
    if (typeof skuOrDish === 'object') {
      const apiEn = skuOrDish.prep_en || skuOrDish.prepEn || skuOrDish.size_detail_en;
      if (typeof apiEn === 'string' && apiEn.trim()) return apiEn.trim();
    }
    const code = resolveSkuCode(skuOrDish);
    if (code && EN_SKUS[code]?.prep) return EN_SKUS[code].prep;
  }
  return typeof skuOrDish === 'object' ? (skuOrDish.prep || skuOrDish.size_detail || '') : '';
}

export function useI18n() {
  return {
    locale,
    t,
    setLocale,
    toggleLocale,
    formatMoney,
    formatDate,
    formatWeekdayDate,
    formatShortWeekday,
    formatDeadline,
    localizedField,
    dishName,
    dishDesc,
    dishProvenance,
    dishChefTip,
    dishPrepDetail,
    dishSteps,
    sauceDisplayName,
    sauceDesc,
    regionName,
    ingredientName,
    ingredientDesc,
    setRouteTitleKey
  };
}

// Initial browser sync (non-blocking)
if (typeof document !== 'undefined') {
  syncDocumentMeta(currentRouteTitleKey.value);
}
