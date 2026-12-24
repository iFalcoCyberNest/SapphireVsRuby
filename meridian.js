// The floor plan, world geometry and patrol waypoints share a 1280 x 720 grid.
import * as T from 'three'
const unit=13
const X=x=>(x-640)/unit,Z=z=>(z-360)/unit
const paths=[
 [137,321,182,321,182,263,298,263,322,240,322,138,476,138,476,82,537,82,537,39,716,39,766,87,803,87,803,138,958,138,958,240,982,263,1098,263,1098,321,1143,321,1143,399,1098,399,1098,457,982,457,958,480,958,582,803,582,803,638,744,638,744,681,557,681,508,637,476,637,476,582,322,582,322,480,298,457,182,457,182,399,137,399,137,321],
 // Flank passage walls and the four side shortcuts.
 [317,340,317,305,363,263,363,179,476,179,476,218],[476,241,614,241,614,303,577,303,577,341,517,341,517,312,452,312,452,241,476,241],
 [317,340,412,340,412,312,430,312,430,218,476,218],
 [317,340,317,347],[317,373,317,415,363,457,363,541,421,541,421,458,412,458,412,380,317,380],
 [446,458,446,541,476,541,476,516,559,516,559,479,614,479,614,443,577,443,577,379,499,379,499,458,446,458],
 [963,373,963,415,917,457,917,541,803,541,803,502],[803,479,666,479,666,417,703,417,703,379,763,379,763,408,828,408,828,479,803,479],
 [963,380,868,380,868,408,850,408,850,502,803,502],
 [963,347,963,305,917,263,917,179,859,179,859,262,868,262,868,340,963,340],
 [834,262,834,179,803,179,803,204,721,204,721,241,666,241,666,277,703,277,703,341,781,341,781,262,834,262],
 [476,138,476,145],[476,172,476,179],[803,138,803,145],[803,172,803,179],
 [476,541,476,550],[476,576,476,582],[803,541,803,550],[803,576,803,582],
 [614,241,624,241],[656,241,666,241],[614,479,624,479],[656,479,666,479],
 [614,277,625,277],[655,277,666,277],[614,303,625,303],[655,303,677,303,677,329],
 [666,417,655,417],[625,417,603,417,603,391],[666,443,655,443],[625,443,614,443],
 // Broken inner dividers at both sites.
 [559,146,559,123,598,84],[559,177,559,204,587,204,587,241],
 [721,146,721,123,682,84],[721,177,721,204],
 [559,516,559,543],[559,576,559,599,597,637],
 [721,479,721,504],[721,526,721,544],[721,588,721,636],

]
const boxes=[
 [463,351,31,16],[817,369,31,16],
 [590,314,20,17],[610,314,20,17],[610,332,20,17],[690,406,20,17],[670,406,20,17],[670,388,20,17],
 [549,133,17,18],[572,132,16,18],[546,189,18,18],[607,97,17,16],[694,122,27,17,-.76],[695,219,28,17,.78],
 [584,502,28,16,.77],[689,517,16,16],[709,592,18,18],[733,589,18,18],[732,537,18,18],[586,606,35,17,-.77],
 [489,199,14,14],[792,331,15,15],[504,322,14,13],[773,397,13,13]
]
const sites=[[206,360,'S',0x1573ef],[1074,360,'R',0xf02f47],[640,159,'A',0xffb337],[640,562,'B',0x23d2bf]]
const windows=[[465,401],[815,319],[640,84],[640,636]]
const segments=[]
for(const path of paths)for(let i=2;i<path.length;i+=2){
 const seg=path.slice(i-2,i+2)
 segments.push(seg)
}
const color=n=>'#'+n.toString(16).padStart(6,'0')
const steel=0x304258,ink=0x18283e,white=0xe4ecf2,panel=0xbacbd6,ochre=0xffb730
export function meridian({scene,wall,box,solids,round,random}){
 scene.fog=new T.FogExp2(0xbad4ed,.013)
 const art=new T.Group();scene.add(art)
 const slab=(x,z,w,d,y,h,c,kind)=>wall(X(x),y+h/2,Z(z),w/unit,h,d/unit,c,kind)
 slab(640,360,1090,710,-.5,.5,0x919fae)
 const cache=new Map()
 function decal(x,y,z,w,h,angle,text,fg,bg,ground=false){
  const key=[text,fg,bg,w/h].join()
  if(!cache.has(key)){
   const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w)
   const ctx=c.getContext('2d')
   if(bg){ctx.fillStyle=color(bg);ctx.fillRect(0,0,c.width,c.height)}
   ctx.fillStyle=color(fg)
   if(text.startsWith('@')){
    for(let i=0;i<2;i++){
     ctx.strokeStyle=i?color(fg):'#ffffffa0';ctx.lineWidth=i?14:3
     ctx.beginPath();ctx.arc(256,256,i?216:249,0,Math.PI*2);ctx.stroke()
    }
    ctx.fillStyle=color(fg)+'44';ctx.beginPath();ctx.arc(256,256,209,0,Math.PI*2);ctx.fill()
    ctx.fillStyle='white';ctx.textAlign='center';ctx.font='900 255px sans-serif';ctx.fillText(text[1],256,347)
   }else if(text==='left'||text==='right'){
    if(text==='left'){ctx.translate(512,0);ctx.scale(-1,1)}
    for(let i=0;i<3;i++){
     ctx.beginPath()
     for(const [u,v] of [[0,0],[64,0],[132,.5],[64,1],[0,1],[69,.5]])ctx.lineTo(186*i+u,v*c.height)
     ctx.fill()
    }
   }else if(text==='>>>'){
    for(let i=0;i<3;i++){
     ctx.beginPath()
     for(const [u,v] of [[0,0],[65,0],[148,.5],[65,1],[0,1],[82,.5]])ctx.lineTo(170*i+u,v*c.height)
     ctx.fill()
    }
   }else{
    ctx.textBaseline='middle';ctx.textAlign='center'
    ctx.font='900 '+Math.round(c.height*.8)+'px sans-serif';ctx.fillText(text,256,c.height*.55,478)
   }
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
   cache.set(key,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
  }
  const m=new T.Mesh(new T.PlaneGeometry(w,h),cache.get(key))
  m.position.set(x,y,z);m.rotation.set(ground?-Math.PI/2:0,ground?0:angle,ground?angle:0)
  art.add(m)
 }
 
 function rotated(x,z,w,d,h,c,angle,kind){
  const mesh=box(x,h/2,z,w,h,d,c);mesh.rotation.y=angle
  const b={x,z,t:h,y:0,l:x-w/2,r:x+w/2,f:z-d/2,b:z+d/2,kind,angle}
  if(angle){b.cos=Math.cos(angle);b.sin=Math.sin(angle)}
  solids.push(b);return b
 }
 function beam(x,z,w,h,d,y,a,c,along=0,across=0){
  const m=box(x+Math.cos(a)*along+Math.sin(a)*across,y,z-Math.sin(a)*along+Math.cos(a)*across,w,h,d,c)
  m.rotation.y=a;return m
 }
 for(const [x1,z1,x2,z2] of segments){
  const x=X((x1+x2)/2),z=Z((z1+z2)/2),w=Math.hypot(x1-x2,z1-z2)/unit+.42
  const angle=Math.atan2(z1-z2,x2-x1),accent=x<-14?sites[0][3]:x>14?sites[1][3]:z<0?ochre:sites[3][3]
  const h=Math.abs(z)>19?6.7:Math.abs(x)>23?5.55:5.05
  const diagonal=x1!==x2&&z1!==z2
  if(diagonal)rotated(x,z,w,.49,h,panel,angle)
  else wall(x,h/2,z,z1===z2?w:.49,h,x1===x2?w:.49,panel)
  const trim=(y,height,thick,c)=>beam(x,z,w,height,thick,y,angle,c)
  trim(.4,.8,.515,steel);trim(.87,.095,.526,accent)
  trim(h-.46,.75,.53,ink);trim(h-.78,.085,.55,accent);trim(h,.2,.6,steel)
  const count=Math.ceil(w/3.5)
  for(let j=0;j<count;j++){
   const u=w*((j+.5)/count-.5)
   beam(x,z,.037,h-.92,.51,h/2,angle,steel,u-w/count/2+.12)
   if(w>2.4){
    beam(x,z,.13,.13,.53,h-1.08,angle,steel,u-w/count/2+.29)
    beam(x,z,Math.min(1.25,w/count*.58),.034,.536,h-.65,angle,accent,u)
    beam(x,z,Math.min(1.45,w/count*.66),.12,.56,h-.46,angle,white,u)
    beam(x,z,.42,.105,.535,.42,angle,ink,u)
   }
  }
 }
 // Four accessible galleries. Each has stairs, a waist-high sill and a clear outside face.
 for(const [x,z] of windows){
  const dir=Math.sign(z-360),site=x===640
  const accent=site?(dir<0?ochre:sites[3][3]):sites[+(x>640)][3]
  const width=site?104:64,depth=site?41:52
  const bx=site?x:x+dir*3
  const span=site?46:42
  slab(bx,z+dir*depth/2,width,depth,site?0:2.6,site?3:.4,steel)
  if(!site)slab(bx,z,width,6,2.12,.48,accent)
  slab(x,z,span,6,3,1.1,panel,'window')
  box(X(x),4.1,Z(z),span/unit,.095,.62,accent)
  for(const side of [-1,1]){
   const a=x+span/2*side,b=bx+width/2*side
   slab((a+b)/2,z,Math.abs(a-b),6,3,3.75,panel)
  }
  slab(bx,z,width,7,6.15,.66,ink)
  box(X(bx),6.24,Z(z),width/unit,.12,.59,accent)
  for(let i=0;i<9;i++){
   const height=(i+1)/3
   const sx=site?bx+dir*(width/2+42-(i+.5)*42/9):bx-dir*(width/2+11)
   const sz=z+dir*(site?25:-12+(i+.5)*6)
   slab(sx,sz,site?42/9:22,site?25:6,0,height,steel,'step')
   box(X(sx),height+.004,Z(sz),site?.055:22/unit,.012,site?25/unit:.055,ochre)
  }
 }
 for(const [u,v,w,d,a=0] of boxes){
  const x=X(u),z=Z(v),h=w>30?1.12:1.4
  rotated(x,z,w/unit,d/unit,h,steel,a,'crate')
  for(const y of [.1,h-.1])beam(x,z,w/unit+.04,.18,d/unit+.035,y,a,ink)
  for(const s of [-1,1])beam(x,z,.13,h,d/unit+.046,h/2,a,panel,s*(w/unit/2-.13))
  beam(x,z,.43,.08,d/unit+.05,h-.22,a,ochre)
 }
 for(const [u,v,name,c] of sites){
  const x=X(u),z=Z(v)
  decal(x,.024,z,7.05,7.05,0,'@'+name,c,null,true)
  if(x){
   const s=Math.sign(x),a=s*Math.PI/2
   for(const side of [-1,1]){
    const xx=X(s<0?240:1040),zz=side*97/unit
    box(xx,2.29,zz,7.6,2.54,.588,c)
    decal(xx,2.34,zz-side*.31,7.1,1.4,side===-1?0:Math.PI,s<0?'SAPPHIRE':'RUBY',white)
    beam(xx,zz,6.8,.14,.63,3.93,0,white)
    for(let j=0;j<5;j++)beam(xx,zz,.21,.38,.62,1.27,0,ink,j*.34-2.9).rotation.z=-.46
    // Branch signs face the player at spawn.
    const sx=X(s<0?317:963),sz=side*42/unit,mark=side<0?'A':'B',tone=side<0?ochre:sites[3][3]
    box(sx,2.58,sz,.60,3.18,2.5,ink)
    decal(sx+s*.321,2.76,sz,2,1.85,a,mark,tone)
    decal(sx+s*.322,3.84,sz,1.42,.24,a,'S I T E',white)
    for(const sign of [-1,1]){
     box(sx+s*.31,2.53,sz+sign*1.175,.07,2.98,.045,steel)
     for(const level of [1.1,4])box(sx+s*.35,level,sz+sign*1.1,.05,.052,.052,white)
    }
    const corner=side*5.22
    box(sx+s*.065,2.29,corner,.47,2.52,1.26,c)
    for(let j=0;j<6;j++)box(sx+s*.324,1.36+j*.128,corner,.09,.071,.83,ink)
    box(sx+s*.32,3.13,corner,.08,.52,.87,steel)
    decal(sx+s*.372,3.13,corner,.8,.44,a,s<0?'01':'02',white)
    decal(sx+s*.325,1.66,sz,1.63,.45,a,side===s?'left':'right',tone)
    box(sx,4.21,sz,.63,.115,2.49,tone)
    box(sx,1.96,side*1.34,.59,3.91,.19,c)
    box(sx,2.04,side*1.46,.605,3.85,.065,white)
    for(let j=0;j<6;j++)box(s*(32-j*.96),.016,side*1.15,.78,.023,.085,c)
   }
   const gate=X(s<0?317:963)
   box(gate,5.19,0,.53,.68,2.07,ink)
   box(gate+s*.28,5.15,0,.065,.105,1.67,c)
   for(const side of [-1,1]){
    for(let j=0;j<5;j++)box(gate+s*.31,4.26,side*(1.02+j*.15),.075,.39,.073,steel).rotation.x=.35
    box(gate+s*.245,1.82,side*1.21,.16,3.77,.064,white)
    for(let j=0;j<4;j++)box(gate+s*.34,.18+j*.145,side*1.3,.049,.067,.29,ochre).rotation.x=side*-.32
   }
   wall(gate,4.34,0,.61,1.21,3.91,ink)
   decal(gate+s*.316,4.24,0,2.64,.82,a,'MID',white)
   box(gate,3.752,0,.66,.086,2.67,c)
   decal(x-s*4.98,.028,0,2.16,1.18,s<0?0:Math.PI,'>>>',c,null,true)
   for(const side of [-1,1])decal(x-s*6.5,.031,side*5.1,1.5,.9,-side*.83+(s===1?Math.PI+side*1.66:0),'>>>',white,null,true)
  }else{
   const s=Math.sign(z)
   for(const side of [-1,1]){
    const xx=side*81/unit
    box(xx,2.38,z+s*2.7,.574,2.64,2.09,c)
    decal(xx-side*.3,2.36,z+s*2.7,1.7,1.84,-side*Math.PI/2,name,ink)
   }
   decal(0,2.02,Z(s<0?84:636)-s*.262,4.2,1.96,s<0?0:Math.PI,'SITE '+name,white,ink)
  }
 }
 for(const side of [-1,1]){
  for(const v of [159,561]){
   const x=X(side<0?340:940)
   decal(x,.024,Z(v),2.45,1.32,side<0?0:Math.PI,'>>>',v<360?ochre:sites[3][3],null,true)
  }
  for(const x of [-26,26])box(x,.01,side*1.16,2.5,.011,.076,white)
  for(const z of [-7,7])box(side*.97,.01,z,.065,.012,4.1,z<0?ochre:sites[3][3])
 }
 // Centerline wayfinding around the cross passage.
 for(const side of [-1,1]){
  const tone=side<0?ochre:sites[3][3]
  for(const x of [-1,1]){
   const u=x*1.89
   box(u,3.12,side*4.43,.81,2.22,.56,ink)
   decal(u,3.14,side*4.1,.7,1.08,side<0?0:Math.PI,side<0?'A':'B',tone)
  }
  decal(0,.021,side*3,1.45,1.1,-side*Math.PI/2,'>>>',tone,null,true)
 }
 // Industrial skyline outside the navigable perimeter.
 for(let j=0;j<42;j++){
  const a=j*2.4,x=57*Math.cos(a),z=49*Math.sin(a),h=7+random()*19
  box(x,0,z,11,h,11,0x54769a,round)
  if(j%2)continue
  const k=6+random()*13
  box(x,k*.5,z,4,k,5,steel)
  box(x,k-.6,z,4.16,.35,5.15,white)
  box(x,k+1,z,.15,3,.15,ink)
  box(x,k+2.6,z,.23,.21,.23,0xff685b)
 }
 for(const s of [-1,1])for(const side of [-1,1]){
  const x=s*19,z=side*8.5
  box(x,4.8,z,3.6,9.6,4,steel)
  box(x,9.02,z,3.85,.73,4.25,ink)
  box(x,8.64,z,3.77,.13,4.13,s<0?sites[0][3]:sites[1][3])
  for(let i=0;i<5;i++)box(x,6.28+i*.34,z,3.68,.17,4.05,ink)
  for(let i=0;i<2;i++)box(x+i*.42,10.3,z,.063,3+i,.063,ink)
 }
}

