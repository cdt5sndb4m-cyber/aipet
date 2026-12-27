using Microsoft.Web.WebView2.Core;

namespace BayTown;

// Isolated render samples only. The verification profile's actual clock and save stay untouched.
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
              sample.style.cssText='position:fixed;inset:0;background:#162938;padding:8px;display:grid;grid-template:1fr 1fr / 1fr 1fr;gap:8px;z-index:999'
              document.body.append(sample)
              const C=BayCity
              for(const [minute,ids,title] of [[899,[4],'14:59　玻璃塔路'],[900,[4],'15:00　林夏接班'],[1175,[0],'19:35　阿远吃便当'],[1202,[0,7],'20:02　饭后聊两句']]){
                const take=document.createElement('div')
                take.className='room'
                take.style.cssText='width:100%;height:100%;aspect-ratio:auto;border-radius:12px'
                sample.append(take)
                const crew=ids.map(i=>({...C.staff[i],...C.status(C.staff[i],minute,false)}))
                if(crew[0].point){
                  const {x,y}=crew[0].point
                  const scene=document.createElement('canvas'),crop=document.createElement('canvas')
                  BayScenery.paint(scene,minute,false)
                  crop.width=740;crop.height=540
                  crop.className='backdrop'
                  const g=crop.getContext('2d')
                  g.imageSmoothingEnabled=false
                  g.drawImage(scene,x-185,y-187,370,270,0,0,740,540)
                  take.append(crop)
                }else{
                  take.innerHTML=BayRoomArt(C.sites[crew[0].site],minute,false,2,false)
                  take.querySelector('svg').setAttribute('preserveAspectRatio','xMidYMid slice')
                }
                const cast=document.createElement('div')
                cast.style.cssText='position:absolute;inset:auto 0 14% 0;display:flex;justify-content:center'
                cast.innerHTML=crew.map(n=>BayView.citizen(n,n)).join('')
                for(const el of cast.children)el.style.cssText='width:34%;height:auto;filter:drop-shadow(1px 3px 2px #32234255)'
                take.append(cast)
                const tag=document.createElement('div')
                tag.textContent=title
                tag.style.cssText='position:absolute;left:12px;top:11px;background:#152a3cee;border:1px solid #fffa;margin:0;padding:4px 12px;border-radius:15px;color:#fff7d6;font:bold 15px/1.45 "Microsoft YaHei"'
                take.append(tag)
              }
              const motions=[...sample.querySelectorAll('[data-motion]')]
              if(motions.map(n=>n.dataset.motion).join()!=='walk,pour,eat,talk,talk')return 'schedule'
              for(const [i,n] of motions.entries())n.style.setProperty('--beat',i===4?'-1800ms':'0ms')
              const animations=sample.getAnimations({subtree:true})
              for(const a of animations){a.pause();a.currentTime=0}
              window.sampleMotion=ms=>{
                for(const a of animations)a.currentTime=ms
                const actor=sample.querySelector('.clerk')
                const delta=C.status(C.staff[4],899+ms/60000,false).point.x-C.status(C.staff[4],899,false).point.x
                actor.style.transform='translateX('+delta+'px)'
                return ['.bay-leg-a','.bay-pot','.bay-spoon','.bay-wave'].map(cls=>getComputedStyle(sample.querySelector(cls)).transform)
              }
              const initial=sampleMotion(0),later=sampleMotion(1100)
              if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&initial.some((t,i)=>t===later[i]))return 'stationary '+JSON.stringify([initial,later])
              return 'ok'
            }catch(e){return e.stack||String(e)}
          })()
          """);
        if (result!="\"ok\"") throw new Exception("Motion check failed "+result);
        for (int i=0; i<36; i++)
        {
            await core.ExecuteScriptAsync($"sampleMotion({i*100})");
            await Task.Delay(i==0 ? 240 : 55);
            using var capture=File.Create($"bay-motion-{i:00}.png");
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,capture);
        }
        await core.ExecuteScriptAsync("document.querySelector('#motionFixture').remove();delete window.sampleMotion;document.documentElement.style.overflow=''");
    }
}
