/**
 * Bộ tạo vật liệu PBR và mô hình thủ công dùng chung cho sân khấu 3D trang chủ Warm Storytelling.
 * Sử dụng 100% bảng màu 6 sắc Figma MOVA FRESH (node 5358-1235).
 */

export const FIGMA_WARM_HEX = {
  orange: '#F89122',  // Harvest Orange
  carrot: '#F25A29',  // Carrot Red
  green: '#0B9C63',   // Fresh Green
  brown: '#543F18',   // Earth Brown
  cream: '#F9F7EC',   // Cream
  ink: '#18201B',     // Ink
};

/** Tạo cặp bumpMap + roughnessMap men gốm mộc thủ công có vân xoay bàn gốm và hạt khoáng. */
export function createWarmCeramicMaps(THREE) {
  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  bCtx.fillStyle = '#848484';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const ring = 124 + Math.round(Math.sin(y * 0.42) * 12);
    bCtx.fillStyle = `rgb(${ring},${ring},${ring})`;
    bCtx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 620; i += 1) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * size;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * size;
    const r = 0.6 + (i % 3) * 0.45;
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(65,55,42,0.34)' : 'rgba(225,220,208,0.28)';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 360; i += 1) {
    const x = (Math.sin(i * 37.71) * 0.5 + 0.5) * size;
    const y = (Math.cos(i * 17.31) * 0.5 + 0.5) * size;
    rCtx.fillStyle = i % 2 === 0 ? 'rgba(145,145,145,0.38)' : 'rgba(210,210,210,0.38)';
    rCtx.fillRect(x, y, 2, 2);
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return { bumpMap, roughnessMap };
}

/**
 * Tạo nhãn gói xốt MOVA độ phân giải 1536x768 + mipmaps + anisotropy 8,
 * giữ chữ siêu nét không lóa sáng dưới ánh đèn ấm.
 */
export function createSauceLabelTexture(
  THREE,
  maxAniso = 8,
  {
    title = 'XỐT MOVA FRESH ĐẶC BIỆT',
    subtitle = 'MOVA FRESH · ĐẮK LẮK',
    tag = 'CHUẨN VỊ 15 PHÚT',
    bg = FIGMA_WARM_HEX.cream,
    fg = FIGMA_WARM_HEX.ink,
    accent = FIGMA_WARM_HEX.carrot,
    border = FIGMA_WARM_HEX.brown,
  } = {},
) {
  const w = 1536;
  const h = 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Dải nhấn dọc & khung mảnh thủ công
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 54);
  ctx.fillRect(0, h - 46, w, 46);

  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(48, 86, w - 96, h - 166);

  // Logo vòng tròn chữ O đặc trưng MOVA (Harvest Orange + Carrot Red)
  ctx.lineWidth = 18;
  ctx.strokeStyle = FIGMA_WARM_HEX.orange;
  ctx.beginPath();
  ctx.arc(w * 0.5, 224, 52, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();

  ctx.strokeStyle = FIGMA_WARM_HEX.carrot;
  ctx.beginPath();
  ctx.arc(w * 0.5, 224, 52, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = border;
  ctx.font = '700 44px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(subtitle, w * 0.5, 344);

  ctx.fillStyle = fg;
  ctx.font = '800 84px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(title, w * 0.5, 456);

  // Tem chân gói
  ctx.fillStyle = FIGMA_WARM_HEX.ink;
  ctx.fillRect(w * 0.22, 548, w * 0.56, 86);
  ctx.fillStyle = FIGMA_WARM_HEX.cream;
  ctx.font = '700 38px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(tag, w * 0.5, 591);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, maxAniso || 4);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Dựng Gói Xốt MOVA 3D có thân phồng mềm, mép ép nhiệt ánh kim vàng đồng và nhãn in sắc nét.
 */
export function buildMovaSaucePouch(
  THREE,
  RoundedBoxGeometry,
  maxAniso = 8,
  {
    scale = 1,
    foilHex = 0xF89122,
    labelOpts = {},
  } = {},
) {
  const disposables = [];
  const grp = new THREE.Group();

  const labelTex = createSauceLabelTexture(THREE, maxAniso, labelOpts);
  disposables.push(labelTex);

  // Mép ép nhiệt ánh kim vàng đồng (PBR metallic)
  const foilMat = new THREE.MeshStandardMaterial({
    color: foilHex,
    metalness: 0.74,
    roughness: 0.28,
    envMapIntensity: 1.1,
  });
  // Mặt thân gói bán mờ chống lóa để giữ nhãn cực nét
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xEAD4AD,
    metalness: 0.42,
    roughness: 0.42,
    envMapIntensity: 0.72,
  });
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.24,
  });
  disposables.push(foilMat, bodyMat, labelMat);

  // Thân gói hơi phồng ở giữa (Box + scale Z phồng nhẹ)
  const bodyGeo = new RoundedBoxGeometry(0.76, 1.02, 0.19, 5, 0.085);
  disposables.push(bodyGeo);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  grp.add(bodyMesh);

  // Mép ép nhiệt trên & dưới + viền hông
  const topSealGeo = new RoundedBoxGeometry(0.82, 0.085, 0.04, 3, 0.015);
  const botSealGeo = new RoundedBoxGeometry(0.82, 0.075, 0.06, 3, 0.015);
  disposables.push(topSealGeo, botSealGeo);

  const topSeal = new THREE.Mesh(topSealGeo, foilMat);
  topSeal.position.set(0, 0.51, 0);
  topSeal.castShadow = true;
  grp.add(topSeal);

  const botSeal = new THREE.Mesh(botSealGeo, foilMat);
  botSeal.position.set(0, -0.50, 0);
  botSeal.castShadow = true;
  grp.add(botSeal);

  // Nhãn in mặt trước & sau
  const lblGeo = new THREE.PlaneGeometry(0.66, 0.78);
  disposables.push(lblGeo);

  const frontLbl = new THREE.Mesh(lblGeo, labelMat);
  frontLbl.position.set(0, 0.01, 0.097);
  grp.add(frontLbl);

  const backLbl = new THREE.Mesh(lblGeo, labelMat);
  backLbl.rotation.y = Math.PI;
  backLbl.position.set(0, 0.01, -0.097);
  grp.add(backLbl);

  grp.scale.setScalar(scale);
  grp.userData.disposables = disposables;
  return grp;
}

