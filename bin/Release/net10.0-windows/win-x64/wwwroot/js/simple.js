/* =========================================================
   InnoStudio · 简易模式
   ========================================================= */

const SIMPLE_PAGE_IDS = ['overview', 'basic', 'install', 'files', 'history'];

function isSimple() {
  return !state.settings || state.settings.simpleMode !== false;
}

function visiblePageList() {
  return isSimple() ? PAGE_LIST.filter((p) => SIMPLE_PAGE_IDS.includes(p.id)) : PAGE_LIST;
}

function applyModeChrome() {
  const simple = isSimple();
  document.body.classList.toggle('simple-mode', simple);
  document.body.dataset.mode = simple ? 'simple' : 'full';
  if (simple) state.previewOn = false;
  else if (state.settings.showPreview !== false && window.innerWidth >= 1340) state.previewOn = true;
  const editor = $('#editor');
  if (editor) editor.classList.toggle('preview-open', state.previewOn && !simple);
}

async function setSimpleMode(on) {
  state.settings.simpleMode = !!on;
  applyModeChrome();
  if (isSimple() && !SIMPLE_PAGE_IDS.includes(state.page)) state.page = 'overview';
  renderMenubar();

  // 立即重建导航与当前页；设置页原本不会经过 renderAll，导致切换后要重启才看到新布局。
  if (!state.project) {
    showWelcome();
  } else if (state.page === 'settings') {
    renderHeader();
    renderRail();
    openSettings();
  } else {
    renderAll();
  }

  await saveSettings();
  toast(on ? '已切换到简易模式' : '已切换到完整模式', on ? '只显示最常用的功能，界面更清爽。' : '全部高级选项已恢复显示。', 'success');
}

/* ---------- 简单安装选项用的辅助 ---------- */
function simpleAppName() { return setupVal('AppName') || P().name; }

function mainExeName() {
  const run = entryList('Run').find((e) => /\.exe$/i.test(e.Filename || ''));
  if (run) {
    const n = baseName(String(run.Filename).replace(/^\{app\}\\?/i, ''));
    if (/\.exe$/i.test(n)) return n;
  }
  const files = entryList('Files');
  const exe = files.find((f) => /\.exe$/i.test(f.DestName || f.Source || ''));
  if (exe) {
    const n = baseName(exe.DestName || exe.Source || '');
    if (/\.exe$/i.test(n)) return n;
  }
  return safeFileName(simpleAppName(), 'App') + '.exe';
}

