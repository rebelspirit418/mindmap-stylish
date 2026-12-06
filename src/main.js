'use strict';
/*
 * MindMap Stylish — главный процесс Electron.
 * Все схемы хранятся ТОЛЬКО локально: %APPDATA%\MindMap Stylish\maps\*.json
 * Приложение не делает никаких сетевых запросов (сеть заблокирована полностью).
 */
const { app, BrowserWindow, ipcMain, dialog, shell, session, Menu, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');

const ID_RE = /^[a-z0-9]{4,64}$/i;
const IS_WIN = process.platform === 'win32';
let mainWin = null;
const exportedPaths = new Set();

app.setAppUserModelId('com.rebelspirit418.mindmapstylish');

const dataDir = () => path.join(app.getPath('userData'), 'maps');
const trashDir = () => path.join(dataDir(), 'trash');
const windowStateFile = () => path.join(app.getPath('userData'), 'window.json');
const mapFile = (id) => {
  if (typeof id !== 'string' || !ID_RE.test(id)) throw new Error('Некорректный id схемы');
  return path.join(dataDir(), id + '.json');
};
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const safeName = (s) => String(s || 'mindmap').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 80) || 'mindmap';

async function ensureDirs() {
  await fsp.mkdir(dataDir(), { recursive: true });
  await fsp.mkdir(trashDir(), { recursive: true });
}

async function writeAtomic(file, text) {
  const tmp = file + '.tmp';
  await fsp.writeFile(tmp, text, 'utf8');
  try { await fsp.copyFile(file, file + '.bak'); } catch (_) { /* первого сохранения нет */ }
  await fsp.rename(tmp, file);
}

function writeAtomicSync(file, text) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, text, 'utf8');
  fs.renameSync(tmp, file);
}

function readWindowState() {
  let st = {};
  try { st = JSON.parse(fs.readFileSync(windowStateFile(), 'utf8')) || {}; } catch (_) { return {}; }
  // Окно должно быть видно хотя бы на одном мониторе, иначе открываем по центру основного.
  const ok = Number.isFinite(st.x) && Number.isFinite(st.y) && st.width >= 600 && st.height >= 400 &&
    screen.getAllDisplays().some(({ workArea: a }) =>
      st.x + 120 > a.x && st.x + 120 < a.x + a.width && st.y + 20 > a.y && st.y + 20 < a.y + a.height);
  if (!ok) return { maximized: !!st.maximized };
  return st;
}

// ярлык на рабочем столе (Windows)
const launchTarget = () => process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
const desktopShortcutPath = () => path.join(app.getPath('desktop'), 'MindMap Stylish.lnk');
function hasDesktopShortcut() {
  try { return fs.existsSync(desktopShortcutPath()); } catch (_) { return false; }
}
function createDesktopShortcut() {
  if (!IS_WIN) return { ok: false, error: 'Ярлыки поддерживаются только в Windows' };
  const target = launchTarget();
  const ok = shell.writeShortcutLink(desktopShortcutPath(), fs.existsSync(desktopShortcutPath()) ? 'replace' : 'create', {
    target,
    cwd: path.dirname(target),
    description: 'MindMap Stylish — mind map',
    icon: target,
    iconIndex: 0,
    appUserModelId: 'com.rebelspirit418.mindmapstylish'
  });
  return ok ? { ok: true, path: desktopShortcutPath() } : { ok: false, error: 'Windows не дал создать ярлык' };
}
const prefsFile = () => path.join(app.getPath('userData'), 'prefs.json');
function readPrefs() { try { return JSON.parse(fs.readFileSync(prefsFile(), 'utf8')) || {}; } catch (_) { return {}; } }
function writePrefs(p) { try { fs.writeFileSync(prefsFile(), JSON.stringify(p)); } catch (_) { /* ignore */ } }

function bringToFront(win) {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  if (!win.isVisible()) win.show();
  // если окно оказалось за пределами экранов — возвращаем в центр
  const b = win.getBounds();
  const visible = screen.getAllDisplays().some(({ workArea: a }) =>
    b.x + 120 > a.x && b.x + 120 < a.x + a.width && b.y + 20 > a.y && b.y + 20 < a.y + a.height);
  if (!visible) win.center();
  win.setAlwaysOnTop(true);
  win.focus();
  win.setAlwaysOnTop(false);
}

function saveWindowState(win) {
  try {
    const b = win.getNormalBounds();
    fs.writeFileSync(windowStateFile(), JSON.stringify({ ...b, maximized: win.isMaximized() }));
  } catch (_) { /* ignore */ }
}