// Routes are authored on the same drawing. Turning points on the way back
// keep each patrol inside the angled spawn exits and passage bends.
const lanes=[
 [[1074,360],[987,360],[882,350],[790,350],[707,354],[642,360],[542,369],[489,369],[438,369],[324,360],[269,363]],
 [[1058,300],[1001,312],[937,250],[937,159],[762,159],[640,159],[640,254],[640,360],[546,368],[447,369],[392,360]],
 [[1058,420],[1001,408],[937,470],[937,562],[831,562],[757,562],[640,561],[640,432],[640,360],[542,369],[489,369],[440,369],[440,323],[442,230],[512,230],[515,160],[447,160],[342,160],[342,247],[278,320]]
]
export function laneRoutes(reverse){
 return lanes.map((lane,i)=>{
  const path=[],points=[...lane,...lane.slice(1,-1).reverse(),lane[0]]
  const coords=([x,z])=>[X(reverse?1280-x:x),0,Z(reverse?720-z:z)]
  path.push([.4*i+.25,'aim',...coords(points[0])])
  for(let j=1;j<points.length;j++){
   const [x,z]=points[j],prev=points[j-1],time=Math.hypot(x-prev[0],z-prev[1])/unit/(i===0?4.3:5.3)
   const here=coords(points[j])
   path.push([time,time<.85?'slide':'sprint',...here])
   if(i===0&&j===3){
    const ledge=(seconds,pose,v,height)=>path.push([seconds,pose,X(reverse?465:815),height,Z(reverse?720-v:v)])
    ledge(.52,'sprint',346,0)
    ledge(.59,'jump',328,2.05)
    ledge(.78,'hang',328,2.05)
    ledge(.54,'climb',327,4.11)
    ledge(.32,'sprint',311,4.11)
    ledge(.49,'drop',308,3)
    ledge(1.9,'mount',308,3)
    ledge(.28,'sprint',310,4.11)
    ledge(.45,'vault',329,4.11)
    ledge(.58,'drop',346,0)
    path.push([.52,'sprint',...here])
   }
   if(i===1&&x===640&&z===159)path.push([1.4,'prone',...here])
   if(x===640||x===489||j===lane.length-1)path.push([1.45,x===489?'mount':'aim',...here])
  }
  return path
 })
}