function appExePath() {
  const run = entryList('Run').find((e) => /\.exe$/i.test(e.Filename || ''));
  if (run) return run.Filename;
  return '{app}\\' + mainExeName();
}
function projectExeSourcePath() {
  const run = entryList('Run').find((e) => /\.exe$/i.test(e.Filename || ''));
  const rel = run ? String(run.Filename).replace(/^\{app\}\\?/i, '').replace(/\//g, '\\') : mainExeName();
  if (!rel) return '';
  const relName = baseName(rel).toLowerCase();
  for (const f of entryList('Files')) {
    const source = String(f.Source || '').replace(/\//g, '\\');
    if (!source) continue;
    if (/\.exe$/i.test(source)) {
      const dest = String(f.DestName || '').replace(/\//g, '\\');
      if (baseName(source).toLowerCase() === relName || (dest && baseName(dest).toLowerCase() === relName)) {
        return source.replace(/[\\/]\*$/, '');
      }
    } else if (/[\\/]\*$/.test(source) || !/\.[a-z0-9]{1,8}$/i.test(source)) {
      const dir = source.replace(/[\\/]\*$/, '');
      return dir + '\\' + rel;
    }
  }
  return '';
}

async function toggleUseExeIcon(on) {
  const p = P();
  p.useExeIcon = !!on;
  if (on) {
    const src = p.exeIconSource || projectExeSourcePath();
    if (!src) {
      p.useExeIcon = false;
      renderPage();
      toast('还没有可用的启动 EXE', '先在“文件与目录”里添加文件夹并选择安装后启动程序。', 'warn');
      return;
    }
    try {
      const extracted = await bridge.call('fs.extractIcon', { path: src });
      p.exeIconSource = src;
      p.exeIconPath = extracted.path;
      setSetup('SetupIconFile', extracted.path);
      touchProject();
      renderPage();
      toast('已使用启动 EXE 的图标', extracted.path, 'success');
    } catch (e) {
      p.useExeIcon = false;
      renderPage();
      toast('图标提取失败', e.message, 'warn');
    }
    return;
  }
  if (p.exeIconPath && String(setupVal('SetupIconFile') || '') === String(p.exeIconPath)) setSetup('SetupIconFile', '');
  p.exeIconSource = '';
  p.exeIconPath = '';
  touchProject();
  renderPage();
}

function appDesktopPath() { return '{autodesktop}\\' + simpleAppName(); }
function appGroupPath() { return '{group}\\' + simpleAppName(); }

function isDesktopShortcut(e) {
  const name = String(e.Name || '').toLowerCase();
  const file = String(e.Filename || '').toLowerCase();
  return /^\{autodesktop\}/i.test(e.Name || '') || /^\{commondesktop\}/i.test(e.Name || '') ||
    /^\{userdesktop\}/i.test(e.Name || '') || (name.includes('桌面') && (file.includes('{app}\\') || name.includes(simpleAppName().toLowerCase())));
}

function hasDesktopShortcut() {
  const app = simpleAppName().toLowerCase();
  return entryList('Icons').some((e) => {
    const name = String(e.Name || '').toLowerCase();
    const file = String(e.Filename || '').toLowerCase();
    return (/^\{autodesktop\}/i.test(e.Name || '') || /^\{commondesktop\}/i.test(e.Name || '') ||
      /^\{userdesktop\}/i.test(e.Name || '')) && (name.includes(app) || file.includes(mainExeName().toLowerCase()));
  });
}

function setDesktopShortcut(on) {
  const list = entryList('Icons');
  const app = simpleAppName().toLowerCase();
  const exe = mainExeName().toLowerCase();
  const kept = list.filter((e) => {
    const name = String(e.Name || '').toLowerCase();
    const file = String(e.Filename || '').toLowerCase();
    const desktop = /^\{autodesktop\}/i.test(e.Name || '') || /^\{commondesktop\}/i.test(e.Name || '') || /^\{userdesktop\}/i.test(e.Name || '');
    return !(desktop && (name.includes(app) || file.includes(exe)));
  });
  if (on) kept.push({
    Name: appDesktopPath(), Filename: appExePath(), WorkingDir: '{app}',
    IconFilename: appExePath(), Comment: '启动 ' + simpleAppName()
  });
  P().entries.Icons = kept;
  touchProject();
}

function hasStartMenuShortcut() {
  const app = simpleAppName().toLowerCase();
  return entryList('Icons').some((e) => {
    const name = String(e.Name || '').toLowerCase();
    const file = String(e.Filename || '').toLowerCase();
    return /^\{group\}/i.test(e.Name || '') && !name.includes('卸载') && !file.includes('{uninstallexe') &&
      (name.includes(app) || file.includes(mainExeName().toLowerCase()));
  });
}

function setStartMenuShortcut(on) {
  const list = entryList('Icons');
  const app = simpleAppName().toLowerCase();
  const exe = mainExeName().toLowerCase();
  const kept = list.filter((e) => {
    const name = String(e.Name || '').toLowerCase();
    const file = String(e.Filename || '').toLowerCase();
    return !(/^\{group\}/i.test(e.Name || '') && !name.includes('卸载') && !file.includes('{uninstallexe') &&
      (name.includes(app) || file.includes(exe)));
  });
  if (on) kept.push({
    Name: appGroupPath(), Filename: appExePath(), WorkingDir: '{app}',
    IconFilename: appExePath(), Comment: '启动 ' + simpleAppName()
  });
  P().entries.Icons = kept;
  touchProject();
}

function hasRunAfterInstall() {
  return entryList('Run').some((e) => String(e.Filename || '').toLowerCase().includes(mainExeName().toLowerCase()));
}

function setRunAfterInstall(on) {
  const list = entryList('Run');
  const exe = mainExeName().toLowerCase();
  const kept = list.filter((e) => !String(e.Filename || '').toLowerCase().includes(exe));
  if (on) kept.push({
    Filename: appExePath(), Description: '运行 ' + simpleAppName(),
    StatusMsg: '正在启动 ' + simpleAppName(), Flags: 'nowait postinstall skipifsilent'
  });
  P().entries.Run = kept;
  touchProject();
}

function simpleSwitch(checked, onChange) {
  const input = h('input', { type: 'checkbox', checked: !!checked });
  input.addEventListener('change', () => onChange(input.checked));
  return h('label', { class: 'switch' }, input, h('span', { class: 'track' }, h('span', { class: 'thumb' })));
}

function simpleRow(title, desc, control, extra) {
  return h('div', { class: 'set-row' },
    h('div', { class: 'sr-info' }, h('b', {}, title), desc ? h('span', {}, desc) : null, extra || null),
    h('div', { class: 'sr-ctrl' }, control)
  );
}

function simpleSelect(options, value, onChange) {
  const sel = createSelect({ options, value: value, searchable: options.length > 7, onChange });
  return sel.el;
}

/* ---------- 简易模式 · 概览 ---------- */
V.simpleOverview = (page) => {
  const p = P();
  const app = simpleAppName();
  const version = setupVal('AppVersion') || '1.0.0';
  const hist = (state.history || []).filter((x) => x.projectId === p.id);
  const okCount = hist.filter((x) => x.success).length;
  const last = hist[0];
  const colors = gradientFor(app);

  const hero = h('div', { class: 'overview-hero' },
    h('div', { class: 'ov-hero-row' },
      h('div', { class: 'ov-app-icon', style: { background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})` } }, (app || 'A').slice(0, 1)),
      h('div', { class: 'ov-hero-main' },
        h('h2', {}, app),
        h('div', { class: 'ov-sub' },
          h('span', { class: 'badge blue' }, 'v' + version),
          h('span', { class: 'badge' }, icon('globe', 10), '简体中文'),
          h('span', { class: 'badge' }, icon('sparkles', 10), '简易模式')
        )
      ),
      h('div', { class: 'ov-hero-actions' },
        h('button', { class: 'btn soft', onclick: () => navigatePage('install') }, icon('sliders', 14), '安装选项'),
        h('button', { class: 'btn primary', onclick: () => compileProject() }, icon('play', 14), '编译安装包')
      )
    ),
    h('div', { class: 'ov-hero-bar' },
      h('div', { class: 'ob' }, '输出文件', h('b', {}, (setupVal('OutputBaseFilename') || safeFileName(app) + '_安装包') + '.exe')),
      h('div', { class: 'ob' }, '安装目录', h('b', {}, setupVal('DefaultDirName') || '{autopf}\\' + app)),
      h('div', { class: 'ob' }, '再次安装', h('b', {}, setupVal('UsePreviousAppDir') === 'no' ? '重新选择目录' : '自动沿用上次目录'))
    )
  );

  const statGrid = h('div', { class: 'stat-grid' },
    statCard('c1', 'file', entryCount('Files'), '程序文件'),
    statCard('c2', 'star', (hasDesktopShortcut() ? 1 : 0) + (hasStartMenuShortcut() ? 1 : 0), '已启用快捷方式'),
    statCard('c3', 'check-circle', okCount + ' / ' + hist.length, '成功 / 总构建'),
    statCard('c4', 'box', fmtBytes(last && last.sizeBytes || 0), '最近产物大小')
  );

  const quick = h('div', { class: 'quick-grid' },
    quickBtn('folder-plus', '添加程序文件', '选择要打包的目录或文件', () => navigatePage('files')),
    quickBtn('sliders', '常用安装选项', '路径、快捷方式与覆盖安装', () => navigatePage('install')),
    quickBtn('play', '编译安装包', '一键生成中文安装向导', () => compileProject()),
    quickBtn('history', '构建历史', '查看产物、耗时与日志', () => navigatePage('history'))
  );

  const checklist = h('div', { class: 'mini-list' },
    checkItem(!!setupVal('AppName'), '已填写应用名称'),
    checkItem(entryCount('Files') > 0, '已添加程序文件'),
    checkItem(hasDesktopShortcut() || hasStartMenuShortcut(), '已创建快捷方式'),
    checkItem(okCount > 0, '已成功编译过安装包')
  );

  const lastCard = last ? h('div', { class: 'mini-list' },
    h('div', { class: 'mi' },
      h('div', { class: 'mi-ico', style: last.success ? { color: 'var(--success)' } : { color: 'var(--danger)' } }, icon(last.success ? 'check-circle' : 'x-circle', 13)),
      h('div', { class: 'mi-text' }, h('b', {}, last.success ? '最近一次编译成功' : '最近一次编译失败'),
        h('span', {}, fmtDate(last.startedAt) + ' · ' + fmtDuration(last.durationMs) + (last.sizeBytes ? ' · ' + fmtBytes(last.sizeBytes) : ''))),
      h('div', { class: 'mi-right' }, last.success
        ? h('button', { class: 'link-btn', onclick: () => bridge.call('fs.reveal', { path: last.outputFile }) }, '打开位置')
        : h('button', { class: 'link-btn', onclick: () => openLog(last) }, '查看日志'))
    )
  ) : h('div', { class: 'mini-empty' }, '还没有构建记录，点击“编译安装包”生成第一个中文安装包。');

  page.appendChild(hero);
  page.appendChild(statGrid);
  const cols = h('div', { class: 'ov-cols' },
    card('快速开始', '四个步骤就能生成安装包。', 'sparkles', null, quick),
    h('div', { class: 'col', style: { gap: '14px' } },
      card('最近构建', '安装包是否已经生成。', 'terminal', null, lastCard),
      card('发布前检查', '确认这些项目后就可以分发。', 'check-circle', null, checklist)
    )
  );
  page.appendChild(cols);
  page.appendChild(h('div', { class: 'simple-tip-row', style: { marginTop: '10px' } },
    h('span', {}, icon('info', 13), '当前为简易模式，只显示常用功能。'),
    h('button', { class: 'link-btn', onclick: () => setSimpleMode(false) }, '切换到完整模式 →')
  ));
};

/* ---------- 简易模式 · 基础信息 ---------- */
V.simpleBasic = (page) => {
  const app = simpleAppName();
  page.appendChild(pageHead('基础信息', '只填最必要的应用信息，其余细节可以随时切换到完整模式调整。'));
  const grid = h('div', { class: 'field-grid' },
    fieldNode({ key: 'AppName', label: '应用名称', required: true, ph: '我的应用' }, setupVal('AppName'), (v) => setSetup('AppName', v)),
    fieldNode({ key: 'AppVersion', label: '版本号', required: true, ph: '1.0.0' }, setupVal('AppVersion'), (v) => setSetup('AppVersion', v)),
    fieldNode({ key: 'AppPublisher', label: '发布者', ph: '我的工作室' }, setupVal('AppPublisher'), (v) => setSetup('AppPublisher', v)),
    fieldNode({ key: 'AppCopyright', label: '版权信息', ph: 'Copyright © 2026' }, setupVal('AppCopyright'), (v) => setSetup('AppCopyright', v)),
    fieldNode({ key: 'AppPublisherURL', label: '官方网站', span: 2, ph: 'https://example.com' }, setupVal('AppPublisherURL'), (v) => setSetup('AppPublisherURL', v))
  );
  page.appendChild(card('应用信息', '安装向导、控制面板和安装包属性中会显示这些信息。', 'box', null, grid));
  page.appendChild(h('div', { class: 'note' }, icon('shield', 15),
    h('span', {}, '升级识别码 AppId 已自动固定。只要不更换项目，后续版本会被识别为同一软件的升级，而不是全新安装。')));
  page.appendChild(h('div', { class: 'simple-tip-row' },
    h('span', {}, icon('check-circle', 13), '应用：' + app),
    h('button', { class: 'link-btn', onclick: () => setSimpleMode(false) }, '需要更多信息？切换到完整模式 →')
  ));
};

/* ---------- 简易模式 · 安装选项 ---------- */
V.simpleInstall = (page) => {
  const app = simpleAppName();
  const allowChange = setupVal('DisableDirPage') !== 'yes';
  const autoUpgrade = setupVal('UsePreviousAppDir') !== 'no';

  page.appendChild(pageHead('安装选项', '常用安装行为都在这一页。默认已开启“覆盖安装自动沿用上次目录”，再次安装无需重新选择文件夹。',
    h('button', { class: 'btn soft sm', onclick: () => setSimpleMode(false) }, icon('layers', 13), '切换到完整模式')));

  const locationCard = card('安装位置', '设置默认目录、是否允许用户更改，以及再次安装时的行为。', 'folder', null,
    h('div', {},
      fieldNode({
        key: 'DefaultDirName', label: '默认安装目录', type: 'path', kind: 'folder', span: 2,
        ph: '{autopf}\\' + app, help: '可直接选择文件夹，也可以输入 {autopf}、{localappdata} 等 Inno Setup 常量。'
      }, setupVal('DefaultDirName') || '{autopf}\\' + app, (v) => setSetup('DefaultDirName', v)),
      h('div', { class: 'simple-divider' }),
      simpleRow('允许安装时修改安装路径', '关闭后安装向导不再显示目录页，直接安装到上面的默认目录。',
        simpleSwitch(allowChange, (v) => {
          const auto = setupVal('UsePreviousAppDir') !== 'no';
          setSetup('DisableDirPage', v ? (auto ? 'auto' : 'no') : 'yes');
          renderPage();
        })),
      simpleRow('再次安装自动沿用上次目录', '已安装过同一软件时，跳过目录选择并直接覆盖原位置，不会重复安装到新文件夹。',
        simpleSwitch(autoUpgrade, (v) => {
          const allow = setupVal('DisableDirPage') !== 'yes';
          setSetup('UsePreviousAppDir', v ? 'yes' : 'no');
          setSetup('DisableDirPage', v ? (allow ? 'auto' : 'yes') : (allow ? 'no' : 'yes'));
          if (v) {
            setSetup('Uninstallable', 'yes');
            setSetup('CreateUninstallRegKey', 'yes');
          }
          renderPage();
        })),
      simpleRow('安装范围', '所有用户需要管理员权限；仅当前用户不需要 UAC，安装到用户目录。',
        simpleSelect([
          { value: 'admin', label: '所有用户（管理员）' },
          { value: 'lowest', label: '仅当前用户（无需管理员）' }
        ], setupVal('PrivilegesRequired') || 'admin', (v) => {
          setSetup('PrivilegesRequired', v);
          const dir = setupVal('DefaultDirName') || '';
          if (v === 'lowest' && dir.includes('{autopf}')) setSetup('DefaultDirName', '{localappdata}\\' + app);
          if (v === 'admin' && dir.includes('{localappdata}')) setSetup('DefaultDirName', '{autopf}\\' + app);
          renderPage();
        })),
      h('div', { class: 'field-hint', style: { marginTop: '4px' } },
        icon('info', 12), ' 覆盖安装依赖固定的 AppId 和卸载注册表信息；请勿在升级版本时新建项目。')
    )
  );

  const shortcutCard = card('快捷方式', '安装完成后自动创建常用入口。', 'star', null,
    h('div', {},
      simpleRow('创建桌面快捷方式', '安装完成后在桌面放置应用图标。',
        simpleSwitch(hasDesktopShortcut(), setDesktopShortcut)),
      simpleRow('创建开始菜单快捷方式', '在开始菜单的程序组中创建应用入口。',
        simpleSwitch(hasStartMenuShortcut(), setStartMenuShortcut)),
      simpleRow('安装完成后运行程序', '安装向导最后一页提供“运行应用”选项，静默安装时不自动启动。',
        simpleSwitch(hasRunAfterInstall(), setRunAfterInstall))
    )
  );

  const outputCard = card('安装包', '编译产物名称、图标与压缩方式。', 'package', null,
    h('div', {},
      h('div', { class: 'field-grid' },
        fieldNode({ key: 'OutputBaseFilename', label: '安装包文件名', ph: safeFileName(app) + '_安装包', suffix: '.exe' },
          setupVal('OutputBaseFilename') || safeFileName(app) + '_安装包', (v) => setSetup('OutputBaseFilename', v)),
        fieldNode({ key: 'Compression', label: '压缩方式', type: 'enum', def: 'lzma2/ultra64', options: [
          { value: 'lzma2/ultra64', label: '最小体积（LZMA2 极致）' },
          { value: 'lzma2', label: '标准压缩' },
          { value: 'zip', label: '兼容优先（ZIP）' }
        ] }, setupVal('Compression'), (v) => setSetup('Compression', v)),
        fieldNode({ key: 'SetupIconFile', label: '安装包图标', type: 'path', kind: 'icon', span: 2, help: '选择 .ico 文件，同时应用到安装程序与卸载程序。' },
          setupVal('SetupIconFile'), (v) => setSetup('SetupIconFile', v)),
        fieldNode({ key: 'WizardStyle', label: '安装向导风格', type: 'enum', def: 'modern', options: WIZARD_STYLE_OPTIONS }, setupVal('WizardStyle') || 'modern', (v) => setSetup('WizardStyle', v)),
        fieldNode({ key: 'LicenseFile', label: '许可协议（可选）', type: 'path', kind: 'file', span: 2, help: '选择 .txt 或 .rtf，安装时会先显示许可协议页。' },
          setupVal('LicenseFile'), (v) => setSetup('LicenseFile', v))
      ),
      h('div', { class: 'simple-divider' }),
      simpleRow('使用启动 EXE 的原始图标', '开启后从当前安装后启动的 EXE 提取图标，并写入上面的安装包图标；更换启动程序后可重新开启。',
        simpleSwitch(!!P().useExeIcon, toggleUseExeIcon))
    )
  );

  const layout = h('div', { class: 'simple-install-grid' }, locationCard, h('div', { class: 'col', style: { gap: '14px' } }, shortcutCard, outputCard));
  page.appendChild(layout);
  page.appendChild(h('div', { class: 'note' }, icon('globe', 15),
    h('span', {}, '安装包固定包含简体中文向导。需要注册表、组件、脚本代码等高级能力时，可随时切换到完整模式。')));
};

/* ---------- 设置里的模式切换 ---------- */
function modeChoice(id, title, desc, iconName) {
  const active = id === 'simple' ? isSimple() : !isSimple();
  return h('button', {
    class: 'mode-choice' + (active ? ' active' : ''), type: 'button',
    onclick: () => { if ((id === 'simple') !== isSimple()) setSimpleMode(id === 'simple'); }
  }, h('div', { class: 'mc-icon' }, icon(iconName, 18)),
    h('div', { class: 'mc-text' }, h('b', {}, title), h('span', {}, desc)),
    active ? h('span', { class: 'mc-check' }, icon('check', 13)) : null);
}
