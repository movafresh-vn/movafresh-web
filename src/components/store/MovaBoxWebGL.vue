<template>
  <div ref="stageRef" class="box-webgl-stage">
    <canvas
      ref="canvasRef"
      class="box-webgl-canvas"
      aria-label="Mô hình 3D thùng bảo ôn MOVA Fresh — kéo để xoay"
    ></canvas>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { MODEL_SLOTS, resolveModelSlotUrl } from '../../shared/3d/modelRegistry.js';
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

/** Tạo vân bạc cách nhiệt dập ô trám (map + bumpMap) độ phân giải cao. */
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

  cCtx.fillStyle = '#C9C4BA';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  const step = 32;
  cCtx.strokeStyle = 'rgba(135, 130, 122, 0.55)';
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

/** Tạo nhãn thương hiệu MOVA FRESH độ phân giải 1024x512 cho thân thùng & nắp thùng. */
function createMovaBrandTexture(THREE, { subtitle = 'ĐẮK LẮK → TP.HCM · 0–4°C', bgHex = '#1D2922' } = {}) {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  // Đường khung vàng đồng tinh xảo trên tem mặt thùng
  ctx.strokeStyle = 'rgba(216, 183, 126, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, w - 84, h - 84);

  // Chữ MOVA + chữ O màu cam thương hiệu + FRESH bên dưới
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = '800 108px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#F3EDE2';
  ctx.fillText('M   V A', w * 0.5, h * 0.36);

  // Biểu tượng chữ O kép đặc trưng của MOVA
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#F89122';
  ctx.beginPath();
  ctx.arc(w * 0.448, h * 0.355, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#F25A29';
  ctx.beginPath();
  ctx.arc(w * 0.448, h * 0.355, 20, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '700 54px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#D8B77E';
  ctx.fillText('F R E S H', w * 0.5, h * 0.56);

  // Nhãn tuyến lạnh nổi bật bên dưới
  ctx.fillStyle = 'rgba(243, 237, 226, 0.1)';
  ctx.fillRect(w * 0.2, h * 0.69, w * 0.6, 62);
  ctx.strokeStyle = 'rgba(216, 183, 126, 0.48)';
  ctx.lineWidth = 2;
  ctx.strokeRect(w * 0.2, h * 0.69, w * 0.6, 62);

  ctx.font = '700 28px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#F3EDE2';
  ctx.fillText(subtitle, w * 0.5, h * 0.69 + 31);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Tạo nhãn sắc nét cho tem khay rau/đạm, túi xốt MOVA hoặc khối đá gel. */
function createPackLabelTexture(THREE, { title, sub = '', bg = '#1C7C4E', fg = '#FFFFFF', accent = '#D8B77E' } = {}) {
  const w = 512;
  const h = 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 14, h);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = fg;
  ctx.font = '800 32px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(title, w * 0.52, sub ? h * 0.4 : h * 0.5);

  if (sub) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 22px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(sub, w * 0.52, h * 0.7);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildProductGradeMovaBox(THREE, RoundedBoxGeometry) {
  const root = new THREE.Group();
  const disposables = [];

  const mossTex = createGrainTexture(THREE, { base: '#1D2922', grain: '#26362C', size: 256, lines: 120 });
  const { map: foilMap, bumpMap: foilBump } = createQuiltedFoilMaps(THREE);
  const frontLogoTex = createMovaBrandTexture(THREE);
  const lidLogoTex = createMovaBrandTexture(THREE, { subtitle: 'CHUỖI LẠNH KHÉP KÍN 0–4°C' });

  const proteinLabelTex = createPackLabelTexture(THREE, {
    title: 'ĐẠM TƯƠI SƠ CHẾ',
    sub: 'HÚT CHÂN KHÔNG 1 BỮA',
    bg: '#C84722',
    fg: '#FFFDF8',
  });
  const vegLabelTex = createPackLabelTexture(THREE, {
    title: 'RAU CỦ & TRÁI CÂY',
    sub: 'RỬA SẠCH SỤC OZONE',
    bg: '#176D45',
    fg: '#FFFDF8',
  });
  const sauceLabelTex = createPackLabelTexture(THREE, {
    title: 'XỐT MOVA',
    sub: 'CÔ ĐẶC CHUẨN GRAM',
    bg: '#2A2219',
    fg: '#D8B77E',
    accent: '#D95326',
  });
  const gelLabelTex = createPackLabelTexture(THREE, {
    title: 'ĐÁ GEL GIỮ LẠNH -18°C',
    sub: 'GIỮ MÁT 6–8 GIỜ',
    bg: '#3B7B77',
    fg: '#F3EDE2',
    accent: '#B9E3DE',
  });

  disposables.push(
    mossTex,
    foilMap,
    foilBump,
    frontLogoTex,
    lidLogoTex,
    proteinLabelTex,
    vegLabelTex,
    sauceLabelTex,
    gelLabelTex,
  );

  // Vật liệu công nghiệp
  const outerMat = new THREE.MeshStandardMaterial({
    color: 0x1d2922,
    map: mossTex,
    roughness: 0.65,
    metalness: 0.08,
  });
  const rimTrimMat = new THREE.MeshStandardMaterial({
    color: 0x26352c,
    roughness: 0.48,
    metalness: 0.16,
  });
  const foilMat = new THREE.MeshStandardMaterial({
    map: foilMap,
    bumpMap: foilBump,
    bumpScale: 0.012,
    roughness: 0.32,
    metalness: 0.78,
  });
  const metalAlloyMat = new THREE.MeshStandardMaterial({
    color: 0xb0a798,
    roughness: 0.34,
    metalness: 0.84,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd8b77e,
    roughness: 0.32,
    metalness: 0.8,
  });
  const trayDarkMat = new THREE.MeshStandardMaterial({
    color: 0x151917,
    roughness: 0.56,
    metalness: 0.12,
  });
  const petLidMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef5f2,
    roughness: 0.14,
    metalness: 0.04,
    transmission: 0.52,
    transparent: true,
    opacity: 0.52,
    ior: 1.44,
    clearcoat: 0.55,
  });
  const iceGelMat = new THREE.MeshPhysicalMaterial({
    color: 0x8cd5d0,
    roughness: 0.25,
    metalness: 0.04,
    transmission: 0.55,
    transparent: true,
    opacity: 0.86,
    ior: 1.36,
    thickness: 0.36,
  });
  const saucePouchMat = new THREE.MeshStandardMaterial({
    color: 0xd8b77e,
    roughness: 0.28,
    metalness: 0.55,
  });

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

  // Kích thước thùng thực tế (1.88 x 1.06 x 1.38) phóng to cân đối
  const W = 1.88;
  const H = 1.04;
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

  // Thân thùng 4 vách bo góc + đáy
  addRounded(W, T, D, 0.028, 0, -H / 2 + T / 2, 0, outerMat);
  addRounded(W, H, T, 0.032, 0, 0, D / 2 - T / 2, outerMat);
  addRounded(W, H, T, 0.032, 0, 0, -D / 2 + T / 2, outerMat);
  addRounded(T, H, D - T * 1.4, 0.032, -W / 2 + T / 2, 0, 0, outerMat);
  addRounded(T, H, D - T * 1.4, 0.032, W / 2 - T / 2, 0, 0, outerMat);

  // Gờ khớp mép trên thân thùng (rim collar)
  const rimH = 0.045;
  addRounded(W + 0.03, rimH, 0.09, 0.018, 0, H / 2 - 0.01, D / 2 - T / 2, rimTrimMat);
  addRounded(W + 0.03, rimH, 0.09, 0.018, 0, H / 2 - 0.01, -D / 2 + T / 2, rimTrimMat);
  addRounded(0.09, rimH, D + 0.02, 0.018, -W / 2 + T / 2, H / 2 - 0.01, 0, rimTrimMat);
  addRounded(0.09, rimH, D + 0.02, 0.018, W / 2 - T / 2, H / 2 - 0.01, 0, rimTrimMat);

  // Lót bạc cách nhiệt ô trám toàn bộ lòng trong thùng
  const iW = W - T * 2 - 0.01;
  const iH = H - T - 0.02;
  const iD = D - T * 2 - 0.01;
  const lt = 0.02;
  addRounded(iW, lt, iD, 0.008, 0, -H / 2 + T + lt / 2, 0, foilMat);
  addRounded(iW, iH, lt, 0.008, 0, 0.01, iD / 2 - lt / 2, foilMat);
  addRounded(iW, iH, lt, 0.008, 0, 0.01, -iD / 2 + lt / 2, foilMat);
  addRounded(lt, iH, iD, 0.008, -iW / 2 + lt / 2, 0.01, 0, foilMat);
  addRounded(lt, iH, iD, 0.008, iW / 2 - lt / 2, 0.01, 0, foilMat);

  // Tem thương hiệu MOVA FRESH sắc nét trên mặt trước thân thùng
  const badgePlaneGeo = new THREE.PlaneGeometry(1.06, 0.53);
  const badgeMat = new THREE.MeshStandardMaterial({
    map: frontLogoTex,
    roughness: 0.55,
    metalness: 0.06,
  });
  disposables.push(badgePlaneGeo, badgeMat);
  const frontBadge = new THREE.Mesh(badgePlaneGeo, badgeMat);
  frontBadge.position.set(0, 0.02, D / 2 + 0.003);
  shellGroup.add(frontBadge);

  // 2 chốt gài kim loại mờ phía trước + quai xách công nghiệp 2 bên
  for (const sx of [-0.46, 0.46]) {
    addRounded(0.14, 0.14, 0.036, 0.014, sx, H / 2 - 0.04, D / 2 + 0.018, metalAlloyMat);
    addRounded(0.08, 0.03, 0.042, 0.008, sx, H / 2 + 0.005, D / 2 + 0.022, brassMat);
  }
  for (const side of [-1, 1]) {
    const hx = side * (W / 2 + 0.024);
    addRounded(0.045, 0.075, 0.42, 0.02, hx, 0.18, 0, metalAlloyMat);
    addRounded(0.035, 0.14, 0.52, 0.015, side * (W / 2 + 0.004), 0.18, 0, rimTrimMat);
  }
  root.add(shellGroup);

  // Nắp thùng dày bo góc + lót bạc mặt trong + bản lề sau mở góc 68°
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H / 2 + 0.01, -D / 2 + T / 2);
  const lidThick = 0.115;
  addRounded(W + 0.05, lidThick, D + 0.05, 0.036, 0, lidThick / 2, D / 2 - T / 2, outerMat, lidPivot);
  addRounded(iW + 0.02, 0.02, iD + 0.02, 0.008, 0, -0.004, D / 2 - T / 2, foilMat, lidPivot);

  // Logo MOVA FRESH in trên đỉnh nắp thùng
  const lidTopGeo = new THREE.PlaneGeometry(1.18, 0.59);
  const lidTopMat = new THREE.MeshStandardMaterial({
    map: lidLogoTex,
    roughness: 0.55,
    metalness: 0.06,
  });
  disposables.push(lidTopGeo, lidTopMat);
  const lidTopLogo = new THREE.Mesh(lidTopGeo, lidTopMat);
  lidTopLogo.rotation.x = -Math.PI / 2;
  lidTopLogo.position.set(0, lidThick + 0.003, D / 2 - T / 2);
  lidPivot.add(lidTopLogo);
  root.add(lidPivot);

  // TẠO 4 TẦNG ĐÓNG GÓI CHUẨN NHÀ MÁY (mapping 0..3 khớp với 4 dòng mô tả bên phải!)
  const trayLayers = []; // index theo BoxInsideSection: [0: Đạm, 1: Rau, 2: Xốt, 3: Đá gel]
  const createHighlightFrame = (fw, fd, yPos) => {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd8b77e,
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

  // --- [3] TẦNG ĐÁY: ĐÁ GEL GIỮ LẠNH -18°C + SƯƠNG LẠNH ---
  const gelLayer = new THREE.Group();
  const gelW = 1.44;
  const gelD = 0.98;
  addRounded(gelW, 0.13, gelD, 0.045, 0, -0.32, 0, iceGelMat, gelLayer);
  const gelLblGeo = new THREE.PlaneGeometry(0.68, 0.25);
  const gelLblMat = new THREE.MeshStandardMaterial({ map: gelLabelTex, roughness: 0.4 });
  disposables.push(gelLblGeo, gelLblMat);
  const gelLbl = new THREE.Mesh(gelLblGeo, gelLblMat);
  gelLbl.rotation.x = -Math.PI / 2;
  gelLbl.position.set(0, -0.253, 0);
  gelLayer.add(gelLbl);

  // Hạt sương lạnh vi mô quanh khối đá gel
  const frostCount = 42;
  const fPos = new Float32Array(frostCount * 3);
  for (let i = 0; i < frostCount; i += 1) {
    fPos[i * 3] = (Math.random() - 0.5) * 1.38;
    fPos[i * 3 + 1] = -0.22 + Math.random() * 0.22;
    fPos[i * 3 + 2] = (Math.random() - 0.5) * 0.92;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = new THREE.PointsMaterial({
    color: 0xcbeee9,
    size: 0.032,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(fGeo, fMat);
  gelLayer.add(new THREE.Points(fGeo, fMat));
  const gelHighlight = createHighlightFrame(gelW, gelD, -0.39);
  gelLayer.add(gelHighlight.ring);
  root.add(gelLayer);
  trayLayers[3] = { group: gelLayer, baseLift: 0.08, highlightMat: gelHighlight.ringMat };

  // --- [2] TẦNG XỐT: 3 TÚI XỐT MOVA ÉP BIÊN ÁNH KIM ---
  const sauceLayer = new THREE.Group();
  const pouchLblGeo = new THREE.PlaneGeometry(0.32, 0.13);
  const pouchLblMat = new THREE.MeshStandardMaterial({ map: sauceLabelTex, roughness: 0.42, metalness: 0.2 });
  disposables.push(pouchLblGeo, pouchLblMat);

  [-0.4, 0, 0.4].forEach((px, idx) => {
    const pouchGrp = new THREE.Group();
    pouchGrp.position.set(px, -0.11 + idx * 0.01, (idx - 1) * 0.05);
    pouchGrp.rotation.y = (idx - 1) * 0.14;
    pouchGrp.rotation.z = (idx - 1) * -0.04;

    // Thân túi phồng nhẹ + mép ép biên dẹt hai đầu
    addRounded(0.36, 0.068, 0.48, 0.028, 0, 0, 0, saucePouchMat, pouchGrp);
    addRounded(0.38, 0.014, 0.54, 0.005, 0, 0, 0, brassMat, pouchGrp);

    const lbl = new THREE.Mesh(pouchLblGeo, pouchLblMat);
    lbl.rotation.x = -Math.PI / 2;
    lbl.position.set(0, 0.036, 0);
    pouchGrp.add(lbl);
    sauceLayer.add(pouchGrp);
  });
  const sauceHighlight = createHighlightFrame(1.3, 0.85, -0.16);
  sauceLayer.add(sauceHighlight.ring);
  root.add(sauceLayer);
  trayLayers[2] = { group: sauceLayer, baseLift: 0.42, highlightMat: sauceHighlight.ringMat };

  // --- [1] TẦNG RAU CỦ & TRÁI CÂY: KHAY PET TRONG SUỐT + TEM XANH LÁ ---
  const vegLayer = new THREE.Group();
  const trayW = 1.44;
  const trayD = 0.96;
  const vegLeafMat = new THREE.MeshStandardMaterial({ color: 0x2b6240, roughness: 0.65 });
  const vegTomatoMat = new THREE.MeshStandardMaterial({ color: 0xb64227, roughness: 0.52 });
  const fruitGoldMat = new THREE.MeshStandardMaterial({ color: 0xd1a23f, roughness: 0.56 });
  disposables.push(vegLeafMat, vegTomatoMat, fruitGoldMat);

  // Khay đáy dẹt bo góc
  addRounded(trayW, 0.09, trayD, 0.032, 0, 0.07, 0, trayDarkMat, vegLayer);
  // Phần rau sơ chế dẹt gọn trong khay (không phải cục tròn đồ chơi)
  addRounded(0.58, 0.055, 0.72, 0.025, -0.34, 0.135, 0, vegLeafMat, vegLayer);
  addRounded(0.38, 0.05, 0.34, 0.022, 0.25, 0.132, -0.18, vegTomatoMat, vegLayer);
  addRounded(0.38, 0.05, 0.34, 0.022, 0.25, 0.132, 0.19, fruitGoldMat, vegLayer);
  // Nắp PET trong suốt mờ
  addRounded(trayW + 0.02, 0.032, trayD + 0.02, 0.02, 0, 0.17, 0, petLidMat, vegLayer);

  const vegBandGeo = new THREE.PlaneGeometry(0.92, 0.34);
  const vegBandMat = new THREE.MeshStandardMaterial({ map: vegLabelTex, roughness: 0.45 });
  disposables.push(vegBandGeo, vegBandMat);
  const vegBand = new THREE.Mesh(vegBandGeo, vegBandMat);
  vegBand.rotation.x = -Math.PI / 2;
  vegBand.position.set(0, 0.189, 0);
  vegLayer.add(vegBand);

  const vegHighlight = createHighlightFrame(trayW, trayD, 0.02);
  vegLayer.add(vegHighlight.ring);
  root.add(vegLayer);
  trayLayers[1] = { group: vegLayer, baseLift: 0.78, highlightMat: vegHighlight.ringMat };

  // --- [0] TẦNG ĐẠM (TRÊN CÙNG): KHAY HÚT CHÂN KHÔNG + TEM CAM ĐẤT NUNG ---
  const proteinLayer = new THREE.Group();
  const porkMat = new THREE.MeshStandardMaterial({ color: 0x9c4635, roughness: 0.58, metalness: 0.05 });
  const beefMat = new THREE.MeshStandardMaterial({ color: 0x732d25, roughness: 0.62, metalness: 0.05 });
  disposables.push(porkMat, beefMat);

  addRounded(trayW, 0.095, trayD, 0.032, 0, 0.28, 0, trayDarkMat, proteinLayer);
  // 2 phần đạm cắt khối vuông vức bên trong khay hút chân không
  addRounded(0.56, 0.072, 0.72, 0.024, -0.33, 0.345, 0, porkMat, proteinLayer);
  addRounded(0.54, 0.072, 0.72, 0.024, 0.33, 0.345, 0, beefMat, proteinLayer);
  // Màng hút chân không trong suốt phủ căng mặt khay
  addRounded(trayW - 0.02, 0.022, trayD - 0.02, 0.015, 0, 0.39, 0, petLidMat, proteinLayer);

  const protBandGeo = new THREE.PlaneGeometry(0.92, 0.34);
  const protBandMat = new THREE.MeshStandardMaterial({ map: proteinLabelTex, roughness: 0.45 });
  disposables.push(protBandGeo, protBandMat);
  const protBand = new THREE.Mesh(protBandGeo, protBandMat);
  protBand.rotation.x = -Math.PI / 2;
  protBand.position.set(0, 0.404, 0);
  proteinLayer.add(protBand);

  const protHighlight = createHighlightFrame(trayW, trayD, 0.23);
  proteinLayer.add(protHighlight.ring);
  root.add(proteinLayer);
  trayLayers[0] = { group: proteinLayer, baseLift: 1.15, highlightMat: protHighlight.ringMat };

  const layerLiftSmooth = [0, 0, 0, 0];

  root.userData.applyOpenness = (t, activeIdx, dt) => {
    const clamped = Math.min(1, Math.max(0, t));
    // Nắp mở mượt 0° -> 68°
    const lidFactor = Math.min(1, clamped / 0.58);
    const lidEased = 1 - Math.pow(1 - lidFactor, 3);
    lidPivot.rotation.x = -lidEased * ((68 * Math.PI) / 180);

    // 4 khay nâng tách lớp rõ rệt theo trục Y
    const ex = Math.max(0, (clamped - 0.22) / 0.78);
    const exEased = 1 - Math.pow(1 - ex, 2.3);

    const lerpRate = Math.min(1, (dt || 0.016) * 7.5);
    trayLayers.forEach((layer, idx) => {
      if (!layer) return;
      const isFocused = activeIdx === idx;
      const goalExtra = isFocused ? 0.14 : 0;
      layerLiftSmooth[idx] += (goalExtra - layerLiftSmooth[idx]) * lerpRate;
      layer.group.position.y = exEased * layer.baseLift + layerLiftSmooth[idx];

      if (layer.highlightMat) {
        const goalOp = isFocused ? 0.85 : 0.0;
        layer.highlightMat.opacity += (goalOp - layer.highlightMat.opacity) * lerpRate;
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
    const width = stageRef.value.clientWidth || 720;
    const height = stageRef.value.clientHeight || 480;

    const renderer = createStudioRenderer(THREE, canvasRef.value, {
      width,
      height,
      exposure: 1.06,
    });
    const scene = new THREE.Scene();

    // Camera 3/4 sản phẩm bao trọn cả thân hộp logo, 4 khay nâng và nắp mở 68°
    const camera = new THREE.PerspectiveCamera(36, width / Math.max(1, height), 0.1, 45);
    camera.position.set(2.95, 2.48, 3.88);

    const envCleanup = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.65,
      keyIntensity: 2.15,
      rimColor: 0xd8b77e,
      rimIntensity: 2.2,
      fillColor: 0x2e4e3a,
    });

    const slot = MODEL_SLOTS.movaThermalBox;
    const { group: boxGroup } = await loadGlbOrFallback(
      stack,
      resolveModelSlotUrl('movaThermalBox'),
      () => buildProductGradeMovaBox(THREE, RoundedBoxGeometry),
      { targetSize: slot.targetSize },
    );

    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [envCleanup]);
      return;
    }

    // Phóng to thùng cân đối để giữ đầy đủ logo phía dưới & 4 tầng khay phía trên
    boxGroup.scale.multiplyScalar(1.16);
    boxGroup.position.y = -0.56;
    scene.add(boxGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    renderer.domElement.style.touchAction = 'pan-y';
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false; // Không khóa cuộn trang dọc
    controls.enablePan = false;
    controls.minPolarAngle = 0.38;
    controls.maxPolarAngle = 1.44;
    controls.target.set(0, 0.22, 0);
    controls.update();

    const loop = mountSceneLoop(stageRef.value, renderer, camera, {
      onFrame(elapsed, dt) {
        currentOpen += (desiredOpen.value - currentOpen) * Math.min(1, (dt || 0.016) * 5.2);

        if (typeof boxGroup.userData.applyOpenness === 'function') {
          boxGroup.userData.applyOpenness(currentOpen, targetLayerIdx, dt);
        } else {
          boxGroup.rotation.y = Math.sin(elapsed * 0.32) * 0.14 + currentOpen * 0.38;
        }

        boxGroup.position.y = -0.56 + Math.sin(elapsed * 1.05) * 0.018;
        controls.target.y = 0.14 + currentOpen * 0.3;
        controls.update();

        renderer.render(scene, camera);
      },
    });

    loop.renderOnce();
    emit('ready');

    cleanup = () => {
      controls.dispose();
      loop.dispose();
      const extra = [envCleanup, ...(boxGroup.userData.disposables || [])];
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
  min-height: 540px;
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
    min-height: 360px;
  }
}
</style>
