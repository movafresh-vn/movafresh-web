import { ref } from 'vue';
import vi from './locales/vi';
import en from './locales/en';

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

export const dishName = (dish) => localizedField(dish, 'name');
export const dishDesc = (dish) => localizedField(dish, 'terroir_story') || localizedField(dish, 'description');
export const sauceDisplayName = (sauce) => localizedField(sauce, 'name');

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
    sauceDisplayName,
    setRouteTitleKey
  };
}

// Initial browser sync (non-blocking)
if (typeof document !== 'undefined') {
  syncDocumentMeta(currentRouteTitleKey.value);
}
