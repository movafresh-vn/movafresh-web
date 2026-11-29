<template>
  <div
    ref="stageRef"
    class="box3d-stage"
    :class="{
      'is-open': isOpen,
      'is-reduced': reducedMotion,
      'is-scroll-css': cssScrollSupported && !litePerf
    }"
    :style="stageStyle"
  >
    <div class="box3d-toolbar">
      <div class="box3d-status">
        <span class="temp-pill num"><Snowflake :size="14" aria-hidden="true" /> 0°C – 4°C</span>
        <span class="hint-text">Chạm vào hộp hoặc bấm nút để đóng/mở nắp</span>
      </div>
      <div class="box3d-controls">
        <button
          type="button"
          class="box-ctrl-btn"
          :aria-pressed="isOpen ? 'true' : 'false'"
          @click="toggleOpen"
        >
          {{ isOpen ? 'Đóng nắp hộp' : 'Mở nắp hộp 3D' }}
        </button>
        <button
          type="button"
          class="box-ctrl-btn ghost"
          @click="cycleAngle"
        >
          ↻ Góc nhìn ({{ angleLabel }})
        </button>
      </div>
    </div>

    <div
      class="box3d-viewport"
      role="button"
      tabindex="0"
      :aria-label="isOpen ? 'Đóng nắp hộp 3D MOVA' : 'Mở nắp hộp 3D MOVA'"
      @pointermove="onStageMove"
      @pointerleave="onStageLeave"
      @click="toggleOpen"
      @keydown.enter.prevent="toggleOpen"
      @keydown.space.prevent="toggleOpen"
    >
      <!-- Sân khấu CSS 3D GPU (tương thích mượt 60fps trên cả Mobile 375px, Desktop & Zalo Mini App) -->
      <div class="cube-scene" :style="cubeTransform">
        <!-- Bóng đổ dưới sàn 3D -->
        <div class="box-floor-shadow" aria-hidden="true"></div>

        <!-- Khung hộp cách nhiệt -->
        <div class="carton-body">
          <div class="face face-front">
            <img :src="logoUrl" alt="MOVA FRESH" class="box-logo" />
            <span class="face-stamp">ĐẮK LẮK → TP.HCM · 0–4°C</span>
          </div>
          <div class="face face-side">
            <span class="side-badge">BB-THUNG-01</span>
            <span class="side-sub">3 lớp giữ nhiệt 6 giờ</span>
          </div>
          <div class="face face-inner"></div>
        </div>

        <!-- Nắp hộp quay mở/đóng từ bản lề sau theo biến --open-p (0 -> 1) -->
        <div class="carton-lid">
          <div class="lid-top">
            <span class="lid-tape">NIÊM PHONG CHUỖI LẠNH MOVA</span>
          </div>
        </div>

        <!-- 4 tầng nguyên liệu bung độ sâu 3D khi mở nắp, thu gọn vào hộp khi đóng -->
        <div class="exploded-stack">
          <div
            v-for="(layer, idx) in layers"
            :key="layer.id"
            class="stack-layer"
            :class="`layer-${idx}`"
          >
            <span class="layer-pill">{{ layer.tag }}</span>
            <div class="layer-copy">
              <b>{{ layer.title }}</b>
              <small>{{ layer.desc }}</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { Snowflake } from 'lucide-vue-next';
import { isZaloMiniApp } from '../../services/zaloMiniApp';
import { figmaImg } from '../../shared/utils/assets';

const logoUrl = figmaImg('brand-logo-full.svg');

const layers = [
  {
    id: 'protein',
    tag: 'Tầng 1 · Hút chân không',
    title: 'Đạm tươi sơ chế Đắk Lắk',
    desc: 'Thịt heo thảo mộc, bò Chư Sê, cá bớp Vũng Tàu định lượng chuẩn gram.'
  },
  {
    id: 'greens',
    tag: 'Tầng 2 · Khay rau củ & quả',
    title: 'Rau củ sạch & Trái cây IQF',
    desc: 'Rau hữu cơ rửa sạch cắt khúc; chuối chín cây hoặc vải thiều IQF.'
  },
  {
    id: 'sauce',
    tag: 'Tầng 3 · Độc quyền',
    title: 'Gói xốt MOVA đặc biệt',
    desc: 'Pha sẵn chuẩn vị từng món; không đóng gói mắm muối dầu ăn thừa thãi.'
  },
  {
    id: 'gel',
    tag: 'Tầng đáy · Bảo ôn',
    title: 'Đá gel -18°C & Túi xốp bạc',
    desc: 'Giữ nhiệt độ 0–4°C ổn định suốt chuyến xe lạnh xuyên đêm.'
  }
];

