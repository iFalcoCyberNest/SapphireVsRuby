import {meridian,laneRoutes,drawPlan} from './meridian.js'
import {buildWeapon} from './arsenal.js'
import * as T from 'three'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id), V=T.Vector3, scene=new T.Scene(),cam=new T.PerspectiveCamera(69,1,.02,160),r=new T.WebGLRenderer({antialias:true})
function polishBuyWeaponArt(){
 const ns='http://www.w3.org/2000/svg',arts=document.querySelectorAll('#buyMenu .weaponArt')
 arts.forEach((svg,index)=>{
  const defs=document.createElementNS(ns,'defs'),metal=document.createElementNS(ns,'linearGradient'),accent=document.createElementNS(ns,'linearGradient')
  metal.id='gunMetal'+index;metal.setAttribute('x1','0');metal.setAttribute('y1','0');metal.setAttribute('x2','0');metal.setAttribute('y2','1')
  accent.id='gunAccent'+index;accent.setAttribute('x1','0');accent.setAttribute('y1','0');accent.setAttribute('x2','1');accent.setAttribute('y2','1')
  for(const [parent,offset,color] of [[metal,0,'#c3d6df'],[metal,.45,'#6e879a'],[metal,1,'#30485c'],[accent,0,'#8bdcff'],[accent,1,'#286aa0']]){const stop=document.createElementNS(ns,'stop');stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);parent.append(stop)}
  defs.append(metal,accent);svg.prepend(defs)
  const nsEl=(tag,attrs={})=>{const node=document.createElementNS(ns,tag);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);return node}
  const blueprint=nsEl('rect',{class:'blueprintBg',x:3,y:3,width:254,height:70,rx:3});svg.insertBefore(blueprint,svg.children[1])
  const grid=nsEl('g',{class:'gridLine'});for(let x=18;x<260;x+=18)grid.append(nsEl('path',{d:`M${x} 4V72`}));for(let y=12;y<72;y+=12)grid.append(nsEl('path',{d:`M4 ${y}H256`}));svg.insertBefore(grid,svg.children[2])
  const ortho=nsEl('g',{class:'ortho'});ortho.innerHTML=['<path d="M202 8h42v12h-42zM207 11h32v6h-32z"/><path d="M210 21v5M217 21v5M224 21v5M231 21v5"/><path class=measure d="M199 6h48M199 24h48"/>','<path d="M199 8h46v12h-46zM204 11h36v6h-36z"/><path d="M207 21v5M216 21v5M225 21v5M234 21v5"/><path class=measure d="M196 6h52M196 24h52"/>','<path d="M196 8h50v12h-50zM201 11h40v6h-40z"/><path d="M204 21v5M213 21v5M222 21v5M231 21v5"/><path class=measure d="M193 6h55M193 24h55"/>','<path d="M198 8h48v12h-48zM203 11h38v6h-38z"/><path d="M206 21v5M215 21v5M224 21v5M233 21v5"/><path class=measure d="M195 6h52M195 24h52"/>'][index];svg.insertBefore(ortho,svg.children[2])
  svg.querySelectorAll('.body').forEach(n=>n.style.fill=`url(#gunMetal${index})`)
  svg.querySelectorAll('.accent').forEach(n=>n.style.fill=`url(#gunAccent${index})`)
  const detail=document.createElementNS(ns,'g');detail.setAttribute('class','weaponDetails')
  const markup=[
   '<path class=rail d="M42 22h80l5 3H42z"/><path class=highlight d="M35 30h72M122 39h20"/><path class=metal d="M159 34h30v7h-30z"/><path class=dark d="M69 46h19l-4 5H67z"/><circle class=metal cx="116" cy="39" r="2"/>',
   '<path class=rail d="M91 19h57l5 4H91z"/><path class=highlight d="M25 31h43M99 29h39M184 37h31"/><path class=metal d="M174 33h42v8h-42z"/><path class=dark d="M96 46h16v4H96z"/><circle class=metal cx="137" cy="39" r="2"/>',
   '<path class=rail d="M73 19h102l4 5H73z"/><path class=highlight d="M17 33h40M84 29h68M203 38h35"/><path class=metal d="M186 33h47v8h-47z"/><path class=dark d="M91 46h21v4H91z"/><circle class=metal cx="152" cy="39" r="2"/>',
   '<path class=rail d="M103 21h71v5h-71z"/><path class=highlight d="M15 35h56M102 32h62M201 38h42"/><path class=metal d="M190 34h55v8h-55z"/><path class=dark d="M102 47h17v4h-17z"/><circle class=metal cx="145" cy="40" r="2"/>'
  ][index]
  detail.innerHTML=markup;svg.append(detail)
 })
}
polishBuyWeaponArt()
r.setPixelRatio(Math.min(devicePixelRatio,1.6))
document.body.prepend(r.domElement)
onresize=()=>{r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};onresize()
scene.add(cam);cam.rotation.order='YXZ'
scene.background=new T.Color(0x7bcffa);scene.fog=new T.FogExp2(0xffeddf,.020)
const sun=new T.DirectionalLight(0xffebca,2.55)
sun.position.set(-14,24,11);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,far:80})
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.025
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true
sun.shadow.bias=-.00015
scene.add(sun,new T.HemisphereLight(0xe1ecff,0xc2abcd,1.49))
const ink=0x202843,teal=0x138990,cream=0xffedcc,rust=0xcd5334,stone=0xe6bd97,green=0x438661,black=0x101627
const cube=new T.BoxGeometry(),round=new T.SphereGeometry(1,16,12),materials={},solids=[],sills=[]
// Sample quarter circles around the flat faces to keep the original collision dimensions.
function fillet(radius,steps){
 const n=steps*2+1,g=new T.BoxGeometry(1,1,1,n,n,n)
 const {position,normal}=g.attributes
 for(let i=0;i<position.count;i++){
  const p=new V().fromBufferAttribute(position,i),center=p.clone(),dir=p.clone()
  for(const axis of ['x','y','z']){
   const sign=Math.sign(p[axis])
   center[axis]=sign*(.5-radius)
   dir[axis]=sign*Math.round((Math.abs(p[axis])-.5/n)*n)/steps
  }
  dir.normalize();p.copy(center).addScaledVector(dir,radius)
  position.setXYZ(i,...p);normal.setXYZ(i,...dir)
 }
 return g
}
const bevel=fillet(.092,2),soft=fillet(.31,3),edge=fillet(.027,1)
const ball=new T.SphereGeometry(1,22,15),leaf=new T.SphereGeometry(1,9,7)
let seed=718
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
function surface(type){
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d')
 ctx.fillStyle='#ededed';ctx.fillRect(0,0,512,512)
 if(type==='floor'){
  for(let j=0;j<8;j++)for(let i=-1;i<4;i++){
   const x=i*128+(j%2)*64,y=j*64
   ctx.fillStyle='#998e86';ctx.fillRect(x,y,128,64)
   ctx.fillStyle='#fff';ctx.fillRect(x+1,y+1,127,63)
   const k=81+random()*14
   ctx.fillStyle='hsl(30 16% '+k+'%)';ctx.fillRect(x+2,y+2,126,62)
  }
 }
 if(type==='fabric'){
  ctx.fillStyle='#999'
  for(let i=0;i<512;i+=4){ctx.fillRect(i,0,1,512);ctx.fillRect(0,i,512,1)}
 }
 for(let i=0;i<2600;i++){
  ctx.fillStyle=i%2?'#56392109':'#ffffff35'
  ctx.beginPath();ctx.arc(random()*512,random()*512,random()*8,0,Math.PI*2);ctx.fill()
 }
 const img=ctx.getImageData(0,0,512,512)
 for(let i=0;i<img.data.length;i+=4){
  const grain=(random()-.5)*(type==='steel'?22:39)
  for(let j=0;j<3;j++)img.data[i+j]+=grain
 }
 ctx.putImageData(img,0,0)
 const tex=new T.CanvasTexture(c)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}
const maps={wall:surface('wall'),floor:surface('floor'),steel:surface('steel'),fabric:surface('fabric')}
function material(c,key){
 const metal=key==='steel'
 return materials[key+c]??=new T.MeshStandardMaterial({color:c,map:maps[key]||null,
 roughness:metal?.38:.86,metalness:metal?.34:0,
 bumpMap:key==='floor'||key==='steel'?maps[key]:null,bumpScale:metal?.00065:key==='fabric'?.001:.022})
}

