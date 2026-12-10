<p align="center">
  <a href="README.md">简体中文</a> · <a href="README_EN.md">English</a>
</p>

<h1 align="center">InnoStudio 安装包工作室</h1>

<p align="center">
  用可视化方式编辑、预览并编译 Inno Setup 安装包。<br>
  不需要手写 <code>.iss</code>，也能做出完整、精致、全中文的 Windows 安装向导。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-6C5CE7" alt="version">
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%2F%2011-00B894" alt="platform">
  <img src="https://img.shields.io/badge/.NET-10-512BD4" alt=".NET">
  <img src="https://img.shields.io/badge/Inno%20Setup-6.7.4-EA4335" alt="Inno Setup">
</p>

<p align="center">
  <img src="src/InnoStudio/image/ScreenShot_2026-12-10_135255_553.png" alt="InnoStudio 概览" width="920">
</p>

## 项目简介

**InnoStudio 安装包工作室**是一款面向 Windows 桌面应用的 Inno Setup 可视化工作台。界面由 HTML / CSS / JavaScript 绘制，宿主使用 C# WinForms + WebView2，内置 Inno Setup 6.7.4 编译器，开箱即可生成安装包。

它把 Inno Setup 的 `[Setup]`、`[Files]`、`[Icons]`、`[Run]`、`[Registry]` 等段落变成可读的表单与开关，同时保留脚本实时预览和高级指令入口。既适合不想研究脚本的开发者，也适合需要精细控制安装行为的高级用户。

## 主要功能

- **简易 / 完整双模式**：简易模式只保留常用配置，完整模式开放全部页面与 130+ 条 `[Setup]` 指令；切换后立即生效，无需重启。
- **全中文安装向导**：自动注入 `ChineseSimplified.isl`，安装、卸载、错误提示、按钮文案均为简体中文。
- **20 种向导风格**：Modern / Classic、浅色 / 深色 / 跟随系统，以及 Polar、Slate、Windows 11、Zircon 全部内置主题。
- **智能覆盖安装**：编译时自动扫描本机同名应用的卸载注册表，对齐旧 `AppId`；再次安装直接沿用旧目录并覆盖，不再要求重新选择安装位置。
- **文件夹 EXE 识别**：添加文件夹后自动扫描内部 `.exe`；有多个时可视化选择安装后启动程序，并同步快捷方式与卸载图标。
- **EXE 图标提取**：可以把选中的启动 EXE 的原始图标提取为编译后的安装包图标，无需另外准备 `.ico`。
- **可视化条目编辑**：文件、目录、快捷方式、注册表、INI、运行/卸载命令、组件、任务、语言、删除规则等均可增删改。
- **文件选择器**：内置桌面、下载、文档、图片、音乐、视频快捷入口；支持直接粘贴完整路径并回车定位。
- **项目化管理**：新建、保存、重命名、复制、删除、搜索，支持导入/导出 `.iss` 与 `.json`。
- **实时构建**：内置 ISCC 编译器，实时日志、错误行号、产物大小、耗时与构建历史一应俱全。
- **精致界面**：深色/浅色主题、无边框窗口、自绘菜单/下拉框/弹窗，支持高 DPI 与窗口缩放。

## 界面预览

<table>
  <tr>
    <td width="50%"><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135220_995.png" alt="基础信息" width="100%"><br><sub>基础信息与应用元数据</sub></td>
    <td width="50%"><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135313_791.png" alt="文件与目录" width="100%"><br><sub>文件与目录：文件夹、通配符与 Flags</sub></td>
  </tr>
  <tr>
    <td><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135320_385.png" alt="图标与快捷方式" width="100%"><br><sub>图标、快捷方式与卸载入口</sub></td>
    <td><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135342_509.png" alt="构建历史" width="100%"><br><sub>构建历史与产物记录</sub></td>
  </tr>
  <tr>
    <td><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135326_838.png" alt="注册表与 INI" width="100%"><br><sub>注册表与 INI 配置</sub></td>
    <td><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135331_022.png" alt="运行与卸载" width="100%"><br><sub>安装后运行与卸载命令</sub></td>
  </tr>
</table>

<p align="center">
  <img src="src/InnoStudio/image/ScreenShot_2026-12-10_135403_682.png" alt="实时构建日志" width="920"><br>
  <sub>实时构建日志、脚本预览与产物信息</sub>
</p>

## 快速开始

