const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');

// ========================================
// 1. NHẠC NỀN
// ========================================

const bgMusic = new Audio(
  'https://file.garden/ay9AE3RvYB1bcgV5/audiomass-output%20(1).mp3'
);

bgMusic.loop = true;
bgMusic.volume = 0.12;
bgMusic.preload = 'auto';

let musicStarted = false;
let musicUnlocked = false;
let musicPreparing = false;
let introFinished = false;
let introComplete = false;
let introElapsed = 0;
let candlesIgnited = false;
let candlesFullyIgnited = false;
let flameProgress = 0;

function startBackgroundMusic() {
  if (musicStarted) return;

  if (musicUnlocked && !bgMusic.paused) {
    bgMusic.muted = false;
    musicStarted = true;
    return;
  }

  if (musicPreparing) return;

  musicPreparing = true;
  bgMusic.muted = false;

  bgMusic.play()
    .then(() => {
      musicStarted = true;
      musicUnlocked = true;
      musicPreparing = false;
      bgMusic.muted = false;
    })
    .catch(error => {
      musicPreparing = false;
      bgMusic.muted = false;
      console.warn('Trình duyệt đang chặn tự phát nhạc:', error);
    });
}

function unlockBackgroundMusic() {
  if (musicUnlocked || musicPreparing || musicStarted) return;

  musicPreparing = true;
  bgMusic.muted = true;

  bgMusic.play()
    .then(() => {
      musicUnlocked = true;
      musicPreparing = false;

      if (introFinished) {
        bgMusic.muted = false;
        musicStarted = true;
      }
    })
    .catch(error => {
      musicPreparing = false;
      bgMusic.muted = false;
      console.warn('Chưa thể mở khóa âm thanh:', error);
    });
}

function onIntroFinished() {
  if (introFinished) return;

  introFinished = true;
  startBackgroundMusic();
}

window.addEventListener('pointerdown', unlockBackgroundMusic);
window.addEventListener('keydown', unlockBackgroundMusic);

// ========================================
// 2. CANVAS
// ========================================

let W = 0, H = 0, SC = 1, lit = true, fSc = 1;

const resize = () => {
  W = cv.width = innerWidth;
  H = cv.height = innerHeight;
  SC = Math.min(W, H) / 560;
};

addEventListener('resize', resize);
resize();

// ========================================
// 3. ĐIỀU KHIỂN XOAY BÁNH
// ========================================

let TILT = 0.34;
let userAngle = 0;
let autoAngle = 0;

let isDragging = false;
let dragMoved = false;
let longPress = false;
let suppressClick = false;

let lastX = 0;
let lastY = 0;
let pointerDownTime = 0;
let holdTimer = null;

const HOLD_DURATION = 380;
const DRAG_THRESHOLD = 2;

cv.style.cursor = 'grab';
cv.style.touchAction = 'none';

cv.addEventListener('pointerdown', e => {
  isDragging = true;
  dragMoved = false;
  longPress = false;
  suppressClick = false;

  pointerDownTime = performance.now();

  lastX = e.clientX;
  lastY = e.clientY;

  cv.style.cursor = 'grabbing';
  cv.setPointerCapture(e.pointerId);

  clearTimeout(holdTimer);

  holdTimer = setTimeout(() => {
    if (isDragging) longPress = true;
  }, HOLD_DURATION);
});

cv.addEventListener('pointermove', e => {
  if (!isDragging) return;

  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;

  if (
    Math.abs(dx) + Math.abs(dy) >
    DRAG_THRESHOLD
  ) {
    dragMoved = true;
    longPress = true;
    clearTimeout(holdTimer);
  }

  userAngle -= dx * 0.006;

  TILT = Math.max(
    0.12,
    Math.min(0.75, TILT + dy * 0.0015)
  );

  lastX = e.clientX;
  lastY = e.clientY;
});

function stopDragging() {
  if (!isDragging) return;

  const heldDuration =
    performance.now() - pointerDownTime;

  if (heldDuration >= HOLD_DURATION) {
    longPress = true;
  }

  clearTimeout(holdTimer);

  suppressClick = dragMoved || longPress;

  isDragging = false;
  cv.style.cursor = 'grab';
}

cv.addEventListener('pointerup', stopDragging);
cv.addEventListener('pointercancel', stopDragging);
cv.addEventListener('lostpointercapture', stopDragging);

// ========================================
// 4. HỆ TỌA ĐỘ 3D
// ========================================

const CX = () => W / 2;
const CY = () => H * 0.65;

const P = (r, a, y) => ({
  x: CX() + Math.cos(a) * r * SC,
  y: CY() + (y + Math.sin(a) * r * TILT) * SC,
  z: Math.sin(a) * r
});

let seed = 88;

const rnd = () => (
  seed = (seed * 1664525 + 1013904223) % 4294967296
) / 4294967296;

const rand = (min, max) => min + rnd() * (max - min);

const pts3D = [];

let cakeEnd = 0;
let giftStart = 0;
let giftEnd = 0;

function pushPt(x, y, z, c, s = 1.65) {
  pts3D.push({
    r: Math.hypot(x, z),
    a: Math.atan2(z, x),
    y, c, s
  });
}

// ========================================
// 5. MÀU VÀ ÁNH SÁNG
// ========================================

function mixColor(a, b, t) {
  t = Math.max(0, Math.min(1, t));

  const ah = a.replace('#', '');
  const bh = b.replace('#', '');

  const ar = parseInt(ah.slice(0, 2), 16);
  const ag = parseInt(ah.slice(2, 4), 16);
  const ab = parseInt(ah.slice(4, 6), 16);

  const br = parseInt(bh.slice(0, 2), 16);
  const bg = parseInt(bh.slice(2, 4), 16);
  const bb = parseInt(bh.slice(4, 6), 16);

  return '#' +
    Math.round(ar + (br - ar) * t).toString(16).padStart(2, '0') +
    Math.round(ag + (bg - ag) * t).toString(16).padStart(2, '0') +
    Math.round(ab + (bb - ab) * t).toString(16).padStart(2, '0');
}

function volumeShade(nx, ny, nz, highlight, middle, shadow) {
  const light = Math.max(
    0,
    nx * -0.35 + ny * -0.75 + nz * -0.55
  );

  if (light > 0.68) {
    return mixColor(middle, highlight, (light - 0.68) / 0.32);
  }

  if (light < 0.25) {
    return mixColor(shadow, middle, light / 0.25);
  }

  return mixColor(middle, shadow, (0.68 - light) / 0.43);
}

const GLOW_COLOR = '#ffffff';

// Sao xoáy: vàng kem nhạt.
const STAR_FINAL_COLOR = '#fff2c4';

// Sao rải rác: xanh dương đậm hơn sao xoáy.
const SCATTERED_STAR_COLOR = '#78b4e8';

// ========================================
// 6. BÁNH KEM 4 TẦNG
// ========================================

