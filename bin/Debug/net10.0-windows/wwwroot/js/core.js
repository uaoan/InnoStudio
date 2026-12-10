/* =========================================================
   InnoStudio · 核心工具层
   ========================================================= */

/* ---------- 宿主桥 ---------- */
const bridge = {
  seq: 0,
  pending: new Map(),
  timeout: 120000,
  call(cmd, data) {
    return new Promise((resolve, reject) => {
      const id = ++this.seq;
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error('操作超时：' + cmd));
        }
      }, this.timeout);
      this.pending.set(id, { resolve, reject, timer });
      try {
        window.chrome.webview.postMessage({ id, cmd, data: data || {} });
      } catch (e) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(e);
      }
    });
  },
  settle(msg) {
    const p = this.pending.get(msg.id);
    if (!p) return;
    clearTimeout(p.timer);
    this.pending.delete(msg.id);
    if (msg.ok) p.resolve(msg.data);
    else p.reject(new Error(msg.error || '未知错误'));
  },
  failAll(reason) {
    for (const [, p] of this.pending) { clearTimeout(p.timer); p.reject(new Error(reason)); }
    this.pending.clear();
  }
};

const bus = {
  map: new Map(),
  on(evt, fn) {
    if (!this.map.has(evt)) this.map.set(evt, new Set());
    this.map.get(evt).add(fn);
    return () => this.map.get(evt).delete(fn);
  },
  emit(evt, data) {
    const set = this.map.get(evt);
    if (set) for (const fn of [...set]) { try { fn(data); } catch (e) { console.error(e); } }
  }
};

if (window.chrome && window.chrome.webview) {
  window.chrome.webview.addEventListener('message', (e) => {
    const msg = e.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.id && (msg.ok === true || msg.ok === false)) bridge.settle(msg);
    else if (msg.event) bus.emit(msg.event, msg.data);
  });
} else {
  // 浏览器预览模式下给出友好提示
  setTimeout(() => {
    const s = document.getElementById('splash');
    if (s) {
      s.innerHTML = '<div class="splash-inner"><div class="splash-name">请在 InnoStudio 客户端中运行</div><div class="splash-sub">当前为浏览器预览模式，宿主桥不可用</div></div>';
    }
  }, 800);
}

