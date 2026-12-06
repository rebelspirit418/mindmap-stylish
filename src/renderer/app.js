'use strict';
/* ============================================================
   MindMap Stylish — интерфейс (renderer)
   ============================================================ */
(() => {
  const api = window.mindmap;
  document.body.classList.add('platform-' + api.platform);

  // ---------------------------------------------------------------- utils
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).slice(-16);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  const safeColor = (c, d) => (typeof c === 'string' && HEX_RE.test(c) ? c : d);
  const safeFont = (f) => String(f || 'Segoe UI').replace(/["'`;{}<>\\]/g, '').slice(0, 60) || 'Segoe UI';
  const countWords = (s) => { const m = String(s || '').match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu); return m ? m.length : 0; };
  const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; if (a > 10 && a < 20) return many; if (b > 1 && b < 5) return few; if (b === 1) return one; return many; };
  const fmtDate = (t) => t ? new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
  const fmtShort = (t) => {
    if (!t) return '';
    const d = new Date(t), now = new Date();
    if (d.toDateString() === now.toDateString()) return 'сегодня, ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  };

  // ---------------------------------------------------------------- icons
  const ICONS = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    branch: '<rect x="3" y="4" width="7" height="5" rx="1.5"/><rect x="14" y="15" width="7" height="5" rx="1.5"/><path d="M6.5 9v3.5a3 3 0 0 0 3 3H14"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
    tree: '<rect x="2" y="9" width="6" height="6" rx="1.5"/><rect x="16" y="3" width="6" height="5" rx="1.5"/><rect x="16" y="16" width="6" height="5" rx="1.5"/><path d="M8 12h4m0-6.5V18.5M12 5.5h4M12 18.5h4"/>',
    fit: '<path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    download: '<path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    upload: '<path d="M12 21V9m0 0 4.5 4.5M12 9l-4.5 4.5M4 7V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01"/>',
    sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    pdf: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M8 17v-4h1.5a1.5 1.5 0 0 1 0 3H8M13 13v4h1a2 2 0 0 0 0-4z"/>',
    json: '<path d="M8 4H7a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h1M16 4h1a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-1"/>',
    node: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 9h18"/>',
    link: '<path d="M9 15 15 9"/><path d="M11 6.5 13 4.5a4 4 0 0 1 6 6l-2 2M13 17.5l-2 2a4 4 0 0 1-6-6l2-2"/>',
    map: '<circle cx="12" cy="12" r="3"/><circle cx="4" cy="6" r="2"/><circle cx="20" cy="6" r="2"/><circle cx="20" cy="19" r="2"/><path d="m6 7 3.5 3M18 7l-3.5 3M18 17.5l-3.5-3.5"/>',
    swap: '<path d="M7 7h13l-4-4M17 17H4l4 4"/>',
    front: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>',
    desktop: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',
    italic: '<path d="M10 5h8M6 19h8M14 5l-4 14"/>',
    underline: '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>',
    alignL: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
    alignC: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
    alignR: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>'
  };
  const icon = (n) => `<svg class="i" viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`;
  const hydrateIcons = (root = document) => $$('[data-icon]', root).forEach((el) => {
    if (!el.dataset.iconDone) { el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)); el.dataset.iconDone = '1'; }
  });

  // ---------------------------------------------------------------- constants
  const PALETTE = ['#8b5cf6', '#6366f1', '#3b82f6', '#06b6d4', '#14b8a6', '#22c55e', '#84cc16', '#eab308',
    '#f59e0b', '#f97316', '#ef4444', '#ec4899', '#d946ef', '#d4af37', '#f5f5f7', '#71717a'];
  const BG_PALETTE = ['#16161d', '#0d0d12', '#000000', '#1e1b2e', '#0f1a2e', '#0b1f1d', '#1f1a0b', '#2a1010',
    '#26102a', '#27272a', '#f5f5f4', '#fef3c7', '#dbeafe', '#dcfce7', '#fce7f3', '#ede9fe'];
  const MAP_BGS = ['#060609', '#000000', '#0b0b14', '#0a1018', '#100a14', '#0d120d', '#14110a', '#16161c'];
  const STATUS = {
    none: { label: 'Без статуса', color: '#52525b' },
    idea: { label: 'Идея', color: '#60a5fa' },
    progress: { label: 'В работе', color: '#f59e0b' },
    done: { label: 'Готово', color: '#22c55e' },
    important: { label: 'Важно', color: '#ef4444' }
  };
  const SHAPES = { window: 'Окно', rounded: 'Карточка', sharp: 'Строгий', pill: 'Капсула', ellipse: 'Эллипс' };
  const PRESETS = [
    { name: 'Неон', s: { bg: '#12101c', header: '#a855f7', border: '#3b2a5c', color: '#f3e8ff', glow: true } },
    { name: 'Океан', s: { bg: '#0a1520', header: '#06b6d4', border: '#164e63', color: '#e0f7ff', glow: true } },
    { name: 'Лес', s: { bg: '#0b1810', header: '#22c55e', border: '#14532d', color: '#dcfce7', glow: true } },
    { name: 'Дон', s: { bg: '#0c0a06', header: '#d4af37', border: '#4a3c14', color: '#f5e6b8', glow: true } },
    { name: 'Огонь', s: { bg: '#1a0c0a', header: '#f97316', border: '#5c2410', color: '#ffedd5', glow: true } },
    { name: 'Роза', s: { bg: '#1a0a15', header: '#ec4899', border: '#5c1a3f', color: '#fce7f3', glow: true } },
    { name: 'Графит', s: { bg: '#18181b', header: '#a1a1aa', border: '#3f3f46', color: '#f4f4f5', glow: false } },
    { name: 'Бумага', s: { bg: '#f5f5f4', header: '#1c1917', border: '#d6d3d1', color: '#1c1917', glow: false } }
  ];
  const BASE_FONTS = ['Segoe UI', 'Segoe UI Semibold', 'Segoe UI Light', 'Segoe Print', 'Segoe Script', 'Bahnschrift', 'Arial', 'Arial Black',
    'Calibri', 'Cambria', 'Candara', 'Consolas', 'Constantia', 'Corbel', 'Courier New', 'Franklin Gothic Medium', 'Gabriola',
    'Georgia', 'Impact', 'Ink Free', 'Lucida Console', 'Lucida Sans Unicode', 'Palatino Linotype', 'Sitka Text', 'Sylfaen',
    'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana', 'Comic Sans MS', 'Cascadia Code', 'Inter', 'Roboto', 'Montserrat',
    'Open Sans', 'PT Sans', 'PT Serif', 'Noto Sans', 'Ubuntu', 'DejaVu Sans'];
  const DEF_NODE = { bg: '#16161d', header: '#8b5cf6', border: '#2a2a36', color: '#ececf1', font: 'Segoe UI', titleSize: 16, textSize: 13,
    bold: true, italic: false, underline: false, align: 'left', shape: 'window', borderWidth: 1, glow: true };
  const DEF_EDGE = { color: '#8b5cf6', width: 2, dash: 'solid', curve: 'curved', arrow: 'end' };
  const DEF_SETTINGS = { bg: '#060609', grid: 'dots', snap: false };

  // ---------------------------------------------------------------- state
  const S = {
    maps: [],
    map: null,
    sel: new Set(),
    selEdge: null,
    editing: null,       // {id, field}
    undo: [], redo: [],
    clipboard: null,
    pasteShift: 0,
    matches: [], matchIdx: -1,
    fonts: [...BASE_FONTS],
    info: { dataDir: '' },
    histKey: null, histTime: 0
  };
  let drag = null;
  let spaceDown = false;
  let tempEdge = null;

  const stage = $('#stage'), world = $('#world'), nodesLayer = $('#nodes'), edgesSvg = $('#edges');
  const inspector = $('#inspector'), overlay = $('#overlay');
  const nodeEls = new Map();

  // ---------------------------------------------------------------- model normalization
  function normNode(n) {
    const st = { ...DEF_NODE, ...(n.style || {}) };
    st.bg = safeColor(st.bg, DEF_NODE.bg); st.header = safeColor(st.header, DEF_NODE.header);
    st.border = safeColor(st.border, DEF_NODE.border); st.color = safeColor(st.color, DEF_NODE.color);
    st.font = safeFont(st.font);
    st.titleSize = clamp(+st.titleSize || 16, 8, 96); st.textSize = clamp(+st.textSize || 13, 8, 72);
    st.borderWidth = clamp(+st.borderWidth || 0, 0, 10);
    if (!SHAPES[st.shape]) st.shape = 'window';
    if (!['left', 'center', 'right'].includes(st.align)) st.align = 'left';
    return {
      id: typeof n.id === 'string' && /^[\w-]{1,64}$/.test(n.id) ? n.id : uid(),
      x: +n.x || 0, y: +n.y || 0, w: clamp(+n.w || 220, 110, 1600), h: +n.h || 80,
      title: String(n.title ?? ''), text: String(n.text ?? ''),
      tags: Array.isArray(n.tags) ? n.tags.map(String).filter(Boolean).slice(0, 20) : [],
      status: STATUS[n.status] ? n.status : 'none',
      created: n.created || Date.now(),
      style: st
    };
  }
  function normEdge(e) {
    const st = { ...DEF_EDGE, ...(e.style || {}) };
    st.color = safeColor(st.color, DEF_EDGE.color); st.width = clamp(+st.width || 2, 1, 14);
    if (!['solid', 'dashed', 'dotted'].includes(st.dash)) st.dash = 'solid';
    if (!['curved', 'straight', 'step'].includes(st.curve)) st.curve = 'curved';
    if (!['none', 'end', 'both'].includes(st.arrow)) st.arrow = 'end';
    return { id: typeof e.id === 'string' && /^[\w-]{1,64}$/.test(e.id) ? e.id : uid(), from: String(e.from), to: String(e.to), label: String(e.label ?? ''), style: st };
  }
  function normMap(m) {
    const map = {
      id: typeof m.id === 'string' && /^[a-z0-9]{4,64}$/i.test(m.id) ? m.id : uid(),
      name: String(m.name || 'Без названия').slice(0, 120),
      version: 1,
      createdAt: m.createdAt || Date.now(),
      updatedAt: m.updatedAt || Date.now(),
      viewport: { x: +m.viewport?.x || 0, y: +m.viewport?.y || 0, z: clamp(+m.viewport?.z || 1, 0.1, 4) },
      settings: { ...DEF_SETTINGS, ...(m.settings || {}) },
      nodes: (Array.isArray(m.nodes) ? m.nodes : []).map(normNode),
      edges: []
    };
    map.settings.bg = safeColor(map.settings.bg, DEF_SETTINGS.bg);
    const ids = new Set(map.nodes.map((n) => n.id));
    map.edges = (Array.isArray(m.edges) ? m.edges : []).map(normEdge).filter((e) => ids.has(e.from) && ids.has(e.to) && e.from !== e.to);
    return map;
  }
  const nodeById = (id) => S.map.nodes.find((n) => n.id === id);
  const edgeById = (id) => S.map.edges.find((e) => e.id === id);
  const index = () => new Map(S.map.nodes.map((n) => [n.id, n]));

  function newNode(x, y, patch = {}) {
    return normNode({ id: uid(), x, y, w: 230, title: 'Новая мысль', text: '', ...patch, style: { ...DEF_NODE, ...(patch.style || {}) } });
  }

  // ---------------------------------------------------------------- history
  function snapshot() { return JSON.stringify({ nodes: S.map.nodes, edges: S.map.edges, settings: S.map.settings }); }
  function pushHistory() {
    S.undo.push(snapshot());
    if (S.undo.length > 300) S.undo.shift();
    S.redo = [];
    S.histKey = null;
    updateUndoButtons();
  }
  function pushHistoryGrouped(key) {
    const now = Date.now();
    if (S.histKey !== key || now - S.histTime > 1200) { pushHistory(); S.histKey = key; }
    S.histTime = now;
  }
  function restore(snap) {
    const d = JSON.parse(snap);
    S.map.nodes = d.nodes; S.map.edges = d.edges; S.map.settings = d.settings || S.map.settings;
    const ids = new Set(S.map.nodes.map((n) => n.id));
    S.sel = new Set([...S.sel].filter((id) => ids.has(id)));
    if (S.selEdge && !edgeById(S.selEdge)) S.selEdge = null;
    changed(true);
  }
  function undo() { if (!S.undo.length) return; commitEdit(); S.redo.push(snapshot()); restore(S.undo.pop()); S.histKey = null; updateUndoButtons(); }
  function redo() { if (!S.redo.length) return; commitEdit(); S.undo.push(snapshot()); restore(S.redo.pop()); S.histKey = null; updateUndoButtons(); }
  function updateUndoButtons() {
    $('[data-act="undo"]').disabled = !S.undo.length;
    $('[data-act="redo"]').disabled = !S.redo.length;
  }

  // ---------------------------------------------------------------- saving
  let saveTimer = null, saving = false, pendingSave = false;
  const statusEl = $('#save-status');
  function scheduleSave() {
    statusEl.className = 'saving'; statusEl.textContent = 'Сохранение…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 450);
  }
  async function saveNow() {
    clearTimeout(saveTimer); saveTimer = null;
    if (!S.map) return;
    if (saving) { pendingSave = true; return; }
    saving = true;
    S.map.updatedAt = Date.now();
    try {
      await api.saveMap(S.map);
      statusEl.className = 'ok'; statusEl.textContent = 'Сохранено';
      updateMapMeta();
    } catch (err) {
      statusEl.className = 'error'; statusEl.textContent = 'Ошибка сохранения';
      toast('Не удалось сохранить: ' + err.message, { error: true });
    } finally {
      saving = false;
      if (pendingSave) { pendingSave = false; saveNow(); }
    }
  }
  function updateMapMeta() {
    const m = S.map; if (!m) return;
    let meta = S.maps.find((x) => x.id === m.id);
    if (!meta) { meta = { id: m.id }; S.maps.unshift(meta); }
    Object.assign(meta, { name: m.name, updatedAt: m.updatedAt, createdAt: m.createdAt, nodes: m.nodes.length, edges: m.edges.length,
      words: m.nodes.reduce((a, n) => a + countWords(n.title) + countWords(n.text), 0) });
    renderMapList();
  }
  window.addEventListener('beforeunload', () => {
    if (S.map && (saveTimer || saving)) { commitEdit(); S.map.updatedAt = Date.now(); api.saveMapSync(S.map); }
  });

  /** Вызывать после любого изменения модели. */
  function changed(rebuildInspector = false) {
    render();
    if (rebuildInspector) renderInspector();
    scheduleSave();
  }

  // ---------------------------------------------------------------- viewport
  function applyViewport() {
    const v = S.map.viewport;
    world.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.z})`;
    const g = 24 * v.z;
    stage.style.backgroundSize = `${g}px ${g}px`;
    stage.style.backgroundPosition = `${v.x}px ${v.y}px`;
    $('#zoom-label').textContent = Math.round(v.z * 100) + '%';
    drawMinimapSoon();
  }
  function stageRect() { return stage.getBoundingClientRect(); }
  function toWorld(cx, cy) {
    const r = stageRect(), v = S.map.viewport;
    return { x: (cx - r.left - v.x) / v.z, y: (cy - r.top - v.y) / v.z };
  }
  function zoomAt(cx, cy, factor) {
    const v = S.map.viewport, r = stageRect();
    const nz = clamp(v.z * factor, 0.1, 4);
    const px = cx - r.left, py = cy - r.top;
    v.x = px - (px - v.x) * (nz / v.z);
    v.y = py - (py - v.y) * (nz / v.z);
    v.z = nz;
    applyViewport(); saveViewSoon();
  }
  function zoomCenter(f) { const r = stageRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, f); }
  function bounds(nodes = S.map.nodes) {
    if (!nodes.length) return null;
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const n of nodes) { x1 = Math.min(x1, n.x); y1 = Math.min(y1, n.y); x2 = Math.max(x2, n.x + n.w); y2 = Math.max(y2, n.y + n.h); }
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }
  function fitView(nodes) {
    const b = bounds(nodes); const v = S.map.viewport; const r = stageRect();
    if (!b) { v.x = r.width / 2; v.y = r.height / 2; v.z = 1; applyViewport(); return; }
    const pad = 80;
    v.z = clamp(Math.min((r.width - pad * 2) / b.w, (r.height - pad * 2) / b.h, 1.25), 0.1, 4);
    v.x = r.width / 2 - (b.x + b.w / 2) * v.z;
    v.y = r.height / 2 - (b.y + b.h / 2) * v.z;
    applyViewport(); saveViewSoon();
  }
  function centerOn(n) {
    const v = S.map.viewport, r = stageRect();
    v.x = r.width / 2 - (n.x + n.w / 2) * v.z; v.y = r.height / 2 - (n.y + n.h / 2) * v.z;
    applyViewport(); saveViewSoon();
  }
  function ensureVisible(n) {
    const v = S.map.viewport, r = stageRect();
    const sx = n.x * v.z + v.x, sy = n.y * v.z + v.y, sw = n.w * v.z, sh = n.h * v.z;
    if (sx < 20 || sy < 20 || sx + sw > r.width - 20 || sy + sh > r.height - 20) centerOn(n);
  }
  let viewTimer = null;
  function saveViewSoon() { clearTimeout(viewTimer); viewTimer = setTimeout(() => scheduleSave(), 800); }

  // ---------------------------------------------------------------- rendering: nodes
  function nodeTemplate() {
    return `<div class="node-head"><span class="status-dot"></span><div class="node-title"></div><span class="win-dots"><i></i><i></i><i></i></span></div>
      <div class="node-body"></div><div class="node-tags"></div>
      <div class="handle h-top" data-side="top"></div><div class="handle h-right" data-side="right"></div>
      <div class="handle h-bottom" data-side="bottom"></div><div class="handle h-left" data-side="left"></div>
      <div class="resize" title="Ширина"></div>`;
  }
  function applyNodeVars(el, s) {
    const st = el.style;
    st.setProperty('--bg', s.bg); st.setProperty('--head', s.header); st.setProperty('--border', s.border);
    st.setProperty('--fg', s.color); st.setProperty('--font', `"${s.font}"`);
    st.setProperty('--ts', s.titleSize + 'px'); st.setProperty('--bs', s.textSize + 'px');
    st.setProperty('--bw', s.borderWidth + 'px'); st.setProperty('--tw', s.bold ? '700' : '450');
    st.setProperty('--fst', s.italic ? 'italic' : 'normal'); st.setProperty('--td', s.underline ? 'underline' : 'none');
    st.setProperty('--ta', s.align);
  }
  function nodeClass(n) {
    const s = n.style;
    let c = `node shape-${s.shape}`;
    if (s.glow) c += ' glow';
    if (S.sel.has(n.id)) c += ' selected';
    const mi = S.matches.indexOf(n.id);
    if (mi >= 0) c += ' match' + (mi === S.matchIdx ? ' current' : '');
    if (S.editing && S.editing.id === n.id && S.editing.field === 'text') c += ' editing-text';
    return c;
  }
  function updateNodeEl(el, n) {
    el.className = nodeClass(n);
    el.style.left = n.x + 'px'; el.style.top = n.y + 'px'; el.style.width = n.w + 'px';
    applyNodeVars(el, n.style);
    const t = el.querySelector('.node-title'), b = el.querySelector('.node-body');
    if (document.activeElement !== t && t.textContent !== n.title) t.textContent = n.title;
    if (document.activeElement !== b && b.textContent !== n.text) b.textContent = n.text;
    b.classList.toggle('empty', !n.text);
    const dot = el.querySelector('.status-dot');
    dot.classList.toggle('on', n.status !== 'none');
    dot.style.background = STATUS[n.status].color;
    dot.style.boxShadow = `0 0 8px ${STATUS[n.status].color}`;
    dot.title = STATUS[n.status].label;
    const tagsHtml = n.tags.map((t) => `<span>#${esc(t)}</span>`).join('');
    const tg = el.querySelector('.node-tags');
    if (tg.dataset.h !== tagsHtml) { tg.innerHTML = tagsHtml; tg.dataset.h = tagsHtml; }
  }
  function syncNodes() {
    const seen = new Set();
    S.map.nodes.forEach((n, i) => {
      let el = nodeEls.get(n.id);
      if (!el) {
        el = document.createElement('div');
        el.dataset.id = n.id;
        el.innerHTML = nodeTemplate();
        nodeEls.set(n.id, el);
        nodesLayer.appendChild(el);
      }
      updateNodeEl(el, n);
      el.style.zIndex = String(i + 1);
      seen.add(n.id);
    });
    for (const [id, el] of nodeEls) if (!seen.has(id)) { el.remove(); nodeEls.delete(id); }
    measureAll();
  }
  function measureAll() { for (const n of S.map.nodes) { const el = nodeEls.get(n.id); if (el) n.h = el.offsetHeight; } }
  function measure(n) { const el = nodeEls.get(n.id); if (el) n.h = el.offsetHeight; }
  function moveNodeEls(ids) {
    for (const id of ids) { const n = nodeById(id), el = nodeEls.get(id); if (n && el) { el.style.left = n.x + 'px'; el.style.top = n.y + 'px'; el.style.width = n.w + 'px'; } }
  }
  function refreshClasses() { for (const n of S.map.nodes) { const el = nodeEls.get(n.id); if (el) el.className = nodeClass(n); } drawEdges(); }

  // ---------------------------------------------------------------- rendering: edges
  function edgeGeom(a, b, s) {
    const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    const dx = cb.x - ca.x, dy = cb.y - ca.y;
    const horiz = Math.abs(dx) / ((a.w + b.w) / 2 || 1) >= Math.abs(dy) / ((a.h + b.h) / 2 || 1);
    let p1, p2, n1, n2;
    if (horiz) {
      if (dx >= 0) { p1 = { x: a.x + a.w, y: ca.y }; n1 = { x: 1, y: 0 }; p2 = { x: b.x, y: cb.y }; n2 = { x: -1, y: 0 }; }
      else { p1 = { x: a.x, y: ca.y }; n1 = { x: -1, y: 0 }; p2 = { x: b.x + b.w, y: cb.y }; n2 = { x: 1, y: 0 }; }
    } else if (dy >= 0) { p1 = { x: ca.x, y: a.y + a.h }; n1 = { x: 0, y: 1 }; p2 = { x: cb.x, y: b.y }; n2 = { x: 0, y: -1 }; }
    else { p1 = { x: ca.x, y: a.y }; n1 = { x: 0, y: -1 }; p2 = { x: cb.x, y: b.y + b.h }; n2 = { x: 0, y: 1 }; }
    return pathFor(p1, n1, p2, n2, s.curve, horiz);
  }
  function pathFor(p1, n1, p2, n2, curve, horiz) {
    let d, mid, endDir, startDir;
    if (curve === 'straight') {
      d = `M${p1.x},${p1.y} L${p2.x},${p2.y}`;
      mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const L = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
      endDir = { x: (p2.x - p1.x) / L, y: (p2.y - p1.y) / L }; startDir = { x: -endDir.x, y: -endDir.y };
    } else if (curve === 'step') {
      if (horiz) { const mx = (p1.x + p2.x) / 2; d = `M${p1.x},${p1.y} H${mx} V${p2.y} H${p2.x}`; mid = { x: mx, y: (p1.y + p2.y) / 2 }; }
      else { const my = (p1.y + p2.y) / 2; d = `M${p1.x},${p1.y} V${my} H${p2.x} V${p2.y}`; mid = { x: (p1.x + p2.x) / 2, y: my }; }
      endDir = { x: -n2.x, y: -n2.y }; startDir = { x: -n1.x, y: -n1.y };
    } else {
      const k = Math.max(36, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.42);
      const c1 = { x: p1.x + n1.x * k, y: p1.y + n1.y * k }, c2 = { x: p2.x + n2.x * k, y: p2.y + n2.y * k };
      d = `M${p1.x},${p1.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${p2.x},${p2.y}`;
      mid = { x: (p1.x + 3 * c1.x + 3 * c2.x + p2.x) / 8, y: (p1.y + 3 * c1.y + 3 * c2.y + p2.y) / 8 };
      endDir = { x: -n2.x, y: -n2.y }; startDir = { x: -n1.x, y: -n1.y };
    }
    return { d, mid, p1, p2, endDir, startDir };
  }
  function arrowPoly(tip, dir, w) {
    const L = 9 + w * 2, W = 7 + w * 1.6;
    const bx = tip.x - dir.x * L, by = tip.y - dir.y * L, px = -dir.y, py = dir.x;
    return `${tip.x},${tip.y} ${bx + px * W / 2},${by + py * W / 2} ${bx - px * W / 2},${by - py * W / 2}`;
  }
  function edgeSVG(e, g, selected, labelHalo) {
    const s = e.style;
    const dash = s.dash === 'dashed' ? `${s.width * 4} ${s.width * 3}` : s.dash === 'dotted' ? `0.1 ${s.width * 2.6}` : '';
    let h = `<g class="edge${selected ? ' selected' : ''}" data-id="${esc(e.id)}">`;
    h += `<path class="edge-hit" d="${g.d}"/>`;
    if (selected) h += `<path class="edge-sel" d="${g.d}" stroke-width="${s.width + 8}" stroke-linecap="round"/>`;
    h += `<path class="edge-line" d="${g.d}" fill="none" stroke="${s.color}" stroke-width="${s.width}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
    if (s.arrow !== 'none') h += `<polygon class="edge-arrow" fill="${s.color}" points="${arrowPoly(g.p2, g.endDir, s.width)}"/>`;
    if (s.arrow === 'both') h += `<polygon class="edge-arrow" fill="${s.color}" points="${arrowPoly(g.p1, g.startDir, s.width)}"/>`;
    if (e.label) h += `<text class="edge-label" x="${g.mid.x}" y="${g.mid.y}" text-anchor="middle" dominant-baseline="central" fill="${s.color}" stroke="${labelHalo}">${esc(e.label)}</text>`;
    return h + '</g>';
  }
  function drawEdges() {
    const idx = index();
    let h = '';
    for (const e of S.map.edges) {
      const a = idx.get(e.from), b = idx.get(e.to);
      if (!a || !b) continue;
      h += edgeSVG(e, edgeGeom(a, b, e.style), S.selEdge === e.id, S.map.settings.bg);
    }
    if (tempEdge) {
      const a = idx.get(tempEdge.from);
      if (a) {
        const p1 = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
        h += `<path class="edge-temp" d="M${p1.x},${p1.y} L${tempEdge.x},${tempEdge.y}"/><circle cx="${tempEdge.x}" cy="${tempEdge.y}" r="5" fill="#22d3ee"/>`;
      }
    }
    edgesSvg.innerHTML = h;
    drawMinimapSoon();
  }

  function render() {
    if (!S.map) return;
    stage.style.setProperty('--map-bg', S.map.settings.bg);
    stage.classList.toggle('grid-dots', S.map.settings.grid === 'dots');
    stage.classList.toggle('grid-lines', S.map.settings.grid === 'lines');
    stage.classList.toggle('empty', S.map.nodes.length === 0);
    syncNodes();
    drawEdges();
    renderStatusbar();
  }
  function renderStatusbar() {
    const m = S.map;
    const words = m.nodes.reduce((a, n) => a + countWords(n.title) + countWords(n.text), 0);
    let t = `${m.nodes.length} ${plural(m.nodes.length, 'окошко', 'окошка', 'окошек')} · ${m.edges.length} ${plural(m.edges.length, 'связь', 'связи', 'связей')} · ${words} ${plural(words, 'слово', 'слова', 'слов')}`;
    if (S.sel.size > 1) t += ` · выделено: ${S.sel.size}`;
    $('#sb-left').textContent = t;
  }

  // ---------------------------------------------------------------- minimap
  let mmRaf = 0;
  const mm = $('#minimap');
  function drawMinimapSoon() { if (!mmRaf) mmRaf = requestAnimationFrame(() => { mmRaf = 0; drawMinimap(); }); }
  function minimapTransform() {
    const r = stageRect(), v = S.map.viewport;
    const view = { x: -v.x / v.z, y: -v.y / v.z, w: r.width / v.z, h: r.height / v.z };
    const b = bounds() || view;
    const x1 = Math.min(b.x, view.x), y1 = Math.min(b.y, view.y);
    const x2 = Math.max(b.x + b.w, view.x + view.w), y2 = Math.max(b.y + b.h, view.y + view.h);
    const W = 200, H = 130, pad = 8;
    const sc = Math.min((W - pad * 2) / (x2 - x1 || 1), (H - pad * 2) / (y2 - y1 || 1));
    const ox = pad + ((W - pad * 2) - (x2 - x1) * sc) / 2 - x1 * sc, oy = pad + ((H - pad * 2) - (y2 - y1) * sc) / 2 - y1 * sc;
    return { sc, ox, oy, view };
  }
  function drawMinimap() {
    if (!S.map) return;
    const dpr = window.devicePixelRatio || 1;
    if (mm.width !== 200 * dpr) { mm.width = 200 * dpr; mm.height = 130 * dpr; }
    const c = mm.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, 200, 130);
    const { sc, ox, oy, view } = minimapTransform();
    const idx = index();
    c.lineWidth = 1;
    for (const e of S.map.edges) {
      const a = idx.get(e.from), b = idx.get(e.to); if (!a || !b) continue;
      c.strokeStyle = e.style.color + '99';
      c.beginPath(); c.moveTo(ox + (a.x + a.w / 2) * sc, oy + (a.y + a.h / 2) * sc); c.lineTo(ox + (b.x + b.w / 2) * sc, oy + (b.y + b.h / 2) * sc); c.stroke();
    }
    for (const n of S.map.nodes) {
      c.fillStyle = n.style.header;
      c.globalAlpha = S.sel.has(n.id) ? 1 : 0.75;
      c.fillRect(ox + n.x * sc, oy + n.y * sc, Math.max(2, n.w * sc), Math.max(2, n.h * sc));
    }
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2;
    c.strokeRect(ox + view.x * sc, oy + view.y * sc, view.w * sc, view.h * sc);
  }
  function minimapNavigate(e) {
    const r = mm.getBoundingClientRect();
    const { sc, ox, oy } = minimapTransform();
    const wx = (e.clientX - r.left - ox) / sc, wy = (e.clientY - r.top - oy) / sc;
    const v = S.map.viewport, sr = stageRect();
    v.x = sr.width / 2 - wx * v.z; v.y = sr.height / 2 - wy * v.z;
    applyViewport(); saveViewSoon();
  }
  mm.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); minimapNavigate(e);
    const mv = (ev) => minimapNavigate(ev);
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  });

  // ---------------------------------------------------------------- selection
  function select(ids, { edge = null, keepInspector = false } = {}) {
    S.sel = new Set(ids); S.selEdge = edge;
    refreshClasses(); renderStatusbar();
    if (!keepInspector) renderInspector();
    drawMinimapSoon();
  }
  const selectedNodes = () => S.map.nodes.filter((n) => S.sel.has(n.id));

  // ---------------------------------------------------------------- editing text on canvas
  function startEdit(id, field = 'title') {
    commitEdit();
    const n = nodeById(id), el = nodeEls.get(id); if (!n || !el) return;
    if (!S.sel.has(id) || S.sel.size !== 1) select([id]);
    S.editing = { id, field, orig: n[field] };
    el.className = nodeClass(n);
    const t = el.querySelector(field === 'title' ? '.node-title' : '.node-body');
    t.contentEditable = 'plaintext-only';
    t.focus();
    const r = document.createRange(); r.selectNodeContents(t);
    const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    measure(n); drawEdges();
  }
  function commitEdit(cancel = false) {
    const ed = S.editing; if (!ed) return;
    S.editing = null;
    const n = nodeById(ed.id), el = nodeEls.get(ed.id);
    if (!n || !el) return;
    const t = el.querySelector(ed.field === 'title' ? '.node-title' : '.node-body');
    t.contentEditable = 'false';
    t.removeAttribute('contenteditable');
    let val = t.innerText.replace(/ /g, ' ').replace(/\n+$/, '');
    if (ed.field === 'title') val = val.replace(/\n+/g, ' ').trim();
    if (cancel) val = ed.orig;
    if (val !== n[ed.field]) {
      pushHistory(); n[ed.field] = val;
      t.textContent = val;
      changed(); renderInspector();
    } else {
      t.textContent = n[ed.field];
      render();
    }
    window.getSelection().removeAllRanges();
  }
  nodesLayer.addEventListener('input', (e) => {
    const el = e.target.closest('.node'); if (!el) return;
    const n = nodeById(el.dataset.id); if (n) { measure(n); drawEdges(); }
  });
  nodesLayer.addEventListener('focusout', (e) => {
    if (S.editing && e.target.isContentEditable) setTimeout(() => { if (S.editing && !document.activeElement?.isContentEditable) commitEdit(); }, 0);
  });
  nodesLayer.addEventListener('keydown', (e) => {
    if (!S.editing || !e.target.isContentEditable) return;
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); const id = S.editing.id; commitEdit(true); stage.focus(); select([id]); }
    else if (e.key === 'Enter' && (S.editing.field === 'title' ? !e.shiftKey : e.ctrlKey)) { e.preventDefault(); commitEdit(); stage.focus(); }
    else if (e.key === 'Tab') { e.preventDefault(); const id = S.editing.id; commitEdit(); addChild(id); }
  });

  // ---------------------------------------------------------------- operations
  function addNodeAt(x, y, edit = true) {
    commitEdit();
    pushHistory();
    const last = selectedNodes()[0];
    const n = newNode(x - 115, y - 30, last ? { style: { ...last.style } } : {});
    if (S.map.settings.snap) { n.x = Math.round(n.x / 24) * 24; n.y = Math.round(n.y / 24) * 24; }
    S.map.nodes.push(n);
    changed();
    select([n.id]);
    if (edit) startEdit(n.id, 'title');
    return n;
  }
  function addNodeCenter() {
    const r = stageRect();
    const p = toWorld(r.left + r.width / 2 + (Math.random() - .5) * 80, r.top + r.height / 2 + (Math.random() - .5) * 60);
    addNodeAt(p.x, p.y);
  }
  function childrenOf(id) {
    const idx = index();
    return S.map.edges.filter((e) => e.from === id).map((e) => idx.get(e.to)).filter(Boolean);
  }
  function parentOf(id) { const e = S.map.edges.find((x) => x.to === id); return e ? nodeById(e.from) : null; }
  function edgeStyleFor(p) {
    const prev = S.map.edges.find((e) => e.from === p.id) || S.map.edges.find((e) => e.to === p.id);
    return prev ? { ...prev.style, color: p.style.header } : { ...DEF_EDGE, color: p.style.header };
  }
  function addChild(parentId, below = null) {
    commitEdit();
    const p = nodeById(parentId); if (!p) { addNodeCenter(); return; }
    pushHistory();
    const kids = childrenOf(p.id);
    let x = p.x + p.w + 90, y = p.y;
    if (below) { x = below.x; y = below.y + below.h + 26; }
    else if (kids.length) { const last = kids.reduce((a, k) => (k.y + k.h > a.y + a.h ? k : a)); x = last.x; y = last.y + last.h + 26; }
    const n = newNode(x, y, { style: { ...p.style } });
    S.map.nodes.push(n);
    S.map.edges.push(normEdge({ id: uid(), from: p.id, to: n.id, style: edgeStyleFor(p) }));
    changed();
    select([n.id]);
    ensureVisible(n);
    startEdit(n.id, 'title');
  }
  function addSibling(id) {
    const n = nodeById(id); if (!n) return;
    const p = parentOf(id);
    if (p) addChild(p.id, n);
    else {
      commitEdit(); pushHistory();
      const s = newNode(n.x, n.y + n.h + 30, { style: { ...n.style } });
      S.map.nodes.push(s); changed(); select([s.id]); ensureVisible(s); startEdit(s.id);
    }
  }
  function connect(fromId, toId) {
    if (fromId === toId) return false;
    if (S.map.edges.some((e) => (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId))) { toast('Эти окошки уже связаны'); return false; }
    const a = nodeById(fromId);
    pushHistory();
    const e = normEdge({ id: uid(), from: fromId, to: toId, style: edgeStyleFor(a) });
    S.map.edges.push(e);
    changed();
    return e;
  }
  function deleteSelection() {
    commitEdit();
    if (S.selEdge) {
      pushHistory();
      S.map.edges = S.map.edges.filter((e) => e.id !== S.selEdge);
      S.selEdge = null; changed(true); return;
    }
    if (!S.sel.size) return;
    pushHistory();
    S.map.nodes = S.map.nodes.filter((n) => !S.sel.has(n.id));
    S.map.edges = S.map.edges.filter((e) => !S.sel.has(e.from) && !S.sel.has(e.to));
    S.sel.clear();
    changed(true);
  }
  function copySelection() {
    const nodes = selectedNodes(); if (!nodes.length) return false;
    const ids = new Set(nodes.map((n) => n.id));
    S.clipboard = { nodes: clone(nodes), edges: clone(S.map.edges.filter((e) => ids.has(e.from) && ids.has(e.to))) };
    S.pasteShift = 0;
    return true;
  }
  function paste(at) {
    if (!S.clipboard) return;
    commitEdit(); pushHistory();
    S.pasteShift += 30;
    const map = new Map();
    const b = bounds(S.clipboard.nodes);
    const dx = at ? at.x - b.x : S.pasteShift, dy = at ? at.y - b.y : S.pasteShift;
    const nn = S.clipboard.nodes.map((n) => { const c = normNode({ ...clone(n), id: uid(), x: n.x + dx, y: n.y + dy, created: Date.now() }); map.set(n.id, c.id); return c; });
    const ne = S.clipboard.edges.map((e) => normEdge({ ...clone(e), id: uid(), from: map.get(e.from), to: map.get(e.to) }));
    S.map.nodes.push(...nn); S.map.edges.push(...ne);
    changed(); select(nn.map((n) => n.id));
  }
  function duplicate() { if (copySelection()) paste(); }
  function bringToFront() {
    if (!S.sel.size) return;
    pushHistory();
    const sel = S.map.nodes.filter((n) => S.sel.has(n.id));
    S.map.nodes = S.map.nodes.filter((n) => !S.sel.has(n.id)).concat(sel);
    changed();
  }
  function reverseEdge(id) {
    const e = edgeById(id); if (!e) return;
    pushHistory(); [e.from, e.to] = [e.to, e.from]; changed();
  }

  // ---------------------------------------------------------------- tree / layout
  function buildForest() {
    const idx = index();
    const out = new Map(S.map.nodes.map((n) => [n.id, []]));
    const indeg = new Map(S.map.nodes.map((n) => [n.id, 0]));
    for (const e of S.map.edges) { if (out.has(e.from) && idx.has(e.to)) { out.get(e.from).push(e.to); indeg.set(e.to, indeg.get(e.to) + 1); } }
    const byPos = (a, b) => idx.get(a).y - idx.get(b).y || idx.get(a).x - idx.get(b).x;
    for (const arr of out.values()) arr.sort(byPos);
    const visited = new Set(), children = new Map(), roots = [];
    const walk = (id) => {
      visited.add(id); const kids = [];
      for (const k of out.get(id)) if (!visited.has(k)) { kids.push(k); walk(k); }
      children.set(id, kids);
    };
    const candidates = S.map.nodes.map((n) => n.id).sort((a, b) => indeg.get(a) - indeg.get(b) || out.get(b).length - out.get(a).length || byPos(a, b));
    const zeroIn = candidates.filter((id) => indeg.get(id) === 0).sort(byPos);
    for (const id of zeroIn) if (!visited.has(id)) { roots.push(id); walk(id); }
    for (const id of candidates) if (!visited.has(id)) { roots.push(id); walk(id); }
    return { roots, children, idx };
  }
  function autoLayout() {
    if (!S.map.nodes.length) return;
    commitEdit(); pushHistory();
    const { roots, children, idx } = buildForest();
    const GX = 90, GY = 22, sub = new Map();
    const size = (id) => {
      const n = idx.get(id), kids = children.get(id);
      const s = kids.length ? Math.max(n.h, kids.reduce((a, k) => a + size(k), 0) + GY * (kids.length - 1)) : n.h;
      sub.set(id, s); return s;
    };
    const place = (id, x, top) => {
      const n = idx.get(id), kids = children.get(id), s = sub.get(id);
      n.x = x; n.y = top + (s - n.h) / 2;
      const total = kids.reduce((a, k) => a + sub.get(k), 0) + GY * Math.max(0, kids.length - 1);
      let y = top + (s - total) / 2;
      const colX = x + n.w + GX;
      for (const k of kids) { place(k, colX, y); y += sub.get(k) + GY; }
    };
    const first = idx.get(roots[0]);
    let top = first.y, x0 = first.x;
    for (const r of roots) { size(r); place(r, x0, top); top += sub.get(r) + 70; }
    changed();
    fitView();
  }

  // ---------------------------------------------------------------- pointer interaction
  stage.addEventListener('pointerdown', (e) => {
    hidePop();
    if (e.target.closest('#minimap, #zoom-ctl, #searchbar')) return;
    if (e.target.isContentEditable) return;
    const wp = toWorld(e.clientX, e.clientY);
    const nodeEl = e.target.closest('.node');
    const handle = e.target.closest('.handle');
    const resize = e.target.closest('.resize');
    const edgeEl = e.target.closest('.edge');

    if (e.button === 1 || (e.button === 0 && spaceDown)) {
      e.preventDefault();
      drag = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: S.map.viewport.x, vy: S.map.viewport.y };
      stage.classList.add('panning'); return;
    }
    if (e.button !== 0) return;
    commitEdit();
    stage.focus({ preventScroll: true });

    if (handle && nodeEl) {
      e.preventDefault();
      drag = { type: 'connect', from: nodeEl.dataset.id, sx: e.clientX, sy: e.clientY };
      tempEdge = { from: nodeEl.dataset.id, x: wp.x, y: wp.y };
      stage.classList.add('connecting');
      drawEdges(); return;
    }
    if (resize && nodeEl) {
      e.preventDefault();
      const n = nodeById(nodeEl.dataset.id);
      drag = { type: 'resize', id: n.id, start: wp, w: n.w, pushed: false }; return;
    }
    if (nodeEl) {
      const id = nodeEl.dataset.id;
      if (e.shiftKey || e.ctrlKey) {
        const s = new Set(S.sel); s.has(id) ? s.delete(id) : s.add(id); select([...s]);
      } else if (!S.sel.has(id)) select([id]);
      else if (S.selEdge) select([...S.sel]);
      const orig = new Map(selectedNodes().map((n) => [n.id, { x: n.x, y: n.y }]));
      drag = { type: 'move', start: wp, orig, moved: false, clickId: id, additive: e.shiftKey || e.ctrlKey };
      return;
    }
    if (edgeEl) { select([], { edge: edgeEl.dataset.id }); return; }

    if (e.shiftKey || e.ctrlKey) {
      drag = { type: 'box', start: wp, sx: e.clientX, sy: e.clientY, base: new Set(S.sel) };
    } else {
      if (S.sel.size || S.selEdge) select([]);
      drag = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: S.map.viewport.x, vy: S.map.viewport.y, moved: false };
      stage.classList.add('panning');
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const v = S.map.viewport;
    if (drag.type === 'pan') {
      v.x = drag.vx + (e.clientX - drag.sx); v.y = drag.vy + (e.clientY - drag.sy);
      drag.moved = true; applyViewport(); return;
    }
    const wp = toWorld(e.clientX, e.clientY);
    if (drag.type === 'move') {
      let dx = wp.x - drag.start.x, dy = wp.y - drag.start.y;
      if (!drag.moved && Math.hypot(dx * v.z, dy * v.z) < 3) return;
      if (!drag.moved) { pushHistory(); drag.moved = true; }
      for (const [id, o] of drag.orig) {
        const n = nodeById(id); if (!n) continue;
        let nx = o.x + dx, ny = o.y + dy;
        if (S.map.settings.snap) { nx = Math.round(nx / 24) * 24; ny = Math.round(ny / 24) * 24; }
        n.x = nx; n.y = ny;
      }
      moveNodeEls(drag.orig.keys()); drawEdges();
    } else if (drag.type === 'resize') {
      const n = nodeById(drag.id); if (!n) return;
      if (!drag.pushed) { pushHistory(); drag.pushed = true; }
      n.w = clamp(Math.round(drag.w + (wp.x - drag.start.x)), 110, 1600);
      moveNodeEls([n.id]); measure(n); drawEdges();
    } else if (drag.type === 'connect') {
      tempEdge.x = wp.x; tempEdge.y = wp.y;
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.node');
      $$('.node.drop-target').forEach((el) => { if (el !== over) el.classList.remove('drop-target'); });
      if (over && over.dataset.id !== drag.from) over.classList.add('drop-target');
      drawEdges();
    } else if (drag.type === 'box') {
      const r = stageRect();
      const x1 = Math.min(drag.sx, e.clientX), y1 = Math.min(drag.sy, e.clientY);
      const sr = $('#sel-rect');
      Object.assign(sr.style, { display: 'block', left: x1 - r.left + 'px', top: y1 - r.top + 'px', width: Math.abs(e.clientX - drag.sx) + 'px', height: Math.abs(e.clientY - drag.sy) + 'px' });
      const bx1 = Math.min(drag.start.x, wp.x), by1 = Math.min(drag.start.y, wp.y), bx2 = Math.max(drag.start.x, wp.x), by2 = Math.max(drag.start.y, wp.y);
      const s = new Set(drag.base);
      for (const n of S.map.nodes) if (n.x < bx2 && n.x + n.w > bx1 && n.y < by2 && n.y + n.h > by1) s.add(n.id);
      S.sel = s; refreshClasses(); renderStatusbar();
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    stage.classList.remove('panning', 'connecting');
    if (d.type === 'pan') { if (d.moved) saveViewSoon(); }
    else if (d.type === 'move') {
      if (d.moved) changed();
      else if (!d.additive && S.sel.size > 1) select([d.clickId]);
    } else if (d.type === 'resize') { if (d.pushed) changed(); }
    else if (d.type === 'connect') {
      tempEdge = null;
      $$('.node.drop-target').forEach((el) => el.classList.remove('drop-target'));
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.node');
      if (over && over.dataset.id !== d.from) {
        const edge = connect(d.from, over.dataset.id);
        if (edge) select([], { edge: edge.id }); else drawEdges();
      } else if (!over && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 40) {
        // отпустили на пустом месте — создаём новое окошко, сразу связанное
        const p = nodeById(d.from), wp = toWorld(e.clientX, e.clientY);
        pushHistory();
        const n = newNode(wp.x - 115, wp.y - 30, { style: { ...p.style } });
        S.map.nodes.push(n);
        S.map.edges.push(normEdge({ id: uid(), from: p.id, to: n.id, style: edgeStyleFor(p) }));
        changed(); select([n.id]); startEdit(n.id);
      } else drawEdges();
    } else if (d.type === 'box') {
      $('#sel-rect').style.display = 'none';
      select([...S.sel]);
    }
  });

  stage.addEventListener('dblclick', (e) => {
    if (e.target.closest('#minimap, #zoom-ctl, #searchbar')) return;
    const nodeEl = e.target.closest('.node');
    if (nodeEl) {
      if (e.target.closest('.handle, .resize')) return;
      const field = e.target.closest('.node-body, .node-tags') ? 'text' : (e.target.closest('.node-title, .node-head') ? 'title' : 'text');
      startEdit(nodeEl.dataset.id, field); return;
    }
    const edgeEl = e.target.closest('.edge');
    if (edgeEl) { select([], { edge: edgeEl.dataset.id }); setTimeout(() => $('#edge-label')?.focus(), 30); return; }
    const p = toWorld(e.clientX, e.clientY);
    addNodeAt(p.x, p.y);
  });

  stage.addEventListener('wheel', (e) => {
    if (e.target.closest('#minimap, #searchbar')) return;
    if (e.target.isContentEditable && !e.ctrlKey) return;
    e.preventDefault();
    const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomAt(e.clientX, e.clientY, Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.0015)));
  }, { passive: false });

  stage.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (e.target.isContentEditable) return;
    commitEdit();
    const nodeEl = e.target.closest('.node'), edgeEl = e.target.closest('.edge');
    const wp = toWorld(e.clientX, e.clientY);
    if (nodeEl) {
      const id = nodeEl.dataset.id;
      if (!S.sel.has(id)) select([id]);
      const multi = S.sel.size > 1;
      showMenu(e.clientX, e.clientY, [
        !multi && { icon: 'edit', label: 'Редактировать заголовок', k: 'F2', fn: () => startEdit(id, 'title') },
        !multi && { icon: 'file', label: 'Редактировать текст', fn: () => startEdit(id, 'text') },
        !multi && { icon: 'branch', label: 'Добавить ветку', k: 'Tab', fn: () => addChild(id) },
        !multi && { icon: 'plus', label: 'Добавить соседа', k: 'Enter', fn: () => addSibling(id) },
        '-',
        { icon: 'copy', label: 'Дублировать', k: 'Ctrl+D', fn: duplicate },
        { icon: 'copy', label: 'Копировать', k: 'Ctrl+C', fn: copySelection },
        { icon: 'front', label: 'На передний план', fn: bringToFront },
        { icon: 'fit', label: 'Показать выделенное', fn: () => fitView(selectedNodes()) },
        '-',
        { icon: 'trash', label: multi ? `Удалить (${S.sel.size})` : 'Удалить', k: 'Del', danger: true, fn: deleteSelection }
      ]);
    } else if (edgeEl) {
      const id = edgeEl.dataset.id;
      select([], { edge: id });
      showMenu(e.clientX, e.clientY, [
        { icon: 'edit', label: 'Подпись связи', fn: () => setTimeout(() => $('#edge-label')?.focus(), 30) },
        { icon: 'swap', label: 'Развернуть направление', fn: () => reverseEdge(id) },
        '-',
        { icon: 'trash', label: 'Удалить связь', k: 'Del', danger: true, fn: deleteSelection }
      ]);
    } else {
      showMenu(e.clientX, e.clientY, [
        { icon: 'plus', label: 'Новое окошко здесь', fn: () => addNodeAt(wp.x, wp.y) },
        S.clipboard && { icon: 'copy', label: 'Вставить', k: 'Ctrl+V', fn: () => paste(wp) },
        '-',
        { icon: 'tree', label: 'Выстроить деревом', fn: autoLayout },
        { icon: 'fit', label: 'Показать всё', k: 'Ctrl+0', fn: () => fitView() },
        { icon: 'search', label: 'Поиск', k: 'Ctrl+F', fn: openSearch }
      ]);
    }
  });

  // ---------------------------------------------------------------- keyboard
  const isTyping = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  window.addEventListener('keydown', (e) => {
    const ctrl = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (overlay.childElementCount) { if (e.key === 'Escape') closeModal(); return; }
    if (ctrl && k === 's') { e.preventDefault(); commitEdit(); saveNow(); toast('Сохранено'); return; }
    if (ctrl && k === 'f') { e.preventDefault(); openSearch(); return; }
    if (isTyping(e.target)) return;
    if (ctrl && k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (ctrl && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
    else if (ctrl && k === 'a') { e.preventDefault(); select(S.map.nodes.map((n) => n.id)); }
    else if (ctrl && k === 'c') { copySelection(); }
    else if (ctrl && k === 'x') { if (copySelection()) deleteSelection(); }
    else if (ctrl && k === 'v') { paste(); }
    else if (ctrl && k === 'd') { e.preventDefault(); duplicate(); }
    else if (ctrl && k === 'n') { e.preventDefault(); e.shiftKey ? createMap() : addNodeCenter(); }
    else if (ctrl && (k === '0')) { e.preventDefault(); fitView(); }
    else if (ctrl && (k === '=' || k === '+')) { e.preventDefault(); zoomCenter(1.2); }
    else if (ctrl && k === '-') { e.preventDefault(); zoomCenter(1 / 1.2); }
    else if (e.key === 'Tab') { e.preventDefault(); const n = selectedNodes()[0]; n ? addChild(n.id) : addNodeCenter(); }
    else if (e.key === 'Enter') { const n = selectedNodes(); if (n.length === 1) { e.preventDefault(); e.shiftKey ? startEdit(n[0].id, 'text') : addSibling(n[0].id); } }
    else if (e.key === 'F2') { const n = selectedNodes(); if (n.length === 1) { e.preventDefault(); startEdit(n[0].id, 'title'); } }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelection(); }
    else if (e.key === 'Escape') { hidePop(); closeSearch(); select([]); }
    else if (e.key === ' ' && !spaceDown) { spaceDown = true; stage.classList.add('space-pan'); e.preventDefault(); }
    else if (e.key.startsWith('Arrow') && S.sel.size) {
      e.preventDefault();
      const step = e.shiftKey ? 1 : 12;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      pushHistoryGrouped('nudge');
      for (const n of selectedNodes()) { n.x += d[0]; n.y += d[1]; }
      moveNodeEls(S.sel); drawEdges(); scheduleSave();
    }
  });
  window.addEventListener('keyup', (e) => { if (e.key === ' ') { spaceDown = false; stage.classList.remove('space-pan'); } });
  window.addEventListener('blur', () => { spaceDown = false; stage.classList.remove('space-pan'); });

  // ---------------------------------------------------------------- search
  const searchbar = $('#searchbar'), searchInput = $('#search-input');
  function openSearch() { searchbar.hidden = false; searchInput.focus(); searchInput.select(); runSearch(); }
  function closeSearch() { if (searchbar.hidden) return; searchbar.hidden = true; S.matches = []; S.matchIdx = -1; refreshClasses(); stage.focus(); }
  function runSearch() {
    const q = searchInput.value.trim().toLowerCase();
    S.matches = q ? S.map.nodes.filter((n) => (n.title + '\n' + n.text + '\n' + n.tags.join(' ')).toLowerCase().includes(q)).map((n) => n.id) : [];
    S.matchIdx = S.matches.length ? 0 : -1;
    $('#search-count').textContent = q ? (S.matches.length ? `1/${S.matches.length}` : '0') : '';
    refreshClasses();
    if (S.matches.length) centerOn(nodeById(S.matches[0]));
  }
  searchInput.addEventListener('input', runSearch);
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
    if (e.key === 'Enter' && S.matches.length) {
      e.preventDefault();
      S.matchIdx = (S.matchIdx + (e.shiftKey ? -1 : 1) + S.matches.length) % S.matches.length;
      $('#search-count').textContent = `${S.matchIdx + 1}/${S.matches.length}`;
      refreshClasses(); centerOn(nodeById(S.matches[S.matchIdx]));
    }
  });

  // ---------------------------------------------------------------- popovers / menus
  let popEl = null;
  function hidePop() { if (popEl) { popEl.remove(); popEl = null; } }
  function placePop(el, x, y) {
    document.body.appendChild(el);
    const r = el.getBoundingClientRect();
    el.style.left = clamp(x, 8, window.innerWidth - r.width - 8) + 'px';
    el.style.top = clamp(y, 8, window.innerHeight - r.height - 8) + 'px';
    popEl = el;
  }
  function showMenu(x, y, items) {
    hidePop();
    const el = document.createElement('div'); el.className = 'pop';
    const fns = [];
    el.innerHTML = items.filter(Boolean).map((it) => {
      if (it === '-') return '<div class="mi-sep"></div>';
      if (it.title) return `<div class="mi-title">${esc(it.title)}</div>`;
      fns.push(it.fn);
      return `<button class="mi${it.danger ? ' danger' : ''}" data-i="${fns.length - 1}">${icon(it.icon)}<span>${esc(it.label)}</span>${it.k ? `<span class="k">${esc(it.k)}</span>` : ''}</button>`;
    }).join('');
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { hidePop(); fns[+b.dataset.i](); } });
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    placePop(el, x, y);
  }
  document.addEventListener('pointerdown', (e) => { if (popEl && !popEl.contains(e.target)) hidePop(); });

  function fontPicker(anchor, current, onPick) {
    hidePop();
    const el = document.createElement('div'); el.className = 'pop font-pop';
    el.innerHTML = `<input class="field" placeholder="Поиск или любое имя шрифта…" spellcheck="false"><div class="font-list"></div>
      <button class="mi" data-sys>${icon('search')}<span>Загрузить все шрифты Windows</span></button>`;
    const list = el.querySelector('.font-list'), inp = el.querySelector('input');
    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      const fonts = S.fonts.filter((f) => f.toLowerCase().includes(q));
      const custom = q && !S.fonts.some((f) => f.toLowerCase() === q) ? [inp.value.trim()] : [];
      list.innerHTML = custom.concat(fonts).slice(0, 400).map((f) => `<div class="font-item${f === current ? ' on' : ''}" data-f="${esc(f)}" style="font-family:'${esc(safeFont(f))}', 'Segoe UI'">${esc(f)}</div>`).join('');
    };
    inp.addEventListener('input', draw);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && inp.value.trim()) { onPick(safeFont(inp.value.trim())); hidePop(); } if (e.key === 'Escape') hidePop(); });
    list.addEventListener('click', (e) => { const it = e.target.closest('[data-f]'); if (it) { onPick(safeFont(it.dataset.f)); hidePop(); } });
    el.querySelector('[data-sys]').addEventListener('click', async () => { await loadSystemFonts(); draw(); });
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    const r = anchor.getBoundingClientRect();
    placePop(el, r.left, r.bottom + 6);
    draw(); inp.focus();
    setTimeout(() => list.querySelector('.on')?.scrollIntoView({ block: 'center' }), 0);
  }
  async function loadSystemFonts() {
    try {
      if (!window.queryLocalFonts) throw new Error('нет доступа');
      const fonts = await window.queryLocalFonts();
      const fams = [...new Set(fonts.map((f) => f.family))];
      S.fonts = [...new Set([...BASE_FONTS, ...fams])].sort((a, b) => a.localeCompare(b));
      toast(`Найдено шрифтов: ${fams.length}`);
    } catch (_) {
      toast('Не удалось получить список шрифтов системы — можно просто ввести имя шрифта вручную');
    }
  }

  // ---------------------------------------------------------------- modals & toasts
  function modal(title, bodyHtml, { wide = false, buttons = [] } = {}) {
    return new Promise((resolve) => {
      const back = document.createElement('div'); back.className = 'modal-back';
      back.innerHTML = `<div class="modal${wide ? ' wide' : ''}"><div class="modal-h"><h2>${esc(title)}</h2><button class="icon-btn" data-x>${icon('close')}</button></div>
        <div class="modal-c">${bodyHtml}</div>${buttons.length ? `<div class="modal-f">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-b="${i}">${esc(b.label)}</button>`).join('')}</div>` : ''}</div>`;
      const done = (v) => { back.remove(); resolve(v); };
      back._done = done;
      back.addEventListener('pointerdown', (e) => { if (e.target === back) done(null); });
      back.querySelector('[data-x]').addEventListener('click', () => done(null));
      back.querySelectorAll('[data-b]').forEach((b) => b.addEventListener('click', () => done(buttons[+b.dataset.b].value(back))));
      back.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') { const p = buttons.find((b) => b.primary); if (p) done(p.value(back)); }
      });
      overlay.appendChild(back);
      setTimeout(() => (back.querySelector('input') || back.querySelector('.btn.accent'))?.focus(), 20);
    });
  }
  function closeModal() { const m = overlay.lastElementChild; if (m) m._done(null); }
  const confirmBox = (title, text, okLabel = 'Удалить') => modal(title, `<p>${esc(text)}</p>`, {
    buttons: [{ label: 'Отмена', value: () => false }, { label: okLabel, cls: 'accent', value: () => true, primary: true }]
  });
  const promptBox = (title, value) => modal(title, `<input class="field" value="${esc(value)}" maxlength="120">`, {
    buttons: [{ label: 'Отмена', value: () => null }, { label: 'Готово', cls: 'accent', primary: true, value: (b) => b.querySelector('input').value.trim() || null }]
  });
  function toast(text, { error = false, action = null, ms = 3200 } = {}) {
    const t = document.createElement('div'); t.className = 'toast' + (error ? ' err' : '');
    t.innerHTML = `<span>${esc(text)}</span>`;
    if (action) for (const a of [].concat(action)) {
      const b = document.createElement('button'); b.textContent = a.label; b.onclick = () => { a.fn(); t.remove(); }; t.appendChild(b);
    }
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), action ? ms * 2 : ms);
  }

  // ---------------------------------------------------------------- inspector
  function swatchesHtml(key, colors, current) {
    return `<div class="swatches">${colors.map((c) => `<button class="sw${c.toLowerCase() === String(current).toLowerCase() ? ' on' : ''}" style="background:${c}" data-sw="${key}" data-c="${c}" title="${c}"></button>`).join('')}</div>`;
  }
  function colorRow(label, key, val) {
    return `<div class="color-row"><span class="lbl">${label}</span><input type="color" class="cpick" data-color="${key}" value="${val.slice(0, 7)}"><input class="field hex" data-hex="${key}" value="${val}" maxlength="9" spellcheck="false"></div>`;
  }
  function seg(key, opts, cur) {
    return `<div class="seg">${Object.entries(opts).map(([v, l]) => `<button class="${String(v) === String(cur) ? 'on' : ''}" data-seg="${key}" data-v="${v}" title="${typeof l === 'string' && !l.startsWith('<') ? esc(l) : ''}">${l}</button>`).join('')}</div>`;
  }
  function rangeRow(label, key, val, min, max) {
    return `<div class="row"><label>${label}</label><input type="range" class="range" data-range="${key}" min="${min}" max="${max}" value="${val}"><span class="rv">${val}</span></div>`;
  }
  function toggleRow(label, key, on) {
    return `<label class="toggle"><span>${label}</span><input type="checkbox" data-toggle="${key}"${on ? ' checked' : ''}><span class="knob"></span></label>`;
  }

  function renderInspector() {
    if (!S.map) { inspector.innerHTML = ''; return; }
    const nodes = selectedNodes();
    if (S.selEdge && edgeById(S.selEdge)) inspector.innerHTML = edgeInspector(edgeById(S.selEdge));
    else if (nodes.length) inspector.innerHTML = nodeInspector(nodes);
    else inspector.innerHTML = mapInspector();
    hydrateIcons(inspector);
  }

  function nodeInspector(nodes) {
    const n = nodes[0], s = n.style, multi = nodes.length > 1;
    let h = `<div class="ins-head"><span class="badge">${icon('node')}</span><div><h3>${multi ? `Выделено окошек: ${nodes.length}` : 'Окошко'}</h3><small>${multi ? 'Стиль применится ко всем' : 'Создано ' + fmtDate(n.created)}</small></div></div>`;
    if (!multi) {
      h += `<div class="sec"><div class="sec-t">Содержимое</div>
        <div class="row"><input class="field" data-text="title" value="${esc(n.title)}" placeholder="Заголовок"></div>
        <div class="row"><textarea class="field" data-text="text" placeholder="Текст, заметки, детали…" rows="4">${esc(n.text)}</textarea></div>
        <div class="row"><input class="field" data-text="tags" value="${esc(n.tags.join(', '))}" placeholder="Теги через запятую"></div>
        <div class="row"><label>Статус</label><select class="field" data-select="status">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === n.status ? ' selected' : ''}>${v.label}</option>`).join('')}</select></div>
      </div>`;
    } else {
      h += `<div class="sec"><div class="row"><label>Статус</label><select class="field" data-select="status"><option value="">—</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></div></div>`;
    }
    h += `<div class="sec"><div class="sec-t">Готовые стили</div><div class="presets">${PRESETS.map((p, i) => `<button class="preset" data-preset="${i}" style="background:${p.s.bg};color:${p.s.color};border-color:${p.s.border};--h:${p.s.header}">${p.name}</button>`).join('')}</div></div>`;
    h += `<div class="sec"><div class="sec-t">Цвета</div>
      ${colorRow('Акцент', 'header', s.header)}${swatchesHtml('header', PALETTE, s.header)}
      ${colorRow('Фон', 'bg', s.bg)}${swatchesHtml('bg', BG_PALETTE, s.bg)}
      ${colorRow('Текст', 'color', s.color)}${swatchesHtml('color', ['#ffffff', '#ececf1', '#a1a1aa', '#000000', '#1c1917', '#fde68a', '#c4b5fd', '#a5f3fc'], s.color)}
      ${colorRow('Рамка', 'border', s.border)}
    </div>`;
    h += `<div class="sec"><div class="sec-t">Шрифт</div>
      <div class="row"><button class="field font-btn" data-font style="font-family:'${esc(s.font)}','Segoe UI'"><span>${esc(s.font)}</span>${icon('search')}</button></div>
      ${rangeRow('Заголовок', 'titleSize', s.titleSize, 9, 64)}
      ${rangeRow('Текст', 'textSize', s.textSize, 8, 40)}
      <div class="row">${seg('style-bold', { 1: icon('bold') }, s.bold ? 1 : 0)}${seg('style-italic', { 1: icon('italic') }, s.italic ? 1 : 0)}${seg('style-underline', { 1: icon('underline') }, s.underline ? 1 : 0)}</div>
      <div class="row">${seg('align', { left: icon('alignL'), center: icon('alignC'), right: icon('alignR') }, s.align)}</div>
    </div>`;
    h += `<div class="sec"><div class="sec-t">Форма</div>
      <div class="row">${seg('shape', SHAPES, s.shape)}</div>
      ${rangeRow('Рамка', 'borderWidth', s.borderWidth, 0, 8)}
      ${rangeRow('Ширина', 'w', Math.round(n.w), 110, 900)}
      ${toggleRow('Неоновое свечение', 'glow', s.glow)}
    </div>`;
    h += `<div class="sec"><div class="sec-t">Действия</div><div class="btn-grid">
      ${!multi ? `<button class="btn" data-act="add-child">${icon('branch')}Ветка</button>` : ''}
      <button class="btn" data-act="duplicate">${icon('copy')}Дублировать</button>
      <button class="btn" data-act="front">${icon('front')}Наверх</button>
      <button class="btn danger" data-act="delete">${icon('trash')}Удалить</button>
    </div></div>`;
    return h;
  }

  function edgeInspector(e) {
    const s = e.style, a = nodeById(e.from), b = nodeById(e.to);
    return `<div class="ins-head"><span class="badge">${icon('link')}</span><div><h3>Связь</h3><small>${esc(a?.title || '…')} → ${esc(b?.title || '…')}</small></div></div>
      <div class="sec"><div class="sec-t">Подпись</div><div class="row"><input id="edge-label" class="field" data-edge-text="label" value="${esc(e.label)}" placeholder="Например: «потому что», «зависит от»…"></div></div>
      <div class="sec"><div class="sec-t">Цвет</div>${colorRow('Линия', 'e-color', s.color)}${swatchesHtml('e-color', PALETTE, s.color)}</div>
      <div class="sec"><div class="sec-t">Линия</div>
        ${rangeRow('Толщина', 'e-width', s.width, 1, 12)}
        <div class="row"><label>Тип</label>${seg('e-dash', { solid: 'Сплошная', dashed: 'Штрих', dotted: 'Точки' }, s.dash)}</div>
        <div class="row"><label>Форма</label>${seg('e-curve', { curved: 'Кривая', straight: 'Прямая', step: 'Ступень' }, s.curve)}</div>
        <div class="row"><label>Стрелка</label>${seg('e-arrow', { none: 'Нет', end: '→', both: '↔' }, s.arrow)}</div>
      </div>
      <div class="sec"><div class="sec-t">Действия</div><div class="btn-grid">
        <button class="btn" data-act="reverse">${icon('swap')}Развернуть</button>
        <button class="btn danger" data-act="delete">${icon('trash')}Удалить</button>
      </div></div>`;
  }

  function mapInspector() {
    const m = S.map, st = computeStats(m);
    return `<div class="ins-head"><span class="badge">${icon('map')}</span><div><h3>Схема</h3><small>Изменена ${fmtDate(m.updatedAt)}</small></div></div>
      <div class="sec"><div class="mini-stats">
        <div class="ms"><b>${st.nodes}</b><span>окошек</span></div><div class="ms"><b>${st.edges}</b><span>связей</span></div><div class="ms"><b>${st.words}</b><span>слов</span></div>
      </div><button class="btn accent" style="width:100%" data-act="stats">${icon('chart')}Подробная статистика</button></div>
      <div class="sec"><div class="sec-t">Фон поля</div>${colorRow('Цвет', 'm-bg', m.settings.bg)}${swatchesHtml('m-bg', MAP_BGS, m.settings.bg)}
        <div class="row"><label>Сетка</label>${seg('m-grid', { dots: 'Точки', lines: 'Линии', none: 'Нет' }, m.settings.grid)}</div>
        ${toggleRow('Привязка к сетке', 'm-snap', m.settings.snap)}
      </div>
      <div class="sec"><div class="sec-t">Как работать</div>
        <p class="note">• Двойной клик по полю — новое окошко<br>• Тяни кружок на краю окошка к другому — связь; на пустое место — новая ветка<br>• Tab — ветка, Enter — соседнее окошко<br>• Двойной клик по окошку — редактировать текст<br>• Shift + рамка — выделить несколько<br>• ПКМ — контекстное меню</p>
      </div>
      <div class="sec"><div class="sec-t">Приватность</div>
        <p class="note">Схемы хранятся только на этом компьютере и никуда не отправляются — сеть в приложении полностью отключена.<br><code>${esc(S.info.dataDir)}</code></p>
        <button class="btn" style="width:100%;margin-bottom:8px" data-act="open-data">${icon('folder')}Открыть папку с данными</button>
        <button class="btn" style="width:100%" data-act="desktop-shortcut">${icon('desktop')}Создать ярлык на рабочем столе</button>
      </div>`;
  }

  // inspector events
  function applyNodes(mut, key) {
    const nodes = selectedNodes(); if (!nodes.length) return;
    pushHistoryGrouped(key);
    nodes.forEach(mut);
    render(); scheduleSave();
  }
  function applyEdge(mut, key) {
    const e = edgeById(S.selEdge); if (!e) return;
    pushHistoryGrouped(key); mut(e); drawEdges(); scheduleSave();
  }
  function applyMap(mut, key) { pushHistoryGrouped(key); mut(S.map.settings); render(); scheduleSave(); }
  function setColor(key, c, fromInput) {
    if (!HEX_RE.test(c)) return;
    if (key.startsWith('e-')) applyEdge((e) => { e.style.color = c; }, 'ecolor');
    else if (key === 'm-bg') applyMap((s) => { s.bg = c; }, 'mbg');
    else applyNodes((n) => { n.style[key] = c; }, 'c-' + key);
    // синхронизация контролов
    $$(`[data-color="${key}"]`, inspector).forEach((i) => { if (i !== fromInput) i.value = c.slice(0, 7); });
    $$(`[data-hex="${key}"]`, inspector).forEach((i) => { if (i !== fromInput) i.value = c; });
    $$(`[data-sw="${key}"]`, inspector).forEach((b) => b.classList.toggle('on', b.dataset.c.toLowerCase() === c.toLowerCase()));
  }

  inspector.addEventListener('input', (e) => {
    const t = e.target, d = t.dataset;
    if (d.color) setColor(d.color, t.value, t);
    else if (d.hex) { let v = t.value.trim(); if (v && v[0] !== '#') v = '#' + v; if (HEX_RE.test(v)) setColor(d.hex, v, t); }
    else if (d.range) {
      const v = +t.value; t.nextElementSibling.textContent = v;
      if (d.range === 'e-width') applyEdge((ed) => { ed.style.width = v; }, 'ew');
      else if (d.range === 'w') applyNodes((n) => { n.w = v; }, 'w');
      else applyNodes((n) => { n.style[d.range] = v; }, 'r-' + d.range);
    } else if (d.text) {
      const n = selectedNodes()[0]; if (!n) return;
      pushHistoryGrouped('t-' + d.text + n.id);
      if (d.text === 'tags') n.tags = t.value.split(',').map((x) => x.trim().replace(/^#/, '')).filter(Boolean).slice(0, 20);
      else n[d.text] = t.value;
      render(); scheduleSave();
    } else if (d.edgeText) {
      applyEdge((ed) => { ed.label = t.value; }, 'elabel');
    }
  });
  inspector.addEventListener('change', (e) => {
    const t = e.target, d = t.dataset;
    if (d.select === 'status' && t.value) applyNodes((n) => { n.status = t.value; }, 'status-' + Date.now());
    else if (d.toggle === 'glow') applyNodes((n) => { n.style.glow = t.checked; }, 'glow' + Date.now());
    else if (d.toggle === 'm-snap') applyMap((s) => { s.snap = t.checked; }, 'snap' + Date.now());
    else if (d.hex) { const key = d.hex; const cur = key === 'm-bg' ? S.map.settings.bg : key.startsWith('e-') ? edgeById(S.selEdge)?.style.color : selectedNodes()[0]?.style[key]; if (cur) t.value = cur; }
  });
  inspector.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.sw) { setColor(d.sw, d.c); }
    else if (d.preset) { const p = PRESETS[+d.preset].s; applyNodes((n) => Object.assign(n.style, p), 'preset' + Date.now()); renderInspector(); }
    else if (d.font !== undefined) {
      const cur = selectedNodes()[0]?.style.font;
      fontPicker(b, cur, (f) => { applyNodes((n) => { n.style.font = f; }, 'font' + Date.now()); renderInspector(); });
    } else if (d.seg) {
      const v = d.v, key = d.seg;
      if (key.startsWith('style-')) {
        const prop = key.slice(6); const on = !selectedNodes()[0]?.style[prop];
        applyNodes((n) => { n.style[prop] = on; }, key + Date.now());
      } else if (key === 'align' || key === 'shape') applyNodes((n) => { n.style[key] = v; }, key + Date.now());
      else if (key.startsWith('e-')) applyEdge((ed) => { ed.style[key.slice(2)] = v; }, key + Date.now());
      else if (key === 'm-grid') applyMap((s) => { s.grid = v; }, 'grid' + Date.now());
      renderInspector();
    } else if (d.act) runAction(d.act, b);
  });

  // ---------------------------------------------------------------- statistics
  function computeStats(m) {
    const words = m.nodes.reduce((a, n) => a + countWords(n.title) + countWords(n.text), 0);
    const chars = m.nodes.reduce((a, n) => a + n.title.length + n.text.length, 0);
    const deg = new Map(m.nodes.map((n) => [n.id, 0]));
    for (const e of m.edges) { deg.set(e.from, (deg.get(e.from) || 0) + 1); deg.set(e.to, (deg.get(e.to) || 0) + 1); }
    const isolated = m.nodes.filter((n) => !deg.get(n.id)).length;
    // компоненты связности
    const adj = new Map(m.nodes.map((n) => [n.id, []]));
    for (const e of m.edges) { adj.get(e.from)?.push(e.to); adj.get(e.to)?.push(e.from); }
    const seen = new Set(); let comps = 0;
    for (const n of m.nodes) {
      if (seen.has(n.id)) continue; comps++;
      const st = [n.id]; seen.add(n.id);
      while (st.length) { const x = st.pop(); for (const y of adj.get(x) || []) if (!seen.has(y)) { seen.add(y); st.push(y); } }
    }
    // глубина
    let maxDepth = 0;
    if (S.map === m && m.nodes.length) {
      const { roots, children } = buildForest();
      const depth = (id, d) => { maxDepth = Math.max(maxDepth, d); for (const k of children.get(id)) depth(k, d + 1); };
      roots.forEach((r) => depth(r, 1));
    }
    const top = m.nodes.map((n) => ({ n, d: deg.get(n.id) || 0 })).filter((x) => x.d > 0).sort((a, b) => b.d - a.d).slice(0, 6);
    const colorMap = new Map();
    for (const n of m.nodes) colorMap.set(n.style.header.toLowerCase(), (colorMap.get(n.style.header.toLowerCase()) || 0) + 1);
    const colors = [...colorMap].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const statusCount = Object.fromEntries(Object.keys(STATUS).map((k) => [k, 0]));
    for (const n of m.nodes) statusCount[n.status]++;
    const withStatus = m.nodes.length - statusCount.none;
    const progress = withStatus ? Math.round((statusCount.done / withStatus) * 100) : 0;
    const tagMap = new Map();
    for (const n of m.nodes) for (const t of n.tags) tagMap.set(t.toLowerCase(), (tagMap.get(t.toLowerCase()) || 0) + 1);
    const tags = [...tagMap].sort((a, b) => b[1] - a[1]).slice(0, 10);
    const fontMap = new Map();
    for (const n of m.nodes) fontMap.set(n.style.font, (fontMap.get(n.style.font) || 0) + 1);
    const fonts = [...fontMap].sort((a, b) => b[1] - a[1]).slice(0, 6);
    const longest = m.nodes.reduce((a, n) => (!a || countWords(n.text) > countWords(a.text) ? n : a), null);
    const density = m.nodes.length > 1 ? (m.edges.length / m.nodes.length).toFixed(2) : '0';
    return { nodes: m.nodes.length, edges: m.edges.length, words, chars, avgWords: m.nodes.length ? (words / m.nodes.length).toFixed(1) : 0,
      isolated, comps, maxDepth, top, colors, statusCount, withStatus, progress, tags, fonts, longest, density };
  }
  function bars(items, color) {
    const max = Math.max(1, ...items.map((i) => i.v));
    return items.map((i) => `<div class="bar-row"><span class="nm">${i.c ? `<i style="background:${i.c}"></i>` : ''}${esc(i.name)}</span><div class="bar"><div style="width:${(i.v / max) * 100}%;background:${i.c || color}"></div></div><span class="v">${i.v}</span></div>`).join('') || '<p class="muted">Нет данных</p>';
  }
  function showStats() {
    commitEdit();
    const m = S.map, st = computeStats(m);
    const C = 2 * Math.PI * 34;
    const allNodes = S.maps.reduce((a, x) => a + (x.nodes || 0), 0), allWords = S.maps.reduce((a, x) => a + (x.words || 0), 0);
    const html = `
      <div class="st-grid">
        <div class="st-card" style="--c:#8b5cf6"><b>${st.nodes}</b><span>окошек-мыслей</span></div>
        <div class="st-card" style="--c:#22d3ee"><b>${st.edges}</b><span>связей</span></div>
        <div class="st-card" style="--c:#f472b6"><b>${st.words}</b><span>слов · ${st.chars} символов</span></div>
        <div class="st-card" style="--c:#22c55e"><b>${st.maxDepth}</b><span>уровней вложенности</span></div>
      </div>
      <div class="st-cols">
        <div>
          <div class="st-box"><h4>Самые связанные мысли</h4>${bars(st.top.map((x) => ({ name: x.n.title || 'Без названия', v: x.d, c: x.n.style.header })), '#8b5cf6')}</div>
          <div class="st-box"><h4>Цвета окошек</h4>${bars(st.colors.map(([c, v]) => ({ name: c.toUpperCase(), v, c })), '#8b5cf6')}</div>
          <div class="st-box"><h4>Теги</h4>${bars(st.tags.map(([t, v]) => ({ name: '#' + t, v })), '#22d3ee')}</div>
        </div>
        <div>
          <div class="st-box"><h4>Прогресс по статусам</h4>
            <div class="progress-ring">
              <svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="34" fill="none" stroke="#1d1d27" stroke-width="9"/>
                <circle cx="42" cy="42" r="34" fill="none" stroke="#22c55e" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(C * st.progress) / 100} ${C}" transform="rotate(-90 42 42)"/>
                <text x="42" y="47" text-anchor="middle" fill="#ececf2" font-size="17" font-weight="700">${st.progress}%</text></svg>
              <div style="flex:1">${bars(Object.entries(STATUS).filter(([k]) => k !== 'none').map(([k, v]) => ({ name: v.label, v: st.statusCount[k], c: v.color })), '#888')}</div>
            </div>
          </div>
          <div class="st-box"><h4>Структура</h4><div class="kv">
            <span>Отдельных групп (кластеров)</span><b>${st.comps}</b>
            <span>Одиночных окошек без связей</span><b>${st.isolated}</b>
            <span>Связей на окошко</span><b>${st.density}</b>
            <span>Слов в среднем на окошко</span><b>${st.avgWords}</b>
            <span>Самая подробная мысль</span><b>${esc(st.longest?.title?.slice(0, 28) || '—')}</b>
            <span>Шрифтов использовано</span><b>${st.fonts.length}</b>
            <span>Создана</span><b>${fmtDate(m.createdAt)}</b>
          </div></div>
          <div class="st-box"><h4>Все схемы</h4><div class="kv">
            <span>Схем всего</span><b>${S.maps.length}</b><span>Окошек во всех схемах</span><b>${allNodes}</b><span>Слов во всех схемах</span><b>${allWords}</b>
          </div></div>
        </div>
      </div>`;
    modal('Статистика — ' + m.name, html, { wide: true, buttons: [
      { label: 'Экспорт PDF', value: () => { exportPDF('dark'); return null; } },
      { label: 'Экспорт TXT', value: () => { exportTXT(); return null; } },
      { label: 'Закрыть', cls: 'accent', value: () => null }
    ] });
  }

  // ---------------------------------------------------------------- export
  function outlineList(m) {
    const { roots, children, idx } = buildForest();
    const out = [];
    const walk = (id, depth) => { out.push({ n: idx.get(id), depth }); for (const k of children.get(id)) walk(k, depth + 1); };
    roots.forEach((r) => walk(r, 0));
    return out;
  }
  function buildTXT() {
    const m = S.map, st = computeStats(m), idx = index();
    const L = [];
    const line = '═'.repeat(60);
    L.push(`MINDMAP: ${m.name}`, `Экспорт: ${fmtDate(Date.now())}`, line, '', 'СТРУКТУРА', '─'.repeat(60));
    for (const { n, depth } of outlineList(m)) {
      const pad = '    '.repeat(depth);
      const st2 = n.status !== 'none' ? ` [${STATUS[n.status].label}]` : '';
      const tg = n.tags.length ? '  ' + n.tags.map((t) => '#' + t).join(' ') : '';
      L.push(`${pad}${depth ? '└─ ' : '■ '}${n.title || 'Без названия'}${st2}${tg}`);
      if (n.text) for (const tl of n.text.split('\n')) L.push(`${pad}${depth ? '   ' : '  '}${tl ? '  ' + tl : ''}`);
    }
    L.push('', 'СВЯЗИ', '─'.repeat(60));
    if (!m.edges.length) L.push('(нет)');
    for (const e of m.edges) {
      const a = idx.get(e.from), b = idx.get(e.to);
      L.push(`${a?.title || '?'} ${e.style.arrow === 'both' ? '↔' : e.style.arrow === 'none' ? '—' : '→'} ${b?.title || '?'}${e.label ? `  («${e.label}»)` : ''}`);
    }
    L.push('', 'СТАТИСТИКА', '─'.repeat(60),
      `Окошек: ${st.nodes}`, `Связей: ${st.edges}`, `Слов: ${st.words}`, `Символов: ${st.chars}`,
      `Уровней вложенности: ${st.maxDepth}`, `Групп: ${st.comps}`, `Без связей: ${st.isolated}`,
      `Прогресс (Готово): ${st.progress}%`);
    if (st.top.length) L.push('Самые связанные: ' + st.top.map((x) => `${x.n.title} (${x.d})`).join(', '));
    if (st.tags.length) L.push('Теги: ' + st.tags.map(([t, v]) => `#${t} (${v})`).join(', '));
    return L.join('\r\n') + '\r\n';
  }
  async function exportTXT() {
    commitEdit();
    const r = await api.saveText({ text: buildTXT(), name: S.map.name, ext: 'txt', filterName: 'Текст' });
    exportedToast(r, 'TXT');
  }
  async function exportJSON() {
    commitEdit();
    const r = await api.saveText({ text: JSON.stringify(S.map, null, 2), name: S.map.name, ext: 'json', filterName: 'Схема MindMap (JSON)' });
    exportedToast(r, 'JSON');
  }
  function exportedToast(r, kind) {
    if (!r || !r.ok) return;
    toast(`${kind} сохранён`, { action: [{ label: 'Открыть', fn: () => api.openExported(r.path) }, { label: 'Папка', fn: () => api.showExported(r.path) }] });
  }
  function appCss() {
    let css = '';
    for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) css += r.cssText + '\n'; } catch (_) { /* skip */ } }
    return css;
  }
  function staticMapHTML(m, pad = 40, halo = m.settings.bg) {
    const b = bounds(m.nodes) || { x: 0, y: 0, w: 400, h: 200 };
    const ox = -b.x + pad, oy = -b.y + pad;
    const W = b.w + pad * 2, H = b.h + pad * 2;
    const idx = new Map(m.nodes.map((n) => [n.id, { ...n, x: n.x + ox, y: n.y + oy }]));
    let svg = `<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">`;
    for (const e of m.edges) { const a = idx.get(e.from), c = idx.get(e.to); if (a && c) svg += edgeSVG(e, edgeGeom(a, c, e.style), false, halo); }
    svg += '</svg>';
    let nodes = '';
    for (const n0 of m.nodes) {
      const n = idx.get(n0.id), s = n.style;
      const vars = `--bg:${s.bg};--head:${s.header};--border:${s.border};--fg:${s.color};--font:'${esc(s.font)}';--ts:${s.titleSize}px;--bs:${s.textSize}px;--bw:${s.borderWidth}px;--tw:${s.bold ? 700 : 450};--fst:${s.italic ? 'italic' : 'normal'};--td:${s.underline ? 'underline' : 'none'};--ta:${s.align}`;
      const st = STATUS[n.status];
      nodes += `<div class="node shape-${s.shape}${s.glow ? ' glow' : ''}" style="left:${n.x}px;top:${n.y}px;width:${n.w}px;${vars}">
        <div class="node-head"><span class="status-dot${n.status !== 'none' ? ' on' : ''}" style="background:${st.color}"></span><div class="node-title">${esc(n.title)}</div><span class="win-dots"><i></i><i></i><i></i></span></div>
        <div class="node-body${n.text ? '' : ' empty'}">${esc(n.text)}</div><div class="node-tags">${n.tags.map((t) => `<span>#${esc(t)}</span>`).join('')}</div></div>`;
    }
    return { html: svg + nodes, W, H };
  }
  function buildExportDoc(theme) {
    const m = S.map, st = computeStats(m), idx = index();
    const { html, W, H } = staticMapHTML(m, 40, theme === 'dark' ? m.settings.bg : '#ffffff');
    // A4 landscape: 297×210 мм ≈ 1123×794 px; поля 14/12 мм
    const availW = 1123 - 2 * 53, availH = 794 - 2 * 45 - 52;
    const sc = Math.min(1.3, availW / W, availH / H);
    const ox = (availW - W * sc) / 2, oy = (availH - H * sc) / 2;
    const mapBg = theme === 'dark' ? m.settings.bg : '#ffffff';
    const outline = outlineList(m).map(({ n, depth }) => `<div class="o-item" style="margin-left:${depth * 18}px"><span class="o-dot" style="background:${n.style.header}"></span><div><div class="o-title">${esc(n.title || 'Без названия')}${n.status !== 'none' ? ` <span style="color:${STATUS[n.status].color};font-weight:500">· ${STATUS[n.status].label}</span>` : ''}</div>${n.text ? `<div class="o-text">${esc(n.text)}</div>` : ''}${n.tags.length ? `<div class="o-text">${n.tags.map((t) => '#' + esc(t)).join(' ')}</div>` : ''}</div></div>`).join('');
    const edges = m.edges.map((e) => `<tr><td>${esc(idx.get(e.from)?.title)}</td><td style="color:${e.style.color}">${e.style.arrow === 'both' ? '↔' : e.style.arrow === 'none' ? '—' : '→'}</td><td>${esc(idx.get(e.to)?.title)}</td><td>${esc(e.label)}</td></tr>`).join('');
    const head = `<div class="export-head"><h1>${esc(m.name)}</h1><div class="meta">MindMap Stylish · ${fmtDate(Date.now())} · ${st.nodes} окошек · ${st.edges} связей</div></div>`;
    return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><style>${appCss()}
      @page { size: A4 landscape; margin: 0; } body.export { margin: 0; width: 297mm; }
      html, body { height: auto !important; overflow: visible !important; }
      .map-frame { background: ${mapBg}; border-radius: 10px; overflow: hidden; }
      .export.theme-light .map-frame { border: 1px solid #e2e2ea; }
      </style></head>
      <body class="export theme-${theme}">
        <section class="export-page">${head}
          <div class="map-frame"><div class="map-world" style="width:${W}px;height:${H}px;left:${ox / sc}px;top:${oy / sc}px;zoom:${sc}">${html}</div></div>
        </section>
        <section class="export-page flow">${head}
          <div class="ex-stats">
            <div><b>${st.nodes}</b><span>окошек</span></div><div><b>${st.edges}</b><span>связей</span></div>
            <div><b>${st.words}</b><span>слов</span></div><div><b>${st.progress}%</b><span>готово по статусам</span></div>
          </div>
          <h3>Структура мыслей</h3><div class="outline">${outline || '<p>Пусто</p>'}</div>
          ${edges ? `<h3>Связи</h3><table class="ex-table"><tr><th>Откуда</th><th></th><th>Куда</th><th>Подпись</th></tr>${edges}</table>` : ''}
          <h3>Статистика</h3><table class="ex-table">
            <tr><td>Уровней вложенности</td><td>${st.maxDepth}</td><td>Групп</td><td>${st.comps}</td></tr>
            <tr><td>Без связей</td><td>${st.isolated}</td><td>Связей на окошко</td><td>${st.density}</td></tr>
            <tr><td>Символов</td><td>${st.chars}</td><td>Самые связанные</td><td>${esc(st.top.slice(0, 3).map((x) => `${x.n.title} (${x.d})`).join(', ') || '—')}</td></tr>
            <tr><td>Теги</td><td colspan="3">${esc(st.tags.map(([t, v]) => `#${t} (${v})`).join(', ') || '—')}</td></tr>
          </table>
        </section>
      </body></html>`;
  }
  async function exportPDF(theme = 'dark') {
    commitEdit();
    if (!S.map.nodes.length) { toast('Схема пуста'); return; }
    try {
      toast('Готовлю PDF…', { ms: 1500 });
      const r = await api.exportPDF({ html: buildExportDoc(theme), name: S.map.name });
      exportedToast(r, 'PDF');
    } catch (err) { toast('Ошибка экспорта PDF: ' + err.message, { error: true }); }
  }
  async function exportPNG() {
    commitEdit();
    if (!S.map.nodes.length) { toast('Схема пуста'); return; }
    const { html, W, H } = staticMapHTML(S.map, 60);
    const sc = Math.min(2, 7800 / W, 7800 / H);
    const doc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${appCss()}
      html,body{margin:0;width:${Math.ceil(W * sc)}px;height:${Math.ceil(H * sc)}px;overflow:hidden;background:${S.map.settings.bg}}</style></head>
      <body class="export theme-dark"><div class="map-world" style="width:${W}px;height:${H}px;zoom:${sc}">${html}</div></body></html>`;
    try {
      toast('Готовлю картинку…', { ms: 1500 });
      const r = await api.exportPNG({ html: doc, width: W * sc, height: H * sc, name: S.map.name });
      exportedToast(r, 'PNG');
    } catch (err) { toast('Ошибка экспорта PNG: ' + err.message, { error: true }); }
  }
  async function importJSON() {
    try {
      const txt = await api.importJSON(); if (!txt) return;
      const raw = JSON.parse(txt);
      if (!raw || !Array.isArray(raw.nodes)) throw new Error('это не схема MindMap');
      const m = normMap({ ...raw, id: uid(), name: (raw.name || 'Импорт') + ' (импорт)', createdAt: Date.now() });
      await api.saveMap(m);
      S.maps.unshift({ id: m.id, name: m.name, updatedAt: m.updatedAt, nodes: m.nodes.length, edges: m.edges.length });
      await openMap(m.id);
      toast('Схема импортирована');
    } catch (err) { toast('Не удалось импортировать: ' + err.message, { error: true }); }
  }
  function exportMenu(btn) {
    const r = btn.getBoundingClientRect();
    showMenu(r.left, r.bottom + 6, [
      { title: 'Экспорт' },
      { icon: 'pdf', label: 'PDF — тёмный, стильный', fn: () => exportPDF('dark') },
      { icon: 'pdf', label: 'PDF — светлый, для печати', fn: () => exportPDF('light') },
      { icon: 'file', label: 'TXT — текстовая структура', fn: exportTXT },
      { icon: 'image', label: 'PNG — картинка схемы', fn: exportPNG },
      { icon: 'json', label: 'JSON — резервная копия', fn: exportJSON },
      '-',
      { icon: 'upload', label: 'Импорт схемы из JSON…', fn: importJSON }
    ]);
  }

  // ---------------------------------------------------------------- maps list
  function renderMapList() {
    const q = $('#map-filter').value.trim().toLowerCase();
    const items = S.maps.filter((m) => !q || m.name.toLowerCase().includes(q));
    $('#map-list').innerHTML = items.map((m) => `
      <div class="map-item${S.map && m.id === S.map.id ? ' active' : ''}" data-map="${esc(m.id)}">
        <div class="mi-name" title="${esc(m.name)}">${esc(m.name)}</div>
        <div class="mi-meta">${m.nodes || 0} ${plural(m.nodes || 0, 'окошко', 'окошка', 'окошек')} · ${fmtShort(m.updatedAt)}</div>
        <div class="mi-actions">
          <button class="icon-btn" data-map-act="rename" title="Переименовать">${icon('edit')}</button>
          <button class="icon-btn" data-map-act="dup" title="Дублировать">${icon('copy')}</button>
          <button class="icon-btn del" data-map-act="del" title="Удалить">${icon('trash')}</button>
        </div>
      </div>`).join('') || '<p class="note" style="padding:10px">Ничего не найдено</p>';
  }
  $('#map-filter').addEventListener('input', renderMapList);
  $('#map-list').addEventListener('click', async (e) => {
    const item = e.target.closest('[data-map]'); if (!item) return;
    const id = item.dataset.map, act = e.target.closest('[data-map-act]')?.dataset.mapAct;
    if (act === 'rename') {
      const meta = S.maps.find((m) => m.id === id);
      const name = await promptBox('Переименовать схему', meta.name);
      if (name) {
        if (S.map.id === id) { S.map.name = name; $('#map-name').value = name; await saveNow(); }
        else { const m = normMap(await api.loadMap(id)); m.name = name; m.updatedAt = Date.now(); await api.saveMap(m); meta.name = name; renderMapList(); }
      }
    } else if (act === 'dup') {
      if (S.map.id === id) await saveNow();
      const src = await api.loadMap(id);
      const m = normMap({ ...src, id: uid(), name: src.name + ' (копия)', createdAt: Date.now(), updatedAt: Date.now() });
      await api.saveMap(m);
      S.maps.unshift({ id: m.id, name: m.name, updatedAt: m.updatedAt, nodes: m.nodes.length, edges: m.edges.length });
      openMap(m.id);
    } else if (act === 'del') {
      const meta = S.maps.find((m) => m.id === id);
      if (!(await confirmBox('Удалить схему?', `«${meta.name}» будет перемещена в корзину в папке данных приложения.`))) return;
      if (S.map.id === id) { clearTimeout(saveTimer); saveTimer = null; }
      await api.deleteMap(id);
      S.maps = S.maps.filter((m) => m.id !== id);
      if (S.map.id === id) { S.map = null; S.maps.length ? openMap(S.maps[0].id) : createMap(); }
      else renderMapList();
    } else if (!S.map || S.map.id !== id) openMap(id);
  });

  async function openMap(id) {
    commitEdit();
    if (S.map && (saveTimer || saving)) await saveNow();
    try {
      const m = normMap(await api.loadMap(id));
      S.map = m; S.sel.clear(); S.selEdge = null; S.undo = []; S.redo = []; S.matches = [];
      for (const el of nodeEls.values()) el.remove();
      nodeEls.clear();
      $('#map-name').value = m.name;
      render(); applyViewport(); renderInspector(); renderMapList(); updateUndoButtons();
      if (m.viewport.x === 0 && m.viewport.y === 0 && m.nodes.length) fitView();
      statusEl.className = 'ok'; statusEl.textContent = 'Сохранено';
    } catch (err) { toast('Не удалось открыть схему: ' + err.message, { error: true }); }
  }

  async function createMap(name, template = false) {
    commitEdit();
    if (S.map && (saveTimer || saving)) await saveNow();
    const m = template ? welcomeMap() : normMap({ id: uid(), name: name || `Новая схема ${S.maps.length + 1}` });
    if (!template) {
      const center = newNode(-130, -40, { title: 'Главная идея', w: 260, style: { ...DEF_NODE, titleSize: 22, header: '#d4af37', bg: '#0c0a06', border: '#4a3c14', color: '#f5e6b8' } });
      m.nodes.push(center);
    }
    m.viewport = { x: 0, y: 0, z: 1 };
    await api.saveMap(m);
    S.maps.unshift({ id: m.id, name: m.name, updatedAt: m.updatedAt, nodes: m.nodes.length, edges: m.edges.length });
    await openMap(m.id);
    if (!template) { fitView(); S.map.viewport.z = 1; centerOn(S.map.nodes[0]); select([S.map.nodes[0].id]); startEdit(S.map.nodes[0].id, 'title'); }
  }

  function welcomeMap() {
    const gold = { ...DEF_NODE, bg: '#0c0a06', header: '#d4af37', border: '#4a3c14', color: '#f5e6b8', titleSize: 24 };
    const c = (x, y, title, text, st, extra = {}) => normNode({ id: uid(), x, y, w: 250, title, text, style: { ...DEF_NODE, ...st }, ...extra });
    const root = c(-140, -60, 'Моя схема', 'Добро пожаловать в MindMap Stylish.\nДвойной клик по окошку — редактировать.', gold, { w: 290 });
    const a = c(300, -330, 'Окошки', 'Двойной клик по полю — новое окошко.\nПеретаскивай за любое место.\nРастягивай за правый нижний угол.', { header: '#a855f7', bg: '#12101c', border: '#3b2a5c', color: '#f3e8ff' }, { status: 'done', tags: ['основы'] });
    const b = c(300, -110, 'Связи', 'Тяни кружок на краю окошка к другому окошку.\nОтпусти на пустом месте — появится новая ветка.\nКлик по линии — цвет, стрелки, подпись.', { header: '#06b6d4', bg: '#0a1520', border: '#164e63', color: '#e0f7ff' }, { status: 'done', tags: ['основы'] });
    const d = c(300, 120, 'Стиль', 'Справа — цвета, шрифты, размеры, формы, свечение.\nГотовые стили в один клик.', { header: '#ec4899', bg: '#1a0a15', border: '#5c1a3f', color: '#fce7f3', shape: 'rounded' }, { status: 'progress', tags: ['дизайн'] });
    const e = c(300, 320, 'Статистика и экспорт', 'Кнопки сверху: статистика по схеме, экспорт в PDF, TXT, PNG и JSON.', { header: '#22c55e', bg: '#0b1810', border: '#14532d', color: '#dcfce7', shape: 'sharp' }, { status: 'idea' });
    const f = c(650, -110, 'Горячие клавиши', 'Tab — ветка · Enter — сосед\nDel — удалить · Ctrl+Z — отмена\nCtrl+F — поиск · Ctrl+0 — показать всё', { header: '#f59e0b', bg: '#1a1208', border: '#5c3d0a', color: '#ffedd5', shape: 'pill', titleSize: 14 });
    const g = c(-560, -60, 'Приватность', 'Все схемы лежат только на твоём компьютере.\nПриложение не выходит в интернет.', { header: '#71717a', bg: '#18181b', border: '#3f3f46', color: '#f4f4f5', glow: false }, { status: 'important', tags: ['важно'] });
    const E = (from, to, st = {}, label = '') => normEdge({ id: uid(), from: from.id, to: to.id, label, style: { ...DEF_EDGE, ...st } });
    return normMap({
      id: uid(), name: 'Добро пожаловать', nodes: [root, a, b, d, e, f, g],
      edges: [E(root, a, { color: '#a855f7' }), E(root, b, { color: '#06b6d4' }), E(root, d, { color: '#ec4899' }), E(root, e, { color: '#22c55e', dash: 'dashed' }),
        E(b, f, { color: '#f59e0b', curve: 'step' }, 'удобно'), E(root, g, { color: '#71717a', dash: 'dotted', arrow: 'none' })]
    });
  }

  // ---------------------------------------------------------------- actions
  function showHelp() {
    const rows = [
      ['Двойной клик по полю', 'Новое окошко'], ['Двойной клик по окошку', 'Редактировать заголовок / текст'],
      ['Тянуть кружок на краю', 'Соединить окошки (на пустое место — новая ветка)'],
      ['Tab', 'Новая ветка от выделенного'], ['Enter', 'Соседнее окошко'], ['Shift+Enter', 'Редактировать текст окошка'], ['F2', 'Редактировать заголовок'],
      ['Ctrl+Enter / Esc', 'Закончить редактирование / отменить'],
      ['Del', 'Удалить выделенное'], ['Ctrl+Z / Ctrl+Y', 'Отменить / повторить'], ['Ctrl+C / Ctrl+V / Ctrl+D', 'Копировать / вставить / дублировать'],
      ['Ctrl+A', 'Выделить всё'], ['Shift+перетаскивание', 'Выделить рамкой'], ['Стрелки', 'Сдвинуть выделенное (Shift — точно)'],
      ['Колесо мыши', 'Масштаб'], ['Перетаскивание поля / Пробел / СКМ', 'Перемещение по полю'],
      ['Ctrl+0', 'Показать всё'], ['Ctrl+F', 'Поиск'], ['Ctrl+N / Ctrl+Shift+N', 'Новое окошко / новая схема'], ['Ctrl+S', 'Сохранить (и так сохраняется автоматически)']
    ];
    modal('Горячие клавиши', `<div class="kbd-grid">${rows.map(([k, v]) => `<span>${k.split(' / ').map((x) => `<kbd>${esc(x)}</kbd>`).join(' / ')}</span><span>${esc(v)}</span>`).join('')}</div>`, { buttons: [{ label: 'Понятно', cls: 'accent', value: () => null }] });
  }

  function runAction(act, btn) {
    switch (act) {
      case 'add-node': addNodeCenter(); break;
      case 'add-child': { const n = selectedNodes()[0]; n ? addChild(n.id) : toast('Сначала выбери окошко — от него появится ветка'); break; }
      case 'undo': undo(); break;
      case 'redo': redo(); break;
      case 'layout': autoLayout(); break;
      case 'fit': fitView(); break;
      case 'search': openSearch(); break;
      case 'search-close': closeSearch(); break;
      case 'stats': showStats(); break;
      case 'export-menu': exportMenu(btn); break;
      case 'help': showHelp(); break;
      case 'toggle-sidebar': $('#app').classList.toggle('no-sidebar'); setTimeout(drawMinimapSoon, 260); break;
      case 'new-map': createMap(); break;
      case 'open-data': api.openDataFolder(); break;
      case 'desktop-shortcut': makeShortcut(); break;
      case 'zoom-in': zoomCenter(1.2); break;
      case 'zoom-out': zoomCenter(1 / 1.2); break;
      case 'zoom-reset': { const r = stageRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1 / S.map.viewport.z); break; }
      case 'duplicate': duplicate(); break;
      case 'front': bringToFront(); break;
      case 'delete': deleteSelection(); break;
      case 'reverse': reverseEdge(S.selEdge); break;
      default: break;
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || inspector.contains(b) || b.closest('.pop')) return;
    runAction(b.dataset.act, b);
  });

  const nameInput = $('#map-name');
  nameInput.addEventListener('input', () => { S.map.name = nameInput.value.slice(0, 120) || 'Без названия'; scheduleSave(); });
  nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); stage.focus(); } });

  window.addEventListener('resize', drawMinimapSoon);

  async function makeShortcut() {
    try {
      const r = await api.createShortcut();
      if (r.ok) toast('Ярлык «MindMap Stylish» создан на рабочем столе');
      else toast('Не получилось создать ярлык: ' + (r.error || ''), { error: true });
    } catch (err) { toast('Не получилось создать ярлык: ' + err.message, { error: true }); }
  }
  async function offerShortcut() {
    try {
      const st = await api.shortcutStatus();
      if (!st.supported || st.exists || st.asked) return;
      toast('Создать ярлык программы на рабочем столе?', { ms: 9000, action: [
        { label: 'Создать', fn: makeShortcut },
        { label: 'Не надо', fn: () => api.dismissShortcut() }
      ] });
    } catch (_) { /* ignore */ }
  }

  // ---------------------------------------------------------------- init
  async function init() {
    hydrateIcons();
    try { S.info = await api.info(); } catch (_) { /* ignore */ }
    S.maps = await api.listMaps();
    if (!S.maps.length) await createMap(null, true);
    else await openMap(S.maps[0].id);
    if (S.map && S.map.nodes.length) fitView();
    setTimeout(offerShortcut, 1200);
  }
  init().catch((err) => toast('Ошибка запуска: ' + err.message, { error: true }));

  // для отладки/тестов
  window.__mm = { S, fitView, autoLayout, buildTXT, buildExportDoc, computeStats, addChild, connect };
})();
