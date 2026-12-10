/* =========================================================
   InnoStudio · 应用主逻辑
   ========================================================= */

const state = {
  project: null,
  projects: [],
  history: [],
  info: null,
  settings: {},
  fsDefaults: {},
  page: 'overview',
  dirty: false,
  previewOn: false,
  build: { running: false, jobId: null, startedAt: 0 },
  ui: {
    installTab: 'dirs', filesTab: 'Files', regTab: 'Registry', runTab: 'Run',
    compTab: 'Types', msgTab: 'CustomMessages', histFilter: 'all', histSearch: '', advSearch: '',
    tableSearch: {}
  },
  undo: [], redo: [], lastSnapshot: '', snapshotDirty: false
};

let autosaveTimer = null;
let previewTimer = null;
let snapshotTimer = null;
let buildTimer = null;
let previewSeq = 0;

/* ---------------- 启动 ---------------- */
document.addEventListener('DOMContentLoaded', boot);

async function boot() {
  hydrateIcons();
  bindWindowChrome();
  bindTitlebar();
  renderMenubar();
  bindSidebar();
  bindGlobalKeys();
  bindPreviewPanel();
  bindBuildChrome();
  bindTooltips();

  if (!window.chrome || !window.chrome.webview) {
    finishSplash();
    return;
  }
  try {
    const [info, settings, projects, history, fsDefaults] = await Promise.all([
      bridge.call('app.info'),
      bridge.call('settings.get'),
      bridge.call('projects.list'),
      bridge.call('history.list'),
      bridge.call('fs.defaults')
    ]);
    state.info = info;
    state.settings = settings || {};
    state.projects = projects || [];
    state.history = history || [];
    state.fsDefaults = fsDefaults || {};
    state.settings.theme = state.settings.theme || 'dark';
    state.settings.simpleMode = state.settings.simpleMode !== false;
    applyTheme(state.settings.theme);
    applyModeChrome();
    renderSidebar();
    updateCompilerStatus();

    const lastId = state.settings.lastProjectId;
    const target = state.projects.find((p) => p.id === lastId) || state.projects[0];
    if (target) await openProject(target.id, { initial: true });
    else showWelcome();

    applyFontSize();
    finishSplash();
    console.log('[InnoStudio] ready');
    // 启动后静默检查一次远程更新；有新版才弹窗。
    setTimeout(() => { checkUpdate(false); }, 1200);
  } catch (e) {
    console.error(e);
    finishSplash();
    toast('初始化失败', e.message, 'error', 6000);
  }

  bus.on('build.log', onBuildLog);
  bus.on('build.state', onBuildState);
  bus.on('build.done', onBuildDone);
  bus.on('win.state', (d) => { document.body.dataset.max = d && d.maximized ? '1' : '0'; });
  bus.on('app.navigation', () => { });
}

function finishSplash() {
  const splash = $('#splash');
  const app = $('#app');
  if (app) app.hidden = false;
  if (splash) {
    splash.classList.add('off');
    setTimeout(() => splash.remove(), 400);
  }
  document.body.dataset.max = '0';
}

/* ---------------- 窗口 ---------------- */
function bindWindowChrome() {
  $$('[data-win]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.win;
      if (act === 'min') bridge.call('win.minimize');
      else if (act === 'max') bridge.call('win.toggleMaximize').then((max) => {
        document.body.dataset.max = max ? '1' : '0';
      });
      else if (act === 'close') bridge.call('win.close');
    });
  });
  $$('.rz').forEach((el) => {
    el.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      bridge.call('win.resize', { edge: el.dataset.edge });
    });
  });
  document.addEventListener('contextmenu', (e) => {
    if (!e.target.closest('input, textarea, .code-view, pre')) e.preventDefault();
  });
}

function bindTitlebar() {
  $$('[data-drag]').forEach((el) => {
    el.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('button, a, input')) return;
      bridge.call('win.drag');
    });
    el.addEventListener('dblclick', (e) => {
      if (e.target.closest('button, a, input')) return;
      bridge.call('win.toggleMaximize').then((max) => { document.body.dataset.max = max ? '1' : '0'; });
    });
  });
}

function bindPreviewPanel() {
  const copy = $('#btnCopyScript');
  if (copy) copy.addEventListener('click', () => {
    const view = $('#scriptView');
    copyText(view ? (view.dataset.script || view.textContent) : '').then(() => toast('脚本已复制', '可直接粘贴到 Inno Setup IDE'));
  });
  const refresh = $('#btnRefreshScript');
  if (refresh) refresh.addEventListener('click', () => refreshPreview(true));
  const close = $('#btnClosePreview');
  if (close) close.addEventListener('click', () => togglePreview(false));
  const exp = $('#btnExportFromPreview');
  if (exp) exp.addEventListener('click', () => exportIss());
}

function bindBuildChrome() {
  const fold = $('#btnBuildFold');
  if (fold) fold.addEventListener('click', () => toggleBuildDrawer());
  const cancel = $('#btnBuildCancel');
  if (cancel) cancel.addEventListener('click', () => cancelBuild());
}

