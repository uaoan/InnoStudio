/* =========================================================
   InnoStudio · 指令与模板数据
   ========================================================= */

const WIZARD_STYLE_OPTIONS = [
  { value: 'modern', label: '现代 · 浅色（Modern，推荐）' },
  { value: 'modern dynamic', label: '现代 · 跟随系统深浅色' },
  { value: 'modern light', label: '现代 · 强制浅色' },
  { value: 'modern dark', label: '现代 · 深色' },
  { value: 'modern dynamic polar', label: '现代 · Polar（跟随系统）' },
  { value: 'modern light polar', label: '现代 · Polar（浅色）' },
  { value: 'modern dark polar', label: '现代 · Polar（深色）' },
  { value: 'modern dynamic slate', label: '现代 · Slate（跟随系统）' },
  { value: 'modern light slate', label: '现代 · Slate（浅色）' },
  { value: 'modern dark slate', label: '现代 · Slate（深色）' },
  { value: 'modern light windows11', label: '现代 · Windows 11（浅色）' },
  { value: 'modern dark windows11', label: '现代 · Windows 11（深色）' },
  { value: 'modern dynamic windows11', label: '现代 · Windows 11（跟随系统）' },
  { value: 'modern light zircon', label: '现代 · Zircon（浅色）' },
  { value: 'modern dark zircon', label: '现代 · Zircon（深色）' },
  { value: 'modern dynamic zircon', label: '现代 · Zircon（跟随系统）' },
  { value: 'classic', label: '经典 · 浅色（Classic）' },
  { value: 'classic light', label: '经典 · 强制浅色' },
  { value: 'classic dark', label: '经典 · 深色' },
  { value: 'classic dynamic', label: '经典 · 跟随系统' }
];

