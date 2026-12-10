/* ---------------- 远程更新 ---------------- */
const PROJECT_REPO_URL = 'https://github.com/uaoan/InnoStudio';
const UPDATE_FEED_URL = 'https://raw.githubusercontent.com/uaoan/InnoStudio/main/json/update_info.json';
let updateChecked = false;

/** 比较版本号：返回 >0 表示 a 比 b 新，0 相等，<0 更旧。 */
function compareVersion(a, b) {
  const norm = (v) => String(v || '').replace(/^v/i, '').split(/[.+\-_\s]/).map((x) => parseInt(x, 10) || 0);
  const x = norm(a), y = norm(b);
  const len = Math.max(x.length, y.length, 3);
  for (let i = 0; i < len; i++) {
    const l = x[i] || 0, r = y[i] || 0;
    if (l !== r) return l - r;
  }
  return 0;
}

function currentAppVersion() {
  return (state.info && state.info.version) || '1.0.0';
}

/** 把纯文本里的 URL 拆成可点击链接。 */
function linkifyText(text) {
  const frag = document.createDocumentFragment();
  const src = String(text || '');
  const re = /(https?:\/\/[^\s<>"'）)】]+)/g;
  let last = 0, m;
  const makeLink = (url) => h('a', {
    class: 'update-link', href: 'javascript:void(0)', title: url,
    onclick: (e) => { e.preventDefault(); e.stopPropagation(); openExternal(url); }
  }, url);
  while ((m = re.exec(src))) {
    if (m.index > last) frag.appendChild(document.createTextNode(src.slice(last, m.index)));
    frag.appendChild(makeLink(m[1]));
    last = m.index + m[1].length;
  }
  if (last < src.length) frag.appendChild(document.createTextNode(src.slice(last)));
  return frag;
}

function openExternal(url) {
  if (!url) return;
  bridge.call('shell.openUrl', { url }).catch((e) => toast('无法打开链接', e.message, 'error'));
}

async function checkUpdate(manual) {
  let data;
  try {
    data = await bridge.call('update.check', { url: UPDATE_FEED_URL });
  } catch (e) {
    if (manual) toast('检查更新失败', e.message || '网络不可用', 'error', 5000);
    return null;
  }
  if (!data || !data.ok) {
    if (manual) toast('检查更新失败', (data && data.error) || '无法获取更新信息', 'error', 5000);
    return null;
  }
  updateChecked = true;
  const latest = String(data.version || '').trim();
  if (!latest) {
    if (manual) toast('更新信息不完整', '远程文件里没有版本号', 'warn');
    return null;
  }
  if (compareVersion(latest, currentAppVersion()) <= 0) {
    if (manual) toast('已经是最新版本', '当前 ' + currentAppVersion() + '，远程 ' + latest, 'success');
    return null;
  }
  showUpdateDialog(data);
  return data;
}

function showUpdateDialog(data) {
  const latest = String(data.version || '').trim();
  const forced = String(data.force || '').toLowerCase() === 'true';
  const title = data.title || '发现新版本';
  const notes = data.desc || '本次更新暂无详细说明。';
  const downloadUrl = data.downloadUrl || '';

  const notesBox = h('div', { class: 'update-notes', tabIndex: 0 },
    h('div', { class: 'update-notes-text' }, linkifyText(notes)));

  const content = h('div', { class: 'update-body' },
    h('div', { class: 'update-versions' },
      h('div', { class: 'update-ver' }, h('span', {}, '当前版本'), h('b', {}, currentAppVersion())),
      h('div', { class: 'update-arrow' }, icon('chevron-right', 16)),
      h('div', { class: 'update-ver new' }, h('span', {}, '最新版本'), h('b', {}, latest))
    ),
    data.date ? h('div', { class: 'update-date' }, icon('calendar', 12), h('span', {}, '发布日期：' + data.date)) : null,
    h('div', { class: 'update-section-title' }, icon('sparkles', 13), h('span', {}, '更新内容')),
    notesBox,
    h('div', { class: 'update-hint' }, icon('info', 12),
      h('span', {}, '提示：可以用鼠标选中上方文字复制，蓝色链接可直接点击打开浏览器。')),
    downloadUrl ? h('div', { class: 'update-link-box' },
      h('span', { class: 'update-link-cap' }, '下载地址'),
      h('div', { class: 'update-link-value' }, linkifyText(downloadUrl))) : null
  );

  const copyBtn = h('button', {
    class: 'btn soft', onclick: async () => {
      const text = [title, '版本：' + latest + (data.date ? '（' + data.date + '）' : ''), '', notes, downloadUrl ? '\n下载地址：' + downloadUrl : ''].join('\n');
      const ok = await copyText(text);
      toast(ok ? '已复制更新内容' : '复制失败', ok ? '可以直接粘贴到聊天窗口或文档里。' : '请手动选中文字复制。', ok ? 'success' : 'warn');
    }
  }, icon('copy', 13), '复制内容');

  const goBtn = h('button', {
    class: 'btn primary', onclick: () => { if (downloadUrl) openExternal(downloadUrl); }
  }, icon('download', 13), downloadUrl ? '前往下载' : '前往项目主页');

  if (!downloadUrl) goBtn.onclick = () => openExternal(PROJECT_REPO_URL);

  const footer = h('div', { class: 'row update-foot' },
    h('div', { class: 'row', style: { gap: '8px' } }, copyBtn,
      h('button', { class: 'btn ghost', onclick: () => { openExternal(PROJECT_REPO_URL); } }, icon('github', 13), '开源项目')),
    h('div', { class: 'row', style: { gap: '8px' } },
      h('button', { class: 'btn ghost', onclick: () => api.close() }, '稍后提醒'),
      goBtn)
  );

  const api = openModal({
    title: forced ? '需要更新到新版本' : '发现新版本',
    subtitle: '版本 ' + latest + (data.title ? ' · ' + data.title : ''),
    iconName: 'download',
    size: 'md',
    content,
    bodyClass: 'selectable',
    footer
  });
  return api;
}
