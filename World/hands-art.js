// The picture and tap targets share a 336 × 184 coordinate system. Buttons
// stay native for keyboard and touch. Every scene can be reconstructed from
// a saved handwork card, with no canvas snapshot or local file URL.
(function(root){
  'use strict'
  const cream='#fff8e4',gold='#fac568',ink='#374c59',rose='#d45b49',blue='#3b7485',mint='#97d4c2'
  const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
  const path=(d,c='none',s=ink,w=1.8)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
  const tile=(x,y,w,h,r,c,s='none',l=1.6)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+l+'"/>'
  const dot=(x,y,r,c=cream,s='none',l=1.6)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+l+'"/>'
  const label=(x,y,title,size=15,c=ink)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-size="'+size+'" font-weight="650">'+title+'</text>'
  const shift=(x,y,body,k=1,a=0)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+k+')">'+body+'</g>'
  const effect=(name,body,active=true)=>active?'<g class="handFx '+name+'">'+body+'</g>':body
  const star=(x,y,r=1,c=gold)=>shift(x,y,path('M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10Z',c,'none'),r)
  const paw=dot(0,4,5,rose)+dot(-6,-2,2.5,rose)+dot(0,-5,2.5,rose)+dot(6,-2,2.5,rose)
  const bird=path('M-19 0Q-6 -5 0 6Q6 -7 19 -7Q4 -9 0 1Q-12 -10 -19 0Z',cream,ink,1.4)
  const mountain=path('M-24 13L-6 -14L2 -3L10 -9L25 13Z',mint)+path('M-12 -5L-6 -14L0 -6L-6 -7Z',cream,'none')
  const boat=(out=false)=>path('M-23 5H23L14 16H-14Z',rose)+path('M0 5V-20L18 0H0M-5-12V0H-16Z',cream)+
    (out?path('M0 -20v8l-13 -4z',gold):path('M0 -20v8l13 -4z',gold))
  const tower=path('M-11 18L-7 -5H7L11 18Z',cream)+path('M-8 1H8L9 7H-9Z',rose,rose)+
    tile(-7,-15,14,10,1,gold,ink)+path('M-11 -15L0 -22L11 -15ZM-12 -5H12M-14 18H14',rose)
  const clock=tile(-11,-8,22,27,1,cream,ink)+path('M-15-8L0-22L15-8ZM-13 19H13',blue)+
    dot(0,2,7,gold,ink)+path('M0-2V2L4 3')
  const icon=[boat(),clock,tower]
  const sea=path('M-3 155Q38 142 81 152T163 151T244 153T339 149V192H-3Z','#5796a6','none')+
    path('M15 168q10-5 20 0t20 0M247 158q12-6 24 0t24 0M129 179l29-1','none','#bce6db',2)
  const cat=(bad=false)=>path((bad?'M-20 0Q-19 -11 -9 -11':'M-20 0L-18 -19L-9 -11')+
    'Q0 -15 9 -11L18 -19L20 0C24 21 -24 21 -20 0Z',cream)+
    path('M-9 0v2M9 0v2M-5 6Q-2 10 0 6Q3 10 5 6','none',ink,2.5)+dot(-13,5,2,'#edab8e')+dot(13,5,2,'#edab8e')
  const ok=(x,y,r=1)=>shift(x,y,dot(0,0,11,'#28765f',cream)+path('M-5 0L-1 4L6-4','none',cream,2.6),r)
  const wrap=body=>'<svg class="handDrawing" viewBox="0 0 336 184" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>'
  // Rectangles are measured from their centres, just like the motifs.
  function hit(n,x,y,w,h,label,disabled=false){
    const style='left:'+100*(x-w/2)/336+'%;top:'+100*(y-h/2)/184+'%;width:'+w*100/336+'%;height:'+h*100/184+'%'
    return '<button type="button" class="handHit" style="'+style+'" data-hand-step="'+n+'" aria-label="'+label+'"'+(disabled?' disabled':'')+'></button>'
  }
  function ledger(c,b,m){
    const centers=[51,129,207,285]
    const background=tile(0,0,336,184,0,'#ded6e9')+tile(10,13,316,162,9,'#85779c')+
      tile(10,9,316,162,9,'#fff9eb','#a68a6a')+times(9,i=>tile(39+i*32,4,6,13,3,'#ac926c','#7d6d5f'))+
      label(89,40,'支出 '+b.target+' 枚',17)+label(246,40,'已选 '+b.subtotal+' 枚',16,'#65518a')
    const notes=centers.map((x,i)=>{
      const picked=m.includes(i)
      return effect('handLift',shift(x,picked?100:109,tile(-34,-48,68,98,6,'#63492e24')+
        tile(-34,-51,68,96,6,picked?'#e3f1da':'#fff4d4',picked?'#317456':'#c8a06a',picked?2.5:1.6)+
        path('M-26 -9H26M-24 32H24','none','#c3a37c',1.3)+
        label(0,-21,b.options[i].split(' ')[0],15)+label(0,19,b.prices[i],24,picked?'#206652':'#694d44')+
        (picked?ok(20,35,.9):times(4,j=>dot(j*9-13,39,1.7,'#bfa894')))),m.at(-1)===i)
    }).join('')
    return [background+notes,centers.map((x,i)=>hit(i,x,104,70,114,b.options[i]+' 枚',m.includes(i))).join('')]
  }
  function letters(c,b,m){
    const stamp=[path('M-8 3Q-9-9 0-9T8 3L2 8H-2Z',cream)+path('M-3-5L0 6L4-5','none',rose,1.5),
      path('M0 7L-10-3Q-9-11 0-6Q9-11 10-3ZM0 5V12',gold,ink,1.1),
      path('M0 9L-8 1C-14-8 -3-11 0-5C5-12 14-6 8 1Z',cream,'none')][c.v]
    const letter=tile(23,17,290,78,6,'#54432a27')+tile(23,12,290,78,6,cream,'#98735c')+
      path('M24 85L84 53M311 85L252 53M24 14L150 65Q168 73 186 65L311 14','none','#d0ab81',1.3)+
      tile(37,20,262,31,5,cream)+label(168,41,b.done?'三封信都进筐了':b.card,15,'#68432d')+
      dot(168,68,13,rose,'#9e4c3a')+shift(168,68,stamp)
    const bins=times(3,i=>shift(61+i*107,135,tile(-47,-30,94,68,8,'#956041')+
      tile(-47,-35,94,66,8,['#c5ebee','#ffdf9b','#e5eac4'][i],'#755136')+tile(-37,-30,74,6,3,'#865d48')+
      shift(0,-6,icon[i],.7)+label(0,23,b.options[i],14)+(m.includes(i)?effect('handStamp',ok(34,-24),m.at(-1)===i):'')))
    return [tile(0,0,336,184,0,'#f2ce92')+effect('handLetter',letter)+bins,times(3,i=>hit(i,61+i*107,135,95,69,b.options[i],m.includes(i)))]
  }
  function inkDish(c,b,m){
    const wash=['#c4d1ce','#99b4b1','#6e9295','#355967','#1b3644'][b.dark]
    const back=tile(0,0,336,184,0,'#d5c7ac')+tile(20,25,194,141,3,'#79604733')+
      tile(17,20,194,141,3,cream,'#a48e6e')+path('M17 49L54 20M173 161L211 123','none','#dbcdaf',3)
    const mountains=path('M28 101L46 93L60 80L74 83L98 54L105 64L115 59L135 86L153 75L186 94L202 101Z','#ccd8cf','none')+
      path('M27 103Q62 82 91 99L102 94Q143 108 201 86L201 116H27Z','#dae5d8','none')+
      path('M52 122h69m-24 7h65m-47 7h32M43 118h30m25 -7h39','none','#8caaa8',1.4)
    const mark=[path('M31 99L64 64L79 68L87 55L101 60L123 43L143 68L161 61L193 93Q122 102 31 99Z',wash,'none')+
        path('M94 86L112 70L124 46M127 51L141 85M65 67L74 90','none','#e1ece7',2),
      path('M49 108Q108 65 168 108L166 114Q104 80 50 114Z',wash,wash)+path('M59 96V113M79 89V105M146 90V108M162 98V114','none',wash,3),
      path('M26 134Q46 117 62 120T99 146H26ZM64 121L72 70L58 56L75 66L85 43L83 71L109 61L79 80L72 121Z',wash,'none')+
        times(5,i=>dot([61,75,87,105,91][i],[54,49,43,62,64][i],12-i, wash))][c.v]
    const pigment=tile(229,15,87,94,23,'#4f5653',ink,3)+dot(273,58,33,'#242f36')+
      dot(273,58,29,m.length?wash:'#3c4748')+path('M251 54Q253 37 273 36','none','#f8ffff89',3)+
      label(272,134,'墨 '+b.dark+'   水 '+b.clear,16)+times(4,i=>dot(242+i*20,154,7,m[i]===0?ink:m[i]===1?'#80c7d4':'#eee9d8','#856f51',1.3))
    const strokes=times(13,i=>{
      const x=35+(i*43)%132,y=53+(i*17)%43
      return path('M'+x+' '+y+'l-3 7','none','#62929070',1.1)
    })
    const fog=path('M31 87Q77 78 125 81T199 81Q147 90 103 88ZM51 99Q93 90 147 97Q98 103 51 99Z','#fff9e8bc','none')
    const birdInk=path('M34 57q7-4 11 2q4-9 11-7M51 44q6-3 9 1q3-6 8-5','none',wash,1.7)
    const accent=c.v===1?strokes:c.v===2?birdInk+path('M96 132h11m11-9h14','none',wash,1.8):birdInk
    const stamp=tile(179,122,17,26,2,rose)+path('M184 127H192L184 132H192L185 137H192V143','none',cream,1.6)
    return [back+mountains+'<g opacity="'+(.12+m.length*.22)+'">'+mark+accent+(b.wet?fog:'')+'</g>'+dot(175,53,11,'#d88766')+
      (b.done?effect('handStamp',stamp):'')+pigment+effect('handRipple',dot(273,58,24,'none','#eafdf4',1.3)),'']
  }
  function camera(c,b){
    const sky=tile(0,0,336,184,0,['#f0c4ab','#98d4e9','#d5b1c6'][c.v])+
      dot(284,47,28,'#ffe4a3')+path('M0 151L38 119L63 132L79 128L113 156ZM217 158L272 119L311 130L336 118V168H227Z','#7babb2','none')+
      sea+shift(69,146,boat(),.55)+shift(44,39,bird,.59)+shift(76,32,bird,.4)+shift(291,127,tower,.94)
    const cloud=path('M-22 11Q-35-1-23-7Q-21-15-10-15Q-1-32 9-16Q23-18 24-8Q38-2 24 13Q16 21-1 16Q-14 24-22 11Z',cream,'#89a5b0',1.1)+
      shift(0,2,cat(),.8)
    const x=12+39*b.tx+78,y=11+44*b.ty+38
    const shot=shift(x-34,y-3,cloud,1,-8)+shift(x+34,y+3,cloud,1,7)
    const marks='M0 19V0H20M136 0H156V19M0 57V76H20M136 76H156V57'
    const frame=shift(12+39*b.x,11+44*b.y,path(marks,'none',ink,7)+path(marks,'none',b.done?'#baffd5':cream,3.5)+
      dot(78,38,4,'none',cream)+(b.done?ok(151,3):''))
    return [sky+shot+frame+(b.done?effect('handFlash',tile(0,0,336,184,0,cream)):''),'']
  }
  function binding(c,b){
    const p=i=>[i%2?206:130,37+Math.floor(i/2)*55]
    const book=tile(0,0,336,184,0,'#cf9662')+tile(23,14,290,161,7,'#82432d',ink)+
      path('M31 19Q101 0 168 20Q231 0 305 19V162Q229 143 168 163Q101 143 31 162Z',cream,'#a16142',2)+
      path('M168 20V162M165 20V162','none','#c69862',1.6)+
      times(8,i=>path('M45 '+(34+i*15)+'h51M241 '+(34+i*15)+'h48','none','#e1c6a5',2.5))
    const [x,y]=p(b.goal)
    const ribbon=shift(x+(x>168?47:-47),y,path('M-13-21H13V21L0 13L-13 21Z',['#cd773c','#489388','#bd5262'][c.v],'#825736')+
      [times(7,i=>shift(0,0,dot(0,7,3,gold),1,i*360/7))+dot(0,0,4,'#654132'),
        tile(-7,-13,14,23,2,cream)+path('M-4-7H4M-4-3H4M-4 5H4','none','#489388'),
        path('M-4 7Q-13-7 6-13Q10 3 -4 7L-8 12',cream,'#814248')][c.v])
    const stitches=b.path.map((n,i)=>{
      if(!i)return ''
      const route='M'+p(b.path[i-1]).join(' ')+'L'+p(n).join(' ')
      return effect('handThread',path(route,'none','#ac5139',5)+path(route,'none','#f1ac6b',1.6),i===b.path.length-1)
    }).join('')
    const holes=times(6,i=>{
      const [x,y]=p(i),at=b.path.at(-1)===i,used=b.path.includes(i)
      return dot(x,y,15,used?at?rose:'#edbd86':i===b.goal?'#f9dca1':'#e9ddc0','#855631',1.7)+
        (at?dot(x,y,7,gold,cream,2):dot(x,y,6,used?rose:'#614633'))+(at&&b.done?ok(x,y):'')
    })
    const bookmark=shift(x+(x>168?47:-47),y+19,
      path('M0 0q-10 15-20 6t-8 3q0 6 9 6','none','#bb8e46',1.6)+dot(-19,15,2,gold,'#895c44',1.1),1,y>100?180:0)
    return [book+bookmark+ribbon+stitches+holes,times(6,i=>hit(i,...p(i),62,53,b.options[i]+'线孔',b.path.includes(i)))]
  }
  function fan(c,b,m){
    const ground=tile(0,0,336,184,0,'#bfc8de')+dot(34,31,16,'#f7e6cb')+shift(73,27,bird,.55)+
      times(4,i=>star(271+i*14,19+(i%2)*17,.63,cream))
    const sectors=b.order.map((part,i)=>{
      const color=['#ffe9c7','#d9f3ee','#ffdbd0'][c.v]
      const block=path('M0 0L-47 -131Q0 -155 47 -131Z',color,'#735543')+
        path('M0 0L-26 -73Q0 -86 26 -73Z','#7fc0c4','#368198')+
        path('M-25 -71q7 -5 12 -2t11 0M2 -67q9 4 19 -1M-16 -56q7 4 15 0t12 0','none','#d8f8f1',1.4)+
        path('M0 0L0 -142L45 -129Z','#7d483315','none')+
        effect(i===m.at(-1)?'handFanLeft':'handFanRight',shift(0,-108,[tower,boat(),bird,mountain][part],1.02),
          i===m.at(-1)||i===m.at(-1)+1)+
        path('M-43 -122Q0 -143 43 -122M-43 -126Q0 -147 43 -126','none','#d4a365',1.4)+
        path('M0 0L-47 -131M0 0L47 -131','none','#78573e',3)
      return shift(168,161,block,1,-57+i*38)
    }).join('')
    const numbers=times(4,i=>{
      const x=[122,150,186,214][i],y=[131,109,109,131][i]
      return dot(x,y,11,cream,'#527589',1.2)+label(x,y+5,i+1,14,'#183b54')
    })
    const tassel=path('M172 164Q219 182 242 158T277 152','none','#aa4a4b',3)+
      shift(277,152,path('M0 0q13 1 28 11l-6 9Q9 8 0 0Z','#c55155','#8b4954',1.3)+dot(0,0,6,gold,'#8a6541'))
    return [ground+sectors+tassel+dot(168,161,13,'#825642')+dot(168,161,7,gold)+numbers,'']
  }
  function beacon(c,b,m){
    const seaLight=tile(0,0,336,184,0,['#55607e','#4e7080','#373b65'][c.v])+sea+
      times(11,i=>star(12+i*31,8+(i*7)%23,.55,cream))+
      path('M41 168L50 73H286L295 169Z','#e7d8bc')+
      path('M26 50L168 17L310 50ZM32 110H304V121H32Z',rose)+
      tile(40,50,256,57,5,'#233342',cream)+tile(168,9,3,16,1,ink)
    const lamps=times(3,i=>{
      const on=b.bits&(1<<i),x=84+i*84
      const bulb=on?dot(x,78,35,'#ffda6754')+dot(x,78,17,'#ffe89c')+star(x,78,1.25,cream):
        dot(x,78,13,'#233442','#8393a2')+path('M'+(x-7)+' 75l4 -4','none','#849da9')
      return tile(x-34,55,68,47,6,on?'#efaa52':'#40566b',ink)+
        effect('handLight',bulb,Math.abs(i-m.at(-1))<=1)+
        tile(x-27,126,54,38,8,'#ad8562',ink)+tile(x-27,121,54,38,8,'#faf0d9',ink)+
        path('M'+(x-10)+' 141q0-11 10-11t10 11q0 11-10 11t-10-11','none',blue,1.7)+
        tile(x-3,126,6,14,3,cream)+path('M'+x+' 129v11','none',blue,2.3)
    })
    const beams=(b.bits&1?path('M82 78L0 39V107Z','#ffec8e54','none'):'')+
      (b.bits&4?path('M254 78L336 39V107Z','#ffec8e54','none'):'')
    return [seaLight+beams+lamps,times(3,i=>hit(i,84+i*84,107,76,116,b.options[i]))]
  }
  let serial=0
  function moon(c,b,m){
    const tray=tile(0,0,336,184,0,'#7b7191')+times(7,i=>star(17+49*i,14+(i*19)%31,.65,cream))+
      shift(301,154,paw,1.1,14)
    const plate=(x,d,finished,text)=>{
      const id='biscuit-'+(++serial),sugar=m.at(-1)===2?'#fffbec':'#ef8938'
      const garnish=finished?times(13,i=>shift(0,0,tile(10+i%4*7,0,7,3,1.5,sugar),1,i*31)):''
      return shift(x,81,dot(0,3,64,'#413f5e')+dot(0,0,63,'#fff3db','#524364')+
        dot(0,0,55,'#f5e4d3','#dcc09c')+dot(0,0,47,'#f6bb5e','#b46d2d',2.5)+
        '<clipPath id="'+id+'">'+dot(0,0,46)+'</clipPath><g clip-path="url(#'+id+')">'+
        times(20,i=>shift(0,0,dot(0,-40,2.6,'#f4d69b'),1,i*18))+effect('handLetter',garnish)+
        dot(21*d,0,46,'#5c506e','#705872')+'</g>'+label(0,85,text,15,cream))
    }
    return [tray+plate(88,b.target,false,'月相样片')+plate(248,b.cut,b.done,b.done?m.at(-1)===2?'椰蓉':'桂花':'我的月饼'),'']
  }
  function sudoku(c,b,m){
    const tint=['#d7e3dc','#bddbd7','#c3cddb'][c.v]
    const paper=tile(0,0,336,184,0,tint)+tile(91,15,160,160,9,'#1929382e')+
      tile(88,12,160,160,9,cream,ink,2)+shift(45,120,paw,1.2,12)+
      shift(302,91,path('M-20 67C-49 6 10 4 -25 -59C36 -34 42 27 -20 67Z','#46445c')+
        path('M-25-59Q-1-11 -20 8L-3 3L1 18L22 7Q26-38 -25-59Z',cream),.92)+
      times(3,i=>star(27+i*19,61-(i%2)*21,.84,cream))
    const cells=b.cells.map((n,i)=>{
      const x=108+i%4*40,y=32+(i>>2)*40,hole=b.gaps.includes(i),next=i===b.focus
      return (hole?tile(x-17,y-17,34,34,5,n?'#c6e5db':next?gold:'#e9e2d2'):'')+
        effect('handStamp',label(x,y+7,n|| (next?'?':''),20,hole?'#1d625e':ink),i===b.gaps[m.length-1])
    }).join('')
    return [paper+cells+times(3,i=>{
      const a=(i+1)*40
      return path('M'+(88+a)+' 12v160M88 '+(12+a)+'h160','none',i===1?ink:'#bbb6a4',i===1?3:1.2)
    }),'']
  }
  function film(c,b,m){
    const tv=bad=>tile(-22,-16,44,34,8,'#9674b9',ink)+tile(-17,-12,29,25,7,'#344e5c',ink)+
      path('M-13-16l-6-8m13 8l7-8','none',ink,2)+dot(17,3,2.6,gold,ink)+dot(-9,-4,2,cream)+dot(2,-4,2,cream)+
      path(bad?'M-9 7q6-8 12 0':'M-9 3q6 8 12 0','none',cream,2.3)
    const bg=tile(0,0,336,184,0,'#c4b8db')+tile(0,17,336,137,0,'#384354')+
      times(22,i=>tile(5+i*15,22,10,8,2,cream)+tile(5+i*15,141,10,8,2,cream))
    const reel=times(4,i=>{
      const bad=i===b.bad&&!b.done,part=b.done?i:b.scene
      return shift(47+i*81,85,tile(-37,-49,74,99,5,'#fae4bc')+
        path('M-37 19Q-17 10 0 19T37 19V44Q37 50 31 50H-31Q-37 50-37 44Z','#83c1cc','none')+
        (part===3?ok(0,-4,1.8):shift(0,-3,[tv(bad),boat(bad),cat(bad)][part],1.32))+
        label(0,40,i+1,14))
    })
    return [bg+effect('handSplice',reel)+times(3,i=>dot(145+23*i,169,6,i<m.length?mint:'#9f92b7',ink)),
      times(4,i=>hit(i,47+i*81,85,74,99,b.options[i]))]
  }
  const pictures={gpt:ledger,yuanbao:letters,wenxin:inkDish,gemini:camera,
    claude:binding,qwen:fan,grok:beacon,kimi:moon,glm:sudoku,doubao:film}
  function scene(card,b,moves){
    const [body,hits]=pictures[card.id](card,b,moves)
    return {art:wrap(body),hits:b.done?'':hits}
  }
  if(typeof module==='object')module.exports=scene
  else root.BayHandsArt=scene
})(globalThis)
