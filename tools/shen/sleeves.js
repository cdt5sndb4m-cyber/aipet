// Source coordinates in the 1536 x 1024 paintings. The bent near arm in
// the front three-quarter view rests against the apron. Only the free arm swings.
const sleeves={
  1:[{
    name:'frontCuff',bounds:[550,402,748,537],pivot:[563,447],swing:-7.5,
    edge:'M551 416H719V526H644L585 489L565 478L551 470Z'
  }],
  3:[{
    name:'farCuff',bounds:[1220,357,1343,441],pivot:[1244,407],swing:9,
    edge:'M1240 389L1315 361L1342 373V429H1246Z'
  },{
    name:'nearSleeve',bounds:[1195,354,1300,617],pivot:[1220,379],swing:-5.4,over:true,
    edge:'M1200 375Q1216 364 1238 365L1245 372L1244 388Q1248 394 1247 411L1254 439Q1259 448 1267 461Q1273 475 1267 484L1273 505L1278 520L1274 521Q1276 538 1287 557L1292 571L1290 589L1284 598L1281 598L1278 606L1274 606L1272 607L1270 607L1268 604L1269 586L1263 596L1259 594L1261 573Q1254 557 1251 545L1250 531L1244 531L1236 511L1230 494L1216 488L1213 445L1206 421L1204 397Z'
  }],
  4:[{
    name:'backLeft',bounds:[130,395,248,580],pivot:[220,429],swing:2.7,
    edge:'M205 400L244 424L230 456L224 475L201 498L192 510L180 528L161 553L138 550Z'
  },{
    name:'backRight',bounds:[382,370,515,589],pivot:[408,389],swing:-3.1,
    edge:'M385 385L477 377L506 567L482 577L449 533L431 498L413 471L396 431Z'
  }]
}
function splitArms(r,image,body,i){
  for(const a of sleeves[i]){
    const cloth=layer(1536,1024)
    cloth.clip(new Path2D(a.edge))
    cloth.drawImage(image,0,0)
    r.texture(a.name,cloth.canvas)
    body.save()
    // Leave a cap at the pivot so the cuff can turn inside the sleeve.
    body.globalCompositeOperation='destination-out'
    const [px,py]=a.pivot
    if(a.over){
      shape(body,a.edge,'black')
      line(body,a.edge,'black',2)
    }else{
      body.clip(new Path2D(a.edge))
      if(i===4)body.clearRect(px-100,py+10,200,200)
      else body.clearRect(px+5,py-83,165,164)
    }
    body.restore()
  }
  if(i!==3)return
  // Restore the fabric behind the near arm, hidden in the original painting.
  body.save()
  body.globalCompositeOperation='destination-over'
  const silk=body.createLinearGradient(1222,550,1298,516)
  silk.addColorStop(0,'#302945')
  silk.addColorStop(.42,'#514468')
  silk.addColorStop(.72,'#342945')
  silk.addColorStop(1,'#211a34')
  const back='M1180 367L1245 362Q1240 371 1242 382Q1243 414 1254 438Q1264 451 1272 465Q1280 493 1308 544L1308 633L1189 623Z'
  line(body,back,'#282039',1.7)
  line(body,'M1263 592L1273 603L1276 591L1283 591','#d2a066',2)
  shape(body,'M1247 440Q1269 450 1296 507L1274 509Q1260 501 1267 486Q1253 487 1258 470L1247 465Z','#dac0c0')
  shape(body,back,silk)
  body.restore()
}