function addCyl(r, y0, h, cBody, cTop, n) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283;
    const yr = Math.pow(rnd(), 0.92) * h;
    const wv = 13 + Math.sin(a * 6) * 5;

    const col = yr < wv
      ? cTop[rnd() * cTop.length | 0]
      : cBody[rnd() * cBody.length | 0];

    pushPt(
      Math.cos(a) * r,
      y0 + yr,
      Math.sin(a) * r,
      col,
      1.85
    );
  }

  for (let i = 0; i < n * 0.55; i++) {
    const rr = Math.sqrt(rnd()) * r;
    const a = rnd() * 6.283;

    pushPt(
      Math.cos(a) * rr,
      y0,
      Math.sin(a) * rr,
      cTop[rnd() * cTop.length | 0],
      1.8
    );
  }
}

addCyl(168, 12, 9,
  ['#a2d2ff', '#bde0fe'],
  ['#ffffff', '#fffefe', '#f8fbff'], 3200);

addCyl(136, -54, 66,
  ['#89cff0', '#a2d2ff', '#7cc6fe'],
  ['#ffffff', '#fffefe', '#f7fbff'], 7500);

addCyl(98, -108, 54,
  ['#6fb7e8', '#89cff0', '#5aa9e6'],
  ['#ffffff', '#fffefe', '#f8fbff'], 5500);

addCyl(62, -154, 46,
  ['#90d5ff', '#bde0fe', '#7cc6fe'],
  ['#ffffff', '#fffefe', '#f8fbff'], 3800);

cakeEnd = pts3D.length;

// ========================================
// 7. KEM TƯƠI
// ========================================

function addCreamRing(R, y0, count, sc) {
  for (let k = 0; k < count; k++) {
    const ba = (k / count) * 6.283;
    const bx = Math.cos(ba) * R;
    const bz = Math.sin(ba) * R;

    const rx = 7.2 * sc;
    const ry = 10.5 * sc;
    const rz = 7.2 * sc;

    for (let i = 0; i < 24; i++) {
      const a = rnd() * 6.283;
      const rr = Math.sqrt(rnd());

      pushPt(
        bx + Math.cos(a) * rx * 1.12 * rr,
        y0 - 1.5 * sc,
        bz + Math.sin(a) * rz * 1.12 * rr,
        '#dceefa',
        1.9
      );
    }

    for (let i = 0; i < 145; i++) {
      const u = Math.cbrt(rnd());
      const th = rnd() * 6.283;
      const ph = Math.acos(2 * rnd() - 1);

      const nx = Math.sin(ph) * Math.cos(th);
      const ny = Math.cos(ph);
      const nz = Math.sin(ph) * Math.sin(th);

      const col = volumeShade(
        nx, ny, nz,
        '#ffffff', '#f8fcff', '#d9eaf7'
      );

      pushPt(
        bx + nx * u * rx,
        y0 - 5.5 * sc + ny * u * ry,
        bz + nz * u * rz,
        col,
        1.9
      );
    }

    for (let i = 0; i < 13; i++) {
      const a = rnd() * 6.283;
      const rr = Math.sqrt(rnd()) * 2.5 * sc;

      pushPt(
        bx + Math.cos(a) * rr,
        y0 - 13 * sc + rnd() * 2 * sc,
        bz + Math.sin(a) * rr,
        '#ffffff',
        2.1
      );
    }
  }
}

addCreamRing(126, -54, 16, 1.05);
addCreamRing(52, -154, 12, 0.88);

// ========================================
// 8. MÂY TRẮNG QUANH BÁNH
// ========================================

function addCloudPuff(cx, cy, cz, rx, ry, rz, amount) {
  for (let i = 0; i < amount; i++) {
    const u = Math.cbrt(rnd());
    const th = rnd() * 6.283;
    const ph = Math.acos(2 * rnd() - 1);

    const nx = Math.sin(ph) * Math.cos(th);
    const ny = Math.cos(ph);
    const nz = Math.sin(ph) * Math.sin(th);

    const col = volumeShade(
      nx, ny, nz,
      '#ffffff', '#f8fcff', '#c9e2f3'
    );

    pushPt(
      cx + nx * u * rx,
      cy + ny * u * ry,
      cz + nz * u * rz,
      col,
      2.05
    );
  }

  for (let i = 0; i < 15; i++) {
    const a = rnd() * 6.283;
    const rr = Math.sqrt(rnd()) * 0.55;

    pushPt(
      cx + Math.cos(a) * rx * rr,
      cy - ry * (0.78 + rnd() * 0.12),
      cz + Math.sin(a) * rz * rr,
      '#ffffff',
      2.1
    );
  }
}

for (let k = 0; k < 12; k++) {
  const ba = (k / 12) * 6.283;
  const bx = Math.cos(ba) * 88;
  const bz = Math.sin(ba) * 88;
  const rot = ba + 1.57;

  const puffs = [
    [-8, 1, 6.5, 7.2, 6.5],
    [8, 1, 6.5, 7.2, 6.5],
    [0, -5, 8, 8, 7.5],
    [0, 3, 6.5, 7, 6.5]
  ];

  puffs.forEach((pf, index) => {
    const ox = pf[0];
    const oy = pf[1];
    const or = pf[2];

    const localZ = index % 2 === 0 ? -1.5 : 1.5;
    const variation = rand(0.78, 1);

    const rx = bx + ox * Math.cos(rot) - localZ * Math.sin(rot);
    const rz = bz + ox * Math.sin(rot) + localZ * Math.cos(rot);

    addCloudPuff(
      rx, -112 + oy, rz,
      or * variation,
      pf[3] * variation,
      pf[4] * variation,
      Math.floor(220 * variation)
    );
  });

  for (let i = 0; i < 35; i++) {
    const a = rnd() * 6.283;
    const rr = Math.sqrt(rnd()) * 12;
    const lx = Math.cos(a) * rr;
    const lz = Math.sin(a) * rr;

    pushPt(
      bx + lx * Math.cos(rot) - lz * Math.sin(rot),
      -104 + rnd() * 1.5,
      bz + lx * Math.sin(rot) + lz * Math.cos(rot),
      '#d9edf9',
      1.8
    );
  }
}

// ========================================
// 9. BẦU TRỜI 3D
// 12 CỤM MÂY - 12 SAO - 1 TRĂNG
// ========================================

const skyClouds = [];
const skyStars = [];
const moonParticles = [];

let skyMoon = null;

function getSkyPosition(index, total, offset = 0, verticalOffset = 0) {
  const sector = (Math.PI * 2) / total;

  const a =
    index * sector +
    offset +
    rand(-sector * 0.28, sector * 0.28);

  const r = rand(235, 345);

  const band = (index * 5) % total;

  const y =
    -265 +
    (band + rand(0.18, 0.82)) * (295 / total) +
    verticalOffset +
    rand(-5, 5);

  return {
    x: Math.cos(a) * r,
    y,
    z: Math.sin(a) * r
  };
}

