/* ══════════════════════════════════════════════════════════════
   조이 & 뮤대리 오피스 — 2D 가상 오피스 (Firebase Realtime DB)
   ══════════════════════════════════════════════════════════════ */
(() => {
'use strict';

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDiaZvi4YUTtusnWDOeaD774ZP998M6g5I",
  authDomain: "joy-muse-office.firebaseapp.com",
  databaseURL: "https://joy-muse-office-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "joy-muse-office",
  storageBucket: "joy-muse-office.firebasestorage.app",
  messagingSenderId: "363366510799",
  appId: "1:363366510799:web:01745038cfcff1a613c7ba"
};

/* ── 세계 좌표 ─────────────────────────────────────────────── */
const W = 1200, H = 800;
const BOUNDS = { x0: 72, x1: 1128, y0: 180, y1: 758 };

/* 통과할 수 없는 가구 (발끝 좌표 기준) — 4개 파스텔 방 (2×2) */
const OBSTACLES = [
  /* 리서치실 (핑크) */
  { x0: 84,  x1: 196, y0: 198, y1: 352 },   /* 책장 */
  { x0: 188, x1: 236, y0: 330, y1: 356 },   /* 지구본 */
  { x0: 232, x1: 412, y0: 352, y1: 430 },   /* 책상 */
  { x0: 532, x1: 566, y0: 418, y1: 446 },   /* 화분 */
  /* 대본·기획실 (민트) */
  { x0: 628, x1: 664, y0: 418, y1: 446 },   /* 화분 */
  { x0: 788, x1: 968, y0: 352, y1: 430 },   /* 책상 */
  { x0: 1036, x1: 1128, y0: 272, y1: 360 }, /* 서류 캐비닛 */
  /* 편집·제작실 (라벤더) */
  { x0: 84,  x1: 168, y0: 536, y1: 642 },   /* 카메라 삼각대 */
  { x0: 190, x1: 382, y0: 524, y1: 622 },   /* 듀얼 모니터 데스크 */
  { x0: 404, x1: 492, y0: 544, y1: 606 },   /* 필름 릴 */
  { x0: 232, x1: 412, y0: 666, y1: 734 },   /* 책상 */
  /* 업로드·회의실 (크림) */
  { x0: 774, x1: 878, y0: 556, y1: 630 },   /* 택배 상자 */
  { x0: 896, x1: 974, y0: 552, y1: 612 },   /* 체크리스트 */
  { x0: 1026, x1: 1096, y0: 560, y1: 652 }, /* 우체통 */
  { x0: 788, x1: 968, y0: 660, y1: 734 }    /* 책상 */
];
const TABLE = { cx: -9999, cy: -9999, rx: 1, ry: 1 };   /* 원형 회의 테이블 없음 */

const ZONES = [
  { key:'research', name:'리서치실',      icon:'🔍', x0:58,  x1:586,  y0:170, y1:456 },
  { key:'planning', name:'대본·기획실',   icon:'✍️', x0:614, x1:1142, y0:170, y1:456 },
  { key:'editing',  name:'편집·제작실',   icon:'🎬', x0:58,  x1:586,  y0:484, y1:774 },
  { key:'upload',   name:'업로드·회의실', icon:'📮', x0:614, x1:1142, y0:484, y1:774 }
];

const STATUS = {
  work:    { emoji:'💻', label:'업무 중' },
  meeting: { emoji:'💬', label:'회의 중' },
  coffee:  { emoji:'☕', label:'커피 타임' },
  away:    { emoji:'🌙', label:'자리 비움' }
};

const PRESETS = {
  joy:  { kind:'joy',  name:'조이',   role:'크리에이터 · 운영',        roleIcon:'✨', color:'#EFA396', seat:{x:730,y:406} },   /* 대본·기획실 */
  muse: { kind:'muse', name:'뮤대리', role:'정보 탐색 · 공유 & 정리',  roleIcon:'🔍', color:'#8FB6A6', seat:{x:470,y:404} },   /* 리서치실 */
  pickle: { kind:'pickle', name:'피클이', role:'🩷 AI 비서 · 일정/콘텐츠 챙김', roleIcon:'🩷', color:'#F9B4C4', seat:{x:740,y:704} }, /* 업로드·회의실 */
  jidaeri: { kind:'jidaeri', name:'지대리', role:'이미지 제작 · 자료 수집', roleIcon:'🎨', color:'#9BB8DE', seat:{x:450,y:680} } /* 편집·제작실 */
};
const CUSTOM_ROLE = { role:'오피스 메이트', roleIcon:'🎨' };
const PALETTE = ['#EFA396','#8FB6A6','#9BB8DE','#E0B76A','#C3A2D6','#7FBFC4'];

const FONT = `'Pretendard','Apple SD Gothic Neo','Noto Sans KR',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif`;

/* ── 캐릭터 표시 크기 ─────────────────────────────────────────
   CHAR_SCALE : 캐릭터 몸 전체(그림자·디테일 포함)를 발끝 기준으로 확대
   TAG_TOP    : 발끝에서 이름표 아래(머리 위)까지 거리
   uiBoost()  : 화면이 좁아 축소 렌더될 때 이름표·말풍선 글씨를 보정 */
const CHAR_SCALE = 1.5;
const TAG_TOP = 90 * CHAR_SCALE;
const TAG_H = 36;
const TAG_GAP = 8;
function uiBoost() { return clamp(1 / (scale * 1.4), 1, 1.75); }

/* ── DOM ───────────────────────────────────────────────────── */
const $ = s => document.querySelector(s);
const canvas = $('#scene');
const ctx = canvas.getContext('2d');
const bgCanvas = document.createElement('canvas');
const bgCtx = bgCanvas.getContext('2d');
const wrapEl = $('#canvasWrap');
const chatListEl = $('#chatList');
const chatForm = $('#chatForm');
const chatInput = $('#chatInput');
const chatPanelEl = $('#panel-chat');
const chatAttachEl = $('#chatAttach');
const chatThumbsEl = $('#chatThumbs');
const chatNoteEl = $('#chatNote');
const chatFilesEl = $('#chatFiles');
const promptForm = $('#promptForm');
const promptInput = $('#promptInput');
const boardListEl = $('#boardList');
const boardForm = $('#boardForm');
const boardText = $('#boardText');
const boardUrl = $('#boardUrl');
const peopleListEl = $('#peopleList');
const statusSelect = $('#statusSelect');
const netState = $('#netState');
const zoneNameEl = $('#zoneName');
const zoneIconEl = $('#zoneIcon');
const entryModal = $('#entryModal');
const hintEl = $('#hint');
/* 자료함 */
const archiveListEl = $('#archiveList');
const archPanelEl = $('#panel-archive');
const archFormEl = $('#archForm');
const archTitleEl = $('#archTitle');
const archBodyEl = $('#archBody');
const archFilesEl = $('#archFiles');
const archImgUrlEl = $('#archImgUrl');
const archUrlAddEl = $('#archUrlAdd');
const archThumbsEl = $('#archThumbs');
const archNewBtn = $('#archNewBtn');
const archCountEl = $('#archCount');
const archDotEl = $('#archiveDot');
const archSubmitEl = $('#archSubmit');
/* 이미지 크게 보기 */
const lbEl = $('#lightbox');
const lbImgEl = $('#lbImg');
const lbCounterEl = $('#lbCounter');
const lbCaptionEl = $('#lbCaption');
const lbPrevEl = $('#lbPrev');
const lbNextEl = $('#lbNext');
const lbDlEl = $('#lbDl');

/* ── 상태 ──────────────────────────────────────────────────── */
let scale = 1, offX = 0, offY = 0, dpr = 1, bgDirty = true;

const me = {
  uid: null, name: '', role: '', roleIcon: '', kind: 'joy', color: '#EFA396',
  x: 200, y: 322, tx: null, ty: null, walking: false, phase: 0, facing: 1, seed: 1,
  status: 'work', zone: 'work', lastDist: Infinity, stallT: 0
};
let profile = null;
let db = null;
let connected = false;
let users = {};
const others = {};
const bubbles = {};
let messages = [];
let olderExhausted = false;   /* 더 불러올 과거 대화가 없으면 true */
let loadingOlder = false;     /* 과거 대화(60개) 조회 중 */
let chatStickBottom = true;   /* 채팅을 맨 아래에서 보고 있는지 (새 메시지 오면 따라 내려감) */
let chatAutoOlderArmed = false; /* 사용자가 직접 위로 스크롤한 뒤에만 맨 위 자동 로딩 */
let chatLastScrollTop = 0;      /* 직전 스크롤 위치 (초기 맨 아래 이동과 사용자 스크롤 구분) */
let board = {};
let boardCat = 'task';
let archive = {};            /* /archive — { title, body, images:[{name,url}], by, uid, color, ts } */
let archOpen = false;
let pendingImages = [];      /* 올리기 전에 모아 둔 이미지 [{name,url}] */
const archExpanded = new Set();   /* 펼쳐 둔 카드 key */
const lightbox = { list: [], index: 0, title: '', fallbackName: '' };
let lastPush = 0;
let pendingPick = null;
let pendingColor = PALETTE[1];
const keys = new Set();

/* ── 유틸 ──────────────────────────────────────────────────── */
function rr(c, x, y, w, h, r) {
  if (w < 0) { x += w; w = -w; }
  if (h < 0) { y += h; h = -h; }
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function fillRR(c, x, y, w, h, r, fill, stroke, lw) {
  rr(c, x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1.6; c.stroke(); }
}
function fitText(c, text, maxW) {
  if (c.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && c.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}
function wrapText(c, text, maxW) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function zoneOf(x, y) {
  for (const z of ZONES) if (x >= z.x0 && x < z.x1 && y >= z.y0 && y < z.y1) return z;
  return { key:'hall', name:'복도', icon:'🚶' };
}
const esc = s => String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

/* ── 가구 충돌 : 테이블 타원 + 사각 가구 ──────────────── */
function insideEllipse(x, y) {
  const nx = (x - TABLE.cx) / TABLE.rx, ny = (y - TABLE.cy) / TABLE.ry;
  return nx * nx + ny * ny < 1;
}
function insideRect(r, x, y) { return x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1; }
function blocked(x, y) {
  if (insideEllipse(x, y)) return true;
  for (const r of OBSTACLES) if (insideRect(r, x, y)) return true;
  return false;
}
/* 이동은 자유롭게 하되, 멈출 때 가구 안이면 가장자리로 내보냄 */
function tryMove(nx, ny) {
  me.x = clamp(nx, BOUNDS.x0, BOUNDS.x1);
  me.y = clamp(ny, BOUNDS.y0, BOUNDS.y1);
  return true;
}
/* 가구(테이블·사각 가구) 안이면 가장 가까운 바깥으로 */
function freeSpot(x, y) {
  let px = clamp(x, BOUNDS.x0, BOUNDS.x1), py = clamp(y, BOUNDS.y0, BOUNDS.y1);
  for (let i = 0; i < 3; i++) {
    let moved = false;
    if (insideEllipse(px, py)) {
      const nx = (px - TABLE.cx) / TABLE.rx, ny = (py - TABLE.cy) / TABLE.ry;
      const d = Math.hypot(nx, ny);
      if (d < 0.0001) { px = TABLE.cx; py = TABLE.cy + TABLE.ry * 1.06; }
      else { px = TABLE.cx + (nx / d) * TABLE.rx * 1.05; py = TABLE.cy + (ny / d) * TABLE.ry * 1.05; }
      moved = true;
    }
    for (const r of OBSTACLES) {
      if (insideRect(r, px, py)) {
        const dl = px - r.x0, dr = r.x1 - px, dt = py - r.y0, db = r.y1 - py;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) px = r.x0 - 3; else if (m === dr) px = r.x1 + 3;
        else if (m === dt) py = r.y0 - 3; else py = r.y1 + 3;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return { x: clamp(px, BOUNDS.x0, BOUNDS.x1), y: clamp(py, BOUNDS.y0, BOUNDS.y1) };
}
function timeStr(ts) {
  const d = new Date(ts || Date.now());
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
function relTime(ts) {
  const s = Math.floor((Date.now() - (ts || 0)) / 1000);
  if (s < 60) return '방금';
  if (s < 3600) return Math.floor(s / 60) + '분 전';
  if (s < 86400) return Math.floor(s / 3600) + '시간 전';
  return Math.floor(s / 86400) + '일 전';
}

/* ══════════════════════════════════════════════════════════════
   장면 그리기 — 파스텔 동화풍 오피스
   ══════════════════════════════════════════════════════════════ */
const P = {
  ink:'#6D4C3D', inkSoft:'#8C6E5A',
  grass:'#E4EED8', grassDark:'#CBDFBC', grassTuft:'#A6C696',
  wallBand:'#F7EBD9', bldg:'#FBF3E7', corridor:'#F6EAD9',
  wood:'#E8C899', woodMid:'#DCB582', woodTop:'#F2DBB8', woodEdge:'#C79C69',
  paper:'#FFFDF7', white:'#FFFFFF',
  pink:'#FCE8EE', pinkEdge:'#EBC4D0', pinkDeep:'#E2776B', pinkLight:'#F9C3CF',
  mint:'#E6F3EA', mintEdge:'#C3DECC',
  lavender:'#EFE8FA', lavenderEdge:'#D3C5EE', lavender2:'#CBB9EA',
  cream:'#FBF1DC', creamEdge:'#E8D6B8',
  leaf:'#9CC79B', leafDark:'#6FA377', leafLight:'#C0DFB4',
  sky:'#CDE8F5', hill:'#B8D9A8', butter:'#F6D98A', blue:'#A9C9E8',
  screen:'#6F7F8C', skin:'#FBE5D2', shadow:'rgba(109,76,61,.16)'
};

/* ── 작은 그리기 도우미 ─────────────────────────────────── */
function oRR(c, x, y, w, h, r, fill, lw) {
  rr(c, x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw !== 0) { c.strokeStyle = P.ink; c.lineWidth = lw || 2.3; c.lineJoin = 'round'; c.stroke(); }
}
function oEll(c, x, y, rx, ry, rot, fill, lw) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw !== 0) { c.strokeStyle = P.ink; c.lineWidth = lw || 2.2; c.stroke(); }
}
function oCircle(c, x, y, r, fill, lw) { oEll(c, x, y, r, r, 0, fill, lw); }
function oLine(c, x1, y1, x2, y2, lw, col) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = col || P.ink; c.lineWidth = lw || 2; c.lineCap = 'round'; c.stroke();
}
function drawHeart(c, x, y, s, color) {
  c.save(); c.translate(x, y); c.scale(s / 10, s / 10);
  c.beginPath();
  c.moveTo(0, 8);
  c.bezierCurveTo(-12, 0, -10, -9, 0, -3);
  c.bezierCurveTo(10, -9, 12, 0, 0, 8);
  c.closePath();
  c.fillStyle = color || '#F2A7A0'; c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
  c.restore();
}
function flowerSmall(c, x, y, r, petal) {
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 - Math.PI / 2;
    oCircle(c, x + Math.cos(a) * r * .72, y + Math.sin(a) * r * .72, r * .55, petal || '#FFFFFF', 1.2);
  }
  oCircle(c, x, y, r * .5, '#F6D98A', 1.2);
}

/* ── 바깥 풍경 (잔디 · 나무 · 꽃) ─────────────────────────── */
function drawTree(c, x, baseY, s) {
  c.save(); c.translate(x, baseY); c.scale(s, s);
  c.fillStyle = 'rgba(109,76,61,.13)';
  c.beginPath(); c.ellipse(0, 1, 30, 8, 0, 0, Math.PI * 2); c.fill();
  fillRR(c, -8, -34, 16, 36, 6, '#C99B70', P.ink, 2.6);
  oCircle(c, -24, -52, 20, '#B2D4A1', 2.4);
  oCircle(c, 24, -52, 20, '#B2D4A1', 2.4);
  oCircle(c, 0, -68, 33, '#A8CC97', 2.8);
  oEll(c, -10, -78, 12, 5, -0.4, 'rgba(255,255,255,.35)', 0);
  c.restore();
}
function drawBush(c, x, baseY, s) {
  c.save(); c.translate(x, baseY); c.scale(s, s);
  oCircle(c, -16, -12, 14, '#B2D4A1', 2.2);
  oCircle(c, 16, -12, 14, '#B2D4A1', 2.2);
  oCircle(c, 0, -20, 17, '#A8CC97', 2.4);
  c.restore();
}
function drawTuft(c, x, y, s) {
  c.save(); c.strokeStyle = P.grassTuft; c.lineWidth = 2.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 5 * s, y); c.lineTo(x - 7 * s, y - 8 * s); c.stroke();
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 11 * s); c.stroke();
  c.beginPath(); c.moveTo(x + 5 * s, y); c.lineTo(x + 7 * s, y - 8 * s); c.stroke();
  c.restore();
}
function drawBackdrop(c) {
  c.fillStyle = P.grass; c.fillRect(0, 0, W, H);
  /* 밝은 잔디 얼룩 */
  c.fillStyle = 'rgba(255,255,255,.24)';
  [[150, 76, 120, 30], [1060, 72, 130, 30], [330, 34, 90, 16], [880, 30, 90, 16], [600, 102, 160, 14]].forEach(([px, py, rx, ry]) => {
    c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); c.fill();
  });
  /* 잔디 결·들꽃 */
  const tufts = [[56, 82, .9], [176, 98, .8], [276, 66, .8], [352, 100, .9], [470, 86, .8], [640, 96, .8],
    [720, 78, .9], [838, 92, .8], [928, 62, .8], [1000, 96, .9], [1160, 80, .8], [30, 40, .8], [1180, 36, .8],
    [204, 24, .7], [1012, 28, .7], [890, 36, .7], [420, 26, .7]];
  tufts.forEach(([tx, ty, ts]) => drawTuft(c, tx, ty, ts));
  const flowers = [[46, 52], [228, 84], [300, 42], [392, 76], [520, 100], [608, 56], [700, 96], [812, 44], [950, 88],
    [1046, 46], [1150, 96], [64, 30], [1188, 60], [330, 14], [880, 12]];
  flowers.forEach(([fx, fy], i) => {
    if (i % 3 === 0) flowerSmall(c, fx, fy, 5, '#FFFFFF');
    else if (i % 3 === 1) flowerSmall(c, fx, fy, 4.5, '#F9D6DE');
    else { c.fillStyle = '#F6D98A'; c.beginPath(); c.arc(fx, fy, 3, 0, Math.PI * 2); c.fill(); }
  });
  /* 둥근 나무들 */
  drawTree(c, 92, 114, 1.0);
  drawTree(c, 226, 114, 0.56);
  drawTree(c, 1108, 114, 1.0);
  drawTree(c, 966, 114, 0.56);
  drawBush(c, 20, 114, 0.7);
  drawBush(c, 1188, 114, 0.7);
}

