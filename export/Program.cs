using System.Collections.Concurrent;
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Xml;
using CodeWalker.GameFiles;

var gta = Environment.GetEnvironmentVariable("GTAV_DIR") ?? @"C:\Program Files\Rockstar Games\Grand Theft Auto V Legacy";
var outDir = Path.GetFullPath(args.Length > 0 ? args[0] : "data");
Directory.CreateDirectory(outDir);

GTA5Keys.LoadFromPath(gta, false, null);
var rpf = new RpfManager();
rpf.Init(gta, false, _ => { }, _ => { });
var files = rpf.AllRpfs.Where(r => r.AllEntries != null).SelectMany(r => r.AllEntries).OfType<RpfFileEntry>().ToList();

static int Rank(string path) => path.StartsWith("update\\x64\\dlcpacks") ? 2 : path.StartsWith("update") ? 1 : 0;

static string Source(string path)
{
    var m = Regex.Match(path, @"dlcpacks\\([^\\]+)\\");
    return m.Success ? m.Groups[1].Value : path.StartsWith("update") ? "update" : "base";
}

var modifiers = new Dictionary<string, Modifier>(StringComparer.OrdinalIgnoreCase);
foreach (var e in files.Where(f => Regex.IsMatch(f.NameLower, @"^timecycle_mods_\d+\.xml$")).OrderBy(f => Rank(f.Path)).ThenBy(f => f.Path))
{
    var doc = new XmlDocument();
    doc.LoadXml(Encoding.UTF8.GetString(rpf.GetFileData(e.Path)).TrimStart('\uFEFF'));
    foreach (XmlElement m in doc.DocumentElement.SelectNodes("modifier"))
    {
        var vars = new SortedDictionary<string, float[]>();
        foreach (XmlElement v in m.ChildNodes.OfType<XmlElement>())
            vars[v.Name] = v.InnerText.Split(' ', StringSplitOptions.RemoveEmptyEntries).Select(s => float.Parse(s, CultureInfo.InvariantCulture)).ToArray();
        var name = m.GetAttribute("name");
        modifiers[name] = new Modifier(name, int.TryParse(m.GetAttribute("userFlags"), out var uf) ? uf : 0, Source(e.Path), vars);
    }
}
Console.WriteLine($"modifiers {modifiers.Count}");

var stacks = new Dictionary<uint, XmlElement>();
foreach (var e in files.Where(f => f.NameLower == "animpostfx.ymt").OrderBy(f => Rank(f.Path)))
{
    var xml = MetaXml.GetXml(e, rpf.GetFileData(e.Path), out _);
    var doc = new XmlDocument();
    doc.LoadXml(xml);
    foreach (XmlElement item in doc.SelectNodes("/AnimPostFXManager/RegisteredStacks/Item"))
        stacks[ParseHash(item["Name"].InnerText)] = item;
}

var names = new ConcurrentDictionary<uint, string>();
foreach (var m in modifiers.Keys) names.TryAdd(JenkHash.GenHash(m.ToLowerInvariant()), m);
var want = stacks.Keys.ToHashSet();
Parallel.ForEach(files.Where(f => f.NameLower.EndsWith(".ysc")), e =>
{
    byte[] d;
    try { d = rpf.GetFileData(e.Path); } catch { return; }
    if (d == null) return;
    int start = -1;
    for (int i = 0; i <= d.Length; i++)
    {
        if (i < d.Length && d[i] >= 32 && d[i] < 127) { if (start < 0) start = i; continue; }
        if (start >= 0 && i - start >= 3)
        {
            var s = Encoding.ASCII.GetString(d, start, i - start);
            var h = JenkHash.GenHash(s.ToLowerInvariant());
            if (want.Contains(h)) names.TryAdd(h, s);
        }
        start = -1;
    }
});

string Name(string text)
{
    if (string.IsNullOrEmpty(text)) return "";
    if (!text.StartsWith("hash_")) return text;
    var h = ParseHash(text);
    return names.TryGetValue(h, out var n) ? n : $"0x{h:X8}";
}

static uint ParseHash(string text) => text.StartsWith("hash_") ? Convert.ToUInt32(text[5..], 16) : JenkHash.GenHash(text.ToLowerInvariant());

static float F(XmlElement e, string name) => float.Parse(e[name]?.GetAttribute("value") ?? "0", CultureInfo.InvariantCulture);

static string Enum(string v, string prefix) => (v ?? "").StartsWith(prefix) ? v[prefix.Length..].ToLowerInvariant() : (v ?? "").ToLowerInvariant();

var postfx = stacks.Select(kv =>
{
    var fx = kv.Value["FXStack"];
    var layers = fx["Layers"].ChildNodes.OfType<XmlElement>()
        .Where(l => !string.IsNullOrEmpty(l["ModifierName"]?.InnerText))
        .Select(l => new Layer(Name(l["ModifierName"].InnerText), Enum(l["AnimMode"]?.InnerText, "POSTFX_"), F(l, "StartDelayDuration"), F(l, "InDuration"), F(l, "HoldDuration"), F(l, "OutDuration"), Enum(l["LoopMode"]?.InnerText, "POSTFX_LOOP_"), l["Disabled"]?.GetAttribute("value") == "true"))
        .ToList();
    var b = fx["LayerBlend"];
    Blend blend = null;
    if (b != null && !string.IsNullOrEmpty(b["LayerA"]?.InnerText))
        blend = new Blend(Name(b["LayerA"].InnerText), Name(b["LayerB"]?.InnerText), F(b, "Frequency"), F(b, "FrequencyNoise"), F(b, "AmplitudeNoise"), F(b, "Bias"), b["Disabled"]?.GetAttribute("value") == "true");
    return new PostFx(Name(kv.Value["Name"].InnerText), (int)F(kv.Value, "Priority"), layers, blend);
}).OrderBy(p => p.name.StartsWith("0x")).ThenBy(p => p.name, StringComparer.OrdinalIgnoreCase).ToList();
Console.WriteLine($"postfx {postfx.Count}, named {postfx.Count(p => !p.name.StartsWith("0x"))}");

var options = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
File.WriteAllText(Path.Combine(outDir, "effects.json"), JsonSerializer.Serialize(new { postfx, modifiers = modifiers.Values.OrderBy(m => m.name, StringComparer.OrdinalIgnoreCase) }, options));

record Modifier(string name, int flags, string source, SortedDictionary<string, float[]> vars);
record Layer(string modifier, string mode, float delay, float @in, float hold, float @out, string loop, bool disabled);
record Blend(string a, string b, float frequency, float frequencyNoise, float amplitudeNoise, float bias, bool disabled);
record PostFx(string name, int priority, List<Layer> layers, Blend blend);