/**
 * Tạo bóng tiếp xúc mềm trên mặt sàn (radial alpha gradient CanvasTexture)
 * giúp vật thể 3D lơ lửng có trọng lượng thị giác tự nhiên trên nền Cream.
 */
export function createSoftShadowPlane(THREE, { size = 3.2, color = 'rgba(24, 32, 27, 0.24)' } = {}) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  g.addColorStop(0, color);
  g.addColorStop(0.55, 'rgba(84, 63, 24, 0.10)');
  g.addColorStop(1, 'rgba(249, 247, 236, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(size, size);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  return { mesh, disposables: [tex, geo, mat] };
}

/**
 * Tạo các hạt/mảnh gia vị & thảo mộc đặc trưng MOVA (không giả lập thịt/rau bằng hình cầu thô).
 * Các loại: 'pepper' | 'chili' | 'lemongrass' | 'herb' | 'honey'
 */
export function buildCulinaryAccentMeshes(THREE, specs = []) {
  const disposables = [];
  const items = [];

  const mats = {
    pepper: new THREE.MeshStandardMaterial({ color: 0x18201B, roughness: 0.78, metalness: 0.05 }),
    chili: new THREE.MeshStandardMaterial({ color: 0xF25A29, roughness: 0.44, metalness: 0.04 }),
    chiliSeed: new THREE.MeshStandardMaterial({ color: 0xF9F7EC, roughness: 0.6 }),
    lemongrassOuter: new THREE.MeshStandardMaterial({ color: 0xE7E2C6, roughness: 0.56 }),
    lemongrassTip: new THREE.MeshStandardMaterial({ color: 0x0B9C63, roughness: 0.58 }),
    herb: new THREE.MeshStandardMaterial({ color: 0x0B9C63, roughness: 0.52, side: THREE.DoubleSide }),
    honey: new THREE.MeshPhysicalMaterial({
      color: 0xF89122,
      roughness: 0.14,
      metalness: 0.02,
      transmission: 0.64,
      ior: 1.48,
      thickness: 0.25,
    }),
    rice: new THREE.MeshStandardMaterial({ color: 0xF9F7EC, roughness: 0.36, metalness: 0.02 }),
  };
  Object.values(mats).forEach((m) => disposables.push(m));

  // Hình học cơ bản tái sử dụng theo loại
  const pepperGeo = new THREE.IcosahedronGeometry(0.055, 1);
  const chiliRingGeo = new THREE.TorusGeometry(0.068, 0.022, 10, 22);
  const chiliCoreGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.012, 16);
  const lemongrassGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.24, 16);
  const lemongrassCapGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.035, 16);
  const riceGeo = new THREE.CapsuleGeometry(0.022, 0.055, 6, 12);

  // Lá thảo mộc uốn cong tinh tế bằng ShapeGeometry
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, -0.09);
  leafShape.quadraticCurveTo(0.075, -0.02, 0.055, 0.065);
  leafShape.quadraticCurveTo(0.02, 0.11, 0, 0.13);
  leafShape.quadraticCurveTo(-0.02, 0.11, -0.055, 0.065);
  leafShape.quadraticCurveTo(-0.075, -0.02, 0, -0.09);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 12);
  const lPos = leafGeo.attributes.position;
  for (let i = 0; i < lPos.count; i += 1) {
    const px = lPos.getX(i);
    const py = lPos.getY(i);
    lPos.setZ(i, Math.sin(py * 16) * 0.016 - Math.abs(px) * 0.18);
  }
  leafGeo.computeVertexNormals();

  // Giọt mật ong rừng
  const honeyPts = [
    new THREE.Vector2(0, -0.075),
    new THREE.Vector2(0.042, -0.055),
    new THREE.Vector2(0.056, -0.01),
    new THREE.Vector2(0.034, 0.045),
    new THREE.Vector2(0.008, 0.095),
    new THREE.Vector2(0, 0.11),
  ];
  const honeyGeo = new THREE.LatheGeometry(honeyPts, 20);

  disposables.push(
    pepperGeo,
    chiliRingGeo,
    chiliCoreGeo,
    lemongrassGeo,
    lemongrassCapGeo,
    riceGeo,
    leafGeo,
    honeyGeo,
  );

  for (const spec of specs) {
    const grp = new THREE.Group();
    const kind = spec.kind || 'pepper';

    if (kind === 'pepper') {
      const m = new THREE.Mesh(pepperGeo, mats.pepper);
      m.castShadow = true;
      grp.add(m);
    } else if (kind === 'chili') {
      const ring = new THREE.Mesh(chiliRingGeo, mats.chili);
      const core = new THREE.Mesh(chiliCoreGeo, mats.chiliSeed);
      core.rotation.x = Math.PI / 2;
      ring.castShadow = true;
      grp.add(ring, core);
    } else if (kind === 'lemongrass') {
      const stalk = new THREE.Mesh(lemongrassGeo, mats.lemongrassOuter);
      const tip = new THREE.Mesh(lemongrassCapGeo, mats.lemongrassTip);
      tip.position.y = 0.11;
      stalk.castShadow = true;
      grp.add(stalk, tip);
    } else if (kind === 'herb') {
      const leaf = new THREE.Mesh(leafGeo, mats.herb);
      leaf.castShadow = true;
      grp.add(leaf);
    } else if (kind === 'honey') {
      const drop = new THREE.Mesh(honeyGeo, mats.honey);
      drop.castShadow = true;
      grp.add(drop);
    } else if (kind === 'rice') {
      const grain = new THREE.Mesh(riceGeo, mats.rice);
      grain.castShadow = true;
      grp.add(grain);
    }

    const basePos = new THREE.Vector3(...(spec.pos || [0, 0, 0]));
    grp.position.copy(basePos);
    grp.scale.setScalar(spec.scale || 1);
    grp.rotation.set(...(spec.rot || [0.2, 0.4, 0.1]));

    items.push({
      group: grp,
      basePos,
      baseRot: grp.rotation.clone(),
      phase: spec.phase ?? items.length * 1.15,
      speed: spec.speed ?? 0.9,
      amp: spec.amp ?? 0.055,
      repel: spec.repel ?? 0.24,
    });
  }

  return { items, disposables };
}

