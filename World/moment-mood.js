// 只为眼前这段话选回复语气。没有明说、语义相抵时用普通留言。
(function(root){
  'use strict'
  const denied=/(?:不(?:是|算)?|没(?:有)?|谈不上|算不上)(?:能|觉得|感到)?(?:太|很|大|多|够|怎么|那么|这么)?(?:开心|高兴|快乐|幸福|顺利?|好受|好过|满意|成功|如愿|赢)/
  const unhappy=/开心不起来|没(?:有)?(?:劲|精神|睡好|力气)|(?:心情|状态|过得|感觉)很?不太?好(?!意思)|[太真很]糟|有点糟|糟糕|糟透|难过|累|烦|失落|想哭|伤心|难受|沮丧|疲惫|失败|委屈|孤单|不想动|很丧|低落|失望/
  const low=new RegExp(denied.source+'|'+unhappy.source,'g')
  const good=/开心|高兴|成功|[真好太]棒|太好[了啦呀啊]|快乐|好消息|赢[啦了]|顺利|好耶|幸福|如愿|心情(?:真好|很好|不错)|好满足|终于过关/
  // 「没有不开心」「不太累」说得比「开心」弱，不反推成好消息。
  const cancelled=new RegExp('(?:不是?|没有?|并非|别|不要)(?:再|会|太|很|怎么|那么|这么)?(?:'+low.source+')','g')
  function mood(text){
    if(typeof text!=='string')return ''
    const clean=text.normalize('NFKC').replace(/[\r\n]+/g,'。').replace(/\s+/g,'')
      .replace(/「[^」]*」|“[^”]*”|《[^》]*》|"[^"]*"/g,' ')
      .replace(/特别/g,'很') // 「特别累」和「别累着」意思不同。
      .replace(/麻烦|累计|累积|积累|累加|累乘|拖累|连累|不但|开心果|(?:没(?:有)?|不是)(?:什么)?好消息/g,' ')
    // 转折前后可能给出不同信号，以后半句为准。疑问、愿望和假设不算表态。
    const last=clean.split(/但(?!愿)|可是|不过|然而|只是|反而|好在|幸好|后来|现在|却/).at(-1)
    const line=(last.match(/[^!?。;]+\??/g)||[])
      .filter(s=>!/[?吗]|(?:了|成功|赢)没(?:有)?$|如果|假如|希望|(?:祝|愿)(?:你|大家)|但愿|会不会|能不能|开不开心|高不高兴|累不累/.test(s))
      .join(' ')
      .replace(/(?:^|[, ])[你她他][^, 我]*/g,' ') // 略过「你累了吧」，保留「你让我很开心」中的自述。
      .replace(/(?:终于|总算)不再?(?:累|难过|烦|伤心|难受)|(?:开心|高兴)(?:得|到)想哭/g,'开心')
      .replace(cancelled,' ')
    const rest=line.replace(low,' ')
    const down=rest!==line,up=good.test(rest)
    return down===up?'':down?'low':'good'
  }
  if(typeof module==='object')module.exports={mood}
  else root.BayMomentMood={mood}
})(globalThis)