const SETUP_GROUPS = [
  {
    id: 'basic', title: '应用信息', icon: 'package', desc: '这些信息会显示在安装向导的标题、控制面板卸载列表以及安装包属性中。',
    fields: [
      { key: 'AppId', label: '应用唯一标识 AppId', type: 'appid', span: 2, help: '用于识别同一软件的后续升级安装。新建项目自动生成，发布后请勿随意修改。' },
      { key: 'AppName', label: '应用名称', required: true, ph: '例如：优幕', help: '安装向导顶部显示的程序名称。' },
      { key: 'AppVersion', label: '版本号', ph: '1.0.0', help: '纯数字与点号组成，用于版本比较和显示。' },
      { key: 'AppVerName', label: '完整版本名称', span: 2, ph: '自动生成：应用名称 + 版本号', help: '留空时 Inno Setup 自动组合为“应用名称 版本号”。' },
      { key: 'AppPublisher', label: '发布者', ph: '例如：灵机阁工作室' },
      { key: 'AppPublisherURL', label: '发布者网址', ph: 'https://example.com' },
      { key: 'AppSupportURL', label: '技术支持网址', ph: 'https://example.com/support' },
      { key: 'AppUpdatesURL', label: '更新信息网址', ph: 'https://example.com/updates' },
      { key: 'AppCopyright', label: '版权信息', span: 2, ph: 'Copyright © 2026 灵机阁. 保留所有权利。' },
      { key: 'AppContact', label: '联系信息', ph: '支持邮箱或电话' },
      { key: 'AppSupportPhone', label: '支持电话', ph: '400-000-0000' },
      { key: 'AppReadmeFile', label: '自述文件', type: 'path', kind: 'file', span: 2, help: '安装完成后可在“帮助”里打开的说明文件，通常写 {app}\\readme.txt。' },
      { key: 'AppComments', label: '备注', type: 'textarea', span: 2, ph: '显示在安装包的版本信息中，可留空。' }
    ]
  },
  {
    id: 'dirs', title: '安装目录', icon: 'folder', desc: '控制默认安装路径、开始菜单程序组以及安装目录页的行为。',
    fields: [
      { key: 'DefaultDirName', label: '默认安装目录', type: 'path', kind: 'folder', span: 2, ph: '{autopf}\\我的应用', help: '可点击右侧按钮选择文件夹，也可直接输入常量路径，如 {autopf}、{localappdata}。' },
      { key: 'DefaultGroupName', label: '开始菜单程序组', ph: '我的应用', help: '快捷方式会放在该程序组下。' },
      { key: 'DisableDirPage', label: '安装目录页', type: 'enum', def: 'auto', options: [{ value: 'auto', label: '自动（已安装时跳过）' }, { value: 'no', label: '始终显示（允许修改路径）' }, { value: 'yes', label: '始终隐藏（固定路径）' }], help: '选择“自动”时，再次安装会沿用上次目录并直接覆盖，不再让用户重新选择文件夹。' },
      { key: 'DisableProgramGroupPage', label: '隐藏程序组页', type: 'bool', def: 'auto' },
      { key: 'AllowNoIcons', label: '允许不创建快捷方式', type: 'bool', help: '勾选后，开始菜单页会出现“不创建快捷方式”选项。' },
      { key: 'AppendDefaultDirName', label: '追加默认目录名', type: 'bool', def: 'yes', help: '升级安装时保留用户上次选择的目录。' },
      { key: 'UsePreviousAppDir', label: '沿用上次安装目录', type: 'bool', def: 'yes' },
      { key: 'UsePreviousGroup', label: '沿用上次程序组', type: 'bool', def: 'yes' },
      { key: 'CreateAppDir', label: '创建应用目录', type: 'bool', def: 'yes', help: '关闭后安装程序不会自动创建 {app} 目录。' },
      { key: 'DirExistsWarning', label: '目录存在提示', type: 'enum', def: 'auto', options: [{ value: 'auto', label: '自动' }, { value: 'yes', label: '显示提示' }, { value: 'no', label: '不提示' }] },
      { key: 'EnableDirDoesntExistWarning', label: '目录不存在提示', type: 'bool' },
      { key: 'AllowRootDirectory', label: '允许安装到根目录', type: 'bool' },
      { key: 'AllowNetworkDrive', label: '允许安装到网络驱动器', type: 'bool' },
      { key: 'AllowUNCPath', label: '允许 UNC 路径', type: 'bool' },
      { key: 'CreateUninstallRegKey', label: '写入卸载注册表', type: 'enum', def: 'yes', options: [{ value: 'yes', label: '写入' }, { value: 'no', label: '不写入' }] },
      { key: 'Uninstallable', label: '允许卸载', type: 'bool', def: 'yes' }
    ]
  },
  {
    id: 'wizard', title: '安装向导界面', icon: 'monitor', desc: '调整安装向导的外观、显示哪些页面，以及许可协议和附加信息。',
    fields: [
      { key: 'WizardStyle', label: '向导风格', type: 'enum', def: 'modern', options: WIZARD_STYLE_OPTIONS, help: '包含 Inno Setup 6.7 可用的全部向导外观：现代/经典、浅色/深色/跟随系统，以及 Polar、Slate、Windows 11、Zircon 主题。' },
      { key: 'WizardResizable', label: '窗口可调整大小', type: 'bool' },
      { key: 'WizardSizePercent', label: '窗口尺寸百分比', type: 'number', ph: '100', help: '例如 120 表示放大到 120%。' },
      { key: 'WizardImageFile', label: '欢迎/完成页大图', type: 'path', kind: 'image', span: 2, help: 'BMP/PNG，建议 164×314 或更高。' },
      { key: 'WizardSmallImageFile', label: '右上角小图', type: 'path', kind: 'image', span: 2, help: '建议 55×55 或更高。' },
      { key: 'WizardImageStretch', label: '拉伸图片填满区域', type: 'bool', def: 'yes' },
      { key: 'WizardBackColor', label: '向导背景色', type: 'color', ph: '#0F1119' },
      { key: 'DisableWelcomePage', label: '隐藏欢迎页', type: 'bool' },
      { key: 'DisableReadyPage', label: '隐藏准备安装页', type: 'bool' },
      { key: 'DisableFinishedPage', label: '隐藏完成页', type: 'bool' },
      { key: 'DisableReadyMemo', label: '隐藏准备页摘要', type: 'bool' },
      { key: 'DisableStartupPrompt', label: '隐藏启动提示', type: 'bool' },
      { key: 'ShowLanguageDialog', label: '语言选择对话框', type: 'enum', def: 'auto', options: [{ value: 'auto', label: '自动' }, { value: 'yes', label: '始终显示' }, { value: 'no', label: '不显示' }] },
      { key: 'AllowCancelDuringInstall', label: '安装中允许取消', type: 'bool', def: 'yes' },
      { key: 'WindowVisible', label: '显示安装窗口', type: 'bool', def: 'yes' },
      { key: 'WindowStartMaximized', label: '启动时最大化', type: 'bool' },
      { key: 'UserInfoPage', label: '显示用户信息页', type: 'bool', help: '要求填写用户名、公司、序列号。' },
      { key: 'LicenseFile', label: '许可协议文件', type: 'path', kind: 'file', span: 2, help: '支持 .txt / .rtf；设置后安装向导会出现许可协议页。' },
      { key: 'InfoBeforeFile', label: '安装前说明文件', type: 'path', kind: 'file', span: 2 },
      { key: 'InfoAfterFile', label: '安装后说明文件', type: 'path', kind: 'file', span: 2 },
      { key: 'SetupIconFile', label: '安装包图标', type: 'path', kind: 'icon', span: 2, help: '同时决定安装程序、卸载程序和安装包的图标。' }
    ]
  },
  {
    id: 'system', title: '权限与系统', icon: 'shield', desc: '权限级别、支持的架构、系统版本要求，以及安装时的进程处理。',
    fields: [
      { key: 'PrivilegesRequired', label: '所需权限', type: 'enum', def: 'admin', options: [{ value: 'admin', label: '管理员（可为所有用户安装）' }, { value: 'lowest', label: '当前用户（无需提权）' }, { value: 'poweruser', label: '高级用户（已弃用）' }] },
      { key: 'PrivilegesRequiredOverridesAllowed', label: '允许覆盖权限', ph: 'dialog commandline', help: '可填 dialog、commandline 或两者组合，允许用户/命令行切换安装范围。' },
      { key: 'ArchitecturesAllowed', label: '允许的系统架构', ph: 'x64compatible', help: '可填 x86compatible、x64compatible、arm64 等，空格分隔表示多个。' },
      { key: 'ArchitecturesInstallIn64BitMode', label: '以 64 位模式安装', ph: 'x64compatible', help: '填写后，在 64 位系统上使用 64 位安装模式（注册表/文件系统重定向）。' },
      { key: 'MinVersion', label: '最低系统版本', ph: '10.0', help: '例如 6.1 表示 Windows 7，10.0 表示 Windows 10。' },
      { key: 'OnlyBelowVersion', label: '最高系统版本', ph: '10.0.9999', help: '一般留空。' },
      { key: 'ChangesAssociations', label: '更改文件关联', type: 'bool', help: '安装后通知资源管理器刷新文件关联。' },
      { key: 'ChangesEnvironment', label: '修改环境变量', type: 'bool', help: '安装后广播环境变量变更。' },
      { key: 'CloseApplications', label: '关闭占用中的程序', type: 'enum', def: 'yes', options: [{ value: 'yes', label: '是' }, { value: 'no', label: '否' }, { value: 'auto', label: '自动' }] },
      { key: 'CloseApplicationsFilter', label: '需关闭的程序过滤', span: 2, ph: '*.exe,*.dll' },
      { key: 'RestartApplications', label: '安装后重启程序', type: 'bool' },
      { key: 'AppMutex', label: '应用互斥体', span: 2, ph: 'MyAppMutex', help: '安装时检测程序是否正在运行，例如 MyAppSingleInstance。' },
      { key: 'SetupMutex', label: '安装互斥体', span: 2, ph: 'MySetupMutex' },
      { key: 'Password', label: '安装密码', type: 'password', help: '设置后安装时需要输入密码。' },
      { key: 'Encryption', label: '加密方式', type: 'enum', options: [{ value: '', label: '不加密' }, { value: 'aes', label: 'AES 加密' }] },
      { key: 'RedirectionGuard', label: '重定向防护', type: 'bool' },
      { key: 'ASLRCompatible', label: 'ASLR 兼容', type: 'bool' },
      { key: 'DEPCompatible', label: 'DEP 兼容', type: 'bool' }
    ]
  },
  {
    id: 'output', title: '压缩与输出', icon: 'box', desc: '编译产物的存放位置、文件名与压缩方式。输出为简体中文单文件安装包。',
    fields: [
      { key: 'OutputDir', label: '输出目录', type: 'path', kind: 'folder', span: 2, ph: '留空使用偏好设置中的默认输出目录', help: '生成的安装包 EXE 会保存在这里。' },
      { key: 'OutputBaseFilename', label: '输出文件名', ph: '我的应用_安装包', help: '不需要写 .exe，编译后自动生成 文件名.exe。' },
      { key: 'Compression', label: '压缩算法', type: 'enum', def: 'lzma2/ultra64', options: [
        { value: 'none', label: '不压缩（最快）' }, { value: 'zip', label: 'zip' }, { value: 'bzip', label: 'bzip' },
        { value: 'lzma/fast', label: 'lzma · 快速' }, { value: 'lzma/normal', label: 'lzma · 标准' },
        { value: 'lzma/max', label: 'lzma · 最大' }, { value: 'lzma/ultra64', label: 'lzma · 极致 64' },
        { value: 'lzma2/fast', label: 'lzma2 · 快速' }, { value: 'lzma2/normal', label: 'lzma2 · 标准' },
        { value: 'lzma2/max', label: 'lzma2 · 最大' }, { value: 'lzma2/ultra64', label: 'lzma2 · 极致 64（推荐）' }
      ] },
      { key: 'CompressionThreads', label: '压缩线程数', type: 'number', ph: '自动', help: '留空自动使用所有核心。' },
      { key: 'SolidCompression', label: '固实压缩', type: 'bool', def: 'yes', help: '体积更小，但压缩更慢。' },
      { key: 'DiskSpanning', label: '分卷压缩', type: 'bool', help: '生成多卷安装包（用于光盘或大文件分发）。' },
      { key: 'DiskSliceSize', label: '分卷大小（字节）', type: 'number', ph: '例如 1000000000' },
      { key: 'SlicesPerDisk', label: '每盘分卷数', type: 'number' },
      { key: 'TimeStampsInUTC', label: '时间戳使用 UTC', type: 'bool' },
      { key: 'TimeStampRounding', label: '时间戳取整（秒）', type: 'number', ph: '2' }
    ]
  },
  {
    id: 'uninstall', title: '卸载信息', icon: 'trash', desc: '控制“应用和功能”中的显示名称、图标，以及卸载日志行为。',
    fields: [
      { key: 'UninstallDisplayName', label: '卸载显示名称', span: 2, ph: '我的应用' },
      { key: 'UninstallDisplayIcon', label: '卸载显示图标', span: 2, ph: '{app}\\我的应用.exe', help: '通常是主程序路径，也支持 {app} 常量。' },
      { key: 'UninstallDisplaySize', label: '显示占用大小（字节）', type: 'number' },
      { key: 'UninstallFilesDir', label: '卸载文件目录', ph: '{app}' },
      { key: 'UninstallLogMode', label: '卸载日志模式', type: 'enum', def: 'append', options: [{ value: 'append', label: '追加（推荐）' }, { value: 'overwrite', label: '覆盖' }, { value: 'new', label: '新建' }] },
      { key: 'UpdateUninstallLogAppName', label: '更新卸载日志应用名', type: 'bool', def: 'yes' },
      { key: 'UninstallRestartComputer', label: '卸载后重启电脑', type: 'bool' }
    ]
  },
  {
    id: 'versioninfo', title: '版本信息', icon: 'file-text', desc: '写入安装包 EXE 的属性信息，在“属性 → 详细信息”中可见。',
    fields: [
      { key: 'VersionInfoCompany', label: '公司名称', span: 2 },
      { key: 'VersionInfoDescription', label: '文件说明', span: 2, ph: '我的应用 安装程序' },
      { key: 'VersionInfoCopyright', label: '版权', span: 2 },
      { key: 'VersionInfoVersion', label: '文件版本', ph: '1.0.0.0', help: '必须是四段数字。' },
      { key: 'VersionInfoProductVersion', label: '产品版本', ph: '1.0.0' },
      { key: 'VersionInfoProductName', label: '产品名称', span: 2 },
      { key: 'VersionInfoProductTextVersion', label: '产品版本（文本）', span: 2 },
      { key: 'VersionInfoTextVersion', label: '文件版本（文本）' },
      { key: 'VersionInfoOriginalFileName', label: '原始文件名', ph: 'Setup.exe' }
    ]
  },
  {
    id: 'sign', title: '数字签名', icon: 'key', desc: '使用 Sign Tool 对安装包与卸载程序进行代码签名（需自行安装签名工具）。',
    fields: [
      { key: 'SignTool', label: '签名工具名称', span: 2, ph: 'mysigntool', help: '需在 Inno Setup 编译器目录的 SignTools 中配置对应命令。' },
      { key: 'SignedUninstaller', label: '签名卸载程序', type: 'bool', help: '开启后卸载程序 unins000.exe 也会被签名。' },
      { key: 'SignedUninstallerDir', label: '已签名卸载程序目录', type: 'path', kind: 'folder', span: 2 },
      { key: 'SignToolRetryCount', label: '签名重试次数', type: 'number' },
      { key: 'SignToolMinimumTimeBetween', label: '签名最小间隔（毫秒）', type: 'number' },
      { key: 'SignToolRunMinimized', label: '最小化运行签名工具', type: 'bool' }
    ]
  },
  {
    id: 'misc', title: '其他选项', icon: 'sliders', desc: '磁盘空间、组件列表样式与各类警告开关。',
    fields: [
      { key: 'ExtraDiskSpaceRequired', label: '额外磁盘空间（字节）', type: 'number' },
      { key: 'ShowComponentSizes', label: '显示组件大小', type: 'bool', def: 'yes' },
      { key: 'FlatComponentsList', label: '扁平化组件列表', type: 'bool' },
      { key: 'ShowTasksTreeLines', label: '任务列表显示树线', type: 'bool' },
      { key: 'UseSetupLdr', label: '使用 Setup Loader', type: 'bool', def: 'yes' },
      { key: 'UsedUserAreasWarning', label: '用户区域警告', type: 'bool', def: 'yes' },
      { key: 'MissingMessagesWarning', label: '缺失消息警告', type: 'bool' },
      { key: 'NotRecognizedMessagesWarning', label: '未识别消息警告', type: 'bool' },
      { key: 'MissingRunOnceIdsWarning', label: '缺失 RunOnceId 警告', type: 'bool', def: 'yes' },
      { key: 'TouchDate', label: '文件日期', ph: '例如 2026-01-01' },
      { key: 'TouchTime', label: '文件时间', ph: '例如 12:00' }
    ]
  }
];

