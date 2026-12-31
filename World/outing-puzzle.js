// 记录只含照片与难度、发牌编号和实际交换的位置。初始棋盘和每一步都可以离线重算。
(function(root){
  'use strict'
  // 照片顺序和发牌规则参与旧局重放，后续新增照片时保留已有编号。
  const keys=Object.freeze(['moon','thread','tide','shell','pace','ink','soup','cloud','bell','crust','clock'])
  const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  const limit=128
  const size=level=>level==='easy'?1:2
  // 6 片无归位的排列只有 265 种。按字典序列一次，避免随机抽取造成重复。
  const easyDeals=[]
  function collect(tiles){
    if(tiles.length===6){easyDeals.push(tiles);return}
    for(let i=0;i<6;i++)if(i!==tiles.length&&!tiles.includes(i))collect([...tiles,i])
  }
  collect([])
  function board(info,tiles,moves){
    const correct=tiles.reduce((n,p,i)=>n+(p===i),0)
    const steps=(moves.length-2)/size(info.level)
    // 还剩 k 片时至多需要 k-1 次交换。即使一直乱换，也始终留够完成这局的步数。
    const guided=limit-steps===tiles.length-correct-1
    return {...info,tiles,moves,steps,correct,guided,done:correct===tiles.length}
  }
  function start(key,level,deal=0){
    const which=keys.indexOf(key)
    if(which<0||!['easy','challenge'].includes(level)||!Number.isInteger(deal)||deal<0||deal>=letters.length)return null
    const easy=level==='easy'
    const kind=which+(easy?0:16)
    const moves=letters[kind]+letters[deal]
    if(easy){
      // 83 与 265 互质，且步长跨过同一首片的 53 种排列。
      const index=(which*23+deal*83)%easyDeals.length
      return board({key,level,deal,cols:3,rows:2},easyDeals[index].slice(),moves)
    }
    const cols=6,rows=4,n=cols*rows
    // 第一格每次重新打散都会变化。其余格子洗好后，将留在原位的照片再对换一次。
    let seed=(kind+1)*65537+deal*257
    const tiles=Array.from({length:n},(_,i)=>i)
    function exchange(a,b){const t=tiles[a];tiles[a]=tiles[b];tiles[b]=t}
    exchange(0,1+(kind+deal)%(n-1))
    for(let i=n-1;i>1;i--){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      exchange(i,1+Math.floor(seed/4294967296*i))
    }
    for(let i=1;i<n;i++)if(tiles[i]===i)exchange(i,i===n-1?1:i+1)
    return board({key,level,deal,cols,rows},tiles,moves)
  }
  const loose=(g,i)=>Number.isInteger(i)&&i>=0&&i<g.tiles.length&&g.tiles[i]!==i
  function swap(g,a,b){
    if(!g||g.done||g.steps>=limit||a===b||!loose(g,a)||!loose(g,b))return null
    if(g.guided&&g.tiles[a]!==b&&g.tiles[b]!==a)return null
    // 小盘用一个字符表示一对位置，大盘每个位置一个字符。固定小号在前。
    const i=Math.min(a,b),j=Math.max(a,b)
    const code=g.level==='easy'?letters[i*6+j]:letters[i]+letters[j]
    const tiles=g.tiles.slice()
    tiles[a]=g.tiles[b]
    tiles[b]=g.tiles[a]
    return board(g,tiles,g.moves+code)
  }
  function hint(g,selected){
    if(!g||g.done)return null
    const i=loose(g,selected)?selected:g.tiles.findIndex((p,j)=>p!==j)
    return [i,g.tiles[i]]
  }
  function shuffle(g){
    return start(g.key,g.level,(g.deal+1)%letters.length)
  }
  function replay(key,level,moves){
    const stride=size(level)
    if(typeof moves!=='string'||moves.length<2||moves.length>2+limit*stride||(moves.length-2)%stride)return null
    let g=start(key,level,letters.indexOf(moves[1]))
    if(!g||moves[0]!==g.moves[0])return null
    for(let i=2;i<moves.length;i+=stride){
      const n=letters.indexOf(moves[i])
      const a=stride===1?Math.floor(n/6):n,b=stride===1?n%6:letters.indexOf(moves[i+1])
      if(a>=b)return null
      g=swap(g,a,b)
      if(!g)return null
    }
    return g
  }
  function undo(g){
    return !g||g.done||!g.steps?null:replay(g.key,g.level,g.moves.slice(0,-size(g.level)))
  }
  const verify=(key,level,moves)=>replay(key,level,moves)?.done===true
  const api={keys,limit,dealCount:letters.length,start,shuffle,swap,hint,undo,replay,verify}
  if(typeof module==='object')module.exports=api
  else root.BayOutingPuzzle=api
})(globalThis)
