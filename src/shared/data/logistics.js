// Phương án logistics hiện tại MOVA Fresh: origin luôn nhà máy đối tác
// KCN Hiệp Phước. A/B giao trực tiếp không kho/cross-dock/hub; C qua điểm
// gom Quận 7 (mốc trung gian); D kho trung chuyển/cross-dock khi đủ điều kiện.
// Số liệu tham khảo cho phương án vận hành, không phải báo giá hay phí thu
// từ khách. Các giả định cần được xác nhận bằng báo giá và chuyến chạy thử.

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
 * Phí giao hàng tính theo khoảng cách đã đo từ pickup/origin nhà máy đối
 * tác KCN Hiệp Phước (hoặc báo giá hãng) tới địa chỉ khách. Tên quận/phường
 * chỉ là ví dụ minh họa, không dùng tên quận để tính phí.
 */
export const FEE_ZONES = [
  { id: 1, maxKm: 3, feeVnd: 15000, examples: 'Quanh nhà máy đối tác KCN Hiệp Phước' },
  { id: 2, maxKm: 7, feeVnd: 25000, examples: 'Bình Thạnh, Gò Vấp, Quận 12 giáp ranh' },
  { id: 3, maxKm: 12, feeVnd: 35000, examples: 'Quận 1, Thảo Điền, Tân Phú, Tân Bình' },
  { id: 4, maxKm: Infinity, feeVnd: 50000, examples: 'Phú Mỹ Hưng (Quận 7 xa), Bình Tân xa' }
];

export const FEE_REFERENCE_NOTE =
  'Giá tham khảo theo bảng giá niêm yết của app, chốt sau khi test-book';

/** Tra cứu tham khảo theo cự ly đường đã đo, không suy đoán từ địa chỉ. */
export function feeZoneForRoadDistance(km) {
  if (typeof km !== 'number' || !Number.isFinite(km) || km < 0) return null;
  return FEE_ZONES.find((zone) => km <= zone.maxKm) || null;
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
 * A/B không qua kho/cross-dock/hub nên tiền thuê kho 0đ; nhân sự chia đơn
 * vẫn tính riêng. C chỉ điểm gom Quận 7; D mới kho trung chuyển.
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
    hubRentNote: '0đ — giao trực tiếp từ KCN Hiệp Phước, không qua kho/cross-dock/hub',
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
    hubRentNote: '0đ — giao trực tiếp từ KCN Hiệp Phước, không qua kho/cross-dock/hub',
    lastMileVnd: 20000,
    lastMileNote: 'App đa điểm',
    packagingVnd: STANDARD_ORDER.packagingVnd
  },
  {
    id: 'C',
    name: 'C — Khuyến nghị',
    customersPerTripLabel: '41–80 khách/chuyến',
    customersPerTripMin: 41,
    customersPerTripMax: 80,
    repCustomersPerTrip: 67,
    tripsPerWeek: 3,
    longHaulVnd: 38400,
    longHaulNote: 'Ghép lạnh 3.200đ/kg × 12kg',
    hubRentVnd: 5200,
    hubRentNote: 'Điểm gom Quận 7 (mốc trung gian): 4,5tr/tháng ÷ ~870 đơn/tháng',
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
    hubRentNote: 'Kho trung chuyển/cross-dock khi đủ ngưỡng ổn định: ~9tr/tháng ÷ ~2.598 đơn/tháng',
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
  if (!Number.isInteger(v) || v <= 0) return null;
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

/** Mốc vận hành hiện tại: origin Hiệp Phước; C điểm gom Q7; D kho trung chuyển. */
export const HUBS = [
  {
    id: 'hiep_phuoc_origin',
    name: 'Nhà máy đối tác KCN Hiệp Phước (điểm lấy hàng/origin)',
    area: 'KCN Hiệp Phước',
    tempC: '0–4°C',
    size: '—',
    mode: 'Origin của mọi phương án A/B/C/D; A/B giao trực tiếp từ đây, không qua kho/cross-dock/hub',
    status: 'main'
  },
  {
    id: 'collection_q7',
    name: 'Điểm gom Quận 7 (phương án C)',
    area: 'Quận 7',
    tempC: '0–4°C',
    size: '~3–5m³',
    mode: 'Chỉ là mốc trung gian khi phương án C được chọn và có vận hành/sự kiện thật; không phải kho của A/B',
    status: 'collection'
  },
  {
    id: 'crossdock_d',
    name: 'Kho trung chuyển/cross-dock (phương án D)',
    area: 'Theo quyết định vận hành',
    tempC: '0–4°C',
    size: '~5–10m³',
    mode: 'Chỉ khi vượt ngưỡng cao ổn định và có quyết định; hệ thống không tự thuê kho. An Phú/Cát Lái không phải mốc kho của phương án B hiện tại',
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
    title: 'Nấc C/D — điểm gom/kho trung chuyển lạnh 0–4°C (chỉ khi vận hành thật)',
    windows: [
      { label: 'Sáng', time: '06h30–08h30', note: 'Hộ đi làm — tủ lạnh nhà khách tiếp quản từ ~07h00' },
      { label: 'Ngày', time: '09h00–16h00', note: 'Lấy hàng theo đợt ~09h00, ~11h00, ~14h00; mỗi tuyến xong trong 1–2 giờ sau khi lấy hàng' }
    ],
    note: 'Khung tối phụ thuộc hub thực sự duy trì 0–4°C, thời gian giao và kiểm soát nhiệt độ chặng cuối; cần xác minh bằng logger và chuyến chạy thử.'
  }
};

/** Trục thời gian vận hành từ origin KCN Hiệp Phước. */
export const MASTER_TIMELINE = [
  { time: '08h00 D-2', step: 'Chốt lô giao — nhà máy đối tác KCN Hiệp Phước sơ chế, làm lạnh 0–4°C, đóng gói, dán nhãn theo khách' },
  { time: 'Trước giờ giao', step: 'Kiểm đếm, đọc logger, tách thùng lệch 0–4°C tại nhà máy đối tác KCN Hiệp Phước' },
  { time: 'A/B', step: 'Giao trực tiếp từ nhà máy đối tác KCN Hiệp Phước tới khách/điểm nhận tập trung hoặc qua hãng vận chuyển — không qua kho/cross-dock/hub' },
  { time: 'C', step: 'Qua điểm gom Quận 7 như mốc trung gian rồi giao chặng cuối, chỉ khi có vận hành thật' },
  { time: 'D', step: 'Qua kho trung chuyển/cross-dock trong ngày, chỉ khi đủ ngưỡng ổn định và có quyết định' },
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
  'A/B giao trực tiếp từ nhà máy đối tác KCN Hiệp Phước, không qua kho/cross-dock/hub; tiền thuê kho 0đ, nhân sự chia đơn tính riêng.',
  'Chi phí chưa có báo giá thì ghi "chưa có báo giá — hỏi khi gọi", không bao giờ ghi 0đ.',
  'Khung tối 17h30–19h30 ở nấc A/B chỉ là ngoại lệ có điều kiện (đủ 3 điều kiện mới mở).',
  'Phí giao tính theo khoảng cách đã đo từ pickup/origin KCN Hiệp Phước hoặc báo giá hãng tới địa chỉ khách, không tính theo tên quận.',
  'Kho/điểm gom chỉ là mốc trung gian khi phương án C/D được chọn và có sự kiện thật; không tồn hàng qua đêm, cross-dock trong ngày.'
];
