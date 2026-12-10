/* =========================================================
   InnoStudio · 页面视图（二）
   ========================================================= */

/* ---------- 注册表与 INI ---------- */
V.registry = (page) => {
  state.ui.regTab = state.ui.regTab || 'Registry';
  page.appendChild(pageHead('注册表与 INI', '写入注册表项、配置文件，或清理旧版本残留。'));
  page.appendChild(h('div', { class: 'tabs' },
    h('button', { class: 'tab' + (state.ui.regTab === 'Registry' ? ' active' : ''), onclick: () => { state.ui.regTab = 'Registry'; renderPage(); } }, '注册表'),
    h('button', { class: 'tab' + (state.ui.regTab === 'INI' ? ' active' : ''), onclick: () => { state.ui.regTab = 'INI'; renderPage(); } }, 'INI 文件')
  ));
  if (state.ui.regTab === 'Registry') entryTable(page, 'Registry', { col1: '注册表项', col2: '值' });
  else entryTable(page, 'INI', { col1: 'INI 文件', col2: '节 / 键' });

  page.appendChild(h('div', { class: 'note' },
    icon('shield', 15),
    h('span', {}, '写入 HKLM 需要管理员权限。若安装包设置为“当前用户（lowest）”，请改用 HKCU，避免安装失败。')));
};

/* ---------- 运行与卸载 ---------- */
V.run = (page) => {
  state.ui.runTab = state.ui.runTab || 'Run';
  page.appendChild(pageHead('运行与卸载', '安装完成后自动运行程序，以及卸载时执行清理命令。'));
  page.appendChild(h('div', { class: 'tabs' },
    h('button', { class: 'tab' + (state.ui.runTab === 'Run' ? ' active' : ''), onclick: () => { state.ui.runTab = 'Run'; renderPage(); } }, '安装后运行'),
    h('button', { class: 'tab' + (state.ui.runTab === 'UninstallRun' ? ' active' : ''), onclick: () => { state.ui.runTab = 'UninstallRun'; renderPage(); } }, '卸载时运行')
  ));
  if (state.ui.runTab === 'Run') entryTable(page, 'Run', { col1: '程序 / 命令', col2: '参数 / 描述' });
  else entryTable(page, 'UninstallRun', { col1: '程序 / 命令', col2: '参数' });
  page.appendChild(setupGroupCard(SETUP_GROUPS.find((x) => x.id === 'uninstall')));
};

/* ---------- 组件与任务 ---------- */
V.components = (page) => {
  state.ui.compTab = state.ui.compTab || 'Types';
  page.appendChild(pageHead('组件、任务与安装类型', '让用户选择安装哪些内容，是制作大型安装包的关键。'));
  page.appendChild(h('div', { class: 'tabs' },
    h('button', { class: 'tab' + (state.ui.compTab === 'Types' ? ' active' : ''), onclick: () => { state.ui.compTab = 'Types'; renderPage(); } }, '安装类型', h('span', { class: 'count' }, String(entryCount('Types')))),
    h('button', { class: 'tab' + (state.ui.compTab === 'Components' ? ' active' : ''), onclick: () => { state.ui.compTab = 'Components'; renderPage(); } }, '组件', h('span', { class: 'count' }, String(entryCount('Components')))),
    h('button', { class: 'tab' + (state.ui.compTab === 'Tasks' ? ' active' : ''), onclick: () => { state.ui.compTab = 'Tasks'; renderPage(); } }, '附加任务', h('span', { class: 'count' }, String(entryCount('Tasks')))
  )));
  entryTable(page, state.ui.compTab, { col1: '标识', col2: '显示名称' });

  if (state.ui.compTab === 'Tasks') {
    page.appendChild(h('div', { class: 'note' },
      icon('check-circle', 15),
      h('span', {}, '常见用法：创建名为 ', h('code', {}, 'desktopicon'), ' 的任务，然后在 [Icons] 桌面快捷方式条目的 Tasks 中填 ', h('code', {}, 'desktopicon'), '，即可出现“创建桌面图标”勾选框。')));
  } else if (state.ui.compTab === 'Components') {
    page.appendChild(h('div', { class: 'note' },
      icon('info', 15),
      h('span', {}, '组件可配合 Types 使用：在文件、图标、注册表条目的 Components 中填写组件名，只有用户勾选该组件时才会安装。')));
  }
};

