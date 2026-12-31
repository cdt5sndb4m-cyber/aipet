'use strict'
// 只运行之前分开的 14 个异步用例。测试宿主、worker 和 MCP 子进程共用同一个回环限制。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
if(require.main===module){
  const root=path.resolve(__dirname,'..')
  const cases={district:1,harness:6,plaza:5,ride:1,town:1},names=[],files=[]
  for(const [base,expected] of Object.entries(cases)){
    const file=path.join(root,'tests',base+'.test.cjs')
    const source=fs.readFileSync(file,'utf8')
    const list=[...source.matchAll(/^test\('([^']+)',async t=>\{/gm)].map(m=>m[1])
    assert.equal(list.length,expected,'用例有变化，需先复核 '+base)
    assert.equal(source.match(/server\.listen\(0,'127\.0\.0\.1'\)/g)?.length,1)
    names.push(...list)
    files.push(file)
  }
  const parent=path.join(root,'build','goal-audit')
  fs.mkdirSync(parent,{recursive:true})
  const folder=fs.mkdtempSync(path.join(parent,'loopback-'))
  const trace=path.join(folder,'traffic.txt')
  // 不继承应用配置、代理、账号、证书或其他 Node 选项。临时目录位于本候选下。
  const env={TMP:folder,TEMP:folder,TMPDIR:folder,HOME:folder,USERPROFILE:folder,
    NODE_OPTIONS:'--require="'+__filename.replaceAll('\\','/')+'"',BAY_TEST_TRACE:trace}
  for(const k of ['SystemRoot','WINDIR'])if(process.env[k])env[k]=process.env[k]
  const only=names.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')
  const result=require('node:child_process').spawnSync(process.execPath,[
    '--test','--test-concurrency=1','--test-reporter=spec','--test-name-pattern=^(?:'+only+')$',...files
  ],{cwd:folder,env,encoding:'utf8',windowsHide:true,timeout:120000})
  if(result.error)throw result.error
  process.stdout.write(result.stdout)
  if(result.stderr)process.stderr.write(result.stderr)
  assert.equal(result.status,0,'服务用例未通过')
  assert.match(result.stdout,/pass 14\b/)
  const log=fs.readFileSync(trace,'utf8').trim().split(/\r?\n/)
  const count=kind=>log.filter(l=>l===kind).length
  assert.equal(count('listen'),13)
  assert.equal(count('close'),13)
  assert.ok(count('fetch')>=13)
  assert.equal(count('blocked'),0)
  const remains=fs.readdirSync(folder).filter(n=>n!=='traffic.txt')
  assert.deepEqual(remains,[])
  console.log('13 temporary loopback servers started and closed, 1 mock, '+count('fetch')+
    ' HTTP calls to 127.0.0.1 only. No leftover test worlds, portraits or active rooms.')
}else if(process.env.BAY_TEST_TRACE){
  const event=name=>fs.appendFileSync(process.env.BAY_TEST_TRACE,name+'\n')
  function requireLocal(allowed){
    if(!allowed){event('blocked');throw Error('仅允许此次合成测试的 IPv4 回环地址')}
  }
  const server=require('node:net').Server.prototype,listen=server.listen,send=globalThis.fetch
  server.listen=function(port,host,...rest){
    requireLocal(port===0&&host==='127.0.0.1')
    this.once('listening',()=>event('listen'))
    this.once('close',()=>event('close'))
    return listen.call(this,port,host,...rest)
  }
  globalThis.fetch=function(target,options){
    const url=new URL(target.url||target)
    requireLocal(url.protocol==='http:'&&url.hostname==='127.0.0.1'&&url.port!==''&&url.pathname==='/v1/room')
    event('fetch')
    return send(target,{...options,redirect:'error'})
  }
}
