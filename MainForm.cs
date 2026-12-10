using System.Text.Json;
using InnoStudio.Core;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace InnoStudio;

public sealed class MainForm : Form
{
    private WebView2? _web;
    private bool _ready;
    private WindowStateData _windowState = new();

    public Bridge Bridge { get; private set; } = null!;

    public MainForm()
    {
        Text = "InnoStudio 安装包工作室";
        FormBorderStyle = FormBorderStyle.Sizable;
        MaximizeBox = true;
        MinimizeBox = true;
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(1120, 720);
        ClientSize = new Size(1420, 900);
        BackColor = Color.FromArgb(9, 10, 15);
        DoubleBuffered = true;
        try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
        LoadWindowState();
    }

    protected override async void OnLoad(EventArgs e)
    {
        base.OnLoad(e);
        _web = new WebView2
        {
            Dock = DockStyle.Fill,
            AllowExternalDrop = false,
            DefaultBackgroundColor = Color.FromArgb(9, 10, 15)
        };
        Controls.Add(_web);
        Bridge = new Bridge(this);
        try
        {
            await InitWebViewAsync();
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, "无法启动内置浏览器组件（WebView2）。\r\n\r\n" + ex.Message +
                                    "\r\n\r\n请安装 Microsoft Edge WebView2 Runtime 后重试。",
                "InnoStudio", MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
    }

    private async Task InitWebViewAsync()
    {
        if (!Directory.Exists(AppPaths.wwwroot))
            throw new DirectoryNotFoundException("界面资源缺失：" + AppPaths.wwwroot);
        var env = await CoreWebView2Environment.CreateAsync(null, AppPaths.WebViewDir, null);
        await _web!.EnsureCoreWebView2Async(env);
        var core = _web.CoreWebView2;
        core.Settings.AreDefaultContextMenusEnabled = false;
        core.Settings.IsStatusBarEnabled = false;
        core.Settings.IsZoomControlEnabled = false;
        core.Settings.AreDevToolsEnabled = true;
        core.Settings.AreBrowserAcceleratorKeysEnabled = true;
        core.Settings.IsPinchZoomEnabled = false;
        core.Settings.IsSwipeNavigationEnabled = false;
        core.SetVirtualHostNameToFolderMapping("innostudio.local", AppPaths.wwwroot, CoreWebView2HostResourceAccessKind.Allow);
        core.WebMessageReceived += (_, args) => Bridge.Handle(args.WebMessageAsJson);
        core.NavigationCompleted += (_, args) =>
        {
            _ready = true;
            PostJson(JsonSerializer.Serialize(new Dictionary<string, object?>
            {
                ["event"] = "app.navigation",
                ["data"] = new { success = args.IsSuccess, name = AppPaths.BaseDir }
            }, Json.Options));
        };
        core.Navigate("https://innostudio.local/index.html");
    }

    public void PostJson(string json)
    {
        if (!IsHandleCreated) return;
        if (InvokeRequired)
        {
            try { BeginInvoke(new Action(() => PostJson(json))); } catch { }
            return;
        }
        try
        {
            if (_web?.CoreWebView2 == null) return;
            _web.CoreWebView2.PostWebMessageAsJson(json);
        }
        catch { }
    }

    public void StartDrag()
    {
        Native.ReleaseCapture();
        Native.SendMessage(Handle, Native.WM_NCLBUTTONDOWN, (IntPtr)Native.HTCAPTION, IntPtr.Zero);
    }

    public void StartResize(string edge)
    {
        if (WindowState == FormWindowState.Maximized) return;
        var code = edge switch
        {
            "left" => Native.HTLEFT,
            "right" => Native.HTRIGHT,
            "top" => Native.HTTOP,
            "bottom" => Native.HTBOTTOM,
            "topleft" => Native.HTTOPLEFT,
            "topright" => Native.HTTOPRIGHT,
            "bottomleft" => Native.HTBOTTOMLEFT,
            "bottomright" => Native.HTBOTTOMRIGHT,
            _ => 0
        };
        if (code == 0) return;
        Native.ReleaseCapture();
        Native.SendMessage(Handle, Native.WM_NCLBUTTONDOWN, (IntPtr)code, IntPtr.Zero);
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        try
        {
            var round = 2;
            Native.DwmSetWindowAttribute(Handle, 33, ref round, sizeof(int));
            var dark = 1;
            Native.DwmSetWindowAttribute(Handle, 20, ref dark, sizeof(int));
        }
        catch { }
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == Native.WM_NCCALCSIZE && m.WParam != IntPtr.Zero)
        {
            m.Result = IntPtr.Zero;
            return;
        }
        if (m.Msg == Native.WM_GETMINMAXINFO)
        {
            AdjustMaxInfo(ref m);
        }
        base.WndProc(ref m);
    }