const stageRef = ref(null);
const manualOpen = ref(null); // null = theo cuộn trang, true/false = người dùng tự chọn
const scrollProgress = ref(0.85); // 0..1
const angleIdx = ref(0);
const hoverTilt = ref({ rx: 0, ry: 0 });
const litePerf = ref(false);
const reducedMotion = ref(false);
const cssScrollSupported = ref(false);

const angles = [
  { label: 'Mặc định', rx: -16, ry: -22 },
  { label: 'Chính diện', rx: -10, ry: 0 },
  { label: 'Từ trên', rx: -28, ry: 16 }
];

const angleLabel = computed(() => angles[angleIdx.value].label);
const isOpen = computed(() => (manualOpen.value !== null ? manualOpen.value : scrollProgress.value >= 0.32));
const effectiveProgress = computed(() => {
  if (manualOpen.value === true) return 1;
  if (manualOpen.value === false) return 0;
  return scrollProgress.value;
});

const stageStyle = computed(() => ({
  '--open-p': effectiveProgress.value.toFixed(3)
}));

const cubeTransform = computed(() => {
  const base = angles[angleIdx.value];
  const rx = base.rx + hoverTilt.value.rx;
  const ry = base.ry + hoverTilt.value.ry;
  return {
    transform: `rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`
  };
});

function toggleOpen() {
  manualOpen.value = !isOpen.value;
}

function cycleAngle() {
  angleIdx.value = (angleIdx.value + 1) % angles.length;
}

function onStageMove(e) {
  if (litePerf.value || reducedMotion.value) return;
  if (!window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches) return;
  const rect = e.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const px = (e.clientX - rect.left) / rect.width - 0.5;
  const py = (e.clientY - rect.top) / rect.height - 0.5;
  hoverTilt.value = {
    rx: -py * 10,
    ry: px * 14
  };
}

function onStageLeave() {
  hoverTilt.value = { rx: 0, ry: 0 };
}

let observer = null;
function updateScrollProgress() {
  if (!stageRef.value || litePerf.value || reducedMotion.value) return;
  const rect = stageRef.value.getBoundingClientRect();
  const vh = window.innerHeight || 800;
  const raw = (vh * 0.88 - rect.top) / (vh * 0.52);
  scrollProgress.value = Math.max(0, Math.min(1, raw));
}

onMounted(() => {
  const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  reducedMotion.value = reduced;
  litePerf.value = Boolean(isZaloMiniApp() || reduced);
  cssScrollSupported.value = typeof CSS !== 'undefined' && CSS.supports?.('(animation-timeline: view()) and (animation-range: entry)');

  if (reduced) {
    manualOpen.value = true;
    return;
  }

  if (isZaloMiniApp()) {
    manualOpen.value = true;
    return;
  }

  if (typeof IntersectionObserver !== 'undefined' && stageRef.value) {
    observer = new IntersectionObserver((entries) => {
      if (entries.some((x) => x.isIntersecting)) {
        window.addEventListener('scroll', updateScrollProgress, { passive: true });
        updateScrollProgress();
      } else {
        window.removeEventListener('scroll', updateScrollProgress);
      }
    }, { threshold: 0 });
    observer.observe(stageRef.value);
    updateScrollProgress();
  }
});

onUnmounted(() => {
  if (observer) observer.disconnect();
  window.removeEventListener('scroll', updateScrollProgress);
});
</script>

<style scoped>
.box3d-stage {
  --box-w: 268px;
  --box-h: 98px;
  --box-d: 144px;
  --box-half-d: 72px;
  --box-half-w: 134px;
  --lid-w: 276px;
  --lid-h: 136px;
  --stack-w: 272px;
  background: var(--cinema-surface, #121815);
  border: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.14));
  border-radius: var(--r-card);
  padding: 20px;
  color: var(--cinema-ink, #F3EDE2);
}

.box3d-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.box3d-status {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.temp-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(162, 212, 207, 0.12);
  color: #B9E3DE;
  border: 1px solid rgba(162, 212, 207, 0.28);
  font-size: var(--text-micro);
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
}
.temp-pill :deep(svg) {
  flex-shrink: 0;
  display: block;
}