/* ---------- DOM ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'ref') v(el);
      else if (k === 'value') el.value = v;
      else if (['checked', 'disabled', 'hidden', 'selected', 'readOnly', 'multiple'].includes(k)) el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  append(el, kids);
  return el;
}

function append(el, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false || k === true) continue;
    if (Array.isArray(k)) { append(el, k); continue; }
    el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}

/* ---------- 图标 ---------- */
const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6l-12 12"/>',
  check: '<path d="M4.5 12.5l5 5L20 6.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.5-4.5"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 1 2.6 6"/><path d="M3.5 17.5V13h4.5"/><path d="M12 8v4.5l3 2"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 18.5V5.5"/>',
  folder: '<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h3.2l2 2H20a2 2 0 0 1 2 2v6.5a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2z"/>',
  'folder-open': '<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h3.2l2 2H19a2 2 0 0 1 2 2v1.5"/><path d="M3.5 8.5v9a2 2 0 0 0 2 2h13.5a2 2 0 0 0 1.9-1.4L22 12H6.8a2 2 0 0 0-1.9 1.3L3.5 17.5z"/>',
  'folder-plus': '<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h3.2l2 2H20a2 2 0 0 1 2 2v6.5a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2z"/><path d="M12 11v5M9.5 13.5h5"/>',
  file: '<path d="M6 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V5A1.5 1.5 0 0 1 6 3.5z"/><path d="M13 3.5V8h4.5"/>',
  'file-code': '<path d="M6 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V5A1.5 1.5 0 0 1 6 3.5z"/><path d="M13 3.5V8h4.5"/><path d="M9.5 12l-2 2.5 2 2.5M14 12l2 2.5-2 2.5"/>',
  'file-text': '<path d="M6 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V5A1.5 1.5 0 0 1 6 3.5z"/><path d="M13 3.5V8h4.5M8 12h7M8 15.5h7"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M5 17l4.5-4.5 3.5 3.5 3-3 3 3"/>',
  music: '<path d="M9 18.5V6l10-2v12.5"/><circle cx="6.5" cy="18.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  video: '<rect x="3.5" y="5.5" width="13" height="13" rx="2"/><path d="M16.5 10l4-2.5v9l-4-2.5z"/>',
  box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  package: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M8 5.2v8.8M4 7.5l8 4.5 8-4.5"/>',
  play: '<path d="M8 5.5l11 6.5-11 6.5z"/>',
  save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  download: '<path d="M12 4v10M8 10.5l4 4 4-4M5 19.5h14"/>',
  upload: '<path d="M12 16V6M8 9.5l4-4 4 4M5 19.5h14"/>',
  import: '<path d="M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14"/><path d="M11 12h10M17.5 8.5L21 12l-3.5 3.5"/>',
  export: '<path d="M10 4.5h7.5A1.5 1.5 0 0 1 19 6v12a1.5 1.5 0 0 1-1.5 1.5H10"/><path d="M13 12H3M6.5 8.5L3 12l3.5 3.5"/>',
  trash: '<path d="M4.5 6.5h15M9 6.5V4.5h6v2M6.5 6.5l1 13.5h9l1-13.5M10 10.5v6M14 10.5v6"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5v-3a1 1 0 0 0-1-1h-10a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  edit: '<path d="M4 20l4.2-1 11-11a2 2 0 0 0-2.8-2.8l-11 11L4 20z"/><path d="M14.5 6.5l3 3"/>',
  more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  'chevron-down': '<path d="M6 9.5l6 6 6-6"/>',
  'chevron-right': '<path d="M9.5 6l6 6-6 6"/>',
  'chevron-left': '<path d="M14.5 6l-6 6 6 6"/>',
  'arrow-left': '<path d="M19 12H5M10 6.5L4.5 12l5.5 5.5"/>',
  'arrow-right': '<path d="M5 12h14M14 6.5l5.5 5.5-5.5 5.5"/>',
  external: '<path d="M14 4.5h5.5V10M19.5 4.5l-8 8"/><path d="M18 14v5.5a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19.5V8A1.5 1.5 0 0 1 5 6.5H10"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4.5V10h-5.5"/>',
  alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 9.5v5M12 17.5v.1"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v6M12 7.5v.1"/>',
  'check-circle': '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.5l2.8 2.8 5.5-6"/>',
  'x-circle': '<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>',
 loader: '<path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5"/>',
  code: '<path d="M9 6.5L3.5 12 9 17.5M15 6.5l5.5 5.5L15 17.5"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M6.5 9l3 3-3 3M12.5 15.5h5"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17"/>',
  shield: '<path d="M12 3l7.5 3v6c0 5-3.5 8-7.5 9.5C8 20 4.5 17 4.5 12V6L12 3z"/>',
  layers: '<path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8 12 3.5z"/><path d="M3.5 12l8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5"/>',
  list: '<path d="M8 6.5h13M8 12h13M8 17.5h13"/><path d="M4 6.5h.1M4 12h.1M4 17.5h.1"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
  star: '<path d="M12 3.5l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4 2.9-5.5-2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  sparkles: '<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8z"/><path d="M18.5 15.5l.9 2.6 2.6.9-2.6.9-.9 2.6-2.6-.9z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17L5.6 18.4"/>',
  moon: '<path d="M20 14.5a8.5 8.5 0 0 1-10.5-10.5 8.5 8.5 0 1 0 10.5 10.5z"/>',
  monitor: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8 20h8M12 16.5V20"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1.5 1.5"/><path d="M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1.5-1.5"/>',
  github: '<path d="M9.5 20.5c-3.4 1-3.4-1.7-4.8-2M15 21v-3.2a2.8 2.8 0 0 0-.8-2.2c2.6-.3 5.3-1.3 5.3-5.9a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.3 3 5.3 3.3 5.3 3.3a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 3.9 9.7c0 4.6 2.7 5.6 5.3 5.9a2.8 2.8 0 0 0-.8 2.2V21"/>',
  eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  key: '<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5l8-8M16 4.5l3 3M14 6.5l2.5 2.5"/>',
  sliders: '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="7" cy="17" r="2"/>',
  database: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><path d="M15 5.5a3.2 3.2 0 0 1 0 6M17 14c2.2.4 3.5 2.2 3.5 5"/>',
  keyboard: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M6 10h.1M9 10h.1M12 10h.1M15 10h.1M18 10h.1M7 13.5h10"/>',
  zap: '<path d="M13 3L5 14h6l-2 7 8-11h-6z"/>',
  filter: '<path d="M4 5.5h16l-6 7V19l-4 2v-8.5z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2.2-.9 2.2-2 0-1-.8-1.6-.8-2.5 0-1.2 1-2 2.3-2H16a4.5 4.5 0 0 0-4-4.5z"/><circle cx="7.5" cy="10" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="14.5" cy="7.5" r="1"/>',
  type: '<path d="M5 6.5V4h14v2.5M12 4v16M8 20h8"/>',
  rocket: '<path d="M12 3c4 2 6 5 6 9l-6 5-6-5c0-4 2-7 6-9z"/><circle cx="12" cy="9" r="1.6"/><path d="M8 15l-3 3 1 3 3-1M16 15l3 3-1 3-3-1"/>',
  bookmark: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0v5l2 3H4l2-3V9z"/><path d="M9.5 19a2.5 2.5 0 0 0 5 0"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5.5-5.5 2 2-5.5z"/>',
  move: '<path d="M12 3v18M3 12h18M9.5 5.5L12 3l2.5 2.5M9.5 18.5L12 21l2.5-2.5M5.5 9.5L3 12l2.5 2.5M18.5 9.5L21 12l-2.5 2.5"/>',
  minimize: '<path d="M5 12h14"/>',
  wrench: '<path d="M14.5 4.5a4 4 0 0 0-4.9 5.2L4 15.3V20h4.7l5.6-5.6a4 4 0 0 0 5.2-4.9l-2.7 2.7-2.9-2.9z"/>'
};

