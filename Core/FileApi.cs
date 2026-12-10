using System.Diagnostics;
using System.Drawing;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Win32;

namespace InnoStudio.Core;

public static class FileApi
{
    public static object Defaults()
    {
        return new
        {
            desktop = Environment.GetFolderPath(Environment.SpecialFolder.Desktop),
            documents = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments),
            downloads = DownloadsFolder(),
            pictures = Environment.GetFolderPath(Environment.SpecialFolder.MyPictures),
            music = Environment.GetFolderPath(Environment.SpecialFolder.MyMusic),
            videos = Environment.GetFolderPath(Environment.SpecialFolder.MyVideos),
            output = AppPaths.OutputDir,
            projects = AppPaths.ProjectsDir,
            data = AppPaths.DataRoot,
            baseDir = AppPaths.BaseDir,
            logs = AppPaths.LogsDir
        };
    }

    /// <summary>下载目录可能被用户重定向到 OneDrive 或其他盘，优先读取系统 Shell Folders。</summary>
    private static string DownloadsFolder()
    {
        try
        {
            using var key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Explorer\Shell Folders");
            var value = key?.GetValue("{374DE290-123F-4565-9164-39C4925E467B}") as string;
            if (!string.IsNullOrWhiteSpace(value) && Directory.Exists(value)) return value;
        }
        catch { }
        var fallback = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads");
        return Directory.Exists(fallback) ? fallback : Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
    }

    public static object Stat(string? path)
    {
        if (string.IsNullOrWhiteSpace(path)) return new { exists = false, isDir = false, path = "", name = "" };
        try
        {
            var full = Path.GetFullPath(path);
            if (Directory.Exists(full))
                return new { exists = true, isDir = true, path = full, name = Path.GetFileName(full.TrimEnd('\\')), size = 0L };
            if (File.Exists(full))
                return new { exists = true, isDir = false, path = full, name = Path.GetFileName(full), size = new FileInfo(full).Length };
            return new { exists = false, isDir = false, path = full, name = Path.GetFileName(full), size = 0L };
        }
        catch
        {
            return new { exists = false, isDir = false, path = path, name = "" };
        }
    }


    public static object List(string? path)
    {
        if (string.IsNullOrWhiteSpace(path))
        {
            var drives = new List<object>();
            foreach (var d in DriveInfo.GetDrives())
            {
                if (!d.IsReady) continue;
                drives.Add(new { name = d.Name.TrimEnd('\\'), path = d.Name, drive = d.Name.TrimEnd('\\'), total = d.TotalSize, free = d.TotalFreeSpace });
            }
            return new { path = "", parent = "", name = "此电脑", isRoot = true, dirs = drives, files = Array.Empty<object>() };
        }

        var full = Path.GetFullPath(path);
        if (!Directory.Exists(full)) throw new InvalidOperationException("文件夹不存在：" + full);
        var dirs = new List<object>();
        foreach (var d in Directory.EnumerateDirectories(full))
        {
            var info = new DirectoryInfo(d);
            dirs.Add(new { name = info.Name, path = info.FullName, modified = info.LastWriteTime.ToString("yyyy-MM-dd HH:mm") });
        }
        var files = new List<object>();
        foreach (var f in Directory.EnumerateFiles(full))
        {
            var info = new FileInfo(f);
            files.Add(new
            {
                name = info.Name,
                path = info.FullName,
                size = info.Length,
                modified = info.LastWriteTime.ToString("yyyy-MM-dd HH:mm"),
                ext = info.Extension.TrimStart('.').ToLowerInvariant()
            });
        }
        dirs.Sort((a, b) => string.Compare(((dynamic)a).name, ((dynamic)b).name, StringComparison.OrdinalIgnoreCase));
        files.Sort((a, b) => string.Compare(((dynamic)a).name, ((dynamic)b).name, StringComparison.OrdinalIgnoreCase));
        var parent = Directory.GetParent(full)?.FullName ?? "";
        return new { path = full, parent, name = Path.GetFileName(full.TrimEnd('\\')), isRoot = false, dirs, files };
    }

    public static object FindExe(string? path)
    {
        if (string.IsNullOrWhiteSpace(path)) return new { path = "", exes = Array.Empty<object>(), truncated = false };
        var root = Path.GetFullPath(path);
        if (!Directory.Exists(root)) throw new InvalidOperationException("文件夹不存在：" + root);

        var list = new List<object>();
        var stack = new Stack<string>();
        stack.Push(root);
        var truncated = false;
        while (stack.Count > 0)
        {
            var current = stack.Pop();
            try
            {
                foreach (var file in Directory.EnumerateFiles(current))
                {
                    if (!string.Equals(Path.GetExtension(file), ".exe", StringComparison.OrdinalIgnoreCase)) continue;
                    var info = new FileInfo(file);
                    list.Add(new
                    {
                        name = info.Name,
                        path = info.FullName,
                        relative = Path.GetRelativePath(root, file).Replace('/', '\\'),
                        size = info.Length,
                        modified = info.LastWriteTime.ToString("yyyy-MM-dd HH:mm")
                    });
                    if (list.Count >= 300) { truncated = true; break; }
                }
            }
            catch { }
            if (truncated) break;

            try
            {
                foreach (var dir in Directory.EnumerateDirectories(current))
                {
                    try
                    {
                        var di = new DirectoryInfo(dir);
                        if ((di.Attributes & FileAttributes.ReparsePoint) != 0) continue;
                        stack.Push(di.FullName);
                    }
                    catch { }
                }
            }
            catch { }
        }

        list.Sort((a, b) => string.Compare(((dynamic)a).relative, ((dynamic)b).relative, StringComparison.OrdinalIgnoreCase));
        return new { path = root, exes = list, truncated };
    }

    /// <summary>提取 EXE 的原始关联图标并保存为 Inno Setup 可用的 .ico。</summary>
    public static object ExtractIcon(string? exePath)
    {
        if (string.IsNullOrWhiteSpace(exePath) || !File.Exists(exePath))
            throw new InvalidOperationException("EXE 文件不存在");
        var full = Path.GetFullPath(exePath);
        using var source = Icon.ExtractAssociatedIcon(full);
        if (source == null) throw new InvalidOperationException("无法读取该 EXE 的图标");

        var iconDir = Path.Combine(AppPaths.DataRoot, "icons");
        Directory.CreateDirectory(iconDir);
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(full))).Substring(0, 8).ToLowerInvariant();
        var name = AppPaths.SafeFileName(Path.GetFileNameWithoutExtension(full), "app");
        var target = Path.Combine(iconDir, name + "-" + hash + ".ico");
        using (var stream = File.Create(target)) source.Save(stream);
        return new
        {
            path = target,
            source = full,
            size = new FileInfo(target).Length,
            name = Path.GetFileName(target)
        };
    }

    public static string ReadText(string path)
    {
        if (!File.Exists(path)) throw new InvalidOperationException("文件不存在");
        var fi = new FileInfo(path);
        if (fi.Length > 5 * 1024 * 1024) throw new InvalidOperationException("文件过大，无法预览");
        return File.ReadAllText(path);
    }

    public static void WriteText(string path, string content)
    {
        var dir = Path.GetDirectoryName(path);
        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
        File.WriteAllText(path, content, new System.Text.UTF8Encoding(true));
    }

    public static void Mkdir(string path) => Directory.CreateDirectory(Path.GetFullPath(path));

    public static bool Exists(string path) => File.Exists(path) || Directory.Exists(path);

    public static void Open(string path)
    {
        if (string.IsNullOrWhiteSpace(path)) return;
        Process.Start(new ProcessStartInfo { FileName = path, UseShellExecute = true });
    }

    public static void Reveal(string path)
    {
        if (string.IsNullOrWhiteSpace(path)) return;
        if (Directory.Exists(path))
            Process.Start(new ProcessStartInfo { FileName = path, UseShellExecute = true });
        else if (File.Exists(path))
            Process.Start("explorer.exe", "/select,\"" + path + "\"");
    }
}