function part(parent,x,y,z,w,h,d,c,g=cube){
 const world=parent===scene,metal=[black,ink,0x354153,0x38425a,0x344052,0x2d3748].includes(c)
 const type=world?(w>=38?'floor':g===cube?'wall':'plain'):metal?'steel':c===0x2b6cb0||c===0xe53e3e?'fabric':'plain'
 if(g===cube){
  if(world){if(Math.min(w,h,d)>.12&&Math.max(w,h,d)<15)g=edge}
  else g=metal?bevel:soft
 }
 let m=new T.Mesh(g,material(c,type))
 m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;parent.add(m);return m
}
const box=(...a)=>part(scene,...a)
function wall(x,y,z,w,h,d,c,kind){
 let m=box(x,y,z,w,h,d,c)
 let b={x,z,l:x-w/2,r:x+w/2,f:z-d/2,b:z+d/2,t:y+h/2,y:y-h/2,kind}
 solids.push(b);if(kind==='window')sills.push(b);return m
}
function solara(){
 scene.fog=new T.FogExp2(0xffeddf,.020)
wall(0,-.2,0,38,.4,34,stone)

function tree(x,y,z){
 box(x,y+1,z,.23,2,.23,0x774638)
 for(let i=0;i<65;i++){
  const angle=i*2.4,v=i/65,size=(1-v*.83),d=.56*size
  box(x+d*Math.cos(angle),y+1.5+v*4.5,z+d*Math.sin(angle),.45*size,.72*size+.25,.43*size,[0x165a52,0x23654c,0x40854a,0x82a544][Math.floor(v*3+random())],leaf)
 }
}
function house(x,z,w,d,h,c){
 wall(x,h/2,z,w,h,d,c)
 for(let Y of [h-.25,h])box(x,Y,z,w+.36,.18,d+.36,Y===h?rust:cream)
 for(let y=h-1.65;y>1;y-=3)for(let a=-w/2+1.35;a<w/2;a+=2.8){
 let X=x+a,Z=z+d/2
 box(X,y,Z,1.36,1.95,.21,cream);box(X,y,Z+.12,1.12,1.72,.1,ink)
 for(let s of [-1,1]){
 box(X+s*.68,y,Z+.2,.46,1.7,.11,teal)
 for(let j=-3;j<=3;j++)box(X+s*.68,y+j*.21,Z+.27,.46,.045,.06,0x145265)
 }
 box(X,y-.94,Z+.14,1.7,.17,.48,cream)
 }
 for(let s of [-1,1])for(let y=h-1.6;y>1;y-=3)for(let a=-d/2+1.4;a<d/2;a+=3){
 box(x+s*w/2,y,z+a,.16,1.7,1.28,teal);box(x+s*w/2,y-.91,z+a,.46,.16,1.6,cream)
 }
}
for(let i=-5;i<=5;i++){
 let h=7+4*Math.cos(i*4)
 house(i*6,-25,6,5,h,[cream,0xf19c77,0xffcf72][(i+6)%3])
 box(i*10,0,-45,14,11+7*Math.sin(i*7),10,0x6387ad,round)
 for(let j=0;j<4;j++)box(i*11+j*2,16+Math.cos(i)*4,-36,4,1+j%3,3,0xffffff,round)
}
for(let s of [-1,1]){
 for(let i=-2;i<=2;i++)house(18*s,7*i,5,7,9+2*Math.sin(i*5),i%2?0xf59c74:cream)
 house(11*s,-6,6,7,s<0?8:6,s<0?0xeb734a:0xffb738)
 house(12*s,7,5,6,7,s<0?0xffcf76:0xee7655)
 tree(7*s,0,-3);tree(8.4*s,0,5);tree(6*s,0,-13)
}
house(0,16,32,3,8,cream)
house(-4,-17,4,4,13,cream)
box(-4,14,-17,2.15,2.3,2.15,teal,round);box(-4,16,-17,.1,2,.1,rust)
for(let i=-1;i<=1;i++)box(-4+i,11.3,-14.96,.6,1.6,.1,ink)
function fort(z,s,c){
 wall(0,1.5,z+s*2.5,13,3,5,c)
 for(let x of [-4.5,0,4.5]){
 wall(x,3.55,z,3.6,1.1,.46,c,'window')
 box(x,4.08,z,3.68,.14,.67,cream)
 box(x,4,z-s*.26,2,.1,.08,teal)
 }
 for(let x of [-6.45,-2.25,2.25,6.45])wall(x,3.55,z,.9,7.1,.52,c)
 wall(0,6.6,z,13.8,1,.55,c)
 box(0,7.16,z,14,.2,.78,rust)
 for(let x of [-7.5,7.5])wall(x,.76,z+s*2,2,1.52,3,teal,'crate')
}
fort(9,1,cream);fort(-10,-1,0xf08b64)
const rings=new T.Group();scene.add(rings)
for(const s of [-1,1]){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d')
 ctx.strokeStyle=ctx.fillStyle=s<0?'#ffa725':'#13c9b0';ctx.lineWidth=10;ctx.beginPath();ctx.arc(128,128,121,0,Math.PI*2);ctx.stroke()
 ctx.font='bold 140px sans-serif';ctx.textAlign='center';ctx.fillText(s<0?'A':'B',128,178)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const m=new T.Mesh(new T.PlaneGeometry(4.1,4.1),new T.MeshBasicMaterial({map:tex,transparent:true}))
 m.rotation.x=-Math.PI/2;m.position.set(s*5.7,.01,0);rings.add(m)
}
function crate(x,z,h=1.27,w=2.6){
 wall(x,h/2,z,w,h,1.6,0x287782,'crate')
 for(let y of [.09,h-.09])box(x,y,z,w+.04,.16,1.65,ink)
 for(let a of [-1,1])box(x+a*(w/2-.14),h/2,z,.21,h,1.68,0x334561)
 box(x,h-.1,z+.84,.85,.1,.04,0xffc14e)
}
crate(-4,3);crate(4,-3);crate(-5,-6,1.65);crate(5,6,1.65);crate(0,0,1.15)
for(let s of [-1,1]){
 let pts=[]
 for(let i=0;i<=30;i++){
 let x=i*.7-10.5,y=6.7+.015*x*x+s*x*.13,z=s*4+x*.22
 pts.push(new V(x,y,z))
 if(i%2)box(x,y-.28,z,.29,.64,.07,[rust,cream,teal,0xffbc35][(i-1)/2%4],new T.ConeGeometry(1,1,3)).rotation.z=3.26
 }
 scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:ink})))
}
// Recessed doors, stone trim and shaded storefronts on the courtyard level.
function doorway(x,z){
 const arch=new T.TorusGeometry(1,.095,8,30,Math.PI)
 box(x,1.66,z,1.04,1,.91,cream,arch)
 box(x,1.64,z-.045,.96,.96,.085,0x15445a,ball)
 box(x,.83,z,1.92,1.66,.09,0x15445a)
 for(let j=-4;j<=4;j++){
  const a=j*.206
  box(x+a,.83,z+.08,.187,1.56,.04,j%2?0x126a74:0x217d83)
 }
 for(let s of [-1,1]){
  box(x+s*1.04,.82,z,.20,1.64,.23,cream)
  box(x+s*1.04,1.64,z,.33,.17,.31,cream)
  box(x+s*.15,.94,z+.13,.06,.06,.05,0xffb144,leaf)
 }
 box(x,.06,z+.05,2.45,.12,.42,cream)
 box(x,1.61,z+.09,1.94,.12,.06,0x134451)
 for(let i=1;i<8;i++){
  let angle=i*Math.PI/8
  box(x+.46*Math.cos(angle),1.64+.46*Math.sin(angle),z+.1,.025,.89,.028,0xe0a65c).rotation.z=angle-Math.PI/2
 }
}
for(let x of [-4.5,0,4.5]){
 doorway(x,-9.71)
 box(x,3.01,-9.76,3.63,.14,.31,cream)
 for(let s of [-1,1]){
  box(x+s*1.8,5.14,-9.75,.12,2.18,.18,cream)
  box(x+s*1.56,3.8,-9.64,.22,.45,.37,cream)
 }
 box(x,6.13,-9.75,3.76,.16,.2,cream)
}
for(let x of [-6.45,-2.25,2.25,6.45]){
 box(x,5.93,-9.72,1.04,.27,.25,cream)
 box(x,.25,-9.72,.93,.5,.25,stone)
 box(x,5.12,-9.69,.22,.54,.17,ink)
 box(x,5.12,-9.57,.15,.38,.09,0xffc86b)
}
const tile=new T.CylinderGeometry(.1,.114,.88,8)
for(let i=0;i<69;i++)box(-6.8+i*.2,7.29,-10,1,1,1,i%3?0xc24e2e:0xe0683d,tile).rotation.x=Math.PI/2
for(let s of [-1,1]){
 for(let j=0;j<14;j++){
  const x=s*11+(j-6.5)*.4,c=j%2?cream:0x168796
  box(x,3.11,-1.97,.401,.085,1.38,c).rotation.x=.31
  box(x,2.86,-1.316,.202,.17,.045,c,leaf)
 }
 for(let i=0;i<3;i++){
  const x=s*11+(i-1)*1.68
  box(x,3.54,-2.31,1.45,.31,.38,0xb6492d)
  for(let j=0;j<22;j++){
   let X=x+random()*1.4-.7,Y=3.69+random()*.3
   box(X,Y,-2.13,.167,.17,.149,j%2?0x406a36:0x649441,leaf)
   box(X,Y+.04,-2,.085,.087,.078,j%3?0xe32e61:0xff8aa6,leaf)
  }
 }
}

}
const mapCache=new Map()
let defaultArena=true
function loadMap(){
 const old=mapCache.get(!defaultArena)
 if(old)scene.remove(...old.objects)
 solids.length=sills.length=0
 const extent=defaultArena?48:25
 sun.position.set(-14,24,11).multiplyScalar(defaultArena?2.1:1)
 Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,far:extent*3.5})
 sun.shadow.camera.updateProjectionMatrix()
 r.shadowMap.needsUpdate=true
 const existing=mapCache.get(defaultArena)
 if(existing){
  scene.add(...existing.objects);scene.fog=existing.fog
  solids.push(...existing.solids);sills.push(...existing.sills);return
 }
 const before=new Set(scene.children)
 if(defaultArena)meridian({scene,wall,box,solids,round,random})
 else solara()
