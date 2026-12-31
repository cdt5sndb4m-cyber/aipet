// Two layers per sketch. The second layer exists only after a real practice.
// All coordinates are in the 100 × 72 paper square, independent of character pose.
(function(root){
  'use strict'
  const paper='#fff9de',sea='#83c9c5',red='#ee8365',blue='#76a6d1',sun='#ffcf64',ink='#354e5b'
  const path=(d,c='none')=>'<path d="'+d+'" fill="'+c+'"/>'
  const dot=(x,y,r,c=paper)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
  const shift=(x,y,body,k=1)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+body+'</g>'
  const star=(x,y,k=1)=>shift(x,y,path('M0-10L3-3 10-2 5 3 6 10 0 6-7 9-5 2-10-3-3-4Z',sun),k)
  const wave=path('M9 59q7-5 14 0t14 0t14 0t14 0t14 0t13 0')
  const boat=path('M-17 0H18L11 9H-9Z',red)+path('M0 0V-25L15-4H0M-4-18V-4H-15Z',paper)
  const cloud=path('M34 48C13 45 15 26 32 26C37 8 62 10 64 28C85 25 89 49 68 49Z',paper)
  const moon=path('M46 11C18 21 37 58 62 36C44 41 37 25 46 11Z',sun)
  const hill=path('M7 60Q32 51 44 33T93 19L92 61Z',sea)+path('M17 61Q40 53 49 38T88 22',paper)
  const fan=path('M49 62L7 24Q49-12 93 24Z',sun)+path('M42 56L7 24Q49-12 93 24L58 56Q50 48 42 56Z',paper)+
    path('M49 62L17 17M49 62L34 10M49 62V6M49 62L65 10M49 62L82 17')+dot(49,59,3,red)
  const grid=path('M21 8H78V64H22ZM40 8V64M59 8V64M21 27H78M21 46H78',paper)+
    path('M28 16l4-3v10M47 36q3-7 7-3q2 3-7 9h8M67 14h6l-5 5q8-1 3 4h-5M29 52l-3 6h9m-3-5v8M68 51l4 1-5 8')
  const pictures={
    shen:[
      [path('M38 53v7q11 4 23 0v-7',sun)+path('M17 32Q19 58 50 57T83 32Z',sea)+
        path('M17 32C18 22 82 20 83 32C81 42 18 43 17 32Z',sun)+path('M25 45q7 6 15 6')+dot(42,33,2)+dot(56,30,2,red),
       path('M40 23C24 13 48 14 39 6M59 24C44 14 71 13 57 4')+star(71,13,.45)],
      [path('M65 37L17 58Q7 62 8 54L61 29C54 16 84 5 91 17C101 35 74 44 65 37Z',blue)+
        path('M59 29C57 14 83 8 89 17C95 32 72 42 59 29Z',paper)+path('M14 55l18-8'),
       path('M66 26q6-12 15-5l5-4v9l-5-2q-9 8-15 2Z',red)+path('M70 23q2-3 4-1M67 26l4-1')+star(51,16,.5)]
    ],
    gpt:[
      [path('M15 31a35 28 0 0 0 70 0h-13a22 16 0 0 1-44 0Z',red)+path('M21 33Q29 72 79 44M21 40l8-3M35 57l5-10M65 57l-5-10')+dot(21,30,4,sun),
       path('M79 33V6L55 11 79 19',sun)+path('M72 9v7M65 10v4')+star(45,18,.65)],
      [path('M8 62C94 51 8 27 71 8L75 12C33 26 99 51 38 65Z',sun)+path('M25 31l-6-6m6 6l1-10M83 49l5-7'),
       path('M49 32h38v9H49zM49 22h38v7H49zM54 41v7m28-7v7M56 22v10m24-10v10',red)]
    ],
    yuanbao:[
      [wave+shift(35,43,boat),dot(75,21,5,sun)+path('M75 27v24M65 31h20M60 40q15 21 30 0M60 45v-6h6M90 45v-6h-6')],
      [wave+shift(28,42,boat),shift(67,41,boat)+star(48,22,.55)]
    ],
    wenxin:[
      [path('M17 54Q49 66 83 54Q48 50 17 54Z',paper)+path('M69 32q24-6 11 9l-14 6M26 29Q27 56 48 56T71 29Z',paper)+
        path('M26 29C24 17 71 15 71 29Q48 39 26 29Z',sun)+path('M34 42q3 5 9 6'),
       path('M48 5q-9 14 0 14t0-14Z',sea)+path('M39 28q8-6 18-1q-6 6-18 1Z')],
      [path('M50 20v36c0 13-14 11-11 2')+path('M9 44Q51-9 91 44Q80 36 65 44Q50 37 35 44Q24 36 9 44Z',red)+path('M35 44Q38 32 50 20Q63 28 65 44'),
       path('M50 3q-9 13 0 13t0-13Z',blue)+path('M49 21L29 36M50 21l21 15M37 15l-6-4M61 15l6-5')]
    ],
    gemini:[
      [cloud+path('M12 26V12H25M77 12h12v13M12 46v13h13M76 59h13V46'),
       path('M26 28L28 10 40 20M53 19L66 8 65 29',sun)+path('M36 32q3-5 6 0M53 32q3-5 6 0M43 38q3 5 5 0q2 5 5 0M26 37l7 1M61 38l8-2')],
      [shift(-5,7,cloud,.94),path('M57 50C110 61 89 9 76 26C70 35 83 35 82 28C96 33 78 49 60 43Z',red)+star(77,19,.88)]
    ],
    claude:[
      [path('M13 50Q56-3 86 56L81 61Q46 30 13 57Z',paper)+
        path('M50 54Q24 27 48 9Q74 26 50 54Z',sun)+path('M51 35l-1 26'),
       path('M36 42a14 14 0 0 1 28 0Z',red)+path('M30 41h-4M34 32l-5-4M50 21v-5M65 32l5-5M69 41h6')],
      [path('M10 16H90V29q-10 6 0 12V55H10V41q10-6 0-12Z',sun)+path('M29 17v5m0 5v6m0 5v6m0 5v5M18 26h5M18 46h5'),
       path('M38 43V25H73L78 42Z',sea)+path('M42 29h9v8h-9zM55 29h9v8h-9zM68 29h5l3 8h-8Z',paper)+dot(46,44,4)+dot(69,44,4)]
    ],
    qwen:[
      [fan,path('M14 25l24 6-9 6Z',sea)+path('M23 26L21 13 36 28Z',red)],
      [fan,shift(42,7,moon,.54)+star(81,20,.38)]
    ],
    grok:[
      [hill,path('M79 13Q59 3 38 29L31 21 24 43 49 40 42 34Q56 13 79 13Z',red)],
      [hill,path('M71 24V32Q64 36 65 40V59H88V40Q88 36 82 32V24Z',paper)+path('M65 42H88V54H65Z',blue)+path('M70 19L81 17 82 21 71 23Z',red)+path('M70 49l5-3 4 4 4-2')]
    ],
    kimi:[
      [path('M26 10H74V59H26Z',blue)+path('M20 59H80V64H20Z',paper)+path('M50 10V59M26 33H74')+star(36,21,.43),
       path('M50 34H73V58H50Z',sun)+path('M55 49l4-9h5l4 9ZM62 49v6m-5 0h10',red)],
      [cloud+path('M36 32q4 3 7-1M53 31q4 4 7 0'),path('M14 44Q38 37 57 42T83 41L90 58Q43 66 12 57Z',blue)+star(71,50,.8)]
    ],
    glm:[
      [grid,path('M43 53C46 43 61 48 58 57S39 64 42 54L48 48', 'none')+path('M47 56l4 3 4-7',red)],
      [grid,path('M14 30Q33 26 40 39C52 57 77 39 87 60Q30 79 14 30Z',paper)+path('M15 30q6 18 22 24l-3-8 8-1Q32 27 15 30Z',sun)]
    ],
    doubao:[
      [path('M15 10H85V62H15ZM20 20H80V52H20Z',blue)+path('M22 15h6m8 0h6m8 0h6m8 0h6M22 57h6m8 0h6m8 0h6m8 0h6'),
       path('M20 30Q44 14 47 47Q37 35 20 41ZM80 35Q64 19 53 48Q68 36 80 45Z','#b39bdd')+dot(25,34,4,red)+dot(75,38,4,red)],
      [path('M20 43H80V51H20ZM26 51L22 63H28L34 51M71 51L77 63H71L64 51',sun),
       path('M33 17H68V43H33ZM45 9l6 8 6-9','#b39bdd')+path('M38 21H63V39H38Z',paper)+path('M43 27h1M56 27h1M45 32q6 7 11 0')+star(80,18,.62)]
    ]
  }
  function sketch(id,pick,done){
    const [first,extra]=pictures[id][pick]
    return '<svg class="marginSketch" aria-hidden="true" viewBox="0 0 100 72" fill="none" stroke="'+ink+'" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">'+
      first+(done?'<g class="marginExtra">'+extra+'</g>':'')+'</svg>'
  }
  if(typeof module==='object')module.exports=sketch
  else root.BayMarginArt=sketch
})(globalThis)
