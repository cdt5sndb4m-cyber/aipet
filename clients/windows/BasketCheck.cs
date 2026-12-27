using Microsoft.Web.WebView2.Core;

namespace BayTown;

// A separate unsaved world. Use its actual harvest, route, receipts and menu for each frame.
internal static class BasketCheck
{
    internal static async Task Capture(CoreWebView2 core)
    {
        var result=await core.ExecuteScriptAsync("""
          (() => {
            try{
              const s=BayWorld.create(1,0,0,0),E=BayWorld,C=BayCity,G=E.groceries,z=C.zones[2],buyer=z.locals[20]
              E.daily.setup(s)
              const layer=document.createElement('div'),base=document.createElement('canvas')
              layer.id='supplyDemo'
              layer.style.cssText='position:fixed;inset:0;background:#142f36;display:grid;align-items:center;grid-template-columns:470px 300px;justify-content:center;gap:18px;z-index:999;color:#ffedc4;font:600 16px/1.5 "Microsoft YaHei"'
              layer.innerHTML='<div><div style="display:flex;justify-content:space-between;align-items:center;margin:0 0 12px"><b style="font-size:21px">海湾小镇　/　禾田街区</b><span id="saleTime"></span></div><div class="room" style="margin:0"></div><div id="plateOffer" style="margin-top:14px"></div><div id="supplyCaption" style="color:#ffdc8c;font-size:17px"></div></div><div id="supplyBoard"></div>'
              document.documentElement.style.overflow='hidden'
              layer.style.cssText+=';inset:auto;left:0;top:0;width:820px;height:570px;transform-origin:0 0;transform:scale('+Math.min(innerWidth/820,innerHeight/570)+')'
              document.body.append(layer)
              const room=layer.querySelector('.room'),$=id=>layer.querySelector('#'+id)
              const shots=[
                [666,6,'早市到货 · 卫夏山正在卸菜'],
                [668,7,'17 篮时蔬摆上货架'],
                [875,6,'施小南下班赶集，等着结账'],
                [876,8,'花 4 枚买下两篮，集市还剩 13 篮'],
                [884,16,'带上两篮菜，沿街步行回家'],
                [896,6,'回到 401 室，先把菜放好'],
                [898,12,'取一篮清炒，另一篮留给明天'],
                [907,6,'出锅了，端到餐桌前'],
                [908,9,'坐下吃晚饭'],
                [938,7,'街坊买光了今天的第一批菜'],
                [1018,7,'第二批 10 篮上架，恢复供应']
              ]
              window.basketFrame=i=>{
                try{
                  let offset=i,j=0
                  while(offset>=shots[j][1])offset-=shots[j++][1]
                  const [start,length,caption]=shots[j],time=start+(start===884?12:1)*offset/length
                  E.advance(s,Math.floor(time))
                  const rain=E.weather(s)==='雨'
                  const rows=G.local(s,2,rain),p=rows[20],row=s.groceries.rows[2],h=row.homes[20]
                  const home=start>=896&&start<=908
                  const b=C.sites[home?buyer.home:z.market]
                  $('supplyBoard').innerHTML=BayMarket.fair(G.report(s.groceries,2),false,0)
                  $('saleTime').textContent=E.clock(s.now)+'　'+(home?'施小南家':start===884?C.point(C.route(p.trip.from,p.trip.to),(time-p.trip.since)/(p.trip.until-p.trip.since)).street:b.title)
                  $('plateOffer').innerHTML=`<div style="display:flex;justify-content:space-between;margin-bottom:9px"><b>施小南　·　现金 ${h.cash} 枚</b><b style="color:#9ce5bd">随身 ${h.carry} 篮　厨房 ${h.pantry} 篮</b></div>`
                  $('supplyCaption').textContent=caption
                  if(start===876&&(h.carry!==2||h.cash!==2||row.stock!==13))return 'purchase'
                  if(start===938&&row.stock||start===1018&&row.stock!==10)return 'shelf'
                  if(start===884){
                    const trip=p.trip
                    if(!trip||p.task!=='carry'||h.pantry)return 'carry'
                    const pt=C.project(C.point(C.route(trip.from,trip.to),(time-trip.since)/(trip.until-trip.since)),2)
                    const canvas=document.createElement('canvas')
                    canvas.width=940;canvas.height=500
                    canvas.style.cssText='width:100%;height:100%;display:block'
                    BayScenery.paint(base,s.now,rain,2)
                    const x=Math.max(0,Math.min(C.width-720,pt.x-360)),y=Math.max(0,Math.min(C.height-383,pt.y-230))
                    BayScenery.view(canvas,base,x,y,720,383)
                    room.replaceChildren(canvas)
                    room.insertAdjacentHTML('beforeend',`<div style="position:absolute;left:${(pt.x-x)*100/720}%;top:${(pt.y-y)*100/383}%;width:76px;transform:translate(-50%,-83%);text-align:center">${BayMotion.draw(p,{...p,left:pt.left})}<b style="padding:3px 9px;background:#fff2ce;color:#284a44">${p.name}</b></div>`)
                  }else{
                    const cast=(home?[p]:rows.filter(u=>u.site===b.id)).map(u=>({state:u,name:u.name,art:st=>BayView.walker(u,st)}))
                    room.innerHTML=BayVenue.render(b,s.now,rain,home?null:row.stock,cast,time%1*60000)
                    if(start===876&&!room.querySelector('.bay-basket'))return 'vegetables'
                    if(!home&&!room.querySelector('[data-fixture="vegetables"][data-units="'+row.stock+'"]'))return 'stand'
                    if(start===898&&(!room.querySelector('[data-task=cook]')||h.pantry!==1))return 'stove'
                    if(start===908&&!room.querySelector('[data-task=dine]'))return 'seat'
                  }
                  for(const el of room.querySelectorAll('[data-motion]'))el.style.setProperty('--beat','-'+(i*100)+'ms')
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
            result=await core.ExecuteScriptAsync($"basketFrame({i})");
            if(result!="\"ok\"")throw new Exception($"Basket check failed {i}: {result}");
            await Task.Delay(i==0?200:45);
            using var capture=File.Create($"bay-basket-{i:00}.png");
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,capture);
        }
        await core.ExecuteScriptAsync("document.querySelector('#supplyDemo').remove();delete window.basketFrame;document.documentElement.style.overflow=''");
    }
}