/* ------------------- 条目型段落 ------------------- */
const ENTRY_SECTIONS = {
  Files: {
    title: '文件', icon: 'file', desc: '把程序文件打包进安装包。源路径支持通配符，DestDir 一般写 {app}。',
    columns: [
      { key: 'Source', label: '源文件 / 文件夹', type: 'path', kind: 'file', span: 2, required: true, ph: 'D:\\Build\\App\\*' },
      { key: 'DestDir', label: '安装到', span: 2, ph: '{app}', help: '目标目录，通常为 {app}；子目录可写 {app}\\bin。' },
      { key: 'DestName', label: '重命名', span: 2, ph: '可留空' },
      { key: 'Excludes', label: '排除', span: 2, ph: '*.pdb,*.log' },
      { key: 'ExternalSize', label: '外部大小（字节）', type: 'number' },
      { key: 'Attribs', label: '文件属性', ph: 'readonly' },
      { key: 'Permissions', label: '权限', ph: 'users-full' },
      { key: 'Components', label: '关联组件', ph: 'main' },
      { key: 'Tasks', label: '关联任务', ph: 'desktopicon' },
      { key: 'Check', label: '安装条件函数', ph: 'CheckSomething' },
      { key: 'BeforeInstall', label: '安装前回调', ph: 'BeforeFileInstall' },
      { key: 'AfterInstall', label: '安装后回调', ph: 'AfterFileInstall' }
    ],
    flags: ['ignoreversion', 'recursesubdirs', 'createallsubdirs', 'restartreplace', 'uninsneveruninstall',
      'noregfiler', 'regserver', 'regserver32', 'regserver64', 'sharedfile', 'skipifsourcedoesntexist',
      'sortfilesbyextension', 'sortfilesbyname', 'replacesameversion', 'onlyifdestfileexists', 'onlyifdoesntexist',
      'promptifolder', 'external', 'dontcopy', 'solidbreak', 'deleteafterinstall', 'touch', 'noencryption'],
    presets: ['folder', 'file']
  },
  Icons: {
    title: '图标 / 快捷方式', icon: 'star', desc: '创建桌面、开始菜单或任意位置的快捷方式。Name 决定位置。',
    columns: [
      { key: 'Name', label: '快捷方式路径', type: 'text', span: 2, required: true, ph: '{group}\\我的应用', help: '{group} 开始菜单程序组，{userdesktop} 当前用户桌面，{commondesktop} 公共桌面。' },
      { key: 'Filename', label: '目标程序', type: 'path', kind: 'file', span: 2, ph: '{app}\\我的应用.exe' },
      { key: 'WorkingDir', label: '启动目录', ph: '{app}' },
      { key: 'IconFilename', label: '图标文件', type: 'path', kind: 'icon' },
      { key: 'Comment', label: '备注', span: 2 },
      { key: 'Parameters', label: '启动参数', span: 2 },
      { key: 'HotKey', label: '快捷键', ph: 'ctrl+alt+u' },
      { key: 'Components', label: '关联组件' },
      { key: 'Tasks', label: '关联任务', ph: 'desktopicon' },
      { key: 'Languages', label: '关联语言' },
      { key: 'Check', label: '安装条件函数' },
      { key: 'BeforeInstall', label: '安装前回调' },
      { key: 'AfterInstall', label: '安装后回调' }
    ],
    flags: ['useapppaths', 'closeonexit', 'dontcloseonexit', 'runminimized', 'runmaximized',
      'uninsneveruninstall', 'createonlyiffileexists', 'excludefromshowinnewinstall', 'preventpinning'],
    presets: ['desktop', 'startmenu', 'uninstall']
  },
  Registry: {
    title: '注册表', icon: 'database', desc: '写入注册表项，用于文件关联、开机启动、试用信息等。',
    columns: [
      { key: 'Root', label: '根键', type: 'enum', required: true, options: [
        { value: 'HKLM', label: 'HKLM（自动 32/64）' }, { value: 'HKCU', label: 'HKCU（自动 32/64）' },
        { value: 'HKCR', label: 'HKCR（自动 32/64）' }, { value: 'HKLM32', label: 'HKLM 32 位' },
        { value: 'HKLM64', label: 'HKLM 64 位' }, { value: 'HKCU32', label: 'HKCU 32 位' },
        { value: 'HKCU64', label: 'HKCU 64 位' }, { value: 'HKCR32', label: 'HKCR 32 位' }, { value: 'HKCR64', label: 'HKCR 64 位' }
      ] },
      { key: 'Subkey', label: '子键路径', span: 2, required: true, ph: 'Software\\MyApp' },
      { key: 'ValueType', label: '值类型', type: 'enum', def: 'string', options: [
        { value: 'none', label: '无（仅创建键）' }, { value: 'string', label: '字符串' }, { value: 'expandsz', label: '可扩展字符串' },
        { value: 'multisz', label: '多行字符串' }, { value: 'dword', label: 'DWORD（32 位）' }, { value: 'qword', label: 'QWORD（64 位）' },
        { value: 'binary', label: '二进制' }
      ] },
      { key: 'ValueName', label: '值名称', ph: '留空为默认值' },
      { key: 'ValueData', label: '值数据', span: 2, ph: '数据或 {app}\\app.exe' },
      { key: 'ValueIndex', label: '值索引', type: 'number' },
      { key: 'Permissions', label: '权限', span: 2, ph: 'users-read' },
      { key: 'Components', label: '关联组件' },
      { key: 'Tasks', label: '关联任务' },
      { key: 'Languages', label: '关联语言' },
      { key: 'Check', label: '安装条件函数' },
      { key: 'BeforeInstall', label: '安装前回调' },
      { key: 'AfterInstall', label: '安装后回调' }
    ],
    flags: ['uninsdeletekey', 'uninsdeletekeyifempty', 'uninsdeletevalue', 'deletekey', 'deletevalue',
      'createvalueifdoesntexist', 'dontcreatekey', 'noerror', 'preservestring'],
    presets: []
  },
  Run: {
    title: '安装后运行', icon: 'play', desc: '安装完成后运行程序、注册服务或执行脚本。',
    columns: [
      { key: 'Filename', label: '程序 / 命令', type: 'path', kind: 'file', span: 2, required: true, ph: '{app}\\我的应用.exe' },
      { key: 'Parameters', label: '参数', span: 2, ph: '--first-run' },
      { key: 'WorkingDir', label: '工作目录', ph: '{app}' },
      { key: 'Description', label: '描述', span: 2, ph: '运行我的应用' },
      { key: 'StatusMsg', label: '状态提示', span: 2 },
      { key: 'RunOnceId', label: '唯一标识', help: '升级安装时避免重复执行。' },
      { key: 'Verb', label: '动词', ph: 'open' },
      { key: 'Components', label: '关联组件' },
      { key: 'Tasks', label: '关联任务', ph: 'desktopicon' },
      { key: 'Languages', label: '关联语言' },
      { key: 'Check', label: '运行条件函数' },
      { key: 'BeforeInstall', label: '安装前回调' },
      { key: 'AfterInstall', label: '安装后回调' }
    ],
    flags: ['runhidden', 'runminimized', 'runmaximized', 'runascurrentuser', 'shellexec', 'waituntilterminated',
      'waituntilidle', 'postinstall', 'skipifdoesntexist', 'skipifsilent', 'skipifsilentuninstall', 'dontlog', 'logoutput', '32bit', '64bit'],
    presets: []
  },
  UninstallRun: {
    title: '卸载时运行', icon: 'trash', desc: '卸载过程中执行的命令，例如清理服务、结束进程。',
    columns: [
      { key: 'Filename', label: '程序 / 命令', type: 'path', kind: 'file', span: 2, required: true, ph: '{app}\\uninstall_helper.exe' },
      { key: 'Parameters', label: '参数', span: 2 },
      { key: 'WorkingDir', label: '工作目录', ph: '{app}' },
      { key: 'RunOnceId', label: '唯一标识' },
      { key: 'Components', label: '关联组件' },
      { key: 'Tasks', label: '关联任务' },
      { key: 'Languages', label: '关联语言' },
      { key: 'Check', label: '运行条件函数' },
      { key: 'BeforeInstall', label: '安装前回调' },
      { key: 'AfterInstall', label: '安装后回调' }
    ],
    flags: ['runhidden', 'runminimized', 'runmaximized', 'waituntilterminated', 'waituntilidle', 'skipifdoesntexist', 'dontlog', 'logoutput', '32bit', '64bit'],
    presets: []
  },
  Dirs: {
    title: '目录', icon: 'folder', desc: '创建空目录或设置目录权限。',
    columns: [
      { key: 'Name', label: '目录路径', span: 2, required: true, ph: '{app}\\data' },
      { key: 'Attribs', label: '属性', ph: 'readonly' },
      { key: 'Permissions', label: '权限', ph: 'users-full' },
      { key: 'Components', label: '关联组件' },
      { key: 'Tasks', label: '关联任务' },
      { key: 'Languages', label: '关联语言' },
      { key: 'Check', label: '创建条件函数' },
      { key: 'BeforeInstall', label: '安装前回调' },
      { key: 'AfterInstall', label: '安装后回调' }
    ],
    flags: ['uninsneveruninstall', 'uninsalwaysuninstall', 'uninsremovereadonly', 'uninsdeletecontents'],
    presets: []
  },
  INI: {
    title: 'INI 文件', icon: 'file-code', desc: '向 INI 文件写入键值，适合保存默认配置。',
    columns: [
      { key: 'Filename', label: 'INI 文件', type: 'path', kind: 'file', span: 2, required: true, ph: '{app}\\config.ini' },
      { key: 'Section', label: '节', ph: 'General' },
      { key: 'Key', label: '键', ph: 'Language' },
      { key: 'String', label: '值', span: 2, ph: 'zh-CN' },
      { key: 'Components', label: '关联组件' },
      { key: 'Tasks', label: '关联任务' },
      { key: 'Languages', label: '关联语言' },
      { key: 'Check', label: '写入条件函数' },
      { key: 'BeforeInstall', label: '安装前回调' },
      { key: 'AfterInstall', label: '安装后回调' }
    ],
    flags: ['uninsdeletevalue', 'uninsdeletesection', 'uninsdeletesectionifempty', 'createkeyifdoesntexist', 'uninsdeleteentry'],
    presets: []
  },
  Types: {
    title: '安装类型', icon: 'layers', desc: '让用户在“典型 / 完全 / 自定义”之间选择。',
    columns: [
      { key: 'Name', label: '标识', required: true, ph: 'full' },
      { key: 'Description', label: '显示名称', span: 2, ph: '完全安装' },
      { key: 'Languages', label: '关联语言' },
      { key: 'Check', label: '条件函数' }
    ],
    flags: ['iscustom'],
    presets: ['templates']
  },
  Components: {
    title: '组件', icon: 'grid', desc: '把文件、注册表等条目分组，让用户选择安装哪些组件。',
    columns: [
      { key: 'Name', label: '组件标识', required: true, ph: 'main' },
      { key: 'Description', label: '显示名称', span: 2, ph: '主程序' },
      { key: 'Types', label: '所属类型', ph: 'full' },
      { key: 'Languages', label: '关联语言' },
      { key: 'Check', label: '条件函数' }
    ],
    flags: ['unchecked', 'checkablealone', 'dontinheritcheck', 'exclusive', 'fixed'],
    presets: []
  },
  Tasks: {
    title: '附加任务', icon: 'check-circle', desc: '创建“桌面图标”“开机启动”等可勾选任务，供条目通过 Tasks 关联。',
    columns: [
      { key: 'Name', label: '任务标识', required: true, ph: 'desktopicon' },
      { key: 'Description', label: '显示名称', span: 2, ph: '创建桌面快捷方式' },
      { key: 'GroupDescription', label: '分组标题', span: 2, ph: '附加任务：' },
      { key: 'Components', label: '关联组件' },
      { key: 'Languages', label: '关联语言' },
      { key: 'Check', label: '条件函数' }
    ],
    flags: ['unchecked', 'checkablealone', 'dontinheritcheck', 'exclusive'],
    presets: ['desktop', 'startup']
  },
  InstallDelete: {
    title: '安装前删除', icon: 'trash', desc: '安装新版本前清理旧文件或目录。',
    columns: [
      { key: 'Type', label: '类型', type: 'enum', def: 'files', options: [{ value: 'files', label: '文件' }, { value: 'dirsifempty', label: '空目录' }] },
      { key: 'Name', label: '目标路径', span: 2, required: true, ph: '{app}\\old.dll' },
      { key: 'Components', label: '关联组件' },
      { key: 'Tasks', label: '关联任务' },
      { key: 'Languages', label: '关联语言' },
      { key: 'Check', label: '条件函数' }
    ],
    flags: [],
    presets: []
  },
  UninstallDelete: {
    title: '卸载时删除', icon: 'trash', desc: '卸载时额外删除安装目录外的文件或目录。',
    columns: [
      { key: 'Type', label: '类型', type: 'enum', def: 'files', options: [{ value: 'files', label: '文件' }, { value: 'dirsifempty', label: '空目录' }, { value: 'dirs', label: '目录及内容' }] },
      { key: 'Name', label: '目标路径', span: 2, required: true, ph: '{app}\\cache' },
      { key: 'Components', label: '关联组件' },
      { key: 'Tasks', label: '关联任务' },
      { key: 'Languages', label: '关联语言' },
      { key: 'Check', label: '条件函数' }
    ],
    flags: [],
    presets: []
  },
  Messages: {
    title: '内置消息', icon: 'book', desc: '覆盖 Inno Setup 内置的界面文案（英文键名）。',
    columns: [
      { key: 'Name', label: '消息名称', span: 2, required: true, ph: 'SetupAppTitle' },
      { key: 'Value', label: '显示文本', span: 2, ph: '安装程序' },
      { key: 'Language', label: '语言' }
    ],
    flags: [],
    presets: []
  },
  CustomMessages: {
    title: '自定义消息', icon: 'book', desc: '定义可在 [Code] 中通过 MsgBox 或 ExpandConstant 使用的文案。',
    columns: [
      { key: 'Name', label: '消息名称', span: 2, required: true, ph: 'MyWelcome' },
      { key: 'Value', label: '显示文本', span: 2, ph: '欢迎使用 %1' },
      { key: 'Language', label: '语言' }
    ],
    flags: [],
    presets: []
  },
  Languages: {
    title: '语言', icon: 'globe', desc: '安装向导可用的界面语言。内置语言包路径以 compiler: 开头。',
    columns: [
      { key: 'Name', label: '语言标识', required: true, ph: 'chinesesimplified', help: '用于 Messages 条目的 Language 字段，通常为小写。' },
      { key: 'MessagesFile', label: '语言文件', type: 'text', span: 2, required: true, ph: 'compiler:Languages\\ChineseSimplified.isl', help: '内置语言包写 compiler:Languages\\xxx.isl；外部语言包写完整路径。' }
    ],
    flags: [],
    presets: []
  }
};

