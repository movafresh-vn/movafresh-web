<template>
  <!-- 5. Câu hỏi thường gặp theo ngữ cảnh trước khi thanh toán -->
  <section class="pl-card sec checkout-faqs-section">
    <h2 class="pl-h2" style="margin-bottom: 2px;">Câu hỏi thường gặp khi thanh toán</h2>
    <p class="pl-note" style="margin-top: 0; margin-bottom: 12px;">Giải đáp nhanh những băn khoăn phổ biến trước khi bạn hoàn tất đăng ký:</p>

    <div class="faq-accordion-list">
      <div v-for="faq in checkoutFaqs" :key="faq.id" class="faq-acc-item" :class="{ open: openFaqId === faq.id }">
        <button type="button" class="faq-acc-header" @click="toggleFaq(faq.id)">
          <span class="faq-acc-q">{{ faq.q }}</span>
          <span class="faq-acc-icon" aria-hidden="true">
            <Minus v-if="openFaqId === faq.id" :size="17" />
            <Plus v-else :size="17" />
          </span>
        </button>
        <div v-show="openFaqId === faq.id" class="faq-acc-body" v-html="faq.a"></div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { Minus, Plus } from 'lucide-vue-next';

const openFaqId = ref('faq1');

const checkoutFaqs = [
  {
    id: 'faq1',
    q: 'Tôi có bị khóa hợp đồng hay tự động gia hạn không?',
    a: '<p><b>Hoàn toàn không.</b> Bạn có quyền dừng gói 1 chạm bất kỳ lúc nào ngay tại trang tài khoản. Mova Fresh sẽ gửi thông báo trước ít nhất <b>7 ngày làm việc</b> trước khi hết chu kỳ 4 tuần để bạn chủ động quyết định tiếp tục hay dừng lại, và cam kết hoàn tiền 100% các bữa chưa giao trong 7 ngày làm việc.</p>'
  },
  {
    id: 'faq2',
    q: 'Nếu tôi không có ở nhà lúc xe lạnh giao tới thì sao?',
    a: '<p>Bộ thùng carton sóng 3 lớp kèm túi xốp bạc và đá gel sinh học giữ lạnh chuẩn <b>0–4°C suốt 6 giờ</b>. Shipper sẽ gọi điện trước 15 phút, gửi lễ tân/bảo vệ chung cư hoặc đặt trước cửa và chụp ảnh hiện trường rõ nét gửi cho bạn.</p>'
  },
  {
    id: 'faq3',
    q: 'Khi nào tôi có thể đổi món hoặc đổi ngày giao?',
    a: '<p>Bạn có thể đổi từng món trong thực đơn hoặc tạm hoãn chuyến giao thoải mái trước giờ chốt sổ của xưởng sơ chế Mova Fresh là <b>08:00 sáng ngày D-2</b> (trước ngày giao 48 tiếng).</p>'
  },
  {
    id: 'faq4',
    q: 'Tôi có được xuất hóa đơn điện tử GTGT không?',
    a: '<p><b>Có.</b> Căn cứ Điều 9 Nghị định 254/2026/NĐ-CP, hóa đơn điện tử GTGT hợp pháp được phát hành tự động cho từng lần giao hàng thực tế và gửi về email đã đăng ký của bạn.</p>'
  },
  {
    id: 'faq5',
    q: 'Tôi có cần chuẩn bị gia vị gì ở nhà không?',
    a: '<p>Chỉ cần chuẩn bị gia vị bếp cơ bản (dầu ăn, muối, nước lọc). Gói xốt Mova Fresh đặc biệt và toàn bộ nguyên liệu tươi sống sơ chế sẵn đã có trong thùng.</p>'
  }
];

function toggleFaq(id) {
  openFaqId.value = openFaqId.value === id ? '' : id;
}
</script>

<style scoped>
.sec { display: grid; gap: 14px; min-width: 0; }
.sec > * { min-width: 0; max-width: 100%; }
.checkout-faqs-section {
  padding: 18px 20px;
}
.faq-accordion-list {
  display: grid;
  gap: 8px;
}
.faq-acc-item {
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow: hidden;
  background: var(--bg);
}
.faq-acc-item.open {
  border-color: var(--green);
  background: var(--white);
}
.faq-acc-header {
  width: 100%;
  min-height: 48px;
  padding: 12px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
}
.faq-acc-q {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}
.faq-acc-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--green-d);
  flex-shrink: 0;
}
.faq-acc-body {
  padding: 0 14px 12px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--ink-2);
  border-top: 1px dashed var(--line-2);
}
.faq-acc-body p {
  margin: 6px 0 0;
}
</style>