    private void AdjustMaxInfo(ref Message m)
    {
        try
        {
            var monitor = Native.MonitorFromWindow(Handle, 2);
            var info = new Native.MONITORINFO { cbSize = System.Runtime.InteropServices.Marshal.SizeOf<Native.MONITORINFO>() };
            if (!Native.GetMonitorInfo(monitor, ref info)) return;
            var mmi = System.Runtime.InteropServices.Marshal.PtrToStructure<Native.MINMAXINFO>(m.LParam);
            var work = info.rcWork;
            var mon = info.rcMonitor;
            mmi.ptMaxPosition.X = work.Left - mon.Left;
            mmi.ptMaxPosition.Y = work.Top - mon.Top;
            mmi.ptMaxSize.X = work.Right - work.Left;
            mmi.ptMaxSize.Y = work.Bottom - work.Top;
            mmi.ptMaxTrackSize.X = work.Right - work.Left;
            mmi.ptMaxTrackSize.Y = work.Bottom - work.Top;
            System.Runtime.InteropServices.Marshal.StructureToPtr(mmi, m.LParam, false);
        }
        catch { }
    }

    protected override void OnSizeChanged(EventArgs e)
    {
        base.OnSizeChanged(e);
        if (!_ready) return;
        PostJson(JsonSerializer.Serialize(new Dictionary<string, object?>
        {
            ["event"] = "win.state",
            ["data"] = new { maximized = WindowState == FormWindowState.Maximized, width = Width, height = Height }
        }, Json.Options));
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        SaveWindowState();
        try { _web?.Dispose(); } catch { }
        base.OnFormClosing(e);
    }

    private void LoadWindowState()
    {
        try
        {
            var s = Json.Read<WindowStateData>(Path.Combine(AppPaths.DataRoot, "window.json"));
            if (s == null) return;
            _windowState = s;
            if (s.Width > 400 && s.Height > 300)
            {
                var rect = new Rectangle(s.X, s.Y, s.Width, s.Height);
                var visible = Screen.AllScreens.Any(sc => sc.WorkingArea.IntersectsWith(rect));
                if (visible)
                {
                    StartPosition = FormStartPosition.Manual;
                    Bounds = rect;
                }
                else
                {
                    ClientSize = new Size(s.Width, s.Height);
                }
            }
            if (s.Maximized) WindowState = FormWindowState.Maximized;
        }
        catch { }
    }

    private void SaveWindowState()
    {
        try
        {
            var b = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            var s = new WindowStateData
            {
                X = b.X, Y = b.Y, Width = b.Width, Height = b.Height,
                Maximized = WindowState == FormWindowState.Maximized
            };
            Json.Write(Path.Combine(AppPaths.DataRoot, "window.json"), s);
        }
        catch { }
    }
}

public sealed class WindowStateData
{
    public int X { get; set; }
    public int Y { get; set; }
    public int Width { get; set; }
    public int Height { get; set; }
    public bool Maximized { get; set; }
}