const PAGE_LIST = [
  { id: 'overview', name: '概览', icon: 'grid' },
  { id: 'basic', name: '基础信息', icon: 'package' },
  { id: 'install', name: '安装选项', icon: 'sliders' },
  { id: 'files', name: '文件与目录', icon: 'folder' },
  { id: 'icons', name: '图标与快捷方式', icon: 'star' },
  { id: 'registry', name: '注册表与 INI', icon: 'database' },
  { id: 'run', name: '运行与卸载', icon: 'play' },
  { id: 'components', name: '组件与任务', icon: 'layers' },
  { id: 'language', name: '语言与消息', icon: 'globe' },
  { id: 'code', name: '脚本代码', icon: 'code' },
  { id: 'advanced', name: '高级指令', icon: 'wrench' },
  { id: 'history', name: '构建历史', icon: 'history' }
];

const TEMPLATES = [
  {
    id: 'blank', name: '空白项目', icon: 'file',
    desc: '只包含运行所需的 Setup 指令，其余全部由你决定。',
    setup: {}
  },
  {
    id: 'desktop', name: '标准桌面应用', icon: 'monitor',
    desc: '现代向导、管理员权限、桌面与开始菜单快捷方式、卸载信息。',
    setup: {
      Compression: 'lzma2/ultra64', SolidCompression: 'yes', WizardStyle: 'modern',
      PrivilegesRequired: 'admin', UninstallDisplayIcon: '{app}\\App.exe',
      CloseApplications: 'yes', RestartApplications: 'no', ChangesAssociations: 'yes',
      ArchitecturesAllowed: 'x86compatible x64compatible', ArchitecturesInstallIn64BitMode: 'x64compatible'
    }
  },
  {
    id: 'portable', name: '绿色便携版', icon: 'box',
    desc: '无需管理员权限、安装到当前用户目录、尽量减小体积。',
    setup: {
      Compression: 'lzma2/max', SolidCompression: 'yes', WizardStyle: 'modern',
      PrivilegesRequired: 'lowest', DefaultDirName: '{localappdata}\\AppName',
      CreateUninstallRegKey: 'yes', Uninstallable: 'yes', AllowNoIcons: 'yes'
    }
  },
  {
    id: 'enterprise', name: '企业内部分发', icon: 'shield',
    desc: '管理员权限、静默安装友好、环境变量刷新、注册表写入。',
    setup: {
      Compression: 'lzma2/ultra64', SolidCompression: 'yes', PrivilegesRequired: 'admin',
      ChangesEnvironment: 'yes', ChangesAssociations: 'yes', CloseApplications: 'yes',
      DisableWelcomePage: 'no', ShowLanguageDialog: 'no', MinVersion: '10.0'
    }
  }
];