function createWindow() {
  const st = readWindowState();
  mainWin = new BrowserWindow({
    width: st.width || 1440,
    height: st.height || 900,
    x: st.x, y: st.y,
    minWidth: 980,
    minHeight: 620,
    show: false,
    backgroundColor: '#060609',
    title: 'MindMap Stylish',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    titleBarStyle: IS_WIN ? 'hidden' : 'default',
    titleBarOverlay: IS_WIN ? { color: '#0a0a0f', symbolColor: '#c9c9d6', height: 46 } : false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: !app.isPackaged
    }
  });
  if (!Number.isFinite(st.x)) mainWin.center();
  mainWin.once('ready-to-show', () => {
    if (st.maximized) mainWin.maximize();
    mainWin.show();
    bringToFront(mainWin);
  });
  mainWin.on('close', () => saveWindowState(mainWin));
  mainWin.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  if (!app.isPackaged) {
    mainWin.webContents.on('before-input-event', (_e, input) => {
      if (input.type === 'keyDown' && input.key === 'F12') mainWin.webContents.toggleDevTools();
    });
  }
}

function lockDownSecurity() {
  // Полностью офлайн: блокируем любые сетевые запросы.
  session.defaultSession.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*', 'ftp://*/*'] },
    (_d, cb) => cb({ cancel: true })
  );
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(perm === 'local-fonts'));
  session.defaultSession.setPermissionCheckHandler((_wc, perm) => perm === 'local-fonts');
  app.on('web-contents-created', (_e, contents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-navigate', (e) => e.preventDefault());
  });
}

function setupMenu() {
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { role: 'appMenu' },
      { role: 'editMenu' },
      { role: 'windowMenu' }
    ]));
  } else {
    Menu.setApplicationMenu(null);
  }
}

