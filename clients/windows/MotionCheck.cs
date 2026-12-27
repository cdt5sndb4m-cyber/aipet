using Microsoft.Web.WebView2.Core;

namespace BayTown;

// The staged batch and clock belong to an isolated, unsaved engine. Never touch the player's timeline.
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
              const begin=meal.arrive-1
              E.advance(s,begin)
              const job=E.daily.receive(s,site,2)
              const initial=s.stores.canteen.stock
              const room=sample.querySelector('.room')
              const takes=[
                [0,8,'许姨走向灶台'],[1,9,'范叔进门找座位'],[3,9,'若南坐到范叔对面'],
                [5,13,'两人吃饭，许姨备餐'],[7,14,'成品装箱，搬到右侧货架'],
                [8,10,'正在上架，暂不可售'],[9,9,'上架完成，可以购买'],[21,18,'饭后聊一会儿']
              ]
              window.sampleMotion=i=>{
                try{
                  let frame=i
                  const [minute,n,title]=takes.find(([,length])=>frame<length||((frame-=length),false))
                  E.advance(s,begin+minute)
                  const crew=C.staff.map(p=>({...p,...E.presence.locate(s,p.id)})).filter(p=>p.site===site)
                  const stock=s.stores.canteen.stock
                  const cast=crew.map(p=>({state:p,name:p.name,link:'data-npc="'+p.id+'"',art:q=>V.citizen(p,q)}))
                  room.innerHTML=BayVenue.render(C.sites[site],s.now%1440,false,stock,cast,frame*60000/n)
                  sample.querySelector('#testTime').textContent=E.clock(s.now)
                  sample.querySelector('#testStep').textContent=title
                  sample.querySelector('#testGoods').textContent='货架余量　'+stock+' 份'
                  if(stock!==initial+(s.now>=job.end?2:0)||Number(room.querySelector('[data-units]').dataset.units)!==stock)return 'inventory'
                  if(minute===5&&(!room.querySelector('[data-spot=stove] [data-task=cook]')||!room.querySelector('.burner')))return 'stove'
                  if(minute===7&&!room.querySelector('[data-spot=shelf] [data-task=carry]'))return 'carry'
                  if(minute===21&&room.querySelectorAll('.diner [data-task=chat]').length!==2)return 'conversation'
                  if(minute>3&&room.querySelectorAll('.tenant.diner').length!==2)return 'chairs'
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
            using var capture=File.Create($"bay-table-{i:00}.png");
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,capture);
        }
        await core.ExecuteScriptAsync("document.querySelector('#motionFixture').remove();delete window.sampleMotion;document.documentElement.style.overflow=''");
    }
}
