using System.Text;

namespace InnoStudio.Core;

public sealed class ProjectStore
{
    private static readonly object Gate = new();

    public static List<object> List()
    {
        var items = new List<object>();
        if (!Directory.Exists(AppPaths.ProjectsDir)) return items;
        foreach (var file in Directory.EnumerateFiles(AppPaths.ProjectsDir, "*.json"))
        {
            try
            {
                var doc = Json.Read<ProjectDoc>(file);
                if (doc == null) continue;
                items.Add(new
                {
                    id = doc.Id,
                    name = doc.Name,
                    appName = doc.Setup.TryGetValue("AppName", out var an) ? an : "",
                    appVersion = doc.Setup.TryGetValue("AppVersion", out var av) ? av : "",
                    created = doc.CreatedAt,
                    updated = string.IsNullOrEmpty(doc.UpdatedAt) ? doc.CreatedAt : doc.UpdatedAt,
                    files = doc.Entries.TryGetValue("Files", out var f) ? f.Count : 0,
                    source = doc.SourcePath,
                    setupCount = doc.Setup.Count,
                    entryCount = doc.Entries.Values.Sum(x => x.Count)
                });
            }
            catch
            {
                // ignore broken project files
            }
        }
        return items;
    }

    public static ProjectDoc Get(string id)
    {
        lock (Gate)
        {
            var doc = Json.Read<ProjectDoc>(PathOf(id));
            if (doc == null) throw new InvalidOperationException("项目不存在或已损坏");
            Normalize(doc);
            return doc;
        }
    }

    public static ProjectDoc Save(ProjectDoc doc)
    {
        lock (Gate)
        {
            if (string.IsNullOrWhiteSpace(doc.Id)) doc.Id = Ids.New();
            if (string.IsNullOrWhiteSpace(doc.CreatedAt)) doc.CreatedAt = Naming.NowIso();
            if (string.IsNullOrWhiteSpace(doc.Name)) doc.Name = "未命名项目";
            doc.UpdatedAt = Naming.NowIso();
            if (string.IsNullOrWhiteSpace(doc.Setup.TryGetValue("AppName", out var app) ? app : ""))
                doc.Setup["AppName"] = doc.Name;
            Normalize(doc);
            Json.Write(PathOf(doc.Id), doc);
            return doc;
        }
    }

    public static void Delete(string id)
    {
        lock (Gate)
        {
            var file = PathOf(id);
            if (File.Exists(file)) File.Delete(file);
            var tmp = Path.Combine(AppPaths.TempDir, AppPaths.SafeFileName(id));
            try { if (Directory.Exists(tmp)) Directory.Delete(tmp, true); } catch { }
        }
    }

    public static ProjectDoc Duplicate(string id)
    {
        var src = Get(id);
        src.Id = "";
        src.Name += " 副本";
        src.CreatedAt = "";
        src.UpdatedAt = "";
        return Save(src);
    }

    public static ProjectDoc ImportJson(string path)
    {
        var doc = Json.Read<ProjectDoc>(path) ?? throw new InvalidOperationException("无法读取项目文件");
        doc.Id = "";
        doc.Name = string.IsNullOrWhiteSpace(doc.Name) ? Path.GetFileNameWithoutExtension(path) : doc.Name;
        doc.CreatedAt = "";
        doc.SourcePath = path;
        return Save(doc);
    }

    public static ProjectDoc ImportIss(string path)
    {
        var text = File.ReadAllText(path, Encoding.UTF8);
        if (text.Length > 0 && text[0] == '\uFEFF') text = text[1..];
        var doc = IssParser.Parse(text);
        doc.Name = doc.Setup.TryGetValue("AppName", out var app) && !string.IsNullOrWhiteSpace(app)
            ? app
            : Path.GetFileNameWithoutExtension(path);
        doc.SourcePath = Path.GetFullPath(path);
        doc.CreatedAt = "";
        return Save(doc);
    }

    public static void ExportJson(string id, string path)
    {
        var doc = Get(id);
        Json.Write(path, doc);
    }

    public static void ExportIss(string id, string path)
    {
        var doc = Get(id);
        var outputDir = doc.Setup.TryGetValue("OutputDir", out var od) && !string.IsNullOrWhiteSpace(od)
            ? od
            : AppPaths.OutputDir;
        var baseName = doc.Setup.TryGetValue("OutputBaseFilename", out var ob) && !string.IsNullOrWhiteSpace(ob)
            ? ob
            : AppPaths.SafeFileName(doc.Setup.GetValueOrDefault("AppName", doc.Name), "Setup");
        var script = IssWriter.Build(doc, outputDir, baseName);
        File.WriteAllText(path, script, new UTF8Encoding(true));
    }

    public static string ScriptFor(ProjectDoc doc, string? outputDir = null)
    {
        var od = outputDir ?? (doc.Setup.TryGetValue("OutputDir", out var v) && !string.IsNullOrWhiteSpace(v) ? v : AppPaths.OutputDir);
        var bn = doc.Setup.TryGetValue("OutputBaseFilename", out var b) && !string.IsNullOrWhiteSpace(b)
            ? b : AppPaths.SafeFileName(doc.Setup.GetValueOrDefault("AppName", doc.Name), "Setup");
        return IssWriter.Build(doc, od, bn);
    }

    private static string PathOf(string id) => Path.Combine(AppPaths.ProjectsDir, AppPaths.SafeFileName(id, "project") + ".json");

    private static readonly HashSet<string> EntrySections = new(StringComparer.OrdinalIgnoreCase)
    {
        "Types", "Components", "Tasks", "Dirs", "Files", "Icons", "INI", "InstallDelete",
        "UninstallDelete", "Registry", "Run", "UninstallRun", "Languages", "Messages", "CustomMessages"
    };

    private static void Normalize(ProjectDoc doc)
    {
        var setup = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        if (doc.Setup != null)
        {
            foreach (var kv in doc.Setup)
            {
                var key = IssWriter.CanonicalSetupKey(kv.Key);
                setup[key] = kv.Value ?? "";
            }
        }
        doc.Setup = setup;

        var entries = new Dictionary<string, List<Dictionary<string, string>>>(StringComparer.OrdinalIgnoreCase);
        if (doc.Entries != null)
        {
            foreach (var kv in doc.Entries)
            {
                var name = IssWriter.CanonicalSection(kv.Key);
                var list = kv.Value ?? new List<Dictionary<string, string>>();
                var clean = new List<Dictionary<string, string>>();
                foreach (var e in list)
                {
                    var d = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                    foreach (var p in e) d[p.Key] = p.Value ?? "";
                    if (d.Count > 0) clean.Add(d);
                }
                entries[name] = clean;
            }
        }
        doc.Entries = entries;
        if (string.IsNullOrEmpty(doc.Code)) doc.Code = "";
    }
}
