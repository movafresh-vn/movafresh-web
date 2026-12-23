<template>
  <div ref="stageRef" class="box-webgl-stage">
    <canvas
      ref="canvasRef"
      class="box-webgl-canvas"
      :aria-label="t('home.box.box3d.webglAria')"
    ></canvas>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { MODEL_SLOTS, resolveModelSlotUrl } from '../../shared/3d/modelRegistry.js';
import { useI18n } from '../../shared/i18n';

const { t } = useI18n();
import {
  canUseWebGL,
  createGrainTexture,
  createStudioRenderer,
  disposeSceneGraph,
  loadGlbOrFallback,
  loadThreeStack,
  mountSceneLoop,
  setupStudioEnvironment,
} from '../../shared/3d/sceneCore.js';

const props = defineProps({
  openProgress: { type: Number, default: 0 },
  manualOpen: { type: Boolean, default: false },
  activeLayer: { type: Number, default: null },
});

const emit = defineEmits(['ready', 'fallback']);

const stageRef = ref(null);
const canvasRef = ref(null);

const desiredOpen = computed(() =>
  props.manualOpen || props.activeLayer !== null
    ? 1
    : Math.min(1, Math.max(0, Number(props.openProgress) || 0)),
);

let targetLayerIdx = props.activeLayer;
watch(
  () => props.activeLayer,
  (val) => {
    targetLayerIdx = typeof val === 'number' ? val : null;
  },
);

let cleanup = null;
let isUnmounted = false;

/** Tạo vân bạc cách nhiệt dập ô trám (map + bumpMap). */
function createQuiltedFoilMaps(THREE) {
  const size = 256;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = '#DBD5C8';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  const step = 32;
  cCtx.strokeStyle = 'rgba(130, 122, 108, 0.55)';
  cCtx.lineWidth = 2;
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 2.5;

  for (let offset = -size; offset <= size * 2; offset += step) {
    cCtx.beginPath();
    cCtx.moveTo(offset, 0);
    cCtx.lineTo(offset + size, size);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(offset, size);
    cCtx.lineTo(offset + size, 0);
    cCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(offset, 0);
    bCtx.lineTo(offset + size, size);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(offset, size);
    bCtx.lineTo(offset + size, 0);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);

  return { map, bumpMap };
}

/**
 * Tạo nhãn thương hiệu Mova Fresh siêu nét 1536x768 đồng bộ 6 sắc Figma.
 */