function skyPoint(x, y, z, color, size = 2) {
  return { x, y, z, color, size };
}

function createSkyCloud(cx, cy, cz, scale) {
  const cloud = [];

  const puffs = [
    [-10, 1, 0, 8, 7, 7],
    [0, -5, 0, 10, 9, 8],
    [10, 1, 0, 8, 7, 7],
    [3, 6, -2, 8, 6, 7],
    [-4, 3, 5, 7, 6, 6]
  ];

  const puffCount = 3 + Math.floor(rnd() * 3);

  for (let p = 0; p < puffCount; p++) {
    const pf = puffs[p];
    const [ox, oy, oz, rx, ry, rz] = pf;

    const puffScale = rand(0.88, 1);

    for (let i = 0; i < 140; i++) {
      const u = Math.cbrt(rnd());
      const th = rnd() * 6.283;
      const ph = Math.acos(2 * rnd() - 1);

      const nx = Math.sin(ph) * Math.cos(th);
      const ny = Math.cos(ph);
      const nz = Math.sin(ph) * Math.sin(th);

      const color = volumeShade(
        nx, ny, nz,
        '#ffffff', '#f8fcff', '#c9e2f3'
      );

      cloud.push(skyPoint(
        cx + (ox + nx * u * rx * puffScale) * scale,
        cy + (oy + ny * u * ry * puffScale) * scale,
        cz + (oz + nz * u * rz * puffScale) * scale,
        color,
        2.1
      ));
    }

    for (let i = 0; i < 10; i++) {
      const a = rnd() * 6.283;
      const rr = Math.sqrt(rnd()) * 0.35;

      cloud.push(skyPoint(
        cx + (ox + Math.cos(a) * rx * rr) * scale,
        cy + (oy - ry * (0.72 + rnd() * 0.12)) * scale,
        cz + (oz + Math.sin(a) * rz * rr) * scale,
        '#ffffff',
        2.2
      ));
    }
  }

  return cloud;
}

// 12 cụm mây.
for (let i = 0; i < 12; i++) {
  const pos = getSkyPosition(i, 12, 0.12);
  const cloudScale = rand(0.78, 1.3);

  skyClouds.push(
    createSkyCloud(
      pos.x, pos.y, pos.z,
      cloudScale
    )
  );
}

// 12 SAO RẢI RÁC.
// KÍCH THƯỚC NHỎ HƠN - LỚN NHỎ LUÂN PHIÊN.
for (let i = 0; i < 12; i++) {
  const pos = getSkyPosition(i, 12, 0.38);

  skyStars.push({
    r: Math.hypot(pos.x, pos.z),
    a: Math.atan2(pos.z, pos.x),
    y: pos.y,

    size: i % 2 === 0
      ? rand(5.0, 6.2)
      : rand(2.8, 3.6),

    phase: (i % 2) * Math.PI
  });
}

// Trăng lưỡi liềm.
skyMoon = {
  r: 300,
  a: -1.18,
  y: -205,
  size: 8.2
};

// ========================================
// 10. HAI DẢI XOẮN
// MỖI DẢI ĐÚNG 20 NGÔI SAO
// KHOẢNG CÁCH RẤT THƯA
// ========================================

const orbitSpirals = [];

for (let ring = 0; ring < 2; ring++) {
  const points = [];

  const count = 20;
  const turns = 2.5;

  const bottomRadius = 245 + ring * 13;
  const topRadius = 55 + ring * 10;

  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);

    const a =
      u * Math.PI * 2 * turns +
      ring * 2.1;

    const radius =
      bottomRadius +
      (topRadius - bottomRadius) * u;

    const y = 55 - u * 340;

    points.push({
      r: radius,
      a,
      y,

      size: i % 2 === 0
        ? rand(4.6, 5.7)
        : rand(2.6, 3.4),

      phase: (i % 2) * Math.PI
    });
  }

  orbitSpirals.push(points);
}

// ========================================
// 11. HỘP QUÀ 3D
// ========================================

function addGiftBox(
  cx, cy, cz, yaw,
  w, h,
  cBox, cLid, cRib,
  dots
) {
  for (let i = 0; i < dots; i++) {
    let lx = (rnd() - 0.5) * w;
    let ly = -rnd() * h;
    let lz = (rnd() - 0.5) * w;

    const face = i % 5;

    if (face === 0) lx = w * 0.5;
    else if (face === 1) lx = -w * 0.5;
    else if (face === 2) lz = w * 0.5;
    else if (face === 3) lz = -w * 0.5;
    else ly = -h;

    const isLid = ly < -h * 0.78;

    const isRib =
      Math.abs(lx) < Math.max(1.7, w * 0.085) ||
      Math.abs(lz) < Math.max(1.7, w * 0.085);

    const col = isRib
      ? cRib
      : (isLid ? cLid : cBox);

    pushPt(
      cx + lx * Math.cos(yaw) - lz * Math.sin(yaw),
      cy + ly,
      cz + lx * Math.sin(yaw) + lz * Math.cos(yaw),
      col,
      1.8
    );
  }

  const bowDots = Math.max(
    30,
    Math.round(w * 1.45)
  );

  for (let i = 0; i < bowDots; i++) {
    const side = i % 2 ? 1 : -1;
    const a = rnd() * 6.283;

    const lx = side * (
      w * 0.11 + Math.cos(a) * w * 0.11
    );

    const lz = Math.sin(a) * w * 0.095;

    pushPt(
      cx + lx * Math.cos(yaw) - lz * Math.sin(yaw),
      cy - h - 1.5,
      cz + lx * Math.sin(yaw) + lz * Math.cos(yaw),
      cRib,
      1.85
    );
  }

  const edgeDots = Math.max(24, Math.round(w * 1.7));

  for (let i = 0; i < edgeDots; i++) {
    const u = i / edgeDots;

    const lx = (u - 0.5) * w;
    const ly = -h;
    const lz = w * 0.5;

    pushPt(
      cx + lx * Math.cos(yaw) - lz * Math.sin(yaw),
      cy + ly,
      cz + lx * Math.sin(yaw) + lz * Math.cos(yaw),
      cLid,
      1.85
    );
  }
}

// ========================================
// 12. ĐÚNG 72 HỘP QUÀ
// 48 HỘP DƯỚI + 24 HỘP XẾP CHỒNG
// ========================================

const giftPalettes = [
  ['#89cff0', '#d9f0ff', '#ffffff'],
  ['#a2d2ff', '#ffffff', '#ffd166'],
  ['#7cc6fe', '#c8e8ff', '#ffffff'],
  ['#bde0fe', '#f8fcff', '#ffd166'],
  ['#90d5ff', '#e6f3ff', '#ffffff'],
  ['#d5ecff', '#ffffff', '#a2d2ff'],
  ['#6fb7e8', '#cceaff', '#ffffff'],
  ['#e6f3ff', '#ffffff', '#ffd166']
];