1. 从 [Releases](../../releases) 下载最新的 `InnoStudio-1.0.0-win-x64.zip`。
2. 解压到任意可写目录（不要只把 `InnoStudio.exe` 单独拿出来，`wwwroot` 与 `Resources` 需要保持同级）。
3. 双击 `InnoStudio.exe`。首次启动会在程序目录旁创建 `Data` 文件夹。
4. 新建项目，填写应用名称、版本、默认安装目录，添加程序文件夹。
5. 点击右上角「编译安装包」，产物默认输出到 `Data\output`。

**系统要求**

- Windows 10 / 11 64 位
- WebView2 Runtime（Windows 11 自带；精简版 Windows 10 如缺失可安装微软官方运行时）
- 程序已自包含 .NET 运行时，目标机无需单独安装 .NET

## 从源码构建

环境：Windows 10/11、.NET SDK 10、WebView2 Runtime。

```powershell
git clone <your-repository-url>
cd "Inno Setup安装向导"

# 调试运行
dotnet build src/InnoStudio/InnoStudio.csproj -c Debug
src/InnoStudio/bin/Debug/net10.0-windows/InnoStudio.exe

# 发布单文件版本
dotnet publish src/InnoStudio/InnoStudio.csproj -c Release -r win-x64 `
  --self-contained true -p:PublishSingleFile=true `
  -p:IncludeNativeLibrariesForSelfExtract=true -o dist/InnoStudio-1.0.0
```

发布目录中的 `wwwroot`、`Resources` 必须与 `InnoStudio.exe` 保持相对位置；`Data` 会在首次运行时自动创建。

## 项目结构

```text
Inno Setup安装向导/
├─ src/InnoStudio/
│  ├─ Program.cs              程序入口
│  ├─ MainForm.cs             无边框窗口 / WebView2 宿主
│  ├─ Bridge.cs               JS ↔ C# 消息路由
│  ├─ Core/                   项目模型、ISS 生成/解析、编译、文件 API
│  ├─ Resources/InnoSetup/    内置 ISCC 与官方语言包
│  ├─ image/                  README 截图与捐赠二维码
│  └─ wwwroot/                index.html / css / js
├─ dist/                      发布目录与压缩包
├─ README.md                  中文说明（默认）
├─ README_EN.md               English README
└─ 使用说明.md                详细使用手册
```

## 数据目录

程序目录旁 `Data/`：

- `projects/` 项目 JSON
- `output/` 编译产物
- `temp/` 临时 `.iss`
- `logs/` 构建日志
- `icons/` 从 EXE 提取的安装包图标
- `history.json` 构建历史
- `settings.json` 偏好设置
- `webview/` WebView2 用户数据

若程序目录不可写（例如放在 `Program Files`），会自动降级到 `%LOCALAPPDATA%\InnoStudio`。

## 常见问题

**编译提示 Source file does not exist**

文件条目的源路径不存在。检查路径与通配符，或重新选择文件。

**再次安装仍然弹出“选择目标位置”**

确认「安装选项 → 目录与权限」中“沿用上次目录”开启，且没有把“隐藏目录页”设为 `no`。软件会在编译时扫描同名卸载项并自动对齐旧 `AppId`；MSI、绿色版或卸载名称不一致的应用可能无法识别。

**安装包界面不是中文**

本工具生成的脚本固定包含简体中文；如果手动修改导出的 `.iss` 并删除 `[Languages]`，需要重新加回 `compiler:Languages\ChineseSimplified.isl`。

**换电脑后界面空白**

安装微软 WebView2 Runtime，或使用 Windows 11。程序目录中的 `wwwroot` 不能删除。

## 捐赠支持

如果 InnoStudio 帮到了你，欢迎请作者喝杯咖啡。捐赠完全自愿，金额随意，感谢每一份支持。

<table>
  <tr>
    <td align="center" width="50%">
      <img src="src/InnoStudio/image/alipay-pay.jpg" alt="支付宝收款码" width="260"><br>
      <b>支付宝</b>
    </td>
    <td align="center" width="50%">
      <img src="src/InnoStudio/image/wechat-pay.png" alt="微信收款码" width="260"><br>
      <b>微信</b>
    </td>
  </tr>
</table>

> 收款码仅用于自愿捐赠，不提供任何付费功能或商业授权承诺。

## 致谢

感谢 Inno Setup 及其社区提供的编译器、语言包与文档。InnoStudio 只是把它的能力做得更容易使用。

---

<p align="center">
  <a href="README.md">简体中文</a> · <a href="README_EN.md">English</a>
</p>
