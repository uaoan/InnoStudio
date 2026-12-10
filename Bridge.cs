using System.Diagnostics;
using System.Text.Json;
using InnoStudio.Core;

namespace InnoStudio;

public sealed class Bridge
{
    private readonly MainForm _host;
    private readonly Dictionary<string, Func<JsonElement, object?>> _handlers = new();

    public Bridge(MainForm host)
    {
        _host = host;
        Register();
    }

    public void Post(string evt, object? data)
    {
        var payload = new Dictionary<string, object?> { ["event"] = evt, ["data"] = data, ["ts"] = DateTime.Now.Ticks };
        _host.PostJson(JsonSerializer.Serialize(payload, Json.Options));
    }

    public void Handle(string json)
    {
        long id = 0;
        try
        {
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;
            id = root.TryGetProperty("id", out var idEl) ? (idEl.ValueKind == JsonValueKind.Number ? idEl.GetInt64() : 0) : 0;
            var cmd = root.TryGetProperty("cmd", out var c) ? c.GetString() ?? "" : "";
            var data = root.TryGetProperty("data", out var d) ? d : default;
            var handler = _handlers.GetValueOrDefault(cmd);
            if (handler == null)
            {
                Respond(id, false, null, "未知命令：" + cmd);
                return;
            }
            var result = handler(data);
            Respond(id, true, result, null);
        }
        catch (Exception ex)
        {
            Respond(id, false, null, ex.Message);
        }
    }

    private void Respond(long id, bool ok, object? data, string? error)
    {
        var payload = new Dictionary<string, object?>
        {
            ["id"] = id,
            ["ok"] = ok,
            ["data"] = data,
            ["error"] = error
        };
        _host.PostJson(JsonSerializer.Serialize(payload, Json.Options));
    }

