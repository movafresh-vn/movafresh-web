<template>
  <section ref="sectionRef" class="faq-warm" id="hoi-dap" aria-labelledby="faq-heading">
    <div class="wrap faq-wrap">
      <div class="sec-h">
        <p class="faq-index">07 · GIẢI ĐÁP BẾP NÚC</p>
        <h2 id="faq-heading" class="font-display">Câu hỏi thường gặp về nguyên liệu và cách nấu</h2>
      </div>
      <div class="faq-list">
        <details v-for="f in faqs" :key="f.q">
          <summary>
            <span>{{ f.q }}</span>
            <ChevronDown :size="18" :stroke-width="2" class="faq-chev" aria-hidden="true" />
          </summary>
          <p>{{ f.a }}</p>
        </details>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
import { BUSINESS } from '../../shared/config/business';
import { useObserveChapterTheme } from '../../composables/useHomeChapterTheme';

const sectionRef = ref(null);
useObserveChapterTheme(sectionRef, 'cream', 'faq');
const pad = (n) => String(n).padStart(2, '0');
const arrivalHour = `${pad(BUSINESS.timings.hubArrivalHour)}:00`;

const faqs = [
  {
    q: 'Rau thịt sơ chế từ Đắk Lắk chở xuống Sài Gòn liệu có còn tươi giòn không?',
    a: `Nông sản được thu hoạch sáng sớm, rửa sạch và hút chân không tại xưởng Đắk Lắk trước khi lên xe lạnh 0–4°C xuyên đêm tới kho TP.HCM lúc ${arrivalHour} sáng. Riêng thủy hải sản biển Vũng Tàu được xử lý trực tiếp tại kho lạnh TP.HCM để giữ độ ngọt tự nhiên.`,
  },
  {
    q: 'Làm sao nấu xong cả mâm cơm 5 món chỉ trong 15 phút bằng 1 chiếc chảo?',
    a: 'Mọi nguyên liệu đã được lọc bỏ phần thừa và cắt kích thước chín đồng đều, đi kèm gói xốt cô đặc pha chuẩn định lượng. Bạn chỉ cần bật chảo nấu món đạm với gói xốt rồi đảo rau trên cùng chiếc chảo đang ấm, không mất thời gian đi chợ hay băm tỏi ướp gia vị.',
  },
  {
    q: 'Bên trong hộp có kèm mắm, muối, đường, dầu ăn không?',
    a: 'Không. Gian bếp gia đình nào cũng sẵn các gia vị cơ bản này nên MOVA không đóng gói lẻ gây lãng phí bao bì và dễ rách vỡ khi vận chuyển. Mỗi bữa chỉ gồm đạm, rau củ, tinh bột, trái cây và gói xốt MOVA đặc biệt.',
  },
  {
    q: 'Nhà có người ăn ít tinh bột, thích đổi món Âu cuối tuần hoặc kiêng một vài nguyên liệu thì sao?',
    a: 'Khi thiết kế thực đơn cùng Đầu bếp MOVA, bạn có thể đổi cơm trắng gạo ST25 sang bún gạo khô Ea Kar, khoai lang mật Krông Búk hoặc xen kẽ món thăn bò áp chảo xốt vang đỏ kiểu Pháp, ức gà xốt kem nấm kiểu Ý.',
  },
];
</script>

<style scoped>
.faq-warm {
  padding: clamp(48px, 7vw, 92px) 0;
  background: var(--warm-cream, #F9F7EC);
  color: var(--warm-ink, #18201B);
}

.faq-wrap {
  max-width: 820px;
}

.sec-h {
  margin-bottom: 28px;
}

.faq-index {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--warm-brown, #543F18);
  margin: 0 0 12px;
}

.sec-h h2 {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--warm-ink, #18201B);
  text-wrap: balance;
}

.faq-list {
  border-top: 1px solid rgba(24, 32, 27, 0.16);
}

.faq-warm details {
  border-bottom: 1px solid rgba(24, 32, 27, 0.16);
}

.faq-warm summary {
  list-style: none;
  cursor: pointer;
  padding: 20px 0;
  min-height: 56px;
  font-weight: 600;
  font-size: var(--text-body);
  line-height: 1.45;
  color: var(--warm-ink, #18201B);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.faq-warm summary::-webkit-details-marker {
  display: none;
}

.faq-chev {
  color: var(--warm-brown, #543F18);
  flex-shrink: 0;
  display: block;
  transition: transform 0.2s ease, color 0.2s ease;
}

.faq-warm details[open] .faq-chev {
  transform: rotate(180deg);
  color: var(--warm-carrot, #F25A29);
}

.faq-warm details p {
  padding: 0 28px 22px 0;
  color: var(--warm-brown, #543F18);
  max-width: 66ch;
  font-size: var(--text-body);
  line-height: 1.65;
  text-wrap: pretty;
}

@media (max-width: 768px) {
  .faq-warm {
    padding-bottom: 76px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .faq-chev {
    transition: none;
  }
}
</style>
