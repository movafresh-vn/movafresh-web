<template>
  <section class="box-band" id="ben-trong" aria-labelledby="box-heading">
    <div class="wrap">
      <div class="box-grid-layout">
        <!-- Cột Trái: Hộp MOVA 3D tương tác giữ nguyên hiệu năng GPU & Lite cho ZMP -->
        <div class="box-3d-wrap">
          <MovaBox3D />
        </div>

        <!-- Cột Phải: Giải thích gọn 4 tầng bên trong hộp, không lặp badge bảo quản trên web -->
        <div class="box-narrative">
          <p class="box-index">04 · MỞ HỘP GIAO BUỔI SÁNG</p>
          <h2 id="box-heading" class="box-title font-display">
            Mọi thứ được xếp lớp gọn gàng để bạn chỉ mất 30 giây cất vào tủ lạnh.
          </h2>
          <p class="box-lead">
            Thùng cách nhiệt 3 lớp kèm đá gel -18°C giữ mát ổn định nhiều giờ, kể cả khi bạn nhận hộp từ sáng sớm trước giờ đi làm. Trên mỗi khay thực tế tại nhà máy đã dán sẵn tem màu phân loại giúp cất gọn đúng chỗ chỉ trong nháy mắt.
          </p>

          <ul class="box-layers-list">
            <li class="layer-row">
              <span class="layer-ico" aria-hidden="true"><UtensilsCrossed :size="18" :stroke-width="1.8" /></span>
              <div>
                <b>Đạm tươi cắt miếng chuẩn cỡ</b>
                <p>Hút chân không từng bữa theo khẩu phần nhà bạn — mở túi là vào chảo.</p>
              </div>
            </li>
            <li class="layer-row">
              <span class="layer-ico" aria-hidden="true"><Leaf :size="18" :stroke-width="1.8" /></span>
              <div>
                <b>Rau củ sạch &amp; trái cây theo mùa</b>
                <p>Rau rửa sạch bỏ cuống; trái cây gọn tay như chuối chín cây hoặc vải thiều cấp đông sâu.</p>
              </div>
            </li>
            <li class="layer-row">
              <span class="layer-ico" aria-hidden="true"><Sparkles :size="18" :stroke-width="1.8" /></span>
              <div>
                <b>Gói xốt MOVA đặc biệt</b>
                <p>Pha chuẩn gram theo công thức đầu bếp; không đóng gói gia vị bếp cơ bản dư thừa.</p>
              </div>
            </li>
            <li class="layer-row">
              <span class="layer-ico" aria-hidden="true"><Snowflake :size="18" :stroke-width="1.8" /></span>
              <div>
                <b>Thùng bảo ôn 3 lớp &amp; đá gel</b>
                <p>Giữ lạnh suốt chuyến xe đêm từ Đắk Lắk và nhiều giờ sau khi bàn giao tận cửa.</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { Leaf, Snowflake, Sparkles, UtensilsCrossed } from 'lucide-vue-next';
import MovaBox3D from './MovaBox3D.vue';
</script>

<style scoped>
.box-band {
  background: var(--ink-forest);
  color: var(--cream-warm);
  padding: clamp(40px, 7vw, 96px) 0;
}

.box-grid-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: clamp(28px, 4.5vw, 56px);
  align-items: center;
}

.box-3d-wrap {
  min-width: 0;
}

.box-narrative {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.box-index {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.06em;
  color: rgba(246, 241, 231, 0.72);
  margin: 0 0 12px;
}

.box-title {
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: var(--cream-warm);
  margin: 0 0 16px;
  text-wrap: balance;
}

.box-lead {
  font-size: var(--text-body);
  line-height: 1.65;
  color: rgba(246, 241, 231, 0.84);
  margin: 0 0 24px;
  max-width: 52ch;
  text-wrap: pretty;
}

.box-layers-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid rgba(246, 241, 231, 0.16);
}

.layer-row {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px solid rgba(246, 241, 231, 0.16);
}

.layer-ico {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid rgba(246, 241, 231, 0.2);
  background: rgba(255, 255, 255, 0.06);
  color: var(--butter-bright);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.layer-ico :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.layer-row b {
  display: block;
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--cream-warm);
  margin-bottom: 2px;
}

.layer-row p {
  font-size: var(--text-meta);
  line-height: 1.5;
  color: rgba(246, 241, 231, 0.76);
}

@media (max-width: 980px) {
  .box-grid-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
