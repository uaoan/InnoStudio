/* =========================================================
   InnoStudio · 页面视图（一）
   ========================================================= */

const V = {};

/* ---------- 公共 ---------- */
function P() { return state.project; }
function setupVal(key) { return (P().setup || {})[key] || ''; }
function setSetup(key, value) {
  if (!P().setup) P().setup = {};
  if (value === '' || value === null || value === undefined) delete P().setup[key];
  else P().setup[key] = String(value);
  touchProject();
}
function entryList(section) {
  if (!P().entries) P().entries = {};
  if (!Array.isArray(P().entries[section])) P().entries[section] = [];
  return P().entries[section];
}
function entryCount(section) { return (P().entries && P().entries[section] ? P().entries[section].length : 0); }

function card(title, desc, iconName, actions, body, opts = {}) {
  return h('div', { class: 'card ' + (opts.class || '') },
    h('div', { class: 'card-head' },
      h('div', { class: 'ch-left' },
        h('div', { class: 'ch-icon' }, icon(iconName, 16)),
        h('div', {}, h('h3', {}, title), desc ? h('p', {}, desc) : null)
      ),
      actions ? h('div', { class: 'ch-actions' }, actions) : null
    ),
    h('div', { class: 'card-body ' + (opts.bodyClass || '') }, body)
  );
}

function fieldLabel(field) {
  return h('div', { class: 'field-label' },
    h('b', {}, field.label),
    field.required ? h('span', { class: 'req' }, '*') : null,
    field.help ? h('span', { class: 'help-ic', 'data-tip': field.help }, icon('info', 13)) : null
  );
}

function colorPalette() {
  return ['#7C6CFF', '#45D8FF', '#3DD68C', '#FFB547', '#FF6285', '#FFFFFF', '#0F1119', '#1E2233', '#8B5CF6', '#0EA5E9'];
}

function pickColor(current) {
  return new Promise((resolve) => {
    let value = current || '';
    const hex = h('input', { class: 'input mono', value, placeholder: '#RRGGBB' });
    const grid = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } });
    for (const c of colorPalette()) {
      grid.appendChild(h('div', {
        style: {
          width: '34px', height: '34px', borderRadius: '9px', background: c, cursor: 'pointer',
          border: '2px solid ' + (c.toLowerCase() === String(value).toLowerCase() ? '#fff' : 'transparent'),
          boxShadow: '0 0 0 1px rgba(255,255,255,.15)'
        },
        onclick: () => { value = c; hex.value = c; resolve(c); api.close(); }
      }));
    }
    hex.addEventListener('input', () => { value = hex.value; });
    const footer = h('div', { class: 'row', style: { width: '100%', justifyContent: 'flex-end' } },
      h('button', { class: 'btn ghost', onclick: () => { resolve(null); api.close(); } }, '取消'),
      h('button', { class: 'btn primary', onclick: () => { resolve(value || null); api.close(); } }, '使用此颜色')
    );
    const content = h('div', { class: 'col', style: { gap: '14px' } },
      h('div', { class: 'note' }, icon('info', 15), h('span', {}, '选择预设色，或输入十六进制颜色值。Inno Setup 支持 $RRGGBB 与 #RRGGBB 两种写法。')),
      grid,
      h('div', { class: 'field' }, h('div', { class: 'field-label' }, h('b', {}, '自定义颜色')), hex)
    );
    const api = openModal({ title: '选择颜色', iconName: 'palette', size: 'sm', content, footer, onClose: () => resolve(null) });
  });
}