/**
 * Chuẩn hóa texture ảnh tách nền trong suốt kèm tùy chọn làm mờ bokeh theo lớp chiều sâu Z.
 */
export function prepareCutoutTexture(THREE, rawTex, { blurPx = 0, maxAniso = 8 } = {}) {
  const img = rawTex?.image;
  const srcW = Math.max(1, img?.naturalWidth || img?.width || 512);
  const srcH = Math.max(1, img?.naturalHeight || img?.height || 512);
  const aspect = srcW / srcH;

  if (!img || !blurPx) {
    if (rawTex) {
      rawTex.colorSpace = THREE.SRGBColorSpace;
      rawTex.anisotropy = Math.min(8, maxAniso || 4);
      rawTex.needsUpdate = true;
    }
    return { tex: rawTex, aspect, disposables: [] };
  }

  const pad = Math.ceil(blurPx * 4);
  const c = document.createElement('canvas');
  c.width = srcW + pad * 2;
  c.height = srcH + pad * 2;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  if ('filter' in ctx) {
    ctx.filter = `blur(${blurPx}px)`;
  }
  ctx.drawImage(img, pad, pad, srcW, srcH);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAniso || 4);
  tex.needsUpdate = true;

  return { tex, aspect: c.width / c.height, disposables: [tex] };
}

