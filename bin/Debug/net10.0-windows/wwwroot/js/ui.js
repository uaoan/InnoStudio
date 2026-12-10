/* =========================================================
   InnoStudio · 交互组件
   ========================================================= */

/* ---------- Toast ---------- */
function toast(title, msg = '', type = 'success', duration = 3200) {
  const root = $('#toastRoot');
  const ic = { success: 'check-circle', error: 'x-circle', info: 'info', warn: 'alert' }[type] || 'info';
  const t = h('div', { class: 'toast ' + type },
    h('div', { class: 't-ico' }, icon(ic, 15)),
    h('div', { class: 't-body' }, h('div', { class: 't-title' }, title), msg ? h('div', { class: 't-msg' }, msg) : null),
    h('button', { class: 't-close', onclick: () => close() }, icon('x', 12)),
    h('div', { class: 't-line', style: { animationDuration: duration + 'ms' } })
  );
  const close = () => {
    if (!t.parentNode) return;
    t.classList.add('out');
    setTimeout(() => t.remove(), 200);
  };
  root.appendChild(t);
  setTimeout(close, duration);
  return t;
}

/* ---------- 弹窗 ---------- */
const modalStack = [];
let modalSeq = 0;

function openModal(opts = {}) {
  const {
    title = '', subtitle = '', iconName = 'sparkles', size = 'md', content = null,
    footer = null, danger = false, dismissable = true, onClose = null, bodyClass = ''
  } = opts;
  const id = ++modalSeq;
  const layer = h('div', { class: 'modal-layer', 'data-modal': id });
  let closed = false;

  const api = { id, close, layer, panel: null, body: null };

  const panel = h('div', { class: 'modal ' + size });
  const head = h('div', { class: 'modal-head' },
    h('div', { class: 'modal-ico' + (danger ? ' danger' : '') }, icon(iconName, 18)),
    h('div', { class: 'modal-title' }, h('b', {}, title), subtitle ? h('span', {}, subtitle) : null),
    h('button', { class: 'modal-close', title: '关闭', onclick: () => close() }, icon('x', 14))
  );
  const body = h('div', { class: 'modal-body ' + bodyClass }, content ? [content] : []);
  panel.appendChild(head);
  panel.appendChild(body);
  if (footer) panel.appendChild(h('div', { class: 'modal-foot' }, footer));
  layer.appendChild(panel);
  $('#modalRoot').appendChild(layer);
  api.panel = panel;
  api.body = body;

  modalStack.push(api);

  function close(reason = 'close') {
    if (closed) return;
    closed = true;
    layer.style.opacity = '0';
    layer.style.transition = 'opacity .18s ease';
    setTimeout(() => {
      layer.remove();
      const i = modalStack.indexOf(api);
      if (i >= 0) modalStack.splice(i, 1);
      try { onClose && onClose(reason); } catch (e) { console.error(e); }
    }, 160);
  }

  layer.addEventListener('mousedown', (e) => {
    if (e.target === layer && dismissable) close('backdrop');
  });

  setTimeout(() => {
    const focusable = panel.querySelector('input:not([type=hidden]), textarea, select, .btn.primary');
    if (focusable) focusable.focus({ preventScroll: true });
  }, 40);

  return api;
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modalStack.length) {
    e.stopPropagation();
    modalStack[modalStack.length - 1].close('esc');
  }
});

function confirmDialog(opts = {}) {
  const {
    title = '确认操作', message = '', detail = '', confirmText = '确定', cancelText = '取消',
    danger = false, iconName = danger ? 'alert' : 'info'
  } = opts;
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (done) return; done = true; resolve(v); };
    const content = h('div', { class: 'col', style: { gap: '10px' } },
      message ? h('div', { style: { fontSize: '13px', color: 'var(--text)' } }, message) : null,
      detail ? h('div', { class: 'note' + (danger ? ' warn' : ''), html: detail }) : null
    );
    const footer = h('div', { class: 'row', style: { width: '100%', justifyContent: 'flex-end' } },
      h('button', { class: 'btn ghost', onclick: () => { finish(false); api.close(); } }, cancelText),
      h('button', {
        class: 'btn ' + (danger ? 'danger' : 'primary'),
        onclick: () => { finish(true); api.close(); }
      }, confirmText)
    );
    const api = openModal({
      title, subtitle: opts.subtitle || '', iconName, size: 'sm', content, footer, danger,
      onClose: () => finish(false)
    });
  });
}

