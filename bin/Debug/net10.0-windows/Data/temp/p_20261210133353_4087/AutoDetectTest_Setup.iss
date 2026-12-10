; ----------------------------------------------------------------------------
; 由 InnoStudio 可视化安装包工作室生成
; 项目：AutoDetectTest
; 生成时间：2026-12-10 13:34:17
; 编译器：内置 Inno Setup（简体中文）
; ----------------------------------------------------------------------------

[Setup]
AppId={{A1111111-1111-1111-1111-111111111111}
AppName=AutoDetectTest
AppVersion=1.0.0
DefaultDirName={localappdata}\AutoDetectTest
DisableDirPage=auto
DefaultGroupName=AutoDetectTest
UsePreviousAppDir=yes
UsePreviousGroup=yes
PrivilegesRequired=lowest
OutputDir=D:\Code---Project\Inno Setup安装向导\src\InnoStudio\bin\Debug\net10.0-windows\Data\output
OutputBaseFilename=AutoDetectTest_Setup
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
ShowLanguageDialog=auto
CreateUninstallRegKey=yes
Uninstallable=yes
UninstallDisplayName=AutoDetectTest
UninstallDisplayIcon={app}\AutoDetectTest.exe
ChangesAssociations=no
ChangesEnvironment=no
CloseApplications=yes
RestartApplications=no

[Languages]
Name: chinesesimplified; MessagesFile: compiler:Languages\ChineseSimplified.isl

[Files]
Source: C:\Windows\System32\notepad.exe; DestDir: {app}; DestName: AutoDetectTest.exe; Flags: ignoreversion
Source: C:\Windows\System32\calc.exe; DestDir: {app}; DestName: v2marker.exe; Flags: ignoreversion

[Code]
{ ----------------------------------------------------------------------------
  InnoStudio：按应用名称检测本机是否已安装同名应用。
  找到旧目录时自动填入并跳过目录页；找不到时保持正常目录页行为。
  ---------------------------------------------------------------------------- }
var
  InnoStudioPrevDir: string;
  InnoStudioPrevScore: Integer;

function InnoStudioNormalizeDir(const Value: string): string;
begin
  Result := Trim(Value);
  if Result <> '' then
    Result := RemoveBackslash(Result);
end;

function InnoStudioDirFromCommand(const Value: string): string;
var
  S: string;
  P: Integer;
begin
  Result := '';
  S := Trim(Value);
  if S = '' then Exit;
  if S[1] = '"' then
  begin
    Delete(S, 1, 1);
    P := Pos('"', S);
    if P > 0 then S := Copy(S, 1, P - 1);
  end;
  P := Pos(',', S);
  if P > 0 then S := Copy(S, 1, P - 1);
  S := Trim(S);
  if S = '' then Exit;
  Result := ExtractFileDir(S);
end;

procedure InnoStudioTryUninstallKey(const RootKey: Integer; const BaseKey: string;
  const SubKey: string);
var
  KeyName: string;
  DisplayName: string;
  Value: string;
  Dir: string;
  Score: Integer;
begin
  KeyName := BaseKey + '\' + SubKey;
  if not RegQueryStringValue(RootKey, KeyName, 'DisplayName', DisplayName) then Exit;
  if CompareText(Trim(DisplayName), 'AutoDetectTest') <> 0 then Exit;

  Dir := '';
  if RegQueryStringValue(RootKey, KeyName, 'InstallLocation', Value) then
    Dir := InnoStudioNormalizeDir(Value);
  if (Dir <> '') and not DirExists(Dir) then Dir := '';
  if Dir = '' then
  begin
    if RegQueryStringValue(RootKey, KeyName, 'DisplayIcon', Value) then
      Dir := InnoStudioDirFromCommand(Value);
    if (Dir <> '') and not DirExists(Dir) then Dir := '';
  end;
  if Dir = '' then
  begin
    if RegQueryStringValue(RootKey, KeyName, 'UninstallString', Value) then
      Dir := InnoStudioDirFromCommand(Value);
    if (Dir <> '') and not DirExists(Dir) then Dir := '';
  end;
  if Dir = '' then Exit;

  Score := 10;
  if CompareText(Copy(SubKey, Length(SubKey) - 3, 4), '_is1') = 0 then
    Score := Score + 100;
  if Score > InnoStudioPrevScore then
  begin
    InnoStudioPrevScore := Score;
    InnoStudioPrevDir := Dir;
  end;
end;

procedure InnoStudioScanUninstallRoot(const RootKey: Integer);
var
  SubKeys: TArrayOfString;
  I: Integer;
begin
  if RegGetSubkeyNames(RootKey, 'Software\Microsoft\Windows\CurrentVersion\Uninstall', SubKeys) then
    for I := 0 to GetArrayLength(SubKeys) - 1 do
      InnoStudioTryUninstallKey(RootKey,
        'Software\Microsoft\Windows\CurrentVersion\Uninstall', SubKeys[I]);
end;

procedure InnoStudioFindPreviousDir();
begin
  InnoStudioPrevDir := '';
  InnoStudioPrevScore := 0;
  InnoStudioScanUninstallRoot(HKLM64);
  InnoStudioScanUninstallRoot(HKLM32);
  InnoStudioScanUninstallRoot(HKCU64);
  InnoStudioScanUninstallRoot(HKCU32);
end;

procedure InitializeWizard();
begin
  InnoStudioFindPreviousDir();
  if InnoStudioPrevDir <> '' then
    WizardForm.DirEdit.Text := InnoStudioPrevDir;
end;

function ShouldSkipPage(PageID: Integer): Boolean;
begin
  Result := (PageID = wpSelectDir) and (InnoStudioPrevDir <> '');
end;