// Batch static geometry by material
let groups=new Map()
for(let m of [...scene.children])if(m.isMesh&&!before.has(m)){
 m.updateMatrix();let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
 g.applyMatrix4(m.matrix)
 if(m.material.map){
  const {position,uv,normal}=g.attributes
  for(let j=0;j<position.count;j++){
   const x=position.getX(j),y=position.getY(j),z=position.getZ(j)
   uv.setXY(j,(Math.abs(normal.getX(j))>.7?z:x)/4,(Math.abs(normal.getY(j))>.7?z:y)/4)
  }
 }
 if(!groups.has(m.material))groups.set(m.material,[])
 groups.get(m.material).push(g);scene.remove(m)
}
for(let [mat,gs] of groups){let m=new T.Mesh(mergeGeometries(gs),mat);m.castShadow=m.receiveShadow=true;scene.add(m)}
for(const b of solids)b.bounds=new T.Box3(new V(b.l,b.y,b.f),new V(b.r,b.t,b.b))
 mapCache.set(defaultArena,{objects:scene.children.filter(o=>!before.has(o)),solids:[...solids],sills:[...sills],fog:scene.fog})
}
loadMap()
const sky=new T.Mesh(new T.SphereGeometry(110,40,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;
 void main(){vec3 n=normalize(dir);
 vec3 col=mix(vec3(1.,.86,.67),vec3(.12,.56,.98),smoothstep(-.07,.38,n.y));
 col=mix(col,vec3(.025,.16,.53),smoothstep(.31,.94,n.y));
 col+=vec3(1.,.75,.45)*pow(max(0.,dot(n,normalize(vec3(-.88,.55,-.7)))),12.)*.47;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
}))
scene.add(sky)
const gun=new T.Group(), hands=new T.Scene(),view=cam.clone()
hands.add(gun,new T.HemisphereLight(0xe7f2ff,0xffdfc4,1.78))
let fill=new T.DirectionalLight(0xffffff,2)
fill.position.set(-3,5,1);hands.add(fill)
r.autoClear=false
const rim=new T.DirectionalLight(0xc1eaff,2.7)
rim.position.set(-3,2,-3);hands.add(rim)
const kit=[
 {name:'AR-X4',mag:30,delay:.105,damage:25,fov:46,sight:.198,tip:-1.04,icon:'M0 9H25L28 5H44V8H70V11H98V15H68V17H55L59 26H49L45 18H34L29 27H21L24 16 14 15 0 21'},
 {name:'E-7 SMG',mag:40,delay:.074,damage:19,fov:53,sight:.169,tip:-.66,icon:'M7 6H16V9H31V6H79V10H88V14H77V16H57L60 28H53L50 16H40L35 25H27L31 14H16L10 20H7Z'},
 {name:'P9-B',mag:12,delay:.21,damage:38,fov:49,sight:.135,tip:-.36,icon:'M25 6H29V3H34V5H71V3H74V13H48L44 17H39L36 27H24L29 13H24Z'},
 {name:'SR-8',mag:5,delay:.98,damage:110,fov:16,sight:.208,tip:-1.47,icon:'M0 10H26V7H31V5H26V2H51V6H40V9H65V11H100V14H64V16H40V21H33V16H26L22 23H14L17 17H8V22H0Z'}
]
const arsenals=[false,true].map(red=>kit.map((w,i)=>buildWeapon(w,i,red)))
for(const set of arsenals)for(const w of set)gun.add(w.model)
let ruby=false,models=arsenals[0]
arsenals[1].forEach(w=>w.model.visible=false)
const gloves=new T.Group();gun.add(gloves)
function fitGloves(){
 const sidearm=slot===2
 const sleeve=ruby?0x9f3033:0x26548d,cuff=ruby?0x602528:0x183458
 const leather=0x1b2029,pad=0x343a44
 for(const s of [-1,1]){
  const arm=new T.Group();gloves.add(arm)
  const mesh=(x,y,z,w,h,d,c,g=ball)=>part(arm,x,y,z,w,h,d,c,g)
  const joint=(a,b,r1,r2,c)=>{
   const start=new V(...a),end=new V(...b),delta=end.clone().sub(start)
   const mid=start.clone().lerp(end,.5)
   const m=mesh(...mid.toArray(),1,1,1,c,new T.CylinderGeometry(r2,r1,delta.length(),18))
   m.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize())
  }
  const support=s===-1&&!sidearm
  const z=support?[-.42,-.283,0,-.357][slot]:sidearm?.168:.189
  arm.position.set(s*(sidearm?.062:.059),support?-.088:sidearm?-.177:-.17,z)
  const e=[s*(support?.385:.251),support?-.409:-.37,.55]
  const at=t=>e.map(v=>v*t)
  joint(at(.07),at(.96),.071,.109,sleeve)
  joint(at(.07),at(.19),.078,.085,cuff)
  joint(at(.1),at(.15),.085,.084,leather)
  joint(at(.154),at(.163),.086,.086,pad)
  for(let j=0;j<4;j++)joint(at(.211+j*.055),at(.242+j*.055),.084+j*.002,.082+j*.002,sleeve)
  mesh(0,0,0,.065,.073,.106,leather).rotation.x=.4
  mesh(.047*s,-.004,.021,.031,.054,.067,cuff).rotation.x=.43
  mesh(.063*s,.006,.012,.016,.038,.053,leather).rotation.x=.43
  for(let j=0;j<3;j++)mesh(s*.078,.001-j*.013,.011+j*.008,.005,.004,.033,pad).rotation.x=.34
  for(let j=0;j<4;j++){
   const a=j*.041-.061
   const base=support?[s*.029,-.007,a]:[s*.018,-a,-.051]
   const bend=support?[-s*.014,-.036,a-.012]:[-s*.019,-a,-.091]
   const tip=support?[-s*.113,.006,a-.016]:[-s*.085,-a,-.093]
   joint(base,bend,.025,.023,pad);joint(bend,tip,.022,.018,leather)
   mesh(...bend,.024,.023,.024,pad)
   mesh(...tip,.019,.021,.023,leather)
  }
  const thumb=support?[s*.022,.098,-.065]:[s*.012,.078,-.048]
  joint([s*.042,.023,.026],thumb,.035,.024,leather)
  mesh(...thumb,.027,.024,.044,pad).rotation.x=.38
  mesh(s*.04,.041,-.017,.025,.024,.046,cuff).rotation.x=.68
 }
}
const gloveSets=new Map()
function wearGloves(){
 const key=slot+4*Number(ruby)
 gloves.clear()
 if(gloveSets.has(key))gloves.add(...gloveSets.get(key))
 else {fitGloves();gloveSets.set(key,[...gloves.children])}
}
let slot=0,magazines=[],flash=models[0].flash
function equip(next){
 slot=next
 models.forEach((v,i)=>{v.model.visible=i===slot;v.flash.visible=false})
 flash=models[slot].flash
 wearGloves()
 $('ammo').querySelector('path').setAttribute('d',kit[slot].icon)
}
function swap(next){
 if(!playing()||next===slot)return
 magazines[slot]=ammo;equip(next);ammo=magazines[slot]
 fire=false;reload=ammo?0:1.32;cd=Math.max(cd,.17);zoom=0
}
const heroes=[
 ['VEX','OVERDRIVE',null,150],
 ['ROOK','ARMOR',null,200],
 ['ECHO','HEAL',null,125]]
let hero=0,hp,ammo,p=new V(),yaw,pitch,vy,state,active=false,fire=false,keys={},cd,reload,ability,buff,clock=120,over=false,notice=0,hit=0,damage=0
const clamp=T.MathUtils.clamp
let prone=false,slide=0,aiming=false,zoom=0,run=false,gait=0
const drift=new V()
function spawn(){
 prone=false;slide=0;aiming=false;zoom=0
 if(defaultArena){
  p.set((ruby?434:-434)/13,0,0);yaw=(ruby?1:-1)*Math.PI/2;pitch=-.061
 }else{p.set(0,3,ruby?-11:9.96);yaw=ruby?Math.PI:0;pitch=-.17}
 vy=0;state=null
 hp=heroes[hero][3];magazines=kit.map(k=>k.mag);equip(slot);ammo=magazines[slot];cd=reload=ability=buff=0
}
spawn()
let bots=[]
function soldier(blue){
 const model=new T.Group(),body=new T.Group(),arms=new T.Group()
 model.add(body);body.add(arms)
 body.position.y=.91;arms.position.y=.49
 const cloth=blue?0x2b6cb0:0xe53e3e,shade=blue?0x1b365d:0x982c2c,
 trim=blue?0x4299e1:0xff6969,skin=0xe9a77b,leather=0x342b2c,steel=0x2d3748
 const B=(...a)=>part(body,...a),A=(...a)=>part(arms,...a)
 function link(parent,a,b,width,color){
  const v=new V(...a),u=new V(...b),mid=v.clone().lerp(u,.5)
  let mesh=part(parent,...mid.toArray(),width,v.distanceTo(u)*.59,width,color,round)
  mesh.quaternion.setFromUnitVectors(new V(0,1,0),u.sub(v).normalize())
  return mesh
 }
 B(0,.04,0,.206,.16,.145,cloth,round)
 B(0,.293,0,.244,.345,.164,cloth,round)
 B(0,.164,0,.20,.18,.143,cloth,round)
 B(0,.06,0,.207,.047,.15,leather,round)
 B(0,.063,.15,.085,.053,.017,steel)
 B(0,.48,.148,.014,.155,.018,shade)
 B(0,.575,0,.084,.115,.083,skin,round)
 B(0,.72,.014,.129,.167,.134,skin,round)
 B(0,.667,.055,.102,.098,.1,skin,round)
 B(0,.695,.149,.021,.033,.026,skin,round)
 B(0,.648,.153,.056,.008,.006,leather)
 B(0,.762,-.026,.141,.148,.127,leather,round)
 for(let s of [-1,1]){
  B(.052*s,.739,.14,.046,.011,.008,leather).rotation.z=s*.19
  B(.05*s,.72,.14,.022,.012,.009,black)
  B(.13*s,.706,.01,.028,.046,.036,skin,round)
  B(.09*s,.545,.09,.078,.018,.083,shade,round).rotation.z=-s*.52
  B(.179*s,.078,0,.088,.109,.17,steel)
 }
 B(-.148,.718,0,.035,.063,.053,steel,round)
 link(body,[-.15,.7,.02],[-.078,.644,.158],.009,black)
 B(0,.803,0,.15,.03,.148,shade,round)
 B(blue?0:.027,.845,0,blue?.15:.182,blue?.113:.084,.155,cloth,round).rotation.z=blue?0:-.28
 if(blue){
  B(0,.804,.15,.15,.015,.118,shade,round)
  B(0,.85,.145,.102,.049,.012,shade)
 }else B(-.065,.857,.139,.031,.038,.012,0xffb443,round)
 const head=new T.Group(),grip=new T.Group()
 head.position.y=.61
 for(const m of [...body.children])if(m.position.y>.56){
  head.add(m);m.position.y-=.61
 }
 body.add(head,grip)
 const legs=[]
 for(let s of [-1,1]){
  const leg=new T.Group();model.add(leg);legs.push(leg)
  leg.position.set(.11*s,.91,0)
  const L=(...a)=>part(leg,...a)
  link(leg,[0,0,0],[.08*s,-.43,.073],.114,cloth)
  L(.127*s,-.235,.015,.073,.178,.142,shade)
  link(leg,[.08*s,-.39,.07],[.14*s,-.77,-.025],.086,cloth)
  L(.08*s,-.435,.119,.085,.105,.064,shade,round)
  L(.14*s,-.77,-.02,.08,.12,.09,leather,round)
  L(.14*s,-.85,.033,.084,.064,.155,leather,round)
  L(.14*s,-.89,.033,.159,.04,.25,black)
  const knee=new T.Group();knee.position.set(.08*s,-.43,.073)
  for(const m of leg.children.slice(2)){
   knee.add(m);m.position.sub(knee.position)
  }
  leg.add(knee);leg.userData.knee=knee
  link(grip,[s*.19,.49,0],[s*.24,.73,.08],.087,cloth)
  link(grip,[s*.24,.73,.08],[s*.19,1.01,.26],.071,cloth)
  part(grip,s*.19,1.01,.26,.075,.065,.098,steel,round)
  let elbow=[s*.30,-.218,.126],wrist=s>0?[.09,-.084,.45]:[-.09,-.091,.216]
  link(arms,[s*.19,.01,0],elbow,.097,cloth)
  A(s*.247,-.075,.122,.095,.104,.027,shade)
  A(s*.247,-.075,.139,.056,.052,.01,trim).rotation.z=.785
  link(arms,elbow,wrist,.078,cloth)
  A(...wrist,.071,.072,.086,steel,round)
 }
 const support=new T.Group()
 body.add(support)
 link(support,[.19,.49,0],[.47,.34,0],.09,cloth)
 link(support,[.47,.34,0],[.77,.21,.03],.072,cloth)
 part(support,.77,.21,.03,.074,.058,.099,steel,round)
 support.visible=false
 grip.visible=false
 const supportHand=link(arms,[.116,-.09,.46],[-.08,-.054,.51],.049,steel)
 arms.add(arsenals[blue?0:1][0].distant.clone())
 const burst=A(-.09,0,.81,.057,.054,.124,0xffb52a,round)
 burst.visible=false
 burst.userData.weapon=true
 model.userData={supportHand,legs,body,arms,burst,head,grip,support}
 return model
}
function pose(model,t,stride,aim,recoil){
 const {legs,body,arms,burst}=model.userData
 legs.forEach((leg,i)=>{
  const step=Math.sin(t*8+i*Math.PI)*stride
  leg.rotation.x=step*.31;leg.position.y=.91+.061*Math.max(0,step)
 })
 body.position.y=.91+.014*stride*Math.sin(t*16)
 body.rotation.x=.07*stride-recoil*.23
 arms.rotation.x=aim+.28*recoil
 burst.visible=recoil>.62
}
const lineup=new T.Scene(),display=new T.OrthographicCamera(-2,2,1.1,-1.1,.1,10)
display.position.set(0,.93,4)
lineup.add(new T.HemisphereLight(0xffffff,0xbccae4,1.95),fill.clone())
const pair=[soldier(true),soldier(false)]
pair.forEach((m,i)=>{
 lineup.add(m);m.position.x=i?1:-1;m.rotation.y=i?-.68:.68
})
function teamView(t){
 let height=innerHeight*.34,width=Math.min(innerWidth*.64,innerHeight*.74)
 let left=(innerWidth-width)/2,bottom=innerHeight*.47
 display.right=1.1*width/height;display.left=-display.right
 display.updateProjectionMatrix()
 r.setScissorTest(true)
 for(let i=0;i<2;i++){
  pair[i].position.x=(i?1:-1)*display.right*.5
  pose(pair[i],t,i?.53:.06,i?-.08:.42+.04*Math.cos(t),0)
  r.setScissor(left+i*width/2,bottom,width/2,height)
  r.setClearColor(i?0x672533:0x143d6a)
  r.clear()
 }
 r.setScissor(left,bottom,width,height);r.setViewport(left,bottom,width,height)
 r.render(lineup,display)
 r.setScissorTest(false);r.setViewport(0,0,innerWidth,innerHeight)
}