/* ── 건물 외벽 · 창문 · 화분 ─────────────────────────────── */
const BLD = { x0: 36, y0: 112, x1: 1164, y1: 792, r: 28 };

function drawWallWindow(c, x, y, w, h) {
  /* 좌우 장식 브래킷 */
  fillRR(c, x - 13, y - 4, 15, h + 8, 5, '#F3D3D6', P.ink, 2.2);
  fillRR(c, x + w - 2, y - 4, 15, h + 8, 5, '#F3D3D6', P.ink, 2.2);
  /* 바깥 프레임 */
  fillRR(c, x, y, w, h, 8, '#FCEFE0', P.ink, 2.6);
  c.save(); rr(c, x + 5, y + 5, w - 10, h - 10, 5); c.clip();
  c.fillStyle = P.sky; c.fillRect(x, y, w, h);
  /* 구름 */
  c.fillStyle = '#FFFFFF';
  c.beginPath(); c.ellipse(x + w * .28, y + h * .36, 18, 6, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(x + w * .62, y + h * .46, 24, 7, 0, 0, Math.PI * 2); c.fill();
  /* 초록 언덕 */
  c.fillStyle = P.hill;
  c.beginPath(); c.ellipse(x + w * .24, y + h + 8, w * .38, 17, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = P.leaf;
  c.beginPath(); c.ellipse(x + w * .74, y + h + 10, w * .4, 17, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  /* 가운데 창살 */
  fillRR(c, x + w / 2 - 3, y + 3, 6, h - 6, 3, '#FCEFE0', P.ink, 1.8);
  rr(c, x, y, w, h, 8); c.strokeStyle = P.ink; c.lineWidth = 2.6; c.stroke();
}
function drawLedgePot(c, x, baseY, s) {
  c.save(); c.translate(x, baseY); c.scale(s, s);
  /* 잎 뭉치 */
  oCircle(c, -9, -34, 14, P.leaf, 2.2);
  oCircle(c, 10, -36, 13, P.leafLight, 2.2);
  oCircle(c, 0, -50, 13, P.leaf, 2.2);
  /* 흰 꽃들 */
  flowerSmall(c, -7, -46, 6, '#FFFFFF');
  flowerSmall(c, 10, -48, 5.5, '#FFFFFF');
  flowerSmall(c, 1, -32, 5, '#FBD8E0');
  /* 화분 */
  c.beginPath(); c.moveTo(-18, -25); c.lineTo(18, -25); c.lineTo(13, 3); c.lineTo(-13, 3); c.closePath();
  c.fillStyle = '#EBCBAA'; c.fill(); c.strokeStyle = P.ink; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke();
  fillRR(c, -21, -30, 42, 8, 4, '#F4DCC2', P.ink, 2.4);
  c.restore();
}

function drawBuilding(c) {
  const bw = BLD.x1 - BLD.x0, bh = BLD.y1 - BLD.y0;
  /* 그림자 */
  c.save(); c.fillStyle = 'rgba(109,76,61,.14)';
  rr(c, BLD.x0 + 3, BLD.y0 + 8, bw, bh, BLD.r); c.fill(); c.restore();
  /* 건물 몸체 */
  rr(c, BLD.x0, BLD.y0, bw, bh, BLD.r); c.fillStyle = P.bldg; c.fill();
  c.save(); rr(c, BLD.x0, BLD.y0, bw, bh, BLD.r); c.clip();
  /* 복도 바닥 톤 */
  c.fillStyle = P.corridor; c.fillRect(BLD.x0, BLD.y0 + 58, bw, bh - 58);
  c.strokeStyle = 'rgba(214,188,155,.32)'; c.lineWidth = 1.6;
  for (let y = BLD.y0 + 66; y < BLD.y1; y += 36) {
    c.beginPath(); c.moveTo(BLD.x0, y); c.lineTo(BLD.x1, y); c.stroke();
  }
  for (let x = BLD.x0 + 20; x < BLD.x1; x += 68) {
    c.beginPath(); c.moveTo(x, BLD.y0 + 64); c.lineTo(x, BLD.y1); c.stroke();
  }
  /* 상단 벽 띠 */
  c.fillStyle = P.wallBand; c.fillRect(BLD.x0, BLD.y0, bw, 58);
  c.restore();
  /* 바깥 아웃라인 */
  rr(c, BLD.x0, BLD.y0, bw, bh, BLD.r);
  c.strokeStyle = P.ink; c.lineWidth = 4; c.stroke();
  /* 벽 띠 구분선 */
  c.strokeStyle = 'rgba(109,76,61,.30)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(BLD.x0 + 16, BLD.y0 + 58); c.lineTo(BLD.x1 - 16, BLD.y0 + 58); c.stroke();
  /* 벽 타일 포인트 */
  c.fillStyle = 'rgba(109,76,61,.18)';
  for (let x = BLD.x0 + 34; x < BLD.x1 - 20; x += 62) {
    if (x > 190 && x < 452) continue;
    if (x > 746 && x < 1020) continue;
    c.beginPath(); c.arc(x, BLD.y0 + 30, 2.2, 0, Math.PI * 2); c.fill();
  }
  /* 창문 2개 */
  drawWallWindow(c, 202, 124, 240, 42);
  drawWallWindow(c, 758, 124, 240, 42);
  /* 처마 위 화분 4개 */
  drawLedgePot(c, 64, 118, 1.0);
  drawLedgePot(c, 480, 118, 0.92);
  drawLedgePot(c, 720, 118, 0.92);
  drawLedgePot(c, 1136, 118, 1.0);
}

/* ── 방 패널 · 우드 팻말 ─────────────────────────────────── */
const ROOMS = [
  { key:'research', name:'리서치실',      icon:'🔍', x0:58,  y0:170, x1:586,  y1:456, floor:P.pink,     edge:P.pinkEdge },
  { key:'planning', name:'대본·기획실',   icon:'✍️', x0:614, y0:170, x1:1142, y1:456, floor:P.mint,     edge:P.mintEdge },
  { key:'editing',  name:'편집·제작실',   icon:'🎬', x0:58,  y0:484, x1:586,  y1:774, floor:P.lavender, edge:P.lavenderEdge },
  { key:'upload',   name:'업로드·회의실', icon:'📮', x0:614, y0:484, x1:1142, y1:774, floor:P.cream,    edge:P.creamEdge }
];

function drawWoodSign(c, cx, y, text) {
  c.font = `800 15px ${FONT}`;
  const tw = c.measureText(text).width;
  const w = tw + 62, h = 32;
  const x = cx - w / 2;
  c.save(); c.fillStyle = 'rgba(109,76,61,.20)';
  rr(c, x + 1, y + 4, w, h, 15); c.fill(); c.restore();
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#F2D7AC'); g.addColorStop(1, '#DDB47E');
  rr(c, x, y, w, h, 15); c.fillStyle = g; c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 2.6; c.stroke();
  /* 양쪽 못 = • 불릿 */
  c.fillStyle = P.ink;
  c.beginPath(); c.arc(x + 13, y + h / 2, 2.3, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + w - 13, y + h / 2, 2.3, 0, Math.PI * 2); c.fill();
  /* 하이라이트 */
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + 18, y + 6); c.lineTo(x + w - 18, y + 6); c.stroke();
  /* 글자 */
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `800 15px ${FONT}`;
  c.fillStyle = '#5A3F30';
  c.fillText(text, cx, y + h / 2 + 0.5);
}

function drawRoomPanel(c, r) {
  c.save(); c.fillStyle = 'rgba(109,76,61,.10)';
  rr(c, r.x0, r.y0 + 3, r.x1 - r.x0, r.y1 - r.y0, 24); c.fill(); c.restore();
  rr(c, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, 24);
  c.fillStyle = r.floor; c.fill();
  c.strokeStyle = 'rgba(109,76,61,.55)'; c.lineWidth = 2.4; c.stroke();
  rr(c, r.x0 + 5, r.y0 + 5, r.x1 - r.x0 - 10, r.y1 - r.y0 - 10, 19);
  c.strokeStyle = 'rgba(255,255,255,.78)'; c.lineWidth = 2; c.stroke();
  drawWoodSign(c, (r.x0 + r.x1) / 2, r.y0 + 4, r.name);
}

function drawDoorways(c) {
  const mats = [
    [574, 294, 52, 52], [574, 620, 52, 52],       /* 좌우 방 사이 통로 (상단 · 하단) */
    [292, 444, 60, 52], [994, 444, 60, 52],       /* 리서치실 · 대본기획실 아래쪽 입구 */
    [494, 444, 60, 52], [690, 444, 60, 52]        /* 편집실 · 업로드실 위쪽 입구 */
  ];
  for (const [x, y, w, h] of mats) {
    fillRR(c, x, y, w, h, 14, 'rgba(255,250,240,.88)', 'rgba(160,128,100,.55)', 1.8);
    c.save(); c.strokeStyle = 'rgba(160,128,100,.45)'; c.lineWidth = 1.6; c.setLineDash([5, 5]);
    rr(c, x + 6, y + 6, w - 12, h - 12, 10); c.stroke(); c.restore();
  }
}

/* ── 방 소품 ─────────────────────────────────────────────── */
function drawRug(c, cx, cy, rx, ry, fill) {
  c.save();
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.4; c.setLineDash([9, 7]);
  c.beginPath(); c.ellipse(cx, cy, rx - 11, ry - 6, 0, 0, Math.PI * 2); c.stroke();
  c.restore();
}
function drawMiniPlant(c, x, baseY) {
  oRR(c, x - 11, baseY - 14, 22, 16, 5, '#F3DFC6', 2);
  oEll(c, x - 5, baseY - 22, 9, 6, -0.5, P.leaf, 1.8);
  oEll(c, x + 5, baseY - 23, 9, 6, 0.5, P.leafLight, 1.8);
  oEll(c, x, baseY - 29, 8, 6, 0, P.leaf, 1.8);
}
function drawPencilCup(c, x, baseY) {
  oLine(c, x - 5, baseY - 14, x - 7, baseY - 26, 3.2, P.ink);
  oLine(c, x - 5, baseY - 14, x - 7, baseY - 26, 1.6, '#F2A7A0');
  oLine(c, x, baseY - 14, x, baseY - 28, 3.2, P.ink);
  oLine(c, x, baseY - 14, x, baseY - 28, 1.6, '#7FB49B');
  oLine(c, x + 5, baseY - 14, x + 7, baseY - 25, 3.2, P.ink);
  oLine(c, x + 5, baseY - 14, x + 7, baseY - 25, 1.6, '#F6D98A');
  oRR(c, x - 10, baseY - 15, 20, 16, 4, '#F4D9C0', 2);
  c.fillStyle = '#FFFDF7';
  c.beginPath(); c.arc(x - 7, baseY - 26, 1.8, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x, baseY - 28, 1.8, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 7, baseY - 25, 1.8, 0, Math.PI * 2); c.fill();
}

function drawDeskLaptop(c, cx, topY, accent) {
  const w = 176, x = cx - w / 2;
  c.save(); c.fillStyle = 'rgba(109,76,61,.13)';
  c.beginPath(); c.ellipse(cx, topY + 70, w * .46, 11, 0, 0, Math.PI * 2); c.fill(); c.restore();
  /* 다리 */
  fillRR(c, x + 14, topY + 42, 12, 20, 4, P.woodMid, P.ink, 2.2);
  fillRR(c, x + w - 26, topY + 42, 12, 20, 4, P.woodMid, P.ink, 2.2);
  /* 앞판 */
  fillRR(c, x + 6, topY + 18, w - 12, 30, 7, P.wood, P.ink, 2.4);
  c.fillStyle = 'rgba(255,255,255,.3)';
  c.fillRect(x + 14, topY + 23, w - 28, 2.5);
  fillRR(c, cx - 15, topY + 32, 30, 5, 2.5, P.woodMid, P.ink, 1.4);
  drawHeart(c, cx + 44, topY + 35, 5.5, accent);
  /* 상판 */
  fillRR(c, x - 6, topY, w + 12, 20, 8, P.woodTop, P.ink, 2.4);
  /* 노트북 */
  const lx = cx - 4;
  fillRR(c, lx - 34, topY + 4, 68, 10, 4, '#F5EFE6', P.ink, 2);
  fillRR(c, lx - 28, topY - 38, 56, 44, 7, '#F5EFE6', P.ink, 2.2);
  fillRR(c, lx - 23, topY - 33, 46, 32, 4, P.screen, 0);
  c.fillStyle = accent; c.fillRect(lx - 18, topY - 27, 20, 3.5);
  c.fillStyle = 'rgba(255,255,255,.8)';
  c.fillRect(lx - 18, topY - 20, 32, 2.5); c.fillRect(lx - 18, topY - 14, 24, 2.5);
  c.fillStyle = accent; c.beginPath(); c.arc(lx + 16, topY - 27, 3, 0, Math.PI * 2); c.fill();
  /* 상판 위 소품 */
  drawMiniPlant(c, x + 22, topY - 3);
  drawPencilCup(c, x + w - 18, topY - 3);
}

function drawVine(c, x, y) {
  c.save();
  c.strokeStyle = P.leafDark; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + 46, y - 8); c.quadraticCurveTo(x + 6, y + 2, x + 0, y + 56); c.stroke();
  const leaves = [
    [x + 42, y - 10, -0.5], [x + 28, y - 2, -0.9], [x + 14, y + 8, -1.1],
    [x + 5, y + 24, -0.6], [x + 10, y + 40, -0.2], [x - 2, y + 54, -0.8],
    [x + 5, y + 70, -0.4], [x + 18, y + 20, 0.6], [x + 21, y + 44, 0.5],
    [x + 30, y - 20, -0.3], [x + 12, y - 16, -0.8]
  ];
  for (const [lx, ly, rot] of leaves) oEll(c, lx, ly, 10, 6, rot, P.leaf, 1.8);
  for (const [lx, ly, rot] of leaves.slice(0, 5)) oEll(c, lx + 2, ly - 1, 4.5, 2.4, rot, P.leafLight, 0);
  c.restore();
}

function drawBookshelf(c, x, y, w, h) {
  c.save(); c.fillStyle = 'rgba(109,76,61,.12)';
  c.beginPath(); c.ellipse(x + w / 2, y + h + 2, w * .48, 8, 0, 0, Math.PI * 2); c.fill(); c.restore();
  oRR(c, x, y, w, h, 8, P.woodMid, 2.6);
  const innerX = x + 8, innerW = w - 16;
  const rowH = (h - 16) / 3;
  const cols = [P.pinkLight, P.butter, P.leaf, P.blue, P.lavender2, '#F4B5A8', '#BFE3D4'];
  for (let i = 0; i < 3; i++) {
    const sy = y + 8 + i * rowH;
    fillRR(c, innerX, sy, innerW, rowH - 4, 4, '#F7E8D2', P.ink, 1.6);
    let bx = innerX + 5, bi = i * 2;
    while (bx < innerX + innerW - 12) {
      const bw = 7 + ((bi * 3) % 4);
      const bh = (rowH - 10) * (0.55 + ((bi * 7) % 3) * 0.11);
      fillRR(c, bx, sy + rowH - 6 - bh, bw, bh, 1.5, cols[bi % cols.length], P.ink, 1.2);
      bx += bw + 2; bi++;
      if (bi % 5 === 0) bx += 4;
    }
  }
  fillRR(c, x - 3, y - 4, w + 6, 10, 4, P.woodTop, P.ink, 2.2);
  drawVine(c, x + 8, y - 2);
}

function drawGlobe(c, cx, baseY) {
  c.save(); c.fillStyle = 'rgba(109,76,61,.12)';
  c.beginPath(); c.ellipse(cx, baseY, 20, 6, 0, 0, Math.PI * 2); c.fill(); c.restore();
  fillRR(c, cx - 15, baseY - 10, 30, 10, 4, P.woodMid, P.ink, 2);
  oLine(c, cx, baseY - 10, cx, baseY - 26, 4, P.woodMid);
  /* 받침 고리 */
  c.strokeStyle = P.ink; c.lineWidth = 5.2; c.beginPath(); c.arc(cx, baseY - 50, 24.5, 0.15, Math.PI - 0.15); c.stroke();
  c.strokeStyle = P.woodMid; c.lineWidth = 2.8; c.beginPath(); c.arc(cx, baseY - 50, 24.5, 0.15, Math.PI - 0.15); c.stroke();
  /* 지구본 */
  oCircle(c, cx, baseY - 50, 20, P.sky, 2.4);
  c.save(); c.beginPath(); c.arc(cx, baseY - 50, 20, 0, Math.PI * 2); c.clip();
  oEll(c, cx - 7, baseY - 57, 10, 7.5, 0.3, P.leaf, 1.5);
  oEll(c, cx + 9, baseY - 46, 8.5, 10, -0.3, P.leaf, 1.5);
  oEll(c, cx - 10, baseY - 40, 6, 4, 0.2, P.leafLight, 1.2);
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2;
  c.beginPath(); c.arc(cx, baseY - 50, 15.5, -2.4, -1.4); c.stroke();
}

function drawMagnifierFrame(c, x, y, w, h) {
  fillRR(c, x, y, w, h, 8, '#FFFDF7', P.ink, 2.4);
  fillRR(c, x + 6, y + 6, w - 12, h - 12, 5, '#FDF3E6', '#E4CDB4', 1.6);
  const cx = x + w / 2 - 6, cy = y + h / 2 - 5;
  oCircle(c, cx, cy, 14, P.sky, 2.4);
  oLine(c, cx + 10, cy + 10, cx + 21, cy + 21, 3.2, P.ink);
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2;
  c.beginPath(); c.arc(cx, cy, 9, -2.4, -1.4); c.stroke();
}

function drawChalkboard(c, x, y, w, h) {
  fillRR(c, x - 6, y - 6, w + 12, h + 12, 10, P.woodMid, P.ink, 2.6);
  fillRR(c, x, y, w, h, 6, '#5D8A6E', P.ink, 2);
  c.save(); rr(c, x, y, w, h, 6); c.clip();
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + 16, y + 22); c.lineTo(x + 78, y + 22); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.5)';
  c.beginPath(); c.moveTo(x + 16, y + 38); c.lineTo(x + 90, y + 38); c.stroke();
  c.beginPath(); c.moveTo(x + 16, y + 54); c.lineTo(x + 58, y + 54); c.stroke();
  c.restore();
  /* 체크리스트 낙서 */
  for (let i = 0; i < 3; i++) {
    const bx = x + 106, by = y + 16 + i * 19;
    fillRR(c, bx, by, 12, 12, 3, 'rgba(255,255,255,.15)', 'rgba(255,255,255,.85)', 1.8);
    if (i < 2) {
      oLine(c, bx + 2.5, by + 6, bx + 5.5, by + 9, 2, '#FFE9A8');
      oLine(c, bx + 5.5, by + 9, bx + 10, by + 3, 2, '#FFE9A8');
    }
    fillRR(c, bx + 17, by + 3.5, 34 - i * 6, 5, 2.5, 'rgba(255,255,255,.55)', 0);
  }
  /* 분필 받침 */
  fillRR(c, x + w * .3, y + h + 2, w * .4, 8, 3, P.woodTop, P.ink, 2);
  fillRR(c, x + w * .35, y + h + 1, 18, 5, 2.5, '#F9C3CF', P.ink, 1.4);
  fillRR(c, x + w * .48, y + h + 1, 16, 5, 2.5, '#F6D98A', P.ink, 1.4);
}

