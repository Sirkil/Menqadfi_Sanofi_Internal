using System.Runtime.InteropServices;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class Program
{
    [STAThread]
    static void Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        Application.Run(new Station(args.Contains("--event")));
    }
}

// Keep each R20C's default 10 decimal digits separate, including leading zeroes.
// No background capture, global keyboard hooks, file logging, or network service.
internal sealed class ReaderBuffers
{
    readonly Dictionary<nint, (string Digits, long At)> partial = new();

    public void Clear() => partial.Clear();

    public string? Push(nint device, int digit, long now)
    {
        if (digit is < 0 or > 9)
        {
            partial.Remove(device);
            return null;
        }
        string digits = partial.TryGetValue(device, out var last) && now - last.At < 120
            ? last.Digits : "";
        digits += (char)('0' + digit);
        if (digits.Length < 10)
        {
            partial[device] = (digits, now);
            return null;
        }
        partial.Remove(device);
        return digits;
    }
}

internal sealed class Station : Form
{
    const string Host = "magnet-moments.example";
    readonly WebView2 view = new() { Dock = DockStyle.Fill };
    readonly ReaderBuffers readers = new();
    readonly string url;
    bool listening;
    int capture;
    FormWindowState previous;

    public Station(bool eventDraft)
    {
        url = "https://" + Host + "/index.html" + (eventDraft ? "?event" : "");
        Text = "Magnet Moments NFC";
        BackColor = Color.FromArgb(2, 14, 42);
        WindowState = FormWindowState.Maximized;
        Controls.Add(view);
        Shown += OpenGame;
        Deactivate += (_, _) => {
            readers.Clear();
            if (listening) Send(new { capture, interrupted = true });
        };
    }

    async void OpenGame(object? sender, EventArgs e)
    {
        try
        {
            string profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "MagnetMomentsNFC", "Profile");
            var environment = await CoreWebView2Environment.CreateAsync(null, profile);
            await view.EnsureCoreWebView2Async(environment);
            var web = view.CoreWebView2;
            web.Settings.AreDefaultContextMenusEnabled = false;
            web.Settings.AreBrowserAcceleratorKeysEnabled = false;
            web.SetVirtualHostNameToFolderMapping(Host, Path.Combine(AppContext.BaseDirectory, "game"),
                CoreWebView2HostResourceAccessKind.Deny);
            web.NavigationStarting += (_, a) => {
                a.Cancel = a.Uri != url;
                if (!a.Cancel) { listening = false; readers.Clear(); }
            };
            web.NewWindowRequested += (_, a) => a.Handled = true;
            web.WebMessageReceived += OnCommand;
            var keyboard = new Device { Page = 1, Usage = 6, Flags = 0, Target = Handle };
            if (!RegisterRawInputDevices([keyboard], 1, (uint)Marshal.SizeOf<Device>()))
                throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
            web.Navigate(url);
        }
        catch (Exception error)
        {
            MessageBox.Show(this, error.Message, "Could not open the NFC station");
            Close();
        }
    }

    void OnCommand(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (e.Source != url) return;
        using var message = JsonDocument.Parse(e.WebMessageAsJson);
        var root = message.RootElement;
        if (root.TryGetProperty("fullscreen", out var full) && full.ValueKind == JsonValueKind.True)
            ToggleFullscreen();
        else if (root.TryGetProperty("capture", out var token) && token.TryGetInt32(out capture)
            && root.TryGetProperty("enabled", out var enabled))
        {
            readers.Clear();
            listening = enabled.ValueKind == JsonValueKind.True;
            // Keep the native foreground window focused while waiting for scans.
            if (listening && ContainsFocus) { ActiveControl = null; Focus(); }
            else if (!listening && ContainsFocus) view.Focus();
        }
    }

    void ToggleFullscreen()
    {
        if (FormBorderStyle == FormBorderStyle.None)
        {
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.Sizable;
            WindowState = previous;
        }
        else
        {
            previous = WindowState;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            WindowState = FormWindowState.Maximized;
        }
    }

    protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
    {
        if (keyData == Keys.F11) { ToggleFullscreen(); return true; }
        if (listening && keyData == Keys.S) { Send(new { capture, setup = true }); return true; }
        if (listening && keyData == Keys.F) { ToggleFullscreen(); return true; }
        return base.ProcessCmdKey(ref msg, keyData);
    }

    void Send(object payload)
    {
        if (!view.IsDisposed && view.CoreWebView2?.Source == url)
            view.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(payload));
    }

    protected override void WndProc(ref Message m)
    {
        // RIM_INPUT only. Pass the message on for the default window cleanup.
        if (m.Msg == 0x00FF && m.WParam == 0 && listening && GetForegroundWindow() == Handle)
        {
            uint size = (uint)Marshal.SizeOf<Input>();
            if (GetRawInputData(m.LParam, 0x10000003, out var input, ref size,
                (uint)Marshal.SizeOf<Header>()) == (uint)Marshal.SizeOf<Input>()
                && input.Header.Type == 1 && input.Header.Device != 0 && (input.Flags & 1) == 0)
            {
                int digit = input.Key switch {
                    >= 0x30 and <= 0x39 => input.Key - 0x30,
                    >= 0x60 and <= 0x69 => input.Key - 0x60,
                    _ => -1
                };
                string? id = readers.Push(input.Header.Device, digit, Environment.TickCount64);
                if (id != null) Send(new { capture, id });
            }
        }
        base.WndProc(ref m);
    }

    [StructLayout(LayoutKind.Sequential)]
    struct Device { public ushort Page, Usage; public uint Flags; public nint Target; }
    [StructLayout(LayoutKind.Sequential)]
    struct Header { public uint Type, Size; public nint Device, Param; }
    [StructLayout(LayoutKind.Sequential)]
    struct Input
    {
        public Header Header;
        public ushort Make, Flags, Reserved, Key;
        public uint Message, Extra;
    }

    [DllImport("user32.dll", SetLastError = true)]
    static extern bool RegisterRawInputDevices(Device[] devices, uint count, uint size);
    [DllImport("user32.dll")]
    static extern uint GetRawInputData(nint handle, uint command, out Input input, ref uint size, uint headerSize);
    [DllImport("user32.dll")]
    static extern nint GetForegroundWindow();
}
