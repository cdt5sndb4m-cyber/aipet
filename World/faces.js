(function(root){
  'use strict'
  const palettes={
    skin:['#ffdab5','#efaf82','#c88259','#90523d','#603d35'],
    color:['#383044','#815339','#ce7859','#ecbd64','#496b72','#937abb'],
    coat:['#d96140','#338778','#5365aa','#a45584']
  }
  const options={shape:['圆脸','鹅蛋脸','小尖脸'],hair:['碎短发','齐肩发','双丸子','卷发'],
    eye:['杏眼','笑眼','圆眼'],brow:['平眉','弯眉','挑眉'],mouth:['微笑','抿嘴','开怀'],extra:['无','圆眼镜','雀斑','星星发夹']}
  const defaults={shape:0,hair:0,skin:0,color:0,eye:0,brow:0,mouth:0,extra:0,gap:3,height:3}
  const limits=Object.fromEntries(Object.keys(defaults).map(k=>[k,(options[k]||palettes[k])?.length||7]))
  const validName=name=>typeof name==='string'&&/^[\p{L}\p{N}·]{1,10}$/u.test(name)
  function validate(value){
    if(!value||typeof value!=='object'||Object.keys(value).length!==Object.keys(limits).length)throw Error('请完整设置角色外观')
    const look={}
    for(const [key,count] of Object.entries(limits)){
      const v=value[key]
      if(!Number.isInteger(v)||v<0||v>=count)throw Error('角色外观无效')
      look[key]=v
    }
    return look
  }
  function draw(player,portrait=false,rig=null){
    const f=validate(player.look),skin=palettes.skin[f.skin],coat=palettes.coat[player.coat],hair=palettes.color[f.color]
    if(!coat)throw Error('外套无效')
    const ink='#302933',paper='#fff1d5',blush='#ed7765'
    const path=(d,c,more='')=>`<path d="${d}" fill="${c}" ${more}/>`
    const dot=(x,y,rx,c,ry=rx)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`
    const line=(d,c=ink,w=2)=>path(d,'none',`stroke="${c}" stroke-width="${w}" stroke-linecap="round"`)
    const bangs=[
      'M18 43Q12 9 48 8Q87 5 82 48L71 32L62 35L55 23L41 34L42 26L28 36L27 30Z',
      'M16 55Q6 9 50 8Q91 7 84 58L74 41L71 28L63 33L45 33L44 25L40 33L28 33Z',
      'M14 47Q14 6 51 8Q87 8 86 46Q67 34 55 23Q44 36 14 47',
      'M16 50Q5 36 15 26Q10 14 30 13Q39 1 52 9Q70 2 77 17Q96 23 83 51L74 37Q62 38 59 30Q51 39 39 31Q28 38 25 34Z'
    ]
    const eyes=side=>{
      const x=50+side*(10+f.gap),y=41+f.height
      const brow=line([`M${x-5} ${y-8}h10`,`M${x-5} ${y-8}q5 -5 10 0`,`M${x-5*side} ${y-8}l${10*side} -3`][f.brow],hair)
      const eye=f.eye===1?line(`M${x-4} ${y+1}q4 -7 8 0`,ink,2.6):
        dot(x,y,f.eye===2?4.9:3.7,ink,5.5)+dot(x,y+2,2.7,'#985849',2.4)+
        dot(x,y,2.4,ink,3.5)+dot(x-1.2,y-2.2,1.55,'white')+dot(x+1.1,y+2.2,.78,'#ffdf9b')
      const spec=f.extra===1?`<circle cx="${x}" cy="${y}" r="9" fill="#fff" fill-opacity=".12" stroke="${ink}" stroke-width="1.7"/>`:
        f.extra===2?dot(x+side*3,y+7,1,hair)+dot(x+side*7,y+6,1,hair)+dot(x+side*5,y+9,1,hair):''
      return brow+eye+spec
    }
    const hairBack=`${f.hair===2?dot(20,19,14,hair)+dot(80,19,14,hair):''}
      ${f.hair===1?path('M15 38Q12 8 49 9Q87 8 85 39L89 79Q50 91 11 79Z',hair):dot(50,38,35,hair,31)}`
    const torso=`${path('M38 62Q50 59 62 62L72 99Q50 105 28 99Z',coat)}
      ${path('M35 75L33 95Q47 101 70 93L72 99Q50 105 28 99Z','#16143349')}
      ${path('M34 65L50 83L66 65',paper)+path('M40 67L50 76L60 67','#ed975d')}
      ${line('M34 71L63 92','#6d3933',4)+line('M34 71L63 92','#df9565',1)}
      ${path('M52 84H73V100H52Z','#944b36')+path('M53 86H72V98H53Z','#f2b951')+path('M52 85L62 92L73 85Z','#ffda84')+dot(62,91,1.5,'#955642')}`
    const head=`${dot(20,46,6,skin,7)+dot(80,46,6,skin,7)}
      ${path('M20 39Q20 14 50 14Q80 14 80 39'+['Q82 68 50 68Q18 68 20 39','Q78 70 50 72Q22 70 20 39','Q79 62 50 72Q21 62 20 39'][f.shape],skin)}
      <g opacity=".38">${dot(29,52,6,blush,3)+dot(71,52,6,blush,3)}</g>
      <g class="bay-eyes">${eyes(-1)+eyes(1)}</g>
      ${f.extra===1?line(`M${49-f.gap} ${41+f.height}q${1+f.gap} -3 ${2+2*f.gap} 0`):''}
      ${line('M49 49l-1 2h3','#b87659',1.3)}
      ${[line('M45 56q5 5 10 0'),line('M46 57h8'),path('M43 55H57Q50 68 43 55','#ab4646')][f.mouth]}
      <g transform="translate(0 2)" opacity=".18">${path(bangs[f.hair],ink)}</g>
      ${path(bangs[f.hair],hair)}
      <g opacity=".22">${line('M26 23Q34 14 45 14',paper,3)+line('M50 14L54 14',paper,3)+line('M65 17Q74 21 77 29',paper,2)}</g>
      ${f.hair===2?'<g opacity=".29">'+line('M11 18Q12 10 20 10',paper,2.5)+line('M78 10Q87 9 89 17',paper,2.5)+'</g>'+line('M19 27L25 21','#f4aa5c',2.4)+line('M81 27L75 21','#f4aa5c',2.4):''}
      ${f.extra===3?path('M76 18L78 24L85 25L80 29L81 36L76 32L70 36L72 29L66 25L73 24Z','#ffdc75'):''}`
    const body=rig?rig({skin,coat,ink,paper,dot,line,path,hairBack,torso,head}):
      hairBack+`${line('M40 94v18h-5M60 94v18h5','#263b49',12)}
      ${line('M36 74L24 90M64 74L76 90',coat,12)+dot(23,92,5,skin)+dot(77,92,5,skin)}`+torso+head
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${portrait?'0 0 100 92':'0 0 100 122'}" aria-hidden="true">
      ${dot(50,117,26,'#233d502b',4)}
      ${body}
    </svg>`
  }
  const api={draw,validName,validate,palettes,options,defaults,limits}
  if(typeof module==='object')module.exports=api
  else root.BayFaces=api
})(globalThis)
