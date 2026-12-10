using System.Text;
using System.Text.RegularExpressions;

namespace InnoStudio.Core;

public static class IssWriter
{
    // 规范顺序（保持 .iss 文件的人类可读性）
    public static readonly string[] SetupOrder =
    {
        "AppId", "AppName", "AppVersion", "AppVerName", "AppPublisher", "AppPublisherURL", "AppSupportURL",
        "AppUpdatesURL", "AppCopyright", "AppContact", "AppSupportPhone", "AppComments", "AppReadmeFile",
        "DefaultDirName", "AppendDefaultDirName", "DisableDirPage", "DefaultGroupName", "AppendDefaultGroupName",
        "DisableProgramGroupPage", "AllowNoIcons", "UsePreviousAppDir", "UsePreviousGroup", "UsePreviousSetupType",
        "UsePreviousTasks", "UsePreviousUserDirSetting", "UsePreviousPrivileges", "UsePreviousUserInfo", "UsePreviousLanguage",
        "PrivilegesRequired", "PrivilegesRequiredOverridesAllowed",
        "ArchitecturesAllowed", "ArchitecturesInstallIn64BitMode", "MinVersion", "OnlyBelowVersion",
        "OutputDir", "OutputBaseFilename", "OutputManifestFile", "Output", "Compression", "CompressionThreads",
        "SolidCompression", "LZMAAlgorithm", "LZMADictionarySize", "LZMAMatchFinder", "LZMANumBlockThreads",
        "LZMANumFastBytes", "LZMAUseSeparateProcess", "DiskSpanning", "DiskSliceSize", "DiskClusterSize",
        "SlicesPerDisk", "ReserveBytes", "SourceDir",
        "WizardStyle", "WizardResizable", "WizardSizePercent", "WizardImageFile", "WizardSmallImageFile",
        "WizardImageStretch", "WizardKeepAspectRatio", "WizardBackColor", "WizardImageBackColor",
        "WizardSmallImageBackColor", "WizardImageAlphaFormat",
        "DisableWelcomePage", "DisableReadyPage", "DisableFinishedPage", "DisableReadyMemo", "DisableStartupPrompt",
        "DisableAppendDir", "AllowCancelDuringInstall", "ShowLanguageDialog", "LanguageDetectionMethod",
        "LicenseFile", "InfoBeforeFile", "InfoAfterFile", "UserInfoPage", "DefaultUserInfoName",
        "DefaultUserInfoOrg", "DefaultUserInfoSerial",
        "WindowVisible", "WindowStartMaximized", "CreateAppDir", "CreateUninstallRegKey", "Uninstallable",
        "UninstallDisplayName", "UninstallDisplayIcon", "UninstallDisplaySize", "UninstallFilesDir",
        "UninstallLogMode", "UninstallLogging", "UninstallStyle", "UpdateUninstallLogAppName", "UninstallRestartComputer",
        "UninstallIconFile", "UninstallIconName", "SetupIconFile", "DefaultDialogFontName", "AppModifyPath",
        "ChangesAssociations", "ChangesEnvironment", "CloseApplications", "CloseApplicationsFilter",
        "CloseApplicationsFilterExcludes", "RestartApplications", "RestartIfNeededByRun", "AppMutex", "SetupMutex",
        "Password", "Encryption", "EncryptionKeyDerivation",
        "SignedUninstaller", "SignedUninstallerDir", "SignTool", "SignToolRetryCount", "SignToolMinimumTimeBetween",
        "SignToolRunMinimized",
        "VersionInfoCompany", "VersionInfoDescription", "VersionInfoCopyright", "VersionInfoVersion",
        "VersionInfoProductName", "VersionInfoProductTextVersion", "VersionInfoTextVersion", "VersionInfoProductVersion",
        "VersionInfoOriginalFileName",
        "TouchDate", "TouchTime", "TimeStampsInUTC", "TimeStampRounding", "ExtraDiskSpaceRequired",
        "UseSetupLdr", "ShowComponentSizes", "FlatComponentsList", "ShowTasksTreeLines", "UsedUserAreasWarning",
        "MissingMessagesWarning", "NotRecognizedMessagesWarning", "MissingRunOnceIdsWarning", "ArchiveExtraction",
        "ASLRCompatible", "DEPCompatible", "RedirectionGuard", "SetupLogging", "SetupArchitecture"
    };

    private static readonly Dictionary<string, string> CanonicalSetup = SetupOrder
        .ToDictionary(k => k, k => k, StringComparer.OrdinalIgnoreCase);

