using System.Net.Http;
using System.Text.Json;

namespace InnoStudio.Core;

/// <summary>远程更新检查：下载 update_info.json 并返回统一的字段。</summary>
public static class UpdateService
{
    public const string DefaultFeedUrl = "https://raw.githubusercontent.com/uaoan/InnoStudio/main/json/update_info.json";

    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(12) };

    public static object Check(string? feedUrl)
    {
        var url = string.IsNullOrWhiteSpace(feedUrl) ? DefaultFeedUrl : feedUrl.Trim();
        try
        {
            using var req = new HttpRequestMessage(HttpMethod.Get, url);
            // raw.githubusercontent.com 走缓存分支，加 no-cache 拿到最新 JSON
            req.Headers.CacheControl = new System.Net.Http.Headers.CacheControlHeaderValue { NoCache = true };
            req.Headers.UserAgent.ParseAdd("InnoStudio-UpdateChecker/1.0");
            using var res = Http.Send(req);
            if (!res.IsSuccessStatusCode)
                return new { ok = false, url, error = "服务器返回 " + (int)res.StatusCode };
            var text = new StreamReader(res.Content.ReadAsStream()).ReadToEnd();
            using var doc = JsonDocument.Parse(text);
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
                return new { ok = false, url, error = "更新信息格式不正确" };

            return new
            {
                ok = true,
                url,
                version = Pick(root, "version", "latest_version", "latestVersion", "tag_name", "tag"),
                title = Pick(root, "update_title", "title", "name"),
                desc = Pick(root, "update_desc", "notes", "changelog", "content", "description", "body"),
                date = Pick(root, "update_date", "date", "release_date", "published_at"),
                downloadUrl = Pick(root, "download_url", "downloadUrl", "url", "download", "html_url", "website"),
                force = Pick(root, "force", "mandatory", "required")
            };
        }
        catch (Exception ex)
        {
            return new { ok = false, url, error = ex.Message };
        }
    }

    private static string Pick(JsonElement root, params string[] names)
    {
        foreach (var name in names)
        {
            if (!root.TryGetProperty(name, out var v)) continue;
            if (v.ValueKind == JsonValueKind.String) return v.GetString() ?? "";
            if (v.ValueKind == JsonValueKind.Number) return v.ToString();
            if (v.ValueKind == JsonValueKind.True) return "true";
            if (v.ValueKind == JsonValueKind.False) return "false";
        }
        return "";
    }
}
