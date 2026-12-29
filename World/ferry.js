// Screen-space drawing in the same projection as scene-wharf. The paper
// and the empty pier are static paintings. Spars, rigging, wind, gulls,
// water and the hull are separate geometry, including in the tiny album.
(function(root){
  'use strict'
  const n=x=>Math.round(x*10)/10
  const each=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('')
  const ink='#31404b'
  const line=(d,color=ink,w=1.6,attr='')=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" '+attr+'/>'
  const fill=(d,color,w=1.5,edge=ink,attr='')=>'<path d="'+d+'" fill="'+color+'" stroke="'+edge+'" stroke-width="'+w+'" '+attr+'/>'
  const dot=(x,y,r,c,width=0,edge=ink)=>'<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+r+'" fill="'+c+'" stroke-width="'+width+'" stroke="'+edge+'"/>'
  const group=(attr,body)=>'<g '+attr+'>'+body+'</g>'
  const move=(x,y,s,body)=>group('transform="translate('+x+' '+y+') scale('+s+')"',body)
  let next=0
  function paint(id){
    const gradient=(key,colors,h=false)=>'<linearGradient id="'+id+key+'" x2="'+(h?1:0)+'" y2="'+(h?0:1)+'">'+
      colors.map(([at,c])=>'<stop offset="'+at+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>'
    return '<defs>'+
      gradient('navy',[[0,'267387'],[.22,'28758a'],[.49,'2b596b'],[.7,'25445b'],[1,'153347']])+
      gradient('glass',[[0,'214d59'],[.51,'548894'],[.57,'96c4c4'],[1,'447d87']])+
      gradient('stack',[[0,'b56843'],[.16,'ef8145'],[.34,'ffcf8b'],[.43,'f89152'],[.8,'bf5745'],[1,'634144']],true)+
      gradient('shell',[[0,'fffbe3'],[.4,'ffefcc'],[.54,'f6dba5'],[1,'d7bf97']])+
      gradient('side',[[0,'f8f3d8'],[.3,'e9e1c4'],[.43,'bccebe'],[.7,'e6debf'],[1,'899ea0']],true)+
      gradient('paper',[[0,'fffae9'],[.1,'ffe8bf'],[.42,'e68855'],[1,'a43e40']])+
      '<pattern id="'+id+'grain" width="17" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">'+
      line('M2 1l8 1M7 7l8 1M0 10l5 1M15 4l2 1','#ffefbc',.8)+
      line('M3 4l7 1M11 11l3 0M1 7l2 0','#4b3931',.5)+'</pattern></defs>'
  }
  function ring(x,y,r){
    return move(x,y,r/12,dot(0,0,10.4,'none',6.8,'#653b31')+
      dot(0,0,10.4,'none',5,'#d95437')+each(4,i=>group('transform="rotate('+i*90+')"',
        fill('M-2.1 -13H2L1.5 -8H-2Z','#ffefd2',.5,'#854735')))+
      line('M-10 -3Q-9 -10 -3 -10','#fff9db',1.3))
  }
  function rail(x,y,count,step,rise=0,height=13){
    const points=each(count+1,i=>(i?'L':'M')+n(x+i*step)+' '+n(y+rise*i))
    const posts=each(count+1,i=>line('M'+n(x+i*step)+' '+n(y+i*rise)+'v'+height,'#45535a',1.7))
    return posts+line(points,'#73482e',2.9)+line(points,'#ffdc99',1.05,'transform="translate(0 -.7)"')+
      line(points,'#56626a',1,'transform="translate(0 '+height*.48+')"')
  }
  function porthole(x,y,r){
    return move(x,y,r/8,dot(0,0,9,'#ce904e',1.2)+dot(0,0,7.5,'#244455',1,'#ffdb88')+
      fill('M-6 -1Q-5 -7 4 -5L-4 4Z','#6ab0bd',0)+line('M-5 0l4 -4','#fffded',1.5))
  }
  function windows(id,x,y,count,step,wide,high,lean=0){
    return each(count,i=>{
      const dy=(i%3-1)*.45
      const body='M1 0H'+(wide-1)+'Q'+wide+' 0 '+wide+' 2V'+(high-1)+'H0V1Z'
      return group('transform="translate('+n(x+i*step)+' '+n(y+dy)+') skewX('+lean+')"',
        fill(body,'url(#'+id+'glass)',2)+
        line('M1 2h'+(wide-2),'#203d49',2)+
        line('M'+(wide*.7)+' 3l-'+(wide*.45)+' '+(high-8),'#a5d1ca',2.5)+
        line('M1 '+(high+1)+'h'+(wide+1),'#fff5d4',1.8)+
        (i%3===0?line('M'+(wide*.5)+' 1V'+high,'#304752',1.2):''))
    })
  }
  function bridge(id){
    const p=key=>'url(#'+id+key+')'
    const tower=fill('M327 194L329 149L375 140H523L536 195Z',p('shell'),2)+
      fill('M327 194L329 149L373 140L378 194Z','#a6bfbd',1.4)+
      fill('M330 163L326 149L374 142L525 143V151L369 155Z','#68766f',0)+
      windows(id,380,152,5,27,21,21,-4)+
      group('transform="translate(333 158) skewY(-10)"',windows(id,0,0,2,19,15,19,-2))+
      fill('M317 147L368 135L530 136L535 145L373 146L319 154Z',p('navy'),2)+
      line('M318 148L371 137H530','#e8e3bc',2.2)+
      line('M318 155L361 148M377 148H512','#9f4838',2.5)+
      rail(380,176,8,18,.18,14)+rail(322,181,3,16,-1.7)+
      line('M351 152L349 112M336 131H356M344 124l5 -3','#3b5160',1.7)+
      dot(349,112,3.6,'#b64437',1)+
      fill('M390 135L392 119H421L431 136Z',p('side'))+
      fill('M397 119V113L429 110V120Z','#d8bb79')+
      line('M395 118L425 117','#785843',1.4)+
      line('M492 135L488 95M483 107H503M484 101H501','#45505f',1.5)+
      dot(488,95,2.4,'#ffe894',.8)
    const chimney=fill('M558 196L552 141L595 139L603 193Z',p('stack'),2)+
      fill('M551 150L549 138L598 136L599 148Z','#224d61')+
      line('M551 139L596 137M553 151L598 150','#f6ead2',2)+
      fill('M554 162L599 159L601 171L556 173Z','#fff3cf',1)+
      line('M559 171L570 166L571 170L583 164','#317b88',1.6)+
      line('M542 193L540 150M548 194L546 156M610 194V132M600 142H616')
    const mast=line('M452 137V54M451 68L374 135M453 81L544 186M452 91L314 152','#5b5240',1.35)+
      line('M452 137V54','#70452b',5.5)+line('M451 135V54','#ffde91',2.4)+
      line('M427 100H475M441 92H460','#955528',3)+
      dot(452,52,5,'#f7b953',1.8)+dot(451,51,1.7,'#fff4d4')+
      line('M437 101V112M467 101V113','#384a59',1.4)+dot(437,111,3,'#e75638',1)+dot(467,113,3,'#21776e',1)
    return chimney+tower+mast
  }
  function hull(id){
    const p=key=>'url(#'+id+key+')'
    const cabin=fill('M285 245L289 203L329 190H659L663 247Z',p('shell'),2.2)+
      fill('M284 245L289 202L330 191V244Z','#a0b6ac',1.4)+
      fill('M287 205L330 192L659 193L659 203L335 207L289 214Z','#817463',0)+
      group('transform="translate(291 214) skewY(-13)"',windows(id,0,0,2,18,14,19,-4))+
      windows(id,340,206,5,26,21,24)+windows(id,552,207,4,25,20,23)+
      each(2,i=>move(480+i*26,201,1,
        fill('M0 38V2H24V39Z','#356779')+fill('M2 38V3H22V39Z','#589499',1)+
        fill('M4 6H19V24H4Z',p('glass'))+dot(i?5:19,29,1.7,'#ffde86')))+
      fill('M274 201L325 187L669 188L676 197L331 198L275 207Z',p('navy'),2.1)+
      line('M276 201L326 189H671','#ebbc7b',2)+
      line('M287 209L330 200L670 199','#b45732',1.6)+
      rail(290,188,2,16,-5,12)+rail(541,174,7,17.1,.2,14)+
      ring(467,219,10)+ring(539,220,10)+
      line('M664 195l25 49M669 194l26 48M669 204l5 -2M674 213l5 -2M678 222l5 -2M683 231l4 -2','#44555d',2)+
      rail(659,232,4,16,.4,13)+rail(215,216,4,17,3.2,14)+
      line('M228 224V193M223 200L236 198M225 193L299 201','#705843',1.55)+dot(228,192,2.8,'#c35039',1)+
      line('M701 232L694 160M686 176H702M687 166H699M697 184L745 239M695 171L632 188','#535757',1.6)+
      dot(694,159,3.6,'#ef9850',1.4)+
      fill('M692 169Q679 163 664 171L670 182Q682 175 694 180Z','#cb4e34',1.2)+
      line('M668 176Q681 172 693 174','#ffde90',2)
    const outline='M182 222Q255 236 316 237L670 239Q727 239 761 232L732 299Q719 311 708 313Q496 318 276 311Q226 304 207 268Z'
    const side=fill(outline,p('navy'),3)+
      fill('M184 224Q248 236 320 238L676 240Q713 240 759 234L750 254L673 258L307 254Q255 254 201 243Z',p('side'),1.4)+
      fill('M197 242Q253 255 325 254L672 257L752 253L748 260L673 264L325 261Q252 260 201 249Z','#e4753f',1.4)+
      fill('M207 266Q237 294 293 302L731 299L712 312L283 312Q236 307 207 266Z','#9d4131',1.2)+
      line('M219 278Q262 304 314 304L716 305','#f67d44',2.5)+
      line('M196 232Q266 246 327 246L682 248L748 242','#fffbdd',2.5)+
      line('M182 221Q264 234 314 236L676 238L761 231','#77482e',4.6)+
      line('M182 220Q264 233 314 235L677 237L763 229','#f8c57b',2.2)+
      rail(336,221,7,18,.2,16)+rail(552,222,6,16.2,.2,17)+
      each(3,i=>porthole(264+28*i,270+i*1.8,6.8))+
      each(4,i=>porthole(605+26*i,278-i*.5,7))+
      each(4,i=>move([349,449,556,718][i],272+i%2*5,.93,
        line('M-9 -36L-4 -6M9 -35L3 -10','#78573d',3.2)+
        line('M-10 -36L-5 -6M8 -35L2 -10','#e0bb7b',1.35)+
        dot(0,0,10,'none',8,'#182f40')+line('M-8 6Q-15 -5 -3 -10','#627579',3)))+
      fill('M381 265L430 268L429 286L382 284Z','#224050',1.5,'#e6c28c')+
      line('M390 277l8 -7 6 7 8 -5 8 6M389 280q4 -2 8 0t8 0t8 0t8 0','#ffe6b6',1.8)+
      line('M479 275q10 -7 20 0t20 0M487 282q6 -5 12 0t12 0','#9acbc8',2)+
      line('M241 287l29 9M317 293l65 1M401 295h50M650 293h70M706 263l23 -1','#6b94a1',1.2)+
      fill(outline,p('grain'),0,ink,'opacity=".32"')+
      line('M205 253L253 266L294 267M310 269h101M470 266h69M655 268h42','#c2e2d2',.96,'opacity=".65"')
    return bridge(id)+cabin+side
  }
  function wind(mark){
    if(mark==='swallow')return group('data-trim="swallow"',
      line('M451 55V91','#5a4331',3)+
      fill('M454 55C498 29 534 74 595 47L561 84L592 102C526 121 511 70 454 93Z','#d44932',2)+
      fill('M455 64C501 38 538 87 577 65L564 79C515 88 501 54 455 75Z','#ffc96b',.8)+
      line('M458 89C499 68 539 113 583 100','#ffe8b7',2.1)+
      dot(488,65,10,'#f8d58d',1)+dot(488,65,5,'#205867',1)+
      line('M519 57l-5 30M523 58l-5 31','#993226',1.4))
    if(mark==='flags'){
      const colors=['#d85339','#f5b74c','#389292','#e35438','#efba4e','#40729b','#e66c3f']
      return group('data-trim="flags"',line('M452 57Q580 161 694 158','#503929',2.8)+
        each(7,i=>{
          const u=(i+.23)/7,x=n(452+256*u-14*u*u),y=n(57+208*u-107*u*u)
          const slope=n(Math.atan2(208-214*u,256-28*u)*180/Math.PI)
          return group('transform="translate('+x+' '+y+') rotate('+slope+')"',
            group('data-pennant="'+i+'"',
              fill('M2 1L30 0L18 35Z',colors[i],1.8)+
              line('M4 5L28 4M6 10L26 9','#ffedbc',2)+line('M7 13L17 31',ink,1)))
        }))
    }
    if(mark!=='fish')return ''
    const scale=(x,y,color)=>move(x,y,1,fill('M-6 -5Q7 0 -6 5Q-3 0 -6 -5Z',color,.85,'#983738'))
    const tail=group('data-windsock-tail=""',
      fill('M102 18C116 9 137 9 151 -5C153 10 144 22 133 26C143 27 147 35 155 43Q122 43 103 30Z','#cd4737',2)+
      line('M112 23Q138 18 145 8M114 27Q143 32 148 39','#ffce73',3))
    return group('data-trim="fish" transform="translate(470 37)"',
      line('M-18 22L4 3M-18 22L5 45','#644b3c',1.5)+tail+
      fill('M44 5L65 -6Q72 1 87 10L76 15Z','#c34337',1.7)+
      fill('M2 3C39 -5 76 15 111 14L111 33C63 36 36 54 3 45Q-4 22 2 3Z','#ec5438',2.2)+
      fill('M6 28C42 39 79 29 111 26V34C65 37 34 54 3 44Z','#ffd483',1.1)+
      line('M8 3Q3 21 8 45','#fff1c8',5)+line('M15 6Q51 5 93 17','#ffbf6a',2)+
      dot(26,20,11.8,'#fff2c2',1.9)+dot(24,20,7.2,'#193946')+dot(21,17,2.8,'#fff8dc')+
      line('M40 6Q51 30 36 44','#913635',1.5)+
      each(9,i=>scale(53+Math.floor(i/2)*11,15+(i%2)*11+(i%3)*1.5,i%3?'#ffe5a2':'#f59845'))+
      fill('M45 31Q57 31 70 44Q48 47 45 31Z','#206b77',1.1)+
      line('M47 34L64 43','#9be1c7',1.8))
  }
  function ripples(){
    return group('data-waterline=""',
      fill('M211 305L696 298L759 312L690 319L348 323L192 315L243 310Z','#234956',0,ink,'opacity=".62"')+
      each(86,i=>{
        const x=205+Math.abs(n(Math.cos(i*2.239)*22252)%514)
        const y=310+Math.abs(n(Math.sin(i*1.392)*10324)%24)
        const d=6+(i*23)%42
        const tint=['#fffde3','#8fc9c3','#c88153','#385871','#faf6da','#30586b'][i%6]
        const wiggle=n(Math.cos(i)*2)
        return line('M'+n(x)+' '+n(y)+'q'+n(d/4)+' '+wiggle+' '+n(d/2)+' 0t'+n(d/2)+' 0',tint,n(.8+(i%4)*.57),'opacity="'+(i%3?.82:.5)+'"')
      })+line('M173 308l45 1 24 -2 18 3 54 -2 54 3 45 -2M704 310l26 -1 15 2 56 -3','#fff9dc',2.6))
  }
  function foam(){
    return each(3,j=>group('data-tide="'+j+'"',each(19,i=>{
      const x=124+(i*137+j*71)%694,y=230+(i*49+j*21)%98
      return line('M'+x+' '+y+'q6 -2 12 0l'+(6+(i*13)%34)+' -1','#fcffed',1.2+i%3,'opacity="'+(i%2?.76:.56)+'"')
    })))
  }
  function gull(scale){
    return group('data-gull=""',
      move(0,0,scale,fill('M-7 1L0 -1L5 1L0 3Z','#fffce7',1)+
        fill('M1 1Q-12 -11 -22 -4Q-14 -4 1 3Z','#fffcec',1,ink,'data-wing="l"')+
        fill('M0 2Q9 -13 22 -8L16 -7Q10 -6 0 4Z','#fff8dd',1,ink,'data-wing="r"')))
  }
  function boat(mark){
    const id='ferry-'+(++next)+'-'
    return paint(id)+group('class="paperFerry"',hull(id)+wind(mark))+
      ripples()+line('M237 255Q125 374 89 312M709 269Q862 369 848 312','#694738',3)+
      line('M236 255Q124 371 89 311M708 269Q859 368 847 312','#f5cf92',1.5)
  }
  // A full-bleed edit deliberately omits the mast. The alternative shot
  // includes the whole page, with titles on the timber below the boat.
  function art(mark,variant='page',light='day'){
    const film=variant!=='page'
    const original=variant==='original'
    const tight=variant==='tight'
    const weather=['rain','dusk','night'].includes(light)?light:'day'
    if(!['tight','page','original','wide'].includes(variant))throw Error('放映画幅无效')
    const bg=sheet=>'<image width="960" height="512" preserveAspectRatio="xMidYMid slice" href="scene-'+sheet+'.png"/>'
    const pier=film?bg('wharf')+foam():''
    const paper=original?'':group('class="paperWash"',bg('sketch')+foam()+boat(tight?'plain':mark))
    const shower=weather==='rain'?group('class="paperDrops"',each(51,i=>{
      const x=(i*197+53)%942,y=(i*61+21)%507
      return dot(x,y,n(2+(i%5)*1.4),'#c2e4e1',.9,'#70929c')
    })):''
    return '<svg viewBox="'+(tight?'155 170 650 346.67':'0 0 960 512')+'" class="ferryPrint" '+
      'aria-hidden="true" data-light="'+weather+'" data-cut="'+variant+'" stroke-linecap="round" stroke-linejoin="round">'+
      '<g class="paperLight">'+pier+paper+shower+
      (film&&!tight?move(604,94,1,gull(.92))+move(657,80,1,gull(.61)):'')+'</g></svg>'
  }
  // In miniature the page is physically present between the two hands.
  // There are no remote image URLs or SVG filters on a crowd member.
  function card(mark){
    if(mark==='binder')return group('data-closed-folio=""',
      fill('M-17 -10H17V11H-17Z','#ffe2ab',.85)+fill('M-17 -11H17V9H-17Z','#466663',.85)+
      line('M-14 -11V9','#dba557',1.2)+line('M-10 -7H13V5H-10Z','#edcf93',.55)+
      dot(1.5,-1,2.1,'#daa357')+line('M-4 -1H7M1.5 -6V4','#ffe7b6',.7))
    const color=mark==='fish'?'#d64728':mark==='swallow'?'#bf3331':'#e09829'
    const boat=fill('M-12 2L13 2L10 6H-9Z','#2e6379',.65)+
      fill('M-8 2V-2H8V2Z','#f9e1b7',.65)+line('M-2 -2V-9','#653e28',.86)
    const flag=mark==='plain'?'':mark==='fish'?fill('M-2 -8Q2 -9 6 -7L9 -8L8 -6L9 -4L5 -5Q0 -4 -2 -5Z',color,.44):
      mark==='flags'?each(4,i=>fill('M'+(-2+i*2.8)+' '+(-8+i)+'h2.8l-1 3Z',[color,'#178396','#b73317'][i%3],.32)):
      fill('M-2 -8H7L4 -6L7 -4H-2Z',color,.48)
    return '<g data-sketch-card="">'+fill('M-17 -11H17V11H-17Z','#ffefcd',1)+
      fill('M-15 0L-10 -4L-6 1L8 0L15 -3V7H-15Z','#78c8ca',0)+boat+flag+
      line('M-14 8H1M6 8H13','#b98454',.8)+'</g>'
  }
  function reading(art,rig,mark){
    const {layer,hand}=rig(art,19)
    const turn=[[0,48,88],[3,48,88],[5.6,49,84],[8,49,84],[12,49,84],[14.5,49,84],[17,48,88],[19,48,88]]
    const paper=layer('folio',card(mark),turn.map(([t,x,y])=>[t,'translate('+x+'px,'+y+'px)']))
    const a=hand(true,turn.map(([t,x,y])=>[t,x-15,y+4,-4]),'','steady')
    const b=hand(false,mark==='binder'?turn.map(([t,x,y])=>[t,x+15,y+4]):[[0,63,92],[3,63,92],[5.6,64,88],[6.4,67,84,20],[7.2,61,76,12],
      [8.4,50,77,8],[9.5,54,77,7],[10.7,61,78,11],[12,65,84,17],[12.9,64,88],
      [14.5,64,88],[17,63,92],[19,63,92]],'','pick')
    return '<g data-browsing="">'+a.arm+b.arm+paper+a.grip+b.grip+'</g>'
  }
  const api={art,card,reading,wind}
  if(typeof module==='object')module.exports=api
  else root.BayFerry=api
})(globalThis)