for(const [i,name] of ['TALON','FLINT','NYX','ONYX','ACE','ORBIT','JET','NOVA','PULSE'].entries()){
 const ally=i>=5,uniforms=[soldier(false),soldier(true)]
 const model=uniforms[+ally];scene.add(model)
 const label=document.createElement('div');label.className='enemy';$('hud').append(label)
 label.innerHTML=name+'<div></div>'
 bots.push({i,name,ally,uniforms,model,label,get pos(){return this.model.position},get red(){return this.ally?ruby:!ruby}})
}
const localShot=new T.Ray()
function localPoint(b,v){
 const x=v.x-b.x,z=v.z-b.z
 return new V(b.x+x*b.cos-z*b.sin,v.y,b.z+x*b.sin+z*b.cos)
}
function touches(a,v,radius=.29){
 const q=a.angle?localPoint(a,v):v
 return q.x>a.l-radius&&q.x<a.r+radius&&q.z>a.f-radius&&q.z<a.b+radius
}
const ray=new T.Ray(),tmp=new V()
function obstruction(origin,dir){
 ray.set(origin,dir);let dist=Infinity
 for(let b of solids){
  let test=ray
  if(b.angle)test=localShot.set(localPoint(b,origin),new V(dir.x*b.cos-dir.z*b.sin,dir.y,dir.x*b.sin+dir.z*b.cos))
  if(test.intersectBox(b.bounds,tmp))dist=Math.min(dist,tmp.distanceTo(test.origin))
 }
 return dist
}
function near(){
 return solids.filter(b=>b.kind&&b.kind!=='step'&&b.t>p.y+.2&&b.t<p.y+2.1&&touches(b,p,1.45)).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
}
function climb(b){
 let to=new V(clamp(p.x,b.l+.31,b.r-.31),b.t,clamp(p.z,b.f+.2,b.b-.2))
 if(b.angle)to.set(b.x,b.t,b.z)
 if(b.kind==='window'&&state?.mode==='hang')to.set(clamp(p.x,b.l+.36,b.r-.36),3,b.z+Math.sign(b.z)*.85)
 state={mode:'climb',b,to,from:p.clone(),t:0}
}
function action(k){
 let b=state?.b||near()
 if(k==='KeyZ'&&!state&&!vy){prone=!prone;slide=0}
 if(k==='KeyC'&&run&&!vy&&!state){
  slide=.64;drift.set(0,0,-1).applyAxisAngle(new V(0,1,0),yaw)
 }
 if(['Space','KeyE','KeyF'].includes(k)){prone=false;slide=0}
 if(k==='Space'&&state?.mode!=='climb'){
 if(b)climb(b);else if(vy===0)vy=6
 }
 if(k==='KeyF'&&b&&state?.mode!=='hang'&&state?.mode!=='climb'){
 state=state?null:{mode:'mount',b}
 }
 if(k==='KeyE'&&state?.mode!=='climb'){
 if(state?.mode==='hang'){state=null;vy=-1}
 else{
 b=sills.find(a=>Math.abs(p.z-a.z)<1.9&&Math.abs(p.x-a.x)<1.87&&p.y<=3.4)
 if(b){state={mode:'hang',b};p.set(clamp(p.x,b.l+.36,b.r-.36),b.t-2.05,b.z-Math.sign(b.z)*.68);vy=0}
 }}
 if(k==='KeyR'&&!reload&&ammo<kit[slot].mag)reload=1.32
 if(k==='KeyQ'&&ability<=0){ability=12;buff=5;if(hero===2)hp=125;message(heroes[hero][1])}
}
function message(t){$('status').textContent=t;notice=1.3}
function move(dt){
 let dx=+!!keys.KeyD-!!keys.KeyA,dz=+!!keys.KeyS-!!keys.KeyW
 slide=Math.max(0,slide-dt)
 run=!!(keys.ShiftLeft&&keys.KeyW&&!keys.KeyC&&!aiming&&!prone&&!state&&!slide)
 if(!vy&&(dx||dz)&&!state)gait+=dt*(run?14:8)
 let mode=state?.mode,b=state?.b,eye=prone?.46:slide?.74:keys.KeyC?.92:1.78
 if(mode==='hang'){
 p.x=clamp(p.x+dx*Math.cos(yaw)*dt*2,b.l+.36,b.r-.36)
 eye=keys.KeyW?2.37:1.72
 }else if(mode==='climb'){
 let t=state.t=Math.min(1,state.t+dt*1.95)
 p.lerpVectors(state.from,state.to,t);p.y+=Math.sin(Math.PI*t)*(state.to.y===3?1.46:.38)
 if(t===1){state=null;vy=0}
 }else if(mode==='mount'){
 eye=b.t-p.y+(keys.KeyC?-.27:.29)
 if(dx||dz)state=null
 }else{
 let delta=new V(dx,0,dz).normalize().applyAxisAngle(new V(0,1,0),yaw).multiplyScalar(dt*(prone?1.15:run?8:keys.KeyC||aiming?2:hero===2?6:5))
 if(slide)delta.copy(drift).multiplyScalar(dt*(4+slide*10))
 const overlap=a=>touches(a,p)
 for(let axis of ['x','z']){
 let old=p[axis];p[axis]+=delta[axis]
 let height=p.y
 for(const a of solids)if((a.kind==='step'||a.t===3&&defaultArena)&&overlap(a)&&a.t>height&&a.t<=p.y+.35)height=a.t
 if(solids.some(a=>overlap(a)&&a.t>height+.01&&a.y<height+1.78))p[axis]=old
 else p.y=height
 }
 let floor=0
 for(let a of solids)if(overlap(a)&&a.t<=p.y+.01)floor=Math.max(floor,a.t)
 const ceiling=solids.reduce((n,a)=>overlap(a)&&a.y>=p.y+1.78?Math.min(n,a.y):n,Infinity)
 vy-=dt*17;p.y+=dt*vy
 if(p.y+1.8>ceiling){p.y=ceiling-1.8;vy=Math.min(vy,0)}
 if(p.y<=floor){p.y=floor;vy=0}
 }
 zoom+=((aiming&&!reload&&mode!=='climb'?1:0)-zoom)*Math.min(1,dt*14)
 cam.fov=69-zoom*(69-kit[slot].fov);cam.updateProjectionMatrix()
 cam.position.copy(p);cam.position.y+=eye;cam.rotation.set(pitch,yaw,0,'YXZ')
 cam.updateMatrixWorld()
 let n=near(),windowNear=sills.some(a=>Math.abs(p.z-a.z)<1.9&&Math.abs(p.x-a.x)<1.87&&p.y<=3.4)
 $('prompt').innerHTML=mode==='hang'?'<kbd>W</kbd> PEEK &nbsp; <kbd>SPACE</kbd> CLIMB IN &nbsp; <kbd>E</kbd> DROP':mode==='mount'?'<kbd>C</kbd> DUCK &nbsp; <kbd>F</kbd> UNMOUNT':mode==='climb'?'CLIMBING':(n?'<kbd>F</kbd> MOUNT &nbsp; <kbd>SPACE</kbd> CLIMB ':'')+(windowNear?' <kbd>E</kbd> HANG':'')
}
let audio
function sound(freq){
 if(!audio)return
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(37,t+.13)
 g.gain.setValueAtTime(.26,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g).connect(audio.destination);o.start();o.stop(t+.16)
}
function shoot(){
 let w=kit[slot],mounted=state?.mode==='mount'
 cd=w.delay*(hero===0&&buff>0?.57:1);ammo--;if(slot>=2)fire=false;sound([240,330,390,116][slot]);flash.visible=true
 if(!ammo)reload=1.32
 let dir=cam.getWorldDirection(new V())
 dir.addScaledVector(new V().randomDirection(),zoom>.8&&slot===3?.0001:mounted?.001:aiming||prone?.003:run?.035:[.014,.021,.012,.062][slot]).normalize()
 pitch=Math.min(1.48,pitch+(mounted?.001:.006))
 let closest=obstruction(cam.position,dir),target
 for(let a of bots)if(!a.ally&&a.hp>0){
 const distance=rubyHit(a.model,closest)
 if(distance<closest){target=a;closest=distance}
 }
 if(target){
 target.recoil=.53
 hit=.13;target.hp-=w.damage
 if(target.hp<=0){message('×  '+target.name+' DOWN');takeDown(target);sound(890)}
 }
}
// Each segment ends at a waypoint. The entire route loops at ground level.
const routes=[
 [[1.2,'aim',-3,0,-1],[.75,'sprint',-4,0,1.64],[1.3,'mount',-4,0,1.64],
 [1,'vault',-4,0,4.35],[.67,'slide',-4,0,6.4],[2,'prone',-4,0,6.4],
 [1,'sprint',-1.8,0,4.35],[.82,'jump',-1.8,0,1.45],[.87,'sprint',-3,0,-1]],
 [[1.8,'mount',4.5,3,-10.85],[.8,'vault',4.5,3.02,-9.45],[.54,'drop',4.5,2.06,-9.45],
 [1.6,'hang',4.5,2.06,-9.45],[1.25,'hang',3.67,2.06,-9.45],
 [.8,'climb',3.67,4.1,-10],[.48,'drop',3.67,3,-10.85],[1.2,'aim',4.5,3,-10.85]],
 [[.9,'aim',2.45,0,-2],[.85,'sprint',2.5,0,1.1],[.72,'slide',2.5,0,3.5],
 [1.3,'prone',2.5,0,3.5],[.88,'jump',4.8,0,3.5],[1.5,'mount',4.8,0,4.72],
 [1,'sprint',3,0,1.5],[1,'sprint',2.45,0,-2]]
]
const lanes=[laneRoutes(false),laneRoutes(true)]
function patrol(a,at){
 const path=defaultArena?lanes[at===undefined?+ruby:+!a.red][at===undefined?a.i%3:0]:routes[a.i%3]
 let time=(at??(180-clock))%path.reduce((n,s)=>n+s[0],0),i=0
 while(i<path.length-1&&time>=path[i][0])time-=path[i++][0]
 const [duration,mode,x,y,z]=path[i],prev=path[(i+path.length-1)%path.length]
 let u=time/duration,f=mode==='slide'?1-(1-u)**2:mode==='drop'?u*u:u
 let lift=mode==='jump'?.92:mode==='vault'?(defaultArena?.1:a.i===1?1.16:1.42):mode==='climb'?.48:0
 a.model.position.set(T.MathUtils.lerp(prev[2],x,f),T.MathUtils.lerp(prev[3],y,f)+4*lift*u*(1-u),T.MathUtils.lerp(prev[4],z,f))
 // Enter the center lane from the flanker’s own spawn, clear of the carrier.
 if(at!==undefined&&i<2)a.pos.z=4*(i===0?1:1-f)
 return {mode,u}
}
function animateRuby(model,mode,u,t,aim,recoil){
 const {body,legs,arms,grip,head,burst}=model.userData
 let height=.91,lean=0,bank=0,thigh=[0,0],bend=[0,0],splay=0
 const wave=Math.sin(Math.PI*u),step=Math.sin(t*10)
 const climbing=mode==='hang'||mode==='climb'
 const bracing=mode==='vault'&&wave>.43
 model.userData.support.visible=bracing
 for(let i=5;i<10;i++)arms.children[i].visible=!bracing
 model.userData.supportHand.visible=!bracing
 grip.visible=climbing;arms.visible=!climbing
 if(mode==='sprint'){
  height=.83+.045*Math.abs(step);lean=.32
  thigh=[-.32+step*.75,-.32-step*.75];bend=[.58+.45*step,.58-.45*step]
 }else if(mode==='mount'){
  height=.84;lean=.22;thigh=[-.4,-.17];bend=[.68,.38]
 }else if(mode==='jump'||mode==='drop'){
  lean=.17;thigh=[-1.26*wave,.22*wave];bend=[1.3*wave,1.13*wave]
 }else if(mode==='slide'){
  height=.29+.53*(1-u)**5;lean=-.44;splay=.34
  thigh=[-1.37,-1.16];bend=[2.36,.21]
 }else if(mode==='prone'){
  height=.18;lean=1.34;thigh=[1.42,1.38];bend=[.32,.19];splay=.13
 }else if(mode==='vault'){
  height=.91-.43*wave;lean=.26*wave;bank=-.84*wave
  thigh=[-.42*wave,-.87*wave];bend=[.72*wave,.38*wave];splay=.21*wave
 }else if(climbing){
  height=.91;lean=.13;thigh=[-.87+.12*step,-.1];bend=[1.08,.42]
  if(mode==='climb'){lean+=.47*wave;height-=.24*u}
 }
 body.position.y=height;body.rotation.set(lean-recoil*.17,0,bank)
 head.rotation.x=-lean*.84
 legs.forEach((leg,i)=>{
  leg.position.y=height
  leg.rotation.set(thigh[i],0,(i?1:-1)*splay+bank*1.22)
  leg.userData.knee.rotation.x=bend[i]
 })
 arms.rotation.x=aim-lean+.16*recoil
 burst.visible=recoil>.62
 model.updateMatrixWorld(true)
}
// Test the moving body parts, excluding the rifle and muzzle flash.
const localRay=new T.Ray(),inverse=new T.Matrix4()
function rubyHit(model,limit){
 model.traverseVisible(m=>{
  if(!m.isMesh||m.parent===model.userData.arms&&m.userData.weapon)return
  const g=m.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  localRay.copy(ray).applyMatrix4(inverse.copy(m.matrixWorld).invert())
  if(localRay.intersectBox(g.boundingBox,tmp))
   limit=Math.min(limit,tmp.applyMatrix4(m.matrixWorld).distanceTo(ray.origin))
 })
 return limit
}