/* ------------------- 默认项目 ------------------- */
function newAppId() {
  const g = (crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(16) + Math.random().toString(16).slice(2))).toUpperCase();
  return '{{' + g + '}';
}

function createProject(opts = {}) {
  const name = String(opts.name || '新建安装包').trim();
  const appName = String(opts.appName || name).trim();
  const version = String(opts.version || '1.0.0').trim();
  const templateId = opts.template || 'blank';
  const tpl = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];

  const setup = {
    AppId: newAppId(),
    AppName: appName,
    AppVersion: version,
    AppPublisher: '',
    DefaultDirName: '{autopf}\\' + appName,
    DefaultGroupName: appName,
    OutputBaseFilename: safeFileName(appName, 'Setup') + '_安装包',
    Compression: 'lzma2/ultra64',
    SolidCompression: 'yes',
    WizardStyle: 'modern',
    PrivilegesRequired: 'admin',
    UninstallDisplayName: appName,
    UninstallDisplayIcon: '{app}\\' + safeFileName(appName, 'App') + '.exe',
    CreateUninstallRegKey: 'yes',
    Uninstallable: 'yes',
    DisableDirPage: 'auto',
    UsePreviousAppDir: 'yes',
    UsePreviousGroup: 'yes',
    ChangesAssociations: 'no',
    ChangesEnvironment: 'no',
    CloseApplications: 'yes',
    RestartApplications: 'no',
    ShowLanguageDialog: 'auto'
  };
  Object.assign(setup, tpl.setup || {});
  if (setup.DefaultDirName) setup.DefaultDirName = setup.DefaultDirName.replace(/AppName/g, appName);
  if (!setup.AppId) setup.AppId = newAppId();
  setup.AppName = appName;
  setup.AppVersion = version;

  const now = new Date().toISOString().slice(0, 19);
  return {
    id: '',
    name: name,
    createdAt: now,
    updatedAt: now,
    setup,
    entries: { Files: [], Icons: [], Registry: [], Run: [], UninstallRun: [], Dirs: [], INI: [], Types: [], Components: [], Tasks: [], InstallDelete: [], UninstallDelete: [], Languages: [], Messages: [], CustomMessages: [] },
    code: defaultCode,
    rawSections: [],
    sourcePath: '',
    notes: ''
  };
}

