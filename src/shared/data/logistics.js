// Phương án logistics tối ưu tuyến Đắk Lắk → TP.HCM (MOVA Fresh).
// Nguồn duy nhất (single source of truth) cho cả web khách (phí giao hàng ở
// checkout) và Ops (bảng phương án). Mọi con số lấy từ phương án đã chốt
// 04/12/2026; không tự đặt giá. Số tiền chưa có báo giá thì ghi rõ
// "chưa có báo giá — hỏi khi gọi", không bao giờ ghi 0đ.
import { stripDistrictDiacritics } from '../domain/delivery';

/** Đơn chuẩn: 4 người × 5 bữa = 20 suất/tuần. Giá gói không đổi ở đây. */
export const STANDARD_ORDER = {
  pricePerWeekVnd: 798000,
  servingsPerWeek: 20,
  householdSize: 4,
  mealsPerWeek: 5,
  week1PromoVnd: 711000,
  pack4WeeksListVnd: 3880000,
  pack4WeeksPayVnd: 3105000,
  shippingWeightKg: 12,
  shippingWeightPerServingKg: 0.6,
  packagingVnd: 19500,
  packagingNote: '1 bộ thùng + gel (cần kiểm chứng trong chuyến chạy thử: nếu cần 2 bộ thì +19.500đ/đơn)',
  grossMarginRate: 0.28,
  grossMarginVnd: 223400
};

/**
 * Phí giao hàng tính theo CỰ LY ĐƯỜNG THỰC TẾ từ điểm chia đơn (chành Quận 12
 * ở nấc A/B, hub Thủ Đức ở nấc C/D) tới địa chỉ khách. Tên quận/phường dưới
 * đây chỉ là ví dụ minh họa, không dùng tên quận để tính phí.
 */
export const FEE_ZONES = [
  { id: 1, maxKm: 3, feeVnd: 15000, examples: 'Quanh điểm chia đơn ở Thủ Đức' },
  { id: 2, maxKm: 7, feeVnd: 25000, examples: 'Bình Thạnh, Gò Vấp, Quận 12 giáp ranh' },
  { id: 3, maxKm: 12, feeVnd: 35000, examples: 'Quận 1, Thảo Điền, Tân Phú, Tân Bình' },
  { id: 4, maxKm: Infinity, feeVnd: 50000, examples: 'Phú Mỹ Hưng (Quận 7 xa), Bình Tân xa' }
];

export const FEE_REFERENCE_NOTE =
  'Giá tham khảo theo bảng giá niêm yết của app, chốt sau khi test-book';

// Từ khóa phường/khu vực (xét trước quận): tên phường cụ thể thắng tên quận
// chung — ví dụ Thảo Điền thuộc TP. Thủ Đức nhưng tính Vùng 3, không phải Vùng 1.
const WARD_FEE_ZONES = [
  { zoneId: 3, keywords: ['thao dien'] },
  { zoneId: 4, keywords: ['phu my hung'] }
];

// Quận → vùng phí theo ví dụ minh họa của phương án. Quận không có trong
// bảng này thì KHÔNG đoán vùng — trả về null để hiển thị "chưa xác định".
// Regex quận có số dùng (?![0-9]) để "Quận 1" không khớp nhầm "Quận 12".
const DISTRICT_FEE_ZONES = [
  { zoneId: 1, patterns: [/thu\s*duc/] },
  { zoneId: 2, patterns: [/binh\s*thanh/, /go\s*vap/, /(?:^|[^a-z0-9])quan\s*12(?![0-9])/] },
  { zoneId: 3, patterns: [/(?:^|[^a-z0-9])quan\s*1(?![0-9])/, /tan\s*phu/, /tan\s*binh/] },
  { zoneId: 4, patterns: [/(?:^|[^a-z0-9])quan\s*7(?![0-9])/, /binh\s*tan/] }
];

/**
 * Tìm vùng phí giao từ địa chỉ (phường + số nhà/đường + quận). Dùng chung
 * bộ chuẩn hóa không dấu của domain/delivery.js (đã có từ 322903ee) nên
 * không viết lại logic tách quận. Trả về vùng phí hoặc null khi không
 * xác định được (không đoán, không trả 0đ).
 */