// The round owns one objective. A dropped case stays in play until a Raider recovers it.
const player={name:'YOU',get red(){return ruby},get pos(){return p},get hp(){return hp},set hp(v){hp=v}}
const roster=[player,...bots],score=[0,0],WIN=5,ROUND=120,FUSE=40,PLANT=5,DEFUSE=5,CODE_LENGTH=4,CODE_TIME=5,BUY_TIME=15
let started=false,between=0,elapsed=0,outcome='',sites,siteRadius,planSite,watching=null,navigation,codePanel=null
let credits=8500,buying=false,buyRemaining=0,utility={smoke:0,flash:0,fire:0},grenades=[],flashFx=0
const utilityFx=new T.Group();scene.add(utilityFx)
let bomb
const playing=()=>active&&!between&&hp>0&&!over
const teamCount=red=>roster.filter(a=>a.red===red&&a.hp>0).length
const siteName=i=>i?'B':'A'
const siteOf=a=>a.pos.y<.1?sites.findIndex(s=>s.distanceTo(a.pos)<=siteRadius):-1
const device=new T.Group()
scene.add(device)
part(device,0,.11,0,.72,.20,.44,0x202b3d)
part(device,0,.22,.005,.64,.025,.36,0x0a1a2b)
const phoneScreen=part(device,0,.238,.005,.50,.014,.22,0x59d4e8)
part(device,0,.248,-.16,.34,.025,.03,0x182638)
for(const x of [-.11,0,.11])for(const z of [-.105,-.045,.015])part(device,x,.251,z,.055,.018,.026,0x6c8ea1)
for(const side of [-1,1])part(device,side*.31,.14,0,.035,.15,.37,0x0c1421)
const beacon=part(device,0,.28,.16,.10,.035,.05,0xff4635)
beacon.material=new T.MeshBasicMaterial({color:0xff3526})
device.visible=false
const phoneCanvas=document.createElement('canvas');phoneCanvas.width=512;phoneCanvas.height=256
const phoneCtx=phoneCanvas.getContext('2d'),phoneTexture=new T.CanvasTexture(phoneCanvas)
phoneTexture.colorSpace=T.SRGBColorSpace;phoneScreen.material=new T.MeshBasicMaterial({map:phoneTexture})
function updateDeviceScreen(text='ARM',state='idle'){
 phoneCtx.fillStyle='#06131c';phoneCtx.fillRect(0,0,512,256)
 const blue=state==='defusing'||state==='defused',done=state==='armed'||state==='defused'
 phoneCtx.fillStyle=blue?'#58b9ff':state==='arming'||state==='armed'?'#ff5368':'#c9ff71'
 phoneCtx.font='bold 46px monospace';phoneCtx.textAlign='center';phoneCtx.fillText(done?state.toUpperCase():text,256,155)
 phoneCtx.fillStyle=blue?'#58b9ff':state==='arming'||state==='armed'?'#ff5368':'#49b9d3';phoneCtx.font='bold 18px sans-serif';phoneCtx.fillText(state==='defusing'?'DEFUSING...':state==='defused'?'SECURED / DEFUSED':state==='arming'?'ARMING...':state==='armed'?'FULLY ARMED':'SECURE LINK',256,42)
 phoneTexture.needsUpdate=true
}
updateDeviceScreen()
function grenadeColor(type){return ruby?({smoke:0x9b2c2c,flash:0xe53e3e,fire:0xff4d4d}[type]):({smoke:0x1b365d,flash:0x2b6cb0,fire:0x4299e1}[type])}
function useUtility(type){
 if(!playing()||buying||utility[type]<=0)return
 utility[type]--
 const dir=cam.getWorldDirection(new V());dir.y=0;if(dir.lengthSq()<.01)dir.set(0,0,-1);dir.normalize()
 const pos=p.clone().addScaledVector(dir,Math.min(8,3.2+Math.max(0,p.y)*1.6));pos.y=0
 const material=new T.MeshBasicMaterial({color:grenadeColor(type),transparent:true,opacity:type==='smoke'?.25:.8,depthWrite:false})
 const mesh=new T.Mesh(new T.SphereGeometry(type==='smoke'?1.7:.65,18,12),material);mesh.position.copy(pos);mesh.scale.y=type==='smoke'?.8:.16;utilityFx.add(mesh)
 const life=type==='smoke'?12:5;grenades.push({type,pos,mesh,life,max:life})
 if(type==='flash'){flashFx=1;message('FLASH OUT');sound(1050)}else message(type==='smoke'?'SMOKE DEPLOYED':'FIRE DEPLOYED')
}
function updateUtilities(dt){
 flashFx=Math.max(0,flashFx-dt);$('flashFx').style.opacity=flashFx?Math.min(1,flashFx*2):0
 for(let i=grenades.length-1;i>=0;i--){
  const g=grenades[i];g.life-=dt
  if(g.type==='fire'){
   for(const a of roster)if(a.hp>0&&a.pos.distanceTo(g.pos)<2.1){a.hp-=dt*18;if(a.hp<=0)takeDown(a)}
  }
  if(g.life<=0){utilityFx.remove(g.mesh);g.mesh.material.dispose();grenades.splice(i,1)}
  else if(g.type==='smoke')g.mesh.material.opacity=.11+.14*Math.min(1,g.life/2)
 }
}
function inSmoke(a,b){return grenades.some(g=>g.type==='smoke'&&g.pos.distanceTo(a.pos)<2.2&&g.pos.distanceTo(b.pos)<2.2)}
function updateBuyHUD(){
 const panel=$('buyMenu');panel.hidden=!active||!buying
 if(panel.hidden)return
 const t=Math.max(0,Math.ceil(buyRemaining));$('buyClock').textContent='0:'+String(t).padStart(2,'0');$('buyCredits').textContent='$'+credits.toLocaleString()
 $('buyLoadout').textContent=kit[slot].name;$('buyRemainingCredits').textContent='$'+credits.toLocaleString()
 $('smokeCount').textContent=utility.smoke;$('flashCount').textContent=utility.flash;$('fireCount').textContent=utility.fire
}
function closeBuy(){if(!buying)return;buying=false;$('buyMenu').hidden=true;message('BUY PHASE ENDED')}
function buyWeapon(next){
 if(!buying)return
 const price=[2900,1200,0,4500][next]
 if(next>0&&credits<price){message('INSUFFICIENT CREDITS');return}
 if(next>0)credits-=price
 equip(next);ammo=kit[next].mag;magazines[next]=ammo;message(kit[next].name+' PURCHASED')
 updateBuyHUD()
}
function buyUtility(type){
 if(!buying)return
 const price={smoke:300,flash:200,fire:450}[type]
 if(credits<price){message('INSUFFICIENT CREDITS');return}
 credits-=price;utility[type]++;message(type.toUpperCase()+' GRENADE PURCHASED');updateBuyHUD()
}