/* ---------- 语言与消息 ---------- */
V.language = (page) => {
  page.appendChild(pageHead('语言与消息', '安装包默认使用内置的简体中文语言包，也可以覆盖任意界面文案。'));
  const langs = entryList('Languages');
  const hasZh = langs.some((l) => String(l.Name || '').toLowerCase() === 'chinesesimplified' && String(l.MessagesFile || '').includes('ChineseSimplified'));
  const langBody = h('div', { class: 'lang-list' });

  langBody.appendChild(h('div', { class: 'lang-card' },
    h('div', { class: 'lc-flag' }, '中'),
    h('div', { class: 'lc-meta' }, h('b', {}, '简体中文'), h('span', {}, 'compiler:Languages\\ChineseSimplified.isl')),
    hasZh ? h('span', { class: 'badge green' }, icon('check', 10), '已启用') : h('span', { class: 'badge' }, '内置语言包'),
    hasZh ? null : h('button', {
      class: 'btn soft sm', onclick: () => {
        langs.unshift({ Name: 'chinesesimplified', MessagesFile: 'compiler:Languages\\ChineseSimplified.isl' });
        touchProject(); renderPage(); toast('已启用简体中文', '编译出的安装包将使用中文界面');
      }
    }, '启用')
  ));

  for (const l of langs) {
    if (String(l.Name || '').toLowerCase() === 'chinesesimplified' && String(l.MessagesFile || '').includes('ChineseSimplified')) continue;
    langBody.appendChild(h('div', { class: 'lang-card' },
      h('div', { class: 'lc-flag', style: { background: 'var(--panel-soft)', color: 'var(--text-dim)' } }, String(l.Name || '?').slice(0, 1).toUpperCase()),
      h('div', { class: 'lc-meta' }, h('b', {}, l.Name || '未命名语言'), h('span', {}, l.MessagesFile || '未设置语言文件')),
      h('button', { class: 'icon-btn sm', onclick: () => openEntryEditor('Languages', langs.indexOf(l)) }, icon('edit', 12)),
      h('button', { class: 'icon-btn sm danger', onclick: () => { langs.splice(langs.indexOf(l), 1); touchProject(); renderPage(); } }, icon('trash', 12))
    ));
  }

  langBody.appendChild(h('div', { class: 'lang-add' },
    icon('plus', 14),
    h('span', { class: 'grow' }, '安装包始终保留简体中文，也可作为多语言安装包添加其他 .isl 语言文件。'),
    h('button', {
      class: 'btn ghost sm', onclick: async () => {
        const f = await openFilePicker({ mode: 'file', title: '选择语言文件', extensions: ['isl'], startPath: state.info ? joinPath(state.info.innoDir, 'Languages') : '' });
        if (!f) return;
        langs.push({ Name: stripExt(baseName(f)).toLowerCase(), MessagesFile: f });
        touchProject(); renderPage(); toast('已添加语言', baseName(f));
      }
    }, '添加 .isl')
  ));

  page.appendChild(card('语言包', '内置 Inno Setup 编译器与社区维护的简体中文翻译，安装、卸载界面全中文。', 'globe', null, langBody));
  page.appendChild(h('div', { class: 'note' },
    icon('globe', 15),
    h('span', {}, '语言文件只影响安装界面。若需修改提示文字，请使用下方的“内置消息 / 自定义消息”覆盖对应键值。')));

  state.ui.msgTab = state.ui.msgTab || 'CustomMessages';
  page.appendChild(h('div', { class: 'tabs' },
    h('button', { class: 'tab' + (state.ui.msgTab === 'Messages' ? ' active' : ''), onclick: () => { state.ui.msgTab = 'Messages'; renderPage(); } }, '内置消息', h('span', { class: 'count' }, String(entryCount('Messages')))),
    h('button', { class: 'tab' + (state.ui.msgTab === 'CustomMessages' ? ' active' : ''), onclick: () => { state.ui.msgTab = 'CustomMessages'; renderPage(); } }, '自定义消息', h('span', { class: 'count' }, String(entryCount('CustomMessages')))
  )));
  entryTable(page, state.ui.msgTab, { col1: '消息名称', col2: '显示文本' });
};

