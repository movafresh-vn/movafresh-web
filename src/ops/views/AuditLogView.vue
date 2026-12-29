<template>
  <section class="audit">
    <h1>Nhật ký thao tác</h1>
    <p class="ops-muted">Dòng ghi các thao tác vận hành (chốt sổ, đồng bộ lại, nhận/xuất kho, bàn giao, trừ tiền nhận vào lô…). Thao tác gần nhất hiện trước. Mỗi dòng tách giờ nghiệp vụ (giờ đồng hồ nghiệp vụ/dev) và giờ ghi thật (giờ máy chủ ghi dòng), đều quy về giờ Việt Nam; phía nào máy chủ chưa trả riêng sẽ ghi chưa rõ. Lọc theo ngày thao tác (giờ Việt Nam), mã đơn hoặc người thao tác.</p>

    <form class="ops-card audit-filters" novalidate @submit.prevent="load">
      <div>
        <label for="audit-date">Ngày thao tác (giờ VN)</label>
        <input id="audit-date" v-model="date" class="ops-input" type="date" data-testid="audit-date" />
      </div>
      <div>
        <label for="audit-order">Mã đơn</label>
        <input id="audit-order" v-model="order" class="ops-input" autocomplete="off" placeholder="MV-261221-0001" data-testid="audit-order" />
      </div>
      <div>
        <label for="audit-actor">Người thao tác</label>
        <input id="audit-actor" v-model="actor" class="ops-input" autocomplete="off" data-testid="audit-actor" />
      </div>
      <button class="ops-btn ops-btn-primary" type="submit" :disabled="loading" data-testid="audit-go">{{ loading ? 'Đang tải…' : 'Lọc' }}</button>
      <button class="ops-btn" type="button" data-testid="audit-clear" @click="clear">Xóa lọc</button>
    </form>

    <p v-if="error" class="ops-error" role="alert" data-testid="audit-error">{{ error }}</p>

    <section class="ops-card" aria-label="Dòng nhật ký">
      <div class="ops-table-wrap">
        <table class="ops-table" data-testid="audit-table">
          <thead>
            <tr><th>Giờ nghiệp vụ · giờ ghi thật</th><th>Người thao tác</th><th>Thao tác</th><th>Đối tượng</th><th>Chi tiết</th></tr>
          </thead>
          <tbody>
            <tr v-for="it in items" :key="it.id">
              <td class="num">{{ auditTimeLabel(it) }}</td>
              <td>{{ auditActorLabel(it) }}</td>
              <td>{{ auditActionLabel(it.action) }}</td>
              <td>{{ auditEntityLabel(it) }}</td>
              <td>{{ auditDetailSummary(it.detail) }}</td>
            </tr>
            <tr v-if="loaded && !items.length"><td colspan="5" class="ops-muted" data-testid="audit-empty">Không có dòng nhật ký nào khớp bộ lọc.</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { api } from '../../shared/api';
import { ctx } from '../session';
import {
  auditActionLabel, auditActorLabel, auditDetailSummary, auditEntityLabel, auditTimeLabel, filterAuditByVnDate, sortAuditItems
} from '../improve';
import { sanitizeTechText } from '../../shared/domain/chargeLabels';

const date = ref('');
const order = ref('');
const actor = ref('');
const items = ref([]);
const loaded = ref(false);
const loading = ref(false);
const error = ref('');

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const r = await api.ops.auditLog(ctx.value, {
      date: date.value || null,
      order: order.value.trim() || null,
      actor: actor.value.trim() || null,
      limit: 50
    });
    const rawItems = Array.isArray(r) ? r : r.items || r.logs || r.entries || r.data || [];
    items.value = sortAuditItems(filterAuditByVnDate(rawItems, date.value || null));
    // Một nguồn nhật ký lỗi (partial) không được làm mất toàn bộ danh sách còn lại.
    const partial = !Array.isArray(r) && (r.partial || (Array.isArray(r.errors) && r.errors.length) || (Array.isArray(r.warnings) && r.warnings.length));
    if (partial) error.value = 'Một phần nhật ký chưa tải được — danh sách dưới đây có thể chưa đủ, hãy lọc lại sau ít phút.';
  } catch (e) {
    // Backend cũ chưa có GET /ops/audit-log: hiện lỗi rõ ràng, trang không vỡ.
    items.value = [];
    error.value = e && e.status === 404
      ? 'Máy chủ chưa có nhật ký thao tác (GET /ops/audit-log). Cập nhật backend rồi tải lại trang.'
      : sanitizeTechText(e && e.message) || 'Không tải được nhật ký thao tác.';
  } finally {
    loading.value = false;
    loaded.value = true;
  }
}

function clear() {
  date.value = '';
  order.value = '';
  actor.value = '';
  return load();
}

onMounted(load);
</script>

<style scoped>
.audit-filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; }
.audit-filters > div { display: grid; gap: 4px; }
</style>