    private void Register()
    {
        _handlers["app.info"] = _ =>
        {
            var s = SettingsStore.Get();
            return new
            {
                version = AppVersion(),
                name = "InnoStudio 安装包工作室",
                baseDir = AppPaths.BaseDir,
                dataDir = AppPaths.DataRoot,
                projectsDir = AppPaths.ProjectsDir,
                outputDir = AppPaths.OutputDir,
                logsDir = AppPaths.LogsDir,
                compilerPath = CompilerService.CompilerPath(),
                compilerVersion = CompilerService.CompilerVersion(),
                compilerBundled = CompilerService.IsBundled(),
                innoDir = AppPaths.BundledInnoDir,
                settings = s,
                maximized = _host.WindowState == FormWindowState.Maximized,
                theme = s.Theme
            };
        };

        _handlers["app.openData"] = _ => { FileApi.Open(AppPaths.DataRoot); return null; };
        _handlers["clip.setText"] = d =>
        {
            var text = GetString(d, "text");
            if (string.IsNullOrEmpty(text)) return false;
            if (_host.InvokeRequired)
            {
                _host.Invoke(new Action(() => System.Windows.Forms.Clipboard.SetText(text)));
            }
            else
            {
                System.Windows.Forms.Clipboard.SetText(text);
            }
            return true;
        };
        _handlers["update.check"] = d => UpdateService.Check(GetString(d, "url"));
        _handlers["shell.openUrl"] = d =>
        {
            var url = GetString(d, "url");
            if (!string.IsNullOrWhiteSpace(url)) Process.Start(new ProcessStartInfo { FileName = url, UseShellExecute = true });
            return null;
        };
        _handlers["app.quit"] = _ => { _host.Close(); return null; };

        _handlers["win.minimize"] = _ => { _host.WindowState = FormWindowState.Minimized; return null; };
        _handlers["win.toggleMaximize"] = _ =>
        {
            _host.WindowState = _host.WindowState == FormWindowState.Maximized
                ? FormWindowState.Normal : FormWindowState.Maximized;
            return _host.WindowState == FormWindowState.Maximized;
        };
        _handlers["win.close"] = _ => { _host.Close(); return null; };
        _handlers["win.drag"] = _ => { _host.StartDrag(); return null; };
        _handlers["win.resize"] = d => { _host.StartResize(GetString(d, "edge")); return null; };
        _handlers["win.state"] = _ => _host.WindowState == FormWindowState.Maximized;

        _handlers["projects.list"] = _ => ProjectStore.List();
        _handlers["projects.get"] = d => ProjectStore.Get(GetString(d, "id"));
        _handlers["projects.save"] = d =>
        {
            var doc = Deserialize<ProjectDoc>(d.GetProperty("project"));
            return ProjectStore.Save(doc);
        };
        _handlers["projects.delete"] = d => { ProjectStore.Delete(GetString(d, "id")); return null; };
        _handlers["projects.rename"] = d =>
        {
            var doc = ProjectStore.Get(GetString(d, "id"));
            doc.Name = GetString(d, "name");
            return ProjectStore.Save(doc);
        };
        _handlers["projects.duplicate"] = d => ProjectStore.Duplicate(GetString(d, "id"));
        _handlers["projects.importIss"] = d => ProjectStore.ImportIss(GetString(d, "path"));
        _handlers["projects.importJson"] = d => ProjectStore.ImportJson(GetString(d, "path"));
        _handlers["projects.exportJson"] = d => { ProjectStore.ExportJson(GetString(d, "id"), GetString(d, "path")); return null; };
        _handlers["projects.exportIss"] = d => { ProjectStore.ExportIss(GetString(d, "id"), GetString(d, "path")); return null; };

        _handlers["script.preview"] = d =>
        {
            if (d.TryGetProperty("project", out var pj) && pj.ValueKind == JsonValueKind.Object)
            {
                var doc = Deserialize<ProjectDoc>(pj);
                return ProjectStore.ScriptFor(doc);
            }
            var id = GetString(d, "id");
            return ProjectStore.ScriptFor(ProjectStore.Get(id));
        };

        _handlers["build.start"] = d =>
        {
            ProjectDoc doc;
            if (d.TryGetProperty("project", out var pj) && pj.ValueKind == JsonValueKind.Object)
                doc = ProjectStore.Save(Deserialize<ProjectDoc>(pj));
            else doc = ProjectStore.Get(GetString(d, "id"));
            var job = CompilerService.Start(doc, Post);
            return new { jobId = job.Id, script = job.ScriptPath, output = job.OutputFile, outputDir = job.OutputDir };
        };
        _handlers["build.cancel"] = _ => { CompilerService.Cancel(); return null; };
        _handlers["build.status"] = _ =>
        {
            var job = CompilerService.Current;
            if (job == null) return null;
            return new
            {
                jobId = job.Id,
                running = job.Running,
                success = job.Success,
                message = job.Message,
                outputFile = job.OutputFile,
                durationMs = job.DurationMs,
                log = job.Log.ToString()
            };
        };

        _handlers["history.list"] = _ =>
        {
            return HistoryStore.List().Select(x => new
            {
                x.Id, x.ProjectId, x.ProjectName, x.AppName, x.AppVersion, x.OutputFile, x.SizeBytes,
                x.Success, x.Message, x.StartedAt, x.DurationMs, x.ExitCode, x.LogFile,
                exists = !string.IsNullOrEmpty(x.OutputFile) && File.Exists(x.OutputFile),
                outputDir = x.OutputFile == null ? "" : Path.GetDirectoryName(x.OutputFile) ?? ""
            }).ToList();
        };
        _handlers["history.delete"] = d => { HistoryStore.Delete(GetString(d, "id")); return null; };
        _handlers["history.clear"] = _ => { HistoryStore.Clear(); return null; };
        _handlers["history.log"] = d => HistoryStore.ReadLog(GetString(d, "id"));

        _handlers["settings.get"] = _ => SettingsStore.Get();
        _handlers["settings.set"] = d => SettingsStore.Set(Deserialize<AppSettings>(d.GetProperty("settings")));

        _handlers["fs.list"] = d => FileApi.List(GetString(d, "path"));
        _handlers["fs.findExe"] = d => FileApi.FindExe(GetString(d, "path"));
        _handlers["fs.extractIcon"] = d => FileApi.ExtractIcon(GetString(d, "path"));
        _handlers["fs.exists"] = d => FileApi.Exists(GetString(d, "path"));
        _handlers["fs.stat"] = d => FileApi.Stat(GetString(d, "path"));
        _handlers["fs.open"] = d => { FileApi.Open(GetString(d, "path")); return null; };
        _handlers["fs.reveal"] = d => { FileApi.Reveal(GetString(d, "path")); return null; };
        _handlers["fs.readText"] = d => FileApi.ReadText(GetString(d, "path"));
        _handlers["fs.writeText"] = d => { FileApi.WriteText(GetString(d, "path"), GetString(d, "content")); return null; };
        _handlers["fs.mkdir"] = d => { FileApi.Mkdir(GetString(d, "path")); return null; };
        _handlers["fs.defaults"] = _ => FileApi.Defaults();
        _handlers["fs.parent"] = d =>
        {
            var p = GetString(d, "path");
            return Directory.Exists(p) ? Directory.GetParent(Path.GetFullPath(p))?.FullName ?? "" : "";
        };
    }

    private static string GetString(JsonElement data, string name)
    {
        if (data.ValueKind != JsonValueKind.Object) return "";
        if (!data.TryGetProperty(name, out var v)) return "";
        return v.ValueKind == JsonValueKind.String ? v.GetString() ?? "" : v.ToString();
    }

    /// <summary>程序版本取自程序集，避免与 csproj 里的版本号不同步。</summary>
    private static string AppVersion()
    {
        var asm = System.Reflection.Assembly.GetExecutingAssembly();
        var info = asm.GetCustomAttributes(typeof(System.Reflection.AssemblyInformationalVersionAttribute), false)
            .OfType<System.Reflection.AssemblyInformationalVersionAttribute>()
            .FirstOrDefault()?.InformationalVersion;
        if (!string.IsNullOrWhiteSpace(info))
        {
            var v = info.Split('+')[0].Trim();
            if (v.Length > 0) return v;
        }
        var ver = asm.GetName().Version;
        if (ver == null) return "1.0.0";
        return $"{ver.Major}.{ver.Minor}.{Math.Max(ver.Build, 0)}";
    }

    private static T Deserialize<T>(JsonElement element)
    {
        var obj = JsonSerializer.Deserialize<T>(element.GetRawText(), Json.Options);
        if (obj == null) throw new InvalidOperationException("数据格式不正确");
        return obj;
    }
}
