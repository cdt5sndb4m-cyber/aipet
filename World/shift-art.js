// 工具跟随手腕，左右反转、缩放和动画节拍由公共人偶系统处理。
(function(root){
  'use strict'
  function tools(action,art,arm,hand){
    const {ink,paper,dot,line,path}=art
    const group=(name,html)=>'<g class="bay-'+name+'">'+html+'</g>'
    const trim=(d,c,w=1.3)=>path(d,c,'stroke="'+ink+'" stroke-width="'+w+'" stroke-linejoin="round"')
    const brass='#eea744',gold='#ffe792',teal='#246375',board='#b25c33'
    const star=(x,y,r,c)=>path('M'+Array.from({length:10},(_,j)=>{
      const a=Math.PI*j/5,b=j%2?r*.46:r
      return (x+b*Math.sin(a)).toFixed(2)+' '+(y-b*Math.cos(a)).toFixed(2)
    }).join('L')+'Z',c)
    if(action==='stamp'||action==='brush'){
      const sheet=trim('M19 78L65 79L73 97L21 97Z','#fff1cd')
      if(action==='stamp'){
        const stamp=trim('M60 80L65 76L63 68Q68 62 74 68L71 76L77 80V84H60Z','#c44438')+line('M62 81H75',brass,2.5)
        return arm(28,90)+sheet+line('M21 79L44 90L64 79',board,1.5)+hand(28,90)+dot(62,89,4,'#c13530')+
          group('postmark',arm(72,73)+stamp+hand(72,73))
      }
      return arm(26,91)+sheet+path('M28 93L39 82L47 89L53 85L62 94Z',teal)+dot(54,84,2,'#d33c37')+hand(26,91)+
        group('pencil',arm(70,76)+line('M60 86L86 57',board,4)+line('M59 87L65 80',gold,4)+
          path('M56 86L62 86Q61 93 51 95Z',ink)+hand(70,76))
    }
    if(action==='scope'){
      const scope=trim('M59 42L67 41L67 49L59 48Z',brass)+
        trim('M66 40L87 36L87 54L66 50Z',teal)+
        trim('M80 37L88 35V55L80 53Z',gold)+
        trim('M89 34Q98 34 98 45Q98 56 89 56Q83 53 83 45Q83 37 89 34Z',brass)+
        dot(91,45,5.3,ink,8.6)+dot(92,45,4.1,'#62bacb',7.4)+dot(92,42,2,'#ecffff',3)+
        line('M68 42L79 40M85 39L88 36',gold,1.5)+line('M70 49L79 50','#143e54',1.3)
      return arm(31,90)+trim('M20 78L40 75L44 97L23 100Z',paper)+line('M25 84L36 82M27 88L35 87',teal,1.1)+
        hand(29,91)+group('telescope',arm(76,54)+scope+hand(76,54))
    }
    if(action==='light'){
      const lamp=line('M73 78Q74 58 84 63Q92 64 91 78',ink,2.4)+
        group('wick',dot(82,92,18,'#ffbd3561')+dot(82,92,14,'#ffe672aa'))+
        trim('M69 80L82 74L95 80L94 101L82 107L70 101Z','#c26e30')+
        trim('M71 82L82 79L93 82L92 100L82 103L72 100Z','#613153')+
        path('M74 83L82 81L90 83L89 99L82 101L75 99Z',brass)+star(82,91,9.6,gold)+
        group('wick',star(82,91,7.3,'#fffdec'))+line('M70 81H94M72 101H92',gold,1.6)
      return arm(22,89)+hand(22,89)+arm(80,63)+group('lantern',lamp)+hand(80,63)
    }
    const plank=trim('M17 82L79 82L90 92L87 98H14L11 92Z',board)+path('M17 84H79L86 91H15Z','#efae62')+
      line('M14 93H88',gold,1.9)
    if(action==='knead'){
      const dough=trim('M27 88Q27 74 45 77Q52 72 59 76Q74 75 75 87Q63 94 27 88Z','#ffdea1')+
        line('M31 85Q35 77 46 80M50 78Q59 76 62 80',paper,2.3)
      return plank+group('dough',dough)+
        group('knead',arm(40,80)+arm(61,81)+hand(40,80)+hand(61,81))+
        group('flour',dot(22,86,1.1,paper)+dot(24,80,1.4,paper)+dot(74,81,1.1,paper)+dot(77,78,1.2,paper))
    }
    const bread=trim('M22 88Q18 76 31 74Q37 68 46 73Q52 67 61 72Q72 66 79 78Q83 87 72 90L27 91Z','#d8752e')+
      [29,42,55,68].map(x=>line('M'+x+' 77q8 -6 10 4l-8 4',gold,3.4)).join('')+
      line('M26 87Q55 92 74 87','#ac4c28',1.6)
    if(action==='oven'){
      const oven=trim('M15 70H85V98H15Z',teal)+trim('M19 74H72V94H19Z',ink)+
        group('wick',path('M22 78H70V92H22Z','#e58332'))+
        '<g transform="translate(15 32) scale(.62)">'+bread+'</g>'+
        dot(78,78,3,gold)+dot(78,87,3,brass)+line('M25 75H67',paper,2.2)
      return arm(17,85)+arm(83,85)+oven+hand(17,85)+hand(83,85)
    }
    return group('crate',arm(21,94)+arm(79,94)+plank+bread+hand(21,94)+hand(79,94)+
      group('steam',line('M40 70Q35 66 41 61M55 67Q50 64 55 59',paper,1.73)))
  }
  if(typeof module==='object')module.exports=tools
  else root.bayShiftArt=tools
})(globalThis)