/* ---------------- 菜单 ---------------- */
function menuItems(id) {
  const hasProject = !!state.project;
  switch (id) {
    case 'file':
      return [
        { label: '新建项目', icon: 'plus', kbd: 'Ctrl+N', action: () => newProjectFlow() },
        { label: '打开项目库', icon: 'grid', action: () => { showWelcome(); } },
        { sep: true },
        { label: '导入 Inno Setup 脚本…', icon: 'import', action: () => importProject('iss') },
        { label: '导入 InnoStudio 项目…', icon: 'upload', action: () => importProject('json') },
        { sep: true },
        { label: '保存项目', icon: 'save', kbd: 'Ctrl+S', disabled: !hasProject, action: () => saveProject(true) },
        { label: '导出 .iss 脚本…', icon: 'export', disabled: !hasProject, action: () => exportIss() },
        { label: '导出项目文件…', icon: 'download', disabled: !hasProject, action: () => exportProject() },
        { sep: true },
        { label: '关闭当前项目', icon: 'x', disabled: !hasProject, action: () => closeProject() },
        { label: '退出 InnoStudio', icon: 'power', kbd: 'Alt+F4', action: () => bridge.call('app.quit'), danger: true }
      ];
    case 'edit':
      return [
        { label: '撤销', icon: 'arrow-left', kbd: 'Ctrl+Z', disabled: !state.undo.length, action: () => undo() },
        { label: '重做', icon: 'arrow-right', kbd: 'Ctrl+Y', disabled: !state.redo.length, action: () => redo() },
        { sep: true },
        { label: '重命名项目…', icon: 'edit', disabled: !hasProject, action: () => renameProject() },
        { label: '复制项目', icon: 'copy', disabled: !hasProject, action: () => duplicateProject(state.project.id) },
        { sep: true },
        { label: '在资源管理器中显示数据目录', icon: 'folder-open', action: () => bridge.call('app.openData') }
      ];
    case 'view':
      return [
        { label: '脚本预览', icon: 'code', kbd: 'Ctrl+`', action: () => togglePreview() },
        { label: '构建控制台', icon: 'terminal', action: () => toggleBuildDrawer() },
        { sep: true },
        { label: '切换深色 / 浅色主题', icon: state.settings.theme === 'light' ? 'sun' : 'moon', action: () => toggleTheme() },
        { label: '脚本代码页', icon: 'file-code', disabled: !hasProject, action: () => navigatePage('code') },
        { label: '高级指令页', icon: 'wrench', disabled: !hasProject, action: () => navigatePage('advanced') },
        { sep: true },
        { label: '最大化 / 还原窗口', icon: 'monitor', action: () => bridge.call('win.toggleMaximize').then((m) => { document.body.dataset.max = m ? '1' : '0'; }) }
      ];
    case 'build':
      return [
        { label: '编译安装包', icon: 'play', kbd: 'F5', disabled: !hasProject || state.build.running, action: () => compileProject() },
        { label: '仅生成 .iss 脚本', icon: 'file-code', disabled: !hasProject, action: () => generateScriptOnly() },
        { label: '取消当前编译', icon: 'x', disabled: !state.build.running, action: () => cancelBuild(), danger: true },
        { sep: true },
        { label: '打开输出目录', icon: 'folder-open', disabled: !hasProject, action: () => openOutputDir() },
        { label: '构建历史', icon: 'history', action: () => navigatePage('history') }
      ];
    case 'help':
      return [
        { label: '快速上手', icon: 'book', action: () => showQuickGuide() },
        { label: 'Inno Setup 官方文档', icon: 'external', action: () => bridge.call('shell.openUrl', { url: 'https://jrsoftware.org/ishelp/' }) },
        { label: '脚本示例与技巧', icon: 'sparkles', action: () => showTips() },
        { sep: true },
        { label: '关于 InnoStudio', icon: 'info', action: () => showAbout() }
      ];
    default:
      return [];
  }
}

const MENUS = [
  { id: 'file', label: '文件' },
  { id: 'edit', label: '编辑' },
  { id: 'view', label: '视图' },
  { id: 'build', label: '构建' },
  { id: 'help', label: '帮助' }
];

function renderMenubar() {
  const bar = $('#menubar');
  bar.innerHTML = '';
  const menus = isSimple() ? MENUS.filter((m) => m.id !== 'edit') : MENUS;
  for (const m of menus) {
    const btn = h('button', { class: 'menu-item', onclick: () => {
      let items = menuItems(m.id);
      if (isSimple()) items = items.filter((it) => !(['脚本代码页', '高级指令页', '在资源管理器中显示数据目录'].includes(it.label)));
      openMenu(btn, items);
    } }, m.label);
    bar.appendChild(btn);
  }
}

/* ---------------- 侧边栏 ---------------- */
function bindSidebar() {
  $('#btnNewProject').addEventListener('click', () => newProjectFlow());
  $('#btnImportProject').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    openMenu(btn, [
      { label: '导入 Inno Setup 脚本 (.iss)', icon: 'import', action: () => importProject('iss') },
      { label: '导入 InnoStudio 项目 (.json)', icon: 'upload', action: () => importProject('json') }
    ], { align: 'right' });
  });
  $('#projSearch').addEventListener('input', () => { renderSidebar(); });
  $('#projSearchClear').addEventListener('click', () => { $('#projSearch').value = ''; renderSidebar(); $('#projSearch').focus(); });
  $$('[data-nav]').forEach((el) => el.addEventListener('click', () => {
    if (el.dataset.nav === 'settings') openSettings();
    else navigatePage('history');
  }));
}