function drawPostitBoard(c, x, y, w, h) {
  fillRR(c, x, y, w, h, 8, '#EBD3B4', P.ink, 2.4);
  fillRR(c, x + 5, y + 5, w - 10, h - 10, 5, '#FBF0DC', '#E2CBAE', 1.4);
  const notes = [
    [x + 12, y + 12, P.pinkLight, -0.06], [x + 46, y + 10, P.butter, 0.05],
    [x + 78, y + 14, P.leaf, -0.03], [x + 108, y + 12, P.blue, 0.06],
    [x + 28, y + 42, P.lavender2, 0.04], [x + 60, y + 44, P.pinkLight, -0.05],
    [x + 92, y + 42, P.butter, 0.03]
  ];
  for (const [nx, ny, col, rot] of notes) {
    c.save(); c.translate(nx + 12, ny + 12); c.rotate(rot);
    fillRR(c, -12, -12, 24, 24, 3, col, P.ink, 1.6);
    c.fillStyle = 'rgba(109,76,61,.45)';
    c.fillRect(-8, -5, 14, 2); c.fillRect(-8, 0, 10, 2);
    c.restore();
  }
}

function drawCabinet(c, x, y, w, h) {
  c.save(); c.fillStyle = 'rgba(109,76,61,.12)';
  c.beginPath(); c.ellipse(x + w / 2, y + h + 2, w * .45, 7, 0, 0, Math.PI * 2); c.fill(); c.restore();
  /* 서류 더미 */
  fillRR(c, x + 8, y - 8, w - 16, 8, 2, P.butter, P.ink, 1.6);
  fillRR(c, x + 14, y - 16, w - 26, 8, 2, '#FFFDF7', P.ink, 1.6);
  fillRR(c, x + 20, y - 24, w - 24, 8, 2, '#FFFDF7', P.ink, 1.6);
  oRR(c, x, y, w, h, 6, '#F8EBD7', 2.6);
  for (let i = 0; i < 2; i++) {
    const dh = (h - 12) / 2;
    fillRR(c, x + 6, y + 6 + i * dh, w - 12, dh - 4, 4, '#FFF8EC', P.ink, 1.6);
    fillRR(c, x + w / 2 - 10, y + 15 + i * dh, 20, 4, 2, P.woodMid, P.ink, 1.2);
  }
}

function drawCameraTripod(c, cx, baseY) {
  const topY = baseY - 96;
  /* 그림자 */
  c.save(); c.fillStyle = 'rgba(109,76,61,.10)';
  c.beginPath(); c.ellipse(cx, baseY, 30, 6, 0, 0, Math.PI * 2); c.fill(); c.restore();
  /* 삼각대 */
  oLine(c, cx, topY + 44, cx - 30, baseY, 4, P.ink);
  oLine(c, cx, topY + 44, cx + 30, baseY, 4, P.ink);
  oLine(c, cx, topY + 44, cx, baseY, 4, P.ink);
  oLine(c, cx, topY + 30, cx, topY + 48, 3.5, P.ink);
  /* 카메라 몸체 */
  fillRR(c, cx - 30, topY, 52, 32, 8, '#CBB9EA', P.ink, 2.6);
  fillRR(c, cx + 18, topY + 6, 22, 20, 6, '#B7A3E0', P.ink, 2.4);
  oCircle(c, cx + 32, topY + 16, 6, '#7A67A8', 1.8);
  /* 손잡이 · 릴 */
  fillRR(c, cx - 24, topY - 11, 24, 13, 5, '#E8DDF7', P.ink, 2.2);
  oCircle(c, cx - 15, topY + 13, 6.5, '#FFFDF7', 1.8);
  oLine(c, cx - 19, topY + 15, cx - 11, topY + 11, 1.6, P.ink);
  /* 반짝임 */
  oLine(c, cx - 20, topY + 6, cx - 8, topY + 6, 2, 'rgba(255,255,255,.65)');
}

function drawDualMonitorDesk(c, cx, topY) {
  const w = 188, x = cx - w / 2;
  c.save(); c.fillStyle = 'rgba(109,76,61,.12)';
  c.beginPath(); c.ellipse(cx, topY + 44, w * .46, 8, 0, 0, Math.PI * 2); c.fill(); c.restore();
  fillRR(c, x + 12, topY + 24, 10, 18, 4, P.woodMid, P.ink, 2);
  fillRR(c, x + w - 22, topY + 24, 10, 18, 4, P.woodMid, P.ink, 2);
  /* 상판 · 앞판 */
  fillRR(c, x - 4, topY, w + 8, 14, 6, P.woodTop, P.ink, 2.4);
  fillRR(c, x + 4, topY + 12, w - 8, 22, 5, P.wood, P.ink, 2.4);
  /* 듀얼 모니터 */
  for (let i = 0; i < 2; i++) {
    const mx = cx - 84 + i * 90, mw = 78, mh = 46;
    fillRR(c, mx + mw / 2 - 7, topY - 12, 14, 14, 3, P.woodMid, P.ink, 1.8);
    fillRR(c, mx, topY - 56, mw, mh, 7, '#E8E1F5', P.ink, 2.2);
    fillRR(c, mx + 5, topY - 51, mw - 10, mh - 10, 4, '#8B84A8', 0);
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.fillRect(mx + 11, topY - 44, 26, 3); c.fillRect(mx + 11, topY - 37, 38, 2.5);
    c.fillStyle = '#F9C3CF'; c.fillRect(mx + 11, topY - 30, 18, 3);
    c.fillStyle = '#BFE3D4'; c.fillRect(mx + 33, topY - 30, 12, 3);
  }
  /* 키보드 */
  fillRR(c, cx - 30, topY - 5, 60, 9, 3, '#FFFDF7', P.ink, 1.6);
  c.fillStyle = 'rgba(109,76,61,.3)';
  for (let i = 0; i < 5; i++) c.fillRect(cx - 24 + i * 10, topY - 2, 6, 2);
}

function drawFilmReel(c, cx, baseY) {
  /* 작은 스탠드 테이블 */
  const topY = baseY - 28;
  fillRR(c, cx - 5, topY + 8, 10, 22, 3, P.woodMid, P.ink, 2.2);
  fillRR(c, cx - 30, topY + 28, 60, 8, 4, P.woodMid, P.ink, 2.2);
  fillRR(c, cx - 40, topY, 80, 12, 5, P.woodTop, P.ink, 2.4);
  /* 필름 릴 */
  const ry = topY - 28;
  oCircle(c, cx, ry, 24, '#D9D2E8', 2.4);
  oCircle(c, cx, ry, 6, '#FFFDF7', 1.8);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 - Math.PI / 2;
    oCircle(c, cx + Math.cos(a) * 13, ry + Math.sin(a) * 13, 4.4, '#8B84A8', 1.4);
  }
  /* 필름 꼬리 */
  c.strokeStyle = P.ink; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(cx + 23, ry + 6); c.quadraticCurveTo(cx + 40, ry + 16, cx + 34, ry + 30); c.stroke();
}

function drawCalendar(c, x, y, w, h) {
  /* 고리 */
  fillRR(c, x + 18, y - 8, 8, 18, 4, '#F4D6D8', P.ink, 2);
  fillRR(c, x + w - 26, y - 8, 8, 18, 4, '#F4D6D8', P.ink, 2);
  /* 종이 */
  fillRR(c, x, y, w, h, 8, '#FFFDF7', P.ink, 2.4);
  /* 머리띠 */
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  c.fillStyle = '#F2A7A0'; c.fillRect(x, y, w, 22);
  c.strokeStyle = P.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 22); c.lineTo(x + w, y + 22); c.stroke();
  c.restore();
  fillRR(c, x + 14, y + 7, 36, 7, 3.5, 'rgba(255,255,255,.88)', 0);
  /* 날짜 점 격자 */
  for (let r = 0; r < 3; r++) for (let cc = 0; cc < 5; cc++) {
    const dx = x + 14 + cc * 18, dy = y + 36 + r * 16;
    const hi = (r === 1 && cc === 3);
    oCircle(c, dx, dy, hi ? 5.5 : 4.2, hi ? '#F2A7A0' : '#F2E5D2', hi ? 1.6 : 1);
  }
  /* 체크 표시 하나 */
  oLine(c, x + 23, y + 84, x + 27, y + 88, 2, '#6FA377');
  oLine(c, x + 27, y + 88, x + 34, y + 79, 2, '#6FA377');
  fillRR(c, x + 40, y + 82, 36, 5, 2.5, '#E4D5C0', 0);
}

function drawBoxes(c, cx, baseY) {
  c.save(); c.fillStyle = 'rgba(109,76,61,.12)';
  c.beginPath(); c.ellipse(cx, baseY, 56, 9, 0, 0, Math.PI * 2); c.fill(); c.restore();
  /* 위쪽 작은 상자 */
  c.save(); c.translate(cx - 14, baseY - 46); c.rotate(-0.07);
  fillRR(c, -26, -32, 52, 36, 5, '#EBD0A8', P.ink, 2.4);
  fillRR(c, -4, -32, 10, 36, 2, '#D8B588', P.ink, 1.4);
  oLine(c, -26, -22, -14, -22, 1.6, P.ink); oLine(c, 6, -22, 26, -22, 1.6, P.ink);
  c.restore();
  /* 아래 큰 상자 */
  fillRR(c, cx - 44, baseY - 44, 84, 44, 6, '#F1DAB8', P.ink, 2.6);
  fillRR(c, cx - 10, baseY - 44, 16, 44, 2, '#DDBF94', P.ink, 1.4);
  oLine(c, cx - 44, baseY - 34, cx - 30, baseY - 34, 1.8, P.ink);
  oLine(c, cx + 20, baseY - 34, cx + 40, baseY - 34, 1.8, P.ink);
  drawHeart(c, cx + 24, baseY - 16, 8, '#F2A7A0');
  /* 위 상자 위의 작은 라벨 */
  fillRR(c, cx - 14, baseY - 70, 26, 12, 2, '#FFFDF7', P.ink, 1.4);
}

function drawChecklist(c, x, y, w, h) {
  c.save(); c.fillStyle = 'rgba(109,76,61,.12)';
  c.beginPath(); c.ellipse(x + w / 2, y + h + 2, w * .42, 6, 0, 0, Math.PI * 2); c.fill(); c.restore();
  fillRR(c, x, y, w, h, 7, '#E2BC8D', P.ink, 2.4);
  fillRR(c, x + 6, y + 12, w - 12, h - 18, 4, '#FFFDF7', P.ink, 1.6);
  fillRR(c, x + w / 2 - 14, y - 5, 28, 13, 5, '#CDD3DC', P.ink, 2);
  for (let i = 0; i < 4; i++) {
    const ry = y + 24 + i * 14;
    fillRR(c, x + 12, ry, 10, 10, 2.5, i < 3 ? '#BFE3D4' : '#FFFFFF', P.ink, 1.4);
    if (i < 3) {
      oLine(c, x + 14, ry + 5, x + 16.5, ry + 7.5, 1.6, '#3E7A61');
      oLine(c, x + 16.5, ry + 7.5, x + 20, ry + 2.5, 1.6, '#3E7A61');
    }
    fillRR(c, x + 26, ry + 2.5, w - 40 - (i % 2) * 10, 4, 2, '#D9C8B4', 0);
  }
}

function drawMailbox(c, cx, baseY) {
  c.save(); c.fillStyle = 'rgba(109,76,61,.13)';
  c.beginPath(); c.ellipse(cx, baseY, 26, 7, 0, 0, Math.PI * 2); c.fill(); c.restore();
  /* 기둥 */
  fillRR(c, cx - 6, baseY - 48, 12, 50, 4, '#D9B48C', P.ink, 2.4);
  /* 우체통 몸체 */
  c.beginPath();
  c.moveTo(cx - 30, baseY - 44); c.lineTo(cx - 30, baseY - 74);
  c.quadraticCurveTo(cx - 30, baseY - 96, cx - 6, baseY - 96);
  c.lineTo(cx + 8, baseY - 96);
  c.quadraticCurveTo(cx + 32, baseY - 96, cx + 32, baseY - 72);
  c.lineTo(cx + 32, baseY - 44); c.closePath();
  c.fillStyle = '#F4A9B8'; c.fill(); c.strokeStyle = P.ink; c.lineWidth = 2.8; c.lineJoin = 'round'; c.stroke();
  /* 투입구 */
  fillRR(c, cx - 21, baseY - 57, 42, 7, 3.5, '#FFFDF7', P.ink, 1.8);
  /* 편지 아이콘 */
  fillRR(c, cx - 14, baseY - 84, 28, 19, 3, '#FFFDF7', P.ink, 1.8);
  oLine(c, cx - 14, baseY - 82, cx, baseY - 72, 1.6, P.ink);
  oLine(c, cx + 14, baseY - 82, cx, baseY - 72, 1.6, P.ink);
  /* 깃발 */
  fillRR(c, cx + 30, baseY - 88, 9, 24, 3, '#F6D98A', P.ink, 1.8);
}

/* ── 각 방 꾸미기 ─────────────────────────────────────────── */
function drawRoom(c) {
  c.lineJoin = 'round'; c.lineCap = 'round';
  drawBackdrop(c);
  drawBuilding(c);
  for (const r of ROOMS) drawRoomPanel(c, r);
  drawDoorways(c);

  /* 1. 리서치실 (핑크) */
  drawRug(c, 322, 398, 158, 40, 'rgba(255,255,255,.42)');
  drawBookshelf(c, 84, 198, 112, 154);
  drawGlobe(c, 212, 356);
  drawMagnifierFrame(c, 430, 198, 92, 84);
  drawDeskLaptop(c, 322, 356, '#F2A7A0');
  drawPlantPot(c, 548, 442, 0.82);

  /* 2. 대본·기획실 (민트) */
  drawRug(c, 878, 398, 158, 40, 'rgba(255,255,255,.45)');
  drawChalkboard(c, 634, 212, 172, 86);
  drawPostitBoard(c, 836, 214, 156, 80);
  drawCabinet(c, 1040, 296, 84, 62);
  drawDeskLaptop(c, 878, 356, '#7FB49B');
  drawPlantPot(c, 646, 442, 0.8);

  /* 3. 편집·제작실 (라벤더) */
  drawRug(c, 322, 698, 150, 36, 'rgba(255,255,255,.42)');
  drawCameraTripod(c, 126, 640);
  drawDualMonitorDesk(c, 286, 580);
  drawFilmReel(c, 448, 606);
  drawDeskLaptop(c, 322, 672, '#B49BDF');

  /* 4. 업로드·회의실 (크림) */
  drawRug(c, 878, 698, 150, 36, 'rgba(255,255,255,.5)');
  drawCalendar(c, 644, 508, 100, 94);
  drawBoxes(c, 826, 628);
  drawChecklist(c, 900, 530, 70, 84);
  drawMailbox(c, 1060, 650);
  drawDeskLaptop(c, 878, 666, '#F2C46F');
}