const giftRings = [
  { count: 12, radius: 180 },
  { count: 16, radius: 198 },
  { count: 20, radius: 216 }
];

const giftBases = [];

giftStart = pts3D.length;

let giftIndex = 0;

giftRings.forEach((ring, ringIndex) => {
  for (let i = 0; i < ring.count; i++) {
    const angle =
      (i / ring.count) * 6.283 +
      ringIndex * 0.17 +
      rand(-0.09, 0.09) +
      Math.sin(i * 1.73 + ringIndex) * 0.025;

    const radius =
      ring.radius +
      rand(-2.5, 2.5) +
      Math.sin(i * 2.13 + ringIndex) * 1.5;

    const pos = {
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius
    };

    const palette = giftPalettes[
      Math.floor(rnd() * giftPalettes.length)
    ];

    const particleBudget =
      Math.floor(rand(420, 560));

    const sizeRatio =
      (particleBudget - 420) / (560 - 420);

    const width =
      26 + sizeRatio * 11;

    const height =
      width * rand(0.78, 0.9);

    const depth =
      width * rand(0.86, 1.02);

    const yaw = rnd() * 6.283;

    const bottomY = 12 + rand(-2, 3);

    addGiftBox(
      pos.x,
      bottomY,
      pos.z,
      yaw,
      width,
      height,
      palette[0],
      palette[1],
      palette[2],
      particleBudget
    );

    giftBases.push({
      x: pos.x,
      z: pos.z,
      y: bottomY,
      width,
      height,
      depth,
      yaw,
      palette,
      index: giftIndex++,
      ringIndex
    });
  }
});

const upperGiftIndices = [];

for (let i = 0; i < 24; i++) {
  upperGiftIndices.push(
    Math.floor(i * giftBases.length / 24)
  );
}

upperGiftIndices.forEach((baseIndex, i) => {
  const base = giftBases[baseIndex];

  const palette = giftPalettes[
    Math.floor(rnd() * giftPalettes.length)
  ];

  const particleBudget =
    Math.floor(rand(340, 460));

  const sizeRatio =
    (particleBudget - 340) / (460 - 340);

  const width = 22 + sizeRatio * 9;
  const height = width * rand(0.78, 0.9);
  const yaw = base.yaw + rand(-0.25, 0.25);

  const upperY = base.y - base.height;

  addGiftBox(
    base.x + rand(-1, 1),
    upperY,
    base.z + rand(-1, 1),
    yaw,
    width,
    height,
    palette[0],
    palette[1],
    palette[2],
    particleBudget
  );
});

giftEnd = pts3D.length;

// ========================================
// 13. NẾN XANH TRẮNG
// ========================================

const candles = [
  { r: 24, a: 0.2, h: 36 },
  { r: 20, a: 1.5, h: 34 },
  { r: 26, a: 2.8, h: 35 },
  { r: 19, a: 4.1, h: 33 },
  { r: 23, a: 5.3, h: 35 }
];

candles.forEach(cd => {
  const bx = Math.cos(cd.a) * cd.r;
  const bz = Math.sin(cd.a) * cd.r;

  for (let i = 0; i < 240; i++) {
    const ang = rnd() * 6.283;
    const hy = rnd() * cd.h;

    pushPt(
      bx + Math.cos(ang) * 3.2,
      -154 - hy,
      bz + Math.sin(ang) * 3.2,
      Math.floor(hy / 5) % 2
        ? '#ffffff'
        : '#5aa9e6',
      1.7
    );
  }
});

// ========================================
// 14. SAO LƠ LỬNG
// ========================================

const floatStars = [];

// ========================================
// 15. KHÓI
// ========================================

const smokes = [];

// ========================================
// 16. INTRO VÀ THỜI GIAN CHUYỂN MÀU
// ========================================

// Tăng tốc độ hình thành hạt ở mức vừa phải; giữ nguyên toàn bộ thời gian chuyển màu phía sau.
const INTRO_CAKE = 2000;
const INTRO_DECOR = 1800;
const INTRO_GIFTS = 3000;
const INTRO_SKY = 2000;

const INTRO_FORM =
  INTRO_CAKE +
  INTRO_DECOR +
  INTRO_GIFTS +
  INTRO_SKY;

const FINAL_CAKE = 3500;
const FINAL_DECOR = 3500;
const FINAL_GIFTS = 7000;

const FINAL_SKY_CLOUDS = 5200;

const STAR_COLOR_DURATION = 5200;
const STAR_GLOW_DURATION = 4200;

const FLAME_RISE_DURATION = 4200;
const FLAME_STAGGER = 260;

const FINAL_START = INTRO_FORM;

const FINAL_STAGE_START = [
  FINAL_START,
  FINAL_START + FINAL_CAKE,
  FINAL_START + FINAL_CAKE + FINAL_DECOR,
  FINAL_START + FINAL_CAKE + FINAL_DECOR + FINAL_GIFTS
];

const FINAL_STAGE_DURATION = [
  FINAL_CAKE,
  FINAL_DECOR,
  FINAL_GIFTS,
  FINAL_SKY_CLOUDS
];

const CLOUD_COLOR_START = FINAL_STAGE_START[3];

const STAR_COLOR_START =
  CLOUD_COLOR_START +
  FINAL_SKY_CLOUDS;

const STAR_GLOW_START =
  STAR_COLOR_START +
  STAR_COLOR_DURATION;

const INTRO_TOTAL =
  STAR_GLOW_START +
  STAR_GLOW_DURATION;

let introStart = null;
let introParticles = [];
let introReady = false;

// ========================================
// 17. TIẾN ĐỘ CHUYỂN MÀU
// ========================================

function easeIntro(v) {
  v = Math.max(0, Math.min(1, v));
  return v * v * (3 - 2 * v);
}

function easeOutCubic(v) {
  v = Math.max(0, Math.min(1, v));
  return 1 - Math.pow(1 - v, 3);
}

function getFinalProgress(stage, elapsed, giftRadius = 0) {
  if (elapsed < FINAL_STAGE_START[stage]) {
    return 0;
  }

  const duration = FINAL_STAGE_DURATION[stage];
  const start = FINAL_STAGE_START[stage];

  if (stage !== 2) {
    return easeIntro(
      (elapsed - start) / duration
    );
  }

  const ratio = Math.max(
    0,
    Math.min(
      1,
      (giftRadius - giftMinRadius) /
      Math.max(1, giftMaxRadius - giftMinRadius)
    )
  );

  const delay = ratio * duration * 0.55;
  const available = Math.max(1, duration - delay);

  return easeIntro(
    (elapsed - start - delay) / available
  );
}

function getSkyDecorColorProgress(elapsed) {
  if (elapsed < CLOUD_COLOR_START) return 0;

  return easeIntro(
    (elapsed - CLOUD_COLOR_START) /
    FINAL_SKY_CLOUDS
  );
}

