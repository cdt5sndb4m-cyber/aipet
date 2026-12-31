const $=s=>document.querySelector(s)
const {sin,cos,abs,PI,sqrt,min,max,pow,exp,atan2}=Math
const tau=PI*2, rad=PI/180
const clamp=(x,l=0,r=1)=>min(r,max(l,x))
const mix=(a,b,f)=>a+(b-a)*f
const ease=f=>f*f*(3-2*f)
const smooth=(a,b,x)=>ease(clamp((x-a)/(b-a)))
const bell=(x,c,w)=>exp(-((x-c)**2)/(w*w))
const rot=(x,y,a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]
function layer(width,height=width){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  return c.getContext('2d',{alpha:true})
}
function painter(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})
  if(!gl)throw Error('当前浏览器没有启用 WebGL 2。')
  const prog=gl.createProgram()
  function shader(type,src){
    const obj=gl.createShader(type)
    gl.shaderSource(obj,'#version 300 es\n'+src)
    gl.compileShader(obj)
    if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj))
    gl.attachShader(prog,obj)
  }
  shader(gl.VERTEX_SHADER,`
  layout(location=0) in vec2 position;
  layout(location=1) in vec2 coord;
  layout(location=2) in float tone;
  out vec2 uv;
  out float light;
  uniform vec3 lens;
  void main(){
    vec2 p=(position-lens.xy)*lens.z/vec2(768.,-512.);
    uv=coord;light=tone;gl_Position=vec4(p,0.,1.);
  }`)
  shader(gl.FRAGMENT_SHADER,`
  precision highp float;
  in vec2 uv;
  in float light;
  uniform sampler2D img;
  uniform vec2 tide;
  uniform int mode;
  uniform float opacity;
  out vec4 pixel;
  void main(){
    vec4 c=texture(img,uv);
    if(mode==2){
      vec2 d=vec2(1./1774.,1./887.)*1.7;
      vec2 p=uv*vec2(1774.,887.);
      vec4 sum=c*0.20;
      for(int i=0;i<12;i++){
        float a=float(i)*2.399963;
        sum+=texture(img,uv+d*sqrt(float(i+1)*.12)*vec2(cos(a),sin(a)))*.06666667;
      }
      c=mix(sum,c,.18+.78*smoothstep(.69,.89,uv.y));
      c.rgb=mix(c.rgb,vec3(.79,.89,.99),.085*(1.-smoothstep(.68,.89,uv.y)));
      float wave=smoothstep(415.,438.,p.y)*(1.-smoothstep(572.,627.,p.y))*smoothstep(.06,.36,c.b-c.r);
      float pattern=sin(.085*p.x+.88*p.y+tide.x*4.)*sin(.026*p.x-1.23*p.y-tide.x*3.);
      c.rgb+=vec3(.83,.96,1.)*wave*(.32*smoothstep(.79,.985,pattern)+.028*pattern);
      c.rgb*=1.-.128*dot(uv-.5,uv-.5);
      c.rgb+=vec3(1.,.72,.35)*.145*max(0.,1.-length(uv*vec2(2.75,1.85)));
    }
    c.rgb*=vec3(light,light,light+(1.-light)*.34);
    pixel=c*opacity;
  }`)
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  const u=n=>gl.getUniformLocation(prog,n)
  const mode=u('mode'),lens=u('lens'),alpha=u('opacity'),tide=u('tide')
  gl.uniform1i(u('img'),0)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
  const vbo=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
  gl.bufferData(gl.ARRAY_BUFFER,5*4*32768,gl.DYNAMIC_DRAW)
  for(const [slot,n,start] of [[0,2,0],[1,2,8],[2,1,16]]){
    gl.enableVertexAttribArray(slot)
    gl.vertexAttribPointer(slot,n,gl.FLOAT,false,20,start)
  }
  const ibos=new Map(),buf=new Float32Array(5*32768)
  const textures={}
  // In the live mirror only the texels used by this pose need GPU space.
  // Keep the exporter's source coordinates on every control point.
  function texture(name,source,unit=0,dynamic=false,box=null){
    gl.activeTexture(gl.TEXTURE0+unit)
    let tex=textures[name]
    if(!tex){
      const [x,y,width,height]=box||[0,0,source.width,source.height]
      tex=textures[name]={id:gl.createTexture(),x,y,width,height}
      gl.bindTexture(gl.TEXTURE_2D,tex.id)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,dynamic?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      if(box){
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,x)
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS,y)
        try{
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,source)
        }finally{
          gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,0)
          gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)
        }
      }else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
      if(!dynamic)gl.generateMipmap(gl.TEXTURE_2D)
    }else{
      gl.bindTexture(gl.TEXTURE_2D,tex.id)
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source)
    }
    gl.activeTexture(gl.TEXTURE0)
  }
  function begin(zoom,cx=768,cy=512){
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.uniform3f(lens,cx,cy,zoom)
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
  }
  function quad(name,rect,project,options={}){
    return grid(name,rect,1,1,project,options)
  }
  function grid(name,rect,n,m,project,{kind=0,opacity=1}={}){
    if(opacity<=0)return
    const tex=textures[name],key=1000*n+m
    const [l,t,r,b]=rect
    let cursor=0
    for(let j=0;j<=m;j++){
      const v=j/m,y=mix(t,b,v)
      for(let i=0;i<=n;i++){
        const s=i/n,x=mix(l,r,s)
        const p=project(x,y,s,v)
        buf[cursor++]=p[0];buf[cursor++]=p[1]
        buf[cursor++]=(x-tex.x)/tex.width;buf[cursor++]=(y-tex.y)/tex.height
        buf[cursor++]=p[2]??1
      }
    }
    gl.bufferSubData(gl.ARRAY_BUFFER,0,buf,0,cursor)
    if(!ibos.has(key)){
      const a=new Uint16Array(n*m*6)
      let idx=0
      for(let j=0;j<m;j++)for(let i=0;i<n;i++){
        const q=j*(n+1)+i,h=q+n+1
        a[idx++]=q;a[idx++]=q+1;a[idx++]=h
        a[idx++]=h;a[idx++]=q+1;a[idx++]=h+1
      }
      const ibo=gl.createBuffer()
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a,gl.STATIC_DRAW)
      ibos.set(key,ibo)
    }else gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibos.get(key))
    gl.uniform1i(mode,kind);gl.uniform1f(alpha,opacity)
    gl.bindTexture(gl.TEXTURE_2D,tex.id)
    gl.drawElements(gl.TRIANGLES,6*n*m,gl.UNSIGNED_SHORT,0)
  }
  function clearTextures(keep=[]){
    for(const [name,tex] of Object.entries(textures))if(!keep.includes(name)){
      gl.deleteTexture(tex.id)
      delete textures[name]
    }
  }
  return {texture,begin,grid,quad,gl,clearTextures,time:t=>gl.uniform2f(tide,t,0)}
}
