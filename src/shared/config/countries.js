// Mã vùng điện thoại cho ô nhập số: mặc định Việt Nam (+84), ưu tiên các thị trường khách expat hay dùng (+81, +65, +82, +1).
// Chỉ phục vụ hiển thị bộ chọn; việc kiểm số hợp lệ nằm ở src/shared/domain/leads.js (libphonenumber-js).

import { locale } from '../i18n';

export const DEFAULT_DIAL = '84';
export const PRIORITY_DIALS = ['81', '65', '82', '1'];

/** iso: mã nước ISO 3166-1 alpha-2; dial: mã vùng không có dấu "+"; name/nameEn: tên hiển thị. */
const ALL = [
  { iso: 'VN', dial: '84', name: 'Việt Nam', nameEn: 'Vietnam' },
  { iso: 'JP', dial: '81', name: 'Nhật Bản', nameEn: 'Japan' },
  { iso: 'SG', dial: '65', name: 'Singapore', nameEn: 'Singapore' },
  { iso: 'KR', dial: '82', name: 'Hàn Quốc', nameEn: 'South Korea' },
  { iso: 'US', dial: '1', name: 'Hoa Kỳ / Canada', nameEn: 'US / Canada' },
  { iso: 'AU', dial: '61', name: 'Úc', nameEn: 'Australia' },
  { iso: 'CN', dial: '86', name: 'Trung Quốc', nameEn: 'China' },
  { iso: 'DE', dial: '49', name: 'Đức', nameEn: 'Germany' },
  { iso: 'FR', dial: '33', name: 'Pháp', nameEn: 'France' },
  { iso: 'GB', dial: '44', name: 'Anh', nameEn: 'United Kingdom' },
  { iso: 'HK', dial: '852', name: 'Hồng Kông', nameEn: 'Hong Kong' },
  { iso: 'MY', dial: '60', name: 'Malaysia', nameEn: 'Malaysia' },
  { iso: 'TH', dial: '66', name: 'Thái Lan', nameEn: 'Thailand' },
  { iso: 'TW', dial: '886', name: 'Đài Loan', nameEn: 'Taiwan' }
];

/** Danh sách cho bộ chọn: Việt Nam đầu, rồi các mã ưu tiên theo thứ tự, rồi phần còn lại theo tên. */
export const COUNTRIES = (() => {
  const first = ALL.find((c) => c.dial === DEFAULT_DIAL);
  const prio = PRIORITY_DIALS.map((d) => ALL.find((c) => c.dial === d)).filter(Boolean);
  const rest = ALL.filter((c) => c !== first && !prio.includes(c)).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  return [first, ...prio, ...rest];
})();

export const countryByDial = (dial) => COUNTRIES.find((c) => c.dial === String(dial).replace(/^\+/, '')) || null;

/** Nhãn một dòng trong bộ chọn, ví dụ "Nhật Bản (+81)" hoặc "Japan (+81)". */
export const countryLabel = (c) => `${locale.value === 'en' && c.nameEn ? c.nameEn : c.name} (+${c.dial})`;