function getStarColorProgress(elapsed) {
  if (elapsed < STAR_COLOR_START) return 0;

  return easeIntro(
    (elapsed - STAR_COLOR_START) /
    STAR_COLOR_DURATION
  );
}

function getStarGlowProgress(elapsed) {
  if (elapsed < STAR_GLOW_START) return 0;

  return easeIntro(
    (elapsed - STAR_GLOW_START) /
    STAR_GLOW_DURATION
  );
}

let giftMinRadius = Infinity;
let giftMaxRadius = 0;

for (let i = giftStart; i < giftEnd; i++) {
  const r = pts3D[i].r;
  giftMinRadius = Math.min(giftMinRadius, r);
  giftMaxRadius = Math.max(giftMaxRadius, r);
}

// ========================================
// 18. TẠO MỤC TIÊU INTRO
// ========================================

function makeTargetFromPoint(d, stage, extra = {}) {
  return {
    r: d.r,
    a: d.a,
    y: d.y,
    c: d.c,
    s: d.s,
    spin: 1,
    stage,
    keepGlow: false,
    ...extra
  };
}

function createIncomingPoint() {
  const side = Math.floor(rnd() * 4);

  const margin = Math.max(W, H) * 0.18;
  const along = rnd();

  let sx;
  let sy;

  if (side === 0) {
    sx = -margin;
    sy = along * H;
  } else if (side === 1) {
    sx = W + margin;
    sy = along * H;
  } else if (side === 2) {
    sx = along * W;
    sy = -margin;
  } else {
    sx = along * W;
    sy = H + margin;
  }

  return { sx, sy };
}

// ========================================
// 19. TẠO TOÀN BỘ HẠT INTRO
// ========================================

function makeIntroParticles() {
  const cakeTargets = [];
  const decorTargets = [];
  const giftTargets = [];
  const skyTargets = [];

  // Bánh.
  for (let i = 0; i < cakeEnd; i++) {
    cakeTargets.push(
      makeTargetFromPoint(pts3D[i], 0)
    );
  }

  // Trang trí bánh và nến.
  for (let i = cakeEnd; i < giftStart; i++) {
    decorTargets.push(
      makeTargetFromPoint(pts3D[i], 1)
    );
  }

  for (let i = giftEnd; i < pts3D.length; i++) {
    decorTargets.push(
      makeTargetFromPoint(pts3D[i], 1)
    );
  }

  // Hộp quà.
  const giftPointTargets = [];

  for (let i = giftStart; i < giftEnd; i++) {
    const d = pts3D[i];

    giftPointTargets.push({
      r: d.r,
      a: d.a,
      y: d.y,
      c: d.c,
      s: d.s,
      spin: 1,
      stage: 2,
      keepGlow: false,
      giftRadius: d.r
    });
  }

  giftPointTargets.sort(
    (a, b) => a.giftRadius - b.giftRadius
  );

  giftTargets.push(...giftPointTargets);

  // Mây trên trời.
  for (const cloud of skyClouds) {
    for (const d of cloud) {
      skyTargets.push({
        r: Math.hypot(d.x, d.z),
        a: Math.atan2(d.z, d.x),
        y: d.y,
        c: d.color,
        s: d.size,
        spin: 1,
        stage: 3,
        keepGlow: false,
        skyType: 'cloud'
      });
    }
  }

  // 12 sao rải rác.
  skyStars.forEach(star => {
    skyTargets.push({
      r: star.r,
      a: star.a,
      y: star.y,
      c: '#ffffff',
      s: 2.1,
      spin: 1,
      stage: 3,
      keepGlow: true,
      skyType: 'star'
    });
  });

  // Hai dải xoắn, mỗi dải đúng 20 sao.
  orbitSpirals.forEach(ring => {
    ring.forEach(star => {
      skyTargets.push({
        r: star.r,
        a: star.a,
        y: star.y,
        c: '#ffffff',
        s: 2.2,
        spin: -1,
        stage: 3,
        keepGlow: true,
        skyType: 'spiral'
      });
    });
  });

  // Trăng lưỡi liềm gồm các hạt trắng.
  moonParticles.length = 0;

  const moonRadius = skyMoon.size;
  const moonAngle = skyMoon.a;

  const moonX = Math.cos(moonAngle) * skyMoon.r;
  const moonZ = Math.sin(moonAngle) * skyMoon.r;

  const tangentX = -Math.sin(moonAngle);
  const tangentZ = Math.cos(moonAngle);

  let moonMade = 0;
  let moonTries = 0;

  while (moonMade < 420 && moonTries < 9000) {
    moonTries++;

    const u = rand(-moonRadius, moonRadius);
    const v = rand(-moonRadius, moonRadius);

    const inOuter =
      u * u + v * v <= moonRadius * moonRadius;

    const innerU = u - moonRadius * 0.48;
    const innerRadius = moonRadius * 0.88;

    const inInner =
      innerU * innerU + v * v <
      innerRadius * innerRadius;

    if (!inOuter || inInner) continue;

    const wx = moonX + tangentX * u;
    const wz = moonZ + tangentZ * u;

    const particle = {
      r: Math.hypot(wx, wz),
      a: Math.atan2(wz, wx),
      y: skyMoon.y + v,
      size: rand(1.15, 2.0)
    };

    moonParticles.push(particle);

    skyTargets.push({
      r: particle.r,
      a: particle.a,
      y: particle.y,
      c: '#ffffff',
      s: particle.size,
      spin: 1,
      stage: 3,
      keepGlow: true,
      skyType: 'moon'
    });

    moonMade++;
  }

  const chosen = [
    ...cakeTargets,
    ...decorTargets,
    ...giftTargets,
    ...skyTargets
  ];

  const SKY_FORM_START =
    INTRO_CAKE +
    INTRO_DECOR +
    INTRO_GIFTS;

  const stageStart = [
    0,
    INTRO_CAKE,
    INTRO_CAKE + INTRO_DECOR,
    SKY_FORM_START
  ];

  const stageDuration = [
    INTRO_CAKE,
    INTRO_DECOR,
    INTRO_GIFTS,
    INTRO_SKY
  ];

  introParticles = chosen.map(target => {
    const source = createIncomingPoint();

    const theta = rnd() * 6.283;
    const zAngle = Math.acos(2 * rnd() - 1);
    const radius = Math.cbrt(rnd()) * 76;

    const sx3 =
      Math.sin(zAngle) * Math.cos(theta) * radius;

    const sy3 = Math.cos(zAngle) * radius;

    const sz3 =
      Math.sin(zAngle) * Math.sin(theta) * radius;

    let waveDelay = 0;

    if (target.stage === 2) {
      const ratio = (
        target.giftRadius - giftMinRadius
      ) / Math.max(
        1,
        giftMaxRadius - giftMinRadius
      );

      waveDelay = ratio * INTRO_GIFTS * 0.48;
    }

    return {
      sx: source.sx,
      sy: source.sy,

      sx3,
      sy3,
      sz3,

      target,

      stage: target.stage,
      stageStart: stageStart[target.stage],
      duration: stageDuration[target.stage],

      waveDelay,

      swirl: rand(2.4, 4.8),
      swirlRadius: rand(22, 68),
      swirlPhase: rnd() * 6.283,

      size: rand(0.8, 1.9),
      twinkle: rnd() * 6.283
    };
  });

  introReady = true;
}

