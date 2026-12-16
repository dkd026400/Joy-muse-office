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
  muse: { kind:'muse', name:'뮤대리', role:'정보 탐색 · 공유 & 정리',  roleIcon:'🔍', color:'#8FB6A6', seat:{x:430,y:322} }
};
const CUSTOM_ROLE = { role:'오피스 메이트', roleIcon:'🎨' };
const PALETTE = ['#EFA396','#8FB6A6','#9BB8DE','#E0B76A','#C3A2D6','#7FBFC4'];

const FONT = `'Pretendard','Apple SD Gothic Neo','Noto Sans KR',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif`;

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
/* 이동: 막히면 축별로 미끌어짐 */
function tryMove(nx, ny) {
  nx = clamp(nx, BOUNDS.x0, BOUNDS.x1);
  ny = clamp(ny, BOUNDS.y0, BOUNDS.y1);
  if (!blocked(nx, ny)) { me.x = nx; me.y = ny; return true; }
  if (!blocked(nx, me.y)) { me.x = nx; return true; }
  if (!blocked(me.x, ny)) { me.y = ny; return true; }
  return false;
}
/* 출발점→목표 선분이 타원과 처음 만나는 지점의 매개변수 */
function segEllipseT(x0, y0, x1, y1) {
  const dx = (x1 - x0) / TABLE.rx, dy = (y1 - y0) / TABLE.ry;
  const px = (x0 - TABLE.cx) / TABLE.rx, py = (y0 - TABLE.cy) / TABLE.ry;
  const a = dx * dx + dy * dy, b = 2 * (px * dx + py * dy), c = px * px + py * py - 1;
  if (!a) return null;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  const cands = [(-b - sq) / (2 * a), (-b + sq) / (2 * a)].filter(t => t > 0.0001 && t <= 1).sort((p, q) => p - q);
  return cands.length ? cands[0] : null;
}
/* 선분이 사각형에 들어가는 매개변수 (Liang–Barsky) */
function segRectT(x0, y0, x1, y1, r) {
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0;
  const p = [-dx, dx, -dy, dy], q = [x0 - r.x0, r.x1 - x0, y0 - r.y0, r.y1 - y0];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return null; }
    else {
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return null; if (t > t0) t0 = t; }
      else { if (t < t0) return null; if (t < t1) t1 = t; }
    }
  }
  return t0 > 0.0001 ? t0 : null;
}
/* 클릭 지점이 가구 안이면, 걸어가다 처음 닿는 가장자리로 목표를 당김 */
function clampTarget(x0, y0, tx, ty) {
  let x = clamp(tx, BOUNDS.x0, BOUNDS.x1), y = clamp(ty, BOUNDS.y0, BOUNDS.y1);
  if (insideEllipse(x, y)) {
    const t = segEllipseT(x0, y0, x, y);
    if (t != null) { x = x0 + (x - x0) * t * 0.985; y = y0 + (y - y0) * t * 0.985; }
    else {
      const nx = (x - TABLE.cx) / TABLE.rx, ny = (y - TABLE.cy) / TABLE.ry;
      const d = Math.hypot(nx, ny) || 1;
      x = TABLE.cx + (nx / d) * TABLE.rx * 1.02;
      y = TABLE.cy + (ny / d) * TABLE.ry * 1.02;
    }
  }
  for (const r of OBSTACLES) {
    if (insideRect(r, x, y)) {
      const t = segRectT(x0, y0, x, y, r);
      if (t != null) { x = x0 + (x - x0) * t * 0.985; y = y0 + (y - y0) * t * 0.985; }
    }
  }
  return { x, y };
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
    .slice(0, 3);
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
  const { x, y, kind, color, t } = o;
  const walk = !!o.walking;
  const ph = o.phase || 0;
  const bob = walk ? Math.abs(Math.sin(ph)) * 2.2 - 1.1 : Math.sin(t * 1.6 + (o.seed || 0)) * 0.7;
  const by = y + bob;
  const skin = '#F7DDC8';
  const skinShade = '#EBC7AE';
  const hair = kind === 'joy' ? '#5A4032' : kind === 'muse' ? '#4A3B33' : '#6B5240';
  const trouser = '#6E5B4C';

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

  /* 이름표 */
  drawNameTag(c, x, by - 74 + (o.tagShift || 0), o);
}

