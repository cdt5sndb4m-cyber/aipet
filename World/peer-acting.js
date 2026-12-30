// The desk and the other person's hand stay in world space. Only the
// rib cage, neckline and shoulders follow a lean around (50,59). Head
// rotation is relative to the spine. Counter-rotate to keep the eyes level.
(function(root){
  'use strict'
  const rest=t=>[t,0,0,0]
  // [seconds, lean towards partner in degrees, downward travel, nod]
  // Look before reaching. The left book travels away from the viewer.
  // The other reaches towards us, so their bodies take weight differently.
  function review(q){
    const keys=q.side?[
      rest(0),[.49,.7,-.13,-.22],[1.04,.65,.04,.29],[2.96,2.9,.49,.21],
      [3.65,2.7,.39,-.1],[4.87,.92,.07,-.08],[5.74,1.69,.14,.43],
      [6.58,3.3,.24,.34],[7.71,1.5,.04,.11],[8.68,.43,-.14,-.11],
      [9.42,.37,.17,.74],[10.1,.14,.06,.45]
    ]:[
      rest(0),[.59,.11,.05,.15],[1.11,.28,.04,.58],[2.51,2.58,.22,.21],
      [3.21,3.38,.28,-.16],[4.27,1.54,.07,-.1],[4.72,.97,.15,.32],
      [5.1,1.16,.11,-.08],[6.32,2.56,.61,.37],[6.97,2.33,.53,.17],
      [8.39,.36,.07,.66],[9.48,.17,.12,.18],[10.14,.65,.17,.64]
    ]
    // Once the books are open, either person may make the first
    // suggestion. The listener takes a second look and nods near the end.
    for(const {start,end,mine} of q.remark.notes){
      const from=Math.max(10.23,start),t=k=>from+(end-from)*k
      if(mine){
        const aim=q.remark.left?-.56:1.48
        keys.push([t(.2),aim,.27,.51],[t(.46),aim*.8,.19,.35],
          [t(.75),.98,-.15,-.28],[t(.96),.68,.04,.16])
      }else keys.push([t(.24),.77,.06,.11],[t(.58),1.64,.15,.41],
        [t(.71),1.32,-.1,-.18],[t(.84),1.19,.14,.58],[t(.97),.45,-.03,-.11])
    }
    keys.push(rest(q.remark.seconds))
    return keys
  }
  function beats(q){
    if(q.kind==='identify'||q.kind==='inscribe'||q.kind==='kettle'||q.kind==='teafriend'||q.kind==='seawall')return q.keys
    if(q.kind==='review')return review(q)
    if(q.kind==='steps')return q.side?[
      rest(0),[1,.24,-.1,-.09],[2.24,.82,.12,.12],[3.82,1.55,.17,.43],
      [4.54,.87,.04,.12],[5.18,.42,-.21,-.32],[5.87,.84,.02,.07],
      [7.22,.47,0,-.06],[8.55,1.01,.09,.12],[10.37,2.54,.33,.6],
      [11.68,2.52,.21,.44],[12.13,1.22,-.19,-.26],[12.56,.91,.07,.35],
      [12.92,.47,-.09,-.09],[14.25,.94,.15,.32],rest(17)
    ]:[
      rest(0),[.76,.81,-.1,-.12],[1.68,1.53,.02,.07],[2.96,2.46,.23,.47],
      [4.15,1.5,.16,-.05],[5.15,.59,-.04,-.17],[6.48,.67,.13,.28],
      [7.54,1.77,.21,.13],[8.02,1.68,.04,-.12],[9.77,2.57,.21,.51],
      [10.45,2.6,.16,.17],[11.49,2.43,.13,.5],[12.35,1.47,.03,-.12],
      [13.05,.95,-.09,-.1],[14.19,.22,.16,.26],rest(17)
    ]
    if(q.kind==='play'){
      const k=q.first?1:.74
      return [rest(0),[.46,.56,-.14,-.23],[.82,1.3*k,.16,.33],
        [1.16,.49,-.11,-.26],[1.5,1.41*k,.18,.45],[1.82,.47,-.23,-.3],
        [2.03,.34,-.26,-.12],[2.4,2.12*k,.27,.45],[2.71,1.99*k,.23,.26],
        ...(q.tie?[[3.35,1.52,.1,-.08],[4.4,.3,.22,.48],[5.11,.68,.02,.07]]:
          q.won?[[3.12,.34,-.25,-.17],[3.67,.61,-.11,.1],[4.73,.82,.1,.34]]:
            [[3.52,2.15,.24,.51],[4.4,1.14,.04,.17],[5.12,.41,.22,.64]]),
        [6.25,.87,.09,.07],[7.44,.33,-.07,-.15],[8.56,.9,.1,q.won?-.1:.33],rest(10)]
    }
    const t=Math.max(0,q.speakAt-.92)
    return [rest(0),...(t?[[t*.33,.86,.08,.28],[t*.6,.38,-.07,-.1],[t,.48,.09,.31]]:[]),
      [t+.69,.56,-.12,-.21],[t+1.34,1.72,.13,.34],[t+1.92,1.41,.06,.08],
      [t+2.58,1.12,.15,.33],[t+3.63,.51,.11,.13],[t+5.1,.31,-.08,-.17],rest(t+7)]
  }
  const round=n=>Math.round(n*10000)/10000
  const mix=(a,b,t)=>a+t*(b-a)
  const seconds=sequence=>sequence.at(-1)[0]
  function at(sequence,t){
    for(let i=1;i<sequence.length;i++){
      const [b,x,y,z]=sequence[i]
      if(t>b)continue
      const [a,u,v,w]=sequence[i-1],k=Math.min(1,Math.max(0,(t-a)/(b-a)))
      const f=k*k*(3-2*k)
      return [mix(u,x,f),mix(v,y,f),mix(w,z,f)]
    }
    return [0,0,0]
  }
  function pivot(a,y){
    const rad=a*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad)
    return (u,v)=>[50+(u-50)*c-(v-59)*s,59+y+(u-50)*s+(v-59)*c]
  }
  // Stationary palms also need moving shoulder keys. Interpolate only the
  // wrist samples already computed by the prop solver, so the book never
  // inherits the leaning body's translation.
  function anchors(track,poses){
    const times=[]
    for(let i=1;i<poses.length;i++){
      const a=poses[i-1][0],b=poses[i][0]
      for(let j=1;j<=4;j++)times.push(mix(a,b,j/4))
    }
    let i=1
    for(const t of times){
      while(i<track.length&&track[i][0]<t)i++
      if(i===track.length)break
      const [a,x,y]=track[i-1],[b,u,v]=track[i]
      if(t-a<.008||b-t<.008)continue
      const k=(t-a)/(b-a)
      track.splice(i++,0,[t,mix(x,u,k),mix(y,v,k)])
    }
  }
  let serial=0
  function prepare(q){
    if(!q.close||q.reduced)return null
    const keys=beats(q),end=seconds(keys)
    if(q.age>=end*1000)return null
    const name='respond-'+(++serial)
    const frames=fn=>keys.map(([t,a,y,n])=>round(t*100/end)+'%{transform:'+fn(a,y,n)+'}').join('')
    const spine=frames((a,y)=>'translateY('+y+'px) rotate('+a+'deg)')
    const head=frames((a,y,n)=>'translateY('+n+'px) rotate('+round(-.82*a+.5*n)+'deg)')
    return {style:';--lean-track:'+name+';--nod-track:'+name+'-listen;--interaction:'+end+'s',
      sheet:'<style>@keyframes '+name+'{'+spine+'}@keyframes '+name+'-listen{'+head+'}</style>',
      fill:track=>anchors(track,keys),anchor:t=>pivot(...at(keys,t))}
  }
  const api={beats,prepare,at,pivot}
  if(typeof module==='object')module.exports=api
  else root.BayPeerActing=api
})(globalThis)
