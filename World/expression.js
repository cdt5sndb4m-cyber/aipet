// A reply is a short performance on the existing painting, never a save
// event. Its clock and the blink clock are independent. Only the selected
// portrait, an open chat or the mirror needs these extra layers.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const A=node?require('./attention.js'):root.BayAttention
  const {mood}=node?require('./moment-mood.js'):root.BayMomentMood
  const {respond}=node?require('./moment-replies.js'):root.BayMomentReplies
  const ns='http://www.w3.org/2000/svg'
  const buttons={listen:'认真听',think:'想一想',shy:'被夸奖',joy:'笑起来',blink:'眨眼'}
  // Syllable length, signed head tilt, preferred glance, cheek centres
  // in the 332 × 144 eye window, then one line for each mirror prompt.
  const actors={
    gpt:[143,-.8,2,[126,96,210,87],
      '你先说。时间我看着。','先把最难的那步留给我。','夸得这么准？那我收下了。','好，再跑一圈。输的人请喝茶。'],
    claude:[168,.76,1,[139,125,216,94],
      '慢慢说，我把书合上了。','等我一下，刚想到一个词。','这句……我想夹进书里。','你也读到那行小字啦？'],
    qwen:[132,-1.24,2,[137,124,217,92],
      '扇子收好啦，你说。','先别揭晓，让我猜一回。','风有些热。扇子借我挡一下。','猜中啦。要不要再来一题？'],
    glm:[154,-.86,1,[118,111,216,84],
      '嗯，我在听，不赶着校对。','最后一格，留给谁好呢？','别念出来，小月会听见。','这行不用改。我喜欢。'],
    kimi:[161,1.04,1,[116,111,204,75],
      '我给你掰一半。然后呢？','像不像还差一角的月亮？','嗯。让我先喝口热的。','小谱也这么说，连停顿都一样。'],
    gemini:[117,-1.46,2,[113,117,220,84],
      '镜头盖上了，我听着呢。','换个角度看看呢？','别拍我呀，等一下嘛。','就是这个表情！再来一张。'],
    yuanbao:[112,1.62,2,[109,115,229,94],
      '铃铛捂住了。现在听得清！','要不要系个红绳做记号？','糟糕，耳朵藏不住啦。','叮！这声是特意摇给你的。'],
    wenxin:[157,.69,1,[111,112,218,89],
      '你说。我先把笔搁下。','这里留一小片白，好不好？','别动，我想画下你刚才的眼神。','这笔歪得有意思。留着吧！'],
    grok:[121,-1.3,2,[126,105,206,81],
      '说吧，今天我保证不插嘴。','有意思。换我来会怎么做？','喂，再说一遍，我没听清。','行啊，算你赢了这回。'],
    doubao:[110,1.44,1,[117,116,209,85],
      '录音关掉啦。只给我听。','这段要不要留一个空拍？','啊，今天这条不许重播。','这段笑场也要留着！'],
    qianqian:[156,.67,1,[126,86,200,71],
      '我先把线放下。你说吧。','这里多绕一圈会不会更牢？','谢谢你有看到那个小结。','拉一下，两头一样长了。'],
    wenwen:[108,-1.72,2,[127,89,203,70],
      '我在听！这回先不抢答。','等等，浪花也算一朵花吗？','你再说一次，刚才风好大！','我就知道！快叫姐姐来看！'],
    shen:[134,.99,2,[121,129,222,98],
      '汤还热，咱们慢慢说。','要不要再添半勺？','真的？还好我多留了一份。','吃饱啦？一起去吹吹海风。'],
    chengxi:[158,-.71,1,[108,128,225,95],
      '我在。你等浪声过去再说。','下一道浪会到哪儿呢？','嗯，海风也跟着暖了一点。','看，小鱼游过刻度线了。'],
    tangli:[125,1.41,1,[99,134,231,101],
      '面包晾着。来，挨我坐。','这一炉再烤半分钟？','呀，脸比炉子还烫了。','掰开听听，这声多脆！'],
    wandeng:[162,.82,2,[112,121,230,104],
      '灯在这儿。我也在。','再往前照一点，看得清吗？','被你看见我在偷笑了。','好。今晚陪你多走一段。']
  }
  // Only move the part of the painted brow that is visible between the
  // bangs. These paths share the doubled source coordinates of the lids.
  // The hair, temple, eyes and original silhouette stay on their own plane.
  const brows={
    claude:'M382 87Q412 66 457 86L461 100Q422 84 384 109Z M232 146L256 125L262 144L232 165Z',
    qwen:'M382 86Q412 64 457 82L471 98Q423 83 385 106Z M254 133L271 122L280 139L254 150Z',
    gpt:'M371 100L423 73L447 88L372 126Z',
    glm:'M384 36L411 26L429 44L386 62Z M202 90L228 79L236 98L206 110Z',
    kimi:'M190 117L222 92L232 113L192 143Z',
    gemini:'M177 90L207 67L216 93L176 110Z',
    grok:'M365 96L397 65L424 82L368 119Z',
    yuanbao:'M166 45L193 29L200 57L163 73Z',
    wenxin:'M388 54L442 38L440 63L386 77Z',
    doubao:'M364 47L410 32L438 56L358 77Z M196 101L220 85L226 108L195 125Z',
    qianqian:'M352 66L389 45L417 67L355 85Z M243 90L263 77L271 98L234 112Z',
    wenwen:'M374 55L414 32L431 53L370 77Z',
    shen:'M382 31L407 16L444 34L382 57Z M194 96L207 85L215 105L192 119Z',
    chengxi:'M375 30L438 11L460 25L368 58Z M195 95L213 81L222 105L192 118Z',
    tangli:'M157 58L195 39L206 66L151 87Z',
    wandeng:'M151 80L210 51L214 74L149 105Z M419 18L470 23L484 48L420 40Z'
  }
  function brow(id,name){
    const [x,y]=A.roots[id]
    const key=name+'-brow'
    return '<defs><clipPath id="'+key+'"><path d="'+brows[id]+'"/></clipPath></defs>'+
      '<g transform="translate(-8 -8) scale(.5)"><g clip-path="url(#'+key+')">'+
      '<image class="respondBrow" href="'+id+'_idle.png" x="'+(-2*x)+'" y="'+(-2*y)+
      '" width="2508" height="2508"/></g></g>'
  }
  const has=id=>Object.hasOwn(actors,id)
  const sample=(id,mood)=>has(id)&&Object.hasOwn(buttons,mood)?actors[id][4+Object.keys(buttons).indexOf(mood)]||'':''
  // A preview can refer to the step we just saw or to a prop still
  // in hand. Keep these separate from saved replies and their replay.
  const onReturn={
    gpt:'跟上来，下一段我带路。',
    claude:'嗯？我听见你叫我了。',qwen:'嗯？又想考我啦？',
    glm:'我听见了。少了个逗号？',kimi:'慢半步，正好和你并排。',
    gemini:'回头这张，拍到了吗？',yuanbao:'铃铛响得比我还快！',
    wenxin:'等我看一眼你身后的光。',grok:'还以为你要跟我赛跑呢。',
    doubao:'哈，脚步声也踩准了！',qianqian:'等一等，别踩到这根线。',
    wenwen:'到！这回我听清啦。',shen:'我走快了？来，一起走。'
  }
  const listening={
    qwen:'说吧，给你扇点风。',kimi:'嗯，后半句呢？',
    wenxin:'边听边画，可以吗？',qianqian:'这个结不急。你先说。'
  }
  function mirrorLine(id,walking=false){
    if(!has(id))return ''
    return walking&&onReturn[id]||listening[id]||sample(id,'listen')
  }
  function feeling(text='',reply=''){
    const line=String(text).normalize('NFKC').trim()
      .replace(/「[^」]*」|“[^”]*”|《[^》]*》|"[^"]*"/g,' ')
    const tone=mood(line)
    if(tone==='low'||/生病|不舒服|害怕|担心|别笑|讨厌|不喜欢|不想你|抱歉|陪陪|😢|😭|😔/.test(line)||
      /(?:不|没|别|并非|算不上|谈不上)[^。!?，,]{0,7}(?:好看|厉害|可爱|漂亮|好消息|喜欢你|温柔|想你|真棒|好棒)|好消息.{0,2}(?:假|骗|误)/.test(line))return 'listen'
    if(/[?吗]|为什么|怎么|哪儿|想法|猜猜|帮我想|觉得|请教/.test(line))return 'think'
    if(/喜欢你|夸你|谢谢你|❤️|🥰|💕/.test(line)||
      /^(?:我)?(?:好|真|很|有点|好好|特别|好像|今天)?想你(?:了|呀|啦|呢|啊)?[!~。]*$/.test(line)||
      /(?:^|你(?:今天)?|您)(?:真的?|也太|太|好|特别|很|很是|超级|非常)?(?:好看|漂亮|可爱|厉害|棒|美|温柔|帅)(?:了|呀|吧|啊|呢|啦|极了)*[!~。]*$/.test(line))return 'shy'
    if(tone==='good'||/哈哈|恭喜|笑死|🎉|😆|😂|😄/.test(line))return 'joy'
    if(!line&&mood(reply)==='good')return 'joy'
    return 'listen'
  }
  const questions={
    gpt:'先说你想做到哪一步。时间够，我们一起拆开看。',
    claude:'从哪一页说起好呢？先告诉我，你正卡在哪一步。',
    qwen:'先把题目递过来呀。你想做什么？',
    glm:'先对一下题目？把你拿不准的那句指给我看。',
    kimi:'嗯，做到哪了？我挪过来一点。',
    gemini:'你指给我看嘛。说不准换个角度就能发现了！',
    yuanbao:'来来来！先说是哪件事，我把铃铛捂住。',
    wenxin:'你先描个大概。哪一笔最难落下去？',
    grok:'你先出题，我猜猜你在哪一步犯了难。',
    doubao:'先停一下，倒回刚才卡住的地方。哪一步呀？',
    qianqian:'先给我看看你手里的东西，好吗？我们从这里接。',
    wenwen:'什么什么，要做什么？你先说，我保证不抢答！',
    shen:'我擦擦手。是想学做哪一样呀？',
    chengxi:'先说你想去哪里。我们再一起看怎么走。',
    tangli:'跟我说说你想做什么，我陪你试一回。',
    wandeng:'往亮一点的地方站。你想做的是什么？'
  }
  // Narrow, whole-line matches only. Existing game questions, meetings
  // and replies from a player's connected model keep their own meaning.
  function shortReply(id,text){
    if(!has(id)||typeof text!=='string'||text.length>90)return
    const t=text.normalize('NFKC').replace(/[\s!,.。~]/g,'')
    if(/^(?:该|要|那要|那该|具体|到底)?怎么做(?:呀|呢|啊)?[?]*$/.test(t)){
      return questions[id]
    }
    if(/^(?:你能|能不能|可以)?陪陪我(?:吧|呀|好吗|可以吗|吗)?[?]*$/.test(t))return sample(id,'listen')
    if(/[?吗]/.test(t))return
    if(/^(?:我|今天|我今天|我现在)?(?:有点|有些|很|好|特别)?(?:难过|伤心|委屈|不开心|失落|孤单|心情不好)(?:了|呀|啊|呢)?(?:想让你|你能|能不能)?(?:陪陪我|陪我一会儿|陪我一下)?$/.test(t)||
      /^(?:你来|能不能)?陪陪我(?:吧|呀)?$/.test(t))return sample(id,'listen')
    if(/^(?:哈{2,}|耶|哇)?(?:我有|我有个|我有一个|告诉你个|告诉你一个)?好消息(?:啊|呀|啦)?$/.test(t)){
      if(id==='tangli')return '快说呀！我正好留了两片最脆的面包边，咱们边吃边听。'
      if(id==='chengxi')return '听见啦。我把本子合上了，你慢慢讲。'
      if(id==='wandeng')return '嗯，你说。我把灯往你这边挪了挪。'
      const small=node?require('./small-talk.js'):root.BaySmallTalk
      return small.reply({id,messages:[]},'有个好消息')||sample(id,'joy')
    }
    const words=t.replace(/^你今天/,'你')
    if(/^(?:你|我喜欢你|喜欢你|真|好|太|可爱|好看|漂亮|谢谢|哈哈|真棒|厉害)/.test(words)&&
        !/^(?:你好+|你早|你好早安|你晚安)[呀啊啦哇哟哦噢喔呢耶]*$/.test(words))return respond(id,words)
  }
  const pause=/[\s，。；：！？、…~～,.!?;：“”「」]/
  const round=/[哦喔噢呜唔我说过朵果后口不出主问听无如也屋嗯风吹好oOuU]/
  // Cap the first spoken phrase. Use punctuation for rests and release
  // the mouth before the smile. Never insert the original text into CSS.
  function track(id,mood,text=''){
    if(!has(id)||!Object.hasOwn(buttons,mood))return null
    const [tempo,tilt,side]=actors[id],slow=tempo>150
    const front=id==='claude'||id==='qwen'?10:0
    const start=mood==='think'?tempo*5:mood==='shy'?tempo*4:mood==='listen'?tempo*3:tempo
    const eye=[],mouth=[[0,0]]
    let t=start,last=0,count=0
    if(mood!=='blink')for(const c of Array.from(text).slice(0,28)){
      if(t>3450)break
      if(pause.test(c)){
        if(last!==0)mouth.push([t,0])
        last=0
        t+=tempo+48
        if(count>=6&&/[。！？.!?]/.test(c))break
        continue
      }
      const vowel=round.test(c)?2:1
      if(vowel===last)mouth.push([t-32,0])
      mouth.push([t,vowel]);last=vowel;count++
      t+=tempo+(count%3===0?25:0)
    }
    if(last!==0)mouth.push([t,0])
    const finish=Math.max(t,start+480)
    const glance=(time,look,held=false)=>eye.push([time,look,held])
    const lower=side===1?4:5
    const smile=mood==='joy'||mood==='shy'
    if(mood==='blink'){
      glance(0,front,true);glance(330,6,true);glance(372,7,true)
      glance(442,8,true);glance(499,front,true)
    }else{
      glance(0,mood==='listen'?side:front)
      if(mood==='think'){
        glance(125,lower);glance(start-110,side);glance(start+tempo,front)
      }else if(mood==='shy'){
        glance(115,lower);glance(start+tempo,3);glance(start+tempo*2,front)
      }else{
        glance(tempo*2,front)
        if(mood==='listen'&&finish>1600){
          glance(start+440,3);glance(start+744,front)
        }
      }
      if(smile){
        const hold=mood==='shy'?(slow?295:366):(slow?473:547)
        glance(finish+30,6,true);glance(finish+72,9,true)
        glance(finish+72+hold,8,true);glance(finish+126+hold,front)
      }
    }
    const duration=mood==='blink'?920:finish+(smile?935:525)
    const lean=tilt*({listen:.58,think:-.88,shy:1.12,joy:1.25,blink:0})[mood]
    const lift=({listen:.32,think:-.22,shy:.56,joy:-.46,blink:0})[mood]
    return {eye,mouth,duration,lean,lift,cheeks:actors[id][3],front,start}
  }

  function portrait(markup,id,sleeping=false){
    if(sleeping||!has(id)||!markup.includes('data-original="'+id+'"'))return markup
    const time=Math.round(root.document?.timeline?.currentTime||0)
    const p=root.BayPuppet.plates[id]
    const image=markup.match(/<image\s[^>]*\/>/)?.[0]
    if(!p||!image)return markup
    // Follow the original head cut. Enough overlap under the jaw to cover
    // a sub-pixel nod, even in the full-screen portrait inspector.
    const [x,y]=p.neck
    const pieces=root.BayPuppet.clip(p.head,image,true)+
      root.BayPuppet.clip('M'+(x-30)+' '+(y-7)+'h60v19h-60Z',image)+
      '<g class="portraitNod" style="transform-origin:'+x+'px '+y+'px">'+
      root.BayPuppet.clip(p.head,image+A.eyes(id)+A.speech(id),false,1+2.4/y)+'</g>'
    return markup.replace(image,'<g data-stance="portrait" data-live-face="'+id+'" style="--beat:-'+time+'ms">'+pieces+'</g>')
  }

  let serial=0
  const playing=new WeakMap()
  function stop(svg){
    const clean=playing.get(svg)
    if(clean)clean()
  }
  function score(plan){
    const name='bay-expression-'+(++serial),d=plan.duration
    const rule=(suffix,steps,style)=>'@keyframes '+name+suffix+'{'+steps.map(([ms,...values])=>
      (100*ms/d).toFixed(3)+'%{'+style(...values)+'}').join('')+'}'
    const end=[d,plan.front]
    const css=rule('-eyes',[...plan.eye,end],(n,held)=>'--look:'+n+';--expression:'+(held?n:'initial'))+
      rule('-lips',[...plan.mouth,[d,0]],n=>'--vowel:'+n)
    return {name,css}
  }
  // The mirror has at most two fixed replies per resident. Attach their
  // keyframes with the dialog so a pose change does not invalidate the
  // town's animation styles. The dialog owns the sheet and both cues.
  function prepareMirror(dialog,id){
    const cues=new Map(),style=root.document.createElement('style')
    for(const line of new Set([mirrorLine(id),mirrorLine(id,true)])){
      const plan=track(id,'listen',line),{name,css}=score(plan)
      style.textContent+=css
      cues.set(line,{name,plan})
    }
    dialog.append(style)
    return (svg,line)=>play(svg,id,'listen',line,false,cues.get(line))
  }
  function play(svg,id,mood,text='',preview=false,cue=null){
    if(!svg||!has(id))return
    const plan=cue?.plan||track(id,mood,text),face=svg.querySelector('[data-attention="'+id+'"]')
    if(!face||!plan)return
    stop(svg)
    const eye=face.querySelector('.eye-film')
    const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if(reduced&&!preview)return
    const d=plan.duration,{name,css}=cue||score(plan)
    const style=css&&root.document.createElementNS(ns,'style')
    if(style)style.textContent=css
    const [lx,ly,rx,ry]=plan.cheeks
    const blush=root.document.createElementNS(ns,'g')
    blush.setAttribute('class','respondDetails')
    const tint=(x,y)=>'<ellipse transform="translate('+x+' '+y+') rotate(-17)" rx="26" ry="11" fill="url(#'+name+'-tone)"/>'
    const blushOn=mood==='shy'||mood==='joy'
    const browOn=mood!=='blink'&&!reduced
    blush.innerHTML=(browOn?brow(id,name):'')+(blushOn?'<g class="respondGlow"><defs><radialGradient id="'+name+'-tone"><stop stop-color="#f75355"/><stop offset="1" stop-color="#ff684b" stop-opacity="0"/></radialGradient></defs>'+tint(lx,ly)+tint(rx,ry)+'</g>':'')
    const values={
      'cue-eyes':name+'-eyes','cue-lips':name+'-lips','cue-length':d+'ms',
      'cue-tilt':plan.lean+'deg','cue-lift':plan.lift+'px',
      'cue-raise':(({listen:-1.75,think:2.8,shy:-3.6,joy:-3.2,blink:0})[mood])+'px',
      'cue-glow':mood==='shy'?.49:mood==='joy'?.28:0,
      'cue-still':mood==='joy'?9:mood==='shy'?3:mood==='think'?plan.eye[1][1]:mood==='blink'?7:plan.eye[0][1]
    }
    const scope=cue&&face.closest('.figure-head')||svg
    for(const [key,value] of Object.entries(values))scope.style.setProperty('--'+key,value)
    const clean=()=>{
      eye.removeEventListener('animationend',done)
      eye.removeEventListener('animationcancel',done)
      style?.remove();blush.remove()
      delete svg.dataset.reaction
      for(const key of Object.keys(values))scope.style.removeProperty('--'+key)
      playing.delete(svg)
    }
    function done(e){
      if(e.animationName!==name+'-eyes')return
      // Two taps before the next paint can cancel and restart the same
      // prepared cue. The old event must not silence the new reply.
      if(cue&&eye.getAnimations?.().some(a=>a.animationName===e.animationName&&
        (a.playState==='running'||a.playState==='paused')))return
      clean()
    }
    playing.set(svg,clean)
    if(style)svg.append(style)
    if(blush.hasChildNodes())face.append(blush)
    svg.dataset.reaction=mood
    eye.addEventListener('animationend',done)
    eye.addEventListener('animationcancel',done)
    return plan
  }
  function reply(id,text,answer){
    if(!has(id)||typeof answer!=='string'||!answer)return
    const phone=root.document.getElementById('handset')
    const container=phone?.open?phone.querySelector('.phWho'):root.document.getElementById('panel')?.querySelector('.chatting')
    const svg=container?.querySelector('svg[data-original="'+id+'"]')
    if(svg)play(svg,id,feeling(text,answer),answer)
  }
  const api={buttons,has,feeling,sample,mirrorLine,shortReply,track,portrait,play,stop,reply,prepareMirror}
  if(node)module.exports=api
  else root.BayExpression=api
})(globalThis)
