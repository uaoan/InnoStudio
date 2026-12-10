using System.Diagnostics;
using System.Text;

namespace InnoStudio.Core;

public sealed class CompileJob
{
    public string Id { get; set; } = "";
    public string ProjectId { get; set; } = "";
    public string ProjectName { get; set; } = "";
    public string AppName { get; set; } = "";
    public string AppVersion { get; set; } = "";
    public string ScriptPath { get; set; } = "";
    public string OutputDir { get; set; } = "";
    public string OutputBase { get; set; } = "";
    public string OutputFile { get; set; } = "";
    public bool Running { get; set; }
    public bool Success { get; set; }
    public string Message { get; set; } = "";
    public int ExitCode { get; set; }
    public DateTime StartedAt { get; set; }
    public long DurationMs { get; set; }
    public StringBuilder Log { get; } = new();
    public Process? Process { get; set; }
}

public static class CompilerService
{
    private static readonly object Gate = new();
    private static CompileJob? _current;

    public static string CompilerPath()
    {
        var s = SettingsStore.Get();
        if (!string.IsNullOrWhiteSpace(s.CompilerPath) && File.Exists(s.CompilerPath)) return s.CompilerPath;
        var bundled = Path.Combine(AppPaths.BundledInnoDir, "ISCC.exe");
        if (File.Exists(bundled)) return bundled;
        foreach (var p in new[]
                 {
                     Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Inno Setup 6", "ISCC.exe"),
                     Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Inno Setup 6", "ISCC.exe")
                 })
            if (File.Exists(p)) return p;
        return "";
    }

    public static string CompilerVersion()
    {
        var path = CompilerPath();
        if (string.IsNullOrEmpty(path) || !File.Exists(path)) return "";
        try
        {
            var marker = Path.Combine(Path.GetDirectoryName(path) ?? "", "version.txt");
            if (File.Exists(marker))
            {
                var marked = File.ReadAllText(marker).Trim();
                if (!string.IsNullOrWhiteSpace(marked)) return marked;
            }
            var vi = FileVersionInfo.GetVersionInfo(path);
            var v = vi.ProductVersion ?? vi.FileVersion ?? "";
            var sp = v.IndexOf(' ');
            if (sp > 0) v = v[..sp];
            v = v.Trim();
            return v == "0.0.0.0" ? "" : v;
        }
        catch { return ""; }
    }

    public static bool IsBundled() =>
        string.Equals(Path.GetFullPath(CompilerPath()), Path.GetFullPath(Path.Combine(AppPaths.BundledInnoDir, "ISCC.exe")),
            StringComparison.OrdinalIgnoreCase);

    public static CompileJob? Current
    {
        get { lock (Gate) return _current; }
    }

