<template>
  <div
    ref="stageRef"
    class="box3d-stage"
    :class="{
      'is-open': isOpen,
      'is-reduced': reducedMotion,
      'is-scroll-css': cssScrollSupported && !litePerf
    }"
  >
    <div class="box3d-toolbar">
      <div class="box3d-status">
        <span class="temp-pill num"><Snowflake :size="14" aria-hidden="true" /> 0°C – 4°C</span>
        <span class="hint-text">{{ t('home.box.box3d.hint') }}</span>
      </div>
      <div class="box3d-controls">
        <button
          type="button"
          class="box-ctrl-btn"
          :aria-pressed="isOpen ? 'true' : 'false'"
          @click="toggleOpen"
        >
          {{ isOpen ? t('home.box.box3d.closeLid') : t('home.box.box3d.openLid') }}
        </button>
        <button
          type="button"
          class="box-ctrl-btn ghost"
          @click="cycleAngle"
        >
          {{ t('home.box.box3d.anglePrefix', { angle: angleLabel }) }}
        </button>
      </div>
    </div>

    <div
      class="box3d-viewport"
      role="button"
      tabindex="0"
      :aria-label="isOpen ? t('home.box.box3d.closeAria') : t('home.box.box3d.openAria')"
      @pointermove="onStageMove"
      @pointerleave="onStageLeave"
      @click="toggleOpen"
      @keydown.enter.prevent="toggleOpen"
      @keydown.space.prevent="toggleOpen"
    >
      <div class="iso-scene" :class="`angle-${angleIdx}`" :style="sceneTiltStyle">
        <!-- Nắp hộp xanh ngọc nâng lên mượt mà khi mở -->
        <div class="iso-lid-wrap" aria-hidden="true">
          <svg viewBox="0 0 320 92" class="iso-lid-svg">
            <defs>
              <linearGradient id="movaLidTop" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#0B9C63" />
                <stop offset="100%" stop-color="#087A4D" />
              </linearGradient>
              <linearGradient id="movaLidLip" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#065F3C" />
                <stop offset="100%" stop-color="#087A4D" />
              </linearGradient>
            </defs>
            <!-- Mặt trên nắp (Isometric 3/4) -->
            <polygon
              points="46,18 266,18 302,52 18,52"
              fill="url(#movaLidTop)"
              stroke="#065F3C"
              stroke-width="2"
              stroke-linejoin="round"
            />
            <!-- Viền sáng trên mặt nắp -->
            <polygon
              points="54,23 258,23 288,48 32,48"
              fill="none"
              stroke="rgba(255,255,255,0.24)"
              stroke-width="1.2"
            />
            <!-- Mép trước nắp -->
            <rect
              x="18"
              y="52"
              width="284"
              height="18"
              rx="5"
              fill="url(#movaLidLip)"
              stroke="#054C30"
              stroke-width="1.8"
            />
            <!-- Dải niêm phong chữ thẳng nét -->
            <rect x="78" y="30" width="164" height="16" rx="8" fill="rgba(24,32,27,0.34)" />
            <text
              x="160"
              y="41"
              text-anchor="middle"
              fill="#F9F7EC"
              font-size="7.5"
              font-weight="700"
              letter-spacing="0.6"
            >
              {{ t('home.box.box3d.lidTape') }}
            </text>
          </svg>
        </div>

        <!-- 4 khay xếp lớp tách tầng khi mở nắp -->
        <div class="iso-layers" :aria-hidden="!isOpen ? 'true' : 'false'">
          <div
            v-for="(layer, idx) in layers"
            :key="layer.id"
            class="iso-layer-card"
            :class="`layer-${idx}`"
          >
            <span class="layer-tray-chip" :class="`tray-${idx}`" aria-hidden="true"></span>
            <div class="layer-copy">
              <div class="layer-head">
                <span class="layer-pill">{{ layer.tag }}</span>
                <b>{{ layer.title }}</b>
              </div>
              <small>{{ layer.desc }}</small>
            </div>
          </div>
        </div>

        <!-- Thân thùng bảo ôn xanh rừng đậm isometric 2.5D -->
        <div class="iso-body-wrap">
          <div class="iso-shadow" aria-hidden="true"></div>
          <svg viewBox="0 0 320 124" class="iso-body-svg" aria-hidden="true">
            <defs>
              <linearGradient id="movaShellFront" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#173628" />
                <stop offset="100%" stop-color="#0F261C" />
              </linearGradient>
              <linearGradient id="movaShellInner" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#E6EFE9" />
                <stop offset="100%" stop-color="#CDDDD3" />
              </linearGradient>
            </defs>

            <!-- Lòng thùng cách nhiệt lót bạc -->
            <polygon
              points="46,6 274,6 296,24 24,24"
              fill="url(#movaShellInner)"
              stroke="#234F3A"
              stroke-width="1.6"
              stroke-linejoin="round"
            />
            <!-- Đường vân ô trám cách nhiệt -->
            <path
              d="M66,9 L50,22 M106,9 L90,22 M146,9 L130,22 M186,9 L170,22 M226,9 L210,22 M266,9 L250,22"
              stroke="rgba(23,54,40,0.24)"
              stroke-width="1"
            />

            <!-- Quai xách hai bên -->
            <rect x="12" y="42" width="12" height="32" rx="5" fill="#234F3A" stroke="#0F261C" stroke-width="1.5" />
            <rect x="296" y="42" width="12" height="32" rx="5" fill="#234F3A" stroke="#0F261C" stroke-width="1.5" />

            <!-- Thân hộp xanh rừng đậm -->
            <rect
              x="22"
              y="22"
              width="276"
              height="92"
              rx="10"
              fill="url(#movaShellFront)"
              stroke="#0F261C"
              stroke-width="2"
            />
            <!-- Viền miệng hộp -->
            <rect x="20" y="20" width="280" height="8" rx="4" fill="#234F3A" />

            <!-- Chốt gài kim loại ánh ngọc -->
            <rect x="82" y="20" width="16" height="14" rx="3" fill="#6EE7B7" stroke="#0F261C" stroke-width="1.2" />
            <rect x="222" y="20" width="16" height="14" rx="3" fill="#6EE7B7" stroke="#0F261C" stroke-width="1.2" />
          </svg>

          <!-- Tem mặt trước sắc nét, thẳng trục, không bao giờ lật ngược -->
          <div class="iso-front-badge">
            <img :src="logoUrl" alt="Mova Fresh" class="badge-logo" />
            <span class="badge-sub">{{ t('home.box.box3d.frontStamp') }}</span>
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
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();
const logoUrl = figmaImg('brand-logo-full.svg');

