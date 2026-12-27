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
    private bool hasCompanion;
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
                if (hasCompanion) companion.Show();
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
                if (obj.GetProperty("kind").GetString() == "player")
                {
                    hasCompanion = false;
                    companion?.Hide();
                    return;
                }
                if (obj.GetProperty("kind").GetString() == "pet")
                {
                    hasCompanion = true;
                    companion?.UpdateCharacter(obj.GetProperty("id").GetString(), obj.GetProperty("caption").GetString(),
                        obj.TryGetProperty("picture", out var p) ? p.GetString() : null);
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
                    var townCheck = await core.ExecuteScriptAsync("""
                      (() => {
                        const click = q => document.querySelector(q).click()
                        try {
                          const save=localStorage.getItem('aipet.bay.v1')
                          window.sample=save
                          click('#directory')
                          click('#roadIndex [data-site="boli66"]')
                          click('[data-go]')
                          click('[data-job="acceptJob"]')
                          click('#dialog [data-site="xingang70"]')
                          click('[data-go]')
                          click('[data-job="collect"]')
                          click('#dialog [data-site="boli66"]')
                          click('[data-go]')
                          click('[data-job="deliver"]')
                          click('[data-buy="boli66"]')
                          if(!document.getElementById('dialog').textContent.includes('余 2 份')) throw Error('delivery')
                          click('#dialog [data-action="close"]')
                          click('[data-action="newcomer"]')
                          document.getElementById('fullName').value='小禾'
                          document.getElementById('homeKey').value='boli88_2105'
                          document.getElementById('tint').value='180'
                          const canvas=document.createElement('canvas')
                          canvas.width=128;canvas.height=144
                          canvas.getContext('2d').fillStyle='#3d6964'
                          canvas.getContext('2d').fillRect(4,6,118,122)
                          canvas.toBlob(blob=>{
                            const dt=new DataTransfer()
                            dt.items.add(new File([blob],'sample.png',{type:'image/png'}))
                            const field=document.getElementById('portrait')
                            field.files=dt.files
                            field.dispatchEvent(new Event('change'))
                          })
                          return 'ok'
                        } catch(e) { return e.stack || String(e) }
                      })()
                      """);
                    if(townCheck!="\"ok\"") throw new Exception(townCheck);
                    for(int i=0;i<40;i++){
                        if(await core.ExecuteScriptAsync("!!document.getElementById('portrait')?.dataset.url")=="true") break;
                        await Task.Delay(100);
                    }
                    townCheck = await core.ExecuteScriptAsync("""
                      (() => {
                        const click = q => document.querySelector(q).click()
                        try {
                          click('#settle .primary')
                          if(document.querySelector('[data-person="guest1"]')||!document.querySelector('[data-go="boli88"]')) throw Error('guest should be a stranger')
                          click('[data-go="boli88"]')
                          if(!document.querySelector('#door').value.endsWith('2105')) throw Error('wrong door')
                          const game=BayWorld.load(localStorage.getItem('aipet.bay.v1')).state
                          if(game.ids.length!==10 || game.player.cash!==61 || !game.roster.guest1.picture) throw Error('replay')
                          return 'ok'
                        } catch(e) { return e.stack || String(e) }
                      })()
                      """);
                    if(townCheck!="\"ok\"") throw new Exception(townCheck);
                    await Task.Delay(300);
                    using(var pic=File.Create("bay-house.png"))
                        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,pic);
                    await core.ExecuteScriptAsync("bayImport(window.sample);document.querySelector('#accept').click()");
                    var result = await core.ExecuteScriptAsync("""
                      (() => {
                        const click = q => document.querySelector(q).click()
                        try {
                          if(document.querySelector('[data-person]') || document.querySelectorAll('.front').length!==41) throw Error('map')
                          click('[data-action="rename"]')
                          document.querySelector('#nick').value='远舟'
                          click('#rename .primary')
                          click('#panel [data-site="zhonglou1"]')
                          if(document.querySelector('[data-meet]')) throw Error('remote greeting')
                          click('#dialog [data-depart]')
                          if(!document.querySelector('.traveling')) throw Error('walking')
                          click('#jump')
                          click('#panel [data-site="zhonglou1"]')
                          click('#dialog [data-sketch="zhonglou1"]')
                          click('#panel [data-action="finish"]')
                          click('#panel [data-action="sketchbook"]')
                          click('#dialog [data-site="zhonglou1"]')
                          click('#dialog [data-meet="kimi"]')
                          if(document.querySelectorAll('#people [data-person]').length!==1) throw Error('contact')
                          click('[data-tab="week"]')
                          click('[data-route="1"]')
                          click('[data-choose="1"]')
                          if(!document.querySelector('.project').textContent.includes('窗边的月历')) throw Error('project')
                          click('[data-tab="life"]')
                          click('[data-action="coach"]')
                          click('[data-action="beginLesson"]')
                          if(!document.getElementById('panel').textContent.includes('一起练过了')) throw Error('lesson')
                          click('[data-tab="chat"]')
                          click('[data-action="model"]')
                          document.querySelector('#endpoint').value='https://example.invalid/agent'
                          click('#model .primary')
                          // 隔离档用内存回包验证真实表单和提议。没有外部请求。
                          const send=window.fetch
                          window.fetch=async (_,init)=>{
                            window.fetch=send
                            const {protocol,actorId,requestId,offers}=JSON.parse(init.body)
                            const proposal=offers.find(o=>o.place==='store'&&o.minute===1410)
                            return {ok:true,json:async()=>({protocol,actorId,requestId,text:'晚上一起去便利店吗？',proposal})}
                          }
                          document.querySelector('#draft').value='今晚有什么安排？'
                          click('#compose button')
                          return 'ok'
                        } catch(e) { return e.stack || String(e) }
                      })()
                      """);
                    if (result != "\"ok\"") throw new Exception(result);
                    for (int i=0;i<20;i++){
                        if(await core.ExecuteScriptAsync("!!document.querySelector('[data-action=proposal]')")=="true") break;
                        await Task.Delay(90);
                    }
                    result = await core.ExecuteScriptAsync("""
                      (() => {
                        const click = q => document.querySelector(q).click()
                        try {
                          const before=BayWorld.load(localStorage.getItem('aipet.bay.v1')).state
                          if(before.actors.kimi.date)throw Error('agent booked without consent')
                          click('[data-action="proposal"]')
                          if(document.getElementById('when').value!=='1410'||document.getElementById('where').value!=='store')throw Error('proposal')
                          click('#invite .primary')
                          click('#jump')
                          if(BayWorld.load(localStorage.getItem('aipet.bay.v1')).state.now!==1410)throw Error('rendezvous')
                          click('[data-action="attend"]')
                          click('#jump')
                          click('[data-action="share"]')
                          click('[data-tab="chat"]')
                          if (!document.querySelector('#messages').textContent.includes('多做了一份')) throw Error('follow-up')
                          const save = localStorage.getItem('aipet.bay.v1')
                          const world=BayWorld.load(save).state
                          if (world.actors.kimi.kept !== 1 || world.player.name!=='远舟' || world.player.busy?.kind!=='share' ||
                            world.player.pages[0]?.who[0]!=='kimi' || world.player.room!==BayCity.homes.kimi) throw Error('persistence')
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