    public static CompileJob Start(ProjectDoc doc, Action<string, object?> emit)
    {
        lock (Gate)
        {
            if (_current is { Running: true })
                throw new InvalidOperationException("已有编译任务正在进行，请稍候");
        }

        var iscc = CompilerPath();
        if (string.IsNullOrEmpty(iscc) || !File.Exists(iscc))
            throw new InvalidOperationException("未找到 Inno Setup 编译器（ISCC.exe），请在内置资源或设置中指定路径");

        var job = new CompileJob
        {
            Id = Ids.New("b"),
            ProjectId = doc.Id,
            ProjectName = doc.Name,
            AppName = doc.Setup.GetValueOrDefault("AppName", doc.Name),
            AppVersion = doc.Setup.GetValueOrDefault("AppVersion", ""),
            StartedAt = DateTime.Now
        };

        var outputDir = doc.Setup.GetValueOrDefault("OutputDir", "").Trim();
        if (string.IsNullOrWhiteSpace(outputDir)) outputDir = SettingsStore.Get().DefaultOutputDir;
        if (!Path.IsPathRooted(outputDir)) outputDir = Path.GetFullPath(Path.Combine(AppPaths.OutputDir, outputDir));
        Directory.CreateDirectory(outputDir);
        job.OutputDir = outputDir;

        var baseName = doc.Setup.GetValueOrDefault("OutputBaseFilename", "").Trim();
        if (string.IsNullOrWhiteSpace(baseName)) baseName = AppPaths.SafeFileName(job.AppName, "Setup");
        baseName = AppPaths.SafeFileName(baseName, "Setup");
        job.OutputBase = baseName;

        var tempDir = Path.Combine(AppPaths.TempDir, AppPaths.SafeFileName(doc.Id));
        Directory.CreateDirectory(tempDir);
        var scriptPath = Path.Combine(tempDir, AppPaths.SafeFileName(baseName) + ".iss");
        var script = IssWriter.Build(doc, outputDir, baseName);
        File.WriteAllText(scriptPath, script, new UTF8Encoding(true));
        job.ScriptPath = scriptPath;
        job.OutputFile = Path.Combine(outputDir, baseName + ".exe");

        var compilerDir = Path.GetDirectoryName(iscc)!;
        var psi = new ProcessStartInfo
        {
            FileName = iscc,
            Arguments = "/Qp \"" + scriptPath + "\"",
            WorkingDirectory = compilerDir,
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            StandardOutputEncoding = Encoding.UTF8,
            StandardErrorEncoding = Encoding.UTF8
        };

        var proc = new Process { StartInfo = psi, EnableRaisingEvents = true };
        job.Process = proc;
        job.Running = true;

        void Append(string? line, bool err)
        {
            if (line == null) return;
            lock (job.Log) job.Log.AppendLine(line);
            emit("build.log", new { jobId = job.Id, line, level = err ? "error" : "info" });
        }

        proc.OutputDataReceived += (_, e) => Append(e.Data, false);
        proc.ErrorDataReceived += (_, e) => Append(e.Data, true);

        emit("build.state", new { jobId = job.Id, phase = "compiling", message = "正在调用 Inno Setup 编译器…", script = scriptPath, output = job.OutputFile });

        proc.Start();
        proc.BeginOutputReadLine();
        proc.BeginErrorReadLine();

        _current = job;

        Task.Run(() =>
        {
            try
            {
                proc.WaitForExit();
                job.ExitCode = proc.ExitCode;
            }
            catch (Exception ex)
            {
                job.Message = ex.Message;
            }
            finally
            {
                job.Running = false;
                job.DurationMs = (long)(DateTime.Now - job.StartedAt).TotalMilliseconds;
                lock (job.Log)
                {
                    var log = job.Log.ToString();
                    var parsed = TryParseOutputFile(log, job.OutputDir, job.OutputBase);
                    if (!string.IsNullOrEmpty(parsed)) job.OutputFile = parsed;
                    job.Success = job.ExitCode == 0 && File.Exists(job.OutputFile);
                    if (!job.Success && string.IsNullOrEmpty(job.Message))
                        job.Message = ExtractError(log);
                    if (string.IsNullOrEmpty(job.Message))
                        job.Message = job.Success ? "编译成功" : "编译失败，请查看日志";
                    var record = new BuildRecord
                    {
                        Id = job.Id,
                        ProjectId = job.ProjectId,
                        ProjectName = job.ProjectName,
                        AppName = AppNameOf(job),
                        AppVersion = job.AppVersion,
                        OutputFile = job.OutputFile,
                        Success = job.Success,
                        Message = job.Message,
                        StartedAt = job.StartedAt.ToString("yyyy-MM-dd'T'HH:mm:ss"),
                        DurationMs = job.DurationMs,
                        ExitCode = job.ExitCode,
                        LogFile = Path.Combine(AppPaths.LogsDir, job.Id + ".log"),
                        SizeBytes = File.Exists(job.OutputFile) ? new FileInfo(job.OutputFile).Length : 0
                    };
                    try
                    {
                        File.WriteAllText(record.LogFile, log, new UTF8Encoding(false));
                        HistoryStore.Add(record);
                    }
                    catch { }
                }
                emit("build.done", new
                {
                    jobId = job.Id,
                    success = job.Success,
                    exitCode = job.ExitCode,
                    message = job.Message,
                    outputFile = job.OutputFile,
                    sizeBytes = File.Exists(job.OutputFile) ? new FileInfo(job.OutputFile).Length : 0,
                    durationMs = job.DurationMs,
                    outputDir = job.OutputDir,
                    log = job.Log.ToString()
                });
                try { proc.Dispose(); } catch { }
            }
        });

        return job;
    }

    private static string AppNameOf(CompileJob job) => job.AppName;

    public static void Cancel()
    {
        CompileJob? job;
        lock (Gate) job = _current;
        if (job is { Running: true })
        {
            try { job.Process?.Kill(true); } catch { }
        }
    }

    private static string ExtractError(string log)
    {
        var lines = log.Split('\n');
        var errors = lines.Where(l => l.Contains("Error", StringComparison.OrdinalIgnoreCase) ||
                                       l.Contains("错误", StringComparison.OrdinalIgnoreCase)).Select(l => l.Trim()).Where(l => l.Length > 0).ToList();
        if (errors.Count > 0) return errors[^1];
        var last = lines.Select(l => l.Trim()).Where(l => l.Length > 0).LastOrDefault();
        return last ?? "编译失败";
    }

    private static string TryParseOutputFile(string log, string outputDir, string baseName)
    {
        var lines = log.Replace("\r\n", "\n").Split('\n');
        for (var i = 0; i < lines.Length; i++)
        {
            var l = lines[i].Trim();
            if (l.StartsWith("Resulting Setup program filename is", StringComparison.OrdinalIgnoreCase))
            {
                for (var j = i + 1; j < lines.Length; j++)
                {
                    var cand = lines[j].Trim().Trim('"');
                    if (cand.Length == 0) continue;
                    var full = Path.IsPathRooted(cand) ? cand : Path.GetFullPath(Path.Combine(outputDir, cand));
                    if (File.Exists(full)) return full;
                    break;
                }
            }
        }
        var expected = Path.Combine(outputDir, baseName + ".exe");
        return File.Exists(expected) ? expected : "";
    }
}