function makePlan(){
 const c=document.createElement('canvas');c.width=1280;c.height=720
 const g=c.getContext('2d')
 const line=(a,b,x,y,col,size)=>{
  g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.strokeStyle=col;g.lineWidth=size;g.stroke()
 }
 g.fillStyle='#081625';g.fillRect(0,0,1280,720)
 for(let j=0;j<1280;j+=20){
  const tone=j%100?'#112336':'#1a3248'
  line(j,0,j,720,tone,1);line(0,j,1280,j,tone,1)
 }
 // Flood from mid through the doorways so voids stay dark.
 const mask=document.createElement('canvas');mask.width=1280;mask.height=720
 const pen=mask.getContext('2d')
 pen.lineWidth=5;pen.lineCap='square'
 for(const [a,b,x,y] of segments){pen.beginPath();pen.moveTo(a,b);pen.lineTo(x,y);pen.stroke()}
 const image=pen.getImageData(0,0,1280,720),bytes=image.data
 const stack=[360*1280+640]
 while(stack.length){
  const i=stack.pop()
  if(i<0||i>=1280*720||bytes[i*4+3])continue
  bytes.set([98,150,183,61],i*4)
  stack.push(i+1,i-1,i+1280,i-1280)
 }
 pen.putImageData(image,0,0);g.drawImage(mask,0,0)
 g.lineCap='square'
 for(const seg of segments)line(...seg,'#9db5c9',7)
 for(const seg of segments)line(...seg,'#485f72',4)
 for(const [u,v,w,d,a=0] of boxes){
  g.save();g.translate(u,v);g.rotate(-a);g.fillStyle='#567288';g.fillRect(-w/2,-d/2,w,d)
  g.strokeStyle='#a6c5d7';g.strokeRect(-w/2,-d/2,w,d);g.restore()
 }
 for(const [x,z] of windows){
  const s=Math.sign(z-360)
  const site=x===640
  line(x-21,z,x+21,z,'#d5ff47',6)
  for(let i=0;i<9;i++){
   const sx=site?x+s*(54+i*4.6):x-s*40,sz=z+s*(site?24:i*6-10)
   line(sx-(site?0:9),sz-(site?10:0),sx+(site?0:9),sz+(site?10:0),'#b4cddd',1.7)
  }
 }
 g.textAlign='center';g.textBaseline='middle'
 for(const [x,z,id,col] of sites){
  const tint=color(col)
  const glow=g.createRadialGradient(x,z,0,x,z,118);glow.addColorStop(0,tint+'78');glow.addColorStop(1,tint+'00')
  g.fillStyle=glow;g.fillRect(x-118,z-118,236,236)
  for(const r of [38,45]){g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.strokeStyle=tint;g.lineWidth=2;g.stroke()}
  if(x!==640){
   g.fillStyle='#eef8ff';g.font='bold 17px sans-serif';g.fillText(x<640?'SAPPHIRE':'RUBY',x+(x<640?27:-27),z-69)
   for(let i=0;i<3;i++){
    const s=x<640?1:-1,xx=x+(55+i*12)*s
    line(xx,z-9,xx+s*7,z,tint,4);line(xx,z+9,xx+s*7,z,tint,4)
   }
  }else{g.fillStyle='#f7fcff';g.font='bold 48px sans-serif';g.fillText(id,x,z+2)}
 }
 return c
}
let plan
export function drawPlan(canvas,p,yaw,mini=false){
 plan??=makePlan()
 const g=canvas.getContext('2d')
 g.save()
 if(mini){g.scale(canvas.width/1100,canvas.height/700);g.translate(-90,-10)}
 g.drawImage(plan,0,0)
 g.translate(p.x*unit+640,p.z*unit+360);g.rotate(-yaw)
 if(mini)g.scale(2.2,2.2)
 g.fillStyle='#d5ff47';g.strokeStyle='#0c1423';g.lineWidth=3
 g.beginPath();g.moveTo(0,-17);g.lineTo(12,11);g.lineTo(0,6);g.lineTo(-12,11);g.closePath();g.fill();g.stroke()
 g.restore()
}