// ---------------------------------------------------------------- IPC: схемы
function registerIpc() {
  ipcMain.handle('app:info', () => ({
    version: app.getVersion(),
    dataDir: dataDir(),
    platform: process.platform
  }));

  ipcMain.handle('shortcut:status', () => {
    const prefs = readPrefs();
    return { supported: IS_WIN, exists: hasDesktopShortcut(), asked: !!prefs.shortcutAsked };
  });
  ipcMain.handle('shortcut:create', () => {
    const prefs = readPrefs(); prefs.shortcutAsked = true; writePrefs(prefs);
    try { return createDesktopShortcut(); } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('shortcut:dismiss', () => {
    const prefs = readPrefs(); prefs.shortcutAsked = true; writePrefs(prefs); return true;
  });

  ipcMain.handle('app:openDataFolder', async () => {
    await ensureDirs();
    return shell.openPath(dataDir());
  });

  ipcMain.handle('app:openExported', async (_e, p) => {
    if (!exportedPaths.has(p)) return 'denied';
    return shell.openPath(p);
  });

  ipcMain.handle('app:showExported', (_e, p) => {
    if (exportedPaths.has(p)) shell.showItemInFolder(p);
  });

  ipcMain.handle('maps:list', async () => {
    await ensureDirs();
    const files = (await fsp.readdir(dataDir())).filter((f) => f.endsWith('.json'));
    const out = [];
    for (const f of files) {
      try {
        const m = JSON.parse(await fsp.readFile(path.join(dataDir(), f), 'utf8'));
        if (!m || !ID_RE.test(m.id || '')) continue;
        out.push({
          id: m.id,
          name: m.name || 'Без названия',
          createdAt: m.createdAt || 0,
          updatedAt: m.updatedAt || 0,
          nodes: Array.isArray(m.nodes) ? m.nodes.length : 0,
          edges: Array.isArray(m.edges) ? m.edges.length : 0,
          words: Array.isArray(m.nodes) ? m.nodes.reduce((a, n) => a + countWords(n.title) + countWords(n.text), 0) : 0
        });
      } catch (_) { /* повреждённый файл пропускаем */ }
    }
    out.sort((a, b) => b.updatedAt - a.updatedAt);
    return out;
  });

  ipcMain.handle('maps:load', async (_e, id) => {
    const file = mapFile(id);
    try {
      return JSON.parse(await fsp.readFile(file, 'utf8'));
    } catch (err) {
      // пробуем резервную копию
      try { return JSON.parse(await fsp.readFile(file + '.bak', 'utf8')); } catch (_) { throw err; }
    }
  });

  ipcMain.handle('maps:save', async (_e, map) => {
    await ensureDirs();
    await writeAtomic(mapFile(map && map.id), JSON.stringify(map));
    return true;
  });

  ipcMain.on('maps:saveSync', (e, map) => {
    try {
      fs.mkdirSync(dataDir(), { recursive: true });
      writeAtomicSync(mapFile(map && map.id), JSON.stringify(map));
      e.returnValue = true;
    } catch (_) {
      e.returnValue = false;
    }
  });

  ipcMain.handle('maps:delete', async (_e, id) => {
    await ensureDirs();
    const src = mapFile(id);
    // не удаляем навсегда — переносим в корзину внутри папки данных
    await fsp.rename(src, path.join(trashDir(), `${id}-${Date.now()}.json`));
    try { await fsp.unlink(src + '.bak'); } catch (_) { /* нет копии */ }
    return true;
  });

  // ------------------------------------------------------------ экспорт
  ipcMain.handle('export:text', async (_e, { text, name, ext, filterName }) => {
    const r = await dialog.showSaveDialog(mainWin, {
      title: 'Сохранить',
      defaultPath: path.join(app.getPath('documents'), `${safeName(name)}.${ext}`),
      filters: [{ name: filterName || ext.toUpperCase(), extensions: [ext] }]
    });
    if (r.canceled || !r.filePath) return { ok: false };
    const body = ext === 'txt' ? '﻿' + text : text;
    await fsp.writeFile(r.filePath, body, 'utf8');
    exportedPaths.add(r.filePath);
    return { ok: true, path: r.filePath };
  });

  ipcMain.handle('export:pdf', async (_e, { html, name }) => {
    const r = await dialog.showSaveDialog(mainWin, {
      title: 'Экспорт в PDF',
      defaultPath: path.join(app.getPath('documents'), `${safeName(name)}.pdf`),
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    });
    if (r.canceled || !r.filePath) return { ok: false };
    const tmp = path.join(os.tmpdir(), `mindmap-export-${process.pid}-${Date.now()}.html`);
    await fsp.writeFile(tmp, html, 'utf8');
    const w = new BrowserWindow({
      show: false, width: 1123, height: 794,
      webPreferences: { sandbox: true, javascript: false, contextIsolation: true }
    });
    try {
      await w.loadFile(tmp);
      await delay(300);
      const pdf = await w.webContents.printToPDF({
        printBackground: true,
        preferCSSPageSize: true,
        landscape: true,
        pageSize: 'A4',
        margins: { top: 0, bottom: 0, left: 0, right: 0 }
      });
      await fsp.writeFile(r.filePath, pdf);
      exportedPaths.add(r.filePath);
      return { ok: true, path: r.filePath };
    } finally {
      w.destroy();
      fsp.unlink(tmp).catch(() => {});
    }
  });

  ipcMain.handle('export:png', async (_e, { html, width, height, name }) => {
    const r = await dialog.showSaveDialog(mainWin, {
      title: 'Экспорт в PNG',
      defaultPath: path.join(app.getPath('documents'), `${safeName(name)}.png`),
      filters: [{ name: 'PNG', extensions: ['png'] }]
    });
    if (r.canceled || !r.filePath) return { ok: false };
    const W = Math.max(200, Math.min(8000, Math.round(width)));
    const H = Math.max(200, Math.min(8000, Math.round(height)));
    const tmp = path.join(os.tmpdir(), `mindmap-export-${process.pid}-${Date.now()}.html`);
    await fsp.writeFile(tmp, html, 'utf8');
    const w = new BrowserWindow({
      show: false, width: W, height: H, useContentSize: true, frame: false,
      enableLargerThanScreen: true,
      webPreferences: { offscreen: true, sandbox: true, javascript: false, contextIsolation: true }
    });
    try {
      w.setContentSize(W, H);
      await w.loadFile(tmp);
      await delay(600);
      const img = await w.webContents.capturePage({ x: 0, y: 0, width: W, height: H });
      await fsp.writeFile(r.filePath, img.toPNG());
      exportedPaths.add(r.filePath);
      return { ok: true, path: r.filePath };
    } finally {
      w.destroy();
      fsp.unlink(tmp).catch(() => {});
    }
  });

  ipcMain.handle('import:json', async () => {
    const r = await dialog.showOpenDialog(mainWin, {
      title: 'Импорт схемы',
      properties: ['openFile'],
      filters: [{ name: 'Схема MindMap (JSON)', extensions: ['json', 'mindmap'] }]
    });
    if (r.canceled || !r.filePaths.length) return null;
    const stat = await fsp.stat(r.filePaths[0]);
    if (stat.size > 50 * 1024 * 1024) throw new Error('Файл слишком большой');
    return fsp.readFile(r.filePaths[0], 'utf8');
  });
}

function countWords(s) {
  if (!s) return 0;
  const m = String(s).match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu);
  return m ? m.length : 0;
}

// ---------------------------------------------------------------- старт
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWin && !mainWin.isDestroyed()) bringToFront(mainWin);
    else createWindow();
  });

  app.whenReady().then(async () => {
    await ensureDirs();
    lockDownSecurity();
    setupMenu();
    registerIpc();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