function createMovaBrandTexture(
  THREE,
  maxAniso = 8,
  { subtitle = 'CHUỖI LẠNH TẬN BẾP · 0–4°C', bgHex = '#11261C' } = {},
) {
  const w = 1536;
  const h = 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 6;
  ctx.strokeRect(52, 52, w - 104, h - 104);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = '800 168px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#F9F7EC';

  // Căn khoảng cách đều 4 ký tự M O V A bằng measureText(), giữ chữ O vòng tròn 2 lớp đồng tâm không đè chữ M
  const letters = ['M', 'O', 'V', 'A'];
  const widths = letters.map((ch) => Math.max(118, ctx.measureText(ch).width));
  const gap = 36;
  const totalWordW = widths.reduce((sum, item) => sum + item, 0) + gap * (letters.length - 1);
  let curX = (w - totalWordW) * 0.5;
  const wordY = h * 0.335;

  letters.forEach((ch, idx) => {
    const cw = widths[idx];
    const cx = curX + cw * 0.5;
    if (ch === 'O') {
      ctx.lineWidth = 20;
      ctx.strokeStyle = '#34D399';
      ctx.beginPath();
      ctx.arc(cx, wordY - 2, 54, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 11;
      ctx.strokeStyle = '#0B9C63';
      ctx.beginPath();
      ctx.arc(cx, wordY - 2, 30, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillText(ch, cx, wordY);
    }
    curX += cw + gap;
  });

  ctx.font = '700 84px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#6EE7B7';
  ctx.fillText('F R E S H', w * 0.5, h * 0.53);

  const subBoxX = w * 0.1;
  const subBoxY = h * 0.67;
  const subBoxW = w * 0.8;
  const subBoxH = 114;
  ctx.fillStyle = '#087A4D';
  ctx.fillRect(subBoxX, subBoxY, subBoxW, subBoxH);
  ctx.strokeStyle = '#A7F3D0';
  ctx.lineWidth = 3;
  ctx.strokeRect(subBoxX, subBoxY, subBoxW, subBoxH);

  ctx.font = '700 46px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#F9F7EC';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2.5px';
  ctx.fillText(subtitle, w * 0.5, subBoxY + subBoxH * 0.5, subBoxW - 56);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/** Tạo tem khay thực phẩm / xốt / đá gel độ phân giải 1024x512 sắc nét, chống lóa. */
function createPackLabelTexture(
  THREE,
  maxAniso = 8,
  { title, sub = '', bg = '#173628', fg = '#F9F7EC', subColor = '#A7F3D0', accent = '#34D399' } = {},
) {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 30, h);

  ctx.strokeStyle = 'rgba(24, 32, 27, 0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = fg;
  ctx.font = title.length > 18 ? '800 50px "Be Vietnam Pro", system-ui, sans-serif' : '800 66px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(title, w * 0.515, sub ? h * 0.39 : h * 0.5, w * 0.86);

  if (sub) {
    ctx.fillStyle = subColor;
    ctx.font = '700 42px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(sub, w * 0.515, h * 0.68, w * 0.86);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function buildProductGradeMovaBox(THREE, RoundedBoxGeometry, maxAniso) {
  const root = new THREE.Group();
  const disposables = [];

  const shellTex = createGrainTexture(THREE, { base: '#173628', grain: '#224A38', size: 256, lines: 120 });
  const { map: foilMap, bumpMap: foilBump } = createQuiltedFoilMaps(THREE);
  const frontLogoTex = createMovaBrandTexture(THREE, maxAniso, { subtitle: t('home.box.box3d.frontStamp') });
  const lidLogoTex = createMovaBrandTexture(THREE, maxAniso, { subtitle: t('home.box.box3d.webglLidSub') });

  const proteinLabelTex = createPackLabelTexture(THREE, maxAniso, {
    title: t('home.box.box3d.webglProteinTitle'),
    sub: t('home.box.box3d.webglProteinSub'),
    bg: '#173628',
    fg: '#F9F7EC',
    subColor: '#A7F3D0',
    accent: '#34D399',
  });
  const vegLabelTex = createPackLabelTexture(THREE, maxAniso, {
    title: t('home.box.box3d.webglVegTitle'),
    sub: t('home.box.box3d.webglVegSub'),
    bg: '#087A4D',
    fg: '#F9F7EC',
    subColor: '#E6F4EC',
    accent: '#6EE7B7',
  });
  const sauceLabelTex = createPackLabelTexture(THREE, maxAniso, {
    title: t('home.box.box3d.webglSauceTag'),
    sub: t('home.box.box3d.webglSauceSub'),
    bg: '#234F3A',
    fg: '#F9F7EC',
    subColor: '#D1FAE5',
    accent: '#34D399',
  });
  const gelLabelTex = createPackLabelTexture(THREE, maxAniso, {
    title: t('home.box.box3d.webglGelTitle'),
    sub: t('home.box.box3d.webglGelSub'),
    bg: '#0F261C',
    fg: '#F9F7EC',
    subColor: '#6EE7B7',
    accent: '#0B9C63',
  });

  disposables.push(
    shellTex,
    foilMap,
    foilBump,
    frontLogoTex,
    lidLogoTex,
    proteinLabelTex,
    vegLabelTex,
    sauceLabelTex,
    gelLabelTex,
  );

  // Vỏ thùng Botanical Forest cao cấp phối viền xanh đêm và chốt champagne bạc
  const outerMat = new THREE.MeshStandardMaterial({
    color: 0x173628,
    map: shellTex,
    roughness: 0.58,
    metalness: 0.08,
  });
  const rimTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0D2017,
    roughness: 0.46,
    metalness: 0.16,
  });
  const foilMat = new THREE.MeshStandardMaterial({
    map: foilMap,
    bumpMap: foilBump,
    bumpScale: 0.012,
    roughness: 0.30,
    metalness: 0.78,
  });
  const metalAlloyMat = new THREE.MeshStandardMaterial({
    color: 0xD8D0C0,
    roughness: 0.28,
    metalness: 0.85,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xD5CEB8,
    roughness: 0.24,
    metalness: 0.82,
  });
  const trayDarkMat = new THREE.MeshStandardMaterial({
    color: 0x11261C,
    roughness: 0.56,
    metalness: 0.08,
  });
  const petLidMat = new THREE.MeshPhysicalMaterial({
    color: 0xF9F7EC,
    roughness: 0.34,
    metalness: 0.02,
    transmission: 0.42,
    transparent: true,
    opacity: 0.32,
    ior: 1.44,
    clearcoat: 0.06,
  });
  const iceGelMat = new THREE.MeshPhysicalMaterial({
    color: 0x62C9BE,
    emissive: 0x0B9C63,
    emissiveIntensity: 0.28,
    roughness: 0.24,
    metalness: 0.04,
    transmission: 0.54,
    transparent: true,
    opacity: 0.88,
    ior: 1.36,
    thickness: 0.38,
  });
  const saucePouchMat = new THREE.MeshStandardMaterial({
    color: 0x0B9C63,
    roughness: 0.28,
    metalness: 0.58,
  });

  const makeMatteLabelMat = (tex) => {
    const m = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.22,
    });
    disposables.push(m);
    return m;
  };

  disposables.push(
    outerMat,
    rimTrimMat,
    foilMat,
    metalAlloyMat,
    brassMat,
    trayDarkMat,
    petLidMat,
    iceGelMat,
    saucePouchMat,
  );

  const W = 1.88;
  const H = 1.02;
  const D = 1.38;
  const T = 0.075;

  const shellGroup = new THREE.Group();
  const addRounded = (gw, gh, gd, r, px, py, pz, mat, parent = shellGroup) => {
    const geo = new RoundedBoxGeometry(gw, gh, gd, 4, r);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(px, py, pz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Thân thùng & gờ khớp
  addRounded(W, T, D, 0.028, 0, -H / 2 + T / 2, 0, outerMat);
  addRounded(W, H, T, 0.032, 0, 0, D / 2 - T / 2, outerMat);
  addRounded(W, H, T, 0.032, 0, 0, -D / 2 + T / 2, outerMat);
  addRounded(T, H, D - T * 1.4, 0.032, -W / 2 + T / 2, 0, 0, outerMat);
  addRounded(T, H, D - T * 1.4, 0.032, W / 2 - T / 2, 0, 0, outerMat);

  const rimH = 0.045;
  addRounded(W + 0.03, rimH, 0.09, 0.018, 0, H / 2 - 0.01, D / 2 - T / 2, rimTrimMat);
  addRounded(W + 0.03, rimH, 0.09, 0.018, 0, H / 2 - 0.01, -D / 2 + T / 2, rimTrimMat);
  addRounded(0.09, rimH, D + 0.02, 0.018, -W / 2 + T / 2, H / 2 - 0.01, 0, rimTrimMat);
  addRounded(0.09, rimH, D + 0.02, 0.018, W / 2 - T / 2, H / 2 - 0.01, 0, rimTrimMat);

  // Lót bạc cách nhiệt dập ô trám lòng trong
  const iW = W - T * 2 - 0.01;
  const iH = H - T - 0.02;
  const iD = D - T * 2 - 0.01;
  const lt = 0.02;
  addRounded(iW, lt, iD, 0.008, 0, -H / 2 + T + lt / 2, 0, foilMat);
  addRounded(iW, iH, lt, 0.008, 0, 0.01, iD / 2 - lt / 2, foilMat);
  addRounded(iW, iH, lt, 0.008, 0, 0.01, -iD / 2 + lt / 2, foilMat);
  addRounded(lt, iH, iD, 0.008, -iW / 2 + lt / 2, 0.01, 0, foilMat);
  addRounded(lt, iH, iD, 0.008, iW / 2 - lt / 2, 0.01, 0, foilMat);

  // Logo mặt trước thân thùng
  const badgePlaneGeo = new THREE.PlaneGeometry(1.16, 0.58);
  disposables.push(badgePlaneGeo);
  const frontBadge = new THREE.Mesh(badgePlaneGeo, makeMatteLabelMat(frontLogoTex));
  frontBadge.position.set(0, 0.01, D / 2 + 0.004);
  shellGroup.add(frontBadge);

  // 2 chốt gài & 2 quai xách hai bên
  for (const sx of [-0.48, 0.48]) {
    addRounded(0.14, 0.14, 0.036, 0.014, sx, H / 2 - 0.04, D / 2 + 0.018, metalAlloyMat);
    addRounded(0.08, 0.03, 0.042, 0.008, sx, H / 2 + 0.005, D / 2 + 0.022, brassMat);
  }
  for (const side of [-1, 1]) {
    const hx = side * (W / 2 + 0.024);
    addRounded(0.045, 0.075, 0.42, 0.02, hx, 0.16, 0, metalAlloyMat);
    addRounded(0.035, 0.14, 0.52, 0.015, side * (W / 2 + 0.004), 0.16, 0, rimTrimMat);
  }
  root.add(shellGroup);

  // Nắp thùng mở góc 68°
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H / 2 + 0.01, -D / 2 + T / 2);
  const lidThick = 0.115;
  addRounded(W + 0.05, lidThick, D + 0.05, 0.036, 0, lidThick / 2, D / 2 - T / 2, outerMat, lidPivot);
  addRounded(iW + 0.02, 0.02, iD + 0.02, 0.008, 0, -0.004, D / 2 - T / 2, foilMat, lidPivot);

  const lidTopGeo = new THREE.PlaneGeometry(1.18, 0.59);
  disposables.push(lidTopGeo);
  const lidTopLogo = new THREE.Mesh(lidTopGeo, makeMatteLabelMat(lidLogoTex));
  lidTopLogo.rotation.x = -Math.PI / 2;
  lidTopLogo.position.set(0, lidThick + 0.004, D / 2 - T / 2);
  lidPivot.add(lidTopLogo);
  root.add(lidPivot);

  // 4 TẦNG ĐÓNG GÓI ĐỒNG BỘ MÀU BOTANICAL FOREST
  const trayLayers = [];
  const createHighlightFrame = (fw, fd, yPos) => {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x34D399,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const ringGeo = new THREE.RingGeometry(Math.max(fw, fd) * 0.52, Math.max(fw, fd) * 0.56, 48);
    ringGeo.rotateX(-Math.PI / 2);
    disposables.push(ringMat, ringGeo);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = yPos;
    return { ring, ringMat };
  };

  // [3] Tầng đáy: Đá gel -18°C & Khay bạc lót
  const gelLayer = new THREE.Group();
  const gelW = 1.46;
  const gelD = 0.98;
  addRounded(gelW + 0.06, 0.032, gelD + 0.06, 0.014, 0, -0.35, 0, foilMat, gelLayer);
  addRounded(gelW, 0.145, gelD, 0.042, 0, -0.27, 0, iceGelMat, gelLayer);

  const gelLblGeo = new THREE.PlaneGeometry(0.9, 0.42);
  disposables.push(gelLblGeo);
  const gelLbl = new THREE.Mesh(gelLblGeo, makeMatteLabelMat(gelLabelTex));
  gelLbl.rotation.x = -Math.PI / 2;
  gelLbl.position.set(0, -0.194, 0);
  gelLayer.add(gelLbl);

  const gelHighlight = createHighlightFrame(gelW, gelD, -0.36);
  gelLayer.add(gelHighlight.ring);
  root.add(gelLayer);
  trayLayers[3] = { group: gelLayer, baseLift: 0.56, highlightRing: gelHighlight.ring, highlightMat: gelHighlight.ringMat };

  // [2] Tầng 3: 3 túi xốt Mova Fresh ép biên
  const sauceLayer = new THREE.Group();
  const pouchLblGeo = new THREE.PlaneGeometry(0.32, 0.16);
  const pouchLblMat = makeMatteLabelMat(sauceLabelTex);
  disposables.push(pouchLblGeo);

  [-0.42, 0, 0.42].forEach((px, idx) => {
    const pouchGrp = new THREE.Group();
    pouchGrp.position.set(px, -0.09 + idx * 0.008, (idx - 1) * 0.045);
    pouchGrp.rotation.y = (idx - 1) * 0.12;
    pouchGrp.rotation.z = (idx - 1) * -0.03;

    addRounded(0.36, 0.064, 0.46, 0.025, 0, 0, 0, saucePouchMat, pouchGrp);
    addRounded(0.38, 0.012, 0.52, 0.005, 0, 0, 0, brassMat, pouchGrp);

    const lbl = new THREE.Mesh(pouchLblGeo, pouchLblMat);
    lbl.rotation.x = -Math.PI / 2;
    lbl.position.set(0, 0.035, 0);
    pouchGrp.add(lbl);
    sauceLayer.add(pouchGrp);
  });
  const sauceHighlight = createHighlightFrame(1.3, 0.85, -0.14);
  sauceLayer.add(sauceHighlight.ring);
  root.add(sauceLayer);
  trayLayers[2] = { group: sauceLayer, baseLift: 0.88, highlightRing: sauceHighlight.ring, highlightMat: sauceHighlight.ringMat };

  // [1] Tầng 2: Khay rau củ & trái cây tem Fresh Green
  const vegLayer = new THREE.Group();
  const trayW = 1.44;
  const trayD = 0.96;
  const vegLeafMat = new THREE.MeshStandardMaterial({ color: 0x0B9C63, roughness: 0.62 });
  const vegTomatoMat = new THREE.MeshStandardMaterial({ color: 0x34D399, roughness: 0.48 });
  const fruitGoldMat = new THREE.MeshStandardMaterial({ color: 0xA7F3D0, roughness: 0.52 });
  disposables.push(vegLeafMat, vegTomatoMat, fruitGoldMat);

  addRounded(trayW, 0.085, trayD, 0.032, 0, 0.07, 0, trayDarkMat, vegLayer);
  addRounded(0.58, 0.052, 0.72, 0.024, -0.34, 0.13, 0, vegLeafMat, vegLayer);
  addRounded(0.38, 0.048, 0.34, 0.022, 0.25, 0.128, -0.18, vegTomatoMat, vegLayer);
  addRounded(0.38, 0.048, 0.34, 0.022, 0.25, 0.128, 0.19, fruitGoldMat, vegLayer);
  addRounded(trayW + 0.02, 0.026, trayD + 0.02, 0.018, 0, 0.165, 0, petLidMat, vegLayer);

  const vegBandGeo = new THREE.PlaneGeometry(0.96, 0.44);
  disposables.push(vegBandGeo);
  const vegBand = new THREE.Mesh(vegBandGeo, makeMatteLabelMat(vegLabelTex));
  vegBand.rotation.x = -Math.PI / 2;
  vegBand.position.set(0, 0.182, 0);
  vegLayer.add(vegBand);

  const vegHighlight = createHighlightFrame(trayW, trayD, 0.02);
  vegLayer.add(vegHighlight.ring);
  root.add(vegLayer);
  trayLayers[1] = { group: vegLayer, baseLift: 1.24, highlightRing: vegHighlight.ring, highlightMat: vegHighlight.ringMat };

  // [0] Tầng 1: Khay đạm tươi hút chân không tem Botanical Forest
  const proteinLayer = new THREE.Group();
  const porkMat = new THREE.MeshStandardMaterial({ color: 0x2F6349, roughness: 0.54, metalness: 0.04 });
  const beefMat = new THREE.MeshStandardMaterial({ color: 0x173628, roughness: 0.6, metalness: 0.04 });
  disposables.push(porkMat, beefMat);

  addRounded(trayW, 0.09, trayD, 0.032, 0, 0.26, 0, trayDarkMat, proteinLayer);
  addRounded(0.56, 0.068, 0.72, 0.024, -0.33, 0.322, 0, porkMat, proteinLayer);
  addRounded(0.54, 0.068, 0.72, 0.024, 0.33, 0.322, 0, beefMat, proteinLayer);
  addRounded(trayW - 0.02, 0.02, trayD - 0.02, 0.014, 0, 0.365, 0, petLidMat, proteinLayer);

  const protBandGeo = new THREE.PlaneGeometry(0.96, 0.44);
  disposables.push(protBandGeo);
  const protBand = new THREE.Mesh(protBandGeo, makeMatteLabelMat(proteinLabelTex));
  protBand.rotation.x = -Math.PI / 2;
  protBand.position.set(0, 0.379, 0);
  proteinLayer.add(protBand);

  const protHighlight = createHighlightFrame(trayW, trayD, 0.21);
  proteinLayer.add(protHighlight.ring);
  root.add(proteinLayer);
  trayLayers[0] = { group: proteinLayer, baseLift: 1.58, highlightRing: protHighlight.ring, highlightMat: protHighlight.ringMat };

  const layerLiftSmooth = [0, 0, 0, 0];

  root.userData.applyOpenness = (t, activeIdx, dt, elapsed = 0) => {
    const clamped = Math.min(1, Math.max(0, t));
    const lidFactor = Math.min(1, clamped / 0.54);
    const lidEased = 1 - Math.pow(1 - lidFactor, 3);
    lidPivot.rotation.x = -lidEased * ((68 * Math.PI) / 180);

    const lerpRate = Math.min(1, (dt || 0.016) * 7.8);
    trayLayers.forEach((layer, idx) => {
      if (!layer) return;
      // Staggered elevation mượt từ tầng 1 -> tầng 4 sau khi nắp thùng mở lên
      const delay = idx * 0.065;
      const localEx = Math.min(1, Math.max(0, (clamped - (0.18 + delay)) / 0.56));
      const exEased = 1 - Math.pow(1 - localEx, 2.5);

      const isFocused = activeIdx === idx;
      const goalExtra = isFocused ? 0.16 : 0;
      layerLiftSmooth[idx] += (goalExtra - layerLiftSmooth[idx]) * lerpRate;
      layer.group.position.y = exEased * layer.baseLift + layerLiftSmooth[idx];

      if (layer.highlightMat) {
        const goalOp = isFocused ? 0.94 : 0.0;
        layer.highlightMat.opacity += (goalOp - layer.highlightMat.opacity) * lerpRate;
      }
      if (layer.highlightRing) {
        const pulse = isFocused ? 1 + 0.045 * Math.sin(elapsed * 3.8) : 1;
        layer.highlightRing.scale.setScalar(pulse);
      }
    });
  };

  root.userData.disposables = disposables;
  return root;
}