function promptDialog(opts = {}) {
  const {
    title = '请输入', label = '', value = '', placeholder = '', confirmText = '确定',
    cancelText = '取消', hint = '', multiline = false, validate = null
  } = opts;
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (done) return; done = true; resolve(v); };
    const input = multiline
      ? h('textarea', { class: 'textarea', placeholder, value })
      : h('input', { class: 'input', placeholder, value });
    const err = h('div', { class: 'field-hint warn', style: { display: 'none' } });
    const ctrl = h('div', { class: 'field' }, label ? h('div', { class: 'field-label' }, h('b', {}, label)) : null, input, hint ? h('div', { class: 'field-hint' }, hint) : null, err);
    const submit = () => {
      const v = input.value.trim();
      if (validate) {
        const r = validate(v);
        if (r !== true) {
          err.textContent = r || '输入不合法';
          err.style.display = 'block';
          input.focus();
          return;
        }
      }
      if (!v) {
        err.textContent = '不能为空';
        err.style.display = 'block';
        input.focus();
        return;
      }
      finish(v);
      api.close();
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !multiline) { e.preventDefault(); submit(); }
    });
    const footer = h('div', { class: 'row', style: { width: '100%', justifyContent: 'flex-end' } },
      h('button', { class: 'btn ghost', onclick: () => { finish(null); api.close(); } }, cancelText),
      h('button', { class: 'btn primary', onclick: submit }, confirmText)
    );
    const api = openModal({
      title, size: 'sm', content: ctrl, footer, onClose: () => finish(null)
    });
  });
}

/* ---------- 自定义下拉 ---------- */
let activeSelectClose = null;