const defaultCode = `{ 这里可以编写 Pascal 脚本，实现安装前后的自定义逻辑。 }
{ 示例：安装完成后打开官网 }
procedure InitializeWizard();
begin
  { 可在此自定义向导页 }
end;

function InitializeSetup(): Boolean;
begin
  Result := True;
end;`;

/* 示例模板条目 */
const ENTRY_PRESETS = {
  folder: (appName) => ({
    entry: { Source: '', DestDir: '{app}', Flags: 'ignoreversion recursesubdirs createallsubdirs' },
    hint: '选择要打包的文件夹，自动递归所有子目录。'
  }),
  file: () => ({
    entry: { Source: '', DestDir: '{app}', Flags: 'ignoreversion' },
    hint: '选择单个文件并设置安装目标。'
  }),
  desktop: (appName) => ({
    entry: {
      Name: '{autodesktop}\\' + appName,
      Filename: '{app}\\' + safeFileName(appName, 'App') + '.exe',
      WorkingDir: '{app}',
      IconFilename: '{app}\\' + safeFileName(appName, 'App') + '.exe',
      Comment: '启动 ' + appName
    },
    hint: '为所有用户创建桌面快捷方式。'
  }),
  startmenu: (appName) => ({
    entry: {
      Name: '{group}\\' + appName,
      Filename: '{app}\\' + safeFileName(appName, 'App') + '.exe',
      WorkingDir: '{app}',
      IconFilename: '{app}\\' + safeFileName(appName, 'App') + '.exe'
    },
    hint: '在开始菜单程序组中创建快捷方式。'
  }),
  uninstall: (appName) => ({
    entry: { Name: '{group}\\卸载 ' + appName, Filename: '{uninstallexe}', IconFilename: '{uninstallexe}' },
    hint: '在开始菜单中添加卸载入口。'
  }),
  desktopTask: () => ({
    entry: { Name: 'desktopicon', Description: '创建桌面快捷方式', GroupDescription: '附加任务：' },
    hint: '勾选后才会创建桌面图标（需配合 Icons 的 Tasks 使用）。'
  }),
  startup: () => ({
    entry: { Name: 'startup', Description: '开机自动启动', GroupDescription: '附加任务：' },
    hint: '创建开机启动任务。'
  }),
  templates: () => ({
    entry: { Name: 'full', Description: '完全安装' },
    hint: '添加一个安装类型选项。'
  })
};
