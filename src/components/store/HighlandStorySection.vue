<template>
  <section ref="sectionRef" class="highland" id="tu-cao-nguyen" aria-labelledby="highland-heading">
    <div class="wrap">
      <!-- Tầng trên: Ảnh người nông dân (4 cột) + Nhật ký hành trình 16h (8 cột) -->
      <div class="story-top" data-reveal>
        <figure class="farm-figure">
          <div class="farm-frame">
            <img
              :src="harvestImg"
              alt="Đôi tay người nông dân thu hoạch rau xanh buổi sớm trên rẫy cao nguyên Đắk Lắk"
              width="800"
              height="1200"
              class="story-img"
              loading="lazy"
              decoding="async"
            />
          </div>
          <figcaption class="story-caption">
            Thu hoạch buổi sớm trên rẫy Cư M'gar — nông sản đi thẳng vào dây chuyền làm sạch ngay trong ngày.
          </figcaption>
        </figure>

        <div class="story-journal">
          <p class="sec-index">03 · HÀNH TRÌNH 16 GIỜ TỪ VƯỜN ĐẾN CHẢO</p>
          <h2 id="highland-heading" class="sec-title font-display">
            Không qua chợ đầu mối. Rau thịt giữ trọn sương sáng cao nguyên về đến Sài Gòn.
          </h2>

          <ol class="timeline-list">
            <li class="timeline-row">
              <span class="time-stamp num">05:00 · Đắk Lắk</span>
              <div class="time-body">
                <h3>Thu hoạch sáng trên cao nguyên &amp; vùng trồng liên kết</h3>
                <p>
                  Gà đồi Buôn Đôn, thịt heo thảo mộc Cư M'gar, tiêu đen Chư Sê và rau búp Đà Lạt thu hoạch từ tinh mơ, hòa nhịp cùng hải sản biển Vũng Tàu và gạo ST25 Sóc Trăng tại kho trung chuyển TP.HCM.
                </p>
              </div>
            </li>

            <li class="timeline-row">
              <span class="time-stamp num">Trong ngày · Xưởng sơ chế</span>
              <div class="time-body">
                <h3>Sơ chế sạch 100% &amp; tách riêng Gói xốt MOVA đặc biệt</h3>
                <p>
                  Nhặt cuống, rửa sạch ba nước và cắt khúc chuẩn kích thước để thịt rau chín đồng thời. Nhà máy không đóng gói mắm, muối, đường, dầu ăn thông thường mà chỉ cô sẵn gói xốt đặc trưng đủ cho một bữa.
                </p>
              </div>
            </li>

            <li class="timeline-row">
              <span class="time-stamp num">Xuyên đêm · 0–4°C</span>
              <div class="time-body">
                <h3>16 giờ xe lạnh tới gian bếp, lên mâm chỉ với 1 chiếc chảo</h3>
                <p>
                  Thực phẩm nằm yên trong thùng cách nhiệt giữ lạnh xuyên đêm về TP.HCM. Chiều tan làm bạn mở hộp nấu thẳng — không đi chợ muộn, không bừa bếp và không thừa đồ tồn tủ lạnh.
                </p>
              </div>
            </li>
          </ol>
        </div>
      </div>

      <!-- Tầng dưới: Nhịp đối xứng ngược kể chuyện món gà đồi mật ong rừng -->
      <div class="story-bottom" data-reveal>
        <blockquote class="chef-quote">
          <p class="quote-text font-display">
            “Gà thả đồi Buôn Đôn vận động nhiều nên thớ thịt chắc ngọt, nhưng nếu tẩm ướp vội rất dễ khô. Đầu bếp MOVA ướp khóa ẩm cùng mật ong rừng và gừng tươi trước — để chiều về bạn đảo đúng 15 phút là da vàng óng.”
          </p>
          <footer class="quote-meta">
            Từ ghi chép Bếp trưởng MOVA về món <b>{{ chickenDish.name }}</b>
          </footer>
        </blockquote>

        <figure class="dish-figure">
          <div class="dish-frame">
            <img
              :src="honeyChickenImg"
              alt="Đĩa gà đồi Buôn Đôn nướng sả mật ong rừng dùng kèm cải chip nướng và gừng tươi"
              width="880"
              height="660"
              class="story-img"
              loading="lazy"
              decoding="async"
            />
          </div>
          <figcaption class="story-caption">
            {{ chickenDish.name }} ({{ chickenDish.terroir_region }}).
          </figcaption>
        </figure>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { DISHES } from '../../shared/data/catalog';