export function findFeeZoneForAddress({ street = '', ward = '', district = '' } = {}) {
  const text = stripDistrictDiacritics([ward, street, district].filter(Boolean).join(' '));
  if (!text) return null;
  for (const entry of WARD_FEE_ZONES) {
    if (entry.keywords.some((k) => text.includes(k))) {
      return FEE_ZONES.find((z) => z.id === entry.zoneId) || null;
    }
  }
  for (const entry of DISTRICT_FEE_ZONES) {
    if (entry.patterns.some((re) => re.test(text))) {
      return FEE_ZONES.find((z) => z.id === entry.zoneId) || null;
    }
  }
  return null;
}

/** Phí giao/đơn tuần theo địa chỉ, hoặc null khi chưa xác định được vùng. */
export function deliveryFeeForAddress(address) {
  const zone = findFeeZoneForAddress(address);
  return zone ? zone.feeVnd : null;
}

/** Nhân sự chia đơn tại điểm giao nhận: 450.000đ/ngày giao hàng. */
export const HANDLER_DAY_RATE_VND = 450000;

/** Làm tròn tới trăm đồng gần nhất (450.000/67 = 6.716 → 6.700; 450.000/120 = 3.750 → 3.800). */
export const handlerPerOrderVnd = (customersPerTrip) =>
  Math.round(HANDLER_DAY_RATE_VND / Math.max(1, customersPerTrip) / 100) * 100;

/**
 * Nấc quy mô theo KHÁCH/CHUYẾN (1 chuyến = 1 xe đêm + 1 ngày giao; mỗi khách
 * nhận 1 đơn/tuần). Tổng logistics/đơn = chặng dài + thuê kho + nhân sự chia
 * đơn + chặng cuối + đóng gói; đóng góp = biên gộp ví dụ 223.400đ − tổng.
 * Thuê kho 0đ ở A/B chỉ là tiền thuê kho (mượn kho chành cross-dock), không
 * phải tổng chi phí điểm chia đơn — nhân sự chia đơn tính riêng.
 */
export const TIERS = [
  {
    id: 'A',
    name: 'A — Thử nghiệm',
    customersPerTripLabel: '< 20 khách/chuyến',
    customersPerTripMin: 0,
    customersPerTripMax: 19,
    repCustomersPerTrip: 15,
    tripsPerWeek: 2,
    longHaulVnd: 21600,
    longHaulNote: 'Chành thường 1.800đ/kg × 12kg',
    hubRentVnd: 0,
    hubRentNote: '0đ * — chỉ tiền thuê kho; mượn kho chành cross-dock',
    lastMileVnd: 45000,
    lastMileNote: 'App gọi theo đơn',
    packagingVnd: STANDARD_ORDER.packagingVnd
  },
  {
    id: 'B',
    name: 'B',
    customersPerTripLabel: '20–40 khách/chuyến',
    customersPerTripMin: 20,
    customersPerTripMax: 40,
    repCustomersPerTrip: 25,
    tripsPerWeek: 3,
    longHaulVnd: 21600,
    longHaulNote: 'Chành thường 1.800đ/kg × 12kg',
    hubRentVnd: 0,
    hubRentNote: '0đ * — chỉ tiền thuê kho; mượn kho chành cross-dock',
    lastMileVnd: 20000,
    lastMileNote: 'App đa điểm',
    packagingVnd: STANDARD_ORDER.packagingVnd
  },
  {
    id: 'C',
    name: 'C — Khuyến nghị',
    customersPerTripLabel: '40–80 khách/chuyến',
    customersPerTripMin: 41,
    customersPerTripMax: 80,
    repCustomersPerTrip: 67,
    tripsPerWeek: 3,
    longHaulVnd: 38400,
    longHaulNote: 'Ghép lạnh 3.200đ/kg × 12kg',
    hubRentVnd: 5200,
    hubRentNote: '4,5tr/tháng ÷ ~870 đơn/tháng',
    lastMileVnd: 15000,
    lastMileNote: 'Shipper ca 6h',
    packagingVnd: STANDARD_ORDER.packagingVnd,
    recommended: true
  },
  {
    id: 'D',
    name: 'D',
    customersPerTripLabel: '> 80 khách/chuyến',
    customersPerTripMin: 81,
    customersPerTripMax: Infinity,
    repCustomersPerTrip: 120,
    tripsPerWeek: 5,
    longHaulVnd: 30000,
    longHaulNote: 'Ghép lạnh bulk 2.500đ/kg × 12kg',
    hubRentVnd: 3500,
    hubRentNote: 'Hub Thủ Đức mở rộng ~20m³ ≈ 9tr/tháng ÷ ~2.598 đơn/tháng',
    lastMileVnd: 12000,
    lastMileNote: 'Shipper ca 6h',
    packagingVnd: STANDARD_ORDER.packagingVnd
  }
];