onMounted(async () => {
  if (!canUseWebGL() || !stageRef.value || !canvasRef.value) {
    emit('fallback');
    return;
  }

  let currentOpen = desiredOpen.value;

  try {
    const [stack, { OrbitControls }, { RoundedBoxGeometry }] = await Promise.all([
      loadThreeStack(),
      import('three/examples/jsm/controls/OrbitControls.js'),
      import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
    ]);
    if (isUnmounted || !stageRef.value || !canvasRef.value) return;

    const { THREE, RoomEnvironment } = stack;
    const width = stageRef.value.clientWidth || 740;
    const height = stageRef.value.clientHeight || 560;

    const renderer = createStudioRenderer(THREE, canvasRef.value, {
      width,
      height,
      exposure: 1.06,
    });
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / Math.max(1, height), 0.1, 45);
    camera.position.set(2.95, 2.9, 4.35);

    const envCleanup = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.68,
      keyIntensity: 2.1,
      keyColor: 0xF5FFF9,
      rimColor: 0x34D399,
      rimIntensity: 1.75,
      fillColor: 0x173628,
      hemiSkyColor: 0xF9F7EC,
      bottomColor: 0x0B9C63,
      bottomIntensity: 0.32,
    });

    // Mặt sàn ảo nhận bóng đổ mềm ShadowMaterial trên nền Cream
    const floorGeo = new THREE.PlaneGeometry(14, 14);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.2 });
    const floorShadowPlane = new THREE.Mesh(floorGeo, floorMat);
    floorShadowPlane.position.y = -1.36;
    floorShadowPlane.receiveShadow = true;
    scene.add(floorShadowPlane);

    const slot = MODEL_SLOTS.movaThermalBox;
    const { group: boxGroup } = await loadGlbOrFallback(
      stack,
      resolveModelSlotUrl('movaThermalBox'),
      () => buildProductGradeMovaBox(THREE, RoundedBoxGeometry, maxAniso),
      { targetSize: slot.targetSize },
    );

    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [envCleanup, floorGeo, floorMat]);
      return;
    }

    boxGroup.scale.multiplyScalar(1.04);
    boxGroup.position.y = -0.66;
    scene.add(boxGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    renderer.domElement.style.touchAction = 'pan-y';
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = 1.42;
    controls.target.set(0, 0.25, 0);
    controls.update();

    const loop = mountSceneLoop(stageRef.value, renderer, camera, {
      onFrame(elapsed, dt) {
        currentOpen += (desiredOpen.value - currentOpen) * Math.min(1, (dt || 0.016) * 5.2);

        if (typeof boxGroup.userData.applyOpenness === 'function') {
          boxGroup.userData.applyOpenness(currentOpen, targetLayerIdx, dt, elapsed);
        } else {
          boxGroup.rotation.y = Math.sin(elapsed * 0.32) * 0.14 + currentOpen * 0.38;
        }

        boxGroup.position.y = -0.66 + Math.sin(elapsed * 1.05) * 0.016;
        controls.target.y = 0.12 + currentOpen * 0.44;
        controls.update();

        renderer.render(scene, camera);
      },
    });

    loop.renderOnce();
    emit('ready');

    cleanup = () => {
      controls.dispose();
      loop.dispose();
      const extra = [envCleanup, floorGeo, floorMat, ...(boxGroup.userData.disposables || [])];
      disposeSceneGraph(scene, renderer, extra);
    };
  } catch {
    emit('fallback');
  }
});

onBeforeUnmount(() => {
  isUnmounted = true;
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
});
</script>

<style scoped>
.box-webgl-stage {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 560px;
}

.box-webgl-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: pan-y;
}

.box-webgl-canvas:active {
  cursor: grabbing;
}

@media (max-width: 900px) {
  .box-webgl-stage {
    min-height: 300px;
    height: 300px;
  }
}
</style>