function drawNameTag(c, x, topY, o) {
  const tagH = 33;
  const y = topY - tagH;
  c.font = `700 12.5px ${FONT}`;
  const nameW = c.measureText(o.name).width;
  c.font = `600 9.5px ${FONT}`;
  const roleW = c.measureText(o.role || '').width;
  const w = Math.max(nameW, roleW) + 22;
  const tx = x - w / 2;
  const isMe = o.isMe;

  c.save();
  c.shadowColor = 'rgba(120,96,70,.22)'; c.shadowBlur = 8; c.shadowOffsetY = 2.5;
  fillRR(c, tx, y, w, tagH, 9, isMe ? 'rgba(255,253,248,.98)' : 'rgba(255,255,255,.96)',
    isMe ? P.pinkDeep : 'rgba(216,196,172,.95)', isMe ? 2 : 1.4);
  c.restore();

  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.font = `700 12.5px ${FONT}`;
  c.fillStyle = P.ink;
  c.fillText(o.name, x, y + 15);
  c.font = `600 9.5px ${FONT}`;
  c.fillStyle = o.kind === 'joy' ? '#B85F53' : o.kind === 'muse' ? '#4B7E68' : '#8A6C2F';
  c.fillText(o.role || '', x, y + 27);

  /* 꼬리 */
  c.beginPath();
  c.moveTo(x - 4, y + tagH - .5); c.lineTo(x + 4, y + tagH - .5); c.lineTo(x, y + tagH + 5);
  c.closePath();
  c.fillStyle = isMe ? 'rgba(255,253,248,.98)' : 'rgba(255,255,255,.96)';
  c.fill();
}

function drawBubble(c, x, topY, text, color) {
  c.font = `600 13px ${FONT}`;
  const maxW = 210, padX = 11, lh = 18;
  const lines = wrapText(c, text, maxW - padX * 2);
  let tw = 0;
  for (const l of lines) tw = Math.max(tw, c.measureText(l).width);
  const w = Math.max(46, Math.min(maxW, tw + padX * 2));
  const h = lines.length * lh + 14;
  const bx = clamp(x - w / 2, 8, W - w - 8);
  const by = topY - h - 10;

  c.save();
  c.shadowColor = 'rgba(120,96,70,.24)'; c.shadowBlur = 12; c.shadowOffsetY = 4;
  fillRR(c, bx, by, w, h, 13, '#FFFFFF', color || 'rgba(216,196,172,.9)', 2);
  c.restore();
  /* 꼬리 */
  const tailX = clamp(x, bx + 16, bx + w - 16);
  c.beginPath();
  c.moveTo(tailX - 6, by + h - 1); c.lineTo(tailX + 6, by + h - 1); c.lineTo(tailX, by + h + 8);
  c.closePath();
  c.fillStyle = '#FFFFFF'; c.fill();
  c.strokeStyle = color || 'rgba(216,196,172,.9)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(tailX - 6, by + h - 1); c.lineTo(tailX, by + h + 8); c.lineTo(tailX + 6, by + h - 1); c.stroke();
  c.fillStyle = '#FFFFFF';
  c.fillRect(tailX - 5.5, by + h - 2, 11, 2);

  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = P.ink;
  c.font = `600 13px ${FONT}`;
  lines.forEach((l, i) => c.fillText(l, bx + w / 2, by + 20 + i * lh));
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
      x: r.x, y: r.y, walking: r.walking, phase: r.phase, seed: 2.4,
      kind: u.kind || 'custom', color: u.color || '#9BB8DE', name: u.name || '게스트',
      role: u.role || '', statusEmoji: STATUS[u.status] ? STATUS[u.status].emoji : '',
      isMe: false, uid, t
    });
  }
  actors.sort((a, b) => a.y - b.y);
  let ai = 0;
  for (const a of actors) {
    a.tagShift = (ai++ % 2) ? -17 : 0;
    drawActor(ctx, a);
    const b = bubbles[a.uid];
    if (b && b.until > nowMs) {
      drawBubble(ctx, a.x, a.y - 74 - 33 + (a.tagShift || 0), b.text, a.isMe ? P.pinkDeep : 'rgba(216,196,172,.9)');
    }
  }
  requestAnimationFrame(frame);
}