/* ---------- 脚本代码 ---------- */
V.code = (page) => {
  page.appendChild(pageHead('脚本代码', '[Code] 段落使用 Pascal 脚本，实现安装前后的自定义逻辑。'));
  page.appendChild(h('div', { class: 'note' },
    icon('code', 15),
    h('span', {}, '支持 Inno Setup 的全部 Pascal 脚本能力（事件函数、注册表操作、外部命令、自定义页面等）。脚本会原样写入生成的 .iss 文件。')));

  const wrap = h('div', { class: 'code-editor-wrap' });
  const statsEl = h('span', {}, '');
  const head = h('div', { class: 'ce-head' },
    h('div', { class: 'ce-tabs' }, h('div', { class: 'ce-tab active' }, icon('code', 13), '[Code] 脚本')),
    h('div', { class: 'ce-tools' },
      statsEl,
      h('button', { class: 'btn ghost sm', onclick: () => insertSnippet() }, icon('sparkles', 12), '插入示例'),
      h('button', { class: 'btn ghost sm', onclick: () => { P().code = ''; touchProject(); renderPage(); } }, '清空')
    )
  );
  const linesEl = h('div', { class: 'ce-lines' }, '1');
  const ta = h('textarea', { class: 'code-textarea', spellcheck: 'false', placeholder: '{ 在此编写 Pascal 脚本 }', value: P().code || '' });
  const editor = h('div', { class: 'code-editor' }, linesEl, ta);
  const foot = h('div', { class: 'ce-foot' },
    h('span', {}, '编码：UTF-8'),
    h('span', { class: 'grow' }),
    h('span', {}, 'Tab 缩进 · Ctrl+S 保存 · 自动同步到脚本预览')
  );
  wrap.appendChild(head); wrap.appendChild(editor); wrap.appendChild(foot);

  const updateStats = () => {
    const lines = ta.value.split('\n').length;
    statsEl.textContent = lines + ' 行 · ' + ta.value.length + ' 字符';
    linesEl.textContent = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
  };
  updateStats();
  ta.addEventListener('input', () => {
    P().code = ta.value;
    updateStats();
    linesEl.scrollTop = ta.scrollTop;
    touchProject();
  });
  ta.addEventListener('scroll', () => { linesEl.scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = ta.selectionStart, end = ta.selectionEnd;
      ta.value = ta.value.slice(0, start) + '  ' + ta.value.slice(end);
      ta.selectionStart = ta.selectionEnd = start + 2;
      ta.dispatchEvent(new Event('input'));
    }
  });
  function insertSnippet() {
    ta.value = (ta.value || '') + `\nprocedure CurStepChanged(CurStep: TSetupStep);\nbegin\n  if CurStep = ssPostInstall then\n  begin\n    { 安装完成后执行的自定义逻辑 }\n  end;\nend;\n`;
    ta.dispatchEvent(new Event('input'));
    ta.focus();
    ta.selectionStart = ta.selectionEnd = ta.value.length;
  }
  page.appendChild(wrap);

  const raws = P().rawSections || (P().rawSections = []);
  const rawBody = h('div', { class: 'col', style: { gap: '10px' } });
  raws.forEach((rs, i) => {
    rawBody.appendChild(h('div', { class: 'section-block' },
      h('div', { class: 'sb-head' },
        icon(rs.name === '__preamble' ? 'terminal' : 'file-code', 14),
        h('b', {}, rs.name === '__preamble' ? '预处理器 / 前置指令' : '[' + rs.name + ']'),
        h('span', {}, '自定义段落'),
        h('button', { class: 'icon-btn sm danger', onclick: () => { raws.splice(i, 1); touchProject(); renderPage(); } }, icon('trash', 12))
      ),
      h('div', { class: 'sb-body' },
        h('textarea', { class: 'textarea mono', style: { minHeight: '90px', fontSize: '11.5px' }, value: rs.text || '', oninput: (e) => { rs.text = e.target.value; touchProject(); } })
      )
    ));
  });
  if (!raws.length) rawBody.appendChild(h('div', { class: 'field-hint' }, '导入的脚本中出现未知段落时，会保留在这里并可继续编辑。'));
  rawBody.appendChild(h('div', {},
    h('button', {
      class: 'btn soft sm', onclick: async () => {
        const name = await promptDialog({ title: '添加自定义段落', label: '段落名称', placeholder: '例如：CustomSection', confirmText: '添加' });
        if (!name) return;
        raws.push({ name: name.replace(/[\[\]]/g, ''), text: '' });
        touchProject(); renderPage();
      }
    }, icon('plus', 12), '添加段落')
  ));
  page.appendChild(card('自定义段落', '保留导入脚本中无法可视化的段落，编译时原样输出。', 'layers', null, rawBody));
};