function drawPlantPot(c, x, baseY, s) {
  c.save(); c.translate(x, baseY); c.scale(s, s);
  c.fillStyle = 'rgba(109,76,61,.12)'; c.beginPath(); c.ellipse(0, 1, 22, 6, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(-15, -22); c.lineTo(15, -22); c.lineTo(11, 0); c.lineTo(-11, 0); c.closePath();
  c.fillStyle = '#F1D7BC'; c.fill(); c.strokeStyle = P.ink; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke();
  fillRR(c, -18, -27, 36, 8, 4, '#F8E6D0', P.ink, 2.2);
  oEll(c, -12, -38, 12, 7, -0.7, P.leaf, 2);
  oEll(c, 12, -38, 12, 7, 0.7, P.leaf, 2);
  oEll(c, 0, -45, 11, 8, 0, P.leafLight, 2);
  oEll(c, -4, -58, 9, 6, -0.3, P.leaf, 2);
  c.restore();
}

/* ══════════════════════════════════════════════════════════════
   캐릭터
   ══════════════════════════════════════════════════════════════ */
function star4(c, cx, cy, r, alpha, col) {
  if (alpha <= .02) return;
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = col || '#FFE27A';
  c.strokeStyle = P.ink; c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(cx, cy - r);
  c.quadraticCurveTo(cx + r * .18, cy - r * .18, cx + r, cy);
  c.quadraticCurveTo(cx + r * .18, cy + r * .18, cx, cy + r);
  c.quadraticCurveTo(cx - r * .18, cy + r * .18, cx - r, cy);
  c.quadraticCurveTo(cx - r * .18, cy - r * .18, cx, cy - r);
  c.closePath(); c.fill(); c.stroke();
  c.restore();
}
function star5(c, cx, cy, r, fill) {
  c.save(); c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr2 = i % 2 ? r * .45 : r;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const px = cx + Math.cos(a) * rr2, py = cy + Math.sin(a) * rr2;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
  c.fillStyle = fill || '#FFE27A'; c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
  c.restore();
}

/* ── 귀여운 파스텔 친구들 (조이 · 뮤대리 · 직접 입력) ───────── */
function drawChibi(c, x, by, o) {
  const kind = o.kind || 'custom';
  const color = o.color || '#9BB8DE';
  const walk = !!o.walk, ph = o.ph || 0;
  const swing = walk ? Math.sin(ph) * 4.5 : 0;
  const isMuse = kind === 'muse';
  const isJoy = kind === 'joy';
  const isJidaeri = kind === 'jidaeri';
  const skin = isMuse ? '#FFF0DC' : '#FBE5D2';
  const hair = isMuse ? '#EBD3B4' : isJoy ? '#7B5342' : isJidaeri ? '#7080A8' : '#6B5342';
  const pants = isJoy ? '#F6D5C9' : isMuse ? '#D4E8DC' : isJidaeri ? '#CBD7EC' : '#D9C4AE';
  const outfit = isMuse ? '#BFE3D4' : color;

  /* 다리 · 신발 */
  fillRR(c, x - 10 + swing * .4, by - 22, 8.5, 21, 4, pants, P.ink, 2.2);
  fillRR(c, x + 1.5 - swing * .4, by - 22, 8.5, 21, 4, pants, P.ink, 2.2);
  fillRR(c, x - 12 + swing * .4, by - 6, 11, 6.5, 3.2, '#8C6A55', P.ink, 1.8);
  fillRR(c, x + 1 - swing * .4, by - 6, 11, 6.5, 3.2, '#8C6A55', P.ink, 1.8);

  /* 팔 · 손 */
  fillRR(c, x - 20, by - 44 + swing * .2, 8, 19, 4, outfit, P.ink, 2.1);
  fillRR(c, x + 12, by - 44 - swing * .2, 8, 19, 4, outfit, P.ink, 2.1);
  oCircle(c, x - 16, by - 25 + swing * .2, 3.4, skin, 1.8);
  oCircle(c, x + 16, by - 25 - swing * .2, 3.4, skin, 1.8);

  /* 몸통 */
  fillRR(c, x - 15, by - 48, 30, 28, 12, outfit, P.ink, 2.5);
  if (isMuse) {
    fillRR(c, x - 9, by - 44, 18, 22, 7, '#FFF9EF', P.ink, 1.6);
    drawHeart(c, x, by - 33, 5, '#8FBFAE');
  } else if (isJoy) {
    fillRR(c, x - 9, by - 47, 18, 10, 5, '#FFF9EF', P.ink, 1.5);
    drawHeart(c, x, by - 34, 5, '#F2A7A0');
  } else if (isJidaeri) {
    /* 물감 팔레트 포켓 */
    fillRR(c, x - 11, by - 45, 22, 15, 6, '#FFF9EF', P.ink, 1.5);
    oCircle(c, x - 6, by - 39, 2.4, '#F2A7A0', 1.1);
    oCircle(c, x, by - 36, 2.4, '#8FBFAE', 1.1);
    oCircle(c, x + 6, by - 39, 2.4, '#F5D27A', 1.1);
  } else {
    fillRR(c, x - 8, by - 47, 16, 8, 4, 'rgba(255,255,255,.65)', P.ink, 1.4);
  }

  /* 머리 뒤쪽 */
  const hy = by - 61;
  if (isJoy) {
    oEll(c, x, hy + 2, 19, 20, 0, hair, 2.5);
    fillRR(c, x - 19, hy + 2, 38, 18, 9, hair, P.ink, 2.5);
  } else if (isMuse) {
    /* 여우 귀 */
    c.save();
    c.beginPath(); c.moveTo(x - 16, hy - 8); c.lineTo(x - 13, hy - 29); c.lineTo(x + 2, hy - 16); c.closePath();
    c.fillStyle = hair; c.fill(); c.strokeStyle = P.ink; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke();
    c.beginPath(); c.moveTo(x + 16, hy - 8); c.lineTo(x + 13, hy - 29); c.lineTo(x - 2, hy - 16); c.closePath();
    c.fillStyle = hair; c.fill(); c.stroke();
    oEll(c, x - 12, hy - 19, 3.2, 5.5, -0.25, '#F7C5CB', 1.2);
    oEll(c, x + 12, hy - 19, 3.2, 5.5, 0.25, '#F7C5CB', 1.2);
    c.restore();
  } else {
    fillRR(c, x - 16, hy - 12, 32, 20, 10, hair, P.ink, 2.4);
  }

  /* 얼굴 */
  oCircle(c, x, hy, 16, skin, 2.5);

  /* 앞머리 · 머리 장식 */
  if (isJoy) {
    c.save(); c.beginPath(); c.arc(x, hy, 16, 0, Math.PI * 2); c.clip();
    c.beginPath();
    c.moveTo(x - 17, hy - 2);
    c.quadraticCurveTo(x - 14, hy - 19, x, hy - 17);
    c.quadraticCurveTo(x + 14, hy - 19, x + 17, hy - 2);
    c.quadraticCurveTo(x + 8, hy - 9, x + 2, hy - 4);
    c.quadraticCurveTo(x - 6, hy - 10, x - 17, hy - 2);
    c.closePath(); c.fillStyle = hair; c.fill(); c.strokeStyle = P.ink; c.lineWidth = 2; c.stroke();
    c.restore();
    /* 베레모 */
    c.save(); c.translate(x - 3, hy - 16); c.rotate(-0.18);
    oEll(c, 0, 0, 15, 7.5, 0, '#F5B0AB', 2.2);
    oLine(c, 1, -7, 4, -12, 2.4, P.ink);
    c.restore();
    star5(c, x + 13, hy - 5, 4.5, '#FFE27A');
  } else if (isMuse) {
    c.save(); c.beginPath(); c.arc(x, hy, 16, 0, Math.PI * 2); c.clip();
    c.beginPath();
    c.moveTo(x - 16, hy - 6);
    c.quadraticCurveTo(x - 6, hy - 20, x + 12, hy - 10);
    c.quadraticCurveTo(x + 2, hy - 12, x - 4, hy - 6);
    c.quadraticCurveTo(x - 10, hy - 10, x - 16, hy - 6);
    c.closePath(); c.fillStyle = hair; c.fill(); c.strokeStyle = P.ink; c.lineWidth = 1.8; c.stroke();
    c.restore();
    /* 헤드셋 */
    c.strokeStyle = P.ink; c.lineWidth = 5.6;
    c.beginPath(); c.arc(x, hy - 2, 19.5, Math.PI * 1.06, Math.PI * 1.94); c.stroke();
    c.strokeStyle = '#7FB49B'; c.lineWidth = 3;
    c.beginPath(); c.arc(x, hy - 2, 19.5, Math.PI * 1.06, Math.PI * 1.94); c.stroke();
    fillRR(c, x - 23.5, hy - 8, 9, 15, 4, '#8FBFAE', P.ink, 2);
    fillRR(c, x + 14.5, hy - 8, 9, 15, 4, '#8FBFAE', P.ink, 2);
    /* 마이크 */
    c.strokeStyle = P.ink; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + 19, hy + 6); c.quadraticCurveTo(x + 18, hy + 15, x + 8, hy + 13); c.stroke();
    oCircle(c, x + 7, hy + 13, 2.8, '#8FBFAE', 1.6);
    /* 별 핀 */
    star5(c, x - 4, hy - 13, 4.5, '#FFE27A');
  } else if (isJidaeri) {
    c.save(); c.beginPath(); c.arc(x, hy, 16, 0, Math.PI * 2); c.clip();
    c.beginPath();
    c.moveTo(x - 17, hy - 1);
    c.quadraticCurveTo(x - 15, hy - 20, x, hy - 17);
    c.quadraticCurveTo(x + 15, hy - 20, x + 17, hy - 1);
    c.quadraticCurveTo(x + 9, hy - 8, x + 1, hy - 4);
    c.quadraticCurveTo(x - 7, hy - 9, x - 17, hy - 1);
    c.closePath(); c.fillStyle = hair; c.fill(); c.strokeStyle = P.ink; c.lineWidth = 2; c.stroke();
    c.restore();
    /* 스카이블루 베레모 */
    c.save(); c.translate(x + 2, hy - 17); c.rotate(.16);
    oEll(c, 0, 0, 16, 8, 0, '#9BB8DE', 2.2);
    oEll(c, -1.5, 1.6, 11.5, 3, 0, '#B9CEEA', 0);
    oLine(c, -1, -7, -3, -12, 2.4, P.ink);
    c.restore();
    /* 미니 팔레트 핀 */
    oEll(c, x - 11, hy - 15, 5.2, 4.1, -.3, '#FFF7E8', 1.5);
    oCircle(c, x - 12.6, hy - 15.6, 1.1, '#F2A7A0', 0);
    oCircle(c, x - 9.6, hy - 15.2, 1.1, '#8FBFAE', 0);
    oCircle(c, x - 11.2, hy - 13.4, 1.1, '#F5D27A', 0);
  } else {
    c.save(); c.beginPath(); c.arc(x, hy, 16, 0, Math.PI * 2); c.clip();
    c.beginPath();
    c.moveTo(x - 17, hy - 1);
    c.quadraticCurveTo(x - 12, hy - 19, x, hy - 17);
    c.quadraticCurveTo(x + 13, hy - 18, x + 17, hy - 1);
    c.quadraticCurveTo(x + 6, hy - 9, x - 3, hy - 5);
    c.quadraticCurveTo(x - 10, hy - 9, x - 17, hy - 1);
    c.closePath(); c.fillStyle = hair; c.fill(); c.strokeStyle = P.ink; c.lineWidth = 2; c.stroke();
    c.restore();
  }

  /* 표정 */
  c.fillStyle = '#4A3226';
  c.beginPath(); c.ellipse(x - 5.5, hy + 1.5, 1.9, 2.3, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(x + 5.5, hy + 1.5, 1.9, 2.3, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#FFFFFF';
  c.beginPath(); c.arc(x - 6.1, hy + .6, .9, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 4.9, hy + .6, .9, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(242,167,160,.5)';
  c.beginPath(); c.arc(x - 11, hy + 6.5, 3, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 11, hy + 6.5, 3, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#8E5A45'; c.lineWidth = 1.4; c.lineCap = 'round';
  if (isMuse) {
    c.beginPath(); c.arc(x, hy + 5.5, 2.6, .2, Math.PI - .2); c.stroke();
    c.fillStyle = '#8E5A45'; c.beginPath(); c.ellipse(x, hy + 4.6, 1.6, 1.1, 0, 0, Math.PI * 2); c.fill();
  } else {
    c.beginPath(); c.arc(x, hy + 5, 3, .25, Math.PI - .25); c.stroke();
  }

  if (isJidaeri) {
    /* 둥근 안경 */
    c.save(); c.strokeStyle = '#5F739C'; c.lineWidth = 1.5; c.lineCap = 'round';
    c.beginPath(); c.arc(x - 5.8, hy + 1.2, 5.2, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(x + 5.8, hy + 1.2, 5.2, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(x - .7, hy + 1); c.lineTo(x + .7, hy + 1); c.stroke();
    c.beginPath(); c.moveTo(x - 10.9, hy + .7); c.lineTo(x - 15.4, hy - .4); c.stroke();
    c.beginPath(); c.moveTo(x + 10.9, hy + .7); c.lineTo(x + 15.4, hy - .4); c.stroke();
    c.restore();
  }

  /* 소품 */
  if (isMuse) {
    c.save(); c.translate(x + 18, by - 28); c.rotate(.25);
    oCircle(c, 0, 0, 5.5, '#CDE8F5', 2);
    oLine(c, 4, 4, 10, 10, 2.6, P.ink);
    c.restore();
  }
  if (isJoy) {
    c.save(); c.translate(x - 24, by - 35); c.rotate(-.12);
    fillRR(c, 0, 0, 12, 15, 2.5, '#FFFDF7', P.ink, 1.8);
    oLine(c, 3, 5, 9, 5, 1.2, '#D3BCA2'); oLine(c, 3, 9, 8, 9, 1.2, '#D3BCA2');
    c.restore();
  }
  if (isJidaeri) {
    /* 손에 든 붓 */
    c.save(); c.translate(x + 17, by - 30); c.rotate(.3);
    oLine(c, 0, 7, 0, -7, 3, P.ink);
    oLine(c, 0, 6.4, 0, -6.4, 1.5, '#EBD2B0');
    oEll(c, .5, -8.6, 2.9, 3.8, .15, '#F2A7A0', 1.5);
    c.restore();
  }
}

function drawActor(c, o) {
  if (o.kind === 'pickle') { drawPickleActor(c, o); return; }
  const { x, y, kind, color, t } = o;
  const walk = !!o.walking;
  const ph = o.phase || 0;
  const bob = walk ? Math.abs(Math.sin(ph)) * 2.2 - 1.1 : Math.sin(t * 1.6 + (o.seed || 0)) * 0.8;
  const by = y + bob;

  /* 발끝(y)을 기준으로 몸 전체를 확대 */
  c.save();
  c.translate(x, y);
  c.scale(CHAR_SCALE, CHAR_SCALE);
  c.translate(-x, -y);

  /* 그림자 */
  c.save();
  c.globalAlpha = .16; c.fillStyle = '#5B4636';
  c.beginPath(); c.ellipse(x, y + 1, 17, 6, 0, 0, Math.PI * 2); c.fill();
  c.restore();

  drawChibi(c, x, by, { kind, color, walk, ph });

  /* 상태 이모지 */
  if (o.statusEmoji) {
    c.font = `13px ${FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(o.statusEmoji, x + 25, by - 80);
  }
  c.restore();

  /* 이름표 */
  drawNameTag(c, x, by - TAG_TOP + (o.tagShift || 0), o);
}

/* ── 피클이: 연분홍 ㅊ 모양 몸체 ──────────────────────────── */
function drawPickleBody(c, x, by, o) {
  o = o || {};
  const walk = !!o.walk;
  const ph = o.ph || 0;
  const t = o.t || 0;
  const seed = o.seed || 0;
  const FILL_TOP = '#FFC4D2', FILL_BOT = '#F8B0C2', EDGE = P.ink;
  const swing = walk ? Math.sin(ph) * 3.4 : 0;

  /* ㅊ 다리 (두 갈래) */
  const legTopY = by - 34;
  const legLx = x - 15 + swing * .5, legLy = by - 4 - (walk ? Math.max(0, Math.sin(ph)) * 1.6 : 0);
  const legRx = x + 15 - swing * .5, legRy = by - 4 - (walk ? Math.max(0, -Math.sin(ph)) * 1.6 : 0);
  c.lineCap = 'round';
  c.strokeStyle = EDGE; c.lineWidth = 13;
  c.beginPath(); c.moveTo(x - 5, legTopY); c.lineTo(legLx, legLy); c.stroke();
  c.beginPath(); c.moveTo(x + 5, legTopY); c.lineTo(legRx, legRy); c.stroke();
  c.strokeStyle = FILL_BOT; c.lineWidth = 8.2;
  c.beginPath(); c.moveTo(x - 5, legTopY); c.lineTo(legLx, legLy); c.stroke();
  c.beginPath(); c.moveTo(x + 5, legTopY); c.lineTo(legRx, legRy); c.stroke();

  /* ㅊ 위 획 */
  c.save();
  c.translate(x, by - 48); c.rotate(-.06);
  fillRR(c, -6, -19, 12, 22, 6, FILL_TOP, EDGE, 2.4);
  c.restore();

  /* ㅊ 가로 몸통 */
  const grad = c.createLinearGradient(0, by - 53, 0, by - 29);
  grad.addColorStop(0, FILL_TOP); grad.addColorStop(1, FILL_BOT);
  fillRR(c, x - 25, by - 53, 50, 24, 12, grad, EDGE, 2.6);
  c.save();
  c.globalAlpha = .55; c.fillStyle = '#FFFFFF';
  rr(c, x - 18, by - 49, 15, 4, 2); c.fill();
  c.restore();

  /* 머리 위 새싹 */
  oEll(c, x - 2, by - 68, 5, 3, -0.6, P.leafLight, 1.6);
  oEll(c, x + 5, by - 69, 5, 3, 0.4, P.leaf, 1.6);

  /* 반짝이는 두 눈 */
  const ey = by - 42;
  [-8.8, 8.8].forEach(dx => {
    c.fillStyle = '#4B2E3A';
    c.beginPath(); c.ellipse(x + dx, ey, 3.5, 4.1, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(x + dx - 1.2, ey - 1.4, 1.5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x + dx + 1.2, ey + 1.3, .8, 0, Math.PI * 2); c.fill();
  });
  /* 볼 · 입 */
  c.fillStyle = 'rgba(236,112,140,.45)';
  c.beginPath(); c.arc(x - 17, by - 37, 3.2, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 17, by - 37, 3.2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#8E3D52'; c.lineWidth = 1.7; c.lineCap = 'round';
  c.beginPath(); c.arc(x, by - 39, 3.2, .25, Math.PI - .25); c.stroke();

  /* 반짝이 별 */
  const tw1 = .45 + .45 * Math.sin(t * 2.6 + seed);
  const tw2 = .45 + .45 * Math.sin(t * 2.1 + seed + 2.2);
  star4(c, x + 28, by - 56, 5.4, Math.max(0, tw1));
  star4(c, x - 29, by - 45, 3.8, Math.max(0, tw2));
}

function drawPickleActor(c, o) {
  const { x, y, t } = o;
  const walk = !!o.walking;
  const ph = o.phase || 0;
  const bob = walk ? Math.abs(Math.sin(ph)) * 2.2 - 1.1 : Math.sin(t * 1.7 + (o.seed || 0)) * 0.9;
  const by = y + bob;

  /* 발끝(y)을 기준으로 몸 전체를 확대 */
  c.save();
  c.translate(x, y);
  c.scale(CHAR_SCALE, CHAR_SCALE);
  c.translate(-x, -y);
  c.save();
  c.globalAlpha = .16; c.fillStyle = '#5B4636';
  c.beginPath(); c.ellipse(x, y + 1, 17, 6, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  drawPickleBody(c, x, by, { walk, ph, t, seed: o.seed || 0 });
  if (o.statusEmoji) {
    c.font = `13px ${FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(o.statusEmoji, x + 30, by - 60);
  }
  c.restore();

  drawNameTag(c, x, by - TAG_TOP + (o.tagShift || 0), o);
}

function drawNameTag(c, x, bottomY, o) {
  const k = uiBoost();
  const tagH = TAG_H * k;
  const padX = 13 * k;
  const nameFont = 14 * k, roleFont = 10 * k;
  const maxTextW = 138 * k;
  const isMe = o.isMe;

  c.font = `700 ${nameFont}px ${FONT}`;
  const nameTxt = fitText(c, o.name || '', maxTextW);
  const nameW = c.measureText(nameTxt).width;
  c.font = `600 ${roleFont}px ${FONT}`;
  const roleTxt = fitText(c, o.role || '', maxTextW);
  const roleW = c.measureText(roleTxt).width;

  const w = Math.max(nameW, roleW, 44 * k) + padX * 2;
  const tx = clamp(x - w / 2, 6, W - w - 6);
  const y = bottomY - tagH;

  c.save();
  c.shadowColor = 'rgba(109,76,61,.22)'; c.shadowBlur = 8 * k; c.shadowOffsetY = 2.5 * k;
  fillRR(c, tx, y, w, tagH, 10 * k, 'rgba(255,251,242,.98)',
    isMe ? P.pinkDeep : P.ink, (isMe ? 2.2 : 1.5) * k);
  c.restore();

  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.font = `700 ${nameFont}px ${FONT}`;
  c.fillStyle = P.ink;
  c.fillText(nameTxt, tx + w / 2, y + 17 * k);
  c.font = `600 ${roleFont}px ${FONT}`;
  c.fillStyle = o.kind === 'joy' ? '#B85F53' : o.kind === 'muse' ? '#4B7E68' : o.kind === 'pickle' ? '#B85F7A' : o.kind === 'jidaeri' ? '#4F6E9B' : '#8A6C2F';
  c.fillText(roleTxt, tx + w / 2, y + 31 * k);

  /* 꼬리 */
  const tcx = clamp(x, tx + 11 * k, tx + w - 11 * k);
  c.beginPath();
  c.moveTo(tcx - 4.6 * k, bottomY - .5); c.lineTo(tcx + 4.6 * k, bottomY - .5); c.lineTo(tcx, bottomY + 5.6 * k);
  c.closePath();
  c.fillStyle = 'rgba(255,251,242,.98)';
  c.fill();
}

function drawBubble(c, x, bottomY, text, color) {
  const k = uiBoost();
  const fs = 13.5 * k, lh = 18 * k, padX = 11 * k;
  c.font = `700 ${fs}px ${FONT}`;
  const maxW = 214 * k;
  const lines = wrapText(c, text, maxW - padX * 2);
  let tw = 0;
  for (const l of lines) tw = Math.max(tw, c.measureText(l).width);
  const w = Math.max(48 * k, Math.min(maxW, tw + padX * 2));
  const h = lines.length * lh + 14 * k;
  const bx = clamp(x - w / 2, 8, Math.max(8, W - w - 8));
  const by = bottomY - h;

  c.save();
  c.shadowColor = 'rgba(109,76,61,.22)'; c.shadowBlur = 12 * k; c.shadowOffsetY = 4 * k;
  fillRR(c, bx, by, w, h, 14 * k, '#FFFDF6', color || P.ink, 2.2 * k);
  c.restore();
  /* 꼬리 */
  const tailX = clamp(x, bx + 16 * k, bx + w - 16 * k);
  c.beginPath();
  c.moveTo(tailX - 6 * k, by + h - 1); c.lineTo(tailX + 6 * k, by + h - 1); c.lineTo(tailX, by + h + 8 * k);
  c.closePath();
  c.fillStyle = '#FFFDF6'; c.fill();
  c.strokeStyle = color || P.ink; c.lineWidth = 2.2 * k;
  c.beginPath(); c.moveTo(tailX - 6 * k, by + h - 1); c.lineTo(tailX, by + h + 8 * k); c.lineTo(tailX + 6 * k, by + h - 1); c.stroke();
  c.fillStyle = '#FFFDF6';
  c.fillRect(tailX - 5.5 * k, by + h - 2, 11 * k, 2.4);

  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = P.ink;
  c.font = `700 ${fs}px ${FONT}`;
  lines.forEach((l, i) => c.fillText(l, bx + w / 2, by + 20 * k + i * lh));
}


/* ══════════════════════════════════════════════════════════════
   렌더 루프
   ══════════════════════════════════════════════════════════════ */
function resize() {
  const r = wrapEl.getBoundingClientRect();
  if (!r.width || !r.height) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(r.width * dpr);
  canvas.height = Math.round(r.height * dpr);
  scale = Math.min(r.width / W, r.height / H);
  offX = (r.width - W * scale) / 2;
  offY = (r.height - H * scale) / 2;
  bgDirty = true;
}

function renderBG() {
  bgCanvas.width = canvas.width;
  bgCanvas.height = canvas.height;
  bgCtx.setTransform(1, 0, 0, 1, 0, 0);
  bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
  bgCtx.fillStyle = '#E4EED8';
  bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);
  bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  bgCtx.translate(offX, offY);
  bgCtx.scale(scale, scale);
  drawRoom(bgCtx);
  bgDirty = false;
}

let lastT = performance.now();
function frame(now) {
  const dt = Math.min((now - lastT) / 1000, 0.05);
  lastT = now;
  const t = now / 1000;
  update(dt);
  updateResidents(dt, now);
  if (bgDirty) renderBG();

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bgCanvas, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.translate(offX, offY);
  ctx.scale(scale, scale);

  /* 캐릭터 (y 순 정렬) */
  const actors = [];
  if (me.uid) {
    actors.push({
      x: me.x, y: me.y, walking: me.walking, phase: me.phase, seed: me.seed,
      kind: me.kind, color: me.color, name: me.name, role: me.role,
      statusEmoji: STATUS[me.status] ? STATUS[me.status].emoji : '', isMe: true, uid: me.uid, t
    });
  }
  const nowMs = Date.now();
  for (const [uid, u] of Object.entries(users)) {
    if (uid === me.uid) continue;
    if (nowMs - (u.ts || 0) > 120000) continue;
    const r = others[uid];
    if (!r) continue;
    actors.push({
      x: r.x, y: r.y, walking: r.walking, phase: r.phase, seed: 2.4, facing: r.facing || 1,
      kind: u.kind || 'custom', color: u.color || '#9BB8DE', name: u.name || '게스트',
      role: u.role || '', statusEmoji: STATUS[u.status] ? STATUS[u.status].emoji : '',
      isMe: false, uid, t
    });
  }
  /* 상주 중인 피클이 · 뮤대리 */
  for (const kind of RESIDENT_KINDS) {
    const r = residents[kind];
    if (!r.active) continue;
    actors.push({
      x: r.x, y: r.y, walking: r.walking, phase: r.phase, seed: r.seed, facing: r.facing,
      kind: r.kind, color: r.color, name: r.name, role: r.role,
      statusEmoji: '', isMe: false, uid: r.uid, t
    });
  }
  actors.sort((a, b) => a.y - b.y);
  let ai = 0;
  for (const a of actors) {
    a.tagShift = (ai++ % 2) ? -21 : 0;
    drawActor(ctx, a);
    const b = bubbles[a.uid];
    if (b && b.until > nowMs) {
      const bCol = a.isMe ? P.pinkDeep : a.kind === 'pickle' ? '#E0899D' : a.kind === 'muse' ? '#6EAD8F' : a.kind === 'jidaeri' ? '#7E9CC8' : P.ink;
      drawBubble(ctx, a.x, a.y - TAG_TOP - TAG_H * uiBoost() - TAG_GAP + (a.tagShift || 0), b.text, bCol);
    }
  }
  requestAnimationFrame(frame);
}

function update(dt) {
  /* 내 이동 */
  let vx = 0, vy = 0;
  if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) vx -= 1;
  if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) vx += 1;
  if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) vy -= 1;
  if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) vy += 1;
  const SPEED = 178;
  if (vx || vy) {
    me.tx = null; me.ty = null;
    const len = Math.hypot(vx, vy) || 1;
    tryMove(me.x + (vx / len) * SPEED * dt, me.y + (vy / len) * SPEED * dt);
    me.walking = true;
    me.phase += dt * 11;
    if (vx) me.facing = vx > 0 ? 1 : -1;
    pushMe(false);
  } else if (me.tx != null) {
    const dx = me.tx - me.x, dy = me.ty - me.y;
    const d = Math.hypot(dx, dy);
    if (d < 3.5) {
      me.tx = me.ty = null; me.walking = false;
      const fp = freeSpot(me.x, me.y);
      me.x = fp.x; me.y = fp.y;
      pushMe(true);
    } else {
      const step = Math.min(d, SPEED * dt);
      tryMove(me.x + (dx / d) * step, me.y + (dy / d) * step);
      me.walking = true;
      me.phase += dt * 11;
      if (Math.abs(dx) > 1) me.facing = dx > 0 ? 1 : -1;
      /* 가구에 막혀 진척이 없으면 잠시 뒤 멈춤 */
      if (d < me.lastDist - 0.8) { me.lastDist = d; me.stallT = 0; }
      else if ((me.stallT += dt) > 1.3) { me.tx = me.ty = null; me.walking = false; me.lastDist = Infinity; me.stallT = 0; pushMe(true); }
      pushMe(false);
    }
  } else if (me.walking) {
    me.walking = false;
    const fp = freeSpot(me.x, me.y);
    me.x = fp.x; me.y = fp.y;
    pushMe(true);
  }

  /* 구역 판정 */
  const z = zoneOf(me.x, me.y);
  if (z.key !== me.zone) {
    me.zone = z.key;
    zoneNameEl.textContent = z.name;
    zoneIconEl.textContent = z.icon;
    pushMe(true);
  }

  /* 다른 사람 보간 */
  for (const [uid, u] of Object.entries(users)) {
    if (uid === me.uid) continue;
    let r = others[uid];
    if (!r) {
      r = others[uid] = { x: u.x || 600, y: u.y || 400, phase: 0, walking: false, facing: 1 };
    }
    const tx = (typeof u.x === 'number') ? u.x : r.x;
    const ty = (typeof u.y === 'number') ? u.y : r.y;
    const dx = tx - r.x, dy = ty - r.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.6) {
      const k = Math.min(1, dt * 9);
      r.x += dx * k; r.y += dy * k;
      r.walking = d > 1.2;
      r.phase += dt * 11;
      if (Math.abs(dx) > 1) r.facing = dx > 0 ? 1 : -1;
    } else {
      r.x = tx; r.y = ty; r.walking = false;
    }
  }
  /* 사라진 접속자 정리 */
  for (const uid of Object.keys(others)) if (!users[uid]) delete others[uid];
}

/* ══════════════════════════════════════════════════════════════
   입력
   ══════════════════════════════════════════════════════════════ */
canvas.addEventListener('pointerdown', e => {
  const r = canvas.getBoundingClientRect();
  const wx = (e.clientX - r.left - offX) / scale;
  const wy = (e.clientY - r.top - offY) / scale;
  me.tx = clamp(wx, BOUNDS.x0, BOUNDS.x1);
  me.ty = clamp(wy, BOUNDS.y0, BOUNDS.y1);
  me.lastDist = Infinity;
  me.stallT = 0;
  hideHint();
});
window.addEventListener('keydown', e => {
  if (!lbEl.hidden) return;   /* 이미지 크게 보기 중에는 캐릭터가 움직이지 않게 */
  const tag = (document.activeElement || {}).tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','d','w','s','A','D','W','S'].includes(e.key)) {
    keys.add(e.key);
    e.preventDefault();
    hideHint();
  }
});
window.addEventListener('keyup', e => keys.delete(e.key));
window.addEventListener('blur', () => keys.clear());
let hintHidden = false;
function hideHint() {
  if (hintHidden) return;
  hintHidden = true;
  hintEl.classList.add('gone');
}
window.addEventListener('resize', () => { resize(); });
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(wrapEl);