// Walkable ground graph shared by bots. Route searches are cached per destination.
function groundGraph(){
 const cell=.38,size=225,mid=112,coords=new Map(),edges=new Map()
 const blockers=solids.filter(b=>b.t>.01&&b.y<1.8)
 const key=v=>Math.round(v.x/cell)+mid+(Math.round(v.z/cell)+mid)*size
 const free=v=>!blockers.some(b=>touches(b,v,.32))
 const test=new V()
 for(let j=-68;j<=68;j++)for(let i=-105;i<=105;i++){
  if(!defaultArena&&(Math.abs(i)>39||Math.abs(j)>37))continue
  test.set(i*cell,0,j*cell)
  if(free(test))coords.set(key(test),test.clone())
 }
 for(const k of coords.keys()){
  const list=[]
  for(const dx of [0,1,-1])for(const dz of [0,size,-size]){
   if(!dx&&!dz)continue
   if(coords.has(k+dx)&&coords.has(k+dz)&&coords.has(k+dx+dz))list.push(k+dx+dz)
  }
  edges.set(k,list)
 }
 function nearest(v){
  const k=key(v)
  if(coords.has(k))return k
  let best,limit=Infinity
  for(const [index,q] of coords){
   const d=q.distanceToSquared(v)
   if(d<limit){best=index;limit=d}
  }
  return best
 }
 const fields=new Map()
 function field(to){
  const dest=nearest(to)
  if(fields.has(dest))return fields.get(dest)
  const dist=new Int32Array(size*size).fill(-1),queue=[dest]
  dist[dest]=0
  for(let i=0;i<queue.length;i++){
   const n=queue[i]
   for(const adj of edges.get(n))if(dist[adj]<0){
    dist[adj]=dist[n]+1;queue.push(adj)
   }
  }
  if(fields.size>24)fields.clear()
  fields.set(dest,dist);return dist
 }
 function walk(a,to,dt,speed){
  const pos=a.pos,dist=field(to),start=nearest(pos)
  if(dist[start]<0)return false
  let budget=speed*dt,k=start
  if(a.node==null||!coords.has(a.node))a.node=start
  while(budget>0){
   const target=coords.get(a.node),d=pos.distanceTo(target)
   if(d>budget){pos.lerp(target,budget/d);break}
   pos.copy(target);budget-=d;k=a.node
   if(!dist[k])return false
   let best=Infinity,next
   for(const n of edges.get(k)){
    if(dist[n]!==dist[k]-1)continue
    const q=coords.get(n)
    let cost=q.distanceTo(to)
    for(const other of bots)if(a!==other&&other.hp>0)cost+=Math.max(0,1.05-other.pos.distanceTo(q))*2.4
    if(cost<best){next=n;best=cost}
   }
   if(next==null)return false
   a.node=next
  }
  return true
 }
 function safe(v){
  // Keep a fallen case reachable even when the carrier was hanging over a ledge.
  const dist=field(sites[0])
  let best,limit=Infinity
  for(const [k,q] of coords)if(dist[k]>=0){
   const d=q.distanceToSquared(v);if(d<limit){best=q;limit=d}
  }
  return best.clone()
 }
 return {walk,safe,field,nearest}
}
function configureMap(){
 sites=defaultArena?[new V(0,0,-201/13),new V(0,0,202/13)]:[new V(-5.7,0,0),new V(5.7,0,0)]
 siteRadius=defaultArena?3:1.95
 navigation=groundGraph()
}
function resetRound(){
 closeCodePanel()
 for(const g of grenades){utilityFx.remove(g.mesh);g.mesh.material.dispose()};grenades=[];flashFx=0
 buying=true;buyRemaining=BUY_TIME;utility={smoke:0,flash:0,fire:0}
 spawn();keys={};fire=false;watching=null;between=0;elapsed=0;clock=ROUND;outcome='';notice=0
 $('status').textContent='';$('result').hidden=true
 planSite=(score[0]+score[1])%2
 const ranks=[0,0]
 for(const a of bots){
  const rank=a.ally?1+ranks[+a.red]++:ranks[+a.red]++
  a.rank=rank;a.hp=100;a.wait=.6+.17*rank;a.recoil=0;a.target=null;a.scan=0;a.node=null;a.moving=false;a.flank=false
  a.model.visible=true;a.label.hidden=true
  const side=a.red?1:-1
  if(defaultArena)a.pos.set(side*(33.38+(rank%2)*.95),0,[0,-2.1,2.1,-4,4][rank])
  else a.pos.set([-2.6,2.6,-1.3,1.3,0][rank],0,-side*7.8)
  a.model.rotation.y=defaultArena?-side*Math.PI/2:(a.red?0:Math.PI)
  a.order=a.red?(rank===3?1-planSite:planSite):rank%2
  a.guard=guardPoint(a,a.order)
  a.roaming=defaultArena&&rank===4
  a.model.updateMatrixWorld(true)
 }
 bomb={carrier:ruby?player:bots.find(a=>a.red&&a.rank===0),pos:null,planted:false,site:-1,user:null,progress:0,code:String(Math.floor(1000+Math.random()*9000)),entry:''}
 device.visible=false
 updateDeviceScreen()
 $('roundLabel').textContent='ROUND '+(score[0]+score[1]+1)+'  /  FIRST TO '+WIN
}
function guardPoint(a,index){
 const center=sites[index],angle=(a.rank*.87-.95)+(a.red?0:Math.PI)
 const range=(defaultArena?3.9:2.15)+.28*(a.rank%2)
 return navigation.safe(center.clone().add(new V(Math.cos(angle)*range,0,Math.sin(angle)*range)))
}
function releaseUse(){
 bomb.user=null;bomb.progress=0
}
function closeCodePanel(){
 codePanel=null
 const panel=$('codePanel');if(panel)panel.hidden=true
}
function openCodePanel(mode){
 if(!playing()||!bomb)return
 if(mode==='plant'&&!ruby||mode==='defuse'&&ruby)return
 codePanel={mode,entry:'',expected:mode==='plant'?bomb.code:bomb.code.split('').reverse().join(''),progress:0,phase:'active',completeTimer:0,bad:false}
 $('codePanel').hidden=false
 $('codePanel').className=mode==='plant'?'arm':'defuse'
 $('codeTitle').textContent=mode==='plant'?'PHONE ARMER':'PHONE DEFUSER'
 $('codeSub').textContent=mode==='plant'?'RUBY RAIDERS  /  ARMING':'SAPPHIRE SOLDIERS  /  DEFUSING'
 $('codeHint').innerHTML=mode==='plant'?'ARMING...  ·  HOLD <kbd>G</kbd>':'DEFUSING...  ·  HOLD <kbd>G</kbd>'
 updateDeviceScreen(bomb.code,mode==='plant'?'arming':'defusing')
 $('codeDisplay').classList.remove('bad')
 updateCodePanel()
}
function updateCodePanel(){
 if(!codePanel)return
 $('codeDisplay').textContent=codePanel.entry.padEnd(CODE_LENGTH,'•')
}
function plantFromPlayer(){
 if(!bomb||bomb.carrier!==player)return
 bomb.site=siteOf(player);bomb.carrier=null;bomb.pos=player.pos.clone();bomb.pos.y=0
 bomb.planted=true;clock=FUSE;releaseUse();updateDeviceScreen(bomb.code,'armed')
 for(const a of bots)a.guard=guardPoint(a,bomb.site)
 closeCodePanel();message('PHONE PLANTED  /  '+siteName(bomb.site));sound(700)
}
function animateCodePanel(dt){
 if(!codePanel)return
 if(codePanel.phase==='active'){
  if(!keys.KeyG){closeCodePanel();return}
  codePanel.progress=Math.min(1,codePanel.progress+dt/CODE_TIME)
  const count=Math.min(CODE_LENGTH,Math.floor(codePanel.progress*(CODE_LENGTH+1)))
  codePanel.entry=codePanel.expected.slice(0,count)
  updateCodePanel();updateDeviceScreen(bomb.code,codePanel.mode==='plant'?'arming':'defusing')
  if(codePanel.progress>=1){
   codePanel.phase='complete';codePanel.completeTimer=.72
   $('codeDisplay').textContent=codePanel.mode==='plant'?'ARMED':'DEFUSED'
   $('codeHint').innerHTML=codePanel.mode==='plant'?'ARMED  ·  DEVICE READY':'DEFUSED  ·  SITE SECURED'
   updateDeviceScreen(bomb.code,codePanel.mode==='plant'?'armed':'defused')
  }
 }else if((codePanel.completeTimer-=dt)<=0){
  if(codePanel.mode==='plant')plantFromPlayer()
  else {closeCodePanel();finishRound(false,'BOMB DEFUSED')}
 }
}
function takeDown(a){
 a.hp=0
 if(a===bomb.user)releaseUse()
 if(a===bomb.carrier){
  bomb.carrier=null;bomb.pos=navigation.safe(a.pos)
  message('BOMB DROPPED')
 }
 if(a===player){
  closeCodePanel()
  fire=aiming=false;zoom=0;keys={};state=null;damage=.3
  message('DOWN  /  SPECTATING')
 }else{
  a.model.visible=false;a.label.hidden=true
 }
}
function finishRound(red,reason){
 if(over||between)return
 score[+red]++
 closeCodePanel();releaseUse();fire=aiming=false;zoom=0;keys={};between=4
 outcome=reason
 const won=ruby===red
 credits+=won?3500:1900
 over=score[+red]===WIN
 $('result').hidden=false
 $('result').innerHTML='<small>'+(red?'RUBY RAIDERS':'SAPPHIRE SOLDIERS')+' · '+reason+'</small><strong>'+(over?(won?'MATCH VICTORY':'MATCH DEFEAT'):(won?'ROUND WON':'ROUND LOST'))+'</strong>'
 $('status').textContent='';notice=0
 sound(won?760:125)
 if(over)pause()
}
function canUse(a){
 if(a.hp<=0||a.pos.y>.1)return false
 if(a===player&&(state||vy||slide||reload||fire||keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD))return false
 return bomb.planted?!a.red&&a.pos.distanceTo(bomb.pos)<1.85:a===bomb.carrier&&siteOf(a)>=0
}
function tickObjective(dt){
 if(between||over)return
 const blueAlive=teamCount(false),redAlive=teamCount(true)
 if(!blueAlive){finishRound(true,'DEFENDERS DOWN');return}
 if(!redAlive&&!bomb.planted){finishRound(false,'ATTACKERS DOWN');return}
 const before=clock
 clock-=dt
 if(codePanel){animateCodePanel(dt);if(codePanel)return}
 if(!bomb.carrier&&!bomb.planted){
  const found=roster.find(a=>a.red&&a.hp>0&&a.pos.distanceTo(bomb.pos)<1.22)
  if(found){bomb.carrier=found;bomb.pos=null;message(found===player?'BOMB RECOVERED':found.name+' HAS THE BOMB')}
 }
 if(bomb.planted&&Math.floor(before)!==Math.floor(clock))sound(clock<10?940:560)
 // Manual interaction takes priority when a teammate has started a defuse.
 let user=null
 if(bomb.user!==player&&bomb.user&&canUse(bomb.user))user=bomb.user
 if(!user)user=bots.find(a=>canUse(a))||null
 if(user!==bomb.user){releaseUse();bomb.user=user;updateDeviceScreen(bomb.code,bomb.planted?'defusing':'arming')}
 const required=bomb.planted?DEFUSE:PLANT
 if(user){
  bomb.progress+=Math.min(dt,before)
  if(bomb.progress+1e-7>=required){
   if(bomb.planted){updateDeviceScreen(bomb.code,'defused');finishRound(false,'BOMB DEFUSED');return}
   if(user===player){plantFromPlayer();return}
   bomb.site=siteOf(user);bomb.carrier=null;bomb.pos=user.pos.clone();bomb.pos.y=0
 bomb.planted=true;clock=FUSE;releaseUse();updateDeviceScreen(bomb.code,'armed')
   for(const a of bots)a.guard=guardPoint(a,bomb.site)
   message('PHONE PLANTED  /  '+siteName(bomb.site));sound(700)
   return
  }
 }
 if(clock<=0){
  if(bomb.planted)sound(82)
  finishRound(bomb.planted,bomb.planted?'BOMB DETONATED':'TIME EXPIRED')
 }
}
function updateObjectiveHUD(){
 const carry=bomb.carrier===player,alive=hp>0
 const eye=watching?.pos||p
 const distance=bomb.pos?Math.round(eye.distanceTo(bomb.pos)):0
 const title=bomb.planted?'PHONE AT '+siteName(bomb.site)+'  ·  '+distance+' m':!bomb.carrier?'PHONE DROPPED':carry?'CARRYING PHONE':ruby?'ESCORT '+bomb.carrier.name:'DEFEND A + B'
 $('mission').textContent=title
 $('mission').classList.toggle('urgent',bomb.planted)
 $('sapphireCount').textContent=teamCount(false)
 $('rubyCount').textContent=teamCount(true)
 $('time').style.color=bomb.planted?'#ff8e77':'white'
 $('task').textContent=ruby?'Plant at A or B, then defend the bomb.':'Protect A and B. Defuse any planted bomb.'
 const work=bomb.user
 let hint=''
 if(!between&&alive&&canUse(player))hint='<kbd>G</kbd> ENTER '+(bomb.planted?'REVERSE CODE TO DEFUSE':'ARM CODE TO PLANT AT '+siteName(siteOf(player)))
 else if(!between&&alive&&!state&&((carry&&siteOf(player)>=0)||(bomb.planted&&!ruby&&p.distanceTo(bomb.pos)<1.85)))hint='STOP MOVING TO '+(carry?'ENTER ARM CODE':'ENTER REVERSE CODE')
 if(!alive||bomb.user===player)$('prompt').textContent=''
 else if(hint)$('prompt').innerHTML=hint
 $('use').hidden=!work||!!between||!!codePanel
 if(work){
  $('useText').textContent=(work===player?'YOU':work.name)+(bomb.planted?' · DEFUSING':' · PLANTING')
  $('useBar').style.width=100*bomb.progress/(bomb.planted?DEFUSE:PLANT)+'%'
  if(work.red!==ruby&&!bomb.planted)$('use').hidden=true
 }
 device.visible=!!bomb.pos
 const mark=$('deviceMark')
 mark.hidden=true
 if(device.visible){
  device.position.copy(bomb.pos)
  beacon.material.color.set(bomb.planted&&clock%1<.6?0xff2638:0xffce52)
  if(active&&!between&&(bomb.planted||ruby)&&distance>2){
   const point=bomb.pos.clone().add(new V(0,.65,0)).project(cam)
   if(Math.abs(point.x)<.90&&Math.abs(point.y)<.58&&Math.abs(point.z)<1){
    mark.hidden=false
    mark.style.left=(point.x+1)*50+'%'
    mark.style.top=(1-point.y)*50+'%'
    mark.textContent=(bomb.planted?siteName(bomb.site):'BOMB')+' · '+distance+' m'
   }
  }
 }
 $('watch').textContent=hp<=0&&!between?(watching?'SPECTATING  ·  '+watching.name:'WAITING FOR ROUND END'):''
 $('hud').classList.toggle('down',!alive)
 if(between)$('prompt').textContent=over?'':'NEXT ROUND IN '+Math.ceil(between)
}
function headOf(a){
 return a===player?cam.position:a.pos.clone().add(new V(0,1.55,0))
}
function clearSight(a,b){
 const from=headOf(a),v=headOf(b).clone().sub(from),d=v.length()
 return d<34&&!inSmoke(a,b)&&obstruction(from,v.normalize())>=d-.02
}
function chooseTarget(a){
 let best=null,range=Infinity
 for(const other of roster){
  if(other.red===a.red||other.hp<=0)continue
  const distance=a.pos.distanceTo(other.pos)
  if(distance<range&&clearSight(a,other)){range=distance;best=other}
 }
 return best
}
function advance(a,dt){
 if(!dt)return {mode:'aim',u:0}
 const recovery=a.red&&!bomb.planted&&!bomb.carrier
 const rush=recovery||bomb.planted&&!a.red||a===bomb.carrier
 // A flanker can finish traversing the mid window before joining the retake.
 if(a.roaming){
  const air=a.pos.y>.02
  if(!air&&(elapsed>14||bomb.planted||recovery))a.roaming=false
  else return patrol(a,elapsed)
 }
 let goal=a.guard
 if(recovery)goal=bomb.pos
 else if(a===bomb.carrier)goal=sites[planSite]
 else if(bomb.planted&&!a.red){
  goal=bomb.user&&bomb.user!==a?a.guard:bomb.pos
 }else if(a.red&&!bomb.planted&&bomb.carrier===player&&siteOf(player)>=0&&a.order!==siteOf(player)){
  a.order=siteOf(player);goal=a.guard=guardPoint(a,a.order)
 }
 const range=a.pos.distanceTo(goal)
 const stop=a===bomb.user||canUse(a)||range<(rush?.55:.47)||(!rush&&a.target&&range<7)
 let moving=false
 if(!stop&&dt>0&&elapsed>.12*a.rank){
  moving=navigation.walk(a,goal,dt,rush?4.75:4.12)
 }
 return {mode:a===bomb.user?'mount':moving?'sprint':'aim',u:0}
}
function bot(a,dt){
 if(a.hp<=0){a.label.hidden=true;a.model.visible=false;return}
 if(dt>0&&(a.scan-=dt)<=0){
  a.scan=.19+Math.random()*.1
  a.target=chooseTarget(a)
 }
 if(a.target?.hp<=0)a.target=null
 const pos=a.pos,was=pos.clone()
 const {mode,u}=advance(a,dt)
 const climbing=mode==='hang'||mode==='climb'
 if(climbing)a.model.rotation.y=a.red?Math.PI:0
 else if(a.target)a.model.rotation.y=Math.atan2(a.target.pos.x-pos.x,a.target.pos.z-pos.z)
 else if(was.distanceToSquared(pos)>.000001)a.model.rotation.y=Math.atan2(pos.x-was.x,pos.z-was.z)
 a.recoil=Math.max(0,a.recoil-dt*6)
 const rig=a.model.userData
 const aim=a.target?Math.atan2(headOf(a).y-headOf(a.target).y,Math.max(.2,a.target.pos.distanceTo(pos))):a===bomb.user?.78:.27
 animateRuby(a.model,mode,u,elapsed,aim,a.recoil)
 if(dt>0&&(a.wait-=dt)<=0&&a.target&&a!==bomb.user&&!climbing&&mode!=='drop'&&mode!=='vault'){
  const target=a.target
  if(!clearSight(a,target))return
  const muzzle=rig.burst.getWorldPosition(new V()),line=headOf(target).clone().sub(muzzle)
  if(obstruction(muzzle,line.clone().normalize())<line.length()-.02)return
  a.recoil=1;a.wait=.48+Math.random()*.39
  const accuracy=target===player&&state?.mode==='mount'?.26:mode==='sprint'?.35:.53
  if(Math.random()<accuracy){
   const amount=target===player&&hero===1&&buff>0?6:17
   target.hp-=amount
   if(target===player){damage=.28;sound(100)}
   else target.recoil=.41
   if(target.hp<=0)takeDown(target)
  }
 }
}
function spectator(){
 if(hp>0)return
 if(!watching||watching.hp<=0)watching=bots.find(a=>a.ally&&a.hp>0)
 if(!watching)return
 cam.position.copy(headOf(watching))
 cam.rotation.set(-.08,watching.model.rotation.y+Math.PI,0,'YXZ')
 cam.fov=69;cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function displayBots(){
 for(const a of bots){
  a.model.visible=a.hp>0&&a!==watching
  a.label.hidden=true
  if(!a.model.visible||!started||between)continue
  const head=a.model.userData.head.localToWorld(new V(0,.11,.095))
  const dir=head.clone().sub(cam.position),d=dir.length()
  const point=head.add(new V(0,.42,0)).project(cam)
  if(Math.abs(point.z)>1||Math.abs(point.x)>1||Math.abs(point.y)>1||d>42&&zoom<.5||obstruction(cam.position,dir.normalize())<d-.02)continue
  a.label.hidden=false
  a.label.style.left=(point.x+1)*50+'%';a.label.style.top=(1-point.y)*50+'%'
  a.label.firstElementChild.style.width=a.hp*.55+'px'
  a.label.firstElementChild.style.background=a.red?'#ff374f':'#228aff'
  a.label.firstChild.nodeValue=(a.ally?'◆ ':'')+a.name
 }
}
function mapMarkers(canvas,mini){
 const ctx=canvas.getContext('2d')
 ctx.save()
 if(mini){ctx.scale(canvas.width/1100,canvas.height/700);ctx.translate(-90,-10)}
 const dot=(v,c,r)=>{
  ctx.fillStyle=c;ctx.beginPath();ctx.arc(v.x*13+640,v.z*13+360,r,0,Math.PI*2);ctx.fill()
 }
 for(const a of bots)if(a.ally&&a.hp>0&&a!==watching)dot(a.pos,ruby?'#ff7582':'#66ccff',mini?10:6)
 if(bomb.pos&&(bomb.planted||ruby))dot(bomb.pos,bomb.planted?'#ff3328':'#fff160',mini?16:11)
 ctx.restore()
}
configureMap()
resetRound()
function changeTeam(){
 if(active||started&&!over)return
 ruby=!ruby
 document.body.classList.toggle('ruby',ruby)
 $('side').textContent=ruby?'RUBY RAIDERS':'SAPPHIRE SOLDIERS'
 models.forEach(w=>w.model.visible=false)
 models=arsenals[Number(ruby)]
 equip(slot)
 for(const bot of bots){
  scene.remove(bot.model)
  bot.model=bot.uniforms[+!bot.red]
  scene.add(bot.model)
 }
 resetRound()
 idle=false
}
$('teamSwitch').onclick=changeTeam
function switchArena(){
 if(active||started&&!over)return
 defaultArena=!defaultArena;loadMap()
 $('arena').textContent=defaultArena?'MERIDIAN':'SOLARA'
 $('floorPlan').hidden=true;$('showPlan').hidden=!defaultArena
 configureMap();resetRound();idle=false
}
$('mapSwitch').onclick=switchArena
function showPlan(){
 if(!defaultArena)return
 $('floorPlan').hidden=!$('floorPlan').hidden
 if(!$('floorPlan').hidden){drawPlan($('mapView'),watching?.pos||p,cam.rotation.y);mapMarkers($('mapView'),false)}
}
$('showPlan').onclick=showPlan
$('floorPlan').onclick=showPlan
function pause(){
 $('floorPlan').hidden=true;$('options').hidden=started&&!over
 if(bomb.user===player)releaseUse()
 active=false;buying=false;$('buyMenu').hidden=true;aiming=false;fire=false;keys={};$('menu').hidden=false;$('start').textContent=over?'REMATCH  ›':'RESUME  ›'
 document.exitPointerLock?.()
}
$('start').onclick=()=>{
 if(over){score.fill(0);over=false;resetRound()}
 started=true
 $('floorPlan').hidden=true
 $('teams').hidden=$('guide').hidden=true;active=true;$('menu').hidden=true;audio??=new AudioContext()
 document.body.requestPointerLock?.()?.catch(()=>{})
}
$('buyPistol').onclick=()=>buyWeapon(2)
$('buySmg').onclick=()=>buyWeapon(1)
$('buyRifle').onclick=()=>buyWeapon(0)
$('buySniper').onclick=()=>buyWeapon(3)
$('buySmoke').onclick=()=>buyUtility('smoke')
$('buyFlash').onclick=()=>buyUtility('flash')
$('buyFire').onclick=()=>buyUtility('fire')
document.onpointerlockchange=()=>{if(!document.pointerLockElement&&active)pause()}
onblur=()=>{if(active)pause()}
// Inspection reuses gameplay meshes without modifying the equipped slot or ammunition.
const studio=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.01,12)
const backdrop=document.createElement('canvas')
backdrop.width=backdrop.height=512
const ctx=backdrop.getContext('2d'),gradient=ctx.createRadialGradient(256,201,12,256,256,375)
gradient.addColorStop(0,'#f5f8fb');gradient.addColorStop(1,'#adbdcb')
ctx.fillStyle=gradient;ctx.fillRect(0,0,512,512)
studio.background=new T.CanvasTexture(backdrop);studio.background.colorSpace=T.SRGBColorSpace
const keyLight=new T.DirectionalLight(0xfff4de,2.04)
keyLight.position.set(3,4,-2)
studio.add(keyLight,rim.clone(),new T.HemisphereLight(0xfffeff,0xc1cce1,1.6))
const studioModels=arsenals.map(set=>set.map(w=>{
 const obj=w.body.clone()
 studio.add(obj);return obj
}))
const inspection={open:false,dirty:true,index:0,team:0,az:0,el:0,scale:1}
function chooseModel(i,team=inspection.team){
 Object.assign(inspection,{index:i,team,dirty:true,az:1.23,el:.22,scale:1})
 $('studioName').textContent=kit[i].name
 $('studioType').textContent=['ASSAULT RIFLE','SUBMACHINE GUN','SIDEARM','SNIPER RIFLE'][i]
 $('studioTeam').textContent=team?'RUBY RAIDERS':'SAPPHIRE SOLDIERS'
 $('studio').classList.toggle('red',!!team)
 for(let j=0;j<4;j++)$('slots').children[j].classList.toggle('chosen',i===j)
 for(const object of studio.children)if(object.isGroup)object.visible=false
 studioModels[team][i].visible=true
}
function drawStudio(){
 if(!inspection.dirty)return
 const {index:i,scale,az,el}=inspection
 const target=new V(0,[-.054,-.09,-.103,-.002][i],[-.135,-.027,-.036,-.329][i])
 const aspect=innerWidth/innerHeight
 const width=Math.max([2.34,1.8,1.04,2.94][i],[1.33,1.2,.985,1.32][i]*aspect)/scale
 lens.left=-width/2;lens.right=width/2;lens.top=width/2/aspect;lens.bottom=-lens.top
 lens.position.setFromSphericalCoords(5,Math.PI/2-el,az).add(target)
 lens.lookAt(target);lens.updateProjectionMatrix()
 r.clear();r.render(studio,lens)
 inspection.dirty=false
}
function toggleStudio(){
 if(active)pause()
 inspection.open=!inspection.open
 idle=false
 $('studio').hidden=!inspection.open;$('hud').hidden=inspection.open
 if(inspection.open)chooseModel(slot,Number(ruby))
}
$('openStudio').onclick=$('closeStudio').onclick=toggleStudio
$('switchFinish').onclick=()=>chooseModel(inspection.index,1-inspection.team)
for(let i=0;i<4;i++)$('slots').children[i].onclick=()=>chooseModel(i)
let drag
$('studio').onpointerdown=e=>{
 if(e.target.closest('button'))return
 $('studio').setPointerCapture(e.pointerId)
 drag=[e.clientX,e.clientY,inspection.az,inspection.el]
}
$('studio').onpointermove=e=>{
 if(!drag)return
 inspection.az=drag[2]-(e.clientX-drag[0])*.009
 inspection.el=clamp(drag[3]+(e.clientY-drag[1])*.009,-1.52,1.52)
 inspection.dirty=true
}
$('studio').onlostpointercapture=()=>drag=null
addEventListener('resize',()=>inspection.dirty=true)

