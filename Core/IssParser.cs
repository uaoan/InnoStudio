using System.Text;

namespace InnoStudio.Core;

public static class IssParser
{
    private static readonly HashSet<string> SetupLike = new(StringComparer.OrdinalIgnoreCase) { "Setup" };

    public static ProjectDoc Parse(string text)
    {
        var doc = new ProjectDoc();
        var lines = text.Replace("\r\n", "\n").Replace('\r', '\n').Split('\n');
        string? section = null;
        var buf = new List<string>();
        var preamble = new StringBuilder();

        void Flush()
        {
            if (section == null) { buf.Clear(); return; }
            var name = section;
            var content = string.Join("\n", buf);
            buf.Clear();
            if (name.Equals("Setup", StringComparison.OrdinalIgnoreCase))
                ParseSetup(content, doc);
            else if (name.Equals("Code", StringComparison.OrdinalIgnoreCase))
                doc.Code = TrimCode(content);
            else if (name.Equals("Messages", StringComparison.OrdinalIgnoreCase) ||
                     name.Equals("CustomMessages", StringComparison.OrdinalIgnoreCase) ||
                     name.Equals("Languages", StringComparison.OrdinalIgnoreCase) ||
                     IssWriter.EntryOrder.ContainsKey(name))
                doc.Entries[name] = ParseEntries(content);
            else
            {
                var n = name;
                var existing = doc.RawSections.FirstOrDefault(x => x.Name.Equals(n, StringComparison.OrdinalIgnoreCase));
                if (existing != null) existing.Text += "\n" + content.TrimEnd();
                else doc.RawSections.Add(new RawSection { Name = n, Text = content.TrimEnd() });
            }
        }

        foreach (var rawLine in lines)
        {
            var line = rawLine;
            var trimmed = line.Trim();
            if (trimmed.StartsWith("[") && trimmed.EndsWith("]") && !trimmed.StartsWith("[{"))
            {
                Flush();
                section = trimmed[1..^1].Trim();
                continue;
            }

            if (section == null)
            {
                if (string.IsNullOrWhiteSpace(line)) continue;
                preamble.AppendLine(line);
                continue;
            }

            if (section.Equals("Code", StringComparison.OrdinalIgnoreCase))
            {
                buf.Add(line);
                continue;
            }

            var t = line.Trim();
            if (t.StartsWith(";")) continue;
            buf.Add(line);
        }
        Flush();

        if (preamble.Length > 0)
            doc.RawSections.Add(new RawSection { Name = "__preamble", Text = preamble.ToString().TrimEnd() });

        if (string.IsNullOrWhiteSpace(doc.Setup.GetValueOrDefault("AppName")))
            doc.Setup["AppName"] = "导入的安装包";
        return doc;
    }

    private static string TrimCode(string content)
    {
        var s = content.Trim('\n', '\r');
        return s;
    }

    private static void ParseSetup(string content, ProjectDoc doc)
    {
        foreach (var line in content.Split('\n'))
        {
            var t = line.Trim();
            if (t.Length == 0 || t.StartsWith(";")) continue;
            var eq = t.IndexOf('=');
            if (eq <= 0) continue;
            var key = IssWriter.CanonicalSetupKey(t[..eq].Trim());
            var val = t[(eq + 1)..].Trim();
            doc.Setup[key] = Unquote(val);
        }
    }

    private static List<Dictionary<string, string>> ParseEntries(string content)
    {
        var result = new List<Dictionary<string, string>>();
        var logical = new List<string>();
        var sb = new StringBuilder();
        foreach (var line in content.Split('\n'))
        {
            var t = line.TrimEnd();
            if (t.Length == 0) { if (sb.Length > 0) { logical.Add(sb.ToString()); sb.Clear(); } continue; }
            if (t.TrimStart().StartsWith(";")) continue;
            if (sb.Length > 0) sb.Append(' ');
            sb.Append(t.Trim());
            if (!EndsWithContinuation(t)) { logical.Add(sb.ToString()); sb.Clear(); }
        }
        if (sb.Length > 0) logical.Add(sb.ToString());

        foreach (var entryLine in logical)
        {
            var entry = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            foreach (var seg in SplitOutsideQuotes(entryLine, ';'))
            {
                var s = seg.Trim();
                if (s.Length == 0) continue;
                var colon = IndexOutsideQuotes(s, ':');
                if (colon <= 0) continue;
                var key = s[..colon].Trim();
                var val = s[(colon + 1)..].Trim();
                if (key.Length == 0) continue;
                entry[key] = Unquote(val);
            }
            if (entry.Count > 0) result.Add(entry);
        }
        return result;
    }

    private static bool EndsWithContinuation(string line)
    {
        var t = line.TrimEnd();
        if (!t.EndsWith("\\")) return false;
        var quotes = 0;
        for (var i = 0; i < t.Length - 1; i++)
            if (t[i] == '"' && (i == 0 || t[i - 1] != '"')) quotes++;
            else if (t[i] == '"' && i > 0 && t[i - 1] == '"') i++;
        return quotes % 2 == 0;
    }

    private static IEnumerable<string> SplitOutsideQuotes(string s, char sep)
    {
        var start = 0;
        var inQuote = false;
        for (var i = 0; i < s.Length; i++)
        {
            var c = s[i];
            if (c == '"')
            {
                if (inQuote && i + 1 < s.Length && s[i + 1] == '"') { i++; continue; }
                inQuote = !inQuote;
            }
            else if (c == sep && !inQuote)
            {
                yield return s[start..i];
                start = i + 1;
            }
        }
        yield return s[start..];
    }

    private static int IndexOutsideQuotes(string s, char ch)
    {
        var inQuote = false;
        for (var i = 0; i < s.Length; i++)
        {
            if (s[i] == '"')
            {
                if (inQuote && i + 1 < s.Length && s[i + 1] == '"') { i++; continue; }
                inQuote = !inQuote;
            }
            else if (s[i] == ch && !inQuote) return i;
        }
        return -1;
    }

    private static string Unquote(string value)
    {
        var v = value.Trim();
        if (v.Length >= 2 && v[0] == '"' && v[^1] == '"')
        {
            v = v[1..^1].Replace("\"\"", "\"");
        }
        return v;
    }
}
