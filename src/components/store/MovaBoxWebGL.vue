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

/**
 * Tạo nhãn thương hiệu MOVA FRESH siêu nét 1536x768, chữ phụ lớn rõ trên nền tối tương phản cao.
 */
function createMovaBrandTexture(
  THREE,
  maxAniso = 8,
  { subtitle = 'ĐẮK LẮK → TP.HCM · 0–4°C', bgHex = '#18241D' } = {},
) {
  const w = 1536;
  const h = 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(216, 183, 126, 0.48)';
  ctx.lineWidth = 5;
  ctx.strokeRect(52, 52, w - 104, h - 104);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = '800 170px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#F3EDE2';
  ctx.fillText('M   V A', w * 0.5, h * 0.34);

  // Vòng chữ O cam thương hiệu
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#F89122';
  ctx.beginPath();
  ctx.arc(w * 0.422, h * 0.335, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#F25A29';
  ctx.beginPath();
  ctx.arc(w * 0.422, h * 0.335, 31, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '700 84px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#D8B77E';
  ctx.fillText('F R E S H', w * 0.5, h * 0.54);

  // Dải nhãn tuyến lạnh nền đậm, cỡ chữ lớn 48px đọc sắc nét trên 1440x900
  ctx.fillStyle = '#0D1410';
  ctx.fillRect(w * 0.14, h * 0.68, w * 0.72, 108);
  ctx.strokeStyle = 'rgba(216, 183, 126, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(w * 0.14, h * 0.68, w * 0.72, 108);

  ctx.font = '700 46px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#FFFDF8';
  ctx.fillText(subtitle, w * 0.5, h * 0.68 + 54);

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
  { title, sub = '', bg = '#115233', fg = '#FFFDF8', accent = '#D8B77E' } = {},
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
  ctx.fillRect(0, 0, 28, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = fg;
  ctx.font = '800 68px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(title, w * 0.515, sub ? h * 0.39 : h * 0.5);

  if (sub) {
    ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
    ctx.font = '700 42px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(sub, w * 0.515, h * 0.68);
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

  const mossTex = createGrainTexture(THREE, { base: '#1D2922', grain: '#26362C', size: 256, lines: 120 });
  const { map: foilMap, bumpMap: foilBump } = createQuiltedFoilMaps(THREE);
  const frontLogoTex = createMovaBrandTexture(THREE, maxAniso);
  const lidLogoTex = createMovaBrandTexture(THREE, maxAniso, { subtitle: 'CHUỖI LẠNH KHÉP KÍN 0–4°C' });

  const proteinLabelTex = createPackLabelTexture(THREE, maxAniso, {
    title: 'ĐẠM TƯƠI SƠ CHẾ',
    sub: 'HÚT CHÂN KHÔNG 1 BỮA',
    bg: '#A63317',
    fg: '#FFFDF8',
    accent: '#FFD19A',
  });
  const vegLabelTex = createPackLabelTexture(THREE, maxAniso, {
    title: 'RAU CỦ & TRÁI CÂY',
    sub: 'RỬA SẠCH SỤC OZONE',
    bg: '#125435',
    fg: '#FFFDF8',
    accent: '#A9DFBE',
  });
  const sauceLabelTex = createPackLabelTexture(THREE, maxAniso, {
    title: 'XỐT MOVA',
    sub: 'CÔ ĐẶC CHUẨN GRAM',
    bg: '#1F1812',
    fg: '#D8B77E',
    accent: '#D95326',
  });
  const gelLabelTex = createPackLabelTexture(THREE, maxAniso, {
    title: 'ĐÁ GEL GIỮ LẠNH -18°C',
    sub: 'BẢO ÔN 6–8 GIỜ',
    bg: '#1C5B59',
    fg: '#F3EDE2',
    accent: '#A6EAE4',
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

  // Vật liệu công nghiệp tách biệt độ nhám mờ cho tem chữ vs ánh kim cho lót bạc/xốt
  const outerMat = new THREE.MeshStandardMaterial({
    color: 0x1d2922,
    map: mossTex,
    roughness: 0.7,
    metalness: 0.06,
  });
  const rimTrimMat = new THREE.MeshStandardMaterial({
    color: 0x26352c,
    roughness: 0.52,
    metalness: 0.14,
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
    roughness: 0.62,
    metalness: 0.1,
  });
  const petLidMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef5f2,
    roughness: 0.22,
    metalness: 0.02,
    transmission: 0.48,
    transparent: true,
    opacity: 0.46,
    ior: 1.44,
    clearcoat: 0.22,
  });
  const iceGelMat = new THREE.MeshPhysicalMaterial({
    color: 0x72cec8,
    emissive: 0x1a5653,
    emissiveIntensity: 0.35,
    roughness: 0.26,
    metalness: 0.04,
    transmission: 0.52,
    transparent: true,
    opacity: 0.88,
    ior: 1.36,
    thickness: 0.38,
  });
  const saucePouchMat = new THREE.MeshStandardMaterial({
    color: 0xd8b77e,
    roughness: 0.3,
    metalness: 0.55,
  });

  // Vật liệu tem in mờ chống lóa sáng (roughness: 0.88, envMapIntensity: 0.25)
  const makeMatteLabelMat = (tex) => {
    const m = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.24,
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

  // Logo mặt trước thân thùng (chống lóa, sắc nét)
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

  // 4 TẦNG ĐÓNG GÓI THỰC TẾ RÕ ĐỦ CẢ 4 LỚP KHI TÁCH
  const trayLayers = [];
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

  // [3] Tầng đáy: Đá gel -18°C & Khay bạc lót nâng rõ trên miệng thùng khi tách lớp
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

  const frostCount = 44;
  const fPos = new Float32Array(frostCount * 3);
  for (let i = 0; i < frostCount; i += 1) {
    fPos[i * 3] = (Math.random() - 0.5) * 1.42;
    fPos[i * 3 + 1] = -0.17 + Math.random() * 0.22;
    fPos[i * 3 + 2] = (Math.random() - 0.5) * 0.94;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = new THREE.PointsMaterial({
    color: 0xbef4ef,
    size: 0.034,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(fGeo, fMat);
  gelLayer.add(new THREE.Points(fGeo, fMat));

  const gelHighlight = createHighlightFrame(gelW, gelD, -0.36);
  gelLayer.add(gelHighlight.ring);
  root.add(gelLayer);
  trayLayers[3] = { group: gelLayer, baseLift: 0.56, highlightMat: gelHighlight.ringMat };

  // [2] Tầng 3: 3 túi xốt MOVA ép biên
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
  trayLayers[2] = { group: sauceLayer, baseLift: 0.88, highlightMat: sauceHighlight.ringMat };

  // [1] Tầng 2: Khay rau củ & trái cây có nắp PET + tem xanh lá sắc nét
  const vegLayer = new THREE.Group();
  const trayW = 1.44;
  const trayD = 0.96;
  const vegLeafMat = new THREE.MeshStandardMaterial({ color: 0x2b6240, roughness: 0.65 });
  const vegTomatoMat = new THREE.MeshStandardMaterial({ color: 0xb64227, roughness: 0.52 });
  const fruitGoldMat = new THREE.MeshStandardMaterial({ color: 0xd1a23f, roughness: 0.56 });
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
  trayLayers[1] = { group: vegLayer, baseLift: 1.24, highlightMat: vegHighlight.ringMat };

  // [0] Tầng 1: Khay đạm tươi hút chân không + tem cam đất nung sắc nét
  const proteinLayer = new THREE.Group();
  const porkMat = new THREE.MeshStandardMaterial({ color: 0x9c4635, roughness: 0.58, metalness: 0.05 });
  const beefMat = new THREE.MeshStandardMaterial({ color: 0x732d25, roughness: 0.62, metalness: 0.05 });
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
  trayLayers[0] = { group: proteinLayer, baseLift: 1.58, highlightMat: protHighlight.ringMat };

  const layerLiftSmooth = [0, 0, 0, 0];

  root.userData.applyOpenness = (t, activeIdx, dt) => {
    const clamped = Math.min(1, Math.max(0, t));
    const lidFactor = Math.min(1, clamped / 0.58);
    const lidEased = 1 - Math.pow(1 - lidFactor, 3);
    lidPivot.rotation.x = -lidEased * ((68 * Math.PI) / 180);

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
        const goalOp = isFocused ? 0.88 : 0.0;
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
    const width = stageRef.value.clientWidth || 700;
    const height = stageRef.value.clientHeight || 560;

    const renderer = createStudioRenderer(THREE, canvasRef.value, {
      width,
      height,
      exposure: 1.02,
    });
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);
    const scene = new THREE.Scene();

    // Góc nhìn 3/4 hơi cao (~34°) giúp thấy rõ cả 4 khay tách lớp & khối Đá gel đáy
    const camera = new THREE.PerspectiveCamera(35, width / Math.max(1, height), 0.1, 45);
    camera.position.set(2.95, 2.95, 4.25);

    const envCleanup = setupStudioEnvironment(THREE, RoomEnvironment, renderer, scene, {
      envIntensity: 0.56,
      keyIntensity: 1.85,
      rimColor: 0xd8b77e,
      rimIntensity: 1.9,
      fillColor: 0x2e4e3a,
    });

    const slot = MODEL_SLOTS.movaThermalBox;
    const { group: boxGroup } = await loadGlbOrFallback(
      stack,
      resolveModelSlotUrl('movaThermalBox'),
      () => buildProductGradeMovaBox(THREE, RoundedBoxGeometry, maxAniso),
      { targetSize: slot.targetSize },
    );

    if (isUnmounted) {
      disposeSceneGraph(scene, renderer, [envCleanup]);
      return;
    }

    boxGroup.scale.multiplyScalar(1.06);
    boxGroup.position.y = -0.72;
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
          boxGroup.userData.applyOpenness(currentOpen, targetLayerIdx, dt);
        } else {
          boxGroup.rotation.y = Math.sin(elapsed * 0.32) * 0.14 + currentOpen * 0.38;
        }

        boxGroup.position.y = -0.72 + Math.sin(elapsed * 1.05) * 0.016;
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
    min-height: 390px;
  }
}
</style>