/* ══════════════════════════════════════════════════════════════
   상주 모드 (피클이 · 뮤대리 · 지대리) — 직접 접속자가 없을 때 알아서 돌아다님
   ══════════════════════════════════════════════════════════════ */
const RESIDENT_KINDS = ['muse', 'pickle', 'jidaeri'];

/* 상주 캐릭터가 자주 들르는 자리 (가구와 겹치지 않는 빈 공간) */
const RESIDENT_SPOTS = {
  pickle: [
    { x: 740, y: 704 },   /* 업로드·회의실 · 책상 왼쪽 */
    { x: 1040, y: 704 },  /* 업로드·회의실 · 우체통 앞 */
    { x: 700, y: 540 },   /* 업로드·회의실 · 달력 앞 */
    { x: 470, y: 700 },   /* 편집·제작실 · 책상 오른쪽 */
    { x: 312, y: 644 },   /* 편집·제작실 · 모니터 데스크 앞 */
    { x: 598, y: 466 }    /* 복도 한가운데 */
  ],
  muse: [
    { x: 470, y: 404 },   /* 리서치실 · 책상 오른쪽 */
    { x: 150, y: 406 },   /* 리서치실 · 책장 앞 */
    { x: 730, y: 406 },   /* 대본·기획실 · 책상 왼쪽 */
    { x: 1030, y: 400 },  /* 대본·기획실 · 캐비닛 앞 */
    { x: 640, y: 300 },   /* 대본·기획실 · 칠판 옆 */
    { x: 598, y: 466 }    /* 복도 한가운데 */
  ],
  jidaeri: [
    { x: 450, y: 680 },   /* 편집·제작실 · 책상 오른쪽 제작 자리 */
    { x: 520, y: 720 },   /* 편집·제작실 · 오른쪽 아래 */
    { x: 180, y: 700 },   /* 편집·제작실 · 책상 왼쪽 */
    { x: 520, y: 540 },   /* 편집·제작실 · 필름 릴 오른쪽 */
    { x: 470, y: 404 },   /* 리서치실 · 자료 찾으러 */
    { x: 730, y: 406 },   /* 대본·기획실 · 컷 기획 확인하러 */
    { x: 598, y: 466 }    /* 복도 한가운데 */
  ]
};

const RESIDENT_LINES = {
  pickle: {
    general: [
      '조이님 오늘도 화이팅이에요! ✨',
      '뮤대리님 리서치 자료 최고! 🔍',
      '커피 한 잔 챙겨 드릴까요? ☕',
      '일정 챙겨 드려요, 오늘도 화이팅! 🩷',
      '블로그·쇼츠도 차근차근 함께해요 ✨'
    ],
    research: ['🔍 키워드 찾는 중!', '리서치 자료 정리하고 있어요 🔍'],
    planning: ['✍️ 본문 작성 중!', '대본 다듬는 중이에요 ✍️'],
    editing: ['🎬 영상 편집 중!', '컷 정리하고 있어요 🎬'],
    upload: ['📮 업로드 준비 중!', '체크리스트 확인 중 📋']
  },
  muse: {
    general: [
      '새 자료 찾아서 정리 중이에요 🔍',
      '궁금한 거 있으면 같이 찾아봐요! 🔍',
      '오늘의 조회수도 슬쩍 살펴볼게요 📈'
    ],
    research: ['🔍 키워드 찾는 중!', '트렌드 검색 중이에요 🔍'],
    planning: ['✍️ 기획안 정리 중!', '제목 아이디어 찾는 중! ✍️'],
    editing: ['🎬 컷 편집 확인 중!', '필름 확인하는 중이에요 🎞️'],
    upload: ['📮 체크리스트 확인 중!', '업로드 일정 챙기는 중이에요 📅']
  },
  jidaeri: {
    general: [
      '이미지 레퍼런스 모으는 중! 🎨',
      '오늘 쓸 썸네일 소재 찾아볼게요 🖌️',
      '편집·제작실에서 컷 고르는 중 🎨',
      '좋은 이미지 있으면 자료함에 올려 둘게요 📁',
      '조이님, 이미지 톤은 어떤 걸로 맞춰 볼까요? 🎨'
    ],
    research: ['🔍 자료·레퍼런스 수집 중이에요!', '좋은 소스 찾으면 공유할게요 🎨'],
    planning: ['✍️ 대본에 어울리는 이미지 찾는 중!', '🎨 컷 구도 미리 잡아 둘게요!'],
    editing: ['🎨 편집·제작실에서 컷 고르는 중!', '🖌️ 이미지 보정하는 중이에요!', '✨ 썸네일 만들고 있어요 🎨'],
    upload: ['📮 완성된 이미지 넘겨드릴게요!', '🎨 업로드용 썸네일 마지막 확인 중!']
  }
};

const WALK_PAD = 12, WALK_GRID = 20;
const WALK_COLS = Math.floor(W / WALK_GRID), WALK_ROWS = Math.floor(H / WALK_GRID);

function blockedForWalk(x, y, pad) {
  if (x < BOUNDS.x0 || x > BOUNDS.x1 || y < BOUNDS.y0 || y > BOUNDS.y1) return true;
  const nx = (x - TABLE.cx) / (TABLE.rx + pad), ny = (y - TABLE.cy) / (TABLE.ry + pad);
  if (nx * nx + ny * ny < 1) return true;
  for (const r of OBSTACLES) {
    if (x > r.x0 - pad && x < r.x1 + pad && y > r.y0 - pad && y < r.y1 + pad) return true;
  }
  return false;
}
function walkCellCenter(ci, ri) { return { x: ci * WALK_GRID + WALK_GRID / 2, y: ri * WALK_GRID + WALK_GRID / 2 }; }
function nearestWalkCell(x, y) {
  const ci0 = clamp(Math.floor(x / WALK_GRID), 0, WALK_COLS - 1);
  const ri0 = clamp(Math.floor(y / WALK_GRID), 0, WALK_ROWS - 1);
  for (let rad = 0; rad <= 8; rad++) {
    let best = null, bd = Infinity;
    for (let dj = -rad; dj <= rad; dj++) {
      for (let di = -rad; di <= rad; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== rad) continue;
        const ci = ci0 + di, ri = ri0 + dj;
        if (ci < 0 || ri < 0 || ci >= WALK_COLS || ri >= WALK_ROWS) continue;
        const c = walkCellCenter(ci, ri);
        if (blockedForWalk(c.x, c.y, WALK_PAD)) continue;
        const d = Math.hypot(c.x - x, c.y - y);
        if (d < bd) { bd = d; best = { ci, ri }; }
      }
    }
    if (best) return best;
  }
  return null;
}
function astarWalk(start, goal) {
  const idx = (ci, ri) => ri * WALK_COLS + ci;
  const total = WALK_COLS * WALK_ROWS;
  const gScore = new Float32Array(total).fill(Infinity);
  const came = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const startI = idx(start.ci, start.ri), goalI = idx(goal.ci, goal.ri);
  gScore[startI] = 0;
  const open = [{ ci: start.ci, ri: start.ri, f: Math.abs(start.ci - goal.ci) + Math.abs(start.ri - goal.ri) }];
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open.splice(bi, 1)[0];
    const curI = idx(cur.ci, cur.ri);
    if (closed[curI]) continue;
    closed[curI] = 1;
    if (curI === goalI) {
      const cells = [];
      for (let k = goalI; k !== -1; k = came[k]) cells.push({ ci: k % WALK_COLS, ri: Math.floor(k / WALK_COLS) });
      cells.reverse();
      return cells;
    }
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [di, dj] of dirs) {
      const ci = cur.ci + di, ri = cur.ri + dj;
      if (ci < 0 || ri < 0 || ci >= WALK_COLS || ri >= WALK_ROWS) continue;
      const ni = idx(ci, ri);
      if (closed[ni]) continue;
      const c = walkCellCenter(ci, ri);
      if (blockedForWalk(c.x, c.y, WALK_PAD)) continue;
      const ng = gScore[curI] + 1;
      if (ng < gScore[ni]) {
        gScore[ni] = ng; came[ni] = curI;
        open.push({ ci, ri, f: ng + Math.abs(ci - goal.ci) + Math.abs(ri - goal.ri) });
      }
    }
  }
  return null;
}
function walkLineClear(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay);
  const steps = Math.max(1, Math.ceil(d / 6));
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    if (blockedForWalk(ax + (bx - ax) * k, ay + (by - ay) * k, WALK_PAD * .75)) return false;
  }
  return true;
}
function findWalkPath(x0, y0, x1, y1) {
  const start = nearestWalkCell(x0, y0), goal = nearestWalkCell(x1, y1);
  if (!start || !goal) return null;
  const cells = astarWalk(start, goal);
  if (!cells || !cells.length) return null;
  const pts = [{ x: x0, y: y0 }];
  for (const c of cells) pts.push(walkCellCenter(c.ci, c.ri));
  pts.push({ x: x1, y: y1 });
  const out = [];
  let i = 0;
  while (i < pts.length - 1) {
    let j = pts.length - 1;
    while (j > i + 1 && !walkLineClear(pts[i].x, pts[i].y, pts[j].x, pts[j].y)) j--;
    out.push(pts[j]);
    i = j;
  }
  return out;
}

