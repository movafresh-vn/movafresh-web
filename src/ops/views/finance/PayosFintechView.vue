<template>
  <div class="fin-page">
    <div v-if="err" class="ops-alert ops-alert-err" role="alert">{{ err }}</div>
    <div v-if="notice" class="ops-alert ops-alert-ok" role="status">{{ notice }}</div>

    <TrueFreeCashCard
      :five-funds="treasury?.five_funds"
      :config="treasury?.fintech_config"
      :suspense-vnd="treasury?.suspense_unreconciled_vnd ?? 0"
      @updated="reloadAll"
    />

    <!-- KHỐI 1: TREASURY & QUẢN TRỊ DÒNG TIỀN FLOAT (50 / 30 / 20) -->
    <section class="ops-card">
      <div class="fin-head">
        <div>
          <h2>1. Treasury &amp; Quản trị Dòng tiền Float (Sổ cái kép VAS)</h2>
          <p class="ops-muted">
            Cổng hiện hành: <b>{{ treasury?.gateway_provider || '—' }}</b> ({{ treasury?.gateway_mode || '—' }})
            · Đối chiếu tự động từ tài khoản 1121 / 131-3387 / 5111 / 3388.
          </p>
        </div>
        <button class="ops-btn" type="button" :disabled="loading" @click="reloadAll">
          {{ loading ? 'Đang tải…' : 'Làm mới dữ liệu' }}
        </button>
      </div>

      <div v-if="treasury?.float_allocation?.liquidity_alert" class="ops-alert ops-alert-err" role="alert" data-testid="liquidity-alert">
        <b>Cảnh báo thanh khoản dưới ngưỡng an toàn!</b>
        <span>
          Tiền mặt 1121 ({{ fmt(treasury.bank_cash_vnd) }}) đang thấp hơn dự phòng 50% Float ({{ fmt(treasury.float_allocation?.liquidity_reserve_vnd ?? 0) }})
          hoặc chi phí COGS + Logistics dự kiến 14 ngày tới ({{ fmt(treasury.float_allocation?.projected_cogs_and_logistics_14d_vnd ?? treasury.float_allocation?.projected_cogs_14d_vnd ?? 0) }}).
        </span>
      </div>

      <div v-if="treasury" class="fin-tiles">
        <div class="fin-tile">
          <span class="fin-k">Tiền mặt tại Ngân hàng (1121)</span>
          <b class="fin-v num">{{ fmt(treasury.bank_cash_vnd) }}</b>
        </div>
        <div class="fin-tile">
          <span class="fin-k">Nghĩa vụ bữa ăn chưa giao (131/3387)</span>
          <b class="fin-v num">{{ fmt(treasury.unearned_meal_liability_vnd) }}</b>
        </div>
        <div class="fin-tile">
          <span class="fin-k">Doanh thu đã ghi nhận (5111)</span>
          <b class="fin-v num">{{ fmt(treasury.recognized_revenue_vnd) }}</b>
        </div>
        <div class="fin-tile">
          <span class="fin-k">Cân bằng Sổ cái kép (Nợ = Có)</span>
          <b class="fin-v" :class="treasury.double_entry_balanced ? 'ok' : 'bad'">
            {{ treasury.double_entry_balanced ? '✅ Cân bằng tuyệt đối' : '❌ Lệch sổ cái' }}
          </b>
          <small class="ops-muted num">Nợ {{ fmt(treasury.total_debit_vnd) }} · Có {{ fmt(treasury.total_credit_vnd) }}</small>
        </div>
      </div>

      <div v-if="treasury" class="float-box">
        <div class="float-head">
          <b>Phân bổ Float 50% / 30% / 20%</b>
          <span class="ops-muted num">
            Khuyến mãi 3387: {{ fmt(treasury.promo_liability_vnd) }} · Treo đối soát 3388: {{ fmt(treasury.suspense_unreconciled_vnd) }} · Chờ hoàn 3388: {{ fmt(treasury.refund_payable_vnd) }}
          </span>
        </div>
        <div class="float-bar" aria-label="Tỷ lệ phân bổ Float">
          <div class="seg seg-50" :style="{ width: (treasury.float_allocation?.policy?.liquidity_reserve_pct ?? 0) + '%' }">
            50% Thanh khoản
          </div>
          <div class="seg seg-30" :style="{ width: (treasury.float_allocation?.policy?.growth_wc_pct ?? 0) + '%' }">
            30% Vốn lưu động
          </div>
          <div class="seg seg-20" :style="{ width: (treasury.float_allocation?.policy?.short_term_deposit_pct ?? 0) + '%' }">
            20% Kỳ hạn ngắn
          </div>
        </div>
        <div class="float-nums num">
          <span>Dự phòng thanh khoản (50%): <b>{{ fmt(treasury.float_allocation?.liquidity_reserve_vnd ?? 0) }}</b></span>
          <span>Vốn lưu động tăng trưởng (30%): <b>{{ fmt(treasury.float_allocation?.growth_wc_vnd ?? 0) }}</b></span>
          <span>Gửi kỳ hạn ngắn (20%): <b>{{ fmt(treasury.float_allocation?.short_term_deposit_vnd ?? 0) }}</b></span>
          <span>COGS 14 ngày: <b>{{ fmt(treasury.float_allocation?.projected_cogs_14d_vnd ?? 0) }}</b></span>
          <span>Logistics 14 ngày: <b>{{ fmt(treasury.float_allocation?.projected_logistics_14d_vnd || 0) }}</b></span>
          <span>Tổng COGS + Logistics 14 ngày: <b>{{ fmt(treasury.float_allocation?.projected_cogs_and_logistics_14d_vnd ?? treasury.float_allocation?.projected_cogs_14d_vnd ?? 0) }}</b></span>
        </div>
      </div>
    </section>

    <!-- KHỐI 2: TEST GIAO DỊCH THẬT PAYOS 2.000đ (ẨN KHI TẮT CỜ) -->
    <section v-if="treasury?.smoke_test_enabled" class="ops-card" data-testid="payos-smoke-card">
      <div class="fin-head">
        <div>
          <h2>2. Nghiệm thu giao dịch thật PayOS (2.000đ)</h2>
          <p class="ops-muted">
            Tạo mã QR PayOS thật để kiểm chứng luồng tiền 2.000đ từ ứng dụng ngân hàng → PayOS → Webhook HMAC-SHA256 → Sổ cái kép (tuyệt đối không ghi khống).
          </p>
        </div>
        <button class="ops-btn primary" type="button" :disabled="smokeBusy" @click="createSmokeTest">
          {{ smokeBusy ? 'Đang tạo lệnh…' : 'Tạo mã QR PayOS thật 2.000đ' }}
        </button>
      </div>

      <div v-if="smokeIntent" class="smoke-grid">
        <div v-if="smokeIntent.qr_code" class="smoke-qr">
          <QrCode :value="smokeIntent.qr_code" label="Mã QR PayOS 2.000đ" />
        </div>
        <div class="smoke-info">
          <p>Mã lệnh: <b class="num">{{ smokeIntent.provider_order_code }}</b> · Trạng thái: <span class="ops-pill">{{ smokeIntent.status }}</span></p>
          <p>Số tiền: <b class="num">{{ fmt(smokeIntent.expected_amount_vnd) }}</b> · Nội dung: <b class="num">{{ smokeIntent.transfer_description }}</b></p>
          <p v-if="smokeIntent.account_number">STK nhận: <b class="num">{{ smokeIntent.account_number }}</b> ({{ smokeIntent.account_name }})</p>
          <p v-if="smokeIntent.checkout_url">
            <a :href="smokeIntent.checkout_url" target="_blank" rel="noopener noreferrer" class="ops-btn">Mở liên kết PayOS</a>
          </p>
          <p class="ops-muted">Hệ thống tự động làm mới mỗi 3 giây để hiển thị Webhook và bút toán sổ cái kép ngay khi tiền về.</p>

          <div v-if="smokeWebhook" class="smoke-proof" data-testid="smoke-webhook-proof">
            <b>Webhook PayOS vừa nhận:</b>
            <span class="ops-pill">{{ smokeWebhook.processing_status }}</span>
            <span>Chữ ký: {{ smokeWebhook.signature_valid ? '✅ Hợp lệ' : '❌ Không hợp lệ' }}</span>
            <span v-if="smokeWebhook.provider_tx_ref" class="num">Mã GD: {{ smokeWebhook.provider_tx_ref }}</span>
          </div>
          <div v-if="smokeJournal" class="smoke-proof" data-testid="smoke-journal-proof">
            <b>Bút toán sổ cái kép vừa sinh:</b>
            <span class="ops-pill">{{ smokeJournal.entry_type }}</span>
            <span class="num">Nợ 1121: {{ fmt(smokeJournal.total_debit_vnd) }} / Có 131-3387: {{ fmt(smokeJournal.total_credit_vnd) }}</span>
            <span>{{ smokeJournal.total_debit_vnd === smokeJournal.total_credit_vnd ? '✅ Cân bằng' : '❌ Lệch' }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- KHỐI 3: ĐỐI SOÁT PAYOS & XỬ LÝ TREO (3388) -->
    <section class="ops-card">
      <div class="fin-head">
        <div>
          <h2>3. Đối soát PayOS &amp; Xử lý treo đối soát (3388)</h2>
          <p class="ops-muted">Quét các phiên thanh toán đang chờ trong 24 giờ gần nhất, đăng ký Webhook URL và xử lý các giao dịch lệch tiền.</p>
        </div>
        <div class="fin-tools">
          <select v-model="statusFilter" class="ops-input" @change="loadIntents">
            <option value="">Tất cả trạng thái</option>
            <option value="pending">pending</option>
            <option value="paid">paid</option>
            <option value="mismatch">mismatch (cần xử lý)</option>
            <option value="expired">expired</option>
            <option value="cancelled">cancelled</option>
          </select>
          <button class="ops-btn primary" type="button" :disabled="reconcileBusy" @click="runReconcile">
            {{ reconcileBusy ? 'Đang đối soát…' : 'Chạy đối soát PayOS ngay' }}
          </button>
        </div>
      </div>

      <div class="webhook-bar">
        <input
          v-model.trim="webhookUrlInput"
          class="ops-input webhook-input"
          type="url"
          placeholder="https://<máy-chủ-backend>/api/v2/webhooks/payos"
        />
        <button class="ops-btn" type="button" :disabled="confirmWebhookBusy || !webhookUrlInput" @click="confirmWebhook">
          {{ confirmWebhookBusy ? 'Đang xác nhận…' : 'Đăng ký / Xác nhận Webhook URL' }}
        </button>
      </div>

      <div class="webhook-bar">
        <input
          v-model.trim="resolveNote"
          class="ops-input webhook-input"
          type="text"
          maxlength="300"
          placeholder="Ghi chú kế toán khi kết chuyển dòng treo 3388 (tùy chọn)"
        />
      </div>

      <div class="table-wrap">
        <table class="ops-table">
          <thead>
            <tr>
              <th>OrderCode</th>
              <th>Mục đích</th>
              <th>Nội dung</th>
              <th>Dự kiến</th>
              <th>Thực nhận</th>
              <th>Trạng thái</th>
              <th>Xử lý treo 3388</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="it in intents" :key="it.id">
              <td class="num">{{ it.provider_order_code }}</td>
              <td>{{ it.purpose }}</td>
              <td class="num">{{ it.transfer_description }}</td>
              <td class="num">{{ fmt(it.expected_amount_vnd) }}</td>
              <td class="num">{{ fmt(it.received_amount_vnd) }}</td>
              <td><span class="ops-pill">{{ it.status }}</span></td>
              <td>
                <div v-if="it.status === 'mismatch' && it.manual_reconciliation_required" class="resolve-btns">
                  <button class="ops-btn sm" type="button" :disabled="resolvingId === it.id" @click="resolveMismatch(it.id, 'credit_unearned')">
                    Ghi Tiền ăn (3387)
                  </button>
                  <button class="ops-btn sm" type="button" :disabled="resolvingId === it.id" @click="resolveMismatch(it.id, 'refund_payable')">
                    Chuyển hoàn trả (3388)
                  </button>
                </div>
                <span v-else class="ops-muted">—</span>
              </td>
            </tr>
            <tr v-if="!intents.length">
              <td colspan="7" class="ops-muted">Chưa có phiên thanh toán nào.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3 class="sub-h3">Nhật ký Webhook PayOS gần nhất</h3>
      <div class="table-wrap">
        <table class="ops-table">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>OrderCode</th>
              <th>Mã tham chiếu</th>
              <th>Chữ ký</th>
              <th>Trạng thái xử lý</th>
              <th>Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="w in webhooks" :key="w.id">
              <td class="num">{{ formatTime(w.received_at) }}</td>
              <td class="num">{{ w.provider_order_code ?? '—' }}</td>
              <td class="num">{{ w.provider_tx_ref || '—' }}</td>
              <td>{{ w.signature_valid ? '✅ Hợp lệ' : '❌ Sai chữ ký' }}</td>
              <td><span class="ops-pill">{{ w.processing_status }}</span></td>
              <td class="ops-muted">{{ w.error_message || '—' }}</td>
            </tr>
            <tr v-if="!webhooks.length">
              <td colspan="6" class="ops-muted">Chưa có sự kiện webhook nào.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3 class="sub-h3">Bút toán Sổ cái kép (VAS) gần nhất</h3>
      <div class="table-wrap">
        <table class="ops-table">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Loại bút toán</th>
              <th>Diễn giải</th>
              <th>Tổng Nợ</th>
              <th>Tổng Có</th>
              <th>Người tạo</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="j in journals" :key="j.id">
              <td class="num">{{ formatTime(j.created_at) }}</td>
              <td><span class="ops-pill">{{ j.entry_type }}</span></td>
              <td>{{ j.description }}</td>
              <td class="num">{{ fmt(j.total_debit_vnd) }}</td>
              <td class="num">{{ fmt(j.total_credit_vnd) }}</td>
              <td>{{ j.created_by }}</td>
            </tr>
            <tr v-if="!journals.length">
              <td colspan="6" class="ops-muted">Chưa có bút toán sổ cái kép nào.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- KHỐI 4: HÀNG ĐỢI HÓA ĐƠN ĐIỆN TỬ (E-INVOICE OUTBOX) -->
    <section class="ops-card">
      <div class="fin-head">
        <div>
          <h2>4. Hàng đợi Hóa đơn điện tử (E-Invoice Outbox — NĐ 123)</h2>
          <p class="ops-muted">Tự động đưa đơn tuần đã giao thành công vào hàng đợi phát hành (sẵn sàng cắm Viettel S-Invoice / MISA + HSM).</p>
        </div>
        <div class="fin-tools">
          <button class="ops-btn" type="button" :disabled="einvoiceBusy" @click="enqueueDelivered">
            {{ einvoiceBusy ? 'Đang quét…' : 'Quét đơn đã giao vào hàng đợi HĐĐT' }}
          </button>
          <button class="ops-btn primary" type="button" :disabled="einvoiceIssueBusy" @click="issueQueuedEinvoices">
            {{ einvoiceIssueBusy ? 'Đang phát hành…' : 'Phát hành hàng đợi HĐĐT (dry_run)' }}
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="ops-table">
          <thead>
            <tr>
              <th>Mã đơn tuần</th>
              <th>Ngày giao</th>
              <th>Nhà cung cấp</th>
              <th>Tổng tiền</th>
              <th>VAT</th>
              <th>Trạng thái</th>
              <th>Số hóa đơn</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="j in einvoices" :key="j.id">
              <td class="num">{{ j.order_code || j.weekly_order_id.slice(0, 8) }}</td>
              <td class="num">{{ j.delivery_date || '—' }}</td>
              <td>{{ j.provider }}</td>
              <td class="num">{{ fmt(j.invoice_amount_vnd) }}</td>
              <td class="num">{{ fmt(j.vat_amount_vnd) }}</td>
              <td><span class="ops-pill">{{ j.status }}</span></td>
              <td class="num">{{ j.invoice_number || 'Chờ phát hành' }}</td>
            </tr>
            <tr v-if="!einvoices.length">
              <td colspan="7" class="ops-muted">Chưa có lệnh xuất hóa đơn điện tử nào.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <QuickOrderOpsPanel />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import QrCode from '../../../components/common/QrCode.vue';
import TrueFreeCashCard from '../../components/TrueFreeCashCard.vue';
import QuickOrderOpsPanel from '../../components/QuickOrderOpsPanel.vue';
import { api } from '../../../shared/api';
import { fmt } from '../../../shared/utils/formatters';
import { financeError, reconcileReportText } from '../../financeUi';
import { ctx } from '../../session';

const treasury = ref(null);
const intents = ref([]);
const webhooks = ref([]);
const journals = ref([]);
const einvoices = ref([]);
const statusFilter = ref('');
const smokeIntent = ref(null);
const webhookUrlInput = ref('');
const resolveNote = ref('');

const loading = ref(false);
const smokeBusy = ref(false);
const reconcileBusy = ref(false);
const confirmWebhookBusy = ref(false);
const einvoiceBusy = ref(false);
const einvoiceIssueBusy = ref(false);
const resolvingId = ref('');
const err = ref('');
const notice = ref('');

const smokeWebhook = computed(() => {
  if (!smokeIntent.value) return null;
  return webhooks.value.find((w) => Number(w.provider_order_code) === Number(smokeIntent.value.provider_order_code)) || null;
});

const smokeJournal = computed(() => {
  if (!smokeIntent.value) return null;
  return journals.value.find((j) => j.reference_id === smokeIntent.value.id) || null;
});

let smokePollTimer = null;

function formatTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${d.toLocaleDateString('vi-VN')} ${d.toLocaleTimeString('vi-VN')}`;
}

async function loadIntents() {
  try {
    const res = await api.ops.finance.fintechIntents(ctx.value, { status: statusFilter.value || null, limit: 50 });
    intents.value = res.intents || [];
    webhooks.value = res.webhook_events || [];
    journals.value = res.recent_journals || [];
    if (smokeIntent.value) {
      const updated = intents.value.find((x) => x.id === smokeIntent.value.id);
      if (updated) {
        smokeIntent.value = updated;
        if (updated.status !== 'pending' && smokePollTimer) {
          clearInterval(smokePollTimer);
          smokePollTimer = null;
          notice.value = `Giao dịch Smoke Test ${updated.provider_order_code} đã chuyển trạng thái: ${updated.status}.`;
        }
      }
    }
  } catch (e) {
    err.value = financeError(e);
  }
}

async function reloadAll() {
  err.value = '';
  loading.value = true;
  try {
    // Một nguồn lỗi không làm mất các khối còn lại: khối nào tải được thì hiện.
    const [tr, it, ei] = await Promise.allSettled([
      api.ops.finance.fintechTreasury(ctx.value),
      api.ops.finance.fintechIntents(ctx.value, { status: statusFilter.value || null, limit: 50 }),
      api.ops.finance.fintechEinvoices(ctx.value, { limit: 50 })
    ]);
    const failed = [];
    if (tr.status === 'fulfilled') treasury.value = tr.value; else failed.push('treasury');
    if (it.status === 'fulfilled') {
      intents.value = it.value.intents || [];
      webhooks.value = it.value.webhook_events || [];
      journals.value = it.value.recent_journals || [];
    } else failed.push('phiên thanh toán/webhook/sổ cái');
    if (ei.status === 'fulfilled') einvoices.value = ei.value || []; else failed.push('hóa đơn điện tử');
    if (failed.length) err.value = `Chưa tải được: ${failed.join(', ')}. Các khối còn lại vẫn hiện; hãy bấm Làm mới sau ít phút.`;
  } catch (e) {
    err.value = financeError(e);
  } finally {
    loading.value = false;
  }
}

async function createSmokeTest() {
  err.value = '';
  notice.value = '';
  smokeBusy.value = true;
  try {
    const created = await api.ops.finance.fintechSmokeTest(ctx.value, { amountVnd: 2000 });
    smokeIntent.value = created;
    notice.value = `Đã tạo mã QR PayOS thật ${fmt(created.expected_amount_vnd)} (OrderCode ${created.provider_order_code}).`;
    if (smokePollTimer) clearInterval(smokePollTimer);
    smokePollTimer = setInterval(() => {
      void loadIntents();
    }, 3000);
  } catch (e) {
    err.value = financeError(e);
  } finally {
    smokeBusy.value = false;
  }
}

async function runReconcile() {
  err.value = '';
  notice.value = '';
  reconcileBusy.value = true;
  try {
    const rep = await api.ops.finance.fintechReconcile(ctx.value);
    notice.value = reconcileReportText(rep);
    await reloadAll();
  } catch (e) {
    err.value = financeError(e);
  } finally {
    reconcileBusy.value = false;
  }
}

async function confirmWebhook() {
  err.value = '';
  notice.value = '';
  confirmWebhookBusy.value = true;
  try {
    const res = await api.ops.finance.fintechConfirmWebhook(ctx.value, { webhookUrl: webhookUrlInput.value });
    notice.value = res.confirmed
      ? `PayOS đã xác nhận Webhook URL: ${res.webhookUrl}`
      : 'Chưa thể xác nhận Webhook URL (kiểm tra cấu hình PAYOS_* trên backend).';
  } catch (e) {
    err.value = financeError(e);
  } finally {
    confirmWebhookBusy.value = false;
  }
}

async function resolveMismatch(intentId, resolution) {
  err.value = '';
  notice.value = '';
  resolvingId.value = intentId;
  try {
    const fallbackNote = resolution === 'credit_unearned' ? 'Kế toán xác nhận kết chuyển vào Tiền ăn 3387' : 'Kế toán xác nhận chuyển chờ hoàn trả 3388';
    const note = resolveNote.value || fallbackNote;
    await api.ops.finance.fintechResolveSuspense(ctx.value, { intentId, resolution, note });
    resolveNote.value = '';
    notice.value = 'Đã ghi bút toán kết chuyển sổ treo 3388 cân bằng.';
    await reloadAll();
  } catch (e) {
    err.value = financeError(e);
  } finally {
    resolvingId.value = '';
  }
}

async function enqueueDelivered() {
  err.value = '';
  notice.value = '';
  einvoiceBusy.value = true;
  try {
    const rep = await api.ops.finance.fintechEnqueueEinvoices(ctx.value);
    notice.value = `Đã quét ${rep.scanned} đơn đã giao, tạo mới ${rep.enqueued} lệnh hóa đơn điện tử.`;
    await reloadAll();
  } catch (e) {
    err.value = financeError(e);
  } finally {
    einvoiceBusy.value = false;
  }
}

async function issueQueuedEinvoices() {
  err.value = '';
  notice.value = '';
  einvoiceIssueBusy.value = true;
  try {
    const rep = await api.ops.finance.fintechIssueEinvoices(ctx.value);
    notice.value = `Đã xử lý ${rep.scanned} lệnh HĐĐT: ${rep.issued} phát hành thành công, ${rep.failed} lỗi.`;
    await reloadAll();
  } catch (e) {
    err.value = financeError(e);
  } finally {
    einvoiceIssueBusy.value = false;
  }
}

onMounted(() => {
  void reloadAll();
});

onUnmounted(() => {
  if (smokePollTimer) clearInterval(smokePollTimer);
});
</script>

<style scoped>
.fin-page { display: grid; gap: 16px; }
.fin-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
.ok { color: var(--green-d); }
.bad { color: var(--red); }
.float-box { margin-top: 14px; display: grid; gap: 8px; }
.float-head { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: 14px; }
.float-bar { display: flex; height: 28px; border-radius: 10px; overflow: hidden; font-size: 12px; font-weight: 700; color: var(--white); }
.seg { display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden; }
.seg-50 { background: #1f7a4c; }
.seg-30 { background: #2c6e91; }
.seg-20 { background: #8a5410; }
.float-nums { display: flex; flex-wrap: wrap; gap: 14px; font-size: 13px; }
.smoke-grid { display: grid; grid-template-columns: 180px 1fr; gap: 16px; align-items: start; margin-top: 10px; }
.smoke-qr { width: 180px; height: 180px; padding: 8px; background: var(--white); border: 1px solid var(--line); border-radius: 12px; }
.smoke-info { display: grid; gap: 6px; font-size: 14px; }
.table-wrap { overflow-x: auto; }
.sub-h3 { margin: 16px 0 8px; font-size: 15px; }
.resolve-btns { display: flex; gap: 6px; flex-wrap: wrap; }
.smoke-proof { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 8px; background: var(--green-soft); font-size: 13px; }
.webhook-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.webhook-input { flex: 1; min-width: 260px; }
</style>
