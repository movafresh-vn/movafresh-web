<template>
  <section class="hero" aria-labelledby="hero-heading">
    <div class="wrap">
      <div class="hero-grid">
        <!-- Cột Trái: Dẫn chuyện biên tập -->
        <div class="hero-copy">
          <p class="hero-index">
            <span class="origin-dot" aria-hidden="true"></span>
            <span>01 · TỪ CAO NGUYÊN ĐẮK LẮK ĐẾN GIAN BẾP SÀI GÒN</span>
          </p>

          <h1 id="hero-heading" class="hero-title font-display">
            Mâm cơm 5 món Việt,<br />
            <em class="h1-accent">nấu xong trong 15 phút.</em>
          </h1>

          <p class="hero-lead">
            Từ thịt heo thảo mộc Cư M'gar, gà đồi Buôn Đôn đến rau cải xanh Đà Lạt — Đầu bếp MOVA tuyển chọn nguyên liệu bản địa, sơ chế sạch sẽ và cân sẵn gói xốt đặc trưng. Chiều đi làm về, chỉ một chiếc chảo là đủ dọn trọn mâm cơm nóng.
          </p>

          <div class="hero-actions">
            <router-link to="/menus" class="hero-cta-primary">
              <span>Khám phá thực đơn tuần</span>
              <ArrowRight :size="18" :stroke-width="2" aria-hidden="true" />
            </router-link>
            <router-link to="/plans" class="hero-cta-secondary">
              Hoặc tự thiết kế thực đơn riêng
            </router-link>
          </div>
        </div>

        <!-- Cột Phải: 1 bức ảnh mâm cơm thật sạch sẽ, tuyệt đối 0 sticker đè ảnh -->
        <figure class="hero-figure">
          <div class="hero-media-frame">
            <img
              :src="heroImage"
              alt="Mâm cơm gia đình Việt 5 món gồm thịt ba rọi kho, canh rau củ, cải xanh xào, cơm trắng và trái cây tráng miệng"
              width="960"
              height="720"
              class="hero-img"
              loading="eager"
              fetchpriority="high"
              decoding="async"
            />
          </div>
          <figcaption class="hero-caption">
            Mâm cơm mẫu: Ba rọi kho củ sen, canh rau củ, cải xanh xào tỏi, cơm gạo ST25 và tráng miệng.
          </figcaption>
        </figure>
      </div>

      <!-- Dải chỉ số tinh gọn chia đường chỉ mảnh ở chân Hero -->
      <dl class="hero-strip">
        <div class="strip-item">
          <dt>16 giờ xe lạnh 0–4°C</dt>
          <dd>Từ xưởng sơ chế Đắk Lắk xuyên đêm về TP.HCM</dd>
        </div>
        <div class="strip-item">
          <dt>Sơ chế sạch 100%</dt>
          <dd>Rửa sạch, cắt khúc chuẩn cỡ, không cần đi chợ chiều</dd>
        </div>
        <div class="strip-item">
          <dt>Đủ 5 phần cân bằng</dt>
          <dd>Đạm · Rau · Canh · Tinh bột · Trái cây theo khẩu vị nhà</dd>
        </div>
      </dl>
    </div>
  </section>
</template>

<script setup>
import { ArrowRight } from 'lucide-vue-next';
import { figmaImg } from '../../shared/utils/assets';

const heroImage = figmaImg('meal-mam-com-viet.webp');
</script>

<style scoped>
.hero {
  background: var(--cream-warm);
  color: var(--ink-dark);
  padding: clamp(28px, 4vw, 56px) 0 0;
  border-bottom: 1px solid var(--line);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: clamp(24px, 4vw, 56px);
  align-items: center;
  padding-bottom: clamp(28px, 4vw, 52px);
}

.hero-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}

.hero-index {
  display: inline-flex;
  align-items: flex-start;
  gap: 8px;
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.06em;
  line-height: 1.45;
  color: var(--muted);
  margin: 0 0 16px;
}

.origin-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--green-d);
  flex-shrink: 0;
  margin-top: 5px;
}

.hero-title {
  font-size: var(--text-hero);
  font-weight: 600;
  line-height: 1.14;
  letter-spacing: -0.01em;
  color: var(--ink-dark);
  margin: 0 0 18px;
  text-wrap: balance;
}

.h1-accent {
  font-style: italic;
  font-weight: 600;
  color: var(--red-orange-d);
}

.hero-lead {
  font-size: var(--text-lead);
  line-height: 1.65;
  color: var(--muted);
  max-width: 50ch;
  margin: 0 0 28px;
  text-wrap: pretty;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 22px;
}

.hero-cta-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 24px;
  border-radius: 999px;
  background: var(--red-orange-d);
  color: var(--text-on-accent);
  font-size: var(--text-body);
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.18s ease, transform 0.18s ease;
}

.hero-cta-primary:hover {
  background: var(--red-orange-dd);
}

.hero-cta-primary :deep(svg) {
  display: block;
  flex-shrink: 0;
}

.hero-cta-secondary {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-size: var(--text-meta);
  font-weight: 600;
  color: var(--ink-dark);
  text-decoration: underline;
  text-decoration-color: var(--line-strong);
  text-underline-offset: 4px;
  transition: color 0.16s ease, text-decoration-color 0.16s ease;
}

.hero-cta-secondary:hover {
  color: var(--red-orange-d);
  text-decoration-color: var(--red-orange-d);
}

.hero-figure {
  margin: 0;
  min-width: 0;
}

.hero-media-frame {
  border-radius: var(--r-md);
  overflow: hidden;
  border: 1px solid var(--line);
  background: var(--sand);
  aspect-ratio: 4 / 3;
}

.hero-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.hero-caption {
  margin-top: 10px;
  font-size: var(--text-meta);
  line-height: 1.5;
  color: var(--muted);
}

/* Bottom hairline editorial strip */
.hero-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--line);
  margin: 0;
}

.strip-item {
  padding: 20px 20px 22px 0;
  display: grid;
  gap: 4px;
}

.strip-item + .strip-item {
  padding-left: 24px;
  border-left: 1px solid var(--line);
}

.strip-item dt {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--ink-dark);
  font-variant-numeric: lining-nums;
}

.strip-item dd {
  margin: 0;
  font-size: var(--text-meta);
  line-height: 1.5;
  color: var(--muted);
}

/* Responsive Tablet & Mobile: Đưa ảnh mâm cơm thật lên ngay màn hình đầu 375x812 */
@media (max-width: 900px) {
  .hero {
    padding-top: 18px;
  }
  .hero-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
    padding-bottom: 24px;
  }
  .hero-figure {
    order: -1;
  }
  .hero-media-frame {
    aspect-ratio: 16 / 10;
    max-height: 230px;
  }
  .hero-caption {
    display: none;
  }
  .hero-index {
    margin-bottom: 10px;
  }
  .hero-title {
    margin-bottom: 12px;
  }
  .hero-lead {
    font-size: var(--text-body);
    line-height: 1.55;
    margin-bottom: 18px;
  }
  .hero-actions {
    width: 100%;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .hero-cta-primary {
    width: 100%;
  }
  .hero-cta-secondary {
    justify-content: center;
    padding-inline: 52px;
    text-align: center;
  }
  .hero-strip {
    grid-template-columns: minmax(0, 1fr);
  }
  .strip-item {
    padding: 14px 0;
  }
  .strip-item + .strip-item {
    padding-left: 0;
    border-left: 0;
    border-top: 1px solid var(--line);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-cta-primary,
  .hero-cta-secondary {
    transition: none;
  }
}
</style>