// ========================================
// 20. VẼ HẠT INTRO
// ========================================

function drawIntroParticles(t, cw) {
  if (!introReady) makeIntroParticles();
  if (introStart === null) introStart = t;

  const elapsed = t - introStart;
  introElapsed = elapsed;

  const formEnd = INTRO_FORM;

  const SKY_FORM_START =
    INTRO_CAKE +
    INTRO_DECOR +
    INTRO_GIFTS;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (elapsed < formEnd) {
    for (let i = 0; i < introParticles.length; i++) {
      const d = introParticles[i];
      const target = d.target;

      if (
        target.stage === 3 &&
        elapsed < SKY_FORM_START
      ) {
        continue;
      }

      const rotation =
        cw * (target.spin === -1 ? -1 : 1);

      const p = P(
        target.r,
        target.a + rotation,
        target.y
      );

      const localElapsed =
        elapsed - d.stageStart - d.waveDelay;

      const availableDuration =
        Math.max(1, d.duration - d.waveDelay);

      const progress = easeIntro(
        localElapsed / availableDuration
      );

      if (localElapsed < 0) continue;

      let x = d.sx;
      let y = d.sy;

      let alpha = 1;

      if (progress < 1) {
        const q = progress;
        const remaining = 1 - q;

        const dx = p.x - d.sx;
        const dy = p.y - d.sy;

        const angle =
          d.swirlPhase +
          d.swirl * Math.PI * 2 * remaining;

        const swirlAmount =
          d.swirlRadius * SC *
          Math.sin(Math.PI * q) *
          remaining;

        const offsetX =
          Math.cos(angle) * swirlAmount;

        const offsetY =
          Math.sin(angle) * swirlAmount;

        const approach = easeOutCubic(q);

        x = d.sx + dx * approach + offsetX;
        y = d.sy + dy * approach + offsetY;

        alpha =
          0.88 +
          0.12 * Math.sin(
            t * 0.006 + d.twinkle
          );
      } else {
        x = p.x;
        y = p.y;

        alpha =
          0.94 +
          0.06 * Math.sin(t * 0.006 + d.twinkle);
      }

      const pulse =
        0.78 + 0.22 * Math.sin(
          t * 0.006 + d.twinkle
        );

      const radius = d.size * SC * 0.92;

      ctx.globalAlpha = alpha * pulse;
      ctx.fillStyle = '#ffffff';

      ctx.beginPath();
      ctx.arc(
        x,
        y,
        Math.max(0.65, radius),
        0,
        6.283
      );
      ctx.fill();
    }
  }

  ctx.restore();

  // Nhạc bắt đầu ngay khi toàn bộ hình thành xong.
  if (elapsed >= formEnd && !introFinished) {
    onIntroFinished();
  }

  // Lửa nến chỉ xuất hiện sau khi mây, trăng và sao hoàn tất.
  if (elapsed >= INTRO_TOTAL) {
    candlesIgnited = true;

    flameProgress = easeIntro(
      (elapsed - INTRO_TOTAL) / FLAME_RISE_DURATION
    );

    const allFlamesFinished =
      elapsed >=
      INTRO_TOTAL +
      FLAME_RISE_DURATION +
      (candles.length - 1) * FLAME_STAGGER;

    if (allFlamesFinished) {
      candlesFullyIgnited = true;
      introComplete = true;
    }
  }

  return elapsed;
}

// ========================================
// 21. VẼ MÂY TRÊN TRỜI
// ========================================

function drawSkyPoints(points, angle, front, elapsed) {
  if (elapsed < INTRO_FORM) return;

  const progress = getSkyDecorColorProgress(elapsed);

  for (let i = 0; i < points.length; i++) {
    const d = points[i];

    const r = Math.hypot(d.x, d.z);
    const a = Math.atan2(d.z, d.x) + angle;
    const p = P(r, a, d.y);

    if ((p.z >= 0) !== front) continue;

    ctx.fillStyle = mixColor(
      GLOW_COLOR,
      d.color,
      progress
    );

    ctx.fillRect(
      p.x,
      p.y,
      d.size * SC,
      d.size * SC
    );
  }
}

// ========================================
// 22. VẼ TRĂNG LƯỠI LIỀM
// QUẦNG SÁNG MỜ VÀ NHẸ HƠN
// TRĂNG KHÔNG NHẤP NHÁY
// ========================================

function drawMoonParticle2D(
  x, y, r, alpha, glowStrength, coreColor
) {
  ctx.save();
  ctx.translate(x, y);

  if (glowStrength > 0.001) {
    const glowRadius = r * (1.8 + glowStrength * 2.2);

    const glowAlpha =
      alpha * glowStrength * 0.24;

    const glow = ctx.createRadialGradient(
      0, 0, 0,
      0, 0, glowRadius
    );

    glow.addColorStop(
      0,
      `rgba(255,255,255,${glowAlpha * 0.48})`
    );

    glow.addColorStop(
      0.38,
      `rgba(205,235,255,${glowAlpha * 0.24})`
    );

    glow.addColorStop(
      0.72,
      `rgba(205,235,255,${glowAlpha * 0.08})`
    );

    glow.addColorStop(1, 'rgba(205,235,255,0)');

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, glowRadius, 0, 6.283);
    ctx.fill();
  }

  ctx.globalAlpha = alpha;
  ctx.fillStyle = coreColor;

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.88, 0, 6.283);
  ctx.fill();

  ctx.restore();
}

function drawSkyMoonParticles(angle, front, elapsed) {
  if (elapsed < INTRO_FORM) return;

  const colorProgress = getStarColorProgress(elapsed);
  const glowProgress = getStarGlowProgress(elapsed);

  const coreColor = mixColor(
    '#ffffff',
    STAR_FINAL_COLOR,
    colorProgress
  );

  const glowStrength = glowProgress;

  moonParticles.forEach(particle => {
    const p = P(
      particle.r,
      particle.a + angle,
      particle.y
    );

    if ((p.z >= 0) !== front) return;

    drawMoonParticle2D(
      p.x,
      p.y,
      particle.size * SC,
      0.98,
      glowStrength,
      coreColor
    );
  });
}

// ========================================
// 23. VẼ SAO 2D
// SAO 4 CÁNH NHỎ, RÕ TỪNG CÁNH
// QUẦNG NGOÀI XANH - TRONG VÀNG NHẠT
// ========================================