/**
 * Dựng mặt phẳng 3D mang ảnh tách nền studio (giữ đúng tỷ lệ khung hình, màu rực ấm
 * và lớp bóng mềm tùy chọn cho hiệu ứng Hozon multi-plane Z parallax).
 */
export function createStudioCutoutLayer(THREE, rawTex, spec = {}) {
  const disposables = [];
  const { tex, aspect, disposables: texDisposables } = prepareCutoutTexture(THREE, rawTex, {
    blurPx: spec.blurPx || 0,
    maxAniso: spec.maxAniso || 8,
  });
  disposables.push(...texDisposables);

  const h = spec.height || 1.0;
  const w = h * aspect;
  const geo = new THREE.PlaneGeometry(w, h);
  const mat = new THREE.MeshStandardMaterial({
    map: tex || null,
    emissiveMap: tex || null,
    emissive: new THREE.Color(spec.emissiveHex || 0xFFFBF2),
    emissiveIntensity: spec.emissiveIntensity ?? 0.36,
    roughness: spec.roughness ?? 0.72,
    metalness: 0.02,
    envMapIntensity: 0.38,
    transparent: true,
    opacity: spec.opacity ?? 1,
    alphaTest: spec.blurPx ? 0.01 : 0.04,
    depthWrite: spec.depthWrite ?? false,
    side: THREE.DoubleSide,
  });
  disposables.push(geo, mat);

  const group = new THREE.Group();
  const plane = new THREE.Mesh(geo, mat);
  plane.renderOrder = spec.renderOrder ?? Math.round(((spec.pos && spec.pos[2]) || 0) * 10) + 20;
  group.add(plane);

  if (spec.withShadow) {
    const sh = createSoftShadowPlane(THREE, {
      size: Math.max(w, h) * 1.15,
      color: spec.shadowColor || 'rgba(24, 32, 27, 0.24)',
    });
    sh.mesh.position.set(0, -h * 0.44, -0.08);
    sh.mesh.userData.isShadowPlane = true;
    disposables.push(...sh.disposables);
    group.add(sh.mesh);
  }

  const basePos = new THREE.Vector3(...(spec.pos || [0, 0, 0]));
  group.position.copy(basePos);
  group.rotation.set(...(spec.rot || [0, 0, 0]));

  return {
    group,
    plane,
    basePos,
    baseRot: group.rotation.clone(),
    depthWeight: spec.depthWeight ?? 1.0,
    expandVec: new THREE.Vector3(...(spec.expandVec || [0, 0.45, 0])),
    phase: spec.phase ?? 0,
    speed: spec.speed ?? 0.85,
    amp: spec.amp ?? 0.045,
    repel: spec.repel ?? 0.22,
    disposables,
  };
}