function icon(name, size = 16, cls = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'ic ' + cls);
  svg.style.width = size + 'px';
  svg.style.height = size + 'px';
  svg.innerHTML = ICONS[name] || ICONS.info;
  return svg;
}

function hydrateIcons(root = document) {
  $$('i[data-icon]', root).forEach((el) => {
    const name = el.dataset.icon;
    const size = Number(el.dataset.size || 16);
    const svg = icon(name, size);
    el.replaceWith(svg);
  });
}

/* ---------- 格式化 ---------- */
function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function fmtBytes(n) {
  if (!n && n !== 0) return '—';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB';
  return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB';
}

function fmtDuration(ms) {
  if (!ms && ms !== 0) return '—';
  if (ms < 1000) return ms + ' ms';
  const s = ms / 1000;
  if (s < 60) return s.toFixed(1) + ' 秒';
  return Math.floor(s / 60) + ' 分 ' + Math.round(s % 60) + ' 秒';
}

function parseDate(v) {
  if (!v) return null;
  const d = new Date(v.replace(' ', 'T'));
  return isNaN(d.getTime()) ? null : d;
}

function fmtDate(v, short = false) {
  const d = parseDate(v);
  if (!d) return '—';
  const p = (x) => String(x).padStart(2, '0');
  const date = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  if (short) return date;
  return date + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

function relTime(v) {
  const d = parseDate(v);
  if (!d) return '—';
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return '刚刚';
  if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前';
  if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前';
  if (diff < 86400 * 7) return Math.floor(diff / 86400) + ' 天前';
  return fmtDate(v, true);
}

/* ---------- 路径工具 ---------- */
const isAbs = (p) => /^[a-zA-Z]:[\\/]/.test(p) || /^\\\\/.test(p);
function joinPath(a, b) {
  if (!a) return b || '';
  if (!b) return a;
  return String(a).replace(/[\\/]+$/, '') + '\\' + String(b).replace(/^[\\/]+/, '');
}
function baseName(p) {
  if (!p) return '';
  const s = String(p).replace(/[\\/]+$/, '');
  const i = Math.max(s.lastIndexOf('\\'), s.lastIndexOf('/'));
  return i >= 0 ? s.slice(i + 1) : s;
}
function dirName(p) {
  if (!p) return '';
  const s = String(p).replace(/[\\/]+$/, '');
  const i = Math.max(s.lastIndexOf('\\'), s.lastIndexOf('/'));
  return i > 0 ? s.slice(0, i) : s;
}
function extOf(p) {
  const b = baseName(p);
  const i = b.lastIndexOf('.');
  return i > 0 ? b.slice(i + 1).toLowerCase() : '';
}
function stripExt(p) {
  const b = baseName(p);
  const i = b.lastIndexOf('.');
  return i > 0 ? b.slice(0, i) : b;
}
function safeFileName(s, fallback = 'Setup') {
  let v = String(s || '').trim() || fallback;
  v = v.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/\.+$/, '');
  return v.slice(0, 80);
}