function renderSidebar() {
  const list = $('#projList');
  const q = ($('#projSearch').value || '').trim().toLowerCase();
  const items = state.projects.filter((p) => !q || (p.name + ' ' + p.appName + ' ' + (p.source || '')).toLowerCase().includes(q));
  list.innerHTML = '';
  $('#projCount').textContent = String(state.projects.length);
  $('#projSearchClear').hidden = !q;

  if (!items.length) {
    list.appendChild(h('div', { class: 'proj-empty' },
      icon('folder-open', 26),
      h('div', {}, q ? '没有匹配的项目' : '还没有项目'),
      q ? h('div', {}, '换个关键词试试') : h('div', { style: { marginTop: '6px' } }, '点击上方“新建项目”开始')
    ));
    return;
  }
  for (const p of items) {
    const colors = gradientFor(p.appName || p.name);
    const active = state.project && state.project.id === p.id;
    const card = h('div', {
      class: 'proj-card' + (active ? ' active' : ''),
      title: p.name + (p.source ? '\n来源：' + p.source : ''),
      onclick: () => openProject(p.id),
      oncontextmenu: (e) => {
        e.preventDefault();
        openContextMenu(e.clientX, e.clientY, [
          { label: '打开项目', icon: 'folder-open', action: () => openProject(p.id) },
          { label: '重命名…', icon: 'edit', action: () => renameProject(p) },
          { label: '复制项目', icon: 'copy', action: () => duplicateProject(p.id) },
          { sep: true },
          { label: '导出 .iss 脚本…', icon: 'export', action: () => exportIss(p.id) },
          { label: '导出项目文件…', icon: 'download', action: () => exportProject(p.id) },
          { label: '在文件夹中显示', icon: 'folder', action: () => bridge.call('app.openData') },
          { sep: true },
          { label: '删除项目', icon: 'trash', danger: true, action: () => deleteProject(p) }
        ]);
      }
    },
      h('div', { class: 'proj-avatar', style: { background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})` } }, (p.appName || p.name || '?').slice(0, 1)),
      h('div', { class: 'proj-meta' },
        h('div', { class: 'proj-name' }, p.name),
        h('div', { class: 'proj-sub' }, 'v' + (p.appVersion || '1.0.0') + ' · ' + relTime(p.updated) + (p.files ? ' · ' + p.files + ' 文件' : ''))
      ),
      h('div', { class: 'proj-right' }, h('span', { class: 'proj-dot' }))
    );
    list.appendChild(card);
  }
}

function refreshSidebarStats() {
  $('#projCount').textContent = String(state.projects.length);
  renderSidebar();
}

async function refreshProjects(keepPage = true) {
  state.projects = await bridge.call('projects.list');
  renderSidebar();
}

/* ---------------- 打开 / 关闭项目 ---------------- */
async function openProject(id, opts = {}) {
  if (state.project && state.project.id === id) { if (opts.initial) { renderAll(); } return; }
  try {
    if (state.project && state.dirty) await saveProject(false);
    const doc = await bridge.call('projects.get', { id });
    normalizeProject(doc);
    state.project = doc;
    state.page = opts.page || 'overview';
    state.dirty = false;
    state.undo = []; state.redo = [];
    state.lastSnapshot = JSON.stringify(doc);
    state.snapshotDirty = false;
    state.settings.lastProjectId = id;
    saveSettings();
    $('#editorHead').hidden = false;
    $('#rail').hidden = false;
    renderAll();
    if (!opts.initial) toast('已打开项目', doc.name, 'info');
    refreshPreview(true);
  } catch (e) {
    toast('无法打开项目', e.message, 'error');
  }
}

function normalizeProject(doc) {
  doc.setup = doc.setup || {};
  doc.entries = doc.entries || {};
  for (const k of Object.keys(ENTRY_SECTIONS)) if (!Array.isArray(doc.entries[k])) doc.entries[k] = [];
  if (typeof doc.code !== 'string') doc.code = '';
  if (!Array.isArray(doc.rawSections)) doc.rawSections = [];
  if (!Array.isArray(doc.notes)) doc.notes = doc.notes || '';
}

async function closeProject() {
  if (!state.project) return;
  if (state.dirty) await saveProject(false);
  state.project = null;
  state.dirty = false;
  showWelcome();
  state.settings.lastProjectId = '';
  saveSettings();
}

function showWelcome() {
  state.project = null;
  state.page = 'overview';
  $('#editorHead').hidden = true;
  $('#rail').hidden = true;
  $('#editor').classList.remove('preview-open');
  const page = $('#page');
  page.innerHTML = '';
  const recent = state.projects.slice(0, 3);
  const welcome = h('div', { class: 'welcome' },
    h('div', { class: 'welcome-logo' }, h('img', { src: 'assets/brand256.png', alt: '' })),
    h('h1', {}, '把安装包做得', h('em', {}, '像产品一样精致')),
    h('p', {}, '可视化编辑 Inno Setup 的全部能力，内置简体中文编译器，一键生成专业的中文安装向导。界面、菜单、弹窗与下拉选项全部由 HTML / CSS / JavaScript 构建。'),
    h('div', { class: 'welcome-actions' },
      h('button', { class: 'btn primary lg', onclick: () => newProjectFlow() }, icon('plus', 15), '新建项目'),
      h('button', { class: 'btn soft lg', onclick: () => importProject('iss') }, icon('import', 15), '导入 .iss 脚本')
    ),
    h('div', { class: 'welcome-feats' },
      wf('box', '内置 Inno Setup 6.7.4'),
      wf('globe', '安装包全中文'),
      wf('code', 'HTMl / CSS / JS 界面'),
      wf('shield', '本地编译 · 不上传'),
      wf('history', '项目与构建历史')
    ),
    recent.length ? h('div', { class: 'welcome-recent' },
      h('div', { class: 'wr-title' }, icon('clock', 12), '最近项目'),
      h('div', { class: 'wr-list' }, recent.map((p) => h('button', { class: 'wr-card', onclick: () => openProject(p.id) },
        h('b', {}, p.name),
        h('span', {}, 'v' + (p.appVersion || '1.0.0') + ' · ' + relTime(p.updated))
      )))
    ) : null
  );
  page.appendChild(welcome);
  updateStatusBar();
  renderSidebar();
}

function wf(ic, text) {
  return h('div', { class: 'wf-item' }, icon(ic, 14), text);
}

/* ---------------- 渲染 ---------------- */
function renderAll() {
  if (!state.project) { showWelcome(); return; }
  renderHeader();
  renderRail();
  renderPage();
  $('#editorHead').hidden = false;
  $('#rail').hidden = false;
  $('#editor').classList.toggle('preview-open', state.previewOn);
  updateStatusBar();
  renderSidebar();
  applyFontSize();
}

function renderHeader() {
  const p = state.project;
  if (!p) return;
  const head = $('#editorHead');
  const appName = setupVal('AppName') || p.name;
  head.innerHTML = '';
  head.appendChild(h('div', { class: 'eh-left' },
    h('div', { class: 'eh-crumb' }, icon('grid', 11), '项目库', h('span', { style: { color: 'var(--text-faint)' } }, '/'), h('span', {}, p.name)),
    h('div', { class: 'eh-title-row' },
      h('div', { class: 'eh-title', title: p.name }, p.name),
      h('button', { class: 'eh-edit', title: '重命名', onclick: () => renameProject() }, icon('edit', 13))
    ),
    h('div', { class: 'eh-chips' },
      h('span', { class: 'chip accent' }, icon('box', 11), h('span', { id: 'chipApp' }, appName)),
      h('span', { class: 'chip' }, 'v' + (setupVal('AppVersion') || '1.0.0')),
      h('span', { class: 'chip' }, icon('file', 11), h('span', { id: 'chipFiles' }, entryCount('Files') + ' 个文件')),
      h('span', { class: 'chip' }, icon('globe', 11), '简体中文'),
      h('span', { class: 'chip', id: 'chipSave', style: { color: state.dirty ? 'var(--warn)' : 'var(--text-mute)' } },
        icon(state.dirty ? 'clock' : 'check', 11), state.dirty ? '未保存' : '已保存')
    )
  ));

  const compileBtn = h('button', { class: 'btn primary', onclick: () => compileProject(), disabled: state.build.running },
    icon(state.build.running ? 'loader' : 'play', 14), state.build.running ? '编译中…' : '编译安装包');
  const moreBtn = h('button', { class: 'btn primary', style: { padding: '0 8px', minWidth: '28px' }, title: '更多构建操作', onclick: () => {
    openMenu(moreBtn, menuItems('build'), { align: 'right' });
  } }, icon('chevron-down', 13));

  const moreIcon = h('button', {
    class: 'icon-btn soft', id: 'btnHeaderMore', title: '更多操作',
    onclick: () => openMenu(moreIcon, menuItems('file').filter((x) => /导出|复制|重命名|删除|关闭/.test(x.label || '')), { align: 'right' })
  }, icon('more', 15));

  head.appendChild(h('div', { class: 'eh-actions' },
    h('button', { class: 'icon-btn soft' + (state.previewOn ? ' active' : ''), id: 'btnPreviewToggle', title: '脚本预览', onclick: () => togglePreview() }, icon('code', 15)),
    h('button', { class: 'btn soft', onclick: () => saveProject(true) }, icon('save', 14), '保存'),
    compileBtn,
    moreBtn,
    moreIcon
  ));
}

function renderRail() {
  const rail = $('#rail');
  rail.innerHTML = '';
  rail.appendChild(h('div', { class: 'rail-label' }, '工作区'));
  for (const item of visiblePageList()) {
    let count = null;
    if (item.id === 'files') count = entryCount('Files') + entryCount('Dirs');
    if (item.id === 'icons') count = entryCount('Icons');
    if (item.id === 'registry') count = entryCount('Registry') + entryCount('INI');
    if (item.id === 'history') count = state.history.length;
    const btn = h('button', {
      class: 'rail-item' + (state.page === item.id ? ' active' : ''), 'data-page': item.id,
      onclick: () => navigatePage(item.id)
    }, icon(item.icon, 16), h('span', { class: 'grow', style: { textAlign: 'left' } }, item.name),
      count ? h('span', { class: 'count' }, String(count)) : null);
    rail.appendChild(btn);
  }
  rail.appendChild(h('div', { class: 'rail-spacer' }));
  rail.appendChild(h('button', { class: 'rail-item', onclick: openSettings }, icon('settings', 16), h('span', { class: 'grow', style: { textAlign: 'left' } }, '偏好设置')));
}

function navigatePage(id) {
  if (id === 'settings') return openSettings();
  if (isSimple() && !SIMPLE_PAGE_IDS.includes(id)) { id = 'overview'; }
  if (!state.project) {
    if (id !== 'history') return;
    state.page = id;
    showStandalonePage('history');
    return;
  }
  state.page = id;
  renderPage();
  $$('#rail .rail-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.page === id);
  });
  const pw = $('#page');
  pw.scrollTop = 0;
}

function showStandalonePage(id) {
  const head = $('#editorHead');
  head.hidden = false;
  head.innerHTML = '';
  head.appendChild(h('div', { class: 'eh-left' },
    h('div', { class: 'eh-crumb' }, icon('grid', 11), '项目库', h('span', { style: { color: 'var(--text-faint)' } }, '/'), h('span', {}, id === 'history' ? '构建历史' : '设置')),
    h('div', { class: 'eh-title-row' }, h('div', { class: 'eh-title' }, id === 'history' ? '构建历史' : '偏好设置')),
    h('div', { class: 'eh-chips' }, h('span', { class: 'chip' }, icon('folder', 11), state.projects.length + ' 个项目'))
  ));
  $('#rail').hidden = true;
  $('#editor').classList.remove('preview-open');
  const pageWrap = $('#page');
  pageWrap.innerHTML = '';
  const page = h('div', { class: 'page' });
  (V[id] || V.overview)(page);
  pageWrap.appendChild(page);
  applyFontSize();
}

function renderPage() {
  if (!state.project) { showWelcome(); return; }
  const pageWrap = $('#page');
  pageWrap.innerHTML = '';
  const page = h('div', { class: 'page' });
  const fn = V[state.page] || V.overview;
  fn(page);
  pageWrap.appendChild(page);
  applyFontSize();
  $('#chipFiles') && ($('#chipFiles').textContent = entryCount('Files') + ' 个文件');
}

function openSettings() {
  state.page = 'settings';
  if (!state.project) {
    $('#editorHead').hidden = false;
    $('#editorHead').innerHTML = '';
    $('#editorHead').appendChild(h('div', { class: 'eh-left' },
      h('div', { class: 'eh-crumb' }, icon('settings', 11), '偏好设置'),
      h('div', { class: 'eh-title-row' }, h('div', { class: 'eh-title' }, '偏好设置'))
    ));
    $('#rail').hidden = true;
                $('#editor').classList.remove('preview-open');
  }
  const pageWrap = $('#page');
  pageWrap.innerHTML = '';
  const page = h('div', { class: 'page' });
  V.settings(page);
  pageWrap.appendChild(page);
  pageWrap.scrollTop = 0;
  applyFontSize();
}

/* ---------------- 保存 / 脏状态 ---------------- */
function touchProject() {
  if (!state.project) return;
  state.dirty = true;
  if (!state.snapshotDirty) {
    state.undo.push(state.lastSnapshot || JSON.stringify(state.project));
    if (state.undo.length > 60) state.undo.shift();
    state.redo = [];
    state.snapshotDirty = true;
  }
  clearTimeout(snapshotTimer);
  snapshotTimer = setTimeout(() => {
    state.lastSnapshot = JSON.stringify(state.project);
    state.snapshotDirty = false;
  }, 700);
  updateSaveStatus();
  if (state.settings.autosave !== false) {
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => saveProject(false), 1500);
  }
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => refreshPreview(), 900);
  updateHeaderChips();
  refreshSidebarStatsSoon();
}

let sidebarRefreshTimer = null;
function refreshSidebarStatsSoon() {
  clearTimeout(sidebarRefreshTimer);
  sidebarRefreshTimer = setTimeout(async () => {
    if (!state.project) return;
    try {
      state.projects = await bridge.call('projects.list');
      renderSidebar();
    } catch { }
  }, 900);
}

function updateHeaderChips() {
  if (!state.project) return;
  const app = $('#chipApp');
  if (app) app.textContent = setupVal('AppName') || state.project.name;
  const files = $('#chipFiles');
  if (files) files.textContent = entryCount('Files') + ' 个文件';
  const save = $('#chipSave');
  if (save) {
    save.style.color = state.dirty ? 'var(--warn)' : 'var(--text-mute)';
    save.innerHTML = '';
    save.appendChild(icon(state.dirty ? 'clock' : 'check', 11));
    save.appendChild(h('span', {}, state.dirty ? '未保存' : '已保存'));
  }
}

function updateSaveStatus(saved) {
  const el = $('#stSave');
  if (!el) return;
  el.classList.toggle('pending', !saved && state.dirty);
  el.classList.toggle('ok', saved);
  el.textContent = state.dirty ? '有未保存的更改' : (saved ? '已保存 · ' + new Date().toLocaleTimeString('zh-CN', { hour12: false }) : '—');
}

async function saveProject(manual = false) {
  if (!state.project) return;
  clearTimeout(autosaveTimer);
  try {
    const doc = await bridge.call('projects.save', { project: state.project });
    state.project.id = doc.id;
    state.project.createdAt = doc.createdAt;
    state.project.updatedAt = doc.updatedAt;
    state.dirty = false;
    state.lastSnapshot = JSON.stringify(state.project);
    state.snapshotDirty = false;
    updateSaveStatus(true);
    updateHeaderChips();
    state.projects = await bridge.call('projects.list');
    renderSidebar();
    if (manual) toast('项目已保存', state.project.name);
    return true;
  } catch (e) {
    toast('保存失败', e.message, 'error');
    return false;
  }
}

function undo() {
  if (!state.undo.length || !state.project) return;
  state.redo.push(JSON.stringify(state.project));
  const snap = state.undo.pop();
  state.project = JSON.parse(snap);
  state.lastSnapshot = snap;
  state.snapshotDirty = false;
  state.dirty = true;
  updateSaveStatus();
  renderAll();
  refreshPreview();
  toast('已撤销', '', 'info', 1600);
}
function redo() {
  if (!state.redo.length || !state.project) return;
  state.undo.push(JSON.stringify(state.project));
  const snap = state.redo.pop();
  state.project = JSON.parse(snap);
  state.lastSnapshot = snap;
  state.snapshotDirty = false;
  state.dirty = true;
  updateSaveStatus();
  renderAll();
  refreshPreview();
  toast('已重做', '', 'info', 1600);
}

/* ---------------- 脚本预览 ---------------- */
function togglePreview(force) {
  state.previewOn = force === undefined ? !state.previewOn : !!force;
  $('#editor').classList.toggle('preview-open', state.previewOn && !!state.project);
  state.settings.showPreview = state.previewOn;
  saveSettings();
  const btn = $('#btnPreviewToggle');
  if (btn) btn.classList.toggle('active', state.previewOn);
  if (state.previewOn) refreshPreview(true);
}

async function refreshPreview(force = false) {
  if (!state.project) return;
  const seq = ++previewSeq;
  try {
    const script = await bridge.call('script.preview', { project: state.project });
    if (seq !== previewSeq) return;
    const view = $('#scriptView');
    view.innerHTML = '<code></code>';
    view.firstChild.innerHTML = highlightIss(script);
    $('#previewLines').textContent = script.split('\n').length + ' 行';
    $('#previewState').textContent = '实时同步 · ' + new Date().toLocaleTimeString('zh-CN', { hour12: false });
    view.dataset.script = script;
  } catch (e) {
    $('#previewState').textContent = '预览失败';
  }
}

/* ---------------- 构建 ---------------- */
function showBuildDrawer(fold = false) {
  const d = $('#buildDrawer');
  d.hidden = false;
  d.classList.toggle('folded', !!fold);
}

function toggleBuildDrawer() {
  const d = $('#buildDrawer');
  if (d.hidden) { d.hidden = false; d.classList.remove('folded'); return; }
  d.classList.toggle('folded');
}

function resetBuildUI() {
  $('#buildLog').innerHTML = '';
  $('#buildResult').hidden = true;
  $('#buildResult').innerHTML = '';
  $('#buildProgressBar').style.width = '2%';
  $('#btnBuildCancel').hidden = false;
  $('#buildSub').textContent = '准备编译 · ' + (state.project ? state.project.name : '');
}

function appendBuildLine(line, level = 'info') {
  const log = $('#buildLog');
  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  const ln = h('div', { class: 'ln ' + level },
    h('span', { class: 't' }, time),
    h('span', { class: 'grow', style: { whiteSpace: 'pre-wrap' } }, line));
  log.appendChild(ln);
  log.scrollTop = log.scrollHeight;
}

async function compileProject() {
  if (!state.project || state.build.running) return;
  if (state.previewOn) refreshPreview();
  const ok = await saveProject(false);
  if (!ok) return;
  state.build.running = true;
  state.build.startedAt = Date.now();
  showBuildDrawer(false);
  resetBuildUI();
  renderHeader();
  updateStatusBar();
  appendBuildLine('正在启动 Inno Setup 编译器…', 'cmd');
  appendBuildLine('项目：' + state.project.name, 'cmd');
  $('#buildProgressBar').style.width = '10%';
  try {
    const res = await bridge.call('build.start', { project: state.project });
    state.build.jobId = res.jobId;
    appendBuildLine('工作脚本：' + res.script, 'cmd');
    appendBuildLine('输出目录：' + res.outputDir, 'cmd');
    $('#buildProgressBar').style.width = '25%';
    clearInterval(buildTimer);
    buildTimer = setInterval(() => {
      const w = parseFloat($('#buildProgressBar').style.width) || 25;
      if (w < 88) $('#buildProgressBar').style.width = (w + Math.random() * 4) + '%';
    }, 900);
  } catch (e) {
    state.build.running = false;
    $('#buildProgressBar').style.width = '0%';
    appendBuildLine('启动失败：' + e.message, 'error');
    renderHeader();
    updateStatusBar();
    toast('无法启动编译', e.message, 'error', 6000);
  }
}

function onBuildLog(d) {
  if (!d) return;
  appendBuildLine(d.line, d.level === 'error' ? 'error' : 'info');
}

function onBuildState(d) {
  if (!d) return;
  if (d.phase === 'compiling') {
    $('#buildSub').textContent = '正在编译 · ' + (state.project ? state.project.name : '');
    $('#buildProgressBar').style.width = '30%';
  }
}

function onBuildDone(d) {
  state.build.running = false;
  clearInterval(buildTimer);
  $('#btnBuildCancel').hidden = true;
  $('#buildProgressBar').style.width = '100%';
  $('#buildSub').textContent = d.success ? '编译成功' : '编译失败';
  renderHeader();
  updateStatusBar();

  const result = $('#buildResult');
  result.hidden = false;
  result.innerHTML = '';
  if (d.success) {
    result.appendChild(icon('check-circle', 26));
    result.appendChild(h('div', { class: 'br-info' },
      h('div', { class: 'br-title' }, '安装包已生成', h('span', { class: 'badge green' }, fmtBytes(d.sizeBytes)), h('span', { class: 'badge' }, fmtDuration(d.durationMs))),
      h('div', { class: 'br-path', title: d.outputFile }, d.outputFile)
    ));
    result.appendChild(h('button', { class: 'btn soft sm', onclick: () => bridge.call('fs.reveal', { path: d.outputFile }) }, icon('folder-open', 12), '打开位置'));
    result.appendChild(h('button', { class: 'btn primary sm', onclick: () => bridge.call('fs.open', { path: d.outputFile }) }, icon('play', 12), '运行安装包'));
    toast('编译成功', fmtBytes(d.sizeBytes) + ' · ' + fmtDuration(d.durationMs), 'success', 4200);
  } else {
    result.appendChild(icon('x-circle', 26));
    result.appendChild(h('div', { class: 'br-info' },
      h('div', { class: 'br-title' }, '编译失败'),
      h('div', { class: 'br-path' }, d.message || '请查看上方日志')
    ));
    result.appendChild(h('button', { class: 'btn soft sm', onclick: () => openLog((state.history || []).find((x) => x.id === d.jobId) || { id: d.jobId, success: false, outputFile: '' }) }, icon('terminal', 12), '查看日志'));
    toast('编译失败', d.message || '请查看构建日志', 'error', 6000);
  }

  state.build.jobId = null;
  refreshHistory();
  refreshProjects();
  appendBuildLine(d.success ? '✔ 编译完成，耗时 ' + fmtDuration(d.durationMs) : '✘ 编译失败：' + d.message, d.success ? 'ok' : 'error');
}

async function refreshHistory() {
  try {
    state.history = await bridge.call('history.list');
    if (state.page === 'history') {
      if (state.project) renderPage();
      else showStandalonePage('history');
    }
    refreshSidebarStats();
  } catch { }
}

function cancelBuild() {
  bridge.call('build.cancel').then(() => {
    appendBuildLine('已请求取消编译…', 'error');
    toast('正在取消编译', '', 'info');
  });
}

async function generateScriptOnly() {
  if (!state.project) return;
  const ok = await saveProject(false);
  if (!ok) return;
  try {
    const script = await bridge.call('script.preview', { id: state.project.id });
    const path = await openFilePicker({
      mode: 'save', title: '保存 .iss 脚本',
      startPath: state.settings.defaultOutputDir,
      defaultName: safeFileName(setupVal('AppName') || state.project.name, 'Setup') + '.iss'
    });
    if (!path) return;
    await bridge.call('fs.writeText', { path, content: script });
    toast('脚本已生成', path, 'success', 4000);
  } catch (e) {
    toast('生成脚本失败', e.message, 'error');
  }
}

function openOutputDir() {
  if (!state.project) return;
  const dir = setupVal('OutputDir') || state.settings.defaultOutputDir || (state.info && state.info.outputDir);
  if (!dir) return toast('未设置输出目录', '', 'warn');
  bridge.call('fs.open', { path: dir });
}

/* ---------------- 项目操作 ---------------- */
async function newProjectFlow() {
  let tplId = 'desktop';
  const nameInput = h('input', { class: 'input', value: '我的应用', placeholder: '例如：优幕' });
  const appInput = h('input', { class: 'input', value: '我的应用', placeholder: '安装向导中显示的名称' });
  const verInput = h('input', { class: 'input', value: '1.0.0', placeholder: '1.0.0' });
  let nameTouched = false, appTouched = false;
  nameInput.addEventListener('input', () => { nameTouched = true; if (!appTouched) appInput.value = nameInput.value; });
  appInput.addEventListener('input', () => { appTouched = true; });
  verInput.addEventListener('input', () => { });

  const tplGrid = h('div', { class: 'tpl-grid' });
  const renderTpls = () => {
    tplGrid.innerHTML = '';
    for (const t of TEMPLATES) {
      tplGrid.appendChild(h('button', {
        class: 'tpl' + (t.id === tplId ? ' sel' : ''),
        onclick: () => { tplId = t.id; renderTpls(); }
      }, h('div', { class: 'tp-ico' }, icon(t.icon, 16)), h('b', {}, t.name), h('span', {}, t.desc)));
    }
  };
  renderTpls();

  const content = h('div', { class: 'col', style: { gap: '16px' } },
    h('div', { class: 'field-grid' },
      h('div', { class: 'field' }, h('div', { class: 'field-label' }, h('b', {}, '项目名称'), h('span', { class: 'req' }, '*')), nameInput),
      h('div', { class: 'field' }, h('div', { class: 'field-label' }, h('b', {}, '应用名称'), h('span', { class: 'req' }, '*')), appInput),
      h('div', { class: 'field' }, h('div', { class: 'field-label' }, h('b', {}, '版本号')), verInput)
    ),
    h('div', { class: 'field' },
      h('div', { class: 'field-label' }, h('b', {}, '选择模板')),
      tplGrid
    ),
    h('div', { class: 'note' }, icon('sparkles', 15), h('span', {}, '模板只决定初始设置，创建后所有内容都可以继续修改。安装包始终使用简体中文。'))
  );

  const create = async () => {
    const name = nameInput.value.trim();
    const appName = appInput.value.trim() || name;
    if (!name) { toast('请输入项目名称', '', 'warn'); nameInput.focus(); return; }
    try {
      const proj = createProject({ name, appName, version: verInput.value.trim() || '1.0.0', template: tplId });
      const doc = await bridge.call('projects.save', { project: proj });
      state.projects = await bridge.call('projects.list');
      renderSidebar();
      api.close();
      await openProject(doc.id, { page: 'overview' });
      toast('项目已创建', name, 'success');
    } catch (e) { toast('创建失败', e.message, 'error'); }
  };

  const footer = h('div', { class: 'row', style: { width: '100%', justifyContent: 'flex-end' } },
    h('button', { class: 'btn ghost', onclick: () => api.close() }, '取消'),
    h('button', { class: 'btn primary', onclick: create }, icon('plus', 13), '创建项目')
  );

  const api = openModal({ title: '新建安装包项目', subtitle: '填写基本信息，稍后可以继续调整全部细节。', iconName: 'package', size: 'md', content, footer });
  nameInput.focus();
  nameInput.select();
}

function renameProject(p) {
  const target = p || state.project;
  if (!target) return;
  promptDialog({
    title: '重命名项目', label: '项目名称', value: target.name, confirmText: '重命名'
  }).then(async (name) => {
    if (!name) return;
    try {
      if (state.project && state.project.id === target.id) {
        state.project.name = name;
        await saveProject(false);
      } else {
        await bridge.call('projects.rename', { id: target.id, name });
        state.projects = await bridge.call('projects.list');
        renderSidebar();
      }
      if (state.project && state.project.id === target.id) renderHeader();
      toast('已重命名', name);
    } catch (e) { toast('重命名失败', e.message, 'error'); }
  });
}

async function duplicateProject(id) {
  try {
    const doc = await bridge.call('projects.duplicate', { id });
    state.projects = await bridge.call('projects.list');
    renderSidebar();
    toast('已创建副本', doc.name);
    await openProject(doc.id);
  } catch (e) { toast('复制失败', e.message, 'error'); }
}

async function deleteProject(p) {
  const target = p;
  const ok = await confirmDialog({
    title: '删除项目',
    message: '确定删除“' + target.name + '”吗？项目文件将被移除，已编译的安装包不会被删除。',
    danger: true, confirmText: '删除项目',
    detail: '此操作不可撤销。'
  });
  if (!ok) return;
  try {
    await bridge.call('projects.delete', { id: target.id });
    state.projects = await bridge.call('projects.list');
    if (state.project && state.project.id === target.id) {
      state.project = null;
      state.dirty = false;
      showWelcome();
    }
    renderSidebar();
    refreshHistory();
    toast('项目已删除', target.name, 'info');
  } catch (e) { toast('删除失败', e.message, 'error'); }
}

/* ---------------- 导入导出 ---------------- */
async function importProject(kind) {
  try {
    const picked = await openFilePicker({
      mode: 'file', title: kind === 'iss' ? '导入 Inno Setup 脚本' : '导入 InnoStudio 项目',
      extensions: kind === 'iss' ? ['iss'] : ['json'],
      startPath: state.settings.defaultOutputDir
    });
    if (!picked) return;
    const doc = kind === 'iss'
      ? await bridge.call('projects.importIss', { path: picked })
      : await bridge.call('projects.importJson', { path: picked });
    state.projects = await bridge.call('projects.list');
    renderSidebar();
    await openProject(doc.id);
    toast(kind === 'iss' ? '脚本已导入' : '项目已导入', doc.name, 'success');
  } catch (e) {
    toast('导入失败', e.message, 'error', 6000);
  }
}

async function exportIss(explicitId) {
  const id = explicitId || (state.project && state.project.id);
  if (!id) return;
  if (!explicitId && state.dirty) await saveProject(false);
  try {
    const doc = await bridge.call('projects.get', { id });
    const picked = await openFilePicker({
      mode: 'save', title: '导出 .iss 脚本',
      startPath: state.settings.defaultOutputDir,
      defaultName: safeFileName(doc.setup.AppName || doc.name, 'Setup') + '.iss'
    });
    if (!picked) return;
    await bridge.call('projects.exportIss', { id, path: picked });
    toast('脚本已导出', picked, 'success', 4000);
  } catch (e) { toast('导出失败', e.message, 'error'); }
}

async function exportProject(explicitId) {
  const id = explicitId || (state.project && state.project.id);
  if (!id) return;
  if (!explicitId && state.dirty) await saveProject(false);
  try {
    const doc = await bridge.call('projects.get', { id });
    const picked = await openFilePicker({
      mode: 'save', title: '导出项目文件',
      startPath: state.settings.defaultOutputDir,
      defaultName: safeFileName(doc.name, '项目') + '.inno.json'
    });
    if (!picked) return;
    await bridge.call('projects.exportJson', { id, path: picked });
    toast('项目已导出', picked, 'success', 4000);
  } catch (e) { toast('导出失败', e.message, 'error'); }
}

/* ---------------- 帮助 ---------------- */
function showQuickGuide() {
  const content = h('div', { class: 'col', style: { gap: '12px' } },
    h('div', { class: 'tip-item' }, h('div', { class: 'ti-num' }, '1'), h('span', {}, '新建项目，填写应用名称、版本与模板。')),
    h('div', { class: 'tip-item' }, h('div', { class: 'ti-num' }, '2'), h('span', {}, '在“文件与目录”添加程序文件夹；在“图标与快捷方式”创建桌面与开始菜单入口。')),
    h('div', { class: 'tip-item' }, h('div', { class: 'ti-num' }, '3'), h('span', {}, '按需在“安装选项”设置权限、界面、压缩方式；语言页默认已启用简体中文。')),
    h('div', { class: 'tip-item' }, h('div', { class: 'ti-num' }, '4'), h('span', {}, '点击右上角“编译安装包”，产物路径、大小、耗时与日志会保存在“构建历史”。'))
  );
  openModal({
    title: '快速上手', subtitle: '四步完成一个中文安装包', iconName: 'book', size: 'sm',
    content,
    footer: h('div', { class: 'row', style: { width: '100%', justifyContent: 'flex-end' } },
      h('button', { class: 'btn primary', onclick: () => modalStack[modalStack.length - 1].close() }, '开始使用'))
  });
}

function showTips() {
  openModal({
    title: '脚本示例与技巧', subtitle: '一些常用的 Inno Setup 写法', iconName: 'sparkles', size: 'md',
    content: h('div', { class: 'col', style: { gap: '12px' } },
      h('div', { class: 'note' }, icon('info', 15), h('span', {}, '在“脚本代码”页粘贴以下片段即可扩展安装包能力。')),
      codeTip('安装完成后运行程序', `[Run]\nFilename: "{app}\\App.exe"; Description: "运行 App"; Flags: nowait postinstall skipifsilent`),
      codeTip('开机自启动', `[Registry]\nRoot: HKCU; Subkey: "Software\\Microsoft\\Windows\\CurrentVersion\\Run"; ValueType: string; ValueName: "MyApp"; ValueData: "{app}\\App.exe"`),
      codeTip('文件关联', `[Registry]\nRoot: HKCR; Subkey: ".myext"; ValueType: string; ValueData: "MyApp.Document"; Flags: uninsdeletevalue`)
    ),
    footer: h('div', { class: 'row', style: { width: '100%', justifyContent: 'flex-end' } },
      h('button', { class: 'btn primary', onclick: () => modalStack[modalStack.length - 1].close() }, '知道了'))
  });
}

function codeTip(title, text) {
  return h('div', { class: 'section-block' },
    h('div', { class: 'sb-head' }, icon('file-code', 14), h('b', {}, title)),
    h('div', { class: 'sb-body' }, h('pre', { class: 'code-view', style: { maxHeight: '140px', padding: '0', fontSize: '11.5px' } }, h('code', {}, text)))
  );
}

/* ---------------- 主题 / 状态 ---------------- */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme === 'light' ? 'light' : 'dark';
  state.settings.theme = theme;
}

function toggleTheme() {
  const next = (state.settings.theme === 'light') ? 'dark' : 'light';
  applyTheme(next);
  saveSettings();
  if (state.page === 'settings' && state.project) renderPage();
}

function updateCompilerStatus() {
  const info = state.info || {};
  const el = $('#stCompiler');
  const chip = $('#tbCompiler');
  if (el) el.textContent = 'Inno Setup ' + (info.compilerVersion || '6.7.4') + ' · 内置中文';
  if (chip) chip.textContent = '内置 Inno Setup ' + (info.compilerVersion || '6.7.4');
}

async function refreshCompilerInfo() {
  try {
    state.info = await bridge.call('app.info');
    state.settings.compilerPath = state.info.settings.compilerPath || '';
    updateCompilerStatus();
  } catch { }
}

function updateStatusBar() {
  const el = $('#stProject');
  if (el) el.textContent = state.project ? state.project.name + ' · ' + (setupVal('AppName') || '') : '未打开项目';
  updateSaveStatus(!state.dirty && !!state.project);
}

/* ---------------- 快捷键 ---------------- */
function bindGlobalKeys() {
  window.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); saveProject(true); return; }
    if (mod && e.key.toLowerCase() === 'n') { e.preventDefault(); newProjectFlow(); return; }
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    if (mod && e.key === '`') { e.preventDefault(); togglePreview(); return; }
    if (e.key === 'F5') { e.preventDefault(); compileProject(); return; }
    if (e.key === 'Escape' && activeMenu) closeMenu();
  });
}
