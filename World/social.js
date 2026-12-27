(function(root){
  'use strict'
  const hands=['石头','剪刀','布']
  const result=(a,b)=>a===b?0:(a+1)%3===b?1:-1
  // 本地居民只读自己的需求、经历和眼前的人。旧版本的往事不追加新事件。
  function social(E,catalog){
    function play(s,a,b){
      const previous=a.memory.slice().reverse().find(e=>e.kind==='play'&&e.who.includes(b.id))
      const random=E.roll(s,'hand/'+a.id+'/'+b.id+'/'+s.now,3)
      if(!previous||!E.roll(s,'respond/'+a.id+'/'+s.now,2))return random
      const seen=previous.hands[previous.who.indexOf(b.id)]
      return (seen+2)%3
    }
    function exchange(s,a,b,source){
      const x=s.roster[a.id],y=s.roster[b.id],where=catalog.places[a.place].name
      const free=p=>['rest','eat','practice'].includes(p.mode)&&p.next-s.now>=3&&E.needs(s,p).energy>=20
      const recent=a.memory.slice(0,-1).reverse().find(e=>e.kind==='play'&&e.who.includes(b.id))
      const game=free(a)&&free(b)&&(!recent||s.now-recent.time>720)
      const first=recent?'上回在'+catalog.places[recent.place].name+'那局还记得吗？':
        a.mode==='eat'?'刚坐下来，正好碰到你。':'今天抽空在忙「'+x.goal+'」。'
      const lines=[first,b.mode==='wait'?'我在等人，只能聊一会儿。':b.mode==='eat'?'正好我也来吃点东西。':'我最近在忙「'+y.goal+'」。']
      const details={source:source.id,place:a.place,lines}
      let summary=x.name+'和'+y.name+'在'+where+'聊了几句'
      if(game){
        const left=play(s,a,b),right=play(s,b,a),outcome=result(left,right)
        const winner=outcome>0?a.id:outcome<0?b.id:null
        Object.assign(details,{hands:[left,right],winner})
        lines.push(recent?'要再来一局猜拳吗？':'休息一下？来猜拳吧。','好啊，一起出！')
        summary=x.name+'出了'+hands[left]+'，'+y.name+'出了'+hands[right]+'，'+(winner?s.roster[winner].name+'赢了':'打成平手')
      }
      E.log(s,game?'play':'talk',[a.id,b.id],summary,details)
    }
    return {exchange,hands,result}
  }
  if(typeof module==='object')module.exports=Object.assign(social,{hands,result})
  else root.createBaySocial=social
})(globalThis)
