; ----------------------------------------------------------------------------
; 由 InnoStudio 可视化安装包工作室生成
; 项目：我的应用
; 生成时间：2026-12-10 11:40:52
; 编译器：内置 Inno Setup（简体中文）
; ----------------------------------------------------------------------------

[Setup]
AppId={{D8138BD7-474D-47DC-B639-B87E4E605FB4}
AppName=我的应用
AppVersion=1.0.0
DefaultDirName={localappdata}\InnoStudioTest
DefaultGroupName=我的应用
UsePreviousAppDir=yes
UsePreviousGroup=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x86compatible x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=D:\Code---Project\Inno Setup安装向导\src\InnoStudio\bin\Debug\net10.0-windows\Data\output
OutputBaseFilename=我的应用_安装包
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
ShowLanguageDialog=auto
CreateUninstallRegKey=yes
Uninstallable=yes
UninstallDisplayName=我的应用
UninstallDisplayIcon={app}\App.exe
ChangesAssociations=yes
ChangesEnvironment=no
CloseApplications=yes
RestartApplications=no

[Languages]
Name: chinesesimplified; MessagesFile: compiler:Languages\ChineseSimplified.isl

[Code]
{ 这里可以编写 Pascal 脚本，实现安装前后的自定义逻辑。 }
{ 示例：安装完成后打开官网 }
procedure InitializeWizard();
begin
  { 可在此自定义向导页 }
end;

function InitializeSetup(): Boolean;
begin
  Result := True;
end;