function makeControl(field, value, onChange) {
  const type = field.type || 'text';
  if (type === 'bool') {
    const checked = value ? /^(yes|true|1)$/i.test(String(value)) : (field.def === 'yes');
    const input = h('input', { type: 'checkbox', checked });
    input.addEventListener('change', () => onChange(input.checked ? 'yes' : 'no'));
    return h('label', { class: 'switch' }, input, h('span', { class: 'track' }, h('span', { class: 'thumb' })));
  }
  if (type === 'enum') {
    const sel = createSelect({
      options: [{ value: '', label: field.placeholder || '默认（不设置）' }, ...(field.options || [])],
      value: value, searchable: false, onChange: (v) => onChange(v)
    });
    return sel.el;
  }
  if (type === 'textarea') {
    const ta = h('textarea', { class: 'textarea', placeholder: field.ph || '', value });
    ta.addEventListener('input', () => onChange(ta.value));
    return ta;
  }
  if (type === 'path') {
    const input = h('input', { class: 'input has-btn', placeholder: field.ph || '', value, spellcheck: 'false' });
    const wrap = h('div', { class: 'input-wrap' }, input);
    wrap.appendChild(h('button', {
      class: 'in-btn', type: 'button', title: '浏览…',
      onclick: async () => {
        const kind = field.kind || 'file';
        const mode = kind === 'folder' ? 'folder' : 'file';
        const exts = kind === 'icon' ? ['ico'] : kind === 'image' ? ['bmp', 'png', 'jpg', 'jpeg', 'gif'] : [];
        const picked = await openFilePicker({
          mode, title: mode === 'folder' ? '选择文件夹' : '选择文件',
          extensions: exts, startPath: isAbs(input.value) ? dirName(input.value) : ''
        });
        if (picked) { input.value = picked; onChange(picked); }
      }
    }, icon('folder-open', 14)));
    input.addEventListener('input', () => onChange(input.value));
    return wrap;
  }
  if (type === 'appid') {
    const input = h('input', { class: 'input has-btn mono', value, spellcheck: 'false' });
    const wrap = h('div', { class: 'input-wrap' }, input);
    wrap.appendChild(h('button', {
      class: 'in-btn', type: 'button', title: '重新生成',
      onclick: async () => {
        const ok = await confirmDialog({ title: '重新生成 AppId？', message: '已发布的软件请勿修改 AppId，否则会被识别为另一个产品。', confirmText: '重新生成', danger: true });
        if (!ok) return;
        const v = newAppId();
        input.value = v;
        onChange(v);
      }
    }, icon('refresh', 14)));
    input.addEventListener('input', () => onChange(input.value));
    return wrap;
  }
  if (type === 'color') {
    const input = h('input', { class: 'input has-btn mono', placeholder: field.ph || '#RRGGBB', value });
    const wrap = h('div', { class: 'input-wrap' }, input);
    const sw = h('button', {
      class: 'in-btn', type: 'button', title: '选择颜色',
      style: { background: value || 'transparent', borderRadius: '6px' },
      onclick: async () => {
        const c = await pickColor(input.value);
        if (c) { input.value = c; onChange(c); sw.style.background = c; }
      }
    }, value ? null : icon('palette', 14));
    wrap.appendChild(sw);
    input.addEventListener('input', () => { onChange(input.value); sw.style.background = input.value; });
    return wrap;
  }
  if (type === 'password') {
    const input = h('input', { class: 'input has-btn', type: 'password', placeholder: field.ph || '', value });
    const wrap = h('div', { class: 'input-wrap' }, input);
    wrap.appendChild(h('button', {
      class: 'in-btn', type: 'button', title: '显示 / 隐藏',
      onclick: () => { input.type = input.type === 'password' ? 'text' : 'password'; }
    }, icon('eye', 14)));
    input.addEventListener('input', () => onChange(input.value));
    return wrap;
  }
  const input = h('input', {
    class: 'input', type: type === 'number' ? 'number' : 'text',
    placeholder: field.ph || '', value, spellcheck: 'false', readonly: field.readonly || false
  });
  if (field.suffix) {
    const wrap = h('div', { class: 'input-wrap' }, input);
    wrap.appendChild(h('span', { style: { position: 'absolute', right: '10px', fontSize: '11px', color: 'var(--text-mute)' } }, field.suffix));
    input.style.paddingRight = '48px';
    input.addEventListener('input', () => onChange(input.value));
    return wrap;
  }
  input.addEventListener('input', () => onChange(input.value));
  return input;
}

function fieldNode(field, value, onChange) {
  const ctl = makeControl(field, value, onChange);
  return h('div', { class: 'field' + (field.span === 2 ? ' span-2' : '') }, fieldLabel(field), ctl,
    field.hint ? h('div', { class: 'field-hint' }, field.hint) : null);
}

function renderFields(grid, fields) {
  grid.innerHTML = '';
  for (const f of fields) grid.appendChild(fieldNode(f, setupVal(f.key), (v) => setSetup(f.key, v)));
}

function setupGroupCard(group) {
  const grid = h('div', { class: 'field-grid' });
  renderFields(grid, group.fields);
  return card(group.title, group.desc, group.icon, null, grid);
}

function pageHead(title, desc, actions) {
  return h('div', { class: 'page-head' },
    h('div', { class: 'ph-title' }, h('h2', {}, title), desc ? h('p', {}, desc) : null),
    actions ? h('div', { class: 'page-head-actions' }, actions) : null
  );
}