import { figmaImg } from '../../shared/utils/assets';
import { useScrollReveal } from '../../composables/useScrollReveal';

const sectionRef = ref(null);
useScrollReveal(sectionRef);

const harvestImg = figmaImg('brand-farm-harvest.webp');
const honeyChickenImg = figmaImg('meal-ga-nuong-mat-ong.webp');
const chickenDish = DISHES['D-PRT-003'];
</script>

<style scoped>
.highland {
  background: var(--cream-warm);
  color: var(--ink-dark);
  padding: clamp(36px, 6.5vw, 92px) 0;
}

.story-top {
  display: grid;
  grid-template-columns: minmax(0, 4.5fr) minmax(0, 7.5fr);
  gap: clamp(28px, 4.5vw, 60px);
  align-items: start;
}

.farm-figure,
.dish-figure {
  margin: 0;
  min-width: 0;
}

.farm-frame {
  border-radius: var(--r-md);
  overflow: hidden;
  border: 1px solid var(--line);
  background: var(--sand);
  aspect-ratio: 3 / 4;
}

.dish-frame {
  border-radius: var(--r-md);
  overflow: hidden;
  border: 1px solid var(--line);
  background: var(--sand);
  aspect-ratio: 4 / 3;
}

.story-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.story-caption {
  margin-top: 10px;
  font-size: var(--text-meta);
  line-height: 1.5;
  color: var(--muted);
}

.sec-index {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--muted);
  margin: 0 0 12px;
}

.sec-title {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--ink-dark);
  margin: 0 0 28px;
  text-wrap: balance;
}

.timeline-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--line);
}

.timeline-row {
  display: grid;
  grid-template-columns: 164px minmax(0, 1fr);
  gap: 20px;
  padding: 20px 0;
  border-bottom: 1px solid var(--line);
}

.time-stamp {
  font-size: var(--text-meta);
  font-weight: 600;
  color: var(--green-d);
}

.time-body h3 {
  font-size: var(--text-body);
  font-weight: 600;
  line-height: 1.45;
  color: var(--ink-dark);
  margin: 0 0 6px;
}

.time-body p {
  font-size: var(--text-body);
  line-height: 1.65;
  color: var(--muted);
  max-width: 58ch;
  text-wrap: pretty;
}

/* Bottom asymmetric quote block */
.story-bottom {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: clamp(28px, 4.5vw, 56px);
  align-items: center;
  margin-top: clamp(44px, 5vw, 72px);
  padding-top: clamp(36px, 4.5vw, 60px);
  border-top: 1px solid var(--line);
}

.chef-quote {
  margin: 0;
  display: grid;
  gap: 16px;
}

.quote-text {
  font-style: italic;
  font-size: var(--text-h3);
  font-weight: 400;
  line-height: 1.45;
  color: var(--ink-dark);
  max-width: 44ch;
  text-wrap: pretty;
}

.quote-meta {
  font-size: var(--text-meta);
  color: var(--muted);
}

.quote-meta b {
  color: var(--ink-dark);
  font-weight: 600;
}

[data-reveal].reveal-pending {
  opacity: 0;
  transform: translate3d(0, 14px, 0);
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease;
}

[data-reveal].is-revealed {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

@media (max-width: 900px) {
  .story-top,
  .story-bottom {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
  .farm-frame {
    aspect-ratio: 4 / 3;
  }
  .timeline-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 6px;
    padding: 16px 0;
  }
  .story-bottom .dish-figure {
    order: -1;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-reveal].reveal-pending {
    transition: none;
    transform: none;
    opacity: 1;
  }
}
</style>