/* ---------- 高级指令 ---------- */
V.advanced = (page) => {
  page.appendChild(pageHead('高级指令', '全部 [Setup] 指令的底层视图。可视表单中没有的选项，可在此直接编辑。'));
  let q = state.ui.advSearch || '';
  const known = new Map();
  for (const g of SETUP_GROUPS) for (const f of g.fields) known.set(f.key, f.label);
  const tbody = h('tbody');

  const renderRows = () => {
    tbody.innerHTML = '';
    const setup = P().setup || {};
    const keys = [];
    for (const g of SETUP_GROUPS) for (const f of g.fields) if (!keys.includes(f.key)) keys.push(f.key);
    for (const k of Object.keys(setup)) if (!keys.includes(k)) keys.push(k);
    const rows = keys.filter((k) => !q || (k + ' ' + (known.get(k) || '') + ' ' + (setup[k] || '')).toLowerCase().includes(q.toLowerCase()));
    for (const k of rows) {
      const input = h('input', { class: 'input mono', style: { height: '30px', fontSize: '11.5px' }, value: setup[k] || '', spellcheck: 'false' });
      input.addEventListener('change', () => {
        if (input.value.trim() === '') delete P().setup[k]; else P().setup[k] = input.value;
        touchProject();
        const c = $('#advCount');
        if (c) c.textContent = Object.keys(P().setup || {}).length + ' 项已设置';
      });
      tbody.appendChild(h('tr', {},
        h('td', { style: { width: '34%' } },
          h('div', { class: 'cell-main' }, h('span', { class: 'mono', style: { fontSize: '11.5px' } }, k)),
          known.get(k) ? h('div', { class: 'cell-path' }, known.get(k)) : null
        ),
        h('td', {}, input),
        h('td', { class: 'cell-actions' },
          h('button', { class: 'icon-btn sm danger', title: '清除', onclick: () => { delete P().setup[k]; touchProject(); renderPage(); } }, icon('x', 12))
        )
      ));
    }
    if (!rows.length) tbody.appendChild(h('tr', {}, h('td', { colspan: 3 }, h('div', { class: 'empty', style: { padding: '30px' } }, '没有匹配的指令'))));
  };
  renderRows();

  const search = h('input', { class: 'input', placeholder: '搜索指令或中文名称…', value: q, style: { height: '30px', maxWidth: '280px' } });
  search.addEventListener('input', () => { q = search.value; state.ui.advSearch = q; renderRows(); });

  const addDirective = async () => {
    const key = await promptDialog({ title: '添加 Setup 指令', label: '指令名称', placeholder: '例如：ExtraDiskSpaceRequired', confirmText: '下一步' });
    if (!key) return;
    const val = await promptDialog({ title: '指令值', label: key, placeholder: '指令的值', confirmText: '添加' });
    if (val === null) return;
    P().setup[key] = val;
    touchProject(); renderPage();
  };

  page.appendChild(h('div', { class: 'entry-toolbar', style: { border: '1px solid var(--border)', borderRadius: '10px', background: 'rgba(255,255,255,.025)' } },
    h('div', { class: 'et-left' }, search, h('button', { class: 'btn soft sm', onclick: addDirective }, icon('plus', 12), '添加指令')),
    h('div', { class: 'et-right' }, h('span', { class: 'badge', id: 'advCount' }, Object.keys(P().setup || {}).length + ' 项已设置'))
  ));

  page.appendChild(h('div', { class: 'card' },
    h('div', { class: 'card-body flush' },
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' },
        h('thead', {}, h('tr', {}, h('th', {}, '指令'), h('th', {}, '值'), h('th', { class: 'cell-actions' }, ''))),
        tbody
      ))
    )
  ));

  page.appendChild(h('div', { class: 'note warn' },
    icon('alert', 15),
    h('span', {}, '直接编辑指令需要了解 Inno Setup 语法；留空表示使用编译器默认值。若不确定，请优先使用可视化表单。')));
};

