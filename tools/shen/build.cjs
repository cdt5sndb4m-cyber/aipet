// Preview from the source paintings. No network requests or game save needed.
const fs=require('node:fs'),path=require('node:path')
const out=path.resolve(__dirname,'../../build')
function build(){
  fs.mkdirSync(out,{recursive:true})
  const files={original:'../../World/art/shen_idle.png',wharf:'../../World/portraits/scene-wharf.png',
    freight:'../../World/portraits/scene-freight.png',rollers:'../../World/portraits/scene-rollers.png'}
  for(const id of ['profile','forward','turnright','midturn','back','rearturn','frontturn','sideturn','quarterback','homeward','promenade','bodice','salute','ledger','crate'])files[id]='poses/'+id+'.png'
  const art={}
  for(const [key,file] of Object.entries(files))
    art[key]='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,file)).toString('base64')
  const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
  const code=['render','layers','front','rear','gait','profile','sleeves','greeting','port','costume','angles','eyes','stage','player'].map(name=>read(name+'.js')).join('\n')
  const html=read('page.html').replace('<!--player-->',()=>'<script>\n(()=>{\n"use strict";\nconst ART='+JSON.stringify(art)+';\n'+code+'\n})();\n</script>')
  const file=path.join(out,'Shen.html')
  fs.writeFileSync(file,html)
  return file
}
module.exports=build
if(require.main===module)console.log(build())
