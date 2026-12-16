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
const BOUNDS = { x0: 62, x1: 1138, y0: 152, y1: 742 };

/* 통과할 수 없는 가구 (발끝 좌표 기준) */
const OBSTACLES = [
  { x0: 100, x1: 300, y0: 186, y1: 288 },   /* 조이 책상 */
  { x0: 330, x1: 530, y0: 186, y1: 288 },   /* 뮤대리 책상 */
  { x0: 516, x1: 574, y0: 124, y1: 232 },   /* 책장 */
  { x0: 134, x1: 428, y0: 508, y1: 644 },   /* 소파 */
  { x0: 772, x1: 1048, y0: 498, y1: 640 }   /* 커피바 */
];
const TABLE = { cx: 875, cy: 322, rx: 168, ry: 84 };

const ZONES = [
  { key:'work',    name:'작업실',        icon:'🪑', x0:40,  x1:590,  y0:110, y1:440, tint:'rgba(169,201,232,.13)' },
  { key:'meeting', name:'회의실',        icon:'💬', x0:590, x1:1160, y0:110, y1:440, tint:'rgba(156,195,176,.15)' },
  { key:'lounge',  name:'라운지 & 카페', icon:'☕', x0:40,  x1:1160, y0:440, y1:760, tint:'rgba(242,167,160,.11)' }
];

const STATUS = {
  work:    { emoji:'💻', label:'업무 중' },
  meeting: { emoji:'💬', label:'회의 중' },
  coffee:  { emoji:'☕', label:'커피 타임' },
  away:    { emoji:'🌙', label:'자리 비움' }
};

const PRESETS = {
  joy:  { kind:'joy',  name:'조이',   role:'크리에이터 · 운영',        roleIcon:'✨', color:'#EFA396', seat:{x:200,y:322} },
  muse: { kind:'muse', name:'뮤대리', role:'정보 탐색 · 공유 & 정리',  roleIcon:'🔍', color:'#8FB6A6', seat:{x:430,y:322} },
  pickle: { kind:'pickle', name:'피클이', role:'🩷 AI 비서 · 일정/콘텐츠 챙김', roleIcon:'🩷', color:'#F9B4C4', seat:{x:300,y:352} }
};
const CUSTOM_ROLE = { role:'오피스 메이트', roleIcon:'🎨' };
const PALETTE = ['#EFA396','#8FB6A6','#9BB8DE','#E0B76A','#C3A2D6','#7FBFC4'];

const FONT = `'Pretendard','Apple SD Gothic Neo','Noto Sans KR',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif`;

/* ── 캐릭터 표시 크기 ─────────────────────────────────────────
   CHAR_SCALE : 캐릭터 몸 전체(그림자·디테일 포함)를 발끝 기준으로 확대
   TAG_TOP    : 발끝에서 이름표 아래(머리 위)까지 거리
   uiBoost()  : 화면이 좁아 축소 렌더될 때 이름표·말풍선 글씨를 보정 */
const CHAR_SCALE = 1.5;
const TAG_TOP = 74 * CHAR_SCALE;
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
let board = {};
let boardCat = 'task';
let archive = {};            /* /archive — { title, body, images:[{name,url}], by, uid, color, ts } */
let archOpen = false;
let pendingImages = [];      /* 올리기 전에 모아 둔 이미지 [{name,url}] */
const archExpanded = new Set();   /* 펼쳐 둔 카드 key */
const lightbox = { list: [], index: 0, title: '' };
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
  return { key:'hall', name:'이동 중', icon:'🚶' };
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
   장면 그리기
   ══════════════════════════════════════════════════════════════ */
const P = {
  wall:'#FBF1E2', wallTop:'#F7EADA', wallLine:'#E7D6BE',
  floor:'#F5E6D1', plank:'#EFDCC4', plankLine:'#E9D3B8',
  wood:'#E0C3A1', woodDark:'#CBA780', woodTop:'#EFD8BC', woodEdge:'#D8B893',
  paper:'#FFFDF8', ink:'#54443A', inkSoft:'#8B7565',
  pink:'#F2A7A0', pinkDeep:'#E2776B', sage:'#9CC3B0', sageDeep:'#5F9C82',
  sky:'#A9C9E8', butter:'#F5D98B', leaf:'#8FBF9C', leafDark:'#6EA37D',
  screen:'#43535F', shadow:'rgba(120,96,70,.16)'
};

function drawRoom(c) {
  /* 벽 */
  const g = c.createLinearGradient(0, 0, 0, 110);
  g.addColorStop(0, '#FDF6EA'); g.addColorStop(1, P.wall);
  c.fillStyle = g;
  c.fillRect(0, 0, W, 110);
  c.fillStyle = P.wallLine;
  c.fillRect(0, 106, W, 5);

  /* 벽 장식: 창문 / 시계 / 액자 */
  drawWindow(c, 108, 16, 196, 78);
  drawClock(c, 420, 56);
  drawFrame(c, 540, 26, 56, 44);
  drawWhiteboard(c, 700, 14, 340, 84);

  /* 바닥 */
  c.fillStyle = P.floor;
  c.fillRect(0, 110, W, H - 110);
  c.strokeStyle = P.plankLine; c.lineWidth = 1;
  for (let y = 150; y < H; y += 46) {
    c.globalAlpha = .55;
    c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
  }
  c.globalAlpha = 1;
  /* 바닥 원근 결 */
  c.strokeStyle = 'rgba(214,186,152,.35)';
  for (let x = 0; x < W; x += 96) {
    c.beginPath(); c.moveTo(x, 110); c.lineTo(x, H); c.stroke();
  }

  /* 구역 틴트 + 라벨 */
  for (const z of ZONES) {
    const x = z.x0 + 6, y = z.y0 + 6, w = z.x1 - z.x0 - 12, h = z.y1 - z.y0 - 12;
    if (w <= 0 || h <= 0) continue;
    fillRR(c, x, y, w, h, 26, z.tint, 'rgba(255,255,255,.55)', 2);
    c.font = `700 13px ${FONT}`;
    c.fillStyle = 'rgba(139,117,101,.9)';
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText(z.icon + '  ' + z.name, x + 16, y + 26);
    c.font = `600 9px ${FONT}`;
    c.fillStyle = 'rgba(139,117,101,.55)';
    c.fillText(z.key === 'work' ? 'WORK ZONE' : z.key === 'meeting' ? 'MEETING ROOM' : 'LOUNGE & CAFE', x + 16, y + 40);
  }

  drawWorkZone(c);
  drawMeetingZone(c);
  drawLounge(c);
}