/* ---------- 构建历史 ---------- */
V.history = (page) => {
  const all = state.history || [];
  state.ui.histFilter = state.ui.histFilter || 'all';
  let q = state.ui.histSearch || '';
  const okCount = all.filter((x) => x.success).length;
  const failCount = all.length - okCount;

  page.appendChild(pageHead('构建历史', '每次编译的产物路径、大小、耗时与日志都会自动保存。',
    h('button', {
      class: 'btn soft sm', onclick: async () => {
        if (!all.length) return;
        const ok = await confirmDialog({ title: '清空构建历史？', message: '只删除历史记录，不会删除已生成的安装包文件。', danger: true, confirmText: '清空' });
        if (!ok) return;
        await bridge.call('history.clear');
        state.history = [];
        refreshSidebarStats();
        renderPage();
        toast('已清空构建历史', '', 'info');
      }
    }, icon('trash', 13), '清空记录')
  ));

  page.appendChild(h('div', { class: 'row', style: { justifyContent: 'space-between' } },
    h('div', { class: 'hist-filter' },
      h('div', { class: 'tabs' },
        h('button', { class: 'tab' + (state.ui.histFilter === 'all' ? ' active' : ''), onclick: () => { state.ui.histFilter = 'all'; renderPage(); } }, '全部', h('span', { class: 'count' }, String(all.length))),
        h('button', { class: 'tab' + (state.ui.histFilter === 'ok' ? ' active' : ''), onclick: () => { state.ui.histFilter = 'ok'; renderPage(); } }, '成功', h('span', { class: 'count' }, String(okCount))),
        h('button', { class: 'tab' + (state.ui.histFilter === 'fail' ? ' active' : ''), onclick: () => { state.ui.histFilter = 'fail'; renderPage(); } }, '失败', h('span', { class: 'count' }, String(failCount)))
      ),
      h('input', {
        class: 'input search-mini', placeholder: '搜索项目或输出文件…', value: q, style: { height: '30px', width: '220px' },
        oninput: (e) => { q = e.target.value; state.ui.histSearch = q; renderList(); }
      })
    )
  ));

  const listEl = h('div', { class: 'hist-list' });
  page.appendChild(h('div', { class: 'card' }, listEl));

  const renderList = () => {
    listEl.innerHTML = '';
    let items = all.filter((x) => state.ui.histFilter === 'ok' ? x.success : state.ui.histFilter === 'fail' ? !x.success : true);
    if (q) items = items.filter((x) => (x.projectName + ' ' + x.appName + ' ' + x.outputFile).toLowerCase().includes(q.toLowerCase()));
    if (!items.length) {
      listEl.appendChild(h('div', { class: 'empty', style: { padding: '46px 20px' } },
        h('div', { class: 'em-icon' }, icon('history', 20)),
        h('b', {}, all.length ? '没有匹配的记录' : '还没有构建记录'),
        h('p', {}, all.length ? '换个筛选条件试试。' : '在编辑器中点击“编译安装包”，结果会自动出现在这里。'),
        h('div', { class: 'em-actions' }, h('button', { class: 'btn soft sm', onclick: () => compileProject() }, icon('play', 12), '立即编译'))
      ));
      return;
    }
    for (const r of items) {
      listEl.appendChild(h('div', { class: 'hist-row' },
        h('div', { class: 'hist-state ' + (r.success ? 'ok' : 'fail') }, icon(r.success ? 'check-circle' : 'x-circle', 16)),
        h('div', { class: 'hist-main' },
          h('b', {}, (r.appName || r.projectName || '未命名项目'),
            h('span', { class: 'badge ' + (r.success ? 'green' : 'red') }, r.success ? '成功' : '失败'),
            r.appVersion ? h('span', { class: 'badge' }, 'v' + r.appVersion) : null),
          h('div', { class: 'hp', title: r.outputFile }, r.outputFile || r.message)
        ),
        h('div', { class: 'hist-meta' },
          h('div', { class: 'hm' }, '开始', h('b', {}, fmtDate(r.startedAt))),
          h('div', { class: 'hm' }, '耗时', h('b', {}, fmtDuration(r.durationMs))),
          h('div', { class: 'hm' }, '大小', h('b', {}, fmtBytes(r.sizeBytes)))
        ),
        h('div', { class: 'hist-actions' },
          r.success && r.exists ? h('button', { class: 'icon-btn sm', title: '打开安装包', onclick: () => bridge.call('fs.open', { path: r.outputFile }) }, icon('external', 12)) : null,
          r.success ? h('button', { class: 'icon-btn sm', title: '打开所在文件夹', onclick: () => bridge.call('fs.reveal', { path: r.outputFile }) }, icon('folder-open', 12)) : null,
          h('button', { class: 'icon-btn sm', title: '查看日志', onclick: () => openLog(r) }, icon('terminal', 12)),
          h('button', { class: 'icon-btn sm danger', title: '删除记录', onclick: async () => { await bridge.call('history.delete', { id: r.id }); state.history = state.history.filter((x) => x.id !== r.id); refreshSidebarStats(); renderPage(); } }, icon('x', 12))
        )
      ));
    }
  };
  renderList();
};

