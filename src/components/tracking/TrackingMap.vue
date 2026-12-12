<template>
  <div class="tracking-map">
    <div ref="mapEl" class="map" role="img" :aria-label="mapAria" />
    <p v-if="mode === 'long-haul'" class="pl-note map-note">
      {{ t('account.tracking.map.longHaulNote') }}<template v-if="departedAt"> {{ t('account.tracking.map.longHaulDepartedAt', { time: departedAt }) }}</template>
    </p>
    <p v-else-if="mode === 'last-mile'" class="pl-note map-note">
      {{ osrmUsed ? t('account.tracking.map.lastMileOsrmNote') : t('account.tracking.map.lastMileNote') }}
    </p>
    <p v-if="mode === 'last-mile' && !tracking.shipper_location" class="pl-note map-note">
      {{ t('account.tracking.map.noLocationYet') }}
    </p>
    <p v-if="mode === 'last-mile' && !customerPoint" class="pl-note map-note">
      {{ t('account.tracking.map.noCustomerCoords') }}
    </p>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useI18n } from '../../shared/i18n';
import { fetchOsrmRoute } from '../../shared/api/adapters/tracking';
import { fmtDeadline } from '../../shared/utils/time';

const { t } = useI18n();

const props = defineProps({
  tracking: { type: Object, required: true }
});

// Tọa độ CỐ ĐỊNH của hai đầu chặng dài (nhà máy Buôn Ma Thuột, hub Thủ Đức).
// Tuyến là tóm tắt dọc QL14 qua Gia Nghĩa – Đồng Xoài rồi QL13, KHÔNG phải
// vị trí xe trực tiếp: xe chành không có GPS nên không có chấm xe live.
const FACTORY = [12.667, 108.05];
const HUB = [10.849, 106.78];
const LONG_HAUL_WAYPOINTS = [
  FACTORY,
  [11.984, 107.684], // Gia Nghĩa, Đắk Nông (QL14)
  [11.529, 106.898], // Đồng Xoài, Bình Phước (QL14)
  HUB
];

const mode = computed(() => {
  const s = props.tracking.order_state;
  if (s === 'IN_TRANSIT' || s === 'CROSS_DOCK') return 'long-haul';
  if (s === 'DELIVERING') return 'last-mile';
  return 'none';
});

// Giờ xuất bến thực tế từ bước in_transit (không ghi khung giờ chung).
const departedAt = computed(() => {
  const step = (props.tracking.steps || []).find((x) => x.key === 'in_transit');
  if (!step || !step.at) return null;
  const d = new Date(step.at);
  return Number.isNaN(d.getTime()) ? null : fmtDeadline(d);
});

const customerPoint = computed(() => {
  const loc = props.tracking.delivery_location;
  if (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) return [loc.lat, loc.lng];
  const stop = props.tracking.stop;
  if (stop && Number.isFinite(stop.lat) && Number.isFinite(stop.lng)) return [stop.lat, stop.lng];
  return null;
});

const mapAria = computed(() => (mode.value === 'long-haul'
  ? 'Bản đồ tuyến tóm tắt Buôn Ma Thuột đi Thủ Đức'
  : 'Bản đồ giao chặng cuối tại TP.HCM'));

const mapEl = ref(null);
const osrmUsed = ref(false);
let map = null;
let layers = null;

function dotIcon(cls, label) {
  return L.divIcon({
    className: 'tracking-dot-wrap',
    html: `<span class="tracking-dot ${cls}" title="${label}"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  });
}

function clearLayers() {
  if (layers) layers.clearLayers();
}

async function renderLayers() {
  if (!map || !layers) return;
  clearLayers();
  osrmUsed.value = false;
  if (mode.value === 'long-haul') {
    L.polyline(LONG_HAUL_WAYPOINTS, { color: '#2e7d32', weight: 4 }).addTo(layers);
    L.marker(FACTORY, { icon: dotIcon('factory', t('account.tracking.map.factoryLabel')) })
      .addTo(layers).bindPopup(t('account.tracking.map.factoryLabel'));
    L.marker(HUB, { icon: dotIcon('hub', t('account.tracking.map.hubLabel')) })
      .addTo(layers).bindPopup(t('account.tracking.map.hubLabel'));
    map.fitBounds(L.latLngBounds(LONG_HAUL_WAYPOINTS).pad(0.15));
    return;
  }
  if (mode.value === 'last-mile') {
    const shipper = props.tracking.shipper_location
      ? [props.tracking.shipper_location.lat, props.tracking.shipper_location.lng]
      : null;
    L.marker(HUB, { icon: dotIcon('hub', t('account.tracking.map.hubLabel')) })
      .addTo(layers).bindPopup(t('account.tracking.map.hubLabel'));
    if (customerPoint.value) {
      L.marker(customerPoint.value, { icon: dotIcon('customer', t('account.tracking.map.customerLabel')) })
        .addTo(layers).bindPopup(t('account.tracking.map.customerLabel'));
    }
    if (shipper) {
      L.marker(shipper, { icon: dotIcon('shipper', t('account.tracking.map.shipperLabel')) })
        .addTo(layers).bindPopup(t('account.tracking.map.shipperLabel'));
    }
    // Đường gợi ý hub → shipper → điểm giao (thẳng, hoặc đường bộ OSRM khi lấy được).
    const points = [HUB, ...(shipper ? [shipper] : []), ...(customerPoint.value ? [customerPoint.value] : [])];
    const distinct = points.filter((p, i) => points.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i);
    if (distinct.length >= 2) {
      // TEST-ONLY: thử OSRM demo, hỏng thì lặng lẽ dùng đường thẳng.
      const osrm = await fetchOsrmRoute(distinct);
      if (osrm && osrm.length >= 2) {
        osrmUsed.value = true;
        L.polyline(osrm, { color: '#1565c0', weight: 4 }).addTo(layers);
      } else {
        L.polyline(distinct, { color: '#1565c0', weight: 3, dashArray: '6 6' }).addTo(layers);
      }
    }
    map.fitBounds(L.latLngBounds(distinct).pad(0.3));
  }
}

onMounted(async () => {
  if (typeof window === 'undefined' || !mapEl.value || mode.value === 'none') return;
  // OpenStreetMap: miễn phí, không cần key — lựa chọn CHỈ ĐỂ TEST (xem ghi chú ở TrackingMap).
  map = L.map(mapEl.value, { scrollWheelZoom: false });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  layers = L.layerGroup().addTo(map);
  await nextTick();
  map.invalidateSize();
  await renderLayers();
});

watch(
  () => [props.tracking.order_state, props.tracking.shipper_location, props.tracking.stop, props.tracking.delivery_location],
  async () => { await renderLayers(); },
  { deep: true }
);

onBeforeUnmount(() => {
  if (map) {
    map.remove();
    map = null;
    layers = null;
  }
});
</script>

<style scoped>
.tracking-map { display: grid; gap: 8px; }
.map { height: 320px; width: 100%; border-radius: 14px; border: 1px solid var(--line); background: var(--line-2); z-index: 0; }
.map-note { margin: 0; }
</style>

<style>
/* Chấm bản đồ: divIcon tự vẽ, tránh lỗi icon mặc định của Leaflet khi đóng gói bằng Vite. */
.tracking-dot-wrap { background: transparent; border: 0; }
.tracking-dot { display: block; width: 18px; height: 18px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 1px 4px rgb(0 0 0 / 0.35); }
.tracking-dot.factory { background: #2e7d32; }
.tracking-dot.hub { background: #ef6c00; }
.tracking-dot.shipper { background: #1565c0; }
.tracking-dot.customer { background: #c62828; }
</style>