function drawStar2D(
  x, y, r, al,
  pale = false,
  glowStrength = 1,
  coreColor = '#ffffff'
) {
  if (al <= 0.001) return;

  ctx.save();
  ctx.translate(x, y);

  // Quầng sáng rõ hơn một chút.
  // Tâm vàng nhạt, chuyển dần ra xanh dương ở ngoài.
  if (glowStrength > 0.001) {
    const glowRadius = r * (2.0 + glowStrength * 2.5);

    const g = ctx.createRadialGradient(
      0, 0, 0,
      0, 0, glowRadius
    );

    const glowAlpha =
      al * glowStrength * 0.62;

    g.addColorStop(
      0,
      `rgba(255,245,205,${glowAlpha * 0.72})`
    );

    g.addColorStop(
      0.22,
      `rgba(255,239,190,${glowAlpha * 0.54})`
    );

    g.addColorStop(
      0.48,
      `rgba(190,220,255,${glowAlpha * 0.34})`
    );

    g.addColorStop(
      0.72,
      `rgba(105,170,235,${glowAlpha * 0.20})`
    );

    g.addColorStop(
      0.9,
      `rgba(75,145,220,${glowAlpha * 0.07})`
    );

    g.addColorStop(1, 'rgba(75,145,220,0)');

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, glowRadius, 0, 6.283);
    ctx.fill();
  }

  // SAO 4 CÁNH:
  // Bốn đầu nhọn rõ ràng, bốn khe lõm sâu.
  const outerRadius = r;
  const innerRadius = r * 0.19;

  ctx.beginPath();

  for (let i = 0; i < 8; i++) {
    const angle =
      -Math.PI / 2 +
      i * Math.PI / 4;

    const radius =
      i % 2 === 0
        ? outerRadius
        : innerRadius;

    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;

    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }

  ctx.closePath();

  ctx.fillStyle = coreColor;
  ctx.globalAlpha = al;
  ctx.fill();

  // Viền mảnh để giữ rõ từng cánh.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = Math.max(0.35, r * 0.045);
  ctx.lineJoin = 'miter';
  ctx.stroke();

  // Tâm nhỏ, không che mất khe giữa các cánh.
  ctx.globalAlpha = Math.min(1, al * 1.04);
  ctx.fillStyle = '#fff9e8';

  ctx.beginPath();
  ctx.arc(
    0,
    0,
    Math.max(0.35, r * 0.075),
    0,
    6.283
  );
  ctx.fill();

  ctx.restore();
}

// ========================================
// 24. VẼ CHI TIẾT BẦU TRỜI
// MÂY TRƯỚC - TRĂNG VÀ SAO SAU
// ========================================

function drawSkyDecorations(cakeAngle, t, front, elapsed) {
  if (elapsed < INTRO_FORM) return;

  skyClouds.forEach(cloud => {
    drawSkyPoints(cloud, cakeAngle, front, elapsed);
  });

  drawSkyMoonParticles(
    cakeAngle,
    front,
    elapsed
  );

  const colorProgress = getStarColorProgress(elapsed);
  const glowProgress = getStarGlowProgress(elapsed);

  // 12 SAO RẢI RÁC.
  skyStars.forEach((star, index) => {
    const p = P(
      star.r,
      star.a + cakeAngle,
      star.y
    );

    if ((p.z >= 0) !== front) return;

    // Hai sao liền kề nhấp nháy ngược pha.
    const blinkWave =
      0.5 +
      0.5 * Math.sin(
        t * 0.006 + star.phase
      );

    const twinkle =
      0.38 + 0.62 * blinkWave;

    const starSize = star.size * SC;

    // Sao rải rác xanh dương đậm hơn sao xoáy.
    const coreColor = mixColor(
      '#ffffff',
      SCATTERED_STAR_COLOR,
      colorProgress
    );

    drawStar2D(
      p.x,
      p.y,
      starSize,
      twinkle,
      false,
      glowProgress,
      coreColor
    );
  });
}

// ========================================
// 25. VẼ SAO RẢI RÁC PHỤ
// ========================================

function drawFloatingStars(cakeAngle, t, front, elapsed) {
  if (elapsed < INTRO_FORM) return;

  const skyProgress = getSkyDecorColorProgress(elapsed);

  for (let i = 0; i < floatStars.length; i++) {
    const st = floatStars[i];

    const p = P(
      st.r,
      st.ba + cakeAngle,
      st.y
    );

    if ((p.z >= 0) !== front) continue;

    const al = (front ? 0.95 : 0.45) *
      (0.55 + 0.45 * Math.sin(t * 0.006 + st.tw));

    if (st.isStar) {
      drawStar2D(
        p.x,
        p.y,
        st.sz * (front ? 1 : 0.65) * SC,
        al * skyProgress
      );
    } else {
      const color = mixColor(
        GLOW_COLOR,
        '#d9f2ff',
        skyProgress
      );

      ctx.save();
      ctx.globalAlpha = al * skyProgress;
      ctx.fillStyle = color;
      ctx.shadowColor = '#66c2ff';
      ctx.shadowBlur = front ? 10 : 4;

      ctx.beginPath();
      ctx.arc(
        p.x,
        p.y,
        st.sz * (front ? 1 : 0.65) * SC,
        0,
        6.283
      );
      ctx.fill();

      ctx.restore();
    }
  }
}

// ========================================
// 26. VẼ HAI DẢI XOẮN
// XOẮN LÊN CAO, XOAY NGƯỢC CHIỀU BÁNH
// MỖI DẢI 20 SAO
// SAO 4 CÁNH - TO NHỎ XEN KẼ
// NHẤP NHÁY LUÂN PHIÊN LIÊN TỤC
// ========================================

function drawOrbitSpirals(cakeAngle, t, front, elapsed) {
  if (elapsed < INTRO_FORM) return;

  const reverseAngle = -cakeAngle;

  const colorProgress = getStarColorProgress(elapsed);
  const glowProgress = getStarGlowProgress(elapsed);

  orbitSpirals.forEach(ring => {
    ring.forEach((star, index) => {
      const p = P(
        star.r,
        star.a + reverseAngle,
        star.y
      );

      if ((p.z >= 0) !== front) return;

      // Hai sao liền kề nhấp nháy ngược pha.
      const blinkWave =
        0.5 +
        0.5 * Math.sin(
          t * 0.006 + star.phase
        );

      const twinkle =
        0.38 + 0.62 * blinkWave;

      // Sao xoáy màu vàng kem nhạt.
      const coreColor = mixColor(
        '#ffffff',
        STAR_FINAL_COLOR,
        colorProgress
      );

      drawStar2D(
        p.x,
        p.y,
        star.size * SC,
        twinkle,
        true,
        glowProgress,
        coreColor
      );
    });
  });
}

// ========================================
// 27. VẼ LỬA NẾN TỪ TỪ
// ========================================