function update(dt) {
  /* 내 이동 */
  if (blocked(me.x, me.y)) {
    if (insideEllipse(me.x, me.y)) {
      const nx = (me.x - TABLE.cx) / TABLE.rx, ny = (me.y - TABLE.cy) / TABLE.ry;
      const d = Math.hypot(nx, ny) || 1;
      me.x = TABLE.cx + (nx / d) * TABLE.rx * 1.05;
      me.y = TABLE.cy + (ny / d) * TABLE.ry * 1.05;
    }
    for (const r of OBSTACLES) {
      if (insideRect(r, me.x, me.y)) {
        const dl = me.x - r.x0, dr = r.x1 - me.x, dt = me.y - r.y0, db = r.y1 - me.y;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) me.x = r.x0 - 2; else if (m === dr) me.x = r.x1 + 2;
        else if (m === dt) me.y = r.y0 - 2; else me.y = r.y1 + 2;
      }
    }
  }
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
      me.x = me.tx; me.y = me.ty; me.tx = me.ty = null; me.walking = false;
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
  const t = clampTarget(me.x, me.y, wx, wy);
  me.tx = t.x;
  me.ty = t.y;
  me.lastDist = Infinity;
  me.stallT = 0;
  hideHint();
});
window.addEventListener('keydown', e => {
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
   UI: 접속자
   ══════════════════════════════════════════════════════════════ */
function renderPeople() {
  const rows = [];
  if (me.uid) rows.push({ uid: me.uid, me: true, name: me.name, role: me.role, color: me.color, kind: me.kind, zone: zoneOf(me.x, me.y).name, status: me.status });
  const nowMs = Date.now();
  for (const [uid, u] of Object.entries(users)) {
    if (uid === me.uid) continue;
    if (nowMs - (u.ts || 0) > 120000) continue;
    rows.push({ uid, me: false, name: u.name || '게스트', role: u.role || '', color: u.color || '#9BB8DE', kind: u.kind || 'custom', zone: u.zone || '-', status: u.status || 'work' });
  }
  peopleListEl.innerHTML = rows.map(r => {
    const st = STATUS[r.status] || STATUS.work;
    const badgeCls = r.kind === 'joy' ? 'joy' : '';
    const kindIcon = r.kind === 'joy' ? '✨' : r.kind === 'muse' ? '🔍' : '🎨';
    return `<div class="person">
      <div class="person-ava" style="background:${esc(r.color)}">${kindIcon}</div>
      <div class="person-main">
        <div class="person-name">${esc(r.name)}${r.me ? ' <span style="font-size:10px;color:#B6A392">(나)</span>' : ''}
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
    const cv = avatarCanvas(kind === 'custom' ? 'custom' : kind, kind === 'joy' ? '#EFA396' : kind === 'muse' ? '#8FB6A6' : '#9BB8DE', 52, 62);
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
  const seat = prof.kind === 'joy' ? PRESETS.joy.seat : prof.kind === 'muse' ? PRESETS.muse.seat : null;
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
if (forced === 'joy' || forced === 'muse') {
  /* 같은 브라우저에서 탭 2개로 조이·뮤대리를 동시에 볼 때: ?as=joy , ?as=muse */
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
