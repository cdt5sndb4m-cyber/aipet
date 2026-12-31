using Microsoft.Web.WebView2.Core;
using System.Text.Json;

namespace BayTown;

// Test only. tools/cast_samples.cjs supplies a public snapshot from a short-lived loopback server.
internal static class ResidentCheck
{
    private static async Task Check(CoreWebView2 core, string script)
    {
        var value=await core.ExecuteScriptAsync("(()=>{try{const $=q=>document.querySelector(q);"+script+";return 'ok'}catch(e){return e.stack||String(e)}})()");
        if(value!="\"ok\"")throw new Exception("New residents: "+value);
    }
    private static async Task Save(CoreWebView2 core, string name)
    {
        await Task.Delay(280);
        await Check(core, """
            const d=$('#dialog')
            if(!d.open||d.scrollWidth>d.clientWidth+2)throw Error('dialog overflow '+d.scrollWidth+'/'+d.clientWidth)
            for(const c of d.querySelectorAll('.letterCard,.folkCard')){
              if(c.scrollHeight>c.clientHeight+3||c.offsetHeight<128||c.scrollWidth>c.clientWidth+2)
                throw Error('cropped card '+c.dataset.letter+' '+c.dataset.npc+' '+[c.scrollHeight,c.clientHeight,c.clientWidth,c.scrollWidth])
            }
            """);
        using var image=File.Create("bay-"+name+".png");
        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,image);
    }
    // Exercise the real handset and the WebView2 save bridge in the temporary
    // verification profile. The other checks start from the same new arrival.
    private static async Task CheckMoments(CoreWebView2 core)
    {
        var before=await core.ExecuteScriptAsync("localStorage.getItem('aipet.bay.v1')");
        await Check(core,"""
            $('#phone').click()
            $('#handset [data-go=moments]').click()
            if(!$('#handset .mmBlank'))throw Error('friends before meeting')
            $('#handset [data-moment-write]').click()
            const draft=$('#mmDraft')
            draft.value='出发前，在海湾拍一张。'
            draft.dispatchEvent(new Event('input',{bubbles:true}))
            $('[data-mm-image="self.close"]').click()
            $('#mmForm [type=submit]').click()
            const stored=BayWorld.load(localStorage.getItem('aipet.bay.v1'))
            const post=BayWorld.moments.list(stored.state,'mine').rows[0]
            if(stored.version!==26||!post.media.close||post.text!==draft.value||
               BayWorld.save(stored.state).includes(post.text))throw Error('private post')
            if($('#phList').scrollWidth>$('#phList').clientWidth+1)throw Error('phone width')
            $('#handset [data-mm-photo]').click()
            """);
        await Task.Delay(520);
        await Check(core,"""
            const stage=$('.mmViewer[open] .mmStage')
            if(stage.querySelector('.mmTile img')?.naturalWidth!==1536||!stage.querySelector('.mmClose svg'))
              throw Error('missing terrace or outfit')
            """);
        using(var image=File.Create("bay-native-selfie.png"))
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,image);
        await Check(core,"""
            $('[data-mm-close]').click()
            $('[data-mm-remove=post]').click()
            $('[data-mm-yes=post]').click()
            if(localStorage.getItem('aipet.bay.v1').includes('出发前，在海湾拍一张。'))throw Error('post removal')
            $('#handset [data-go=close]').click()
            """);
        await Check(core,"window.bayImport("+before+");$('#accept').click()");
    }
    internal static async Task Capture(CoreWebView2 core, Action<Size> resize)
    {
        await CheckMoments(core);
        await Check(core, """
            $('[data-letters]').click()
            if(document.querySelectorAll('.letterCard').length!==11||!$('[data-letter=shen]').textContent.includes('DeepSeek')||
               !$('[data-letter=gpt]').textContent.includes('ChatGPT'))throw Error('letters')
            if(/小鲸|小谷|小G|墨羽|金铃/.test($('.letterBoard').textContent))throw Error('introduced too early')
            for(const el of document.querySelectorAll('.letterCard'))if(!BayCity.sites[el.dataset.site]?.place)throw Error('private place')
            """);
        await Task.Delay(500);
        await Check(core,"""
            for(const el of document.querySelectorAll('.letterCard img'))if(!el.naturalWidth)throw Error('portrait '+el.alt)
            """);
        await Save(core,"stars");
        resize(new Size(390,850));
        await Save(core,"stars-phone");
        await Check(core,"""
            $('[data-letter=shen]').click()
            if(!$('#door')||$('.letterBoard'))throw Error('public route')
            $('#dialog [data-action=close]').click()
            $('[data-letters]').click()
            $('[data-letters=mail]').click()
            if(!$('.emptyMail'))throw Error('mail before introductions')
            $('[data-letters=locals]').click()
            if(document.querySelectorAll('.letterCard').length!==3||/澄汐|棠梨|晚灯/.test($('.letterBoard').textContent))throw Error('locals')
            """);
        await Check(core,"""
            const card=$('[data-letter=tangli]'),site=card.dataset.site
            card.click()
            if($('.letterBoard')||!$('#dialog').textContent.includes(BayCity.sites[site].title))throw Error('letter to door')
            const game=BayWorld.load(localStorage.getItem('aipet.bay.v1')).state
            if(game.player.contacts.tangli||game.player.contacts.shen||game.player.trip)throw Error('unexpected interaction')
            $('#dialog [data-action=close]').click()
            """);
        resize(new Size(1150,865));
        await Task.Delay(240);
        await Check(core,"""
            $('[data-action=neighbors]').click()
            const clerks=[...document.querySelectorAll('#crewList [data-npc]')]
            const suppliers=[...document.querySelectorAll('#crewList [data-supplier]')]
            const crew=[...clerks,...suppliers]
            if(clerks.length!==20||suppliers.length!==4||crew.some(b=>
              b.querySelector('[data-folk]')?.dataset.folk!==(b.dataset.npc||b.dataset.supplier))||
              new Set(crew.map(b=>b.querySelector('[data-folk]').dataset.face)).size!==24)throw Error('crew')
            """);
        await Save(core,"folk");
        resize(new Size(390,850));
        await Save(core,"folk-phone");
        await Check(core,"""
            $('#crewList [data-npc=npc5]').click()
            if(!$('.clerkPortrait [data-folk=npc5]'))throw Error('profile')
            $('.clerkPortrait [data-zoom-art]').click()
            if(!$('.portraitViewer[open] [data-folk=npc5] [data-attention=folk5]'))throw Error('full portrait')
            if(!$('.portraitViewer .actionViewer'))throw Error('resident focus')
            """);
        await Save(core,"chef");
        await Check(core,"$('.portraitViewer button').click();$('#dialog [data-action=close]').click()");
        resize(new Size(1150,865));
        await Task.Delay(240);
        var sample=JsonSerializer.Serialize(File.ReadAllText("bay-check-cast.json"));
        await core.ExecuteScriptAsync($"window.castFixture=JSON.parse({sample})");
        await Check(core,"""
            window.castStop=i=>{
              const {file,site,id,task}=castFixture.shifts[i]
              const s=BayWorld.load(file).state,loc=BayWorld.presence.locate(s,id)
              if(s.player.site!==site||loc.site!==site||!s.player.contacts[id])throw Error('attendance '+id)
              const modal=(title,body)=>{
                $('#dialogInner').innerHTML='<div class="detail"><h2>'+title+'</h2><span>'+BayWorld.clock(s.now)+'　东八区</span><button data-action="close">关闭</button></div>'+body+'<div id="error"></div>'
                if(!$('#dialog').open)$('#dialog').showModal()
                $('#dialog').scrollTop=0
              }
              BayView.render(s,null)
              const street=BayStreets({state:()=>s,esc:x=>String(x),modal})
              street.click({site})
              const worker=document.querySelector('#dialog [data-person="'+id+'"]')
              if(site==='zhonglou1'&&Number($('#dialog [data-clock]')?.dataset.clock)!==s.now%1440)throw Error('clock hands')
              const actor=worker?.querySelector('[data-rig="'+id+'"]')
              if(id==='shen'){
                const role=actor?.querySelector('[data-pier]'),dock=loc.shipment
                const sheet=i===7?'shen_pier':'shen_dockwear'
                if(!role?.querySelector('image[href="'+sheet+'.png"]')||
                   Number(role.dataset.pier)!==(dock.minutesLeft?dock.pending:0))
                  throw Error('missing dock animation '+dock.phase)
                if(!!$('#dialog [data-freight="fresh"]')!==!!dock.stock||
                   !!$('#dialog [data-freight="packed"]')!==!!dock.pending||
                   !!$('#dialog [data-spot=pierTruck]')!==!!dock.minutesLeft||
                   !!$('#dialog [data-fixture=rollers]')!==!!dock.minutesLeft)
                  throw Error('freight mismatch '+dock.phase)
              }else if(!actor?.querySelector('.figure-head image[href="'+id+'_idle.png"]')||
                 actor.querySelectorAll('.bay-ankle image:is([href="'+id+'_idle.png"],[href="wear-stride.png"])').length!==2)
                throw Error('incomplete cast artwork '+id)
              if(!worker?.querySelector('[data-task="'+task+'"]')||worker.dataset.spot!==loc.spot)
                throw Error('station '+id+' '+task+' '+worker?.outerHTML?.slice(0,200))
              if(i===6&&!$('#dialog').textContent.includes('辫子面包三明治'))throw Error('bread not on menu')
            }
            """);
        for(int i=0;i<14;i++)
        {
            await Check(core,"castStop("+i+")");
            await Save(core,"shift-"+i);
            await Check(core,"for(const el of document.querySelectorAll('#dialog img.backdrop'))if(!el.naturalWidth)throw Error('backdrop')");
        }
        await Check(core,"""
            delete window.castStop
            const mail=castFixture.mailbox
            let s
            const modal=(title,body)=>{
              $('#dialogInner').innerHTML='<div class="detail"><h2>'+title+'</h2><span>'+BayWorld.stamp(s.now)+'</span><button data-action="close">关闭</button></div>'+body
              $('#dialog').scrollTop=0
            }
            const street=BayStreets({state:()=>s,esc:x=>String(x),modal})
            window.mailScene=(key,stage)=>{
              s=BayWorld.load(mail[key]).state
              BayView.render(s,null)
              street.click({site:s.player.site})
              const work=$('#dialog [data-stationery="'+stage+'"]')
              if(stage&&(!work||!work.querySelector('image[href="scene-letters.png"]')))throw Error('mail stage '+key)
              if(stage==='paint'&&!work.querySelector('.desk-wash'))throw Error('missing wet paint')
              if(stage==='stamp'&&!work.querySelector('.desk-imprint [data-imprint]'))throw Error('missing anchor')
              if(stage&&stage!=='check'&&work.querySelectorAll('[data-grip]').length!==3)throw Error('disconnected hand')
            }
            window.checkLetters=()=>{
              mailScene('before')
              if(!$('#dialog [data-collect-mail]')||!$('#dialog .mailDrawer')||
                 document.querySelectorAll('#dialog [data-letter-slot]').length!==4)throw Error('no mail at tower')
            }
            window.checkReader=()=>{
              street.click({letters:'mail'})
              street.click({readCard:'shen'})
              if(!$('.mailPickup')||$('.postReader')||$('.letterBoard').textContent.includes(BayCatalog.stars.shen.card))throw Error('unclaimed post')
              mailScene('after')
              if($('#dialog [data-letter-slot]')||$('#dialog [data-collect-mail]'))throw Error('already collected')
              street.click({letters:'mail'})
              if(document.querySelectorAll('.letterBoard [data-read-card]').length!==4||!$('.letterBoard').textContent.includes(BayCatalog.stars.shen.card))
                throw Error('replay mail')
            }
            window.openLetter=(action)=>street.click(action)
            """);
        await Check(core,"mailScene('drawing','paint')");
        await Save(core,"mail-drawing");
        await Check(core,"mailScene('checking','check')");
        await Save(core,"mail-checking");
        await Check(core,"mailScene('stamping','stamp')");
        await Save(core,"mail-stamping");
        await Check(core,"checkLetters()");
        await Save(core,"mail-ready");
        await Check(core,"checkReader()");
        await Save(core,"postcards");
        await Check(core,"""
            openLetter({readCard:'shen'})
            if(!$('.turnCard[aria-pressed=false] .paintSide[aria-hidden=false] image')||document.activeElement!==$('.turnCard'))throw Error('cover')
            """);
        await Save(core,"mail-front");
        await Check(core,"""
            openLetter({turnCard:''})
            if(!$('.turnCard[aria-pressed=true] .wordSide[aria-hidden=false] [data-imprint]')||
               $('.noteLines').textContent!==BayCatalog.stars.shen.card)throw Error('missing message')
            """);
        await Task.Delay(400);
        await Save(core,"mail-back");
        await Check(core,"""
            openLetter({readCard:$('.postNav [data-read-card]:last-child').dataset.readCard})
            if($('.postReader').dataset.received==='shen'||$('.turnCard').getAttribute('aria-pressed')!=='false')throw Error('next card')
            openLetter({mailList:''})
            if(!document.activeElement.hasAttribute('data-read-card'))throw Error('mail focus')
            for(const key of ['checkReader','checkLetters','openLetter','mailScene'])delete window[key]
            $('#dialog').close()
            """);
        await Task.Delay(180);
        await Check(core,"""
            window.tableScene=key=>{
              const s=BayWorld.load(castFixture.lunch[key]).state
              const modal=(title,body)=>{
                $('#dialogInner').innerHTML='<div class="detail"><h2>'+title+'</h2><span>'+BayWorld.clock(s.now)+'　东八区</span><button data-action="close">关闭</button></div>'+body
                if(!$('#dialog').open)$('#dialog').showModal()
              }
              BayView.render(s,null)
              BayStreets({state:()=>s,esc:x=>String(x),modal}).click({site:s.player.site})
              const view=$('#dialog [data-booth="tushu20-0"]')
              if(!view||view.hasAttribute('data-my-table')!==(key!=='left'))throw Error('table '+key)
              if(key==='left')view.open=true
              const count=q=>view.querySelectorAll(q).length
              if(!view.open||!count('[data-campus-clock="'+s.now%1440+'"]')||
                count('[data-dish-art="0"]')!==(key==='wait'?1:2))throw Error('dishes '+key)
              if(key==='wait'&&!count('.side1 [data-task=wait]'))throw Error('wait')
              if(key==='both'&&count('[data-utensil=sticks]')!==2)throw Error('sticks')
              if(key==='talk'&&count('[data-regard=partner][data-motion=talk]')!==2)throw Error('talk')
              if(key==='left'&&!count('.leftPlate [data-portions-left="2"]'))throw Error('leftovers')
              view.scrollIntoView({block:'center'})
            }
            tableScene('wait')
            """);
        await Save(core,"lunch-wait");
        await Check(core,"tableScene('both')");
        await Save(core,"lunch-both");
        await Check(core,"tableScene('talk')");
        await Save(core,"lunch-talk");
        await Check(core,"tableScene('left')");
        await Save(core,"lunch-left");
        await Check(core,"""
            delete window.tableScene
            window.clerkScene=(key,id)=>{
              const s=BayWorld.load(castFixture.lunch[key]).state
              const modal=(title,body)=>{$('#dialogInner').innerHTML=body}
              BayView.render(s,null)
              BayStreets({state:()=>s,esc:x=>String(x),modal}).click({npc:id})
              $('.clerkPortrait button[data-zoom-art]').click()
              if(!$('.portraitViewer [data-attention] .eye-film'))throw Error('no eyes '+key)
            }
            clerkScene('tray','npc5')
            if(!$('.portraitViewer [data-regard=tray] [data-grasp=tray]'))throw Error('no tray')
            """);
        await Save(core,"chef-serving");
        await Check(core,"$('.portraitViewer>button').click()");
        await Task.Delay(140);
        await Check(core,"""
            clerkScene('noodles','npc3')
            if(!$('.portraitViewer [data-grip=noodles]')||!$('.portraitViewer .bay-furniture'))throw Error('no noodles')
            """);
        await Save(core,"neighbor-noodles");
        await Check(core,"""
            $('.portraitViewer .actionViewer button').click()
            $('.portraitViewer .actionViewer button+button').click()
            if(!$('.portraitViewer.paused .bay-pinch'))throw Error('no fingers')
            """);
        await Save(core,"neighbor-face");
        await Check(core,"delete window.clerkScene;$('.portraitViewer>button').click();$('#dialog').close()");

        await Task.Delay(180);
        await Check(core,"""
            window.origFetch=window.fetch
            window.portraitRequests=0
            const {portrait,snapshot}=castFixture
            window.fetch=async (url,init)=>{
              if(url!=='https://cast.invalid/v1/room')throw Error('unexpected endpoint')
              const data=JSON.parse(init.body)
              let r=snapshot
              if(data.action==='join')r={...snapshot,session:'demo'}
              if(data.action==='portrait'){
                if(portrait.id!==data.id)throw Error('unexpected portrait')
                window.portraitRequests++
                r=portrait
              }
              return new Response(JSON.stringify(r))
            }
            $('[data-action=plaza]').click()
            $('#roomUrl').value='https://cast.invalid/v1/room'
            $('#roomCode').value='local-check'
            $('#connectRoom').requestSubmit()
            """);
        await Task.Delay(520);
        await Check(core,"""
            const guests=[...document.querySelectorAll('#visitors .guestLook')]
            if(guests.length!==3)throw Error('guests '+$('#error').textContent)
            if(new Set(guests.map(b=>b.style.getPropertyValue('--uniform'))).size!==3)throw Error('uniform')
            if(guests.some(b=>!b.querySelector('[data-pin]')))throw Error('pins')
            guests[0].click()
            """);
        await Task.Delay(450);
        await Check(core,"""
            if(!$('.guestArt img')?.naturalWidth||!$('.guestArt [data-pin=wheat]')||!$('.guestInfo').textContent.includes('桃酥')||portraitRequests)throw Error('borrowed')
            """);
        await Save(core,"borrowed");
        await Check(core,"document.querySelectorAll('#visitors .guestLook')[2].click()");
        await Task.Delay(620);
        await Check(core,"""
            if(!$('.guestArt img')?.naturalWidth||!$('.guestArt [data-pin=leaf]')||!$('.guestInfo').textContent.includes('栖枝'))throw Error('custom')
            """);
        await Save(core,"harness");
        resize(new Size(390,850));
        await Task.Delay(310);
        await Check(core,"$('#visitors').scrollLeft=$('#visitors').scrollWidth");
        await Save(core,"harness-phone");
        await Check(core,"""
            if(!$('#districtMap').textContent.includes('栖枝'))throw Error('focused guest off map')
            $('.guestArt').click()
            if(!$('.guestViewer[open] [data-pin=leaf]')||!$('.guestViewer').textContent.includes('栖枝'))throw Error('missing pin in full portrait')
            $('.guestViewer button').click()
            """);
        await Task.Delay(3600);
        await Check(core,"""
            if(portraitRequests!==1||!$('.guestArt img')?.naturalWidth)throw Error('polling reloaded portrait')
            $('.guestInfo button').click()
            if(!$('#visitorDetail').hidden)throw Error('cancel focus')
            $('#dialog [data-action=close]').click()
            """);
        await Task.Delay(180);
        await Check(core,"window.fetch=origFetch;delete window.castFixture;delete window.origFetch");
    }
}