/* ---------- 概览 ---------- */
V.overview = (page) => {
  if (typeof isSimple === 'function' && isSimple() && V.simpleOverview) { V.simpleOverview(page); return; }
  const p = P();
  const appName = setupVal('AppName') || p.name;
  const version = setupVal('AppVersion') || '未设置版本';
  const hist = (state.history || []).filter((x) => x.projectId === p.id);
  const okCount = hist.filter((x) => x.success).length;
  const last = hist[0];
  const colors = gradientFor(appName);

  const hero = h('div', { class: 'overview-hero' },
    h('div', { class: 'ov-hero-row' },
      h('div', { class: 'ov-app-icon', style: { background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})` } }, (appName || 'A').slice(0, 1)),
      h('div', { class: 'ov-hero-main' },
        h('h2', {}, appName),
        h('div', { class: 'ov-sub' },
          h('span', { class: 'badge blue' }, 'v' + version),
          h('span', { class: 'badge' }, icon('globe', 10), '简体中文'),
          h('span', { class: 'badge' }, icon('box', 10), 'Inno Setup ' + ((state.info && state.info.compilerVersion) || '6.7.4')),
          p.sourcePath ? h('span', { class: 'badge' }, icon('link', 10), '已导入脚本') : null
        )
      ),
      h('div', { class: 'ov-hero-actions' },
        h('button', { class: 'btn soft', onclick: () => togglePreview() }, icon('code', 14), '脚本预览'),
        h('button', { class: 'btn primary', onclick: () => compileProject() }, icon('play', 14), '编译安装包')
      )
    ),
    h('div', { class: 'ov-hero-bar' },
      h('div', { class: 'ob' }, '输出文件', h('b', {}, (setupVal('OutputBaseFilename') || safeFileName(appName) + '_安装包') + '.exe')),
      h('div', { class: 'ob' }, '安装目录', h('b', {}, setupVal('DefaultDirName') || '{autopf}\\' + appName)),
      h('div', { class: 'ob' }, '压缩方式', h('b', {}, setupVal('Compression') || 'lzma2/ultra64')),
      h('div', { class: 'ob' }, '最后更新', h('b', {}, relTime(p.updatedAt)))
    )
  );

  const statGrid = h('div', { class: 'stat-grid' },
    statCard('c1', 'file', entryCount('Files'), '文件条目'),
    statCard('c2', 'star', entryCount('Icons'), '图标与快捷方式'),
    statCard('c3', 'database', entryCount('Registry'), '注册表项'),
    statCard('c4', 'history', okCount + ' / ' + hist.length, '成功 / 总构建')
  );

  const quick = h('div', { class: 'quick-grid' },
    quickBtn('folder-plus', '添加程序文件', '选择文件夹或文件', () => navigatePage('files')),
    quickBtn('star', '创建快捷方式', '桌面与开始菜单', () => navigatePage('icons')),
    quickBtn('globe', '语言与界面', '中文语言包已内置', () => navigatePage('language')),
    quickBtn('code', '编辑安装脚本', 'Pascal 自定义逻辑', () => navigatePage('code')),
    quickBtn('key', '权限与签名', '提权与数字签名设置', () => navigatePage('install')),
    quickBtn('history', '全部构建记录', '查看输出与日志', () => navigatePage('history'))
  );

  const checklist = h('div', { class: 'mini-list' },
    checkItem(setupVal('AppName'), '已设置应用名称'),
    checkItem(entryCount('Files') > 0, '已添加程序文件'),
    checkItem(entryCount('Icons') > 0, '已创建快捷方式'),
    checkItem(okCount > 0, '已成功编译过安装包')
  );

  const lastCard = h('div', {},
    h('div', { class: 'mini-list' },
      last ? h('div', { class: 'mi' },
        h('div', { class: 'mi-ico', style: last.success ? { color: 'var(--success)' } : { color: 'var(--danger)' } }, icon(last.success ? 'check-circle' : 'x-circle', 13)),
        h('div', { class: 'mi-text' }, h('b', {}, last.success ? '编译成功' : '编译失败'),
          h('span', {}, fmtDate(last.startedAt) + ' · ' + fmtDuration(last.durationMs) + (last.sizeBytes ? ' · ' + fmtBytes(last.sizeBytes) : ''))),
        h('div', { class: 'mi-right' },
          last.success
            ? h('button', { class: 'link-btn', onclick: () => bridge.call('fs.reveal', { path: last.outputFile }) }, '打开位置')
            : h('button', { class: 'link-btn', onclick: () => openLog(last) }, '日志'))
      ) : h('div', { class: 'mini-empty' }, '还没有构建记录，点击右上角“编译安装包”开始。')
    )
  );

  const cols = h('div', { class: 'ov-cols' },
    card('快速开始', '常用操作一览，几步完成一个专业安装包。', 'sparkles', null, quick),
    h('div', { class: 'col', style: { gap: '14px' } },
      card('构建状态', '最近一次编译安装包的结果。', 'terminal', null, lastCard),
      card('完成度检查', '发布前建议确认这些项目。', 'check-circle', null, checklist),
      card('小提示', '让安装包更专业。', 'zap', null, h('div', { class: 'tip-card' },
        tipItem('1', '在“图标与快捷方式”中创建桌面和开始菜单快捷方式。'),
        tipItem('2', '安装包默认使用简体中文界面，无需额外配置。'),
        tipItem('3', '编译产物与日志会自动记录在“构建历史”中。')
      ))
    )
  );

  page.appendChild(hero);
  page.appendChild(statGrid);
  page.appendChild(cols);
};

function statCard(cls, ic, val, label) {
  return h('div', { class: 'stat ' + cls },
    h('div', { class: 'st-ico' }, icon(ic, 16)),
    h('div', { class: 'st-meta' }, h('div', { class: 'st-val' }, String(val)), h('div', { class: 'st-lab' }, label))
  );
}
function quickBtn(ic, title, sub, onclick) {
  return h('button', { class: 'quick', onclick },
    h('div', { class: 'q-ico' }, icon(ic, 15)),
    h('div', { class: 'q-text' }, h('b', {}, title), h('span', {}, sub))
  );
}
function checkItem(ok, text) {
  return h('div', { class: 'mi' },
    h('div', { class: 'mi-ico', style: ok ? { color: 'var(--success)' } : {} }, icon(ok ? 'check-circle' : 'x-circle', 13)),
    h('div', { class: 'mi-text' }, h('b', {}, text), h('span', {}, ok ? '已完成' : '待完成'))
  );
}
function tipItem(n, text) {
  return h('div', { class: 'tip-item' }, h('div', { class: 'ti-num' }, n), h('span', {}, text));
}

/* ---------- 基础信息 ---------- */
V.basic = (page) => {
  if (typeof isSimple === 'function' && isSimple() && V.simpleBasic) { V.simpleBasic(page); return; }
  page.appendChild(pageHead('基础信息', '应用名称、版本、发布者与安装包属性。'));
  page.appendChild(setupGroupCard(SETUP_GROUPS.find((g) => g.id === 'basic')));
  page.appendChild(setupGroupCard(SETUP_GROUPS.find((g) => g.id === 'versioninfo')));
  page.appendChild(h('div', { class: 'note' },
    icon('info', 15),
    h('span', {}, '应用名称与版本号会显示在安装向导、控制面板卸载列表和安装包属性中。修改 AppId 会导致升级安装被识别为全新产品，请谨慎。')));
};

/* ---------- 安装选项 ---------- */
V.install = (page) => {
  if (typeof isSimple === 'function' && isSimple() && V.simpleInstall) { V.simpleInstall(page); return; }
  const tabs = [
    { id: 'dirs', name: '目录与权限', groups: ['dirs'] },
    { id: 'wizard', name: '向导界面', groups: ['wizard'] },
    { id: 'system', name: '系统与权限', groups: ['system'] },
    { id: 'output', name: '压缩与输出', groups: ['output'] },
    { id: 'uninstall', name: '卸载与签名', groups: ['uninstall', 'sign'] },
    { id: 'misc', name: '其他选项', groups: ['misc'] }
  ];
  state.ui.installTab = state.ui.installTab || 'dirs';
  const active = tabs.find((t) => t.id === state.ui.installTab) || tabs[0];
  page.appendChild(pageHead('安装选项', '从安装路径、向导外观到压缩算法与数字签名，全部可在此配置。'));
  page.appendChild(h('div', { class: 'tabs' }, tabs.map((t) =>
    h('button', { class: 'tab' + (t.id === active.id ? ' active' : ''), onclick: () => { state.ui.installTab = t.id; renderPage(); } }, t.name))));
  const body = h('div', { class: 'subtabs-body col', style: { gap: '14px' } });
  for (const gid of active.groups) {
    const g = SETUP_GROUPS.find((x) => x.id === gid);
    if (g) body.appendChild(setupGroupCard(g));
  }
  if (active.id === 'output') {
    const appName = setupVal('AppName') || P().name;
    const outDir = setupVal('OutputDir') || state.settings.defaultOutputDir || '（默认输出目录）';
    const base = setupVal('OutputBaseFilename') || safeFileName(appName) + '_安装包';
    body.appendChild(h('div', { class: 'output-preview' }, icon('box', 14), h('span', {}, joinPath(outDir, base + '.exe'))));
  }
  page.appendChild(body);
  page.appendChild(h('div', { class: 'note' },
    icon('globe', 15),
    h('span', {}, '编译产物固定使用内置的简体中文语言包，安装界面与卸载界面均为全中文。')));
};

/* ---------- 条目编辑 ---------- */
function openEntryEditor(section, index, preset) {
  const cfg = ENTRY_SECTIONS[section];
  const list = entryList(section);
  const isNew = index < 0 || index === undefined;
  const src = isNew ? Object.assign({}, preset || {}) : Object.assign({}, list[index]);
  const flagsText = src.Flags || '';
  const knownFlags = cfg.flags || [];
  const flagSet = new Set(flagsText.split(/\s+/).filter(Boolean));
  const extraFlags = [...flagSet].filter((f) => !knownFlags.includes(f));
  const extras = [];
  for (const [k, v] of Object.entries(src)) {
    if (k === 'Flags') continue;
    if (!cfg.columns.some((c) => c.key === k)) extras.push({ k, v });
  }

  const form = h('div', { class: 'entry-form' });
  const grid = h('div', { class: 'field-grid' });
  for (const col of cfg.columns) grid.appendChild(fieldNode({ ...col }, src[col.key] || '', (v) => { src[col.key] = v; }));
  form.appendChild(grid);

  let customFlagsInput = null;
  if (knownFlags.length) {
    const flagsGrid = h('div', { class: 'flags-grid' });
    for (const f of knownFlags) {
      const chip = h('button', {
        class: 'flag' + (flagSet.has(f) ? ' on' : ''), type: 'button',
        onclick: () => { if (flagSet.has(f)) flagSet.delete(f); else flagSet.add(f); chip.classList.toggle('on', flagSet.has(f)); }
      }, icon(flagSet.has(f) ? 'check' : 'plus', 11), f);
      flagsGrid.appendChild(chip);
    }
    customFlagsInput = h('input', { class: 'input', placeholder: '其他 Flags（空格分隔，可留空）', value: extraFlags.join(' '), spellcheck: 'false' });
    form.appendChild(h('div', { class: 'flags-box' },
      h('div', { class: 'flags-head' }, h('b', {}, 'Flags 参数'), h('span', {}, '点击启用常用参数；未知参数写在下方。')),
      flagsGrid,
      h('div', { class: 'flag-custom' }, customFlagsInput)
    ));
  }

  const kvList = h('div', { class: 'kv-list' });
  const renderKv = () => {
    kvList.innerHTML = '';
    extras.forEach((row, i) => {
      kvList.appendChild(h('div', { class: 'kv-row' },
        h('input', { class: 'input mono', value: row.k, placeholder: '参数名', oninput: (e) => { row.k = e.target.value; } }),
        h('input', { class: 'input', value: row.v, placeholder: '参数值', oninput: (e) => { row.v = e.target.value; } }),
        h('button', { class: 'icon-btn sm danger', onclick: () => { extras.splice(i, 1); renderKv(); } }, icon('x', 12))
      ));
    });
    if (!extras.length) kvList.appendChild(h('div', { class: 'field-hint' }, '暂无自定义参数。'));
  };
  renderKv();
  form.appendChild(h('div', { class: 'entry-advanced' },
    h('div', { class: 'ea-head' }, h('span', {}, '其它参数（针对该条目写入脚本）'),
      h('button', { class: 'btn ghost sm', onclick: () => { extras.push({ k: '', v: '' }); renderKv(); } }, icon('plus', 12), '添加参数')),
    kvList
  ));

  const save = () => {
    const entry = {};
    for (const col of cfg.columns) {
      const v = src[col.key];
      if (v !== undefined && v !== null && String(v).trim() !== '') entry[col.key] = String(v);
    }
    const flags = [...flagSet];
    if (customFlagsInput) for (const f of customFlagsInput.value.trim().split(/\s+/).filter(Boolean)) if (!flags.includes(f)) flags.push(f);
    if (flags.length) entry.Flags = flags.join(' ');
    for (const row of extras) if (row.k.trim()) entry[row.k.trim()] = row.v;
    for (const col of cfg.columns) {
      if (col.required && !entry[col.key]) { toast('无法保存', '请填写必填项：' + col.label, 'warn'); return; }
    }
    if (isNew) list.push(entry); else list[index] = entry;
    touchProject();
    api.close();
    renderPage();
    toast(isNew ? '已添加条目' : '已保存条目', entrySummary(section, entry).title);
  };

  const del = async () => {
    const ok = await confirmDialog({ title: '删除条目', message: '确定删除“' + entrySummary(section, src).title + '”吗？', danger: true, confirmText: '删除' });
    if (!ok) return;
    list.splice(index, 1);
    touchProject(); api.close(); renderPage();
    toast('已删除条目', '', 'info');
  };

  const footer = h('div', { class: 'row', style: { width: '100%', gap: '8px' } },
    isNew ? null : h('button', { class: 'btn danger sm', onclick: del }, icon('trash', 13), '删除'),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn ghost', onclick: () => api.close() }, '取消'),
    h('button', { class: 'btn primary', onclick: save }, icon('check', 13), '保存')
  );

  const api = openModal({
    title: (isNew ? '添加' : '编辑') + cfg.title + '条目',
    subtitle: cfg.desc, iconName: cfg.icon, size: 'lg', content: form, footer
  });
}

function entrySummary(section, e) {
  const pick = (k) => e[k] || '';
  switch (section) {
    case 'Files': {
      const src = pick('Source');
      return { icon: src && /[*?]$/.test(src) ? 'folder' : 'file', title: src ? (baseName(src.replace(/[*?]/g, '')) || src) : '未选择源文件', sub: pick('DestDir') || '{app}', raw: src };
    }
    case 'Icons':
      return { icon: 'star', title: pick('Name') || '未命名快捷方式', sub: pick('Filename') || '未设置目标程序', raw: pick('Name') };
    case 'Registry': {
      const root = pick('Root') || 'HKCU';
      return { icon: 'database', title: pick('Subkey') || '未设置子键', sub: root + '\\' + pick('Subkey'), raw: root + '\\' + pick('Subkey') };
    }
    case 'Run':
    case 'UninstallRun':
      return { icon: 'play', title: pick('Filename') || '未设置命令', sub: pick('Parameters') || pick('Description') || '', raw: pick('Filename') };
    case 'Dirs':
      return { icon: 'folder', title: pick('Name') || '未设置目录', sub: pick('Permissions') || '', raw: pick('Name') };
    case 'INI':
      return { icon: 'file-code', title: pick('Filename') || '未设置 INI', sub: (pick('Section') ? '[' + pick('Section') + '] ' : '') + pick('Key'), raw: pick('Filename') };
    case 'Types':
    case 'Components':
    case 'Tasks':
      return { icon: section === 'Types' ? 'layers' : section === 'Components' ? 'grid' : 'check-circle', title: pick('Name') || '未命名', sub: pick('Description') || '', raw: pick('Name') };
    case 'InstallDelete':
    case 'UninstallDelete':
      return { icon: 'trash', title: pick('Name') || '未设置路径', sub: pick('Type') || 'files', raw: pick('Name') };
    case 'Messages':
    case 'CustomMessages':
      return { icon: 'book', title: pick('Name') || '未命名消息', sub: pick('Value') || '', raw: pick('Name') };
    default:
      return { icon: 'file', title: '条目', sub: '', raw: '' };
  }
}

function entryTable(parent, section, opts = {}) {
  const cfg = ENTRY_SECTIONS[section];
  const list = entryList(section);
  state.ui.tableSearch = state.ui.tableSearch || {};
  let q = state.ui.tableSearch[section] || '';

  const tbody = h('tbody');
  const countBadge = h('span', { class: 'badge' }, list.length + ' 条');
  const emptyWrap = h('div', { class: 'empty tbl-empty', hidden: list.length > 0 },
    h('div', { class: 'em-icon' }, icon(cfg.icon, 20)),
    h('b', {}, '还没有' + cfg.title + '条目'),
    h('p', {}, cfg.desc),
    h('div', { class: 'em-actions' },
      h('button', { class: 'btn soft sm', onclick: () => openEntryEditor(section, -1) }, icon('plus', 12), '添加第一条'))
  );

  const renderRows = () => {
    tbody.innerHTML = '';
    const items = list.map((e, i) => ({ e, i })).filter(({ e }) => !q || Object.values(e).join(' ').toLowerCase().includes(q.toLowerCase()));
    if (!items.length) {
      emptyWrap.hidden = false;
      const b = emptyWrap.querySelector('b');
      if (b) b.textContent = q ? '没有匹配的条目' : '还没有' + cfg.title + '条目';
      return;
    }
    emptyWrap.hidden = true;
    for (const { e, i } of items) {
      const sm = entrySummary(section, e);
      const flags = (e.Flags || '').split(/\s+/).filter(Boolean);
      tbody.appendChild(h('tr', { ondblclick: () => openEntryEditor(section, i) },
        h('td', {},
          h('div', { class: 'cell-main' }, icon(sm.icon, 14), h('span', { class: 'truncate' }, sm.title)),
          h('div', { class: 'cell-path' }, sm.raw || '')
        ),
        h('td', {}, h('span', { class: 'truncate' }, sm.sub || '—')),
        h('td', {},
          h('div', { class: 'row', style: { gap: '4px' } },
            flags.length ? h('span', { class: 'badge purple' }, flags.length + ' flags') : h('span', { class: 'mute' }, '—'),
            e.Components ? h('span', { class: 'badge' }, e.Components) : null,
            e.Tasks ? h('span', { class: 'badge blue' }, e.Tasks) : null
          )
        ),
        h('td', { class: 'cell-actions' },
          h('button', { class: 'icon-btn sm', title: '编辑', onclick: (ev) => { ev.stopPropagation(); openEntryEditor(section, i); } }, icon('edit', 13)),
          h('button', { class: 'icon-btn sm', title: '复制', onclick: (ev) => { ev.stopPropagation(); list.splice(i + 1, 0, JSON.parse(JSON.stringify(e))); touchProject(); renderPage(); toast('已复制条目', sm.title); } }, icon('copy', 13)),
          h('button', { class: 'icon-btn sm danger', title: '删除', onclick: (ev) => { ev.stopPropagation(); list.splice(i, 1); touchProject(); renderPage(); toast('已删除条目', '', 'info'); } }, icon('trash', 13))
        )
      ));
    }
  };
  renderRows();

  const search = h('input', {
    class: 'input search-mini', placeholder: '搜索条目…', value: q, spellcheck: 'false',
    oninput: (e) => { q = e.target.value; state.ui.tableSearch[section] = q; renderRows(); }
  });

  const toolbar = h('div', { class: 'entry-toolbar' },
    h('div', { class: 'et-left' },
      opts.hideAdd ? null : h('button', { class: 'btn primary sm', onclick: () => openEntryEditor(section, -1) }, icon('plus', 13), '添加' + cfg.title),
      opts.toolbar ? opts.toolbar() : null,
      search
    ),
    h('div', { class: 'et-right' }, countBadge)
  );

  parent.appendChild(h('div', { class: 'card' },
    h('div', { class: 'card-head' },
      h('div', { class: 'ch-left' },
        h('div', { class: 'ch-icon' }, icon(cfg.icon, 16)),
        h('div', {}, h('h3', {}, cfg.title), h('p', {}, cfg.desc))
      )
    ),
    h('div', { class: 'card-body flush' },
      toolbar,
      h('div', { class: 'tbl-wrap' },
        h('table', { class: 'tbl' },
          h('thead', {}, h('tr', {},
            h('th', { style: { width: '40%' } }, opts.col1 || '条目'),
            h('th', {}, opts.col2 || '位置 / 详情'),
            h('th', { style: { width: '20%' } }, '参数'),
            h('th', { class: 'cell-actions' }, '')
          )),
          tbody
        )
      ),
      emptyWrap,
      opts.footer ? h('div', { class: 'files-summary' }, opts.footer(list)) : null
    )
  ));
}

/* ---------- 文件夹内的 EXE 选择 ---------- */
function chooseFolderExe(dir) {
  return new Promise(async (resolve) => {
    let scan;
    try {
      scan = await bridge.call('fs.findExe', { path: dir });
    } catch (e) {
      toast('无法扫描文件夹', e.message, 'error');
      resolve(null);
      return;
    }
    const exes = (scan && scan.exes) || [];
    if (!exes.length) {
      toast('未发现启动程序', '这个文件夹里没有 .exe，可稍后在“运行与卸载”中添加。', 'info');
      resolve(null);
      return;
    }

    let selected = exes.length === 1 ? exes[0].relative : '';
    let useIcon = false;
    let done = false;
    const list = h('div', { class: 'exe-choice-list' });
    const iconCheck = h('input', { type: 'checkbox' });
    const confirmBtn = h('button', { class: 'btn primary', onclick: () => finish() }, '使用这个 EXE');

    const finish = () => {
      if (done) return;
      const exe = exes.find((x) => x.relative === selected);
      if (!exe) { toast('请先选择一个 EXE', '', 'warn'); return; }
      done = true;
      resolve({ ...exe, useIcon: !!iconCheck.checked });
      api.close();
    };

    const renderList = () => {
      list.innerHTML = '';
      for (const exe of exes) {
        const active = exe.relative === selected;
        list.appendChild(h('button', {
          class: 'exe-choice' + (active ? ' active' : ''), type: 'button',
          onclick: () => { selected = exe.relative; renderList(); }
        }, h('span', { class: 'exe-choice-ico' }, icon('play', 14)),
          h('span', { class: 'exe-choice-info' },
            h('b', {}, exe.name),
            h('span', {}, (exe.relative || exe.name) + ' · ' + fmtBytes(exe.size))),
          active ? h('span', { class: 'mc-check' }, icon('check', 13)) : null));
      }
    };
    renderList();

    const content = h('div', { class: 'exe-choice-wrap' },
      h('div', { class: 'field-hint' }, icon('info', 12), ' 发现 ' + exes.length + ' 个 EXE，选择安装完成后要启动的程序。'),
      list,
      scan.truncated ? h('div', { class: 'field-hint warn' }, icon('alert', 12), ' EXE 数量较多，只显示前 300 个。') : null,
      h('label', { class: 'exe-icon-toggle' },
        iconCheck,
        h('span', {}, '使用这个 EXE 的原始图标作为编译后的安装包图标'),
        h('small', {}, '会提取为 .ico 并写入“安装包图标”设置。'))
    );

    const footer = h('div', { class: 'row', style: { width: '100%', justifyContent: 'flex-end', gap: '8px' } },
      h('button', { class: 'btn ghost', onclick: () => { done = true; resolve(null); api.close(); } }, '暂不设置'),
      confirmBtn
    );

    let api = openModal({
      title: '选择安装后启动程序', subtitle: '文件夹：' + dir, iconName: 'play', size: 'md',
      content, footer, onClose: () => { if (!done) { done = true; resolve(null); } }
    });
  });
}

async function useFolderExe(exe) {
  const rel = String(exe.relative || '').replace(/\//g, '\\');
  if (!rel) return;
  const target = '{app}\\' + rel;
  const slash = rel.lastIndexOf('\\');
  const workDir = slash >= 0 ? '{app}\\' + rel.slice(0, slash) : '{app}';
  const appName = setupVal('AppName') || P().name;
  const oldMain = mainExeName();
  const runList = entryList('Run');
  const runEntry = {
    Filename: target,
    WorkingDir: workDir,
    Description: '运行 ' + appName,
    StatusMsg: '正在启动 ' + appName,
    Flags: 'nowait postinstall skipifsilent'
  };
  const index = runList.findIndex((e) => /^\{app\}/i.test(e.Filename || '') && /\.exe$/i.test(e.Filename || ''));
  if (index >= 0) runList[index] = runEntry; else runList.push(runEntry);

  // 已存在的桌面/开始菜单快捷方式同步指向新启动程序。
  const oldPath = ('{app}\\' + oldMain).toLowerCase();
  for (const iconEntry of entryList('Icons')) {
    if (String(iconEntry.Filename || '').toLowerCase() === oldPath) iconEntry.Filename = target;
    if (String(iconEntry.IconFilename || '').toLowerCase() === oldPath) iconEntry.IconFilename = target;
  }
  // 卸载列表显示图标也跟随实际启动程序，避免固定写成不存在的 App.exe。
  const udi = setupVal('UninstallDisplayIcon');
  if (!udi || /^\{app\}\\App\.exe$/i.test(udi) || udi.toLowerCase() === oldPath) {
    setSetup('UninstallDisplayIcon', target);
  }

  if (exe.useIcon) {
    try {
      const extracted = await bridge.call('fs.extractIcon', { path: exe.path });
      const p = P();
      p.useExeIcon = true;
      p.exeIconSource = exe.path;
      p.exeIconPath = extracted.path;
      setSetup('SetupIconFile', extracted.path);
      toast('已提取安装包图标', extracted.path, 'success');
    } catch (e) {
      P().useExeIcon = false;
      toast('图标提取失败', e.message, 'warn');
    }
  } else {
    P().useExeIcon = false;
    P().exeIconPath = '';
    P().exeIconSource = exe.path;
  }
  touchProject();
  renderPage();
  toast('已设置启动程序', target);
}

/* ---------- 文件与目录 ---------- */
V.files = (page) => {
  state.ui.filesTab = state.ui.filesTab || 'Files';
  const tabs = [
    { id: 'Files', name: '文件', count: entryCount('Files') },
    { id: 'Dirs', name: '目录', count: entryCount('Dirs') },
    { id: 'InstallDelete', name: '安装前删除', count: entryCount('InstallDelete') },
    { id: 'UninstallDelete', name: '卸载时删除', count: entryCount('UninstallDelete') }
  ];
  page.appendChild(pageHead('文件与目录', '把程序文件、资源目录打包进安装包，并管理安装前后的清理规则。',
    h('button', { class: 'btn soft sm', onclick: () => bridge.call('fs.open', { path: state.settings.defaultOutputDir || '' }) }, icon('folder-open', 13), '打开输出目录')));

  page.appendChild(h('div', { class: 'tabs' }, tabs.map((t) =>
    h('button', { class: 'tab' + (t.id === state.ui.filesTab ? ' active' : ''), onclick: () => { state.ui.filesTab = t.id; renderPage(); } }, t.name, h('span', { class: 'count' }, String(t.count))))));

  if (state.ui.filesTab === 'Files') {
    entryTable(page, 'Files', {
      hideAdd: true,
      toolbar: () => [
        h('button', {
          class: 'btn soft sm', onclick: async () => {
            const dir = await openFilePicker({ mode: 'folder', title: '选择要打包的文件夹' });
            if (!dir) return;
            entryList('Files').push({ Source: dir.replace(/[\\/]+$/, '') + '\\*', DestDir: '{app}', Flags: 'ignoreversion recursesubdirs createallsubdirs' });
            touchProject(); renderPage(); toast('已添加文件夹', dir);
            const chosen = await chooseFolderExe(dir);
            if (chosen) await useFolderExe(chosen);
          }
        }, icon('folder-plus', 13), '添加文件夹'),
        h('button', {
          class: 'btn soft sm', onclick: async () => {
            const file = await openFilePicker({ mode: 'file', title: '选择要打包的文件' });
            if (!file) return;
            entryList('Files').push({ Source: file, DestDir: '{app}', Flags: 'ignoreversion' });
            touchProject(); renderPage(); toast('已添加文件', baseName(file));
          }
        }, icon('file', 13), '添加文件')
      ],
      col1: '源文件 / 文件夹', col2: '安装到',
      footer: (list) => {
        const totalFlags = list.reduce((a, e) => a + (e.Flags || '').split(/\s+/).filter(Boolean).length, 0);
        return [
          h('span', { class: 'fs-ok' }, '共 ' + list.length + ' 条文件规则'),
          h('span', {}, totalFlags + ' 个参数'),
          h('span', { class: 'mute' }, '源路径支持通配符，如 D:\\Build\\App\\*')
        ];
      }
    });
  } else if (state.ui.filesTab === 'Dirs') {
    entryTable(page, 'Dirs', { col1: '目录', col2: '权限 / 属性' });
  } else {
    entryTable(page, state.ui.filesTab, { col1: '目标路径', col2: '类型' });
  }

  page.appendChild(h('div', { class: 'note' },
    icon('info', 15),
    h('span', {}, '提示：文件条目的“安装到”通常填写 ', h('code', { style: { color: 'var(--accent-2)' } }, '{app}'), '；若程序包含多级子目录，请启用 recursesubdirs 与 createallsubdirs 参数。')));
};

/* ---------- 图标与快捷方式 ---------- */
V.icons = (page) => {
  page.appendChild(pageHead('图标与快捷方式', '创建桌面、开始菜单与卸载入口，无需手动编写 [Icons] 段落。'));
  const appName = setupVal('AppName') || P().name;
  entryTable(page, 'Icons', {
    toolbar: () => [
      h('button', {
        class: 'btn soft sm', onclick: () => {
          entryList('Icons').push(ENTRY_PRESETS.desktop(appName).entry);
          touchProject(); renderPage(); toast('已添加桌面快捷方式', '可在表格中继续编辑目标程序');
        }
      }, icon('monitor', 13), '桌面快捷方式'),
      h('button', {
        class: 'btn soft sm', onclick: () => {
          entryList('Icons').push(ENTRY_PRESETS.startmenu(appName).entry);
          touchProject(); renderPage(); toast('已添加开始菜单快捷方式');
        }
      }, icon('folder', 13), '开始菜单'),
      h('button', {
        class: 'btn soft sm', onclick: () => {
          entryList('Icons').push(ENTRY_PRESETS.uninstall(appName).entry);
          touchProject(); renderPage(); toast('已添加卸载入口');
        }
      }, icon('trash', 13), '卸载入口')
    ],
    col1: '快捷方式', col2: '目标程序'
  });

  page.appendChild(card('快捷方式路径常量', '这些常量决定快捷方式出现在哪里。', 'compass', null,
    h('div', { class: 'code-hint' },
      h('span', {}, h('code', {}, '{autodesktop}'), ' 公共桌面'),
      h('span', {}, h('code', {}, '{userdesktop}'), ' 当前用户桌面'),
      h('span', {}, h('code', {}, '{group}'), ' 开始菜单程序组'),
      h('span', {}, h('code', {}, '{autoprograms}'), ' 开始菜单目录'),
      h('span', {}, h('code', {}, '{uninstallexe}'), ' 卸载程序'),
      h('span', {}, h('code', {}, '{app}'), ' 安装目录')
    )));
};