function createSelect(opts = {}) {
  const options = (opts.options || []).map((o) => typeof o === 'string' ? { value: o, label: o } : o);
  let value = opts.value === undefined || opts.value === null ? '' : String(opts.value);
  let pop = null;
  let popCleanup = null;

  const valEl = h('span', { class: 'sel-value' });
  const caret = icon('chevron-down', 13, 'sel-caret');
  const btn = h('div', { class: 'select', tabIndex: 0, title: opts.title || '' },
    opts.iconName ? icon(opts.iconName, 14, 'sel-ico') : null, valEl, caret);

  const find = (v) => options.find((o) => String(o.value) === String(v));
  const labelOf = (v) => {
    const o = find(v);
    return o ? o.label : (opts.placeholder || v || '未设置');
  };

  function refresh() {
    const o = find(value);
    valEl.textContent = o ? o.label : (opts.placeholder || '请选择');
    valEl.classList.toggle('sel-ph', !o);
  }

  function closePop() {
    if (!pop) return;
    pop.remove();
    pop = null;
    btn.classList.remove('open');
    if (popCleanup) { popCleanup(); popCleanup = null; }
  }

  function openPop() {
    if (activeSelectClose && activeSelectClose !== closePop) activeSelectClose();
    activeSelectClose = closePop;
    btn.classList.add('open');
    const rect = btn.getBoundingClientRect();
    const searchNeeded = opts.searchable !== false && options.length > 7;
    const search = searchNeeded ? h('input', { class: 'sp-search', placeholder: '搜索…' }) : null;
    const list = h('div', { class: 'sp-list' });
    let filtered = options.slice();
    let focusIdx = Math.max(0, filtered.findIndex((o) => String(o.value) === value));

    const render = () => {
      list.innerHTML = '';
      if (!filtered.length) { list.appendChild(h('div', { class: 'select-empty' }, '没有匹配的选项')); return; }
      filtered.forEach((o, i) => {
        const opt = h('div', {
          class: 'select-opt' + (String(o.value) === value ? ' selected' : '') + (i === focusIdx ? ' focus' : ''),
          onclick: (e) => { e.stopPropagation(); choose(o.value); },
          onmousemove: () => { if (focusIdx !== i) { focusIdx = i; $$('.select-opt', list).forEach((el, j) => el.classList.toggle('focus', j === i)); } }
        }, h('span', { class: 'grow' }, o.label), o.sub ? h('span', { class: 'sub' }, o.sub) : null, icon('check', 13, 'check'));
        list.appendChild(opt);
      });
    };
    render();

    pop = h('div', { class: 'select-pop', style: { minWidth: rect.width + 'px' } }, search, list);
    $('#selectRoot').appendChild(pop);
    const hgt = Math.min(330, pop.offsetHeight || 330);
    let top = rect.bottom + 6;
    if (top + hgt > window.innerHeight - 12) top = Math.max(10, rect.top - hgt - 6);
    pop.style.left = Math.min(rect.left, window.innerWidth - pop.offsetWidth - 12) + 'px';
    pop.style.top = top + 'px';

    if (search) {
      search.addEventListener('input', () => {
        const q = search.value.trim().toLowerCase();
        filtered = options.filter((o) => (o.label + ' ' + o.value + ' ' + (o.sub || '')).toLowerCase().includes(q));
        focusIdx = 0;
        render();
      });
      search.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          focusIdx = (focusIdx + (e.key === 'ArrowDown' ? 1 : -1) + filtered.length) % filtered.length;
          render();
          const el = list.querySelector('.select-opt.focus');
          if (el) el.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (filtered[focusIdx]) choose(filtered[focusIdx].value);
        }
      });
      setTimeout(() => search.focus(), 0);
    }

    const onDocDown = (e) => { if (!pop.contains(e.target) && !btn.contains(e.target)) closePop(); };
    // 选项列表自身滚动时不要关闭下拉；滚轮也只滚动选项列表，避免把底层页面一起滚走。
    const onScroll = (e) => {
      if (e && e.target && pop && (e.target === pop || pop.contains(e.target))) return;
      closePop();
    };
    const onWheel = (e) => {
      if (!pop) return;
      if (pop.contains(e.target)) {
        e.preventDefault();
        list.scrollTop += e.deltaY;
      } else {
        closePop();
      }
    };
    setTimeout(() => {
      document.addEventListener('mousedown', onDocDown, true);
      window.addEventListener('resize', onScroll);
      document.addEventListener('scroll', onScroll, true);
      window.addEventListener('wheel', onWheel, { passive: false });
    }, 0);
    popCleanup = () => {
      document.removeEventListener('mousedown', onDocDown, true);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('wheel', onWheel, { passive: false });
      activeSelectClose = null;
    };
  }

  function choose(v) {
    const changed = String(v) !== String(value);
    value = v;
    refresh();
    closePop();
    if (changed && opts.onChange) opts.onChange(v, find(v));
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (pop) closePop(); else openPop();
  });
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (pop) closePop(); else openPop(); }
    if (e.key === 'ArrowDown' && !pop) { e.preventDefault(); openPop(); }
  });

  refresh();

  return {
    el: btn,
    getValue: () => value,
    setValue: (v, silent = true) => { value = v; refresh(); if (!silent && opts.onChange) opts.onChange(v, find(v)); },
    close: closePop
  };
}

/* ---------- 菜单 ---------- */
let activeMenu = null;

function closeMenu() {
  if (!activeMenu) return;
  const a = activeMenu;
  activeMenu = null;
  if (a.cleanup) a.cleanup();
  else { a.pop.remove(); a.anchor && a.anchor.classList.remove('open'); }
}