function drawWindow(c, x, y, w, h) {
  if (w <= 0) return;
  fillRR(c, x, y, w, h, 10, '#EAF3FA', '#E3D2B8', 3);
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#CFE6F6'); g.addColorStop(.55, '#EAF5FC'); g.addColorStop(1, '#DCEEF8');
  fillRR(c, x + 5, y + 5, w - 10, h - 10, 7, g);
  /* 구름 */
  c.fillStyle = 'rgba(255,255,255,.85)';
  c.beginPath(); c.ellipse(x + w * .32, y + h * .38, 20, 9, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(x + w * .60, y + h * .62, 26, 10, 0, 0, Math.PI * 2); c.fill();
  /* 창틀 */
  c.strokeStyle = '#F3E3CC'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(x + w / 2, y + 4); c.lineTo(x + w / 2, y + h - 4); c.stroke();
  c.beginPath(); c.moveTo(x + 4, y + h / 2); c.lineTo(x + w - 4, y + h / 2); c.stroke();
  /* 햇살 */
  c.save();
  c.globalAlpha = .18;
  const sg = c.createLinearGradient(x, y + h, x + w * 1.6, y + h + 150);
  sg.addColorStop(0, '#FFF3C4'); sg.addColorStop(1, 'rgba(255,243,196,0)');
  c.fillStyle = sg;
  c.beginPath(); c.moveTo(x + 6, y + h); c.lineTo(x + w - 6, y + h); c.lineTo(x + w + 120, y + h + 190); c.lineTo(x + 60, y + h + 190); c.closePath(); c.fill();
  c.restore();
}

function drawClock(c, cx, cy) {
  c.beginPath(); c.arc(cx, cy, 22, 0, Math.PI * 2);
  c.fillStyle = '#FFFDF8'; c.fill();
  c.strokeStyle = '#E3D2B8'; c.lineWidth = 3.5; c.stroke();
  c.strokeStyle = '#B7A08A'; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - 12); c.stroke();
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 8, cy + 4); c.stroke();
  c.beginPath(); c.arc(cx, cy, 2, 0, Math.PI * 2); c.fillStyle = '#B7A08A'; c.fill();
}

function drawFrame(c, x, y, w, h) {
  fillRR(c, x, y, w, h, 5, '#FFFDF8', '#E3D2B8', 3);
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#F8D9C9'); g.addColorStop(1, '#D8E9DC');
  fillRR(c, x + 4, y + 4, w - 8, h - 8, 3, g);
  c.fillStyle = 'rgba(255,255,255,.7)';
  c.beginPath(); c.arc(x + w * .7, y + h * .35, 6, 0, Math.PI * 2); c.fill();
}

function drawWhiteboard(c, x, y, w, h) {
  /* 화이트보드 (벽면) */
  c.save();
  c.shadowColor = 'rgba(120,96,70,.18)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
  fillRR(c, x, y, w, h, 9, '#FFFFFF', '#DCCBB4', 3);
  c.restore();
  fillRR(c, x + 7, y + 7, w - 14, h - 14, 5, '#FDFEFE', '#E8EDEF', 1.4);

  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.font = `700 11px ${FONT}`;
  c.fillStyle = '#6E8F7D';
  c.fillText('회의실 공유 보드', x + 18, y + 27);
  c.fillStyle = '#E9C36B';
  c.fillRect(x + 18, y + 32, 46, 2.5);

  /* 최근 보드 항목 미리보기 */
  const items = Object.entries(board)
    .map(([k, v]) => ({ k, ...v }))
    .sort((a, b) => (b.ts || 0) - (a.ts || 0))
    .slice(0, 2);
  c.font = `500 10.5px ${FONT}`;
  if (!items.length) {
    c.fillStyle = '#B9C6C1';
    c.fillText('안건 · 공유 자료를 보드에 붙여 보세요', x + 18, y + 50);
  }
  items.forEach((it, i) => {
    const yy = y + 50 + i * 15;
    const isTask = it.cat === 'task';
    c.fillStyle = isTask ? (it.done ? '#B9C6C1' : '#7E8C86') : '#5D8BA8';
    const mark = isTask ? (it.done ? '☑ ' : '☐ ') : '🔗 ';
    c.font = `500 10.5px ${FONT}`;
    const txt = fitText(c, mark + (it.text || it.url || ''), w - 44);
    c.fillText(txt, x + 18, yy);
  });
  /* 마커 트레이 */
  c.fillStyle = '#DCCBB4';
  c.fillRect(x + w * .32, y + h - 3, w * .36, 5);
  ['#E2776B', '#5F9C82', '#5D8BA8'].forEach((col, i) => {
    fillRR(c, x + w * .36 + i * 22, y + h - 8, 16, 6, 3, col);
  });
}

/* ── 작업실 ───────────────────────────────────────────────── */
function drawWorkZone(c) {
  /* 러그 */
  c.save();
  c.globalAlpha = .65;
  c.beginPath(); c.ellipse(315, 350, 250, 92, 0, 0, Math.PI * 2);
  c.fillStyle = '#EAF0F6'; c.fill();
  c.globalAlpha = .5;
  c.beginPath(); c.ellipse(315, 350, 214, 74, 0, 0, Math.PI * 2);
  c.strokeStyle = '#D6E3EC'; c.lineWidth = 3; c.setLineDash([9, 8]); c.stroke();
  c.setLineDash([]);
  c.restore();

  drawDesk(c, 110, 196, 180, '#EFA396', '조이', '크리에이터 · 운영', '✨');
  drawDesk(c, 340, 196, 180, '#8FB6A6', '뮤대리', '정보 탐색 · 공유 & 정리', '🔍');
  drawChair(c, 200, 300, '#EFA396');
  drawChair(c, 430, 300, '#8FB6A6');
  drawPlant(c, 552, 250, 1.0);
  drawPlant(c, 74, 340, 0.78);
  drawShelf(c, 528, 130, 40, 96);
}

function drawDesk(c, x, y, w, accent, name, role, icon) {
  const cx = x + w / 2;
  /* 의자 그림자 */
  c.save();
  c.globalAlpha = .14; c.fillStyle = '#6B5340';
  c.beginPath(); c.ellipse(cx, y + 118, 40, 12, 0, 0, Math.PI * 2); c.fill();
  c.restore();

  /* 모니터 (책상 뒤) */
  const mw = 84, mh = 52;
  fillRR(c, cx - 10, y - 6, 20, 12, 4, '#C9B49C');            /* 스탠드 */
  fillRR(c, cx - mw / 2, y - 62, mw, mh, 7, '#2F3C46', '#243038', 2);
  fillRR(c, cx - mw / 2 + 5, y - 57, mw - 10, mh - 10, 4, P.screen);
  /* 코드 라인 */
  c.strokeStyle = 'rgba(147,205,183,.85)'; c.lineWidth = 2; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(cx - mw / 2 + 12, y - 48 + i * 9);
    c.lineTo(cx - mw / 2 + 12 + (i === 2 ? 22 : 38 + i * 6), y - 48 + i * 9);
    c.stroke();
  }
  c.fillStyle = 'rgba(242,167,160,.9)';
  c.beginPath(); c.arc(cx + mw / 2 - 13, y - 48, 3, 0, Math.PI * 2); c.fill();
  /* 화면 위 작은 반사 */
  c.save(); c.globalAlpha = .12; c.fillStyle = '#fff';
  c.beginPath(); c.moveTo(cx - mw / 2 + 6, y - 57); c.lineTo(cx - mw / 2 + 30, y - 57); c.lineTo(cx - mw / 2 + 6, y - 30); c.closePath(); c.fill();
  c.restore();

  /* 상판 */
  fillRR(c, x, y - 4, w, 50, 9, P.woodTop, P.woodEdge, 2.2);
  /* 앞면 */
  fillRR(c, x + 7, y + 44, w - 14, 42, 6, P.wood, 'rgba(203,167,128,.8)', 1.8);
  c.fillStyle = 'rgba(255,255,255,.35)';
  c.fillRect(x + 14, y + 50, w - 28, 2);

  /* 상판 위 소품: 키보드 · 머그 · 노트 */
  fillRR(c, cx - 30, y + 12, 60, 17, 4, '#F3EDE4', '#DCCBB4', 1.4);
  c.fillStyle = 'rgba(180,160,140,.5)';
  for (let i = 0; i < 5; i++) c.fillRect(cx - 24 + i * 11, y + 17, 6, 2);
  /* 머그 */
  fillRR(c, x + 18, y + 14, 16, 15, 4, accent, 'rgba(255,255,255,.7)', 1.4);
  c.strokeStyle = accent; c.lineWidth = 2.4;
  c.beginPath(); c.arc(x + 35, y + 21, 5, -1.2, 1.2); c.stroke();
  /* 노트 + 연필 */
  c.save(); c.translate(x + w - 44, y + 13); c.rotate(-.08);
  fillRR(c, 0, 0, 26, 20, 3, '#FFFDF8', '#E0D2BE', 1.4);
  c.fillStyle = 'rgba(156,195,176,.75)'; c.fillRect(14, 0, 4, 20);
  fillRR(c, 40, 2, 4, 16, 2, '#E9C36B');
  c.restore();

  /* 명패 */
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.font = `700 12px ${FONT}`;
  c.fillStyle = '#FFFDF8';
  c.fillText(icon + ' ' + name, cx, y + 64);
  c.font = `600 8.5px ${FONT}`;
  c.fillStyle = 'rgba(255,253,248,.82)';
  c.fillText(fitText(c, role, w - 30), cx, y + 77);
}

