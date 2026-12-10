using System.Text.Json;
using System.Text.Json.Serialization;

namespace InnoStudio.Core;

public sealed class AppPaths
{
    public static readonly string BaseDir = AppContext.BaseDirectory;
    public static readonly string DataRoot = ResolveDataRoot();
    public static readonly string ProjectsDir = Ensure("projects");
    public static readonly string OutputDir = Ensure("output");
    public static readonly string TempDir = Ensure("temp");
    public static readonly string LogsDir = Ensure("logs");
    public static readonly string WebViewDir = Ensure("webview");
    public static readonly string SettingsFile = Path.Combine(DataRoot, "settings.json");
    public static readonly string HistoryFile = Path.Combine(DataRoot, "history.json");
    public static readonly string wwwroot = Path.Combine(BaseDir, "wwwroot");
    public static readonly string BundledInnoDir = Path.Combine(BaseDir, "Resources", "InnoSetup");

    private static string ResolveDataRoot()
    {
        try
        {
            var p = Path.Combine(BaseDir, "Data");
            Directory.CreateDirectory(p);
            var probe = Path.Combine(p, ".write-test");
            File.WriteAllText(probe, "ok");
            File.Delete(probe);
            return p;
        }
        catch
        {
            var p = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "InnoStudio");
            Directory.CreateDirectory(p);
            return p;
        }
    }

    private static string Ensure(string name)
    {
        var p = Path.Combine(DataRoot, name);
        Directory.CreateDirectory(p);
        return p;
    }

    public static string SafeFileName(string? name, string fallback = "未命名")
    {
        var s = (name ?? "").Trim();
        if (string.IsNullOrWhiteSpace(s)) s = fallback;
        foreach (var c in Path.GetInvalidFileNameChars()) s = s.Replace(c, '_');
        s = s.Replace('\\', '_').Replace('/', '_');
        if (s.Length > 80) s = s[..80];
        return s.Trim();
    }
}

public sealed class RawSection
{
    public string Name { get; set; } = "";
    public string Text { get; set; } = "";
}

public sealed class ProjectDoc
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string CreatedAt { get; set; } = "";
    public string UpdatedAt { get; set; } = "";
    public Dictionary<string, string> Setup { get; set; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, List<Dictionary<string, string>>> Entries { get; set; } = new(StringComparer.OrdinalIgnoreCase);
    public List<RawSection> RawSections { get; set; } = new();
    public string Code { get; set; } = "";
    public string SourcePath { get; set; } = "";
    public string Notes { get; set; } = "";
    public bool UseExeIcon { get; set; }
    public string ExeIconSource { get; set; } = "";
    public string ExeIconPath { get; set; } = "";
}

public sealed class AppSettings
{
    public string CompilerPath { get; set; } = "";
    public string DefaultOutputDir { get; set; } = "";
    public string Theme { get; set; } = "dark";
    public string LastProjectId { get; set; } = "";
    public int EditorFontSize { get; set; } = 13;
    public bool AutoSave { get; set; } = true;
    public bool ShowPreview { get; set; } = true;
    public bool ShowBuildConsole { get; set; } = true;
    public bool SimpleMode { get; set; } = true;
}

public sealed class BuildRecord
{
    public string Id { get; set; } = "";
    public string ProjectId { get; set; } = "";
    public string ProjectName { get; set; } = "";
    public string AppName { get; set; } = "";
    public string AppVersion { get; set; } = "";
    public string OutputFile { get; set; } = "";
    public long SizeBytes { get; set; }
    public bool Success { get; set; }
    public string Message { get; set; } = "";
    public string StartedAt { get; set; } = "";
    public long DurationMs { get; set; }
    public int ExitCode { get; set; }
    public string LogFile { get; set; } = "";
}

public static class Json
{
    public static readonly JsonSerializerOptions Options = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        WriteIndented = true,
        Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public static T? Read<T>(string path) where T : class
    {
        if (!File.Exists(path)) return null;
        var text = File.ReadAllText(path);
        if (string.IsNullOrWhiteSpace(text)) return null;
        return JsonSerializer.Deserialize<T>(text, Options);
    }

    public static void Write<T>(string path, T value) where T : class
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var tmp = path + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(value, Options), new System.Text.UTF8Encoding(false));
        File.Copy(tmp, path, true);
        File.Delete(tmp);
    }
}

public static class Ids
{
    public static string New(string prefix = "p")
    {
        return prefix + "_" + DateTime.Now.ToString("yyyyMMddHHmmss") + "_" + Random.Shared.Next(1000, 9999);
    }
}

public static class Naming
{
    public static string NowIso() => DateTime.Now.ToString("yyyy-MM-dd'T'HH:mm:ss");
}