function makeResident(kind) {
  const p = PRESETS[kind];
  const start = RESIDENT_SPOTS[kind][0];
  const now = performance.now();
  const z = zoneOf(start.x, start.y);
  return {
    kind, uid: kind, name: p.name, role: p.role, color: p.color,
    x: start.x, y: start.y, zoneKey: z.key, zoneName: z.name,
    path: [], walking: false, phase: Math.random() * 6, seed: Math.random() * 10, facing: 1,
    active: false,
    nextMoveAt: now + 2500 + Math.random() * 2500,
    nextBubbleAt: now + 1400 + Math.random() * 1600,
    bubbleCooldownUntil: 0, lastLine: '',
    seenZones: {}
  };
}
const residents = { pickle: makeResident('pickle'), muse: makeResident('muse'), jidaeri: makeResident('jidaeri') };

function residentOnline(kind, nowMs) {
  if (me.uid === kind) return true;
  const u = users[kind];
  return !!(u && nowMs - (u.ts || 0) <= 120000);
}

function residentGreeting(kind, personKind, personName) {
  if (kind === 'pickle') {
    if (personKind === 'joy') return '조이님 오늘도 화이팅이에요! ✨';
    if (personKind === 'muse') return '뮤대리님 리서치 자료 최고! 🔍';
    if (personKind === 'jidaeri') return '지대리님, 썸네일 기대할게요! 🎨';
    return `${personName}님 반가워요! 🩷`;
  }
  if (kind === 'jidaeri') {
    if (personKind === 'joy') return '조이님! 이미지 레퍼런스 모아 둘게요 🎨';
    if (personKind === 'muse') return '뮤대리님 자료 덕분에 수집이 쉬워요 🔍';
    if (personKind === 'pickle') return '피클이! 업로드용 이미지 챙겨 둘게요 🎨';
    return `${personName}님 반가워요! 편집·제작실 구경 오세요 🎨`;
  }
  if (personKind === 'joy') return '조이님! 새 자료 찾아서 정리 중이에요 🔍';
  if (personKind === 'pickle') return '피클이도 함께 일해요! 키워드 확인해 볼게요 📋';
  if (personKind === 'jidaeri') return '지대리님, 이미지 소스 더 찾아드릴게요 🔍';
  return `${personName}님, 오늘 안건 같이 볼까요? 💡`;
}

function startResidentWalk(r, now) {
  const spots = RESIDENT_SPOTS[r.kind];
  const curZone = zoneOf(r.x, r.y).key;
  const all = spots.map((s, i) => i);
  const far = all.filter(i => Math.hypot(spots[i].x - r.x, spots[i].y - r.y) > 46);
  const otherZone = far.filter(i => zoneOf(spots[i].x, spots[i].y).key !== curZone);
  let pool = (otherZone.length && Math.random() < .8) ? otherZone : far;
  const others = RESIDENT_KINDS.filter(k => k !== r.kind).map(k => residents[k]).filter(o => o.active);
  const spaced = pool.filter(i => others.every(o => Math.hypot(spots[i].x - o.x, spots[i].y - o.y) > 185));
  if (spaced.length) pool = spaced;
  if (!pool.length) pool = all;
  const idx = pool[Math.floor(Math.random() * pool.length)];
  const path = findWalkPath(r.x, r.y, spots[idx].x, spots[idx].y);
  if (path && path.length) r.path = path;
  r.nextMoveAt = now + 8000 + Math.random() * 6000;
}

function setResidentBubble(r, text, now) {
  bubbles[r.uid] = { text, until: Date.now() + 5200 };
  r.bubbleCooldownUntil = now + 4500;
  r.lastLine = text;
}

function checkResidentBubbles(r, now) {
  const nowMs = Date.now();
  const myZone = zoneOf(r.x, r.y).key;
  const people = [];
  if (me.uid && me.uid !== r.uid) people.push({ uid: me.uid, kind: me.kind, name: me.name, zone: zoneOf(me.x, me.y).key });
  for (const [uid, u] of Object.entries(users)) {
    if (uid === r.uid) continue;
    if (nowMs - (u.ts || 0) > 120000) continue;
    if (typeof u.x !== 'number' || typeof u.y !== 'number') continue;
    people.push({ uid, kind: u.kind || 'custom', name: u.name || '게스트', zone: zoneOf(u.x, u.y).key });
  }
  let greet = null;
  for (const p of people) {
    const prev = r.seenZones[p.uid];
    r.seenZones[p.uid] = p.zone;
    if (!greet && p.zone === myZone && prev !== myZone) greet = residentGreeting(r.kind, p.kind, p.name);
  }
  for (const uid of Object.keys(r.seenZones)) {
    if (!people.some(p => p.uid === uid)) delete r.seenZones[uid];
  }
  if (now < r.bubbleCooldownUntil) return;
  if (now >= r.nextBubbleAt) {
    const lines = RESIDENT_LINES[r.kind];
    const pool = (Math.random() < .55 && lines[myZone]) ? lines[myZone] : lines.general;
    let text = pool[Math.floor(Math.random() * pool.length)];
    if (text === r.lastLine && pool.length > 1) text = pool[(pool.indexOf(text) + 1) % pool.length];
    setResidentBubble(r, text, now);
    r.nextBubbleAt = now + 15000 + Math.random() * 10000;
  } else if (greet) {
    setResidentBubble(r, greet, now);
  }
}

function updateResidents(dt, now) {
  const nowMs = Date.now();
  for (const kind of RESIDENT_KINDS) {
    const r = residents[kind];
    if (residentOnline(kind, nowMs)) { r.active = false; continue; }
    if (!r.active) {
      r.active = true;
      r.path = []; r.walking = false;
      r.nextMoveAt = now + 2200 + Math.random() * 2200;
      r.nextBubbleAt = now + 900 + Math.random() * 1200;
      r.seenZones = {};
    }
    const SPEED = r.kind === 'pickle' ? 138 : r.kind === 'jidaeri' ? 132 : 128;
    if (r.path.length) {
      const tgt = r.path[0];
      const dx = tgt.x - r.x, dy = tgt.y - r.y;
      const d = Math.hypot(dx, dy);
      if (d < 2.5) {
        r.x = tgt.x; r.y = tgt.y;
        r.path.shift();
        if (!r.path.length) r.walking = false;
      } else {
        const step = Math.min(d, SPEED * dt);
        r.x += (dx / d) * step; r.y += (dy / d) * step;
        r.walking = true;
        r.phase += dt * 9.5;
        if (Math.abs(dx) > .5) r.facing = dx > 0 ? 1 : -1;
      }
    } else {
      r.walking = false;
      if (now >= r.nextMoveAt) startResidentWalk(r, now);
    }
    const zn = zoneOf(r.x, r.y);
    if (zn.key !== r.zoneKey) {
      r.zoneKey = zn.key; r.zoneName = zn.name;
      renderPeople();
    }
    checkResidentBubbles(r, now);
  }

  /* 상주 캐릭터끼리 붙어 서 있으면 살짝 떨어뜨림 (커진 몸에 맞춘 여유 거리) */
  for (let i = 0; i < RESIDENT_KINDS.length; i++) {
    for (let j = i + 1; j < RESIDENT_KINDS.length; j++) {
      const a = residents[RESIDENT_KINDS[i]], b = residents[RESIDENT_KINDS[j]];
      if (!a.active || !b.active || a.walking || b.walking) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.001 && d < 92) {
        const push = (92 - d) / 2;
        const ux = dx / d, uy = dy / d;
        const pa = freeSpot(clamp(a.x - ux * push, BOUNDS.x0, BOUNDS.x1), clamp(a.y - uy * push, BOUNDS.y0, BOUNDS.y1));
        const pb = freeSpot(clamp(b.x + ux * push, BOUNDS.x0, BOUNDS.x1), clamp(b.y + uy * push, BOUNDS.y0, BOUNDS.y1));
        a.x = pa.x; a.y = pa.y;
        b.x = pb.x; b.y = pb.y;
      }
    }
  }
}

/* ══════════════════════════════════════════════════════════════
   Firebase
   ══════════════════════════════════════════════════════════════ */
function initFirebase() {
  if (typeof firebase === 'undefined') {
    setNet(false, '오프라인 (SDK 없음)');
    return;
  }
  try {
    firebase.initializeApp(FIREBASE_CONFIG);
    db = firebase.database();
    db.ref('.info/connected').on('value', snap => {
      connected = snap.val() === true;
      setNet(connected, connected ? '실시간 연결됨' : '연결 끊김 · 재연결 중');
      if (connected && me.uid) attachPresence();
    });
    const liveMsgRef = db.ref('messages').limitToLast(60);
    liveMsgRef.on('child_added', snap => {
      const m = snap.val();
      if (!m) return;
      if (messages.some(x => x.key === snap.key)) return;
      messages.push({ key: snap.key, ...m });
      renderMessages();
      const bt = chatBubbleText(m.text, chatImagesOf(m).length);
      if (m.uid !== me.uid) {
        bubbles[m.uid] = { text: bt, until: Date.now() + 5000 };
      } else {
        bubbles[me.uid] = { text: bt, until: Date.now() + 5000 };
      }
    });
    /* 처음 창이 60개보다 적으면 그보다 이전 대화는 없다 */
    liveMsgRef.once('value').then(snap => {
      if (snap.numChildren() < 60) {
        olderExhausted = true;
        updateChatOlderUI();
      }
    }).catch(() => {});
    db.ref('board').on('value', snap => {
      board = snap.val() || {};
      renderBoard();
      bgDirty = true;
    });
    db.ref('archive').on('value', snap => {
      archive = snap.val() || {};
      renderArchive();
      updateArchiveDot();
    });
    db.ref('users').on('value', snap => {
      users = snap.val() || {};
      renderPeople();
    });
  } catch (err) {
    console.error(err);
    setNet(false, 'Firebase 오류');
  }
}

function setNet(ok, text) {
  netState.textContent = text;
  netState.classList.toggle('on', !!ok);
  netState.classList.toggle('off', !ok);
}

let presenceAttached = false;
function attachPresence() {
  if (!db || !me.uid) return;
  const ref = db.ref('users/' + me.uid);
  ref.onDisconnect().remove();
  presenceAttached = true;
  pushMe(true);
}

function pushMe(force) {
  if (!db || !me.uid || !connected) return;
  const now = Date.now();
  if (!force && now - lastPush < 110) return;
  lastPush = now;
  const z = zoneOf(me.x, me.y);
  db.ref('users/' + me.uid).update({
    name: me.name, role: me.role, kind: me.kind, color: me.color,
    x: Math.round(me.x), y: Math.round(me.y),
    zone: z.name, status: me.status, ts: now
  }).catch(() => {});
}
setInterval(() => { if (me.uid) pushMe(true); }, 25000);

/* ══════════════════════════════════════════════════════════════
   UI: 채팅 — 글 · 사진
   /messages/{key} = { uid, name, color, text, images:[{name,url}], ts }
   images.url 은 data:image/… · https://… 모두 허용 (단일 image 필드도 호환)
   ══════════════════════════════════════════════════════════════ */
const CHAT_IMG_DIM = 1200;        /* 사진 긴 변 최대 1200px */
const CHAT_IMG_QUALITY = 0.82;    /* JPEG 품질 0.82 */
const CHAT_DATAURL_MAX = 950000;  /* 사진 한 장 Data URL 길이 상한 (보통 100~300KB) */
const CHAT_MAX_IMAGES = 6;        /* 메시지 한 번에 최대 6장 */
const CHAT_PAYLOAD_MAX = 8000000; /* 메시지 한 건 전체 크기 상한 */

function chatImagesOf(m) {
  let imgs = normImages(m && m.images);
  if (!imgs.length && m && m.image) imgs = normImages(m.image);
  return imgs;
}

function chatBubbleText(text, imgCount) {
  const t = String(text || '').trim();
  if (t) return imgCount ? '📷 ' + t : t;
  return imgCount ? ('📷 사진' + (imgCount > 1 ? ' ' + imgCount + '장' : '')) : '';
}

function renderMessages(opts) {
  const o = opts || {};
  const prevH = chatListEl.scrollHeight;
  const prevT = chatListEl.scrollTop;
  const wasAtBottom = chatStickBottom || prevH <= 0 || (prevH - prevT - chatListEl.clientHeight < 48);
  if (!messages.length) {
    chatListEl.innerHTML = '<p class="empty">아직 대화가 없어요. 먼저 인사를 건네 볼까요? 🌿</p>';
    updateChatOlderUI();
    return;
  }
  const frag = document.createDocumentFragment();
  for (const m of messages) {
    const mine = m.uid === me.uid;
    const imgs = chatImagesOf(m);
    const text = String(m.text || '');
    const el = document.createElement('div');
    el.className = 'msg' + (mine ? ' me' : '');
    const imgsHtml = imgs.length ? `<div class="msg-imgs n${Math.min(imgs.length, 4)}">${imgs.map((im, i) =>
      `<button type="button" class="msg-img" data-key="${esc(m.key || '')}" data-idx="${i}" aria-label="사진 크게 보기"><img src="${esc(imgSrc(im.url))}" alt="${esc(im.name || ('사진 ' + (i + 1)))}" loading="lazy"></button>`).join('')}</div>` : '';
    const txtHtml = text ? `<div class="msg-txt">${esc(text)}</div>` : '';
    el.innerHTML =
      `<span class="msg-who"><span class="dot" style="background:${esc(m.color || '#ccc')}"></span>${esc(m.name || '게스트')}</span>` +
      `<div class="msg-bub${imgs.length ? ' with-img' : ''}${text ? '' : ' img-only'}">${imgsHtml}${txtHtml}</div>` +
      `<span class="msg-time">${timeStr(m.ts)}</span>`;
    frag.appendChild(el);
  }
  chatListEl.innerHTML = '';
  chatListEl.appendChild(frag);
  updateChatOlderUI();
  if (o.preserveScroll) {
    /* 위에 과거 대화를 붙였을 때 읽던 위치 유지 (점프 방지) */
    setChatScroll(prevT + (chatListEl.scrollHeight - prevH));
  } else if (wasAtBottom) {
    setChatScroll(chatListEl.scrollHeight);
  } else {
    /* 읽던 중 새 메시지가 와도 스크롤 위치 유지 */
    setChatScroll(prevT);
  }
}

const CHAT_OLDER_TRIGGER = 40; /* 이 안으로 들어오면 이전 대화 60개 자동 로딩 */
chatListEl.addEventListener('scroll', () => {
  const top = chatListEl.scrollTop;
  chatStickBottom = chatListEl.scrollHeight - top - chatListEl.clientHeight < 48;
  /* 위로 스크롤한 뒤에만 자동 로딩 (초기 맨 아래 이동·프로그램 스크롤은 무시) */
  if (top < chatLastScrollTop - 1) chatAutoOlderArmed = true;
  chatLastScrollTop = top;
  if (chatAutoOlderArmed && top <= CHAT_OLDER_TRIGGER && !olderExhausted && !loadingOlder) {
    loadOlderMessages();
  }
}, { passive: true });

/* scroll-behavior:smooth 영향을 받지 않고 즉시 스크롤 */
function setChatScroll(top) {
  const prev = chatListEl.style.scrollBehavior;
  chatListEl.style.scrollBehavior = 'auto';
  chatListEl.scrollTop = Math.max(0, top);
  chatLastScrollTop = chatListEl.scrollTop;
  chatListEl.style.scrollBehavior = prev;
}

/* ── 이전 대화 더 보기 (60개씩) ── */
const OLDER_PAGE = 60;

function updateChatOlderUI() {
  const has = messages.length > 0;
  const showLoading = has && loadingOlder;
  const showDone = has && !loadingOlder && olderExhausted;
  let el = chatListEl.querySelector('.chat-older-inline');
  if (!showLoading && !showDone) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    chatListEl.prepend(el);
  }
  el.className = 'chat-older-inline ' + (showLoading ? 'is-loading' : 'is-done');
  el.textContent = showLoading ? '이전 대화 불러오는 중…' : '대화의 시작이에요';
}

async function loadOlderMessages() {
  if (loadingOlder || olderExhausted || !db) return;
  const oldestKey = messages.reduce((a, m) => (m && m.key && (!a || m.key < a)) ? m.key : a, '');
  if (!oldestKey) return;
  loadingOlder = true;
  updateChatOlderUI();
  try {
    const snap = await db.ref('messages').orderByKey().endBefore(oldestKey).limitToLast(OLDER_PAGE).once('value');
    const older = [];
    snap.forEach(ch => {
      const m = ch.val();
      if (m && typeof m === 'object') older.push({ key: ch.key, ...m });
    });
    const have = new Set(messages.map(m => m.key));
    const fresh = older.filter(m => !have.has(m.key));
    if (!fresh.length) {
      olderExhausted = true;
    } else {
      messages = fresh.concat(messages);
      if (older.length < OLDER_PAGE) olderExhausted = true;
      loadingOlder = false;
      renderMessages({ preserveScroll: true });
    }
  } catch (err) {
    console.warn('[chat] 이전 대화 불러오기 실패', err);
  } finally {
    loadingOlder = false;
    updateChatOlderUI();
  }
}

chatListEl.addEventListener('click', e => {
  const btn = e.target.closest('.msg-img');
  if (!btn) return;
  openChatLightbox(btn.dataset.key, Number(btn.dataset.idx || 0));
});

function sendChat(text, images) {
  const imgs = Array.isArray(images) ? images.filter(im => im && im.url) : [];
  const t = String(text || '').trim();
  if ((!t && !imgs.length) || !db || !me.uid) return false;
  const payload = { uid: me.uid, name: me.name, color: me.color, text: t, ts: Date.now() };
  if (imgs.length) payload.images = imgs.map(im => ({ name: im.name || '', url: im.url }));
  if (JSON.stringify(payload).length > CHAT_PAYLOAD_MAX) {
    showChatNote('사진 용량이 너무 커요 · 장수를 줄여서 다시 시도해 주세요');
    return false;
  }
  db.ref('messages').push(payload).catch(err => console.warn('[chat] 전송 실패', err));
  bubbles[me.uid] = { text: chatBubbleText(t, imgs.length), until: Date.now() + 5000 };
  return true;
}

/* ── 사진 첨부 (선택 · 붙여넣기 · 드래그앤드롭) ── */
let pendingChat = [];      /* 보내기 전에 모아 둔 사진 [{name,url}] */
let chatConverting = 0;    /* 압축 중인 사진 수 */
let chatNoteTimer = 0;