/* ---------- 语法高亮 ---------- */
function highlightIss(src) {
  const lines = String(src || '').split('\n');
  return lines.map((line) => {
    if (/^\s*;/.test(line)) return `<span class="syn-cmt">${escapeHtml(line)}</span>`;
    if (/^\s*\[[^\]]+\]\s*$/.test(line)) return `<span class="syn-sec">${escapeHtml(line)}</span>`;
    if (!line.trim()) return '';
    const tokens = [];
    const tok = (html) => { tokens.push(html); return `\u0000${tokens.length - 1}\u0001`; };
    let out = escapeHtml(line);
    out = out.replace(/"([^"]*)"/g, (m) => tok(`<span class="syn-str">${m}</span>`));
    out = out.replace(/([A-Za-z_][A-Za-z0-9_]*)(?=\s*[:=])/g, (m) => tok(`<span class="syn-key">${m}</span>`));
    out = out.replace(/\u0000(\d+)\u0001/g, (m, i) => tokens[Number(i)]);
    return out;
  }).join('\n');
}

/* ---------- 其它 ---------- */
function debounce(fn, wait = 300) {
  let t = null;
  return function (...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), wait);
  };
}

function uid(prefix = 'x') {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function hashHue(s) {
  let hash = 0;
  for (let i = 0; i < String(s).length; i++) hash = (hash * 31 + s.charCodeAt(i)) % 360;
  return hash;
}

function gradientFor(name) {
  const hue = hashHue(name || 'x');
  const h2 = (hue + 52) % 360;
  return [`hsl(${hue} 62% 52%)`, `hsl(${h2} 78% 48%)`];
}

async function copyText(text) {
  // 优先交给宿主写入剪贴板：WebView2 里 navigator.clipboard 常因缺少用户手势而失败。
  try {
    if (window.chrome && window.chrome.webview && typeof bridge !== 'undefined') {
      await bridge.call('clip.setText', { text });
      return true;
    }
  } catch { /* 继续尝试浏览器方案 */ }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

function todayLabel() {
  const d = new Date();
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const CONST_HINTS = ['{app}', '{autopf}', '{autopf32}', '{autopf64}', '{localappdata}', '{userappdata}',
  '{commonappdata}', '{userdocs}', '{commondocs}', '{userdesktop}', '{commondesktop}', '{group}',
  '{commonprograms}', '{userprograms}', '{tmp}', '{win}', '{sys}', '{sysnative}', '{src}', '{pf}', '{pf32}', '{pf64}'];
