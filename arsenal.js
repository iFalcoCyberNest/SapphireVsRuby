import * as T from 'three'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'

// Decorative view models. Profile coordinates are in artwork space, right-facing.
const paint='paint',trim='trim',dark='dark',iron='iron',steel='steel',shadow='shadow',rubber='rubber',silver='silver',light='light',alloy='alloy',grip='grip'
const finish={
 iron:[0x424b57,.48,.52],dark:[0x282e36,.48,.43],steel:[0x505965,.38,.66],
 shadow:[0x0b0e15,.71,.18],rubber:[0x171b22,.87,.04],silver:[0x82909b,.35,.72],
 alloy:[0x485366,.43,.51],grip:[0x272b33,.76,.08],paint:[0x266ab7,.36,.45],
 trim:[0x73bcfa,.31,.54],light:[0xa3fbfd,.24,.18]
}
const red={paint:0xcd3037,trim:0xff8762,light:0xffbd76}
function grain(){
 const w=512,data=new Uint8Array(w*w*4)
 let seed=909
 const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 for(let y=0;y<w;y++){
  const streak=rand()*9
  for(let x=0;x<w;x++){
   const i=(y*w+x)*4
   data[i]=Math.min(255,183+rand()*66+streak)
   data[i+1]=128+rand()*119
   data[i+2]=rand()*255
   data[i+3]=255
  }
 }
 const t=new T.DataTexture(data,w,w)
 t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true
 return t
}
const noise=grain()
// Soft, additive rays leave the target visible through the firing effect.
const flare=new T.ShaderMaterial({
 transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:`varying vec2 st;
 void main(){
  st=position.xy;
  vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
  center.xy+=st*.156;
  gl_Position=projectionMatrix*center;
 }`,
 fragmentShader:`varying vec2 st;
 void main(){
  float d=length(st),a=atan(st.y,st.x);
  float spike=pow(abs(sin(a*3.+.8)),17.)*.6+pow(abs(cos(a*5.)),40.)*.25;
  float energy=exp(-6.*d)+1.-smoothstep(.01,.2+spike,d);
  gl_FragColor=vec4(1.,.27+.45*energy,.045+.23*energy,energy*(1.-smoothstep(.7,1.,d)));
  #include <colorspace_fragment>
 }`
})
// Bake side depth and soft contact shadows in model space, once at load time.
// The map also shades the inside of cutouts when viewed at an angle.
function cavityMap(groups){
 const w=1200,h=416,data=new Uint8Array(w*h*4)
 for(const geos of groups.values())for(const g of geos){
  const p=g.attributes.position.array
  for(let k=0;k<p.length;k+=9){
   const ax=p[k]*.5+420,ay=p[k+1]*.5+210,bx=p[k+3]*.5+420,by=p[k+4]*.5+210,cx=p[k+6]*.5+420,cy=p[k+7]*.5+210
   const abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay,det=abx*acy-aby*acx
   if(Math.abs(det)<.001)continue
   const x1=Math.floor(Math.max(ax,bx,cx)),y1=Math.floor(Math.max(ay,by,cy))
   for(let y=Math.ceil(Math.min(ay,by,cy));y<=y1;y++){
    for(let x=Math.ceil(Math.min(ax,bx,cx));x<=x1;x++){
     const u=((x-ax)*acy-(y-ay)*acx)/det,v=((y-ay)*abx-(x-ax)*aby)/det
     if(u<0||v<0||u+v>1)continue
     const z=Math.round(2*((1-u-v)*p[k+2]+u*p[k+5]+v*p[k+8]))
     const i=(y*w+x)*4+(z<0?1:0)
     data[i]=Math.max(data[i],Math.abs(z))
    }
   }
  }
 }
 for(let i=0;i<data.length;i+=4)for(let side=0;side<2;side++){
  const j=i+side,z=data[j]
  if(!z)continue
  let occ=0
  for(const offset of [4,-4,w*4,-w*4,4*w+4,4*w-4,-4*w+4,-4*w-4]){
   let horizon=0
   for(let d=1;d<=16;d*=2){
    const dz=(data[j+d*offset]||0)-z-1
    if(dz>0)horizon=Math.max(horizon,dz/(dz+d*4)*(1-d/22))
   }
   occ+=horizon
  }
  data[j+2]=Math.min(255,Math.round(occ*42))
 }
 const tex=new T.DataTexture(data,w,h)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
function surface(key,ruby,depth){
 const [base,rough,metal]=finish[key]
 const m=new T.MeshStandardMaterial({color:ruby&&red[key]||base,roughness:rough,metalness:metal})
 // Broad sky and narrow strip reflections for the separate foreground camera.
 m.onBeforeCompile=shader=>{
  shader.uniforms.noiseMap={value:noise}
  shader.uniforms.modelAO={value:depth}
  shader.vertexShader='varying vec3 art; varying float edgeMask; attribute float wear;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n art=position;edgeMask=wear;')
  shader.fragmentShader='varying vec3 art; varying float edgeMask; uniform sampler2D noiseMap,modelAO;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   vec2 uvArt=vec2(art.x+art.z*.48,art.y+art.z*.75);
   vec3 grain=texture2D(noiseMap,uvArt*.0027).rgb;
   float scrapes=texture2D(noiseMap,uvArt*vec2(.00046,.0039)).b;
   float worn=edgeMask*(.15+smoothstep(.52,.9,scrapes)*.56);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.36,.39),worn*.49);
   float fade=smoothstep(-120.,100.,art.y);
   float mottling=texture2D(noiseMap,uvArt*.00039).b;
   diffuseColor.rgb*=(.72+.31*grain.r+.12*(scrapes-.5)+.055*(mottling-.5))*(.64+fade*.46);
   diffuseColor.rgb+=.012*smoothstep(.795,1.,scrapes)*grain.b;
   ${key===grip?'diffuseColor.rgb*=.85+.22*smoothstep(-.4,.1,cos(uvArt.x*1.35)*cos(uvArt.y*1.35));':''}
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+(grain.g-.74)*.21-worn*.18,.21,.95);')
  .replace('#include <opaque_fragment>',`
   vec3 dir=normalize(vViewPosition);
   vec3 rv=reflect(-dir,normal);
   float fres=pow(1.-clamp(dot(normal,dir),0.,1.),3.);
   vec3 sky=mix(vec3(.16,.13,.12),vec3(.75,.86,1.),smoothstep(-.12,.34,rv.y));
   float softbox=pow(max(0.,dot(rv,normalize(vec3(-.45,.9,.45)))),8.)+pow(max(0.,dot(rv,normalize(vec3(.6,.38,-.08)))),18.);
   outgoingLight+=sky*(.18+softbox*.8)*(vec3(.026+fres*.21)+diffuseColor.rgb*metalnessFactor)*(.23+1.-roughnessFactor);
   // Narrow overhead reflections break up flat metal faces as the weapon moves.
   float band=dot(rv,normalize(vec3(.23,.95,-.18)))+.018*(grain.g-.5);
   float strip=exp(-abs(band-.43)*17.)+.4*exp(-abs(band+.19)*34.);
   outgoingLight+=vec3(.68,.82,1.)*(strip*.38+fres*.24)*metalnessFactor*(1.-roughnessFactor);
   vec4 atlas=texture2D(modelAO,(art.xy*.5+vec2(420.5,210.5))/vec2(1200.,416.));
   vec2 dataAO=art.z>0.?atlas.rb:atlas.ga;
   float groove=smoothstep(1.5,15.,dataAO.x*127.5-abs(art.z));
   vec3 face=normalize(cross(dFdx(art),dFdy(art)));
   float occlusion=max(dataAO.y,groove*.68)*mix(.2,1.,abs(face.z));
   outgoingLight*=1.-.62*occlusion;
   outgoingLight+=worn*.105;
   #include <opaque_fragment>
  `)
 }
 m.customProgramCacheKey=()=>key===grip?'stipple':'satin'
 if(key===light)m.emissive.set(m.color).multiplyScalar(.62)
 return m
}
function polygon(coords,round=0){
 const path=new T.Shape()
 const pts=[]
 for(let i=0;i<coords.length;i+=2)pts.push(new T.Vector2(coords[i],coords[i+1]))
 const n=pts.length
 const mid=pts[n-1].clone().lerp(pts[0],.5)
 path.moveTo(mid.x,mid.y)
 pts.forEach((p,i)=>{
  const prev=pts[(i+n-1)%n],next=pts[(i+1)%n]
  const size=Math.min(round,.44*p.distanceTo(prev),.44*p.distanceTo(next))
  const a=p.clone().lerp(prev,size/p.distanceTo(prev)),b=p.clone().lerp(next,size/p.distanceTo(next))
  path.lineTo(a.x,a.y)
  if(size)path.quadraticCurveTo(p.x,p.y,b.x,b.y)
 })
 path.closePath()
 return path
}
const rect=(x,y,w,h,r=0)=>polygon([x-w/2,y-h/2,x+w/2,y-h/2,x+w/2,y+h/2,x-w/2,y+h/2],r)
const glass=new T.ShaderMaterial({
 transparent:true,side:T.DoubleSide,depthWrite:false,
 vertexShader:'varying vec2 st;void main(){st=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 st;
 void main(){
  vec2 p=vec2(st.x,st.y-195.)/59.;
  float fade=smoothstep(.57,1.04,length(p));
  float shine=smoothstep(.75,1.5,p.y-p.x);
  float streak=exp(-abs(p.y-p.x*.56-.84)*15.);
  gl_FragColor=vec4(mix(vec3(.024,.22,.29),vec3(.61,.88,1.),shine+streak*.3),.09+fade*.22+shine*.26+streak*.13);
  #include <colorspace_fragment>
 }`
})
const stampCache=new Map()
function stamp(value){
 if(stampCache.has(value))return stampCache.get(value)
 const c=document.createElement('canvas');c.width=512;c.height=64
 const ctx=c.getContext('2d');ctx.fillStyle='#c1ced5';ctx.font='bold 52px monospace';ctx.textAlign='center'
 ctx.fillText(value,256,50)
 const map=new T.CanvasTexture(c);map.anisotropy=8
 const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:.76,depthWrite:false})
 stampCache.set(value,mat);return mat
}

export function buildWeapon(spec,index,ruby){
 const model=new T.Group(),body=new T.Group()
 model.add(body);body.scale.setScalar(.001);body.rotation.y=Math.PI/2
 const groups=new Map(),smg=index===1,pistol=index===2,long=index===3
 const color=ruby?dark:paint
 const two=fn=>{for(const s of [-1,1])fn(s)}
 function add(g,mat,edge=false){
  if(g.index)g=g.toNonIndexed()
  const {normal}=g.attributes,wear=new Float32Array(normal.count)
  if(edge&&mat!==rubber&&mat!==shadow){
   for(let i=0;i<wear.length;i++){
    const z=Math.abs(normal.getZ(i))
    wear[i]=z>.01&&z<.99?1:0
   }
  }
  g.setAttribute('wear',new T.BufferAttribute(wear,1))
  if(!groups.has(mat))groups.set(mat,[])
  groups.get(mat).push(g)
  return g
 }
 function shape(path,depth,mat,z=0,b=1){
  b=Math.min(b,depth*.38)
  const g=new T.ExtrudeGeometry(path,{depth:depth-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:4})
  g.translate(0,0,z-depth/2+b)
  const part=add(g,mat,true)
  if(!index&&(depth>12||Math.abs(z)>54&&depth>=4))part.userData.coarse=new T.ExtrudeGeometry(path,{depth,bevelEnabled:false,curveSegments:1}).translate(0,0,z-depth/2)
 }
 function panel(coords,d,mat,z=0,r=3,b=1,holes=[]){
  const p=polygon(coords,r);p.holes.push(...holes);shape(p,d,mat,z,b)
 }
 function plate(x,y,w,h,d,mat,z=0,r=2,b=1){shape(rect(x,y,w,h,r),d,mat,z,b)}
 function disk(x,y,z,r,d,m,n=20){
  add(new T.CylinderGeometry(r,r,d,n).rotateX(Math.PI/2).translate(x,y,z),m)
 }
 function screw(x,y,z,r=6){
  const s=Math.sign(z)
  disk(x,y,z,r+1,2,shadow)
  disk(x,y,z+s*1.4,r,2,silver)
  disk(x,y,z+s*2.6,r*.57,1,shadow,6)
 }
 function lathe(x,y,profile,mat,z=0,n=32,vertical=false){
  const points=[]
  for(let i=0;i<profile.length;i+=2)points.push(new T.Vector2(profile[i+1],profile[i]))
  const g=new T.LatheGeometry(points,n)
  if(!vertical)g.rotateZ(-Math.PI/2)
  g.translate(x,y,z)
  const part=add(g,mat)
  if(!index&&!vertical)part.userData.coarse=new T.LatheGeometry(points,8).rotateZ(-Math.PI/2).translate(x,y,z)
 }
 function tube(x,y,r,len,mat,z=0,b=1.5){
  const a=len/2,f=Math.min(b,r*.33,a*.42)
  lathe(x,y,[-a,0,-a,r-f,f-a,r,a-f,r,a,r-f,a,0],mat,z)
 }
 function hoop(x,y,r,t,width,mat){
  const a=width/2
  lathe(x,y,[-a,r-t,-a,r-1,1-a,r,a-1,r,a,r-1,a,r-t,-a,r-t],mat)
 }
 function text(value,x,y,z,width){
  const a=new T.Mesh(new T.PlaneGeometry(width,width/8),stamp(value))
  a.position.set(x,y,z);if(z<0)a.rotation.y=Math.PI;body.add(a)
 }
 function rail(x1,x2,y,pitch=24){
  plate((x1+x2)/2,y,x2-x1,8,58,dark)
  for(let x=x1+pitch*.45;x<x2-6;x+=pitch){
   panel([x-7,y+3,x-8,y+9,x-6,y+13,x+6,y+13,x+8,y+9,x+7,y+3],73,alloy,0,1,.9)
  }
 }
 function muzzle(x,y){
  tube(x-18,y,20,43,iron)
  tube(x-48,y,22,9,dark)
  tube(x-59,y,19,6,silver)
  hoop(x+2,y,21,9,8,steel)
  tube(x+1,y,13,2,shadow)
  two(s=>{
   plate(x-20,y,26,7,2,shadow,s*20,3,.36)
   plate(x-19,y-4,23,1,1,steel,s*20,0,0)
  })
 }
 function magazine(){
  const d=smg?73:94,w=smg?47:69,x=smg?53:41
  const off=(h)=>h*(smg?.10:.14)+h*h*(smg?.00068:.00025)
  const path=(a,b,y1,y2)=>{
   const points=[]
   for(let i=0;i<=6;i++){const h=y1+(y2-y1)*i/6;points.push(x+a+off(h),-82-h)}
   for(let i=6;i>=0;i--){const h=y1+(y2-y1)*i/6;points.push(x+b+off(h),-82-h)}
   return points
  }
  panel(path(-w,w,0,301),d,iron,0,4,2)
  panel(path(-w-6,w+6,287,308),d+7,dark,0,2,1)
  if(!smg)for(let y of [90,145,200,255])panel(path(-w-1,w+1,y,y+6),d+4,alloy)
  two(s=>{
   for(let a of (smg?[-28,11]:[-54,-13,24])){
    const width=smg?16:29
    panel(path(a,a+width,58,272),3,shadow,s*(d/2+1),2,.4)
    panel(path(a+2,a+width-2,62,268),3,grip,s*(d/2+2),2,.4)
   }
   panel(path(-w+23,-w+31,70,238),3,paint,s*(d/2+4),2,.5)
   plate(x+off(299),-381,2*w,3,1,ruby?paint:alloy,s*(d/2+4),1,.3)
  })
 }
 function handle(x,h,scale=1){
  const transform=pts=>pts.map((p,i)=>i%2?h+p*scale:x+p*scale)
  panel(transform([-52,5,51,2,39,-48,27,-71,-25,-201,-15,-215,-22,-226,-132,-196,-126,-173,-71,-42]),89,grip,0,10,3)
  two(s=>{
   panel(transform([-51,-58,10,-68,-36,-200,-113,-180]),4,shadow,45*s,11,1)
   panel(transform([-50,-62,4,-71,-39,-195,-107,-178]),5,rubber,46*s,9,1)
   for(let i=0;i<10;i++){
    const a=-58-4*i,b=-77-10*i
    panel(transform([a,b,a+47,b-12,a+46,b-15,a-1,b-3]),2,grip,s*49,1,.4)
   }
   screw(x-19*scale,h-31*scale,s*46,6)
  })
 }
 function trigger(x,y,k=1){
  const transform=pts=>pts.map((p,i)=>i%2?y+p*k:x+p*k)
  panel(transform([-22,6,131,6,124,-67,101,-77,10,-77,-19,-60]),34,dark,0,14,1,
   [polygon(transform([-7,-4,117,-4,108,-57,95,-65,15,-65,-8,-51]),13)])
  panel(transform([38,3,56,2,45,-17,46,-30,59,-49,42,-42,32,-24]),16,pistol&&ruby?paint:steel,0,6,1)
 }
 function reflex(){
  panel([-157,100,19,100,23,123,1,139,-133,139,-157,128],136,dark)
  plate(-68,138,129,7,118,steel)
  two(s=>{
   plate(-77,120,85,24,12,iron,s*68,6)
   screw(-106,119,s*75,7);screw(-53,119,s*75,7)
  })
  // Rounded window cut through the hood.
  const hood=rect(0,195,141,132,24);hood.holes.push(rect(0,195,118,111,19))
  const g=new T.ExtrudeGeometry(hood,{depth:46,bevelThickness:2,bevelSize:2,bevelSegments:3})
  g.translate(0,0,-23).rotateY(Math.PI/2).translate(-19,0,0)
  add(g,dark,true).userData.coarse=new T.ExtrudeGeometry(hood,{depth:46,bevelEnabled:false,curveSegments:1}).translate(0,0,-23).rotateY(Math.PI/2).translate(-19,0,0)
  const lip=rect(0,195,134,125,20);lip.holes.push(rect(0,195,126,117,18))
  const rim=new T.ExtrudeGeometry(lip,{depth:2,bevelEnabled:false})
  rim.rotateY(Math.PI/2).translate(-45,0,0);add(rim,steel)
  // Inset gasket, sight hood clamps and adjustment wheel.
  const seal=rect(0,195,125,117,19);seal.holes.push(rect(0,195,117,109,17))
  add(new T.ExtrudeGeometry(seal,{depth:3,bevelEnabled:false}).rotateY(Math.PI/2).translate(-47,0,0),rubber)
  two(s=>{
   plate(-19,186,44,59,5,iron,73*s,5)
   plate(-19,207,39,6,3,paint,76*s)
   for(let j=0;j<4;j++)plate(-19,166+j*8,30,3,2,dark,76*s)
   tube(-46,234,3,4,silver,s*65)
   plate(-87,132,109,4,4,paint,69*s)
   disk(-74,119,s*76,15,12,dark)
   disk(-74,119,s*83,12,3,steel)
   screw(-74,119,s*85,7)
  })
  const lens=new T.Mesh(new T.ShapeGeometry(rect(0,195,122,115,20)),glass)
  lens.rotation.y=Math.PI/2;lens.position.set(-32,0,0);body.add(lens)
  for(let s of [-1,1]){
   disk(-106,120,s*73,12,9,dark)
   for(let i=0;i<10;i++){
    const a=i*Math.PI/5
    disk(-106+11*Math.cos(a),120+11*Math.sin(a),s*74,1.6,7,steel,7)
   }
   screw(-106,120,s*78,6)
   plate(-18,235,30,5,3,alloy,s*72,1,.25)
  }
  plate(-151,118,19,26,95,dark,0,4)
  for(let z of [-23,23]){
   tube(-162,118,10,5,steel,z)
   tube(-165,118,6,5,shadow,z)
  }
  tube(-124,148,14,34,iron)
  tube(-142,148,12,4,shadow)
  tube(-145,148,9,3,steel)
  tube(-147,148,5,2,shadow)
  for(let z of [-52,52]){
   tube(-50,147,8,10,steel,z)
   tube(-56,147,4,3,light,z)
  }
 }
 function scope(){
  const y=208
  for(let x of [-150,115]){
   plate(x,106,65,28,110,iron)
   plate(x,139,40,53,72,steel)
   hoop(x,y,61,15,41,dark)
   for(let s of [-1,1]){
    plate(x,y,45,15,24,iron,s*61)
    screw(x,105,s*56,10)
   }
  }
  lathe(0,y,[-335,0,-335,64,-331,71,-219,71,-188,48,163,48,289,94,417,94,421,90,421,0],iron)
  for(const [x,r,w] of [[-337,76,24],[-300,73,10],[-232,75,33],[314,95,8],[391,96,11],[420,96,19]]){
   hoop(x,y,r,9,w,x===391?paint:dark)
  }
  for(let j=0;j<42;j++){
   const a=j*Math.PI/21
   tube(-232,y+Math.cos(a)*75,3.1,28,steel,Math.sin(a)*75,1)
  }
  tube(-348,y,63,3,shadow);hoop(-350,y,63,4,3,alloy)
  tube(-351,y,55,2,iron)
  const optic=new T.Mesh(new T.SphereGeometry(1,36,24),new T.ShaderMaterial({
   vertexShader:`varying vec2 lensUV;
    void main(){lensUV=position.zy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 lensUV;
    void main(){
     vec2 p=lensUV;
     float r=length(p),sky=smoothstep(-.18,.35,p.y-.38*p.x);
     vec3 c=mix(vec3(.009,.031,.072),vec3(.055,.32,.44),sky);
     c+=vec3(.13,.45,.7)*smoothstep(.6,.92,r);
     c+=vec3(.65,.82,1.)*exp(-22.*length((p-vec2(.36,.4))*vec2(.42,1.)));
     gl_FragColor=vec4(c*(1.-smoothstep(.88,1.,r)),1.);
     #include <colorspace_fragment>
    }`
  }))
  optic.position.set(-351,y,0);optic.scale.set(8,54,54);body.add(optic)
  hoop(-346,y,77,5,6,paint)
  hoop(-352,y,68,4,4,silver)
  for(let j=0;j<36;j++){
   const a=j*Math.PI/18
   tube(-321,y+Math.cos(a)*71,2.6,19,steel,Math.sin(a)*71)
   tube(-352,y+Math.cos(a)*72,1.8,j%3===0?4:2,j%3===0?trim:steel,Math.sin(a)*72)
  }
  lathe(-25,y,[0,56,65,55,70,47,76,55,103,55,106,50,106,0],dark,0,36,true)
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16
   disk(-25+Math.sin(a)*54,y+90,Math.cos(a)*54,3,4,steel,6)
  }
  for(let s of [-1,1]){
   disk(-25,y,54*s,47,66,dark,40)
   disk(-25,y,s*88,43,5,steel,40)
   disk(-25,y,s*91,35,4,iron,40)
   plate(-25,y,38,6,2,shadow,94*s)
  }
 }
 if(pistol){
  // Separate sculpted frame, inset grip pads and serrated slide.
  panel([-228,-12,-212,16,330,16,330,-36,310,-53,124,-55,94,-75,80,-134,56,-145,-54,-146,-90,-136,-126,-218,-156,-330,-282,-307,-264,-229,-222,-139,-207,-97,-211,-66,-257,-49,-256,-34],110,iron,0,13,2,
   [polygon([-47,-60,76,-60,59,-128,-41,-130,-64,-116],17)])
  panel([-228,10,-201,91,-178,103,331,103,344,82,344,13],111,steel,0,8,3)
  plate(67,99,94,16,114,dark,0,6)
  plate(65,103,82,11,102,silver,0,6)
  panel([-288,-300,-154,-322,-142,-346,-292,-323],122,color,0,5,2)
  panel([4,-51,26,-54,10,-84,14,-103,31,-122,9,-116,-3,-101,-8,-79],18,ruby?paint:steel,0,7)
  tube(347,57,30,26,dark);hoop(360,57,26,9,5,steel)
  tube(-215,46,14,50,dark)
  plate(142,103,81,4,54,iron,0,2)
  plate(-106,104,120,3,47,iron,0,2)
  for(let j=0;j<8;j++)plate(-239,24+j*6,3,2,59,steel,0,.5,.4)
  two(s=>{
   panel([-209,20,319,20,331,28,329,12,-215,12],3,paint,s*56,2,.5)
   panel([-204,-109,-98,-135,-160,-301,-266,-285],5,shadow,s*56,12)
   panel([-201,-116,-104,-139,-163,-294,-258,-280],4,grip,s*59,10)
   screw(-209,-255,s*62,11);screw(-89,-83,s*56,9)
   for(let i=0;i<12;i++){
    const x=i<7?-188+i*14:204+(i-7)*17
    panel([x,28,x+9,28,x+32,89,x+22,89],2,dark,s*56,2,.35)
    panel([x,28,x+2,28,x+24,89,x+22,89],1,silver,s*57,1,.25)
   }
   plate(-143,-7,45,13,12,paint,58*s,4)
   panel([99,-15,322,-15,320,-37,85,-37],5,dark,s*56,5)
   for(let j=0;j<4;j++)plate(202+j*31,-50,14,13,6,shadow,55*s)
   plate(-174,116,49,27,34,dark,39*s,4)
   tube(-201,119,6,4,light,36*s)
  })
  plate(287,115,29,25,17,dark);tube(271,120,5,3,light)
  plate(-232,47,11,60,65,dark,0,5)
  tube(-239,55,13,6,shadow);tube(-243,55,9,4,steel)
  // Rear slide plate, extractor and contrasting sight inserts.
  plate(-237,44,5,20,86,paint,0,3)
  for(let i=0;i<6;i++)plate(-240,35+i*3.5,2,1.2,72,dark)
  tube(-247,55,5,4,shadow)
  two(s=>{
   tube(-201,119,9,2,steel,36*s)
   tube(-204,119,5,3,light,36*s)
   plate(-180,110,49,5,4,paint,56*s)
   panel([-45,73,-33,86,76,86,87,73],3,iron,56*s)
   plate(18,77,92,4,3,silver,58*s)
   for(let i=0;i<3;i++)plate(-127+i*17,66,9,5,2,trim,57*s)
  })
  for(let i=0;i<7;i++)plate(-150+i*14,106,5,3,42,dark)
  two(s=>text('P9-B  /  09',110,53,s*58,144))
 }else if(long){
  tube(910,29,24,1023,iron)
  panel([-151,-85,-126,-85,-144,-112,-132,-135,-159,-118],15,dark,0,5)
  two(s=>{
   plate(-557,-105,124,25,4,iron,58*s,9)
   plate(-557,-105,91,8,5,dark,60*s,3)
   screw(-644,14,65*s);screw(-562,14,65*s)
   for(let j=0;j<4;j++)plate(-10+j*34,-133,9,49,4,dark,s*47,3)
  })
  tube(1376,29,29,24,dark)
  muzzle(1465,29)
  panel([-790,39,-458,36,-407,-4,-320,-6,-252,40,622,40,650,11,650,-50,361,-50,154,-105,-55,-128,-90,-160,-161,-169,-208,-155,-263,-286,-402,-246,-455,-192,-652,-192,-666,-245,-794,-244],115,color,0,18,3,
   [polygon([-432,-123,-372,-76,-276,-76,-314,-170,-361,-197,-423,-177],29),polygon([-185,-95,-79,-95,-109,-143,-166,-144],18)])
  panel([-730,49,-502,50,-467,14,-510,-31,-689,-32],129,ruby?paint:iron,0,10,3)
  plate(-784,-106,42,302,130,rubber,0,11,3)
  plate(-738,-102,10,279,120,paint)
  plate(55,-131,163,74,92,iron,0,6)
  plate(55,-170,174,12,98,ruby?paint:dark)
  tube(-63,59,42,425,steel)
  rail(-251,145,92)
  scope()
  two(s=>{
   panel([222,-32,273,11,599,11,627,-9,626,-35],5,paint,s*58,5)
   panel([-256,-99,-216,-155,-267,-264,-338,-239],6,ruby?paint:grip,s*59,11)
   for(const x of [-657,-528,-267,-20,301,472,588])screw(x,-12,s*62,10)
   plate(546,-76,98,54,88,dark,s*16,8)
   disk(538,-87,s*71,30,16,iron);screw(538,-87,s*80,14)
   tube(699,-89,13,311,steel,s*49)
   for(let j=0;j<10;j++)tube(584+j*10,-89,17,5,dark,49*s)
   tube(818,-89,20,103,dark,s*49)
   tube(872,-89,32,25,rubber,s*49)
  })
  panel([-207,55,-181,48,-224,-69,-248,-63],26,steel,-72,4)
  disk(-198,46,-56,20,58,iron)
  const knob=new T.SphereGeometry(28,20,16).translate(-237,-67,-78);add(knob,dark)
  plate(15,63,167,32,4,dark,-40,8)
  plate(15,65,151,18,4,silver,-43,5)
  text('S R - 8',-558,-67,-59,156)
 }else{
  const end=smg?505:716
  tube((end-spec.tip*1000)/2,30,18,-spec.tip*1000-end,steel)
  tube(end+12,30,25,31,dark)
  muzzle(-spec.tip*1000-5,30)
  if(smg){
   two(s=>tube(-456,22,13,423,steel,42*s))
   panel([-719,60,-618,60,-611,-6,-641,-64,-666,-163,-714,-167],124,paint,0,9,2,[polygon([-692,-40,-648,-35,-682,-126],9)])
   plate(-714,-53,21,231,128,rubber,0,8)
   two(s=>{screw(-660,18,s*63,10);plate(-657,50,76,4,3,trim,s*62)})
   plate(-667,55,80,15,121,paint,0,6)
   panel([-312,-63,-313,37,-244,88,482,88,503,61,503,-43,147,-43,90,-80,-258,-68],108,color,0,6,3)
   plate(125,1,752,62,113,paint,0,5)
   for(let s of [-1,1]){
    for(let i=0;i<4;i++)plate(218+i*74,55,58,15,3,shadow,55*s,7)
    plate(355,-10,206,45,12,shadow,57*s,5)
    for(let i=0;i<10;i++)plate(269+i*19,-10,12,46,17,iron,63*s,2)
    screw(231,-10,59*s);screw(472,-10,59*s)
   }
   rail(-214,465,93,27)
   hoop(-154,169,42,12,26,dark)
   hoop(-168,169,39,4,4,steel)
   hoop(-171,169,34,3,3,paint)
   plate(-154,128,66,42,99,iron,0,6)
   two(s=>{
    disk(-153,129,54*s,17,12,dark)
    screw(-153,129,61*s,10)
    tube(-188,132,6,5,steel,s*34)
    plate(-154,111,68,5,6,paint,s*49)
    plate(-249,87,51,8,12,steel,s*34)
   })
   for(let i=0;i<6;i++)plate(-189,116+i*4,4,2,44,dark)
   plate(455,131,29,56,14,dark);tube(440,153,5,4,light)
   two(s=>plate(452,134,27,61,10,dark,37*s))
  }else{
   tube(-427,27,32,313,steel)
   for(let i=0;i<4;i++)tube(-339-i*9,27,36,5,dark)
   panel([-757,70,-419,70,-392,36,-397,-9,-446,-13,-635,-177,-742,-178],112,paint,0,10,2,
    [polygon([-691,-24,-508,-24,-648,-139,-690,-139],13)])
   plate(-750,-54,32,266,121,rubber,0,9,2)
   panel([-315,-64,-324,16,-277,88,108,88,127,60,127,-26,69,-65,-276,-62],116,iron,0,7,2)
   tube(-86,55,43,414,alloy)
   const slots=[]
   for(let j=0;j<3;j++)for(let i=0;i<6;i++)slots.push(rect(194+i*87,59-j*44,64,15,7))
   panel([122,87,695,87,716,62,716,-36,696,-57,129,-57],107,paint,0,7,1.6,slots)
   tube(411,24,16,585,iron)
   rail(-237,694,95)
   two(s=>{
    for(let x of [-635,-572,-509])plate(x,36,45,8,3,shadow,s*57,3)
    panel([-717,-8,-693,-15,-687,-137,-711,-157],4,iron,57*s,4)
    screw(-699,-147,60*s,8)
    plate(-416,36,51,19,5,dark,s*58,6)
   })
   plate(-503,63,193,14,115,color,0,6)
   plate(-584,74,322,3,29,iron,0,1)
   for(let j=0;j<9;j++)plate(-767,48-j*27,4,14,107,grip)
   plate(520,-61,332,13,83,dark)
   if(!ruby)panel([322,-70,522,-70,364,-145],74,grip,0,6,2,[polygon([361,-84,445,-84,375,-116],7)])
   else panel([566,-64,648,-64,620,-107,594,-109],60,rubber)
   for(let s of [-1,1]){
    plate(642,-6,128,43,17,dark,s*61,5)
    for(let j=0;j<6;j++)plate(601+16*j,-5,10,41,8,steel,71*s)
    for(let x of [587,694])screw(x,-4,s*72)
    for(let x of [-696,-464])screw(x,24,s*57,9)
    plate(-564,14,138,11,3,dark,57*s,5)
   }
   reflex()
   plate(629,120,90,20,84,dark)
   tube(653,133,16,56,iron)
   plate(-226,119,65,18,80,dark)
   plate(-226,129,54,6,72,iron)
   plate(-226,134,19,5,68,paint)
   for(let z of [-28,28]){
    tube(-259,118,6,4,steel,z)
    tube(-262,118,3,3,shadow,z)
   }
   for(let s of [-1,1]){
    disk(-224,121,s*43,13,9,steel)
    screw(-224,121,s*49,8)
    plate(411,78,531,4,3,trim,54*s)
   }
  }
  panel([-280,-41,128,-38,138,-119,-27,-141,-46,-86,-226,-86],107,iron,0,6,2)
  plate(55,-130,174,17,112,dark,0,5)
  handle(-185,-76)
  trigger(-158,-83)
  magazine()
  plate(-294,54,17,31,105,iron,0,5)
  for(let z of [-38,38])tube(-306,51,6,14,steel,z)
  if(!smg){
   tube(-307,15,39,29,dark)
   tube(-326,15,34,13,alloy)
   tube(-337,15,30,8,shadow)
  }
  two(s=>{
   panel([-239,19,-221,61,48,61,58,9,23,-10,-182,-10],7,alloy,59*s,4)
   plate(-19,31,125,42,6,shadow,64*s,8)
   plate(-24,33,105,30,5,steel,67*s,6)
   plate(-14,33,6,29,3,dark,70*s)
   for(let x of [-246,-182,-73,103])screw(x,-51,56*s,7)
   disk(-171,-58,61*s,13,12,dark)
   plate(-192,-57,45,10,8,steel,68*s,5)
   plate(-55,-71,39,22,8,shadow,s*57,5)
   for(let j=0;j<5;j++)plate(-69+7*j,-71,4,17,2,steel,s*62)
   screw(-289,-17,s*59)
   if(!smg){
    for(let x of [152,672])screw(x,-43,s*55,6)
   }
   plate(-141,4,103,4,4,dark,s*63,1,.4)
   panel([-287,-23,-260,-5,-234,-18,-228,-36,-274,-39],4,dark,s*56)
   screw(-262,-24,60*s)
   plate(-276,47,45,24,34,dark,s*68,4)
   for(let j=0;j<5;j++)plate(-293+j*8,47,3,20,4,steel,85*s)
   // A stepped receiver shoulder and recessed control markings on both sides.
   panel([-245,66,-217,78,87,78,104,65],5,paint,57*s,3)
   plate(-65,74,264,2,2,trim,60*s)
   plate(-25,30,95,14,2,iron,70*s)
   plate(-52,36,34,3,2,silver,72*s)
   for(let j=0;j<3;j++){
    const x=-230+j*14
    panel([x,-3,x+7,-3,x+16,12,x+9,12],3,j===0?trim:paint,65*s)
   }
   plate(-139,14,101,2,2,silver,64*s)
   screw(-214,45,s*63,7);screw(32,49,s*64,6)
   tube(-304,46,11,10,dark,s*70)
   tube(-310,46,8,4,steel,s*70)
   tube(-313,46,5,3,shadow,s*70)
   text(smg?'E-7   /   07':'AR-X4   /   04',-143,29,65*s,133)
  })
 }
 // Combine the decorative pieces into a small fixed set of draw calls.
 const depth=cavityMap(groups)
 for(const [key,geos] of groups){
  const mesh=new T.Mesh(mergeGeometries(geos),surface(key,ruby,depth))
  body.add(mesh)
 }
 const flash=new T.Mesh(new T.PlaneGeometry(2,2),flare)
 flash.position.set(0,pistol?.054:.03,spec.tip-.056);flash.visible=false;model.add(flash)
 // Distant actors use the same silhouette with small details and bevels omitted.
 let distant
 if(index===0){
  const parts=[]
  for(const [key,geos] of groups)for(const g of geos){
   g.computeBoundingBox()
   const size=g.boundingBox.getSize(new T.Vector3())
   if(Math.max(...size)<41)continue
   const coarse=g.userData.coarse
   if(!coarse)continue
   const geom=coarse.index?coarse.toNonIndexed():coarse
   const c=new T.Color((ruby&&red[key])||finish[key][0])
   const rgb=new Float32Array(geom.attributes.position.count*3)
   for(let j=0;j<rgb.length;j+=3)c.toArray(rgb,j)
   geom.setAttribute('color',new T.BufferAttribute(rgb,3))
   parts.push(geom)
   delete g.userData.coarse
  }
  distant=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.62}))
  distant.scale.set(.00049,.00049,.00056);distant.rotation.y=-Math.PI/2
  distant.position.set(-.09,-.009,.38)
  distant.userData.weapon=true
 }
 return {model,flash,body,distant}
}
