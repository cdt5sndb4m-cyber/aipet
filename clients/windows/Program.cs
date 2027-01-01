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
        Text = "海湾生活";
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
                    using (var pic = File.Create("bay-creator.png"))
                        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, pic);
                    var result = await core.ExecuteScriptAsync("""
                      (() => {
                        const $ = q => document.querySelector(q)
                        const click=q=>$(q).click()
                        const read=()=>BayWorld.load(localStorage.getItem('aipet.bay.v1')).state
                        try {
                          if(!$('#avatar') || !$('header .clock[data-action=gameTime]')) throw Error('creation or game clock')
                          if(!$('#avatar [name=gender][value=unspecified]:checked') || !$('#facePreview [data-frame="2"]'))throw Error('player defaults')
                          $('#avatar [name=gender][value=male]').click()
                          if(!$('#facePreview [data-frame="2"]'))throw Error('gender changed frame')
                          $('#avatar [name=frame][value="1"]').click()
                          click('#shuffle')
                          if(!$('#avatar [name=gender][value=male]:checked') || !$('#facePreview [data-frame="1"]'))throw Error('identity lost')
                          $('#nick').value='远舟'
                          for(const [k,n] of Object.entries({...BayFaces.wardrobe,hair:7,color:4,extra:1,coat:1,clip:2,cheek:1,iris:5,dye:3,bag:3,shoes:2,bottom:3,hem:1,sole:2}))
                            $('#avatar').elements.namedItem(k).value=String(n)
                          click('#avatar [data-page="3"]')
                          click('[data-garment="1"]')
                          if(document.querySelectorAll('#avatar .bottom i svg').length!==6)throw Error('separates')
                          click('#avatar [data-page="5"]')
                          click('#hang')
                          click('[data-avatar-view="talk"]')
                          if(document.querySelectorAll('#facePreview [data-mouth]').length!==3 ||
                             document.querySelectorAll('#facePreview [data-tress="7"]').length!==2)throw Error('speech or braids')
                          click('#avatar [data-page="1"]')
                          if(!$('#facePreview [data-motion="talk"] .player-speech'))throw Error('action lost on tab change')
                          click('[data-avatar-view="eat"]')
                          click('#facePreview')
                          click('.portraitViewer .actionViewer button')
                          const viewer=$('.portraitViewer')
                          const focus=viewer.querySelector('.player-focus')
                          const follow=viewer.querySelector('.actionViewer button:last-child')
                          if(!focus||viewer.querySelectorAll('.player-iris').length!==2||
                             !viewer.querySelector('.bay-furniture')||follow.textContent!=='跟着看')throw Error('player close-up')
                          if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
                            follow.click()
                            viewer.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}))
                            if(+focus.style.getPropertyValue('--aim-x')!==-1)throw Error('eye aim')
                          }
                          click('.portraitViewer .actionViewer button+button')
                          if(!follow.disabled)throw Error('pause did not freeze the gaze')
                          if(!$('.portraitViewer.paused .bay-spoon') ||
                             $('.portraitViewer svg').dataset.look!==$('#facePreview svg').dataset.look ||
                             $('.portraitViewer svg').dataset.frame!=='1')throw Error('meal preview')
                          click('.portraitViewer>button')
                          click('[data-avatar-view="walk"]')
                          const code=$('#facePreview svg')?.dataset.look
                          if(!code || !$('#facePreview [data-hair="7"]') || !$('#facePreview [data-motion="walk"]'))throw Error('face preview')
                          click('#avatar .primary')
                          const game=read()
                          if(game.player.identity?.gender!=='male'||game.player.look?.frame!==1||game.player.closet?.[0]?.bottom!==3 || game.player.look?.hair!==7 || game.player.coat!==1 || game.player.name!=='远舟')throw Error('avatar')
                          if($('.walker svg')?.dataset.look!==code||$('.portrait-mini svg')?.dataset.look!==code||!$('#sync').textContent.includes('游戏时间'))throw Error('player')
                          if(game.now!==480||game.timeline.pace!=='normal')throw Error('game start')
                          click('header .clock')
                          click('#gameTime [data-pace=pause]')
                          if(read().timeline.pace!=='pause')throw Error('game pause')
                          click('[data-action="gather"]')
                          if(!$('#dialog').textContent.includes('公共场所'))throw Error('gather')
                          click('#dialog [data-action="close"]')
                          click('[data-action="newcomer"]')
                          $('#fullName').value='小禾'
                          $('#homeKey').value='boli88_2105'
                          click('#settle .primary')
                          if(read().ids.length!==15||!read().actors.guest1||read().player.contacts.guest1)throw Error('resident')
                          click('#dialog [data-action="close"]')
                          const save=localStorage.getItem('aipet.bay.v1')
                          window.bayImport(save)
                          click('#accept')
                          if(read().player.identity?.gender!=='male'||read().player.look?.frame!==1||read().player.closet?.[0]?.hem!==1||read().player.look.extra!==1||read().player.look.bag!==3||$('.portrait-mini svg')?.dataset.look!==code||read().ids.length!==15)throw Error('migration')
                          return 'ok'
                        }catch(e){return e.stack || String(e)}
                      })()
                      """);
                    if (result!="\"ok\"") throw new Exception(result);
                    var residentsOnly=Environment.GetCommandLineArgs().Contains("--residents-only");
                    var routesOnly=Environment.GetCommandLineArgs().Contains("--routes-only");
                    if (residentsOnly || (!routesOnly && File.Exists("bay-check-cast.json")))
                    {
                        var oldSize=ClientSize;
                        await ResidentCheck.Capture(core, size => ClientSize=size);
                        if (residentsOnly) { Result=0; Close(); return; }
                        ClientSize=oldSize;
                        await Task.Delay(220);
                        await core.ExecuteScriptAsync("document.querySelector('[data-map=focus]').click()");
                    }
                    if (routesOnly || File.Exists("bay-check-routes.json"))
                    {
                        var oldSize=ClientSize;
                        ClientSize=new Size(820,570);
                        await Task.Delay(240);
                        await RouteCheck.Capture(core);
                        ClientSize=new Size(390,780);
                        await Task.Delay(240);
                        await RouteCheck.Phone(core);
                        if (routesOnly) { Result=0; Close(); return; }
                        ClientSize=oldSize;
                        // The route sheet pans the shared map to the destination. Follow the test player again.
                        await core.ExecuteScriptAsync("document.querySelector('[data-map=focus]').click()");
                    }
                    await Task.Delay(3500);
                    using (var pic = File.Create("bay-desktop.png"))
                        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, pic);
                    async Task CaptureStreet(string name)
                    {
                        await Task.Delay(320);
                        using var capture = File.Create(name);
                        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, capture);
                    }
                    result = await core.ExecuteScriptAsync("""
                        (() => {
                          if(!document.querySelector('#paintedTown')?.dataset.light ||
                             document.querySelectorAll('#terrain > .addresses [data-site]').length!==41)return false
                          const walker=document.createElement('div')
                          walker.className='pin resident'
                          walker.innerHTML=BayView.sprite({id:'gpt'},'walk')
                          document.querySelector('#pins').append(walker)
                          // 街上的小谷会按天气、场合自行换鞋。分别检查当日穿搭和原装的骨骼。
                          const active=walker.querySelector('[data-rig=gpt] [data-motion=walk]')
                          const steps=active?.querySelectorAll('.bay-shin .bay-ankle .figure-foot')
                          const live=active?.querySelector('.figure-head image[href="gpt_idle.png"]')&&
                            active.querySelectorAll('.bay-elbow').length===2&&steps.length===2&&
                            [...steps].every(shoe=>shoe.querySelector('image:is([href="gpt_idle.png"],[href="wear-stride.png"])'))
                          walker.innerHTML=BayMotion.draw(BayIdentity.local(BayCatalog.profiles.gpt),{task:'approach'})
                          const feet=walker.querySelector('[data-face=gpt] [data-motion=walk] .bay-leg-a')
                          const head=walker.querySelector('[data-painting=gpt] [data-bone=neck] .figure-head image')
                          const shoes=walker.querySelectorAll('.bay-shin .bay-ankle .figure-foot')
                          const fits=!!feet&&!!walker.querySelector('[data-rig="gpt"] image[href="gpt_idle.png"]')&&walker.querySelectorAll('.bay-elbow').length===2&&shoes.length===2&&
                            head?.getAttribute('href')==='gpt_idle.png'&&walker.querySelectorAll('[data-bone=knee]').length===2&&
                            [...shoes].every(shoe=>shoe.querySelector('image[href="gpt_idle.png"]'))
                          walker.remove()
                          if(!live||!fits)return false
                          document.querySelector('#fold').click()
                          return document.body.classList.contains('folded')
                        })()
                        """);
                    if(result!="true")throw new Exception("Street painting or focus mode failed");
                    await Task.Delay(200);
                    await core.ExecuteScriptAsync("document.querySelector('[data-map=focus]').click()");
                    await CaptureStreet("bay-quay.png");
                    await core.ExecuteScriptAsync("document.querySelector('[data-map=all]').click()");
                    result=await core.ExecuteScriptAsync("!!document.querySelector('#busPan') && !!document.querySelector('#terrain .adjacent [data-site]')");
                    if(result!="true")throw new Exception("Neighboring streets missing in wide view");
                    await CaptureStreet("bay-island.png");
                    await core.ExecuteScriptAsync("document.querySelector('#fold').click()");
                    var savedSize = ClientSize;
                    ClientSize = new Size(400,850);
                    await Task.Delay(200);
                    await core.ExecuteScriptAsync("document.querySelector('[data-map=focus]').click()");
                    await CaptureStreet("bay-phone.png");
                    result=await core.ExecuteScriptAsync("""
                      (() => {
                        document.querySelector('[data-tab=market]').click()
                        const board=document.querySelector('#panel .baySupply')
                        if(!board||board.scrollWidth>board.clientWidth+1||board.querySelectorAll('.origins button').length!==2)return false
                        board.scrollIntoView({block:'start'})
                        return true
                      })()
                      """);
                    if(result!="true")throw new Exception("Supply card size");
                    await CaptureStreet("bay-market-phone.png");
                    await core.ExecuteScriptAsync("document.querySelector('[data-tab=life]').click();window.scrollTo(0,0)");
                    result=await core.ExecuteScriptAsync("""
                      (() => {
                        const $=q=>document.querySelector(q)
                        $('#directory').click()
                        $('#atlas [data-ward="7"]').click()
                        $('#atlas [data-zone="63"]').click()
                        return $('#atlas [data-preview="63"]') && $('#atlas').scrollWidth<=$('#dialog').clientWidth
                      })()
                      """);
                    if(result!="true")throw new Exception("City directory");
                    await CaptureStreet("bay-atlas.png");
                    result=await core.ExecuteScriptAsync("""
                      (() => {
                        const $=q=>document.querySelector(q)
                        $('#atlas [data-site="'+BayCity.zones[63].market+'"]').click()
                        const tag=$('#dialog .fairPrice b')
                        if(!tag||tag.offsetHeight>45)return false
                        return !!$('#dialog [data-fair="63"]')&&!!$('#dialog [data-fixture=vegetables]')&&
                          !$('#dialog [data-greens]')&&$('#dialog').scrollWidth<=$('#dialog').clientWidth+1
                      })()
                      """);
                    if(result!="true")throw new Exception("Market door and stock failed");
                    await CaptureStreet("bay-fair-phone.png");
                    await core.ExecuteScriptAsync("document.querySelector('#dialog [data-action=close]').click();document.querySelector('#directory').click()");
                    result=await core.ExecuteScriptAsync("""
                      (() => {
                        const $=q=>document.querySelector(q)
                        $('#atlas [data-preview]').click()
                        if(BayView.area()!==63||document.querySelectorAll('#terrain > .addresses [data-site]').length!==36||$('#pins .walker'))return false
                        $('#directory').click()
                        const f=$('#finder')
                        f.value='禾田种苗站';f.dispatchEvent(new Event('input'))
                        $('#roadIndex [data-site]').click()
                        if(!$('#dialog .room')||!$('#dialog [data-depart]')||BayView.area()!==2)return false
                        $('#dialog [data-action=close]').click()
                        return true
                      })()
                      """);
                    if(result!="true")throw new Exception("City map, search or travel");
                    ClientSize=savedSize;
                    await Task.Delay(190);
                    await core.ExecuteScriptAsync("BayView.focus(BayCity.sites[BayCity.zones[2].market],true)");
                    await CaptureStreet("bay-city.png");
                    await Task.Delay(180);
                    await core.ExecuteScriptAsync("document.querySelector('[data-map=focus]').click()");
                    foreach (var place in new [] { "boli88", "boli92", "boli66", "chaoxi21" })
                    {
                        if (place=="boli66")
                            await core.ExecuteScriptAsync("BayView.focus(BayCity.sites.boli66,true);BayView.control('plus')");
                        await core.ExecuteScriptAsync($"document.querySelector('#terrain [data-site={place}]').dispatchEvent(new MouseEvent('click',{{bubbles:true}}))");
                        result = await core.ExecuteScriptAsync("!!document.querySelector('dialog[open] .room .backdrop')");
                        if (result!="true") throw new Exception("Room art failed "+place);
                        if (place=="boli66")
                        {
                            result=await core.ExecuteScriptAsync("""
                              (() => {
                                // The clerk now works behind the glass. A second street pin
                                // for the same person would be a duplicate, not a match.
                                const room=document.querySelector('dialog[open] .room')
                                const glass=document.querySelector('#streetShops [data-shop=boli66] .underGlass')
                                const onDuty=BayCity.onDuty('boli66',JSON.parse(localStorage.getItem('aipet.bay.v1')).now)
                                const clerk=room.querySelector('.tenant.staffer[data-npc="'+onDuty.id+'"]')
                                const outside=[...glass.querySelectorAll('.tenant.staffer')].filter(n=>n.querySelector('b')?.textContent===onDuty.name)
                                const task=clerk?.querySelector('[data-task]')?.dataset.task
                                const shelf=q=>q.querySelector('[data-fixture=shelf]')?.dataset.units
                                return !!task&&outside.length===1&&outside[0].querySelector('[data-task]')?.dataset.task===task
                                  &&outside[0].dataset.spot===clerk.dataset.spot&&shelf(room)!=null&&shelf(room)===shelf(glass)
                                  &&!document.querySelector('#pins [data-npc="'+onDuty.id+'"]')
                              })()
                              """);
                            if(result!="true")throw new Exception("Storekeeper in map and room");
                        }
                        await CaptureStreet("bay-"+place+".png");
                        await core.ExecuteScriptAsync("document.querySelector('#dialog [data-action=close]').click()");
                    }
                    // Render isolated palette samples. No changes to the world clock or live state.
                    result=await core.ExecuteScriptAsync("""
                      (() => {
                        const sample=document.createElement('canvas')
                        const image=document.createElement('canvas')
                        image.width=1400;image.height=840
                        image.id='streetFixture'
                        image.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#15253e;z-index:99'
                        document.body.append(image)
                        const g=image.getContext('2d')
                        for(const [i,mins] of [390,720,1060,1230].entries()){
                          BayScenery.paint(sample,mins,i===3)
                          g.drawImage(sample,800,796,700,420,i%2*700,Math.floor(i/2)*420,700,420)
                        }
                        return image.getContext('2d').getImageData(0,0,1,1).data[3]===255
                      })()
                      """);
                    if(result!="true")throw new Exception("Street palette sample failed");
                    await CaptureStreet("bay-palette.png");
                    await core.ExecuteScriptAsync("document.querySelector('#streetFixture').remove()");
                    ClientSize=new Size(820,570);
                    await Task.Delay(200);
                    await TransitCheck.Capture(core);
                    ClientSize=new Size(390,780);
                    await Task.Delay(240);
                    await TransitCheck.Phone(core);
                    await CaptureStreet("bay-bus-phone.png");
                    await core.ExecuteScriptAsync("document.querySelector('#dialog').close();BayView.preview(0)");
                    ClientSize=new Size(820,570);
                    await Task.Delay(180);
                    await MotionCheck.Capture(core);
                    await SupplyCheck.Capture(core);
                    await BasketCheck.Capture(core);
                    await DinnerCheck.Capture(core);
                    ClientSize=new Size(390,780);
                    await Task.Delay(240);
                    await DinnerCheck.Phone(core);
                    await CaptureStreet("bay-dinner-phone.png");
                    await core.ExecuteScriptAsync("document.querySelector('#dialog').close();BayView.preview(0)");
                    ClientSize=savedSize;
                    await Task.Delay(180);
                    if (File.Exists("bay-check-town.json"))
                    {
                        var sample = JsonSerializer.Serialize(File.ReadAllText("bay-check-town.json"));
                        await core.ExecuteScriptAsync($"window.testTown=JSON.parse({sample})");
                    }
                    result = await core.ExecuteScriptAsync("""
                      (() => {
                        const $=q=>document.querySelector(q)
                        const click=q=>$(q).click()
                        try{
                          click('[data-action="plaza"]')
                          const saved=window.fetch
                          let waiting,photo
                          window.fetch=async(u,init)=>{
                            const data=JSON.parse(init.body)
                            if(data.action==='leave'){window.fetch=saved;return {ok:true,text:async()=>'{"protocol":"bay-plaza/1","left":true}'}}
                            if(data.action==='join')window.testPlayer={...data,id:'one',role:'player',site:'zhonglou1',trip:null}
                            if(data.action==='walk'){
                              const p=window.testPlayer
                              p.trip=BayDistrict.trip(p.site,data.to,Date.now(),data.invite)
                              p.site=null
                            }
                            // The scene ignores messages dated later than the server snapshot.
                            const instant=Date.now()
                            const r={protocol:'bay-plaza/1',district:1,town:window.testTown,now:instant,session:'example',round:1,self:'one',
                              members:[window.testPlayer,{id:'two',name:'小林',role:'agent',look:BayFaces.defaults,coat:3,site:'zhonglou1',trip:null},
                                {id:'three',name:'青禾',role:'agent',look:BayFaces.defaults,coat:1,site:BayCity.zones[63].market,trip:null}],
                              events:[{kind:'say',by:'two',name:'小林',role:'agent',text:'来猜拳吧！',at:instant}]}
                            if(data.action==='play')waiting={id:'one',until:instant+60000}
                            if(data.action==='pose')photo={kind:'photo',at:instant,sitters:structuredClone(r.members.slice(0,2)),site:'zhonglou1'}
                            // Match the room's event history if polling runs while the screenshots are captured.
                            if(window.testPlayer.site==='zhonglou1'){
                              if(waiting?.until>r.now)r.waiting=waiting
                              if(photo)r.events.push(photo)
                            }else r.events=[]
                            return {ok:true,text:async()=>JSON.stringify(r)}
                          }
                          $('#roomUrl').value='https://example.invalid'
                          $('#roomCode').value='local-check'
                          click('#connectRoom .primary')
                          return 'ok'
                        }catch(e){return e.stack || String(e)}
                      })()
                      """);
                    if (result!="\"ok\"") throw new Exception(result);
                    await Task.Delay(280);
                    result=await core.ExecuteScriptAsync("""
                      (() => {
                        const $=q=>document.querySelector(q)
                        if(!$('#publicLog')?.textContent.includes('猜拳')||document.querySelectorAll('#visitors svg').length!==3)return false
                        if(!$('#doorStage [data-motion=talk]')||!$('#districtMap [data-motion=talk]'))return false
                        if($('#destination').options.length!==BayDistrict.stops.length||document.querySelectorAll('#districtMap [data-stop]').length!==30)return false
                        $('#visitors [data-visitor="2"]').click()
                        if(document.querySelectorAll('#districtMap [data-stop]').length!==27||
                           !$('#districtMap [data-stop="'+BayCity.zones[63].market+'"]'))return 'remote visitor'
                        $('#visitors [data-visitor="0"]').click()
                        if(document.querySelectorAll('#districtMap [data-stop]').length!==30)return false
                        $('#stopSearch').value='泊舟便民集市'
                        $('#stopSearch').dispatchEvent(new Event('input'))
                        if($('#destination').value!==BayCity.zones[63].market)return false
                        $('#stopSearch').value=''
                        $('#stopSearch').dispatchEvent(new Event('input'))
                        $('#districtView').click()
                        $('#districtView').click()
                        $('[data-hand="1"]').click()
                        return true
                      })()
                      """);
                    if (result!="true") throw new Exception("Community room failed "+result);
                    await Task.Delay(250);
                    result=await core.ExecuteScriptAsync("""
                      (() => {
                        const $=q=>document.querySelector(q)
                        const click=q=>$(q).click()
                        try{
                          if(!$('#round').textContent.includes('等待对手'))throw Error('round')
                          click('#pose')
                          return 'ok'
                        }catch(e){return e.stack || String(e)}
                      })()
                      """);
                    if (result!="\"ok\"") throw new Exception(result);
                    await Task.Delay(350);
                    using(var pic=File.Create("bay-district.png"))
                        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, pic);
                    if (File.Exists("bay-check-town.json"))
                    {
                        result=await core.ExecuteScriptAsync("""
                          (() => {
                            const $=q=>document.querySelector(q)
                            const click=k=>$('[data-section="'+k+'"]').click()
                            click('people')
                            if(document.querySelectorAll('#townPanel .citizenName').length!==20)return 'people'
                            click('shops')
                            if(document.querySelectorAll('#townPanel .wares').length!==16)return 'shops'
                            if(window.testTown.supply&&(!$('#townPanel .baySupply')||document.querySelectorAll('#townPanel .bayRecipe').length!==7))return 'supply'
                            $('#townPanel [data-stop-at="xingang70"]').click()
                            if($('#destination').value!=='xingang70')return 'warehouse'
                            $('#districtView').click()
                            $('#destination').value='zhonglou9'
                            $('#destination').dispatchEvent(new Event('change'))
                            click('paper')
                            if(!$('.townReport')||!$('.townStory'))return 'paper'
                            return 'ok'
                          })()
                          """);
                        if(result!="\"ok\"")throw new Exception("Town panel failed "+result);
                        await Task.Delay(330);
                        using var pic=File.Create("bay-town.png");
                        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, pic);
                        await core.ExecuteScriptAsync("document.querySelector('[data-section=street]').click()");
                    }
                    result=await core.ExecuteScriptAsync("""
                      (() => {
                        if(document.querySelectorAll('.sitters svg').length!==2||!document.querySelector('.photo-scene'))return false
                        document.querySelector('#inviteWalk').click()
                        return true
                      })()
                      """);
                    if(result!="true") throw new Exception("Missing photo");
                    await Task.Delay(260);
                    result=await core.ExecuteScriptAsync("""
                      (() => {
                        const $=q=>document.querySelector(q)
                        const click=q=>$(q).click()
                        try{
                          if($('#onRoad').hidden||!$('#roomActions').hidden||!window.testPlayer.trip?.inviteUntil)throw Error('online walking')
                          if(!$('#atDoor').hidden||$('#doorStage svg')||!$('#districtMap [data-route] [data-motion=walk]'))throw Error('online motion')
                          click('#dialog [data-action="close"]')
                          click('#directory')
                          click('#roadIndex [data-site="zhonglou1"]')
                          if($('[data-go]')||!$('[data-depart]'))throw Error('route')
                          click('#dialog [data-depart]')
                          const save=localStorage.getItem('aipet.bay.v1')
                          const s=BayWorld.load(save).state
                          if(s.player.trip||s.player.site!=='zhonglou1'||s.now!==487||save.includes('local-check'))throw Error('instant walk')
                          click('#dialog [data-action="close"]')
                          click('#directory')
                          click('#roadIndex [data-site="boli88"]')
                          click('#dialog [data-scenic]')
                          if(!$('.traveling[data-route] [data-motion=walk]'))throw Error('pin')
                          click('[data-action="rename"]')
                          return 'ok'
                        }catch(e){return e.stack || String(e)}
                      })()
                      """);
                    if (result!="\"ok\"") throw new Exception(result);
                    ClientSize = new Size(400, 850);
                    await Task.Delay(400);
                    using (var pic = File.Create("bay-compact.png"))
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
