<template>
  <section class="ops-card" data-testid="quick-order-ops-panel">
    <div class="qo-ops-head">
      <div>
        <h2>Đặt nhanh 3 chạm (Quick SKUs) &amp; Phễu chuyển đổi (7 ngày)</h2>
        <p class="ops-muted">Chỉnh sửa trực tiếp tên, giá, trạng thái bán của các Set đặt nhanh trên Trang chủ.</p>
      </div>
      <button type="button" class="ops-btn" :disabled="loading" @click="reloadAll">
        {{ loading ? 'Đang tải…' : 'Tải lại' }}
      </button>
    </div>

    <div v-if="errorMsg" class="ops-alert ops-alert-err" role="alert" data-testid="qo-ops-error">
      {{ errorMsg }}
    </div>
    <div v-if="noticeMsg" class="ops-alert ops-alert-ok" role="status">
      {{ noticeMsg }}
    </div>

    <div v-if="skus.length > 0" class="qo-ops-table-wrap">
      <table class="qo-ops-table">
        <thead>
          <tr>
            <th>Mã SKU</th>
            <th>Tên hiển thị (VI)</th>
            <th>Tên hiển thị (EN)</th>
            <th>Giá bán (VND)</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in skus" :key="s.id">
            <td><code>{{ s.code }}</code></td>
            <td><input v-model="s.name_vi" type="text" class="qo-inp" /></td>
            <td><input v-model="s.name_en" type="text" class="qo-inp" /></td>
            <td><input v-model.number="s.price_vnd" type="number" step="10000" min="10000" class="qo-inp num" /></td>
            <td>
              <label class="qo-toggle">
                <input v-model="s.is_active" type="checkbox" />
                <span>{{ s.is_active ? 'Đang bán' : 'Tạm ẩn' }}</span>
              </label>
            </td>
            <td>
              <button type="button" class="ops-btn" :disabled="savingId === s.id" @click="saveSku(s)">
                {{ savingId === s.id ? 'Đang lưu…' : 'Lưu' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <QuickOrdersListPanel ref="ordersListRef" :skus="skus" />

    <div v-if="funnel?.flows?.length" class="qo-funnel-box">
      <h3>Phễu Drop-off {{ funnel.days }} ngày gần nhất</h3>
      <div v-for="f in funnel.flows" :key="f.flow" class="qo-funnel-flow">
        <b>{{ f.flow === 'quick_order' ? 'Đặt nhanh 3 chạm' : 'Wizard khảo sát (/plans)' }}</b>
        <span class="ops-muted"> · Chuyển đổi tổng: {{ f.overall_conversion_pct }}%</span>
        <div class="qo-funnel-steps">
          <div v-for="st in f.steps" :key="st.step" class="qo-step-pill">
            <span>{{ st.step }}</span>
            <b class="num">{{ st.sessions }}</b>
            <small v-if="st.dropoff_from_prev_pct > 0">−{{ st.dropoff_from_prev_pct }}%</small>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import QuickOrdersListPanel from './QuickOrdersListPanel.vue';
import { getOpsFunnelSummary, getOpsQuickSkus, patchOpsQuickSku } from '../../shared/api/quickOrderApi.js';

const loading = ref(false);
const savingId = ref(null);
const skus = ref([]);
const funnel = ref(null);
const errorMsg = ref('');
const noticeMsg = ref('');
const ordersListRef = ref(null);

async function load() {
  loading.value = true;
  errorMsg.value = '';
  try {
    const [skuRes, funnelRes] = await Promise.allSettled([
      getOpsQuickSkus(),
      getOpsFunnelSummary(7)
    ]);
    const errs = [];
    if (skuRes.status === 'fulfilled' && Array.isArray(skuRes.value?.skus)) {
      skus.value = skuRes.value.skus;
    } else if (skuRes.status === 'rejected') {
      errs.push(skuRes.reason?.message || 'Không tải được danh sách Quick SKUs.');
    }
    if (funnelRes.status === 'fulfilled' && funnelRes.value) {
      funnel.value = funnelRes.value;
    } else if (funnelRes.status === 'rejected') {
      errs.push(funnelRes.reason?.message || 'Không tải được báo cáo phễu chuyển đổi.');
    }
    if (errs.length > 0) {
      errorMsg.value = errs.join(' · ');
    }
  } finally {
    loading.value = false;
  }
}

async function saveSku(s) {
  savingId.value = s.id;
  errorMsg.value = '';
  noticeMsg.value = '';
  try {
    await patchOpsQuickSku(s.id, {
      name_vi: s.name_vi,
      name_en: s.name_en,
      price_vnd: Number(s.price_vnd),
      is_active: Boolean(s.is_active)
    });
    noticeMsg.value = `Đã lưu SKU ${s.code}.`;
  } catch (e) {
    errorMsg.value = e?.message || `Không thể lưu SKU ${s.code}.`;
  } finally {
    savingId.value = null;
  }
}

async function reloadAll() {
  await Promise.all([load(), ordersListRef.value?.reload?.()]);
}

onMounted(load);
</script>

<style scoped>
.qo-ops-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.qo-ops-table-wrap {
  overflow-x: auto;
}
.qo-ops-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.qo-ops-table th,
.qo-ops-table td {
  padding: 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}
.qo-inp {
  padding: 6px 8px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  width: 100%;
  min-width: 120px;
}
.qo-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.qo-funnel-box {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #e5e7eb;
}
.qo-funnel-flow {
  margin-top: 10px;
}
.qo-funnel-steps {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
}
.qo-step-pill {
  background: #f3f4f6;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.qo-step-pill small {
  color: #b91c1c;
}
</style>