onkeydown=e=>{
 if(e.code==='Tab')e.preventDefault()
 if(e.repeat)return
 if(codePanel){
  e.preventDefault()
  if(e.code==='Escape'){closeCodePanel();return}
  return
 }
 if(buying){
  if(e.code==='KeyB'||e.code==='Escape')closeBuy()
  return
 }
 if(e.code==='KeyV'){$('floorPlan').hidden=true;toggleStudio();return}
 if(inspection.open){
  if(e.code==='Escape')toggleStudio()
  if(e.code==='KeyT')chooseModel(inspection.index,1-inspection.team)
  if(['1','2','3','4'].includes(e.key))chooseModel(Number(e.key)-1)
  return
 }
 if(e.code==='Tab'){showPlan();return}
 if(!$('floorPlan').hidden){if(e.code==='Escape')showPlan();return}
 if(e.code==='KeyM'){switchArena();return}
 if(active&&['1','2','3','4'].includes(e.key)){swap(+e.key-1);return}
 if(e.code==='KeyT'){changeTeam();return}
 if(e.code==='KeyH'){if(active){pause();$('guide').hidden=false}else $('guide').hidden=!$('guide').hidden;$('teams').hidden=$('guide').hidden;idle=false;return}
 if(e.code==='KeyG'&&playing()){
  if(bomb.planted&&canUse(player)){keys.KeyG=true;openCodePanel('defuse');return}
  if(!bomb.planted&&bomb.carrier===player&&canUse(player)){keys.KeyG=true;openCodePanel('plant');return}
 }
 if(e.code==='Escape'&&active)pause()
 if(['1','2','3'].includes(e.key)&&!active&&(!started||over)){hero=+e.key-1;spawn();message(heroes[hero][0]);return}
 if(e.code==='Digit5')useUtility('smoke')
 if(e.code==='Digit6')useUtility('flash')
 if(e.code==='Digit7')useUtility('fire')
 if(playing()){keys[e.code]=true;action(e.code)}
}
onkeyup=e=>{keys[e.code]=false;if(e.code==='KeyG'&&codePanel?.phase==='active')closeCodePanel();if(e.code==='Tab')$('floorPlan').hidden=true}
onwheel=e=>{
 if(!inspection.open){swap((slot+Math.sign(e.deltaY)+4)%4);return}
 inspection.scale=clamp(inspection.scale*Math.exp(-e.deltaY*.0015),.64,3)
 inspection.dirty=true
}
onmousemove=e=>{if(active){yaw-=e.movementX*.0021*cam.fov/69;pitch=clamp(pitch-e.movementY*.0021*cam.fov/69,-1.48,1.48)}}
oncontextmenu=e=>e.preventDefault()
onmousedown=e=>{if(playing()&&e.button===2)aiming=true;if(playing()&&bomb.user!==player&&$('floorPlan').hidden&&e.button===0){fire=true;if(cd<=0&&!reload)shoot()}}
onmouseup=e=>{if(e.button===2)aiming=false;else fire=false}
let last=performance.now(),idle=false
addEventListener("resize",()=>idle=false)
function frame(now){
 requestAnimationFrame(frame)
 if(inspection.open){drawStudio();last=now;return}
 if(idle&&!active&&notice<=0&&$('teams').hidden){last=now;return}
 idle=!active
 let dt=active?Math.min(.08,(now-last)/1000):0;last=now
 let h=heroes[hero]
 if(between){
  if(!over&&(between-=dt)<=0)resetRound()
 }else if(buying){
  buyRemaining-=dt
  if(buyRemaining<=0)closeBuy()
 }else{
  elapsed+=dt;cd-=dt;ability-=dt;buff-=dt;damage-=dt;hit-=dt
  if((notice-=(dt||.016))<=0)$('status').textContent=''
  if(reload&&(reload-=dt)<=0){reload=0;ammo=kit[slot].mag}
  if(hp>0)move(dt)
  if(playing()&&fire&&cd<=0&&!reload)shoot()
  for(const a of bots)bot(a,dt)
  if(dt>0)tickObjective(dt)
 }
 updateUtilities(buying?0:dt);updateBuyHUD()
 spectator();displayBots();updateObjectiveHUD()
 let t=Math.max(0,Math.ceil(clock))
 $('time').textContent=String(Math.floor(t/60)).padStart(2,0)+':'+String(t%60).padStart(2,0)
 $('blue').textContent=score[0];$('red').textContent=score[1]
 $('nameplate').textContent=h[0];$('role').textContent='Q  /  '+h[1];$('weapon').textContent=(slot+1)+' / '+kit[slot].name
 $('health').innerHTML=hp+' <em>/ '+h[3]+'</em>';$('life').style.width=hp/h[3]*100+'%'
 $('power').textContent=ability>0?Math.ceil(ability):'Q'
 $('rounds').innerHTML=(reload?'↻':ammo)+' <em>/ '+kit[slot].mag+'</em>'
 $('hurt').style.boxShadow=damage>0?'inset 0 0 110px #ef183ccc':''
 $('ret').style.color=hit>0?'#fe304c':'white'
 let kick=clamp((cd-kit[slot].delay)/Math.min(.16,kit[slot].delay)+1,0,1)
 let bob=(run?.043:.012)*(1-zoom),lower=reload?.16*Math.sin(Math.PI*reload/1.32):0
 const hip=slot===2?.175:.298
 gun.position.set(hip*(1-zoom)+bob*Math.sin(gait),T.MathUtils.lerp(slot===2?-.19:-.292,-kit[slot].sight,zoom)-lower+bob*Math.sin(2*gait),T.MathUtils.lerp(slot===2?-.786:-.86,slot===2?-.69:-.64,zoom)+kick*.044)
 if(state?.mode==='climb')gun.position.y-=.46*Math.sin(Math.PI*state.t)
 gun.rotation.set(.055*(1-zoom)+kick*.06,.205*(1-zoom),-lower*4-(run?.37:.055)*(1-zoom))
 if(state?.mode==='hang'&&!keys.KeyW)gun.position.y-=.15
 r.clear();r.render(scene,cam)
 view.fov=58;view.aspect=cam.aspect;view.near=.026;view.updateProjectionMatrix()
 const scoped=slot===3&&zoom>.8
 gun.visible=!scoped&&hp>0&&bomb.user!==player;$('scope').hidden=!scoped
 r.clearDepth();r.render(hands,view);flash.visible=false
 $('radar').hidden=!defaultArena||!active||scoped
 if(!$('radar').hidden){drawPlan($('radar'),watching?.pos||p,cam.rotation.y,true);mapMarkers($('radar'),true)}
 if(!$('teams').hidden)teamView(now/1000)
 if(!$('floorPlan').hidden){drawPlan($('mapView'),watching?.pos||p,cam.rotation.y);mapMarkers($('mapView'),false)}
}
frame(last)
