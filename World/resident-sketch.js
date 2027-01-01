// 近况页与现场纸样用同一张底稿。两层笔迹由已选的动作编号决定。
(function(root){
  'use strict'
  const path=(d,fill='none',width=2.4)=>'<path d="'+d+'" stroke-width="'+width+'" fill="'+fill+'"/>'
  const paper='#fff7dc',gold='#f5bd64',sea='#94d6ce',rose='#f9ac8e'
  const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke-width="2" fill="'+c+'"/>'
  const sketch=(base,left,right)=>[base,path(left,'none',3.5),path(right,'none',3.5)]
  root.BayResidentSketch={
    claude:sketch(path('M9 15q23-9 41 5 21-14 41-5v43q-22-6-41 4-19-10-41-4Z',paper)+
      path('M50 20v42M16 24q13-4 26 2M57 26q12-6 26-2M16 32q13-4 26 2M57 34q12-6 26-2')+
      path('M69 13v21l6-6 5 3V11Z',rose),'M18 43h5l4-7 5 13 4-7h6','M23 43q20 13 53 0m-5-2 7 1-4 6'),
    qwen:sketch(path('M6 33Q48-16 94 32L50 64Z',paper)+path('M6 33Q48-16 94 32l-6 5Q50-1 12 37Z',rose)+
      path('M19 38l31 26 30-26M34 37l16 27 14-27M49 40l1 24')+circle(50,63,3,gold),
      'M29 32l9 6h15l9-6H29M45 31V20l-9 9','M45 22h15M49 28h11M56 34h7M70 31v6h5v-6Z'),
    gpt:sketch(path('M26 13h49a23 23 0 0 1 0 46H26a23 23 0 0 1 0-46Z',sea)+
      path('M26 24h49a12 12 0 0 1 0 24H26a12 12 0 0 1 0-24Z',paper)+path('M24 13v11m6-11v11m6-11v11'),
      'M49 45V19l17 6-17 7','M21 36h14l5-7 7 15 7-15 5 7h16'),
    shen:sketch(path('M41 66v-6h18v6Z',sea)+path('M13 34q4 29 37 28 32 1 38-28Z',paper)+
      path('M13 34q36-19 75 0-37 17-75 0Z',gold)+path('M37 20q-8-6 0-13M50 17q-7-8 1-13M63 20q-5-6 2-13'),
      'M39 47q10 15 22 0ZM46 56h8','M24 34l6 3 9-9M45 34l6 3 9-9M65 34l5 2 6-5'),
    grok:sketch(path('M11 58 40 18l12 14 9-13 28 39Z',sea)+path('M29 33l11-15 12 14 9-13 9 13-11-3-7 9-10-9Z',paper)+
      path('M61 19V4l19 5-19 5',rose),'M27 52l39-11-8 8m8-8-10-4','M24 51l18-12 9 10 17-9'),
    gemini:sketch(path('M10 25h21l7-11h21l9 11h22v39H10Z',gold)+
      path('M10 33h80v23H10Z',paper)+circle(50,44,18,paper)+circle(50,44,13,sea)+circle(78,29,3,rose),
      'M13 19q-5-8 7-8 6-14 16-3 10-2 9 6','M40 44h19M50 36v16M70 40h13m-8 4h8'),
    glm:sketch(path('M20 8h60v57H20Z',paper)+path('M40 8v57M60 8v57M20 27h60M20 46h60')+
      path('M27 13h6l-5 8M68 50v9M67 14h7l-7 8h7M26 51h7l-7 8',sea),
      'M50 29a8 8 0 1 0 .1 0','M45 32v9M51 32h6l-6 9h6'),
    doubao:sketch(path('M16 19h68v43H16Z',sea)+path('M16 19 81 4l3 11-65 14Z',paper)+
      path('M28 16l9 9M45 12l9 9M63 8l9 9M26 34h48M26 55h48'),
      'M26 45q6-9 12 0t12 0 12 0 12 0','M44 40v10M55 40v10'),
    chengxi:sketch(path('M8 58h82l-8-20-15-12-8 4-11-11-17 7-4 9-10 4Z',gold)+
      path('M9 58q6-6 13 0t14 0 14 0 14 0 14 0 14 0v7H8Z',sea)+path('M32 31l9-3 4-4'),
      'M52 35a9 9 0 1 0 .1 0M32 14l14 14','M18 44q28-6 60-2M22 50q30-6 58-1'),
    wandeng:sketch(path('M33 65h34l-7-38H40Z',paper)+path('M39 32l22 7 2 10-27-8Z',rose)+
      path('M37 28h26V16H37Z',gold)+path('M33 16 50 5l17 11Z',rose)+path('M33 28h34M10 65h80'),
      'M71 22l8-4 6 4-6 4ZM50 55v9','M73 22h4m6 0h8M27 22h-4m-6 0H9'),
    qianqian:sketch(path('M9 24 30 11l21 12 20-12 20 13v37L71 49 51 61 30 49 9 61Z',rose)+
      path('M30 11v38M51 23v38M71 11v38M9 32l21-13 21 12 20-12 20 13'),
      'M38 46h24q-5-3-5-8t-7-6q-7 0-7 6t-5 8M49 50h2','M61 28v6m0 4v5m0 4v7'),
    wenwen:sketch(path('m19 26 57-15 6 20-58 8Z',sea)+path('M75 10l9-2 6 24-9 2ZM12 27l9-2 5 15-9 2Z',gold)+
      path('M53 36 36 64M53 36l15 28M53 36v27M21 54h9v-7h11'),
      'M13 54h15M20 49v10','M9 61q5-5 10 0t10 0M73 53q5-5 10 0t10 0')
  }
})(globalThis)
