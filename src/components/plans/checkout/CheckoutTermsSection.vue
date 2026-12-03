<template>
  <!-- 4. Cam kết & Điều khoản giao dịch từ xa (luôn hiển thị checkbox đồng ý kể cả khi preview chưa sẵn sàng) -->
  <section class="pl-card sec terms" data-testid="checkout-terms">
    <div class="terms-toggle-bar" @click="showTerms = !showTerms">
      <h2 class="pl-h2" style="margin: 0;">Điều khoản giao dịch từ xa &amp; Chính sách đổi trả</h2>
      <button type="button" class="terms-toggle-btn" :aria-expanded="showTerms">
        <ChevronUp v-if="showTerms" :size="16" aria-hidden="true" />
        <ChevronDown v-else :size="16" aria-hidden="true" />
        <span>{{ showTerms ? 'Thu gọn' : 'Chi tiết chính sách bảo vệ' }}</span>
      </button>
    </div>

    <div v-show="showTerms" class="terms-collapsible">
      <div class="legal-badge">
        <Scale :size="14" aria-hidden="true" />
        <span>Tuân thủ Luật Bảo vệ quyền lợi người tiêu dùng 19/2023/QH15 &amp; Nghị định 52/2024/NĐ-CP</span>
      </div>
      <ul class="rules legal-list">
        <li><b>Cam kết dừng gói 1 chạm bất kỳ lúc nào:</b> Bạn có thể chủ động bấm Dừng gói hoặc Hủy liên kết thẻ/ví đối tác ngay tại trang tài khoản mà không cần gọi tổng đài hay chờ duyệt phức tạp.</li>
        <li><b>Cam kết hoàn tiền trong vòng 7 ngày làm việc:</b> Khi dừng gói giữa chừng, Mova Fresh hoàn trả 100% tiền ăn tương ứng với các bữa ăn chưa giao về đúng phương thức/tài khoản nguồn (tất toán lại phần ưu đãi chiết khấu chu kỳ dài nếu dừng trước hạn theo đúng giá trị bữa ăn thực tế).</li>
        <li><b>Báo trước 7 ngày làm việc trước khi hết chu kỳ gói:</b> Hệ thống thông báo thực đơn và số tiền dự kiến trước 7 ngày làm việc để bạn chủ động quyết định tiếp tục hoặc tạm dừng; tuyệt đối KHÔNG âm thầm tự động gia hạn gói lớn.</li>
        <li><b>Linh hoạt tạm hoãn:</b> Được tạm hoãn tối đa {{ maxSkip }} tuần trong mỗi chu kỳ 4 tuần (chỉ cần báo trước giờ chốt sổ D-2) mà không mất ưu đãi hay bị phạt.</li>
        <li><b>Minh bạch hóa đơn điện tử:</b> Xuất hóa đơn điện tử GTGT hợp lệ tại mỗi lần giao hàng theo đúng quy định tại Điều 9 Nghị định 254/2026/NĐ-CP.</li>
      </ul>
    </div>

    <ul v-if="preview" class="rules" style="margin-top: 14px;">
      <li>Gói cam kết <b>{{ preview.cycle_weeks.length }} tuần</b> liên tục để nhà máy lên kế hoạch thu mua nông sản tận vườn.</li>
      <li>Bạn được <b>tạm hoãn tối đa {{ maxSkip }} tuần</b> trong chu kỳ, báo trước hạn đổi món của tuần đó.</li>
      <li>
        Hạn đổi món của từng tuần (trước giờ chốt sổ nhà máy):
        <ul class="deadlines">
          <li v-for="w in preview.cycle_weeks" :key="w.week_index">
            <span>Tuần {{ w.week_index + 1 }}</span>
            <b>trước {{ fmtDeadline(new Date(w.cutoff_at)) }}</b>
          </li>
        </ul>
      </li>
      <!-- Tuần dời vì nghỉ lễ Tết: máy chủ trả shifted_from (ngày khách chọn ban đầu) -->
      <li v-for="w in preview.shifted_weeks" :key="'sh' + w.week_index" data-testid="shifted-notice">
        <b>Tuần {{ w.week_index + 1 }}</b> giao ngày <b>{{ fmtDay(w.delivery_date) }}</b> thay vì {{ fmtDay(w.shifted_from) }} vì nghỉ lễ Tết.
      </li>
    </ul>
    <div class="checkbox-stack">
      <label class="agree">
        <input v-model="c.agree" type="checkbox" @change="emit('save')" />
        <span>
          Tôi đã đọc và đồng ý với
          <router-link to="/terms" :target="inMiniApp ? undefined : '_blank'" class="legal-link" @click.stop>Điều khoản giao dịch từ xa</router-link>,
          <router-link to="/refund-policy" :target="inMiniApp ? undefined : '_blank'" class="legal-link" @click.stop>Chính sách hoàn tiền 7 ngày</router-link> và
          <router-link to="/privacy" :target="inMiniApp ? undefined : '_blank'" class="legal-link" @click.stop>Chính sách bảo mật</router-link>
          của Mova Fresh.
        </span>
      </label>
      <label class="agree newsletter">
        <input v-model="c.newsletterOptin" type="checkbox" @change="emit('save')" />
        <span>Đăng ký nhận bản tin công thức nấu ăn từ Đầu bếp Mova Fresh &amp; ưu đãi định kỳ qua Email (Tặng ngay +15.000đ Fresh Credit).</span>
      </label>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { ChevronDown, ChevronUp, Scale } from 'lucide-vue-next';
import { BUSINESS } from '../../../shared/config/business';
import { fmtDay, fmtDeadline } from '../../../shared/utils/time';

const props = defineProps({
  checkout: { type: Object, required: true },
  preview: { type: Object, default: null },
  inMiniApp: { type: Boolean, default: false }
});

const emit = defineEmits(['save']);

const c = props.checkout;
const showTerms = ref(false);
const maxSkip = BUSINESS.subscription.maxSkipWeeksPerCycle;
</script>

<style scoped>
.sec { display: grid; gap: 14px; min-width: 0; }
.sec > * { min-width: 0; max-width: 100%; }

.terms-toggle-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  cursor: pointer;
  padding-bottom: 8px;
}
.terms-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  color: var(--green-d);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  padding: 6px 8px;
  min-height: 44px;
}
.terms-toggle-btn :deep(svg),
.legal-badge :deep(svg) { flex-shrink: 0; display: block; }
.terms-collapsible {
  margin-top: 8px;
  padding: 14px;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 14px;
}
.legal-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--green-soft);
  color: var(--green-d);
  font-size: 12px;
  font-weight: 800;
  padding: 5px 12px;
  border-radius: 999px;
  margin-bottom: 10px;
}
.legal-list {
  display: grid;
  gap: 10px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--ink);
}

.rules { margin: 0; padding-left: 20px; display: grid; gap: 8px; font-size: 16px; }
.deadlines { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 4px; }
.deadlines li { display: flex; justify-content: space-between; gap: 10px; background: var(--bg); border-radius: 10px; padding: 8px 12px; font-size: 16px; }
.checkbox-stack { display: grid; gap: 8px; margin-top: 10px; }
.agree { display: flex; gap: 12px; align-items: flex-start; min-height: 44px; font-size: 15px; font-weight: 600; cursor: pointer; }
.agree input { width: 22px; height: 22px; accent-color: var(--green); flex-shrink: 0; margin-top: 2px; }

.legal-link {
  color: var(--green-d);
  text-decoration: underline;
  font-weight: 700;
}
.legal-link:hover {
  color: var(--green);
}
</style>