const LAYER_IDS = ['protein', 'greens', 'sauce', 'gel'];
const layers = computed(() => {
  const list = t('home.box.box3d.layers');
  return Array.isArray(list) ? list.map((l, idx) => ({ ...l, id: LAYER_IDS[idx] || String(idx) })) : [];
});

const stageRef = ref(null);
const manualOpen = ref(null);
const scrollProgress = ref(0.85);
const angleIdx = ref(0);
const hoverTilt = ref({ x: 0, y: 0 });
const litePerf = ref(false);
const reducedMotion = ref(false);
const cssScrollSupported = ref(false);

const angleLabel = computed(() => {
  const names = t('home.box.box3d.angles');
  return Array.isArray(names) ? (names[angleIdx.value] || '') : '';
});

const isOpen = computed(() => (manualOpen.value !== null ? manualOpen.value : scrollProgress.value >= 0.32));

const sceneTiltStyle = computed(() => {
  if (litePerf.value || reducedMotion.value) return undefined;
  const { x, y } = hoverTilt.value;
  if (!x && !y) return undefined;
  return {
    transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
  };
});

function toggleOpen() {
  manualOpen.value = !isOpen.value;
}

function cycleAngle() {
  angleIdx.value = (angleIdx.value + 1) % 3;
}

function onStageMove(e) {
  if (litePerf.value || reducedMotion.value) return;
  if (!window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches) return;
  const rect = e.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const px = (e.clientX - rect.left) / rect.width - 0.5;
  const py = (e.clientY - rect.top) / rect.height - 0.5;
  hoverTilt.value = { x: px * 8, y: py * 5 };
}