function openLog(record) {
  const pre = h('pre', { class: 'code-view', style: { height: '420px', margin: '0', borderRadius: '10px', border: '1px solid var(--border)' } }, '加载中…');
  const footer = h('div', { class: 'row', style: { width: '100%' } },
    h('span', { class: 'muted small grow truncate' }, record.outputFile || ''),
    h('button', { class: 'btn ghost', onclick: () => api.close() }, '关闭'),
    h('button', { class: 'btn soft', onclick: () => { copyText(pre.textContent); toast('已复制日志'); } }, icon('copy', 13), '复制')
  );
  const api = openModal({ title: '构建日志', subtitle: record.success ? '编译成功' : '编译失败', iconName: 'terminal', size: 'lg', content: pre, footer });
  bridge.call('history.log', { id: record.id }).then((t) => {
    pre.textContent = t || record.message || '（日志为空）';
  }).catch((e) => { pre.textContent = e.message; });
}

/* ---------- 设置 ---------- */
V.settings = (page) => {
  page.appendChild(pageHead('偏好设置', isSimple() ? '简易模式只保留最常用的设置，界面更清爽。' : '编译器、存储路径与界面外观。所有设置保存在数据目录中。'));
  const s = state.settings;

  const modeRow = h('div', { class: 'mode-choices' },
    modeChoice('simple', '简易模式', '只显示常用设置，适合快速制作安装包。', 'sparkles'),
    modeChoice('full', '完整模式', '显示全部高级选项，适合精细控制每个细节。', 'layers')
  );
  page.appendChild(card('界面模式', '随时切换，不会丢失任何项目配置。默认使用简易模式。', 'grid', null, modeRow));

  const themeRow = h('div', { class: 'set-row' },
    h('div', { class: 'sr-info' }, h('b', {}, '界面主题'), h('span', {}, '深色更适合长时间编辑；浅色适合明亮环境。')),
    h('div', { class: 'sr-ctrl' },
      h('div', { class: 'theme-swatches' },
        themeSw('dark', '深色'),
        themeSw('light', '浅色')
      )
    )
  );
  const autoRow = switchSetting('自动保存', '停止输入约 1.5 秒后自动保存项目。', s.autosave !== false, async (v) => { s.autosave = v; await saveSettings(); });
  const previewRow = switchSetting('显示脚本预览', '在编辑器右侧实时显示生成的 .iss 脚本。', state.previewOn, async (v) => { togglePreview(v); s.showPreview = v; await saveSettings(); });
  const consoleRow = switchSetting('显示构建控制台', '编译时自动展开底部的构建控制台。', s.showBuildConsole !== false, async (v) => { s.showBuildConsole = v; await saveSettings(); });
  const fontRow = h('div', { class: 'set-row' },
    h('div', { class: 'sr-info' }, h('b', {}, '代码字号'), h('span', {}, '脚本编辑器和预览的字号。')),
    h('div', { class: 'sr-ctrl' }, (() => {
      const sel = createSelect({
        options: [11, 12, 13, 14, 15, 16].map((n) => ({ value: String(n), label: n + ' px' })),
        value: String(s.editorFontSize || 13), searchable: false,
        onChange: async (v) => { s.editorFontSize = Number(v); applyFontSize(); await saveSettings(); }
      });
      return sel.el;
    })())
  );

  page.appendChild(card('外观与交互', '让编辑器符合你的使用习惯。', 'palette', null,
    h('div', {}, themeRow, autoRow, isSimple() ? null : previewRow, consoleRow, isSimple() ? null : fontRow)));

  const info = state.info || {};
  const compilerPath = info.compilerPath || '';
  const version = info.compilerVersion || '未知';
  const compilerRow = h('div', { class: 'set-row' },
    h('div', { class: 'sr-info' }, h('b', {}, 'Inno Setup 编译器'),
      h('span', {}, '内置版本：' + version + (info.compilerBundled ? '（随软件分发，开箱即用）' : '（当前使用外部编译器）'))),
    h('div', { class: 'sr-ctrl' },
      h('span', { class: 'badge green' }, icon('check', 10), '可用'),
      h('button', { class: 'btn ghost sm', onclick: () => bridge.call('fs.open', { path: dirName(compilerPath) }) }, icon('folder-open', 12), '目录')
    )
  );
  const extPath = h('input', { class: 'input mono', value: s.compilerPath || '', placeholder: '留空使用内置编译器', style: { height: '30px', fontSize: '11px' } });
  extPath.addEventListener('change', async () => { s.compilerPath = extPath.value.trim(); await saveSettings(); await refreshCompilerInfo(); openSettings(); });
  const extRow = h('div', { class: 'set-row' },
    h('div', { class: 'sr-info' }, h('b', {}, '使用外部 ISCC.exe'), h('span', {}, '如需使用自行安装的 Inno Setup，可在此指定 ISCC.exe；留空则使用内置编译器。')),
    h('div', { class: 'sr-ctrl', style: { minWidth: '420px' } },
      h('div', { class: 'set-path' }, extPath,
        h('button', {
          class: 'icon-btn soft', title: '浏览', onclick: async () => {
            const f = await openFilePicker({ mode: 'file', title: '选择 ISCC.exe', extensions: ['exe'] });
            if (f) { extPath.value = f; s.compilerPath = f; await saveSettings(); await refreshCompilerInfo(); openSettings(); }
          }
        }, icon('folder-open', 14)),
        h('button', { class: 'icon-btn soft', title: '恢复内置', onclick: async () => { extPath.value = ''; s.compilerPath = ''; await saveSettings(); await refreshCompilerInfo(); openSettings(); } }, icon('refresh', 14))
      )
    )
  );
  if (!isSimple()) page.appendChild(card('编译器', '安装包由 Inno Setup 编译器生成，内置版本已完整汉化。', 'cpu', null,
    h('div', {},
      h('div', { class: 'kv-table' },
        h('div', { class: 'kv-line' }, h('span', {}, '状态'), h('span', {}, '内置 · ' + version)),
        h('div', { class: 'kv-line' }, h('span', {}, 'ISCC 路径'), h('span', {}, compilerPath || '未找到')),
        h('div', { class: 'kv-line' }, h('span', {}, '资源目录'), h('span', {}, info.innoDir || '—'))
      ),
      compilerRow, extRow
    )));

  const outInput = h('input', { class: 'input mono', value: s.defaultOutputDir || '', style: { height: '30px', fontSize: '11px' } });
  outInput.addEventListener('change', async () => { s.defaultOutputDir = outInput.value.trim(); await saveSettings(); });
  page.appendChild(card('存储位置', '编译产物与项目文件的默认位置。', 'folder', null,
    h('div', {},
      h('div', { class: 'set-row' },
        h('div', { class: 'sr-info' }, h('b', {}, '默认输出目录'), h('span', {}, '新建项目与编译产物默认保存到这里。')),
        h('div', { class: 'sr-ctrl', style: { minWidth: '460px' } },
          h('div', { class: 'set-path' }, outInput,
            h('button', {
              class: 'icon-btn soft', onclick: async () => {
                const d = await openFilePicker({ mode: 'folder', title: '选择默认输出目录', startPath: outInput.value });
                if (d) { outInput.value = d; s.defaultOutputDir = d; await saveSettings(); }
              }
            }, icon('folder-open', 14)),
            h('button', { class: 'icon-btn soft', onclick: () => bridge.call('fs.open', { path: outInput.value }) }, icon('external', 14))
          )
        )
      ),
      h('div', { class: 'kv-table' },
        h('div', { class: 'kv-line' }, h('span', {}, '数据目录'), h('span', {}, info.dataDir || '—')),
        h('div', { class: 'kv-line' }, h('span', {}, '日志目录'), h('span', {}, info.logsDir || '—'))
      ),
      h('div', { class: 'set-row' },
        h('div', { class: 'sr-info' }, h('b', {}, '数据管理'), h('span', {}, '项目、构建历史、日志与设置均保存在本机数据目录，可整体备份。')),
        h('div', { class: 'sr-ctrl' }, h('button', { class: 'btn soft sm', onclick: () => bridge.call('app.openData') }, icon('folder-open', 12), '打开数据目录'))
      )
    )));

  page.appendChild(card('关于 InnoStudio', '可视化编辑、中文安装包、开箱即用。', 'sparkles', null,
    h('div', { class: 'about-box' },
      h('div', { class: 'about-logo' }, h('img', { src: 'assets/brand256.png', alt: '' })),
      h('div', { class: 'about-info grow' },
        h('b', {}, 'InnoStudio 安装包工作室'),
        h('p', {}, '版本 ' + ((state.info && state.info.version) || '1.0.0') + ' · 内置 Inno Setup ' + version + ' · 简体中文'),
        h('p', {}, '全部界面由 HTML / CSS / JavaScript 构建，菜单、弹窗、下拉均为自定义实现。')
      ),
      h('div', { class: 'col', style: { gap: '6px' } },
        h('button', { class: 'btn primary sm', onclick: () => openExternal(PROJECT_REPO_URL) }, icon('github', 12), '开源项目'),
        h('button', { class: 'btn soft sm', onclick: () => checkUpdate(true) }, icon('refresh', 12), '检查更新'),
        h('button', { class: 'btn soft sm', onclick: () => bridge.call('shell.openUrl', { url: 'https://jrsoftware.org/ishelp/' }) }, icon('external', 12), 'Inno Setup 文档'),
        h('button', { class: 'btn ghost sm', onclick: () => showAbout() }, icon('info', 12), '关于')
      )
    )));

  function themeSw(id, label) {
    return h('div', { class: 'theme-sw ' + id + ((s.theme || 'dark') === id ? ' active' : ''), title: label, onclick: async () => {
      s.theme = id; applyTheme(id); await saveSettings();
      $$('.theme-sw').forEach((el) => el.classList.toggle('active', el.classList.contains(id)));
    } }, h('i'), h('i'), h('i'));
  }

  function switchSetting(title, desc, value, onChange) {
    const input = h('input', { type: 'checkbox', checked: !!value });
    input.addEventListener('change', () => onChange(input.checked));
    return h('div', { class: 'set-row' },
      h('div', { class: 'sr-info' }, h('b', {}, title), h('span', {}, desc)),
      h('div', { class: 'sr-ctrl' }, h('label', { class: 'switch' }, input, h('span', { class: 'track' }, h('span', { class: 'thumb' }))))
    );
  }
};