    public static readonly Dictionary<string, string[]> EntryOrder = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Types"] = new[] { "Name", "Description", "Languages", "Check", "Flags" },
        ["Components"] = new[] { "Name", "Description", "Types", "Languages", "Check", "Flags" },
        ["Tasks"] = new[] { "Name", "Description", "GroupDescription", "Components", "Languages", "Check", "Flags" },
        ["Dirs"] = new[] { "Name", "Attribs", "Permissions", "Components", "Tasks", "Languages", "Check", "BeforeInstall", "AfterInstall", "Flags" },
        ["Files"] = new[] { "Source", "DestDir", "DestName", "Excludes", "ExternalSize", "Components", "Tasks", "Languages", "Check", "BeforeInstall", "AfterInstall", "Attribs", "Permissions", "Flags" },
        ["Icons"] = new[] { "Name", "Filename", "WorkingDir", "IconFilename", "Comment", "Parameters", "HotKey", "Components", "Tasks", "Languages", "Check", "BeforeInstall", "AfterInstall", "Flags" },
        ["INI"] = new[] { "Filename", "Section", "Key", "String", "Components", "Tasks", "Languages", "Check", "BeforeInstall", "AfterInstall", "Flags" },
        ["InstallDelete"] = new[] { "Type", "Name", "Components", "Tasks", "Languages", "Check", "Flags" },
        ["UninstallDelete"] = new[] { "Type", "Name", "Components", "Tasks", "Languages", "Check", "Flags" },
        ["Registry"] = new[] { "Root", "Subkey", "ValueType", "ValueName", "ValueData", "ValueIndex", "Permissions", "Components", "Tasks", "Languages", "Check", "BeforeInstall", "AfterInstall", "Flags" },
        ["Run"] = new[] { "Filename", "Parameters", "WorkingDir", "Description", "StatusMsg", "RunOnceId", "Verb", "Components", "Tasks", "Languages", "Check", "BeforeInstall", "AfterInstall", "Flags" },
        ["UninstallRun"] = new[] { "Filename", "Parameters", "WorkingDir", "RunOnceId", "Components", "Tasks", "Languages", "Check", "BeforeInstall", "AfterInstall", "Flags" },
        ["Languages"] = new[] { "Name", "LanguageID", "LanguageCodePage", "MessagesFile", "LicenseFile", "InfoBeforeFile", "InfoAfterFile" },
        ["Messages"] = new[] { "Name", "Value", "Language" },
        ["CustomMessages"] = new[] { "Name", "Value", "Language" }
    };

    public static readonly string[] SectionOrder =
    {
        "Setup", "Languages", "Types", "Components", "Tasks", "Dirs", "Files", "Icons", "INI",
        "InstallDelete", "UninstallDelete", "Registry", "Run", "UninstallRun", "Messages", "CustomMessages", "Code"
    };

    public static string CanonicalSetupKey(string key)
    {
        return CanonicalSetup.TryGetValue(key.Trim(), out var v) ? v : key.Trim();
    }

    public static string CanonicalSection(string name)
    {
        var n = name.Trim();
        foreach (var s in SectionOrder)
            if (string.Equals(s, n, StringComparison.OrdinalIgnoreCase)) return s;
        return n;
    }

    /// <summary>createProject() 里的初始占位 [Code]，构建时视为空以注入同名应用检测。</summary>
    private static readonly string DefaultPlaceholderCode = string.Join("\n", new[]
    {
        "{ 这里可以编写 Pascal 脚本，实现安装前后的自定义逻辑。 }",
        "{ 示例：安装完成后打开官网 }",
        "procedure InitializeWizard();",
        "begin",
        "  { 可在此自定义向导页 }",
        "end;",
        "",
        "function InitializeSetup(): Boolean;",
        "begin",
        "  Result := True;",
        "end;"
    });

    private static readonly string AutoDetectPascal = """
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
  if CompareText(Trim(DisplayName), '__APPNAME__') <> 0 then Exit;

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
""";

    private static string PrepareCode(string? code, string appName, bool autoUpgrade)
    {
        var normalized = (code ?? "").Replace("\r\n", "\n").Trim();
        if (string.Equals(normalized, DefaultPlaceholderCode, StringComparison.Ordinal)) normalized = "";

        // 用户写了同名事件函数时保留用户脚本，避免 Pascal 重复声明；AppId 对齐仍可让
        // Inno Setup 自带的 DisableDirPage=auto 生效。
        var hasConflictingEvent = Regex.IsMatch(normalized,
            @"\b(InitializeWizard|InitializeSetup|ShouldSkipPage|CurPageChanged)\b",
            RegexOptions.IgnoreCase);
        if (!autoUpgrade || hasConflictingEvent) return normalized;

        var detect = AutoDetectPascal.Replace("__APPNAME__", EscapePascal(appName));
        return normalized.Length == 0 ? detect : detect.TrimEnd() + "\n\n" + normalized;
    }

    private static string EscapePascal(string value)
        => (value ?? "").Replace("'", "''");

    public static string Build(ProjectDoc doc, string outputDir, string outputBase)
    {
        var setup = new Dictionary<string, string>(doc.Setup, StringComparer.OrdinalIgnoreCase);
        var languages = doc.Entries.TryGetValue("Languages", out var l) && l.Count > 0
            ? l : new List<Dictionary<string, string>>
            {
                new(StringComparer.OrdinalIgnoreCase)
                {
                    ["Name"] = "chinesesimplified",
                    ["MessagesFile"] = "compiler:Languages\\ChineseSimplified.isl"
                }
            };

        // 确保有简体中文
        if (!languages.Any(x => string.Equals(x.GetValueOrDefault("Name"), "chinesesimplified", StringComparison.OrdinalIgnoreCase)))
        {
            languages = languages.ToList();
            languages.Add(new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
            {
                ["Name"] = "chinesesimplified",
                ["MessagesFile"] = "compiler:Languages\\ChineseSimplified.isl"
            });
        }

        var appName = setup.GetValueOrDefault("AppName");
        if (string.IsNullOrWhiteSpace(appName)) appName = doc.Name;
        setup["AppName"] = appName;
        if (string.IsNullOrWhiteSpace(setup.GetValueOrDefault("AppId")))
            setup["AppId"] = "{{" + Guid.NewGuid().ToString().ToUpperInvariant() + "}";
        if (string.IsNullOrWhiteSpace(setup.GetValueOrDefault("AppVersion")))
            setup["AppVersion"] = "1.0.0";
        if (string.IsNullOrWhiteSpace(setup.GetValueOrDefault("DefaultDirName")))
            setup["DefaultDirName"] = "{autopf}\\" + appName;
        if (string.IsNullOrWhiteSpace(setup.GetValueOrDefault("DefaultGroupName")))
            setup["DefaultGroupName"] = appName;
        if (!setup.ContainsKey("UsePreviousAppDir")) setup["UsePreviousAppDir"] = "yes";
        if (!setup.ContainsKey("DisableDirPage")) setup["DisableDirPage"] = "auto";

        var autoUpgrade = !string.Equals(setup.GetValueOrDefault("UsePreviousAppDir"), "no", StringComparison.OrdinalIgnoreCase)
            && !string.Equals(setup.GetValueOrDefault("DisableDirPage"), "no", StringComparison.OrdinalIgnoreCase);
        if (autoUpgrade)
        {
            // 新建项目会生成新的 AppId；若本机已装有同名旧版，则对齐旧 AppId，
            // 这样 Inno Setup 的 DisableDirPage=auto / UsePreviousAppDir=yes 就能直接命中旧目录。
            var installed = InstalledApps.Find(appName, setup.GetValueOrDefault("AppPublisher"));
            if (!string.IsNullOrWhiteSpace(installed?.AppId))
                setup["AppId"] = installed.AppId;
        }

        if (string.IsNullOrWhiteSpace(setup.GetValueOrDefault("UninstallDisplayName")))
            setup["UninstallDisplayName"] = appName;
        // 旧模板常把卸载显示图标写成不存在的 {app}\App.exe；优先跟随 [Run] 的真实主程序。
        if (string.Equals(setup.GetValueOrDefault("UninstallDisplayIcon"), @"{app}\App.exe", StringComparison.OrdinalIgnoreCase))
        {
            var runExe = doc.Entries.TryGetValue("Run", out var runs)
                ? runs.Select(r => r.GetValueOrDefault("Filename") ?? "").FirstOrDefault(f => f.StartsWith(@"{app}\", StringComparison.OrdinalIgnoreCase) && f.EndsWith(".exe", StringComparison.OrdinalIgnoreCase))
                : null;
            if (!string.IsNullOrWhiteSpace(runExe)) setup["UninstallDisplayIcon"] = runExe;
        }
        if (string.IsNullOrWhiteSpace(setup.GetValueOrDefault("OutputBaseFilename")))
            setup["OutputBaseFilename"] = outputBase;
        // 旧版本或导入脚本可能留下 CreateUninstallRegKey=auto（该指令只接受 yes/no）
        if (setup.TryGetValue("CreateUninstallRegKey", out var curKey) &&
            string.Equals(curKey, "auto", StringComparison.OrdinalIgnoreCase))
            setup["CreateUninstallRegKey"] = string.Equals(setup.GetValueOrDefault("Uninstallable"), "no", StringComparison.OrdinalIgnoreCase) ? "no" : "yes";
        setup["OutputDir"] = outputDir;

        var baseDir = ResolveBaseDir(doc);
        NormalizeSetupPaths(setup, baseDir);
        var finalCode = PrepareCode(doc.Code, appName, autoUpgrade);

        var sb = new StringBuilder();
        sb.AppendLine("; ----------------------------------------------------------------------------");
        sb.AppendLine("; 由 InnoStudio 可视化安装包工作室生成");
        sb.AppendLine("; 项目：" + doc.Name);
        sb.AppendLine("; 生成时间：" + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"));
        sb.AppendLine("; 编译器：内置 Inno Setup（简体中文）");
        sb.AppendLine("; ----------------------------------------------------------------------------");
        sb.AppendLine();

        sb.AppendLine("[Setup]");
        foreach (var key in OrderedKeys(setup.Keys, setup))
        {
            var val = setup[key];
            if (string.IsNullOrEmpty(val)) continue;
            if (key.EndsWith("Color", StringComparison.OrdinalIgnoreCase))
                val = ToInnoColor(val);
            sb.AppendLine(key + "=" + Quote(val));
        }

        foreach (var section in SectionOrder)
        {
            if (section == "Setup") continue;
            if (section == "Code")
            {
                if (!string.IsNullOrWhiteSpace(finalCode))
                {
                    sb.AppendLine();
                    sb.AppendLine("[Code]");
                    sb.AppendLine(finalCode.TrimEnd());
                }
                continue;
            }
            if (section == "Languages")
            {
                if (languages.Count == 0) continue;
                sb.AppendLine();
                sb.AppendLine("[Languages]");
                foreach (var e in languages.OrderBy(x => x.GetValueOrDefault("Name")))
                    WriteEntry(sb, e, EntryOrder["Languages"], baseDir);
                continue;
            }
            if (!doc.Entries.TryGetValue(section, out var entries) || entries.Count == 0) continue;
            sb.AppendLine();
            sb.AppendLine("[" + section + "]");
            foreach (var e in entries)
            {
                if (section == "Files" && string.IsNullOrWhiteSpace(e.GetValueOrDefault("Source"))) continue;
                if (section == "Icons" && string.IsNullOrWhiteSpace(e.GetValueOrDefault("Name"))) continue;
                if (section == "Registry" && string.IsNullOrWhiteSpace(e.GetValueOrDefault("Subkey"))) continue;
                if (section == "Run" && string.IsNullOrWhiteSpace(e.GetValueOrDefault("Filename"))) continue;
                if (section == "UninstallRun" && string.IsNullOrWhiteSpace(e.GetValueOrDefault("Filename"))) continue;
                if (section == "INI" && string.IsNullOrWhiteSpace(e.GetValueOrDefault("Filename"))) continue;
                if (section == "Dirs" && string.IsNullOrWhiteSpace(e.GetValueOrDefault("Name"))) continue;
                if (section == "Messages" && string.IsNullOrWhiteSpace(e.GetValueOrDefault("Name"))) continue;
                if (section == "CustomMessages" && string.IsNullOrWhiteSpace(e.GetValueOrDefault("Name"))) continue;
                WriteEntry(sb, e, EntryOrder.GetValueOrDefault(section), baseDir);
            }
        }

        foreach (var raw in doc.RawSections)
        {
            if (string.IsNullOrWhiteSpace(raw.Text)) continue;
            if (string.Equals(raw.Name, "__preamble", StringComparison.OrdinalIgnoreCase)) continue;
            sb.AppendLine();
            sb.AppendLine("[" + raw.Name + "]");
            sb.AppendLine(raw.Text.TrimEnd());
        }

        if (doc.RawSections.Any(r => r.Name == "__preamble" && !string.IsNullOrWhiteSpace(r.Text)))
        {
            var pre = doc.RawSections.First(r => r.Name == "__preamble").Text.TrimEnd();
            sb.Insert(0, pre + Environment.NewLine);
        }

        return sb.ToString().Replace("\r\n", "\n").Replace("\n", "\r\n");
    }

    private static IEnumerable<string> OrderedKeys(IEnumerable<string> keys, Dictionary<string, string> setup)
    {
        var set = new HashSet<string>(keys, StringComparer.OrdinalIgnoreCase);
        foreach (var k in SetupOrder) if (set.Contains(k)) yield return k;
        foreach (var k in keys) if (!CanonicalSetup.ContainsKey(k)) yield return k;
    }

    private static void WriteEntry(StringBuilder sb, Dictionary<string, string> entry, string[]? order, string baseDir)
    {
        var parts = new List<string>();
        var keys = new List<string>();
        if (order != null) keys.AddRange(order.Where(k => entry.ContainsKey(k)));
        keys.AddRange(entry.Keys.Where(k => !keys.Contains(k, StringComparer.OrdinalIgnoreCase)));
        foreach (var k in keys)
        {
            var v = entry[k];
            if (string.IsNullOrEmpty(v)) continue;
            if (IsPathKey(k)) v = Abs(v, baseDir);
            parts.Add(k + ": " + Quote(v));
        }
        if (parts.Count == 0) return;
        sb.AppendLine(string.Join("; ", parts));
    }

    private static bool IsPathKey(string key) => key is "Source" or "Filename" or "IconFilename" or "WizardImageFile"
        or "WizardSmallImageFile" or "LicenseFile" or "InfoBeforeFile" or "InfoAfterFile" or "SetupIconFile"
        or "UninstallIconFile" or "AppReadmeFile" or "OutputManifestFile" or "UninstallDisplayIcon" or "SignedUninstallerDir" or "SourceDir";

    /// <summary>把界面里的 #RRGGBB 颜色转换为 Inno/Pascal 的 $BBGGRR 字面量。</summary>
    private static string ToInnoColor(string value)
    {
        var v = value.Trim();
        if (!v.StartsWith("#")) return v;
        var hex = v[1..];
        if (hex.Length == 3)
            hex = string.Concat(hex[0], hex[0], hex[1], hex[1], hex[2], hex[2]);
        if (hex.Length != 6 || !Regex.IsMatch(hex, "^[0-9a-fA-F]{6}$")) return v;
        return "$" + hex.Substring(4, 2) + hex.Substring(2, 2) + hex.Substring(0, 2);
    }

    private static void NormalizeSetupPaths(Dictionary<string, string> setup, string baseDir)
    {
        foreach (var key in new[] { "LicenseFile", "InfoBeforeFile", "InfoAfterFile", "SetupIconFile", "AppReadmeFile",
                     "WizardImageFile", "WizardSmallImageFile", "OutputManifestFile", "UninstallIconFile" })
        {
            if (setup.TryGetValue(key, out var v) && !string.IsNullOrWhiteSpace(v))
                setup[key] = Abs(v, baseDir);
        }
        setup["OutputDir"] = Path.GetFullPath(setup["OutputDir"]);
    }

    public static string ResolveBaseDir(ProjectDoc doc)
    {
        if (!string.IsNullOrWhiteSpace(doc.SourcePath) && File.Exists(doc.SourcePath))
            return Path.GetDirectoryName(doc.SourcePath)!;
        return AppPaths.DataRoot;
    }

    public static string Abs(string value, string baseDir)
    {
        var v = value.Trim();
        if (v.Length == 0) return v;
        if (v.StartsWith("{") || v.StartsWith("#") || v.StartsWith("compiler:", StringComparison.OrdinalIgnoreCase)) return v;
        if (Regex.IsMatch(v, @"^[a-zA-Z]:[\\/]") || v.StartsWith(@"\\")) return v.Replace('/', '\\');
        var idx = v.IndexOfAny(new[] { '*', '?' });
        if (idx >= 0)
        {
            var prefix = v[..idx];
            var rest = v[idx..];
            if (prefix.Length == 0) return v;
            var full = Path.GetFullPath(Path.Combine(baseDir, prefix));
            return full + rest;
        }
        try { return Path.GetFullPath(Path.Combine(baseDir, v)); }
        catch { return v; }
    }

    public static string Quote(string value)
    {
        if (value.Length == 0) return "\"\"";
        var need = value[0] == ' ' || value[^1] == ' ' || value.Contains(';') || value.Contains('"') ||
                   value.Contains('\t') || value.Contains('\n') || value.Contains('\r');
        if (!need) return value;
        return "\"" + value.Replace("\"", "\"\"") + "\"";
    }
}
