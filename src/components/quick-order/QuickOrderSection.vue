<template>
  <section v-if="skus.length > 0" class="qo-section" data-testid="quick-order-section">
    <div class="qo-container">
      <div class="qo-header">
        <span class="qo-kicker">ĐẶT NHANH TRONG 3 CHẠM</span>
        <h2>Chọn Set chuẩn đầu bếp — Nhận mã VietQR ngay</h2>
        <p>Không cần khảo sát dài. Chọn set, xác nhận địa chỉ và thanh toán VietQR chỉ trong 30 giây.</p>
      </div>

      <div class="qo-cards">
        <article v-for="sku in skus" :key="sku.id" class="qo-card" data-testid="quick-sku-card">
          <span v-if="sku.badge_vi" class="qo-badge">{{ sku.badge_vi }}</span>
          <h3>{{ sku.name_vi }}</h3>
          <p class="qo-sub">{{ sku.subtitle_vi }}</p>
          <p class="qo-desc">{{ sku.description_vi }}</p>
          <div class="qo-meta">
            <span>{{ sku.people_count }} người · {{ sku.servings_count }} bữa</span>
            <b class="qo-price">{{ fmtVnd(sku.price_vnd) }}</b>
          </div>
          <button
            type="button"
            class="qo-cta"
            :data-testid="`quick-sku-select-${sku.code}`"
            @click="selectSku(sku)"
          >
            Chọn đặt nhanh
          </button>
        </article>
      </div>
    </div>

    <QuickOrderDrawer
      :sku="selectedSku"
      :initial-profile="profile"
      @close="selectedSku = null"
    />
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import QuickOrderDrawer from './QuickOrderDrawer.vue';
import { getPublicQuickSkus, trackFunnelStep } from '../../shared/api/quickOrderApi.js';
import { isZaloMiniApp } from '../../services/zaloMiniApp.js';
import { useMovaStore } from '../../stores/useMovaStore.js';

const skus = ref([]);
const selectedSku = ref(null);
const channel = isZaloMiniApp() ? 'zmp' : 'web';
const account = useMovaStore();

const profile = computed(() => ({
  name: account.profile?.display_name || account.authUser?.user_metadata?.full_name || '',
  phone: account.profile?.phone || '',
  address: account.profile?.address || ''
}));

function fmtVnd(v) {
  return `${Number(v || 0).toLocaleString('vi-VN')}đ`;
}

function selectSku(sku) {
  selectedSku.value = sku;
  trackFunnelStep({ flow: 'quick_order', step: 'select_sku', channel, skuCode: sku.code });
}

onMounted(async () => {
  trackFunnelStep({ flow: 'quick_order', step: 'view_home', channel });
  try {
    const data = await getPublicQuickSkus();
    if (Array.isArray(data?.skus)) {
      skus.value = data.skus;
    }
  } catch {
    // Graceful fallback: hide section if API is not yet migrated
    skus.value = [];
  }
});
</script>

<style scoped>
.qo-section {
  padding: 56px 20px;
  background: #f7f4ec;
  color: #1c241b;
}
.qo-container {
  max-width: 1120px;
  margin: 0 auto;
}
.qo-header {
  text-align: center;
  max-width: 640px;
  margin: 0 auto 32px;
}
.qo-kicker {
  display: inline-block;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #2f6b3c;
  margin-bottom: 8px;
}
.qo-header h2 {
  margin: 0 0 8px;
  font-size: clamp(24px, 3vw, 34px);
}
.qo-header p {
  margin: 0;
  color: #536153;
}
.qo-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
}
.qo-card {
  position: relative;
  background: #fffdf9;
  border: 1px solid #e4e8de;
  border-radius: 18px;
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 8px 24px rgba(28, 36, 27, 0.05);
}
.qo-badge {
  align-self: flex-start;
  background: #e6f2e8;
  color: #1f5c34;
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
}
.qo-card h3 {
  margin: 0;
  font-size: 19px;
}
.qo-sub {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: #2f6b3c;
}
.qo-desc {
  margin: 0;
  font-size: 13px;
  color: #556355;
  flex: 1;
}
.qo-meta {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding-top: 8px;
  border-top: 1px solid #eef1ea;
  font-size: 13px;
}
.qo-price {
  font-size: 20px;
  color: #1f4d2b;
}
.qo-cta {
  margin-top: 4px;
  padding: 12px 16px;
  border: 0;
  border-radius: 12px;
  background: #1f5c34;
  color: #fff;
  font-weight: 700;
  cursor: pointer;
}
</style>