function saveSettings() {
  state.settings = { ...state.settings };
  return bridge.call('settings.set', { settings: state.settings }).catch((e) => toast('保存设置失败', e.message, 'error'));
}

function applyFontSize() {
  const size = (state.settings && state.settings.editorFontSize) || 13;
  $$('.code-view, .code-textarea').forEach((el) => { el.style.fontSize = size + 'px'; });
}

function showAbout() {
  const content = h('div', { class: 'col', style: { gap: '12px' } },
    h('div', { class: 'about-box' },
      h('div', { class: 'about-logo' }, h('img', { src: 'assets/brand256.png', alt: '' })),
      h('div', { class: 'about-info' }, h('b', {}, 'InnoStudio 安装包工作室'), h('p', {}, '把 Inno Setup 的全部能力，装进一个漂亮的界面。'))
    ),
    h('div', { class: 'kv-table' },
      h('div', { class: 'kv-line' }, h('span', {}, '版本'), h('span', {}, (state.info && state.info.version) || '1.0.0')),
      h('div', { class: 'kv-line' }, h('span', {}, '界面'), h('span', {}, 'HTML + CSS + JavaScript（WebView2）')),
      h('div', { class: 'kv-line' }, h('span', {}, '编译器'), h('span', {}, 'Inno Setup ' + ((state.info && state.info.compilerVersion) || '6.7.4'))),
      h('div', { class: 'kv-line' }, h('span', {}, '语言'), h('span', {}, '简体中文（内置完整语言包）')),
      h('div', { class: 'kv-line' }, h('span', {}, '开源地址'),
        h('span', {}, h('a', { class: 'update-link', href: 'javascript:void(0)', onclick: (e) => { e.preventDefault(); openExternal(PROJECT_REPO_URL); } }, 'github.com/uaoan/InnoStudio')))
    ),
    h('div', { class: 'note' }, icon('sparkles', 15), h('span', {}, 'Inno Setup 由 Jordan Russell 与 Martijn Laan 开发，本项目提供可视化编辑与编译外壳。'))
  );
  const footer = h('div', { class: 'row', style: { width: '100%', justifyContent: 'flex-end', gap: '8px' } },
    h('button', { class: 'btn soft', onclick: () => openExternal(PROJECT_REPO_URL) }, icon('github', 13), '开源项目'),
    h('button', { class: 'btn soft', onclick: () => checkUpdate(true) }, icon('refresh', 13), '检查更新'),
    h('button', { class: 'btn soft', onclick: () => bridge.call('shell.openUrl', { url: 'https://jrsoftware.org/isinfo.php' }) }, icon('external', 13), 'Inno Setup 官网'),
    h('button', { class: 'btn primary', onclick: () => api.close() }, '好的')
  );
  const api = openModal({ title: '关于 InnoStudio', subtitle: '可视化安装包工作室', iconName: 'sparkles', size: 'sm', content, footer });
}
