namespace InnoStudio.Core;

public static class SettingsStore
{
    private static readonly object Gate = new();

    public static AppSettings Get()
    {
        lock (Gate)
        {
            var s = Json.Read<AppSettings>(AppPaths.SettingsFile) ?? new AppSettings();
            if (string.IsNullOrWhiteSpace(s.DefaultOutputDir)) s.DefaultOutputDir = AppPaths.OutputDir;
            return s;
        }
    }

    public static AppSettings Set(AppSettings settings)
    {
        lock (Gate)
        {
            if (string.IsNullOrWhiteSpace(settings.DefaultOutputDir)) settings.DefaultOutputDir = AppPaths.OutputDir;
            if (settings.EditorFontSize < 10 || settings.EditorFontSize > 24) settings.EditorFontSize = 13;
            Json.Write(AppPaths.SettingsFile, settings);
            return settings;
        }
    }
}

public static class HistoryStore
{
    private static readonly object Gate = new();

    public static List<BuildRecord> List()
    {
        lock (Gate)
        {
            return Json.Read<List<BuildRecord>>(AppPaths.HistoryFile) ?? new List<BuildRecord>();
        }
    }

    public static BuildRecord Add(BuildRecord record)
    {
        lock (Gate)
        {
            var list = Json.Read<List<BuildRecord>>(AppPaths.HistoryFile) ?? new List<BuildRecord>();
            list.Insert(0, record);
            if (list.Count > 300) list = list.Take(300).ToList();
            Json.Write(AppPaths.HistoryFile, list);
            return record;
        }
    }

    public static void Delete(string id)
    {
        lock (Gate)
        {
            var list = Json.Read<List<BuildRecord>>(AppPaths.HistoryFile) ?? new List<BuildRecord>();
            list.RemoveAll(x => x.Id == id);
            Json.Write(AppPaths.HistoryFile, list);
        }
    }

    public static void Clear()
    {
        lock (Gate)
        {
            Json.Write(AppPaths.HistoryFile, new List<BuildRecord>());
        }
    }

    public static string ReadLog(string id)
    {
        var rec = List().FirstOrDefault(x => x.Id == id);
        if (rec == null || string.IsNullOrWhiteSpace(rec.LogFile)) return "";
        return File.Exists(rec.LogFile) ? File.ReadAllText(rec.LogFile) : "";
    }
}
