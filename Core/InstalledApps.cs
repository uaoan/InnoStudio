using Microsoft.Win32;

namespace InnoStudio.Core;

public sealed record InstalledAppInfo(
    string DisplayName,
    string InstallLocation,
    string AppId,
    string RegistryKey,
    bool IsInnoEntry);

/// <summary>
/// 在本机卸载注册表中按显示名称查找已安装应用。
/// 生成的安装包也会内置同类检测逻辑，但编译时先对齐 AppId 能让 Inno Setup
/// 自带的 DisableDirPage=auto / UsePreviousAppDir=yes 立即生效。
/// </summary>
public static class InstalledApps
{
    public static InstalledAppInfo? Find(string? appName, string? publisher = null)
    {
        var name = (appName ?? "").Trim();
        if (name.Length == 0) return null;

        var candidates = new List<InstalledAppInfo>();
        foreach (var view in new[] { RegistryView.Registry64, RegistryView.Registry32 })
        {
            foreach (var hive in new[] { RegistryHive.LocalMachine, RegistryHive.CurrentUser })
            {
                try
                {
                    using var baseKey = RegistryKey.OpenBaseKey(hive, view);
                    using var uninstall = baseKey.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall");
                    if (uninstall == null) continue;
                    foreach (var subName in uninstall.GetSubKeyNames())
                    {
                        try
                        {
                            using var sub = uninstall.OpenSubKey(subName);
                            if (sub == null) continue;
                            var display = ReadString(sub, "DisplayName");
                            if (!string.Equals(display.Trim(), name, StringComparison.OrdinalIgnoreCase)) continue;

                            var oldPublisher = ReadString(sub, "Publisher").Trim();
                            var currentPublisher = (publisher ?? "").Trim();
                            if (currentPublisher.Length > 0 && oldPublisher.Length > 0 &&
                                !string.Equals(oldPublisher, currentPublisher, StringComparison.OrdinalIgnoreCase))
                                continue;

                            var location = FindInstallDir(sub);
                            var appId = AppIdFromSubKey(subName);
                            var isInno = subName.EndsWith("_is1", StringComparison.OrdinalIgnoreCase);
                            candidates.Add(new InstalledAppInfo(display.Trim(), location, appId, subName, isInno));
                        }
                        catch { }
                    }
                }
                catch { }
            }
        }

        // 优先 Inno 的 {AppId}_is1 条目，其次才是目录真实存在的条目。
        return candidates
            .OrderByDescending(x => x.IsInnoEntry ? 100 : 0)
            .ThenByDescending(x => !string.IsNullOrWhiteSpace(x.InstallLocation) && Directory.Exists(x.InstallLocation) ? 20 : 0)
            .ThenByDescending(x => !string.IsNullOrWhiteSpace(x.InstallLocation) ? 5 : 0)
            .FirstOrDefault();
    }

    private static string ReadString(RegistryKey key, string name)
        => key.GetValue(name) as string ?? "";

    private static string FindInstallDir(RegistryKey key)
    {
        var location = ReadString(key, "InstallLocation").Trim();
        if (location.Length > 0 && Directory.Exists(location))
            return location;

        var icon = ReadString(key, "DisplayIcon").Trim();
        var iconDir = DirFromCommand(icon);
        if (iconDir.Length > 0 && Directory.Exists(iconDir)) return iconDir;

        var uninstall = ReadString(key, "UninstallString").Trim();
        var uninstallDir = DirFromCommand(uninstall);
        if (uninstallDir.Length > 0 && Directory.Exists(uninstallDir)) return uninstallDir;

        return location;
    }

    private static string DirFromCommand(string value)
    {
        var s = (value ?? "").Trim();
        if (s.Length == 0) return "";
        if (s.StartsWith("\""))
        {
            var end = s.IndexOf('"', 1);
            if (end > 0) s = s.Substring(1, end - 1);
        }
        else
        {
            var comma = s.IndexOf(',');
            if (comma > 0) s = s.Substring(0, comma);
            var space = s.IndexOf(' ');
            if (space > 0) s = s.Substring(0, space);
        }
        try { return Path.GetDirectoryName(s.Trim()) ?? ""; } catch { return ""; }
    }

    /// <returns>Inno 指令值，例如 {{9C4B2E11-...}；无法识别时返回空。</returns>
    private static string AppIdFromSubKey(string subName)
    {
        var id = subName;
        if (id.EndsWith("_is1", StringComparison.OrdinalIgnoreCase))
            id = id[..^4];
        if (id.StartsWith("{") && id.EndsWith("}"))
            return "{" + id;
        if (Guid.TryParse(id, out var guid))
            return "{{" + guid.ToString().ToUpperInvariant() + "}";
        return "";
    }
}
