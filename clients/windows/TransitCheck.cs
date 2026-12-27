using Microsoft.Web.WebView2.Core;

namespace BayTown;

// Uses the same timetable, map projection, vehicle art and household scenes as the client.
// The isolated fixture is not connected to the player's clock or localStorage.
internal static class TransitCheck
{
    internal static async Task Capture(CoreWebView2 core)
    {
        var result=await core.ExecuteScriptAsync("""
          (() => {
            try {
              const E=BayWorld,C=BayCity,G=E.groceries,B=BayTransit,V=BayBusView
              const s=E.create(1,0,0,0),l=B.links[1],base=document.createElement('canvas')
              E.daily.setup(s)
              const layer=document.createElement('div')
              layer.id='busDemo'
              layer.style.cssText='position:fixed;left:0;top:0;background:#112d3c;color:#ffefcb;padding:23px 44px;width:820px;height:570px;box-sizing:border-box;z-index:999;font:600 18px/1.5 "Microsoft YaHei";transform-origin:0 0;transform:scale('+Math.min(innerWidth/820,innerHeight/570)+')'
              layer.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px"><b style="font-size:21px"><span style="border-radius:7px;background:#f2c05e;color:#16333c;padding:2px 11px">101</span>　梅岭　→　银沙</b><span id="busWhen"></span></div><div class="room" style="margin:0"></div><div id="busWords" style="text-align:center;margin-top:14px;color:#ffd879;font-size:21px"></div><div id="busWhere" style="text-align:center;margin-top:6px;color:#c1dfdd"></div>'
              document.documentElement.style.overflow='hidden'
              document.body.append(layer)
              const room=layer.querySelector('.room')
              const frames=[
                [477,6,10,'曹沐然从家里出发，步行去梅岭大道站'],
                [483,2,11,'早高峰 · 提前到站，等开往海湾区的车'],
                [485,1,11,'车门打开，曹沐然上车'],
                [486,9,30,'101 路发车，途经禾田大道站'],
                [495,1,10,'银沙大道站到了，曹沐然下车'],
                [496,8,10,'沿银沙河路步行，赶往码头'],
                [510,1,10,'08:30 开工，和王明亭一起当班'],
                [1143,3,10,'晚饭后约好串门，再到梅岭大道站等车'],
                [1146,9,14,'去银沙人家，王明亭住在 201 室'],
                [1155,3,6,'下车后再走两分钟'],
                [1169,1,14,'两人聊了会儿天，回程坐 19:51 的车']
              ]
              window.busFrame=i=>{
                try{
                  let offset=i,j=0
                  while(offset>=frames[j][2])offset-=frames[j++][2]
                  const [start,duration,len,caption]=frames[j]
                  const t=1440+start+offset/len*duration
                  E.advance(s,Math.floor(t))
                  const rain=E.weather(s)==='雨',data=B.snapshot(s.groceries)
                  const a=B.activity(l,t,rain,data)
                  if(!a)return 'missing commute'
                  let where
                  if(a.trip){
                    const n=C.area(a.point),pt=C.project(a.point,n)
                    const x=pt.x-300,y=pt.y-183
                    BayScenery.paint(base,s.now%1440,rain,n)
                    const canvas=document.createElement('canvas')
                    canvas.width=1464;canvas.height=780
                    canvas.style.cssText='width:100%;height:100%;display:block'
                    BayScenery.panorama(canvas,base,x,y,600,320,s.now%1440,rain)
                    room.replaceChildren(canvas)
                    room.insertAdjacentHTML('beforeend',`<svg viewBox="${x} ${y} 600 320" style="position:absolute;inset:0;width:100%;height:100%"></svg>`)
                    const svg=room.querySelector('svg'),items=V.entities(n,t,rain,data)
                    V.draw(svg,n,items,{})
                    const rider=svg.querySelector('[data-watch="r1"]')
                    const bus=svg.querySelector('[data-watch="b'+a.trip.run+'"]')
                    if(a.point.mode==='ride'){
                      if(rider||!bus||!bus.textContent.includes(l.worker.name))return 'onboard '+i
                    }else if(!rider)return 'no passenger '+i
                    where=C.zones[n].region+'　/　'+C.zones[n].name+'街区　　　'+a.label
                  }else{
                    const b=C.sites[a.site]
                    const cast=G.local(s,b.zone,rain).filter(p=>p.site===a.site&&(!a.room||a.room===p.room))
                      .map(p=>({state:p,name:p.name,art:st=>BayView.walker(p,st)}))
                    if(!cast.some(p=>p.state.id===l.worker.id)||!cast.some(p=>p.state.id===l.friend.id))return 'missing peers'
                    room.innerHTML=BayVenue.render(b,s.now%1440,rain,null,cast,t%1*60000)
                    where=b.title+'　·　'+b.address+(a.room?'　201 室':'')
                  }
                  layer.querySelector('#busWhen').textContent='第二天　'+E.clock(s.now)
                  layer.querySelector('#busWords').textContent=caption
                  layer.querySelector('#busWhere').textContent=where
                  for(const el of room.querySelectorAll('[data-motion]'))el.style.setProperty('--beat','-'+(i*100+(el.closest('[data-spot="seat1"]')?1700:0))+'ms')
                  for(const a of room.getAnimations({subtree:true})){a.pause();a.currentTime=0}
                  return 'ok'
                }catch(e){return e.stack||String(e)}
              }
              return 'ok'
            }catch(e){return e.stack||String(e)}
          })()
          """);
        if(result!="\"ok\"")throw new Exception(result);
        for(int i=0;i<136;i++)
        {
            result=await core.ExecuteScriptAsync($"busFrame({i})");
            if(result!="\"ok\"")throw new Exception($"Transit frame {i}: {result}");
            await Task.Delay(i==0?200:38);
            using var capture=File.Create($"bay-bus-{i:000}.png");
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,capture);
        }
        await core.ExecuteScriptAsync("document.querySelector('#busDemo').remove();delete window.busFrame;document.documentElement.style.overflow=''");
    }
    internal static async Task Phone(CoreWebView2 core)
    {
        var result=await core.ExecuteScriptAsync("""
          (() => {
            try{
              const s=BayWorld.create(1,0,0,0),dialog=document.querySelector('#dialog')
              BayWorld.daily.setup(s)
              BayWorld.advance(s,1440+483)
              const saved=BayWorld.load(localStorage.getItem('aipet.bay.v1')).state
              const sample=BayWorld.create(1,0,0,0)
              BayWorld.daily.setup(sample)
              BayWorld.advance(sample,1440+488)
              sample.timeline={epochDay:0,start:0,count:0,fresh:true}
              BayView.render(sample,null,true)
              BayView.watchBus('r1')
              if(document.querySelector('#following').hidden||!document.querySelector('#busPan')?.dataset.crop||
                !document.querySelector('#transitMap [data-watch="b101-W13"]'))return 'follow camera'
              BayView.unwatch()
              BayView.render(saved,null)
              const streets=BayStreets({state:()=>s,esc:String,modal:(title,body)=>{
                document.querySelector('#dialogInner').innerHTML='<div class="detail"><h2>'+title+'</h2><button data-action="close">关闭</button></div>'+body
                if(!dialog.open)dialog.showModal()
                if(dialog.scrollWidth>dialog.clientWidth+1)throw Error('overflow '+title)
              }})
              const open=selector=>streets.click(dialog.querySelector(selector).dataset)
              BayView.preview(0)
              streets.directory()
              open('[data-bus]')
              open('[data-line="101"]')
              open('[data-site="'+BayCity.zones[1].market+'"]')
              if(!dialog.querySelector('[data-ride]'))return 'ride button'
              streets.click({bus:'3'})
              open('[data-commuter="1"]')
              if(!dialog.textContent.includes('08:06')||!dialog.querySelector('[data-watch="r1"]'))return 'run details'
              open('[data-bus]')
              dialog.scrollTop=0
              if(!document.querySelector('#transitMap .busItem'))return 'no platforms'
              return 'ok'
            }catch(e){return e.stack||String(e)}
          })()
          """);
        if(result!="\"ok\"")throw new Exception("Transit controls: "+result);
    }
}