/** Chi phí nhân sự chia đơn/đơn của một nấc (450.000đ ÷ khách/chuyến). */
export const tierHandlerVnd = (tier) => handlerPerOrderVnd(tier.repCustomersPerTrip);

/** Tổng logistics/đơn của một nấc (cộng 5 thành phần). */
export const tierTotalVnd = (tier) =>
  tier.longHaulVnd + tier.hubRentVnd + tierHandlerVnd(tier) + tier.lastMileVnd + tier.packagingVnd;

/** Đóng góp/đơn = biên gộp ví dụ − tổng logistics. */
export const tierContributionVnd = (tier) => STANDARD_ORDER.grossMarginVnd - tierTotalVnd(tier);

/** Tỷ lệ logistics trên giá đơn chuẩn 798.000đ (làm tròn 1 chữ số thập phân). */
export const tierSharePct = (tier) =>
  Math.round((tierTotalVnd(tier) / STANDARD_ORDER.pricePerWeekVnd) * 1000) / 10;

/** Nấc theo số khách/chuyến thực tế; null khi chưa nhập. */
export function tierForCustomersPerTrip(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return null;
  return TIERS.find((t) => v >= t.customersPerTripMin && v <= t.customersPerTripMax) || null;
}

/** Điểm hòa vốn thuê hub (chỉ tiền thuê kho): 81–139 đơn/tuần = 27–46 khách/chuyến ở 3 chuyến/tuần. */
export const HUB_BREAKEVEN = {
  ordersPerWeekMin: 81,
  ordersPerWeekMax: 139,
  customersPerTripMin: 27,
  customersPerTripMax: 46,
  tripsPerWeek: 3
};

/** Bao xe lạnh chỉ từ 250–300 khách/chuyến (3–3,6 tấn/chuyến, cần xe lạnh 3,5–5 tấn). */
export const CHARTER_THRESHOLD = { customersPerTripMin: 250, customersPerTripMax: 300 };

/** Điểm chia đơn: hub chính Thủ Đức; An Phú/Cát Lái chỉ là phương án tương lai (tạm hoãn). */
export const HUBS = [
  {
    id: 'thu_duc_bac',
    name: 'Hub Thủ Đức Bắc',
    area: 'QL13 – Phạm Văn Đồng – Linh Trung / Ngô Chí Quốc',
    tempC: '0–4°C',
    size: '~5–10m³',
    mode: 'Thuê theo pallet/m³, cross-dock trong ngày, không tồn qua đêm',
    status: 'main'
  },
  {
    id: 'an_phu_cat_lai',
    name: 'Hub An Phú / Cát Lái',
    area: 'An Phú / Thủ Thiêm / Cát Lái',
    tempC: '0–4°C',
    size: '~3–5m³',
    mode: 'Phương án tương lai (tạm hoãn) — khách cao cấp tạm gộp vào giá theo cự ly như khách thường',
    status: 'deferred'
  }
];

/** Khung giờ giao: nấc A/B mặc định 2 khung; khung tối chỉ là ngoại lệ có điều kiện. */
export const DELIVERY_WINDOWS = {
  ab: {
    title: 'Nấc A/B — 2 khung mặc định',
    windows: [
      { label: 'Sáng', time: '06h30–08h30', note: 'Hộ đi làm — tủ lạnh nhà khách tiếp quản từ ~07h00' },
      { label: 'Ngày', time: '09h00–16h00', note: 'Lấy hàng theo đợt ~09h00, ~11h00, ~14h00; mỗi tuyến xong trong 1–2 giờ sau khi lấy hàng' }
    ],
    eveningException: {
      label: 'Tối 17h30–19h30 — chỉ là ngoại lệ có trả phí',
      conditions: [
        'Logger trên 2–3 chuyến chạy thử chứng minh ≤ 4°C lúc lấy hàng buổi chiều và lúc tới khách',
        '2kg gel/thùng hoặc vách thùng 3,5–4cm + châm gel giữa trưa',
        'Chành đồng ý bàn giao buổi tối (phí ngoại lệ — chốt sau khi chạy thử)'
      ]
    }
  },
  cd: {
    title: 'Nấc C/D — hub lạnh 0–4°C',
    windows: [
      { label: 'Sáng', time: '06h30–08h30', note: 'Hộ đi làm — tủ lạnh nhà khách tiếp quản từ ~07h00' },
      { label: 'Ngày', time: '09h00–16h00', note: 'Lấy hàng theo đợt ~09h00, ~11h00, ~14h00; mỗi tuyến xong trong 1–2 giờ sau khi lấy hàng' }
    ],
    note: 'Hàng nằm trong phòng lạnh 0–4°C cả ngày nên khung tối không còn rủi ro về nhiệt — chỉ còn vấn đề nhân sự trực tới tối.'
  }
};

