using Microsoft.Web.WebView2.Core;
using System.Text.Json;

namespace BayTown;

// Uses anonymous room snapshots from tools/route_samples.cjs. Isolated verification profiles only.
internal static class RouteCheck
{
    private static async Task Check(CoreWebView2 core, string script)
    {
        var value=await core.ExecuteScriptAsync("(()=>{try{"+script+";return 'ok'}catch(e){return e.stack||String(e)}})()");
        if(value!="\"ok\"")throw new Exception("Route check: "+value);
    }
    private static async Task Save(CoreWebView2 core, string file, int delay=220)
    {
        await Task.Delay(delay);
        using var image=File.Create(file);
        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,image);
    }
    internal static async Task Capture(CoreWebView2 core)
    {
        var sample=JsonSerializer.Serialize(File.ReadAllText("bay-check-routes.json"));
        await core.ExecuteScriptAsync($"window.roadSamples=JSON.parse({sample})");
        await Check(core,"""
            const {packed,base}=roadSamples,B=BayTransit,C=BayCity,V=BayBusView,G=BayGroceries
            const l=B.links[250],network=packed.town.transit,trips=B.shifts(false,network)
            const back=trips[l.id].back
            if(back.legs.length!==2||back.legs[1].missed!==1||back.until!==971)throw Error('transfer timing')
            if(packed.members.length!==6||!packed.members.some(m=>m.role==='agent'))throw Error('shared ride')
            const night=G.fresh(1439),late=B.snapshot(night),table=B.shifts(false,late)
            const delayed=late.shows.find(i=>table[i].home.missed)
            const missed=late.shows.find(i=>table[i].home.walk)
            if(!delayed||!missed)throw Error('night crowd')
            const layer=document.createElement('section')
            layer.id='routeSample'
            layer.style.cssText='position:fixed;inset:0 auto auto 0;z-index:999;width:820px;height:570px;box-sizing:border-box;background:#102e37;color:#fdf2d9;padding:18px 34px;transform-origin:0 0;transform:scale('+Math.min(innerWidth/820,innerHeight/570)+');font:600 17px/1.45 "Microsoft YaHei"'
            layer.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;margin:0 0 10px"><span id="routeTag" style="color:#113e40;background:#ffcd74;padding:4px 12px;border-radius:9px"></span><b id="routeTitle" style="font-size:21px"></b><span id="routeTime" style="font-size:23px;color:#fff0bd"></span></div><div id="routePicture" style="position:relative;height:350px;overflow:hidden;border-radius:14px"></div><div style="display:grid;grid-template-columns:1fr 300px;gap:12px;align-items:center;margin:17px 0 0"><div><b id="routeWords" style="display:block;font-size:20px;color:#ffda87"></b><span id="routeState" style="display:block;font-size:16px;margin:8px 0 0;color:#d2e8df"></span></div><div id="routeMap"></div></div>'
            document.documentElement.style.overflow='hidden'
            document.body.append(layer)
            const $=id=>layer.querySelector('#'+id)
            const canvas=document.createElement('canvas'),ground=document.createElement('canvas')
            canvas.width=1504;canvas.height=700
            canvas.style.cssText='width:100%;height:100%;display:block'
            const photo=$('routePicture'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
            svg.style.cssText='position:absolute;inset:0;width:100%;height:100%'
            photo.append(canvas,svg)
            const frames=[
              [923,1,6,'从沙湾回梅岭交班，要坐两趟车'],
              [924,.5,7,'202 路进站，朱若青上车'],
              [924.5,5.5,16,'向北坐两站，先到银沙'],
              [930,1,7,'银沙西街站，下车'],
              [931,3,12,'穿过路口，走到银沙大道站'],
              [934,3.4,6,'等开往梅岭的 101 路'],
              [937.4,1.6,12,'玩家和智能体坐满了这一班'],
              [939,1.7,12,'车开走了，朱若青留在站台'],
              [940.7,8.3,7,'等下一班，交班要晚一分钟了'],
              [949,1,9,'下一班 101 路到了'],
              [950,1,8,'这回有空位，上车'],
              [951,9,24,'途经禾田，继续向东'],
              [960,1,9,'到梅岭大道站了'],
              [961,9.9,17,'再走十一分钟，回面馆交班']
            ]
            window.routeCount=frames.reduce((n,a)=>n+a[2],0)
            window.routeFrame=i=>{
              let t,caption,p=l,data=network,guests=packed.members
              if(i>=0){
                let j=0
                while(i>=frames[j][2])i-=frames[j++][2]
                const [start,len,count,title]=frames[j]
                t=base+start+len*i/count
                caption=title
              }else{
                data=late;guests=[]
                p=B.riders[i===-1||i===-2?delayed:missed]
                const trip=table[p.id].home
                t=i===-1?trip.leave-14.6:i===-2?trip.leave-11.8:trip.walk.at+.9
                caption=i===-1?'演出散场，按到站先后排队':i===-2?'第一班满座，后面的人往前挪':'末班也满了，沿街走回家'
              }
              const a=B.activity(p,t,false,data),pt=a?.point
              if(!pt)throw Error('no passenger '+t)
              const n=C.area(pt),q=C.project(pt,n),m=t%1440
              const wide=i===-1||i===-2,w=wide?875:660,h=w*350/752
              const x=(wide?C.stops['h'+p.to].x-C.zones[n].x+160:q.x)-w/2
              const y=wide?710-h*.56:q.y-201
              BayScenery.paint(ground,Math.floor(m),false,n)
              BayScenery.panorama(canvas,ground,x,y,w,h,Math.floor(m),false)
              svg.setAttribute('viewBox',[x,y,w,h].join(' '))
              V.draw(svg,n,V.entities(n,t,false,data,null,guests),{})
              const rider=svg.querySelector('[data-watch="r'+p.id+'"]')
              const bus=svg.querySelector('[data-watch="b'+pt.run+'"]')
              if(pt.mode==='ride'?(rider||!bus||!bus.textContent.includes(p.worker.name)):!rider)throw Error('passenger '+m)
              if(m>=938&&m<=939&&!svg.querySelector('[data-watch="b101-E52"][data-load="6"]'))throw Error('no full bus')
              if(i===-1&&svg.querySelectorAll('[data-watch^="r"]').length<B.capacity)throw Error('no line')
              $('routeTag').textContent=p.worker.name+' · '+a.kind
              $('routeTime').textContent=BayWorld.clock(Math.floor(m))
              $('routeTitle').textContent=p.show?C.sites[p.show].title+'　→　'+C.zones[p.from].name:'沙湾　→　银沙换乘　→　梅岭'
              $('routeWords').textContent=caption
              $('routeState').textContent=C.zones[n].name+'街区　/　'+a.label
              $('routeMap').innerHTML=V.diagram(a.trip,m)||'<div style="text-align:right">次日 '+BayWorld.clock(a.trip.until)+' 到家</div>'
              for(const el of photo.querySelectorAll('[data-motion]'))el.style.setProperty('--beat','-'+(i*100+500)+'ms')
              for(const a of photo.getAnimations({subtree:true})){a.pause();a.currentTime=0}
            }
            """);
        int frames=int.Parse(await core.ExecuteScriptAsync("routeCount"));
        for(int i=-3;i<frames;i++)
        {
            await Check(core,$"routeFrame({i})");
            await Save(core,i<0?$"bay-queue{-i}.png":$"bay-transfer-{i:000}.png",i<=0?150:36);
        }
        await core.ExecuteScriptAsync("document.querySelector('#routeSample').remove();delete window.routeFrame;delete window.routeCount;document.documentElement.style.overflow=''");
    }
    internal static async Task Phone(CoreWebView2 core)
    {
        await Check(core,"""
            const dialog=document.querySelector('#dialog'),body=document.querySelector('#dialogInner')
            const s=BayWorld.create(1,0,0,0)
            BayWorld.daily.setup(s);BayWorld.advance(s,480)
            const streets=BayStreets({state:()=>s,esc:String,modal:(title,html)=>{
              body.innerHTML='<div class="detail"><h2>'+title+'</h2><button data-action="close">关闭</button></div>'+html
              if(!dialog.open)dialog.showModal()
              dialog.scrollTop=0
            }})
            streets.directory()
            dialog.querySelector('[data-ward="7"]').click()
            dialog.querySelector('[data-zone="63"]').click()
            if(!dialog.querySelector('.atlasBus'))throw Error('city map route')
            streets.click(dialog.querySelector('.atlasBus').dataset)
            if(!dialog.querySelector('[data-ride]')?.dataset.run.includes('/')||
              dialog.querySelectorAll('.rideStep').length!==2||dialog.scrollWidth>dialog.clientWidth+1)throw Error('route sheet')
            """);
        await Save(core,"bay-transfer-phone.png");
        await Check(core,"""
            const $=id=>document.getElementById(id),dialog=$('dialog')
            $('dialogInner').innerHTML='<div class="detail"><h2>联机街区</h2><button data-action="close">关闭</button></div><div class="onlineLayout"><section>'+BayPromenade.html+'<div id="visitors" class="visitors"></div></section><section>'+BayCommons.html+'<div id="streetPanel"><div id="roomActions"><div id="streetNPC"></div><input id="publicText"><button id="pose"></button></div><div id="onRoad"></div></div></section></div>'
            let action
            const draw=BayPromenade.mount(data=>action=data,t=>BayWorld.clock(Math.floor(BayDistrict.minutes(t))),String)
            window.renderRoad=draw
            const q=roadSamples
            draw(q.lobby)
            $('destination').value=q.preview.preview.trip.to
            $('destination').onchange()
            const click=k=>dialog.querySelector('[data-transit="'+k+'"]').click()
            click('check')
            if(action.action!=='route'||action.to!==$('destination').value)throw Error('online preview')
            draw(q.preview)
            click('invite')
            if(action.action!=='ride'||!action.invite||action.expected!==q.preview.preview.expected)throw Error('invite bus')
            click('ride')
            if(action.action!=='ride'||action.invite)throw Error('online ride')
            dialog.querySelector('#atDoor').open=false
            dialog.scrollTop=0
            if(dialog.scrollWidth>dialog.clientWidth+1)throw Error('online narrow overflow')
            """);
        await Save(core,"bay-ride-offer.png");
        await Check(core,"""
            const $=id=>document.getElementById(id),q=roadSamples
            for(const [r,label] of [[q.ride,'步行去'],[q.aboard,'号座'],[q.transfer,'换乘'],[q.second,'号座']]){
              renderRoad(r)
              if(!$('chooseRoad').hidden||!$('roomActions').hidden||$('onRoad').hidden||!$('myStreet').textContent.includes(label))
                throw Error('online ride '+label+' '+$('myStreet').textContent)
              const me=r.members.find(m=>m.id===r.self)
              const pos=BayDistrict.point(me,r.now)
              if(pos.run){
                const vehicle=$('districtMap').querySelector('[data-watch="b'+pos.run+'"]')
                if(!vehicle?.textContent.includes('我')||!vehicle.textContent.includes('青禾'))throw Error('bus occupants')
              }
              if($('dialog').scrollWidth>$('dialog').clientWidth+1)throw Error('travel overflow')
            }
            $('dialog').scrollTop=0
            """);
        await Save(core,"bay-ride-phone.png");
        await core.ExecuteScriptAsync("document.getElementById('dialog').close();document.getElementById('dialogInner').replaceChildren();delete window.renderRoad;delete window.roadSamples");
    }
}