function buildMenuItems(items, onPick) {
  const list = [];
  for (const it of items) {
    if (!it) continue;
    if (it.sep) { list.push(h('div', { class: 'mp-sep' })); continue; }
    if (it.group) { list.push(h('div', { class: 'mp-label' }, it.group)); continue; }
    const item = h('button', {
      class: 'mp-item' + (it.danger ? ' danger' : '') + (it.disabled ? ' disabled' : ''),
      disabled: it.disabled,
      onclick: () => {
        if (it.disabled) return;
        closeMenu();
        onPick(it);
      }
    },
      it.icon ? icon(it.icon, 15) : h('span', { style: { width: '15px' } }),
      h('span', { class: 'grow', style: { textAlign: 'left' } }, it.label),
      it.kbd ? h('span', { class: 'kbd' }, it.kbd) : null,
      it.hint ? h('span', { class: 'badge' }, it.hint) : null
    );
    item.dataset.index = list.length;
    list.push(item);
  }
  return list;
}

function openMenu(anchor, items, opts = {}) {
  closeMenu();
  const onPick = opts.onPick || ((it) => { if (it.action) it.action(); });
  const elements = buildMenuItems(items, onPick);
  const pop = h('div', { class: 'menu-pop' }, elements);
  $('#menuRoot').appendChild(pop);
  const rect = anchor.getBoundingClientRect();
  const width = pop.offsetWidth;
  let left = opts.align === 'right' ? rect.right - width : rect.left;
  left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
  let top = rect.bottom + 6;
  if (top + pop.offsetHeight > window.innerHeight - 8) top = Math.max(8, rect.top - pop.offsetHeight - 6);
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
  anchor.classList.add('open');

  activeMenu = { pop, anchor };

  let idx = -1;
  const focusables = $$('.mp-item:not([disabled])', pop);
  const focus = (i) => {
    if (!focusables.length) return;
    idx = (i + focusables.length) % focusables.length;
    focusables.forEach((el, j) => el.classList.toggle('focus', j === idx));
    focusables[idx].focus({ preventScroll: true });
  };
  const onKey = (e) => {
    if (e.key === 'Escape') { closeMenu(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); focus(idx + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focus(idx - 1); }
    else if (e.key === 'Enter' && idx >= 0) { e.preventDefault(); focusables[idx].click(); }
  };
  const onDown = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target)) closeMenu(); };
  const onScroll = () => closeMenu();
  setTimeout(() => {
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('mousedown', onDown, true);
    document.addEventListener('scroll', onScroll, true);
  }, 0);

  const cleanup = () => {
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('mousedown', onDown, true);
    document.removeEventListener('scroll', onScroll, true);
    pop.remove();
    anchor.classList.remove('open');
    activeMenu = null;
  };
  activeMenu.cleanup = cleanup;
  return pop;
}

function openContextMenu(x, y, items, onPick) {
  const elements = buildMenuItems(items, (it) => {
    if (onPick) onPick(it); else if (it.action) it.action();
    ctxClose();
  });
  const pop = h('div', { class: 'ctx' }, elements);
  $('#ctxRoot').appendChild(pop);
  const w = pop.offsetWidth, hgt = pop.offsetHeight;
  pop.style.left = Math.max(6, Math.min(x, window.innerWidth - w - 6)) + 'px';
  pop.style.top = Math.max(6, Math.min(y, window.innerHeight - hgt - 6)) + 'px';

  const ctxClose = () => {
    pop.remove();
    document.removeEventListener('mousedown', onDown, true);
    document.removeEventListener('keydown', onEsc, true);
    document.removeEventListener('scroll', ctxClose, true);
  };
  const onDown = (e) => { if (!pop.contains(e.target)) ctxClose(); };
  const onEsc = (e) => { if (e.key === 'Escape') ctxClose(); };
  setTimeout(() => {
    document.addEventListener('mousedown', onDown, true);
    document.addEventListener('keydown', onEsc, true);
    document.addEventListener('scroll', ctxClose, true);
  }, 0);
}

