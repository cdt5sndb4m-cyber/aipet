using Microsoft.Web.WebView2.Core;

namespace BayTown;

// The staged meal and clock belong to an isolated, unsaved engine. Never touch the player's timeline.
internal static class MotionCheck
{
    internal static async Task Capture(CoreWebView2 core)
    {
        var result = await core.ExecuteScriptAsync("""
          (() => {
            try{
              const sample=document.createElement('div')
              document.documentElement.style.overflow='hidden'
              sample.id='motionFixture'
              sample.style.cssText='position:fixed;inset:0;background:#122a36;padding:16px;display:flex;flex-direction:column;justify-content:center;gap:10px;z-index:999;color:#ffedc4;font:600 16px/1.5 "Microsoft YaHei"'
              sample.innerHTML='<div style="display:flex;justify-content:space-between"><span>海湾小镇　/　学生食堂</span><span id="testTime"></span></div><div class="room"></div><div style="display:flex;justify-content:space-between"><span id="testStep"></span><span id="testGoods" style="color:#98e0cb"></span></div>'
              document.body.append(sample)
              const E=BayWorld,C=BayCity,V=BayView,site='tushu20',s=E.create(1,0,0,0)
              E.daily.setup(s)
              const meal=Object.values(s.floor.plans).find(p=>p.site===site&&p.friend)
              if(!meal)return 'missing table'
              const begin=meal.arrive+4
              E.advance(s,begin)
              Object.assign(s.player,{site,room:C.sites[site].rooms[0].key,look:{...BayFaces.defaults,hair:3,extra:1,skin:1},coat:1})
              const initial=s.stores.canteen.stock
              const panel=document.createElement('div')
              panel.hidden=true
              document.body.prepend(panel)
              const ui=BayStreets({state:()=>s,act:(type,data)=>E.command(s,{type,...data}),
                modal:(_,body)=>{panel.innerHTML=body},afterTravel:()=>{},esc:String})
              ui.click({site})
              const lastSeat=panel.querySelector('[data-dine="3"]')
              if(!lastSeat||lastSeat.disabled||!panel.querySelector('[data-dine="0"]:disabled'))return 'seat menu'
              ui.click(lastSeat.dataset)
              if(!panel.querySelector('[data-job="stand"]')||s.player.busy?.seat!==3)return 'dinner order'
              panel.remove()
              const room=sample.querySelector('.room')
              const takes=[
                [0,16,'点了番茄面，绕到二桌右座'],[1,16,'许姨从柜台端餐过来'],[2,10,'面到了，趁热吃'],
                [7,9,'两桌各吃各的'],[16,8,'隔桌的老朋友聊起了天'],[18,10,'我吃完了，留下空碗'],
                [19,9,'许姨过来收碗、擦桌'],[20,8,'空碗送回柜台，座位重新开放'],[21,4,'二桌已经收拾好']
              ]
              window.sampleMotion=i=>{
                try{
                  let frame=i
                  const [minute,n,title]=takes.find(([,length])=>frame<length||((frame-=length),false))
                  E.advance(s,begin+minute)
                  const crew=C.staff.map(p=>({...p,...E.presence.locate(s,p.id)})).filter(p=>p.site===site)
                  const stock=s.stores.canteen.stock
                  const cast=crew.map(p=>({state:p,name:p.name,link:'data-npc="'+p.id+'"',art:q=>V.citizen(p,q)}))
                  if(s.player.busy)cast.push({state:E.presence.locate(s),name:'我',art:q=>V.walker({...s.player,id:'player'},q)})
                  const dirty=BayFixtures.dirty(s.floor.orders,site,s.now)
                  room.innerHTML=BayVenue.render(C.sites[site],s.now%1440,false,stock,cast,frame*60000/n,true,dirty)
                  sample.querySelector('#testTime').textContent=E.clock(s.now)
                  sample.querySelector('#testStep').textContent=title
                  sample.querySelector('#testGoods').textContent='二桌右座　'+(dirty.includes(3)?'待收桌':minute>=20?'空闲':minute<2?'等餐':'用餐中')
                  if(stock!==initial-1||Number(room.querySelector('[data-units]').dataset.units)!==stock)return 'inventory'
                  const has=selector=>!!room.querySelector(selector)
                  if(minute===0&&(!has('[data-spot=seat3].crossing')||!room.getAnimations({subtree:true}).some(a=>a.animationName?.startsWith('bay-route-'))))return 'path'
                  if(minute===1&&(!has('[data-spot=tray3] [data-task=serveDish]')||!has('[data-spot=seat3] [data-task=wait]')))return 'serving'
                  if(minute===2&&!has('[data-spot=seat3] [data-task=dine]'))return 'food'
                  if(minute===16&&room.querySelectorAll('.diner [data-task=chat]').length!==2)return 'conversation'
                  if(has('[data-dirty="3"]')!==(minute===18||minute===19))return 'dish'
                  if(minute===19&&!has('[data-task=wipe]'))return 'wipe'
                  if(minute===20&&(!has('[data-task=clear]')||E.daily.menu(s,site)[3].taken))return 'clear'
                  for(const el of room.querySelectorAll('[data-motion]')){
                    el.style.setProperty('--beat','-'+(i*100+(el.closest('[data-spot=seat1]')?1800:0))+'ms')
                  }
                  for(const a of room.getAnimations({subtree:true})){
                    a.pause()
                    a.currentTime=['bay-cross','bay-shelve'].includes(a.animationName)?0:
                      ['bay-steam','bay-fire'].includes(a.animationName)?i*100:0
                  }
                  return 'ok'
                }catch(e){return e.stack||String(e)}
              }
              return 'ok'
            }catch(e){return e.stack||String(e)}
          })()
          """);
        if(result!="\"ok\"") throw new Exception("Room sample failed "+result);
        for(int i=0;i<90;i++)
        {
            result=await core.ExecuteScriptAsync($"sampleMotion({i})");
            if(result!="\"ok\"")throw new Exception($"Room check failed {i}: {result}");
            await Task.Delay(i==0?200:45);
            using var capture=File.Create($"bay-service-{i:00}.png");
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,capture);
        }
        await core.ExecuteScriptAsync("document.querySelector('#motionFixture').remove();delete window.sampleMotion;document.documentElement.style.overflow=''");
    }
}
