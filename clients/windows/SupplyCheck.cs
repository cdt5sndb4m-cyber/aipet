using Microsoft.Web.WebView2.Core;

namespace BayTown;

// A separate unsaved world. Use its actual harvest, route, receipts and menu for each frame.
internal static class SupplyCheck
{
    internal static async Task Capture(CoreWebView2 core)
    {
        var result=await core.ExecuteScriptAsync("""
          (() => {
            try{
              const s=BayWorld.create(1,0,0,0),E=BayWorld,C=BayCity,X=BaySupply,id='zhonglou17',b=C.sites[id]
              E.daily.setup(s)
              const layer=document.createElement('div'),base=document.createElement('canvas')
              layer.id='supplyDemo'
              layer.style.cssText='position:fixed;inset:0;background:#142f36;display:grid;align-items:center;grid-template-columns:470px 300px;justify-content:center;gap:18px;z-index:999;color:#ffedc4;font:600 16px/1.5 "Microsoft YaHei"'
              layer.innerHTML='<div><div style="display:flex;justify-content:space-between;align-items:center;margin:0 0 12px"><b style="font-size:21px">海湾小镇　/　老街面馆</b><span id="saleTime"></span></div><div class="room" style="margin:0"></div><div id="plateOffer" style="margin-top:14px"></div><div id="supplyCaption" style="color:#ffdc8c;font-size:17px"></div></div><div id="supplyBoard"></div>'
              document.documentElement.style.overflow='hidden'
              layer.style.cssText+=';inset:auto;left:0;top:0;width:820px;height:570px;transform-origin:0 0;transform:scale('+Math.min(innerWidth/820,innerHeight/570)+')'
              document.body.append(layer)
              const room=layer.querySelector('.room'),$=id=>layer.querySelector('#'+id)
              const shots=[
                [5360,9,'休渔首日，只剩最后一碗黄鱼面'],
                [5372,10,'鱼用完了，郑泽改做阳春面'],
                [5521,9,'谷蔬送到，新一批面上架'],
                [7446,7,'第六天清晨，阿汐的渔获入库'],
                [7506,8,'陆行到码头取货，面馆订了三包海产'],
                [7508,19,'陆行从渡轮码头赶往钟楼大道'],
                [7522,6,'后厨签收，等郑泽上班开火'],
                [7861,10,'十一点开灶，备餐中'],
                [7867,5,'出锅装箱，搬到货架'],
                [7869,7,'黄鱼面重新开卖，恢复原价']
              ]
              window.supplyFrame=i=>{
                try{
                  let frame=i
                  const [start,n,caption]=shots.find(([,count])=>frame<count||((frame-=count),false))
                  const time=start+(start===7508?12:1)*frame/n
                  E.advance(s,Math.floor(time))
                  const x=s.floor.supply,o=E.counter(s,id),t=s.now%1440
                  const report=X.report(x,s.now)
                  $('supplyBoard').innerHTML=BayMarket.board(report,s.floor.fund,E.clock)
                  $('saleTime').textContent='第 '+(E.day(s.now)+1)+' 天　'+E.clock(s.now)
                  $('plateOffer').innerHTML=`<div style="display:flex;align-items:center;justify-content:space-between;font-size:20px"><b>${o.item}　${o.price} 枚</b><span style="color:#9de3ca">${o.stock?'余 '+o.stock+' 份':'尚未上架'}</span></div>`+BayMarket.tag(o.supply)
                  $('supplyCaption').textContent=caption
                  for(const el of [room,$('supplyCaption'),$('supplyBoard')]){
                    const box=el.getBoundingClientRect()
                    if(box.left<0||box.top<0||box.right>innerWidth+1||box.bottom>innerHeight+1)return 'clipped '+el.id
                  }
                  if(start===5360&&(o.price!==6||o.stock!==1)||start===5521&&(!o.supply.alt||o.price!==3)||start===7869&&(o.price!==4||o.stock!==3||o.supply.alt))return 'menu'
                  if(start===7522&&(!s.floor.jobs[id].length||o.stock))return 'preparation'
                  if(start>=7400&&start<=7522){
                    const route=C.route('chaoxi21',id),trip=report.workers[3].trip
                    const canvas=document.createElement('canvas')
                    canvas.width=940;canvas.height=500
                    canvas.style.cssText='width:100%;height:100%;display:block'
                    BayScenery.paint(base,t,false)
                    BayScenery.view(canvas,base,1220,385,1090,580)
                    const g=canvas.getContext('2d')
                    g.scale(940/1090,500/580);g.translate(-1220,-385)
                    g.strokeStyle='#fff4b0';g.lineWidth=7;g.setLineDash([14,10])
                    g.beginPath()
                    for(const p of route.points)g.lineTo(p.x,p.y+38)
                    g.stroke()
                    g.font='bold 27px Microsoft YaHei';g.textAlign='center'
                    for(const pt of [C.sites.chaoxi21,b]){
                      g.fillStyle='#173c40';g.fillRect(pt.x-72,463,144,42)
                      g.fillStyle='#fff2ce';g.fillText(pt.title,pt.x,493)
                    }
                    room.replaceChildren(canvas)
                    const p=report.workers[start===7446?1:3]
                    if(start===7508&&(!trip||trip.to!==id||p.task!=='carry'))return 'wrong van'
                    const pt=start===7508?C.point(route,(time-trip.since)/(trip.until-trip.since)):start===7522?b:C.sites.chaoxi21
                    const person=BayMarket.crew(report.workers).find(a=>a.id===p.id)
                    room.insertAdjacentHTML('beforeend',`<div style="position:absolute;left:${(pt.x-1220)*100/1090}%;top:${(pt.y-385+42)*100/580}%;width:76px;transform:translate(-50%,-83%);text-align:center">${BayMotion.draw(person,{...p,left:true})}<b style="padding:3px 9px;background:#fff2ce;color:#284a44;border-radius:12px">${p.name}</b></div>`)
                  }else{
                    const cast=C.staff.map(n=>({...n,...E.presence.locate(s,n.id)})).filter(p=>p.site===id)
                      .map(p=>({state:p,name:p.name,art:st=>BayView.citizen(p,st)}))
                    room.innerHTML=BayVenue.render(b,t,E.weather(s)==='雨',o.stock,cast,(time%1)*60000,true,BayFixtures.dirty(s.floor.orders,id,s.now))
                    if(start===7861&&!room.querySelector('[data-task=cook]'))return 'stove'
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
            result=await core.ExecuteScriptAsync($"supplyFrame({i})");
            if(result!="\"ok\"")throw new Exception($"Supply check failed {i}: {result}");
            await Task.Delay(i==0?200:45);
            using var capture=File.Create($"bay-supply-{i:00}.png");
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,capture);
        }
        await core.ExecuteScriptAsync("document.querySelector('#supplyDemo').remove();delete window.supplyFrame;document.documentElement.style.overflow=''");
    }
}