/* ---------- 工具提示 ---------- */
let tipEl = null, tipTimer = null;
function bindTooltips() {
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    if (!el) return;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => showTip(el), 420);
  });
  document.addEventListener('mouseout', (e) => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    if (!el) return;
    clearTimeout(tipTimer);
    hideTip();
  });
  document.addEventListener('mousedown', hideTip, true);
  document.addEventListener('scroll', hideTip, true);
  function showTip(el) {
    hideTip();
    const text = el.dataset.tip;
    if (!text) return;
    tipEl = h('div', { class: 'tip' }, text);
    $('#tipRoot').appendChild(tipEl);
    const r = el.getBoundingClientRect();
    const w = tipEl.offsetWidth, hh = tipEl.offsetHeight;
    let left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8));
    let top = r.top - hh - 8;
    if (top < 8) top = r.bottom + 8;
    tipEl.style.left = left + 'px';
    tipEl.style.top = top + 'px';
  }
}
function hideTip() {
  if (tipEl) { tipEl.remove(); tipEl = null; }
}
function tip(text) { return { 'data-tip': text }; }

/* ---------- 文件选择器 ---------- */
async function openFilePicker(opts = {}) {
  const mode = opts.mode || 'file'; // file | folder | save
  const exts = (opts.extensions || []).map((x) => String(x).toLowerCase().replace(/^\./, ''));
  const defaults = (typeof state !== 'undefined' && state.fsDefaults) ? state.fsDefaults : {};
  let cwd = opts.startPath || defaults.desktop || '';
  let data = null;
  let selected = null;
  let filterText = '';
  let fileName = opts.defaultName || '';

  const crumbs = h('div', { class: 'picker-crumbs' });
  const upBtn = h('button', { class: 'icon-btn soft', title: '上一级', onclick: () => { if (data && data.parent !== undefined) navigate(data.isRoot ? '' : data.parent); } }, icon('arrow-left', 15));
  const refreshBtn = h('button', { class: 'icon-btn soft', title: '刷新', onclick: () => navigate(cwd) }, icon('refresh', 15));
  const filterInput = h('input', { class: 'input', placeholder: '按名称过滤…', oninput: (e) => { filterText = e.target.value.toLowerCase(); renderRows(); } });
  const newFolderBtn = mode !== 'file' ? h('button', { class: 'btn soft sm', onclick: newFolder }, icon('folder-plus', 13), '新建文件夹') : null;
  const rows = h('div', { class: 'picker-rows' });
  const pathLabel = h('span', { class: 'pf-path' });
  const addressInput = h('input', {
    class: 'input has-btn picker-address-input', placeholder: '输入或粘贴路径后按回车，例如 D:\\我的项目\\App.exe',
    spellcheck: 'false', onfocus: (e) => e.target.select()
  });
  const goBtn = h('button', {
    class: 'in-btn', type: 'button', title: '打开此路径', onclick: () => goPath()
  }, icon('arrow-right', 14));
  const addressWrap = h('div', { class: 'input-wrap picker-address' }, addressInput, goBtn);
  const nameInput = mode === 'save' ? h('input', { class: 'input picker-name', placeholder: '文件名.zip / .exe', value: fileName, oninput: (e) => { fileName = e.target.value; updateConfirm(); } }) : null;
  const cancelBtn = h('button', { class: 'btn ghost', onclick: () => { finish(null); api.close(); } }, '取消');
  const confirmBtn = h('button', { class: 'btn primary', onclick: () => confirm() }, mode === 'save' ? '保存' : (mode === 'folder' ? '选择此文件夹' : '选择'));
  const side = h('div', { class: 'picker-side' });

  let api = null;
  let done = false;
  let resolvePromise = () => {};
  const finish = (v) => { if (done) return; done = true; resolvePromise(v); };

  const content = h('div', { class: 'picker' },
    h('div', { class: 'picker-top' }, upBtn, refreshBtn, addressWrap),
    h('div', { class: 'picker-crumb-line' }, crumbs),
    h('div', { class: 'picker-main' }, side,
      h('div', { class: 'picker-list' },
        h('div', { class: 'picker-filter' }, filterInput, newFolderBtn),
        rows
      )
    )
  );

  const footer = h('div', { class: 'picker-foot' }, pathLabel, nameInput, cancelBtn, confirmBtn);

  function updateConfirm() {
    let ok = false;
    if (mode === 'file') ok = !!selected;
    else if (mode === 'folder') ok = true;
    else ok = fileName.trim().length > 0;
    confirmBtn.disabled = !ok;
  }

  function confirm() {
    if (mode === 'file') {
      if (!selected) return;
      finish(selected);
      api.close();
    } else if (mode === 'folder') {
      const target = selected || cwd;
      finish(target);
      api.close();
    } else {
      const name = fileName.trim();
      if (!name) return;
      finish(joinPath(cwd, name));
      api.close();
    }
  }

  function normalizeInputPath(raw) {
    let p = String(raw || '').trim();
    if ((p.startsWith('"') && p.endsWith('"')) || (p.startsWith('“') && p.endsWith('”'))) p = p.slice(1, -1).trim();
    if (p.startsWith('file:///')) p = decodeURIComponent(p.slice(8)).replace(/\//g, '\\');
    if (!p) return '';
    const abs = /^[a-zA-Z]:[\\/]/.test(p) || /^\\\\/.test(p);
    return abs ? p : joinPath(cwd, p);
  }

  async function goPath() {
    const raw = addressInput.value;
    if (!String(raw || '').trim()) { navigate(''); return; }
    const target = normalizeInputPath(raw);
    try {
      const stat = await bridge.call('fs.stat', { path: target });
      if (!stat || !stat.exists) {
        toast('路径不存在', target, 'warn');
        return;
      }
      if (stat.isDir) {
        await navigate(stat.path);
        return;
      }
      if (mode === 'folder') {
        await navigate(dirName(stat.path));
        toast('这是文件路径', '已定位到文件所在目录：' + stat.name, 'info');
        return;
      }
      const parent = dirName(stat.path);
      await navigate(parent);
      selected = stat.path;
      renderRows();
      updatePathLabel();
      updateConfirm();
      if (mode === 'save' && nameInput) nameInput.value = stat.name;
      toast('已定位文件', stat.path, 'info');
    } catch (e) {
      toast('无法打开此路径', e.message, 'error');
    }
  }

  addressInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); goPath(); }
    if (e.key === 'Escape') { e.stopPropagation(); }
  });

  function renderCrumbs() {
    crumbs.innerHTML = '';
    if (!data) return;
    if (data.isRoot) {
      crumbs.appendChild(h('span', { class: 'crumb' }, '此电脑'));
      return;
    }
    const p = String(cwd || '');
    const parts = p.split(/[\\/]/).filter(Boolean);
    let acc = '';
    parts.forEach((seg, i) => {
      if (i === 0 && /^[a-zA-Z]:$/.test(seg)) acc = seg; else acc = acc ? joinPath(acc, seg) : seg;
      if (i) crumbs.appendChild(h('span', { class: 'crumb-sep' }, '›'));
      crumbs.appendChild(h('button', { class: 'crumb', onclick: () => navigate(acc) }, seg));
    });
  }

  function renderSide() {
    side.innerHTML = '';
    const groups = [
      { title: '常用位置', items: [
        { name: '桌面', icon: 'monitor', path: defaults.desktop },
        { name: '下载', icon: 'download', path: defaults.downloads },
        { name: '文档', icon: 'file-text', path: defaults.documents },
        { name: '图片', icon: 'image', path: defaults.pictures },
        { name: '音乐', icon: 'music', path: defaults.music },
        { name: '视频', icon: 'video', path: defaults.videos }
      ] },
      { title: 'InnoStudio', items: [
        { name: '输出目录', icon: 'box', path: defaults.output },
        { name: '项目目录', icon: 'folder', path: defaults.projects },
        { name: '数据目录', icon: 'database', path: defaults.data }
      ] }
    ];
    for (const g of groups) {
      side.appendChild(h('div', { class: 'ps-title' }, g.title));
      for (const it of g.items) {
        if (!it.path) continue;
        side.appendChild(h('button', { class: 'ps-item', onclick: () => navigate(it.path) }, icon(it.icon, 14), h('span', { class: 'grow', style: { textAlign: 'left' } }, it.name)));
      }
    }
    side.appendChild(h('div', { class: 'ps-title' }, '磁盘'));
    side.appendChild(h('button', { class: 'ps-item', onclick: () => navigate('') }, icon('database', 14), '此电脑'));
  }

  function renderRows() {
    rows.innerHTML = '';
    if (!data) return;
    let items = [];
    for (const d of data.dirs || []) {
      items.push({ ...d, isDir: true });
    }
    if (mode !== 'folder') {
      for (const f of data.files || []) {
        if (exts.length && !exts.includes((f.ext || '').toLowerCase())) continue;
        items.push({ ...f, isDir: false });
      }
    }
    const q = filterText.trim();
    if (q) items = items.filter((x) => x.name.toLowerCase().includes(q));
    if (!items.length) {
      rows.appendChild(h('div', { class: 'empty', style: { padding: '40px 10px' } }, icon('folder-open', 22), h('b', {}, '这里是空的'),
        mode === 'file' && exts.length ? h('p', {}, '没有匹配的文件类型') : null));
      return;
    }
    // 文件夹优先
    items.sort((a, b) => (b.isDir - a.isDir) || a.name.localeCompare(b.name, 'zh-CN'));
    for (const it of items) {
      const isSel = selected === it.path;
      const row = h('div', {
        class: 'picker-row' + (isSel ? ' sel' : ''),
        title: it.path,
        onclick: () => {
          if (it.isDir) {
            selected = it.path;
            $$('.picker-row', rows).forEach((r) => r.classList.toggle('sel', r === row));
          } else {
            selected = it.path;
            $$('.picker-row', rows).forEach((r) => r.classList.toggle('sel', r === row));
          }
          updatePathLabel();
          updateConfirm();
        },
        ondblclick: () => {
          if (it.isDir) navigate(it.path);
          else { selected = it.path; finish(it.path); api.close(); }
        }
      },
        icon(it.isDir ? 'folder' : 'file', 15),
        h('span', { class: 'pid-name' }, it.name),
        h('span', { class: 'pid-meta' }, it.isDir ? '' : fmtBytes(it.size)),
        h('span', { class: 'pid-meta' }, it.modified || '')
      );
      rows.appendChild(row);
    }
  }

  function updatePathLabel() {
    const p = selected || cwd;
    pathLabel.textContent = p || '此电脑';
    pathLabel.title = p || '';
    addressInput.value = p || '';
  }

  async function navigate(path) {
    rows.innerHTML = '<div class="picker-loading"><div class="spinner"></div><span>正在读取…</span></div>';
    try {
      const d = await bridge.call('fs.list', { path: path || '' });
      data = d;
      cwd = d.path || '';
      selected = null;
      addressInput.value = cwd;
      addressInput.title = cwd || '此电脑';
      renderCrumbs();
      renderRows();
      updatePathLabel();
      updateConfirm();
      if (mode === 'save' && nameInput) nameInput.focus();
    } catch (e) {
      toast('无法打开文件夹', e.message, 'error');
      if (cwd) navigate(defaults.desktop || '');
    }
  }

  async function newFolder() {
    const name = await promptDialog({ title: '新建文件夹', label: '文件夹名称', placeholder: '例如：安装包输出', confirmText: '创建' });
    if (!name) return;
    try {
      await bridge.call('fs.mkdir', { path: joinPath(cwd, name) });
      toast('已创建文件夹', joinPath(cwd, name));
      navigate(cwd);
    } catch (e) { toast('创建失败', e.message, 'error'); }
  }

  const promise = new Promise((res) => { resolvePromise = res; });
  renderSide();
  api = openModal({
    title: opts.title || (mode === 'folder' ? '选择文件夹' : mode === 'save' ? '保存文件' : '选择文件'),
    subtitle: opts.subtitle || (mode === 'file' && exts.length ? '仅显示：' + exts.map((x) => '.' + x).join('、') : '双击文件夹进入，双击文件直接选择'),
    iconName: mode === 'folder' ? 'folder-open' : 'folder',
    size: 'lg', content, footer, dismissable: true,
    onClose: () => resolve(null)
  });
  footer.classList.add('picker-foot');
  await navigate(cwd || defaults.desktop || '');
  return promise;
}
