<p align="center">
  <a href="README.md">简体中文</a> · <a href="README_EN.md">English</a>
</p>

<h1 align="center">InnoStudio Installer Studio</h1>

<p align="center">
  Build, preview and compile Inno Setup installers visually.<br>
  Create polished, fully localized Windows installers without hand-writing an <code>.iss</code> file.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-6C5CE7" alt="version">
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%2F%2011-00B894" alt="platform">
  <img src="https://img.shields.io/badge/.NET-10-512BD4" alt=".NET">
  <img src="https://img.shields.io/badge/Inno%20Setup-6.7.4-EA4335" alt="Inno Setup">
</p>

<p align="center">
  <img src="src/InnoStudio/image/ScreenShot_2026-12-10_135255_553.png" alt="InnoStudio overview" width="920">
</p>

## Overview

**InnoStudio Installer Studio** is a visual workbench for [Inno Setup](https://jrsoftware.org/isinfo.php), built with C# WinForms and WebView2. Its entire UI is rendered with HTML, CSS and JavaScript, and it bundles the Inno Setup 6.7.4 compiler so you can produce an installer without installing the compiler separately.

It turns `[Setup]`, `[Files]`, `[Icons]`, `[Run]`, `[Registry]` and other Inno Setup sections into readable forms and switches, while keeping a live script preview and an escape hatch for advanced directives. It is useful both for developers who do not want to learn the script format and for advanced users who need precise control.

## Features

- **Simple / Full modes**: the simple mode exposes only the common settings; the full mode unlocks every page and 130+ `[Setup]` directives. Switching takes effect immediately, with no restart.
- **Fully Chinese installer UI**: injects `ChineseSimplified.isl` automatically, so setup, uninstall, errors and buttons are all localized.
- **20 wizard styles**: all built-in Modern / Classic, light / dark / system-following, Polar, Slate, Windows 11 and Zircon variants.
- **Smart upgrade install**: at compile time, scans the local uninstall registry for an app with the same name and aligns the old `AppId`. Reinstalling reuses the previous directory and overwrites files without asking for a folder again.
- **Folder EXE detection**: after adding a folder, scans its `.exe` files. When there are several, lets you pick the post-install launch program and keeps shortcuts and the uninstall icon in sync.
- **EXE icon extraction**: can use the selected EXE's original icon as the compiled installer icon, with no separate `.ico` file required.
- **Visual entry editing**: files, directories, shortcuts, registry, INI, run/uninstall commands, components, tasks, languages and delete rules are all editable.
- **Built-in file picker**: shortcuts for Desktop, Downloads, Documents, Pictures, Music and Videos; paste a full path and press Enter to jump there.
- **Project management**: create, save, rename, duplicate, delete, search, and import/export `.iss` and `.json`.
- **Live builds**: bundled ISCC compiler, live log, error line numbers, output size, duration and build history.
- **Polished UI**: dark/light themes, borderless window, custom menus, selects and dialogs, high-DPI and resizable layout.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135220_995.png" alt="Basic information" width="100%"><br><sub>Basic information and app metadata</sub></td>
    <td width="50%"><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135313_791.png" alt="Files and directories" width="100%"><br><sub>Files and directories: folders, wildcards and flags</sub></td>
  </tr>
  <tr>
    <td><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135320_385.png" alt="Icons and shortcuts" width="100%"><br><sub>Icons, shortcuts and uninstall entries</sub></td>
    <td><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135342_509.png" alt="Build history" width="100%"><br><sub>Build history and artifacts</sub></td>
  </tr>
  <tr>
    <td><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135326_838.png" alt="Registry and INI" width="100%"><br><sub>Registry and INI configuration</sub></td>
    <td><img src="src/InnoStudio/image/ScreenShot_2026-12-10_135331_022.png" alt="Run and uninstall" width="100%"><br><sub>Post-install launch and uninstall commands</sub></td>
  </tr>
</table>

<p align="center">
  <img src="src/InnoStudio/image/ScreenShot_2026-12-10_135403_682.png" alt="Live build log" width="920"><br>
  <sub>Live build log, script preview and artifact details</sub>
</p>

## Quick start

1. Download the latest `InnoStudio-1.0.0-win-x64.zip` from [Releases](../../releases).
2. Extract it into any writable folder. Do not move `InnoStudio.exe` away from its `wwwroot` and `Resources` folders.
3. Run `InnoStudio.exe`. A `Data` folder is created next to the executable on first launch.
4. Create a project, fill in the app name, version and default install directory, and add your program folder.
5. Click **Compile installer** in the top-right corner. The output goes to `Data\output` by default.

**Requirements**

- Windows 10 / 11, 64-bit
- WebView2 Runtime (included with Windows 11; install Microsoft's runtime on trimmed Windows 10 images if missing)
- The app is self-contained: .NET is not required on the target machine

## Build from source

Requirements: Windows 10/11, .NET SDK 10, WebView2 Runtime.

```powershell
git clone <your-repository-url>
cd "Inno Setup安装向导"

# Debug run
dotnet build src/InnoStudio/InnoStudio.csproj -c Debug
src/InnoStudio/bin/Debug/net10.0-windows/InnoStudio.exe

# Publish a single-file release
dotnet publish src/InnoStudio/InnoStudio.csproj -c Release -r win-x64 `
  --self-contained true -p:PublishSingleFile=true `
  -p:IncludeNativeLibrariesForSelfExtract=true -o dist/InnoStudio-1.0.0
```

Keep `wwwroot` and `Resources` beside `InnoStudio.exe` in the published folder. `Data` is created automatically on first launch.

## Repository layout

```text
Inno Setup安装向导/
├─ src/InnoStudio/
│  ├─ Program.cs              Entry point
│  ├─ MainForm.cs             Borderless window / WebView2 host
│  ├─ Bridge.cs               JS ↔ C# message routing
│  ├─ Core/                   Project model, ISS writer/parser, compiler, file APIs
│  ├─ Resources/InnoSetup/    Bundled ISCC and official language files
│  ├─ image/                  README screenshots and donation QR codes
│  └─ wwwroot/                index.html / css / js
├─ dist/                      Release folder and zip
├─ README.md                  Chinese README (default)
├─ README_EN.md               This English README
└─ 使用说明.md                Detailed Chinese user guide
```

## Data directory

`Data/` next to the executable:

- `projects/` project JSON files
- `output/` compiled installers
- `temp/` temporary `.iss` files
- `logs/` build logs
- `icons/` icons extracted from EXE files
- `history.json` build history
- `settings.json` preferences
- `webview/` WebView2 user data

If the program folder is not writable (for example, under `Program Files`), data falls back to `%LOCALAPPDATA%\InnoStudio`.

## FAQ

**"Source file does not exist" during compilation**

A file entry points to a missing path. Check the path and wildcard, or pick the file again.

**The installer still asks for a folder on reinstall**

Make sure **Reuse previous install directory** is enabled under Installation options → Directory and permissions, and that **Hide directory page** is not set to `no`. The app scans same-name uninstall entries and aligns the old `AppId` at compile time; MSI packages, portable builds or apps with a different uninstall display name may not be detected.

**The installer is not in Chinese**

Generated scripts always include Simplified Chinese. If you edit the exported `.iss` and remove `[Languages]`, add `compiler:Languages\ChineseSimplified.isl` back.

**The UI is blank on another PC**

Install the Microsoft WebView2 Runtime, or use Windows 11. Do not delete the `wwwroot` folder beside the executable.

## Donate

If InnoStudio saves you time, you are welcome to buy the author a coffee. Donations are completely voluntary and any amount is appreciated.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="src/InnoStudio/image/alipay-pay.jpg" alt="Alipay QR code" width="260"><br>
      <b>Alipay</b>
    </td>
    <td align="center" width="50%">
      <img src="src/InnoStudio/image/wechat-pay.png" alt="WeChat Pay QR code" width="260"><br>
      <b>WeChat Pay</b>
    </td>
  </tr>
</table>

> The QR codes are for voluntary donations only. They do not imply paid features or a commercial license.

## Acknowledgements

Thanks to Inno Setup and its community for the compiler, language files and documentation. InnoStudio simply makes those capabilities easier to use.

---

<p align="center">
  <a href="README.md">简体中文</a> · <a href="README_EN.md">English</a>
</p>