function drawChair(c, x, y, accent) {
  c.save();
  c.globalAlpha = .13; c.fillStyle = '#6B5340';
  c.beginPath(); c.ellipse(x, y + 26, 24, 8, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  /* 등받이 */
  fillRR(c, x - 20, y - 20, 40, 26, 10, accent, 'rgba(255,255,255,.55)', 1.6);
  /* 좌판 */
  fillRR(c, x - 22, y + 2, 44, 16, 7, accent);
  c.globalAlpha = .35; c.fillStyle = '#fff';
  fillRR(c, x - 18, y + 5, 36, 5, 3, '#fff');
  c.globalAlpha = 1;
  /* 다리 */
  c.strokeStyle = '#B9A08A'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 14, y + 18); c.lineTo(x - 16, y + 26); c.stroke();
  c.beginPath(); c.moveTo(x + 14, y + 18); c.lineTo(x + 16, y + 26); c.stroke();
}

function drawPlant(c, x, y, s) {
  c.save();
  c.translate(x, y); c.scale(s, s);
  c.globalAlpha = .14; c.fillStyle = '#6B5340';
  c.beginPath(); c.ellipse(0, 30, 22, 7, 0, 0, Math.PI * 2); c.fill();
  c.globalAlpha = 1;
  fillRR(c, -16, 8, 32, 26, 7, '#E8C7A8', '#D2AE8C', 1.8);
  c.fillStyle = 'rgba(255,255,255,.35)';
  c.fillRect(-12, 12, 24, 3);
  /* 잎 */
  c.fillStyle = P.leaf;
  const leaves = [[-2,-4,26,13,-.35],[8,-14,22,11,.5],[-12,-16,20,10,-.9],[2,-26,18,9,-.1]];
  for (const [lx, ly, rx, ry, rot] of leaves) {
    c.save(); c.translate(lx, ly); c.rotate(rot);
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  c.fillStyle = P.leafDark;
  c.beginPath(); c.ellipse(4, -8, 12, 7, .3, 0, Math.PI * 2); c.fill();
  c.restore();
}

function drawShelf(c, x, y, w, h) {
  fillRR(c, x, y, w, h, 6, P.wood, P.woodEdge, 1.8);
  c.fillStyle = 'rgba(203,167,128,.75)';
  [y + 32, y + 64].forEach(yy => c.fillRect(x + 3, yy, w - 6, 3));
  const books = ['#EFA396','#9CC3B0','#A9C9E8','#F5D98B','#C3A2D6'];
  books.forEach((col, i) => {
    c.fillStyle = col;
    const bx = x + 6 + (i % 3) * 10, by = y + (i < 3 ? 8 : 40);
    c.fillRect(bx, by, 7, 22);
  });
  fillRR(c, x + 6, y + 72, w - 12, 18, 4, '#FFFDF8', '#E0D2BE', 1.2);
}

/* ── 회의실 ───────────────────────────────────────────────── */
function drawMeetingZone(c) {
  /* 러그 */
  c.save(); c.globalAlpha = .55;
  c.beginPath(); c.ellipse(875, 320, 250, 118, 0, 0, Math.PI * 2);
  c.fillStyle = '#E7F1EA'; c.fill();
  c.restore();

  /* 의자 (뒤쪽 3, 앞쪽 3) */
  drawerChairSimple(c, 790, 218); drawerChairSimple(c, 875, 208); drawerChairSimple(c, 960, 218);
  drawerChairSimple(c, 780, 424); drawerChairSimple(c, 875, 436); drawerChairSimple(c, 966, 424);

  /* 회의 테이블 */
  c.save();
  c.globalAlpha = .16; c.fillStyle = '#6B5340';
  c.beginPath(); c.ellipse(875, 348, 160, 74, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  c.beginPath(); c.ellipse(875, 322, 158, 74, 0, 0, Math.PI * 2);
  c.fillStyle = '#EAD2B4'; c.fill();
  c.strokeStyle = P.woodEdge; c.lineWidth = 2.4; c.stroke();
  c.beginPath(); c.ellipse(875, 318, 148, 66, 0, 0, Math.PI * 2);
  c.fillStyle = '#F6E7D2'; c.fill();
  c.strokeStyle = 'rgba(216,184,147,.8)'; c.lineWidth = 1.4; c.stroke();

  /* 테이블 위: 노트북 · 서류 · 컵들 */
  fillRR(c, 808, 288, 52, 30, 5, '#F3EDE4', '#DCCBB4', 1.4);
  fillRR(c, 814, 292, 40, 18, 3, P.screen);
  c.fillStyle = 'rgba(147,205,183,.75)';
  for (let i = 0; i < 2; i++) c.fillRect(819, 297 + i * 6, 22 - i * 6, 2);
  /* 서류 */
  c.save(); c.translate(895, 296); c.rotate(-.06);
  fillRR(c, 0, 0, 46, 30, 3, '#FFFDF8', '#E4D6C2', 1.3);
  c.fillStyle = 'rgba(160,180,196,.55)';
  for (let i = 0; i < 4; i++) c.fillRect(6, 7 + i * 5, 32 - (i === 3 ? 12 : 0), 2);
  c.restore();
  /* 컵 */
  [[812, 330], [930, 322], [866, 344]].forEach(([cx, cy], i) => {
    fillRR(c, cx, cy, 13, 12, 4, i === 1 ? '#F2A7A0' : '#9CC3B0', 'rgba(255,255,255,.6)', 1.2);
  });
  /* 화분 (테이블 가운데) */
  fillRR(c, 860, 302, 18, 14, 4, '#E8C7A8', '#D2AE8C', 1.2);
  c.fillStyle = P.leaf;
  c.beginPath(); c.ellipse(866, 296, 11, 7, -.3, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(874, 294, 9, 6, .5, 0, Math.PI * 2); c.fill();

  /* 스탠드 조명 */
  c.strokeStyle = '#C9B49C'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(1080, 300); c.lineTo(1080, 236); c.lineTo(1058, 226); c.stroke();
  c.beginPath(); c.moveTo(1058, 226); c.lineTo(1044, 240); c.lineTo(1072, 246); c.closePath();
  c.fillStyle = '#F5D98B'; c.fill();
  c.save(); c.globalAlpha = .3;
  c.beginPath(); c.moveTo(1046, 242); c.lineTo(1074, 248); c.lineTo(1100, 300); c.lineTo(1020, 300); c.closePath();
  c.fillStyle = '#FFF0BD'; c.fill(); c.restore();
  drawPlant(c, 1108, 380, .95);
}

function drawerChairSimple(c, x, y) {
  c.save();
  c.globalAlpha = .12; c.fillStyle = '#6B5340';
  c.beginPath(); c.ellipse(x, y + 22, 20, 7, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  fillRR(c, x - 17, y - 18, 34, 22, 9, '#BFCFC6', 'rgba(255,255,255,.5)', 1.4);
  fillRR(c, x - 19, y + 0, 38, 15, 6, '#AFC3B9');
  c.fillStyle = 'rgba(255,255,255,.4)';
  fillRR(c, x - 14, y + 3, 28, 4, 2, 'rgba(255,255,255,.5)');
}

/* ── 라운지 ───────────────────────────────────────────────── */
function drawLounge(c) {
  /* 러그 */
  c.save();
  c.beginPath(); c.ellipse(620, 636, 236, 88, 0, 0, Math.PI * 2);
  c.fillStyle = '#FBE3DE'; c.fill();
  c.beginPath(); c.ellipse(620, 636, 200, 70, 0, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; c.setLineDash([10, 9]); c.stroke();
  c.setLineDash([]); c.restore();

  /* 소파 */
  drawSofa(c, 150, 520, 260);

  /* 커피바 */
  drawCoffeeBar(c, 780, 512, 260);

  /* 간식 테이블 */
  drawSnackTable(c, 470, 690);

  /* 화분 · 조명 */
  drawPlant(c, 1104, 640, 1.0);
  drawPlant(c, 74, 700, .82);
  c.save(); c.globalAlpha = .12; c.fillStyle = '#6B5340';
  c.beginPath(); c.ellipse(910, 640, 120, 16, 0, 0, Math.PI * 2); c.fill(); c.restore();
}

function drawSofa(c, x, y, w) {
  c.save();
  c.globalAlpha = .14; c.fillStyle = '#6B5340';
  c.beginPath(); c.ellipse(x + w / 2, y + 118, w / 2 - 10, 16, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  /* 등받이 */
  fillRR(c, x, y, w, 56, 18, '#9CC3B0', 'rgba(255,255,255,.45)', 2);
  /* 팔걸이 */
  fillRR(c, x - 8, y + 26, 36, 62, 14, '#8FB6A6');
  fillRR(c, x + w - 28, y + 26, 36, 62, 14, '#8FB6A6');
  /* 쿠션 */
  fillRR(c, x + 22, y + 40, w - 44, 34, 12, '#A9CBB9');
  fillRR(c, x + 30, y + 12, 54, 34, 10, '#F5D98B');
  fillRR(c, x + w - 88, y + 12, 54, 34, 10, '#EFA396');
  /* 좌판 */
  fillRR(c, x + 16, y + 62, w - 32, 34, 13, '#B4D3C3');
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(x + w / 2, y + 66); c.lineTo(x + w / 2, y + 92); c.stroke();
  /* 다리 */
  c.fillStyle = '#C9A882';
  fillRR(c, x + 14, y + 94, 12, 12, 3, '#C9A882');
  fillRR(c, x + w - 26, y + 94, 12, 12, 3, '#C9A882');
  /* 쿠션 위 담요 */
  fillRR(c, x + w - 60, y + 66, 44, 12, 5, '#E9D8F0');
}

function drawCoffeeBar(c, x, y, w) {
  /* 카운터 */
  c.save();
  c.globalAlpha = .14; c.fillStyle = '#6B5340';
  c.beginPath(); c.ellipse(x + w / 2, y + 132, w / 2 - 14, 14, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  fillRR(c, x, y + 46, w, 74, 10, '#E6C6A5', P.woodEdge, 2);
  fillRR(c, x, y + 38, w, 16, 8, '#F6E7D2', P.woodEdge, 2);
  c.fillStyle = 'rgba(255,255,255,.4)';
  c.fillRect(x + 18, y + 60, w - 36, 3);
  /* 수납 손잡이 */
  c.fillStyle = 'rgba(201,168,130,.85)';
  c.fillRect(x + 34, y + 82, 26, 4);
  c.fillRect(x + w - 60, y + 82, 26, 4);

  /* 커피 머신 */
  fillRR(c, x + 26, y - 12, 68, 52, 8, '#5C6B73', '#4A565D', 2);
  fillRR(c, x + 34, y - 4, 52, 18, 4, '#8C9AA2');
  c.fillStyle = '#EAF2F6'; c.font = `700 8px ${FONT}`; c.textAlign = 'left';
  c.fillText('☕', x + 40, y + 9);
  fillRR(c, x + 44, y + 16, 14, 16, 3, '#3E4A52');
  /* 컵 */
  fillRR(c, x + 62, y + 22, 14, 10, 3, '#FFFDF8', '#DCCBB4', 1.2);
  /* 김이 모락 */
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.8; c.lineCap = 'round';
  [-6, 2, 10].forEach((dx, i) => {
    c.beginPath();
    c.moveTo(x + 68 + dx, y + 18);
    c.quadraticCurveTo(x + 72 + dx, y + 11, x + 66 + dx, y + 4);
    c.stroke();
  });

  /* 진열대 + 컵 */
  fillRR(c, x + 118, y - 8, 116, 6, 3, '#DCC0A0');
  for (let i = 0; i < 4; i++) {
    fillRR(c, x + 126 + i * 26, y - 24, 15, 16, 4, i % 2 ? '#EFA396' : '#FFFDF8', 'rgba(216,184,147,.8)', 1.2);
  }
  /* 도넛 접시 */
  c.beginPath(); c.ellipse(x + 200, y + 32, 26, 10, 0, 0, Math.PI * 2); c.fillStyle = '#FFFDF8'; c.fill();
  c.strokeStyle = '#E4D6C2'; c.lineWidth = 1.4; c.stroke();
  c.fillStyle = '#F2C8A0';
  c.beginPath(); c.arc(x + 192, y + 28, 7, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#EFA396';
  c.beginPath(); c.arc(x + 208, y + 30, 6, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#FFFDF8';
  c.beginPath(); c.arc(x + 192, y + 28, 2.2, 0, Math.PI * 2); c.fill();

  /* 매달린 조명 */
  [-40, 60, 160].forEach(dx => {
    const lx = x + w / 2 + dx - 60;
    const ly = y - 104;
    c.strokeStyle = '#C9B49C'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(lx, ly - 26); c.lineTo(lx, ly); c.stroke();
    c.fillStyle = '#F5D98B';
    c.beginPath(); c.moveTo(lx - 14, ly); c.lineTo(lx + 14, ly); c.lineTo(lx + 9, ly + 14); c.lineTo(lx - 9, ly + 14); c.closePath(); c.fill();
    c.save(); c.globalAlpha = .22;
    c.beginPath(); c.moveTo(lx - 12, ly + 14); c.lineTo(lx + 12, ly + 14); c.lineTo(lx + 30, ly + 52); c.lineTo(lx - 30, ly + 52); c.closePath();
    c.fillStyle = '#FFF3C4'; c.fill(); c.restore();
  });
}

function drawSnackTable(c, x, y) {
  c.save(); c.globalAlpha = .13; c.fillStyle = '#6B5340';
  c.beginPath(); c.ellipse(x, y + 34, 52, 12, 0, 0, Math.PI * 2); c.fill(); c.restore();
  c.beginPath(); c.ellipse(x, y, 46, 20, 0, 0, Math.PI * 2);
  c.fillStyle = '#F6E7D2'; c.fill(); c.strokeStyle = P.woodEdge; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#C9A882';
  fillRR(c, x - 5, y + 16, 10, 18, 3, '#C9A882');
  c.beginPath(); c.ellipse(x, y + 34, 22, 6, 0, 0, Math.PI * 2); c.fill();
  /* 접시 · 과일 */
  c.beginPath(); c.ellipse(x - 12, y - 6, 18, 9, 0, 0, Math.PI * 2);
  c.fillStyle = '#FFFDF8'; c.fill(); c.strokeStyle = '#E4D6C2'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#EFA396'; c.beginPath(); c.arc(x - 18, y - 8, 5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#F5D98B'; c.beginPath(); c.arc(x - 8, y - 7, 4.5, 0, Math.PI * 2); c.fill();
  /* 머그 */
  fillRR(c, x + 16, y - 12, 13, 12, 4, '#9CC3B0', 'rgba(255,255,255,.5)', 1.2);
}

/* ══════════════════════════════════════════════════════════════
   캐릭터
   ══════════════════════════════════════════════════════════════ */
function drawActor(c, o) {
  if (o.kind === 'pickle') { drawPickleActor(c, o); return; }
  const { x, y, kind, color, t } = o;
  const walk = !!o.walking;
  const ph = o.phase || 0;
  const bob = walk ? Math.abs(Math.sin(ph)) * 2.2 - 1.1 : Math.sin(t * 1.6 + (o.seed || 0)) * 0.7;
  const by = y + bob;
  const skin = '#F7DDC8';
  const skinShade = '#EBC7AE';
  const hair = kind === 'joy' ? '#5A4032' : kind === 'muse' ? '#4A3B33' : '#6B5240';
  const trouser = '#6E5B4C';

  /* 발끝(y)을 기준으로 몸 전체를 확대 */
  c.save();
  c.translate(x, y);
  c.scale(CHAR_SCALE, CHAR_SCALE);
  c.translate(-x, -y);

  /* 그림자 */
  c.save();
  c.globalAlpha = .18; c.fillStyle = '#5B4636';
  c.beginPath(); c.ellipse(x, y + 1, 15, 5.5, 0, 0, Math.PI * 2); c.fill();
  c.restore();

  const swing = walk ? Math.sin(ph) * 5.5 : 0;

  /* 다리 */
  c.fillStyle = trouser;
  fillRR(c, x - 8.5 + swing * .45, by - 21, 7.5, 21, 3.6, trouser);
  fillRR(c, x + 1 - swing * .45, by - 21, 7.5, 21, 3.6, trouser);
  /* 신발 */
  c.fillStyle = '#4C3B31';
  fillRR(c, x - 9.5 + swing * .45, by - 4, 9.5, 5, 2.4, '#4C3B31');
  fillRR(c, x + 0.5 - swing * .45, by - 4, 9.5, 5, 2.4, '#4C3B31');

  /* 몸통 */
  fillRR(c, x - 12.5, by - 45, 25, 27, 10, color);
  /* 옷깃/벨트 */
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.beginPath(); c.moveTo(x - 4, by - 45); c.lineTo(x + 4, by - 45); c.lineTo(x, by - 37); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,.06)';
  fillRR(c, x - 12.5, by - 25, 25, 4, 2, 'rgba(0,0,0,.06)');

  /* 팔 */
  c.fillStyle = color;
  fillRR(c, x - 18 + swing * .3, by - 43, 7, 20, 3.5, color);
  fillRR(c, x + 11 - swing * .3, by - 43, 7, 20, 3.5, color);
  /* 손 */
  c.fillStyle = skin;
  c.beginPath(); c.arc(x - 14.5 + swing * .3, by - 22, 3.4, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 14.5 - swing * .3, by - 22, 3.4, 0, Math.PI * 2); c.fill();

  /* 머리 */
  const hy = by - 58;
  /* 긴 머리 뒤 (조이) */
  if (kind === 'joy') {
    c.fillStyle = hair;
    fillRR(c, x - 14.5, hy - 12, 29, 30, 12, hair);
  }
  c.beginPath(); c.arc(x, hy, 12.6, 0, Math.PI * 2);
  c.fillStyle = skin; c.fill();
  /* 볼 */
  c.fillStyle = 'rgba(242,167,160,.45)';
  c.beginPath(); c.arc(x - 7.5, hy + 4, 2.6, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 7.5, hy + 4, 2.6, 0, Math.PI * 2); c.fill();

  /* 머리카락 */
  c.fillStyle = hair;
  if (kind === 'joy') {
    /* 앞머리 + 옆머리 */
    c.beginPath();
    c.arc(x, hy - 1.5, 12.9, Math.PI * 1.02, Math.PI * 2.02);
    c.lineTo(x + 12.4, hy + 3);
    c.quadraticCurveTo(x + 7, hy - 5, x, hy - 4);
    c.quadraticCurveTo(x - 7, hy - 5, x - 12.4, hy + 3);
    c.closePath(); c.fill();
    fillRR(c, x - 14, hy - 8, 5, 18, 2.5, hair);
    fillRR(c, x + 9, hy - 8, 5, 18, 2.5, hair);
    /* 머리핀 */
    c.fillStyle = P.pink;
    c.beginPath(); c.arc(x + 8.6, hy - 9, 2.8, 0, Math.PI * 2); c.fill();
  } else if (kind === 'muse') {
    /* 단정한 짧은 머리 */
    c.beginPath();
    c.arc(x, hy - 1, 12.9, Math.PI * .98, Math.PI * 2.06);
    c.quadraticCurveTo(x + 4, hy - 3, x, hy - 5.5);
    c.quadraticCurveTo(x - 6, hy - 5, x - 12.4, hy + 2);
    c.closePath(); c.fill();
    /* 삐죽 머리 */
    c.beginPath(); c.ellipse(x - 3, hy - 12.2, 6, 3.4, -.5, 0, Math.PI * 2); c.fill();
  } else {
    c.beginPath();
    c.arc(x, hy - 1, 12.9, Math.PI, Math.PI * 2);
    c.closePath(); c.fill();
  }

  /* 눈 */
  c.fillStyle = '#3E2E25';
  c.beginPath(); c.arc(x - 4.4, hy + 0.6, 1.5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 4.4, hy + 0.6, 1.5, 0, Math.PI * 2); c.fill();
  /* 입 */
  c.strokeStyle = '#C98A78'; c.lineWidth = 1.3; c.lineCap = 'round';
  c.beginPath(); c.arc(x, hy + 4.2, 3, .25, Math.PI - .25); c.stroke();

  /* 뮤대리 안경 */
  if (kind === 'muse') {
    c.strokeStyle = 'rgba(74,59,51,.85)'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(x - 4.6, hy + 0.8, 4.2, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(x + 4.6, hy + 0.8, 4.2, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(x - .6, hy + .8); c.lineTo(x + .6, hy + .8); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.beginPath(); c.arc(x - 5.6, hy - .4, 1.5, 0, Math.PI * 2); c.fill();
  }
  /* 뮤대리 노트 */
  if (kind === 'muse') {
    c.save();
    c.translate(x + 12, by - 34); c.rotate(.12);
    fillRR(c, 0, 0, 13, 16, 2.5, '#FFFDF8', '#C9B49C', 1.2);
    c.strokeStyle = 'rgba(156,195,176,.9)'; c.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(2.5, 4.5 + i * 3.6); c.lineTo(10.5, 4.5 + i * 3.6); c.stroke(); }
    c.restore();
  }
  /* 조이 커피잔 (업무 중) */
  if (kind === 'joy') {
    c.save();
    c.translate(x - 19, by - 30);
    fillRR(c, 0, 0, 9, 9, 2.5, '#FFFDF8', '#DCCBB4', 1.1);
    c.fillStyle = 'rgba(242,167,160,.55)'; c.fillRect(1.4, 1.4, 6.2, 2.6);
    c.restore();
  }

  /* 상태 이모지 */
  if (o.statusEmoji) {
    c.font = `13px ${FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(o.statusEmoji, x + 19, hy - 12);
  }
  c.restore();

  /* 이름표 */
  drawNameTag(c, x, by - TAG_TOP + (o.tagShift || 0), o);
}

/* ── 피클이: 연분홍 ㅊ 모양 몸체 ──────────────────────────── */
function star4(c, cx, cy, r, alpha) {
  if (alpha <= .02) return;
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = '#FFF4B8';
  c.strokeStyle = '#F1D77E'; c.lineWidth = 1;
  c.beginPath();
  c.moveTo(cx, cy - r);
  c.quadraticCurveTo(cx + r * .16, cy - r * .16, cx + r, cy);
  c.quadraticCurveTo(cx + r * .16, cy + r * .16, cx, cy + r);
  c.quadraticCurveTo(cx - r * .16, cy + r * .16, cx - r, cy);
  c.quadraticCurveTo(cx - r * .16, cy - r * .16, cx, cy - r);
  c.closePath(); c.fill(); c.stroke();
  c.restore();
}

function drawPickleBody(c, x, by, o) {
  o = o || {};
  const walk = !!o.walk;
  const ph = o.ph || 0;
  const t = o.t || 0;
  const seed = o.seed || 0;
  const FILL_TOP = '#FFB8C9', FILL_BOT = '#F9B4C4', EDGE = '#E0899D';
  const swing = walk ? Math.sin(ph) * 3.4 : 0;

  /* ㅊ 다리 (두 갈래) */
  const legTopY = by - 34;
  const legLx = x - 15 + swing * .5, legLy = by - 4 - (walk ? Math.max(0, Math.sin(ph)) * 1.6 : 0);
  const legRx = x + 15 - swing * .5, legRy = by - 4 - (walk ? Math.max(0, -Math.sin(ph)) * 1.6 : 0);
  c.lineCap = 'round';
  c.strokeStyle = EDGE; c.lineWidth = 12.4;
  c.beginPath(); c.moveTo(x - 5, legTopY); c.lineTo(legLx, legLy); c.stroke();
  c.beginPath(); c.moveTo(x + 5, legTopY); c.lineTo(legRx, legRy); c.stroke();
  c.strokeStyle = FILL_BOT; c.lineWidth = 8;
  c.beginPath(); c.moveTo(x - 5, legTopY); c.lineTo(legLx, legLy); c.stroke();
  c.beginPath(); c.moveTo(x + 5, legTopY); c.lineTo(legRx, legRy); c.stroke();

  /* ㅊ 위 획 */
  c.save();
  c.translate(x, by - 48); c.rotate(-.06);
  fillRR(c, -5.5, -18, 11, 21, 5.5, FILL_TOP, EDGE, 2.2);
  c.restore();

  /* ㅊ 가로 몸통 */
  const grad = c.createLinearGradient(0, by - 52, 0, by - 29);
  grad.addColorStop(0, FILL_TOP); grad.addColorStop(1, FILL_BOT);
  fillRR(c, x - 24, by - 52, 48, 23, 11.5, grad, EDGE, 2.4);
  c.save();
  c.globalAlpha = .5; c.fillStyle = '#FFFFFF';
  rr(c, x - 17, by - 48.5, 15, 4, 2); c.fill();
  c.restore();

  /* 반짝이는 두 눈 */
  const ey = by - 42.5;
  [-8.4, 8.4].forEach(dx => {
    c.fillStyle = '#4B2E3A';
    c.beginPath(); c.ellipse(x + dx, ey, 3.5, 4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(x + dx - 1.2, ey - 1.4, 1.45, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x + dx + 1.2, ey + 1.3, .8, 0, Math.PI * 2); c.fill();
  });
  /* 볼 · 입 */
  c.fillStyle = 'rgba(232,106,138,.5)';
  c.beginPath(); c.arc(x - 16, by - 37, 3, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 16, by - 37, 3, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#A64962'; c.lineWidth = 1.7; c.lineCap = 'round';
  c.beginPath(); c.arc(x, by - 39, 3.2, .25, Math.PI - .25); c.stroke();

  /* 반짝이 별 */
  const tw1 = .45 + .45 * Math.sin(t * 2.6 + seed);
  const tw2 = .45 + .45 * Math.sin(t * 2.1 + seed + 2.2);
  star4(c, x + 25, by - 54, 5.2, Math.max(0, tw1));
  star4(c, x - 27, by - 44, 3.6, Math.max(0, tw2));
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
  c.globalAlpha = .18; c.fillStyle = '#5B4636';
  c.beginPath(); c.ellipse(x, y + 1, 16, 5.5, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  drawPickleBody(c, x, by, { walk, ph, t, seed: o.seed || 0 });
  if (o.statusEmoji) {
    c.font = `13px ${FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(o.statusEmoji, x + 27, by - 58);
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
  c.shadowColor = 'rgba(120,96,70,.22)'; c.shadowBlur = 8 * k; c.shadowOffsetY = 2.5 * k;
  fillRR(c, tx, y, w, tagH, 9 * k, isMe ? 'rgba(255,253,248,.98)' : 'rgba(255,255,255,.96)',
    isMe ? P.pinkDeep : 'rgba(216,196,172,.95)', (isMe ? 2 : 1.4) * k);
  c.restore();

  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.font = `700 ${nameFont}px ${FONT}`;
  c.fillStyle = P.ink;
  c.fillText(nameTxt, tx + w / 2, y + 17 * k);
  c.font = `600 ${roleFont}px ${FONT}`;
  c.fillStyle = o.kind === 'joy' ? '#B85F53' : o.kind === 'muse' ? '#4B7E68' : o.kind === 'pickle' ? '#B85F7A' : '#8A6C2F';
  c.fillText(roleTxt, tx + w / 2, y + 31 * k);

  /* 꼬리 */
  const tcx = clamp(x, tx + 11 * k, tx + w - 11 * k);
  c.beginPath();
  c.moveTo(tcx - 4.6 * k, bottomY - .5); c.lineTo(tcx + 4.6 * k, bottomY - .5); c.lineTo(tcx, bottomY + 5.6 * k);
  c.closePath();
  c.fillStyle = isMe ? 'rgba(255,253,248,.98)' : 'rgba(255,255,255,.96)';
  c.fill();
}

function drawBubble(c, x, bottomY, text, color) {
  const k = uiBoost();
  const fs = 13.5 * k, lh = 18 * k, padX = 11 * k;
  c.font = `600 ${fs}px ${FONT}`;
  const maxW = 214 * k;
  const lines = wrapText(c, text, maxW - padX * 2);
  let tw = 0;
  for (const l of lines) tw = Math.max(tw, c.measureText(l).width);
  const w = Math.max(48 * k, Math.min(maxW, tw + padX * 2));
  const h = lines.length * lh + 14 * k;
  const bx = clamp(x - w / 2, 8, Math.max(8, W - w - 8));
  const by = bottomY - h;

  c.save();
  c.shadowColor = 'rgba(120,96,70,.24)'; c.shadowBlur = 12 * k; c.shadowOffsetY = 4 * k;
  fillRR(c, bx, by, w, h, 13 * k, '#FFFFFF', color || 'rgba(216,196,172,.9)', 2 * k);
  c.restore();
  /* 꼬리 */
  const tailX = clamp(x, bx + 16 * k, bx + w - 16 * k);
  c.beginPath();
  c.moveTo(tailX - 6 * k, by + h - 1); c.lineTo(tailX + 6 * k, by + h - 1); c.lineTo(tailX, by + h + 8 * k);
  c.closePath();
  c.fillStyle = '#FFFFFF'; c.fill();
  c.strokeStyle = color || 'rgba(216,196,172,.9)'; c.lineWidth = 2 * k;
  c.beginPath(); c.moveTo(tailX - 6 * k, by + h - 1); c.lineTo(tailX, by + h + 8 * k); c.lineTo(tailX + 6 * k, by + h - 1); c.stroke();
  c.fillStyle = '#FFFFFF';
  c.fillRect(tailX - 5.5 * k, by + h - 2, 11 * k, 2);

  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = P.ink;
  c.font = `600 ${fs}px ${FONT}`;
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
  bgCtx.fillStyle = '#EFE0CB';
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
      const bCol = a.isMe ? P.pinkDeep : a.kind === 'pickle' ? '#E0899D' : a.kind === 'muse' ? 'rgba(95,156,130,.85)' : 'rgba(216,196,172,.9)';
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
   상주 모드 (피클이 · 뮤대리) — 직접 접속자가 없을 때 알아서 돌아다님
   ══════════════════════════════════════════════════════════════ */
const RESIDENT_KINDS = ['muse', 'pickle'];

/* 상주 캐릭터가 자주 들르는 자리 (가구와 겹치지 않는 빈 공간) */
const RESIDENT_SPOTS = {
  pickle: [
    { x: 322, y: 392 },   /* 작업실 · 조이 책상 옆 */
    { x: 392, y: 366 },   /* 작업실 · 책상 앞 */
    { x: 640, y: 262 },   /* 회의실 · 테이블 왼쪽 */
    { x: 876, y: 430 },   /* 회의실 · 테이블 앞 */
    { x: 876, y: 676 },   /* 라운지 · 커피바 앞 */
    { x: 610, y: 596 }    /* 라운지 · 가운데 */
  ],
  muse: [
    { x: 494, y: 344 },   /* 작업실 · 뮤대리 책상 옆 */
    { x: 350, y: 364 },   /* 작업실 · 조이 책상 앞쪽 */
    { x: 1070, y: 290 },  /* 회의실 · 테이블 오른쪽 */
    { x: 876, y: 430 },   /* 회의실 · 테이블 앞 */
    { x: 876, y: 676 },   /* 라운지 · 커피바 앞 */
    { x: 330, y: 678 }    /* 라운지 · 소파 앞 */
  ]
};

const RESIDENT_LINES = {
  pickle: {
    general: [
      '조이님 오늘도 화이팅이에요! ✨',
      '뮤대리님 리서치 자료 최고! 🔍',
      '커피 한 잔 챙겨 드릴까요? ☕',
      '회의실 보드 정리 도와드릴게요! 📋',
      '일정 챙겨 드릴게요, 오늘도 화이팅! 🩷',
      '블로그·쇼츠도 차근차근 함께해요 ✨'
    ],
    work: ['조이님 오늘도 화이팅이에요! ✨', '작업실 분위기 최고예요! 🩷', '필요한 거 있으면 불러 주세요! 🩷'],
    meeting: ['회의실 보드 정리 도와드릴게요! 📋', '오늘 안건은 뭐가 있을까요? 💡'],
    lounge: ['커피 한 잔 챙겨 드릴까요? ☕', '잠깐 쉬어 가도 좋아요! ☕🩷']
  },
  muse: {
    general: [
      '새 자료 찾아서 보드에 정리 중이에요 🔍',
      '트렌드 키워드 확인해 볼게요 📋',
      '회의실 안건 같이 볼까요? 💡',
      '참고할 만한 링크 찾아뒀어요 🔗',
      '오늘의 조회수도 슬쩍 살펴볼게요 📈',
      '궁금한 거 있으면 같이 찾아봐요! 🔍'
    ],
    work: ['새 자료 찾아서 보드에 정리 중이에요 🔍', '트렌드 키워드 확인해 볼게요 📋'],
    meeting: ['회의실 안건 같이 볼까요? 💡', '보드에 정리해 둘게요! 📋'],
    lounge: ['라운지에서 잠깐 쉬어 가요 ☕', '간식 테이블에 맛있는 거 있어요! 🍪']
  }
};

const WALK_PAD = 16, WALK_GRID = 20;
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
const residents = { pickle: makeResident('pickle'), muse: makeResident('muse') };

function residentOnline(kind, nowMs) {
  if (me.uid === kind) return true;
  const u = users[kind];
  return !!(u && nowMs - (u.ts || 0) <= 120000);
}

function residentGreeting(kind, personKind, personName) {
  if (kind === 'pickle') {
    if (personKind === 'joy') return '조이님 오늘도 화이팅이에요! ✨';
    if (personKind === 'muse') return '뮤대리님 리서치 자료 최고! 🔍';
    return `${personName}님 반가워요! 🩷`;
  }
  if (personKind === 'joy') return '조이님! 새 자료 찾아서 보드에 정리 중이에요 🔍';
  if (personKind === 'pickle') return '피클이도 함께 일해요! 트렌드 키워드 확인해 볼게요 📋';
  return `${personName}님, 회의실 안건 같이 볼까요? 💡`;
}

function startResidentWalk(r, now) {
  const spots = RESIDENT_SPOTS[r.kind];
  const curZone = zoneOf(r.x, r.y).key;
  const all = spots.map((s, i) => i);
  const far = all.filter(i => Math.hypot(spots[i].x - r.x, spots[i].y - r.y) > 46);
  const otherZone = far.filter(i => zoneOf(spots[i].x, spots[i].y).key !== curZone);
  let pool = (otherZone.length && Math.random() < .8) ? otherZone : far;
  const other = residents[r.kind === 'pickle' ? 'muse' : 'pickle'];
  const spaced = pool.filter(i => !other.active || Math.hypot(spots[i].x - other.x, spots[i].y - other.y) > 185);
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
    const SPEED = r.kind === 'pickle' ? 138 : 128;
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
  const a = residents.pickle, b = residents.muse;
  if (a.active && b.active && !a.walking && !b.walking) {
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
    db.ref('messages').limitToLast(60).on('child_added', snap => {
      const m = snap.val();
      if (!m) return;
      messages.push({ key: snap.key, ...m });
      renderMessages();
      if (m.uid !== me.uid) {
        bubbles[m.uid] = { text: m.text, until: Date.now() + 5000 };
      } else {
        bubbles[me.uid] = { text: m.text, until: Date.now() + 5000 };
      }
    });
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
   UI: 채팅
   ══════════════════════════════════════════════════════════════ */
function renderMessages() {
  if (!messages.length) {
    chatListEl.innerHTML = '<p class="empty">아직 대화가 없어요. 먼저 인사를 건네 볼까요? 🌿</p>';
    return;
  }
  const frag = document.createDocumentFragment();
  for (const m of messages) {
    const mine = m.uid === me.uid;
    const el = document.createElement('div');
    el.className = 'msg' + (mine ? ' me' : '');
    el.innerHTML =
      `<span class="msg-who"><span class="dot" style="background:${esc(m.color || '#ccc')}"></span>${esc(m.name || '게스트')}</span>` +
      `<div class="msg-bub">${esc(m.text)}</div>` +
      `<span class="msg-time">${timeStr(m.ts)}</span>`;
    frag.appendChild(el);
  }
  chatListEl.innerHTML = '';
  chatListEl.appendChild(frag);
  chatListEl.scrollTop = chatListEl.scrollHeight;
}

chatForm.addEventListener('submit', e => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  chatInput.value = '';
  if (!db || !me.uid) return;
  db.ref('messages').push({
    uid: me.uid, name: me.name, color: me.color, text, ts: Date.now()
  });
  bubbles[me.uid] = { text, until: Date.now() + 5000 };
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
  const arr = Array.isArray(v) ? v : Object.values(v);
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
  lbEl.hidden = false;
  drawLightbox();
}

function drawLightbox() {
  const im = lightbox.list[lightbox.index];
  if (!im) return;
  lbImgEl.src = imgSrc(im.url);
  lbImgEl.alt = im.name || '자료 이미지';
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
  if (im) saveImage(im.url, im.name);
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
  const isSpecial = kind => kind === 'pickle' || kind === 'muse';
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
    const badgeCls = r.kind === 'joy' ? 'joy' : r.kind === 'pickle' ? 'pickle' : '';
    const kindIcon = r.kind === 'joy' ? '✨' : r.kind === 'muse' ? '🔍' : r.kind === 'pickle' ? '🩷' : '🎨';
    const chip = r.resident
      ? '<span class="state-chip resident">상주 중</span>'
      : (r.kind === 'pickle' || r.kind === 'muse') ? '<span class="state-chip direct">직접 조종 중</span>' : '';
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
  const s = 0.8;
  c.save();
  c.translate(w / 2, h - 3);
  c.scale(s, s);
  drawAvatarOnly(c, 0, 0, kind, color);
  c.restore();
  return cv;
}

function drawAvatarOnly(c, cx, baseY, kind, color) {
  /* drawActor와 같은 인체 구조를 작은 크기로 */
  const x = cx, by = baseY;
  if (kind === 'pickle') { drawPickleBody(c, x, by, { walk: false, ph: 0, t: 0, seed: 0 }); return; }
  const skin = '#F7DDC8';
  const hair = kind === 'joy' ? '#5A4032' : kind === 'muse' ? '#4A3B33' : '#6B5240';
  c.fillStyle = '#6E5B4C';
  fillRR(c, x - 8.5, by - 21, 7.5, 21, 3.6, '#6E5B4C');
  fillRR(c, x + 1, by - 21, 7.5, 21, 3.6, '#6E5B4C');
  fillRR(c, x - 9.5, by - 4, 9.5, 5, 2.4, '#4C3B31');
  fillRR(c, x + .5, by - 4, 9.5, 5, 2.4, '#4C3B31');
  fillRR(c, x - 12.5, by - 45, 25, 27, 10, color);
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.beginPath(); c.moveTo(x - 4, by - 45); c.lineTo(x + 4, by - 45); c.lineTo(x, by - 37); c.closePath(); c.fill();
  fillRR(c, x - 18, by - 43, 7, 20, 3.5, color);
  fillRR(c, x + 11, by - 43, 7, 20, 3.5, color);
  c.fillStyle = skin;
  c.beginPath(); c.arc(x - 14.5, by - 22, 3.4, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 14.5, by - 22, 3.4, 0, Math.PI * 2); c.fill();

  const hy = by - 58;
  if (kind === 'joy') fillRR(c, x - 14.5, hy - 12, 29, 30, 12, hair);
  c.beginPath(); c.arc(x, hy, 12.6, 0, Math.PI * 2); c.fillStyle = skin; c.fill();
  c.fillStyle = 'rgba(242,167,160,.45)';
  c.beginPath(); c.arc(x - 7.5, hy + 4, 2.6, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 7.5, hy + 4, 2.6, 0, Math.PI * 2); c.fill();
  c.fillStyle = hair;
  if (kind === 'joy') {
    c.beginPath();
    c.arc(x, hy - 1.5, 12.9, Math.PI * 1.02, Math.PI * 2.02);
    c.lineTo(x + 12.4, hy + 3);
    c.quadraticCurveTo(x + 7, hy - 5, x, hy - 4);
    c.quadraticCurveTo(x - 7, hy - 5, x - 12.4, hy + 3);
    c.closePath(); c.fill();
    fillRR(c, x - 14, hy - 8, 5, 18, 2.5, hair);
    fillRR(c, x + 9, hy - 8, 5, 18, 2.5, hair);
    c.fillStyle = P.pink;
    c.beginPath(); c.arc(x + 8.6, hy - 9, 2.8, 0, Math.PI * 2); c.fill();
  } else if (kind === 'muse') {
    c.beginPath();
    c.arc(x, hy - 1, 12.9, Math.PI * .98, Math.PI * 2.06);
    c.quadraticCurveTo(x + 4, hy - 3, x, hy - 5.5);
    c.quadraticCurveTo(x - 6, hy - 5, x - 12.4, hy + 2);
    c.closePath(); c.fill();
    c.beginPath(); c.ellipse(x - 3, hy - 12.2, 6, 3.4, -.5, 0, Math.PI * 2); c.fill();
  } else {
    c.beginPath(); c.arc(x, hy - 1, 12.9, Math.PI, Math.PI * 2); c.closePath(); c.fill();
  }
  c.fillStyle = '#3E2E25';
  c.beginPath(); c.arc(x - 4.4, hy + .6, 1.5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 4.4, hy + .6, 1.5, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#C98A78'; c.lineWidth = 1.3; c.lineCap = 'round';
  c.beginPath(); c.arc(x, hy + 4.2, 3, .25, Math.PI - .25); c.stroke();
  if (kind === 'muse') {
    c.strokeStyle = 'rgba(74,59,51,.85)'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(x - 4.6, hy + .8, 4.2, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(x + 4.6, hy + .8, 4.2, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(x - .6, hy + .8); c.lineTo(x + .6, hy + .8); c.stroke();
  }
}

function buildPickerPreviews() {
  document.querySelectorAll('.pick-ava').forEach(el => {
    const kind = el.dataset.ava;
    el.innerHTML = '';
    const cv = avatarCanvas(kind === 'custom' ? 'custom' : kind, kind === 'joy' ? '#EFA396' : kind === 'muse' ? '#8FB6A6' : kind === 'pickle' ? '#F9B4C4' : '#9BB8DE', 52, 62);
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
  if (pendingPick === 'custom') {
    const n = $('#customName').value.trim();
    if (!n) return null;
    return { kind:'custom', name:n, role:CUSTOM_ROLE.role, color:pendingColor, seat:{ x: 700, y: 500 } };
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
  else { me.x = prof.seat ? prof.seat.x : 700; me.y = prof.seat ? prof.seat.y : 500; }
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
    return raw ? JSON.parse(raw) : null;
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
  /* 같은 브라우저에서 탭 여러 개로 조이·뮤대리·피클이를 동시에 볼 때: ?as=joy , ?as=muse , ?as=pickle */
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