/** Trục thời gian vận hành (lặp lại mỗi ngày giao; giờ chốt sổ ~17h00 là giả định). */
export const MASTER_TIMELINE = [
  { time: '~17h00', step: 'Nhà máy chốt sổ (giả định) — sơ chế, làm lạnh 0–4°C, đóng gói, dán nhãn theo khách + theo quận' },
  { time: '17h00–19h30', step: 'Làm lạnh/đóng gói/xếp xe, gắn nhiệt kế log mỗi thùng' },
  { time: '19h30–20h00', step: 'Xe xuất phát Buôn Ma Thuột → QL14 → Chơn Thành → QL13' },
  { time: '23h30–23h45', step: 'Nghỉ bắt buộc 15 phút sau 4 giờ lái liên tục' },
  { time: '03h30–05h00', step: 'Xe tới hub Thủ Đức / chành Quận 12 — dỡ hàng, kiểm đếm, đọc logger, tách thùng lệch 0–4°C' },
  { time: '05h00–07h00', step: 'Cross-dock chia đơn theo quận (xe nặng đậu yên, dỡ xong trước 06h00; không tồn qua đêm)' },
  { time: '06h30–08h30', step: 'Khung sáng — giao trong 1–2 giờ sau khi lấy hàng' },
  { time: '09h00–16h00', step: 'Khung ngày — lấy hàng theo đợt, tối đa ~8 điểm/tuyến' }
];

/** Chặng cuối: app đa điểm và shipper tự thuê; GHN/GHTK/Viettel Post/J&T cấm dùng cho thịt tươi. */
export const LAST_MILE_OPTIONS = [
  { id: 'lalamove', name: 'Lalamove', detail: 'Tối đa 8 điểm/đơn; LalaNOW +5.000đ/điểm', note: 'Bảng phí đã cũ vài năm — test-book để chốt' },
  { id: 'ahamove', name: 'Ahamove Siêu tốc', detail: 'Tối đa 10 điểm giao/booking; +5.500đ/điểm', note: 'Bảng phí đã cũ vài năm — test-book để chốt' },
  { id: 'grabexpress', name: 'GrabExpress', detail: 'Đa điểm; +2.000đ/km mỗi điểm thêm', note: 'Bảng phí đã cũ vài năm — test-book để chốt' },
  { id: 'shift', name: 'Shipper ca 6h (tự thuê)', detail: '300.000–450.000đ/ca 6h', note: 'Tuyển qua Việc Làm Tốt / Chợ Tốt ("shipper cho shop online"); GHTK chỉ là kênh tuyển cộng tác viên theo ca, không phải đơn vị vận chuyển thịt tươi' },
  { id: 'regular', name: 'Shipper ruột theo đơn', detail: '30.000–40.000đ/đơn giao thành công', note: 'Tự thuê qua Việc Làm Tốt / Chợ Tốt; xe máy + thùng giữ nhiệt riêng' }
];

export const BANNED_CHANNELS = [
  { name: 'GHN / GHTK / Viettel Post / J&T', reason: 'Giao 6–24 giờ, không giữ 0–4°C — không dùng cho thịt tươi' }
];

/** 6 nguyên tắc cứng của phương án. */
export const HARD_RULES = [
  'Không giao chặng cuối khi thùng không có đá gel.',
  'Không ghi 0đ cho điểm chia đơn — 0đ ở nấc A/B chỉ là tiền thuê kho (mượn kho chành); nhân sự chia đơn tính riêng.',
  'Chi phí chưa có báo giá thì ghi "chưa có báo giá — hỏi khi gọi", không bao giờ ghi 0đ.',
  'Khung tối 17h30–19h30 ở nấc A/B chỉ là ngoại lệ có điều kiện (đủ 3 điều kiện mới mở).',
  'Phí giao tính theo cự ly đường thực tế từ điểm chia đơn tới địa chỉ khách, không tính theo tên quận.',
  'Không tồn hàng qua đêm tại hub — cross-dock trong ngày.'
];