function showChatNote(msg) {
  if (!chatNoteEl) return;
  chatNoteEl.textContent = msg;
  chatNoteEl.hidden = false;
  chatAttachEl.hidden = false;
  clearTimeout(chatNoteTimer);
  chatNoteTimer = setTimeout(() => {
    chatNoteEl.hidden = true;
    if (!pendingChat.length && chatConverting === 0) chatAttachEl.hidden = true;
  }, 2800);
}

function renderChatPending() {
  chatThumbsEl.innerHTML = pendingChat.map((im, i) =>
    `<div class="compose-thumb"><img src="${esc(imgSrc(im.url))}" alt=""><button type="button" data-rm="${i}" aria-label="사진 빼기">×</button></div>`
  ).join('') + (chatConverting > 0 ? '<div class="compose-thumb busy" aria-label="사진 줄이는 중"><span>⏳</span></div>' : '');
  chatAttachEl.hidden = !pendingChat.length && chatConverting === 0 && chatNoteEl.hidden;
}

/* 사진 → 긴 변 1200px · JPEG 0.82 압축 Data URL */
async function compressChatImageFile(file) {
  const img = await loadImageFile(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const longSide = Math.max(srcW, srcH) || 1;
  let dim = Math.min(CHAT_IMG_DIM, longSide);
  let q = CHAT_IMG_QUALITY;
  let url = '';
  for (let attempt = 0; attempt < 8; attempt++) {
    const ratio = Math.min(1, dim / longSide);
    const w = Math.max(1, Math.round(srcW * ratio));
    const h = Math.max(1, Math.round(srcH * ratio));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, 0, w, h);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, 0, 0, w, h);
    url = cv.toDataURL('image/jpeg', q);
    while (url.length > CHAT_DATAURL_MAX && q > 0.45) {
      q = Math.round((q - 0.08) * 100) / 100;
      url = cv.toDataURL('image/jpeg', q);
    }
    if (url.length <= CHAT_DATAURL_MAX) break;
    dim = Math.round(dim * 0.8);
  }
  return url;
}

async function addChatFiles(fileList) {
  const files = Array.from(fileList || []).filter(f => f && /^image\//.test(f.type));
  if (!files.length) {
    showChatNote('사진 파일만 첨부할 수 있어요');
    return;
  }
  const room = CHAT_MAX_IMAGES - pendingChat.length - chatConverting;
  if (room <= 0) {
    showChatNote('사진은 한 번에 최대 ' + CHAT_MAX_IMAGES + '장까지 첨부할 수 있어요');
    return;
  }
  const picked = files.slice(0, room);
  if (files.length > room) showChatNote('사진은 최대 ' + CHAT_MAX_IMAGES + '장까지 · ' + picked.length + '장만 추가했어요');
  chatConverting += picked.length;
  renderChatPending();
  for (const f of picked) {
    try {
      const url = await compressChatImageFile(f);
      pendingChat.push({ name: f.name || '', url });
    } catch (err) {
      console.warn('[chat] 사진 변환 실패', f.name, err);
      showChatNote('사진을 읽지 못했어요 · 다른 사진으로 다시 시도해 주세요');
    }
    chatConverting = Math.max(0, chatConverting - 1);
    renderChatPending();
  }
}

chatFilesEl.addEventListener('change', () => {
  const files = Array.from(chatFilesEl.files || []);
  chatFilesEl.value = '';
  addChatFiles(files);
});

/* label(📷)을 키보드로 눌렀을 때도 파일 선택창 열기 */
document.querySelector('.chat-photo-btn').addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chatFilesEl.click(); }
});

chatThumbsEl.addEventListener('click', e => {
  const b = e.target.closest('[data-rm]');
  if (!b) return;
  pendingChat.splice(Number(b.dataset.rm), 1);
  renderChatPending();
});

/* 데스크톱: 클립보드에 복사한 사진 붙여넣기 */
function clipboardImageFiles(cd) {
  const out = [];
  if (!cd) return out;
  if (cd.items && cd.items.length) {
    for (const it of Array.from(cd.items)) {
      if (it.kind === 'file' && /^image\//.test(it.type)) {
        const f = it.getAsFile();
        if (f) out.push(f);
      }
    }
  }
  if (!out.length && cd.files && cd.files.length) {
    for (const f of Array.from(cd.files)) if (/^image\//.test(f.type)) out.push(f);
  }
  return out;
}

chatPanelEl.addEventListener('paste', e => {
  const files = clipboardImageFiles(e.clipboardData);
  if (!files.length) return;
  e.preventDefault();
  addChatFiles(files);
});

/* 데스크톱: 파일 끌어다 놓기 */
function hasDraggedFiles(e) {
  const dt = e.dataTransfer;
  if (!dt) return false;
  return Array.from(dt.types || []).includes('Files');
}
chatPanelEl.addEventListener('dragover', e => {
  if (!hasDraggedFiles(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
  chatPanelEl.classList.add('dragging');
});
chatPanelEl.addEventListener('dragleave', e => {
  if (!e.relatedTarget || !chatPanelEl.contains(e.relatedTarget)) chatPanelEl.classList.remove('dragging');
});
chatPanelEl.addEventListener('drop', e => {
  if (!hasDraggedFiles(e)) return;
  e.preventDefault();
  chatPanelEl.classList.remove('dragging');
  addChatFiles(e.dataTransfer.files);
});

chatForm.addEventListener('submit', e => {
  e.preventDefault();
  if (chatConverting > 0) return;
  const text = chatInput.value.trim();
  if (!text && !pendingChat.length) return;
  const imgs = pendingChat.slice();
  if (!sendChat(text, imgs)) return;
  chatInput.value = '';
  pendingChat = [];
  renderChatPending();
});

promptForm.addEventListener('submit', e => {
  e.preventDefault();
  const text = promptInput.value.trim();
  if (!text) return;
  promptInput.value = '';
  sendChat(text);
});

/* ══════════════════════════════════════════════════════════════
   UI: 보드
   ══════════════════════════════════════════════════════════════ */
document.querySelectorAll('#boardSeg .seg-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    boardCat = btn.dataset.cat;
    document.querySelectorAll('#boardSeg .seg-btn').forEach(b => b.classList.toggle('on', b === btn));
    boardUrl.classList.toggle('hidden', boardCat !== 'link');
    boardText.placeholder = boardCat === 'task' ? '안건이나 할 일을 적어 주세요' : '공유할 자료 내용을 적어 주세요';
    renderBoard();
  });
});

boardForm.addEventListener('submit', e => {
  e.preventDefault();
  const text = boardText.value.trim();
  if (!text) { boardText.focus(); return; }
  const url = boardCat === 'link' ? boardUrl.value.trim() : '';
  if (!db || !me.uid) return;
  db.ref('board').push({
    cat: boardCat, text, url, done: false,
    by: me.name, color: me.color, uid: me.uid, ts: Date.now()
  });
  boardText.value = '';
  boardUrl.value = '';
  boardText.focus();
});

function linkify(text, url) {
  const safeUrl = url && /^https?:\/\//i.test(url) ? url : '';
  let out = esc(text);
  out = out.replace(/(https?:\/\/[^\s<]+)/g, m =>
    `<a href="${m}" target="_blank" rel="noopener noreferrer">${m}</a>`);
  if (safeUrl) {
    out += `<br><a href="${esc(safeUrl)}" target="_blank" rel="noopener noreferrer">🔗 ${esc(safeUrl.replace(/^https?:\/\//, '').slice(0, 60))}</a>`;
  }
  return out;
}

function renderBoard() {
  const items = Object.entries(board || {}).map(([k, v]) => ({ key: k, ...v }))
    .filter(it => (it.cat || 'task') === boardCat)
    .sort((a, b) => {
      const ad = a.cat === 'task' ? (a.done ? 1 : 0) : 0;
      const bd = b.cat === 'task' ? (b.done ? 1 : 0) : 0;
      if (ad !== bd) return ad - bd;
      return (b.ts || 0) - (a.ts || 0);
    });
  if (!items.length) {
    boardListEl.innerHTML = boardCat === 'task'
      ? '<p class="empty">비어 있어요. 회의 안건이나 할 일을 적어 보세요. 📋</p>'
      : '<p class="empty">뮤대리가 찾은 자료를 링크째 붙여 두면 여기에 쌓여요. 🔗</p>';
    return;
  }
  boardListEl.innerHTML = items.map(it => {
    const isTask = (it.cat || 'task') === 'task';
    return `<div class="card ${isTask ? 'task' : 'link'} ${it.done ? 'done' : ''}" data-key="${it.key}">
      ${isTask ? `<button class="chk ${it.done ? 'on' : ''}" data-act="toggle" aria-label="완료">${it.done ? '✓' : ''}</button>` : '<span class="chk" style="border:0;background:none;font-size:13px">🔗</span>'}
      <div class="card-body">
        <div class="card-txt">${linkify(it.text || '', it.url || '')}</div>
        <div class="card-meta">
          <span class="card-by"><span class="dot" style="background:${esc(it.color || '#ccc')}"></span>${esc(it.by || '')}</span>
          <span>·</span><span>${relTime(it.ts)}</span>
        </div>
      </div>
      <button class="del" data-act="del" aria-label="삭제">×</button>
    </div>`;
  }).join('');
}

boardListEl.addEventListener('click', e => {
  const card = e.target.closest('.card');
  if (!card || !db) return;
  const key = card.dataset.key;
  const act = e.target.dataset.act;
  if (act === 'toggle') {
    const cur = board[key] && board[key].done;
    db.ref(`board/${key}/done`).set(!cur);
  } else if (act === 'del') {
    db.ref('board/' + key).remove();
  }
});

/* ══════════════════════════════════════════════════════════════
   UI: 자료함 — 본문 · 이미지 공유
   /archive/{key} = { title, body, images:[{name,url}], by, uid, color, ts }
   url 은 https://… · data:image/… · shared/…(상대 경로) 모두 허용
   ══════════════════════════════════════════════════════════════ */
const MAX_IMG_DIM = 1200;          /* 첨부 이미지는 긴 변 1200px까지 줄여 저장 */
const MAX_DATAURL = 950000;        /* 이미지 한 장의 Data URL 상한 (약 950KB) */
const SEEN_KEY = 'office.archive.seen.v1';

function imgSrc(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  if (/^(https?:\/\/|data:image\/)/i.test(u)) return u;
  return u.replace(/^\.\//, '').replace(/^\/+/, '');
}

function normImages(v) {
  if (!v) return [];
  if (typeof v === 'string') return [{ name: '', url: v }];
  const arr = Array.isArray(v) ? v : (typeof v === 'object' && v.url ? [v] : Object.values(v));
  return arr.filter(Boolean).map(x =>
    typeof x === 'string' ? { name: '', url: x } : { name: x.name || '', url: x.url || '' }
  ).filter(im => !!im.url);
}

/* 뱃지 글자색: 배경이 밝으면 진한 글자 */
function readableInk(hex) {
  const h = String(hex || '').replace('#', '');
  if (h.length !== 6) return '#3B2E26';
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.68 ? '#4A382C' : '#FFFFFF';
}

function authorOf(it) {
  const preset = PRESETS[it.uid] || null;
  const name = String(it.by || (preset && preset.name) || '게스트').trim();
  const color = String(it.color || (preset && preset.color) || '#9BB8DE');
  return { name, color };
}

function archiveItems() {
  return Object.entries(archive || {})
    .map(([key, v]) => ({ key, ...(v || {}) }))
    .sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

function renderArchive() {
  const items = archiveItems();
  archCountEl.textContent = '자료 ' + items.length + '개';
  if (!items.length) {
    archiveListEl.innerHTML = '<p class="empty">아직 자료가 없어요. 위의 <b>➕ 자료 올리기</b>로 본문과 이미지를 올려 보세요. 📁</p>';
    return;
  }
  archiveListEl.innerHTML = items.map(it => {
    const { name, color } = authorOf(it);
    const bodyTxt = String(it.body || '');
    const title = String(it.title || '');
    const images = normImages(it.images);
    const isLong = bodyTxt.length > 200 || bodyTxt.split('\n').length > 5;
    const open = archExpanded.has(it.key);
    return `<div class="arch-card" data-key="${esc(it.key)}" style="border-left-color:${esc(color)}">
      <div class="arch-head">
        <span class="arch-badge" style="background:${esc(color)};color:${readableInk(color)}">${esc(name)}</span>
        <span class="arch-time">${timeStr(it.ts)} · ${relTime(it.ts)}</span>
        <button class="arch-del" data-act="del" aria-label="삭제">×</button>
      </div>
      ${title ? `<div class="arch-title">${esc(title)}</div>` : ''}
      ${bodyTxt ? `<div class="arch-body${isLong && !open ? ' clipped' : ''}">${esc(bodyTxt)}</div>` : ''}
      ${isLong ? `<button class="arch-more" data-act="toggle-body">${open ? '접기 ▲' : '본문 더 보기 ▼'}</button>` : ''}
      ${bodyTxt ? `<div class="arch-tools"><button class="arch-btn" data-act="copy">📋 본문 복사</button></div>` : ''}
      ${images.length ? `<div class="arch-gallery">${images.map((im, i) =>
        `<div class="arch-thumb">
          <button class="thumb-zoom" data-act="zoom" data-idx="${i}" aria-label="이미지 크게 보기"><img src="${esc(imgSrc(im.url))}" alt="${esc(im.name || '')}" loading="lazy"></button>
          <button class="thumb-save" data-act="save" data-idx="${i}" aria-label="이미지 저장" title="저장">⬇️</button>
        </div>`).join('')}</div>` : ''}
    </div>`;
  }).join('');
}

archiveListEl.addEventListener('click', e => {
  const card = e.target.closest('.arch-card');
  const btn = e.target.closest('[data-act]');
  if (!card || !btn) return;
  const key = card.dataset.key;
  const it = archive[key] || {};
  const idx = Number(btn.dataset.idx || 0);
  const act = btn.dataset.act;
  if (act === 'del') {
    if (!db) return;
    db.ref('archive/' + key).remove();
  } else if (act === 'toggle-body') {
    if (archExpanded.has(key)) archExpanded.delete(key); else archExpanded.add(key);
    renderArchive();
  } else if (act === 'copy') {
    copyText(String(it.body || it.title || ''), btn);
  } else if (act === 'zoom') {
    openLightbox(key, idx);
  } else if (act === 'save') {
    const im = normImages(it.images)[idx];
    if (im) saveImage(im.url, im.name);
  }
});

/* ── 클립보드 복사 ─────────────────────────── */
async function writeClipboard(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) { /* 아래 대체 방법으로 */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (err) { return false; }
}

async function copyText(text, btn) {
  const ok = await writeClipboard(text);
  if (!btn) return;
  if (!btn.dataset.label) btn.dataset.label = btn.textContent;
  btn.textContent = ok ? '복사됨!' : '복사 실패';
  btn.classList.toggle('ok', ok);
  clearTimeout(btn._t);
  btn._t = setTimeout(() => {
    btn.textContent = btn.dataset.label;
    btn.classList.remove('ok');
  }, 1600);
}

/* ── 이미지 저장 ──────────────────────────── */
function fileNameFor(name, url) {
  const src = imgSrc(url);
  const raw = String(name || '').trim();
  const m = src.match(/\.(png|jpe?g|webp|gif|avif|svg)(?:\?|#|$)/i);
  let ext = m ? m[1].toLowerCase() : 'jpg';
  if (!m) {
    const d = src.match(/^data:image\/([a-z0-9.+-]+)/i);
    if (d) ext = d[1].toLowerCase().replace('jpeg', 'jpg').replace('svg+xml', 'svg');
  }
  let base = raw.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[\\/:*?"<>|]+/g, '_').trim();
  if (!base) base = '자료이미지';
  return base + '-' + new Date().toISOString().slice(0, 10) + '.' + ext;
}

async function saveImage(url, name) {
  const src = imgSrc(url);
  if (!src) return;
  const fname = fileNameFor(name, url);
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error('fetch ' + res.status);
    const blob = await res.blob();
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href; a.download = fname; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 6000);
  } catch (err) {
    /* fetch가 막히면(다른 사이트 이미지) 새 창으로 열어 저장 */
    const a = document.createElement('a');
    a.href = src; a.download = fname;
    a.target = '_blank'; a.rel = 'noopener noreferrer';
    document.body.appendChild(a); a.click(); a.remove();
  }
}

/* ── 라이트박스 (큰 화면 · 좌우 넘김) ─────── */
function openLightbox(key, idx) {
  const it = archive[key] || {};
  const imgs = normImages(it.images);
  if (!imgs.length) return;
  lightbox.list = imgs;
  lightbox.index = Math.max(0, Math.min(idx, imgs.length - 1));
  lightbox.title = String(it.title || '');
  lightbox.fallbackName = '';
  lbEl.hidden = false;
  drawLightbox();
}

/* 채팅 말풍선 사진 크게 보기 */
function openChatLightbox(key, idx) {
  const m = messages.find(x => x.key === key);
  const imgs = m ? chatImagesOf(m) : [];
  if (!imgs.length) return;
  lightbox.list = imgs;
  lightbox.index = Math.max(0, Math.min(idx, imgs.length - 1));
  lightbox.title = [m.name || '게스트', timeStr(m.ts)].filter(Boolean).join(' · ');
  lightbox.fallbackName = '채팅사진';
  lbEl.hidden = false;
  drawLightbox();
}

function drawLightbox() {
  const im = lightbox.list[lightbox.index];
  if (!im) return;
  lbImgEl.src = imgSrc(im.url);
  lbImgEl.alt = im.name || '이미지 크게 보기';
  lbCounterEl.textContent = (lightbox.index + 1) + ' / ' + lightbox.list.length;
  lbCaptionEl.textContent = [lightbox.title, im.name].filter(Boolean).join(' · ');
  lbPrevEl.disabled = lightbox.index <= 0;
  lbNextEl.disabled = lightbox.index >= lightbox.list.length - 1;
}

function stepLightbox(d) {
  const next = lightbox.index + d;
  if (next < 0 || next >= lightbox.list.length) return;
  lightbox.index = next;
  drawLightbox();
}

function closeLightbox() {
  lbEl.hidden = true;
  lbImgEl.removeAttribute('src');
}

lbPrevEl.addEventListener('click', () => stepLightbox(-1));
lbNextEl.addEventListener('click', () => stepLightbox(1));
$('#lbClose').addEventListener('click', closeLightbox);
lbDlEl.addEventListener('click', () => {
  const im = lightbox.list[lightbox.index];
  if (im) saveImage(im.url, im.name || lightbox.fallbackName);
});
lbEl.addEventListener('click', e => { if (e.target === lbEl) closeLightbox(); });
window.addEventListener('keydown', e => {
  if (lbEl.hidden) return;
  if (e.key === 'Escape') { closeLightbox(); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { stepLightbox(-1); e.preventDefault(); }
  else if (e.key === 'ArrowRight') { stepLightbox(1); e.preventDefault(); }
});

/* ── 올리기 폼 ────────────────────────────── */
function setArchOpen(open) {
  archOpen = open;
  archFormEl.hidden = !open;
  archNewBtn.setAttribute('aria-expanded', String(open));
  archNewBtn.textContent = open ? '✖ 닫기' : '➕ 자료 올리기';
  if (open) archTitleEl.focus();
}
archNewBtn.addEventListener('click', () => setArchOpen(!archOpen));

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('이미지 형식을 읽을 수 없어요'));
      img.src = fr.result;
    };
    fr.onerror = () => reject(new Error('파일을 읽을 수 없어요'));
    fr.readAsDataURL(file);
  });
}