function drawCandleFlame(p, t, i, progress, extinguish = 1) {
  if (progress <= 0 || extinguish <= 0) return;

  const appear = easeIntro(progress);

  const gentleWave =
    Math.sin(t * 0.0022 + i * 1.7) * 0.045 * appear;

  const flameScale =
    (0.96 + gentleWave) * appear * extinguish;

  const flicker =
    Math.sin(t * 0.003 + i * 2.1) * 0.7 * SC * appear;

  const glowAlpha = 0.28 * appear * extinguish;

  ctx.save();
  ctx.translate(p.x, p.y - 3 * SC);
  ctx.scale(flameScale, flameScale);
  ctx.globalAlpha = appear * extinguish;

  const glow = ctx.createRadialGradient(
    0, -8 * SC, 1 * SC,
    0, -8 * SC, 19 * SC
  );

  glow.addColorStop(
    0,
    `rgba(255,224,145,${glowAlpha})`
  );
  glow.addColorStop(
    0.55,
    `rgba(255,205,110,${glowAlpha * 0.42})`
  );
  glow.addColorStop(1, 'rgba(255,205,110,0)');

  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -8 * SC, 19 * SC, 0, 6.283);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,190,82,0.9)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(
    -5.5 * SC, -6 * SC,
    -4.2 * SC, -13 * SC,
    flicker, -20 * SC
  );
  ctx.bezierCurveTo(
    5.5 * SC, -13 * SC,
    5 * SC, -6 * SC,
    0, 0
  );
  ctx.fill();

  ctx.fillStyle = 'rgba(255,248,213,0.95)';
  ctx.beginPath();
  ctx.moveTo(0, -2 * SC);
  ctx.bezierCurveTo(
    -2.7 * SC, -7 * SC,
    -1.5 * SC, -11 * SC,
    flicker * 0.45, -14 * SC
  );
  ctx.bezierCurveTo(
    3 * SC, -10 * SC,
    2.5 * SC, -6 * SC,
    0, -2 * SC
  );
  ctx.fill();

  ctx.restore();
}

// ========================================
// 28. ANIMATION 3D
// ========================================

function getPointStage(index) {
  if (index < cakeEnd) return 0;
  if (index < giftStart) return 1;
  if (index < giftEnd) return 2;
  return 1;
}

function loop(t) {
  ctx.clearRect(0, 0, W, H);

  if (!isDragging) {
    autoAngle += 0.00028 * (t - (loop.lastT || t));
  }

  loop.lastT = t;

  const cw = autoAngle + userAngle;

  const elapsed = drawIntroParticles(t, cw);

  if (elapsed >= INTRO_FORM) {
    // Phần phía sau bánh.
    drawSkyDecorations(cw, t, false, elapsed);
    drawFloatingStars(cw, t, false, elapsed);
    drawOrbitSpirals(cw, t, false, elapsed);

    // Chiếu các hạt 3D.
    const projected = new Array(pts3D.length);

    for (let i = 0; i < pts3D.length; i++) {
      const d = pts3D[i];
      const p = P(d.r, d.a + cw, d.y);

      const stage = getPointStage(i);

      const progress = getFinalProgress(
        stage,
        elapsed,
        stage === 2 ? d.r : 0
      );

      projected[i] = {
        x: p.x,
        y: p.y,
        z: p.z,
        c: mixColor(GLOW_COLOR, d.c, progress),
        s: d.s * SC
      };
    }

    projected.sort((a, b) => a.z - b.z);

    for (let i = 0; i < projected.length; i++) {
      const pt = projected[i];

      ctx.fillStyle = pt.c;
      ctx.fillRect(
        pt.x,
        pt.y,
        pt.s,
        pt.s
      );
    }

    // Phần phía trước bánh.
    drawSkyDecorations(cw, t, true, elapsed);

    // Nến cháy dần sau khi trăng và sao hoàn tất.
    if (candlesIgnited && !lit && fSc > 0) {
      fSc = Math.max(0, fSc - 0.045);
    }

    if (candlesIgnited && lit) {
      candles.forEach((c, i) => {
        const p = P(
          c.r,
          c.a + cw,
          -154 - c.h
        );

        const individualProgress = easeIntro(
          (
            elapsed -
            INTRO_TOTAL -
            i * FLAME_STAGGER
          ) / FLAME_RISE_DURATION
        );

        drawCandleFlame(
          p,
          t,
          i,
          individualProgress,
          fSc
        );
      });
    }

    // Khói sau khi thổi nến.
    for (let i = smokes.length - 1; i >= 0; i--) {
      const sm = smokes[i];

      sm.x += sm.vx;
      sm.y += sm.vy;
      sm.a -= 0.015;

      if (sm.a <= 0) {
        smokes.splice(i, 1);
        continue;
      }

      ctx.fillStyle = `rgba(150,185,215,${sm.a})`;

      ctx.beginPath();
      ctx.arc(
        sm.x,
        sm.y,
        sm.r * SC,
        0,
        6.283
      );
      ctx.fill();
    }

    // Sao và vòng xoắn phía trước.
    drawFloatingStars(cw, t, true, elapsed);
    drawOrbitSpirals(cw, t, true, elapsed);
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// ========================================
// 29. CLICK NHANH VÀO BÁNH
// THỔI NẾN / MỞ LỜI NHẮN
// NHẤN GIỮ HOẶC KÉO - CHỈ XOAY BÁNH
// ========================================

function isCakeHit(e) {
  const rect = cv.getBoundingClientRect();

  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  const cakeCenterX = CX();
  const cakeCenterY = CY() - 62 * SC;

  const radiusX = 178 * SC;
  const radiusY = 150 * SC;

  const dx = (x - cakeCenterX) / radiusX;
  const dy = (y - cakeCenterY) / radiusY;

  return dx * dx + dy * dy <= 1;
}

const modal = document.getElementById('modal');

cv.addEventListener('click', e => {
  if (suppressClick) {
    suppressClick = false;
    return;
  }

  if (!isCakeHit(e)) return;

  if (!introComplete || !candlesFullyIgnited) {
    return;
  }

  if (lit) {
    lit = false;

    candles.forEach(c => {
      const p = P(
        c.r,
        c.a + autoAngle + userAngle,
        -154 - c.h
      );

      for (let i = 0; i < 6; i++) {
        smokes.push({
          x: p.x,
          y: p.y - 5,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -0.9 - Math.random() * 0.6,
          r: 2.8,
          a: 0.75
        });
      }
    });

    document.getElementById('hint').textContent =
      'Ước nguyện đã được gửi đi...';

    setTimeout(() => {
      modal.classList.add('show');
    }, 650);

  } else {
    modal.classList.add('show');
  }
});

// ========================================
// 30. ĐÓNG LỜI NHẮN
// ========================================

document.getElementById('cBtn').addEventListener('click', () => {
  modal.classList.remove('show');
});