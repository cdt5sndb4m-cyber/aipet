// One three-second cut runs only in a visible local projection. Sound is
// opt-in, synthesized from filtered surf noise. No media request or timer
// can accept an offer, count an audience member or advance the world.
(function(root){
  'use strict'
  const E=BayWorld,F=E.film
  const seconds=3
  let stop=null
  const Audio=root.AudioContext||root.webkitAudioContext
  function light(s){
    const sheet=F.drawing(s),minute=(sheet?.since??s.now)%1440
    if(minute<350||minute>=1170)return 'night'
    if((sheet?.sky||E.weather(s))==='雨')return 'rain'
    return minute>=1020||minute<400?'dusk':'day'
  }
  function print(s,mark){
    return BayFerry.art(mark,'page',light(s))
  }
  const cutName=cut=>cut==='original'?'空码头':cut==='wide'?'整页画面':'船身近景'
  function still(s,cut,author){
    const r=s.player.shortFilm,open=cut==='original'
    const name=open?'':author||s.player.name
    const signature='<span class="reelBy"><span>短片　小豆</span>'+
      (name?'<span>速写　'+name+'</span>':'')+'</span>'
    const label=open?'船走后的码头，海鸥掠过水面。':
      '空码头渐渐变成《渡轮靠岸》。'+(cut==='tight'?'画面停在船舷。':
        r.mark==='plain'?'画面保留整张速写。':'桅杆上还留着'+F.marks[r.mark]+'。')+'速写署名为'+name+'。'
    return '<span class="reelFrame" data-format="'+cut+'" role="img" aria-label="'+label+'">'+
      BayFerry.art(open?'plain':r.mark,cut,open?'day':light(s))+signature+'</span>'
  }
  function player(s,cut,author){
    return '<section class="shortPlayer">'+still(s,cut,author)+
      '<div class="reelTransport"><span class="reelTrack" aria-hidden="true"><i></i></span>'+
      '<small>片尾　/　3 秒　·　'+cutName(cut)+'</small>'+
      '<button data-reel-play="quiet">重播</button>'+
      (Audio?'<button data-reel-play="sound" aria-label="带海浪声播放三秒">听海浪</button>':'')+
      '</div><small role="status" class="reelInfo"></small></section>'
  }
  const clamp=x=>Math.min(1,Math.max(0,x))
  const ease=x=>clamp(x)**2*(3-2*clamp(x))
  const fix=x=>Math.round(x*100)/100
  function animator(frame){
    const find=k=>frame.querySelector(k),all=k=>[...frame.querySelectorAll(k)]
    const wash=find('.paperWash'),sign=find('.reelBy'),progress=frame.parentElement.querySelector('.reelTrack i')
    const tail=find('[data-windsock-tail]'),flag=find('[data-trim="swallow"]'),flags=all('[data-pennant]')
    const sea=all('[data-tide]'),reflection=find('[data-waterline]')
    const gulls=all('[data-gull]').map(el=>({el,left:el.querySelector('[data-wing=l]'),right:el.querySelector('[data-wing=r]')}))
    const pose=(el,t)=>el?.setAttribute('transform',t)
    return elapsed=>{
      const t=clamp(elapsed/seconds)
      const w=t*Math.PI*2,drift=Math.sin(w)
      if(wash)wash.style.opacity=String(fix(ease((t-.18)/.38)))
      sign.style.opacity=String(fix(ease((t-.68)/.2)))
      if(progress)progress.style.transform='scaleX('+t+')'
      if(tail)pose(tail,'rotate('+fix(Math.sin(4*w)*9+drift*6)+' 108 22)')
      if(flag)pose(flag,'rotate('+fix(Math.sin(3*w)*4+drift)+' 453 72)')
      flags.forEach((el,i)=>pose(el,'rotate('+fix(7*Math.sin(3*w-i)+6*drift)+' 15 0)'))
      sea.forEach((el,i)=>{
        el.style.opacity=String(fix(.6+.38*Math.sin(w*2+i*2)))
        pose(el,'translate('+fix((i%2?4:-5)*drift)+' '+fix(Math.sin(2*w+i))+')')
      })
      pose(reflection,'translate('+fix(drift*1.6)+' '+fix(Math.sin(2*w)*1.1)+')')
      gulls.forEach(({el,left,right},i)=>{
        const lift=19*Math.sin(w*(6+i)+i)+9*Math.cos(w*2+i)
        pose(el,'translate('+fix(t*(134+i*24))+' '+fix(-t*22-6*Math.sin(w+i))+')')
        pose(left,'rotate('+fix(lift)+' 0 1)')
        pose(right,'rotate('+fix(-lift)+' 0 1)')
      })
    }
  }
  // The lower wash swells before the fizz on top. The envelopes die out
  // before the end frame so a loop cannot click at the seam.
  function surf(rate){
    const channel=new Float32Array(Math.floor(rate*seconds))
    let noise=178,low=0,mid=0
    for(let i=0;i<channel.length;i++){
      noise=(Math.imul(noise,1664525)+1013904223)>>>0
      const white=noise/2147483648-1
      low+=(white-low)*Math.min(.3,920/rate)
      mid+=(white-mid)*Math.min(.75,8650/rate)
      const t=i/rate,foam=Math.exp(-((t-1.72)**2)/.46)
      const fade=ease(t/.65)*ease((seconds-t)/.72)
      channel[i]=fade*((.28+.19*Math.sin(t*2.4-1))*low+(.022+.085*foam)*(mid-low)+foam*white*.017)
    }
    return channel
  }
  function audio(){
    const ctx=new Audio(),node=ctx.createBufferSource()
    const pcm=surf(ctx.sampleRate)
    const data=ctx.createBuffer(1,pcm.length,ctx.sampleRate)
    data.getChannelData(0).set(pcm)
    node.buffer=data
    node.connect(ctx.destination)
    return {start:async()=>{
      await ctx.resume()
      if(ctx.state==='running')node.start()
    },close:()=>{node.disconnect();ctx.close().catch(()=>{})}}
  }
  function end(){
    if(stop)stop()
    stop=null
  }
  function play(frame,sound=false){
    end()
    if(!frame||!frame.isConnected)return
    const panel=frame.parentElement,info=panel.querySelector('.reelInfo')
    const modal=frame.closest('dialog')
    const reduced=root.matchMedia('(prefers-reduced-motion:reduce)').matches
    const render=animator(frame)
    const started=performance.now()
    let raf=0,speaker=null,over=false
    const finish=()=>{
      if(over)return
      over=true
      cancelAnimationFrame(raf)
      speaker?.close()
      modal?.removeEventListener('close',finish)
      document.removeEventListener('visibilitychange',finish)
      if(frame.isConnected){render(seconds);delete frame.dataset.playing}
      if(stop===finish)stop=null
    }
    const noSound=()=>{if(info&&!over)info.textContent='此设备暂时无法播放海浪声。'}
    if(info)info.textContent=reduced?'已按系统设置停在最后一帧。':''
    if(sound)try{speaker=audio();speaker.start().catch(noSound)}catch{noSound()}
    if(reduced&&!sound){render(seconds);return}
    stop=finish
    modal?.addEventListener('close',finish,{once:true})
    document.addEventListener('visibilitychange',finish,{once:true})
    frame.dataset.playing=sound?'sound':'quiet'
    function tick(now){
      if(over)return
      const elapsed=Math.max(0,(now-started)/1000)
      if(!frame.isConnected||modal&&!modal.open||elapsed>=seconds)return finish()
      render(reduced?seconds:elapsed)
      raf=requestAnimationFrame(tick)
    }
    tick(started)
  }
  root.BayProjection={player,still,print,play,end,cutName,light}
})(globalThis)