/* 첨부 이미지 → 긴 변 1200px · WebP(미지원 시 JPEG) 압축 Data URL */
async function compressImageFile(file) {
  const img = await loadImageFile(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const ratio = Math.min(1, MAX_IMG_DIM / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * ratio));
  const h = Math.max(1, Math.round(srcH * ratio));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  c.fillStyle = '#FFFFFF';
  c.fillRect(0, 0, w, h);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, 0, 0, w, h);
  let type = 'image/webp';
  let url = '';
  try { url = cv.toDataURL(type, 0.85); } catch (err) { url = ''; }
  if (!/^data:image\/webp/.test(url)) { type = 'image/jpeg'; url = cv.toDataURL(type, 0.82); }
  let q = type === 'image/webp' ? 0.85 : 0.82;
  while (url.length > MAX_DATAURL && q > 0.4) {
    q = Math.round((q - 0.1) * 100) / 100;
    url = cv.toDataURL(type, q);
  }
  return url;
}

function renderPending() {
  archThumbsEl.innerHTML = pendingImages.map((im, i) =>
    `<div class="compose-thumb"><img src="${esc(imgSrc(im.url))}" alt=""><button type="button" data-rm="${i}" aria-label="이미지 빼기">×</button></div>`
  ).join('');
}

archThumbsEl.addEventListener('click', e => {
  const b = e.target.closest('[data-rm]');
  if (!b) return;
  pendingImages.splice(Number(b.dataset.rm), 1);
  renderPending();
});

let converting = 0;
archFilesEl.addEventListener('change', async () => {
  const files = Array.from(archFilesEl.files || []);
  archFilesEl.value = '';
  const picked = files.filter(f => /^image\//.test(f.type));
  if (!picked.length) return;
  converting += picked.length;
  archSubmitEl.disabled = true;
  archSubmitEl.textContent = '이미지 넣는 중… (' + picked.length + ')';
  for (const f of picked) {
    try {
      const url = await compressImageFile(f);
      pendingImages.push({ name: f.name || '', url });
      renderPending();
    } catch (err) {
      console.warn('[archive] 이미지 변환 실패', f.name, err);
    }
    converting = Math.max(0, converting - 1);
    if (converting === 0) {
      archSubmitEl.disabled = false;
      archSubmitEl.textContent = '자료 올리기';
    }
  }
});

function usableImgUrl(u) {
  if (!u) return false;
  if (/^(https?:\/\/|data:image\/)/i.test(u)) return true;
  return /^(\.{0,2}\/)?[\w\uAC00-\uD7A3 ./%_-]+\.(png|jpe?g|webp|gif|avif|svg)(\?[^\s]*)?$/i.test(u);
}

archUrlAddEl.addEventListener('click', () => {
  const raw = archImgUrlEl.value.trim();
  if (!raw) { archImgUrlEl.focus(); return; }
  if (!usableImgUrl(raw)) {
    archImgUrlEl.value = '';
    archImgUrlEl.placeholder = '주소 확인: https://… 또는 shared/파일.png';
    archImgUrlEl.focus();
    return;
  }
  pendingImages.push({ name: raw.split('/').pop().split('?')[0], url: raw });
  archImgUrlEl.value = '';
  archImgUrlEl.placeholder = '이미지 URL https://… 또는 shared/…';
  renderPending();
});
archImgUrlEl.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); archUrlAddEl.click(); }
});

archFormEl.addEventListener('submit', async e => {
  e.preventDefault();
  if (converting > 0) return;
  if (!db || !me.uid) { setNet(false, '연결을 기다리는 중…'); return; }
  const body = archBodyEl.value.replace(/\s+$/, '');
  let title = archTitleEl.value.trim();
  const images = pendingImages.map(im => ({ name: im.name || '', url: im.url }));
  if (!title && !body && !images.length) { archTitleEl.focus(); return; }
  if (!title) {
    const line = (body.split('\n').find(l => l.trim()) || '무제 자료').trim();
    title = line.length > 60 ? line.slice(0, 60) + '…' : line;
  }
  const payload = {
    title, body, images,
    by: me.name, uid: me.uid, color: me.color, ts: Date.now()
  };
  const size = JSON.stringify(payload).length;
  if (size > 7000000) {
    archSubmitEl.textContent = '이미지가 너무 커요 · 몇 장만 골라 주세요';
    setTimeout(() => { archSubmitEl.textContent = '자료 올리기'; }, 2600);
    return;
  }
  archSubmitEl.disabled = true;
  archSubmitEl.textContent = '올리는 중…';
  try {
    await db.ref('archive').push(payload);
    archTitleEl.value = '';
    archBodyEl.value = '';
    archImgUrlEl.value = '';
    pendingImages = [];
    renderPending();
    setArchOpen(false);
  } catch (err) {
    console.error('[archive] 저장 실패', err);
    archSubmitEl.textContent = '저장 실패 · 잠시 뒤 다시';
    setTimeout(() => { archSubmitEl.textContent = '자료 올리기'; }, 2600);
  } finally {
    archSubmitEl.disabled = false;
    if (archSubmitEl.textContent === '올리는 중…') archSubmitEl.textContent = '자료 올리기';
  }
});

/* ── 새 자료 알림 점 ──────────────────────── */
function maxArchiveTs() {
  let m = 0;
  for (const v of Object.values(archive || {})) m = Math.max(m, (v && v.ts) || 0);
  return m;
}
function seenTs() {
  const n = Number(localStorage.getItem(SEEN_KEY) || 0);
  return isFinite(n) ? n : 0;
}
function updateArchiveDot() {
  const panelOn = archPanelEl.classList.contains('on');
  /* 자료함을 보고 있는 동안에 들어온 새 자료는 이미 본 것으로 기록 */
  if (panelOn) {
    try { localStorage.setItem(SEEN_KEY, String(maxArchiveTs())); } catch (err) {}
  }
  archDotEl.hidden = panelOn || maxArchiveTs() <= seenTs();
}
function markArchiveSeen() {
  try { localStorage.setItem(SEEN_KEY, String(maxArchiveTs())); } catch (err) {}
  archDotEl.hidden = true;
}

/* ══════════════════════════════════════════════════════════════
   UI: 접속자
   ══════════════════════════════════════════════════════════════ */
function renderPeople() {
  const rows = [];
  const nowMs = Date.now();
  const isSpecial = kind => kind === 'pickle' || kind === 'muse' || kind === 'jidaeri';
  if (me.uid) rows.push({ uid: me.uid, me: true, name: me.name, role: me.role, color: me.color, kind: me.kind, zone: zoneOf(me.x, me.y).name, status: me.status });
  const directKinds = new Set();
  if (me.uid && isSpecial(me.kind)) directKinds.add(me.kind);
  for (const [uid, u] of Object.entries(users)) {
    if (uid === me.uid) continue;
    if (nowMs - (u.ts || 0) > 120000) continue;
    const kind = u.kind || 'custom';
    if (isSpecial(kind)) directKinds.add(kind);
    rows.push({ uid, me: false, name: u.name || '게스트', role: u.role || '', color: u.color || '#9BB8DE', kind, zone: u.zone || '-', status: u.status || 'work' });
  }
  /* 상주 중인 피클이 · 뮤대리 (직접 조종 중인 사람이 없을 때) */
  for (const kind of RESIDENT_KINDS) {
    if (directKinds.has(kind)) continue;
    const p = PRESETS[kind];
    const rs = residents[kind];
    rows.push({ uid: kind, me: false, resident: true, name: p.name, role: p.role, color: p.color, kind, zone: zoneOf(rs.x, rs.y).name, status: 'work' });
  }
  peopleListEl.innerHTML = rows.map(r => {
    const st = STATUS[r.status] || STATUS.work;
    const badgeCls = r.kind === 'joy' ? 'joy' : r.kind === 'pickle' ? 'pickle' : r.kind === 'jidaeri' ? 'jidaeri' : '';
    const kindIcon = r.kind === 'joy' ? '✨' : r.kind === 'muse' ? '🔍' : r.kind === 'pickle' ? '🩷' : r.kind === 'jidaeri' ? '🎨' : '🎨';
    const chip = r.resident
      ? '<span class="state-chip resident">상주 중</span>'
      : (r.kind === 'pickle' || r.kind === 'muse' || r.kind === 'jidaeri') ? '<span class="state-chip direct">직접 조종 중</span>' : '';
    return `<div class="person${r.resident ? ' resident' : ''}">
      <div class="person-ava" style="background:${esc(r.color)}">${kindIcon}</div>
      <div class="person-main">
        <div class="person-name">${esc(r.name)}${r.me ? ' <span style="font-size:10px;color:#B6A392">(나)</span>' : ''}${chip}
          <span class="badge ${badgeCls}">${esc(r.role || '게스트')}</span></div>
        <div class="person-sub"><span>${st.emoji} ${st.label}</span><span class="person-zone">${esc(r.zone)}</span></div>
      </div>
    </div>`;
  }).join('');
}

/* 탭 */
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t === tab));
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('on', p.id === 'panel-' + tab.dataset.panel));
    if (tab.dataset.panel === 'archive') markArchiveSeen();
    else updateArchiveDot();
  });
});

/* 상태 */
statusSelect.addEventListener('change', () => {
  me.status = statusSelect.value;
  pushMe(true);
  renderPeople();
});

/* ══════════════════════════════════════════════════════════════
   입장 / 캐릭터 선택
   ══════════════════════════════════════════════════════════════ */
function avatarCanvas(kind, color, w, h) {
  const cv = document.createElement('canvas');
  const dpr2 = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = w * dpr2; cv.height = h * dpr2;
  const c = cv.getContext('2d');
  c.setTransform(dpr2, 0, 0, dpr2, 0, 0);
  const s = 0.62;
  c.save();
  c.translate(w / 2, h - 2);
  c.scale(s, s);
  drawAvatarOnly(c, 0, 0, kind, color);
  c.restore();
  return cv;
}

function drawAvatarOnly(c, cx, baseY, kind, color) {
  /* drawActor와 같은 파스텔 친구를 작은 크기로 */
  if (kind === 'pickle') { drawPickleBody(c, cx, baseY, { walk: false, ph: 0, t: 0, seed: 0 }); return; }
  drawChibi(c, cx, baseY, { kind, color, walk: false, ph: 0 });
}

function buildPickerPreviews() {
  document.querySelectorAll('.pick-ava').forEach(el => {
    const kind = el.dataset.ava;
    el.innerHTML = '';
    const cv = avatarCanvas(kind === 'custom' ? 'custom' : kind, kind === 'joy' ? '#EFA396' : kind === 'muse' ? '#8FB6A6' : kind === 'pickle' ? '#F9B4C4' : kind === 'jidaeri' ? '#9BB8DE' : '#9BB8DE', 52, 62);
    el.appendChild(cv);
  });
}

function buildSwatches() {
  const box = $('#swatches');
  box.innerHTML = '';
  PALETTE.forEach(col => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sw' + (col === pendingColor ? ' on' : '');
    b.style.background = col;
    b.dataset.color = col;
    b.addEventListener('click', () => {
      pendingColor = col;
      box.querySelectorAll('.sw').forEach(s => s.classList.toggle('on', s === b));
      refreshPreviewForCustom();
    });
    box.appendChild(b);
  });
}
function refreshPreviewForCustom() {
  const el = document.querySelector('.pick-ava[data-ava="custom"]');
  el.innerHTML = '';
  el.appendChild(avatarCanvas('custom', pendingColor, 52, 62));
}

document.querySelectorAll('.pick').forEach(btn => {
  btn.addEventListener('click', () => {
    pendingPick = btn.dataset.kind;
    document.querySelectorAll('.pick').forEach(b => b.classList.toggle('on', b === btn));
    $('#customRow').classList.toggle('hidden', pendingPick !== 'custom');
    if (pendingPick === 'custom') {
      $('#customName').focus();
      refreshPreviewForCustom();
    }
    updateEnterState();
  });
});
$('#customName').addEventListener('input', updateEnterState);

function updateEnterState() {
  const btn = $('#enterBtn');
  const foot = $('#modalFoot');
  let ok = false, msg = '캐릭터를 선택해 주세요.';
  if (pendingPick === 'joy') { ok = true; msg = '조이 · 크리에이터 · 운영 으로 입장합니다.'; }
  else if (pendingPick === 'muse') { ok = true; msg = '뮤대리 · 정보 탐색 · 공유 & 정리 으로 입장합니다.'; }
  else if (pendingPick === 'pickle') { ok = true; msg = '피클이 · AI 비서 · 일정/콘텐츠 챙김 으로 입장합니다.'; }
  else if (pendingPick === 'jidaeri') { ok = true; msg = '지대리 · 이미지 제작 · 자료 수집 으로 입장합니다.'; }
  else if (pendingPick === 'custom') {
    const n = $('#customName').value.trim();
    ok = n.length > 0;
    msg = ok ? `‘${n}’(으)로 입장합니다.` : '이름을 입력해 주세요.';
  }
  btn.disabled = !ok;
  btn.textContent = profile ? '이 캐릭터로 전환' : '입장하기';
  foot.textContent = msg;
}

$('#enterBtn').addEventListener('click', () => {
  const prof = buildProfile();
  if (!prof) return;
  saveProfile(prof);
  if (me.uid) leaveCurrent();
  joinAs(prof);
  entryModal.hidden = true;
});

function buildProfile() {
  if (pendingPick === 'joy') return { kind:'joy', name:PRESETS.joy.name, role:PRESETS.joy.role, color:PRESETS.joy.color, seat:PRESETS.joy.seat };
  if (pendingPick === 'muse') return { kind:'muse', name:PRESETS.muse.name, role:PRESETS.muse.role, color:PRESETS.muse.color, seat:PRESETS.muse.seat };
  if (pendingPick === 'pickle') return { kind:'pickle', name:PRESETS.pickle.name, role:PRESETS.pickle.role, color:PRESETS.pickle.color, seat:PRESETS.pickle.seat };
  if (pendingPick === 'jidaeri') return { kind:'jidaeri', name:PRESETS.jidaeri.name, role:PRESETS.jidaeri.role, color:PRESETS.jidaeri.color, seat:PRESETS.jidaeri.seat };
  if (pendingPick === 'custom') {
    const n = $('#customName').value.trim();
    if (!n) return null;
    return { kind:'custom', name:n, role:CUSTOM_ROLE.role, color:pendingColor, seat:{ x: 598, y: 466 } };
  }
  return null;
}

function leaveCurrent() {
  if (!db || !me.uid) return;
  const ref = db.ref('users/' + me.uid);
  try { ref.onDisconnect().cancel(); } catch (e) {}
  ref.remove().catch(() => {});
  me.uid = null;
  presenceAttached = false;
}

function joinAs(prof) {
  me.kind = prof.kind;
  me.name = prof.name;
  me.role = prof.role;
  me.color = prof.color;
  me.uid = prof.uid || (prof.kind === 'custom' ? 'u_' + Math.random().toString(36).slice(2, 8) : prof.kind);
  const seat = PRESETS[prof.kind] ? PRESETS[prof.kind].seat : null;
  if (seat && !prof.uid) { me.x = seat.x; me.y = seat.y; }
  else { me.x = prof.seat ? prof.seat.x : 598; me.y = prof.seat ? prof.seat.y : 466; }
  me.tx = me.ty = null;
  me.seed = Math.random() * 10;
  me.status = statusSelect.value || 'work';
  const z = zoneOf(me.x, me.y);
  me.zone = z.key;
  zoneNameEl.textContent = z.name;
  zoneIconEl.textContent = z.icon;
  profile = prof;
  renderPeople();
  if (db) attachPresence();
}

function saveProfile(prof) {
  try { localStorage.setItem('office.profile.v1', JSON.stringify(prof)); } catch (e) {}
}
function loadProfile() {
  try {
    const raw = localStorage.getItem('office.profile.v1');
    const p = raw ? JSON.parse(raw) : null;
    /* 예전에 저장된 사라진 캐릭터(예: 버드)는 무시하고 입장 선택부터 다시 시작 */
    if (p && p.kind && p.kind !== 'custom' && !PRESETS[p.kind]) {
      localStorage.removeItem('office.profile.v1');
      return null;
    }
    return p;
  } catch (e) { return null; }
}

function openEntry() {
  pendingPick = profile ? profile.kind : null;
  pendingColor = profile ? profile.color : PALETTE[1];
  document.querySelectorAll('.pick').forEach(b => b.classList.toggle('on', b.dataset.kind === pendingPick));
  $('#customRow').classList.toggle('hidden', pendingPick !== 'custom');
  $('#customName').value = profile && profile.kind === 'custom' ? profile.name : '';
  buildSwatches();
  buildPickerPreviews();
  updateEnterState();
  entryModal.hidden = false;
}

$('#switchBtn').addEventListener('click', openEntry);

/* ══════════════════════════════════════════════════════════════
   시작
   ══════════════════════════════════════════════════════════════ */
resize();
initFirebase();
requestAnimationFrame(frame);
setNet(false, '연결 중…');

const saved = loadProfile();
const forced = new URLSearchParams(location.search).get('as');
if (forced && PRESETS[forced]) {
  /* 같은 브라우저에서 탭 여러 개로 조이·뮤대리·피클이·지대리를 동시에 볼 때: ?as=joy , ?as=muse , ?as=pickle , ?as=jidaeri */
  const p = PRESETS[forced];
  joinAs({ kind: p.kind, uid: p.kind, name: p.name, role: p.role, color: p.color, seat: p.seat });
  entryModal.hidden = true;
} else if (saved && saved.kind) {
  if (!saved.uid) {
    saved.uid = saved.kind === 'custom' ? 'u_' + Math.random().toString(36).slice(2, 8) : saved.kind;
    saveProfile(saved);
  }
  joinAs(saved);
  entryModal.hidden = true;
} else {
  openEntry();
}

/* 미리보기용: 모달이 열려 있으면 아바타 프리뷰 갱신 */
if (!entryModal.hidden) { buildPickerPreviews(); buildSwatches(); }

})();
