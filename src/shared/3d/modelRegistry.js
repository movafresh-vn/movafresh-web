/**
 * Bản đồ slot mô hình 3D (.glb) chuẩn cho trang chủ Storytelling.
 * - Khi chưa đặt file .glb thật trong public/models/, giữ `url: null` (hoặc `enabled: false`)
 *   để hệ thống tự dựng hình khối Three.js PBR procedural mà không gây lỗi 404.
 * - Khi có file .glb thật, thả vào public/models/ và bật `enabled: true`:
 *   sceneCore.loadGlbOrFallback() sẽ tự động tải, căn giữa bounding box và chuẩn hóa tỉ lệ.
 */
export const MODEL_SLOTS = {
  heroPlatter: {
    slot: 'heroPlatter',
    path: '/models/hero-mam-com.glb',
    url: null,
    enabled: false,
    targetSize: 3.4,
    label: 'Mâm cơm 5 món Hero'
  },
  fiveDishTray: {
    slot: 'fiveDishTray',
    path: '/models/mam-ngu-vi.glb',
    url: null,
    enabled: false,
    targetSize: 4.2,
    label: 'Mâm Ngũ Vị 5 món'
  },
  movaThermalBox: {
    slot: 'movaThermalBox',
    path: '/models/mova-box.glb',
    url: null,
    enabled: false,
    targetSize: 2.8,
    label: 'Thùng bảo ôn Mova Fresh'
  },
  highlandTerrain: {
    slot: 'highlandTerrain',
    path: '/models/daklak-terrain.glb',
    url: null,
    enabled: false,
    targetSize: 5.4,
    label: 'Địa hình Đắk Lắk – TP.HCM'
  }
};

/** Trả về đường dẫn .glb kích hoạt (hoặc null để dựng procedural). */
export function resolveModelSlotUrl(slotKey, overrideUrl = null) {
  if (overrideUrl) return overrideUrl;
  const entry = MODEL_SLOTS[slotKey];
  if (!entry) return null;
  if (entry.enabled && entry.path) return entry.path;
  return entry.url || null;
}