.hint-text {
  font-size: var(--text-meta);
  color: var(--cinema-muted, #A7A092);
  font-weight: 500;
}

.box3d-controls {
  display: flex;
  gap: var(--mob-gap-actions, 10px);
  flex-wrap: wrap;
}

.box-ctrl-btn {
  min-height: var(--touch-min-h, 44px);
  padding: 8px var(--btn-pad-x, 16px);
  border-radius: var(--r-pill, 999px);
  border: 1px solid var(--cinema-gold, #D8B77E);
  background: rgba(216, 183, 126, 0.16);
  color: var(--cinema-ink, #F3EDE2);
  font-size: var(--text-meta);
  font-weight: 600;
  cursor: pointer;
  transition: background .15s ease, transform .15s ease;
}

.box-ctrl-btn:hover {
  background: var(--cinema-ember, #D95326);
  border-color: var(--cinema-ember, #D95326);
}

.box-ctrl-btn.ghost {
  background: var(--cinema-surface-2, #161D19);
  color: var(--cinema-ink, #F3EDE2);
  border-color: var(--cinema-hairline, rgba(243, 237, 226, 0.2));
}

.box-ctrl-btn.ghost:hover {
  background: rgba(216, 183, 126, 0.12);
}

.box3d-viewport {
  position: relative;
  min-height: 472px;
  display: grid;
  place-items: end center;
  perspective: 1150px;
  overflow: hidden;
  border-radius: 16px;
  background: radial-gradient(circle at 50% 35%, #1A231E 0%, #101613 68%, #0A0E0C 100%);
  border: 1px solid var(--cinema-hairline, rgba(243, 237, 226, 0.12));
  padding: 36px 16px 24px;
  cursor: pointer;
}

/* Sân khấu CSS 3D */
.cube-scene {
  position: relative;
  width: min(420px, 100%);
  height: 392px;
  transform-style: preserve-3d;
  transition: transform .35s cubic-bezier(.22, 1, .36, 1);
  will-change: transform;
}

.box-floor-shadow {
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 4px;
  height: 36px;
  background: radial-gradient(ellipse at center, rgba(40, 37, 31, .28) 0%, transparent 72%);
  transform: translate3d(0, 0, -40px) rotateX(84deg);
  pointer-events: none;
}

.carton-body {
  position: absolute;
  left: 50%;
  bottom: 10px;
  width: var(--box-w);
  height: var(--box-h);
  margin-left: calc(var(--box-half-w) * -1);
  transform-style: preserve-3d;
}

.face {
  position: absolute;
  inset: 0;
  border-radius: 10px;
}

.face-front {
  background: linear-gradient(155deg, #F3EDE2 0%, #DFD5C2 100%);
  border: 2px solid #B59D6D;
  transform: translate3d(0, 0, var(--box-half-d));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  box-shadow: inset 0 -6px 14px rgba(10, 14, 12, 0.14);
}

.box-logo {
  width: 92px;
  height: auto;
}

.face-stamp {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--forest);
  background: var(--green-soft);
  padding: 2px 9px;
  border-radius: 999px;
  white-space: nowrap;
}

.face-side {
  width: var(--box-d);
  left: auto;
  right: calc(var(--box-half-d) * -1);
  background: linear-gradient(180deg, #E7DEC8 0%, #D9CEB4 100%);
  border: 2px solid #C8B899;
  transform: rotateY(90deg) translate3d(0, 0, var(--box-half-w));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  text-align: center;
  padding: 8px;
}

.side-badge {
  font-size: var(--text-micro);
  font-weight: 700;
  color: var(--brown);
}

.side-sub {
  font-size: var(--text-micro);
  color: var(--muted);
}

.face-inner {
  background: linear-gradient(180deg, #283318 0%, #52652B 100%);
  border: 2px solid #C8B899;
  transform: translate3d(0, 0, calc(var(--box-half-d) * -1));
}

/* Nắp hộp quay mở từ bản lề sau theo biến --open-p (0 -> 1) */
.carton-lid {
  position: absolute;
  left: 50%;
  bottom: calc(var(--box-h) + 10px);
  width: var(--lid-w);
  height: var(--lid-h);
  margin-left: calc(var(--lid-w) / -2);
  transform-origin: center bottom;
  transform: translate3d(0, 0, calc(var(--box-half-d) * -1)) rotateX(calc(-90deg + var(--open-p, 0.5) * 116deg));
  transform-style: preserve-3d;
  transition: transform .42s cubic-bezier(.22, 1, .36, 1);
  pointer-events: none;
}

.lid-top {
  position: absolute;
  inset: 0;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--green-d) 0%, var(--green) 100%);
  border: 2px solid var(--green-dd);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 10px;
  box-shadow: 0 12px 24px rgba(6, 95, 60, .2);
}

.lid-tape {
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--text-on-primary);
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.32);
  padding: 4px 11px;
  border-radius: 999px;
  white-space: nowrap;
}

/* Các tầng nguyên liệu bung độ sâu gọn gàng phía trên miệng hộp khi mở */
.exploded-stack {
  position: absolute;
  left: 50%;
  bottom: calc(var(--box-h) + 16px);
  width: var(--stack-w);
  margin-left: calc(var(--stack-w) / -2);
  display: grid;
  gap: 6px;
  transform-style: preserve-3d;
  opacity: calc(min(1, var(--open-p, 0.5) * 1.8));
  transition: opacity .28s ease;
  pointer-events: none;
}

.stack-layer {
  background: rgba(22, 29, 25, 0.96);
  border: 1.5px solid rgba(216, 183, 126, 0.34);
  border-radius: 11px;
  padding: 6px 10px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45);
  transition: transform .45s cubic-bezier(.22, 1, .36, 1), opacity .35s ease;
}

.stack-layer.layer-0 {
  transform: translate3d(0, calc((1 - var(--open-p, 0.5)) * 72px), calc(var(--open-p, 0.5) * 44px));
  border-left: 5px solid var(--red-orange-d);
}
.stack-layer.layer-1 {
  transform: translate3d(0, calc((1 - var(--open-p, 0.5)) * 52px), calc(var(--open-p, 0.5) * 38px));
  border-left: 5px solid var(--green-d);
}
.stack-layer.layer-2 {
  transform: translate3d(0, calc((1 - var(--open-p, 0.5)) * 32px), calc(var(--open-p, 0.5) * 32px));
  border-left: 5px solid var(--orange);
}
.stack-layer.layer-3 {
  transform: translate3d(0, calc((1 - var(--open-p, 0.5)) * 12px), calc(var(--open-p, 0.5) * 26px));
  border-left: 5px solid var(--blue);
}

.layer-pill {
  font-size: var(--text-micro);
  font-weight: 700;
  color: var(--cinema-gold, #D8B77E);
  background: rgba(216, 183, 126, 0.12);
  border: 1px solid rgba(216, 183, 126, 0.25);
  padding: 1px 7px;
  border-radius: 999px;
  white-space: nowrap;
}

.layer-copy {
  display: grid;
  gap: 1px;
  min-width: 0;
  width: 100%;
}

.layer-copy b {
  font-size: var(--text-meta);
  line-height: 1.25;
  color: var(--cinema-ink, #F3EDE2);
}

.layer-copy small {
  font-size: var(--text-micro);
  line-height: 1.3;
  color: var(--cinema-muted, #A7A092);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (max-width: 768px) {
  .box3d-stage {
    --box-w: 214px;
    --box-h: 72px;
    --box-d: 108px;
    --box-half-d: 54px;
    --box-half-w: 107px;
    --lid-w: 222px;
    --lid-h: 98px;
    --stack-w: 234px;
    padding: 14px;
  }
  .box3d-controls {
    width: 100%;
  }
  .box-ctrl-btn {
    flex: 1 1 auto;
    justify-content: center;
    text-align: center;
    font-size: var(--text-meta);
    padding: 8px 12px;
  }
  .box3d-viewport {
    min-height: 456px;
    padding: 96px 8px 18px;
    perspective: 920px;
  }
  .cube-scene {
    height: 332px;
  }
  .box-logo {
    width: 74px;
  }
  .face-stamp {
    font-size: var(--text-micro);
    padding: 2px 7px;
  }
  .lid-tape {
    font-size: var(--text-micro);
    padding: 3px 8px;
  }
  .exploded-stack {
    gap: 4px;
  }
  .stack-layer {
    padding: 4px 8px;
    border-radius: 9px;
  }
  .layer-pill {
    font-size: var(--text-micro);
  }
  .layer-copy b {
    font-size: var(--text-micro);
  }
  .layer-copy small {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cube-scene,
  .carton-lid,
  .exploded-stack,
  .stack-layer,
  .box-ctrl-btn {
    transition: none;
  }
}
</style>
