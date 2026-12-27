using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Text.Json;

namespace BayTown;

internal static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        var verify = args.Contains("--verify");
        using var mutex = new Mutex(true, "Local\\AIPet.BayTown" + (verify ? ".Check" : ""), out bool first);
        if (!first) return 2;
        using var window = new TownWindow(verify);
        Application.Run(window);
        return window.Result;
    }
}

internal sealed class TownWindow : Form
{
    private const string Origin = "https://baytown.example";
    private readonly WebView2 web = new() { Dock = DockStyle.Fill };
    private readonly NotifyIcon? tray;
    private readonly Companion? companion;
    private readonly bool verify;
    public int Result { get; private set; }

    public TownWindow(bool verify)
    {
        this.verify = verify;
        Text = "海湾小镇 · AI 娘";
        ClientSize = new Size(1150, 865);
        MinimumSize = new Size(390, 590);
        StartPosition = FormStartPosition.CenterScreen;
        Controls.Add(web);
        if (verify)
        {
            Result = 1;
            ShowInTaskbar = false;
            Opacity = 0;
        }
        else
        {
            companion = new Companion(RestoreTown);
            tray = new NotifyIcon { Icon = SystemIcons.Application, Text = Text, Visible = true, ContextMenuStrip = new ContextMenuStrip() };
            tray.ContextMenuStrip.Items.Add("打开小镇", null, (_, _) => RestoreTown());
            tray.ContextMenuStrip.Items.Add("切换为桌宠", null, (_, _) => WindowState = FormWindowState.Minimized);
            var pin = new ToolStripMenuItem("窗口置顶") { CheckOnClick = true };
            pin.CheckedChanged += (_, _) => TopMost = pin.Checked;
            tray.ContextMenuStrip.Items.Add(pin);
            tray.ContextMenuStrip.Items.Add("退出", null, (_, _) => Close());
            tray.DoubleClick += (_, _) => RestoreTown();
            Resize += (_, _) =>
            {
                if (WindowState != FormWindowState.Minimized) return;
                companion.Show();
                Hide();
            };
            FormClosed += (_, _) => { companion.Dispose(); tray.Visible = false; tray.Dispose(); };
        }
        Shown += async (_, _) =>
        {
            try { await OpenTown(); }
            catch (Exception ex) { Fail(ex); }
        };
    }
    private void RestoreTown() { companion?.Hide(); Show(); WindowState = FormWindowState.Normal; Activate(); }
    private void Fail(Exception ex)
    {
        Result = 1;
        if (verify) File.WriteAllText("bay-check-error.txt", ex.ToString());
        else MessageBox.Show(this, ex.Message, Text);
        Close();
    }
    private async Task OpenTown()
    {
        var folder = Path.Combine(AppContext.BaseDirectory, "world");
        if (!File.Exists(Path.Combine(folder, "index.html"))) throw new FileNotFoundException("找不到小镇资源，请解压完整文件夹。");
        var data = verify ? Path.GetFullPath("check-profile") :
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "AIPet", "BayTown");
        var environment = await CoreWebView2Environment.CreateAsync(null, data);
        await web.EnsureCoreWebView2Async(environment);
        var core = web.CoreWebView2;
        core.Settings.AreDevToolsEnabled = false;
        core.Settings.AreDefaultContextMenusEnabled = false;
        core.Settings.IsPasswordAutosaveEnabled = false;
        core.Settings.IsGeneralAutofillEnabled = false;
        core.SetVirtualHostNameToFolderMapping("baytown.example", folder, CoreWebView2HostResourceAccessKind.Deny);
        core.NavigationStarting += (_, e) => e.Cancel = e.Uri != Origin + "/index.html";
        core.NewWindowRequested += (_, e) => e.Handled = true;
        core.WebMessageReceived += (_, e) =>
        {
            if (e.Source != Origin + "/index.html") return;
            try
            {
                using var message = JsonDocument.Parse(e.WebMessageAsJson);
                var obj = message.RootElement;
                if (obj.GetProperty("kind").GetString() == "pet")
                {
                    companion?.UpdateCharacter(obj.GetProperty("id").GetString(), obj.GetProperty("caption").GetString());
                    return;
                }
                if (obj.GetProperty("kind").GetString() != "export") return;
                using var picker = new SaveFileDialog { FileName = "海湾小镇.json", Filter = "海湾生活存档|*.json" };
                if (picker.ShowDialog(this) == DialogResult.OK) File.WriteAllText(picker.FileName, obj.GetProperty("data").GetString());
            }
            catch (Exception ex) { MessageBox.Show(this, ex.Message, Text); }
        };
        if (verify)
        {
            await core.Profile.ClearBrowsingDataAsync();
            core.NavigationCompleted += async (_, e) =>
            {
                try
                {
                    if (!e.IsSuccess) throw new Exception(e.WebErrorStatus.ToString());
                    using var testCompanion = new Companion(() => { });
                    testCompanion.UpdateCharacter("glm", "测试");
                    if (testCompanion.BackgroundImage is null) throw new Exception("Missing pet sprite");
                    await Task.Delay(480);
                    using (var pic = File.Create("bay-desktop.png"))
                        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, pic);
                    var result = await core.ExecuteScriptAsync("""
                      (() => {
                        const click = q => document.querySelector(q).click()
                        try {
                          if(document.querySelectorAll('.pin').length !== 9) throw Error('map')
                          click('[data-tab="week"]')
                          click('[data-route="1"]')
                          click('[data-choose="1"]')
                          if(!document.querySelector('.project').textContent.includes('窗边的月历')) throw Error('project')
                          click('[data-tab="life"]')
                          click('[data-action="coach"]')
                          click('[data-action="beginLesson"]')
                          if(!document.getElementById('panel').textContent.includes('一起练过了')) throw Error('lesson')
                          click('[data-action="invite"]')
                          document.getElementById('when').value='1410'
                          click('#invite .primary')
                          click('#jump')
                          click('[data-action="attend"]')
                          click('#jump')
                          click('[data-action="share"]')
                          click('[data-tab="chat"]')
                          if (!document.querySelector('#messages').textContent.includes('多做了一份')) throw Error('follow-up')
                          const save = localStorage.getItem('aipet.bay.v1')
                          if (!save || BayWorld.load(save).state.actors.kimi.kept !== 1) throw Error('persistence')
                          window.bayImport(save)
                          click('#accept')
                          click('[data-tab="market"]')
                          if (!document.getElementById('panel').textContent.includes('新港便利店')) throw Error('shop')
                          click('[data-person="kimi"]')
                          return 'ok'
                        } catch (e) { return String(e) }
                      })()
                      """);
                    if (result != "\"ok\"") throw new Exception(result);
                    ClientSize = new Size(400, 850);
                    // 等文件恢复提示自动消失，截图不会挡住角色和周记。
                    await Task.Delay(3500);
                    using (var pic = File.Create("bay-compact.png"))
                        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, pic);
                    ClientSize = new Size(1200, 920);
                    var journal = await core.ExecuteScriptAsync("""
                      (() => {
                        for(let i=0;i<3;i++) document.querySelector('#jump').click()
                        document.querySelector('[data-tab="week"]').click()
                        document.querySelector('[data-day="1"]').click()
                        return document.querySelector('.album')?.textContent.includes('窗边的月历')
                      })()
                      """);
                    if(journal != "true") throw new Exception("Album did not survive reloading");
                    await Task.Delay(400);
                    using (var pic = File.Create("bay-week.png"))
                        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, pic);
                    Result = 0;
                    Close();
                }
                catch (Exception ex) { Fail(ex); }
            };
        }
        core.Navigate(Origin + "/index.html");
    }
}
