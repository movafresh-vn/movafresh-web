<template>
  <div class="tracking-map">
    <!-- Chỉ vẽ khi API trả tọa độ thật; thiếu tọa độ thì hiện text, không vẽ tuyến giả. -->
    <div v-if="hasMap" ref="mapEl" class="map" role="img" :aria-label="mapAria" />
    <p v-else class="pl-note map-note" data-testid="tracking-map-fallback">{{ t('account.tracking.mapFallback') }}</p>
    <p v-if="mode === 'long-haul' && points.canDrawLongHaul" class="pl-note map-note">
      {{ t('account.tracking.map.longHaulNote') }}<template v-if="departedAt"> {{ t('account.tracking.map.longHaulDepartedAt', { time: departedAt }) }}</template>
    </p>
    <p v-else-if="mode === 'last-mile' && hasMap" class="pl-note map-note">
      {{ osrmUsed ? t('account.tracking.map.lastMileOsrmNote') : t('account.tracking.map.lastMileNote') }}
    </p>
    <p v-if="mode === 'last-mile' && !tracking.shipper_location" class="pl-note map-note" data-testid="tracking-map-waiting-gps">
      Đang chờ vị trí shipper — hãng chưa gửi GPS, bản đồ sẽ hiện điểm shipper khi có vị trí thật.
    </p>
    <p v-if="mode === 'last-mile' && !points.customer" class="pl-note map-note">
      {{ t('account.tracking.map.noCustomerCoords') }}
    </p>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useI18n } from '../../shared/i18n';
import { fetchOsrmRoute, trackingMapPoints } from '../../shared/api/adapters/tracking';
import { fmtDeadline } from '../../shared/utils/time';

const { t } = useI18n();

const props = defineProps({
  tracking: { type: Object, required: true }
});

// Tọa độ nhà máy/điểm gom CHỈ lấy từ locations của API (KCN Hiệp Phước /
// điểm gom Quận 7 khi backend cấu hình). Không còn tọa độ/nhãn cứng cũ:
// lat/lng null thì không vẽ tuyến/bản đồ giả, hiện timeline/text fallback.
const points = computed(() => trackingMapPoints(props.tracking));

const mode = computed(() => {
  const s = props.tracking.order_state;
  const auto = props.tracking.auto_dispatch?.status;
  if (s === 'DELIVERING' || props.tracking.shipper_location
    || ['booked', 'shipper_assigned', 'picking_up', 'picked_up', 'delivering'].includes(auto)) return 'last-mile';
  if (s === 'IN_TRANSIT' || s === 'CROSS_DOCK') return 'long-haul';
  return 'none';
});

const hasMap = computed(() => (mode.value === 'long-haul'
  ? points.value.canDrawLongHaul
  : mode.value === 'last-mile' && points.value.canDrawLastMile));

// Giờ xuất bến thực tế từ bước in_transit / sự kiện factory_departed.
const departedAt = computed(() => {
  const event = (props.tracking.substeps || []).find((x) => x.type === 'factory_departed' && x.at);
  const step = (props.tracking.steps || []).find((x) => x.key === 'in_transit');
  const at = (event && event.at) || (step && step.at);
  if (!at) return null;
  const d = new Date(at);
  return Number.isNaN(d.getTime()) ? null : fmtDeadline(d);
});

const factoryLabel = computed(() => props.tracking.locations?.factory?.name || t('account.tracking.map.factoryLabel'));
const collectionLabel = computed(() => props.tracking.locations?.collection_point?.name || t('account.tracking.map.hubLabel'));
const mapAria = computed(() => (mode.value === 'long-haul'
  ? `${factoryLabel.value} → ${collectionLabel.value}`
  : t('account.tracking.map.hubLabel')));

const mapEl = ref(null);
const osrmUsed = ref(false);
let map = null;
let layers = null;

function dotIcon(cls, label) {
  const safe = String(label || '').replace(/[<>"']/g, '');
  return L.divIcon({
    className: 'tracking-dot-wrap',
    html: `<span class="tracking-dot ${cls}" title="${safe}"></span>`,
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
  const p = points.value;
  if (mode.value === 'long-haul') {
    if (!p.canDrawLongHaul) return;
    const line = [p.factory, p.collectionPoint];
    L.polyline(line, { color: '#2e7d32', weight: 4, dashArray: '6 6' }).addTo(layers);
    L.marker(p.factory, { icon: dotIcon('factory', factoryLabel.value) })
      .addTo(layers).bindPopup(factoryLabel.value);
    L.marker(p.collectionPoint, { icon: dotIcon('hub', collectionLabel.value) })
      .addTo(layers).bindPopup(collectionLabel.value);
    map.fitBounds(L.latLngBounds(line).pad(0.15));
    return;
  }
  if (mode.value === 'last-mile') {
    const markers = [];
    if (p.collectionPoint) {
      L.marker(p.collectionPoint, { icon: dotIcon('hub', collectionLabel.value) })
        .addTo(layers).bindPopup(collectionLabel.value);
      markers.push(p.collectionPoint);
    }
    if (p.customer) {
      L.marker(p.customer, { icon: dotIcon('customer', t('account.tracking.map.customerLabel')) })
        .addTo(layers).bindPopup(t('account.tracking.map.customerLabel'));
      markers.push(p.customer);
    }
    if (p.shipper) {
      L.marker(p.shipper, { icon: dotIcon('shipper', t('account.tracking.map.shipperLabel')) })
        .addTo(layers).bindPopup(t('account.tracking.map.shipperLabel'));
      markers.push(p.shipper);
    }
    if (!markers.length) return;
    // Đường gợi ý điểm gom → shipper → điểm giao, chỉ giữa các điểm thật.
    const routePoints = [p.collectionPoint, p.shipper, p.customer].filter(Boolean);
    const distinct = routePoints.filter((pt, i) => routePoints.findIndex((q) => q[0] === pt[0] && q[1] === pt[1]) === i);
    if (distinct.length >= 2) {
      const osrm = await fetchOsrmRoute(distinct);
      if (osrm && osrm.length >= 2) {
        osrmUsed.value = true;
        L.polyline(osrm, { color: '#1565c0', weight: 4 }).addTo(layers);
      } else {
        L.polyline(distinct, { color: '#1565c0', weight: 3, dashArray: '6 6' }).addTo(layers);
      }
    }
    map.fitBounds(L.latLngBounds(markers).pad(0.3));
  }
}

async function ensureMap() {
  if (typeof window === 'undefined' || !hasMap.value) return;
  await nextTick();
  if (!mapEl.value) return;
  if (!map) {
    map = L.map(mapEl.value, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    layers = L.layerGroup().addTo(map);
  }
  map.invalidateSize();
  await renderLayers();
}

onMounted(() => { void ensureMap(); });

watch(
  () => [props.tracking.order_state, props.tracking.shipper_location, props.tracking.stop,
    props.tracking.delivery_location, props.tracking.locations],
  async () => { await ensureMap(); },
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
.tracking-dot-wrap { background: transparent; border: 0; }
.tracking-dot { display: block; width: 18px; height: 18px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 1px 4px rgb(0 0 0 / 0.35); }
.tracking-dot.factory { background: #2e7d32; }
.tracking-dot.hub { background: #ef6c00; }
.tracking-dot.shipper { background: #1565c0; }
.tracking-dot.customer { background: #c62828; }
</style>
