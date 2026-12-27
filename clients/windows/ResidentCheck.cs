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
            """);
        using var image=File.Create("bay-"+name+".png");
        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,image);
    }
    internal static async Task Capture(CoreWebView2 core, Action<Size> resize)
    {
        await Check(core, """
            $('[data-letters]').click()
            if(document.querySelectorAll('.letterCard').length!==3)throw Error('letters')
            if(/澄汐|棠梨|晚灯/.test($('.letterBoard').textContent))throw Error('introduced too early')
            """);
        await Task.Delay(500);
        await Check(core,"""
            for(const el of document.querySelectorAll('.letterCard img'))if(!el.naturalWidth)throw Error('portrait '+el.alt)
            """);
        await Save(core,"letters");
        resize(new Size(390,850));
        await Save(core,"letters-phone");
        await Check(core,"""
            const card=$('[data-letter=tangli]'),site=card.dataset.site
            card.click()
            if($('.letterBoard')||!$('#dialog').textContent.includes(BayCity.sites[site].title))throw Error('letter to door')
            const game=BayWorld.load(localStorage.getItem('aipet.bay.v1')).state
            if(game.player.contacts.tangli||game.player.trip)throw Error('unexpected interaction')
            $('#dialog [data-action=close]').click()
            """);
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
              const street=BayStreets({state:()=>s,esc:x=>String(x),modal})
              street.click({site})
              const worker=document.querySelector('#dialog [data-person="'+id+'"]')
              if(!worker?.querySelector('[data-task="'+task+'"]')||worker.dataset.spot!==loc.spot)
                throw Error('station '+id+' '+task+' '+worker?.outerHTML?.slice(0,200))
              if(i===6&&!$('#dialog').textContent.includes('辫子面包三明治'))throw Error('bread not on menu')
            }
            """);
        for(int i=0;i<7;i++)
        {
            await Check(core,"castStop("+i+")");
            await Save(core,"shift-"+i);
        }
        await Check(core,"$('#dialog').close();delete window.castStop");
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