function onStageLeave() {
  hoverTilt.value = { x: 0, y: 0 };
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

  if (reduced || isZaloMiniApp()) {
    manualOpen.value = false;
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
  background: var(--warm-cream, #F9F7EC);
  border: 1px solid rgba(24, 32, 27, 0.16);
  border-radius: var(--r-card, 16px);
  padding: 20px;
  color: var(--warm-ink, #18201B);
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
  background: var(--green-d, #087A4D);
  color: var(--text-on-primary, #FFFFFF);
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
  color: var(--editorial-sage, #3E5247);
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
  border: 1px solid var(--editorial-forest, #173628);
  background: var(--editorial-forest, #173628);
  color: var(--warm-cream, #F9F7EC);
  font-size: var(--text-meta);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background .15s ease, transform .15s ease, color .15s ease;
}

.box-ctrl-btn:hover {
  background: var(--editorial-emerald, #087A4D);
  border-color: var(--editorial-emerald, #087A4D);
  color: var(--warm-cream, #F9F7EC);
}

.box-ctrl-btn.ghost {
  background: transparent;
  color: var(--editorial-forest, #173628);
  border-color: rgba(23, 54, 40, 0.24);
}

.box-ctrl-btn.ghost:hover {
  background: var(--editorial-mint-soft, #E6F4EC);
  color: var(--editorial-forest, #173628);
}

/* Isometric 2.5D Viewport */
.box3d-viewport {
  position: relative;
  min-height: 280px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 16px;
  background: radial-gradient(circle at 50% 42%, rgba(52, 211, 153, 0.18) 0%, #EFF6F1 68%, #E4EFE8 100%);
  border: 1px solid rgba(23, 54, 40, 0.14);
  padding: 20px 16px;
  cursor: pointer;
  transition: min-height 0.35s ease, padding 0.35s ease;
}

.box3d-stage.is-open .box3d-viewport {
  min-height: 440px;
  padding: 24px 16px 20px;
}

.iso-scene {
  position: relative;
  width: min(340px, 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}

.iso-scene.angle-1 {
  transform: scale(1.03) translateY(2px);
}

.iso-scene.angle-2 {
  transform: scale(0.97) translateY(-4px);
}

/* Nắp hộp */
.iso-lid-wrap {
  position: relative;
  z-index: 4;
  width: 100%;
  max-width: 312px;
  margin-bottom: -44px;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), margin-bottom 0.35s ease;
  pointer-events: none;
}

.box3d-stage.is-open .iso-lid-wrap {
  margin-bottom: 6px;
  transform: translateY(-6px) scale(0.95);
}

.iso-lid-svg {
  display: block;
  width: 100%;
  height: auto;
  filter: drop-shadow(0 8px 16px rgba(6, 95, 60, 0.22));
}

/* 4 khay xếp lớp tách tầng */
.iso-layers {
  position: relative;
  z-index: 3;
  width: 100%;
  max-width: 304px;
  display: grid;
  gap: 5px;
  max-height: 0;
  opacity: 0;
  overflow: hidden;
  transform: translateY(14px) scale(0.96);
  transition: max-height 0.35s ease, opacity 0.28s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), margin-bottom 0.35s ease;
  pointer-events: none;
}

.box3d-stage.is-open .iso-layers {
  max-height: 230px;
  opacity: 1;
  transform: translateY(0) scale(1);
  margin-bottom: -10px;
}

.iso-layer-card {
  background: rgba(255, 253, 248, 0.96);
  border: 1px solid rgba(24, 32, 27, 0.14);
  border-radius: 10px;
  padding: 6px 10px;
  display: flex;
  align-items: center;
  gap: 9px;
  box-shadow: 0 6px 14px rgba(38, 30, 20, 0.1);
}

.iso-layer-card.layer-0 { border-left: 4px solid #173628; }
.iso-layer-card.layer-1 { border-left: 4px solid #0B9C63; }
.iso-layer-card.layer-2 { border-left: 4px solid #234F3A; }
.iso-layer-card.layer-3 { border-left: 4px solid #087A4D; }

.layer-tray-chip {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  flex-shrink: 0;
}

.layer-tray-chip.tray-0 { background: #173628; }
.layer-tray-chip.tray-1 { background: #0B9C63; }
.layer-tray-chip.tray-2 { background: #234F3A; }
.layer-tray-chip.tray-3 { background: #087A4D; }

.layer-copy {
  min-width: 0;
  display: grid;
  gap: 2px;
}

.layer-head {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.layer-pill {
  font-size: 10px;
  font-weight: 700;
  color: var(--warm-cream, #F9F7EC);
  background: var(--editorial-forest, #173628);
  padding: 1px 6px;
  border-radius: 999px;
  white-space: nowrap;
}

.layer-copy b {
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--warm-ink, #18201B);
}

.layer-copy small {
  font-size: 11px;
  line-height: 1.3;
  color: var(--editorial-sage, #3E5247);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Thân hộp nâu đậm */
.iso-body-wrap {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 312px;
}

.iso-shadow {
  position: absolute;
  left: 10%;
  right: 10%;
  bottom: 2px;
  height: 18px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(24, 32, 27, 0.28) 0%, rgba(24, 32, 27, 0) 72%);
  pointer-events: none;
}

.iso-body-svg {
  position: relative;
  display: block;
  width: 100%;
  height: auto;
}

.iso-front-badge {
  position: absolute;
  left: 50%;
  top: 56%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  text-align: center;
  pointer-events: none;
  width: 80%;
}

.badge-logo {
  width: 84px;
  height: auto;
  display: block;
  filter: brightness(0) invert(1);
}

.badge-sub {
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: #6EE7B7;
  background: rgba(17, 38, 28, 0.78);
  border: 1px solid rgba(110, 231, 183, 0.36);
  padding: 2px 8px;
  border-radius: 999px;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .box3d-stage {
    padding: 14px;
  }
  .box3d-controls {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    width: 100%;
  }
  .box-ctrl-btn {
    min-height: 40px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-size: clamp(11.5px, 3.1vw, 13px);
    padding: 6px 8px;
    white-space: nowrap;
  }
  .box3d-viewport {
    min-height: 228px;
    padding: 14px 10px;
  }
  .box3d-stage.is-open .box3d-viewport {
    min-height: 352px;
    padding: 16px 10px 14px;
  }
  .iso-lid-wrap {
    max-width: 270px;
    margin-bottom: -38px;
  }
  .box3d-stage.is-open .iso-lid-wrap {
    margin-bottom: 4px;
    transform: translateY(-2px) scale(0.92);
  }
  .iso-layers {
    max-width: 286px;
    gap: 4px;
  }
  .box3d-stage.is-open .iso-layers {
    max-height: 210px;
    margin-bottom: -8px;
  }
  .iso-layer-card {
    padding: 5px 8px;
    gap: 7px;
  }
  .layer-copy b {
    font-size: 11.5px;
  }
  .layer-copy small {
    display: none;
  }
  .iso-body-wrap {
    max-width: 270px;
  }
  .badge-logo {
    width: 72px;
  }
  .badge-sub {
    font-size: 8.5px;
    padding: 1.5px 7px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .box3d-viewport,
  .iso-scene,
  .iso-lid-wrap,
  .iso-layers,
  .box-ctrl-btn {
    transition: none;
  }
}
</style>
