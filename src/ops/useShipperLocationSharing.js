// Chia sẻ vị trí của shipper khi đang giao (POST /shipper/location, ~10s/lần).
// Tách khỏi ShipperView.vue để file SFC giữ dưới 400 dòng (test w7LastMileCold).
// Mặc định TẮT. Chỉ gửi khi có tuyến đang giao (chưa xong); tự dừng khi tuyến
// xong, khi tắt công tắc, hoặc khi rời trang. Vị trí lấy từ
// navigator.geolocation của máy shipper — không bịa tọa độ.
import { computed, onBeforeUnmount, ref, watch } from 'vue';

/** GPS stale: đang chia sẻ mà hơn 3 phút chưa gửi được vị trí mới. */
export const LOCATION_STALE_MS = 3 * 60 * 1000;
export function isLocationStale(lastSentAtMs, nowMs, staleMs = LOCATION_STALE_MS) {
  if (!lastSentAtMs || !Number.isFinite(lastSentAtMs)) return false;
  return Number(nowMs) - lastSentAtMs > staleMs;
}
import { api } from '../shared/api';

export function useShipperLocationSharing({ data, ctx }) {
  const shareLocation = ref(false);
  const locationStatus = ref('');
  const locationError = ref('');
  const lastSentAt = ref('');
  const lastSentAtMs = ref(null);
  const nowMs = ref(Date.now());
  const staleTimer = setInterval(() => { nowMs.value = Date.now(); }, 30_000);
  const lastPos = ref(null);
  let watchId = null;
  let sendTimer = null;
  let sendingLocation = false;

  const activeRoute = computed(() => {
    const routes = (data.value && data.value.routes) || [];
    return routes.find((r) => r.status !== 'done' && (r.stops || []).some((s) => s.status === 'pending'))
      || routes.find((r) => r.status !== 'done')
      || null;
  });

  function stopSharing(note = '') {
    if (watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
    if (sendTimer !== null) {
      clearInterval(sendTimer);
      sendTimer = null;
    }
    if (shareLocation.value) shareLocation.value = false;
    if (note) locationStatus.value = note;
  }

  async function sendLocation() {
    const route = activeRoute.value;
    if (!route || !lastPos.value || sendingLocation) return;
    sendingLocation = true;
    try {
      await api.ops.shipper.postLocation(ctx.value, {
        routeId: route.id,
        lat: lastPos.value.lat,
        lng: lastPos.value.lng,
        accuracyM: lastPos.value.accuracy ?? null
      });
      lastSentAt.value = new Date().toLocaleTimeString('vi-VN');
      lastSentAtMs.value = Date.now();
      nowMs.value = lastSentAtMs.value;
      locationError.value = '';
      locationStatus.value = 'Đang chia sẻ vị trí với khách (cập nhật ~10 giây/lần).';
    } catch {
      locationError.value = 'Không gửi được vị trí lúc này — sẽ thử lại ở lần gửi sau.';
    } finally {
      sendingLocation = false;
    }
  }

  function startSharing() {
    locationError.value = '';
    if (!activeRoute.value) {
      locationStatus.value = 'Chưa có tuyến đang giao nên chưa chia sẻ vị trí.';
      shareLocation.value = false;
      return;
    }
    if (!('geolocation' in navigator)) {
      locationError.value = 'Thiết bị này không hỗ trợ chia sẻ vị trí.';
      shareLocation.value = false;
      return;
    }
    locationStatus.value = 'Đang chờ vị trí từ thiết bị…';
    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        lastPos.value = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy ?? null };
        void sendLocation();
      },
      (err) => {
        if (err && err.code === 1) {
          locationError.value = 'Trình duyệt đã chặn quyền vị trí. Bật quyền vị trí cho trang này trong cài đặt trình duyệt rồi bật lại công tắc.';
        } else {
          locationError.value = 'Không lấy được vị trí lúc này — kiểm tra GPS rồi bật lại công tắc.';
        }
        stopSharing();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    sendTimer = setInterval(() => { void sendLocation(); }, 10_000);
  }

  watch(shareLocation, (on) => {
    if (on) startSharing();
    else stopSharing('Đã dừng chia sẻ vị trí.');
  });
  const locationStale = computed(() => shareLocation.value && isLocationStale(lastSentAtMs.value, nowMs.value));
  onBeforeUnmount(() => { clearInterval(staleTimer); stopSharing(); });

  return { shareLocation, locationStatus, locationError, lastSentAt, lastSentAtMs, locationStale, activeRoute, stopSharing };
}
