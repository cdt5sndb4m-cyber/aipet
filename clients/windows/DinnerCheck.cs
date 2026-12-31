using Microsoft.Web.WebView2.Core;

namespace BayTown;

// Only called from --verify. Use a separate unsaved game, never the player's clock.
internal static class DinnerCheck
{
    internal static async Task Capture(CoreWebView2 core)
    {
        var result=await core.ExecuteScriptAsync("""
          (() => {
            try {
              const E=BayWorld,C=BayCity,G=E.groceries,s=E.create(1,0,0,0),z=C.zones[2]
              E.daily.setup(s)
              const layer=document.createElement('div'),base=document.createElement('canvas')
              layer.id='visitDemo'
              layer.style.cssText='position:fixed;left:0;top:0;background:#15383c;color:#ffefcb;padding:24px 52px;width:820px;height:570px;box-sizing:border-box;z-index:999;font:600 18px/1.5 "Microsoft YaHei";transform-origin:0 0;transform:scale('+Math.min(innerWidth/820,innerHeight/570)+')'
              layer.innerHTML='<div style="display:flex;justify-content:space-between;margin:0 0 14px;background:none;padding:0"><b style="font-size:22px">栖澜市　/　禾田街区</b><span id="visitWhen"></span></div><div class="room" style="margin:0"></div><div id="visitWords" style="text-align:center;margin-top:12px;color:#ffda89;font-size:22px"></div><div id="visitWhere" style="text-align:center;margin-top:5px;color:#c7e5d8"></div>'
              document.documentElement.style.overflow='hidden'
              document.body.append(layer)
              const room=layer.querySelector('.room'),row=s.groceries.rows[2]
              const frames=[
                [2459,13,3,'陈文羽没买到菜，又在摊前遇见了孙嘉遥'],
                [2486,13,12,'约好去孙嘉遥家吃饭，步行十二分钟'],
                [2498,9,1,'陈文羽进门，孙嘉遥拿出两篮菜'],
                [2499,11,8,'一篮是昨天留下的，一篮是今天刚买的'],
                [2507,10,1,'两份时蔬出锅，端到桌上'],
                [2508,12,5,'两人第一次坐下来一起吃饭'],
                [2513,10,4,'放下碗，聊聊今天的事'],
                [2520,12,12,'吃过晚饭，陈文羽沿原路回家']
              ]
              window.visitFrame=i=>{
                try{
                  let offset=i,j=0
                  while(offset>=frames[j][1])offset-=frames[j++][1]
                  const [start,len,duration,words]=frames[j],time=start+duration*offset/len
                  E.advance(s,Math.floor(time))
                  const rain=E.weather(s)==='雨',rows=G.local(s,z.n,rain),guest=rows[11],host=rows[16]
                  const at=guest.site===z.market?z.market:host.home,b=C.sites[at]
                  const trip=guest.trip
                  let place=b.title+'　·　'+b.address+(at===z.market?'':'　301 室')
                  if(trip){
                    const pt=C.project(C.point(C.route(trip.from,trip.to),(time-trip.since)/(trip.until-trip.since)),z.n)
                    const canvas=document.createElement('canvas')
                    canvas.width=1432;canvas.height=764
                    canvas.style.cssText='width:100%;height:100%;display:block'
                    BayScenery.paint(base,s.now%1440,rain,z.n)
                    const x=Math.max(0,Math.min(C.width-720,pt.x-360)),y=Math.max(0,Math.min(C.height-384,pt.y-230))
                    BayScenery.view(canvas,base,x,y,720,384)
                    room.replaceChildren(canvas)
                    room.insertAdjacentHTML('beforeend',`<div style="position:absolute;left:${(pt.x-x)*100/720}%;top:${(pt.y-y)*100/384}%;width:75px;transform:translate(-50%,-83%);text-align:center">${BayMotion.draw(guest,{...guest,left:pt.left})}<b style="padding:3px 9px;background:#fff2ce;color:#284a44">${guest.name}</b></div>`)
                    place=C.sites[trip.from].address+'　→　'+C.sites[trip.to].address
                  }else{
                    const cast=rows.filter(p=>p.site===at&&(at===z.market||p.room===host.room))
                      .map(p=>({state:p,name:p.name,art:st=>BayView.walker(p,st)}))
                    room.innerHTML=BayVenue.render(b,s.now%1440,rain,at===z.market?row.stock:null,cast,time%1*60000)
                    if(start===2507&&!room.querySelector('[data-portions="2"]'))return 'tray'
                    if(start===2508&&room.querySelectorAll('[data-task=dine]').length!==2)return 'table'
                    if(start===2513){
                      // The plate and tea now follow each seated actor's hands.
                      for(const p of [host,guest]){
                        const seat=room.querySelector('.tenant[data-spot="'+p.spot+'"] [data-task="chat"]')
                        if(!seat||seat.querySelectorAll('[data-dish-art][data-portions-left="'+p.portions+'"]').length!==1||
                          seat.querySelectorAll('[data-table-cup]').length!==1)return 'bowls at '+p.spot
                      }
                    }
                  }
                  layer.querySelector('#visitWhen').textContent='第二天　'+E.clock(s.now)
                  layer.querySelector('#visitWords').textContent=words
                  layer.querySelector('#visitWhere').textContent=place
                  for(const el of room.querySelectorAll('[data-motion]'))el.style.setProperty('--beat','-'+(i*100+(el.closest('[data-spot="seat1"]')?1700:0))+'ms')
                  for(const a of room.getAnimations({subtree:true})){
                    a.pause()
                    a.currentTime=['bay-steam','bay-fire'].includes(a.animationName)?i*100:0
                  }
                  return 'ok'
                }catch(e){return e.stack||String(e)}
              }
              return 'ok'
            }catch(e){return e.stack||String(e)}
          })()
          """);
        if(result!="\"ok\"")throw new Exception(result);
        for(int i=0;i<90;i++)
        {
            result=await core.ExecuteScriptAsync($"visitFrame({i})");
            if(result!="\"ok\"")throw new Exception($"Dinner frame {i}: {result}");
            await Task.Delay(i==0?200:45);
            using var capture=File.Create($"bay-dinner-{i:00}.png");
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,capture);
        }
        await core.ExecuteScriptAsync("document.querySelector('#visitDemo').remove();delete window.visitFrame;document.documentElement.style.overflow=''");
    }
    internal static async Task Phone(CoreWebView2 core)
    {
        var result=await core.ExecuteScriptAsync("""
          (() => {
            try{
              const E=BayWorld,s=E.create(1,0,0,0),dialog=document.querySelector('#dialog')
              E.daily.setup(s)
              E.advance(s,2509)
              const streets=BayStreets({state:()=>s,esc:String,modal:(title,body)=>{
                document.querySelector('#dialogInner').innerHTML='<div class="detail"><h2>'+title+'</h2><button data-action="close">关闭</button></div>'+body
                if(!dialog.open)dialog.showModal()
              }})
              streets.directory()
              const open=selector=>streets.click(dialog.querySelector(selector).dataset)
              open('[data-dinners]')
              if(dialog.scrollWidth>dialog.clientWidth+1)return 'list overflow'
              open('[data-room="z2r5b6_301"]')
              const seats=()=>Array.from(dialog.querySelectorAll('.room .tenant [data-task="dine"]'),
                q=>q.closest('.tenant').dataset.spot).sort().join('/')
              const portrait=()=>dialog.querySelector('.hostArt [data-task="dine"]')?.closest('[data-folk]')?.dataset.folk
              if(seats()!=='seat0/seat1'||!portrait())return 'could not find both diners and host portrait'
              const host=portrait()
              open('.visitFriends [data-room="z2r3b4_401"]')
              if(seats()||dialog.querySelector('.room [data-task="dine"]'))return 'duplicate guest'
              const address=dialog.querySelector('.visitLocation[data-room="z2r5b6_301"]')
              if(!portrait()||host===portrait()||!address)return 'missing visiting guest'
              open('.visitCard')
              if(dialog.scrollWidth>dialog.clientWidth+1||!dialog.textContent.includes('同桌 1 次'))return 'details overflow'
              if(dialog.querySelector('.visitCard b').getBoundingClientRect().height>24)return 'names wrapping'
              dialog.scrollTop=0
              return 'ok'
            }catch(e){return e.stack||String(e)}
          })()
          """);
        if(result!="\"ok\"")throw new Exception("Dinner controls: "+result);
    }
}
